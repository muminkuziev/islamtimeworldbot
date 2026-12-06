'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const web = p => path.join(__dirname, '../webapp', p);
const read = p => fs.readFileSync(web(p), 'utf8');
const citiesSource = read('js/data/cities.js');
const pickerSource = read('js/screens/city-picker.js');
const CityData = require(web('js/data/cities.js'));

const MUST_HAVE = ['Tashkent', 'Samarkand', 'Bukhara', 'Andijan', 'Namangan', 'Fergana', 'Nukus', 'Warsaw',
  'Istanbul', 'Ankara', 'Makkah', 'Madinah', 'Moscow', 'Kazan', 'Grozny', 'Makhachkala', 'Almaty', 'Astana',
  'Bishkek', 'Dushanbe', 'Baku', 'Cairo', 'Riyadh', 'Dubai', 'Jakarta', 'Kuala Lumpur', 'Dhaka', 'Karachi',
  'Delhi', 'Tehran', 'London', 'Paris', 'Berlin', 'New York', 'Toronto'];

/* ── Data ─────────────────────────────────────────────── */
test('cities.js is small, has 200-300 valid unique cities', () => {
  assert.ok(Buffer.byteLength(citiesSource) < 60 * 1024, 'under 60 KB');
  const list = CityData.CITIES;
  assert.ok(list.length >= 200 && list.length <= 300, 'count ' + list.length);
  assert.equal(new Set(list.map(c => c.id)).size, list.length, 'unique ids');
  for (const c of list) {
    assert.ok(Number.isFinite(c.lat) && Math.abs(c.lat) <= 90, c.id + ' lat');
    assert.ok(Number.isFinite(c.lon) && Math.abs(c.lon) <= 180, c.id + ' lon');
    assert.match(c.cc, /^[A-Z]{2}$/, c.id + ' country');
    assert.ok(c.names.en && c.names.ru && c.names.uz, c.id + ' names');
    // Europe/Kyiv needs ICU 2022b+; the app does not depend on the local ICU.
    if (c.tz !== 'Europe/Kyiv') assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone: c.tz }), c.id + ' tz ' + c.tz);
  }
});

test('every required city is present and found by its English name', () => {
  for (const name of MUST_HAVE) {
    const hit = CityData.search(name, 5)[0];
    assert.ok(hit && hit.names.en === name, name + ' -> ' + (hit && hit.names.en));
  }
  CityData.POPULAR_IDS.forEach(id => assert.ok(CityData.byId(id), 'popular ' + id));
});

test('search is case, diacritic and apostrophe insensitive and matches every provided name', () => {
  const first = q => (CityData.search(q, 3)[0] || {}).id;
  assert.equal(first('TASHKENT'), 'tashkent');
  assert.equal(first('toshkent'), 'tashkent');
  assert.equal(first('Ташкент'), 'tashkent');
  assert.equal(first('Taşkent'), 'tashkent');
  assert.equal(first('Fargona'), 'fergana');
  assert.equal(first("Farg'ona"), 'fergana');
  assert.equal(first('Farg‘ona'), 'fergana');
  assert.equal(first('Warszawa'), 'warsaw');
  assert.equal(first('İstanbul'), 'istanbul');
  assert.equal(first('istanbul'), 'istanbul');
  assert.equal(first('Köln'), 'cologne');
  assert.equal(first('مكة'), 'makkah');
  assert.equal(first('Mecca'), 'makkah');
  assert.equal(first('tash')[0], 't');
  assert.equal(CityData.search('zzzzqqq').length, 0);
  assert.equal(CityData.search('   ').length, 0);
});

test('display name is the current language name, else English; Uzbek Cyrillic uses the Russian name', () => {
  const tash = CityData.byId('tashkent');
  assert.equal(CityData.displayName(tash, 'en'), 'Tashkent');
  assert.equal(CityData.displayName(tash, 'ru'), 'Ташкент');
  assert.equal(CityData.displayName(tash, 'uz'), 'Toshkent');
  assert.equal(CityData.displayName(tash, 'uz_cyr'), 'Ташкент');
  assert.equal(CityData.displayName(tash, 'ar'), 'طشقند');
  assert.equal(CityData.displayName(tash, 'de'), 'Tashkent');
  assert.equal(CityData.displayName(CityData.byId('warsaw'), 'ce'), 'Warsaw');
});

/* ── choose(): one place that saves a city ─────────────── */
function env(initial = {}) {
  const ls = {};
  Object.defineProperties(ls, {
    getItem: { value: k => (Object.prototype.hasOwnProperty.call(ls, k) ? ls[k] : null) },
    setItem: { value: (k, v) => { ls[k] = String(v); } },
    removeItem: { value: k => { delete ls[k]; } },
  });
  Object.entries(initial).forEach(([k, v]) => { ls[k] = v; });
  const events = [], fetches = [], themeCalls = [];
  const win = {
    localStorage: ls,
    document: { dispatchEvent: e => { events.push(e); return true; } },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    ThemeEngine: { setLocation: (...a) => { themeCalls.push(a); return true; } },
    App: { state: { lang: 'en' } },
    Telegram: { WebApp: { initDataUnsafe: { user: { id: 7 } } } },
    navigator: {},
    fetch: (url, opts) => {
      fetches.push({ url: String(url), opts });
      return Promise.resolve({ ok: true, json: async () => ({ timezone: 'Europe/Berlin' }) });
    },
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(citiesSource, win);
  vm.runInContext(pickerSource, win);
  return { win, ls, events, fetches, themeCalls, picker: win.CityPicker, data: win.CityData };
}

test('choose() writes the same keys GPS writes, plus city keys, and clears stale caches', () => {
  const e = env({
    islamtime_dash_pt: '{}', islamtime_prayer_pt_v1: '{}', islamtime_mosques_ru_v2: '{}',
    islamtime_mosques_en_v3: '{}', islamtime_last_accuracy: '12', islamtime_lang: 'en',
  });
  assert.equal(e.picker.choose(e.data.byId('tashkent')), true);
  assert.equal(e.ls.islamtime_last_lat, '41.31');
  assert.equal(e.ls.islamtime_last_lon, '69.28');
  assert.equal(e.ls.islamtime_location_asked, '1');
  assert.equal(e.ls.islamtime_loc_source, 'city');
  assert.equal(e.ls.islamtime_city_name, 'Tashkent');
  assert.equal(e.ls.islamtime_city_tz, 'Asia/Tashkent');
  assert.equal(e.ls.islamtime_city_id, 'tashkent');
  for (const k of ['islamtime_dash_pt', 'islamtime_prayer_pt_v1', 'islamtime_mosques_ru_v2', 'islamtime_mosques_en_v3', 'islamtime_last_accuracy']) {
    assert.equal(k in e.ls, false, k + ' removed');
  }
  assert.equal(e.ls.islamtime_lang, 'en', 'unrelated keys stay');
  assert.equal(e.themeCalls.length, 1);
  const [lat, lon, opts] = e.themeCalls[0];
  assert.equal(lat, 41.31); assert.equal(lon, 69.28);
  assert.equal(opts.force, true); assert.equal(opts.city, true);
  assert.equal(e.events.length, 1);
  assert.equal(e.events[0].type, 'islamtime:locationchange');
  assert.equal(e.events[0].detail.source, 'city');
  const post = e.fetches.find(f => f.url === '/api/user/location');
  assert.ok(post, 'server sync when a Telegram user exists');
  const body = JSON.parse(post.opts.body);
  assert.equal(body.user_id, 7); assert.equal(body.lat, 41.31); assert.equal(body.city, 'Tashkent');
  assert.equal(e.fetches.some(f => f.url.startsWith('/api/prayer-times')), false, 'known tz needs no lookup');
});

test('a chosen city stays manual until GPS overwrites the coordinates; markGps resets', () => {
  const e = env();
  e.picker.choose(e.data.byId('warsaw'));
  assert.equal(e.picker.isManual(), true);
  assert.equal(e.picker.current('ru').name, 'Варшава');
  assert.equal(e.picker.current('uz_cyr').name, 'Варшава');
  e.ls.setItem('islamtime_last_lat', '41.2');            // any GPS writer
  assert.equal(e.picker.isManual(), false);
  assert.equal(e.picker.current(), null);
  e.picker.choose(e.data.byId('istanbul'));
  assert.equal(e.picker.isManual(), true);
  e.picker.markGps();
  assert.equal(e.ls.islamtime_loc_source, 'gps');
  for (const k of ['islamtime_city_name', 'islamtime_city_tz', 'islamtime_city_id', 'islamtime_city_ll']) assert.equal(k in e.ls, false, k);
  assert.equal(e.picker.isManual(), false);
});

test('choose() rejects invalid coordinates and takes the timezone from the API for online results', async () => {
  const e = env();
  assert.equal(e.picker.choose({ lat: 'x', lon: 1 }), false);
  assert.equal(e.picker.choose({ lat: 91, lon: 0 }), false);
  assert.equal(e.picker.choose({ lat: 0, lon: 181 }), false);
  assert.equal(Object.keys(e.ls).length, 0);
  assert.equal(e.picker.choose({ lat: 50.1, lon: 8.7, name: 'Online Town' }), true);
  assert.equal(e.ls.islamtime_city_name, 'Online Town');
  assert.equal(e.ls.islamtime_city_id, '');
  assert.ok(e.fetches.some(f => f.url === '/api/prayer-times?lat=50.1&lon=8.7'));
  await new Promise(r => setImmediate(r));
  assert.equal(e.ls.islamtime_city_tz, 'Europe/Berlin');
});

/* ── Strings ──────────────────────────────────────────── */
test('picker UI strings exist for every app language; Chechen and Avar fall back to Russian', () => {
  const e = env();
  const langs = ['uz', 'uz_cyr', 'ru', 'en', 'tr', 'ar', 'kk', 'tg', 'ky', 'de', 'fr', 'id', 'hi', 'ur', 'fa', 'bn', 'ms'];
  for (const [key, rec] of Object.entries(e.picker.STRINGS)) {
    for (const l of langs) assert.ok(rec[l] && rec[l].trim(), key + '.' + l);
    assert.equal(e.picker.t(key, 'ce'), rec.ru);
    assert.equal(e.picker.t(key, 'av'), rec.ru);
  }
});

/* ── Wiring ───────────────────────────────────────────── */
test('index.html loads the picker assets in order and the service worker precaches them', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const pos = s => html.indexOf(s);
  assert.ok(pos('css/city-picker.css?v=') > 0);
  assert.ok(pos('js/data/cities.js?v=') > 0);
  assert.ok(pos('js/data/cities.js') < pos('js/screens/city-picker.js'));
  assert.ok(pos('js/screens/city-picker.js') < pos('js/screens/dashboard.js'));
  for (const f of ['/css/city-picker.css', '/js/data/cities.js', '/js/screens/city-picker.js']) {
    assert.ok(sw.includes("'" + f + "'"), f + ' precached');
  }
  assert.doesNotMatch(sw, /islamtime-v124'/);
});

test('every entry point opens the picker and GPS writers hand control back to GPS', () => {
  const dash = read('js/screens/dashboard.js');
  const prayer = read('js/screens/prayer.js');
  const mosques = read('js/screens/mosques.js');
  const loc = read('js/screens/location.js');
  assert.match(dash, /#db-locate'\)\?\.addEventListener\('click', _openCityPicker\)/);
  assert.match(dash, /CityPicker\?\.current\(_lang\)/);
  assert.match(prayer, /prayer-location-pill'\)\?\.addEventListener\('click', _onChangeLoc\)/);
  assert.match(prayer, /function _onChangeLoc\(\)[\s\S]*?CityPicker\?\.open\(\)/);
  assert.match(prayer, /id="prayer-choose-city"/);
  assert.match(mosques, /#ms-go-location'\)\)\s*\{ window\.CityPicker\?\.open\(\)/);
  assert.match(loc, /function _skip\(\)[\s\S]*?_goToDashboard\(\);\s*window\.CityPicker\?\.open\(\)/);
  assert.match(loc, /CityPicker\?\.markGps\(\)/);
});

test('background GPS cannot overwrite a chosen city', () => {
  const theme = read('js/theme.js');
  assert.match(theme, /function manualCity\(\)/);
  assert.match(theme, /if \(root && !force && manualCity\(\)\) return false;/);
  assert.match(theme, /read\('islamtime_gps'\) === 'false' \|\| manualCity\(\)\) return;/);
  assert.match(read('js/screens/qibla.js'), /cachedValid && window\.CityPicker\?\.isManual\(\)\) return;/);
});
