/* ═══════════════════════════════════════════════════════════════
   Quran Screen — React UI + vanilla JS logic
   ═══════════════════════════════════════════════════════════════ */

const QuranScreen = (function () {

  /* ── 114 suras ── [num, name_en, arabic, verses, juz, type] ─ */
  const SURAHS = [
    [1,'Al-Fatihah','الفاتحة',7,'1','M'],
    [2,'Al-Baqarah','البقرة',286,'1-3','D'],
    [3,"Al-'Imran","آل عمران",200,'3-4','D'],
    [4,"An-Nisa'","النساء",176,'4-6','D'],
    [5,"Al-Ma'idah","المائدة",120,'6-7','D'],
    [6,"Al-An'am","الأنعام",165,'7-8','M'],
    [7,"Al-A'raf","الأعراف",206,'8-9','M'],
    [8,'Al-Anfal','الأنفال',75,'9-10','D'],
    [9,'At-Tawbah','التوبة',129,'10-11','D'],
    [10,'Yunus','يونس',109,'11','M'],
    [11,'Hud','هود',123,'11-12','M'],
    [12,'Yusuf','يوسف',111,'12-13','M'],
    [13,"Ar-Ra'd","الرعد",43,'13','D'],
    [14,'Ibrahim','إبراهيم',52,'13','M'],
    [15,'Al-Hijr','الحجر',99,'14','M'],
    [16,'An-Nahl','النحل',128,'14','M'],
    [17,"Al-Isra'","الإسراء",111,'15','M'],
    [18,'Al-Kahf','الكهف',110,'15-16','M'],
    [19,'Maryam','مريم',98,'16','M'],
    [20,'Ta-Ha','طه',135,'16','M'],
    [21,"Al-Anbiya'","الأنبياء",112,'17','M'],
    [22,'Al-Hajj','الحج',78,'17','D'],
    [23,"Al-Mu'minun","المؤمنون",118,'18','M'],
    [24,'An-Nur','النور',64,'18','D'],
    [25,'Al-Furqan','الفرقان',77,'18-19','M'],
    [26,"Ash-Shu'ara","الشعراء",227,'19','M'],
    [27,'An-Naml','النمل',93,'19-20','M'],
    [28,'Al-Qasas','القصص',88,'20','M'],
    [29,'Al-Ankabut','العنكبوت',69,'20-21','M'],
    [30,'Ar-Rum','الروم',60,'21','M'],
    [31,'Luqman','لقمان',34,'21','M'],
    [32,'As-Sajdah','السجدة',30,'21','M'],
    [33,'Al-Ahzab','الأحزاب',73,'21-22','D'],
    [34,"Saba'","سبأ",54,'22','M'],
    [35,'Fatir','فاطر',45,'22','M'],
    [36,'Ya-Sin','يس',83,'22-23','M'],
    [37,'As-Saffat','الصافات',182,'23','M'],
    [38,'Sad','ص',88,'23','M'],
    [39,'Az-Zumar','الزمر',75,'23-24','M'],
    [40,'Ghafir','غافر',85,'24','M'],
    [41,'Fussilat','فصلت',54,'24-25','M'],
    [42,'Ash-Shura','الشورى',53,'25','M'],
    [43,'Az-Zukhruf','الزخرف',89,'25','M'],
    [44,'Ad-Dukhan','الدخان',59,'25','M'],
    [45,'Al-Jathiyah','الجاثية',37,'25','M'],
    [46,'Al-Ahqaf','الأحقاف',35,'26','M'],
    [47,'Muhammad','محمد',38,'26','D'],
    [48,'Al-Fath','الفتح',29,'26','D'],
    [49,'Al-Hujurat','الحجرات',18,'26','D'],
    [50,'Qaf','ق',45,'26','M'],
    [51,'Adh-Dhariyat','الذاريات',60,'26-27','M'],
    [52,'At-Tur','الطور',49,'27','M'],
    [53,'An-Najm','النجم',62,'27','M'],
    [54,'Al-Qamar','القمر',55,'27','M'],
    [55,'Ar-Rahman','الرحمن',78,'27','D'],
    [56,"Al-Waqi'ah","الواقعة",96,'27','M'],
    [57,'Al-Hadid','الحديد',29,'27','D'],
    [58,'Al-Mujadila','المجادلة',22,'28','D'],
    [59,'Al-Hashr','الحشر',24,'28','D'],
    [60,'Al-Mumtahanah','الممتحنة',13,'28','D'],
    [61,'As-Saf','الصف',14,'28','D'],
    [62,"Al-Jumu'ah","الجمعة",11,'28','D'],
    [63,'Al-Munafiqun','المنافقون',11,'28','D'],
    [64,'At-Taghabun','التغابن',18,'28','D'],
    [65,'At-Talaq','الطلاق',12,'28','D'],
    [66,'At-Tahrim','التحريم',12,'28','D'],
    [67,'Al-Mulk','الملك',30,'29','M'],
    [68,'Al-Qalam','القلم',52,'29','M'],
    [69,'Al-Haqqah','الحاقة',52,'29','M'],
    [70,"Al-Ma'arij","المعارج",44,'29','M'],
    [71,'Nuh','نوح',28,'29','M'],
    [72,'Al-Jinn','الجن',28,'29','M'],
    [73,'Al-Muzzammil','المزمل',20,'29','M'],
    [74,'Al-Muddaththir','المدثر',56,'29','M'],
    [75,'Al-Qiyamah','القيامة',40,'29','M'],
    [76,'Al-Insan','الإنسان',31,'29','D'],
    [77,'Al-Mursalat','المرسلات',50,'29','M'],
    [78,"An-Naba'","النبأ",40,'30','M'],
    [79,"An-Nazi'at","النازعات",46,'30','M'],
    [80,'Abasa','عبس',42,'30','M'],
    [81,'At-Takwir','التكوير',29,'30','M'],
    [82,'Al-Infitar','الانفطار',19,'30','M'],
    [83,'Al-Mutaffifin','المطففين',36,'30','M'],
    [84,'Al-Inshiqaq','الانشقاق',25,'30','M'],
    [85,'Al-Buruj','البروج',22,'30','M'],
    [86,'At-Tariq','الطارق',17,'30','M'],
    [87,"Al-A'la","الأعلى",19,'30','M'],
    [88,'Al-Ghashiyah','الغاشية',26,'30','M'],
    [89,'Al-Fajr','الفجر',30,'30','M'],
    [90,'Al-Balad','البلد',20,'30','M'],
    [91,'Ash-Shams','الشمس',15,'30','M'],
    [92,'Al-Layl','الليل',21,'30','M'],
    [93,'Ad-Duha','الضحى',11,'30','M'],
    [94,'Ash-Sharh','الشرح',8,'30','M'],
    [95,'At-Tin','التين',8,'30','M'],
    [96,'Al-Alaq','العلق',19,'30','M'],
    [97,'Al-Qadr','القدر',5,'30','M'],
    [98,'Al-Bayyinah','البينة',8,'30','D'],
    [99,'Az-Zalzalah','الزلزلة',8,'30','D'],
    [100,"Al-Adiyat","العاديات",11,'30','M'],
    [101,"Al-Qari'ah","القارعة",11,'30','M'],
    [102,'At-Takathur','التكاثر',8,'30','M'],
    [103,'Al-Asr','العصر',3,'30','M'],
    [104,'Al-Humazah','الهمزة',9,'30','M'],
    [105,'Al-Fil','الفيل',5,'30','M'],
    [106,'Quraysh','قريش',4,'30','M'],
    [107,"Al-Ma'un","الماعون",7,'30','M'],
    [108,'Al-Kawthar','الكوثر',3,'30','M'],
    [109,'Al-Kafirun','الكافرون',6,'30','M'],
    [110,'An-Nasr','النصر',3,'30','D'],
    [111,'Al-Masad','المسد',5,'30','M'],
    [112,'Al-Ikhlas','الإخلاص',4,'30','M'],
    [113,'Al-Falaq','الفلق',5,'30','M'],
    [114,"An-Nas","الناس",6,'30','M'],
  ];

  /* Uzbek sura names */
  const UZ = {
    1:'Al-Fatihah',2:'Al-Baqarah',3:'Ali Imron',4:'An-Niso',5:'Al-Moidah',
    6:"Al-An'om",7:"Al-A'rof",8:'Al-Anfol',9:'At-Tavba',10:'Yunus',
    11:'Hud',12:'Yusuf',13:"Ar-Ra'd",14:'Ibrohim',15:'Al-Hijr',
    16:'An-Nahl',17:"Al-Isro'",18:'Al-Kahf',19:'Maryam',20:'To-Ha',
    21:"Al-Anbiyo'",22:'Al-Haj',23:"Al-Mo'minun",24:'An-Nur',25:'Al-Furqon',
    26:"Ash-Shu'aro",27:'An-Naml',28:'Al-Qasas',29:'Al-Ankabut',30:'Ar-Rum',
    31:'Luqmon',32:'As-Sajda',33:'Al-Ahzob',34:"Sabo'",35:'Fotir',
    36:'Yosin',37:'As-Soffot',38:'Sod',39:'Az-Zumar',40:"G'ofir",
    41:'Fussilat',42:'Ash-Shuro',43:'Az-Zuxruf',44:'Ad-Duxon',45:'Al-Josiya',
    46:'Al-Ahqof',47:'Muhammad',48:'Al-Fath',49:'Al-Hujurot',50:'Qof',
    51:'Az-Zoriyot',52:'At-Tur',53:'An-Najm',54:'Al-Qamar',55:'Ar-Rohmon',
    56:"Al-Voqi'a",57:'Al-Hadid',58:'Al-Mujodala',59:'Al-Hashr',60:'Al-Mumtahana',
    61:'As-Saff',62:"Al-Jum'a",63:'Al-Munofiqun',64:"At-Tag'obun",65:'At-Taloq',
    66:'At-Tahrim',67:'Al-Mulk',68:'Al-Qalam',69:'Al-Haqqa',70:"Al-Ma'orij",
    71:'Nuh',72:'Al-Jin',73:'Al-Muzzammil',74:'Al-Muddaththir',75:'Al-Qiyoma',
    76:'Al-Inson',77:'Al-Mursalot',78:"An-Naba'",79:"An-Nazi'ot",80:'Abasa',
    81:'At-Takwir',82:'Al-Infitor',83:'Al-Mutaffifin',84:'Al-Inshiqoq',85:'Al-Buruj',
    86:'At-Toriq',87:"Al-A'lo",88:"Al-G'oshiya",89:'Al-Fajr',90:'Al-Balad',
    91:'Ash-Shams',92:'Al-Layl',93:'Ad-Duho',94:'Ash-Sharh',95:'At-Tin',
    96:"Al-Aloq",97:'Al-Qadr',98:'Al-Bayyina',99:'Az-Zalzala',100:'Al-Odiyot',
    101:"Al-Qori'a",102:'At-Takosur',103:'Al-Asr',104:'Al-Humaza',105:'Al-Fil',
    106:'Quraysh',107:"Al-Mo'un",108:'Al-Kavsar',109:'Al-Kofirun',110:'An-Nasr',
    111:'Al-Masad',112:'Al-Ixlos',113:'Al-Falaq',114:'An-Nos'
  };
  const _uz = s => ['ar','ur','fa'].includes(_lang) ? s[2] : (UZ[s[0]] || s[1]);

  const LS_RECITER = 'quran_reciter';
  function _getReciters() {
    return window.QuranReciters ? window.QuranReciters.getFullSurahReciters() : [{ id:'mishary', edition:'ar.alafasy', name:'Mishary Rashid al-Afasy', flag:'🇰🇼' }];
  }
  function _getReciter() {
    const saved = (() => { try { return localStorage.getItem(LS_RECITER); } catch { return null; } })();
    const list  = _getReciters();
    return list.find(r => r.id === saved) || list[0];
  }
  function _setReciter(id) {
    try { localStorage.setItem(LS_RECITER, id); } catch {}
  }
  function _reciterAudioUrl(surahNum) {
    return window.QuranReciters
      ? window.QuranReciters.getFullSurahAudioUrl(_getReciter().id, surahNum)
      : `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surahNum}.mp3`;
  }

  /* ── State ── */
  let _lang         = 'uz';
  let _tab          = 'suralar';

  /* ── Quran UI strings (all 14 languages) ── */
  const QT = {
    back:         { uz:'← Menyu',      uz_cyr:'← Меню',      ru:'← Меню',         en:'← Menu',         tr:'← Menü',        ar:'← القائمة',    kk:'← Мәзір',        tg:'← Меню',          ky:'← Меню',       de:'← Menü',                   fr:'← Menu',              id:'← Menu',          hi:'← मेनू',          ur:'← مینو'           },
    title:        { uz:"Al-Qur'on",    uz_cyr:'Ал-Қуръон',   ru:'Аль-Куран',       en:'Al-Quran',       tr:"Kur'an-ı Kerim", ar:'القرآن الكريم', kk:'Ал-Құран',       tg:'Қуръони Карим',   ky:'Ал-Куран',     de:'Der Heilige Quran',        fr:'Le Saint Coran',      id:'Al-Qur\'an',      hi:'अल-क़ुरआन',      ur:'قرآنِ کریم'       },
    subtitle:     { uz:"القرآن الكريم · 114 sura · 6 236 oyat", uz_cyr:'القرآن الكريم · 114 сура · 6 236 оят', ru:'القرآن الكريم · 114 сур · 6 236 аятов', en:'القرآن الكريم · 114 Surahs · 6,236 Verses', tr:"القرآن الكريم · 114 sure · 6.236 ayet", ar:'القرآن الكريم · ١١٤ سورة · ٦٢٣٦ آية', kk:'القرآن الكريم · 114 сура · 6 236 аят', tg:'القرآن الكريم · 114 сура · 6 236 оят', ky:'القرآن الكريم · 114 сура · 6 236 аят', de:'القرآن الكريم · 114 Suren · 6.236 Verse', fr:'القرآن الكريم · 114 Sourates · 6 236 Versets', id:'القرآن الكريم · 114 Surah · 6.236 Ayat', hi:'القرآن الكريم · ११४ सूरत · ६,२३६ आयात', ur:'القرآن الكريم · ۱۱۴ سورتیں · ۶,۲۳۶ آیات' },
    tabSura:      { uz:'📖 Suralar',   uz_cyr:'📖 Суралар',  ru:'📖 Суры',         en:'📖 Surahs',      tr:'📖 Sureler',     ar:'📖 السور',      kk:'📖 Сүрелер',     tg:'📖 Сураҳо',       ky:'📖 Суралар',   de:'📖 Suren',                 fr:'📖 Sourates',         id:'📖 Surah',        hi:'📖 सूरतें',      ur:'📖 سورتیں'        },
    tabQori:      { uz:'🎙 Qori',      uz_cyr:'🎙 Қори',     ru:'🎙 Чтец',         en:'🎙 Reciter',     tr:'🎙 Kâri',        ar:'🎙 القارئ',     kk:'🎙 Қари',        tg:'🎙 Қори',         ky:'🎙 Окурман',   de:'🎙 Rezitator',             fr:'🎙 Récitant',         id:'🎙 Qari',         hi:'🎙 क़ारी',       ur:'🎙 قاری'          },
    tabSaved:     { uz:'🔖 Saqlangan', uz_cyr:'🔖 Сақланган',ru:'🔖 Сохранённые',  en:'🔖 Saved',       tr:'🔖 Kaydedilenler',ar:'🔖 المحفوظات', kk:'🔖 Сақталған',   tg:'🔖 Захира шуда',  ky:'🔖 Сакталган', de:'🔖 Gespeichert',           fr:'🔖 Sauvegardés',      id:'🔖 Tersimpan',    hi:'🔖 सहेजे गए',    ur:'🔖 محفوظ'         },
    continue:     { uz:'Davom ettirish',uz_cyr:'Давом эттириш',ru:'Продолжить',     en:'Continue reading',tr:'Okumaya devam et',ar:'متابعة القراءة',kk:'Оқуды жалғастыру',tg:'Хондани идома додан',ky:'Окууну улантуу',de:'Weiterlesen',              fr:'Reprendre la lecture',id:'Lanjutkan membaca',hi:'पढ़ना जारी रखें',ur:'پڑھنا جاری رکھیں'},
    verses:       { uz:'oyat',         uz_cyr:'оят',          ru:'аят',             en:'verse',          tr:'ayet',           ar:'آية',           kk:'аят',            tg:'оят',             ky:'аят',          de:'Vers',                     fr:'verset',              id:'ayat',            hi:'आयत',            ur:'آیت'              },
    juz:          { uz:'Juz',          uz_cyr:'Жуз',          ru:'Джуз',            en:'Juz',            tr:'Cüz',            ar:'جزء',           kk:'Жүз',            tg:'Ҷузъ',            ky:'Жуз',          de:'Juz',                      fr:'Juz',                 id:'Juz',             hi:'जुज़',           ur:'جز'               },
    makka:        { uz:'🕋 Makkiy',    uz_cyr:'🕋 Маккий',   ru:'🕋 Мекканская',   en:'🕋 Meccan',      tr:'🕋 Mekkî',       ar:'🕋 مكية',       kk:'🕋 Меккелік',    tg:'🕋 Маккӣ',        ky:'🕋 Меккелик',  de:'🕋 Mekkanisch',            fr:'🕋 Meccoise',         id:'🕋 Makkiyah',    hi:'🕋 मक्की',       ur:'🕋 مکی'           },
    madina:       { uz:'🕌 Madaniy',   uz_cyr:'🕌 Маданий',  ru:'🕌 Мединская',    en:'🕌 Medinan',     tr:'🕌 Medenî',      ar:'🕌 مدنية',      kk:'🕌 Мединелік',   tg:'🕌 Мадинӣ',       ky:'🕌 Мединелик', de:'🕌 Medinisch',             fr:'🕌 Médinoise',        id:'🕌 Madaniyah',   hi:'🕌 मदनी',        ur:'🕌 مدنی'          },
    all:          { uz:'Barchasi',     uz_cyr:'Барчаси',      ru:'Все',             en:'All',            tr:'Tümü',           ar:'الكل',          kk:'Барлығы',        tg:'Ҳама',            ky:'Баары',        de:'Alle',                     fr:'Tous',                id:'Semua',           hi:'सभी',            ur:'سب'               },
    searchPh:     { uz:'Sura nomi yoki raqami...', uz_cyr:'Сура номи ёки рақами...', ru:'Название или номер...', en:'Surah name or number...', tr:'Sure adı veya no...', ar:'اسم السورة أو رقمها...', kk:'Сүре атауы немесе №...', tg:'Номи сура ё рақам...', ky:'Суранын аты же номери...', de:'Surenname oder Nr...', fr:'Nom ou N° de sourate...', id:'Nama atau nomor surah...', hi:'सूरत का नाम या नंबर...', ur:'سورت کا نام یا نمبر...' },
    chooseRec:    { uz:'QORI TANLASH', uz_cyr:'ҚОРИ ТАНЛАШ', ru:'ВЫБОР ЧТЕЦА',     en:'CHOOSE RECITER', tr:'KÂRİ SEÇ',       ar:'اختيار القارئ', kk:'ҚАРИ ТАҢДАУ',    tg:'ИНТИХОБИ ҚОРИ',   ky:'ОКУРМАН ТАНДОО',de:'REZITATOR WÄHLEN',         fr:'CHOISIR UN RÉCITANT', id:'PILIH QARI',      hi:'क़ारी चुनें',    ur:'قاری منتخب کریں'  },
    moreRec:      { uz:"Keyingi versiyada ko'proq qorilar qo'shiladi.", uz_cyr:"Кейинги версияда кўпроқ қорилар қўшилади.", ru:'В следующей версии будет больше чтецов.', en:'More reciters in next version.', tr:'Sonraki sürümde daha fazla kâri.', ar:'سيتم إضافة قراء آخرين في الإصدار القادم.', kk:'Келесі нұсқада қосымша қарилар.', tg:'Дар нусхаи оянда қориёни бештар.', ky:'Кийинки версияда кошумча окурмандар.', de:'Weitere Rezitatoren in der nächsten Version.', fr:"Plus de récitants dans la prochaine version.", id:'Lebih banyak qari di versi berikutnya.', hi:'अगले संस्करण में और क़ारी।', ur:'اگلے ورژن میں مزید قاری۔' },
    noSaved:      { uz:'🔖 Hali hech narsa saqlanmagan', uz_cyr:'🔖 Ҳали ҳеч нарса сақланмаган', ru:'🔖 Ничего не сохранено', en:'🔖 Nothing saved yet', tr:'🔖 Henüz kaydedilen yok', ar:'🔖 لا توجد محفوظات بعد', kk:'🔖 Әлі ешнәрсе сақталмаған', tg:'🔖 Ҳанӯз чизе захира нашуда', ky:'🔖 Азырынча эч нерсе сакталган жок', de:'🔖 Noch nichts gespeichert', fr:'🔖 Rien de sauvegardé', id:'🔖 Belum ada yang tersimpan', hi:'🔖 अभी कुछ सहेजा नहीं', ur:'🔖 ابھی کچھ محفوظ نہیں' },
    savedLbl:     { uz:'SAQLANGAN',    uz_cyr:'САҚЛАНГАН',    ru:'СОХРАНЁННЫЕ',     en:'SAVED',          tr:'KAYDEDİLENLER',  ar:'المحفوظات',     kk:'САҚТАЛҒАН',      tg:'ЗАХИРА ШУДА',     ky:'САКТАЛГАН',    de:'GESPEICHERT',              fr:'SAUVEGARDÉS',         id:'TERSIMPAN',       hi:'सहेजे गए',       ur:'محفوظ'            },
    savedV:       { uz:'ta oyat saqlangan', uz_cyr:'та оят сақланган', ru:'аятов сохранено', en:'verses saved', tr:'ayet kaydedildi', ar:'آيات محفوظة', kk:'аят сақталды', tg:'оят захира шуд', ky:'аят сакталды', de:'Verse gespeichert', fr:'versets sauvegardés', id:'ayat tersimpan', hi:'आयतें सहेजी गईं', ur:'آیتیں محفوظ' },
    loading:      { uz:'Yuklanmoqda...', uz_cyr:'Юкланмоқда...', ru:'Загрузка...', en:'Loading...', tr:'Yükleniyor...', ar:'جاري التحميل...', kk:'Жүктелуде...', tg:'Бор карда мешавад...', ky:'Жүктөлүүдө...', de:'Wird geladen...', fr:'Chargement...', id:'Memuat...', hi:'लोड हो रहा है...', ur:'لوڈ ہو رہا ہے...' },
    loadErr:      { uz:'Yuklanmadi.',  uz_cyr:'Юкланмади.',   ru:'Не удалось загрузить.', en:'Failed to load.', tr:'Yüklenemedi.', ar:'فشل التحميل.', kk:'Жүктелмеді.', tg:'Бор карда нашуд.', ky:'Жүктөлгөн жок.', de:'Laden fehlgeschlagen.', fr:'Chargement échoué.', id:'Gagal memuat.', hi:'लोड नहीं हुआ।', ur:'لوڈ نہیں ہوا۔' },
    retry:        { uz:'Qayta urinish',uz_cyr:'Қайта уриниш',ru:'Повторить',       en:'Retry',          tr:'Tekrar dene',    ar:'إعادة المحاولة', kk:'Қайталап көру',  tg:'Аз нав кӯшиш',    ky:'Кайра аракет',  de:'Erneut versuchen',         fr:'Réessayer',           id:'Coba lagi',       hi:'पुनः प्रयास',    ur:'دوبارہ کوشش'      },
    tafsirLoad:   { uz:'Tafsir yuklanmoqda...', uz_cyr:'Тафсир юкланмоқда...', ru:'Тафсир загружается...', en:'Tafsir loading...', tr:'Tefsir yükleniyor...', ar:'جاري تحميل التفسير...', kk:'Тафсир жүктелуде...', tg:'Тафсир бор карда мешавад...', ky:'Тафсир жүктөлүүдө...', de:'Tafsir wird geladen...', fr:'Tafsir en chargement...', id:'Tafsir memuat...', hi:'तफ़सीर लोड हो रही है...', ur:'تفسیر لوڈ ہو رہی ہے...' },
  };
  function _qt(k) { const n = QT[k]; return n ? localizeRecord(n, _lang) : ''; }
  function _T(lat, cyr, ru, en) { return _resolveT(lat, cyr, ru, en, _lang); }
  let _view         = 'list';
  let _surahIdx     = 0;
  let _readerRequest = 0;
  let _filter       = 'all';
  let _showTranslit = true;
  let _showTafsir   = {};
  let _audio        = null;
  let _playing      = false;

  const LS_BM      = 'quran_bookmarks_v2';
  const LS_LAST    = 'quran_last_read';
  const LS_TRANSLIT= 'quran_translit';

  function _getBM()    { try { return JSON.parse(localStorage.getItem(LS_BM)||'{}'); } catch { return {}; } }
  function _saveBM(b)  { try { localStorage.setItem(LS_BM, JSON.stringify(b)); } catch {} }
  function _getLast()  { try { return JSON.parse(localStorage.getItem(LS_LAST)||'null'); } catch { return null; } }
  function _saveLast(n){ try { localStorage.setItem(LS_LAST, JSON.stringify({num:n})); } catch {} }

  /* ── Entry points ── */
  function render() {
    const el = document.getElementById('screen-quran');
    if (!el) return;
    _lang         = window.App?.state?.lang || 'uz';
    _showTranslit = localStorage.getItem(LS_TRANSLIT) !== 'false';
    _tab          = 'suralar';
    _view         = 'list';
    el.innerHTML  = _buildMainHTML();
    _bindMainEvents(el);
  }

  function load(lang) {
    _lang = lang;
    const el = document.getElementById('screen-quran');
    if (!el) return;
    if (_view === 'list') {
      el.innerHTML = _buildMainHTML();
      _bindMainEvents(el);
    }
  }

  /* ════════════════════════════════════════════════════════
     MAIN SHELL  (header + 3 tabs + content)
  ════════════════════════════════════════════════════════ */
  function _buildMainHTML() {
    return `
      <div class="screen-inner q-screen">
        <div class="q-header">
          <img class="q-header-photo" src="assets/reference-ui/quran-open.webp" alt="Open Quran" loading="lazy" decoding="async">
          <div class="q-nav-row">
            <span></span>
            <div class="q-header-actions">
              <button id="quran-header-search" class="q-header-action" type="button" aria-label="Search"><img src="assets/icons/tabler/search.svg" alt="" aria-hidden="true"></button>
              <button id="quran-header-settings" class="q-header-action" type="button" aria-label="Settings"><img src="assets/icons/tabler/settings.svg" alt="" aria-hidden="true"></button>
            </div>
          </div>
          <div class="q-title-block">
            <div class="q-title-main">${_qt('title')}</div>
            <div class="q-title-sub">${_T('Allohning kalomi','Аллоҳнинг каломи','Слово Аллаха','The word of Allah')}</div>
            <div class="q-title-quote" data-quran-verse="96:1"></div>
          </div>
          <div class="q-divider"></div>
          <div class="q-tabs-row">
            <button class="q-tab-btn${_tab==='suralar'?' active':''}" data-tab="suralar"><img src="assets/icons/tabler/book-2.svg" alt="" aria-hidden="true"><span>${_qt('tabSura').replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '')}</span></button>
            <button class="q-tab-btn${_tab==='qori'?' active':''}" data-tab="qori"><img src="assets/icons/tabler/microphone.svg" alt="" aria-hidden="true"><span>${_qt('tabQori').replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '')}</span></button>
            <button class="q-tab-btn${_tab==='saqlangan'?' active':''}" data-tab="saqlangan"><img src="assets/icons/tabler/bookmark.svg" alt="" aria-hidden="true"><span>${_qt('tabSaved').replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '')}</span></button>
          </div>
        </div>
        <div class="q-content" id="q-content">${_tabContent()}</div>
      </div>`;
  }

  function _tabContent() {
    if (_tab === 'suralar')   return _suralarHTML();
    if (_tab === 'qori')      return _qoriHTML();
    if (_tab === 'saqlangan') return _saqlanganHTML();
    if (_tab === 'sozlama')   return _sozlamaHTML();
    return _suralarHTML();
  }

  /* ── Tab: Sozlamalar (Quran settings — script, font size, line spacing) ──
     Only options genuinely served by the active text provider (AlQuran
     Cloud) are offered — no "Indo-Pak" option, since that edition isn't
     available there; presenting it would mean either faking the script or
     silently falling back, both dishonest. ── */
  const SCRIPT_STYLES = [
    { id: 'quran-uthmani', label: 'Uthmani' },
    { id: 'quran-simple',  label: 'Simple Arabic' },
  ];
  const LS_SCRIPT   = 'quran_script_style';
  const LS_FONTSIZE = 'quran_font_size';
  const LS_LINESP   = 'quran_line_spacing';

  function _getScript()   { try { return localStorage.getItem(LS_SCRIPT) || 'quran-uthmani'; } catch { return 'quran-uthmani'; } }
  function _setScript(v)  { try { localStorage.setItem(LS_SCRIPT, v); } catch {} }
  function _getFontSize() { try { return parseInt(localStorage.getItem(LS_FONTSIZE), 10) || 28; } catch { return 28; } }
  function _setFontSize(v){ try { localStorage.setItem(LS_FONTSIZE, String(v)); } catch {} }
  function _getLineSp()   { try { return parseFloat(localStorage.getItem(LS_LINESP)) || 1.9; } catch { return 1.9; } }
  function _setLineSp(v)  { try { localStorage.setItem(LS_LINESP, String(v)); } catch {} }

  function _sozlamaHTML() {
    const current = _getScript();
    const fontSize = _getFontSize();
    const lineSp = _getLineSp();
    const scriptCards = SCRIPT_STYLES.map(s => `
      <div class="q-qori-card${s.id === current ? ' active' : ''}" data-script="${s.id}">
        <div class="q-qori-info">
          <div class="q-qori-name">${s.label}</div>
        </div>
        <div class="q-qori-check${s.id === current ? '' : ' q-qori-check--empty'}">${s.id === current ? '✓' : ''}</div>
      </div>`).join('');

    return `
      <div class="q-section-label" style="margin-bottom:8px">${_T("Arabcha matn uslubi","Арабча матн услуби",'Стиль арабского текста','Arabic Script Style')}</div>
      ${scriptCards}
      <div class="q-qori-note">${_T(
        "Indo-Pak uslubi hozirgi manba tomonidan qo'llab-quvvatlanmaydi.",
        "Индо-Пак услуби ҳозирги манба томонидан қўллаб-қувватланмайди.",
        'Стиль Indo-Pak не поддерживается текущим источником текста.',
        'Indo-Pak style is not supported by the current text provider.'
      )}</div>

      <div class="q-section-label" style="margin:20px 0 8px">${_T('Shrift o\'lchami','Шрифт ўлчами','Размер шрифта','Font Size')}</div>
      <div class="q-settings-row">
        <button class="q-settings-btn" id="q-fontsize-dec">A−</button>
        <span class="q-settings-value" id="q-fontsize-value">${fontSize}px</span>
        <button class="q-settings-btn" id="q-fontsize-inc">A+</button>
      </div>

      <div class="q-section-label" style="margin:20px 0 8px">${_T("Qator oralig'i",'Қатор оралиғи','Межстрочный интервал','Line Spacing')}</div>
      <div class="q-settings-row">
        <button class="q-settings-btn" id="q-linesp-dec">−</button>
        <span class="q-settings-value" id="q-linesp-value">${lineSp.toFixed(1)}</span>
        <button class="q-settings-btn" id="q-linesp-inc">+</button>
      </div>`;
  }

  function _bindSozlama(el) {
    el.querySelectorAll('.q-qori-card[data-script]').forEach(card => {
      card.addEventListener('click', () => {
        _setScript(card.dataset.script);
        _clearAyahCache();
        const c = el.querySelector('#q-content');
        if (c) { c.innerHTML = _tabContent(); _bindTabContent(el); }
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });
    const fsVal = el.querySelector('#q-fontsize-value');
    el.querySelector('#q-fontsize-dec')?.addEventListener('click', () => {
      const v = Math.max(18, _getFontSize() - 2); _setFontSize(v); if (fsVal) fsVal.textContent = v + 'px';
    });
    el.querySelector('#q-fontsize-inc')?.addEventListener('click', () => {
      const v = Math.min(44, _getFontSize() + 2); _setFontSize(v); if (fsVal) fsVal.textContent = v + 'px';
    });
    const lsVal = el.querySelector('#q-linesp-value');
    el.querySelector('#q-linesp-dec')?.addEventListener('click', () => {
      const v = Math.max(1.3, +(_getLineSp() - 0.1).toFixed(1)); _setLineSp(v); if (lsVal) lsVal.textContent = v.toFixed(1);
    });
    el.querySelector('#q-linesp-inc')?.addEventListener('click', () => {
      const v = Math.min(3.0, +(_getLineSp() + 0.1).toFixed(1)); _setLineSp(v); if (lsVal) lsVal.textContent = v.toFixed(1);
    });
  }

  function _clearAyahCache() {
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith('quran_') && k.includes('_v7'))
        .forEach(k => localStorage.removeItem(k));
    } catch {}
  }

  /* ── Tab: Suralar ── */
  function _suralarHTML() {
    const lastRead = _getLast() || { num: 1 };
    const bm       = _getBM();

    const continueBanner = lastRead ? (() => {
      const s = SURAHS.find(x => x[0] === lastRead.num);
      return s ? `
        <div class="q-continue-banner" id="quran-continue-btn">
          <span>📖</span>
          <div style="flex:1">
            <div class="q-banner-title">${_qt('continue')}</div>
            <div class="q-banner-sub">${_uz(s)} · ${t('quran_surah', _lang)} ${s[0]}</div>
          </div>
          <span class="q-banner-arrow"><img src="assets/icons/tabler/player-play.svg" alt="" aria-hidden="true"></span>
        </div>` : '';
    })() : '';

    const rows = SURAHS.map((s, i) => {
      const [num,, ar, verses, juz, type] = s;
      if (_filter === 'makka'  && type !== 'M') return '';
      if (_filter === 'madina' && type !== 'D') return '';
      if (_filter === 'juz30'  && juz  !== '30') return '';
      const hasBm = Object.keys(bm).some(k => k.startsWith(num + '_'));
      return `
        <div class="q-sura-row" data-num="${num}">
          <div class="q-sura-num">${num}</div>
          <div class="q-sura-info">
            <div class="q-sura-name">${_uz(s)}</div>
            <div class="q-sura-meta">${verses} ${_qt('verses')} · ${_qt('juz')} ${juz} · ${(type==='M'?_qt('makka'):_qt('madina')).replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '')}</div>
          </div>
          <div class="q-sura-ar">${ar}</div>
          <span class="q-row-chevron"><img src="assets/icons/tabler/chevron-right.svg" alt="" aria-hidden="true"></span>
        </div>
        <div class="q-sura-sep"></div>`;
    }).join('');

    return `
      <div class="q-search-row">
        <div class="q-search-box">
          <span class="q-search-icon"><img src="assets/icons/tabler/search.svg" alt="" aria-hidden="true"></span>
          <input id="quran-search" class="q-search-input" type="text"
                 placeholder="${_qt('searchPh')}" autocomplete="off"/>
          <button id="q-search-clear" class="q-search-clear" style="display:none" aria-label="${_T('Tozalash','Тозалаш','Очистить','Clear')}">×</button>
        </div>
        <button class="q-filter-toggle" type="button" aria-label="Filter"><img src="assets/icons/tabler/adjustments-horizontal.svg" alt="" aria-hidden="true"></button>
      </div>
      <div class="q-filters-row">
        ${[['all',_qt('all')],['makka',_qt('makka').replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '')],['madina',_qt('madina').replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '')],['juz30',`${_qt('juz')} 30`]].map(
          ([k,l]) => `<button class="q-filter-btn${_filter===k?' active':''}" data-filter="${k}">${l}</button>`
        ).join('')}
      </div>
      ${continueBanner}
      <div class="q-list-heading"><strong>${_T("Sura ro‘yxati",'Сура рўйхати','Список сур','Surah list')}</strong><span>${_T('Jami 114 sura','Жами 114 сура','Всего 114 сур','114 surahs total')}</span></div>
      <div id="quran-list">${rows}</div>`;
  }

  /* ── Tab: Qori ── */
  function _qoriHTML() {
    const current = _getReciter();
    const cards = _getReciters().map(r => `
      <div class="q-qori-card${r.id === current.id ? ' active' : ''}" data-reciter="${r.id}">
        <span class="q-qori-flag">${r.flag}</span>
        <div class="q-qori-info">
          <div class="q-qori-name">${r.name}</div>
          <div class="q-qori-style">Murattal · 128kbps</div>
        </div>
        <div class="q-qori-check${r.id === current.id ? '' : ' q-qori-check--empty'}">${r.id === current.id ? '✓' : ''}</div>
      </div>`).join('');
    return `
      <div class="q-section-label" style="margin-bottom:8px">${_qt('chooseRec')}</div>
      ${cards}
      <div class="q-qori-note">${_qt('moreRec')}</div>`;
  }

  function _bindQoriEvents(el) {
    el.querySelectorAll('.q-qori-card').forEach(card => {
      card.addEventListener('click', () => {
        _setReciter(card.dataset.reciter);
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
        const c = el.querySelector('#q-content');
        if (c) { c.innerHTML = _tabContent(); _bindTabContent(el); }
        const badge = el.querySelector('.q-qori-badge');
        if (badge) {
          const r = _getReciter();
          badge.innerHTML = `<span>${r.flag}</span><span>${r.name.split(' ')[0]}</span>`;
        }
      });
    });
  }

  /* ── Tab: Saqlangan ── */
  function _saqlanganHTML() {
    const bm      = _getBM();
    const entries = Object.values(bm);
    if (!entries.length) return `<div class="q-empty">${_qt('noSaved')}</div>`;

    const bysurah = {};
    entries.forEach(b => { bysurah[b.surah] = (bysurah[b.surah] || 0) + 1; });

    return `
      <div class="q-section-label" style="margin-bottom:8px">${_qt('savedLbl')} · ${entries.length} ${_qt('savedV')}</div>
      ${Object.entries(bysurah).map(([sn, cnt]) => {
        const s = SURAHS.find(x => x[0] === parseInt(sn));
        if (!s) return '';
        return `
          <div class="q-bm-card" data-surah="${sn}">
            <div class="q-bm-num">${sn}</div>
            <div class="q-bm-info">
              <div class="q-bm-name">${_uz(s)}</div>
              <div class="q-bm-sub">${cnt} ${_qt('savedV')}</div>
            </div>
            <button class="q-bm-del" data-surah="${sn}" aria-label="${_T('O‘chirish','Ўчириш','Удалить','Delete')}">✕</button>
          </div>`;
      }).join('')}`;
  }

  /* ════════════════════════════════════════════════════════
     EVENT BINDING
  ════════════════════════════════════════════════════════ */
  function _bindMainEvents(el) {
    el.querySelector('#quran-back')?.addEventListener('click', () => {
      _stopAudio();
      window.App.navigate('screen-dashboard');
    });
    el.querySelector('#quran-header-search')?.addEventListener('click', () => {
      if (_tab !== 'suralar') {
        _tab = 'suralar';
        const c = el.querySelector('#q-content');
        if (c) { c.innerHTML = _tabContent(); _bindTabContent(el); }
        el.querySelectorAll('.q-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === 'suralar'));
      }
      requestAnimationFrame(() => el.querySelector('#quran-search')?.focus());
    });
    el.querySelector('#quran-header-settings')?.addEventListener('click', () => {
      _tab = 'sozlama';
      el.querySelectorAll('.q-tab-btn').forEach(b => b.classList.remove('active'));
      const c = el.querySelector('#q-content');
      if (c) { c.innerHTML = _tabContent(); _bindTabContent(el); }
    });

    el.querySelectorAll('.q-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        _tab = btn.dataset.tab;
        el.querySelectorAll('.q-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const c = el.querySelector('#q-content');
        if (c) {
          c.innerHTML = _tabContent();
          _bindTabContent(el);
        }
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });

    _bindTabContent(el);
  }

  function _bindTabContent(el) {
    if (_tab === 'suralar')   _bindSuralar(el);
    if (_tab === 'saqlangan') _bindSaqlangan(el);
    if (_tab === 'qori')      _bindQoriEvents(el);
    if (_tab === 'sozlama')   _bindSozlama(el);
  }

  function _bindSuralar(el) {
    el.querySelector('.q-filter-toggle')?.addEventListener('click', () => {
      const filters = el.querySelector('.q-filters-row');
      if (filters) { filters.hidden = !filters.hidden; el.querySelector('.q-filter-toggle').setAttribute('aria-expanded', String(!filters.hidden)); }
    });

    const inp = el.querySelector('#quran-search');
    const clr = el.querySelector('#q-search-clear');

    inp?.addEventListener('input', e => {
      const q = e.target.value.toLowerCase().trim();
      if (clr) clr.style.display = q ? '' : 'none';
      el.querySelectorAll('.q-sura-row').forEach(row => {
        const name = (row.querySelector('.q-sura-name')?.textContent || '').toLowerCase();
        const arTxt = row.querySelector('.q-sura-ar')?.textContent || '';
        const num   = row.querySelector('.q-sura-num')?.textContent || '';
        const vis   = !q || name.includes(q) || arTxt.includes(q) || num.includes(q);
        row.style.display = vis ? '' : 'none';
        const sep = row.nextElementSibling;
        if (sep?.classList.contains('q-sura-sep')) sep.style.display = vis ? '' : 'none';
      });
    });

    clr?.addEventListener('click', () => {
      if (inp) inp.value = '';
      if (clr) clr.style.display = 'none';
      el.querySelectorAll('.q-sura-row, .q-sura-sep').forEach(r => r.style.display = '');
    });

    el.querySelectorAll('.q-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        _filter = btn.dataset.filter;
        const c = el.querySelector('#q-content');
        if (c) { c.innerHTML = _tabContent(); _bindTabContent(el); }
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });

    el.querySelector('#quran-continue-btn')?.addEventListener('click', () => {
      const lr = _getLast();
      if (!lr) return;
      const idx = SURAHS.findIndex(s => s[0] === lr.num);
      if (idx >= 0) { _surahIdx = idx; _openSurah(el); }
    });

    el.querySelectorAll('.q-sura-row').forEach(row => {
      row.addEventListener('click', e => {
        if (e.target.closest('.q-bm-btn')) return;
        const idx = SURAHS.findIndex(s => s[0] === parseInt(row.dataset.num));
        if (idx >= 0) { _surahIdx = idx; _openSurah(el); }
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
      });
    });

    el.querySelectorAll('.q-bm-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const num   = parseInt(btn.dataset.bm);
        const bm2   = _getBM();
        const hasBm = Object.keys(bm2).some(k => k.startsWith(num + '_'));
        if (hasBm) {
          Object.keys(bm2).forEach(k => { if (k.startsWith(num + '_')) delete bm2[k]; });
          btn.classList.remove('bm-on');
        } else {
          const s = SURAHS.find(x => x[0] === num);
          bm2[`${num}_1`] = { surah: num, ayah: 1, name: _uz(s) };
          btn.classList.add('bm-on');
        }
        _saveBM(bm2);
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
      });
    });
  }

  function _bindSaqlangan(el) {
    el.querySelectorAll('.q-bm-card').forEach(card => {
      card.addEventListener('click', e => {
        if (e.target.closest('.q-bm-del')) return;
        const idx = SURAHS.findIndex(s => s[0] === parseInt(card.dataset.surah));
        if (idx >= 0) { _surahIdx = idx; _tab = 'suralar'; _openSurah(el); }
      });
    });
    el.querySelectorAll('.q-bm-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const sn  = parseInt(btn.dataset.surah);
        const bm2 = _getBM();
        Object.keys(bm2).forEach(k => { if (k.startsWith(sn + '_')) delete bm2[k]; });
        _saveBM(bm2);
        btn.closest('.q-bm-card')?.remove();
      });
    });
  }

  /* ════════════════════════════════════════════════════════
     READER VIEW
  ════════════════════════════════════════════════════════ */
  async function _openSurah(el) {
    const s = SURAHS[_surahIdx];
    if (!s) return;
    const request = ++_readerRequest;
    const language = _lang;
    const isCurrent = () => request === _readerRequest && language === _lang && _view === 'reader' && SURAHS[_surahIdx] === s;
    _view = 'reader';
    _showTafsir = {};
    _saveLast(s[0]);

    el.innerHTML = _buildReaderShell(s);
    _bindReaderShell(el, s);
    _initAudio(el, s[0]);

    const scriptStyle = _getScript();
    const cacheKey = `quran_${s[0]}_${_lang}_${scriptStyle}_v7`;
    const cached   = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const d = JSON.parse(cached);
        if (!Array.isArray(d.arabic) || d.arabic.length !== s[3] || !d.arabic.every(x => typeof x === 'string' && x.length > 0) || !Array.isArray(d.translation) || d.translation.length !== s[3]) throw new Error('Incomplete cached Quran');
        _renderAyahs(el, s, d.arabic, d.translation, d.translit || []);
        return;
      } catch {}
    }

    try {
      const provider = window.QuranProvider;
      if (!provider?.getAyahs) throw new Error('Quran provider unavailable');
      const providerLang = _lang === 'uz_cyr' ? 'uz' : _lang;
      const [ayahs, txData] = await Promise.all([
        provider.getAyahs(s[0], { lang:providerLang, translation:true, withArabic:true, reciter:_getReciter().id }),
        fetch('https://api.alquran.cloud/v1/surah/' + s[0] + '/en.transliteration').then(r => r.json()).catch(() => null),
      ]);
      if (!isCurrent()) return;
      const arabic = ayahs.map(a => a.arabic);
      const rawTransl = ayahs.map(a => a.translation || '');
      const transl = rawTransl;
      const translit = txData?.code === 200 ? txData.data.ayahs.map(a => a.text) : [];
      try { localStorage.setItem(cacheKey, JSON.stringify({arabic, translation:transl, translit})); } catch {}
      _renderAyahs(el, s, arabic, transl, translit);
    } catch {
      if (!isCurrent()) return;
      const body = el.querySelector('#quran-reader-body');
      if (body) body.innerHTML = `
        <div class="quran-loading">❌ ${_qt('loadErr')}
          <button class="quran-retry-btn" id="quran-retry">${_qt('retry')}</button>
        </div>`;
      el.querySelector('#quran-retry')?.addEventListener('click', () => _openSurah(el));
    }
  }

  function _buildReaderShell(s) {
    const [num,, ar, verses, juz, type] = s;
    const nameUz    = _uz(s);
    const typeLabel = type === 'M' ? _qt('makka') : _qt('madina');
    const wave = Array.from({length:12}, (_, i) =>
      `<div class="quran-wave-bar" style="animation-delay:${(i*0.07).toFixed(2)}s"></div>`).join('');

    return `
      <div class="screen-inner q-screen">
        <div class="q-header q-rdr-hdr">
          <div class="q-nav-row">
            <button id="quran-reader-back" class="q-back-btn">← ${nameUz}</button>
            <button id="quran-translit-btn" class="q-translit-toggle${_showTranslit?' active':''}">Tr</button>
          </div>

          <div class="q-sura-title-card">
            <div class="q-sura-title-ar">${ar}</div>
            <div class="q-sura-title-uz">${nameUz}</div>
            <div class="q-sura-badges">
              <span class="q-sura-badge">${verses} ${_qt('verses')}</span>
              <span class="q-sura-badge">${_qt('juz')} ${juz}</span>
              <span class="q-sura-badge">${typeLabel}</span>
              <span class="q-sura-badge">${_surahIdx+1}/114</span>
            </div>
          </div>

          <div class="q-audio-card">
            <div class="q-audio-info">
              <div class="q-audio-avatar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/></svg></div>
              <div class="q-audio-meta">
                <div class="q-audio-name">${_getReciter().name}</div>
                <div class="q-audio-quality">Murattal · 128kbps</div>
              </div>
              <div class="quran-waveform" id="quran-waveform">${wave}</div>
            </div>
            <div class="q-audio-progress" id="quran-progress-track">
              ${Array.from({length:65},(_,i)=>`<span class="q-premium-bar" style="--h:${5+35*Math.abs(Math.sin(i*1.7)*Math.cos(i*.13))}px;--delay:${-(i%11)*.09}s"></span>`).join('')}
            </div>
            <div class="q-audio-time-row">
              <span id="quran-time-curr">0:00</span>
              <span id="quran-time-dur">--:--</span>
            </div>
            <div class="q-audio-btns">
              <button class="q-audio-btn" id="quran-prev-btn" aria-label="${_T('Oldingi sura','Олдинги сура','Предыдущая сура','Previous surah')}" ${_surahIdx===0?'disabled':''}>${_goldIcon('prev')}</button>
              <button class="q-audio-play" id="quran-play-btn" aria-label="${_T('Ijro etish / to‘xtatish','Ижро этиш / тўхтатиш','Воспроизвести / пауза','Play / pause')}">
                <span id="quran-play-icon">${_goldIcon('play')}</span>
              </button>
              <button class="q-audio-btn" id="quran-next-btn" aria-label="${_T('Keyingi sura','Кейинги сура','Следующая сура','Next surah')}" ${_surahIdx===SURAHS.length-1?'disabled':''}>${_goldIcon('next')}</button>
              <button class="q-audio-btn q-audio-repeat" id="quran-repeat-btn" aria-label="${_modeLabel()}" title="${_modeLabel()}">${_modeIcon()}</button>
            </div>
          </div>
        </div>

        <div class="quran-reader-body" id="quran-reader-body">
          <div class="quran-loading"><span class="quran-spinner"></span> ${_qt('loading')}</div>
        </div>
      </div>`;
  }

  function _bindReaderShell(el, s) {
    el.querySelector('#quran-reader-back')?.addEventListener('click', () => {
      _stopAudio();
      _view = 'list';
      el.innerHTML = _buildMainHTML();
      _bindMainEvents(el);
    });

    el.querySelector('#quran-play-btn')?.addEventListener('click', () => _togglePlay(el));

    el.querySelector('#quran-seek-back')?.addEventListener('click', () => {
      if (_audio) _audio.currentTime = Math.max(0, _audio.currentTime - 15);
    });
    el.querySelector('#quran-seek-fwd')?.addEventListener('click', () => {
      if (_audio?.duration) _audio.currentTime = Math.min(_audio.duration, _audio.currentTime + 15);
    });
    el.querySelector('#quran-prev-btn')?.addEventListener('click', () => {
      if (_surahIdx > 0) { _stopAudio(); _surahIdx--; _openSurah(el); }
    });
    el.querySelector('#quran-next-btn')?.addEventListener('click', () => {
      if (_surahIdx < SURAHS.length-1) { _stopAudio(); _surahIdx++; _openSurah(el); }
    });
    el.querySelector('#quran-repeat-btn')?.addEventListener('click', () => {
      if (!_audio) return;
      _playMode=['once','repeat','next'][(['once','repeat','next'].indexOf(_playMode)+1)%3];
      try { localStorage.setItem('quran_play_mode',_playMode); } catch {}
      const btn=el.querySelector('#quran-repeat-btn');
      btn.innerHTML=_modeIcon(); btn.title=_modeLabel(); btn.setAttribute('aria-label',_modeLabel());
    });
    el.querySelector('#quran-translit-btn')?.addEventListener('click', () => {
      _showTranslit = !_showTranslit;
      localStorage.setItem(LS_TRANSLIT, _showTranslit);
      el.querySelectorAll('.quran-ayah-translit').forEach(d => {
        d.style.display = _showTranslit ? '' : 'none';
      });
      el.querySelector('#quran-translit-btn')?.classList.toggle('active', _showTranslit);
    });
    el.querySelector('#quran-progress-track')?.addEventListener('click', e => {
      if (!_audio?.duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      _audio.currentTime = Math.max(0, Math.min(1, (e.clientX-rect.left)/rect.width)) * _audio.duration;
    });
  }

  /* ════════════════════════════════════════════════════════
     RENDER AYAHS
  ════════════════════════════════════════════════════════ */
  function _renderAyahs(el, s, arabic, translation, translit) {
    const [num] = s;
    const body  = el.querySelector('#quran-reader-body');
    if (!body) return;
    const bm = _getBM();
    const arStyle = `font-size:${_getFontSize()}px;line-height:${_getLineSp()}`;

    const basmala = (num !== 9 && num !== 1)
      ? '<div class="quran-basmala">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' : '';

    const ayahsHTML = arabic.map((arText, i) => {
      const n     = i + 1;
      const bmKey = `${num}_${n}`;
      const isBm  = !!bm[bmKey];
      return `
        <div class="quran-ayah-block" id="ayah-${n}">
          <div class="quran-ayah-header">
            <div class="quran-ayah-num-badge">${num}:${n}</div>
            <div class="quran-ayah-actions">
              <button class="quran-ayah-icon-btn" data-action="listen" data-n="${n}" aria-label="Play ayah ${n}">&#9654;</button>
              <button class="quran-ayah-icon-btn${isBm?' bm-on':''}"
                      data-action="bm" data-n="${n}" data-sn="${num}" aria-label="${_T('Xatcho‘p','Хатчўп','Закладка','Bookmark')} ${n}">
                ${isBm?'🔖':'🏷️'}
              </button>
              <button class="quran-ayah-icon-btn" data-action="share"  data-n="${n}" data-sn="${num}" aria-label="${_T('Ulashish','Улашиш','Поделиться','Share')} ${n}">📤</button>
            </div>
          </div>
          <div class="quran-ayah-ar" style="${arStyle}">${_esc(arText)}</div>
          ${translit[i] ? `
            <div class="quran-ayah-translit"${(_showTranslit || _lang === 'uz') ? '' : ' style="display:none"'}>
              ${_esc(translit[i])}
            </div>` : ''}
          ${translation[i] ? `<div class="quran-ayah-tr">${_esc(translation[i])}</div>` : ''}
          <div class="quran-tafsir-wrap" id="tafsir-${n}" style="display:none">
            <div class="quran-tafsir-loading">
              <span class="quran-spinner" style="width:14px;height:14px;border-width:2px"></span>
              ${_qt('tafsirLoad')}
            </div>
          </div>
        </div>`;
    }).join('');

    const source = window.QuranProvider?.getSourceMeta(_lang === 'uz_cyr' ? 'uz' : _lang);
    const attribution = source ? `<div class="quran-source-note">${_esc(source.translator || source.edition || 'quran-uthmani')} · Al-Quran Cloud</div>` : '';
    body.innerHTML = `${attribution}${basmala}<div class="quran-ayahs-list">${ayahsHTML}</div>`;
    if (_playing) _markAyah(el,_activeAyah);

    body.querySelectorAll('[data-action="listen"]').forEach(btn => btn.addEventListener("click",()=>{ _initAudio(el,num,Number(btn.dataset.n)); _togglePlay(el); }));
    body.querySelectorAll('[data-action="bm"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const n = parseInt(btn.dataset.n), sn = parseInt(btn.dataset.sn);
        const key = `${sn}_${n}`, bm2 = _getBM();
        if (bm2[key]) {
          delete bm2[key]; btn.textContent='🏷️'; btn.classList.remove('bm-on');
        } else {
          bm2[key] = { surah:sn, ayah:n, name:_uz(s) };
          btn.textContent='🔖'; btn.classList.add('bm-on');
        }
        _saveBM(bm2);
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
      });
    });

    body.querySelectorAll('[data-action="tafsir"]').forEach(btn => {
      btn.addEventListener('click', () => _toggleTafsir(body, s[0], parseInt(btn.dataset.n)));
    });

    body.querySelectorAll('[data-action="share"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const n = parseInt(btn.dataset.n), i = n-1;
        const txt = `${_uz(s)} (${num}:${n})\n${arabic[i]}${translation[i]?'\n\n'+translation[i]:''}`;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(txt).then(() => {
            window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
            const orig = btn.textContent;
            btn.textContent = '✅';
            setTimeout(() => { btn.textContent = orig; }, 1400);
          });
        }
      });
    });
  }

  /* ════════════════════════════════════════════════════════
     TAFSIR
  ════════════════════════════════════════════════════════ */
  async function _toggleTafsir() {}

  /* ════════════════════════════════════════════════════════
     AUDIO
  ════════════════════════════════════════════════════════ */
  let _activeAyah = 0;
  let _playMode = 'once';
  try { const m=localStorage.getItem('quran_play_mode'); if(['once','repeat','next'].includes(m)) _playMode=m; } catch {}
  function _goldIcon(kind) {
    const paths={prev:'<path d="M5 5v14M19 5 8 12l11 7z"/>',next:'<path d="M19 5v14M5 5l11 7-11 7z"/>',play:'<path d="m9 5 11 7-11 7z"/>',pause:'<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',repeat:'<path d="M3 10V7a3 3 0 0 1 3-3h14m-4-3 4 3-4 3M21 14v3a3 3 0 0 1-3 3H4m4-3-4 3 4 3M12 10v5"/>',once:'<rect x="6" y="6" width="12" height="12" rx="2"/>',sequence:'<path d="M3 6h12M3 12h12M3 18h8m6-4 4 4-4 4"/>'};
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[kind]||paths.play}</svg>`;
  }
  function _modeIcon() { return _goldIcon({once:'once',repeat:'repeat',next:'sequence'}[_playMode]); }
  function _modeLabel() {
    const labels={uz:['Bir marta','Takrorlash','Ketma-ket'],ru:['Один раз','Повтор','По порядку'],en:['Play once','Repeat surah','Play next']};
    return (labels[_lang]||labels.en)[['once','repeat','next'].indexOf(_playMode)];
  }
  function _finishSurah(el,audio) {
    if(_audio!==audio)return;
    _playing=false; _markAyah(el,0); _setPlayIcon(el,'play'); _setWave(el,false);
    if(_playMode==='repeat' || (_playMode==='next' && _surahIdx<SURAHS.length-1)) {
      if(_playMode==='next') _surahIdx++;
      _openSurah(el);
      const next=_audio;
      if(next) next.play().catch(()=>_setPlayIcon(el,'play'));
    }
  }
  function _markAyah(el, n) {
    el.querySelectorAll('.quran-ayah-playing').forEach(x => x.classList.remove('quran-ayah-playing'));
    const row = el.querySelector('#ayah-'+n);
    if (row) {
      row.classList.add('quran-ayah-playing');
      const body = el.querySelector('#quran-reader-body');
      if (body) {
        const r=row.getBoundingClientRect(), b=body.getBoundingClientRect();
        if(r.top<b.top || r.bottom>b.bottom) body.scrollTo({top:body.scrollTop+r.top-b.top-8,behavior:'smooth'});
      }
    }
  }
  function _initAudio(el, surahNum, selectedAyah = 0) {
    if (_audio) { _audio.pause(); _audio.removeAttribute('src'); _audio.load(); _audio.remove(); }
    _audio = document.createElement('audio');
    _audio.setAttribute('playsinline','');
    _audio.hidden = true;
    document.body.appendChild(_audio);
    _playing = false;
    _audio.preload = 'none';
    const reciter = _getReciter();
    const surah = SURAHS.find(x=>x[0]===surahNum);
    const count = surah[3];
    const offset = SURAHS.filter(x=>x[0]<surahNum).reduce((a,x)=>a+x[3],0);
    const audio = _audio;
    _activeAyah = selectedAyah || 1;
    const ayahUrl = n => `https://cdn.islamic.network/quran/audio/128/${reciter.edition || "ar.alafasy"}/${offset+n}.mp3`;
    const session = navigator.mediaSession;
    const state = value => { if(session && _audio===audio) try { session.playbackState=value; } catch {} };
    const metadata = () => { if(session && typeof MediaMetadata !== 'undefined') try { session.metadata=new MediaMetadata({title:surah[1] + (selectedAyah ? ' · '+selectedAyah : ''),artist:reciter.name || 'Quran',album:'Islam Time World'}); } catch {} };
    const play = () => { if(_audio===audio) { metadata(); audio.play().catch(()=>state('paused')); } };
    const move = delta => { if(_audio!==audio)return; const i=_surahIdx+delta; if(i<0||i>=SURAHS.length)return; _surahIdx=i; _openSurah(el); _audio?.play().catch(()=>{}); };
    if(session) { for(const [action,handler] of Object.entries({play,pause:()=>audio.pause(),stop:()=>_stopAudio(),previoustrack:()=>move(-1),nexttrack:()=>move(1),seekto:e=>{if(Number.isFinite(e.seekTime)&&Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,Math.max(0,e.seekTime));}})) try { session.setActionHandler(action,handler); } catch {} }
    audio.addEventListener('playing',()=>{metadata();state('playing');});
    audio.addEventListener('pause',()=>state('paused'));
    audio.addEventListener('ended',()=>state('paused'));
    audio.addEventListener('timeupdate',()=>{if(session && _audio===audio && Number.isFinite(audio.duration)&&audio.duration>0)try{session.setPositionState({duration:audio.duration,position:Math.min(audio.duration,audio.currentTime),playbackRate:audio.playbackRate});}catch{}});
    const synced = !!selectedAyah || reciter.id === 'mishary';
    audio.src = synced ? ayahUrl(_activeAyah) : _reciterAudioUrl(surahNum);
    audio.addEventListener('playing',()=>{if(_audio===audio && synced)_markAyah(el,_activeAyah);});
    audio.addEventListener('ended',()=>{
      if(_audio!==audio || !synced)return;
      if(selectedAyah) { _playing=false; _setPlayIcon(el,"play"); _setWave(el,false); return; }
      if(_activeAyah<count) {
        _activeAyah=_activeAyah<count?_activeAyah+1:1;
        audio.src=ayahUrl(_activeAyah);
        audio.play().catch(()=>_setPlayIcon(el,'play'));
      } else _finishSurah(el,audio);
    });

    _audio.addEventListener('playing',        () => { _playing=true;  _setPlayIcon(el,'pause'); _setWave(el,true); });
    _audio.addEventListener('pause',          () => { _playing=false; _setPlayIcon(el,'play');  _setWave(el,false); });
    _audio.addEventListener('waiting',        () => _setPlayIcon(el,'load'));
    _audio.addEventListener('canplay',        () => { if (!_playing) _setPlayIcon(el,'play'); });
    _audio.addEventListener('timeupdate',     () => _updateProgress(el));
    _audio.addEventListener('loadedmetadata', () => _updateDuration(el));
    _audio.addEventListener('ended', () => {
      if (_audio===audio && !synced) _finishSurah(el,audio);
    });
    _audio.addEventListener('error', () => { _playing=false; _setPlayIcon(el,'play'); _setWave(el,false); });
  }

  function _togglePlay(el) {
    if (!_audio) return;
    if (_playing) { _audio.pause(); }
    else { _setPlayIcon(el,'load'); _audio.play().catch(() => _setPlayIcon(el,'play')); }
  }

  function _stopAudio() {
    if (_audio) { _audio.pause(); _audio.removeAttribute('src'); _audio.load(); _audio.remove(); _audio=null; }
    if(navigator.mediaSession) { try { navigator.mediaSession.playbackState='none'; navigator.mediaSession.metadata=null; } catch {} }
    _playing = false;
  }

  function _setPlayIcon(el, state) {
    const icon = el.querySelector('#quran-play-icon');
    const btn  = el.querySelector('#quran-play-btn');
    if (!icon) return;
    if (state==='play')  { icon.innerHTML=_goldIcon('play'); btn?.classList.remove('loading'); }
    if (state==='pause') { icon.innerHTML=_goldIcon('pause'); btn?.classList.remove('loading'); }
    if (state==='load')  { icon.textContent='···'; btn?.classList.add('loading'); }
  }

  function _updateProgress(el) {
    if (!_audio) return;
    const bars = el.querySelectorAll('.q-premium-bar');
    const curr = el.querySelector('#quran-time-curr');
    bars.forEach((bar,i)=>bar.classList.toggle('played',Number.isFinite(_audio.duration) && (i+.5)/bars.length <= _audio.currentTime/_audio.duration));
    if (curr) curr.textContent = _fmt(_audio.currentTime);
  }

  function _updateDuration(el) {
    const dur = el.querySelector('#quran-time-dur');
    if (dur && _audio?.duration && !isNaN(_audio.duration))
      dur.textContent = _fmt(_audio.duration);
  }

  function _setWave(el, active) {
    el.querySelector('#quran-waveform')?.classList.toggle('playing', active);
    el.querySelector('#quran-progress-track')?.classList.toggle('playing',active);
  }

  function _fmt(s) {
    if (!s || isNaN(s)) return '0:00';
    return `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  }

  /* ── Uzbek Cyrillic → Latin converter (for uz.sodik API output) ── */
  function _cyrToLat(text) {
    if (!text || typeof text !== 'string') return text;
    if (!/[Ѐ-ӿ]/.test(text)) return text; // no Cyrillic → pass through
    const MAP = [
      // Uzbek-specific Cyrillic letters first (before general ones)
      ["Ғ","G'"],["ғ","g'"],
      ["Қ","Q"], ["қ","q"],
      ["Ҳ","H"], ["ҳ","h"],
      ["Ў","O'"],["ў","o'"],
      ["Ҷ","J"], ["ҷ","j"],
      // Digraphs
      ["Шч","Shch"],["шч","shch"],
      ["Нг","Ng"],  ["нг","ng"],
      ["Ш","Sh"],   ["ш","sh"],
      ["Ч","Ch"],   ["ч","ch"],
      ["Щ","Sh"],   ["щ","sh"],
      ["Ю","Yu"],   ["ю","yu"],
      ["Я","Ya"],   ["я","ya"],
      ["Ё","Yo"],   ["ё","yo"],
      ["Ж","J"],    ["ж","j"],
      ["Ц","Ts"],   ["ц","ts"],
      // Standard single chars
      ["А","A"],["а","a"],
      ["Б","B"],["б","b"],
      ["В","V"],["в","v"],
      ["Г","G"],["г","g"],
      ["Д","D"],["д","d"],
      ["Е","E"],["е","e"],
      ["З","Z"],["з","z"],
      ["И","I"],["и","i"],
      ["Й","Y"],["й","y"],
      ["К","K"],["к","k"],
      ["Л","L"],["л","l"],
      ["М","M"],["м","m"],
      ["Н","N"],["н","n"],
      ["О","O"],["о","o"],
      ["П","P"],["п","p"],
      ["Р","R"],["р","r"],
      ["С","S"],["с","s"],
      ["Т","T"],["т","t"],
      ["У","U"],["у","u"],
      ["Ф","F"],["ф","f"],
      ["Х","X"],["х","x"],
      ["Ы","I"],["ы","i"],
      ["Э","E"],["э","e"],
      ["Ъ","'"], ["ъ","'"],
      ["Ь",""],  ["ь",""],
    ];
    let r = text;
    for (const [from, to] of MAP) r = r.split(from).join(to);
    // clean up double-apostrophe from ўъ → o'' → o'
    r = r.replace(/o''/g, "o'").replace(/O''/g, "O'").replace(/g''/g, "g'").replace(/G''/g, "G'");
    return r;
  }

  function _esc(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  return { render, load, cyrToLat: _cyrToLat };
})();
