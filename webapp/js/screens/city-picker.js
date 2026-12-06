/* ═══════════════════════════════════════════════════
   City picker — choose a city when GPS is skipped or denied.
   Also the single place that saves a chosen city (CityPicker.choose) and
   the one GPS action (CityPicker.useGps) that switches back to GPS.
   ═══════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const win = root;
  const doc = root.document;

  /* Storage: the first three keys are the same ones GPS writes. */
  const K = {
    lat: 'islamtime_last_lat', lon: 'islamtime_last_lon', asked: 'islamtime_location_asked',
    src: 'islamtime_loc_source', name: 'islamtime_city_name', tz: 'islamtime_city_tz',
    id: 'islamtime_city_id', ll: 'islamtime_city_ll',
  };
  const STALE_KEYS = ['islamtime_dash_pt', 'islamtime_prayer_pt_v1', 'islamtime_last_accuracy', 'islamtime_last_location_at'];

  /* UI strings. Chechen and Avar fall back to Russian (no phrase table for these). */
  const S = {
    title: { uz:'Shaharni tanlang', uz_cyr:'Шаҳарни танланг', ru:'Выберите город', en:'Choose city', tr:'Şehir seçin', ar:'اختر المدينة', kk:'Қаланы таңдаңыз', tg:'Шаҳрро интихоб кунед', ky:'Шаарды тандаңыз', de:'Stadt wählen', fr:'Choisir une ville', id:'Pilih kota', hi:'शहर चुनें', ur:'شہر منتخب کریں', fa:'شهر را انتخاب کنید', bn:'শহর বেছে নিন', ms:'Pilih bandar' },
    search: { uz:'Shahar qidirish', uz_cyr:'Шаҳар излаш', ru:'Поиск города', en:'Search city', tr:'Şehir ara', ar:'ابحث عن مدينة', kk:'Қала іздеу', tg:'Ҷустуҷӯи шаҳр', ky:'Шаар издөө', de:'Stadt suchen', fr:'Rechercher une ville', id:'Cari kota', hi:'शहर खोजें', ur:'شہر تلاش کریں', fa:'جستجوی شهر', bn:'শহর খুঁজুন', ms:'Cari bandar' },
    popular: { uz:'Mashhur shaharlar', uz_cyr:'Машҳур шаҳарлар', ru:'Популярные города', en:'Popular cities', tr:'Popüler şehirler', ar:'مدن شائعة', kk:'Танымал қалалар', tg:'Шаҳрҳои маъруф', ky:'Популярдуу шаарлар', de:'Beliebte Städte', fr:'Villes populaires', id:'Kota populer', hi:'लोकप्रिय शहर', ur:'مقبول شہر', fa:'شهرهای پرطرفدار', bn:'জনপ্রিয় শহর', ms:'Bandar popular' },
    results: { uz:'Natijalar', uz_cyr:'Натижалар', ru:'Результаты', en:'Results', tr:'Sonuçlar', ar:'النتائج', kk:'Нәтижелер', tg:'Натиҷаҳо', ky:'Жыйынтыктар', de:'Ergebnisse', fr:'Résultats', id:'Hasil', hi:'परिणाम', ur:'نتائج', fa:'نتایج', bn:'ফলাফল', ms:'Hasil' },
    gps: { uz:'GPS dan foydalanish', uz_cyr:'GPS дан фойдаланиш', ru:'Использовать GPS', en:'Use GPS', tr:'GPS kullan', ar:'استخدم GPS', kk:'GPS қолдану', tg:'GPS истифода баред', ky:'GPS колдонуу', de:'GPS verwenden', fr:'Utiliser le GPS', id:'Gunakan GPS', hi:'GPS का उपयोग करें', ur:'GPS استعمال کریں', fa:'استفاده از GPS', bn:'GPS ব্যবহার করুন', ms:'Guna GPS' },
    gpsBusy: { uz:'Aniqlanmoqda…', uz_cyr:'Аниқланмоқда…', ru:'Определяем…', en:'Detecting…', tr:'Algılanıyor…', ar:'جارٍ التحديد…', kk:'Анықталуда…', tg:'Муайян мешавад…', ky:'Аныкталууда…', de:'Wird ermittelt…', fr:'Détection…', id:'Mendeteksi…', hi:'पता लगाया जा रहा है…', ur:'معلوم کیا جا رہا ہے…', fa:'در حال تشخیص…', bn:'শনাক্ত করা হচ্ছে…', ms:'Mengesan…' },
    close: { uz:'Yopish', uz_cyr:'Ёпиш', ru:'Закрыть', en:'Close', tr:'Kapat', ar:'إغلاق', kk:'Жабу', tg:'Пӯшидан', ky:'Жабуу', de:'Schließen', fr:'Fermer', id:'Tutup', hi:'बंद करें', ur:'بند کریں', fa:'بستن', bn:'বন্ধ করুন', ms:'Tutup' },
    none: { uz:'Shahar topilmadi', uz_cyr:'Шаҳар топилмади', ru:'Город не найден', en:'No city found', tr:'Şehir bulunamadı', ar:'لم يتم العثور على مدينة', kk:'Қала табылмады', tg:'Шаҳр ёфт нашуд', ky:'Шаар табылган жок', de:'Keine Stadt gefunden', fr:'Aucune ville trouvée', id:'Kota tidak ditemukan', hi:'कोई शहर नहीं मिला', ur:'کوئی شہر نہیں ملا', fa:'شهری پیدا نشد', bn:'কোনো শহর পাওয়া যায়নি', ms:'Bandar tidak ditemui' },
    searching: { uz:'Qidirilmoqda…', uz_cyr:'Қидирилмоқда…', ru:'Поиск…', en:'Searching…', tr:'Aranıyor…', ar:'جارٍ البحث…', kk:'Ізделуде…', tg:'Ҷустуҷӯ…', ky:'Изделүүдө…', de:'Suche läuft…', fr:'Recherche…', id:'Mencari…', hi:'खोज रहे हैं…', ur:'تلاش جاری ہے…', fa:'در حال جستجو…', bn:'খোঁজা হচ্ছে…', ms:'Mencari…' },
    gpsDenied: { uz:'Joylashuvga ruxsat berilmadi. Shaharni tanlang.', uz_cyr:'Жойлашувга рухсат берилмади. Шаҳарни танланг.', ru:'Доступ к местоположению запрещён. Выберите город.', en:'Location access denied. Pick a city instead.', tr:'Konum izni verilmedi. Bir şehir seçin.', ar:'تم رفض الوصول إلى الموقع. اختر مدينة.', kk:'Орналасуға рұқсат берілмеді. Қаланы таңдаңыз.', tg:'Иҷозат ба мавқеъ дода нашуд. Шаҳрро интихоб кунед.', ky:'Жайгашууга уруксат берилген жок. Шаарды тандаңыз.', de:'Standortzugriff verweigert. Wähle eine Stadt.', fr:'Accès à la position refusé. Choisissez une ville.', id:'Akses lokasi ditolak. Pilih kota.', hi:'स्थान की अनुमति नहीं मिली। शहर चुनें।', ur:'مقام تک رسائی مسترد۔ شہر منتخب کریں۔', fa:'دسترسی به موقعیت رد شد. یک شهر انتخاب کنید.', bn:'অবস্থানের অনুমতি দেওয়া হয়নি। একটি শহর বেছে নিন।', ms:'Akses lokasi ditolak. Pilih bandar.' },
    gpsFail: { uz:'Joylashuv aniqlanmadi. Shaharni tanlang.', uz_cyr:'Жойлашув аниқланмади. Шаҳарни танланг.', ru:'Не удалось определить местоположение. Выберите город.', en:'Could not detect location. Pick a city instead.', tr:'Konum algılanamadı. Bir şehir seçin.', ar:'تعذّر تحديد الموقع. اختر مدينة.', kk:'Орналасуды анықтау мүмкін болмады. Қаланы таңдаңыз.', tg:'Мавқеъ муайян нашуд. Шаҳрро интихоб кунед.', ky:'Жайгашууну аныктоо мүмкүн болбоду. Шаарды тандаңыз.', de:'Standort nicht ermittelt. Wähle eine Stadt.', fr:'Position introuvable. Choisissez une ville.', id:'Lokasi tidak terdeteksi. Pilih kota.', hi:'स्थान का पता नहीं चला। शहर चुनें।', ur:'مقام معلوم نہیں ہو سکا۔ شہر منتخب کریں۔', fa:'موقعیت تشخیص داده نشد. یک شهر انتخاب کنید.', bn:'অবস্থান শনাক্ত করা যায়নি। একটি শহর বেছে নিন।', ms:'Lokasi tidak dapat dikesan. Pilih bandar.' },
  };

  function lang() {
    let l = win.App && win.App.state && win.App.state.lang;
    if (!l) { try { l = win.localStorage.getItem('islamtime_lang'); } catch (_) {} }
    return l || 'uz';
  }
  function t(key, l) {
    const rec = S[key]; l = l || lang();
    if (!rec) return key;
    return rec[l] || ((l === 'ce' || l === 'av') ? rec.ru : '') || rec.en;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }
  function ls() { try { return win.localStorage; } catch (_) { return null; } }
  function get(key) { const s = ls(); try { return s ? s.getItem(key) : null; } catch (_) { return null; } }
  function set(key, value) { const s = ls(); try { if (s) s.setItem(key, String(value)); } catch (_) {} }
  function del(key) { const s = ls(); try { if (s) s.removeItem(key); } catch (_) {} }

  /* ── State readers ───────────────────────────────────────── */
  /* A chosen city only counts while the stored coordinates are still its own.
     Any GPS writer that overwrites the coordinates therefore wins automatically. */
  function isManual() {
    if (get(K.src) !== 'city') return false;
    const ll = get(K.ll);
    return !!ll && ll === get(K.lat) + ',' + get(K.lon);
  }
  function current(l) {
    if (!isManual()) return null;
    const rec = win.CityData && win.CityData.byId(get(K.id) || '');
    return {
      id: get(K.id) || '',
      name: rec ? win.CityData.displayName(rec, l || lang()) : (get(K.name) || ''),
      tz: get(K.tz) || '',
      lat: parseFloat(get(K.lat)), lon: parseFloat(get(K.lon)),
    };
  }

  /* ── Writers ─────────────────────────────────────────────── */
  function dropStaleCaches() {
    STALE_KEYS.forEach(del);
    const s = ls();
    try { Object.keys(s).filter(k => k.startsWith('islamtime_mosques_')).forEach(k => s.removeItem(k)); } catch (_) {}
  }

  /* GPS result took over: forget the chosen city. */
  function markGps() {
    set(K.src, 'gps');
    [K.name, K.tz, K.id, K.ll].forEach(del);
  }

  function syncServer(lat, lon, city) {
    const userId = win.Telegram && win.Telegram.WebApp && win.Telegram.WebApp.initDataUnsafe && win.Telegram.WebApp.initDataUnsafe.user && win.Telegram.WebApp.initDataUnsafe.user.id;
    const deviceId = win.IslamNative && win.IslamNative.deviceId && win.IslamNative.deviceId();
    if (!(userId || deviceId) || typeof win.fetch !== 'function') return;
    win.fetch('/api/user/location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId || null, device_id: deviceId || null, lat, lon, city: city || '' }),
    }).catch(function () {});
  }

  function notify(lat, lon, source) {
    doc.dispatchEvent(new win.CustomEvent('islamtime:locationchange', { detail: { lat, lon, source } }));
  }

  /* city: { lat, lon, tz?, id?, name? } or a CityData record. Returns true when saved. */
  function choose(city) {
    const lat = Number(city && city.lat), lon = Number(city && city.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return false;
    const name = (city.name || (win.CityData && win.CityData.displayName(city, lang())) || '').trim();
    set(K.asked, '1');
    set(K.lat, lat);
    set(K.lon, lon);
    set(K.src, 'city');
    set(K.name, name);
    set(K.id, city.id || '');
    set(K.ll, lat + ',' + lon);
    if (city.tz) set(K.tz, city.tz); else del(K.tz);
    dropStaleCaches();
    if (win.ThemeEngine) win.ThemeEngine.setLocation(lat, lon, { force: true, city: true });
    syncServer(lat, lon, name);
    notify(lat, lon, 'city');
    /* Online results carry no timezone: take it from the prayer-times answer. */
    if (!city.tz && typeof win.fetch === 'function') {
      win.fetch('/api/prayer-times?lat=' + lat + '&lon=' + lon)
        .then(r => r.json())
        .then(j => { if (j && j.timezone && get(K.ll) === lat + ',' + lon) set(K.tz, j.timezone); })
        .catch(function () {});
    }
    return true;
  }

  /* ── GPS (the only action that switches back from a chosen city) ── */
  function position() {
    const opts = { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 };
    const cap = win.Capacitor;
    const nativeGeo = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.Geolocation;
    if (nativeGeo) {
      return Promise.resolve(win._requestLocationPermission ? win._requestLocationPermission() : true).then(ok => {
        if (!ok) throw { code: 1 };
        return nativeGeo.getCurrentPosition(opts).then(p => p.coords);
      });
    }
    if (!win.navigator || !win.navigator.geolocation) return Promise.reject({ code: 2 });
    return new Promise((resolve, reject) =>
      win.navigator.geolocation.getCurrentPosition(p => resolve(p.coords), reject, opts));
  }

  /* Resolves { ok:true } or { ok:false, code } (1 = denied). */
  function useGps() {
    return position().then(c => {
      const lat = c.latitude, lon = c.longitude;
      set(K.asked, '1');
      set(K.lat, lat);
      set(K.lon, lon);
      set('islamtime_gps', 'true');
      markGps();
      dropStaleCaches();
      if (win.ThemeEngine) win.ThemeEngine.setLocation(lat, lon, { force: true });
      syncServer(lat, lon, '');
      notify(lat, lon, 'gps');
      return { ok: true };
    }, err => ({ ok: false, code: err && err.code }));
  }

  /* ── Dialog ──────────────────────────────────────────────── */
  let _root = null, _prevFocus = null, _inerted = [], _timer = null, _abort = null, _request = 0;
  let _items = [], _opts = {};

  const ICON_PIN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/><path d="M17.657 16.657l-4.243 4.243a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0z"/></svg>';
  const ICON_X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';
  const ICON_SEARCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0"/><path d="M21 21l-6-6"/></svg>';

  /* Uzbek country names, generated from ICU (tools/gen-country-names.cjs): some
     Telegram / Android WebViews have no Uzbek locale data and show "Uzbekistan". */
  const COUNTRY_NAMES = {
    uz: {AE:"Birlashgan Arab Amirliklari",AF:"Afg'oniston",AL:"Albaniya",AM:"Armaniston",AR:"Argentina",AT:"Avstriya",AU:"Avstraliya",AZ:"Ozarbayjon",BA:"Bosniya va Gertsegovina",BD:"Bangladesh",BE:"Belgiya",BG:"Bolgariya",BH:"Bahrayn",BN:"Bruney",BR:"Braziliya",BY:"Belarus",CA:"Kanada",CH:"Shveytsariya",CI:"Kot-d'Ivuar",CL:"Chili",CN:"Xitoy",CO:"Kolumbiya",CY:"Kipr",CZ:"Chexiya",DE:"Germaniya",DK:"Daniya",DZ:"Jazoir",EE:"Estoniya",EG:"Misr",ES:"Ispaniya",ET:"Efiopiya",FI:"Finlandiya",FR:"Fransiya",GB:"Buyuk Britaniya",GE:"Gruziya",GH:"Gana",GR:"Gretsiya",HK:"Gonkong (Xitoy MMH)",HR:"Xorvatiya",HU:"Vengriya",ID:"Indoneziya",IE:"Irlandiya",IN:"Hindiston",IQ:"Iroq",IR:"Eron",IT:"Italiya",JO:"Iordaniya",JP:"Yaponiya",KE:"Keniya",KG:"Qirg'iziston",KR:"Janubiy Koreya",KW:"Quvayt",KZ:"Qozog'iston",LB:"Livan",LK:"Shri-Lanka",LT:"Litva",LV:"Latviya",LY:"Liviya",MA:"Marokash",MD:"Moldova",MK:"Shimoliy Makedoniya",ML:"Mali",MR:"Mavritaniya",MV:"Maldiv orollari",MX:"Meksika",MY:"Malayziya",NE:"Niger",NG:"Nigeriya",NL:"Niderlandiya",NO:"Norvegiya",NP:"Nepal",NZ:"Yangi Zelandiya",OM:"Ummon",PE:"Peru",PH:"Filippin",PK:"Pokiston",PL:"Polsha",PS:"Falastin hududlari",PT:"Portugaliya",QA:"Qatar",RO:"Ruminiya",RS:"Serbiya",RU:"Rossiya",SA:"Saudiya Arabistoni",SD:"Sudan",SE:"Shvetsiya",SG:"Singapur",SN:"Senegal",SO:"Somali",SY:"Suriya",TD:"Chad",TH:"Tailand",TJ:"Tojikiston",TM:"Turkmaniston",TN:"Tunis",TR:"Turkiya",TZ:"Tanzaniya",UA:"Ukraina",UG:"Uganda",US:"Amerika Qo'shma Shtatlari",UZ:"O'zbekiston",XK:"Kosovo",YE:"Yaman",ZA:"Janubiy Afrika Respublikasi"},
    uz_cyr: {AE:"Бирлашган Араб Амирликлари",AF:"Афғонистон",AL:"Албания",AM:"Арманистон",AR:"Аргентина",AT:"Австрия",AU:"Австралия",AZ:"Озарбайжон",BA:"Босния ва Герцеговина",BD:"Бангладеш",BE:"Бельгия",BG:"Болгария",BH:"Баҳрайн",BN:"Бруней",BR:"Бразилия",BY:"Беларус",CA:"Канада",CH:"Швейцария",CI:"Кот-д’Ивуар",CL:"Чили",CN:"Хитой",CO:"Колумбия",CY:"Кипр",CZ:"Чехия",DE:"Германия",DK:"Дания",DZ:"Жазоир",EE:"Эстония",EG:"Миср",ES:"Испания",ET:"Эфиопия",FI:"Финляндия",FR:"Франция",GB:"Буюк Британия",GE:"Грузия",GH:"Гана",GR:"Греция",HK:"Гонконг (Хитой ММҲ)",HR:"Хорватия",HU:"Венгрия",ID:"Индонезия",IE:"Ирландия",IN:"Ҳиндистон",IQ:"Ироқ",IR:"Эрон",IT:"Италия",JO:"Иордания",JP:"Япония",KE:"Кения",KG:"Қирғизистон",KR:"Жанубий Корея",KW:"Қувайт",KZ:"Қозоғистон",LB:"Ливан",LK:"Шри-Ланка",LT:"Литва",LV:"Латвия",LY:"Ливия",MA:"Марокаш",MD:"Молдова",MK:"Шимолий Македония",ML:"Мали",MR:"Мавритания",MV:"Мальдив ороллари",MX:"Мексика",MY:"Малайзия",NE:"Нигер",NG:"Нигерия",NL:"Нидерландия",NO:"Норвегия",NP:"Непал",NZ:"Янги Зеландия",OM:"Уммон",PE:"Перу",PH:"Филиппин",PK:"Покистон",PL:"Польша",PS:"Фаластин ҳудуди",PT:"Португалия",QA:"Қатар",RO:"Руминия",RS:"Сербия",RU:"Россия",SA:"Саудия Арабистони",SD:"Судан",SE:"Швеция",SG:"Сингапур",SN:"Сенегал",SO:"Сомали",SY:"Сурия",TD:"Чад",TH:"Таиланд",TJ:"Тожикистон",TM:"Туркманистон",TN:"Тунис",TR:"Туркия",TZ:"Танзания",UA:"Украина",UG:"Уганда",US:"Америка Қўшма Штатлари",UZ:"Ўзбекистон",XK:"Косово",YE:"Яман",ZA:"Жанубий Африка Республикаси"},
  };
  const _regions = {};
  function country(cc, l) {
    if (!cc) return '';
    const fixed = COUNTRY_NAMES[l] && COUNTRY_NAMES[l][cc];
    if (fixed) return fixed;
    try {
      const tag = l === 'uz_cyr' ? 'uz-Cyrl' : (l === 'ce' || l === 'av' ? 'ru' : l);
      const dn = _regions[tag] || (_regions[tag] = new Intl.DisplayNames([tag], { type: 'region' }));
      return dn.of(cc) || cc;
    } catch (_) { return cc; }
  }

  function rowsHTML(l) {
    const cur = current(l);
    return _items.map((c, i) => {
      const on = cur && ((c.id && c.id === cur.id) || (!c.id && Math.abs(c.lat - cur.lat) < 1e-6 && Math.abs(c.lon - cur.lon) < 1e-6));
      return '<li><button type="button" class="cp-row' + (on ? ' cp-row-on' : '') + '" data-i="' + i + '"' + (on ? ' aria-current="true"' : '') + '>' +
        '<span class="cp-row-pin">' + ICON_PIN + '</span>' +
        '<span class="cp-row-text"><span class="cp-row-name">' + esc(c.label) + '</span>' +
        '<span class="cp-row-sub">' + esc(c.sub) + '</span></span></button></li>';
    }).join('');
  }

  function toItem(c, l) {
    return { id: c.id || '', lat: c.lat, lon: c.lon, tz: c.tz || '', cc: c.cc || '',
      label: c.label || win.CityData.displayName(c, l), sub: c.sub != null ? c.sub : country(c.cc, l) };
  }

  function setStatus(text) {
    const el = _root && _root.querySelector('#cp-status');
    if (el) el.textContent = text || '';
  }

  function paint(query) {
    if (!_root) return;
    const l = lang();
    const q = (query || '').trim();
    const local = q ? win.CityData.search(q, 40) : win.CityData.popular();
    _items = local.map(c => toItem(c, l));
    _root.querySelector('#cp-sub').textContent = q ? t('results', l) : t('popular', l);
    _root.querySelector('#cp-list').innerHTML = rowsHTML(l);
    setStatus(q && !_items.length ? t('none', l) : '');
  }

  /* Optional online fallback: same OpenStreetMap service the dashboard already uses. */
  function onlineSearch(q) {
    const l = lang();
    const mine = ++_request;
    if (_abort) { try { _abort.abort(); } catch (_) {} }
    _abort = typeof win.AbortController === 'function' ? new win.AbortController() : null;
    /* Results already on screen: search online quietly. Never leave "Searching…" up:
       the request is cut after 6 s and the status is cleared on every outcome. */
    if (!_items.length) setStatus(t('searching', l));
    const ctl = _abort;
    const cut = win.setTimeout(() => { try { ctl && ctl.abort(); } catch (_) {} }, 6000);
    const settle = () => { win.clearTimeout(cut); if (mine === _request && _root) setStatus(_items.length ? '' : t('none', l)); };
    const accept = l === 'uz_cyr' ? 'uz' : (l === 'ce' || l === 'av' ? 'ru' : l);
    win.fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=' + encodeURIComponent(q), {
      headers: { 'Accept-Language': accept }, signal: _abort ? _abort.signal : undefined,
    }).then(r => r.json()).then(list => {
      if (mine !== _request || !_root) return;
      const known = _items.slice();
      (Array.isArray(list) ? list : []).forEach(d => {
        const lat = parseFloat(d.lat), lon = parseFloat(d.lon);
        const a = d.address || {};
        const label = d.name || a.city || a.town || a.village || String(d.display_name || '').split(',')[0];
        if (!label || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
        if (known.some(k => Math.abs(k.lat - lat) < 0.3 && Math.abs(k.lon - lon) < 0.3)) return;
        const item = { id: '', lat, lon, tz: '', cc: '', label, sub: a.country || '' };
        known.push(item); _items.push(item);
      });
      _root.querySelector('#cp-list').innerHTML = rowsHTML(l);
    }).catch(() => {}).then(settle);
  }

  function onInput() {
    const q = _root.querySelector('#cp-search').value;
    paint(q);
    if (_timer) win.clearTimeout(_timer);
    _request++;
    if (_abort) { try { _abort.abort(); } catch (_) {} }
    if (q.trim().length >= 3 && _items.length < 5 && typeof win.fetch === 'function') {
      _timer = win.setTimeout(() => onlineSearch(q.trim()), 500);
    }
  }

  function focusables() {
    return Array.from(_root.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])'))
      .filter(el => !el.disabled && el.offsetParent !== null);
  }

  function onKey(e) {
    if (!_root) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (doc.activeElement === first || !_root.contains(doc.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (doc.activeElement === last || !_root.contains(doc.activeElement))) { e.preventDefault(); first.focus(); }
  }

  function open(opts) {
    if (_root) return;
    _opts = opts || {};
    const l = lang();
    _prevFocus = doc.activeElement;
    _root = doc.createElement('div');
    _root.className = 'cp-overlay';
    _root.id = 'cp-overlay';
    _root.innerHTML =
      '<div class="cp-sheet" id="cp-dialog" role="dialog" aria-modal="true" aria-labelledby="cp-title">' +
        '<div class="cp-head">' +
          '<h2 class="cp-title" id="cp-title">' + esc(t('title', l)) + '</h2>' +
          '<button type="button" class="cp-close" id="cp-close" aria-label="' + esc(t('close', l)) + '">' + ICON_X + '</button>' +
        '</div>' +
        '<div class="cp-searchbox">' +
          '<label class="cp-sr" for="cp-search">' + esc(t('search', l)) + '</label>' +
          '<span class="cp-searchico">' + ICON_SEARCH + '</span>' +
          '<input id="cp-search" class="cp-search" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="' + esc(t('search', l)) + '">' +
        '</div>' +
        '<button type="button" class="cp-gps" id="cp-gps">' + ICON_PIN + '<span id="cp-gps-lbl">' + esc(t('gps', l)) + '</span></button>' +
        '<p class="cp-status" id="cp-status" role="status" aria-live="polite"></p>' +
        '<h3 class="cp-sub" id="cp-sub"></h3>' +
        '<ul class="cp-list" id="cp-list"></ul>' +
      '</div>';
    doc.body.appendChild(_root);

    /* Everything behind the dialog becomes inert (focus + screen readers). */
    _inerted = Array.from(doc.body.children).filter(el => el !== _root && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && !el.hasAttribute('inert'));
    _inerted.forEach(el => el.setAttribute('inert', ''));

    paint('');
    _root.addEventListener('click', e => {
      if (e.target === _root) { close(); return; }
      const row = e.target.closest && e.target.closest('.cp-row');
      if (row) { pick(Number(row.dataset.i)); return; }
      if (e.target.closest('#cp-close')) close();
      else if (e.target.closest('#cp-gps')) gpsClick();
    });
    _root.addEventListener('keydown', onKey);
    const input = _root.querySelector('#cp-search');
    input.addEventListener('input', onInput);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && _items.length) { e.preventDefault(); pick(0); }
    });
    win.requestAnimationFrame && win.requestAnimationFrame(() => _root && _root.classList.add('cp-open'));
    input.focus();
  }

  function pick(i) {
    const item = _items[i];
    if (!item) return;
    const saved = choose({ id: item.id, lat: item.lat, lon: item.lon, tz: item.tz, name: item.label });
    if (saved) close(true);
  }

  function gpsClick() {
    const btn = _root.querySelector('#cp-gps');
    const lbl = _root.querySelector('#cp-gps-lbl');
    const l = lang();
    if (btn.disabled) return;
    btn.disabled = true;
    lbl.textContent = t('gpsBusy', l);
    setStatus('');
    useGps().then(res => {
      if (!_root) return;
      if (res.ok) { close(true); return; }
      btn.disabled = false;
      lbl.textContent = t('gps', l);
      setStatus(res.code === 1 ? t('gpsDenied', l) : t('gpsFail', l));
    });
  }

  function close(chosen) {
    if (!_root) return;
    if (_timer) win.clearTimeout(_timer);
    _request++;
    if (_abort) { try { _abort.abort(); } catch (_) {} _abort = null; }
    _root.remove();
    _root = null;
    _inerted.forEach(el => el.removeAttribute('inert'));
    _inerted = [];
    if (_prevFocus && _prevFocus.isConnected && typeof _prevFocus.focus === 'function') { try { _prevFocus.focus(); } catch (_) {} }
    _prevFocus = null;
    const done = _opts.onClose;
    _opts = {};
    if (typeof done === 'function') done(!!chosen);
  }

  win.CityPicker = { open, close, choose, useGps, markGps, isManual, current, t, isOpen: () => !!_root, KEYS: K, STRINGS: S };
  if (typeof module === 'object' && module.exports) module.exports = win.CityPicker;
})(typeof window !== 'undefined' ? window : globalThis);
