# Palette B (emerald) colour map: IslamTimeWorld web app

**Summary**
- Scope: `webapp/` (index.html, manifest.json, sw.js, css/*.css, js/**, assets/ramadan/**, landing/privacy/terms). Server/bot Python, `vendor/`, flag SVGs, photos and brand images are not touched.
- About 2,040 colour literals in 48 files. About 1,100 of them are in `css/styles.css`. Most are hard-coded and do not use variables. Changing the variables alone recolours less than half of the UI.
- Warm families to replace: primary gold `#80652E`/`rgba(128,101,46,a)` (~330 lines), dark golds (~95), light golds `#AD9053 #C5A559 #C9B078 #CDB272 #E7BD67 …` (~210), creams (~210), warm inks and warm dark scrims (~300), charcoal dark theme (~25), plus the cool ink `rgba(22,33,43,a)`/`#16212B` (~420). Every value has a row below with its grep regex.
- Light theme: `daylight-mosques.css:140` (`html:not([data-theme="dark"])`, last stylesheet loaded) sets the variables that apply. Dark theme: `daylight-mosques.css:141` and `theme.css:21-39`. The Quran screen has its own override at `daylight-mosques.css:112-113`, and it beats both.
- Rule for text: a warm or cool colour used as **text** on a light background maps to `--text` or `--muted`, never to an alpha of a token. Alpha mapping is only for borders, fills, shadows and scrims. `--accent` is never used for text in light mode. This rule fixes all 13 axe colour-contrast failures listed in section 5.
- Unchanged: brand/logo images, photos, the Kaaba render, the AQI scale colours, the Telegram blue and the category colours (blue `#5B9BD5`, purple `#C084FC`).
- Name clash: `styles.css:2421` already defines a local `--accent: var(--gold)` and uses it as a **text** colour (2438, 2457, 2494, 2505). Keep that local definition and point it to `--primary`, so the global B `--accent` (gold) does not leak into text.

B tokens (light | dark): primary `#0D7E5D|#5CC8A0`, primary-hover `#095A42|#7FD6B5`, primary-ink `#FFFFFF|#04261B`, accent `#C9A45C|#D9B86A`, accent-ink `#0C362B|#1A1508`, bg `#F6FAF8|#0C1714`, surface `#FFFFFF|#15231F`, text `#0C362B|#E4EEEA`, muted `#4F665C|#A3B8AF`, success `#1E6E43|#7BD3A1` (always with an icon), danger `#B3261E|#F28B82`.
Shorthand used below: `mix(P n%)` = `color-mix(in srgb, var(--primary) n%, transparent)`; `tint(P n%)` = `color-mix(in srgb, var(--primary) n%, var(--surface))`; `T@a` = `rgba(12,54,43,a)` (light `--text` with alpha a).

---

## 1. Variables: old -> B

### Where variables are defined, in load order (index.html:28-39)
`styles.css` -> `reference-ui.css` -> `reference-pages.css` -> `theme.css` -> `header-media.css` -> maplibre -> `qibla-reference.css` -> `home-header.css` -> `approved-v3.css` -> `readability-fixes.css` -> `hero-contrast-fixes.css` -> **`daylight-mosques.css` (last)**.

| Block | Selector (specificity) | Notes / what wins |
|---|---|---|
| styles.css:7-50 | `:root` (0,1,0) | first base block |
| styles.css:5941-5949 | `:root` | later, so it overrides 7-50 for bg, bg-2, surface*, primary, primary-light/dark/tint, text*, border, border-strong, shadow-sm/md |
| reference-ui.css:2-10 | `:root` | `--ref-*` |
| reference-pages.css:2-9 | `:root` | `--rp-*` |
| approved-v3.css:4-15 | `:root` | `--itw-*` (immersive dark Location/Prayer/Quran) |
| theme.css:21-39 | `html[data-theme="dark"]` (0,1,1) | full dark set |
| daylight-mosques.css:112 / 113 | `html[data-theme=dark/light] #app #screen-quran` (1,2,1) | Quran-only override; **beats everything** on that screen |
| daylight-mosques.css:140 | `html:not([data-theme="dark"])` (0,1,1) | **wins in light** for the variables it sets |
| daylight-mosques.css:141 | `html[data-theme="dark"]` (0,1,1) | later than theme.css:21, so it wins for bg, surface, primary, gold, text, text-2, theme-action |
| daylight-mosques.css:190-191 | `:root` / dark | `--premium-icon-filter` (gold CSS filter) |
| assets/ramadan/style.css:1,6,7 | own document (iframe) | own `--bg --panel --gold --text --muted --surface --line --icon --chip` |

Implementation note: write the B values once, in the two winning blocks (`daylight-mosques.css:140/141`, or a new last-loaded file with the same selectors). Then delete or align the values in styles.css:7/5941, theme.css:21-39 and daylight-mosques.css:112-113. If any of those are left, they keep showing old colours wherever the winning block does not set the same variable.

### Mapping
| Old variable | B light | B dark | Defined in |
|---|---|---|---|
| `--bg`, `--rp-bg` | bg | bg | styles 9, 5942; dm 112,113,140,141; theme 23,37; ref-pages 7 |
| `--bg-2` | `color-mix(in srgb,var(--primary) 4%,var(--bg))` | `color-mix(in srgb,var(--text) 4%,var(--bg))` | styles 10, 5942; dm 140; theme 23 |
| `--surface` | surface | surface | styles 11, 5942; dm 112,113,140,141; theme 24 |
| `--surface-2` | tint(P 4%) | `color-mix(in srgb,var(--text) 6%,var(--surface))` | styles 12, 5942; dm 112,113,140; theme 24 |
| `--surface-3` | tint(P 8%) | text 10% over surface | styles 13, 5943; dm 140; theme 24 |
| `--surface-hover` | tint(P 10%) | text 12% over surface | styles 14; dm 140; theme 24 |
| `--gold`, `--green`, `--primary`, `--text-gold`, `--ref-green`, `--rp-green`, `--itw-green` | primary | primary | styles 18,27,31,40, 5943; dm 113,140,141; theme 26,29,30,31,34,36; ref-ui 3; ref-pages 3; av3 12 |
| `--gold-dark`, `--primary-dark`, `--ref-green-dark`, `--theme-action-hover` | primary-hover | primary-hover | styles 20,33, 5944; dm 140; theme 26,30,34,38; ref-ui 4 |
| `--gold-light`, `--green-light`, `--primary-light` | primary-hover (used as text in places; accent would fail) | primary-hover | styles 19,28,32, 5943; dm 140; theme 26,29,30 |
| `--theme-action` (filled controls) | primary | **primary** (was `#80652E` in dark), text on it = primary-ink | theme 38; dm 140,141 |
| `--primary-tint`, `--gold-dim`, `--ref-green-soft` | tint(P 10%) | `color-mix(in srgb,var(--primary) 16%,var(--surface))` | styles 21,34, 5944; dm 112,113,140; theme 27,30,34; ref-ui 5 |
| `--gold-border`, `--border-gold` | mix(P 22%) (dm140 uses a solid `#B9A77E`, so use tint(P 35%)) | tint(P 35%) | styles 22,44; dm 140; theme 27,31 |
| `--gold-active` / `--gold-glow` | mix(P 40%) / mix(P 16%) | same formula | styles 23,24; theme 28 |
| `--text`, `--ref-ink`, `--rp-dark` | text | text | styles 37, 5944; dm 112,113,140,141; theme 25,35,36; ref-ui 6; ref-pages 4 |
| `--text-2`, `--ref-muted`, `--rp-muted` | muted | muted | styles 38, 5945; dm 112,113,140,141; theme 25,35,36; ref-ui 7; ref-pages 5 |
| `--text-3` (3.91:1 FAIL) | muted | muted | styles 39, 5945; dm 140; theme 25 |
| `--border`, `--ref-line`, `--rp-line` | `color-mix(in srgb,var(--text) 14%,var(--surface))` (about #DDE3E1) | text 18% over surface | styles 43, 5945; dm 112,113,140; theme 31,35,36; ref-ui 8; ref-pages 6 |
| `--border-strong` | text 24% over surface | text 28% over surface | styles 5946 |
| `--shadow-sm/md/lg`, `--ref-shadow`, `--rp-shadow` | same geometry, colour T@same alpha (was rgba(48,45,40)/(70,57,25)/(64,52,23)) | keep rgba(0,0,0,..) | styles 47-49, 5946-47; ref-ui 9; ref-pages 8; theme 32-33 |
| `--shadow-gold` | `0 4px 24px` mix(P 16%) | keep | styles 50; theme 33 |
| `--itw-deep` / `--itw-deep2` (immersive, always dark) | `#0C1714` / `#15231F` (dark bg/surface) | same | av3 7,8 |
| `--itw-card` / `--itw-card2` | rgba(21,35,31,.88) / rgba(21,35,31,.76) | same | av3 9,10 |
| `--itw-line` | rgba(92,200,160,.25) (dark primary) | same | av3 11 |
| `--itw-mint` (used as text on dark) | `#5CC8A0` (dark primary) | same | av3 13 |
| `--itw-ink` / `--itw-muted` | `#E4EEEA` / `#A3B8AF` (dark text/muted) | same | av3 5,6 |
| `--itw-glow` | gold rgba -> rgba(92,200,160,.22/.09) | same | av3 14 |
| `--premium-icon-filter` (gold sepia) | see 3.6 | see 3.6 | dm 190,191 |
| local `--accent: var(--gold)` in `.dhikr-card` | keep local, set to `var(--primary)` | same | styles 2421 (used 2412-2505) |
| ramadan `--gold`/`--icon` (`#8B6B32`,`#AD9053`), `--line`, `--chip` | primary / mix(P 26%) / tint(P 10%) | `#5CC8A0` / rgba(92,200,160,.22) / surface-2 | ramadan/style.css 1,6,7 |
| ramadan `--bg --panel --surface --text --muted` | bg / surface / surface / text / muted | same (dark) | ramadan/style.css 1,6,7 |
| **new** `--primary-hover --primary-ink --accent --accent-ink --muted --success --danger` | add | add | (not defined anywhere today) |

---

## 2. Hard-coded values -> token
File abbreviations: st=styles.css, av3=approved-v3.css, dm=daylight-mosques.css, ru=reference-ui.css, rp=reference-pages.css, th=theme.css, hm=header-media.css, hc=hero-contrast-fixes.css, qr=qibla-reference.css, rf=readability-fixes.css, hh=home-header.css. Numbers are line numbers. Values inside variable definitions are already covered in section 1.

### 2.1 Primary gold: `(?i)#80652e|128,\s*101,\s*46`
- Solid `#80652E` (text, fill, border) -> **primary**. `rgba(128,101,46,a)` fill/border/shadow -> **mix(P a·100%)**. If it is text -> primary at full strength (drop opacity).
- dm 113,140,141,155,160,167 · rf 40,43 · ru 505 · th 38,224,226
- st 18-50 (vars), 175,176,206,307,312,328,336,339,351,369,407,422,428,430,437,442,464,476,511,528,529,534,535,555,556,571,626,807,831,851,1285,1923,1924,1958,1963,1964,1972,1996,2007,2048,2049,2070,2093,2096,2113,2114,2156,2157,2169,2176,2177,2178,2221,2225,2236,2242,2262,2268,2276,2283,2952,3000,3445,3586,3709,3732,3733,3735,3739,3740,3749,3761,3782,3788,3790,3796,3797,3798,3804,3809,3813,3816,3819,3828,3835,3842,3843,3858,3859,3880,3885,3887,3898,3904,3906,3909,3914,3921,3923,3927,3929,3944,3947,3956,4443,4446,4447,4450,4452,4454,4457,4460,4465,4468,4472,4475,4477,4478,4482,4486,4489,4491,4493,4555,4563,4579,4585,4642,4644,4651,4654,4679,4700,4703,4706,4708,4709,4716,4728,4730,4734,4739,4760,4762,4767,4770,4776,4787,4788,4790,4791,4799,4800,4802,4818,4819,4822,4823,4845,4848,4852,4865,4866,4869,4870,4874,4876,4879,4882,4892,4904,4905,4906,4914,4918,4921,4922,4925,4928,4934,4942,4943,4947,4948,4950,4952,4953,4964,4970,4971,4975,5001,5004,5007,5014,5017,5022,5042,5046,5049,5055,5058,5069,5070,5072,5076,5078,5081-5084,5087,5089,5090,5092,5093,5097,5098,5099,5118,5122,5127,5130,5135,5138,5148,5155,5159,5160,5162,5168,5172,5177,5180,5184,5190,5191,5193,5198,5206,5211,5212,5213,5216,5220,5221,5227,5228,5245,5250,5256,5260,5274,5280,5281,5288,5297,5298,5300,5301,5315,5317,5322,5340,5343,5346,5352,5354,5371,5372,5375,5386,5395,5414,5415,5424,5425,5433,5436,5438,5445,5448,5454,5455,5456,5458,5464,5465,5467,5470,5479,5480,5496,5509,5535,5536,5538,5540,5541,5544,5630,5637,5638,5639,5643,5649,5668,5669,5671,5674,5675,5696,5698,5699,5703,5707,5710,5718,5726,5732,5733,5739,5740,5747,5752,5756,5759,5760,5826,5827,5830,5874,5875,5879,5882

### 2.2 Dark golds (hover and deep text): `#705726 #6B5726 #886E30 #4F401C #695525 #50401C #685425 #715B28 #624F23 #645123 #614E22 #5F4D22 #6F5A27 #7F672D #8B7031 #8B6B32 #6C5726 #705B28 #7D652C #876126 #5E4C21 #5D4B21 #52421D #4E3F1B #4B3D1B #4A3C1A #59481F`, rgba(107,87,38 / 113,91,40 / 100,81,35 / 102,82,36 / 105,85,37 / 110,88,38 / 98,79,34 / 92,74,32, a)
- Fill or gradient end -> **primary-hover**. Text -> **text** (if it was a heading) or **primary-hover** (if it was a link or active state). rgba -> `color-mix(in srgb,var(--primary-hover) a,transparent)`.
- av3 77,107,138,151,172,195,215,235,349,417,466 · dm 11,16 · hc 43 · qr 5,34,48,52,58,149,162,182,231,232,299,307,308 · rf 38,44 · rp 3 · ru 3,4,37,259 · th 38 · ramadan/style.css 1,7,16; ramadan/index.html 3 (inline SVG `#876126`)
- st 20,33,366,461,473,568,1576,2169,2236,2268,3835,3904,3921,3929,3944,4452,4460,4700,4739,4800,4822,4879,4925,5090,5098,5191,5212,5274,5298,5326,5327,5329,5330,5455,5465,5536,5544,5669,5698,5707,5740,5760,5943,5944,5946,5956,5972,6010,6021,6042,6045,6120

### 2.3 Light golds / beige: `#AD9053 #C5A559 #A38339 #CDB272 #C9B078 #E0C990 #D5BC83 #B39A60 #E7BD67 #E0CFA8 #DBC89A #D8B96A #D5B66E #CCB06F #C8AA63 #C2A050 #B3903F #AF914C #987B36 #CEB374 #CBAF6C #CBAE6B #CAAE6A #D1B87D #D3BB83 #D4BC85 #E8C15A #F0C84A #F1D58A #EFD89A #EAD3A0 #F4C95D #F6D66F #D9A92F` and rgba(173,144,83 / 197,165,89 / 163,131,57 / 205,178,113-114 / 201,176,120 / 231,189,103 / 212,175,55 / 215,170,60 / 170,132,42 / 190,153,57 / 175,145,76 / 158,128,56 / 135,109,47 / 204,176,109 / 203,174,107 / 217,196,146 / 252,225,96 / 111,77,5, a), `#c9b078NN`, `#ad9053NN`, `#b49b65NN`
- Decoration (dots, rings, dividers, badge fills, glows, progress) -> **accent** / `color-mix(in srgb,var(--accent) a,transparent)`.
- **Used as text** (light background) -> **primary**. On the dark immersive screens (approved-v3) -> `#5CC8A0`. Text uses: av3 366,441,480,484 (`#cdb272` on dark -> #5CC8A0) · qr 76,78,79 · rf 37 · st 306,349,446,451,3874,4588,4589,4937,4956,4958,4967,5167,5195,5242,5261,5265,5341,5369,5389,5419,5439,5449,5503,5769,5790,5815,5877,5930.
- Dark theme values (`#C9B078 #E0C990 #B39A60 #D5BC83`, rgba(201,176,120)) -> dark primary / primary-hover / mix.
- All lines: av3 11-14,22,47,54-56,64,65,71,72,77,79,98,107,108,130,133,136,138,141,146,152,159,167,173,176,195,196,200,206,211,216,220,224,229,234,236,244,249,305,311,320,329,337,340,350,361,366,369,371,389,398,409,418,422,430,440,441,456,467,473,476,480,482,484 · dm 112,140,141,176 · hm 168,187 · qr 76,78,79,195,202,325,326,338 · rf 37,41 · ru 81,88,492 · th 26-31,34,36,247 · ramadan/style.css 1,3,6,7,9,16; ramadan/index.html 3; ramadan/icon.svg 1
- st 19,28,32,306,337,349,355,356,366,429,443,446,451,454,455,461,473,568,800,804,2009,2010,2012,2188,2189,3873,3874,4291,4301,4415,4483,4487,4527,4587,4588,4589,4599,4632,4899,4937,4955,4956,4958,4963,4967,5167,5195,5242,5261,5265,5273,5320,5327,5334,5341,5366,5368,5369,5387,5388,5389,5416,5419,5439,5446,5449,5499-5503,5521-5526,5577-5582,5769,5787,5790,5815,5877,5929,5930,6007,6020
- JS: settings.js 430, 926 (`#e8c15a` offline dot) -> accent (dot only, the label carries the meaning) · qibla.js 764 (`#f4c95d` Kaaba point on the dark globe) -> `#D9B86A`.

### 2.4 Creams and warm light surfaces: `#F7F4EC #FFFDF7 #F5F0E5 #EEE8DA #EEE5CF #E8DFCD #DDD4C2 #B9A77E #F1ECE1 #FBFAF7 #F7F4EE #F9F8F4 #F5F1E9 #F5EFE2 #FCFBF8 #FCFBF7 #F6F4EF #F6F4F0 #FAF8F4 #FFFDF5 #FFF9E7 #FFF1BB #F3ECDB` and the other ~80 `#Fxxxxx/#Exxxxx/#Dxxxxx` warm tints listed in the regex below, rgba(238-252, 2xx, 2xx, a)
- Page background -> **bg**. Cards -> **surface**. Warm tinted chips/rows -> tint(P 4-10%). Borders (`#DDD4C2 #E5E0D4 #E7E3D9 #EBE7DC #B9A77E …`) -> border token. Semi-white overlays on photos `rgba(25x,24x,23x,a)` -> `rgba(246,250,248,a)` (bg).
- Hadith card gradient `#FFFDF5 -> #FFF9E7` -> `var(--surface) -> tint(P 6%)`.
- Regex: `(?i)#(f7f4ec|fffdf7|f5f0e5|eee8da|eee5cf|e8dfcd|ddd4c2|b9a77e|f1ece1|fbfaf7|f7f4ee|f9f8f4|f5f1e9|f5efe2|fcfbf8|fcfbf7|f6f4ef|faf8f4|fffdf5|fff9e7|f3ecdb|f9f6ef|ece8df|f9f6ee|fbf9f3|faf7f0|f7f5f1|f7f3ea|e9e5dc|fefdfb|fdfbf8|fcfaf6|fbf9f4|faf7ef|f9f5ed|f8f5ee|f8f5ed|f7f4ed|f7f3e9|efece5|ece2ca|e0d4be|dfcda3|fdfcfa|f8f5ec|f8f3e8|f7f6f2|f6f2e9|f6f2e7|f6f1e5|f5f3ed|f5f2ea|f5f1e7|f5efe1|f4f2ed|f3ecdd|f2ebda|f1e9d8|f0eee8|efede7|efece4|efe6d0|eeece6|eeebe3|eee9dc|eee8d9|eee6d4|edeae2|ece9e1|ece6d7|ebe7df|ebe7dc|ebe5d8|ebe2cc|ebe0c5|eae7df|e8e4dc|e8e4d9|e8dcbf|e8dcbe|e7e3d9|e7dabb|e6decc|e6ddc8|e5e0d5|e5e0d4|e5decc|e5dcc8|e4d5b1|e3d7a9|e2d8c2|e2d7bc|e2d3ae|e2d1ab|daccab|d9cbab|d9c79c|d5c39a|d4cbb6|fff1bb|f6f4f0)\b|rgba\((25[0-2]|24[1-9]|238),\s*2[2-5]\d,\s*2[1-4]\d`
- av3 5,6,100,111,124,126,138,139,147,161,168,192,206,219,224-226,230,247,249,284,306,312,322,326,335,336,345,367-369,375,390,402,413,426,435,436,446,450,461,478,479,481,483 · dm 5,10,11,13,14,17,23,28,113,140,173,176 · hc 17,20,28,35,64,77 · hh 26 · qr 48,57,91,190,200,213,224,331,336 · rf 6,19,29,32,50,61,66,72 · rp 6,7,87,91,92,96,98 · ru 5,8,12,13,22,81,187,189,210,212,220,233,263,264,274,287,297,307,316,319,321,324,335,336,344,358,373,377,382,394,401,470 · th 228 · ramadan/style.css 1,7,9,16
- st 10,12,13,14,34,289,387,494,1891,2169,2220,2236,2268,3706,3904,3913,3929,3944,4452,4460,4700,4800,4822,4848,4883,4904,4921,4925,4970,5076,5090,5098,5159,5191,5212,5273,5298,5315,5320,5322,5436,5455,5465,5536,5544,5607,5669,5942-5944,5950,5957,5982,5993,6006,6020,6047,6095,6097,6101,6216,6267,6276,6283,6284,6305,6307,6390
- JS: app.js 16,17 and theme.js 123 (`#F7F4EC`) -> see 3.4.

### 2.5 Warm inks and warm dark scrims
- Light text `#302D28 #231F15 #2B2822 #392F18 #2F2816 #4D4125 #4B3D1B #483E25 #5D5136 …` -> **text**. Warm greys `#706B62 #81796D #696252 #645C49 #655B42 #615945` -> **muted**.
- Shadows rgba(70,57,25 / 48,45,40 / 64,52,23 / 6x,5x,2x / 56,45,20 / 54,44,19 / 49,39,17, a<=.2) -> **T@a**.
- Deep warm darks `#161208 #201A0B #1E180A #221D10 #221B0C #1C170A #3A3017 …` and scrims rgba(22,18,8 / 36,29,12-13 / 35,28,12 / 20,16,7 / 23,19,8 / 24,20,9 / 25,20,9 / 27-32,2x,9-11 / 37-47,30-38,13-17 / 13,11,5 / 9,7,3 / 7,6,3, a) on photos and immersive screens -> `rgba(12,23,20,a)` (dark bg `#0C1714`). Where white text sits on it in light mode (hero, header scrims), use `rgba(12,54,43,a)` (`#0C362B`).
- Regex: `(?i)#(302d28|706b62|81796d|231f15|2b2822|392f18|696252|4d4125|2f2816|483e25|5d5136|3a3426|362c13|5d5440|615945|594f36|584d33|645c49|655b42|443a24|433618|3a3017|392e15|382d14|372e18|362d17|362c16|302814|302711|2f2610|2e2510|2d2617|2c2617|221b0c|1c170a|221d10|1e180a|161208|201a0b)\b|rgba\((70,\s*5[67]|48,\s*45,\s*40|6[0-7],\s*5[2-5]|61,\s*49|83,\s*67|58,\s*47|56,\s*45|54,\s*44|53,\s*4[23]|52,\s*42|49,\s*39|47,\s*38|46,\s*37|4[45],\s*36|42,\s*34|39,\s*32|38,\s*31|37,\s*30|36,\s*29|35,\s*28|32,\s*26|31,\s*25|30,\s*2[45]|29,\s*2[34]|28,\s*23|27,\s*2[12]|2[45],\s*20,\s*9|23,\s*19|22,\s*18|21,\s*17|20,\s*16|19,\s*16|13,\s*11|9,\s*7|7,\s*6),`
- av3 7-10,23,28,38,57,71,93,103,118,121,127,129,147,159,167,176,185,189,200,210,230,241,244,249,283,290,299,305,311,329,340,353,360,375,383,389,405,408,421,429,472 · dm 6,8,9,10,13,14,15,18,29,32,113,140,176 · hm 146,147,149,165,169,173,177,210,227,235 · hc 7,16,19,58,63 · qr 4,37,47,60,66,89,92,103,117,130,132,160,180,189,196,201,223,254,256,286,288,332,337 · rf 7,23,26,31,34,35,47,54 · rp 8,32,84 · ru 9,23,37,63,76,96,210,215,233,259,281,321,424,449,492,586 · th 166,175,181,222,227 · ramadan/style.css 1,16
- st 37-39,47-49,302,345,401,450,507,541,1951,2035,2066,2248,3738,3767,3793,3807,3817,3831,3845,3852,3855,3861,3870,3890,3907,3926,4455,4471,4488,4499,4507,4515,4525,4533,4545,4546,4553,4558,4566,4573,4583,4608,4625,4629,4637,4680,4696,4720,4734,4766,4772,4792,4803,4808,4839,4856,4882,4883,4911,4922,4929,4957,4976,4980,4992,5017,5025,5045,5050,5071,5077,5091,5121,5129,5149,5161,5197,5202,5214,5223,5229,5243,5284,5299,5304,5310,5332,5342,5348,5370,5450,5460,5468,5473,5494,5539,5608,5633,5640,5687,5703,5715,5742,5753,5781,5784,5806,5811,5819,5841,5844,5852,5860,5863,5869,5871,5907,5910,5925,5944-5947,5957,5964,5989,5998,6001,6008,6030,6040,6041,6061,6062,6078,6079,6113,6118,6134,6135,6288,6289,6313

### 2.6 Charcoal dark theme: `#19191B #202022 #252527 #303032 #393633 #403C33 #514B3E #756749 #39352B #625944 #E8E6E1 #B5B2AC #A3A3A3 #34312B #312915 #594C2E #615332 #2B291A #20251B #71613A #353432`, rgba(25,25,27 / 19,19,21, a)
- `#19191B` -> bg-dark `#0C1714`. `#252527` -> surface-dark `#15231F`. `#202022 #303032 #393633 #403C33 #34312B #353432 #312915 #362C16` -> text-dark mixed 6-12% over the dark surface. `#514B3E #625944 #594C2E #615332 #756749 #71613A` -> dark border / tint(P 35%). `#39352B` -> dark primary-tint. `#E8E6E1` -> text-dark. `#B5B2AC #A3A3A3` -> muted-dark. rgba(25,25,27,a) scrims -> rgba(12,23,20,a).
- `linear-gradient(135deg,#39352B,#252527)` (th 157) -> `tint-dark(P 16%) -> surface`. `#2B291A -> #20251B` hadith card (th 159) -> same pattern, border `#71613A` -> dark border-gold.
- dm 21,32,112,141,177 · rf 12,13,22 · rp 19 · th 23-25,30,31,34-37,112,119,126,157,159,191 · ramadan/style.css 1,6,9,11,16; ramadan/index.html 2 (meta); ramadan/icon.svg 1
- JS: app.js 16,17; theme.js 123 -> 3.4.

### 2.7 Cool ink `rgba(22,33,43,a)` and `#16212B` (~420 uses)
- As **text**: alpha >= .55 -> **text**. Alpha < .55 (`.45 .38 .35 .3 .28 .25`) -> **muted**. Do not keep the alpha; low alpha is the cause of most axe failures. Borders/fills (`.02-.12`) -> **T@a**. `#16212B` -> **text**.
- st 43,308,309,327,350,396,404,421,436,445,457,503,508,545,560,592,1936,1971,1987,1995,2041,2043,2076,2144,2145,2198,2203,2255,2288,3729,3744-3746,3760,3770,3771,3777-3779,3794,3795,3808,3818,3822,3825,3832,3839,3851,3862,3863,3867,3868,3870,3872,3875,3880,3891-3893,3909,3928,3930,3936,3953,3954,4439,4445,4456,4458,4459,4464,4467,4470,4474,4476,4477,4481,4484,4490,4492,4494,4501-4503,4506,4508,4509,4512,4513,4518,4524,4530,4531,4534,4536,4547,4548,4552,4557,4562,4564,4570,4572,4574,4577,4578,4582,4584,4596,4598,4602,4605,4609,4611,4614,4617,4618,4622,4627,4630,4631,4636,4641,4645,4650,4652,4653,4669,4684,4705,4707,4711,4715,4716,4723,4733,4734,4759,4761,4770,4773,4774,4781,4787,4789,4793,4801,4804,4808,4809,4813-4815,4820,4824,4825,4836,4837,4840,4844,4849,4857,4858,4860,4864,4868,4875,4882,4886,4887,4895,4898,4913,4922-4924,4928,4938,4939,4944,4951,4961,4968,4972,4983-4985,4987,4993-4995,4998-5000,5004,5006,5010,5026,5041,5049,5051,5052,5057,5065,5069,5073,5079,5088,5091,5094-5096,5102,5117,5126,5132,5137,5145,5148,5150,5151,5156,5163,5166,5176,5184,5186,5189,5197,5199-5201,5206,5208,5215,5220,5224,5226,5230,5241,5244,5249,5258,5259,5262,5271,5272,5280,5285,5286,5289,5293,5296,5303,5307,5311,5339,5346,5349,5353,5365,5374,5385,5400,5426,5430,5431,5433,5440,5451,5459,5461,5469,5472,5476-5478,5481,5482,5495,5506,5542,5543,5545,5551,5555,5605,5606,5609,5628,5629,5637,5648,5652,5656,5664,5673,5677,5681,5682,5691,5695,5702,5703,5720,5725,5730,5734,5739,5741,5743,5746,5754,5755,5758,5780,5791,5794,5795,5801,5810,5811,5831,5840,5848,5853,5859,5864,5866,5870,5872,5883,5888,5889,5892,5906,5911,5913,5926,5927,5932
- rf 25,28 · th 223 (dark selector keyed on this inline string, see 3.7)
- JS inline: calendar.js 574,575,678,789,813,819,824,828,829,845,880,901 · dashboard.js 666,667,669-672,678,683 · dhikr.js 9,10,11 · mosques.js 531,573,704 · prayer.js 765,810,824,828,829,834,835,838,842,843,856,863,886,890,895,920,927,943,947,951,952,962,963,966,967,981,988,992,1008,1014,1016,1017,1023,1032,1036,1040,1065,1105,1109,1111,1119,1139,1141,1142,1156,1157,1180,1183,1187,1191,1196 · qibla.js 231. Replace with `var(--text)` / `var(--muted)` / `color-mix(...)` so dark mode works without the th 222-223 attribute hacks.

### 2.8 Cool greys and cool navy: `#6F7D82 #7B8982 #687B82 #6F8184 #71817B #8C9E97 #526159 #506058 #7D8983 #6B7F7A #5F746B` and the other `#4x-#8x` teal-greys, `#0B2630 #071D26 #10262D #10252D #10232B #1x2xxx` navy inks, rgba(6,28,44 / 4,22,32)
- Greys used as text -> **muted**. Navy inks -> **text**. Navy scrims -> T@a.
- hm 147,148 · qr 43,49,74 · rp 4,5 · ru 6,7,26,46,47,50,64,66,79,80,86,87,89,91,92,172,174,176,177,183,195,208,209,228,230,236,238,239,267,271,274,278,291,293,297,301-303,314,326,327,329,338,351,354,360,361,363,364,367,373,377,396,397,401,405,478 · st 5945,5969,5984,6009,6032,6044,6064,6070,6081 · qibla.js 194,779 (`#10262d`) · landing.html `.footer-founder #8C9E97` -> muted.

### 2.9 Existing greens (harmonise to B)
- `#16794A`, `%2316794a`, rgba(22,121,74,a) -> **primary** / mix(P a). `#0F5C39`, `#128255` -> primary-hover / primary. `#CFEEDD` -> tint(P 14%). JS: bridge.js 223 · calendar.js 92,132,227,240,253,305,573,627,631,632,649,761,881,899,902,1036 (+ rgba 628,879,899,900) · dashboard.js 679 · dhikr.js 7,265,360 · mosques.js 600 · prayer.js 765,804,805,808,819,839,854-856,886,893,944,986-988,1032,1038,1168,1201,1202.
- Qibla map/compass: `#0b6b47 #0b7a4f #0d7a55` -> primary-hover/primary. `#1fa36f #10b981 #0bb77d` (on the dark globe) -> `#5CC8A0`. rgba(11,107,71,a) -> mix(P a). qibla.js 183,204,252,253,258-260,266,273,751,764,887.
- `#4FCFA0`: in the AQI scale (prayer.js 28,1092,1115,1145,1166) keep. As an "online/open/done" dot (settings.js 430,934; mosques.js 531,573,598,704; calendar.js 106,119,173,199,214,266,292,318; dhikr.js 12; prayer.js 1197,1203) -> **success** (with icon or label).
- privacy.html / terms.html 12-21 (`#F7FBF8 #15231D #078A55`, rgba(21,35,29 / 15,80,51)) -> bg / text / primary / T@a. landing.html 100-108 vars: `--primary #0d7e5d` already B; `--primary-dark #095a42` = primary-hover; `--text-main #12382f` -> `#0C362B`; `--text-muted #5e746b` -> muted; `--bg-light #f8fcfa` -> bg; `--primary-light #eaf7f2` -> tint(P 8%).

### 2.10 Semantic and data colours
- Red family `#E05555 rgba(224,85,85) rgba(220,60,60) #FF8080 #B63D3D #EF3D4E #FA4E66 #8D3F31` used as error/negative UI -> **danger**. st 581,582,584,1810,1830-1832,1837,4888,5410,5411,5421-5423,5922 · ru 52,97 · av3 112 · dhikr.js 13 · mosques.js 531,573,704 ("closed" dot).
- Keep unchanged (data, not palette): AQI scale prayer.js 28-48,1092-1096,1115,1145,1166 (`#4fcfa0 #a3e635 #f59e0b #f97316 #e05555 #c084fc`) and st 4527,4599,5765; weather blue `#5B9BD5`/rgba(91,155,213) and rgba(100,160,255) (st 4497-5719; prayer.js; dashboard.js 663-684; calendar.js 160,706,765,1046; mosques.js 599; dhikr.js 14); category purple `#C084FC` (st 5131,5196; calendar.js 147,186,279; dhikr.js 15); prayer-row colours st 801-808 (rgba 52,152,219 / 155,89,182 / 230,126,34 / 231,76,60 / 241,196,15 / 149,165,166); `#E91E63` st 4340; Telegram `#1A78AD #146493`; night-sky navy rgba(9,18,31 / 8,13,26 / 12,8,30 / 15,32,64) and amber rgba(245,166,35) on st 2212,5017,5317,5438,5439,5751,5768,5895,5920,5923, dhikr.js 431. Check text contrast only if these are used as text on bg.

---

## 3. Special cases

1. **Onboarding `.ls-btn`** (st 364-375). `linear-gradient(135deg,#705726,#AD9053 55%,#e0cfa8)` -> `linear-gradient(135deg,var(--primary),var(--primary-hover))`. Shadow `rgba(128,101,46,.42)` -> mix(P 42%). Label `#FFFFFF` -> primary-ink. White on the lightest stop (#0D7E5D) = 5.05:1, which passes. Was 1.54:1. Same for `.ls-dot` `#AD9053` (st 355-356) -> accent (decoration). Dark: th 192 -> background primary, colour primary-ink (`#04261B` on `#5CC8A0` = about 7.9:1).
2. **"Sahih" badge `.db-hadith-grade`** (ru 88: `color:#fff; background:#e7bd67`) -> background **accent**, colour **accent-ink**. `#0C362B` on `#C9A45C` = about 5.7:1, and in dark `#1A1508` on `#D9B86A`. Was 1.76:1. The same rule applies to `.hd-sahih` (st 5167: `#c5a559` text on `rgba(197,165,89,.1)`, 2.18:1) -> background accent, text accent-ink.
3. **Home hero overlay** (hm 227, 231, 235 RTL; ru 424): `#56451e` / `rgba(86,69,30,.98/.76)` / `rgba(53,43,19,.04)` -> `#0C362B` / `rgba(12,54,43,.98/.76)` / `rgba(12,54,43,.04)`, and `background-color:#0C362B`. Keep the stops and the RTL mirror. White text on `#0C362B` = about 13.3:1 (needs 4.5:1). Text sits in the solid 0-30% zone. Other photo-header scrims (hm 146-177, 210; hc 7-63) follow 2.5.
4. **theme-color and chrome**: index.html:8 `#FFFFFF` · manifest.json:9-10 `theme_color/background_color #FFFFFF` · theme.js:123 and app.js:16-17 (Telegram header/background `#F7F4EC|#19191B`) · ramadan/index.html:2 `#19191B`. Map light -> bg `#F6FAF8`, dark -> `#0C1714`. bridge.js:57 StatusBar `#031B17|#FFFFFF` -> `#0C1714|#F6FAF8`. Native-only (needs an app rebuild, out of web scope): capacitor.config.json 14,27,38 `#031B17` and 49 / bridge.js 223 `iconColor #16794A` -> `#0D7E5D`.
5. **"Interfeys" theme label**: settings.js 107, 179, 271 render the description `theme_day_desc` from i18n.js:1546 ("Oq, yalpiz va zumrad" / "White, mint and emerald"). After B the text is true, so leave it. Its colours come from th 6-18 (`--text`, `--text-2`, `--primary-tint`, `--border-gold`, `--primary`). These are covered by section 1; `.st-rs` becomes muted.
6. **Gold and beige icons**
   - Tabler SVGs (`webapp/assets/icons/tabler/*.svg`, 30 files, monochrome) are coloured gold by **CSS filters**: dm 190-192 `--premium-icon-filter` (sepia, hue 5deg = gold; used on `.db-cell-icon img`, `.db-location-pin img`, active `.app-nav-icon img`) and th 179. Dark mint `#BCE6D1`: th 171 and 249 (`hue-rotate(97deg)`, all tabler imgs / inactive nav). Grey-teal nav: ru 29, 67 (`hue-rotate(143deg)`). Ramadan quick icons: ramadan/style.css 10-11. **Recolour, no replacement needed.** Preferred: render as `mask-image` with `background-color:var(--primary)` (active) / `var(--muted)` (inactive). Otherwise recompute the filter for `#0D7E5D` / `#5CC8A0` / `#4F665C` / `#A3B8AF` and check it with a pixel sample. Green filters at dm 31, 33 and st 5324 are already near B; re-check them. The red pin filter at ru 388 stays.
   - `assets/ramadan/icon.svg` (gold `#C9B078` on `#19191B`, feature icon) -> SVG recolour: `#5CC8A0` on `#0C1714`.
   - `assets/logo.svg` (gold gradient `#F0C84A->#B8860B`, `#C9A227`; only in the sw.js precache, not shown in the app UI), `branding/official-icon.png` (splash.js 36, dashboard.js 285, prayer.js 557, ramadan, landing), `icons/icon-192/512/maskable`, favicons: **brand, unchanged**.
   - `reference-ui/kaaba-icon.png` (qibla.js 274; photoreal Kaaba with gold kiswa): content image, **unchanged**. `reference-ui/qibla-calibration.png` (qibla.js 305): mint/green line art, matches B, unchanged.
   - Gold/yellow emoji used as icons: ⭐ duas.js 105,184,192,212,280,303,343 and calendar.js 132; 🌟 calendar.js 147; ✨ calendar.js 186,666 / dhikr.js 336 / qazo.js 21; 🔔 calendar.js 568,676,746,779,782,995 / settings.js 344; 🌙 calendar.js 119,160,173,585 / prayer.js 87-93 / qazo.js 20 / settings.js 506 / dashboard.js 167,177 (check if these are text strings); 🌅/☀ dashboard.js 678 / prayer.js 834,1003 / qazo.js 16,17. Replace them with Tabler SVGs coloured by token. `moon`, `sun`, `sunrise` and `bell` are already shipped. `star` and `sparkles` need to be added from Tabler (MIT; add to licenses). 🕋 (calendar.js 92) is content; keep it or use the kaaba image.
7. **Dark overrides keyed on old literals** (th 222-228): `[style*="color:#302D28"]`, `[style*="color:rgba(22,33,43"]`, `[style*="color:#80652E"]`, `svg text[fill="#80652E"]`, `#qb-bg stop`, `circle[fill="#FFFDF7"]`. No JS currently emits `#302D28`, `#80652E` or `#FFFDF7`, so those selectors are dead. Once inline JS colours become `var(--…)`, delete all six. Also `#qb-bg stop {stop-color:#372e18}` -> `#15231F`.
8. **Photos stay**: makkah-hero, mosque-hero, quran-open, qibla-earth, qibla-hero, landing webp/png, mazhab-*.webp, og-image. Only the scrims over them change (2.5, 2.6, 3.3).

---

## 4. Cache-busting and service worker
- `?v=` query strings are in **webapp/index.html** lines 10-12 (branding `?v=3`), 19, 23 (`theme.js?v=20261130.13`), 28-39 (all 11 app stylesheets, `?v=20261130.17` / `.22`), 68-116 (all scripts). Bump `?v=` on every CSS/JS file that changes.
- manifest.json 14, 20, 26: icon `?v=3` (only if the icons change; they do not).
- app.js 146: `assets/ramadan/index.html?v=11`. Inside ramadan/index.html: `style.css?v=6` (line 2), `app.js?v=11` (line 9).
- **Service worker** webapp/sw.js:9 `const CACHE = 'islamtime-v122';`. Bump it (for example `islamtime-v123`) so that old caches are deleted (sw.js:140). The precache list in sw.js:11-92 has no versions, so it needs no edit unless files are added.
- server.py:1612 sends the WebApp URL with `?v=94` (bot side). Not changed (no Python edits). Telegram clients may keep the old shell until the `?v=` / CACHE bump above takes effect.

---

## 5. axe colour-contrast failures this mapping fixes (benchmark/data/a11y.md)
| Selector | Now (fg/bg, ratio) | Fix |
|---|---|---|
| `.ls-card--on > .ls-name` (st 349) | #AD9053 / #F6F4F0, 2.77 | primary (5.05 on white) |
| `.mz-name--on` (st 451) | #AD9053 / #F6F4F0, 2.77 | primary |
| `.mz-mintaqa` (st 457) | rgba(22,33,43,.28), 1.79 | muted |
| `.db-cell-sub` (ru 80 `#6f7d82!important`; st 5609, 6019) | #6F7D82 / #FFF, 4.25 | muted (6.20) |
| `.pm-loader-text` (st 4650) | .45 alpha, 2.77 | muted |
| `.q-sura-meta` (st 3794, 5983 `--text-3`) | #81796D / #FFF, 4.29 | muted (via `--text-3`) |
| `#qb-load-badge span` (st 5385) | .28 alpha, 1.79 | muted |
| `#qb-open-haramayn-card small` (ru 278) | #71817B / #FFF, 4.09 | muted |
| `.hd-tab` inactive (st 5137) | .28 alpha, 1.8 | muted. Active (st 5138) -> primary on tint(P 12%) |
| `.hd-chapter-hdr` (st 5180, `#80652E` + `opacity:.7`) | #908364, 3.73 | primary, `opacity:1` |
| `.hc-wd` (st 5656) | .25 alpha / #F7F4EC, 1.67 | muted |
| `.ms-noloc-text` (st 5272) | .45 alpha, 2.77 | muted |
| `#ms-go-home` `.ms-noloc-btn-ghost` (st 5275, white-on-light ghost) | #FEFEFD / #FCFBF8, 1.02 | text primary, border mix(P 30%) |
| `.db-hadith-grade` "Sahih" (ru 88) | #FFF / #E7BD67, 1.76 | accent bg + accent-ink (3.2) |
| `.hd-sahih` (st 5167; capture.json) | #C5A559 / #F9F6EE, 2.18 | accent bg + accent-ink |
| landing `.footer-founder` | #8C9E97 / #FFF, 2.81 | muted |
| token gap: `--text-3` | 3.91 | muted |

Not measured here: contrast after the change. Run axe again at 375 and 1440, in light and dark, after implementation.

## Implementation
- Tokens: defined once in `webapp/css/daylight-mosques.css` (light + dark block + alias block); old variable definitions removed. Ramadan iframe keeps its own B block.
- Changed: `webapp/css/*.css` (11), `index.html`, `manifest.json`, `sw.js` (cache v123), `landing/privacy/terms.html`, `assets/ramadan/{style.css,index.html,icon.svg}`, `tests/theme.test.cjs` (2 expected colours).
- Changed JS: `app.js`, `theme.js`, `native/bridge.js`, `screens/{calendar,dashboard,dhikr,duas,mosques,prayer,qazo,qibla,settings}.js`; cache `?v=20261206.1`, ramadan `?v=12`/`?v=7`.
- Icons: gold emoji used as icons -> Tabler masks (`.ic-*`). Added `assets/icons/tabler/{star,sparkles,sunset}.svg` (Tabler, MIT; paths written by hand, not copied from a package: compare with upstream).
- "Interfeys" label unchanged: all languages already say white, mint, emerald.
- Leftovers: `capacitor.config.json` native colours (needs app rebuild); `server.py ?v=94`; emoji inside translated sentences and non-gold content emoji; data colours (2.10); brand images/photos.
- Checked: JS syntax OK; warm/cool-ink literal scan 0; axe color-contrast 0 (21 screen ids, 375 + 1440, light + dark, default/offline states only; modals and landing/privacy/terms not run).
- Tests: JS 114/116; `hero-contrast-regression` 53:3 and 20:8 fail on teal literals this script never maps from (likely pre-existing, not verified). Python tests not run.

## Fix loop (2026-12-06)
- Fixed critic 1-13, 15, 16: Hijri light header, dark hero clock, Qibla dial, Mosques CTA, selection rings/steppers, tinted dark surfaces, scrim, names subtitle, version badge, light prayer base, text on tints, greys, inactive icons, quieter dark tabs.
- Not changed: 14 (calibration PNG; needs a new asset or markup, optional); `assets/logo.svg` (never shown, left as the critic allows).
- Also: faded verse references (opacity 1), WIP toast navy -> dark bg (amber status border kept); Tabler star/sparkles/sunset precached and listed in `docs/licenses.md`; `?v=20261206.2`, cache v124.
- Measured: 74 states, axe color-contrast 0 nodes (was 8); non-colour axe rules remain (structural). Pixel sample 541 texts: 0 median failures, 5 selectors below threshold at p10 only (photo headers 4.29-4.48; "Quyosh chiqishi" wraps onto the active chip edge). JS tests 114/116 (same 2 as before).
- Not run: Python tests, Firefox/WebKit, modals, landing/privacy/terms. Changes are uncommitted.
