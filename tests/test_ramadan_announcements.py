import asyncio
from domain.ramadan.announcements import extract_date, official_url, announcement

def test_explicit_decision():
    text = "2026 yilgi muborak Ramazon oyining boshlanishi 19 fevral kuniga to‘g‘ri kelishi haqidagi O‘zbekiston musulmonlari idorasining axboroti ma’lumot uchun qabul qilindi."
    assert extract_date(text, 2026) == "2026-02-19"
    assert extract_date(text, 2027) is None

def test_not_prediction():
    assert extract_date("2027 yilgi Ramazon oyi 8 fevralda boshlanishi taxmin qilinmoqda", 2027) is None

def test_reject_foreign_host():
    assert official_url("https://evil.example/uz/e/post/1-ramazon-boshlanadi") is None
    assert official_url("/e/post/46017-ramazon-oyi-19-fevraldan-boshlanadi").startswith("https://muslim.uz/uz/")

def test_unsupported():
    assert asyncio.run(announcement("PL", 2027))["status"] == "estimate_only"

def test_conflicting_dates():
    template = "2027 yilgi Ramazon oyining boshlanishi {} fevral kuniga to‘g‘ri kelishi haqidagi O‘zbekiston musulmonlari idorasining axboroti ma’lumot uchun qabul qilindi."
    assert extract_date(template.format(8) + " " + template.format(9), 2027) is None


def test_global_estimates():
    from domain.ramadan.global_calendar import estimated_dates
    for country in ("PL", "SA", "GB", "MY", "ID", "US", "JP", "BR", "AU", "ZA"):
        result = asyncio.run(announcement(country, 2027))
        assert result["estimated_start"] and result["start_date"] is None
        assert result["status"] == "estimate_only"
    assert estimated_dates(2027)[0]["hijri_year"] == 1448
    for year in range(2025, 2101):
        for item in estimated_dates(year):
            assert item["date"].startswith(str(year))

def test_two_ramadan_starts():
    from domain.ramadan.global_calendar import estimated_dates
    assert len(estimated_dates(2030)) == 2

def test_source_directory():
    result = asyncio.run(announcement("MY", 2027))
    assert result["sources"] and not result["sources"][0]["automatic_confirmation"]
    assert result["start_date"] is None
