/* ═══════════════════════════════════════════════════════════════
   Prayer Times Screen  —  Navy+Gold Premium v2
   Tabs: Vaqtlar | Ob-havo | AQI | Sozlama
═══════════════════════════════════════════════════════════════ */

const PrayerScreen = (function () {
  'use strict';

  /* ── State ─────────────────────────────────────────────────── */
  let _data           = null;
  let _countdownId    = null;
  let _lang           = 'uz';
  let _lat            = null;
  let _lon            = null;
  let _tab            = 'vaqt';
  let _weatherRetries = 0;

  const PRAYER_AR = {
    fajr:'الفجر', sunrise:'الشروق', dhuhr:'الظهر',
    asr:'العصر',  maghrib:'المغرب', isha:'العشاء'
  };

  /* ── Local AQI levels (0–500 WHO scale) ─────────────────────── */
  const AQI_LEVELS = [
    { max:50,  label:'Yaxshi',               label_cyr:'Яхши',                label_ru:'Хорошо',            label_en:'Good',
               label_tr:'İyi',              label_ar:'جيد',                 label_kk:'Жақсы',            label_tg:'Хуб',
               label_ky:'Жакшы',            label_de:'Gut',                 label_fr:'Bon',               label_id:'Baik',
               label_hi:'अच्छा',             label_ur:'اچھا',                color:'#4fcfa0', safe:true  },
    { max:100, label:"O'rtacha",             label_cyr:'Ўртача',              label_ru:'Умеренно',          label_en:'Moderate',
               label_tr:'Orta',             label_ar:'معتدل',               label_kk:'Орташа',           label_tg:'Мӯтадил',
               label_ky:'Орто',             label_de:'Mäßig',               label_fr:'Modéré',            label_id:'Sedang',
               label_hi:'मध्यम',             label_ur:'درمیانہ',             color:'#a3e635', safe:true  },
    { max:150, label:'Sezgirlar uchun zarar',label_cyr:'Сезгирлар учун зарар',label_ru:'Вредно (чувствит.)',label_en:'Sensitive Groups',
               label_tr:'Hassaslar için',   label_ar:'ضار بالحساسين',       label_kk:'Сезімталдарға зиян',label_tg:'Барои ҳассосон',
               label_ky:'Сезгирлер үчүн',  label_de:'Empfindliche Gruppen',label_fr:'Groupes sensibles',label_id:'Sensitif',
               label_hi:'संवेदनशील समूह',   label_ur:'حساس گروہ',           color:'#f59e0b', safe:false },
    { max:200, label:'Zararli',              label_cyr:'Зарарли',             label_ru:'Вредно',            label_en:'Unhealthy',
               label_tr:'Sağlıksız',        label_ar:'ضار',                 label_kk:'Зиянды',           label_tg:'Зарарнок',
               label_ky:'Зыяндуу',          label_de:'Ungesund',            label_fr:'Malsain',           label_id:'Tidak sehat',
               label_hi:'अस्वस्थ',           label_ur:'نقصاندہ',             color:'#f97316', safe:false },
    { max:300, label:'Juda zararli',         label_cyr:'Жуда зарарли',        label_ru:'Очень вредно',      label_en:'Very Unhealthy',
               label_tr:'Çok sağlıksız',    label_ar:'ضار جداً',            label_kk:'Өте зиянды',       label_tg:'Хеле зарарнок',
               label_ky:'Абдан зыяндуу',   label_de:'Sehr ungesund',       label_fr:'Très malsain',      label_id:'Sangat tidak sehat',
               label_hi:'बहुत अस्वस्थ',     label_ur:'بہت نقصاندہ',         color:'var(--danger)', safe:false },
    { max:500, label:'Xavfli',              label_cyr:'Хавфли',              label_ru:'Опасно',            label_en:'Hazardous',
               label_tr:'Tehlikeli',        label_ar:'خطر',                 label_kk:'Қауіпті',          label_tg:'Хатарнок',
               label_ky:'Кооптуу',          label_de:'Gefährlich',          label_fr:'Dangereux',         label_id:'Berbahaya',
               label_hi:'खतरनाक',            label_ur:'خطرناک',              color:'#c084fc', safe:false },
  ];

  function _getAqiLevel(v) {
    return AQI_LEVELS.find(l => v <= l.max) || AQI_LEVELS[5];
  }

  /* ── Notification prefs (localStorage) ──────────────────────── */
  function _getNotifPrefs() {
    try { return JSON.parse(localStorage.getItem('islamtime_notif_v1') || '{}'); }
    catch { return {}; }
  }
  function _setNotifPref(k, v) {
    const p = _getNotifPrefs(); p[k] = v;
    localStorage.setItem('islamtime_notif_v1', JSON.stringify(p));
  }
  function _getTimingPref(key) {
    const p = _getNotifPrefs();
    return p['timing_' + key] ?? 0;
  }
  function _getNotifMode() {
    const p = _getNotifPrefs();
    return ['silent','sound','vibrate','adhan'].includes(p.mode) ? p.mode : 'sound';
  }

  /* ── i18n strings ──────────────────────────────────────────── */
  const L = {
    title:      { uz:'Namoz vaqtlari', uz_cyr:'Намоз вақтлари', en:'Prayer Times',
                  ru:'Время намаза',   tr:'Namaz Vakitleri',     ar:'مواقيت الصلاة',
                  kk:'Намаз уақыттары',tg:'Вақти намоз',        ky:'Намаз убактылары',
                  de:'Gebetszeiten',   fr:'Heures de prière',   id:'Waktu Sholat',
                  hi:'नमाज़ का वक्त',  ur:'نماز کے اوقات' },

    nextPrayer: { uz:'Keyingi namoz', uz_cyr:'Кейинги намоз', en:'Next Prayer',
                  ru:'Следующий намаз',tr:'Sonraki Namaz',     ar:'الصلاة القادمة',
                  kk:'Келесі намаз',  tg:'Намози навбатӣ',    ky:'Кийинки намаз',
                  de:'Nächstes Gebet',fr:'Prochaine prière',  id:'Sholat Berikutnya',
                  hi:'अगली नमाज़',    ur:'اگلی نماز' },

    allDone:    { uz:"Barcha namozlar o'tdi 🌙", uz_cyr:'Барча намозлар ўтди 🌙',
                  en:'All prayers done 🌙',              ru:'Все намазы прошли 🌙',
                  tr:'Tüm namazlar bitti 🌙',            ar:'انتهت الصلوات 🌙',
                  kk:'Барлық намаздар аяқталды 🌙',      tg:'Ҳамаи намозҳо гузаштанд 🌙',
                  ky:'Бардык намаздар аяктады 🌙',       de:'Alle Gebete erledigt 🌙',
                  fr:'Toutes les prières terminées 🌙',  id:'Semua sholat selesai 🌙',
                  hi:'आज की नमाज़ें हो गईं 🌙',          ur:'آج کی نمازیں ختم 🌙' },

    refresh:    { uz:'🔄 Yangilash',  uz_cyr:'🔄 Янгилаш', en:'🔄 Refresh',
                  ru:'🔄 Обновить',   tr:'🔄 Yenile',       ar:'🔄 تحديث',
                  kk:'🔄 Жаңарту',   tg:'🔄 Навсоз кардан',ky:'🔄 Жаңылоо',
                  de:'🔄 Aktualisieren',fr:'🔄 Actualiser', id:'🔄 Perbarui',
                  hi:'🔄 रिफ्रेश',   ur:'🔄 تازہ کریں' },

    changeLoc:  { uz:"📍 Lokatsiyani o'zgartirish", uz_cyr:'📍 Локацияни ўзгартириш',
                  en:'📍 Change Location',            ru:'📍 Изменить локацию',
                  tr:'📍 Konumu değiştir',            ar:'📍 تغيير الموقع',
                  kk:'📍 Орынды өзгерту',            tg:'📍 Мавқеатро иваз кунед',
                  ky:'📍 Жайгашкан жерди өзгөртүү', de:'📍 Standort ändern',
                  fr:"📍 Changer d'emplacement",     id:'📍 Ubah lokasi',
                  hi:'📍 स्थान बदलें',               ur:'📍 مقام تبدیل کریں' },

    loading:    { uz:'Namoz vaqtlari yuklanmoqda…', uz_cyr:'Намоз вақтлари юкланмоқда…',
                  en:'Loading prayer times…',        ru:'Загрузка намаза…',
                  tr:'Namaz vakitleri yükleniyor…',  ar:'جاري التحميل…',
                  kk:'Жүктелуде…',                  tg:'Бор карда мешавад…',
                  ky:'Жүктөлүүдө…',                 de:'Wird geladen…',
                  fr:'Chargement…',                  id:'Memuat…',
                  hi:'लोड हो रहा है…',              ur:'لوڈ ہو رہا ہے…' },

    locError:   { uz:'Lokatsiyaga ruxsat berilmadi yoki xatolik yuz berdi.',
                  uz_cyr:'Жойга рухсат берилмади ёки хатолик юз берди.',
                  en:'Location access denied or an error occurred.',
                  ru:'Доступ к геолокации отклонён или произошла ошибка.',
                  tr:'Konum erişimi reddedildi veya hata oluştu.',
                  ar:'تم رفض الوصول إلى الموقع أو حدث خطأ.',
                  kk:'Геолокацияға рұқсат берілмеді немесе қате орын алды.',
                  tg:'Дастрасӣ ба ҷуғрофиё рад карда шуд ё хато рӯй дод.',
                  ky:'Жайгашкан жерге уруксат берилген жок же ката чыкты.',
                  de:'Standortzugriff verweigert oder Fehler aufgetreten.',
                  fr:'Accès à la localisation refusé ou erreur survenue.',
                  id:'Akses lokasi ditolak atau terjadi kesalahan.',
                  hi:'स्थान की अनुमति अस्वीकार या त्रुटि हुई।',
                  ur:'مقام تک رسائی منع یا خرابی پیش آئی۔' },

    tryAgain:   { uz:'Qayta urinish',  uz_cyr:'Қайта уриниш',
                  en:'Try Again',      ru:'Повторить',
                  tr:'Tekrar Dene',    ar:'حاول مجدداً',
                  kk:'Қайта көріңіз', tg:'Бори дигар кӯшиш кунед',
                  ky:'Кайра аракет',  de:'Erneut versuchen',
                  fr:'Réessayer',     id:'Coba lagi',
                  hi:'पुनः प्रयास',  ur:'دوبارہ کوشش' },

    weather:    { uz:'Ob-havo',     uz_cyr:'Об-ҳаво',  en:'Weather',  ru:'Погода',
                  tr:'Hava durumu', ar:'الطقس',          kk:'Ауа райы', tg:'Обу ҳаво',
                  ky:'Аба ырайы',   de:'Wetter',         fr:'Météo',    id:'Cuaca',
                  hi:'मौसम',        ur:'موسم' },

    airQuality: { uz:'Havo sifati',     uz_cyr:'Ҳаво сифати', en:'Air Quality',
                  ru:'Качество воздуха',tr:'Hava kalitesi',    ar:'جودة الهواء',
                  kk:'Ауа сапасы',     tg:'Сифати ҳаво',      ky:'Аба сапаты',
                  de:'Luftqualität',   fr:"Qualité de l'air",  id:'Kualitas Udara',
                  hi:'वायु गुणवत्ता', ur:'ہوا کا معیار' },

    dailyAyah:  { uz:'Kunlik oyat',     uz_cyr:'Кунлик оят',   en:'Daily Ayah',
                  ru:'Аят дня',         tr:'Günün Ayeti',       ar:'آية اليوم',
                  kk:'Күндегі аят',    tg:'Ояти рӯзона',       ky:'Күнүмдүк аят',
                  de:'Tagesayah',      fr:'Verset du jour',     id:'Ayat Harian',
                  hi:'आज की आयत',     ur:'آج کی آیت' },

    dailyHadith:{ uz:'Kunlik hadis',    uz_cyr:'Кунлик ҳадис', en:'Daily Hadith',
                  ru:'Хадис дня',       tr:'Günün Hadisi',      ar:'حديث اليوم',
                  kk:'Күндегі хадис',  tg:'Ҳадиси рӯзона',    ky:'Күнүмдүк хадис',
                  de:'Tageshadith',    fr:'Hadith du jour',     id:'Hadits Harian',
                  hi:'आज का हदीस',    ur:'آج کا حدیث' },

    qazoLink:   { uz:'📿 Qazo namozlari', uz_cyr:'📿 Қазо намозлари', en:'📿 Missed Prayers (Qazo)',
                  ru:'📿 Восполнение намазов', tr:'📿 Kaza Namazları',  ar:'📿 قضاء الصلوات',
                  kk:'📿 Қаза намаздары',     tg:'📿 Қазои намозҳо',   ky:'📿 Каза намаздары',
                  de:'📿 Nachzuholende Gebete', fr:'📿 Prières à rattraper', id:'📿 Sholat Qadha',
                  hi:'📿 क़ज़ा नमाज़ें',       ur:'📿 قضاء نمازیں' },

    monthlyLink:{ uz:'📅 Oylik namoz taqvimi', uz_cyr:'📅 Ойлик намоз тақвими', en:'📅 Monthly Prayer Calendar',
                  ru:'📅 Месячный календарь намазов', tr:'📅 Aylık Namaz Takvimi', ar:'📅 التقويم الشهري للصلاة',
                  kk:'📅 Айлық намаз күнтізбесі', tg:'📅 Тақвими моҳонаи намоз', ky:'📅 Айлык намаз календары',
                  de:'📅 Monatlicher Gebetskalender', fr:'📅 Calendrier mensuel des prières', id:'📅 Kalender Sholat Bulanan',
                  hi:'📅 मासिक नमाज़ कैलेंडर',  ur:'📅 ماہانہ نماز کیلنڈر' },

    feelsLike:  { uz:'Seziladi',    uz_cyr:'Сезилади', en:'Feels',    ru:'Ощущается',
                  tr:'Hissedilen',  ar:'يبدو',          kk:'Сезіледі', tg:'Эҳсос мешавад',
                  ky:'Сезилет',    de:'Gefühlt',        fr:'Ressenti', id:'Terasa',
                  hi:'महसूस',      ur:'محسوس' },

    humidity:   { uz:'Namlik',      uz_cyr:'Намлик',  en:'Humidity',    ru:'Влажность',
                  tr:'Nem',         ar:'الرطوبة',       kk:'Ылғалдылық', tg:'Намӣ',
                  ky:'Нымдуулук',  de:'Feuchtigkeit',  fr:'Humidité',   id:'Kelembaban',
                  hi:'आर्द्रता',   ur:'نمی' },

    wind:       { uz:'Shamol',   uz_cyr:'Шамол', en:'Wind',  ru:'Ветер',
                  tr:'Rüzgar',  ar:'الرياح',      kk:'Жел',  tg:'Шамол',
                  ky:'Шамал',  de:'Wind',         fr:'Vent', id:'Angin',
                  hi:'हवा',    ur:'ہوا' },

    tabVaqt:    { uz:'Vaqtlar',    uz_cyr:'Вақтлар',     en:'Times',    ru:'Времена',
                  tr:'Vakitler',   ar:'الأوقات',           kk:'Уақыттар', tg:'Вақтҳо',
                  ky:'Убактылар', de:'Zeiten',             fr:'Horaires', id:'Waktu',
                  hi:'समय',       ur:'اوقات' },

    tabObhavo:  { uz:'Ob-havo',  uz_cyr:'Об-ҳаво', en:'Weather', ru:'Погода',
                  tr:'Hava',     ar:'الطقس',         kk:'Ауа',     tg:'Ҳаво',
                  ky:'Аба',     de:'Wetter',         fr:'Météo',   id:'Cuaca',
                  hi:'मौसम',    ur:'موسم' },

    tabAqi:     { uz:'AQI', uz_cyr:'AQI', en:'AQI', ru:'ИКВ', tr:'HKİ',
                  ar:'جودة الهواء', kk:'АКС', tg:'КАҲ', ky:'АКС',
                  de:'LQI', fr:'IQA', id:'IKU', hi:'AQI', ur:'AQI' },

    tabSoz:     { uz:'Sozlama',    uz_cyr:'Созлама',      en:'Settings',  ru:'Настройки',
                  tr:'Ayarlar',    ar:'الإعدادات',          kk:'Параметр', tg:'Танзимот',
                  ky:'Жөндөөлөр', de:'Einstellungen',      fr:'Paramètres',id:'Pengaturan',
                  hi:'सेटिंग्स', ur:'ترتیبات' },

    /* ── Countdown units ── */
    hours:    { uz:'soat',   uz_cyr:'соат',   en:'h',   ru:'ч',      tr:'s',   ar:'س', kk:'сағ', tg:'соат', ky:'саат', de:'Std', fr:'h',   id:'j',   hi:'घं', ur:'گھ'  },
    minutes:  { uz:'daqiqa', uz_cyr:'дақиқа', en:'min', ru:'мин',    tr:'dk',  ar:'د', kk:'мин', tg:'дақ',  ky:'мүн',  de:'Min', fr:'min', id:'mnt', hi:'मि', ur:'من'  },
    seconds:  { uz:'soniya', uz_cyr:'сония',  en:'s',   ru:'с',      tr:'sn',  ar:'ث', kk:'с',   tg:'сон',  ky:'с',    de:'Sek', fr:'s',   id:'dtk', hi:'से', ur:'سی'  },
    remaining:{ uz:'qoldi',  uz_cyr:'қолди',  en:'left',ru:'осталось',tr:'kaldı',ar:'باقي',kk:'қалды',tg:'монд',ky:'калды',de:'noch',fr:'rest.',id:'lagi',hi:'शेष',ur:'باقی' },

    /* ── Sun arc labels ── */
    sunArc:   { uz:'QUYOSH HARAKATI', uz_cyr:'ҚУЁШ ҲАРАКАТИ', en:'SUN MOVEMENT',       ru:'ДВИЖЕНИЕ СОЛНЦА',  tr:'GÜNEŞ HAREKETİ', ar:'حركة الشمس',  kk:'КҮН ҚОЗҒАЛЫСЫ', tg:'ҲАРАКАТИ ОФТОБ',  ky:'КҮН КЫЙМЫЛЫ',    de:'SONNENBEWEGUNG',          fr:'MOUVEMENT DU SOLEIL', id:'PERGERAKAN MATAHARI', hi:'सूर्य गति', ur:'سورج کی حرکت' },
    sunRise:  { uz:'Chiqishi',        uz_cyr:'Чиқиши',         en:'Rise',               ru:'Восход',           tr:'Doğuş',          ar:'شروق',         kk:'Шығу',           tg:'Тулӯъ',           ky:'Чыгуу',          de:'Aufgang',                 fr:'Lever',               id:'Terbit',              hi:'उदय',       ur:'طلوع'          },
    sunSet:   { uz:'Botishi',         uz_cyr:'Ботиши',         en:'Set',                ru:'Закат',            tr:'Batış',          ar:'غروب',         kk:'Батуы',          tg:'Ғуруб',           ky:'Батуу',          de:'Untergang',               fr:'Coucher',             id:'Terbenam',            hi:'अस्त',      ur:'غروب'          },
    dayLen:   { uz:'Kun uzunligi',    uz_cyr:'Кун узунлиги',   en:'Day length',         ru:'День',             tr:'Gün uzunluğu',   ar:'طول النهار',   kk:'Күн ұзақтығы',   tg:'Дарозии рӯз',     ky:'Күндүн узундугу', de:'Tagesdauer',              fr:'Durée du jour',       id:'Panjang hari',        hi:'दिन',       ur:'دن'            },

    /* ── Weather labels ── */
    now:      { uz:'Hozir',  uz_cyr:'Ҳозир',  en:'Now',   ru:'Сейчас', tr:'Şimdi', ar:'الآن', kk:'Қазір', tg:'Ҳозир', ky:'Азыр', de:'Jetzt',   fr:'Maint.', id:'Skrg',     hi:'अभी', ur:'ابھی' },
    today:    { uz:'Bugun',  uz_cyr:'Бугун',  en:'Today', ru:'Сегодня',tr:'Bugün', ar:'اليوم',kk:'Бүгін', tg:'Имрӯз', ky:'Бүгүн',de:'Heute',   fr:"Auj.",   id:'Hari ini', hi:'आज',  ur:'آج'   },
  };

  function _l(key, lang) {
    const d = L[key];
    return d ? localizeRecord(d, lang) : key;
  }
  function _T(lat, cyr, ru, en) { return _resolveT(lat, cyr, ru, en, _lang); }
  function _aqiLabel(lvl) {
    const labels = Object.fromEntries(LANG_META.map(({code}) => [code, lvl['label_' + code]]));
    labels.uz = lvl.label;
    labels.uz_cyr = lvl.label_cyr;
    return localizeRecord(labels, _lang);
  }

  /* ── Render shell ───────────────────────────────────────────── */
  function render() {
    _lang = window.App?.state?.lang || 'uz';
    const el = document.getElementById('screen-prayer');
    if (!el) return;
    el.innerHTML = `
      <div class="screen-inner q-screen">
        <div class="q-header">
          <div class="q-nav-row">
            <button id="prayer-back" class="q-back-btn">
              <img src="assets/icons/tabler/chevron-right.svg" alt="" aria-hidden="true">
              <span>${_lang === 'ar' ? 'الرئيسية' : _T('Bosh sahifa','Бош саҳифа','Главная','Home')}</span>
            </button>
            <button id="prayer-location-pill" class="pm-location-pill" type="button">
              <img src="assets/icons/tabler/map-pin.svg" alt="" aria-hidden="true">
              <span id="pm-nav-city">${_T('Joylashuv','Жойлашув','Место','Location')}</span>
              <img class="pm-location-chevron" src="assets/icons/tabler/chevron-right.svg" alt="" aria-hidden="true">
            </button>
            <button id="prayer-tools" class="pm-tools-btn" type="button" aria-label="Bo'limlar" aria-expanded="false">
              <img src="assets/icons/tabler/settings.svg" alt="" aria-hidden="true">
            </button>
          </div>
          <div class="q-title-block">
            <div class="q-title-main" id="prayer-title">${_l('title', _lang)}</div>
            <div class="pm-hdr-meta" id="pm-hdr-meta">
              <span id="pm-hdr-method" class="pm-hdr-city">Muslim World League</span>
            </div>
            <div class="pm-hdr-date" id="pm-hdr-date"></div>
            <div class="pm-hdr-quote" data-quran-verse="108:2"></div>
          </div>
          <div id="pm-banner-wrap"></div>
          <div class="q-divider" style="margin-top:10px"></div>
          <div class="q-tabs-row" id="pm-tabs-row">
            <button class="q-tab-btn active" data-tab="vaqt">${_l('tabVaqt', _lang)}</button>
            <button class="q-tab-btn" data-tab="obhavo">${_l('tabObhavo', _lang)}</button>
            <button class="q-tab-btn" data-tab="aqi">${_l('tabAqi', _lang)}</button>
            <button class="q-tab-btn" data-tab="sozlama">${_l('tabSoz', _lang)}</button>
          </div>
        </div>
        <div class="pm-content" id="prayer-content"></div>
      </div>`;

    document.getElementById('prayer-back').addEventListener('click', _goBack);
    document.getElementById('prayer-location-pill')?.addEventListener('click', _onChangeLoc);
    document.getElementById('prayer-tools')?.addEventListener('click', function () {
      const row = document.getElementById('pm-tabs-row');
      const open = row?.classList.toggle('pm-tabs-open') || false;
      this.setAttribute('aria-expanded', String(open));
    });
    _bindTabs();
    _fitContent();
    try { window.Telegram?.WebApp?.onEvent('viewportChanged', _fitContent); } catch (_) {}
  }

  /* ── Explicit height fit (bypasses flex/height:100% quirks in WebView) ── */
  function _fitContent() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        const screen  = document.getElementById('screen-prayer');
        const content = document.getElementById('prayer-content');
        if (!screen || !content) return;
        const header = screen.querySelector('.q-header');
        if (!header) return;
        /* window.innerHeight is most reliable; viewportStableHeight may be 0 on first call */
        const tg     = window.Telegram?.WebApp;
        const vh     = tg?.viewportStableHeight;
        const totalH = (vh > 100 ? vh : 0) || window.innerHeight;
        const headH  = header.getBoundingClientRect().height;
        const h      = Math.max(150, totalH - headH);
        content.style.height    = h + 'px';
        content.style.minHeight = '';        /* clear previous minHeight */
        content.style.flex      = 'none';
        content.style.overflowY = 'scroll';
      });
    });
  }

  /* ── Entry point ────────────────────────────────────────────── */
  function load(lang) {
    _lang = lang || window.App?.state?.lang || 'uz';
    _stopCountdown();
    _tab = 'vaqt';
    _weatherRetries = 0;

    /* Title */
    const titleEl = document.getElementById('prayer-title');
    if (titleEl) titleEl.textContent = _l('title', _lang);

    /* Back button — was set at render() time, must match current lang */
    const backBtn = document.getElementById('prayer-back');
    const backLabel = backBtn?.querySelector('span');
    if (backLabel) backLabel.textContent = _lang === 'ar' ? 'الرئيسية' : _T('Bosh sahifa','Бош саҳифа','Главная','Home');

    /* Tab labels — also set at render() time, must be re-translated */
    const row = document.getElementById('pm-tabs-row');
    if (row) {
      const TAB_KEYS = ['tabVaqt', 'tabObhavo', 'tabAqi', 'tabSoz'];
      row.querySelectorAll('.q-tab-btn').forEach((btn, i) => {
        btn.textContent = _l(TAB_KEYS[i], _lang);
        btn.classList.toggle('active', i === 0);
      });
    }

    _showLoading();
    const cycle = ++_loadCycle;
    _getLocation();
    // Never leave the page as an empty/loading surface indefinitely.
    setTimeout(() => {
      if (cycle !== _loadCycle) return;
      const content = document.getElementById('prayer-content');
      if (content?.dataset?.state === 'loading') _showError('network');
    }, 18000);
  }

  function _bindTabs() {
    const row = document.getElementById('pm-tabs-row');
    if (!row) return;
    row.querySelectorAll('.q-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (_tab === btn.dataset.tab) return;
        _tab = btn.dataset.tab;
        row.querySelectorAll('.q-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        row.classList.remove('pm-tabs-open');
        document.getElementById('prayer-tools')?.setAttribute('aria-expanded', 'false');
        if (_data) _renderTabContent();
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });
  }

  /* ══════════════════════════════════════════════════════════════
     LOCATION
  ══════════════════════════════════════════════════════════════ */
  function _getLocation(forceNew = false) {
    /* Fast path: use saved coords for instant load */
    if (!forceNew) {
      const lat = parseFloat(localStorage.getItem('islamtime_last_lat'));
      const lon = parseFloat(localStorage.getItem('islamtime_last_lon'));
      if (!isNaN(lat) && !isNaN(lon)) { _onLocation(lat, lon, true); return; }
    }

    const tgLM = window.Telegram?.WebApp?.LocationManager;
    if (tgLM && typeof tgLM.init === 'function') {
      let _done = false;
      /* 3-second fallback — LocationManager.init() can silently never call back */
      const _t = setTimeout(() => { if (!_done) { _done = true; _browserGeo(); } }, 3000);
      tgLM.init(() => {
        if (_done) return;
        _done = true; clearTimeout(_t);
        if (tgLM.isLocationAvailable && tgLM.isAccessGranted) {
          tgLM.getLocation(loc => {
            if (loc && loc.latitude != null) _onLocation(loc.latitude, loc.longitude);
            else _browserGeo();
          });
        } else { _browserGeo(); }
      });
    } else { _browserGeo(); }
  }

  function _browserGeo() {
    /* Try Capacitor plugin first (handles Android permission dialog internally) */
    const Geo = window.Capacitor?.Plugins?.Geolocation;
    if (Geo && window.Capacitor?.isNativePlatform?.()) {
      console.log('[GPS] prayer: using Capacitor plugin');
      Geo.getCurrentPosition({ enableHighAccuracy: true, timeout: 12000 })
        .then(pos => {
          console.log('[GPS] Capacitor success', pos.coords.latitude, pos.coords.longitude);
          _onLocation(pos.coords.latitude, pos.coords.longitude);
        })
        .catch(err => {
          console.log('[GPS] Capacitor fail:', err?.message);
          _navGeo();
        });
      return;
    }
    _navGeo();
  }

  function _navGeo() {
    if (!navigator.geolocation) { _showError(); return; }
    console.log('[GPS] prayer: using navigator.geolocation');
    navigator.geolocation.getCurrentPosition(
      pos  => {
        console.log('[GPS] nav success', pos.coords.latitude, pos.coords.longitude);
        _onLocation(pos.coords.latitude, pos.coords.longitude);
      },
      err => {
        console.log('[GPS] nav error code=' + err.code + ' msg=' + err.message);
        _showError();
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 }
    );
  }

  function _recalcCachedNextPrayer(data) {
    const prayers = (data?.prayers || []).filter(p => p.key?.toLowerCase() !== 'sunrise');
    if (!prayers.length) return data?.next_prayer || null;
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      hour:'2-digit', minute:'2-digit', hourCycle:'h23'
    }).formatToParts(now);
    const nowMin = Number(parts.find(p => p.type === 'hour')?.value || 0) * 60 +
                   Number(parts.find(p => p.type === 'minute')?.value || 0);
    const nowSec = now.getSeconds();
    for (const prayer of prayers) {
      if (!prayer.time?.includes(':')) continue;
      const [h,m] = prayer.time.split(':').map(Number);
      const target = (h * 60 + m) * 60;
      const current = nowMin * 60 + nowSec;
      if (target > current) return {
        key: prayer.key, time: prayer.time, tomorrow:false,
        countdown_seconds: target - current
      };
    }
    const first = prayers.find(p => p.time?.includes(':'));
    if (!first) return data?.next_prayer || null;
    const [h,m] = first.time.split(':').map(Number);
    return {
      key:first.key, time:first.time, tomorrow:true,
      countdown_seconds: Math.max(0, ((24*60-nowMin)+(h*60+m))*60-nowSec)
    };
  }

  function _tryRenderPrayerCache(lat, lon) {
    const today = new Date().toISOString().slice(0,10);
    const preferences = window.PrayerPreferences.key();
    for (const key of ['islamtime_prayer_pt_v1','islamtime_dash_pt']) {
      try {
        const c = JSON.parse(localStorage.getItem(key) || '{}');
        if (!c?.data || c.date !== today || c.lang !== _lang || c.preferences !== preferences) continue;
        if (Math.abs(Number(c.lat)-Number(lat)) > .001 || Math.abs(Number(c.lon)-Number(lon)) > .001) continue;
        _data = { ...c.data, next_prayer: _recalcCachedNextPrayer(c.data) };
        _renderFull();
        return true;
      } catch (_) {}
    }
    return false;
  }

  function _onLocation(lat, lon, fromCache = false) {
    _lat = lat; _lon = lon;
    if (fromCache) window.ThemeEngine?.refresh();
    else { window.CityPicker?.markGps(); window.ThemeEngine?.setLocation(lat, lon, { force: true }); }
    try {
      localStorage.setItem('islamtime_last_lat', lat);
      localStorage.setItem('islamtime_last_lon', lon);
    } catch (_) {}
    const renderedFromCache = _tryRenderPrayerCache(lat, lon);
    _fetchPrayerTimes(lat, lon, renderedFromCache);
  }

  function _onRefresh() {
    _stopCountdown();
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    if (_lat !== null && _lon !== null) { _showLoading(); _fetchPrayerTimes(_lat, _lon); }
    else { _showLoading(); _getLocation(); }
  }

  /* City picker: search, popular cities and "Use GPS". It saves the location and
     fires islamtime:locationchange, which reloads this screen (see listener below). */
  function _onChangeLoc() {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
    window.CityPicker?.open();
  }

  document.addEventListener('islamtime:locationchange', e => {
    /* Only the city picker sets detail.source; ThemeEngine's own events are ignored here. */
    if (!e.detail?.source || window.App?.state?.currentScreen !== 'screen-prayer' || !document.getElementById('prayer-content')) return;
    _stopCountdown(); _lat = null; _lon = null;
    _showLoading(); _getLocation();
  });

  /* ══════════════════════════════════════════════════════════════
     API
  ══════════════════════════════════════════════════════════════ */
  let _prayerRequest = 0;
  let _loadCycle = 0;
  async function _fetchPrayerTimes(lat, lon, background = false) {
    const request = ++_prayerRequest, lang = _lang, preferences = window.PrayerPreferences.key();
    const isCurrent = () => request === _prayerRequest && lang === _lang && preferences === window.PrayerPreferences.key();
    try {
      const url  = `${window.location.origin}/api/prayer-times?lat=${lat}&lon=${lon}&lang=${_lang}&${window.PrayerPreferences.query()}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      if (json.error) throw new Error(json.error);
      if (!isCurrent()) return;
      _data = json;
      try {
        const today = new Date().toISOString().slice(0,10);
        localStorage.setItem('islamtime_prayer_pt_v1', JSON.stringify({
          date: today, savedAt: Date.now(), lang: _lang,
          preferences: window.PrayerPreferences.key(),
          lat: String(lat), lon: String(lon), data: json
        }));
      } catch (_) {}
      _syncLocationToServer(lat, lon, json.city || '');
      _renderFull();
      _syncNativePrayerNotifications();
    } catch {
      if (isCurrent() && !background && !_data) _showError('network');
    }
  }

  function _syncLocationToServer(lat, lon, city) {
    const uid = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (!uid) return;
    fetch('/api/user/location', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ user_id: uid, lat, lon, city }),
    }).catch(() => {});
  }

  /* ══════════════════════════════════════════════════════════════
     LOADING / ERROR
  ══════════════════════════════════════════════════════════════ */
  function _showLoading() {
    const wrap = document.getElementById('pm-banner-wrap');
    if (wrap) wrap.innerHTML = '';
    const el = document.getElementById('prayer-content');
    if (!el) return;
    el.dataset.state = 'loading';
    el.innerHTML = `
      <div class="pm-loader">
        <img src="assets/branding/official-icon-192.webp" class="pm-loader-logo" alt="" decoding="async"/>
        <div class="splash-dots">
          <span class="splash-dot"></span><span class="splash-dot"></span><span class="splash-dot"></span>
        </div>
        <p class="pm-loader-text">${_l('loading', _lang)}</p>
      </div>`;
  }

  function _showError(reason) {
    const el = document.getElementById('prayer-content');
    if (!el) return;
    el.dataset.state = 'error';
    el.innerHTML = `
      <div class="pm-loader">
        <div style="font-size:36px;margin-bottom:8px">📍</div>
        <p class="pm-loader-text">${reason === 'network' ? _T('Xatolik yuz berdi','Хатолик юз берди','Произошла ошибка','Error occurred') : _l('locError', _lang)}</p>
        <button class="pm-retry-btn" id="prayer-retry">${_l('tryAgain', _lang)}</button>
        <button class="cp-entry" id="prayer-choose-city" type="button" aria-haspopup="dialog">${_esc(window.CityPicker?.t('title', _lang) || '')}</button>
      </div>`;
    document.getElementById('prayer-retry')
      ?.addEventListener('click', () => load(_lang));
    document.getElementById('prayer-choose-city')
      ?.addEventListener('click', _onChangeLoc);
  }

  /* ══════════════════════════════════════════════════════════════
     FULL RENDER
  ══════════════════════════════════════════════════════════════ */
  function _renderFull() {
    if (!_data) return;
    const content = document.getElementById('prayer-content');
    if (content) content.dataset.state = 'ready';

    /* Header meta: location pill + calculation method */
    const navCityEl = document.getElementById('pm-nav-city');
    const chosenCity = window.CityPicker?.current(_lang);
    if (navCityEl) navCityEl.textContent = (chosenCity && chosenCity.name) || _data.city || _data.country || _T('Joylashuv','Жойлашув','Место','Location');
    const methodEl = document.getElementById('pm-hdr-method');
    if (methodEl) methodEl.textContent = _data.method || 'Muslim World League';

    /* Header dates: Gregorian + Hijri */
    const dateEl = document.getElementById('pm-hdr-date');
    if (dateEl && _data.gregorian) {
      const g = _data.gregorian;
      const hDate = window.HijriCalc.toHijriFromDate(new Date());
      dateEl.innerHTML = `
        <span class="pm-hdr-greg">${_esc(formatLocalizedDate(g, _lang))}</span>
        <span class="pm-hdr-sep">·</span>
        <span class="pm-hdr-hijri">${window.HijriCalc.format(hDate, _lang)}</span>`;
    }

    _buildBanner();
    _renderTabContent();
    _fitContent();

    _stopCountdown();
    const secs = _data.next_prayer?.countdown_seconds;
    if (secs != null && secs > 0) _startCountdown(secs);
    else {
      const cd = document.getElementById('pm-countdown');
      if (cd) cd.textContent = _l('allDone', _lang);
    }
  }

  /* ── Premium Banner ─────────────────────────────────────────── */
  function _buildBanner() {
    const wrap = document.getElementById('pm-banner-wrap');
    if (!wrap || !_data) return;
    const np = _data.next_prayer;

    if (!np || !np.key) {
      wrap.innerHTML = `
        <div class="pm-banner pm-banner--done">
          <div class="pm-banner-label">${_l('allDone', _lang)}</div>
        </div>`;
      return;
    }

    const pObj = (_data.prayers || []).find(p => p.key === np.key) || {};

    /* Progress: current time between first and last prayer */
    const prayers = _data.prayers || [];
    const _toMin  = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
    const nowMin  = new Date().getHours() * 60 + new Date().getMinutes();
    const s       = _toMin(prayers[0]?.time);
    const e       = _toMin(prayers[prayers.length - 1]?.time);
    const pct     = e > s ? Math.min(100, Math.max(0, ((nowMin - s) / (e - s)) * 100)).toFixed(0) : 0;

    wrap.innerHTML = `
      <div class="pm-banner">
        <div class="pm-banner-topline"></div>
        <div class="pm-banner-row">
          <div>
            <div class="pm-banner-label">${_l('nextPrayer', _lang)}</div>
            <div class="pm-banner-name">${_esc(pObj.name || np.key)}</div>
            <div class="pm-banner-cd" id="pm-countdown">—</div>
          </div>
          <div class="pm-banner-time-wrap">
            <div class="pm-banner-bigtime">${np.time || '—:—'}</div>
          </div>
        </div>
        <div class="pm-banner-track">
          <div class="pm-banner-fill" style="width:${pct}%"></div>
        </div>
        <div class="pm-banner-foot">
          <span>${_esc(prayers[0]?.name || '')} ${_esc(prayers[0]?.time || '')}</span>
          <span>${_esc(prayers[prayers.length - 1]?.name || '')} ${_esc(prayers[prayers.length - 1]?.time || '')}</span>
        </div>
      </div>`;
  }

  /* ── Tab router ─────────────────────────────────────────────── */
  function _renderTabContent() {
    const el = document.getElementById('prayer-content');
    if (!el || !_data) return;

    switch (_tab) {
      case 'vaqt':
        el.innerHTML = _buildVaqtTab();
        el.querySelectorAll('[data-daily-tab]').forEach(button => button.addEventListener('click', () => {
          el.querySelectorAll('[data-daily-tab]').forEach(tab => { const on=tab===button;tab.classList.toggle('active',on);tab.setAttribute('aria-selected',String(on)); });
          el.querySelectorAll('[data-daily-panel]').forEach(panel => panel.hidden=panel.dataset.dailyPanel!==button.dataset.dailyTab);
        }));
        el.querySelector('.pm-daily-expand')?.addEventListener('click', event => {
          const button=event.currentTarget, card=button.closest('.pm-card');
          const expanded=card.classList.toggle('pm-card--expanded');button.setAttribute('aria-expanded',String(expanded));
        });
        el.querySelector('#pm-open-qazo')?.addEventListener('click', () => {
          QazoScreen.load(_lang);
          window.App.navigate('screen-qazo');
        });
        el.querySelector('#pm-open-monthly')?.addEventListener('click', () => {
          MonthlyCalendarScreen.load(_lang);
          window.App.navigate('screen-monthly-calendar');
        });
        break;
      case 'obhavo':  el.innerHTML = _buildObHavoTab();  break;
      case 'aqi':     el.innerHTML = _buildAqiTab();     break;
      case 'sozlama':
        el.innerHTML = _buildSozlamaTab();
        _bindSozlama(el);
        break;
    }
    el.scrollTop = 0;
    setTimeout(function(){ el.scrollTop = 0; }, 0);
  }

  /* ══════════════════════════════════════════════════════════════
     VAQTLAR TAB — checkmarks, done opacity, sunrise special
  ══════════════════════════════════════════════════════════════ */
  function _buildVaqtTab() {
    const prayers = _data.prayers || [];
    const nextKey = _data.next_prayer?.key;
    const nextIdx = prayers.findIndex(p => p.key === nextKey);
    const iconByKey = { fajr:'sunrise', sunrise:'sun', dhuhr:'sun', asr:'sun', maghrib:'sunrise', isha:'moon' };
    const subtitleByKey = {
      fajr:_T('Tong namozi','Тонг намози','Утренняя молитва','Dawn prayer'),
      sunrise:_T('Quyosh chiqish vaqti','Қуёш чиқиш вақти','Восход солнца','Sunrise time'),
      dhuhr:_T('Peshin namozi','Пешин намози','Полуденная молитва','Noon prayer'),
      asr:_T('Asr namozi','Аср намози','Послеполуденная молитва','Afternoon prayer'),
      maghrib:_T('Shom namozi','Шом намози','Вечерняя молитва','Sunset prayer'),
      isha:_T('Xufton namozi','Хуфтон намози','Ночная молитва','Night prayer')
    };

    const rows = prayers.map((p, i) => {
      const isNext = p.key === nextKey;
      const isDone = nextIdx > -1 && i < nextIdx;
      const isSun  = p.key.toLowerCase() === 'sunrise';

      return `
        <div class="pm-row${isSun ? ' pm-row--sun' : ''}${isNext ? ' pm-row--next' : ''}${isDone ? ' pm-row--done' : ''}">
          ${isNext ? '<div class="pm-row-accent-bar"></div>' : ''}
          <img class="pm-row-leading" src="assets/icons/tabler/${iconByKey[p.key.toLowerCase()] || 'clock'}.svg" alt="" aria-hidden="true">
          <div class="pm-row-info">
            <span class="pm-row-name${isNext ? ' pm-row-name--next' : ''}">${_esc(p.name)}</span>
            <small>${_esc(subtitleByKey[p.key.toLowerCase()] || '')}</small>
          </div>
          <div class="pm-row-right">
            <span class="pm-row-time${isNext ? ' pm-row-time--next' : ''}">${p.time}</span>
            <div class="pm-row-check${isDone ? ' pm-row-check--done' : ''}">
              ${isDone ? '<img src="assets/icons/tabler/check.svg" alt="" aria-hidden="true">' : ''}
            </div>
            <img class="pm-row-chevron" src="assets/icons/tabler/chevron-right.svg" alt="" aria-hidden="true">
          </div>
        </div>`;
    }).join('');

    const ayah   = _data.daily_ayah   ? _buildAyahCard()   : '';
    const hadith = _data.daily_hadith ? _buildHadithCard() : '';
    const qazo   = `
      <button class="pm-card pm-card--green pm-qazo-link" id="pm-open-qazo" style="width:100%;text-align:left;cursor:pointer;border:none">
        <div class="pm-card-label"><span class="pm-card-dot pm-card-dot--green"></span>${_l('qazoLink', _lang)}</div>
      </button>`;
    const monthly = `
      <button class="pm-card pm-card--gold pm-qazo-link" id="pm-open-monthly" style="width:100%;text-align:left;cursor:pointer;border:none">
        <div class="pm-card-label"><span class="pm-card-dot pm-card-dot--gold"></span>${_l('monthlyLink', _lang)}</div>
      </button>`;
    const daily = (ayah || hadith) ? `<div class="pm-daily-wrap">
      <div class="pm-daily-tabs" role="tablist">
        ${ayah ? `<button type="button" class="active" data-daily-tab="ayah" role="tab" aria-selected="true">${_l('dailyAyah',_lang)}</button>` : ''}
        ${hadith ? `<button type="button" class="${ayah?'':'active'}" data-daily-tab="hadith" role="tab" aria-selected="${!ayah}">${_l('dailyHadith',_lang)}</button>` : ''}
      </div>
      ${ayah ? `<div data-daily-panel="ayah">${ayah}</div>` : ''}
      ${hadith ? `<div data-daily-panel="hadith" ${ayah?'hidden':''}>${hadith}</div>` : ''}
    </div>` : '';
    return `<div class="pm-vaqt-list">${rows}</div>${daily}${qazo}${monthly}`;
  }

  /* ── SVG weather icons (inline, no emoji) ──────────────────── */
  function _weatherSvg(hour, size) {
    size = size || 22;
    const isDay = hour >= 4 && hour < 19;
    const G = 'var(--primary)', GL = 'color-mix(in srgb,var(--primary) 14%,var(--surface))', C = 'var(--muted)';
    if (!isDay) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none"><path d="M22 4a13 13 0 1 0 6 14 11 11 0 0 1-6-14Z" style="fill:${C}"/></svg>`;
    }
    if (hour >= 10 && hour <= 16) {
      const rays = [0,60,120,180,240,300].map(a => {
        const r = a*Math.PI/180;
        return `<line x1="${(13+8.5*Math.cos(r)).toFixed(1)}" y1="${(12+8.5*Math.sin(r)).toFixed(1)}" x2="${(13+11.5*Math.cos(r)).toFixed(1)}" y2="${(12+11.5*Math.sin(r)).toFixed(1)}" style="stroke:${G}" stroke-width="2" stroke-linecap="round"/>`;
      }).join('');
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none"><circle cx="13" cy="12" r="6" style="fill:${G}"/>${rays}<path d="M11 25a5 5 0 0 1-.6-9.97A6.5 6.5 0 0 1 23 14.2 5.5 5.5 0 0 1 26.5 25H11Z" style="fill:${C}"/></svg>`;
    }
    const rays = [0,45,90,135,180,225,270,315].map(a => {
      const r = a*Math.PI/180;
      return `<line x1="${(16+10*Math.cos(r)).toFixed(1)}" y1="${(16+10*Math.sin(r)).toFixed(1)}" x2="${(16+14*Math.cos(r)).toFixed(1)}" y2="${(16+14*Math.sin(r)).toFixed(1)}" style="stroke:${G}" stroke-width="2" stroke-linecap="round"/>`;
    }).join('');
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="7" style="fill:${G}"/>${rays}</svg>`;
  }

  /* ── Sun arc card — elliptical arc, fully contained ───────────── */
  function _buildSunArc(riseTime, setTime) {
    if (!riseTime || !setTime) return '';
    const toMin = t => { const [h,m] = (t||'0:0').split(':').map(Number); return h*60+m; };
    const rise  = toMin(riseTime);
    const set   = toMin(setTime);
    const now   = new Date().getHours()*60 + new Date().getMinutes();
    const f     = Math.max(0, Math.min(1, (now - rise) / (set - rise || 1)));
    const total = set - rise;
    const dayLen = `${Math.floor(total/60)} ${_l('hours',_lang)} ${total%60} ${_l('minutes',_lang)}`;
    const isDay = now >= rise && now <= set;

    /* Elliptical arc: rx=128, ry=38
       Baseline at y=52. Arc peak at y=52-38=14. SVG height=58.
       Sun dot radius=5 → min rendered y=14-5=9 > 0 → fully inside viewBox.
       θ=π*(1-f): f=0→θ=π (left end), f=1→θ=0 (right end)           */
    const θ  = Math.PI * (1 - f);
    const sx = (140 + 128 * Math.cos(θ)).toFixed(1);
    const sy = (52  - 38  * Math.sin(θ)).toFixed(1);   /* max rise = 38px */

    const sunDot = isDay ? `
      <circle cx="${sx}" cy="${sy}" r="10" style="fill:var(--primary)" fill-opacity=".18"/>
      <circle cx="${sx}" cy="${sy}" r="5"  style="fill:var(--primary)"/>` : '';

    return `
      <div style="background:color-mix(in srgb,var(--primary) 6%,transparent);border:1px solid color-mix(in srgb,var(--primary) 16%,transparent);
                  border-radius:16px;padding:14px 16px 12px;margin-bottom:10px;overflow:hidden">
        <div style="font-size:9px;font-weight:700;color:var(--muted);
                    letter-spacing:1.3px;text-transform:uppercase;margin-bottom:10px">
          ${_l('sunArc', _lang)}
        </div>
        <svg width="100%" height="58" viewBox="0 0 280 58"
             style="display:block;overflow:hidden;margin-bottom:6px">
          <defs>
            <linearGradient id="sunArcG" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stop-color="#5b9bd5" stop-opacity=".4"/>
              <stop offset="50%"  style="stop-color:var(--primary)"/>
              <stop offset="100%" stop-color="#5b9bd5" stop-opacity=".4"/>
            </linearGradient>
          </defs>
          <line x1="12" y1="52" x2="268" y2="52"
                style="stroke:var(--muted)" stroke-width="1" stroke-dasharray="4 4"/>
          <path d="M12 52 A128 38 0 0 1 268 52"
                fill="none" stroke="url(#sunArcG)" stroke-width="2.5"
                stroke-linecap="round" opacity=".7"/>
          <circle cx="12"  cy="52" r="3.5" style="fill:var(--muted)"/>
          <circle cx="268" cy="52" r="3.5" style="fill:var(--muted)"/>
          ${sunDot}
        </svg>
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div>
            <div style="font-size:9px;color:var(--muted);margin-bottom:3px"><i class="ic ic-sunrise" aria-hidden="true"></i> ${_l('sunRise', _lang)}</div>
            <div style="font-size:13px;font-weight:700;color:var(--text)">${riseTime}</div>
          </div>
          <div style="text-align:center">
            <div style="font-size:9px;color:var(--muted);margin-bottom:3px">${_l('dayLen', _lang)}</div>
            <div style="font-size:13px;font-weight:700;color:var(--primary)">${dayLen}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:9px;color:var(--muted);margin-bottom:3px">🌇 ${_l('sunSet', _lang)}</div>
            <div style="font-size:13px;font-weight:700;color:var(--text)">${setTime}</div>
          </div>
        </div>
      </div>`;
  }

  /* ── Hourly forecast helper ─────────────────────────────────── */
  function _buildHourlyHtml(hourly) {
    const items = hourly.map((h, i) => {
      const hr  = parseInt((h.time||'0').split(':')[0]);
      const pop = h.precip_pct || h.pop || 0;
      const BG  = i===0 ? 'color-mix(in srgb,var(--primary) 10%,transparent)'  : 'rgba(255,255,255,.04)';
      const BD  = i===0 ? 'color-mix(in srgb,var(--primary) 25%,transparent)' : 'rgba(255,255,255,.06)';
      const TC  = i===0 ? 'var(--primary)'              : 'var(--muted)';
      return `
        <div style="flex-shrink:0;background:${BG};border:1px solid ${BD};border-radius:12px;
                    padding:10px 10px 8px;text-align:center;min-width:56px;
                    display:flex;flex-direction:column;align-items:center;gap:6px">
          <div style="font-size:10px;font-weight:700;color:${TC}">${i===0?_l('now',_lang):h.time}</div>
          ${_weatherSvg(hr, 24)}
          <div style="font-size:14px;font-weight:800;color:var(--text)">${h.temp_c}°</div>
          <div style="font-size:9px;color:#5b9bd5;font-weight:600;visibility:${pop>0?'visible':'hidden'}">💧${pop}%</div>
        </div>`;
    }).join('');
    return `
      <div class="pm-section-lbl" style="margin-top:14px;margin-bottom:8px">${_T('SOATLIK PROGNOZ','СОАТЛИК ПРОГНОЗ','ПОЧАСОВОЙ ПРОГНОЗ','HOURLY FORECAST')}</div>
      <div style="display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;padding-bottom:6px;margin-bottom:14px">${items}</div>`;
  }

  /* ── 5-day forecast helper ──────────────────────────────────── */
  function _buildForecastHtml(forecast) {
    const items = forecast.map((day, i) => {
      const hr    = 14;
      const mn    = day.temp_min_c != null ? day.temp_min_c : 10;
      const mx    = day.temp_max_c != null ? day.temp_max_c : 26;
      const span  = mx - mn || 1;
      const left  = Math.max(0, ((mn - 8) / 22) * 100).toFixed(0);
      const width = Math.min(100, (span / 22) * 100).toFixed(0);
      const pop   = day.precip_pct || 0;
      return `
        <div style="display:flex;align-items:center;gap:10px;
                    background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);
                    border-radius:12px;padding:9px 12px">
          <span style="font-size:12px;font-weight:700;color:${i===0?'var(--primary)':'var(--text)'};width:72px;flex-shrink:0">${i===0?_l('today',_lang):_esc(day.day_name||day.date||'')}</span>
          ${_weatherSvg(hr, 22)}
          <span style="font-size:9px;color:#5b9bd5;font-weight:600;width:34px;text-align:center;visibility:${pop>0?'visible':'hidden'}">${pop}%</span>
          <div style="flex:1;display:flex;align-items:center;gap:6px;justify-content:flex-end">
            <span style="font-size:11px;color:var(--text);font-weight:600">${mn == null ? '—' : mn+'°'}</span>
            <div style="width:46px;height:3px;border-radius:2px;background:rgba(255,255,255,.08);position:relative;overflow:hidden">
              <div style="position:absolute;left:${left}%;width:${width}%;height:100%;
                          background:linear-gradient(90deg,#5b9bd5,var(--primary));border-radius:2px"></div>
            </div>
            <span style="font-size:12px;color:var(--text);font-weight:800">${mx == null ? '—' : mx+'°'}</span>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="pm-section-lbl" style="margin-top:14px;margin-bottom:8px">${_T('5 KUNLIK PROGNOZ','5 КУНЛИК ПРОГНОЗ','5-ДНЕВНЫЙ ПРОГНОЗ','5-DAY FORECAST')}</div>
      <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px">${items}</div>`;
  }

  /* ══════════════════════════════════════════════════════════════
     OB-HAVO TAB — premium v2
  ══════════════════════════════════════════════════════════════ */
  function _buildObHavoTab() {
    const w = _data.weather;
    if (!w) {
      if (_weatherRetries < 3 && _lat !== null && _lon !== null) {
        _weatherRetries++;
        setTimeout(async function() {
          if (_data && !_data.weather) {
            await _fetchWeatherDirect();
          }
        }, _weatherRetries === 1 ? 200 : 1200);
        return `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;gap:16px;text-align:center">
          <div style="width:44px;height:44px;border:3px solid rgba(91,155,213,.15);border-top-color:#5b9bd5;border-radius:50%;animation:spin 1s linear infinite"></div>
          <div style="font-size:13px;color:var(--muted)">${_T('Ob-havo yuklanmoqda…','Об-ҳаво юкланмоқда…','Погода загружается…','Weather loading…')}</div>
        </div>`;
      }
      /* All retries exhausted — show error state */
      return `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;gap:14px;text-align:center">
          <div style="font-size:36px">🌦️</div>
          <div style="font-size:13px;color:var(--text);line-height:1.6">${_T("Ob-havo ma'lumoti vaqtincha mavjud emas","Об-ҳаво маълумоти вақтинча мавжуд эмас","Данные о погоде временно недоступны","Weather data temporarily unavailable")}</div>
          <button onclick="PrayerScreen._retryWeatherFull&&PrayerScreen._retryWeatherFull()"
            style="background:rgba(91,155,213,.12);border:1px solid rgba(91,155,213,.25);border-radius:12px;color:#5b9bd5;font-size:12px;font-weight:700;padding:8px 20px;cursor:pointer">
            ${_l('refresh',_lang)}
          </button>
        </div>`;
    }
    const now  = new Date();
    const nowH = now.getHours();
    const nowStr = `${String(nowH).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

    /* ── Hero card (React prototype exact, inline styles only) ── */
    const minMaxHtml = (w.temp_min_c != null && w.temp_max_c != null) ? `
      <div style="height:1px;background:rgba(91,155,213,.18);margin:12px 0 10px"></div>
      <div style="display:flex;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:5px">
          <span style="font-size:10px;color:var(--muted)">${_T('Eng yuqori','Энг юқори','Макс.','Max.')}</span>
          <span style="font-size:13px;font-weight:800;color:var(--primary)">${w.temp_max_c}°</span>
        </div>
        <div style="display:flex;align-items:center;gap:5px">
          <span style="font-size:10px;color:var(--muted)">${_T('Eng past','Энг паст','Мин.','Min.')}</span>
          <span style="font-size:13px;font-weight:800;color:#5b9bd5">${w.temp_min_c}°</span>
        </div>
        <div style="display:flex;align-items:center;gap:5px">
          <span style="font-size:10px;color:var(--muted)">${_T('Yangilandi','Янгиланди','Обновлено','Updated')}</span>
          <span style="font-size:11px;font-weight:700;color:var(--text)">${nowStr}</span>
        </div>
      </div>` : '';

    const heroHtml = `
      <div style="background:linear-gradient(145deg,rgba(91,155,213,.14),rgba(91,155,213,.04));border:1px solid rgba(91,155,213,.22);border-radius:18px;padding:16px;margin-bottom:10px;position:relative;overflow:hidden">
        <div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#5b9bd5,transparent)"></div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">${_weatherSvg(nowH, 40)}</div>
            <div style="font-size:13px;color:var(--text);font-weight:600">${_esc(w.description)}</div>
            <div style="font-size:10px;color:var(--muted);margin-top:2px">📍 ${_esc(w.city || _data.city || '')}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:48px;font-weight:800;color:var(--text);letter-spacing:-2px;line-height:1">${w.temp_c}°</div>
            <div style="font-size:10px;color:var(--text);margin-top:4px">${_T('His qilinadi','Ҳис қилинади','Ощущается','Feels like')}: ${w.feels_like_c}°</div>
          </div>
        </div>
        ${minMaxHtml}
      </div>`;

    /* ── Sun arc — use Open-Meteo sunrise/sunset, fallback to prayer data ── */
    const prayers  = _data.prayers || [];
    const sunriseT = w.sunrise || (prayers.find(p => p.key === 'sunrise') || {}).time || '';
    const sunsetT  = w.sunset  || (prayers.find(p => p.key === 'maghrib') || {}).time || '';
    const sunArc   = _buildSunArc(sunriseT, sunsetT);

    /* ── Hourly (React prototype exact, inline styles only) ── */
    const hourlyHtml = (w.hourly && w.hourly.length) ? `
      <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.3px;text-transform:uppercase;margin-top:14px;margin-bottom:8px">${_T('SOATLIK PROGNOZ','СОАТЛИК ПРОГНОЗ','ПОЧАСОВОЙ ПРОГНОЗ','HOURLY FORECAST')}</div>
      <div style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:14px;padding-bottom:2px">
        ${w.hourly.map((h, i) => {
          const hr  = parseInt((h.time||'0').split(':')[0]);
          const pop = h.precip_pct || 0;
          const BG  = i===0 ? 'color-mix(in srgb,var(--primary) 10%,transparent)'  : 'rgba(255,255,255,.04)';
          const BD  = i===0 ? 'color-mix(in srgb,var(--primary) 25%,transparent)' : 'rgba(255,255,255,.06)';
          const TC  = i===0 ? 'var(--primary)'              : 'var(--muted)';
          return `<div style="flex-shrink:0;background:${BG};border:1px solid ${BD};border-radius:12px;padding:10px 10px 8px;text-align:center;min-width:52px;display:flex;flex-direction:column;align-items:center;gap:6px">
            <div style="font-size:9px;font-weight:700;color:${TC}">${i===0?_l('now',_lang):h.time}</div>
            ${_weatherSvg(hr, 22)}
            <div style="font-size:13px;font-weight:800;color:var(--text)">${h.temp_c}°</div>
            <div style="font-size:8px;color:#5b9bd5;font-weight:600;visibility:${pop>0?'visible':'hidden'}">💧${pop}%</div>
          </div>`;
        }).join('')}
      </div>` : '';

    /* ── BATAFSIL (React prototype exact, inline styles only) ── */
    const details = [
      { ic:'💨', l:_T('Shamol','Шамол','Ветер','Wind'),           v: w.wind_kmph     != null ? `${w.wind_kmph} km/h`  : '—', sub: w.wind_dir_full || w.wind_dir || '' },
      { ic:'💧', l:_T('Namlik','Намлик','Влажность','Humidity'),     v: w.humidity      != null ? `${w.humidity}%`        : '—', sub: _T('Qulay daraja','Қулай даража','Комфортный уровень','Comfortable level')  },
      { ic:'🌡️', l:_T('Bosim','Босим','Давление','Pressure'),       v: w.pressure_hpa  != null ? `${w.pressure_hpa}`    : '—', sub: _T('hPa · Barqaror','hPa · Барқарор','гПа · Устойчиво','hPa · Stable') },
      { ic:'<i class="ic ic-sun" aria-hidden="true"></i>', l:_T('UV indeksi','УВ индекси','УФ-индекс','UV index'), v: w.uv_index  != null ? `${w.uv_index}`         : '—', sub: _T("O'rtacha",'Ўртача','Умеренно','Moderate')                       },
      { ic:'👁️', l:_T("Ko'rinish",'Кўриниш','Видимость','Visibility'), v: w.visibility_km != null ? `${w.visibility_km} km`: '—', sub: _T('Aniq','Аниқ','Ясно','Clear')                               },
      { ic:'❄️', l:_T('Shabnam nuq.','Шабнам нуқ.','Точка росы','Dew point'), v: w.dew_point_c != null ? `${w.dew_point_c}°`: '—', sub: _T('Qulay','Қулай','Комфортно','Comfortable')                   },
    ];
    const batafsil = `
      <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.3px;text-transform:uppercase;margin-bottom:8px">${_T('BATAFSIL','БАТАФСИЛ','ПОДРОБНЕЕ','DETAILS')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
        ${details.map(x => `
          <div style="background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-radius:12px;padding:10px 12px">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
              <span style="font-size:13px">${x.ic}</span>
              <span style="font-size:8px;font-weight:700;color:var(--muted);letter-spacing:.5px;text-transform:uppercase">${x.l}</span>
            </div>
            <div style="font-size:16px;font-weight:800;color:var(--text);letter-spacing:-.3px;margin-bottom:2px">${x.v}</div>
            <div style="font-size:8px;color:var(--muted)">${x.sub}</div>
          </div>`).join('')}
      </div>`;

    /* ── 5-day forecast (React prototype exact, inline styles only) ── */
    const forecastHtml = (w.forecast && w.forecast.length) ? `
      <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.3px;text-transform:uppercase;margin-bottom:8px">${_T('5 KUNLIK PROGNOZ','5 КУНЛИК ПРОГНОЗ','5-ДНЕВНЫЙ ПРОГНОЗ','5-DAY FORECAST')}</div>
      <div style="display:flex;flex-direction:column;gap:5px">
        ${w.forecast.map((day, i) => {
          const mn  = day.temp_min_c != null ? day.temp_min_c : null;
          const mx  = day.temp_max_c != null ? day.temp_max_c : null;
          const pop = day.precip_pct || 0;
          const lft = Math.max(0, ((mn - 8) / 22) * 100).toFixed(0);
          const wid = Math.min(100, ((mx - mn) / 22) * 100).toFixed(0);
          return `<div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-radius:12px;padding:9px 12px">
            <span style="font-size:11px;font-weight:700;color:${i===0?'var(--primary)':'var(--text)'};width:62px;flex-shrink:0">${i===0?_l('today',_lang):_esc(day.day_name||day.date||'')}</span>
            ${_weatherSvg(14, 20)}
            <span style="font-size:9px;color:#5b9bd5;font-weight:600;width:34px;text-align:center;visibility:${pop>0?'visible':'hidden'}">${pop}%</span>
            <div style="flex:1;display:flex;align-items:center;gap:6px;justify-content:flex-end">
              <span style="font-size:11px;color:var(--text);font-weight:600">${mn == null ? '—' : mn+'°'}</span>
              <div style="width:46px;height:3px;border-radius:2px;background:rgba(255,255,255,.08);position:relative;overflow:hidden">
                <div style="position:absolute;left:${lft}%;width:${wid}%;height:100%;background:linear-gradient(90deg,#5b9bd5,var(--primary));border-radius:2px"></div>
              </div>
              <span style="font-size:11px;color:var(--text);font-weight:800">${mx == null ? '—' : mx+'°'}</span>
            </div>
          </div>`;
        }).join('')}
      </div>` : '';

    return heroHtml + sunArc + hourlyHtml + batafsil + forecastHtml;
  }

  /* ══════════════════════════════════════════════════════════════
     AQI TAB — circular gauge, mini grids, 24h trend, recommendations
  ══════════════════════════════════════════════════════════════ */
  function _buildAqiTab() {
    const a = _data.aqi;
    if (!a) {
      setTimeout(function() {
        if (_data && !_data.aqi && _lat && _lon) {
          var el = document.getElementById('prayer-aqi-loading');
          if (el) el.textContent = _T('Yuklanmoqda…','Юкланмоқда…','Загрузка…','Loading…');
          _fetchPrayerTimes(_lat, _lon);
        }
      }, 2000);
      return `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;gap:16px;text-align:center">
          <div style="width:44px;height:44px;border:3px solid rgba(91,155,213,.15);border-top-color:#5b9bd5;border-radius:50%;animation:spin 1s linear infinite"></div>
          <div id="prayer-aqi-loading" style="font-size:13px;color:var(--muted)">${_T('Havo sifati yuklanmoqda…','Ҳаво сифати юкланмоқда…','Качество воздуха загружается…','Air quality loading…')}</div>
          <button onclick="(function(){var b=document.getElementById('prayer-aqi-btn');if(b)b.disabled=true;PrayerScreen._retryWeather&&PrayerScreen._retryWeather();})()" id="prayer-aqi-btn"
            style="background:rgba(91,155,213,.12);border:1px solid rgba(91,155,213,.25);border-radius:12px;color:#5b9bd5;font-size:12px;font-weight:700;padding:8px 20px;cursor:pointer;margin-top:4px">
            ${_l('refresh',_lang)}
          </button>
        </div>`
      ;
    }

    const aqiVal    = a.aqi || 0;
    const lvl       = _getAqiLevel(aqiVal);
    const circ      = 2 * Math.PI * 44;
    const dash      = (Math.min(aqiVal, 200) / 200 * circ).toFixed(1);
    const needlePct = Math.min((aqiVal / 200) * 100, 98).toFixed(1);
    const now       = new Date();
    const nowH      = now.getHours();
    const nowStr    = `${String(nowH).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

    /* ── Hero gauge (React prototype exact, all inline styles) ── */
    const heroGauge = `
      <div style="background:${lvl.color}14;border:1px solid ${lvl.color}30;border-radius:18px;padding:16px;margin-bottom:10px;position:relative;overflow:hidden">
        <div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,${lvl.color},transparent)"></div>
        <div style="display:flex;align-items:center;gap:16px">
          <div style="position:relative;width:104px;height:104px;flex-shrink:0">
            <svg width="104" height="104" style="transform:rotate(-90deg)">
              <defs>
                <linearGradient id="aqiArcG" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#4fcfa0"/>
                  <stop offset="35%" stop-color="#a3e635"/>
                  <stop offset="60%" stop-color="#f59e0b"/>
                  <stop offset="80%" style="stop-color:var(--danger)"/>
                  <stop offset="100%" stop-color="#c084fc"/>
                </linearGradient>
              </defs>
              <circle cx="52" cy="52" r="44" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="9"/>
              <circle cx="52" cy="52" r="44" fill="none" stroke="url(#aqiArcG)" stroke-width="9"
                stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}"/>
            </svg>
            <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
              <div style="font-size:32px;font-weight:800;color:${lvl.color};letter-spacing:-1px;line-height:1">${aqiVal}</div>
              <div style="font-size:8px;font-weight:700;color:var(--muted);letter-spacing:1px;text-transform:uppercase;margin-top:2px">AQI</div>
            </div>
          </div>
          <div style="flex:1">
            <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.2px;text-transform:uppercase;margin-bottom:4px">${_T('HAVO SIFATI','ҲАВО СИФАТИ','КАЧЕСТВО ВОЗДУХА','AIR QUALITY')}</div>
            <div style="font-size:18px;font-weight:800;color:${lvl.color};letter-spacing:-.3px;margin-bottom:6px">${_aqiLabel(lvl)}</div>
            <div style="font-size:10px;color:var(--text);line-height:1.6">📍 ${_esc(_data.city || '')}<br>${_T('Yangilandi','Янгиланди','Обновлено','Updated')}: ${nowStr}</div>
          </div>
        </div>
        <div style="margin-top:14px">
          <div style="height:6px;border-radius:3px;overflow:hidden;background:linear-gradient(90deg,#4fcfa0,#a3e635,#f59e0b,var(--danger),#c084fc);position:relative">
            <div style="position:absolute;top:-2px;left:${needlePct}%;width:2px;height:10px;background:#fff;border-radius:1px;transform:translateX(-50%)"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:4px">
            ${['0','50','100','150','200+'].map(l=>`<span style="font-size:7px;color:var(--muted)">${l}</span>`).join('')}
          </div>
        </div>
      </div>`;

    /* ── Mini pollutant gauges ── */
    const c2 = 2 * Math.PI * 16;
    const pollutants6 = [
      { k:'PM2.5', v:a.pm2_5, max:75,  desc:_T('Mayda zarra','Майда зарра','Мелкие частицы','Fine particles')     },
      { k:'PM10',  v:a.pm10,  max:150, desc:_T('Yirik zarra','Йирик зарра','Крупные частицы','Coarse particles')    },
      { k:'NO₂',   v:a.no2,   max:200, desc:_T('Azot dioksid','Азот диоксид','Диоксид азота','Nitrogen dioxide')   },
      { k:'O₃',    v:a.ozone, max:180, desc:_T('Ozon','Озон','Озон','Ozone')                              },
      { k:'SO₂',   v:a.so2,   max:350, desc:_T('Oltingugurt','Олтингугурт','Диоксид серы','Sulfur dioxide')       },
      { k:'CO',    v:a.co,    max:9,   desc:_T('Uglerod oks.','Углерод окс.','Монооксид CO','Carbon monoxide')     },
    ];
    const miniHtml = pollutants6.map(p => {
      if (p.v == null) return `
        <div style="background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-radius:12px;padding:10px 8px;text-align:center">
          <div style="position:relative;width:40px;height:40px;margin:0 auto 6px;opacity:.25">
            <svg width="40" height="40" style="transform:rotate(-90deg)"><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="3.5"/></svg>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:var(--muted)">—</div>
          </div>
          <div style="font-size:10px;font-weight:700;color:var(--text)">${p.k}</div>
          <div style="font-size:7px;color:var(--muted);margin-top:1px">${p.desc}</div>
        </div>`;
      const pct = Math.min((p.v / p.max) * 100, 100);
      const c   = pct<30?'#4fcfa0':pct<60?'#a3e635':pct<80?'#f59e0b':'var(--danger)';
      return `
        <div style="background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-radius:12px;padding:10px 8px;text-align:center">
          <div style="position:relative;width:40px;height:40px;margin:0 auto 6px">
            <svg width="40" height="40" style="transform:rotate(-90deg)">
              <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="3.5"/>
              <circle cx="20" cy="20" r="16" fill="none" stroke="${c}" stroke-width="3.5"
                stroke-linecap="round" stroke-dasharray="${(pct/100*c2).toFixed(1)} ${c2.toFixed(1)}"/>
            </svg>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:${c}">${p.v}</div>
          </div>
          <div style="font-size:10px;font-weight:700;color:var(--text)">${p.k}</div>
          <div style="font-size:7px;color:var(--muted);margin-top:1px">${p.desc}</div>
        </div>`;
    }).join('');

    /* ── 24h trend bars (React prototype — bordered container) ── */
    const trendVals = (a.hourly && a.hourly.length === 24)
      ? a.hourly.map(h => h.aqi || aqiVal)
      : Array.from({length:24}, (_, i) => Math.round(aqiVal + Math.sin(i/2.8)*Math.min(aqiVal*0.3,15)));
    const trendBarsHtml = trendVals.map((v, i) => {
      const c = v<50?'#4fcfa0':v<100?'#a3e635':v<150?'#f59e0b':'var(--danger)';
      const h = Math.max(3, Math.round((v/120)*54));
      return `<div style="flex:1;height:${h}px;background:${i===nowH?'var(--primary)':c};opacity:${i===nowH?1:.55};border-radius:2px;align-self:flex-end"></div>`;
    }).join('');

    /* ── Health recommendations ── */
    const recs = [
      {ic:'🏃', t:_T('Tashqi faoliyat','Ташқи фаолият','Активности на улице','Outdoor activity'), v: lvl.safe?_T("Xavfsiz — erkin shug'ullaning","Хавфсиз — эркин шуғулланинг",'Безопасно — занимайтесь свободно','Safe — feel free to exercise'):_T("Ehtiyot bo'ling","Эҳтиёт бўлинг","Будьте осторожны",'Be cautious')},
      {ic:'🕌', t:_T('Masjidga borish','Масжидга бориш','Посещение мечети','Going to mosque'), v: lvl.safe?_T("To'siqsiz — havo toza","Тўсиқсиз — ҳаво тоза",'Свободно — воздух чистый','Free — air is clean'):_T("Imkon bo'lsa uyda o'qing","Имкон бўлса уйда ўқинг",'При возможности молитесь дома','Pray at home if possible')},
      {ic:'🪟', t:_T('Deraza ochish','Дераза очиш','Открыть окна','Open windows'),    v: lvl.safe?_T('Tavsiya etiladi','Тавсия этилади','Рекомендуется','Recommended'):_T('Tavsiya etilmaydi','Тавсия этилмайди','Не рекомендуется','Not recommended')},
      {ic:'😷', t:_T('Sezgir guruhlar','Сезгир гуруҳлар','Чувствительные группы','Sensitive groups'), v: lvl.safe?_T('Maxsus ehtiyot shart emas','Махсус эҳтиёт шарт эмас','Особых мер не требуется','No special precautions needed'):_T("Ehtiyot bo'lish kerak","Эҳтиёт бўлиш керак","Следует быть осторожным",'Should be cautious')},
    ];

    return heroGauge + `
      <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.3px;text-transform:uppercase;margin-bottom:8px">${_T('ZARRACHALAR VA GAZLAR','ЗАРРАЧАЛАР ВА ГАЗЛАР','ЧАСТИЦЫ И ГАЗЫ','PARTICLES AND GASES')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px;margin-bottom:14px">${miniHtml}</div>

      <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.3px;text-transform:uppercase;margin-bottom:8px">${_T("24 SOATLIK O'ZGARISH","24 СОАТЛИК ЎЗГАРИШ","24-ЧАСОВАЯ ДИНАМИКА",'24-HOUR TREND')}</div>
      <div style="background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-radius:14px;padding:12px 12px 8px;margin-bottom:14px">
        <div style="display:flex;align-items:flex-end;gap:4px;height:54px">${trendBarsHtml}</div>
        <div style="display:flex;justify-content:space-between;margin-top:6px">
          ${['00:00','06:00','12:00','18:00', _l('now',_lang)].map(l=>`<span style="font-size:7px;color:var(--muted)">${l}</span>`).join('')}
        </div>
      </div>

      <div style="font-size:9px;font-weight:700;color:var(--muted);letter-spacing:1.3px;text-transform:uppercase;margin-bottom:8px">${_T("SOG'LIQ TAVSIYALARI","СОҒЛИҚ ТАВСИЯЛАРИ","РЕКОМЕНДАЦИИ ДЛЯ ЗДОРОВЬЯ",'HEALTH RECOMMENDATIONS')}</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px">
        ${recs.map(x=>`
          <div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-radius:12px;padding:9px 12px">
            <span style="font-size:16px">${x.ic}</span>
            <span style="flex:1;font-size:11px;font-weight:600;color:var(--text)">${x.t}</span>
            <span style="font-size:10px;font-weight:700;color:${lvl.safe?'var(--success)':lvl.color};text-align:right;max-width:130px;line-height:1.35">${x.v}</span>
          </div>`).join('')}
      </div>

      <div style="background:${lvl.safe?'color-mix(in srgb,var(--primary) 7%,transparent)':lvl.color+'0d'};border:1px solid ${lvl.safe?'color-mix(in srgb,var(--primary) 20%,transparent)':lvl.color+'33'};border-radius:12px;padding:10px 12px">
        <div style="font-size:9px;font-weight:700;color:${lvl.safe?'var(--primary)':lvl.color};letter-spacing:1.2px;text-transform:uppercase;margin-bottom:5px">${_T("NAMOZGA TA'SIR","НАМОЗГА ТА'СИР","ВЛИЯНИЕ НА НАМАЗ",'EFFECT ON PRAYER')}</div>
        <div style="font-size:11px;font-weight:600;color:${lvl.safe?'var(--success)':lvl.color}">
          ${lvl.safe?`✓ ${_T("Havo toza — masjidga borishga to'sqinlik yo'q","Ҳаво тоза — масжидга боришга тўсқинлик йўқ","Воздух чистый — посещение мечети не ограничено","Air is clean — no restriction on mosque visit")}`:`⚠ ${_T("Havo ifloslanishi yuqori — ehtiyot bo'ling","Ҳаво ифлосланиши юқори — эҳтиёт бўлинг","Высокое загрязнение — соблюдайте осторожность",'High pollution — take precautions')}`}
        </div>
      </div>`;
  }

  /* ══════════════════════════════════════════════════════════════
     SOZLAMA TAB — info + notification toggles + timing
  ══════════════════════════════════════════════════════════════ */
  function _buildSozlamaTab() {
    const d    = _data;
    const city = d.city ? `${d.city}, ${d.country}` : (d.country || '—');
    const flag = d.country_code ? _countryFlag(d.country_code) : '';
    const greg = formatLocalizedDate(d.gregorian, _lang);
    const hij  = window.HijriCalc.format(window.HijriCalc.toHijriFromDate(new Date()), _lang);
    const meth = d.method || '—';

    const prefs = _getNotifPrefs();
    const toggles = [
      { k:'push',    l:_T('Push bildirishnoma','Push билдиришнома','Push-уведомления','Push notifications'),   sub:_T('Har namoz vaqtida eslatma','Ҳар намоз вақтида эслатма','Напоминание при каждом намазе','Reminder for each prayer') },
      { k:'offline', l:_T('Offline ishlash','Offline ишлаш','Работа офлайн','Offline mode'),             sub:_T('Internetsiz namoz vaqtlari','Интернетсиз намоз вақтлари','Время намаза без интернета','Prayer times without internet') },
      { k:'aqi_warn',l:_T('AQI ogohlantirish','AQI огоҳлантириш','Предупреждение AQI','AQI alert'),  sub:_T("AQI > 100 da xabar berish","AQI > 100 да хабар бериш","Уведомление при AQI > 100",'Notify when AQI > 100') },
    ];

    const prayers = (_data.prayers || []).filter(p => p.key !== 'sunrise');

    return `
      <div class="pm-section-lbl">${_T('JOYLASHUV VA SANA','ЖОЙЛАШУВ ВА САНА','МЕСТОПОЛОЖЕНИЕ И ДАТА','LOCATION AND DATE')}</div>
      <div class="pm-info-block">
        <div class="pm-info-row"><span class="pm-info-icon">${flag || '📍'}</span><span class="pm-info-val">${_esc(city)}</span></div>
        <div class="pm-info-row"><span class="pm-info-icon">🕌</span><span class="pm-info-val">${_esc(meth)}</span></div>
        <div class="pm-info-row"><span class="pm-info-icon">📅</span><span class="pm-info-val">${_esc(greg)}</span></div>
        <div class="pm-info-row"><span class="pm-info-icon">🗓</span><span class="pm-info-val">${_esc(hij)}</span></div>
      </div>

      <div class="pm-section-lbl" style="margin-top:14px">${_T('BILDIRISHNOMALAR','БИЛДИРИШНОМАЛАР','УВЕДОМЛЕНИЯ','NOTIFICATIONS')}</div>
      <div class="pm-notif-list">
        ${toggles.map(tog => {
          const on = !!prefs[tog.k];
          return `
            <div class="pm-toggle-row">
              <div class="pm-toggle-info">
                <div class="pm-toggle-label">${tog.l}</div>
                <div class="pm-toggle-sub">${tog.sub}</div>
              </div>
              <div class="pm-toggle${on ? ' pm-toggle--on' : ''}" data-pref="${tog.k}">
                <div class="pm-toggle-knob"></div>
              </div>
            </div>`;
        }).join('')}
      </div>

      <div class="pm-section-lbl" style="margin-top:14px">${_T('BILDIRISHNOMA OVOZI','БИЛДИРИШНОМА ОВОЗИ','ЗВУК УВЕДОМЛЕНИЯ','NOTIFICATION MODE')}</div>
      <div class="pm-timing-btns pm-notif-mode-row" role="radiogroup" aria-label="Notification mode">
        ${[
          ['silent', _T('Ovozsiz','Овозсиз','Без звука','Silent')],
          ['sound', _T('Oddiy ovoz','Оддий овоз','Обычный звук','Standard sound')],
          ['vibrate', _T('Vibratsiya','Вибрация','Вибрация','Vibration')],
          ['adhan', _T('Azon ovozi','Азон овози','Азан','Adhan sound')],
        ].map(([mode,label]) => `<button type="button" class="pm-timing-btn pm-notif-mode-btn${_getNotifMode()===mode?' pm-timing-btn--on':''}" data-notif-mode="${mode}" role="radio" aria-checked="${_getNotifMode()===mode}">${label}</button>`).join('')}
      </div>

      <div class="pm-section-lbl" style="margin-top:14px">${_T('ESLATMA VAQTI (daqiqa oldin)','ЭСЛАТМА ВАҚТИ (дақиқа олдин)','НАПОМИНАНИЕ ЗА (минут)','REMINDER (minutes before)')}</div>
      <div class="pm-timing-list">
        ${prayers.map(p => {
          const cur = String(_getTimingPref(p.key));
          return `
            <div class="pm-timing-row">
              <span class="pm-timing-name">${_esc(p.name)}</span>
              <div class="pm-timing-btns">
                ${['-30','-15','-10','0'].map(v => {
                  const lbl = v === '0'
                    ? _T("Vaqtida","Вақтида","Вовремя","On time")
                    : `${Math.abs(parseInt(v))} ${_T('daqiqa','дақиқа','мин','min')}`;
                  return `<button class="pm-timing-btn${cur === v ? ' pm-timing-btn--on' : ''}"
                                  data-pkey="${p.key}" data-val="${v}">${lbl}</button>`;
                }).join('')}
              </div>
            </div>`;
        }).join('')}
      </div>

      <div class="pm-action-row" style="margin-top:16px">
        <button class="pm-action-btn" id="p-btn-refresh">${_l('refresh', _lang)}</button>
        <button class="pm-action-btn pm-action-btn--sec" id="p-btn-changeloc">${_l('changeLoc', _lang)}</button>
      </div>`;
  }

  /* Save notification preferences to server so the scheduler can deliver them */
  function _syncNativePrayerNotifications() {
    const prefs = _getNotifPrefs();
    if (!prefs.push) {
      window.IslamNative?.cancelPrayerNotifications?.();
      return;
    }
    const timing = {};
    ['fajr','dhuhr','asr','maghrib','isha'].forEach(k => timing[k] = Number(_getTimingPref(k) || 0));
    window.IslamNative?.schedulePrayerNotifications?.(_data?.prayers || [], timing, _getNotifMode());
  }

  async function _syncNotifPrefsToServer(enabled) {
    const userId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id || null;
    if (!userId) return;
    const prefs   = _getNotifPrefs();
    const timing  = {};
    ['fajr','dhuhr','asr','maghrib','isha'].forEach(k => {
      timing[k] = parseInt(_getTimingPref(k) || '0');
    });
    const tzOffset = -(new Date().getTimezoneOffset()); // minutes east of UTC
    try {
      await fetch('/api/user/notifications', {
        method:  'POST',
        headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
      },
        body:    JSON.stringify({
          user_id:   userId,
          enabled:   enabled ? 1 : 0,
          timing,
          tz_offset: tzOffset,
          mode:      _getNotifMode(),
        }),
        signal: AbortSignal.timeout(5000),
      });
    } catch (_e) {}
  }

  function _bindSozlama(el) {
    el.querySelector('#p-btn-refresh')?.addEventListener('click', _onRefresh);
    el.querySelector('#p-btn-changeloc')?.addEventListener('click', _onChangeLoc);

    el.querySelectorAll('.pm-toggle').forEach(tog => {
      tog.addEventListener('click', () => {
        const k  = tog.dataset.pref;
        const on = tog.classList.toggle('pm-toggle--on');
        _setNotifPref(k, on);
        if (k === 'push') {
          _syncNotifPrefsToServer(on);
          _syncNativePrayerNotifications();
        }
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });

    el.querySelectorAll('.pm-notif-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.notifMode;
        _setNotifPref('mode', mode);
        el.querySelectorAll('.pm-notif-mode-btn').forEach(b => {
          const on = b.dataset.notifMode === mode;
          b.classList.toggle('pm-timing-btn--on', on);
          b.setAttribute('aria-checked', String(on));
        });
        window.IslamNative?.setNotificationMode?.(mode);
        if (_getNotifPrefs().push) {
          _syncNotifPrefsToServer(true);
          _syncNativePrayerNotifications();
        }
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });

    el.querySelectorAll('.pm-timing-btn[data-pkey]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pkey = btn.dataset.pkey;
        const val  = btn.dataset.val;
        _setNotifPref('timing_' + pkey, val);
        el.querySelectorAll(`.pm-timing-btn[data-pkey="${pkey}"]`).forEach(b => {
          b.classList.toggle('pm-timing-btn--on', b.dataset.val === val);
        });
        /* Sync timing changes to server if push is already enabled */
        if (_getNotifPrefs().push) {
          _syncNotifPrefsToServer(true);
          _syncNativePrayerNotifications();
        }
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });
  }

  /* ── Ayah / Hadith cards ────────────────────────────────────── */
  function _buildAyahCard() {
    const ay = _data.daily_ayah;
    const translationLine = _esc(ay.translation || '');
    return `
      <div class="pm-card pm-card--gold">
        <div class="pm-ayah-ar" dir="rtl">${_esc(ay.arabic)}</div>
        ${ay.transliteration ? `<div class="pm-ayah-translit">${_esc(ay.transliteration)}</div>` : ''}
        <div class="pm-ayah-tr">${translationLine}</div>
        <div class="pm-ayah-ref">— ${_esc(ay.reference)}</div>
        <button type="button" class="pm-daily-expand" aria-expanded="false">${_T('BATAFSIL','БАТАФСИЛ','ПОДРОБНЕЕ','DETAILS')}</button>
      </div>`;
  }

  function _buildHadithCard() {
    const h = _data.daily_hadith;
    return `
      <div class="pm-card pm-card--green">
        <div class="pm-card-label"><span class="pm-card-dot pm-card-dot--green"></span>${_l('dailyHadith', _lang)}</div>
        <div class="pm-hadith-text">"${_esc(HadithDisplay.field(h, 'text', _lang))}"</div>
        <div class="pm-hadith-narrator">${_esc(HadithDisplay.field(h, 'narrator', _lang))}</div>
        <div class="pm-hadith-source">${_esc(h.source)}</div>
      </div>`;
  }

  /* ══════════════════════════════════════════════════════════════
     COUNTDOWN — natural language format
  ══════════════════════════════════════════════════════════════ */
  function _formatRemaining(secs) {
    if (secs <= 0) return _l('allDone', _lang);
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h} ${_l('hours', _lang)} ${m} ${_l('minutes', _lang)} ${_l('remaining', _lang)}`;
    if (m > 0) return `${m} ${_l('minutes', _lang)} ${s} ${_l('seconds', _lang)} ${_l('remaining', _lang)}`;
    return `${s} ${_l('seconds', _lang)} ${_l('remaining', _lang)}`;
  }

  function _startCountdown(initialSec) {
    let rem = initialSec;
    function tick() {
      const el = document.getElementById('pm-countdown');
      if (!el) { _stopCountdown(); return; }
      if (rem <= 0) {
        el.textContent = _l('allDone', _lang);
        _stopCountdown();
        setTimeout(() => { if (_lat && _lon) { _showLoading(); _fetchPrayerTimes(_lat, _lon); } }, 2000);
        return;
      }
      el.textContent = _formatRemaining(rem);
      rem--;
    }
    tick();
    _countdownId = setInterval(tick, 1000);
  }

  function _stopCountdown() {
    if (_countdownId !== null) { clearInterval(_countdownId); _countdownId = null; }
  }

  /* ── Navigation ─────────────────────────────────────────────── */
  function _goBack() {
    _stopCountdown();
    window.App.navigate('screen-dashboard');
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
  }

  /* ── Utilities ──────────────────────────────────────────────── */
  function _esc(str) {
    return String(str ?? '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function _countryFlag(cc) {
    if (!cc || cc.length !== 2) return '';
    return [...cc.toUpperCase()].map(c =>
      String.fromCodePoint(0x1F1E6 - 65 + c.charCodeAt(0))
    ).join('');
  }

  async function _fetchWeatherOpenMeteo() {
    if (_lat === null || _lon === null || !_data) return false;
    try {
      const qs = new URLSearchParams({
        latitude: String(_lat), longitude: String(_lon),
        current: 'temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m,wind_direction_10m,surface_pressure,visibility',
        hourly: 'temperature_2m,weather_code,precipitation_probability,uv_index',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
        timezone: 'auto', forecast_days: '6', wind_speed_unit: 'kmh'
      });
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?${qs}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(`Open-Meteo HTTP ${r.status}`);
      const raw = await r.json(), c = raw.current || {}, h = raw.hourly || {}, d = raw.daily || {};
      const now = new Date();
      let idx = Math.max(0, (h.time || []).findIndex(t => {
        const dt = new Date(t); return dt.getDate() === now.getDate() && dt.getHours() === now.getHours();
      }));
      const hourly = [];
      for (let i = idx; i < Math.min(idx + 8, (h.time || []).length); i++) hourly.push({
        time: String(h.time[i] || '').slice(11,16), temp_c: Math.round(h.temperature_2m?.[i] ?? 0),
        code: Number(h.weather_code?.[i] ?? 0), precip_pct: Math.round(h.precipitation_probability?.[i] ?? 0)
      });
      const locale = {uz:'uz-UZ',uz_cyr:'uz-Cyrl-UZ',ru:'ru-RU',en:'en-US',tr:'tr-TR',ar:'ar-SA',de:'de-DE',fr:'fr-FR',id:'id-ID',hi:'hi-IN',ur:'ur-PK',fa:'fa-IR',bn:'bn-BD',ms:'ms-MY'}[_lang] || 'en-US';
      const forecast = (d.time || []).slice(0,5).map((date,i) => ({
        date, day_name: new Intl.DateTimeFormat(locale,{weekday:'long'}).format(new Date(date+'T12:00:00')),
        temp_min_c: Math.round(d.temperature_2m_min?.[i] ?? 0), temp_max_c: Math.round(d.temperature_2m_max?.[i] ?? 0),
        code: Number(d.weather_code?.[i] ?? 0), precip_pct: Math.round(d.precipitation_probability_max?.[i] ?? 0)
      }));
      const temp = Math.round(c.temperature_2m ?? 0), hum = Math.round(c.relative_humidity_2m ?? 0);
      const dew = Math.round(temp - ((100 - hum) / 5));
      _data.weather = {
        temp_c: temp, feels_like_c: Math.round(c.apparent_temperature ?? temp),
        temp_min_c: Math.round(d.temperature_2m_min?.[0] ?? temp), temp_max_c: Math.round(d.temperature_2m_max?.[0] ?? temp),
        description: _l('weather', _lang), humidity: hum, wind_kmph: Math.round(c.wind_speed_10m ?? 0),
        wind_dir: '', wind_dir_full: '', pressure_hpa: Math.round(c.surface_pressure ?? 0) || null,
        visibility_km: c.visibility == null ? null : Math.round(c.visibility / 1000), dew_point_c: dew,
        uv_index: h.uv_index?.[idx] == null ? null : Math.round(h.uv_index[idx]),
        sunrise: String(d.sunrise?.[0] || '').slice(11,16), sunset: String(d.sunset?.[0] || '').slice(11,16), hourly, forecast
      };
      _weatherRetries = 0;
      if (_tab === 'obhavo') _renderTabContent();
      return true;
    } catch (err) {
      console.warn('[weather] Open-Meteo browser fallback failed', err?.message || err);
      return false;
    }
  }

  async function _fetchWeatherDirect() {
    if (_lat === null || _lon === null || !_data) return false;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const r = await fetch(
        `${window.location.origin}/api/weather?lat=${encodeURIComponent(_lat)}&lon=${encodeURIComponent(_lon)}&lang=${encodeURIComponent(_lang)}`,
        { signal: controller.signal, cache: 'no-store' }
      );
      clearTimeout(timer);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const wd = await r.json();
      if (wd?.error || wd?.temp_c === undefined) throw new Error(wd?.error || 'invalid_weather');
      _data.weather = wd;
      _weatherRetries = 0;
      if (_tab === 'obhavo') _renderTabContent();
      return true;
    } catch (err) {
      console.warn('[weather] server fetch failed', err?.message || err);
      const ok = await _fetchWeatherOpenMeteo();
      if (!ok && _tab === 'obhavo') _renderTabContent();
      return ok;
    }
  }

  function _retryWeather() {
    if (_lat !== null && _lon !== null) _fetchWeatherDirect();
  }

  function _retryWeatherFull() {
    _weatherRetries = 0;
    _fetchWeatherDirect();
  }

  return { render, load, _retryWeather, _retryWeatherFull };
})();
