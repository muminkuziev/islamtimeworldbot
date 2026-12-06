/* ═══════════════════════════════════════════════════════════════
   Dashboard Screen — Navy+Gold UI v2
   ✅ Brand + Gregorian(Uz) + Hijri(Ar) dates
   ✅ Pulsing city badge from GPS
   ✅ Next prayer card with live countdown + progress bar
   ✅ 2-column grid, 10 tiles with icon + i18n title + subtitle
   ✅ Language button preserved
   ✅ All 10 module navigation preserved
   ═══════════════════════════════════════════════════════════════ */

const DashboardScreen = (function () {

  /* ── Calendar data ── */
  const DAYS_MAP = {
    uz:     ['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'],
    uz_cyr: ['Якшанба','Душанба','Сешанба','Чоршанба','Пайшанба','Жума','Шанба'],
    ru:     ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'],
    en:     ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
    tr:     ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'],
    ar:     ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],
    kk:     ['Жексенбі','Дүйсенбі','Сейсенбі','Сәрсенбі','Бейсенбі','Жұма','Сенбі'],
    tg:     ['Якшанбе','Душанбе','Сешанбе','Чоршанбе','Панҷшанбе','Ҷумъа','Шанбе'],
    ky:     ['Жекшемби','Дүйшөмбү','Шейшемби','Шаршемби','Бейшемби','Жума','Ишемби'],
    de:     ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],
    fr:     ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],
    id:     ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'],
    hi:     ['रविवार','सोमवार','मंगलवार','बुधवार','गुरुवार','शुक्रवार','शनिवार'],
    ur:     ['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'],
  };
  const MONTHS_MAP = {
    uz:     ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentyabr','Oktyabr','Noyabr','Dekabr'],
    uz_cyr: ['Январ','Феврал','Март','Апрел','Май','Июн','Июл','Август','Сентябр','Октябр','Ноябр','Декабр'],
    ru:     ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
    en:     ['January','February','March','April','May','June','July','August','September','October','November','December'],
    tr:     ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],
    ar:     ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
    kk:     ['Қаңтар','Ақпан','Наурыз','Сәуір','Мамыр','Маусым','Шілде','Тамыз','Қыркүйек','Қазан','Қараша','Желтоқсан'],
    tg:     ['Январ','Феврал','Март','Апрел','Май','Июн','Июл','Август','Сентябр','Октябр','Ноябр','Декабр'],
    ky:     ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
    de:     ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],
    fr:     ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
    id:     ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],
    hi:     ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्तूबर','नवंबर','दिसंबर'],
    ur:     ['جنوری','فروری','مارچ','اپریل','مئی','جون','جولائی','اگست','ستمبر','اکتوبر','نومبر','دسمبر'],
  };
  Object.assign(DAYS_MAP, {
    fa:['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'],
    bn:['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'],
    ms:['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'],
  });
  Object.assign(MONTHS_MAP, {
    fa:['ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'],
    bn:['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'],
    ms:['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'],
  });

  /* ── Module definitions ── */
  const HOME_MODULES = new Set(['quran','hadith','qibla','calendar','dhikr','boshqalar']);
  const HOME_ORDER = ['quran','hadith','qibla','calendar','dhikr','boshqalar'];
  const MODULE_ICONS = { quran:'menu_book', hadith:'import_contacts', qibla:'explore', calendar:'calendar_month', dhikr:'prayer_times', boshqalar:'grid_view' };
  const MODULES = [
    { key:'prayer',
      sub:     '5 vaqt · Ob-havo · AQI',   sub_cyr:'5 вақт · Об-ҳаво · AQI',
      sub_ru:  '5 намазов · Погода · AQI', sub_en: '5 Prayers · Weather · AQI',
      sub_tr:  '5 Vakit · Hava · AQI',     sub_ar: '٥ صلوات · الطقس · AQI',
      sub_kk:  '5 уақыт · Ауа райы · AQI',sub_tg: '5 вақт · Ҳаво · AQI',
      sub_ky:  '5 убак · Аба ырай · AQI', sub_de: '5 Gebete · Wetter · AQI',
      sub_fr:  '5 Prières · Météo · AQI',  sub_id: '5 Waktu · Cuaca · AQI',
      sub_hi:  '५ वक़्त · मौसम · AQI',    sub_ur: '۵ نماز · موسم · AQI' },
    { key:'qibla',
      sub:     "Kompas · Ka'ba masofasi",   sub_cyr:'Компас · Каъба масофаси',
      sub_ru:  'Компас · Расстояние до Каабы', sub_en:"Compass · Ka'bah Distance",
      sub_tr:  "Pusula · Kâbe Mesafesi",   sub_ar: 'البوصلة · المسافة للكعبة',
      sub_kk:  'Компас · Кааба қашықтығы', sub_tg: 'Компас · Масофа то Каъба',
      sub_ky:  'Компас · Кааба аралыгы',  sub_de: 'Kompass · Kaaba-Entfernung',
      sub_fr:  "Boussole · Distance Kaaba",sub_id: "Kompas · Jarak Ka'bah",
      sub_hi:  'कम्पास · काबा दूरी',       sub_ur: 'کمپاس · کعبہ فاصلہ' },
    { key:'mosques',
      sub:     "Xarita · Yo'nalish · Jadval", sub_cyr:'Харита · Йўналиш · Жадвал',
      sub_ru:  'Карта · Маршрут · Расписание',sub_en:'Map · Directions · Schedule',
      sub_tr:  'Harita · Yön · Program',   sub_ar: 'الخريطة · الاتجاه · الجدول',
      sub_kk:  'Карта · Бағыт · Кесте',   sub_tg: 'Харита · Самт · Ҷадвал',
      sub_ky:  'Карта · Багыт · Жадвал',  sub_de: 'Karte · Richtung · Zeitplan',
      sub_fr:  'Carte · Itinéraire · Horaires',sub_id:'Peta · Arah · Jadwal',
      sub_hi:  'नक्शा · दिशा · समय',       sub_ur: 'نقشہ · سمت · شیڈول' },
    { key:'quran',
      sub:     '114 sura · Audio · Qori',  sub_cyr:'114 сура · Аудио · Қори',
      sub_ru:  '114 сур · Аудио · Чтец',  sub_en: '114 Surahs · Audio · Reciter',
      sub_tr:  '114 Sure · Ses · Kâri',   sub_ar: '١١٤ سورة · صوت · القارئ',
      sub_kk:  '114 сүре · Аудио · Қари', sub_tg: '114 сура · Аудио · Қори',
      sub_ky:  '114 сура · Аудио · Қори', sub_de: '114 Suren · Audio · Rezitator',
      sub_fr:  '114 Sourates · Audio · Récitant',sub_id:'114 Surah · Audio · Qari',
      sub_hi:  '११४ सूरत · ऑडियो · क़ारी', sub_ur: '۱۱۴ سورتیں · آڈیو · قاری' },
    { key:'hadith',
      sub:     'Buxoriy · Muslim · Tarjima', sub_cyr:'Бухорий · Муслим · Таржима',
      sub_ru:  'Бухари · Муслим · Перевод', sub_en:'Bukhari · Muslim · Translation',
      sub_tr:  'Buhari · Müslim · Tercüme', sub_ar: 'البخاري · مسلم · الترجمة',
      sub_kk:  'Бухари · Муслим · Аударма', sub_tg: 'Бухорӣ · Муслим · Тарҷума',
      sub_ky:  'Бухарий · Муслим · Котормо',sub_de: 'Bukhari · Muslim · Übersetzung',
      sub_fr:  'Boukhari · Muslim · Trad.', sub_id: 'Bukhari · Muslim · Terjemahan',
      sub_hi:  'बुखारी · मुस्लिम · अनुवाद',  sub_ur: 'بخاری · مسلم · ترجمہ' },
    { key:'duas',
      sub:     'Kundalik · Mavzuli · Saqlash', sub_cyr:'Кундалик · Мавзули · Сақлаш',
      sub_ru:  'Утро/Вечер · По теме · Сохранённые',sub_en:'Morning/Evening · Topics · Saved',
      sub_tr:  'Sabah/Akşam · Konular · Kayıtlı',sub_ar:'الصباح/المساء · مواضيع · محفوظة',
      sub_kk:  'Таңертең/Кеш · Тақырып · Сақталған',sub_tg:'Субҳ/Шом · Мавзуҳо · Захира',
      sub_ky:  'Эртең/Кеч · Темалар · Сакталган',sub_de:'Morgen/Abend · Themen · Gespeichert',
      sub_fr:  'Matin/Soir · Thèmes · Sauvegardées',sub_id:'Pagi/Sore · Topik · Tersimpan',
      sub_hi:  'सुबह/शाम · विषय · सहेजे गए',  sub_ur: 'صبح/شام · موضوع · محفوظ' },
    { key:'dhikr',
      sub:     'Hisoblagich · Ertalab · Kechki', sub_cyr:'Ҳисоблагич · Эрталаб · Кечки',
      sub_ru:  'Счётчик · Утренние · Вечерние', sub_en:'Counter · Morning · Evening',
      sub_tr:  'Sayaç · Sabah · Akşam',      sub_ar: 'العداد · الصباح · المساء',
      sub_kk:  'Есептегіш · Таңертең · Кеш', sub_tg: 'Ҳисобкунак · Субҳ · Шом',
      sub_ky:  'Эсептегич · Эртең · Кеч',   sub_de: 'Zähler · Morgen · Abend',
      sub_fr:  'Compteur · Matin · Soir',    sub_id: 'Penghitung · Pagi · Sore',
      sub_hi:  'काउंटर · सुबह · शाम',         sub_ur: 'کاؤنٹر · صبح · شام' },
    { key:'calendar',
      sub:     '1448 · Islomiy kunlar',     sub_cyr:'1448 · Исломий кунлар',
      sub_ru:  '1448 · Исламские даты',    sub_en: '1448 · Islamic dates',
      sub_tr:  '1448 · İslam Takvimi',     sub_ar: '١٤٤٨ · التقويم الهجري',
      sub_kk:  '1448 · Ислам мерзімдері', sub_tg: '1448 · Санаҳои исломӣ',
      sub_ky:  '1448 · Ислам күндөрү',    sub_de: '1448 · Islamische Daten',
      sub_fr:  '1448 · Dates islamiques',  sub_id: '1448 · Kalender Islam',
      sub_hi:  '१४४८ · इस्लामी तिथियाँ',   sub_ur: '۱۴۴۸ · اسلامی تاریخیں' },
    { key:'names',
      sub:     'Arabcha · Tafsir · Zikr',  sub_cyr:'Арабча · Тафсир · Зикр',
      sub_ru:  'Арабский · Тафсир · Зикр', sub_en: 'Arabic · Tafsir · Dhikr',
      sub_tr:  'Arapça · Tefsir · Zikir',  sub_ar: 'العربية · التفسير · الذكر',
      sub_kk:  'Арабша · Тафсир · Зікір', sub_tg: 'Арабӣ · Тафсир · Зикр',
      sub_ky:  'Арабча · Тафсир · Зикр',  sub_de: 'Arabisch · Tafsir · Dhikr',
      sub_fr:  'Arabe · Tafsir · Dhikr',  sub_id: 'Arab · Tafsir · Dzikir',
      sub_hi:  'अरबी · तफ़सीर · ज़िक्र',    sub_ur: 'عربی · تفسیر · ذکر' },
    { key:'settings',
      sub:     'Til · Tema · Qori · GPS',  sub_cyr:'Тил · Тема · Қори · GPS',
      sub_ru:  'Язык · Тема · Чтец · GPS', sub_en: 'Language · Theme · Reciter · GPS',
      sub_tr:  'Dil · Tema · Kâri · GPS',  sub_ar: 'اللغة · المظهر · القارئ · GPS',
      sub_kk:  'Тіл · Тема · Қари · GPS', sub_tg: 'Забон · Тема · Қори · GPS',
      sub_ky:  'Тил · Тема · Қори · GPS', sub_de: 'Sprache · Thema · Rezitator · GPS',
      sub_fr:  'Langue · Thème · Récitant · GPS',sub_id:'Bahasa · Tema · Qari · GPS',
      sub_hi:  'भाषा · थीम · क़ारी · GPS',   sub_ur: 'زبان · تھیم · قاری · GPS' },
    { key:'boshqalar',
      sub:     'Shahodat · Kalimalar',    sub_cyr:'Шаҳодат · Калималар',
      sub_ru:  'Шахада · Калимы',         sub_en: 'Shahodat · Kalimas',
      sub_tr:  'Şehadet · Kelimeler',     sub_ar: 'الشهادة · الكلمات',
      sub_kk:  'Шаһадат · Кәлимелер',    sub_tg: 'Шаҳодат · Калимаҳо',
      sub_ky:  'Шахадат · Калималар',    sub_de: 'Shahada · Kalimas',
      sub_fr:  'Chahada · Kalimas',       sub_id: 'Syahadat · Kalimat',
      sub_hi:  'शहादा · कलिमा',            sub_ur: 'شہادت · کلمات' },
  ];

  const CANONICAL_HOME_SUBS = {
    fa:{qibla:'قطب‌نما · فاصله تا کعبه',quran:'۱۱۴ سوره · صوت · قاری',hadith:'بخاری · مسلم · ترجمه',dhikr:'شمارنده · صبح · شام',calendar:'۱۴۴۸ · تاریخ‌های اسلامی',boshqalar:'شهادت · کلمات'},
    bn:{qibla:'কম্পাস · কাবার দূরত্ব',quran:'১১৪ সূরা · অডিও · কারি',hadith:'বুখারি · মুসলিম · অনুবাদ',dhikr:'গণনা · সকাল · সন্ধ্যা',calendar:'১৪৪৮ · ইসলামি তারিখ',boshqalar:'শাহাদাত · কালিমা'},
    ms:{qibla:'Kompas · Jarak Kaabah',quran:'114 Surah · Audio · Qari',hadith:'Bukhari · Muslim · Terjemahan',dhikr:'Penghitung · Pagi · Petang',calendar:'1448 · Tarikh Islam',boshqalar:'Syahadah · Kalimah'},
  };

  let _el      = null;
  let _lang    = 'uz';
  let _ptTimer = null;

  /* ── Local i18n ── */
  const L = {
    nextPrayer: { uz:'KEYINGI NAMOZ',  uz_cyr:'КЕЙИНГИ НАМОЗ',  en:'NEXT PRAYER',       ru:'СЛЕДУЮЩИЙ НАМАЗ',  tr:'SONRAKİ NAMAZ',  ar:'الصلاة القادمة', kk:'КЕЛЕСІ НАМАЗ',   tg:'НАМОЗИ НАВБАТӢ',  ky:'КИЙИНКИ НАМАЗ',  de:'NÄCHSTES GEBET',           fr:'PROCHAINE PRIÈRE',           id:'SHOLAT BERIKUTNYA', hi:'अगली नमाज़',        ur:'اگلی نماز'     },
    services:   { uz:'Xizmatlar',      uz_cyr:'Хизматлар',      en:'Services',          ru:'Сервисы',          tr:'Servisler',      ar:'الخدمات',        kk:'Сервистер',      tg:'Хизматҳо',        ky:'Кызматтар',      de:'Dienste',                  fr:'Services',                   id:'Layanan',           hi:'सेवाएं',          ur:'خدمات'         },
    loading:    { uz:'Yuklanmoqda…',   uz_cyr:'Юкланмоқда…',   en:'Loading…',          ru:'Загрузка…',        tr:'Yükleniyor…',    ar:'جاري التحميل…',  kk:'Жүктелуде…',    tg:'Бор карда мешавад…',ky:'Жүктөлүүдö…',  de:'Wird geladen…',            fr:'Chargement…',                id:'Memuat…',           hi:'लोड हो रहा है…',  ur:'لوڈ ہو رہا ہے…' },
    allDone:    { uz:"Barcha namozlar o'qildi 🌙", uz_cyr:'Барча намозлар ўтди 🌙', en:'All prayers done 🌙', ru:'Все намазы прошли 🌙', tr:'Tüm namazlar bitti 🌙', ar:'انتهت الصلوات 🌙', kk:'Барлық намаздар аяқталды 🌙', tg:'Ҳамаи намозҳо гузаштанд 🌙', ky:'Бардык намаздар аяктады 🌙', de:'Alle Gebete erledigt 🌙', fr:'Toutes les prières terminées 🌙', id:'Semua sholat selesai 🌙', hi:'आज की नमाज़ें हो गईं 🌙', ur:'آج کی نمازیں ختم 🌙' },
    timeUp:     { uz:'Vaqt yetdi! 🕌', uz_cyr:'Вақт етди! 🕌',  en:'Time is up! 🕌',    ru:'Время настало! 🕌', tr:'Vakit geldi! 🕌', ar:'حان الوقت! 🕌',   kk:'Уақыт келді! 🕌', tg:'Вақт расид! 🕌',  ky:'Убакыт келди! 🕌', de:'Zeit ist da! 🕌',          fr:"C'est l'heure! 🕌",          id:'Waktunya! 🕌',      hi:'समय आ गया! 🕌',    ur:'وقت آ گیا! 🕌'  },
    hours:      { uz:'soat',           uz_cyr:'соат',           en:'h',                 ru:'ч',                tr:'s',              ar:'س',              kk:'сағ',            tg:'соат',            ky:'саат',           de:'Std',                      fr:'h',                          id:'j',                 hi:'घं',              ur:'گھ'            },
    minutes:    { uz:'daqiqa',         uz_cyr:'дақиқа',         en:'min',               ru:'мин',              tr:'dk',             ar:'د',              kk:'мин',            tg:'дақ',             ky:'мүн',            de:'Min',                      fr:'min',                        id:'mnt',               hi:'मि',              ur:'من'            },
    seconds:    { uz:'soniya',         uz_cyr:'сония',          en:'s',                 ru:'с',                tr:'sn',             ar:'ث',              kk:'с',              tg:'сон',             ky:'с',              de:'Sek',                      fr:'s',                          id:'dtk',               hi:'से',              ur:'سی'            },
    remaining:  { uz:'qoldi',          uz_cyr:'қолди',          en:'left',              ru:'осталось',         tr:'kaldı',          ar:'باقي',           kk:'қалды',          tg:'монд',            ky:'калды',          de:'noch',                     fr:'restant',                    id:'lagi',              hi:'शेष',             ur:'باقی'           },
  };
  Object.assign(L.nextPrayer,{fa:'نماز بعدی',bn:'পরবর্তী নামাজ',ms:'SOLAT SETERUSNYA'});
  Object.assign(L.services,{fa:'خدمات',bn:'সেবাসমূহ',ms:'Perkhidmatan'});
  Object.assign(L.loading,{fa:'در حال بارگذاری…',bn:'লোড হচ্ছে…',ms:'Memuatkan…'});
  Object.assign(L.allDone,{fa:'نمازهای امروز تمام شد 🌙',bn:'আজকের সব নামাজ শেষ 🌙',ms:'Semua solat hari ini selesai 🌙'});
  Object.assign(L.timeUp,{fa:'وقت نماز است! 🕌',bn:'নামাজের সময় হয়েছে! 🕌',ms:'Sudah masuk waktu solat! 🕌'});
  Object.assign(L.hours,{fa:'ساعت',bn:'ঘণ্টা',ms:'jam'}); Object.assign(L.minutes,{fa:'دقیقه',bn:'মিনিট',ms:'minit'});
  Object.assign(L.seconds,{fa:'ثانیه',bn:'সেকেন্ড',ms:'saat'}); Object.assign(L.remaining,{fa:'مانده',bn:'বাকি',ms:'lagi'});
  function _l(key) {
    const d = L[key];
    return d ? localizeRecord(d, _lang) : key;
  }

  /* ══════════════════════════════════════════════
     Entry points
  ══════════════════════════════════════════════ */
  function render() {
    _lang = window.App?.state?.lang || 'uz';
    _cleanup();
    _el = document.getElementById('screen-dashboard');
    if (!_el) return;
    _el.innerHTML = _buildHTML();
    _bindEvents();
    _updateDate();
    _loadCity();
    _loadPrayer();
    _loadHaramaynRow();
    _loadDailyHadith();
  }

  function update(lang) {
    _lang = lang;
    render();
  }

  /* GPS moved (ThemeEngine re-checks on open/resume): refresh city and times. */
  document.addEventListener('islamtime:locationchange', () => {
    if (!_el?.isConnected) return;
    _loadCity();
    _loadPrayer();
  });

  /* Tap on the city badge: the city picker (search, popular list, "Use GPS").
     GPS runs inside CityPicker.useGps, from a user gesture, so a permission
     prompt is allowed; background refresh never prompts. */
  function _openCityPicker() {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    window.CityPicker?.open();
  }

  /* ══════════════════════════════════════════════
     HTML
  ══════════════════════════════════════════════ */
  function _buildHTML() {
    const uzHomeTitles = { quran:"Qur’on", hadith:'Hadislar', qibla:'Qibla', calendar:'Hijriy taqvim', dhikr:'Duolar va zikr', boshqalar:'Boshqalar' };
    const tiles = MODULES.filter(mod => HOME_MODULES.has(mod.key)).sort((a, b) => HOME_ORDER.indexOf(a.key) - HOME_ORDER.indexOf(b.key)).map(mod => {
      const title = _lang === 'uz' ? uzHomeTitles[mod.key] : t('modules_list.' + mod.key, _lang);
      const sub   = mod.key === 'hadith' ? '144 ' + localizeRecord(_EXTRA_T['Verified hadiths'], _lang) : (_lang === 'uz'     ? mod.sub
                  : _lang === 'uz_cyr' ? (mod.sub_cyr || mod.sub)
                  : (CANONICAL_HOME_SUBS[_lang]?.[mod.key] || mod['sub_' + _lang] || mod.sub_en || mod.sub));
      return `
        <div class="db-tile-wrap">
          <div class="db-cell" data-module="${mod.key}" role="button" tabindex="0">
            <span class="db-cell-icon" aria-hidden="true">${_moduleIconImg(mod.key)}</span>
            <div class="db-cell-title">${title}</div>
            <div class="db-cell-sub">${sub}</div>
          </div>
        </div>`;
    }).join('');

    return `
<div class="db-hdr">
  <img class="db-hdr-photo" src="assets/landing/hero-bg.webp" alt="Masjid al-Haram" loading="eager" decoding="async" fetchpriority="high">
  <div class="nm-tile-ov db-hero-overlay"></div>
  <div class="db-hdr-inner">

    <div class="db-top-row">
      <div class="db-brand"><img class="db-brand-icon" src="assets/branding/official-icon-192.webp" width="32" height="32" alt="" aria-hidden="true"><strong>IslamTimeWorld</strong><span>${t('sloganDua', _lang)}</span></div>
      <div class="db-top-right">
        <button class="db-location-line" id="db-locate" type="button" aria-labelledby="db-city-name" aria-describedby="db-locate-hint" aria-haspopup="dialog">
          <span id="db-locate-hint" hidden>${window.CityPicker?.t('title', _lang) || ''}</span>
          <span class="db-location-pin" aria-hidden="true"><img src="assets/icons/tabler/map-pin.svg" alt=""></span>
          <span class="db-city-name" id="db-city-name" aria-live="polite">GPS</span>
        </button>
        <button class="db-notify-btn" id="db-notify-btn" type="button" aria-label="${_T('Bildirishnomalar','Билдиришномалар','Уведомления','Notifications')}">
          <img src="assets/icons/tabler/bell.svg" alt="" aria-hidden="true">
          <i aria-hidden="true"></i>
        </button>
      </div>
    </div>



    <div class="db-next-wrap">
      <div class="db-next-box">
        <div class="db-next-topline"></div>
        <div class="db-next-row">
          <div class="db-next-main">
            <div class="db-next-date"><span class="db-date-uz" id="db-date-uz">—</span><span class="db-date-ar" id="db-date-ar">—</span></div>
            <div class="db-next-lbl">${_T('Keyingi namoz','Кейинги намоз','Следующий намаз','Next prayer')}</div>
            <div class="db-next-name" id="db-np-name">—</div>
            <div class="db-next-remain" id="db-np-remain">${_l('loading')}</div>
            <div class="db-next-time-line"><img src="assets/icons/tabler/clock.svg" alt="" aria-hidden="true"><span class="db-next-time" id="db-np-time">—:—</span><span>${_T('da','да','в','')}</span></div>
          </div>
          <div class="db-next-sub" id="db-np-sub">—</div>
        </div>
        <div class="db-prog">
          <div class="db-prog-fill" id="db-prog-fill" style="width:0%"></div>
        </div>
        <div class="db-prog-labels">
          <span id="db-prog-start">—</span>
          <span id="db-prog-end">—</span>
        </div>
      </div>
    </div>
    <div class="db-prayer-strip" id="db-prayer-strip" role="group" aria-label="Prayer times"></div>

  </div>
</div>

<div id="db-weather-wrap" style="padding:0 12px 4px;display:none"></div>

<div class="db-body">
  <div class="db-section-lbl">${_l('services')}</div>
  <div class="db-grid">${tiles}</div>

  <button class="db-hadith-card" id="db-hadith-card" type="button">
    <span class="db-hadith-icon" aria-hidden="true"><img src="assets/icons/tabler/book-2.svg" alt=""></span>
    <span class="db-hadith-copy">
      <strong>${_T('Kun hadisi','Кун ҳадиси','Хадис дня','Hadith of the day')}</strong>
      <span class="db-hadith-quote" id="db-hadith-daily">${_l('loading')}</span>
      <small id="db-hadith-source"></small>
    </span>
    <span class="db-hadith-grade" hidden></span>
    <span class="db-hadith-arrow" aria-hidden="true"><img src="assets/icons/tabler/chevron-right.svg" alt=""></span>
  </button>

  <div class="db-section-lbl db-haramayn-label"><span>${_T('Haramayn','Ҳарамайн','Харамайн','Haramayn')}</span><button type="button" id="db-haramayn-all">${_T("Barchasini ko'rish",'Барчасини кўриш','Смотреть все','View all')} <span aria-hidden="true">›</span></button></div>
  <div class="db-haramayn-row" id="db-haramayn-row">
    <div class="db-haramayn-mini db-haramayn-mini--loading">${_l('loading')}</div>
  </div>

  <div class="db-footer-credit">IslamTimeWorld · ${t('footerFounder', _lang)}: Mumin Kuziev</div>
</div>`;
  }

  function _T(lat, cyr, ru, en) { return _resolveT(lat, cyr, ru, en, _lang); }

  function _moduleIconImg(key) {
    const names = { quran:'book-2', hadith:'calendar', qibla:'compass', calendar:'calendar', dhikr:'pray', boshqalar:'dots' };
    return `<img src="assets/icons/tabler/${names[key] || 'dots'}.svg" alt="">`;
  }

  function _prayerIconImg(index) {
    const name = index === 0 ? 'sunrise' : (index < 3 ? 'sun' : 'moon');
    return `<img src="assets/icons/tabler/${name}.svg" alt="">`;
  }

  async function _loadHaramaynRow() {
    const wrap = _el?.querySelector('#db-haramayn-row');
    if (!wrap) return;
    const fallback = [
      { site_id:'makkah', mosque_en:'Masjid al-Haram', status:'UNAVAILABLE_NOT_CONFIRMED', official_external_url:'https://www.youtube.com/@SaudiQuranTv/live' },
      { site_id:'madinah', mosque_en:'Masjid an-Nabawi', status:'UNAVAILABLE_NOT_CONFIRMED', official_external_url:'https://www.youtube.com/@SaudiSunnahTv/live' },
    ];
    const paint = sites => {
      const IMG = { makkah:'assets/landing/haram-makkah.webp', madinah:'assets/landing/haram-madinah.webp' };
      const NAME = { makkah:_T('Makka','Макка','Мекка','Makkah'), madinah:_T('Madina','Мадина','Медина','Madinah') };
      const MOSQUE = { makkah:'Masjid al-Haram', madinah:'Masjid an-Nabaviy' };
      wrap.innerHTML = sites.map(site => `
        <button class="db-haramayn-mini" data-site="${site.site_id}">
          <img src="${IMG[site.site_id]}" alt="${site.mosque_en}" loading="lazy">
          <div class="db-haramayn-mini-badge">${site.live_verified === true && Date.now() - Date.parse(site.verified_at) < 300000 && (site.status === 'LIVE_EXTERNAL_ACTIVE' || site.status === 'LIVE_EMBED_ACTIVE') ? '<span aria-hidden="true">▶</span> LIVE' : _T('Rasmiy manbani ochish','Расмий манбани очиш','Открыть официальный источник','Open official source')}</div>
          <div class="db-haramayn-mini-copy"><strong>${NAME[site.site_id]}</strong><small>${MOSQUE[site.site_id]}</small></div>
        </button>`).join('');
      wrap.querySelectorAll('.db-haramayn-mini').forEach((btn, index) => btn.addEventListener('click', () => {
        const url = sites[index]?.official_external_url;
        if (!url) { HaramaynScreen.load(_lang); window.App.navigate('screen-haramayn'); return; }
        if (window.Telegram?.WebApp?.openLink) window.Telegram.WebApp.openLink(url);
        else window.open(url, '_blank', 'noopener');
      }));
    };
    try {
      const r = await fetch('/api/haramayn/status', { signal: AbortSignal.timeout(5000) });
      if (!r.ok) throw new Error('status unavailable');
      const d = await r.json();
      paint(d.sites?.length ? d.sites : fallback);
    } catch {
      paint(fallback);
    }
  }

  /* ══════════════════════════════════════════════
     Events
  ══════════════════════════════════════════════ */
  function _bindEvents() {
    _el.querySelector('#db-hadith-card')?.addEventListener('click', () => _openDailyHadith());
    _el.querySelector('#db-haramayn-all')?.addEventListener('click', () => { HaramaynScreen.load(_lang); window.App.navigate('screen-haramayn'); });

    _el.querySelector('#db-locate')?.addEventListener('click', _openCityPicker);
    /* Prayer card in its unavailable state: no coordinates -> choose a city; otherwise retry. */
    const remain = _el.querySelector('#db-np-remain');
    const onRetry = () => {
      if (!remain.classList.contains('db-prayer-unavailable')) return;
      if (Number.isFinite(parseFloat(localStorage.getItem('islamtime_last_lat') || ''))) _loadPrayer();
      else _openCityPicker();
    };
    remain?.addEventListener('click', onRetry);
    remain?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRetry(); } });

    _el.querySelector('#db-notify-btn')?.addEventListener('click', () => {
      SettingsScreen.load(_lang);
      window.App.navigate('screen-settings');
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });

    _el.querySelectorAll('.db-cell').forEach(card => {
      card.addEventListener('click',   () => _onModuleTap(card.dataset.module));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') _onModuleTap(card.dataset.module);
      });
    });
  }

  /* ══════════════════════════════════════════════
     Date (Gregorian + Hijri)
  ══════════════════════════════════════════════ */
  function _updateDate() {
    const uzEl = _el?.querySelector('#db-date-uz');
    const arEl = _el?.querySelector('#db-date-ar');
    if (!uzEl || !arEl) return;

    const n = new Date();
    uzEl.textContent = formatLocalizedDate(n, _lang, { weekday:true });
    arEl.textContent = formatLocalizedDate(n, _lang, { calendar:'islamic' });
  }

  /* ══════════════════════════════════════════════
     City badge
  ══════════════════════════════════════════════ */
  function _loadCity() {
    /* A city chosen by hand wins over the reverse-geocoded name. */
    const chosen = window.CityPicker?.current(_lang);
    if (chosen && chosen.name) { _setCity(chosen.name); return; }

    const sLat = parseFloat(localStorage.getItem('islamtime_last_lat') || '');
    const sLon = parseFloat(localStorage.getItem('islamtime_last_lon') || '');

    /* 1. Per-language mosque cache, only if saved for the current place (~1 km):
          several screens update coords directly, which would leave an old city. */
    try {
      const mc = JSON.parse(localStorage.getItem('islamtime_mosques_' + _lang + '_v2') || 'null');
      if (mc && mc.city && Math.abs(mc.lat - sLat) < 0.01 && Math.abs(mc.lon - sLon) < 0.015) { _setCity(mc.city); return; }
    } catch {}

    /* 2. Stored coords → Nominatim (language-aware) */
    if (Number.isFinite(sLat) && Number.isFinite(sLon)) { _fetchCity(sLat, sLon); return; }

    /* 3. Browser geo */
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => _fetchCity(pos.coords.latitude, pos.coords.longitude),
        () => _setCity(window.CityPicker?.t('title', _lang) || 'GPS'),   /* denied: invite a city choice */
        { timeout: 5000, maximumAge: 600000 }
      );
    } else _setCity(window.CityPicker?.t('title', _lang) || 'GPS');
  }

  async function _fetchCity(lat, lon) {
    /* Language-specific Accept-Language so Nominatim returns names in the right script */
    const acceptLang = _lang === 'uz_cyr' ? 'uz' : _lang;
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
        { headers: { 'Accept-Language': acceptLang } }
      );
      const d = await r.json();
      if (window.CityPicker?.isManual()) return;
      const a = d.address || {};
      _setCity(a.city || a.town || a.village || a.county || 'GPS');
    } catch {}
  }

  function _setCity(name) {
    const el = _el?.querySelector('#db-city-name');
    if (el) el.textContent = name;
  }

  /* ══════════════════════════════════════════════
     Prayer — next prayer card
  ══════════════════════════════════════════════ */

  /* Recalculate which prayer is next using the CURRENT time (not cached countdown).
     Called every render so the card is never stale even when loaded from cache. */
  function _recalcNextPrayer(data) {
    const prayers = (data.prayers || []).filter(p => p.key.toLowerCase() !== 'sunrise');
    const now     = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone:data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone, hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).formatToParts(now);
    const nowMin = Number(parts.find(p => p.type === 'hour').value) * 60 + Number(parts.find(p => p.type === 'minute').value);
    const nowSec  = now.getSeconds();
    for (const p of prayers) {
      if (!p.time || !p.time.includes(':')) continue;
      const [h, m]  = p.time.split(':').map(Number);
      const pMin    = h * 60 + m;
      if (pMin * 60 > nowMin * 60 + nowSec) {
        return { key: p.key, time: p.time, countdown_seconds: Math.max(0, (pMin - nowMin) * 60 - nowSec) };
      }
    }
    const first = prayers.find(p => p.time && p.time.includes(':'));
    if (!first) return null;
    const [fh, fm] = first.time.split(':').map(Number);
    return { key:first.key, time:first.time, tomorrow:true, countdown_seconds:Math.max(0, ((24 * 60 - nowMin) + fh * 60 + fm) * 60 - nowSec) };
  }

  function _loadPrayer() {
    const today = new Date().toISOString().slice(0, 10);
    /* Use cached prayer TIMES (valid all day) but always recalc next_prayer with current time */
    try {
      const c = JSON.parse(localStorage.getItem('islamtime_dash_pt') || '{}');
      if (c.date === today && Date.now() - c.savedAt < 300000 && c.lang === _lang && c.preferences === window.PrayerPreferences.key() && c.lat === localStorage.getItem('islamtime_last_lat') && c.lon === localStorage.getItem('islamtime_last_lon') && c.data) {
        _renderPrayer({ ...c.data, next_prayer: _recalcNextPrayer(c.data) });
        return;
      }
    } catch {}

    /* fetch */
    const sLat = parseFloat(localStorage.getItem('islamtime_last_lat') || '');
    const sLon = parseFloat(localStorage.getItem('islamtime_last_lon') || '');
    if (Number.isFinite(sLat) && Number.isFinite(sLon)) { _fetchPrayer(sLat, sLon); return; }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          localStorage.setItem('islamtime_last_lat', pos.coords.latitude);
          localStorage.setItem('islamtime_last_lon', pos.coords.longitude);
          window.ThemeEngine?.setLocation(pos.coords.latitude, pos.coords.longitude);
          _fetchPrayer(pos.coords.latitude, pos.coords.longitude);
        },
        _showPrayerUnavailable,
        { timeout: 5000, maximumAge: 300000 }
      );
    } else _showPrayerUnavailable();
  }

  async function _fetchPrayer(lat, lon) {
    const lang = _lang;
    const preferences = window.PrayerPreferences.key();
    window.ThemeEngine?.refresh();
    try {
      const r = await fetch(
        `${window.location.origin}/api/prayer-times?lat=${lat}&lon=${lon}&lang=${_lang}&${window.PrayerPreferences.query()}`
      );
      if (!r.ok) throw new Error('Prayer unavailable');
      const data = await r.json();
      if (lang !== _lang || preferences !== window.PrayerPreferences.key()) return;
      if (data.error) throw new Error('Prayer unavailable');
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem('islamtime_dash_pt', JSON.stringify({ date: today, savedAt:Date.now(), lang: _lang, preferences:window.PrayerPreferences.key(), lat:String(lat), lon:String(lon), data }));
      _renderPrayer({ ...data, next_prayer: _recalcNextPrayer(data) });
    } catch { if (lang === _lang) _showPrayerUnavailable(); }
  }

  function _showPrayerUnavailable() {
    const label = _el?.querySelector('#db-np-remain');
    if (label) {
      const hasCoords = Number.isFinite(parseFloat(localStorage.getItem('islamtime_last_lat') || ''));
      label.textContent = hasCoords ? _T('Qayta urinish','Қайта уриниш','Повторить','Retry') : (window.CityPicker?.t('title', _lang) || '');
      label.classList.add('db-prayer-unavailable');
      label.setAttribute('role', 'button');
      label.setAttribute('tabindex', '0');
    }
  }

  function _renderPrayer(data) {
    const np      = data.next_prayer;
    const prayers = data.prayers || [];
    const first   = prayers[0];
    const last    = prayers[prayers.length - 1];
    if (!np) return;

    const pObj = prayers.find(p => p.key === np.key) || {};

    const nameEl   = _el?.querySelector('#db-np-name');
    const timeEl   = _el?.querySelector('#db-np-time');
    const remainEl = _el?.querySelector('#db-np-remain');
    remainEl?.classList.remove('db-prayer-unavailable');
    remainEl?.removeAttribute('role');
    remainEl?.removeAttribute('tabindex');
    const subEl   = _el?.querySelector('#db-np-sub');
    const fillEl   = _el?.querySelector('#db-prog-fill');
    const startEl  = _el?.querySelector('#db-prog-start');
    const endEl    = _el?.querySelector('#db-prog-end');
    if (!nameEl) return;
    remainEl?.classList.remove('db-prayer-unavailable');

    nameEl.textContent = pObj.name || np.key;
    timeEl.textContent = np.time || '—:—';
    subEl.textContent  = data.method || pObj.name || np.key;
    if (first) startEl.textContent = `${first.name || first.key} ${first.time}`;
    if (last)  endEl.textContent   = `${last.name  || last.key}  ${last.time}`;

    /* progress bar — current time between Bomdod and Xufton */
    const _toMin = t => { if (!t) return 0; const [h,m] = t.split(':').map(Number); return h*60+m; };
    const n = new Date(), now = n.getHours()*60 + n.getMinutes();
    const s = first ? _toMin(first.time) : 0, e = last ? _toMin(last.time) : 1440;
    const pct = Math.min(100, Math.max(0, ((now - s) / (e - s)) * 100));
    if (fillEl) fillEl.style.width = `${pct.toFixed(0)}%`;

    /* countdown */
    const secs = np.countdown_seconds;
    if (secs != null && secs > 0) _startCountdown(secs, remainEl);
    else remainEl.textContent = _l('allDone');

    const strip = _el?.querySelector('#db-prayer-strip');
    if (strip) {
      strip.innerHTML = prayers.slice(0, 6).map((p, index) => `<button class="db-prayer-chip${p.key === np.key ? ' active' : ''}" type="button" data-prayer="${p.key}">
        <span class="db-prayer-icon" aria-hidden="true">${_prayerIconImg(index)}</span><span class="db-prayer-name">${_esc(p.name || p.key)}</span><strong>${_esc(p.time || '—')}</strong>
      </button>`).join('');
      strip.querySelectorAll('.db-prayer-chip').forEach(btn => btn.addEventListener('click', () => _onModuleTap('prayer')));
    }

    /* weather widget */
    _renderWeather(data.weather);

  }

  let _dailyHadithRequest = 0, _dailyHadithId = null, _dailyHadith = null;

  /* Owner request 2026-12-06: tapping "Kun hadisi" must NOT leave the dashboard.
     It opens a sheet over the dashboard, sized to the hadith, with a dimmed and
     blurred backdrop and an X on top. Closes on X, backdrop tap, Escape and the
     Telegram / Android back button. "Barcha hadislar" still opens the section. */
  function _hmEsc(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }
  function _openDailyHadith() {
    if (!_dailyHadith || document.getElementById('hm-root')) return;
    const lang = _lang, h = _dailyHadith;
    const tg = window.Telegram?.WebApp;
    tg?.HapticFeedback?.impactOccurred('light');
    const site = lang === 'uz_cyr' ? 'uz' : lang;
    const href = h.id ? `https://hadeethenc.com/${encodeURIComponent(site)}/browse/hadith/${encodeURIComponent(h.id)}` : '';
    const text = HadithDisplay.field(h, 'text', lang);
    const grade = h.grade ? HadithDisplay.field(h, 'grade', lang) : '';
    const opener = document.activeElement;
    const root = document.createElement('div');
    root.id = 'hm-root';
    root.className = 'hm-backdrop';
    root.innerHTML = `
      <div class="hm-card" role="dialog" aria-modal="true" aria-labelledby="hm-title" tabindex="-1">
        <div class="hm-head">
          <div class="hm-titles">
            <div class="hm-label" id="hm-title">${_T('Kun hadisi','Кун ҳадиси','Хадис дня','Hadith of the day')}</div>
            ${grade ? `<span class="hm-grade">${_hmEsc(grade)}</span>` : ''}
          </div>
          <button class="hm-close" type="button" data-hm="close" aria-label="${_T('Yopish','Ёпиш','Закрыть','Close')}">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>
          </button>
        </div>
        <div class="hm-text" dir="auto">${_hmEsc(text)}</div>
        <div class="hm-foot">
          <span>HadeethEnc${h.id ? ' · ' + _hmEsc(h.id) : ''}</span>
          ${href ? `<a href="${href}" target="_blank" rel="noopener noreferrer" data-hm="source">${_T('Manbani ochish','Манбани очиш','Открыть источник','Open source')} ›</a>` : ''}
        </div>
        <div class="hm-actions">
          <button type="button" class="hm-btn" data-hm="share">${_T('Ulashish','Улашиш','Поделиться','Share')}</button>
          <button type="button" class="hm-btn hm-btn--primary" data-hm="all">${_T('Barcha hadislar','Барча ҳадислар','Все хадисы','All hadiths')}</button>
        </div>
      </div>`;
    document.body.appendChild(root);
    const card = root.querySelector('.hm-card');
    const backWasVisible = !!tg?.BackButton?.isVisible;
    tg?.BackButton?.show?.();

    let closed = false;
    function close(after) {
      if (closed) return;
      closed = true;
      window.ITWOverlayClose = null;
      document.removeEventListener('keydown', onKey, true);
      if (!backWasVisible) tg?.BackButton?.hide?.();
      const done = () => { root.remove(); if (typeof after === 'function') after(); else opener?.focus?.(); };
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      root.classList.remove('is-open');
      if (reduce) done(); else setTimeout(done, 220);
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const items = [...card.querySelectorAll('button, a[href]')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    async function share() {
      const msg = `${text}\n\n— HadeethEnc${h.id ? ' · ' + h.id : ''}`;
      if (tg?.openTelegramLink && href) { tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(href)}&text=${encodeURIComponent(msg)}`); return; }
      try { if (navigator.share) { await navigator.share({ text: msg, url: href || undefined }); return; } } catch { return; }
      try { await navigator.clipboard?.writeText(href ? `${msg}\n${href}` : msg); } catch {}
    }
    root.addEventListener('click', e => {
      if (e.target === root) { close(); return; }
      const act = e.target.closest('[data-hm]')?.dataset.hm;
      if (act === 'close') close();
      else if (act === 'share') share();
      else if (act === 'all') close(() => { HadithScreen.load(window.App?.state?.lang || lang); window.App.navigate('screen-hadith'); });
    });
    document.addEventListener('keydown', onKey, true);
    window.ITWOverlayClose = () => close();
    requestAnimationFrame(() => { root.classList.add('is-open'); root.querySelector('.hm-close')?.focus({ preventScroll: true }); });
  }
  async function _loadDailyHadith() {
    const lang = _lang, request = ++_dailyHadithRequest;
    const isCurrent = () => _lang === lang && request === _dailyHadithRequest;
    const clearAttribution = () => {
      _dailyHadithId = null; _dailyHadith = null;
      const source = _el?.querySelector('#db-hadith-source');
      if (source) source.textContent = '';
      const grade = _el?.querySelector('.db-hadith-grade');
      if (grade) { grade.textContent = ''; grade.hidden = true; }
    };
    clearAttribution();
    const initialCopy = _el?.querySelector('#db-hadith-daily');
    if (initialCopy) initialCopy.textContent = t('loading', lang);
    try {
      const response = await fetch(`/api/hadeethenc/daily?lang=${lang}`, { signal:AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Daily Hadith unavailable');
      const payload = await response.json();
      const hadith = payload.hadith;
      if (!hadith || payload.language !== lang || hadith.language !== lang || !payload.verified || typeof hadith.text !== 'string' || !hadith.text.trim()) throw new Error('Daily Hadith source mismatch');
      if (!isCurrent()) return;
      _dailyHadithId = hadith.id ?? null; _dailyHadith = hadith;
      const copy = _el?.querySelector('#db-hadith-daily');
      if (copy) copy.textContent = HadithDisplay.field(hadith, 'text', lang);
      const source = _el?.querySelector('#db-hadith-source');
      if (source) source.textContent = hadith.source || '';
      const grade = _el?.querySelector('.db-hadith-grade');
      if (grade) { grade.textContent = HadithDisplay.field(hadith, 'grade', lang); grade.hidden = !hadith.grade; }
    } catch {
      if (isCurrent()) {
        clearAttribution();
        const copy = _el?.querySelector('#db-hadith-daily');
        if (copy) copy.textContent = t('error', lang);
      }
    }
  }

  function _renderWeather(w) {
    const wrap = _el?.querySelector('#db-weather-wrap');
    if (!wrap) return;
    if (!w || w.error) {
      wrap.style.display = 'none';
      return;
    }
    const WL = {
      feelsLike: { uz:'His qilinadi',    uz_cyr:'Ҳис қилинади',   ru:'Ощущается',    en:'Feels like',      tr:'Hissedilen',       ar:'الحرارة المحسوسة', kk:'Сезілетіні',       tg:'Ҳис карда мешавад', ky:'Сезилгени',        de:'Gefühlt',              fr:'Ressenti',         id:'Terasa',         hi:'महसूस होता है', ur:'محسوس ہوتا ہے' },
      humidity:  { uz:'Namlik',          uz_cyr:'Намлик',          ru:'Влажность',    en:'Humidity',        tr:'Nem',              ar:'الرطوبة',           kk:'Ылғалдылық',       tg:'Намӣ',              ky:'Нымдуулук',        de:'Luftfeuchtigkeit',     fr:'Humidité',         id:'Kelembaban',     hi:'नमी',           ur:'نمی'            },
      wind:      { uz:'Shamol',          uz_cyr:'Шамол',           ru:'Ветер',        en:'Wind',            tr:'Rüzgar',           ar:'الريح',             kk:'Жел',              tg:'Шамол',             ky:'Шамал',            de:'Wind',                 fr:'Vent',             id:'Angin',          hi:'हवा',            ur:'ہوا'            },
      sunrise:   { uz:'Quyosh chiqishi', uz_cyr:'Қуёш чиқиши',    ru:'Рассвет',      en:'Sunrise',         tr:'Gündoğumu',        ar:'شروق الشمس',        kk:'Күн шығысы',       tg:'Тулӯи офтоб',      ky:'Күн чыгуу',        de:'Sonnenaufgang',        fr:'Lever du soleil',  id:'Matahari terbit',hi:'सूर्योदय',       ur:'طلوع آفتاب'     },
      sunset:    { uz:'Quyosh botishi',  uz_cyr:'Қуёш ботиши',    ru:'Закат',        en:'Sunset',          tr:'Gün batımı',       ar:'غروب الشمس',        kk:'Күн батысы',       tg:'Ғуруби офтоб',     ky:'Күн батуу',        de:'Sonnenuntergang',      fr:'Coucher du soleil',id:'Matahari terbenam',hi:'सूर्यास्त',    ur:'غروب آفتاب'     },
    };
    const wt = (k) => localizeRecord(WL[k], _lang);
    wrap.style.display = 'block';
    wrap.innerHTML = `
      <div style="background:linear-gradient(135deg,rgba(91,155,213,.1),rgba(91,155,213,.04));border:1px solid rgba(91,155,213,.2);border-radius:14px;padding:12px 14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div>
            <div style="font-size:30px;font-weight:800;color:var(--text);line-height:1;letter-spacing:-1px">${w.temp_c}°</div>
            <div style="font-size:11px;color:var(--text);margin-top:3px">${_esc(w.description || '')}</div>
          </div>
          <div style="text-align:right;font-size:11px;color:var(--muted);line-height:1.8">
            <div>${wt('feelsLike')}: <span style="color:var(--text);font-weight:600">${w.feels_like_c}°</span></div>
            <div>💧 ${wt('humidity')}: <span style="color:var(--text);font-weight:600">${w.humidity}%</span></div>
            <div>💨 ${wt('wind')}: <span style="color:var(--text);font-weight:600">${w.wind_kmph} km/h</span></div>
          </div>
        </div>
        ${(w.sunrise || w.sunset) ? `
        <div style="display:flex;gap:12px;border-top:1px solid rgba(91,155,213,.12);padding-top:8px">
          <div style="flex:1;text-align:center">
            <div style="font-size:9px;color:var(--muted);margin-bottom:2px"><i class="ic ic-sunrise" aria-hidden="true"></i> ${wt('sunrise')}</div>
            <div style="font-size:13px;font-weight:700;color:var(--primary)">${w.sunrise || '—'}</div>
          </div>
          <div style="width:1px;background:rgba(91,155,213,.12)"></div>
          <div style="flex:1;text-align:center">
            <div style="font-size:9px;color:var(--muted);margin-bottom:2px">🌇 ${wt('sunset')}</div>
            <div style="font-size:13px;font-weight:700;color:#5b9bd5">${w.sunset || '—'}</div>
          </div>
        </div>` : ''}
      </div>`;
  }

  function _startCountdown(initSecs, el) {
    _cleanup();
    let secs = initSecs;
    function _tick() {
      if (!el || !document.body.contains(_el)) { clearInterval(_ptTimer); return; }
      if (secs <= 0) {
        el.textContent = _l('timeUp');
        clearInterval(_ptTimer);
        setTimeout(_loadPrayer, 60000);
        return;
      }
      const h = Math.floor(secs/3600), m = Math.floor((secs%3600)/60), s = secs%60;
      el.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      secs--;
    }
    _tick();
    _ptTimer = setInterval(_tick, 1000);
  }

  function _cleanup() {
    if (_ptTimer) { clearInterval(_ptTimer); _ptTimer = null; }
  }

  /* ══════════════════════════════════════════════
     Module navigation (all 10 preserved)
  ══════════════════════════════════════════════ */
  function _onModuleTap(key) {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    const lang = window.App?.state?.lang || 'uz';
    const MAP = {
      prayer:   () => { PrayerScreen.load(lang);   window.App.navigate('screen-prayer');   },
      qibla:    () => { QiblaScreen.load(lang);    window.App.navigate('screen-qibla');    },
      mosques:  () => { MosquesScreen.load(lang);  window.App.navigate('screen-mosques');  },
      quran:    () => { QuranScreen.load(lang);    window.App.navigate('screen-quran');    },
      hadith:   () => { HadithScreen.load(lang);   window.App.navigate('screen-hadith');   },
      duas:     () => { DuasScreen.load(lang);     window.App.navigate('screen-duas');     },
      dhikr:    () => { DhikrScreen.load(lang);    window.App.navigate('screen-dhikr');    },
      calendar: () => { CalendarScreen.load(lang); window.App.navigate('screen-calendar'); },
      names:    () => { NamesScreen.load(lang);    window.App.navigate('screen-names');    },
      settings: () => { SettingsScreen.load(lang); window.App.navigate('screen-settings'); },
      boshqalar:() => { OthersScreen.load(lang);   window.App.navigate('screen-others');   },
    };
    (MAP[key] || (() => {}))();
  }

  function _esc(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return { render, update };
})();
