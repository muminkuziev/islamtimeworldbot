/* ═══════════════════════════════════════════════════════════════
   Settings Screen — master / detail pattern
   Main: 8 category cards
   Each card opens its own sub-screen (no full-screen navigate)
   ═══════════════════════════════════════════════════════════════ */

const SettingsScreen = (function () {

  const PRAYER_METHODS = [
    { id:3,  n:'Muslim World League'        },
    { id:4,  n:'Umm al-Qura, Makkah'        },
    { id:1,  n:"Karachi University"  },
    { id:2,  n:"ISNA"    },
    { id:13, n:"Diyanet"          },
    { id:14, n:"UOIF"            },
    { id:12, n:"JAKIM"          },
    { id:11, n:"Majlis Ugama"    },
    { id:5,  n:'Egyptian General Authority' },
  ];

  const MAZHABLAR = [
    { k:'hanafi',  l:'Hanafiy',  lc:'Ҳанафий',  lr:'Ханафи',   le:'Hanafi'   },
    { k:'maliki',  l:'Molikiy',  lc:'Моликий',  lr:'Маликиты', le:'Maliki'   },
    { k:'shafii',  l:'Shofeiy',  lc:'Шофеий',   lr:'Шафии',    le:"Shafi'i"  },
    { k:'hanbali', l:'Hanbaliy', lc:'Ҳанбалий', lr:'Ханбали',  le:'Hanbali'  },
  ];
  function _mzLabel(mz) {
    if (!mz) return '';
    const e = I18N['settings_' + mz.k];
    if (e && e[_lang]) return e[_lang];
    if (_lang === 'uz_cyr') return mz.lc || mz.l;
    if (_lang === 'ru') return mz.lr || mz.l;
    if (_lang === 'en') return mz.le || mz.l;
    return mz.l;
  }

  /* view = 'main' | 'location' | 'prayer' | 'langmazhab' |
            'interface' | 'notifications' | 'briefing' |
            'cloudsync' | 'contact' | 'about' |
            'privacy' | 'terms'                               */
  let _lang = 'uz';
  function _T(lat, cyr, ru, en) { return _resolveT(lat, cyr, ru, en, _lang); }
  let _s    = {};
  let _view = 'main';

  /* ── Persistence ─────────────────────────────────────────── */
  function _loadS() {
    _s = {
      lang:              localStorage.getItem('islamtime_lang')                  || 'uz',
      mazhab:            localStorage.getItem('islamtime_madhab')                || 'hanafi',
      method:            parseInt(localStorage.getItem('islamtime_method')        || '3'),
      theme:             window.ThemeEngine?.getMode() || 'auto',
      gps:               (localStorage.getItem('islamtime_gps')                  ?? 'true')  === 'true',
      push:              (localStorage.getItem('islamtime_push')                 ?? 'true')  === 'true',
      ayah:              (localStorage.getItem('islamtime_notif_ayah')           ?? 'true')  === 'true',
      hadith:            (localStorage.getItem('islamtime_notif_hadith')         ?? 'true')  === 'true',
      dua:               (localStorage.getItem('islamtime_notif_dua')            ?? 'false') === 'true',
      daily_briefing:    (localStorage.getItem('islamtime_daily_briefing')       ?? 'true')  === 'true',
      briefing_time:     localStorage.getItem('islamtime_briefing_time')         || '04:00',
    };
  }

  function _persist(key, val) {
    const map = {
      lang:'islamtime_lang', mazhab:'islamtime_madhab', method:'islamtime_method',
      theme:'islamtime_theme', gps:'islamtime_gps', push:'islamtime_push',
      ayah:'islamtime_notif_ayah', hadith:'islamtime_notif_hadith', dua:'islamtime_notif_dua',
      daily_briefing:   'islamtime_daily_briefing',
      briefing_time:    'islamtime_briefing_time',
    };
    if (map[key]) localStorage.setItem(map[key], String(val));
    _s[key] = val;
  }

  /* ── Entry points ─────────────────────────────────────────── */
  function render() {
    _lang = window.App?.state?.lang || 'uz';
    _view = 'main';
    _loadS();
    _rebuild();
  }

  function load(lang) {
    _lang = lang;
    _view = 'main';
    _loadS();
    _rebuild();
    if (_s.push) _saveNotifToServer(true);
    if (_s.daily_briefing) _saveBriefingToServerSilent();
  }

  function _rebuild() {
    const el = document.getElementById('screen-settings');
    if (!el) return;
    el.innerHTML = _shell();
    _bindAll(el);
  }

  /* ── Shell (header + scrollable content) ─────────────────── */
  function _shell() {
    const isMain = _view === 'main';
    const TITLES = {
      main:          _T('Sozlamalar',            'Созламалар',            'Настройки',                  'Settings'),
      location:      _T('Joylashuv',             'Жойлашув',             'Местоположение',              'Location'),
      prayer:        _T('Namoz hisoblash usuli', 'Намоз ҳисоблаш усули', 'Метод расчёта намаза',        'Prayer Calculation Method'),
      langmazhab:    _T('Til va Mazhab',         'Тил ва Мазҳаб',        'Язык и Мазхаб',               'Language and Madhab'),
      interface:     _T('Interfeys',             'Интерфейс',            'Интерфейс',                   'Interface'),
      notifications: _T('Bildirishnomalar',      'Билдиришномалар',      'Уведомления',                 'Notifications'),
      cloudsync:     _T('Bulut sinxronizatsiyasi','Булут синхронизацияси','Синхронизация с облаком',    'Cloud Sync'),
      contact:       _T('Aloqa va yordam',       'Алоқа ва ёрдам',       'Контакты и помощь',           'Contact & Support'),
      about:         _T('Ilova haqida',          'Илова ҳақида',         'О приложении',                'About'),
      briefing:      _T('Kunlik briefing',       'Кунлик брифинг',       'Ежедневная сводка',           'Daily Briefing'),
    };

    const langs = typeof LANG_META !== 'undefined' ? LANG_META : [];
    const lm    = langs.find(l => l.code === _s.lang);
    const mz    = MAZHABLAR.find(m => m.k === _s.mazhab);
    const sub   = isMain ? `${lm ? lm.flag + ' ' + lm.name : ''} · ${_mzLabel(mz)}` : '';

    return `
      <div class="screen-inner q-screen">
        <div class="st-header">
          <div class="nm-tile-bg"></div>
          <div class="nm-tile-ov"></div>
          <div class="st-header-in">
            <div class="st-nav-row">
              <button class="nm-back-btn" id="st-back">
                ${isMain ? '← ' + _T('Menyu','Меню','Меню','Menu') : '← ' + _T('Sozlamalar','Созламалар','Настройки','Settings')}
              </button>
              ${isMain ? '<div class="st-ver-badge"><span>v1.0.12</span></div>' : '<div></div>'}
            </div>
            <div class="st-title-wrap">
              <div class="st-title">${TITLES[_view] || TITLES.main}</div>
              ${sub ? `<div class="st-subtitle">${sub}</div>` : ''}
            </div>
            <div class="nm-hdiv" style="margin-bottom:0"></div>
          </div>
        </div>
        <div class="nm-content" id="st-content" tabindex="0" role="region" aria-label="${TITLES[_view] || TITLES.main}">
          ${_content()}
        </div>
      </div>`;
  }

  function _content() {
    switch (_view) {
      case 'location':      return _htmlLocation();
      case 'prayer':        return _htmlPrayer();
      case 'langmazhab':    return _htmlLangMazhab();
      case 'interface':     return _htmlInterface();
      case 'notifications': return _htmlNotifications();
      case 'briefing':      return _htmlBriefing();
      case 'cloudsync':     return _htmlCloudSync();
      case 'contact':       return _htmlContact();
      case 'about':         return _htmlAbout();
      case 'privacy':       return _htmlLegalPage('privacy');
      case 'terms':         return _htmlLegalPage('terms');
      default:              return _htmlMain();
    }
  }

  /* ── Main: 8 category cards ─────────────────────────────── */
  function _htmlMain() {
    const langs  = typeof LANG_META !== 'undefined' ? LANG_META : [];
    const lm     = langs.find(l => l.code === _s.lang);
    const mz     = MAZHABLAR.find(m => m.k === _s.mazhab);
    const lat    = localStorage.getItem('islamtime_last_lat');
    const lon    = localStorage.getItem('islamtime_last_lon');
    const locSub = (lat && lon) ? `${parseFloat(lat).toFixed(2)}°, ${parseFloat(lon).toFixed(2)}°` : _T('GPS joylashuv','GPS жойлашув','GPS местоположение','GPS location');
    const methN  = PRAYER_METHODS.find(m => m.id === _s.method)?.n || 'Muslim World League';
    const notifN = [_s.push, _s.ayah, _s.hadith, _s.dua].filter(Boolean).length;
    const tg     = window.Telegram?.WebApp;
    const online = !!tg?.initDataUnsafe?.user?.id;

    const CARDS = [
      { v:'location',      t:_T('Joylashuv',              'Жойлашув',              'Местоположение',             'Location'),              s: locSub },
      { v:'prayer',        t:_T('Namoz hisoblash usuli',  'Намоз ҳисоблаш усули',  'Метод расчёта намаза',       'Prayer Calculation Method'), s: methN  },
      { v:'langmazhab',    t:_T('Til va Mazhab',          'Тил ва Мазҳаб',          'Язык и Мазхаб',             'Language and Madhab'),   s: `${lm ? lm.flag+' '+lm.name : ''} · ${_mzLabel(mz)}` },
      { v:'interface',     t:_T('Interfeys',              'Интерфейс',              'Интерфейс',                 'Interface'),             s: t('theme_' + _s.theme, _lang) },
      { v:'notifications', t:_T('Bildirishnomalar',       'Билдиришномалар',        'Уведомления',               'Notifications'),         s: `${notifN} ${_T('ta yoqilgan','та ёқилган','вкл.','enabled')}` },
      { v:'briefing',      t:_T('Kunlik briefing',       'Кунлик брифинг',         'Ежедневная сводка',         'Daily Briefing'),        s: _s.daily_briefing ? `${_T("Yoqilgan","Ёқилган","Включено","Enabled")} · ${_s.briefing_time}` : _T("O'chirilgan","Ўчирилган","Отключено","Disabled") },
      { v:'cloudsync',     t:_T('Bulut sinxronizatsiyasi','Булут синхронизацияси',  'Синхронизация с облаком',   'Cloud Sync'),            s: online ? _T("Bog'langan","Боғланган","Подключён",'Connected') : _T('Offline rejim','Офлайн режим','Режим офлайн','Offline mode') },
      { v:'contact',       t:_T('Aloqa va yordam',        'Алоқа ва ёрдам',        'Контакты и помощь',          'Contact & Support'),     s: _T('Xato, fikr, yordam','Хато, фикр, ёрдам','Ошибки, отзывы, помощь','Bugs, feedback, help') },
      { v:'about',         t:_T('Ilova haqida',           'Илова ҳақида',           'О приложении',              'About'),                 s: `v1.0.12 · ${PRODUCT_LANGS.length} ${_T('til','тил','языков','languages')}` },
    ];

    return `
      <div class="st-sect">
        ${CARDS.map((c, i) => `
          <div class="st-cat-card" data-view="${c.v}">
            <div class="st-cat-body">
              <div class="st-cat-title">${c.t}</div>
              <div class="st-cat-sub">${c.s}</div>
            </div>
            <span class="st-arr">›</span>
          </div>
          ${i < CARDS.length - 1 ? '<div class="st-div"></div>' : ''}
        `).join('')}
      </div>`;
  }

  /* ── Sub-screen HTML ─────────────────────────────────────── */
  function _htmlLocation() {
    const lat    = localStorage.getItem('islamtime_last_lat');
    const lon    = localStorage.getItem('islamtime_last_lon');
    const locTxt = (lat && lon)
      ? `${parseFloat(lat).toFixed(4)}, ${parseFloat(lon).toFixed(4)}`
      : _T('Joylashuv saqlanmagan','Жойлашув сақланмаган','Местоположение не сохранено','Location not saved');
    return `
      <div class="st-sect">
        <div class="st-contact-row" id="st-loc-ref">
          <div class="st-rb">
            <div class="st-rl">${_T('Joylashuvni yangilash','Жойлашувни янгилаш','Обновить местоположение','Update location')}</div>
            <div class="st-rs" id="st-loc-txt">${locTxt}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
        <div class="st-div"></div>
        <div class="st-plain-row">
          <div class="st-rb">
            <div class="st-rl">${_T('GPS boshqarish','GPS бошқариш','Управление GPS','GPS management')}</div>
            <div class="st-rs">${_T('Namoz vaqti va Qibla uchun','Намоз вақти ва Қибла учун','Для намаза и Киблы','For prayer times and Qibla')}</div>
          </div>
          <div class="st-toggle${_s.gps ? ' on' : ''}" id="st-gps-tog"></div>
        </div>
      </div>`;
  }

  function _htmlPrayer() {
    const opts = PRAYER_METHODS.map(m =>
      `<option value="${m.id}"${m.id === _s.method ? ' selected' : ''}>${m.n}</option>`
    ).join('');
    return `
      <div class="st-sect" style="padding:14px">
        <div class="st-sec-lbl" style="margin-bottom:10px">${_T('HISOBLASH USULINI TANLANG','ҲИСОБЛАШ УСУЛИНИ ТАНЛАНГ','ВЫБЕРИТЕ МЕТОД РАСЧЁТА','SELECT CALCULATION METHOD')}</div>
        <select class="st-select" id="st-method">${opts}</select>
      </div>`;
  }

  function _htmlLangMazhab() {
    const langs = typeof LANG_META !== 'undefined' ? LANG_META : [];
    const lm    = langs.find(l => l.code === _s.lang);
    const mz    = MAZHABLAR.find(m => m.k === _s.mazhab);
    return `
      <div class="st-sect">
        <div class="st-contact-row" id="st-change-lang">
          <div class="st-rb">
            <div class="st-rl">${_T('Til','Тил','Язык','Language')}</div>
            <div class="st-rs">${lm ? lm.flag + ' ' + lm.name : _T('Tanlang','Танланг','Выберите','Select')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
        <div class="st-div"></div>
        <div class="st-contact-row" id="st-change-mazhab">
          <div class="st-rb">
            <div class="st-rl">${_T('Mazhab','Мазҳаб','Мазхаб','Madhab')}</div>
            <div class="st-rs">${mz ? _mzLabel(mz) : _T('Tanlang','Танланг','Выберите','Select')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
      </div>`;
  }

  function _htmlInterface() {
    const options = [
      { mode: 'auto', icon: 'sunrise' },
      { mode: 'day', icon: 'sun' },
      { mode: 'night', icon: 'moon' },
    ];
    return `
      <div class="st-sect st-theme-options" role="radiogroup" aria-label="${_T('Interfeys','Интерфейс','Интерфейс','Interface')}">
        ${options.map(option => `
          <button type="button" class="st-tema-row" data-theme="${option.mode}" role="radio" aria-checked="${_s.theme === option.mode}" tabindex="${_s.theme === option.mode ? '0' : '-1'}">
            <span class="st-tema-ic"><img src="assets/icons/tabler/${option.icon}.svg" alt="" width="24" height="24"></span>
            <span class="st-rb">
              <span class="st-rl">${t('theme_' + option.mode, _lang)}</span>
              <span class="st-rs">${t('theme_' + option.mode + '_desc', _lang)}</span>
            </span>
            <span class="st-theme-indicator" aria-hidden="true">${_s.theme === option.mode ? '✓' : ''}</span>
          </button>`).join('')}
      </div>
      <p class="st-theme-source" id="st-theme-source" role="status">${_themeSource()}</p>`;
  }

  function _themeSource() {
    const state = window.ThemeEngine?.getState();
    if (!state || state.mode !== 'auto') return '';
    return t('theme_source_' + (state.source === 'location' ? 'location' : state.source === 'cached' ? 'cached' : 'system'), _lang);
  }

  function _htmlNotifications() {
    const rows = [
      { id:'st-push-tog',   k:'push',   l:_T('Namoz eslatmalari','Намоз эслатмалари','Напоминания о намазе','Prayer reminders'),   s:_T('Har namoz vaqtida xabar','Ҳар намоз вақтида хабар','Уведомление при каждом намазе','Notification for each prayer')      },
      { id:'st-ayah-tog',   k:'ayah',   l:_T('Kunlik oyat','Кунлик оят','Ежедневный аят','Daily verse'),                              s:_T("Har kuni Qur'on oyati","Ҳар куни Қуръон ояти",'Аят Корана каждый день','Quran verse every day')                },
      { id:'st-hadith-tog', k:'hadith', l:_T('Kunlik hadis','Кунлик ҳадис','Ежедневный хадис','Daily hadith'),                        s:_T("Payg'ambar s.a.v. so'zlari","Пайғамбар с.а.в. сўзлари",'Слова Пророка ﷺ','Words of the Prophet ﷺ')                },
      { id:'st-dua-tog',    k:'dua',    l:_T("Kunlik du'o","Кунлик дуо",'Ежедневная дуа','Daily dua'),                                s:_T('Ertalabki va kechki','Эрталабки ва кечки','Утренние и вечерние','Morning and evening')                        },
    ];
    return `
      <div class="st-sect">
        ${rows.map((r, i) => `
          <div class="st-plain-row">
            <div class="st-rb">
              <div class="st-rl">${r.l}</div>
              <div class="st-rs">${r.s}</div>
            </div>
            <div class="st-toggle${_s[r.k] ? ' on' : ''}" id="${r.id}"></div>
          </div>
          ${i < rows.length - 1 ? '<div class="st-div"></div>' : ''}
        `).join('')}
      </div>
      <div class="st-sec-lbl" style="margin:16px 0 8px">${_T('BILDIRISHNOMA OVOZI','БИЛДИРИШНОМА ОВОЗИ','ЗВУК УВЕДОМЛЕНИЯ','NOTIFICATION MODE')}</div>
      <div class="st-sect st-theme-options" role="radiogroup" aria-label="${_T('Bildirishnoma ovozi','Билдиришнома овози','Звук уведомления','Notification mode')}">
        ${NOTIF_MODES.map(([mode, icon, label]) => `
          <button type="button" class="st-tema-row" data-notif-mode="${mode}" role="radio" aria-checked="${_notifMode() === mode}">
            <span class="st-tema-ic"><img src="assets/icons/tabler/${icon}.svg" alt="" width="24" height="24"></span>
            <span class="st-rb"><span class="st-rl">${label()}</span></span>
            <span class="st-theme-indicator" aria-hidden="true">${_notifMode() === mode ? '✓' : ''}</span>
          </button>`).join('')}
      </div>`;
  }

  /* Shared with the Namoz screen via islamtime_notif_v1.mode. */
  const NOTIF_MODES = [
    ['silent',  'moon',   () => _T('Ovozsiz','Овозсиз','Без звука','Silent')],
    ['sound',   'bell',   () => _T('Oddiy ovoz','Оддий овоз','Обычный звук','Standard sound')],
    ['vibrate', 'phone',  () => _T('Vibratsiya','Вибрация','Вибрация','Vibration')],
    ['adhan',   'mosque', () => _T('Azon ovozi','Азон овози','Азан','Adhan sound')],
  ];
  function _notifPrefs() {
    try { return JSON.parse(localStorage.getItem('islamtime_notif_v1') || '{}'); } catch { return {}; }
  }
  function _notifMode() {
    const m = _notifPrefs().mode;
    return NOTIF_MODES.some(([k]) => k === m) ? m : 'sound';
  }

  function _htmlBriefing() {
    const on  = _s.daily_briefing;
    const dim = on ? '' : ' style="opacity:.45;pointer-events:none"';
    return `
      <div class="st-sect">
        <div class="st-plain-row">
          <div class="st-rb">
            <div class="st-rl"><i class="ic ic-bell" aria-hidden="true"></i> ${_T("Kunlik briefing","Кунлик брифинг","Ежедневная сводка","Daily Briefing")}</div>
            <div class="st-rs">${_T("Namoz, ob-havo, AQI, hadis","Намоз, об-ҳаво, AQI, ҳадис","Намаз, погода, AQI, хадис","Prayer, weather, AQI, hadith")}</div>
          </div>
          <div class="st-toggle${on ? ' on' : ''}" id="st-brief-tog"></div>
        </div>
        <div class="st-div"></div>
        <div class="st-plain-row"${dim}>
          <div class="st-rb">
            <div class="st-rl">⏰ ${_T("Vaqt","Вақт","Время","Time")}</div>
            <div class="st-rs">${_T("Mahalliy vaqt (default 04:00)","Маҳаллий вақт (default 04:00)","Местное время (по умолч. 04:00)","Local time (default 04:00)")}</div>
          </div>
          <input type="time" class="st-time-input" id="st-brief-time" value="${_s.briefing_time}">
        </div>
      </div>
      <div class="st-sect" style="margin-top:10px">
        <button class="st-send-btn ready" id="st-brief-save" style="width:100%;padding:13px">
          ${_T("Saqlash","Сақлаш","Сохранить","Save")}
        </button>
      </div>`;
  }

  function _bindBriefing(el) {
    const togEl = el.querySelector('#st-brief-tog');

    function _refreshDim() {
      const on  = _s.daily_briefing;
      const row = el.querySelector('#st-brief-time')?.closest('.st-plain-row');
      if (row) { row.style.opacity = on ? '' : '0.45'; row.style.pointerEvents = on ? '' : 'none'; }
    }

    togEl?.addEventListener('click', () => {
      const nv = !_s.daily_briefing;
      _persist('daily_briefing', nv);
      togEl.classList.toggle('on', nv);
      _refreshDim();
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });

    el.querySelector('#st-brief-time')?.addEventListener('change', e => {
      _persist('briefing_time', e.target.value);
    });

    el.querySelector('#st-brief-save')?.addEventListener('click', () => {
      const tg     = window.Telegram?.WebApp;
      const uid    = tg?.initDataUnsafe?.user?.id;
      const tzOff  = -new Date().getTimezoneOffset();
      const btn    = el.querySelector('#st-brief-save');
      if (btn) btn.textContent = _T('Saqlanmoqda...','Сақланмоқда...','Сохранение...','Saving...');

      const payload = {
        user_id:   uid || 0,
        enabled:   _s.daily_briefing,
        time:      _s.briefing_time,
        tz_offset: tzOff,
      };

      fetch('/api/user/daily-briefing', {
        method: 'POST',
        headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
      },
        body: JSON.stringify(payload),
      })
        .then(r => r.json())
        .then(data => {
          if (btn) btn.textContent = _T('Saqlash','Сақлаш','Сохранить','Save');
          if (data.ok) {
            _toast('✅ ' + _T("Saqlandi!","Сақланди!","Сохранено!","Saved!"));
            window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
          } else {
            _toast('❌ ' + (data.error || 'Error'));
          }
        })
        .catch(() => {
          if (btn) btn.textContent = _T('Saqlash','Сақлаш','Сохранить','Save');
          _toast('❌ ' + _T("Tarmoq xatosi","Тармоқ хатоси","Ошибка сети","Network error"));
        });

      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
    });
  }

  function _htmlCloudSync() {
    const online    = !!window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    const statusTxt = online ? _T("Bog'langan","Боғланган","Подключён",'Connected') + ' · ' + new Date().toLocaleDateString(_lang === 'uz_cyr' ? 'uz-Cyrl' : _lang) : _T('Offline rejim','Офлайн режим','Режим офлайн','Offline mode');
    const dotClr    = online ? 'var(--success)' : 'var(--accent)';
    return `
      <div class="st-sect">
        <div class="st-plain-row">
          <div class="st-rb">
            <div class="st-rl">${_T('Sinxronizatsiya holati','Синхронизация ҳолати','Статус синхронизации','Sync status')}</div>
            <div class="st-rs" id="st-sync-status">${statusTxt}</div>
          </div>
          <span id="st-sync-dot" style="width:8px;height:8px;border-radius:50%;background:${dotClr};flex-shrink:0"></span>
        </div>
        <div class="st-div"></div>
        <div class="st-contact-row" id="st-sync-btn">
          <div class="st-rb">
            <div class="st-rl">${_T("Qo'lda sinxronlash","Қўлда синхронлаш","Синхронизировать вручную",'Sync manually')}</div>
            <div class="st-rs">${_T('Sozlamalarni serverga yuborish','Созламаларни серверга юбориш','Отправить настройки на сервер','Send settings to server')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
      </div>`;
  }

  function _htmlContact() {
    return `
      <div class="st-sect" style="margin-bottom:12px">
        <div class="st-contact-row" id="st-report-btn">
          <div class="st-rb">
            <div class="st-rl">${_T('Xatolik haqida xabar berish','Хатолик ҳақида хабар бериш','Сообщить об ошибке','Report an error')}</div>
            <div class="st-rs">${_T('Bug yoki muammo haqida yozish','Баг ёки муаммо ҳақида ёзиш','Описать ошибку или проблему','Describe a bug or issue')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
        <div class="st-div"></div>
        <div class="st-contact-row" id="st-feedback-btn">
          <div class="st-rb">
            <div class="st-rl">${_T('Fikr bildirish / taklif yuborish','Фикр билдириш / таклиф юбориш','Оставить отзыв / предложение','Send feedback / suggestion')}</div>
            <div class="st-rs">${_T('Ilovani yaxshilashga yordam bering','Иловани яхшилашга ёрдам беринг','Помогите улучшить приложение','Help improve the app')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
        <div class="st-div"></div>
        <div class="st-contact-row" id="st-help-btn">
          <div class="st-rb">
            <div class="st-rl">${_T("Yordam so'rash","Ёрдам сўраш","Получить помощь",'Get help')}</div>
            <div class="st-rs">${_T("Qo'llanma va tez-tez so'raladigan savollar","Қўлланма ва тез-тез сўраладиган саволлар","Руководство и часто задаваемые вопросы",'Guide and FAQ')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
        <div class="st-div"></div>
        <div class="st-contact-row" id="st-tg-btn">
          <div class="st-rb">
            <div class="st-rl">Telegram support</div>
            <div class="st-rs">@islamtimeworldsupport</div>
          </div>
          <span class="st-arr">›</span>
        </div>
      </div>
      <div class="st-fb-card" id="st-fb-wrap" style="display:none;margin-bottom:12px"></div>`;
  }

  /* MISSIYA quote = the Prophet's sentence from HadeethEnc hadith 5354 (Sahih Muslim 1893),
     verbatim from each HadeethEnc translation (https://hadeethenc.com/api/v1/hadeeths/one/?language=<l>&id=5354).
     uz = HadeethEnc Cyrillic (uz_cyr) transliterated to the app's Uzbek Latin.
     No HadeethEnc text for 5354 in ms; fallbacks: kk/tg/ky -> ru (same pattern as duas.js), ms/ce/av -> en. */
  const MISSION_HADITH = {
    ar: 'مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ',
    en: 'Whoever guides to a good deed will get the same reward as the doer of that deed.',
    id: 'Siapa yang menunjukkan pada kebaikan, baginya pahala yang semisal dengan pahala orang yang melakukannya.',
    ur: 'جس نے نیکی کی طرف رہنمائی کی تو اس کو اس نیکی کا کام کرنے والے کے برابر اجر ملے گا۔',
    bn: 'যে ব্যক্তি কোন উত্তম বিষয়ে পথ প্রদর্শন করে, তার জন্য আমলকারীর সমান সাওয়াব রয়েছে।',
    fr: 'Quiconque indique un bien a la même récompense que celui qui l’accomplit.',
    hi: 'जिसने किसी अच्छे काम का मार्ग दिखाया, उसे उसके करने वाले के बराबर प्रतिफल मिलेगा।',
    fa: 'کسی که به خیری راهنمایی کند مانند اجر انجام دهنده‌اش را دارد',
    tr: 'Kim bir hayra (iyiliğe) vesile olursa o kimseye hayrı yapan kimsenin ecri gibi ecir vardır.',
    ru: 'Указавшему на нечто благое, (достанется) такая же награда, как и тому, кто совершит благое (дело).',
    uz: 'Kim bir yaxshilikka dalolat qilsa, unga qiluvchining ajri mislicha (ajr) beriladi.',
    uz_cyr: 'Ким бир яхшиликка далолат қилса, унга қилувчининг ажри мислича (ажр) берилади.',
    de: 'Wer auf Gutes hinweist, erhält den gleichen Lohn wie derjenige, der es tut.',
  };
  const MISSION_FALLBACK = { kk: 'ru', tg: 'ru', ky: 'ru', ms: 'en', ce: 'en', av: 'en' };
  function _missionHadith() {
    const key = MISSION_HADITH[_lang] ? _lang : (MISSION_FALLBACK[_lang] || 'en');
    return { text: MISSION_HADITH[key], href: `https://hadeethenc.com/${key === 'uz_cyr' ? 'uz' : key}/browse/hadith/5354` };
  }

  function _htmlAbout() {
    const mission = _missionHadith();
    const features = [
      _T('Aniq namoz vaqtlari',    'Аниқ намоз вақтлари',    'Точное время намаза',          'Accurate prayer times'),
      _T("Qibla yo'nalishi",       'Қибла йўналиши',          'Направление Киблы',            'Qibla direction'),
      _T('Yaqin masjidlar',        'Яқин масжидлар',          'Ближайшие мечети',             'Nearby mosques'),
      _T("Qur'on",                 "Қуръон",                  'Коран',                        'Quran'),
      _T('Hadis',                  'Ҳадис',                   'Хадис',                        'Hadith'),
      _T("Du'olar",                "Дуолар",                  'Дуа',                          "Du'as"),
      _T('Zikr va Salavot',        'Зикр ва Салавот',         'Зикр и Салавот',               'Dhikr & Salawat'),
      _T('Hijriy taqvim',          'Ҳижрий тақвим',           'Исламский календарь',          'Hijri calendar'),
      _T("Allohning 99 ismi",      'Аллоҳнинг 99 исми',       '99 имён Аллаха',               '99 Names of Allah'),
    ];

    return `
      <!-- Hero ─────────────────────────────────── -->
      <div class="ab-hero">
        <div class="ab-hero-topline"></div>
        <div class="ab-hero-crescent"><i class="ic ic-moon" aria-hidden="true"></i></div>
        <div class="ab-hero-name">IslamTimeWorldBot</div>
        <div class="ab-hero-tag">${_T(
          "Global Islomiy Ibodat va Turmush Platformasi",
          "Глобал Исломий Ибодат ва Турмуш Платформаси",
          "Глобальная исламская молитвенная платформа",
          "Global Islamic Prayer & Lifestyle Platform"
        )}</div>
        <div class="ab-hero-divider"></div>
        <div class="ab-hero-meta">
          <span><i class="ic ic-world" aria-hidden="true"></i>${PRODUCT_LANGS.length} ${_T('til','тил','языков','languages')}</span>
          <span><i class="ic ic-layout-grid" aria-hidden="true"></i>${features.length} ${_T('modul','модул','модулей','modules')}</span>
          <span>v1.0.12</span>
        </div>
      </div>

      <!-- Mission hadith ─────────────────────── -->
      <div class="ab-hadith-card">
        <div class="ab-hadith-lbl">${_T('MISSIYA','МИССИЯ','МИССИЯ','MISSION')}</div>
        <div class="ab-hadith-quote" dir="auto">"${mission.text}"</div>
        <div class="ab-hadith-ref">— <a href="${mission.href}" target="_blank" rel="noopener noreferrer">Sahih Muslim · 1893</a></div>
      </div>

      <!-- Stats grid ─────────────────────────── -->
      <div class="ab-stats-grid">
        <div class="ab-stat-box">
          <div class="ab-stat-num">${PRODUCT_LANGS.length}</div>
          <div class="ab-stat-lbl">${_T('Tillar','Тиллар','Языков','Languages')}</div>
        </div>
        <div class="ab-stat-box">
          <div class="ab-stat-num">${features.length}</div>
          <div class="ab-stat-lbl">${_T('Modullar','Модуллар','Модулей','Modules')}</div>
        </div>
        <div class="ab-stat-box ab-stat-box--blue">
          <div class="ab-stat-num ab-stat-num--sm">Telegram<br>WebApp</div>
          <div class="ab-stat-lbl">${_T('Platforma','Платформа','Платформа','Platform')}</div>
        </div>
        <div class="ab-stat-box ab-stat-box--green">
          <div class="ab-stat-num ab-stat-num--sm">Public<br>Beta</div>
          <div class="ab-stat-lbl">${_T('Holat','Ҳолат','Статус','Status')}</div>
        </div>
      </div>

      <!-- Purpose / Features ─────────────────── -->
      <div class="ab-feat-card">
        <div class="ab-feat-lbl">${_T('MAQSAD','МАҚСАД','ЦЕЛЬ','PURPOSE')}</div>
        <div class="ab-feat-desc">${_T(
          "IslamTimeWorldBot butun dunyo musulmonlariga quyidagilarda yordam beradi:",
          "IslamTimeWorldBot бутун дунё мусулмонларига қуйидагиларда ёрдам беради:",
          "IslamTimeWorldBot помогает мусульманам по всему миру:",
          "IslamTimeWorldBot helps Muslims around the world with:"
        )}</div>
        <div class="ab-feat-list">
          ${features.map(f => `
            <div class="ab-feat-item">
              <span class="ab-feat-bullet">•</span>
              <span class="ab-feat-text">${f}</span>
            </div>`).join('')}
        </div>
      </div>

      <!-- Developer ──────────────────────────── -->
      <div class="ab-dev-card">
        <div class="ab-dev-lbl">${_lang === 'ar'
          ? 'مؤسس وصاحب المشروع'
          : _T('ASOSCHI VA LOYIHA MUALLIFI','АСОСЧИ ВА ЛОЙИҲА МУАЛЛИФИ','ОСНОВАТЕЛЬ И АВТОР ПРОЕКТА','FOUNDER & PROJECT AUTHOR')
        }</div>
        <div class="ab-dev-name">Mumin Kuziev</div>
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:12px">
          <button type="button" class="ab-dev-handle" id="ab-dev-handle" style="display:inline-flex;align-items:center;gap:7px;padding:10px 14px;border:1px solid currentColor;border-radius:12px;background:transparent;color:var(--text);font-size:13px;text-decoration:none"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 2 2 10l7 3 3 7 3-5 5 4z"/></svg>Telegram</button>
          <button type="button" class="ab-dev-handle" id="ab-dev-wa" style="display:inline-flex;align-items:center;gap:7px;padding:10px 14px;border:1px solid currentColor;border-radius:12px;background:transparent;color:var(--text);font-size:13px;text-decoration:none"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 20l1-4a9 9 0 1 1 4 4z"/><path d="M9 8c-3 3 3 9 6 6l-2-2-1 1-3-3 1-1z"/></svg>WhatsApp</button>
        </div><div style="margin-top:9px;font-size:12px;color:var(--text)">@founder_mk</div>
      </div>

      <!-- Data sources ───────────────────────── -->
      <div class="ab-sources-card">
        <div class="ab-sources-lbl">${_T("MA'LUMOT MANBALARI","МАЪЛУМОТ МАНБАЛАРИ","ИСТОЧНИКИ ДАННЫХ","DATA SOURCES")}</div>
        <div class="ab-sources-list">
          Aladhan API &nbsp;·&nbsp; Al-Quran Cloud &nbsp;·&nbsp;
          HadeethEnc &nbsp;·&nbsp; OpenStreetMap &nbsp;·&nbsp;
          Open-Meteo &nbsp;·&nbsp; OpenAQ
        </div>
      </div>

      <!-- Legal links ────────────────────────── -->
      <div class="st-sect" style="margin-bottom:12px">
        <div class="st-contact-row" id="st-privacy-btn">
          <div class="st-rb">
            <div class="st-rl">${_T('Maxfiylik siyosati','Махфийлик сиёсати','Политика конфиденциальности','Privacy Policy')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
        <div class="st-div"></div>
        <div class="st-contact-row" id="st-terms-btn">
          <div class="st-rb">
            <div class="st-rl">${_T('Foydalanish shartlari','Фойдаланиш шартлари','Условия использования','Terms of Use')}</div>
          </div>
          <span class="st-arr">›</span>
        </div>
      </div>

      <!-- Footer ─────────────────────────────── -->
      <div class="ab-footer">${_T(
        "Butun dunyo muslim jamoasi uchun samimiyat bilan yaratilgan.",
        "Бутун дунё муслим жамоаси учун самимийлик билан яратилган.",
        "Создано с искренностью для мусульманской общины всего мира.",
        "Developed with sincerity for the global Muslim community."
      )}</div>`;
  }

  /* ── Privacy Policy & Terms — in-app pages ──────────────── */
  function _htmlLegalPage(which) {
    const isPrivacy = which === 'privacy';

    const TITLE = isPrivacy
      ? _T('Maxfiylik siyosati', 'Махфийлик сиёсати', 'Политика конфиденциальности', 'Privacy Policy')
      : _T('Foydalanish shartlari', 'Фойдаланиш шартлари', 'Условия использования', 'Terms of Use');

    const UPDATED = _T('Oxirgi yangilanish','Охирги янгиланиш','Последнее обновление','Last updated')
                  + ': 18.06.2026';

    const items = isPrivacy ? [
      _T(
        'Biz foydalanuvchilarning shaxsiy ma\'lumotlarini himoya qilishga katta e\'tibor beramiz.',
        'Биз фойдаланувчиларнинг шахсий маълумотларини ҳимоя қилишга катта эътибор берамиз.',
        'Мы уделяем особое внимание защите персональных данных пользователей.',
        'We place great importance on protecting the personal data of our users.'
      ),
      _T(
        'Lokatsiya ma\'lumotlari faqat namoz vaqtlari, qibla va yaqin masjidlarni aniqlash uchun ishlatiladi.',
        'Локация маълумотлари фақат намоз вақтлари, қибла ва яқин масжидларни аниқлаш учун ишлатилади.',
        'Данные о местоположении используются только для определения времени намаза, киблы и ближайших мечетей.',
        'Location data is used only to determine prayer times, qibla direction, and nearby mosques.'
      ),
      _T(
        'Shaxsiy ma\'lumotlar uchinchi tomonlarga sotilmaydi va berilmaydi.',
        'Шахсий маълумотлар учинчи томонларга сотилмайди ва берилмайди.',
        'Личные данные не продаются и не передаются третьим лицам.',
        'Personal data is not sold or shared with third parties.'
      ),
      _T(
        'Qur\'on, hadis va boshqa diniy ma\'lumotlardan foydalanish anonim tarzda amalga oshiriladi.',
        'Қуръон, ҳадис ва бошқа диний маълумотлардан фойдаланиш аноним тарзда амалга оширилади.',
        'Использование Корана, хадисов и других религиозных материалов осуществляется анонимно.',
        'Use of Quran, hadith, and other religious content is done anonymously.'
      ),
      _T(
        'Ilova faqat xizmat sifatini yaxshilash uchun zarur texnik ma\'lumotlarni saqlashi mumkin.',
        'Илова фақат хизмат сифатини яхшилаш учун зарур техник маълумотларни сақлаши мумкин.',
        'Приложение может хранить только технические данные, необходимые для улучшения качества сервиса.',
        'The app may only store technical data necessary for improving the quality of service.'
      ),
      _T(
        'Foydalanuvchi istalgan vaqtda ma\'lumotlarini o\'chirishni so\'rashi mumkin.',
        'Фойдаланувчи исталган вақтда маълумотларини ўчиришни сўраши мумкин.',
        'Пользователь может в любое время запросить удаление своих данных.',
        'Users may request deletion of their data at any time.'
      ),
    ] : [
      _T(
        'Ilova musulmonlarga kundalik ibodat va diniy amallarda yordam berish uchun yaratilgan.',
        'Илова мусулмонларга кундалик ибодат ва диний амалларда ёрдам бериш учун яратилган.',
        'Приложение создано для помощи мусульманам в ежедневных молитвах и религиозных практиках.',
        'The app is designed to help Muslims with daily prayers and religious practices.'
      ),
      _T(
        'Namoz vaqtlari va boshqa ma\'lumotlar ishonchli manbalardan olinadi, ammo foydalanuvchi mahalliy masjid e\'lonlarini ham tekshirishi tavsiya etiladi.',
        'Намоз вақтлари ва бошқа маълумотлар ишончли манбалардан олинади, аммо фойдаланувчи маҳаллий масжид эълонларини ҳам текшириши тавсия этилади.',
        'Время намаза и другие данные берутся из надёжных источников, однако рекомендуется также проверять объявления местной мечети.',
        'Prayer times and other data are taken from reliable sources, but users are advised to also check local mosque announcements.'
      ),
      _T(
        'Ilovadan noqonuniy yoki zararli maqsadlarda foydalanish taqiqlanadi.',
        'Иловадан ноқонуний ёки зарарли мақсадларда фойдаланиш тақиқланади.',
        'Использование приложения в незаконных или вредоносных целях запрещено.',
        'Use of the app for illegal or harmful purposes is prohibited.'
      ),
      _T(
        'Ilova tarkibidagi Qur\'on, hadis va diniy materiallarga hurmat bilan munosabatda bo\'lish talab etiladi.',
        'Илова таркибидаги Қуръон, ҳадис ва диний материалларга ҳурмат билан муносабатда бўлиш талаб этилади.',
        'К Корану, хадисам и другим религиозным материалам приложения необходимо относиться с уважением.',
        'The Quran, hadith, and religious materials within the app must be treated with respect.'
      ),
      _T(
        'Ilova xizmatlari vaqt-vaqti bilan yangilanishi yoki o\'zgartirilishi mumkin.',
        'Илова хизматлари вақт-вақти билан янгиланиши ёки ўзгартирилиши мумкин.',
        'Сервисы приложения могут периодически обновляться или изменяться.',
        'App services may be updated or changed from time to time.'
      ),
    ];

    const rows = items.map(text => `
      <div class="lp-item">
        <span class="lp-bullet">•</span>
        <span class="lp-text">${text}</span>
      </div>`).join('');

    const contactLabel = _T('Muallif','Муаллиф','Автор','Author');
    const contactRow = !isPrivacy ? `
      <div class="lp-contact">
        <span class="lp-contact-lbl">${contactLabel}:</span>
        <span class="lp-contact-val">Mumin Kuziev &nbsp;·&nbsp; @islamtimeworldsupport</span>
      </div>` : '';

    return `
      <div class="lp-hero">
        <div class="lp-icon">${isPrivacy ? '🔒' : '📜'}</div>
        <div class="lp-title">${TITLE}</div>
        <div class="lp-updated">${UPDATED}</div>
      </div>
      <div class="lp-body">
        ${rows}
        ${contactRow}
      </div>`;
  }

  /* ── Events ──────────────────────────────────────────────── */
  function _bindAll(el) {
    el.querySelector('#st-back')?.addEventListener('click', () => {
      if (_view === 'main')                        { window.App.navigate('screen-dashboard'); }
      else if (_view === 'privacy' || _view === 'terms') { _view = 'about'; _rebuild(); }
      else                                         { _view = 'main'; _loadS(); _rebuild(); }
    });

    if (_view === 'main') {
      el.querySelectorAll('.st-cat-card').forEach(card => {
        card.addEventListener('click', () => {
          _view = card.dataset.view;
          _rebuild();
          window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
        });
      });
      return;
    }

    if (_view === 'location')      _bindLocation(el);
    if (_view === 'prayer')        _bindPrayer(el);
    if (_view === 'langmazhab')    _bindLangMazhab(el);
    if (_view === 'interface')     _bindInterface(el);
    if (_view === 'notifications') _bindNotifications(el);
    if (_view === 'briefing')      _bindBriefing(el);
    if (_view === 'cloudsync')     _bindCloudSync(el);
    if (_view === 'contact')       _bindContact(el);
    if (_view === 'about')         _bindAbout(el);
    if (_view === 'privacy')       { /* no interactive elements */ }
    if (_view === 'terms')         { /* no interactive elements */ }
  }

  /* ── Sub-screen binders ──────────────────────────────────── */
  function _bindLocation(el) {
    el.querySelector('#st-loc-ref')?.addEventListener('click', () => {
      const txt = el.querySelector('#st-loc-txt');
      if (txt) txt.textContent = _T('Aniqlanmoqda...','Аниқланмоқда...','Определяется...','Detecting...');
      const tg = window.Telegram?.WebApp;
      if (tg?.LocationManager) {
        tg.LocationManager.getLocation(res => {
          if (Number.isFinite(res?.latitude) && Number.isFinite(res?.longitude)) {
            localStorage.setItem('islamtime_last_lat', res.latitude);
            localStorage.setItem('islamtime_last_lon', res.longitude);
            window.CityPicker?.markGps();
            window.ThemeEngine?.setLocation(res.latitude, res.longitude, { force: true });
            if (txt) txt.textContent = `${res.latitude.toFixed(4)}, ${res.longitude.toFixed(4)}`;
          } else { if (txt) txt.textContent = _T("Aniqlab bo'lmadi","Аниқлаб бўлмади","Не удалось определить",'Could not detect'); }
        });
      } else if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
          localStorage.setItem('islamtime_last_lat', pos.coords.latitude);
          localStorage.setItem('islamtime_last_lon', pos.coords.longitude);
          window.CityPicker?.markGps();
          window.ThemeEngine?.setLocation(pos.coords.latitude, pos.coords.longitude, { force: true });
          if (txt) txt.textContent = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
        }, () => { if (txt) txt.textContent = _T('Ruxsat berilmagan','Рухсат берилмаган','Доступ запрещён','Permission denied'); });
      }
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
    });

    el.querySelector('#st-gps-tog')?.addEventListener('click', () => {
      const nv = !_s.gps; _persist('gps', nv);
      el.querySelector('#st-gps-tog')?.classList.toggle('on', nv);
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });
  }

  function _bindPrayer(el) {
    el.querySelector('#st-method')?.addEventListener('change', e => {
      _persist('method', parseInt(e.target.value));
      _toast('✅ ' + _T('Namoz usuli saqlandi','Намоз усули сақланди','Метод намаза сохранён','Prayer method saved'));
      window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
    });
  }

  function _bindLangMazhab(el) {
    el.querySelector('#st-change-lang')?.addEventListener('click', () => {
      LanguageScreen.render();
      window.App.navigate('screen-language');
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });
    el.querySelector('#st-change-mazhab')?.addEventListener('click', () => {
      MazhabScreen.load();
      window.App.navigate('screen-mazhab');
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });
  }

  function _bindInterface(el) {
    el.querySelectorAll('.st-tema-row').forEach(row => {
      row.addEventListener('click', () => {
        const key = row.dataset.theme;
        window.ThemeEngine?.setMode(key);
        _s.theme = key;
        el.querySelectorAll('.st-tema-row').forEach(r => {
          const on = r.dataset.theme === key;
          r.setAttribute('aria-checked', String(on));
          r.tabIndex = on ? 0 : -1;
          r.querySelector('.st-theme-indicator').textContent = on ? '✓' : '';
        });
        const source = el.querySelector('#st-theme-source');
        if (source) source.textContent = _themeSource();
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
      row.addEventListener('keydown', event => {
        const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const rows = Array.from(el.querySelectorAll('.st-tema-row'));
        const current = rows.indexOf(row);
        const rtl = document.documentElement.dir === 'rtl';
        const backwards = event.key === 'ArrowUp' || event.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : (current + (backwards ? -1 : 1) + rows.length) % rows.length;
        rows[next].click();
        rows[next].focus();
      });
    });
  }

  function _saveNotifToServer(enabled) {
    const uid = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (!uid) return;
    const tzOff = -new Date().getTimezoneOffset();
    let prefs = {};
    try { prefs = JSON.parse(localStorage.getItem('islamtime_notif_v1') || '{}'); } catch {}
    const timing = {};
    ['fajr','dhuhr','asr','maghrib','isha'].forEach(k => {
      timing[k] = parseInt(prefs['timing_' + k] || '0', 10);
    });
    fetch('/api/user/notifications', {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
      },
      body:    JSON.stringify({
        user_id:   uid,
        enabled:   enabled ? 1 : 0,
        timing,
        tz_offset: tzOff,
        mode:      _notifMode(),
      }),
    }).catch(() => {});
  }

  function _saveBriefingToServerSilent() {
    const uid = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (!uid) return;
    const tzOff = -new Date().getTimezoneOffset();
    fetch('/api/user/daily-briefing', {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
      },
      body:    JSON.stringify({
        user_id:   uid,
        enabled:   _s.daily_briefing,
        time:      _s.briefing_time,
        tz_offset: tzOff,
      }),
    }).catch(() => {});
  }

  function _bindNotifications(el) {
    [
      { id:'st-push-tog',   k:'push'   },
      { id:'st-ayah-tog',   k:'ayah'   },
      { id:'st-hadith-tog', k:'hadith' },
      { id:'st-dua-tog',    k:'dua'    },
    ].forEach(({ id, k }) => {
      el.querySelector(`#${id}`)?.addEventListener('click', () => {
        const nv = !_s[k]; _persist(k, nv);
        el.querySelector(`#${id}`)?.classList.toggle('on', nv);
        if (k === 'push') _saveNotifToServer(nv);
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
      });
    });

    el.querySelectorAll('[data-notif-mode]').forEach(row => {
      row.addEventListener('click', () => {
        const mode = row.dataset.notifMode;
        const prefs = _notifPrefs(); prefs.mode = mode;
        localStorage.setItem('islamtime_notif_v1', JSON.stringify(prefs));
        el.querySelectorAll('[data-notif-mode]').forEach(r => {
          const on = r.dataset.notifMode === mode;
          r.setAttribute('aria-checked', String(on));
          r.querySelector('.st-theme-indicator').textContent = on ? '✓' : '';
        });
        window.IslamNative?.setNotificationMode?.(mode);
        if (_s.push) _saveNotifToServer(true);
        window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
      });
    });
  }

  function _bindCloudSync(el) {
    el.querySelector('#st-sync-btn')?.addEventListener('click', () => {
      const txt = el.querySelector('#st-sync-status');
      const dot = el.querySelector('#st-sync-dot');
      if (txt) txt.textContent = _T('Sinxronlanmoqda...','Синхронланмоқда...','Синхронизация...','Syncing...');
      if (dot) dot.style.background = 'var(--accent)';
      try {
        window.Telegram?.WebApp?.sendData(JSON.stringify({
          action:'sync_settings', lang:_s.lang, mazhab:_s.mazhab, method:_s.method,
        }));
      } catch (_) {}
      setTimeout(() => {
        if (txt) txt.textContent = _T('Muvaffaqiyatli sinxronlandi','Муваффақиятли синхронланди','Успешно синхронизировано','Successfully synced');
        if (dot) dot.style.background = 'var(--success)';
        _toast('✅ ' + _T('Sozlamalar sinxronlandi','Созламалар синхронланди','Настройки синхронизированы','Settings synced'));
      }, 800);
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
    });
  }

  function _bindContact(el) {
    el.querySelector('#st-report-btn')?.addEventListener('click',
      () => _openFeedback(el, _T('Xato yoki muammoni tasvirlab bering...','Хато ёки муаммони тасвирлаб беринг...','Опишите ошибку или проблему...','Describe the error or issue...')));
    el.querySelector('#st-feedback-btn')?.addEventListener('click',
      () => _openFeedback(el, _T('Taklif yoki fikringizni yozing...','Таклиф ёки фикрингизни ёзинг...','Напишите ваш отзыв или предложение...','Write your feedback or suggestion...')));
    el.querySelector('#st-help-btn')?.addEventListener('click', () => {
      _toast(_T('Yordam uchun: @islamtimeworldsupport','Ёрдам учун: @islamtimeworldsupport','Помощь: @islamtimeworldsupport','Help: @islamtimeworldsupport'));
    });
    el.querySelector('#st-tg-btn')?.addEventListener('click', () => {
      const tg = window.Telegram?.WebApp;
      if (tg?.openTelegramLink) tg.openTelegramLink('https://t.me/islamtimeworldsupport');
      else window.open('https://t.me/islamtimeworldsupport', '_blank');
    });
  }

  function _bindAbout(el) {
    const openContact = (url, telegram) => {
      const tg = window.Telegram?.WebApp;
      if (telegram && tg?.openTelegramLink) tg.openTelegramLink(url);
      else if (tg?.openLink) tg.openLink(url);
      else window.open(url, '_blank');
    };
    el.querySelector('#ab-dev-handle')?.addEventListener('click', () => openContact('https://t.me/founder_mk', true));
    el.querySelector('#ab-dev-wa')?.addEventListener('click', () => openContact('https://wa.me/48698528066', false));
    el.querySelector('#st-privacy-btn')?.addEventListener('click', () => {
      _view = 'privacy'; _rebuild();
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });
    el.querySelector('#st-terms-btn')?.addEventListener('click', () => {
      _view = 'terms'; _rebuild();
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    });
  }

  /* ── Inline feedback form ────────────────────────────────── */
  function _openFeedback(el, placeholder) {
    const wrap = el.querySelector('#st-fb-wrap');
    if (!wrap) return;
    wrap.style.display = 'block';
    wrap.innerHTML = `
      <textarea class="st-textarea" id="st-fb-txt"
        placeholder="${placeholder}" rows="4"></textarea>
      <button class="st-send-btn" id="st-send-btn">${_T('Yuborish →','Юбориш →','Отправить →','Send →')}</button>`;
    wrap.scrollIntoView({ behavior:'smooth', block:'nearest' });

    let msg = '';
    const fbTxt  = wrap.querySelector('#st-fb-txt');
    const sendBtn = wrap.querySelector('#st-send-btn');

    fbTxt?.addEventListener('input', e => {
      msg = e.target.value;
      sendBtn?.classList.toggle('ready', !!msg.trim());
    });

    sendBtn?.addEventListener('click', () => {
      if (!msg.trim()) return;
      wrap.innerHTML = `
        <div class="st-sent-wrap">
          <div class="st-sent-ic">✅</div>
          <div class="st-sent-title">${_T('Xabar yuborildi!','Хабар юборилди!','Сообщение отправлено!','Message sent!')}</div>
          <div class="st-sent-sub">${_T('Tez orada javob beramiz','Тез орада жавоб берамиз','Мы ответим в ближайшее время','We will respond soon')}</div>
          <button class="st-sent-again" id="st-close-fb">${_T('Yopish','Ёпиш','Закрыть','Close')}</button>
        </div>`;
      wrap.querySelector('#st-close-fb')?.addEventListener('click', () => {
        wrap.style.display = 'none';
      });
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    });

    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
  }

  /* ── Toast ───────────────────────────────────────────────── */
  function _toast(msg) {
    let t = document.querySelector('.st-toast');
    if (t) t.remove();
    t = document.createElement('div');
    t.className = 'st-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => {
      t.classList.add('show');
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2000);
    });
  }

  document.addEventListener('islamtime:themechange', () => {
    const source = document.getElementById('st-theme-source');
    if (source) source.textContent = _themeSource();
  });

  return { render, load };
})();
