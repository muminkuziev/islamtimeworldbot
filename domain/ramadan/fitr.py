"""Year-specific fitr amounts; never reuse an old year's ruling."""
import asyncio
import re
import time
from urllib.parse import urljoin, urlsplit
import aiohttp
from domain.ramadan.announcements import fetch_page, normalize

CURRENCIES = dict(UZ="UZS", PL="PLN", LT="EUR", LV="EUR", EE="EUR", FI="EUR", DE="EUR", FR="EUR", IT="EUR", ES="EUR", SK="EUR", HR="EUR", AT="EUR", BE="EUR", NL="EUR", IE="EUR", PT="EUR", GR="EUR", LU="EUR", SI="EUR", MT="EUR", CY="EUR", BG="EUR", GB="GBP", US="USD", CA="CAD", AU="AUD", TR="TRY", SA="SAR", AE="AED", KZ="KZT", KG="KGS", TJ="TJS", TM="TMT", RU="RUB", UA="UAH", BY="BYN", RO="RON", HU="HUF", CZ="CZK", RS="RSD", MD="MDL", NO="NOK", SE="SEK", DK="DKK", CH="CHF", MY="MYR", ID="IDR", PK="PKR", IN="INR", BD="BDT", EG="EGP", MA="MAD", QA="QAR", KW="KWD", OM="OMR", BH="BHD", JO="JOD", JP="JPY", CN="CNY")
UZ_ROOT = "https://muslim.uz/uz"
UZ_AUTH = "O‘zbekiston musulmonlari idorasi Fatvo markazi"
ARCHIVE = {
 ("UZ",2026): {"authority":UZ_AUTH,"source_url":"https://muslim.uz/uz/e/post/46019-2026-yil-uchun-?page=10&per-page=1","options":[{"label":n,"amount":v} for n,v in [("Bug‘doy",10000),("Bug‘doy uni",12000),("Arpa",20000),("Mayiz",110000),("Xurmo",200000)]]},
 ("PL",2026): {"authority":"Rada Imamów przy Lidze Muzułmańskiej w RP","source_url":"https://ckikatowice.pl/news/zakat-al-fitr-jalmuzna-ramadanowa-1447h-2026r?lang=pl","options":[{"label":n,"amount":v} for n,v in [("Un",15),("Guruch",30),("Xurmo",40),("Mayiz",50)]]},
}
_cache = {}
_lock = asyncio.Lock()

def parse_uz(text, year):
    t = normalize(text)
    if not re.search(rf"milodiy\s+{year}\s*/\s*hijriy\s+\d+\s+yilgi\s+ramazon",t):
        return []
    if "fatvo markazi" not in t or "qarori qabul qilindi" not in t:
        return []
    section = re.search(r"fitr sadaqasi miqdori\s+fitr sadaqasining miqdori quyidagicha belgilandi:(.*?)(?:fidya miqdori|har kim)",t)
    if not section:
        return []
    result = []
    for name in ("bug'doy uni","bug'doy","arpa","mayiz","xurmo"):
        m = re.search(r"\b"+re.escape(name)+r"\s+yoki uning qiymati\s*[-–—]\s*([\d ]+)\s*(?:\([^)]*\)\s*)?so'm",section[1])
        if m:
            amount=int(m[1].replace(" ",""))
            if not 0 < amount < 100000000:
                return []
            result.append({"label":name.capitalize(),"amount":amount})
    return result if len(result)>=4 else []

async def discover_uz(year):
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=12)) as session:
        listing = await fetch_page(session, UZ_ROOT)
        urls=[]
        for href in listing.links:
            u=urlsplit(urljoin(UZ_ROOT+"/",href))
            if u.scheme=="https" and u.netloc=="muslim.uz" and re.fullmatch(r"/(?:uz/)?e/post/\d+[-\w]*",u.path) and str(year) in u.path and "fitr" in u.path:
                urls.append("https://muslim.uz"+(u.path if u.path.startswith("/uz/") else "/uz"+u.path))
        matches=[]
        for url in list(dict.fromkeys(urls))[:5]:
            try:
                page=await fetch_page(session,url)
                opts=parse_uz(" ".join(page.words),year)
                if opts:
                    matches.append({"authority":UZ_AUTH,"source_url":url,"options":opts})
            except (aiohttp.ClientError,ValueError,asyncio.TimeoutError):
                continue
        if matches and all(m["options"]==matches[0]["options"] for m in matches):
            return matches[0]
        return None

async def fitr(country,year):
    country=country.upper()
    base={"country_code":country,"year":year,"currency":CURRENCIES.get(country),"options":[],"status":"pending","source_url":None,"authority":None}
    if (country,year) in ARCHIVE:
        return {**base,**ARCHIVE[country,year],"status":"published"}
    if country!="UZ":
        return base
    async with _lock:
        old=_cache.get((country,year))
        if old and time.monotonic()-old[0]<3600:
            return dict(old[1])
        try:
            value=await asyncio.wait_for(discover_uz(year),25)
        except (aiohttp.ClientError,ValueError,asyncio.TimeoutError):
            value=None
        result={**base,**(value or {}),"status":"published" if value else "pending"}
        _cache[country,year]=(time.monotonic(),result)
        return result
