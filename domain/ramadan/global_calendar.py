"""Worldwide estimated Ramadan dates; never a moon-sighting confirmation."""
from datetime import date, timedelta
from math import ceil

# Civil Islamic calendar epoch (Gregorian equivalent).
EPOCH = date(622, 7, 19)
def civil_ramadan(hijri_year):
    days = (hijri_year - 1) * 354 + (3 + 11 * hijri_year) // 30 + ceil(29.5 * 8)
    return EPOCH + timedelta(days=days)

def estimated_dates(year):
    if not 2025 <= year <= 2100:
        return []
    approx = int((year - 622) * 33 / 32)
    return [{"hijri_year": h, "date": d.isoformat()} for h in range(approx-3, approx+5)
            if (d := civil_ramadan(h)).year == year]

# Source directory, not automatically verified decisions. Add adapters separately.
SOURCES = {
    "UZ": [("O‘zbekiston musulmonlari idorasi", "https://muslim.uz/uz", "uz_official")],
    "MY": [("Keeper of the Rulers’ Seal", "https://majlisraja-raja.gov.my/en/sighting-of-the-new-moon1", None)],
    "ID": [("Sekretariat Negara", "https://www.setneg.go.id/", None)],
    "GB": [("Islamic Crescent Observation UK", "https://www.moonsighting.org.uk/", None)],
    "US": [("Diyanet Center of America", "https://diyanetamerica.org/", None)],
}
def sources(country):
    return [{"authority": n, "url": u, "automatic_confirmation": bool(a)} for n,u,a in SOURCES.get(country, [])]
