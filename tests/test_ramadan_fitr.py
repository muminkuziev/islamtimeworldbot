import asyncio
from domain.ramadan.fitr import fitr,parse_uz
def test_archives():
    for country,currency,n in [("UZ","UZS",5),("PL","PLN",4)]:
        r=asyncio.run(fitr(country,2026))
        assert r["currency"]==currency and len(r["options"])==n and r["status"]=="published"
def test_no_stale_amount():
    r=asyncio.run(fitr("PL",2027))
    assert r["currency"]=="PLN" and r["options"]==[] and r["status"]=="pending"
def test_currency():
    assert asyncio.run(fitr("LT",2027))["currency"]=="EUR"
def test_reject_older():
    assert parse_uz("milodiy 2026 / hijriy 1447 yilgi Ramazon",2027)==[]
