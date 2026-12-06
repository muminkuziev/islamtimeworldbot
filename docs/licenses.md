# Third-party assets

| Asset | Licence | Source | Note |
|---|---|---|---|
| About-screen MISSIYA quote (`settings.js` `MISSION_HADITH`) | HadeethEnc content, verified wording, link shown in UI | https://hadeethenc.com/<lang>/browse/hadith/5354 (API `/api/v1/hadeeths/one/?language=<lang>&id=5354`), fetched 2026-12-06; fixture `tests/fixtures/hadeethenc-5354.json` | Hadith 5354 = Sahih Muslim 1893. Prophet's sentence only. uz Latin = transliteration of HadeethEnc uz (Cyrillic). No ms text on HadeethEnc for 5354: ms/ce/av fall back to en, kk/tg/ky to ru |
| Tabler Icons: `webapp/assets/icons/tabler/{world,layout-grid}.svg` (About screen, replace emoji) | MIT (c) Pawel Kuna, same LICENSE.txt | https://github.com/tabler/tabler-icons | Paths typed by hand, not compared with upstream |
| Tabler Icons: `webapp/assets/icons/tabler/{star,sparkles,sunset}.svg` | MIT (c) Pawel Kuna, text in `webapp/assets/icons/tabler/LICENSE.txt` | https://github.com/tabler/tabler-icons | Paths typed by hand, not compared with upstream |
