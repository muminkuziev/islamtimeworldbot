"""
IslamTimeWorldBot — WebApp Static File Server + REST API + Bot Webhook (FastAPI)

Local dev:   python server.py          (polling bot runs separately via start_all.ps1)
Production:  uvicorn server:app --host 0.0.0.0 --port $PORT
             Bot uses webhook auto-registered on startup when WEBAPP_URL is set.
"""

import os
import sys
import json
import time
import shutil
import logging
import asyncio
import sqlite3
import traceback
import hashlib
import hmac
import secrets
import re
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

# ── Runtime state ─────────────────────────────────────────────────────────────
_START_TIME     = time.monotonic()
_START_DT       = datetime.now(timezone.utc)
_SCHED_STATUS: dict = {"ticks": 0, "last_tick": None, "errors": 0, "running": False}
_WEBHOOK_INFO: dict = {"url": None, "set_at": None, "verified": False}

# ── File error logger ──────────────────────────────────────────────────────────
_LOG_FILE = Path(__file__).parent / "server_err.log"
_flog = logging.getLogger("islamtimebot")
_flog.setLevel(logging.ERROR)
try:
    _fh = logging.FileHandler(str(_LOG_FILE), encoding="utf-8")
    _fh.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(message)s",
                                        datefmt="%Y-%m-%d %H:%M:%S"))
    _flog.addHandler(_fh)
except Exception:
    pass

# ── In-process prayer-times cache (5 min TTL) ─────────────────────────────────
_PT_CACHE: dict = {}
_PT_TTL = 300   # seconds

def _pt_cache_get(key: str):
    item = _PT_CACHE.get(key)
    if item and time.monotonic() < item[1]:
        return item[0]
    return None

def _pt_cache_put(key: str, val: dict):
    _PT_CACHE[key] = (val, time.monotonic() + _PT_TTL)

sys.path.insert(0, str(Path(__file__).parent))

from dotenv import load_dotenv
load_dotenv()

from urllib.parse import urlparse, parse_qsl

from fastapi import FastAPI, Query, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

# ── Config ─────────────────────────────────────────────────────────────────
BASE_DIR   = Path(__file__).parent
WEBAPP_DIR = BASE_DIR / "webapp"
BOT_TOKEN  = os.getenv("BOT_TOKEN", "")
# Configure an independent random secret for a header-authenticated Telegram webhook.
WEBHOOK_SECRET = os.getenv("TELEGRAM_WEBHOOK_SECRET", "")
ADMIN_API_SECRET = os.getenv("ADMIN_API_SECRET", "")

# WEBAPP_URL — shown in buttons (can be custom domain, e.g. islamtimeworld.com/app)
WEBAPP_URL = os.getenv("WEBAPP_URL", "")

# WEBHOOK_BASE — Render's direct service URL used for setting the webhook.
# Must NEVER be a custom domain that goes through a local tunnel.
# Always use islamtimeworldbot-dbup.onrender.com so the bot works when laptop is off.
WEBHOOK_BASE = os.getenv("WEBHOOK_BASE", "https://islamtimeworldbot-dbup.onrender.com")

# scheme+host from WEBAPP_URL — used to build WebApp button links
def _base_domain() -> str:
    url = WEBAPP_URL.strip()
    if url.startswith("https://"):
        p = urlparse(url)
        return f"{p.scheme}://{p.netloc}"
    return WEBHOOK_BASE.rstrip("/")

BASE_DOMAIN = _base_domain()

# Webhook base (always the reliable Render URL, never a tunnel/custom domain)
def _get_webhook_domain() -> str:
    base = WEBHOOK_BASE.strip().rstrip("/")
    if base.startswith("https://"):
        p = urlparse(base)
        return f"{p.scheme}://{p.netloc}"
    return "https://islamtimeworldbot-dbup.onrender.com"

WEBHOOK_DOMAIN = _get_webhook_domain()

def _resolve_users_db() -> Path:
    """Pick a writable path for users.db with fallback chain."""
    if os.getenv("ISLAMTIME_QA_MODE") == "1":
        # Explicitly isolated QA storage; never inspect or copy real user data.
        qa_path = BASE_DIR / ".qa-runtime" / "users-test.db"
        qa_path.parent.mkdir(parents=True, exist_ok=True)
        return qa_path
    candidates = [
        Path("/app/persist/users.db"),   # Render persistent disk (when mounted)
        Path("/app/data/users.db"),      # Render Docker container
        BASE_DIR / "data" / "users.db", # Local dev
        BASE_DIR / "users.db",          # Last resort
    ]
    for p in candidates:
        try:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.parent.stat()              # confirm readable
            print(f"[DB] users.db path: {p}", flush=True)
            return p
        except (OSError, PermissionError):
            continue
    return BASE_DIR / "users.db"

USERS_DB = _resolve_users_db()
_PRIMARY_ADMIN = 310467246
ADMIN_IDS = {_PRIMARY_ADMIN}
for _x in os.getenv("ADMIN_IDS", "").split(","):
    if _x.strip().isdigit():
        ADMIN_IDS.add(int(_x.strip()))

# ── User tracking (SQLite) ──────────────────────────────────────────────────
def _init_users_db():
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("""CREATE TABLE IF NOT EXISTS users (
            user_id     INTEGER PRIMARY KEY,
            username    TEXT    DEFAULT '',
            first_name  TEXT    DEFAULT '',
            language    TEXT    DEFAULT '',
            city        TEXT    DEFAULT '',
            country     TEXT    DEFAULT '',
            last_lat    REAL,
            last_lon    REAL,
            last_city   TEXT    DEFAULT '',
            joined_at   TEXT    NOT NULL,
            last_active TEXT    NOT NULL
        )""")
        # Migrate existing DBs that lack the location columns
        for col, typedef in [
            ("last_lat",                "REAL"),
            ("last_lon",                "REAL"),
            ("last_city",               "TEXT DEFAULT ''"),
            ("notif_enabled",           "INTEGER DEFAULT 0"),
            ("notif_timing",            "TEXT DEFAULT '{}'"),
            ("notif_tz_offset",         "INTEGER DEFAULT 0"),
            ("notif_sent",              "TEXT DEFAULT '{}'"),
            ("notif_mode",              "TEXT DEFAULT 'sound'"),
            ("daily_briefing_enabled",  "INTEGER DEFAULT 1"),
            ("daily_briefing_time",     "TEXT DEFAULT '04:00'"),
            ("briefing_sent",           "TEXT DEFAULT ''"),
        ]:
            try:
                conn.execute(f"ALTER TABLE users ADD COLUMN {col} {typedef}")
            except Exception:
                pass  # column already exists
        # One-time upgrade: enable briefing for existing users who never received one
        conn.execute("""
            UPDATE users SET daily_briefing_enabled=1
            WHERE (daily_briefing_enabled=0 OR daily_briefing_enabled IS NULL)
              AND (briefing_sent IS NULL OR briefing_sent='')
        """)
        # ── app_devices: FCM tokens for Android app users ──────────────
        conn.execute("""CREATE TABLE IF NOT EXISTS app_devices (
            device_id    TEXT    PRIMARY KEY,
            fcm_token    TEXT    NOT NULL,
            lang         TEXT    DEFAULT 'uz',
            platform     TEXT    DEFAULT 'android',
            lat          REAL,
            lon          REAL,
            city         TEXT    DEFAULT '',
            registered_at TEXT   NOT NULL,
            last_seen    TEXT    NOT NULL
        )""")
        conn.commit()
        conn.close()
        print("[OK] users.db initialized", flush=True)
    except Exception as e:
        print(f"[WARN] users.db init: {e}", flush=True)


def _db_connect(retries: int = 5, delay: float = 0.4) -> sqlite3.Connection:
    """Connect to users.db with automatic retry on lock."""
    last_err: Exception = RuntimeError("no attempt")
    for i in range(retries):
        try:
            conn = sqlite3.connect(str(USERS_DB), timeout=15)
            conn.execute("PRAGMA journal_mode=WAL")
            return conn
        except sqlite3.OperationalError as e:
            last_err = e
            if i < retries - 1:
                time.sleep(delay * (i + 1))
    raise last_err


def _backup_db():
    """Daily backup of users.db — skips if today's file already exists."""
    try:
        if not USERS_DB.exists():
            return
        backup_dir = USERS_DB.parent / "backup"
        backup_dir.mkdir(exist_ok=True)
        today = datetime.utcnow().strftime("%Y-%m-%d")
        dest  = backup_dir / f"users_{today}.db"
        if not dest.exists():
            shutil.copy2(str(USERS_DB), str(dest))
            print(f"[DB] Backup created: {dest.name}", flush=True)
        # Keep only last 30 daily backups
        for old in sorted(backup_dir.glob("users_*.db"))[:-30]:
            try: old.unlink()
            except Exception: pass
    except Exception as e:
        print(f"[DB] Backup failed: {e}", flush=True)


def _track_user(user_id: int, username: str = "", first_name: str = "", language: str = ""):
    now = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("""
        INSERT INTO users (user_id, username, first_name, language, joined_at, last_active,
                           daily_briefing_enabled, daily_briefing_time)
        VALUES (?, ?, ?, ?, ?, ?, 1, '04:00')
        ON CONFLICT(user_id) DO UPDATE SET
            username    = excluded.username,
            first_name  = excluded.first_name,
            language    = CASE WHEN excluded.language != '' THEN excluded.language ELSE language END,
            last_active = excluded.last_active
        """, (user_id, username or "", first_name or "", language, now, now))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"[WARN] _track_user: {e}", flush=True)

def _update_user_lang(user_id: int, language: str):
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("UPDATE users SET language=? WHERE user_id=?", (language, user_id))
        conn.commit()
        conn.close()
    except Exception:
        pass

def _get_stats() -> dict:
    today = datetime.utcnow().strftime("%Y-%m-%d")
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.row_factory = sqlite3.Row
        total     = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        new_today = conn.execute("SELECT COUNT(*) FROM users WHERE joined_at LIKE ?", (today+"%",)).fetchone()[0]
        active    = conn.execute("SELECT COUNT(*) FROM users WHERE last_active LIKE ?", (today+"%",)).fetchone()[0]
        by_lang   = conn.execute("SELECT language, COUNT(*) c FROM users GROUP BY language ORDER BY c DESC LIMIT 10").fetchall()
        last_10   = conn.execute("SELECT first_name, username, language, joined_at FROM users ORDER BY joined_at DESC LIMIT 10").fetchall()
        conn.close()
        return {
            "total": total, "new_today": new_today, "active_today": active,
            "by_lang": [(r["language"] or "?", r["c"]) for r in by_lang],
            "last_10": [(r["first_name"], r["username"], r["language"], r["joined_at"][:10]) for r in last_10],
        }
    except Exception as e:
        return {"error": str(e)}

# ── Notification bot (always-on, for sending scheduled reminders) ──────────
_bot_notif = None   # separate Bot instance used only for sending notifications

# Prayer names keyed by prayer key + lang
_PRAYER_NOTIF_NAMES: dict[str, dict] = {
    "fajr":    {"uz":"Bomdod",  "uz_cyr":"Бомдод",  "ru":"Фаджр",  "en":"Fajr",    "tr":"Sabah",  "ar":"الفجر",  "kk":"Таң",     "tg":"Бомдод",  "de":"Fajr",    "fr":"Fajr",    "id":"Subuh",   "hi":"फज्र",    "ur":"فجر"},
    "dhuhr":   {"uz":"Peshin",  "uz_cyr":"Пешин",   "ru":"Зухр",   "en":"Dhuhr",   "tr":"Öğle",   "ar":"الظهر",  "kk":"Бесін",   "tg":"Пешин",   "de":"Dhuhr",   "fr":"Dhuhr",   "id":"Dzuhur",  "hi":"ज़ुहर",    "ur":"ظہر"},
    "asr":     {"uz":"Asr",     "uz_cyr":"Аср",     "ru":"Аср",    "en":"Asr",     "tr":"İkindi", "ar":"العصر",  "kk":"Аср",     "tg":"Аср",     "de":"Asr",     "fr":"Asr",     "id":"Ashar",   "hi":"अस्र",    "ur":"عصر"},
    "maghrib": {"uz":"Shom",    "uz_cyr":"Шом",     "ru":"Магриб", "en":"Maghrib", "tr":"Akşam",  "ar":"المغرب", "kk":"Ақшам",   "tg":"Шом",     "de":"Maghrib", "fr":"Maghrib", "id":"Maghrib", "hi":"मग़रिब",  "ur":"مغرب"},
    "isha":    {"uz":"Xufton",  "uz_cyr":"Хуфтон",  "ru":"Иша",    "en":"Isha",    "tr":"Yatsı",  "ar":"العشاء", "kk":"Күфтан",  "tg":"Хуфтон",  "de":"Isha",    "fr":"Isha",    "id":"Isya",    "hi":"इशा",     "ur":"عشاء"},
}

_NOTIF_T = {
    "before": {
        "uz":     "🔔 {name} namoziga {min} daqiqa qoldi",
        "uz_cyr": "🔔 {name} намозига {min} дақиқа қолди",
        "ru":     "🔔 До намаза {name} осталось {min} минут",
        "en":     "🔔 {name} prayer in {min} minutes",
        "tr":     "🔔 {name} namazına {min} dakika kaldı",
        "ar":     "🔔 تبقى {min} دقيقة على صلاة {name}",
        "kk":     "🔔 {name} намазына {min} минут қалды",
        "tg":     "🔔 То намози {name} {min} дақиқа монд",
        "de":     "🔔 {min} Minuten bis zum {name}-Gebet",
        "fr":     "🔔 {min} minutes avant la prière {name}",
        "id":     "🔔 {min} menit lagi sholat {name}",
        "hi":     "🔔 {name} नमाज़ में {min} मिनट बाकी",
        "ur":     "🔔 {name} نماز میں {min} منٹ باقی",
    },
    "now": {
        "uz":     "🕌 {name} namozi vaqti keldi!",
        "uz_cyr": "🕌 {name} намози вақти келди!",
        "ru":     "🕌 Время намаза {name}!",
        "en":     "🕌 Time for {name} prayer!",
        "tr":     "🕌 {name} namaz vakti geldi!",
        "ar":     "🕌 حان وقت صلاة {name}!",
        "kk":     "🕌 {name} намаз уақыты келді!",
        "tg":     "🕌 Вақти намози {name} расид!",
        "de":     "🕌 Zeit für das {name}-Gebet!",
        "fr":     "🕌 L'heure de la prière {name}!",
        "id":     "🕌 Waktu sholat {name} tiba!",
        "hi":     "🕌 {name} नमाज़ का वक्त आ गया!",
        "ur":     "🕌 {name} نماز کا وقت آ گیا!",
    },
    "dua": {
        "uz":     "Alloh bizni namozga muvaffaq qilsin.",
        "uz_cyr": "Аллоҳ бизни намозга муваффақ қилсин.",
        "ru":     "Да поможет нам Аллах совершить намаз.",
        "en":     "May Allah help us to pray.",
        "tr":     "Allah bizi namaza muvaffak eylesin.",
        "ar":     "تقبل الله صلاتنا.",
        "kk":     "Аллаh бізге намаз оқуға мүмкіндік берсін.",
        "tg":     "Аллоҳ моро ба намоз муваффақ кунад.",
        "de":     "Möge Allah uns beim Gebet helfen.",
        "fr":     "Qu'Allah nous aide à prier.",
        "id":     "Semoga Allah memudahkan kita sholat.",
        "hi":     "अल्लाह हमें नमाज़ पढ़ने की तौफ़ीक़ दे।",
        "ur":     "اللہ ہمیں نماز کی توفیق عطا فرمائے۔",
    },
}


def _format_notification(lang: str, prayer_key: str, prayer_time: str, city: str, offset_min: int) -> str:
    """Format a professional Telegram notification message."""
    names = _PRAYER_NOTIF_NAMES.get(prayer_key.lower(), {})
    name  = names.get(lang) or names.get("en") or prayer_key.capitalize()
    l     = lang if lang in _NOTIF_T["now"] else "uz"

    if offset_min < 0:
        tmpl  = _NOTIF_T["before"].get(l, _NOTIF_T["before"]["uz"])
        title = tmpl.format(name=name, min=abs(offset_min))
    else:
        tmpl  = _NOTIF_T["now"].get(l, _NOTIF_T["now"]["uz"])
        title = tmpl.format(name=name)

    dua = _NOTIF_T["dua"].get(l, _NOTIF_T["dua"]["uz"])

    lines = [f"<b>{title}</b>", "", f"🕌 {name}: {prayer_time}"]
    if city:
        lines.append(f"📍 {city}")
    lines += ["", f"<i>{dua}</i>"]
    return "\n".join(lines)


async def _init_notif_bot():
    """Always-on Bot instance for sending scheduled notifications."""
    global _bot_notif
    if not BOT_TOKEN:
        return
    try:
        from aiogram import Bot
        from aiogram.client.session.aiohttp import AiohttpSession

        _on_render = os.getenv("RENDER", "").lower() == "true"

        if _on_render:
            # Render.com has normal DNS — no bypass needed
            session = AiohttpSession()
            print("[OK] Notification bot initialized (Render mode)", flush=True)
        else:
            # Local dev: DNS bypass for restricted networks
            import socket, aiohttp
            _TG_HOST = "api.telegram.org"
            _TG_IP   = "149.154.167.220"
            class _NR:
                async def resolve(self, host, port=0, family=socket.AF_INET):
                    if host == _TG_HOST:
                        return [{"hostname": host, "host": _TG_IP, "port": port,
                                 "family": socket.AF_INET, "proto": 0, "flags": 0}]
                    return await aiohttp.ThreadedResolver().resolve(host, port, family)
                async def close(self): pass
            session = AiohttpSession()
            session._connector_init["resolver"] = _NR()
            print(f"[OK] Notification bot initialized (local+DNS bypass)", flush=True)

        _bot_notif = Bot(token=BOT_TOKEN, session=session)
    except Exception as e:
        print(f"[WARN] _init_notif_bot: {e}", flush=True)


NOTIF_MODES = ("silent", "sound", "vibrate", "adhan")
ADHAN_VOICE_PATH = Path(__file__).parent / "assets" / "audio" / "adhan_voice.ogg"
_adhan_file_id: str | None = None  # Telegram file_id after the first upload


async def _send_prayer_message(user_id: int, msg: str, mode: str, offset: int):
    """Deliver one prayer notification in the user's chosen mode.

    Telegram lets a bot choose silent vs normal delivery only; sound and
    vibration otherwise follow the user's Telegram settings, so "sound" and
    "vibrate" are both a normal message here (the Android app has real
    per-mode channels). The Adhan is the call at the prayer time itself, so
    it is sent only for on-time notifications, never for early reminders.
    """
    global _adhan_file_id
    adhan_now = mode == "adhan" and offset == 0 and ADHAN_VOICE_PATH.exists()
    # With the Adhan, the voice message carries the alert; the text stays quiet.
    await _bot_notif.send_message(user_id, msg, parse_mode="HTML",
                                  disable_notification=(mode == "silent" or adhan_now))
    if adhan_now:
        from aiogram.types import FSInputFile
        sent = await _bot_notif.send_voice(user_id, _adhan_file_id or FSInputFile(ADHAN_VOICE_PATH))
        if sent.voice:
            _adhan_file_id = sent.voice.file_id


async def _process_user_notif(user: dict, utc_minutes: int, today_str: str):
    user_id   = user["user_id"]
    lang      = user["language"] or "uz"
    lat       = user["last_lat"]
    lon       = user["last_lon"]
    city      = user["last_city"] or ""
    tz_offset = user["notif_tz_offset"] or 0
    mode      = user.get("notif_mode") if user.get("notif_mode") in NOTIF_MODES else "sound"

    try:
        timing = json.loads(user["notif_timing"] or "{}")
    except Exception:
        timing = {}

    try:
        sent_data = json.loads(user["notif_sent"] or "{}")
    except Exception:
        sent_data = {}

    # User's local minute-of-day (0–1439)
    local_minutes = (utc_minutes + tz_offset) % 1440
    print(f"[NOTIF-CHK] uid={user_id} tz={tz_offset} local_min={local_minutes} timing={timing}", flush=True)

    # Use in-process prayer cache when possible
    cache_key = f"{round(lat, 2)},{round(lon, 2)},3,{lang}"
    data = _pt_cache_get(cache_key)
    if data is None:
        try:
            from domain.prayer.service import prayer_service
            data = await prayer_service.get_prayer_data(lat, lon, lang, 3)
            if data:
                _pt_cache_put(cache_key, data)
        except Exception:
            return
    if not data:
        return

    prayers = [p for p in (data.get("prayers") or []) if p.get("key") != "sunrise"]

    if sent_data.get("date") != today_str:
        sent_data = {"date": today_str, "keys": []}
    sent_keys: set = set(sent_data.get("keys", []))

    new_keys: list = []
    for p in prayers:
        key = p.get("key", "")
        t   = p.get("time", "")
        if ":" not in t:
            continue
        h, m          = t.split(":")
        prayer_minute = int(h) * 60 + int(m)
        offset        = int(timing.get(key, 0))   # -30, -15, -10, 0
        notif_minute  = (prayer_minute + offset) % 1440
        sent_key      = f"{key}_{offset}"

        delta = (notif_minute - local_minutes) % 1440
        if delta <= 5 or delta >= 1435:
            print(f"[NOTIF-DBG] uid={user_id} {key}={t} offset={offset} notif_min={notif_minute} local_min={local_minutes} sent={sent_key in sent_keys}", flush=True)

        if sent_key in sent_keys:
            continue
        if notif_minute != local_minutes:
            continue

        msg = _format_notification(lang, key, t, city, offset)
        try:
            await _send_prayer_message(user_id, msg, mode, offset)
            print(f"[NOTIF] ✓ uid={user_id} {key} offset={offset} mode={mode}", flush=True)
            new_keys.append(sent_key)
        except Exception as e:
            err = str(e).lower()
            if any(x in err for x in ("blocked", "deactivated", "not found", "chat not found")):
                try:
                    c = sqlite3.connect(str(USERS_DB))
                    c.execute("UPDATE users SET notif_enabled=0 WHERE user_id=?", (user_id,))
                    c.commit(); c.close()
                except Exception:
                    pass
            print(f"[NOTIF] ✗ uid={user_id} {key}: {e}", flush=True)

    if new_keys:
        sent_keys.update(new_keys)
        try:
            c = sqlite3.connect(str(USERS_DB))
            c.execute("UPDATE users SET notif_sent=? WHERE user_id=?",
                      (json.dumps({"date": today_str, "keys": list(sent_keys)}), user_id))
            c.commit(); c.close()
        except Exception:
            pass


async def _send_due_notifications():
    if not _bot_notif:
        return
    now_utc     = datetime.utcnow()
    utc_minutes = now_utc.hour * 60 + now_utc.minute
    today_str   = now_utc.strftime("%Y-%m-%d")
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.row_factory = sqlite3.Row
        users = conn.execute("""
            SELECT user_id, language, last_lat, last_lon, last_city,
                   notif_timing, notif_tz_offset, notif_sent, notif_mode
            FROM users
            WHERE notif_enabled=1 AND last_lat IS NOT NULL AND last_lon IS NOT NULL
        """).fetchall()
        conn.close()
        users = [dict(u) for u in users]
    except Exception as e:
        print(f"[NOTIF] DB read error: {e}", flush=True)
        return
    print(f"[NOTIF] tick utc={utc_minutes} notif_users={len(users)}", flush=True)
    for user in users:
        try:
            await _process_user_notif(user, utc_minutes, today_str)
        except Exception as e:
            print(f"[NOTIF] Error for uid={user.get('user_id')}: {e}", flush=True)
        await asyncio.sleep(0.05)


def _get_random_hadith(lang: str) -> dict:
    """Returns dict with 'text' and 'source' from the verified 144x13 HadeethEnc
    corpus (data/hadeethenc_verified.db) — the same source as the webapp's Daily
    Hadith card (domain.prayer.extras.get_daily_hadith), so the Telegram daily
    briefing and the Mini App never disagree about "today's hadith"."""
    try:
        from domain.prayer.extras import get_daily_hadith
        h = get_daily_hadith(lang)
        if not h:
            return {}
        return {"text": h.get("text", ""), "source": h.get("source_note", "HadeethEnc.com")}
    except Exception:
        return {}


def _format_daily_briefing_msg(
    lang: str, city: str, country: str,
    prayer_data: dict,
    weather_data,
    aqi_data,
    hadith_data: dict = None,
    send_minute: int = -1,
) -> str:
    L = lang if lang in ("uz", "uz_cyr", "ru", "en") else "uz"

    _GREET = {
        "uz":     "🕌 <b>Assalomu alaykum!</b>",
        "uz_cyr": "🕌 <b>Ассалому алайкум!</b>",
        "ru":     "🕌 <b>Ассаляму алейкум!</b>",
        "en":     "🕌 <b>Assalamu alaykum!</b>",
    }
    _PRAY_HDR = {
        "uz":     "🕌 <b>Bugungi namoz vaqtlari:</b>",
        "uz_cyr": "🕌 <b>Бугунги намоз вақтлари:</b>",
        "ru":     "🕌 <b>Намаз сегодня:</b>",
        "en":     "🕌 <b>Today's prayers:</b>",
    }
    _NEXT_LBL = {
        "uz": "Keyingi namoz", "uz_cyr": "Кейинги намоз",
        "ru": "Следующий намаз", "en": "Next prayer",
    }
    _LEFT_LBL = {
        "uz": "Qoldi", "uz_cyr": "Қолди",
        "ru": "Осталось", "en": "Remaining",
    }
    _HADITH_HDR = {
        "uz":     "📚 <b>Kun hadisi:</b>",
        "uz_cyr": "📚 <b>Кун ҳадиси:</b>",
        "ru":     "📚 <b>Хадис дня:</b>",
        "en":     "📚 <b>Hadith of the Day:</b>",
    }
    _BLESSING = {
        "uz":     "🤲 <i>Alloh bugungi kuningizni barakali qilsin!</i>",
        "uz_cyr": "🤲 <i>Аллоҳ бугунги куннингизни баракали қилсин!</i>",
        "ru":     "🤲 <i>Пусть Аллах сделает ваш день благодатным!</i>",
        "en":     "🤲 <i>May Allah bless your day!</i>",
    }
    _PRAYER_EMOJI = {
        "fajr": "🌅", "dhuhr": "☀️", "asr": "🌇", "maghrib": "🌆", "isha": "🌙",
    }

    def _time_to_min(t: str) -> int:
        try:
            h, m = t.split(":")
            return int(h) * 60 + int(m)
        except Exception:
            return -1

    def _fmt_left(minutes: int) -> str:
        h, m = divmod(minutes, 60)
        if L == "uz":
            parts = ([f"{h} soat"] if h else []) + ([f"{m} daqiqa"] if m else [])
            return " ".join(parts) or "0 daqiqa"
        if L == "uz_cyr":
            parts = ([f"{h} соат"] if h else []) + ([f"{m} дақиқа"] if m else [])
            return " ".join(parts) or "0 дақиқа"
        if L == "ru":
            parts = ([f"{h} ч"] if h else []) + ([f"{m} мин"] if m else [])
            return " ".join(parts) or "0 мин"
        parts = ([f"{h}h"] if h else []) + ([f"{m}m"] if m else [])
        return " ".join(parts) or "0m"

    lines = [_GREET.get(L, _GREET["uz"]), ""]

    # Location
    loc = city or prayer_data.get("city", "")
    ctry = country or prayer_data.get("country", "")
    if loc:
        lines.append(f"📍 {loc}{', ' + ctry if ctry else ''}")
        lines.append("")

    # Gregorian date + Hijri date on separate lines
    greg = datetime.utcnow().strftime("%d.%m.%Y")
    _hijri_raw = prayer_data.get("hijri") or {}
    hijri = _hijri_raw.get("full", "") if isinstance(_hijri_raw, dict) else str(_hijri_raw)
    if not hijri:
        hijri = prayer_data.get("hijri_date", "")
    lines.append(f"📅 {greg}")
    if hijri:
        lines.append(f"🌙 {hijri}")
    lines.append("")

    # Weather
    if weather_data:
        temp = weather_data.get("temp_c")
        icon = weather_data.get("icon", "🌤")
        if temp is not None:
            lines.append(f"{icon} Ob-havo: {temp}°C" if L in ("uz","uz_cyr") else
                         f"{icon} Погода: {temp}°C" if L == "ru" else
                         f"{icon} Weather: {temp}°C")
    # AQI
    if aqi_data:
        aqi_val  = aqi_data.get("aqi", 0)
        aqi_icon = aqi_data.get("icon", "🌬")
        lines.append(f"{aqi_icon} Havo sifati: AQI {aqi_val}" if L in ("uz","uz_cyr") else
                     f"{aqi_icon} Качество воздуха: AQI {aqi_val}" if L == "ru" else
                     f"{aqi_icon} Air quality: AQI {aqi_val}")
    if weather_data or aqi_data:
        lines.append("")

    # Prayer times — one per line, with emoji
    prayers = prayer_data.get("prayers", [])
    prayer_rows = [p for p in prayers if p.get("key", "").lower() != "sunrise"]
    if prayer_rows:
        lines.append(_PRAY_HDR.get(L, _PRAY_HDR["uz"]))
        for p in prayer_rows:
            key   = p.get("key", "").lower()
            name  = _PRAYER_NOTIF_NAMES.get(key, {}).get(L) or key.capitalize()
            emoji = _PRAYER_EMOJI.get(key, "🕌")
            lines.append(f"{emoji} {name}: {p.get('time', '')}")
        lines.append("")

        # Next prayer + countdown
        if send_minute >= 0:
            next_p = None
            left   = 0
            for p in prayer_rows:
                pm = _time_to_min(p.get("time", ""))
                if pm > send_minute:
                    next_p = p
                    left   = pm - send_minute
                    break
            if not next_p:
                next_p = prayer_rows[0]
                pm     = _time_to_min(next_p.get("time", ""))
                left   = (1440 - send_minute) + pm
            if next_p:
                key  = next_p.get("key", "").lower()
                name = _PRAYER_NOTIF_NAMES.get(key, {}).get(L) or key.capitalize()
                lines.append(f"🕐 {_NEXT_LBL.get(L,'Keyingi namoz')}: {name}")
                lines.append(f"⏳ {_LEFT_LBL.get(L,'Qoldi')}: {_fmt_left(left)}")
                lines.append("")

    # Hadith
    if hadith_data and hadith_data.get("text"):
        import html as _html
        lines.append(_HADITH_HDR.get(L, _HADITH_HDR["uz"]))
        lines.append(_html.escape(str(hadith_data["text"])))
        lines.append(f"📖 {hadith_data.get('source', 'Sahih Muslim')}")
        lines.append("")

    lines.append(_BLESSING.get(L, _BLESSING["uz"]))

    return "\n".join(lines)


async def _process_user_daily_briefing(user: dict, utc_minutes: int, today_str: str):
    user_id       = user["user_id"]
    lang          = user["language"] or "uz"
    lat           = user["last_lat"]
    lon           = user["last_lon"]
    city          = user["last_city"] or ""
    tz_offset     = user.get("notif_tz_offset") or 0
    brief_time    = user.get("daily_briefing_time") or "04:00"
    briefing_sent = user.get("briefing_sent") or ""

    if briefing_sent == today_str:
        return

    try:
        bh, bm = brief_time.split(":")
        briefing_minute = int(bh) * 60 + int(bm)
    except Exception:
        briefing_minute = 4 * 60

    local_minute = (utc_minutes + tz_offset) % 1440
    if local_minute != briefing_minute:
        return

    print(f"[DAILY BRIEFING] uid={user_id} time={brief_time} tz={tz_offset} local={local_minute}", flush=True)

    try:
        from domain.prayer.service import prayer_service
        prayer_data = await prayer_service.get_prayer_data(lat, lon, lang, 3)
    except Exception as e:
        print(f"[DAILY BRIEFING FAILED] uid={user_id}: prayer fetch error: {e}", flush=True)
        return
    if not prayer_data:
        print(f"[DAILY BRIEFING FAILED] uid={user_id}: no prayer data", flush=True)
        return

    weather_data = None
    aqi_data     = None
    try:
        from domain.prayer.extras import fetch_weather, fetch_aqi
        results = await asyncio.gather(
            fetch_weather(lat, lon, lang),
            fetch_aqi(lat, lon, lang),
            return_exceptions=True,
        )
        weather_data = results[0] if not isinstance(results[0], Exception) else None
        aqi_data     = results[1] if not isinstance(results[1], Exception) else None
    except Exception:
        pass

    country = prayer_data.get("country", "") or ""
    if not city:
        city = prayer_data.get("city", "")

    hadith_data = _get_random_hadith(lang)

    msg = _format_daily_briefing_msg(
        lang, city, country, prayer_data,
        weather_data, aqi_data,
        hadith_data=hadith_data,
        send_minute=local_minute,
    )

    try:
        await _bot_notif.send_message(user_id, msg, parse_mode="HTML")
        print(f"[DAILY BRIEFING SENT] uid={user_id}", flush=True)
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("UPDATE users SET briefing_sent=? WHERE user_id=?", (today_str, user_id))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"[DAILY BRIEFING FAILED] uid={user_id}: {e}", flush=True)
        err = str(e).lower()
        if any(x in err for x in ("blocked", "deactivated", "not found", "chat not found")):
            try:
                c = sqlite3.connect(str(USERS_DB))
                c.execute("UPDATE users SET daily_briefing_enabled=0 WHERE user_id=?", (user_id,))
                c.commit(); c.close()
            except Exception:
                pass


async def _send_due_daily_briefings():
    if not _bot_notif:
        return
    now_utc     = datetime.utcnow()
    utc_minutes = now_utc.hour * 60 + now_utc.minute
    today_str   = now_utc.strftime("%Y-%m-%d")
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.row_factory = sqlite3.Row
        users = conn.execute("""
            SELECT user_id, language, last_lat, last_lon, last_city,
                   daily_briefing_time, notif_tz_offset, briefing_sent
            FROM users
            WHERE daily_briefing_enabled=1
              AND last_lat IS NOT NULL AND last_lon IS NOT NULL
        """).fetchall()
        conn.close()
        users = [dict(u) for u in users]
    except Exception as e:
        print(f"[DAILY BRIEFING] DB read error: {e}", flush=True)
        return
    for user in users:
        try:
            await _process_user_daily_briefing(user, utc_minutes, today_str)
        except Exception as e:
            print(f"[DAILY BRIEFING] Error uid={user.get('user_id')}: {e}", flush=True)
        await asyncio.sleep(0.05)


async def _notification_scheduler():
    """Background asyncio task — fires every 60 s. Never crashes the server."""
    global _SCHED_STATUS
    _SCHED_STATUS["running"] = True
    print("[SCHED] Scheduler started", flush=True)

    # Daily backup ticker (runs once per day)
    _last_backup_day: str = ""

    while True:
        try:
            tick_start = time.monotonic()
            now_utc    = datetime.utcnow()
            utc_min    = now_utc.hour * 60 + now_utc.minute
            today_str  = now_utc.strftime("%Y-%m-%d")

            # Daily backup (once per day at ~00:01 UTC)
            if today_str != _last_backup_day and utc_min >= 1:
                _backup_db()
                _last_backup_day = today_str

            print(f"[SCHED] tick={_SCHED_STATUS['ticks']} utc={utc_min}", flush=True)

            try:
                await _send_due_notifications()
            except Exception as e:
                _SCHED_STATUS["errors"] += 1
                _flog.error(f"Notification scheduler: {e}", exc_info=True)
                print(f"[SCHED] Notif error: {e}", flush=True)

            try:
                await _send_due_daily_briefings()
            except Exception as e:
                _SCHED_STATUS["errors"] += 1
                _flog.error(f"Briefing scheduler: {e}", exc_info=True)
                print(f"[SCHED] Brief error: {e}", flush=True)

            _SCHED_STATUS["ticks"]     += 1
            _SCHED_STATUS["last_tick"]  = now_utc.isoformat()

            # Webhook self-heal: every 10 ticks (~10 min) verify and re-set if missing
            if _bot and _SCHED_STATUS["ticks"] % 10 == 0:
                try:
                    wh = await _bot.get_webhook_info()
                    expected = f"{WEBHOOK_DOMAIN}/webhook/{BOT_TOKEN}"
                    if wh.url != expected:
                        await _bot.set_webhook(expected, drop_pending_updates=False)
                        print(f"[SCHED] Webhook re-set (was: {wh.url[-30:] or 'empty'})", flush=True)
                except Exception as wh_e:
                    print(f"[SCHED] Webhook check failed: {wh_e}", flush=True)

            # Sleep for the remainder of 60 s (drift-safe)
            elapsed = time.monotonic() - tick_start
            await asyncio.sleep(max(0, 60 - elapsed))
        except asyncio.CancelledError:
            raise
        except Exception as e:
            _SCHED_STATUS["errors"] += 1
            _flog.error(f"Scheduler tick crashed: {e}", exc_info=True)
            print(f"[SCHED] Tick crash (recovered): {e}", flush=True)
            try:
                await asyncio.sleep(60)
            except asyncio.CancelledError:
                raise


# ── Bot (webhook mode — only active when WEBAPP_URL is HTTPS) ──────────────
_bot = None
_dp  = None

def _is_production() -> bool:
    on_render  = os.getenv("RENDER", "").lower() == "true"
    local_wh   = os.getenv("LOCAL_WEBHOOK", "").lower() == "true"
    return bool((on_render or local_wh) and BOT_TOKEN)

async def _init_bot():
    global _bot, _dp
    import socket
    import aiohttp
    from aiogram import Bot, Dispatcher, F, types
    from aiogram.client.session.aiohttp import AiohttpSession
    from aiogram.filters import Command, CommandStart
    from aiogram.types import (
        InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo, BotCommand
    )

    _on_render = os.getenv("RENDER", "").lower() == "true"
    _proxy     = os.getenv("PROXY_URL", "").strip() or None

    if _proxy:
        session = AiohttpSession(proxy=_proxy)
        print(f"[OK] Bot proxy: {_proxy}", flush=True)
    elif _on_render:
        # Render.com — standard DNS, no bypass needed
        session = AiohttpSession()
        print("[OK] Bot session: Render (standard DNS)", flush=True)
    else:
        # Local dev — DNS bypass
        _TG_HOST = "api.telegram.org"
        _TG_IP   = "149.154.167.220"
        class _BypassResolver:
            async def resolve(self, host, port=0, family=socket.AF_INET):
                if host == _TG_HOST:
                    return [{"hostname": host, "host": _TG_IP,
                             "port": port, "family": socket.AF_INET,
                             "proto": 0, "flags": 0}]
                return await aiohttp.ThreadedResolver().resolve(host, port, family)
            async def close(self): pass
        session = AiohttpSession()
        session._connector_init["resolver"] = _BypassResolver()
        print(f"[OK] Bot DNS bypass: {_TG_HOST} → {_TG_IP}", flush=True)

    _bot = Bot(token=BOT_TOKEN, session=session)
    _dp  = Dispatcher()

    @_dp.message(CommandStart())
    async def cmd_start(message: types.Message):
        print(f"[START] STEP 1 — handler entered", flush=True)
        u    = message.from_user
        lang = u.language_code or "uz"
        print(f"[START] STEP 2 — user_id={u.id} lang={lang} @{u.username or ''}", flush=True)
        try:
            lang_norm = (lang.split("-")[0] or "uz").lower()
            print(f"[START] STEP 3 — building URL lang_norm={lang_norm}", flush=True)
            _wa     = BASE_DOMAIN + "/app"
            app_url = f"{_wa}?start=1&lang={lang_norm}&user_id={u.id}"
            print(f"[START] STEP 4 — app_url={app_url}", flush=True)
            btn_lbl = "🕌 Ilovani ochish | Open app"
            greet   = "Assalomu alaykum! IslamTimeWorldBot ishlayapti.\nAssalamu alaykum! IslamTimeWorldBot is ready."
            kb = InlineKeyboardMarkup(inline_keyboard=[[
                InlineKeyboardButton(
                    text=btn_lbl,
                    web_app=WebAppInfo(url=app_url),
                )
            ]])
            print(f"[START] STEP 5 — keyboard built, calling message.answer()", flush=True)
            await message.answer(greet, reply_markup=kb)
            print(f"[START] STEP 6 — SENT OK user_id={u.id}", flush=True)
        except Exception as e:
            print(f"[START] STEP 6 — SEND FAILED: {e}\n{traceback.format_exc()[-800:]}", flush=True)
            _flog.error(f"/start send uid={u.id}: {e}", exc_info=True)
            try:
                print(f"[START] STEP 7 — fallback plain text", flush=True)
                await message.answer("Assalomu alaykum! IslamTimeWorldBot ishlayapti.")
                print(f"[START] STEP 7 — fallback SENT OK", flush=True)
            except Exception as e2:
                print(f"[START] STEP 7 — fallback FAILED: {e2}\n{traceback.format_exc()[-400:]}", flush=True)

    @_dp.message(Command("stats"))
    async def cmd_stats(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Sizda ushbu buyruqdan foydalanish huquqi yo'q.")
            return
        s = _get_stats()
        if "error" in s:
            await message.answer(f"❌ {s['error']}")
            return
        txt  = "📊 <b>IslamTimeWorldBot Stats</b>\n\n"
        txt += f"👥 Jami: <b>{s['total']}</b>\n"
        txt += f"🆕 Bugun yangi: <b>{s['new_today']}</b>\n"
        txt += f"📱 Bugun faol: <b>{s['active_today']}</b>\n\n"
        txt += "🌐 <b>Tillar:</b>\n"
        for lang, cnt in s['by_lang']:
            txt += f"  {lang}: {cnt}\n"
        txt += "\n👤 <b>So'nggi 10:</b>\n"
        for fn, un, lg, jt in s['last_10']:
            un_str = f" @{un}" if un else ""
            txt += f"  {fn or '?'}{un_str} ({lg or '?'}) — {jt}\n"
        await message.answer(txt, parse_mode="HTML")

    @_dp.message(Command("reset"))
    async def cmd_reset(message: types.Message):
        _wa = BASE_DOMAIN + "/app"
        kb = InlineKeyboardMarkup(inline_keyboard=[[
            InlineKeyboardButton(
                text="🔄 Reset & Restart",
                web_app=WebAppInfo(url=f"{_wa}?reset=1"),
            )
        ]])
        await message.answer(
            "🔄 <b>Onboarding reset</b>\n\n"
            "Ilovani qayta boshlash uchun tugmani bosing.\n"
            "<i>Tap to clear saved settings and restart from Language screen.</i>",
            parse_mode="HTML",
            reply_markup=kb,
        )

    @_dp.message(Command("users"))
    async def cmd_users(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Sizda ushbu buyruqdan foydalanish huquqi yo'q.")
            return
        s = _get_stats()
        if "error" in s:
            await message.answer(f"❌ {s['error']}")
            return
        txt = f"👥 <b>So'nggi foydalanuvchilar:</b>\n\n"
        for fn, un, lg, jt in s["last_10"]:
            un_str = f" @{un}" if un else ""
            txt += f"  {fn or '?'}{un_str} [{lg or '?'}] — {jt}\n"
        await message.answer(txt, parse_mode="HTML")

    @_dp.message(Command("broadcast"))
    async def cmd_broadcast(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Sizda ushbu buyruqdan foydalanish huquqi yo'q.")
            return
        parts = message.text.split(maxsplit=1)
        if len(parts) < 2 or not parts[1].strip():
            await message.answer(
                "📢 <b>Broadcast:</b>\n<code>/broadcast Xabar matni</code>",
                parse_mode="HTML",
            )
            return
        text_to_send = parts[1].strip()
        try:
            conn = sqlite3.connect(str(USERS_DB))
            user_ids = [r[0] for r in conn.execute("SELECT user_id FROM users").fetchall()]
            conn.close()
        except Exception:
            user_ids = []
        if not user_ids:
            await message.answer("📭 Hali foydalanuvchi yo'q.")
            return
        status_msg = await message.answer(f"📤 {len(user_ids)} ta foydalanuvchiga yuborilmoqda...")
        sent = blocked = failed = 0
        for uid in user_ids:
            try:
                await _bot.send_message(uid, text_to_send, parse_mode="HTML")
                sent += 1
            except Exception as e:
                err = str(e).lower()
                if "blocked" in err or "deactivated" in err or "chat not found" in err:
                    blocked += 1
                else:
                    failed += 1
            await asyncio.sleep(0.05)
        await _bot.edit_message_text(
            f"✅ <b>Broadcast yakunlandi</b>\n\n"
            f"📤 Yuborildi: {sent}\n🚫 Bloklangan: {blocked}\n❌ Xatolik: {failed}",
            chat_id=message.chat.id, message_id=status_msg.message_id,
            parse_mode="HTML",
        )

    @_dp.message(Command("testbrief"))
    async def cmd_testbrief(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Sizda ushbu buyruqdan foydalanish huquqi yo'q.")
            return
        uid = message.from_user.id
        try:
            conn = sqlite3.connect(str(USERS_DB))
            conn.row_factory = sqlite3.Row
            row = conn.execute(
                "SELECT user_id, language, last_lat, last_lon, last_city, notif_tz_offset "
                "FROM users WHERE user_id=?", (uid,)
            ).fetchone()
            conn.close()
        except Exception as e:
            await message.answer(f"❌ DB error: {e}")
            return
        if not row or row["last_lat"] is None:
            await message.answer("❌ Joylashuv saqlanmagan. Avval ilovada joylashuvni kiriting.")
            return
        user = dict(row)
        user.update({
            "daily_briefing_time": "00:00",
            "briefing_sent": "",
        })
        now_utc     = datetime.utcnow()
        utc_minutes = now_utc.hour * 60 + now_utc.minute
        tz_offset   = user.get("notif_tz_offset") or 0
        # Override: force local_minute == briefing_minute by setting briefing_minute = local_minute
        local_minute = (utc_minutes + tz_offset) % 1440
        user["daily_briefing_time"] = f"{local_minute // 60:02d}:{local_minute % 60:02d}"
        await message.answer("⏳ Test briefing yuborilmoqda...")
        try:
            await _process_user_daily_briefing(user, utc_minutes, "test-" + now_utc.strftime("%H%M%S"))
            await message.answer("✅ Test briefing yuborildi!")
        except Exception as e:
            await message.answer(f"❌ Xatolik: {e}")

    @_dp.message(Command("dbcheck"))
    async def cmd_dbcheck(message: types.Message):
        print(f"[CMD] RECEIVED: /dbcheck from uid={message.from_user.id}", flush=True)
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Ruxsat yo'q.")
            return
        uid = message.from_user.id
        try:
            conn = sqlite3.connect(str(USERS_DB))
            conn.row_factory = sqlite3.Row
            row = conn.execute(
                "SELECT user_id, notif_enabled, notif_timing, notif_tz_offset, "
                "last_lat, last_lon, last_city, last_active FROM users WHERE user_id=?",
                (uid,)
            ).fetchone()
            total = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            notif_total = conn.execute(
                "SELECT COUNT(*) FROM users WHERE notif_enabled=1 AND last_lat IS NOT NULL"
            ).fetchone()[0]
            conn.close()
        except Exception as e:
            await message.answer(f"❌ DB xatolik: {e}")
            return
        if not row:
            await message.answer(
                f"❌ <b>Sizning user_id={uid} DB da topilmadi!</b>\n\n"
                f"Ilovani oching → namoz vaqtlariga kiring → joylashuvni ruxsat bering.\n"
                f"Keyin sozlamalarda push-ni yoqing.",
                parse_mode="HTML"
            )
            return
        r = dict(row)
        lat_str  = f"{r['last_lat']:.4f}" if r['last_lat'] is not None else "NULL ❌"
        lon_str  = f"{r['last_lon']:.4f}" if r['last_lon'] is not None else "NULL ❌"
        en_str   = "✅ Yoqilgan" if r['notif_enabled'] else "❌ O'chirilgan"
        txt = (
            f"🗄 <b>DB holati</b>\n\n"
            f"👤 user_id: <code>{r['user_id']}</code>\n"
            f"🔔 notif_enabled: <b>{en_str}</b>\n"
            f"⏱ timing: <code>{r['notif_timing']}</code>\n"
            f"🌍 tz_offset: <b>{r['notif_tz_offset']} daq</b>\n"
            f"📍 lat: <code>{lat_str}</code>\n"
            f"📍 lon: <code>{lon_str}</code>\n"
            f"🏙 city: <b>{r['last_city'] or '—'}</b>\n"
            f"🕐 last_active: <b>{r['last_active']}</b>\n\n"
            f"📊 Jami foydalanuvchilar: <b>{total}</b>\n"
            f"🔔 Bildirishnoma tayyor: <b>{notif_total}</b>"
        )
        await message.answer(txt, parse_mode="HTML")

    @_dp.message(Command("testnotif"))
    async def cmd_testnotif(message: types.Message):
        print(f"[CMD] RECEIVED: /testnotif from uid={message.from_user.id}", flush=True)
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Ruxsat yo'q.")
            return
        uid = message.from_user.id
        try:
            conn = sqlite3.connect(str(USERS_DB))
            conn.row_factory = sqlite3.Row
            row = conn.execute(
                "SELECT user_id, language, last_lat, last_lon, last_city, "
                "notif_enabled, notif_timing, notif_tz_offset FROM users WHERE user_id=?",
                (uid,)
            ).fetchone()
            conn.close()
        except Exception as e:
            await message.answer(f"❌ DB xatolik: {e}")
            return
        if not row:
            await message.answer("❌ DB da topilmadingiz. Avval ilovani oching va joylashuvni ruxsat bering.")
            return
        r = dict(row)
        if not r["last_lat"]:
            await message.answer("❌ Joylashuv DB da yo'q (last_lat=NULL). Avval namoz ekraniga kiring.")
            return
        try:
            msg = _format_notification(r["language"] or "uz", "isha", "21:30", r["last_city"] or "", 0)
            await _bot_notif.send_message(uid, msg, parse_mode="HTML")
            await message.answer("✅ Test bildirishnoma yuborildi! Yuqoridagi xabarni tekshiring.")
        except Exception as e:
            await message.answer(f"❌ Yuborish xatosi: {e}")

    # ── /health ───────────────────────────────────────────────────────────────
    @_dp.message(Command("health"))
    async def cmd_health_bot(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Ruxsat yo'q.")
            return
        uptime_s = int(time.monotonic() - _START_TIME)
        h, r = divmod(uptime_s, 3600); m, s = divmod(r, 60)
        try:
            conn = _db_connect(); conn.row_factory = sqlite3.Row
            cnt   = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            bcnt  = conn.execute("SELECT COUNT(*) FROM users WHERE daily_briefing_enabled=1").fetchone()[0]
            ncnt  = conn.execute("SELECT COUNT(*) FROM users WHERE notif_enabled=1 AND last_lat IS NOT NULL").fetchone()[0]
            conn.close()
            db_str = f"✅ OK · {cnt} users · {bcnt} briefing ON · {ncnt} notif ON"
        except Exception as e:
            db_str = f"❌ {e}"
        sched_ok  = _SCHED_STATUS["running"]
        sched_str = (f"✅ Running · ticks={_SCHED_STATUS['ticks']} · errors={_SCHED_STATUS['errors']}"
                     if sched_ok else "❌ Not running")
        bot_str   = "✅ Webhook active" if _bot else "⚠️ Not initialized"
        wh_url    = (_WEBHOOK_INFO.get("url") or "?")
        wh_ok     = "✅" if _WEBHOOK_INFO.get("verified") else "⚠️"
        await message.answer(
            f"🏥 <b>IslamTimeWorldBot Health</b>\n\n"
            f"⏱ Uptime: <b>{h}h {m}m {s}s</b>\n"
            f"🤖 Bot: {bot_str}\n"
            f"📅 Scheduler: {sched_str}\n"
            f"🗄 DB: {db_str}\n"
            f"🔗 Webhook: {wh_ok} <code>{wh_url[-50:]}</code>",
            parse_mode="HTML",
        )

    # ── /restartinfo ──────────────────────────────────────────────────────────
    @_dp.message(Command("restartinfo"))
    async def cmd_restartinfo(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Ruxsat yo'q.")
            return
        uptime_s = int(time.monotonic() - _START_TIME)
        h, r = divmod(uptime_s, 3600); m, s = divmod(r, 60)
        started = _START_DT.strftime("%Y-%m-%d %H:%M:%S UTC")
        lt      = _SCHED_STATUS.get("last_tick") or "—"
        await message.answer(
            f"🔄 <b>Restart Info</b>\n\n"
            f"🚀 Started: <b>{started}</b>\n"
            f"⏱ Uptime: <b>{h}h {m}m {s}s</b>\n"
            f"📊 Ticks: <b>{_SCHED_STATUS['ticks']}</b>\n"
            f"⚠️ Sched errors: <b>{_SCHED_STATUS['errors']}</b>\n"
            f"🕐 Last tick: <code>{lt[:19]}</code>\n"
            f"✅ Webhook verified: <b>{'Yes' if _WEBHOOK_INFO.get('verified') else 'No'}</b>",
            parse_mode="HTML",
        )

    # ── /logs ─────────────────────────────────────────────────────────────────
    @_dp.message(Command("logs"))
    async def cmd_logs(message: types.Message):
        if message.from_user.id not in ADMIN_IDS:
            await message.answer("⛔ Ruxsat yo'q.")
            return
        try:
            if _LOG_FILE.exists():
                lines = _LOG_FILE.read_text(encoding="utf-8", errors="replace").splitlines()
                last  = "\n".join(lines[-30:]) if lines else "(empty)"
            else:
                last = "(no error log yet — all good! 🎉)"
        except Exception as e:
            last = f"Read error: {e}"
        await message.answer(
            f"📋 <b>Last errors (server_err.log):</b>\n<pre>{last[-3500:]}</pre>",
            parse_mode="HTML",
        )

    @_dp.message(F.web_app_data)
    async def on_webapp_data(message: types.Message):
        try:
            data = json.loads(message.web_app_data.data)
            action = data.get("action")
            uid = message.from_user.id
            if action == "set_language":
                lang = data.get("lang", "uz")
                try:
                    c = sqlite3.connect(str(USERS_DB))
                    c.execute("UPDATE users SET language=? WHERE user_id=?", (lang, uid))
                    c.commit(); c.close()
                    print(f"[LANG] uid={uid} language={lang}", flush=True)
                except Exception:
                    pass
                await message.answer(f"✅ Til saqlandi: <b>{lang}</b>", parse_mode="HTML")
            elif action == "sync_settings":
                lang = data.get("lang", "")
                if lang:
                    try:
                        c = sqlite3.connect(str(USERS_DB))
                        c.execute("UPDATE users SET language=? WHERE user_id=?", (lang, uid))
                        c.commit(); c.close()
                        print(f"[LANG] sync uid={uid} language={lang}", flush=True)
                    except Exception:
                        pass
        except Exception:
            pass

    print("[OK] ADMIN HANDLERS LOADED: health restartinfo logs dbcheck testnotif testbrief", flush=True)

    try:
        await _bot.set_my_commands([
            BotCommand(command="start", description="🕌 IslamTimeWorldBot ni ochish"),
            BotCommand(command="reset", description="🔄 Sozlamalarni qayta boshlash"),
        ])
        admin_cmds = [
            BotCommand(command="start",       description="🕌 IslamTimeWorldBot ni ochish"),
            BotCommand(command="health",      description="🏥 Bot va server holati"),
            BotCommand(command="restartinfo", description="🔄 Uptime va restart ma'lumotlari"),
            BotCommand(command="users",       description="👥 Foydalanuvchilar ro'yxati"),
            BotCommand(command="dbcheck",     description="🗄 DB holati"),
            BotCommand(command="testbrief",   description="🌤 Test daily briefing"),
            BotCommand(command="testnotif",   description="🔔 Test bildirishnoma"),
            BotCommand(command="logs",        description="📋 So'nggi xatolar"),
            BotCommand(command="broadcast",   description="📢 Barcha userlarga xabar"),
            BotCommand(command="reset",       description="🔄 Sozlamalarni qayta boshlash"),
        ]
        from aiogram.types import BotCommandScopeChat
        for admin_id in ADMIN_IDS:
            try:
                await _bot.set_my_commands(admin_cmds, scope=BotCommandScopeChat(chat_id=admin_id))
            except Exception:
                pass
        print("[OK] set_my_commands done", flush=True)
    except Exception as e:
        print(f"[WARN] set_my_commands failed: {e}", flush=True)

    if WEBHOOK_SECRET:
        if not re.fullmatch(r"[A-Za-z0-9_-]{8,256}", WEBHOOK_SECRET):
            raise ValueError("TELEGRAM_WEBHOOK_SECRET must be 8-256 URL-safe characters")
        webhook_url = f"{WEBHOOK_DOMAIN}/webhook"
    else:
        webhook_url = f"{WEBHOOK_DOMAIN}/webhook/{BOT_TOKEN}"
        print("[WARN] Legacy token-in-URL webhook active. Rotate exposed bot token and configure TELEGRAM_WEBHOOK_SECRET.", flush=True)
    print("[BOT] Webhook configured (secret redacted)", flush=True)
    print(f"[BOT] WebApp URL:  {WEBAPP_URL}", flush=True)
    try:
        webhook_options = {"drop_pending_updates": False}
        if WEBHOOK_SECRET:
            webhook_options["secret_token"] = WEBHOOK_SECRET
        await _bot.set_webhook(webhook_url, **webhook_options)
        print(f"[OK] webhook set OK", flush=True)
    except Exception as e:
        _flog.error(f"set_webhook failed: {e}", exc_info=True)
        print(f"[WARN] set_webhook failed (handlers still active): {e}", flush=True)

    # Verify webhook via getWebhookInfo
    try:
        wh_info = await _bot.get_webhook_info()
        _WEBHOOK_INFO["url"]      = wh_info.url
        _WEBHOOK_INFO["set_at"]   = datetime.utcnow().isoformat()
        _WEBHOOK_INFO["verified"] = (wh_info.url == webhook_url)
        pending = wh_info.pending_update_count or 0
        print(f"[OK] Webhook verified: match={_WEBHOOK_INFO['verified']} pending={pending}", flush=True)
    except Exception as e:
        print(f"[WARN] Webhook verify failed: {e}", flush=True)


def _scheduler_enabled() -> bool:
    """Safety gate: the notification scheduler (which can send real Telegram
    messages via a real BOT_TOKEN) only runs automatically in production.

    Production is detected the same way _is_production() does (Render sets
    RENDER=true automatically) — this changes NO production behavior.

    For local development/QA, it is disabled by default so restarting the
    server for testing can never again trigger a real send (see the
    incident this was added for). Set ENABLE_SCHEDULER=true explicitly to
    opt back in for a deliberate local scheduler test.
    """
    if os.getenv("ISLAMTIME_QA_MODE") == "1":
        return False
    explicit = os.getenv("ENABLE_SCHEDULER", "").lower()
    if explicit in ("true", "false"):
        return explicit == "true"
    return _is_production()


@asynccontextmanager
async def lifespan(app: FastAPI):
    _init_users_db()
    if os.getenv("ISLAMTIME_QA_MODE") != "1":
        _backup_db()                                  # production/local operational backup
    scheduler_on = _scheduler_enabled()
    if scheduler_on:
        await _init_notif_bot()                       # only when the scheduler can actually run
    else:
        print("[SCHED] Notification scheduler DISABLED (not production; "
              "set ENABLE_SCHEDULER=true to force it on for a local test)", flush=True)
    if os.getenv("ISLAMTIME_QA_MODE") != "1" and _is_production():
        await _init_bot()                             # webhook + commands (prod only)
    notif_task = asyncio.create_task(_notification_scheduler()) if scheduler_on else None
    from domain.ramadan.announcements import refresh_loop
    moon_task = asyncio.create_task(refresh_loop()) if scheduler_on else None
    print(f"[OK] Server ready — uptime tracking started", flush=True)
    print("[OK] Application startup complete", flush=True)
    yield
    if moon_task:
        moon_task.cancel()
        try:
            await moon_task
        except asyncio.CancelledError:
            pass
    if notif_task:
        notif_task.cancel()
        try:
            await notif_task
        except asyncio.CancelledError:
            pass
    if _bot:
        # On Render: keep webhook alive so a new deploy re-uses it immediately.
        # On local dev: delete to avoid leaving a dead tunnel URL in Telegram.
        if not os.getenv("RENDER", ""):
            await _bot.delete_webhook()
        await _bot.session.close()
    if _bot_notif and _bot_notif is not _bot:
        try:
            await _bot_notif.session.close()
        except Exception:
            pass


# ── App ────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="IslamTimeWorldBot WebApp",
    docs_url="/docs",
    redoc_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ── Static assets ──────────────────────────────────────────────────────────
app.mount("/css",    StaticFiles(directory=str(WEBAPP_DIR / "css")),    name="css")
app.mount("/js",     StaticFiles(directory=str(WEBAPP_DIR / "js")),     name="js")
app.mount("/data",   StaticFiles(directory=str(WEBAPP_DIR / "data")),   name="webapp_data")
app.mount("/assets", StaticFiles(directory=str(WEBAPP_DIR / "assets")), name="assets")
app.mount("/vendor", StaticFiles(directory=str(WEBAPP_DIR / "vendor")), name="vendor")

# ── TWA / Android Digital Asset Links ─────────────────────────────────────
@app.get("/.well-known/assetlinks.json")
async def assetlinks():
    sha256 = os.getenv("TWA_SHA256_FINGERPRINT", "")
    if not sha256:
        return JSONResponse(
            status_code=404,
            content={"error": "TWA_SHA256_FINGERPRINT env var not set"},
        )
    return JSONResponse(
        content=[{
            "relation": ["delegate_permission/common.handle_all_urls"],
            "target": {
                "namespace": "android_app",
                "package_name": os.getenv("TWA_PACKAGE_NAME", "com.islamtimeworld.app"),
                "sha256_cert_fingerprints": [sha256],
            },
        }],
        headers={"Cache-Control": "public, max-age=3600"},
    )

@app.get("/manifest.json")
async def pwa_manifest():
    return FileResponse(
        str(WEBAPP_DIR / "manifest.json"),
        media_type="application/manifest+json",
        headers={"Cache-Control": "public, max-age=3600"},
    )

# Browsers, bookmarks, search engines and link previews request these at the root.
@app.get("/favicon.ico")
@app.get("/favicon-16x16.png")
@app.get("/favicon-32x32.png")
@app.get("/favicon-48x48.png")
@app.get("/apple-touch-icon.png")
@app.get("/apple-touch-icon-precomposed.png")
async def root_icon(request: Request):
    name = request.url.path.lstrip("/").replace("-precomposed", "")
    return FileResponse(
        str(WEBAPP_DIR / name),
        headers={"Cache-Control": "public, max-age=86400"},
    )

@app.get("/sw.js")
async def service_worker():
    return FileResponse(
        str(WEBAPP_DIR / "sw.js"),
        media_type="application/javascript",
        headers={"Cache-Control": "no-cache, no-store, must-revalidate", "Service-Worker-Allowed": "/"},
    )

# ── Play Store legal pages ─────────────────────────────────────────────────
@app.get("/privacy")
async def privacy_policy():
    return FileResponse(
        str(WEBAPP_DIR / "privacy.html"),
        headers={"Cache-Control": "public, max-age=86400"},
    )

@app.get("/terms")
async def terms_of_service():
    return FileResponse(
        str(WEBAPP_DIR / "terms.html"),
        headers={"Cache-Control": "public, max-age=86400"},
    )

# ── Landing page (public) ──────────────────────────────────────────────────
@app.get("/")
async def landing():
    return FileResponse(
        str(WEBAPP_DIR / "landing.html"),
        headers={
            "Cache-Control": "no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache",
        },
    )

# ── Telegram WebApp entry point ────────────────────────────────────────────
@app.get("/app")
async def webapp():
    return FileResponse(
        str(WEBAPP_DIR / "index.html"),
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma":        "no-cache",
            "Expires":       "0",
        },
    )

# ── Dev test pages ─────────────────────────────────────────────────────────
@app.get("/test")
async def test_page():
    return FileResponse(str(WEBAPP_DIR / "test_integration.html"))

@app.get("/prayer-test")
async def prayer_test_page():
    return FileResponse(str(WEBAPP_DIR / "prayer_test.html"))

# ── Health check ───────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    """Public liveness only: never leak secret URLs, user counts or internals."""
    return JSONResponse(
        {"status": "ok", "service": "IslamTimeWorldBot"},
        headers={"Cache-Control": "no-store"},
    )


# ── Telegram Bot Webhook ──────────────────────────────────────────────────
@app.post("/webhook")
@app.post("/webhook/{token}")
async def telegram_webhook(request: Request, token: str | None = None):
    if WEBHOOK_SECRET:
        # Reject the legacy token-in-path endpoint once a secret is configured.
        authorized = (
            token is None
            and secrets.compare_digest(
                request.headers.get("X-Telegram-Bot-Api-Secret-Token", ""), WEBHOOK_SECRET
            )
        )
    else:
        authorized = bool(token and BOT_TOKEN and secrets.compare_digest(token, BOT_TOKEN))
    if not authorized:
        return JSONResponse({"error": "forbidden"}, status_code=403)

    try:
        data = await request.json()
    except Exception as e:
        print(f"[WH] JSON parse error: {e}", flush=True)
        return {"ok": True}

    update_id = data.get("update_id", "?")
    msg       = data.get("message") or {}
    txt       = (msg.get("text") or "").strip()
    print(f"[WH] RECV update_id={update_id} txt={txt[:50]!r} bot={_bot is not None} dp={_dp is not None}", flush=True)

    # ── Pre-track user on /start (before dispatcher) ──────────────────────
    if txt == "/start" or txt.startswith("/start "):
        from_u  = msg.get("from") or {}
        user_id = from_u.get("id")
        lang    = from_u.get("language_code") or "uz"
        print(f"[START] DETECTED user_id={user_id} lang={lang} chat_id={msg.get('chat',{}).get('id')}", flush=True)
        if user_id:
            try:
                _track_user(user_id, from_u.get("username") or "",
                            from_u.get("first_name") or "", lang)
            except Exception as te:
                print(f"[START] track error: {te}", flush=True)

    # ── All updates → aiogram dispatcher (handles /start via cmd_start) ────
    if _bot and _dp:
        from aiogram.types import Update
        try:
            update   = Update.model_validate(data)
            uid      = "?"
            upd_type = "unknown"
            if update.message:
                uid      = update.message.from_user.id if update.message.from_user else "?"
                upd_type = f"msg:{(update.message.text or '')[:30]}"
            elif update.callback_query:
                upd_type = "callback"
            elif update.web_app_data:
                upd_type = "web_app_data"
            print(f"[WH] dispatch update_id={update_id} uid={uid} type={upd_type}", flush=True)
            await _dp.feed_update(_bot, update)
        except Exception as e:
            _flog.error(f"[WH] feed_update: {e}", exc_info=True)
            print(f"[WH] feed_update ERROR: {e}\n{traceback.format_exc()[-500:]}", flush=True)
    else:
        # Emergency: dispatcher not ready — use _bot_notif for /start only
        print(f"[WH] WARN bot={_bot is not None} dp={_dp is not None} — dispatcher not ready", flush=True)
        if (txt == "/start" or txt.startswith("/start ")) and _bot_notif:
            chat_id = msg.get("chat", {}).get("id")
            user_id = (msg.get("from") or {}).get("id")
            if chat_id:
                try:
                    from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo
                    ts  = int(time.time())
                    _wa = BASE_DOMAIN + "/app"
                    kb  = InlineKeyboardMarkup(inline_keyboard=[[
                        InlineKeyboardButton(text="🕌 Ilovani ochish",
                                             web_app=WebAppInfo(url=f"{_wa}?v=94&start=1&t={ts}&user_id={user_id}"))
                    ]])
                    await _bot_notif.send_message(chat_id, "Assalomu alaykum! IslamTimeWorldBot ishlayapti.", reply_markup=kb)
                    print(f"[START] emergency fallback sent to {chat_id}", flush=True)
                except Exception as ef:
                    print(f"[START] emergency fallback error: {ef}\n{traceback.format_exc()[-400:]}", flush=True)

    return {"ok": True}


def _verify_telegram_init_data(init_data: str, expected_user_id: int | None = None, max_age_seconds: int = 86400):
    """Validate Telegram WebApp initData and optionally bind it to one user ID."""
    if not BOT_TOKEN or not init_data:
        return None
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = pairs.pop("hash", "")
        if not received_hash:
            return None

        auth_date_raw = pairs.get("auth_date", "")
        auth_date = int(auth_date_raw)
        now = int(time.time())
        if auth_date <= 0 or auth_date > now + 60 or now - auth_date > max_age_seconds:
            return None

        data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
        secret_key = hmac.new(
            b"WebAppData",
            BOT_TOKEN.encode("utf-8"),
            hashlib.sha256,
        ).digest()
        calculated_hash = hmac.new(
            secret_key,
            data_check_string.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(calculated_hash, received_hash):
            return None

        user = {}
        raw_user = pairs.get("user", "")
        if raw_user:
            user = json.loads(raw_user)
        if expected_user_id is not None and int(user.get("id", 0)) != int(expected_user_id):
            return None
        return {"user": user, "auth_date": auth_date}
    except Exception:
        return None


def _telegram_request_is_authorized(request: Request, expected_user_id: int) -> bool:
    init_data = request.headers.get("X-Telegram-Init-Data", "")
    return _verify_telegram_init_data(init_data, expected_user_id) is not None


def _admin_rest_authorized(request: Request, admin_id: int) -> bool:
    if not admin_id or admin_id not in ADMIN_IDS:
        return False
    if _telegram_request_is_authorized(request, admin_id):
        return True
    supplied = request.headers.get("X-Admin-API-Key", "")
    return bool(ADMIN_API_SECRET and supplied and secrets.compare_digest(supplied, ADMIN_API_SECRET))


# ── User Location API ─────────────────────────────────────────────────────
@app.get("/api/user/location")
async def api_get_user_location(request: Request, user_id: int = Query(...)):
    if not _telegram_request_is_authorized(request, user_id):
        return JSONResponse({"error": "unauthorized"}, status_code=401)
    try:
        conn = sqlite3.connect(str(USERS_DB))
        row = conn.execute(
            "SELECT last_lat, last_lon, last_city FROM users WHERE user_id=?",
            (user_id,)
        ).fetchone()
        conn.close()
        if row and row[0] is not None and row[1] is not None:
            return {"lat": row[0], "lon": row[1], "city": row[2] or ""}
        return {"lat": None, "lon": None, "city": ""}
    except Exception as e:
        print(f"[WARN] api_get_user_location: {e}", flush=True)
        return {"lat": None, "lon": None, "city": ""}


@app.post("/api/user/location")
async def api_save_user_location(request: Request):
    try:
        data    = await request.json()
        user_id = int(data.get("user_id", 0))
        lat     = float(data.get("lat", 0))
        lon     = float(data.get("lon", 0))
        city    = str(data.get("city", ""))
        if not user_id:
            return {"ok": False, "error": "missing user_id"}
        if not _telegram_request_is_authorized(request, user_id):
            return JSONResponse({"error": "unauthorized"}, status_code=401)
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            return JSONResponse({"error": "invalid coordinates"}, status_code=400)
        print("[LOC] Authenticated user's location updated", flush=True)
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("""
            INSERT INTO users (user_id, joined_at, last_active, last_lat, last_lon, last_city)
            VALUES (?, datetime('now'), datetime('now'), ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                last_lat=excluded.last_lat,
                last_lon=excluded.last_lon,
                last_city=excluded.last_city,
                last_active=excluded.last_active
        """, (user_id, lat, lon, city))
        conn.commit()
        conn.close()
        return {"ok": True}
    except Exception:
        print("[WARN] api_save_user_location failed", flush=True)
        return JSONResponse({"error": "location_update_failed"}, status_code=500)


# ── Nearby mosques (server-side Overpass proxy with fallback) ──────────────
_MOSQUE_API_CACHE: dict[tuple, tuple[float, dict]] = {}

@app.get("/api/mosques/nearby")
async def api_nearby_mosques(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    radius: int = Query(10000, ge=500, le=50000),
):
    import aiohttp as _aiohttp
    import math as _math

    cache_key = (round(float(lat), 3), round(float(lon), 3), int(radius))
    cached = _MOSQUE_API_CACHE.get(cache_key)
    now = time.monotonic()
    if cached and now - cached[0] < 120:
        return JSONResponse(
            cached[1],
            headers={"Cache-Control": "public, max-age=120", "X-IslamTime-Cache": "HIT"},
        )

    google_key = os.getenv("GOOGLE_PLACES_API_KEY") or os.getenv("GOOGLE_MAPS_API_KEY")
    if google_key:
        try:
            async with _aiohttp.ClientSession(timeout=_aiohttp.ClientTimeout(total=5)) as session:
                async with session.post("https://places.googleapis.com/v1/places:searchNearby",
                    headers={"X-Goog-Api-Key": google_key, "X-Goog-FieldMask": "places.id,places.displayName,places.location,places.formattedAddress"},
                    json={"includedTypes": ["mosque"], "maxResultCount": 20, "rankPreference": "DISTANCE",
                          "locationRestriction": {"circle": {"center": {"latitude": lat, "longitude": lon}, "radius": radius}}}) as response:
                    if response.status == 200:
                        rows = (await response.json()).get("places", [])
                        elements = [{"type": "google", "id": r["id"], "lat": r["location"]["latitude"], "lon": r["location"]["longitude"],
                                     "tags": {"name": r.get("displayName", {}).get("text", "Mosque"), "addr:full": r.get("formattedAddress", "")}}
                                    for r in rows if r.get("id") and r.get("location")]
                        if elements:
                            return JSONResponse({"elements": elements, "provider": "google_places", "radius": radius, "lat": lat, "lon": lon},
                                                headers={"Cache-Control": "no-store"})
        except Exception as exc:
            print(f"[WARN] Google Places: {type(exc).__name__}", flush=True)

    # Small query: the old 12-clause node/way/relation version regularly
    # exceeded the mobile client's timeout on public Overpass instances.
    query = f"""[out:json][timeout:7];
(
  nwr["amenity"="mosque"](around:{radius},{lat},{lon});
  nwr["amenity"="place_of_worship"]["religion"="muslim"](around:{radius},{lat},{lon});
  nwr["building"="mosque"](around:{radius},{lat},{lon});
);
out center tags;""".strip()

    endpoints = (
        "https://overpass-api.de/api/interpreter",
        "https://overpass.private.coffee/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
        "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    )
    headers = {
        "User-Agent": "IslamTimeWorld/1.0 (nearby-mosques; https://islamtimeworld.com)",
        "Accept": "application/json",
    }
    timeout = _aiohttp.ClientTimeout(total=9, connect=4, sock_read=8)
    errors: list[str] = []

    async def _fetch_one(session, endpoint):
        try:
            async with session.post(
                endpoint,
                data={"data": query},
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            ) as response:
                if response.status != 200:
                    return None, f"{endpoint}: HTTP {response.status}"
                payload = await response.json(content_type=None)
                elements = payload.get("elements")
                if not isinstance(elements, list):
                    return None, f"{endpoint}: invalid payload"
                return {
                    "elements": elements,
                    "provider": endpoint,
                    "radius": radius,
                    "lat": lat,
                    "lon": lon,
                }, None
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            return None, f"{endpoint}: {type(exc).__name__}"

    empty_payload = None
    async with _aiohttp.ClientSession(timeout=timeout, headers=headers) as session:
        tasks = [asyncio.create_task(_fetch_one(session, endpoint)) for endpoint in endpoints]
        try:
            for future in asyncio.as_completed(tasks, timeout=10):
                payload, error = await future
                if payload is not None and not payload["elements"]:
                    empty_payload = payload
                    continue
                if payload is not None:
                    _MOSQUE_API_CACHE[cache_key] = (time.monotonic(), payload)
                    for task in tasks:
                        if not task.done():
                            task.cancel()
                    await asyncio.gather(*tasks, return_exceptions=True)
                    return JSONResponse(
                        payload,
                        headers={"Cache-Control": "public, max-age=120", "X-IslamTime-Cache": "MISS"},
                    )
                if error:
                    errors.append(error)
        except asyncio.TimeoutError:
            errors.append("all providers: timeout")
        finally:
            for task in tasks:
                if not task.done():
                    task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)

    # Last-resort bounded Nominatim fallback. This only runs when all
    # Overpass providers fail, avoiding a permanently broken Nearby screen.
    try:
        lat_delta = max(0.01, radius / 111_320.0)
        lon_scale = max(0.2, _math.cos(_math.radians(lat)))
        lon_delta = max(0.01, radius / (111_320.0 * lon_scale))
        viewbox = f"{lon-lon_delta},{lat+lat_delta},{lon+lon_delta},{lat-lat_delta}"
        params = {
            "q": "mosque",
            "format": "jsonv2",
            "addressdetails": "1",
            "extratags": "1",
            "namedetails": "1",
            "limit": "20",
            "bounded": "1",
            "viewbox": viewbox,
        }
        fallback_timeout = _aiohttp.ClientTimeout(total=7, connect=3, sock_read=6)
        async with _aiohttp.ClientSession(timeout=fallback_timeout, headers=headers) as session:
            async with session.get(
                "https://nominatim.openstreetmap.org/search", params=params
            ) as response:
                if response.status == 200:
                    rows = await response.json(content_type=None)
                    elements = []
                    for row in rows if isinstance(rows, list) else []:
                        try:
                            rlat = float(row.get("lat"))
                            rlon = float(row.get("lon"))
                        except Exception:
                            continue
                        address = row.get("address") or {}
                        extra = row.get("extratags") or {}
                        names = row.get("namedetails") or {}
                        display = str(row.get("display_name") or "")
                        name = (
                            names.get("name")
                            or names.get("name:en")
                            or display.split(",")[0]
                            or "Mosque"
                        )
                        elements.append({
                            "type": row.get("osm_type", "node"),
                            "id": row.get("osm_id"),
                            "lat": rlat,
                            "lon": rlon,
                            "tags": {
                                "name": name,
                                "name:en": names.get("name:en", ""),
                                "name:ar": names.get("name:ar", ""),
                                "name:pl": names.get("name:pl", ""),
                                "name:ru": names.get("name:ru", ""),
                                "addr:street": address.get("road", ""),
                                "addr:housenumber": address.get("house_number", ""),
                                "phone": extra.get("phone", ""),
                                "contact:phone": extra.get("contact:phone", ""),
                                "website": extra.get("website", ""),
                                "contact:website": extra.get("contact:website", ""),
                                "opening_hours": extra.get("opening_hours", ""),
                            },
                        })
                    if elements:
                        payload = {
                            "elements": elements,
                            "provider": "nominatim.openstreetmap.org",
                            "radius": radius,
                            "lat": lat,
                            "lon": lon,
                            "fallback": True,
                        }
                        _MOSQUE_API_CACHE[cache_key] = (time.monotonic(), payload)
                        return JSONResponse(
                            payload,
                            headers={
                                "Cache-Control": "public, max-age=120",
                                "X-IslamTime-Cache": "MISS",
                                "X-IslamTime-Fallback": "Nominatim",
                            },
                        )
                errors.append(f"Nominatim: HTTP {response.status}")
    except Exception as exc:
        errors.append(f"Nominatim: {type(exc).__name__}")

    if empty_payload is not None:
        return JSONResponse(empty_payload, headers={"Cache-Control": "no-store"})

    print(f"[WARN] nearby mosques failed: {'; '.join(errors)}", flush=True)
    return JSONResponse(
        {"elements": [], "error": "mosque_provider_unavailable", "details": errors},
        status_code=503,
        headers={"Cache-Control": "no-store"},
    )


# ── User Notification Prefs API ───────────────────────────────────────────
@app.post("/api/user/notifications")
async def api_save_notif_prefs(request: Request):
    try:
        data      = await request.json()
        user_id   = int(data.get("user_id", 0))
        enabled   = int(data.get("enabled", 0))
        timing    = json.dumps(data.get("timing", {}))
        tz_offset = int(data.get("tz_offset", 0))
        mode      = data.get("mode") if data.get("mode") in NOTIF_MODES else "sound"
        if not user_id:
            return {"ok": False, "error": "missing user_id"}
        if not _telegram_request_is_authorized(request, user_id):
            return JSONResponse({"error": "unauthorized"}, status_code=401)
        if enabled not in (0, 1) or abs(tz_offset) > 840 or len(timing) > 4096:
            return JSONResponse({"error": "invalid preferences"}, status_code=400)
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("""
            INSERT INTO users (user_id, joined_at, last_active, notif_enabled, notif_timing, notif_tz_offset, notif_mode)
            VALUES (?, datetime('now'), datetime('now'), ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                notif_enabled=excluded.notif_enabled,
                notif_timing=excluded.notif_timing,
                notif_tz_offset=excluded.notif_tz_offset,
                notif_mode=excluded.notif_mode,
                last_active=excluded.last_active
        """, (user_id, enabled, timing, tz_offset, mode))
        conn.commit()
        conn.close()
        print(f"[NOTIF] Prefs upserted: uid={user_id} enabled={enabled} timing={timing} tz={tz_offset} mode={mode}", flush=True)
        return {"ok": True}
    except Exception as e:
        print(f"[WARN] api_save_notif_prefs: {e}", flush=True)
        return {"ok": False, "error": str(e)}


# ── Daily Briefing Prefs API ─────────────────────────────────────────────
@app.post("/api/user/daily-briefing")
async def api_save_daily_briefing(request: Request):
    try:
        data      = await request.json()
        user_id   = int(data.get("user_id", 0))
        enabled   = int(bool(data.get("enabled", True)))
        time_str  = str(data.get("time", "04:00"))[:5]
        tz_offset = int(data.get("tz_offset", 0))
        if not user_id:
            return {"ok": False, "error": "missing user_id"}
        if not _telegram_request_is_authorized(request, user_id):
            return JSONResponse({"error": "unauthorized"}, status_code=401)
        if not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", time_str) or abs(tz_offset) > 840:
            return JSONResponse({"error": "invalid briefing preferences"}, status_code=400)
        conn = sqlite3.connect(str(USERS_DB))
        conn.execute("""
            INSERT INTO users (user_id, joined_at, last_active,
                daily_briefing_enabled, daily_briefing_time, notif_tz_offset)
            VALUES (?, datetime('now'), datetime('now'), ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                daily_briefing_enabled=excluded.daily_briefing_enabled,
                daily_briefing_time=excluded.daily_briefing_time,
                notif_tz_offset=excluded.notif_tz_offset,
                last_active=datetime('now')
        """, (user_id, enabled, time_str, tz_offset))
        conn.commit()
        conn.close()
        print(f"[DAILY BRIEFING] Prefs saved: uid={user_id} enabled={enabled} time={time_str}", flush=True)
        return {"ok": True}
    except Exception as e:
        print(f"[WARN] api_save_daily_briefing: {e}", flush=True)
        return {"ok": False, "error": str(e)}


# ── Admin REST API (called by local bot.py → proxies to Render DB) ────────
@app.get("/api/admin/dbcheck")
async def api_admin_dbcheck(request: Request, admin_id: int = Query(0)):
    if not _admin_rest_authorized(request, admin_id):
        return JSONResponse({"error": "forbidden"}, status_code=403)
    try:
        conn = sqlite3.connect(str(USERS_DB))
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT user_id, notif_enabled, notif_timing, notif_tz_offset, "
            "last_lat, last_lon, last_city, last_active FROM users WHERE user_id=?",
            (admin_id,)
        ).fetchone()
        total       = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        notif_ready = conn.execute(
            "SELECT COUNT(*) FROM users WHERE notif_enabled=1 AND last_lat IS NOT NULL"
        ).fetchone()[0]
        conn.close()
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
    return JSONResponse({
        "my_row":     dict(row) if row else None,
        "total":      total,
        "notif_ready": notif_ready,
    })


@app.post("/api/admin/testnotif")
async def api_admin_testnotif(request: Request):
    try:
        data     = await request.json()
        admin_id = int(data.get("admin_id", 0))
        if not _admin_rest_authorized(request, admin_id):
            return JSONResponse({"error": "forbidden"}, status_code=403)
        if not _bot_notif:
            return JSONResponse({"error": "bot_notif not initialized"}, status_code=503)
        conn = sqlite3.connect(str(USERS_DB))
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT user_id, language, last_lat, last_lon, last_city FROM users WHERE user_id=?",
            (admin_id,)
        ).fetchone()
        conn.close()
        if not row:
            return JSONResponse({"error": "user_not_in_db",
                                 "hint": "Open the webapp and go to prayer times first"})
        r = dict(row)
        if not r["last_lat"]:
            return JSONResponse({"error": "no_location",
                                 "hint": "last_lat is NULL — go to prayer screen first"})
        msg = _format_notification(r["language"] or "uz", "isha", "21:30", r["last_city"] or "", 0)
        await _bot_notif.send_message(admin_id, msg, parse_mode="HTML")
        print(f"[NOTIF] test sent to uid={admin_id}", flush=True)
        return JSONResponse({"ok": True})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


@app.post("/api/admin/testbrief")
async def api_admin_testbrief(request: Request):
    try:
        data     = await request.json()
        admin_id = int(data.get("admin_id", 0))
        if not _admin_rest_authorized(request, admin_id):
            return JSONResponse({"error": "forbidden"}, status_code=403)
        conn = sqlite3.connect(str(USERS_DB))
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT user_id, language, last_lat, last_lon, last_city, notif_tz_offset "
            "FROM users WHERE user_id=?", (admin_id,)
        ).fetchone()
        conn.close()
        if not row:
            return JSONResponse({"error": "user_not_in_db",
                                 "hint": "Open the webapp and go to prayer times first"})
        r = dict(row)
        if not r["last_lat"]:
            return JSONResponse({"error": "no_location",
                                 "hint": "last_lat is NULL — go to prayer screen first"})
        user = dict(r)
        user.update({"daily_briefing_time": "00:00", "briefing_sent": ""})
        now_utc      = datetime.utcnow()
        utc_minutes  = now_utc.hour * 60 + now_utc.minute
        tz_offset    = user.get("notif_tz_offset") or 0
        local_minute = (utc_minutes + tz_offset) % 1440
        user["daily_briefing_time"] = f"{local_minute // 60:02d}:{local_minute % 60:02d}"
        await _process_user_daily_briefing(user, utc_minutes, "test-" + now_utc.strftime("%H%M%S"))
        print(f"[BRIEF] test sent to uid={admin_id}", flush=True)
        return JSONResponse({"ok": True})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


# ── Prayer Times API (full card data) ─────────────────────────────────────
@app.get("/api/prayer-times")
async def api_prayer_times(
    lat:    float = Query(..., ge=-90,  le=90),
    lon:    float = Query(..., ge=-180, le=180),
    lang:   str   = Query("uz"),
    method: int   = Query(3, ge=0, le=23),
    school: int   = Query(0, ge=0, le=1),
):
    """
    Full prayer times card data:
    timings · next-prayer countdown · Hijri/Gregorian dates
    city/country · madhhab · weather · AQI · daily ayah · daily hadith
    """
    from domain.prayer.service import prayer_service
    from domain.prayer.extras  import fetch_all_extras

    cache_key = f"{lat},{lon},{method},{school},{lang},{datetime.now(timezone.utc).date()}"
    cached = _pt_cache_get(cache_key)
    if cached is not None:
        return JSONResponse(cached)

    prayer_task = prayer_service.get_prayer_data(lat, lon, lang, method, school)
    extras_task = fetch_all_extras(lat, lon, lang)

    prayer_data, extras = await asyncio.gather(prayer_task, extras_task)

    if not prayer_data:
        return JSONResponse(
            {"error": "Could not fetch prayer times. Check coordinates or try again."},
            status_code=503,
        )

    prayer_data.update(extras)
    # Only cache when weather + aqi loaded; skip cache on partial failures so next
    # request retries the failing external APIs instead of serving stale nulls.
    if extras.get('weather') is not None and extras.get('aqi') is not None:
        _pt_cache_put(cache_key, prayer_data)
    return JSONResponse(prayer_data)


@app.get("/api/prayer-times/month")
async def api_prayer_times_month(
    lat:    float = Query(..., ge=-90,  le=90),
    lon:    float = Query(..., ge=-180, le=180),
    month:  int   = Query(..., ge=1, le=12),
    year:   int   = Query(..., ge=1900, le=2200),
    lang:   str   = Query("uz"),
    method: int   = Query(3, ge=0, le=23),
    school: int   = Query(0, ge=0, le=1),
):
    """Oylik namoz taqvimi — full month, same calculation service as the
    daily Prayer Times screen (domain.prayer.service.PrayerService)."""
    from domain.prayer.service import prayer_service
    data = await prayer_service.get_monthly_prayer_data(lat, lon, month, year, lang, method, school)
    if not data:
        return JSONResponse(
            {"error": "Could not fetch monthly prayer times. Check coordinates or try again."},
            status_code=503,
        )
    return JSONResponse(data)


@app.get("/api/ramadan/fitr")
async def api_ramadan_fitr(country: str = Query(..., pattern="^[A-Za-z]{2}$"), year: int = Query(2027, ge=2025, le=2100)):
    from domain.ramadan.fitr import fitr
    return JSONResponse(await fitr(country, year))


@app.get("/api/ramadan/announcement")
async def api_ramadan_announcement(country: str = Query(..., pattern="^[A-Za-z]{2}$"), year: int = Query(2027, ge=2025, le=2100)):
    from domain.ramadan.announcements import announcement
    return JSONResponse(await announcement(country, year))


@app.get("/api/weather")
async def api_weather(
    lat:  float = Query(..., ge=-90,  le=90),
    lon:  float = Query(..., ge=-180, le=180),
    lang: str   = Query("uz"),
):
    """Return only weather data for given coordinates (no prayer data)."""
    from domain.prayer.extras import fetch_weather
    w = await fetch_weather(lat, lon, lang)
    if w is None:
        return JSONResponse({"error": "weather_unavailable"}, status_code=503)
    return JSONResponse(w)


# ── Madhhab-aware fiqh content ──────────────────────────────────────────────
@app.get("/api/fiqh")
async def api_fiqh(
    madhhab: str = Query(..., pattern="^(hanafi|shafii|maliki|hanbali)$"),
    topic:   str = Query(...),
    lang:    str = Query("en"),
):
    """Returns exactly one madhhab's content for one topic — never mixed,
    never invented. See domain/fiqh/registry.py for the non-negotiable rules."""
    from domain.fiqh.registry import get_fiqh_content
    entry = get_fiqh_content(madhhab, topic, lang)
    return JSONResponse({
        "madhhab":                entry.madhhab,
        "topic":                  entry.topic,
        "language":               entry.language,
        "verification_status":    entry.verification_status,
        "ruling_text":            entry.ruling_text,
        "source":                 entry.source,
        "scholar_or_institution": entry.scholar_or_institution,
        "version":                entry.version,
        "reviewed_at":            entry.reviewed_at,
    })


# ── Quran translation source registry ───────────────────────────────────────
@app.get("/api/quran/translation-sources")
async def api_quran_translation_sources():
    """Per-language Quran translation provenance/verification status.
    See domain/quran/translation_registry.py — nothing here is AI-translated,
    and source availability is separate from independent license review."""
    from domain.quran.translation_registry import all_sources
    return JSONResponse({"sources": all_sources()})


# ── Haramayn LIVE status ─────────────────────────────────────────────────────
@app.get("/api/haramayn/status")
async def api_haramayn_status():
    """Real status only — never fabricates a LIVE indicator. See
    domain/haramayn/registry.py for why direct embedding isn't active yet."""
    from domain.haramayn.registry import all_sites
    return JSONResponse({"sites": all_sites()})


# ── Curated verse content (e.g. Qibla screen's verse card) ──────────────────
@app.get("/api/quran/verse")
async def api_quran_verse(
    surah: int = Query(..., ge=1, le=114),
    ayah:  int = Query(..., ge=1),
    lang:  str = Query("uz"),
):
    """Returns None/404-shaped response rather than fabricated text if no
    verified entry exists — see domain/quran/verse_registry.py."""
    from domain.quran.verse_registry import get_verse
    v = get_verse(surah, ayah, lang)
    if not v:
        return JSONResponse({"available": False}, status_code=404)
    return JSONResponse({
        "available": True,
        "surah": v.surah, "ayah": v.ayah, "language": v.language, "text": v.text,
        "translation_source": v.translation_source,
        "source_reference": v.source_reference,
        "verification_status": v.verification_status,
    })


# ── Category → Chapter mapping (Uzbek Bukhari) ─────────────────────────────
CATEGORY_CHAPTERS: dict = {
    "Iymon":   [2],
    "Tahorat": [4, 5, 6, 7],
    "Namoz":   [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    "Ro'za":   [25, 26],
    "Haj":     [21, 22, 23],
    "Zakot":   [42, 44, 50],
    "Savdo":   [27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41],
    "Nikoh":   [144, 145, 146],
    "Ilm":     [3, 143],
    "Adab":    [154, 155, 156, 158],
    "Zikr":    [157, 176],
    "Qiyomat": [159, 169, 170, 172, 174],
}

def _muslim_row(r, lang: str) -> dict:
    """Convert a hadiths_muslim SQLite row to the API response dict."""
    if lang in ("uz", "uz_cyr"):
        text = (r["uz_cyr"] if lang == "uz_cyr" else r["uz_text"]) or ""
    elif lang == "ru":
        text = r["ru_text"] or ""
    else:
        text = r["en_text"] or ""
    return {
        "id":            r["id"],
        "collection":    "muslim",
        "hadith_number": r["hadith_number"],
        "narrator":      "",
        "text":          text,
        "arabic":        r["arabic"] or "",
        "chapter":       r["chapter_name"] or "",
        "chapter_id":    r["book_id"],
        "jild":          "",
        "apk_id":        0,
    }


# ── Hadith API compatibility (verified language-specific providers) ──────────
@app.get("/api/hadith")
async def api_hadith(
    collection: str = Query("hadeethenc"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    lang: str = Query("en"),
    chapter_id: int|None = Query(None),
):
    code = (lang or "").lower().replace("-", "_")
    if code == "av":
        return await api_avar_hadiths(page=page, limit=limit, q="", book="", hadith_id=None)
    if code == "ce":
        return await api_chechen_hadiths(page=page, limit=limit, q="", book="", hadith_id=None)
    return await api_hadeethenc(lang=lang, page=page, limit=limit, q="", book="", hadith_id=None)


@app.get("/api/hadith/search")
async def api_hadith_search(
    q: str = Query(..., max_length=160),
    collection: str = Query("hadeethenc"),
    lang: str = Query("en"),
):
    code = (lang or "").lower().replace("-", "_")
    if code == "av":
        return await api_avar_hadiths(page=1, limit=50, q=q, book="", hadith_id=None)
    if code == "ce":
        return await api_chechen_hadiths(page=1, limit=50, q=q, book="", hadith_id=None)
    return await api_hadeethenc(lang=lang, page=1, limit=50, q=q, book="", hadith_id=None)


@app.get("/api/hadith/categories")
async def api_hadith_categories(lang: str = Query("en")):
    code = (lang or "").lower().replace("-", "_")
    if code == "av":
        response = await api_avar_hadiths_books()
    elif code == "ce":
        response = await api_chechen_hadiths_books()
    else:
        response = await api_hadeethenc_books(lang)
    payload = json.loads(response.body)
    return JSONResponse({"categories": payload.get("books", []), "verified": True})


@app.get("/api/hadith/muslim/books")
async def api_hadith_muslim_books(lang: str = Query("en")):
    response = await api_hadeethenc_books(lang)
    payload = json.loads(response.body)
    return JSONResponse({"books": payload.get("books", []), "verified": True})


@app.get("/api/hadith/category")
async def api_hadith_category(name: str = Query(...), lang: str = Query("en")):
    code = (lang or "").lower().replace("-", "_")
    if code == "av":
        return await api_avar_hadiths(page=1, limit=50, q="", book=name, hadith_id=None)
    if code == "ce":
        return await api_chechen_hadiths(page=1, limit=50, q="", book=name, hadith_id=None)
    return await api_hadeethenc(lang=lang, page=1, limit=50, q="", book=name, hadith_id=None)


# ── Verified Avar Hadith corpus ────────────────────────────────────────────
# Curated Avar-language hadiths published by As-Salam / DUM Dagestan.
# Every selected item is adjacent to an explicit Sahih al-Bukhari and/or
# Sahih Muslim attribution in the Avar source article. No machine translation.
from functools import lru_cache


_AVAR_HADITH_PATH = BASE_DIR / "data" / "avar_verified_hadiths.json"


@lru_cache(maxsize=1)
def _load_avar_hadiths() -> tuple[dict, ...]:
    if not _AVAR_HADITH_PATH.exists():
        return tuple()
    payload = json.loads(_AVAR_HADITH_PATH.read_text(encoding="utf-8"))
    rows = payload.get("hadiths", [])
    return tuple(row for row in rows if isinstance(row, dict) and row.get("language") == "av")


def _avar_hadith_row(row: dict) -> dict:
    return {
        "id": row.get("id", ""),
        "title": row.get("title", ""),
        "text": row.get("text", ""),
        "arabic": row.get("arabic", ""),
        "attribution": row.get("attribution", ""),
        "grade": row.get("grade", "sahih"),
        "explanation": "",
        "source": row.get("source", "as-salam.press"),
        "source_url": row.get("source_url", ""),
        "source_api": row.get("source_url", ""),
        "language": "av",
        "provider_label": "Ас-Салам · ДУМ Дагестана",
    }


@app.get("/api/avar-hadiths")
async def api_avar_hadiths(
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=50),
    q: str = Query("", max_length=160),
    book: str = Query("", max_length=512),
    hadith_id: str|None = Query(None, max_length=32),
):
    """Verified Avar-language list, search and detail."""
    import math

    rows = list(_load_avar_hadiths())
    if not rows and not _AVAR_HADITH_PATH.exists():
        return JSONResponse(
            {"hadiths": [], "total": 0, "page": page, "pages": 0, "language": "av", "verified": False},
            status_code=503,
        )
    if hadith_id:
        rows = [row for row in rows if str(row.get("id", "")) == hadith_id]
    if book:
        rows = [row for row in rows if str(row.get("attribution", "")) == book]
    term = q.strip().casefold()
    if term:
        rows = [
            row for row in rows
            if term in " ".join([
                str(row.get("id", "")),
                str(row.get("title", "")),
                str(row.get("text", "")),
                str(row.get("attribution", "")),
                str(row.get("article_title", "")),
            ]).casefold()
        ]

    total = len(rows)
    offset = (page - 1) * limit
    page_rows = rows[offset:offset + limit]
    return JSONResponse({
        "hadiths": [_avar_hadith_row(row) for row in page_rows],
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total else 0,
        "language": "av",
        "verified": True,
        "provider": "as-salam.press / DUM Dagestan",
    })


@app.get("/api/avar-hadiths/books")
async def api_avar_hadiths_books():
    """Source facets for the verified Avar corpus."""
    from collections import Counter

    rows = list(_load_avar_hadiths())
    counts = Counter(str(row.get("attribution", "")).strip() for row in rows)
    books = [
        {"name": name, "count": count}
        for name, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))
        if name
    ]
    return JSONResponse({
        "books": books,
        "total": len(rows),
        "language": "av",
        "verified": True,
        "provider": "as-salam.press / DUM Dagestan",
    })


# ── Verified Chechen Hadith corpus ────────────────────────────────────────
_CHECHEN_HADITH_PATH = BASE_DIR / "data" / "chechen_verified_hadiths.json"


@lru_cache(maxsize=1)
def _load_chechen_hadiths() -> tuple[dict, ...]:
    if not _CHECHEN_HADITH_PATH.exists():
        return tuple()
    payload = json.loads(_CHECHEN_HADITH_PATH.read_text(encoding="utf-8"))
    rows = payload.get("hadiths", [])
    return tuple(row for row in rows if isinstance(row, dict) and row.get("language") == "ce")


def _chechen_hadith_row(row: dict) -> dict:
    return {
        "id": row.get("id", ""),
        "title": row.get("article_title", "") or row.get("title", ""),
        "text": row.get("text", ""),
        "arabic": "",
        "attribution": row.get("source", ""),
        "grade": row.get("grade", "sahih"),
        "explanation": "",
        "source": "islamhouse.com",
        "source_url": row.get("source_url", ""),
        "source_api": row.get("source_url", ""),
        "language": "ce",
        "provider_label": "IslamHouse · Нохчийн",
    }


@app.get("/api/chechen-hadiths")
async def api_chechen_hadiths(
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=50),
    q: str = Query("", max_length=160),
    book: str = Query("", max_length=512),
    hadith_id: str|None = Query(None, max_length=32),
):
    import math
    rows = list(_load_chechen_hadiths())
    if not rows and not _CHECHEN_HADITH_PATH.exists():
        return JSONResponse(
            {"hadiths": [], "total": 0, "page": page, "pages": 0, "language": "ce", "verified": False},
            status_code=503,
        )
    if hadith_id:
        rows = [row for row in rows if str(row.get("id", "")) == hadith_id]
    if book:
        rows = [row for row in rows if str(row.get("source", "")) == book]
    term = q.strip().casefold()
    if term:
        rows = [row for row in rows if term in " ".join([
            str(row.get("id", "")),
            str(row.get("text", "")),
            str(row.get("source", "")),
            str(row.get("article_title", "")),
        ]).casefold()]
    total = len(rows)
    offset = (page - 1) * limit
    page_rows = rows[offset:offset + limit]
    return JSONResponse({
        "hadiths": [_chechen_hadith_row(row) for row in page_rows],
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total else 0,
        "language": "ce",
        "verified": True,
        "provider": "IslamHouse Chechen",
    })


@app.get("/api/chechen-hadiths/books")
async def api_chechen_hadiths_books():
    from collections import Counter
    rows = list(_load_chechen_hadiths())
    counts = Counter(str(row.get("source", "")).strip() for row in rows)
    books = [{"name": name, "count": count}
             for name, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))
             if name]
    return JSONResponse({
        "books": books,
        "total": len(rows),
        "language": "ce",
        "verified": True,
        "provider": "IslamHouse Chechen",
    })


# ── Verified HadeethEnc API ────────────────────────────────────────────────
# Every row served here belongs to the integrity-tested 144 x 13 corpus.
from domain.content.uzbek import search_key as _uzbek_search_key, to_latin as _uzbek_to_latin, with_latin_display

_HADEETHENC_LANGS = {"ar", "en", "id", "ur", "bn", "fr", "hi", "fa", "tr", "ru", "uz", "de", "ms"}
_HADEETHENC_ALIASES = {"uz_cyr": "uz"}


def _hadeethenc_lang(lang: str) -> str:
    code = (lang or "en").lower().replace("-", "_")
    code = _HADEETHENC_ALIASES.get(code, code)
    return code if code in _HADEETHENC_LANGS else "en"


def _verified_hadith_row(row, arabic_text: str = "") -> dict:
    return with_latin_display({
        "id": row["id"],
        "title": row["title"] or "",
        "text": row["hadeeth_text"],
        "arabic": arabic_text or (row["hadeeth_text"] if row["language"] == "ar" else ""),
        "attribution": row["attribution"] or "",
        "grade": row["grade"] or "",
        "explanation": row["explanation"] or "",
        "source": row["source"],
        "source_api": row["source_api"] or "",
        "language": row["language"],
    })


@app.get("/api/hadeethenc")
async def api_hadeethenc(
    lang: str = Query("en"),
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=50),
    q: str = Query("", max_length=160),
    # Verified source attributions reach 254 characters; retain them exactly.
    book: str = Query("", max_length=512),
    hadith_id: str|None = Query(None, max_length=32),
):
    """Verified HadeethEnc list, search and detail."""
    import math
    import sqlite3

    db_path = BASE_DIR / "data" / "hadeethenc_verified.db"
    if not db_path.exists():
        return JSONResponse({"hadiths": [], "total": 0, "page": page, "pages": 0}, status_code=503)

    language = _hadeethenc_lang(lang)
    offset = (page - 1) * limit

    def _query():
        con = sqlite3.connect(db_path.resolve().as_uri() + "?mode=ro", uri=True)
        con.row_factory = sqlite3.Row
        cur = con.cursor()
        params: list = [language]
        where = ["h.language=?"]
        if hadith_id:
            where.append("h.id=?")
            params.append(hadith_id)
        if book:
            where.append("h.attribution=?")
            params.append(book)
        if q.strip():
            columns = ("h.id", "h.title", "h.hadeeth_text", "h.attribution", "h.explanation")
            if language == "uz":
                con.create_function("uzbek_search_key", 1, _uzbek_search_key, deterministic=True)
                term = f"%{_uzbek_search_key(q.strip())}%"
                columns = tuple(f"uzbek_search_key({column})" for column in columns)
            else:
                term = f"%{q.strip()}%"
            where.append("(" + " OR ".join(f"{column} LIKE ?" for column in columns) + ")")
            params.extend([term, term, term, term, term])
        predicate = " AND ".join(where)
        total = cur.execute(f"SELECT COUNT(*) FROM hadeeth_verified h WHERE {predicate}", params).fetchone()[0]
        rows = cur.execute(
            f"SELECT h.* FROM hadeeth_verified h WHERE {predicate} ORDER BY CAST(h.id AS INTEGER), h.id LIMIT ? OFFSET ?",
            [*params, limit, offset],
        ).fetchall()
        ids = [r["id"] for r in rows]
        arabic = {}
        if ids:
            marks = ",".join("?" for _ in ids)
            arabic = {r["id"]: r["hadeeth_text"] for r in cur.execute(
                f"SELECT id, hadeeth_text FROM hadeeth_verified WHERE language='ar' AND id IN ({marks})", ids
            ).fetchall()}
        result = [_verified_hadith_row(r, arabic.get(r["id"], "")) for r in rows]
        con.close()
        return result, total

    try:
        rows, total = await asyncio.to_thread(_query)
        return JSONResponse({
            "hadiths": rows, "total": total, "page": page,
            "pages": math.ceil(total / limit) if total else 0,
            "language": language, "verified": True,
        })
    except Exception as exc:
        return JSONResponse({"error": str(exc)}, status_code=500)


@app.get("/api/hadeethenc/books")
async def api_hadeethenc_books(lang: str = Query("en")):
    """Collection facets derived only from the verified attribution field."""
    import sqlite3

    db_path = BASE_DIR / "data" / "hadeethenc_verified.db"
    if not db_path.exists():
        return JSONResponse({"books": [], "total": 0}, status_code=503)
    language = _hadeethenc_lang(lang)

    def _query():
        con = sqlite3.connect(db_path.resolve().as_uri() + "?mode=ro", uri=True)
        rows = con.execute(
            "SELECT attribution, COUNT(*) FROM hadeeth_verified WHERE language=? "
            "AND attribution IS NOT NULL AND TRIM(attribution) != '' "
            "GROUP BY attribution ORDER BY COUNT(*) DESC, attribution",
            (language,),
        ).fetchall()
        con.close()
        return [{
            "name": r[0], "count": r[1],
            **({"display_name": _uzbek_to_latin(r[0])} if language == "uz" else {}),
        } for r in rows]

    try:
        books = await asyncio.to_thread(_query)
        return JSONResponse({"books": books, "total": 144, "language": language, "verified": True})
    except Exception as exc:
        return JSONResponse({"error": str(exc)}, status_code=500)


@app.get("/api/hadeethenc/daily")
async def api_hadeethenc_daily(lang: str = Query("en")):
    """Read-only daily verified content; uses exact selected-language provider."""
    from domain.prayer.extras import get_daily_hadith
    from datetime import date as _date

    requested = (lang or "en").lower().replace("-", "_")
    if requested == "av":
        rows = list(_load_avar_hadiths())
        if not rows:
            return JSONResponse({"error": "Verified hadith unavailable", "language": "av"}, status_code=503)
        row = rows[(_date.today().timetuple().tm_yday - 1) % len(rows)]
        return JSONResponse({"hadith": _avar_hadith_row(row), "language": "av", "verified": True})
    if requested == "ce":
        rows = list(_load_chechen_hadiths())
        if not rows:
            return JSONResponse({"error": "Verified hadith unavailable", "language": "ce"}, status_code=503)
        row = rows[(_date.today().timetuple().tm_yday - 1) % len(rows)]
        return JSONResponse({"hadith": _chechen_hadith_row(row), "language": "ce", "verified": True})

    language = _hadeethenc_lang(lang)
    hadith = await asyncio.to_thread(get_daily_hadith, language)
    if not hadith:
        return JSONResponse({"error": "Verified hadith unavailable", "language": language}, status_code=503)
    return JSONResponse({"hadith": hadith, "language": language, "verified": True})


# ── Android App: Device Registration (FCM token) ──────────────────────────
@app.post("/api/app/register-device")
async def api_register_device(request: Request):
    """Stores FCM push token for Android app users."""
    try:
        data      = await request.json()
        device_id = str(data.get("device_id", "")).strip()[:64]
        fcm_token = str(data.get("fcm_token", "")).strip()[:512]
        lang      = str(data.get("lang", "uz")).strip()[:8]
        platform  = str(data.get("platform", "android")).strip()[:16]
        if not device_id or not fcm_token:
            return JSONResponse({"ok": False, "error": "missing fields"}, status_code=400)
        conn = _db_connect()
        conn.execute("""
            INSERT INTO app_devices (device_id, fcm_token, lang, platform, registered_at, last_seen)
            VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
            ON CONFLICT(device_id) DO UPDATE SET
                fcm_token=excluded.fcm_token,
                lang=excluded.lang,
                last_seen=datetime('now')
        """, (device_id, fcm_token, lang, platform))
        conn.commit()
        conn.close()
        print(f"[APP] Device registered: {device_id[:8]}... lang={lang} platform={platform}", flush=True)
        return {"ok": True}
    except Exception as e:
        print(f"[WARN] register_device: {e}", flush=True)
        return JSONResponse({"ok": False, "error": str(e)}, status_code=500)


# ── Android App: Admin Push Broadcast ──────────────────────────────────────
@app.post("/api/admin/push-broadcast")
async def api_push_broadcast(request: Request):
    """
    Send FCM push notification to all registered Android devices.
    Requires FIREBASE_SERVER_KEY env var and admin_id in body.

    Body: { admin_id, title, body, data: { screen: "prayer" } }
    """
    try:
        payload  = await request.json()
        admin_id = int(payload.get("admin_id", 0))
        if not _admin_rest_authorized(request, admin_id):
            return JSONResponse({"error": "forbidden"}, status_code=403)

        title    = str(payload.get("title", "Islam Time World"))[:100]
        body_txt = str(payload.get("body",  ""))[:300]
        data     = payload.get("data", {})

        server_key = os.getenv("FIREBASE_SERVER_KEY", "")
        if not server_key:
            return JSONResponse({"ok": False, "error": "FIREBASE_SERVER_KEY not set"}, status_code=503)

        conn = _db_connect()
        tokens = [r[0] for r in conn.execute(
            "SELECT fcm_token FROM app_devices WHERE last_seen > datetime('now', '-30 days')"
        ).fetchall()]
        conn.close()

        if not tokens:
            return {"ok": True, "sent": 0, "message": "no devices registered"}

        import aiohttp as _aiohttp
        results = {"success": 0, "failure": 0}

        async def _send_batch(batch):
            fcm_payload = {
                "registration_ids": batch,
                "notification": {"title": title, "body": body_txt},
                "data": data,
                "android": {"priority": "high"},
            }
            async with _aiohttp.ClientSession() as session:
                async with session.post(
                    "https://fcm.googleapis.com/fcm/send",
                    json=fcm_payload,
                    headers={
                        "Authorization": f"key={server_key}",
                        "Content-Type":  "application/json",
                    },
                    timeout=_aiohttp.ClientTimeout(total=15),
                ) as r:
                    resp = await r.json()
                    results["success"] += resp.get("success", 0)
                    results["failure"]  += resp.get("failure", 0)

        # Send in batches of 500 (FCM limit)
        for i in range(0, len(tokens), 500):
            await _send_batch(tokens[i:i+500])

        print(f"[PUSH] Broadcast: {results['success']} ok, {results['failure']} fail", flush=True)
        return {"ok": True, "total": len(tokens), **results}

    except Exception as e:
        print(f"[WARN] push_broadcast: {e}", flush=True)
        return JSONResponse({"ok": False, "error": str(e)}, status_code=500)


# ── Android App: Device Stats (admin) ──────────────────────────────────────
@app.get("/api/admin/app-stats")
async def api_app_stats(request: Request, admin_id: int = Query(0)):
    if not _admin_rest_authorized(request, admin_id):
        return JSONResponse({"error": "forbidden"}, status_code=403)
    try:
        conn  = _db_connect()
        total = conn.execute("SELECT COUNT(*) FROM app_devices").fetchone()[0]
        active = conn.execute(
            "SELECT COUNT(*) FROM app_devices WHERE last_seen > datetime('now','-7 days')"
        ).fetchone()[0]
        by_lang = conn.execute(
            "SELECT lang, COUNT(*) as n FROM app_devices GROUP BY lang ORDER BY n DESC"
        ).fetchall()
        conn.close()
        return {
            "total_devices": total,
            "active_7d": active,
            "by_lang": [{"lang": r[0], "count": r[1]} for r in by_lang],
        }
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


# ── Entry point ────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8080))
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    print(f"[OK] WebApp server  -> http://localhost:{port}")
    print(f"[OK] Prayer API     -> http://localhost:{port}/api/prayer-times?lat=41.3&lon=69.2&lang=uz")
    uvicorn.run(app, host="0.0.0.0", port=port)
