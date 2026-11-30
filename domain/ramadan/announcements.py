"""Conservative official Ramadan announcement discovery (UZ adapter)."""
import asyncio
import re
import time
from datetime import date, datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

import aiohttp
from domain.ramadan.global_calendar import estimated_dates, sources

ROOT = "https://muslim.uz/uz"
AUTHORITY = "O‘zbekiston musulmonlari idorasi"
ESTIMATES = {2025: "2025-03-01", 2026: "2026-02-19", 2027: "2027-02-08"}
MONTHS = {"yanvar": 1, "fevral": 2, "mart": 3, "aprel": 4}
_cache = {}
_lock = asyncio.Lock()

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.words = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.links.append(href)

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if not self.skip:
            self.words.append(data)

def normalize(text):
    return re.sub(r"\s+", " ", text.lower().replace("’", "'").replace("‘", "'").replace("ʻ", "'")).strip()

def extract_date(text, year):
    """Only explicit year + Ramadan commencement + official decision wording."""
    text = normalize(text)
    pattern = (rf"\b{year}\s*[- ]?\s*yil(?:gi)?\s+(?:muborak\s+)?ramazon\s+"
               r"oyining\s+boshlanishi\s+(\d{1,2})\s*[- ]?\s*(yanvar|fevral|mart|aprel)"
               r"\s+kuniga\s+to'g'ri\s+kelishi\s+haqidagi\s+"
               r"o'zbekiston\s+musulmonlari\s+idorasining\s+axboroti\s+ma'lumot\s+uchun\s+qabul\s+qilindi")
    found = set()
    for day, month in re.findall(pattern, text):
        try:
            candidate = date(year, MONTHS[month], int(day))
            if abs((candidate - date.fromisoformat(ESTIMATES[year])).days) <= 3:
                found.add(candidate.isoformat())
        except (ValueError, KeyError):
            continue
    return next(iter(found)) if len(found) == 1 else None

def official_url(href):
    url = urljoin(ROOT + "/", href)
    p = urlsplit(url)
    if p.scheme != "https" or p.netloc not in ("muslim.uz", "www.muslim.uz"):
        return None
    if not re.fullmatch(r"/(?:uz/)?e/post/\d+[-\w]*", p.path):
        return None
    if not re.search(r"ramazon.*(?:boshlan|birinchi-kun)", p.path, re.I):
        return None
    return "https://muslim.uz" + (p.path if p.path.startswith("/uz/") else "/uz" + p.path)

async def fetch_page(session, url):
    async with session.get(url, allow_redirects=False) as response:
        response.raise_for_status()
        if response.status != 200:
            raise ValueError("unexpected status")
        raw = await response.content.read(2_000_001)
        if len(raw) > 2_000_000:
            raise ValueError("page too large")
        parser = Page()
        parser.feed(raw.decode("utf-8", errors="replace"))
        return parser

async def discover(year):
    timeout = aiohttp.ClientTimeout(total=18)
    async with aiohttp.ClientSession(timeout=timeout, headers={"User-Agent": "IslamTimeWorld/1.0 Ramadan calendar"}) as session:
        listing = await fetch_page(session, ROOT)
        urls = list(dict.fromkeys(u for h in listing.links if (u := official_url(h))))[:12]
        matches = {}
        for url in dict.fromkeys(urls):
            try:
                page = await fetch_page(session, url)
                value = extract_date(" ".join(page.words), year)
                if value:
                    matches[value] = url
            except (aiohttp.ClientError, asyncio.TimeoutError, ValueError):
                continue
        if len(matches) == 1:
            value, url = next(iter(matches.items()))
            return {"status": "official", "start_date": value, "source_url": url, "authority": AUTHORITY}
        return {"status": "conflict" if matches else "pending"}

async def announcement(country, year):
    country = country.upper()
    estimates = estimated_dates(year)
    base = {"country_code": country, "year": year,
            "estimated_start": ESTIMATES.get(year) or (estimates[0]["date"] if estimates else None),
            "estimated_dates": estimates, "estimate_method": "civil_tabular_hijri",
            "start_date": None, "authority": None, "source_url": None,
            "sources": sources(country), "automatic_official_coverage": country == "UZ" and year in ESTIMATES}
    if country != "UZ" or year not in ESTIMATES:
        return {**base, "status": "estimate_only" if estimates else "unsupported",
                "checked_at": datetime.now(timezone.utc).isoformat()}
    async with _lock:
        key = (country, year)
        old = _cache.get(key)
        if old and time.monotonic() - old[0] < 3600:
            return dict(old[1])
        try:
            result = await asyncio.wait_for(discover(year), timeout=45)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError):
            result = {"status": "unavailable"}
        if old and old[1]["status"] == "official" and result["status"] in ("pending", "unavailable"):
            result = {**old[1], "stale": True}
        value = {**base, "authority": AUTHORITY, **result,
                 "checked_at": datetime.now(timezone.utc).isoformat()}
        _cache[key] = (time.monotonic(), value)
        return dict(value)

async def refresh_loop():
    while True:
        year = datetime.now(timezone.utc).year
        for y in (year, year + 1):
            if y in ESTIMATES:
                await announcement("UZ", y)
        await asyncio.sleep(3600)
