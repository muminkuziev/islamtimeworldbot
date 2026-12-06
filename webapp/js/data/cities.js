/* Bundled city list for choosing a location without GPS.
 * Row: en | ru | uz (Latin) | ar | alternative spellings (comma separated) | lat | lon | IANA tz | country.
 * Coordinates are city-centre values rounded to 2 decimals (about 1 km).
 * Order matters: earlier rows rank higher in search ties (rough prominence). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CityData = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const ROWS = [
    /* Uzbekistan */
    'Tashkent|Ташкент|Toshkent|طشقند|Taşkent,Тошкент|41.31|69.28|Asia/Tashkent|UZ',
    'Samarkand|Самарканд|Samarqand|سمرقند|Самарқанд|39.65|66.96|Asia/Samarkand|UZ',
    'Bukhara|Бухара|Buxoro|بخارى|Buhara,Бухоро|39.77|64.42|Asia/Samarkand|UZ',
    'Andijan|Андижан|Andijon|أنديجان|Андижон|40.78|72.34|Asia/Tashkent|UZ',
    'Namangan|Наманган|Namangan|نمنغان||40.99|71.67|Asia/Tashkent|UZ',
    'Fergana|Фергана|Farg\'ona|فرغانة|Ferghana,Фарғона|40.38|71.79|Asia/Tashkent|UZ',
    'Nukus|Нукус|Nukus|نوكوس||42.46|59.61|Asia/Tashkent|UZ',
    'Karshi|Карши|Qarshi||Қарши|38.86|65.79|Asia/Samarkand|UZ',
    'Termez|Термез|Termiz|ترمذ|Термиз|37.22|67.28|Asia/Samarkand|UZ',
    'Urgench|Ургенч|Urganch||Урганч|41.55|60.63|Asia/Samarkand|UZ',
    'Khiva|Хива|Xiva||Хива|41.38|60.36|Asia/Samarkand|UZ',
    'Navoi|Навои|Navoiy||Навоий|40.10|65.37|Asia/Samarkand|UZ',
    'Jizzakh|Джизак|Jizzax||Жиззах|40.12|67.84|Asia/Samarkand|UZ',
    'Gulistan|Гулистан|Guliston||Гулистон|40.49|68.78|Asia/Tashkent|UZ',
    'Kokand|Коканд|Qo\'qon||Қўқон|40.53|70.94|Asia/Tashkent|UZ',
    'Margilan|Маргилан|Marg\'ilon||Марғилон|40.47|71.72|Asia/Tashkent|UZ',
    'Chirchiq|Чирчик|Chirchiq||Чирчиқ|41.47|69.58|Asia/Tashkent|UZ',
    'Olmaliq|Алмалык|Olmaliq||Almalyk,Олмалиқ|40.85|69.60|Asia/Tashkent|UZ',
    /* Kazakhstan */
    'Almaty|Алматы|Almati|ألماتي|Alma-Ata,Алма-Ата|43.24|76.89|Asia/Almaty|KZ',
    'Astana|Астана|Ostona|أستانا|Nur-Sultan,Нур-Султан|51.17|71.43|Asia/Almaty|KZ',
    'Shymkent|Шымкент|Shimkent||Чимкент|42.32|69.59|Asia/Almaty|KZ',
    'Karaganda|Караганда|Qaraganda||Қарағанды|49.80|73.10|Asia/Almaty|KZ',
    'Aktobe|Актобе|Oqtobe||Актюбинск|50.28|57.21|Asia/Aqtobe|KZ',
    'Atyrau|Атырау|Atirau||Гурьев|47.11|51.92|Asia/Atyrau|KZ',
    'Aktau|Актау|Aktau||Ақтау|43.65|51.15|Asia/Aqtau|KZ',
    'Turkistan|Туркестан|Turkiston||Түркістан|43.30|68.25|Asia/Almaty|KZ',
    /* Kyrgyzstan, Tajikistan, Turkmenistan */
    'Bishkek|Бишкек|Bishkek|بشكك||42.87|74.59|Asia/Bishkek|KG',
    'Osh|Ош|Osh||Ош|40.53|72.80|Asia/Bishkek|KG',
    'Dushanbe|Душанбе|Dushanbe|دوشنبه||38.56|68.78|Asia/Dushanbe|TJ',
    'Khujand|Худжанд|Xo\'jand||Хуҷанд|40.28|69.62|Asia/Dushanbe|TJ',
    'Ashgabat|Ашхабад|Ashxobod|عشق آباد|Ashkhabad,Aşgabat|37.96|58.33|Asia/Ashgabat|TM',
    /* Caucasus */
    'Baku|Баку|Boku|باكو|Bakı|40.41|49.87|Asia/Baku|AZ',
    'Ganja|Гянджа|Gandja||Gəncə|40.68|46.36|Asia/Baku|AZ',
    'Tbilisi|Тбилиси|Tbilisi|تبليسي||41.72|44.79|Asia/Tbilisi|GE',
    'Yerevan|Ереван|Yerevan|يريفان||40.18|44.51|Asia/Yerevan|AM',
    /* Russia */
    'Moscow|Москва|Moskva|موسكو|Moskau|55.76|37.62|Europe/Moscow|RU',
    'Saint Petersburg|Санкт-Петербург|Sankt-Peterburg||Peterburg,Петербург,Питер|59.93|30.34|Europe/Moscow|RU',
    'Kazan|Казань|Qozon|قازان||55.79|49.12|Europe/Moscow|RU',
    'Grozny|Грозный|Grozniy|غروزني|Groznyy|43.32|45.69|Europe/Moscow|RU',
    'Makhachkala|Махачкала|Mahachqala|محج قلعة|Machatschkala|42.98|47.50|Europe/Moscow|RU',
    'Ufa|Уфа|Ufa||Уфа|54.74|55.97|Asia/Yekaterinburg|RU',
    'Nizhny Novgorod|Нижний Новгород|Nijniy Novgorod||Нижний|56.33|44.00|Europe/Moscow|RU',
    'Novosibirsk|Новосибирск|Novosibirsk||Новосибирск|55.03|82.92|Asia/Novosibirsk|RU',
    'Yekaterinburg|Екатеринбург|Yekaterinburg||Ekaterinburg|56.84|60.61|Asia/Yekaterinburg|RU',
    'Samara|Самара|Samara||Самара|53.20|50.15|Europe/Samara|RU',
    'Chelyabinsk|Челябинск|Chelyabinsk||Челябинск|55.16|61.40|Asia/Yekaterinburg|RU',
    'Omsk|Омск|Omsk||Омск|54.99|73.37|Asia/Omsk|RU',
    'Krasnodar|Краснодар|Krasnodar||Краснодар|45.04|38.98|Europe/Moscow|RU',
    'Rostov-on-Don|Ростов-на-Дону|Rostov-na-Donu||Ростов|47.24|39.71|Europe/Moscow|RU',
    'Volgograd|Волгоград|Volgograd||Волгоград|48.71|44.51|Europe/Volgograd|RU',
    'Perm|Пермь|Perm||Пермь|58.01|56.25|Asia/Yekaterinburg|RU',
    'Krasnoyarsk|Красноярск|Krasnoyarsk||Красноярск|56.01|92.85|Asia/Krasnoyarsk|RU',
    'Vladivostok|Владивосток|Vladivostok||Владивосток|43.12|131.89|Asia/Vladivostok|RU',
    'Nalchik|Нальчик|Nalchik||Нальчик|43.49|43.61|Europe/Moscow|RU',
    'Nazran|Назрань|Nazran||Назрань|43.23|44.77|Europe/Moscow|RU',
    'Magas|Магас|Magas||Магас|43.17|44.82|Europe/Moscow|RU',
    'Cherkessk|Черкесск|Cherkessk||Черкесск|44.22|42.06|Europe/Moscow|RU',
    'Stavropol|Ставрополь|Stavropol||Ставрополь|45.04|41.97|Europe/Moscow|RU',
    'Derbent|Дербент|Derbent||Дербент|42.06|48.29|Europe/Moscow|RU',
    'Khasavyurt|Хасавюрт|Xasavyurt||Хасавюрт|43.25|46.59|Europe/Moscow|RU',
    'Buynaksk|Буйнакск|Buynaksk||Буйнакск|42.82|47.12|Europe/Moscow|RU',
    'Astrakhan|Астрахань|Astraxan||Астрахань|46.35|48.04|Europe/Astrakhan|RU',
    'Tyumen|Тюмень|Tyumen||Тюмень|57.15|65.53|Asia/Yekaterinburg|RU',
    'Naberezhnye Chelny|Набережные Челны|Naberejnye Chelny||Челны|55.74|52.41|Europe/Moscow|RU',
    'Voronezh|Воронеж|Voronej||Воронеж|51.67|39.18|Europe/Moscow|RU',
    'Saratov|Саратов|Saratov||Саратов|51.53|46.03|Europe/Saratov|RU',
    'Kaliningrad|Калининград|Kaliningrad||Калининград|54.71|20.51|Europe/Kaliningrad|RU',
    'Irkutsk|Иркутск|Irkutsk||Иркутск|52.29|104.28|Asia/Irkutsk|RU',
    'Khabarovsk|Хабаровск|Xabarovsk||Хабаровск|48.48|135.08|Asia/Vladivostok|RU',
    /* Ukraine, Belarus, Moldova */
    'Kyiv|Киев|Kiyev||Kiev,Київ|50.45|30.52|Europe/Kyiv|UA',
    'Minsk|Минск|Minsk||Мінск|53.90|27.57|Europe/Minsk|BY',
    'Chisinau|Кишинёв|Kishinev||Chișinău,Кишинев|47.01|28.86|Europe/Chisinau|MD',
    /* Poland */
    'Warsaw|Варшава|Varshava|وارسو|Warszawa|52.23|21.01|Europe/Warsaw|PL',
    'Krakow|Краков|Krakov||Kraków|50.06|19.94|Europe/Warsaw|PL',
    'Gdansk|Гданьск|Gdansk||Gdańsk|54.35|18.65|Europe/Warsaw|PL',
    'Wroclaw|Вроцлав|Vrotslav||Wrocław|51.11|17.04|Europe/Warsaw|PL',
    'Poznan|Познань|Poznan||Poznań|52.41|16.93|Europe/Warsaw|PL',
    'Lodz|Лодзь|Lodz||Łódź|51.76|19.46|Europe/Warsaw|PL',
    'Bialystok|Белосток|Bialistok||Białystok|53.13|23.16|Europe/Warsaw|PL',
    'Lublin|Люблин|Lyublin||Lublin|51.25|22.57|Europe/Warsaw|PL',
    'Szczecin|Щецин|Shchetsin||Szczecin|53.43|14.55|Europe/Warsaw|PL',
    'Katowice|Катовице|Katovitse||Katowice|50.26|19.02|Europe/Warsaw|PL',
    /* Turkey */
    'Istanbul|Стамбул|Istanbul|إسطنبول|İstanbul,Constantinople|41.01|28.98|Europe/Istanbul|TR',
    'Ankara|Анкара|Anqara|أنقرة|Angora|39.93|32.86|Europe/Istanbul|TR',
    'Izmir|Измир|Izmir|إزمير|İzmir|38.42|27.14|Europe/Istanbul|TR',
    'Bursa|Бурса|Bursa|بورصة||40.19|29.06|Europe/Istanbul|TR',
    'Konya|Конья|Konya|قونية||37.87|32.48|Europe/Istanbul|TR',
    'Antalya|Анталья|Antalya||Antalia|36.90|30.70|Europe/Istanbul|TR',
    'Adana|Адана|Adana||Adana|37.00|35.32|Europe/Istanbul|TR',
    'Gaziantep|Газиантеп|Gaziantep||Antep|37.07|37.38|Europe/Istanbul|TR',
    'Kayseri|Кайсери|Kayseri||Kayseri|38.73|35.49|Europe/Istanbul|TR',
    'Trabzon|Трабзон|Trabzon||Trabzon|41.00|39.72|Europe/Istanbul|TR',
    'Erzurum|Эрзурум|Erzurum||Erzurum|39.90|41.27|Europe/Istanbul|TR',
    'Diyarbakir|Диярбакыр|Diyarbakir||Diyarbakır|37.91|40.24|Europe/Istanbul|TR',
    'Sanliurfa|Шанлыурфа|Shanliurfa||Şanlıurfa,Urfa|37.16|38.79|Europe/Istanbul|TR',
    'Samsun|Самсун|Samsun||Samsun|41.29|36.33|Europe/Istanbul|TR',
    /* Arabian Peninsula */
    'Makkah|Мекка|Makka|مكة المكرمة|Mecca,Makkah al-Mukarramah,Mekke|21.42|39.83|Asia/Riyadh|SA',
    'Madinah|Медина|Madina|المدينة المنورة|Medina,Medine,Al Madinah|24.47|39.61|Asia/Riyadh|SA',
    'Riyadh|Эр-Рияд|Ar-Riyod|الرياض|Рияд,Ar Riyad|24.71|46.68|Asia/Riyadh|SA',
    'Jeddah|Джидда|Jidda|جدة|Jiddah,Jedda|21.54|39.17|Asia/Riyadh|SA',
    'Dammam|Даммам|Dammam|الدمام||26.43|50.10|Asia/Riyadh|SA',
    'Taif|Эт-Таиф|Toif|الطائف|At Taif|21.27|40.42|Asia/Riyadh|SA',
    'Tabuk|Табук|Tabuk|تبوك||28.38|36.57|Asia/Riyadh|SA',
    'Dubai|Дубай|Dubay|دبي||25.20|55.27|Asia/Dubai|AE',
    'Abu Dhabi|Абу-Даби|Abu-Dabi|أبوظبي||24.45|54.38|Asia/Dubai|AE',
    'Sharjah|Шарджа|Sharja|الشارقة||25.35|55.40|Asia/Dubai|AE',
    'Doha|Доха|Doha|الدوحة||25.29|51.53|Asia/Qatar|QA',
    'Kuwait City|Эль-Кувейт|Quvayt|مدينة الكويت|Kuwait|29.38|47.99|Asia/Kuwait|KW',
    'Manama|Манама|Manama|المنامة||26.23|50.59|Asia/Bahrain|BH',
    'Muscat|Маскат|Maskat|مسقط||23.59|58.41|Asia/Muscat|OM',
    'Sanaa|Сана|Sano|صنعاء|Sana\'a|15.37|44.19|Asia/Aden|YE',
    /* Levant, Iraq */
    'Baghdad|Багдад|Bag\'dod|بغداد||33.31|44.37|Asia/Baghdad|IQ',
    'Basra|Басра|Basra|البصرة||30.51|47.78|Asia/Baghdad|IQ',
    'Mosul|Мосул|Mosul|الموصل||36.34|43.13|Asia/Baghdad|IQ',
    'Erbil|Эрбиль|Erbil|أربيل|Arbil|36.19|44.01|Asia/Baghdad|IQ',
    'Damascus|Дамаск|Damashq|دمشق||33.51|36.29|Asia/Damascus|SY',
    'Aleppo|Алеппо|Halab|حلب||36.20|37.16|Asia/Damascus|SY',
    'Beirut|Бейрут|Bayrut|بيروت||33.89|35.50|Asia/Beirut|LB',
    'Amman|Амман|Amman|عمّان|Amman|31.95|35.93|Asia/Amman|JO',
    'Jerusalem|Иерусалим|Quddus|القدس|Al-Quds,Yerushalayim|31.77|35.21|Asia/Jerusalem|PS',
    'Gaza|Газа|G\'azo|غزة||31.50|34.47|Asia/Gaza|PS',
    /* Iran, Afghanistan */
    'Tehran|Тегеран|Tehron|طهران|Teheran|35.69|51.39|Asia/Tehran|IR',
    'Mashhad|Мешхед|Mashhad|مشهد||36.30|59.60|Asia/Tehran|IR',
    'Isfahan|Исфахан|Isfahon|أصفهان|Esfahan|32.65|51.67|Asia/Tehran|IR',
    'Shiraz|Шираз|Shiroz|شيراز||29.59|52.58|Asia/Tehran|IR',
    'Tabriz|Тебриз|Tabriz|تبريز||38.08|46.29|Asia/Tehran|IR',
    'Qom|Кум|Qum|قم||34.64|50.88|Asia/Tehran|IR',
    'Karaj|Карадж|Karaj|كرج||35.84|50.94|Asia/Tehran|IR',
    'Kabul|Кабул|Qobul|كابل||34.53|69.17|Asia/Kabul|AF',
    'Kandahar|Кандагар|Qandahor|قندهار||31.61|65.71|Asia/Kabul|AF',
    'Herat|Герат|Hirot|هرات||34.34|62.20|Asia/Kabul|AF',
    'Mazar-i-Sharif|Мазари-Шариф|Mozori Sharif|مزار شريف|Mazar|36.71|67.11|Asia/Kabul|AF',
    /* South Asia */
    'Karachi|Карачи|Karachi|كراتشي||24.86|67.01|Asia/Karachi|PK',
    'Lahore|Лахор|Lahor|لاهور||31.55|74.34|Asia/Karachi|PK',
    'Islamabad|Исламабад|Islomobod|إسلام آباد||33.69|73.05|Asia/Karachi|PK',
    'Faisalabad|Файсалабад|Faysalobod||Lyallpur|31.42|73.08|Asia/Karachi|PK',
    'Rawalpindi|Равалпинди|Ravalpindi||Rawalpindi|33.60|73.04|Asia/Karachi|PK',
    'Peshawar|Пешавар|Peshovar||Peshawar|34.01|71.58|Asia/Karachi|PK',
    'Multan|Мултан|Multon||Multan|30.20|71.47|Asia/Karachi|PK',
    'Quetta|Кветта|Kvetta||Quetta|30.18|66.98|Asia/Karachi|PK',
    'Delhi|Дели|Dehli|دلهي|New Delhi,Нью-Дели|28.61|77.21|Asia/Kolkata|IN',
    'Mumbai|Мумбаи|Mumbay||Bombay|19.08|72.88|Asia/Kolkata|IN',
    'Kolkata|Калькутта|Kalkutta||Calcutta|22.57|88.36|Asia/Kolkata|IN',
    'Chennai|Ченнаи|Chennai||Madras|13.08|80.27|Asia/Kolkata|IN',
    'Hyderabad|Хайдарабад|Haydarobod||Hyderabad|17.39|78.49|Asia/Kolkata|IN',
    'Bangalore|Бангалор|Bengaluru||Bengaluru|12.97|77.59|Asia/Kolkata|IN',
    'Lucknow|Лакхнау|Laknau||Lucknow|26.85|80.95|Asia/Kolkata|IN',
    'Ahmedabad|Ахмедабад|Ahmadobod||Ahmedabad|23.02|72.57|Asia/Kolkata|IN',
    'Srinagar|Сринагар|Srinagar||Srinagar|34.08|74.80|Asia/Kolkata|IN',
    'Jaipur|Джайпур|Jaypur||Jaipur|26.91|75.79|Asia/Kolkata|IN',
    'Bhopal|Бхопал|Bxopal||Bhopal|23.26|77.41|Asia/Kolkata|IN',
    'Dhaka|Дакка|Dakka|دكا|Dacca,Dhaka|23.81|90.41|Asia/Dhaka|BD',
    'Chittagong|Читтагонг|Chittagong||Chattogram|22.36|91.78|Asia/Dhaka|BD',
    'Sylhet|Силхет|Silhet||Sylhet|24.89|91.87|Asia/Dhaka|BD',
    'Khulna|Кхулна|Xulna||Khulna|22.85|89.54|Asia/Dhaka|BD',
    'Colombo|Коломбо|Kolombo||Colombo|6.93|79.86|Asia/Colombo|LK',
    'Kathmandu|Катманду|Katmandu||Kathmandu|27.72|85.32|Asia/Kathmandu|NP',
    'Male|Мале|Male||Malé|4.18|73.51|Indian/Maldives|MV',
    /* Southeast and East Asia */
    'Jakarta|Джакарта|Jakarta|جاكرتا||-6.21|106.85|Asia/Jakarta|ID',
    'Surabaya|Сурабая|Surabaya||Surabaya|-7.25|112.75|Asia/Jakarta|ID',
    'Bandung|Бандунг|Bandung||Bandung|-6.92|107.61|Asia/Jakarta|ID',
    'Medan|Медан|Medan||Medan|3.60|98.67|Asia/Jakarta|ID',
    'Makassar|Макасар|Makasar||Makassar|-5.15|119.43|Asia/Makassar|ID',
    'Yogyakarta|Джокьякарта|Yogyakarta||Jogja,Jogjakarta|-7.80|110.36|Asia/Jakarta|ID',
    'Semarang|Семаранг|Semarang||Semarang|-6.97|110.42|Asia/Jakarta|ID',
    'Palembang|Палембанг|Palembang||Palembang|-2.99|104.76|Asia/Jakarta|ID',
    'Denpasar|Денпасар|Denpasar||Bali|-8.65|115.22|Asia/Makassar|ID',
    'Banda Aceh|Банда-Ачех|Banda Aceh||Banda Aceh|5.55|95.32|Asia/Jakarta|ID',
    'Kuala Lumpur|Куала-Лумпур|Kuala-Lumpur|كوالالمبور|KL|3.14|101.69|Asia/Kuala_Lumpur|MY',
    'George Town|Джорджтаун|Jorjtaun||Penang|5.41|100.34|Asia/Kuala_Lumpur|MY',
    'Johor Bahru|Джохор-Бару|Johor-Baru||Johor Bahru|1.49|103.74|Asia/Kuala_Lumpur|MY',
    'Kota Kinabalu|Кота-Кинабалу|Kota-Kinabalu||Kota Kinabalu|5.98|116.07|Asia/Kuching|MY',
    'Kuching|Кучинг|Kuching||Kuching|1.55|110.35|Asia/Kuching|MY',
    'Singapore|Сингапур|Singapur|سنغافورة||1.35|103.82|Asia/Singapore|SG',
    'Bandar Seri Begawan|Бандар-Сери-Бегаван|Bandar-Seri-Begavan||Brunei|4.89|114.94|Asia/Brunei|BN',
    'Manila|Манила|Manila||Manila|14.60|120.98|Asia/Manila|PH',
    'Bangkok|Бангкок|Bangkok||Bangkok|13.76|100.50|Asia/Bangkok|TH',
    'Beijing|Пекин|Pekin||Peking|39.90|116.41|Asia/Shanghai|CN',
    'Shanghai|Шанхай|Shanxay||Shanghai|31.23|121.47|Asia/Shanghai|CN',
    'Urumqi|Урумчи|Urumchi||Ürümqi|43.83|87.62|Asia/Urumqi|CN',
    'Hong Kong|Гонконг|Gonkong||Hong Kong|22.32|114.17|Asia/Hong_Kong|HK',
    'Tokyo|Токио|Tokio||Tokyo|35.68|139.69|Asia/Tokyo|JP',
    'Seoul|Сеул|Seul||Seoul|37.57|126.98|Asia/Seoul|KR',
    /* Oceania */
    'Sydney|Сидней|Sidney||Sydney|-33.87|151.21|Australia/Sydney|AU',
    'Melbourne|Мельбурн|Melburn||Melbourne|-37.81|144.96|Australia/Melbourne|AU',
    'Perth|Перт|Pert||Perth|-31.95|115.86|Australia/Perth|AU',
    'Brisbane|Брисбен|Brisben||Brisbane|-27.47|153.03|Australia/Brisbane|AU',
    'Auckland|Окленд|Okland||Auckland|-36.85|174.76|Pacific/Auckland|NZ',
    /* North Africa */
    'Cairo|Каир|Qohira|القاهرة|Al Qahirah,Kairo|30.04|31.24|Africa/Cairo|EG',
    'Alexandria|Александрия|Iskandariya|الإسكندرية|Alexandrie|31.20|29.92|Africa/Cairo|EG',
    'Giza|Гиза|Giza|الجيزة||30.01|31.21|Africa/Cairo|EG',
    'Luxor|Луксор|Luksor|الأقصر||25.69|32.64|Africa/Cairo|EG',
    'Tripoli|Триполи|Tripoli|طرابلس||32.89|13.19|Africa/Tripoli|LY',
    'Tunis|Тунис|Tunis|تونس||36.81|10.18|Africa/Tunis|TN',
    'Algiers|Алжир|Jazoir|الجزائر|Alger|36.75|3.06|Africa/Algiers|DZ',
    'Oran|Оран|Oran|وهران||35.70|-0.63|Africa/Algiers|DZ',
    'Casablanca|Касабланка|Kasablanka|الدار البيضاء||33.57|-7.59|Africa/Casablanca|MA',
    'Rabat|Рабат|Rabat|الرباط||34.02|-6.84|Africa/Casablanca|MA',
    'Marrakesh|Марракеш|Marrakesh|مراكش|Marrakech|31.63|-8.01|Africa/Casablanca|MA',
    'Fes|Фес|Fes|فاس|Fez|34.03|-5.00|Africa/Casablanca|MA',
    'Nouakchott|Нуакшот|Nuakshot|نواكشوط||18.08|-15.98|Africa/Nouakchott|MR',
    'Khartoum|Хартум|Xartum|الخرطوم||15.50|32.56|Africa/Khartoum|SD',
    /* Sub-Saharan Africa */
    'Addis Ababa|Аддис-Абеба|Addis-Abeba||Addis Abeba|9.03|38.74|Africa/Addis_Ababa|ET',
    'Mogadishu|Могадишо|Mogadisho|مقديشو||2.05|45.32|Africa/Mogadishu|SO',
    'Nairobi|Найроби|Nayrobi||Nairobi|-1.29|36.82|Africa/Nairobi|KE',
    'Dar es Salaam|Дар-эс-Салам|Dar-es-Salom||Dar es Salaam|-6.79|39.21|Africa/Dar_es_Salaam|TZ',
    'Kampala|Кампала|Kampala||Kampala|0.35|32.58|Africa/Kampala|UG',
    'Lagos|Лагос|Lagos||Lagos|6.52|3.38|Africa/Lagos|NG',
    'Kano|Кано|Kano||Kano|12.00|8.52|Africa/Lagos|NG',
    'Abuja|Абуджа|Abuja||Abuja|9.08|7.40|Africa/Lagos|NG',
    'Dakar|Дакар|Dakar||Dakar|14.72|-17.47|Africa/Dakar|SN',
    'Bamako|Бамако|Bamako||Bamako|12.64|-8.00|Africa/Bamako|ML',
    'Niamey|Ниамей|Niamey||Niamey|13.51|2.11|Africa/Niamey|NE',
    'Accra|Аккра|Akkra||Accra|5.60|-0.19|Africa/Accra|GH',
    'Abidjan|Абиджан|Abidjan||Abidjan|5.36|-4.01|Africa/Abidjan|CI',
    'N\'Djamena|Нджамена|Njamena||Ndjamena|12.13|15.05|Africa/Ndjamena|TD',
    'Johannesburg|Йоханнесбург|Yohannesburg||Johannesburg|-26.20|28.05|Africa/Johannesburg|ZA',
    'Cape Town|Кейптаун|Keyptaun||Cape Town|-33.92|18.42|Africa/Johannesburg|ZA',
    'Durban|Дурбан|Durban||Durban|-29.86|31.02|Africa/Johannesburg|ZA',
    /* Western and Southern Europe */
    'London|Лондон|London|لندن||51.51|-0.13|Europe/London|GB',
    'Birmingham|Бирмингем|Birmingem||Birmingham|52.49|-1.89|Europe/London|GB',
    'Manchester|Манчестер|Manchester||Manchester|53.48|-2.24|Europe/London|GB',
    'Dublin|Дублин|Dublin||Dublin|53.35|-6.26|Europe/Dublin|IE',
    'Paris|Париж|Parij|باريس||48.86|2.35|Europe/Paris|FR',
    'Marseille|Марсель|Marsel||Marseille|43.30|5.37|Europe/Paris|FR',
    'Lyon|Лион|Lion||Lyon|45.76|4.84|Europe/Paris|FR',
    'Berlin|Берлин|Berlin||Berlin|52.52|13.40|Europe/Berlin|DE',
    'Munich|Мюнхен|Myunxen||München|48.14|11.58|Europe/Berlin|DE',
    'Hamburg|Гамбург|Gamburg||Hamburg|53.55|9.99|Europe/Berlin|DE',
    'Cologne|Кёльн|Kyoln||Köln,Koln|50.94|6.96|Europe/Berlin|DE',
    'Frankfurt|Франкфурт|Frankfurt||Frankfurt am Main|50.11|8.68|Europe/Berlin|DE',
    'Madrid|Мадрид|Madrid||Madrid|40.42|-3.70|Europe/Madrid|ES',
    'Barcelona|Барселона|Barselona||Barcelona|41.39|2.17|Europe/Madrid|ES',
    'Rome|Рим|Rim||Roma|41.90|12.50|Europe/Rome|IT',
    'Milan|Милан|Milan||Milano|45.46|9.19|Europe/Rome|IT',
    'Amsterdam|Амстердам|Amsterdam||Amsterdam|52.37|4.90|Europe/Amsterdam|NL',
    'Rotterdam|Роттердам|Rotterdam||Rotterdam|51.92|4.48|Europe/Amsterdam|NL',
    'Brussels|Брюссель|Bryussel||Bruxelles,Brussel|50.85|4.35|Europe/Brussels|BE',
    'Vienna|Вена|Vena||Wien|48.21|16.37|Europe/Vienna|AT',
    'Zurich|Цюрих|Syurix||Zürich|47.38|8.54|Europe/Zurich|CH',
    'Stockholm|Стокгольм|Stokgolm||Stockholm|59.33|18.07|Europe/Stockholm|SE',
    'Malmo|Мальмё|Malme||Malmö|55.60|13.00|Europe/Stockholm|SE',
    'Oslo|Осло|Oslo||Oslo|59.91|10.75|Europe/Oslo|NO',
    'Copenhagen|Копенгаген|Kopengagen||København|55.68|12.57|Europe/Copenhagen|DK',
    'Helsinki|Хельсинки|Xelsinki||Helsinki|60.17|24.94|Europe/Helsinki|FI',
    'Lisbon|Лиссабон|Lissabon||Lisboa|38.72|-9.14|Europe/Lisbon|PT',
    'Athens|Афины|Afina||Athina|37.98|23.73|Europe/Athens|GR',
    'Nicosia|Никосия|Nikosiya||Lefkosa,Lefkoşa|35.19|33.38|Asia/Nicosia|CY',
    /* Central and South-East Europe, Balkans, Baltics */
    'Prague|Прага|Praga||Praha|50.08|14.44|Europe/Prague|CZ',
    'Budapest|Будапешт|Budapesht||Budapest|47.50|19.04|Europe/Budapest|HU',
    'Bucharest|Бухарест|Buxarest||București|44.43|26.10|Europe/Bucharest|RO',
    'Sofia|София|Sofiya||Sofia|42.70|23.32|Europe/Sofia|BG',
    'Belgrade|Белград|Belgrad||Beograd|44.79|20.45|Europe/Belgrade|RS',
    'Sarajevo|Сараево|Sarayevo||Sarajevo|43.86|18.41|Europe/Sarajevo|BA',
    'Skopje|Скопье|Skopye||Skopje|42.00|21.43|Europe/Skopje|MK',
    'Tirana|Тирана|Tirana||Tiranë|41.33|19.82|Europe/Tirane|AL',
    'Pristina|Приштина|Pristina||Prishtina,Prishtinë|42.66|21.17|Europe/Belgrade|XK',
    'Zagreb|Загреб|Zagreb||Zagreb|45.81|15.98|Europe/Zagreb|HR',
    'Vilnius|Вильнюс|Vilnyus||Vilnius|54.69|25.28|Europe/Vilnius|LT',
    'Riga|Рига|Riga||Rīga|56.95|24.11|Europe/Riga|LV',
    'Tallinn|Таллин|Tallin||Tallinn|59.44|24.75|Europe/Tallinn|EE',
    /* North America */
    'New York|Нью-Йорк|Nyu-York|نيويورك|NYC,New York City|40.71|-74.01|America/New_York|US',
    'Los Angeles|Лос-Анджелес|Los-Anjeles||LA|34.05|-118.24|America/Los_Angeles|US',
    'Chicago|Чикаго|Chikago||Chicago|41.88|-87.63|America/Chicago|US',
    'Houston|Хьюстон|Xyuston||Houston|29.76|-95.37|America/Chicago|US',
    'Dallas|Даллас|Dallas||Dallas|32.78|-96.80|America/Chicago|US',
    'Washington|Вашингтон|Vashington||Washington DC,Washington D.C.|38.91|-77.04|America/New_York|US',
    'Boston|Бостон|Boston||Boston|42.36|-71.06|America/New_York|US',
    'Miami|Майами|Mayami||Miami|25.76|-80.19|America/New_York|US',
    'Atlanta|Атланта|Atlanta||Atlanta|33.75|-84.39|America/New_York|US',
    'Philadelphia|Филадельфия|Filadelfiya||Philadelphia|39.95|-75.17|America/New_York|US',
    'Detroit|Детройт|Detroyt||Detroit,Dearborn|42.33|-83.05|America/Detroit|US',
    'San Francisco|Сан-Франциско|San-Fransisko||San Francisco|37.77|-122.42|America/Los_Angeles|US',
    'Seattle|Сиэтл|Siettl||Seattle|47.61|-122.33|America/Los_Angeles|US',
    'Denver|Денвер|Denver||Denver|39.74|-104.99|America/Denver|US',
    'Toronto|Торонто|Toronto||Toronto|43.65|-79.38|America/Toronto|CA',
    'Montreal|Монреаль|Monreal||Montréal|45.50|-73.57|America/Toronto|CA',
    'Ottawa|Оттава|Ottava||Ottawa|45.42|-75.70|America/Toronto|CA',
    'Vancouver|Ванкувер|Vankuver||Vancouver|49.28|-123.12|America/Vancouver|CA',
    'Calgary|Калгари|Kalgari||Calgary|51.05|-114.07|America/Edmonton|CA',
    'Edmonton|Эдмонтон|Edmonton||Edmonton|53.55|-113.49|America/Edmonton|CA',
    'Mexico City|Мехико|Mexiko||Ciudad de México|19.43|-99.13|America/Mexico_City|MX',
    /* South America */
    'Sao Paulo|Сан-Паулу|San-Paulu||São Paulo|-23.55|-46.63|America/Sao_Paulo|BR',
    'Rio de Janeiro|Рио-де-Жанейро|Rio-de-Janeyro||Rio|-22.91|-43.17|America/Sao_Paulo|BR',
    'Buenos Aires|Буэнос-Айрес|Buenos-Ayres||Buenos Aires|-34.60|-58.38|America/Argentina/Buenos_Aires|AR',
    'Bogota|Богота|Bogota||Bogotá|4.71|-74.07|America/Bogota|CO',
    'Lima|Лима|Lima||Lima|-12.05|-77.04|America/Lima|PE',
    'Santiago|Сантьяго|Santyago||Santiago|-33.45|-70.67|America/Santiago|CL',
  ];

  /* The list shown while the search box is empty. */
  const POPULAR_IDS = [
    'tashkent', 'samarkand', 'bukhara', 'makkah', 'madinah', 'istanbul', 'moscow', 'almaty',
    'warsaw', 'cairo', 'dubai', 'london', 'new-york', 'baku',
  ];

  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* Case, diacritic and apostrophe-insensitive key: Oʻ, O', O‘ and O all match. */
  function norm(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o').replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[̀-ًͯ-ٰٟ]/g, '')
      .replace(/[ʻʼʹ'`’‘´]/g, '')
      .replace(/[-_.,/()]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const CITIES = ROWS.map(row => {
    const p = row.split('|');
    const names = { en: p[0], ru: p[1], uz: p[2] };
    if (p[3]) names.ar = p[3];
    const alts = p[4] ? p[4].split(',') : [];
    const city = {
      id: slug(p[0]), lat: parseFloat(p[5]), lon: parseFloat(p[6]), tz: p[7], cc: p[8], names, alts,
    };
    city.keys = [names.en, names.ru, names.uz, names.ar, ...alts].filter(Boolean).map(norm);
    return city;
  });

  const BY_ID = Object.fromEntries(CITIES.map(c => [c.id, c]));

  /* Current-language name, else English. Uzbek Cyrillic reuses the Russian name. */
  function displayName(city, lang) {
    if (!city) return '';
    const n = city.names || {};
    if (lang === 'uz_cyr') return n.ru || n.en;
    return n[lang] || n.en || '';
  }

  function byId(id) { return BY_ID[id] || null; }
  function popular() { return POPULAR_IDS.map(byId).filter(Boolean); }

  /* Rank: 0 name starts with query, 1 a word starts with it, 2 contains it. */
  function search(query, limit) {
    const q = norm(query);
    if (!q) return [];
    const scored = [];
    CITIES.forEach((city, order) => {
      let best = 9;
      for (const key of city.keys) {
        let s = 9;
        if (key.startsWith(q)) s = 0;
        else if (key.includes(' ' + q)) s = 1;
        else if (key.includes(q)) s = 2;
        if (s < best) best = s;
      }
      if (best < 9) scored.push({ city, best, order });
    });
    scored.sort((a, b) => a.best - b.best || a.order - b.order);
    return scored.slice(0, limit || 40).map(x => x.city);
  }

  return { CITIES, POPULAR_IDS, norm, displayName, byId, popular, search };
});
