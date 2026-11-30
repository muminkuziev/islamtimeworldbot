/* ═══════════════════════════════════════════════════════════════
   Zikr & Salavot Screen — Premium Tasbeh UI
   ═══════════════════════════════════════════════════════════════ */

const DhikrScreen = (function () {

  const GOLD   = '#16794A', GOLDD = '#0F5C39', GOLDL = '#CFEEDD';
  const NAVY   = '#FFFFFF';
  const CREAM  = '#16212B';
  const CREAMD = 'rgba(22,33,43,.55)';
  const CREAMM = 'rgba(22,33,43,.28)';
  const GREEN  = '#4fcfa0';
  const RED    = '#e05555';
  const BLUE   = '#5b9bd5';
  const PURPLE = '#c084fc';

  const ZIKIRLAR = [
    { id:'k5', ar:'أَسْتَغْفِرُ اللّٰهُ',            tr:'Astaghfirullah',           uz:"Allohdan mag'firat so'rayman",      uz_cyr:'Аллоҳдан мағфират сўрайман',       ru:'Прошу прощения у Аллаха',          en:"I seek forgiveness from Allah",     kk:'Аллаhdан жарылқауын тілеймін',  tg:'Аз Аллоҳ омурзиш мехоҳам',          ky:'Аллахтан кечирим сурайм',           de:'Ich suche Vergebung bei Allah',       fr:'Je demande pardon à Allah',           idMeaning:'Aku memohon ampun kepada Allah',  hi:'मैं अल्लाह से माफ़ी माँगता हूँ', ur:'میں اللہ سے مغفرت مانگتا ہوں',    t:100, c:RED,    ms:[33,66,100], ref:'Bukhari 6307' },
    { id:'k7', ar:'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ',  tr:'Subhanallah wa bihamdihi', uz:'Alloh pokdir va hamd Uniki',         uz_cyr:'Аллоҳ покдир ва ҳамд Уники',        ru:'Аллах пречист, и Ему вся хвала',   en:'Allah is pure and all praise is His', kk:'Алла пәк және Оған мадақ',      tg:'Аллоҳ пок аст ва ҳамд Уро',         ky:'Алла таза жана Ага мактоо',         de:'Allah ist rein, aller Lobpreis Ihm',  fr:'Allah est pur, toute louange Lui',    idMeaning:'Allah Maha Suci, segala puji-Nya', hi:'अल्लाह पवित्र, सारी प्रशंसा उसकी', ur:'اللہ پاک ہے، تمام تعریف اسی کی',  t:100, c:GREEN,  ms:[33,66,100], ref:'Bukhari 6405' },
    { id:'k2', ar:'الْحَمْدُ لِلّٰهِ',               tr:'Alhamdulillah',            uz:'Barcha hamdlar Allohga xos',         uz_cyr:'Барча ҳамдлар Аллоҳга хос',        ru:'Вся хвала принадлежит Аллаху',     en:'All praise belongs to Allah',       kk:'Барлық мадақ Аллаhқа тиесілі',  tg:'Ҳамду Ситоиш Аллоҳро',              ky:'Бардык мактоо Аллахка тиешелүү',    de:'Aller Lobpreis gehört Allah',         fr:'Toute louange appartient à Allah',    idMeaning:'Segala puji milik Allah',         hi:'सारी प्रशंसा अल्लाह के लिए',     ur:'تمام تعریف اللہ کے لیے',          t:33,  c:BLUE,   ms:[11,22,33],  ref:'Muslim 2137' },
    { id:'k3', ar:'اللّٰهُ أَكْبَرُ',                tr:'Allahu Akbar',             uz:"Alloh eng Ulug'dir",                 uz_cyr:"Аллоҳ энг Улуғдир",               ru:'Аллах Велик',                      en:'Allah is the Greatest',             kk:'Алла ең Ұлы',                   tg:'Аллоҳ бузургтарин аст',              ky:'Аллах эң Улуу',                     de:'Allah ist am Größten',                fr:'Allah est le Plus Grand',             idMeaning:'Allah Maha Besar',                hi:'अल्लाह सबसे महान है',             ur:'اللہ سب سے بڑا ہے',               t:34,  c:GOLD,   ms:[17,34],     ref:'Bukhari 6406' },
    { id:'k4', ar:'لَا إِلٰهَ إِلَّا اللّٰهُ',       tr:'La ilaha illallah',        uz:"Allohdan boshqa haqiqiy iloh yo'q", uz_cyr:"Аллоҳдан бошқа ҳақиқий илоҳ йўқ", ru:'Нет божества, кроме Аллаха',       en:'There is no true god but Allah',    kk:'Аллаhтан басқа шын Құдай жоқ',  tg:'Худое ҷуз Аллоҳ нест',               ky:'Аллахтан башка чыныгы кудай жок',   de:'Keine wahre Gottheit außer Allah',    fr:"Il n'y a pas de vraie divinité sauf Allah", idMeaning:'Tidak ada tuhan sejati selain Allah', hi:'अल्लाह के अलावा कोई सच्चा ईश्वर नहीं', ur:'اللہ کے سوا کوئی سچا معبود نہیں', t:100, c:PURPLE, ms:[33,66,100], ref:'Muslim 2693' },
  ];

  function _T(lat, cyr, ru, en) { return _resolveT(lat, cyr, ru, en, _lang); }
  function _zUz(z) {
    if (_lang === 'ce' || _lang === 'av') {
      return globalThis.CAUCASUS_CONTENT?.dhikr?.[z.id]?.[_lang] || t('translation_unavailable', _lang);
    }
    const value = _lang === 'id' ? z.idMeaning : z[_lang];
    return typeof value === 'string' && _lang !== 'tr' ? value : t('translation_unavailable', _lang);
  }

  const LS      = 'dhikr_counts_v3';
  const LS_PREF = 'dhikr_prefs_v1';

  let _lang     = 'uz';
  let _view     = 'list';
  let _zikr     = null;
  let _cnt      = 0;
  let _vib      = true;
  let _snd      = false;
  let _modal    = null;
  let _audioCtx = null;
  let _listFilter = 'all';
  let _search = '';

  /* ── localStorage ─────────────────────────────────────────────────────── */
  function _counts() {
    try {
      const counts = JSON.parse(localStorage.getItem(LS) || '{}');
      if (!counts || typeof counts !== 'object' || Array.isArray(counts)) return {};
      let changed = false;
      for (const zikr of ZIKIRLAR) {
        // Older records reused `id` for the Indonesian meaning. Keep those
        // saved entries and copy their value only when no canonical count exists.
        const legacy = counts[zikr.idMeaning];
        if (!Object.prototype.hasOwnProperty.call(counts, zikr.id) &&
            Number.isFinite(legacy) && legacy >= 0) {
          counts[zikr.id] = legacy;
          changed = true;
        }
      }
      if (changed) {
        try { localStorage.setItem(LS, JSON.stringify(counts)); } catch {}
      }
      return counts;
    } catch { return {}; }
  }
  function _addCnt(id) { const c=_counts(); c[id]=(c[id]||0)+1; try{localStorage.setItem(LS,JSON.stringify(c));}catch{} }

  function _loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(LS_PREF) || '{}');
      _vib = p.vib !== false;   /* default: true  */
      _snd = p.snd === true;    /* default: false */
    } catch (_) { _vib = true; _snd = false; }
  }
  function _savePrefs() {
    try { localStorage.setItem(LS_PREF, JSON.stringify({ vib: _vib, snd: _snd })); } catch (_) {}
  }

  /* ── Audio (Web Audio API) ─────────────────────────────────────────────── */
  function _getCtx() {
    try {
      if (!_audioCtx || _audioCtx.state === 'closed')
        _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (_audioCtx.state === 'suspended') _audioCtx.resume();
      return _audioCtx;
    } catch (_) { return null; }
  }

  function _playSound(milestone) {
    const ctx = _getCtx();
    if (!ctx) return;
    try {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t = ctx.currentTime;
      osc.type = 'sine';
      if (milestone) {
        /* Completion: rising two-tone ding */
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.07);
        osc.frequency.exponentialRampToValueAtTime(660, t + 0.16);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.start(t);
        osc.stop(t + 0.24);
      } else {
        /* Normal tap: soft low click */
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(340, t + 0.07);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.start(t);
        osc.stop(t + 0.08);
      }
    } catch (_) {}
  }

  /* ── Vibration ─────────────────────────────────────────────────────────── */
  function _vibrate(milestone) {
    /* Native Capacitor has the most reliable vibration path on Android.
       Telegram uses its own haptic API; navigator.vibrate is a browser fallback. */
    try {
      if (window.Capacitor?.isNativePlatform?.() && window.IslamHaptics?.vibrate) {
        window.IslamHaptics.vibrate(!!milestone);
        return true;
      }
      const tg = window.Telegram?.WebApp?.HapticFeedback;
      if (tg?.impactOccurred && window.Telegram?.WebApp?.initData) {
        tg.impactOccurred(milestone ? 'heavy' : 'medium');
        return true;
      }
      if (typeof navigator.vibrate === 'function') {
        return navigator.vibrate(milestone ? [60, 40, 60] : 45);
      }
    } catch (_) { /* Device may have disabled haptics in OS settings. */ }
    return false;
  }

  /* ── Entry points ──────────────────────────────────────────────────────── */
  function render() {
    _lang = window.App?.state?.lang || 'uz';
    _loadPrefs();
    _view = 'list'; _zikr = null; _cnt = 0; _modal = null;
    const el = document.getElementById('screen-dhikr');
    if (!el) return;
    el.innerHTML = _listHTML();
    _bindList(el);
  }

  function load(lang) {
    _lang = lang;
    _loadPrefs();
    const el = document.getElementById('screen-dhikr');
    if (!el) return;
    if (_view === 'tasbeh' && _zikr) { el.innerHTML = _tasbehHTML(); _bindTasbeh(el); }
    else { _view = 'list'; el.innerHTML = _listHTML(); _bindList(el); }
  }

  /* ── List view ─────────────────────────────────────────────────────────── */
  function _listHTML() {
    const counts = _counts();
    // Legacy entries remain in storage but must not duplicate the visible total.
    const total  = ZIKIRLAR.reduce((sum, zikr) => sum + (counts[zikr.id] || 0), 0);
    const circ   = 2 * Math.PI * 17;

    const visible = ZIKIRLAR.filter(z => {
      const cnt = counts[z.id] || 0;
      const matchesState = _listFilter === 'all' || (_listFilter === 'done' && cnt >= z.t);
      const needle = _search.trim().toLocaleLowerCase();
      const haystack = [z.ar, z.tr, _zUz(z), z.ref].join(' ').toLocaleLowerCase();
      return matchesState && (!needle || haystack.includes(needle));
    });
    const rows = visible.map(z => {
      const cnt  = counts[z.id] || 0;
      const done = cnt >= z.t;
      const dash = (Math.min(cnt / z.t, 1) * circ).toFixed(2);
      return `
        <div class="zk-row${done ? ' zk-row-done' : ''}" data-id="${z.id}" role="button" tabindex="0">
          <div class="zk-mini-ring">
            <svg width="40" height="40" style="transform:rotate(-90deg);position:absolute;inset:0">
              <circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="3"/>
              <circle cx="20" cy="20" r="17" fill="none"
                stroke="${done ? GREEN : z.c}" stroke-width="3" stroke-linecap="round"
                stroke-dasharray="${dash} ${circ.toFixed(2)}"/>
            </svg>
            <span class="zk-mini-num" style="color:${done ? GREEN : z.c}">${done ? '✓' : cnt}</span>
          </div>
          <div class="zk-info">
            <div class="zk-ar-row${done ? ' zk-done-text' : ''}">${z.ar}</div>
            <div class="zk-tr-row" style="color:${z.c}">${z.tr}</div>
            <div class="zk-sub">×${z.t} · ${done ? '✓ ' + _T('Bajarildi','Бажарилди','Выполнено','Done') : `${z.t - cnt} ${_T('qoldi','қолди','осталось','left')}`} · <span class="zk-ref">📚 ${z.ref}</span></div>
          </div>
          <div class="zk-row-ico">📿</div>
        </div>`;
    }).join('');

    return `
      <div class="zk-screen">
        <div class="zk-hdr">
          <img class="zk-hdr-photo" src="assets/landing/hero-bg.webp" alt="Masjid al-Haram" loading="eager">
          <div class="zk-hdr-tile"></div>
          <div class="zk-hdr-ov"></div>
          <div class="zk-hdr-cnt">
            <div class="zk-hdr-top">
              <button class="zk-back" id="zk-back">← ${_T('Menyu','Меню','Меню','Menu')}</button>
              ${total > 0 ? `<div class="zk-today-badge">
                <span class="zk-today-lbl">${_T('Bugun:','Бугун:','Сегодня:','Today:')}</span>
                <span class="zk-today-num">${total}</span>
              </div>` : '<div></div>'}
            </div>
            <div class="zk-h-title">${_T('Zikr va Salovot','Зикр ва Саловот','Зикр и салават','Dhikr & Salawat')}</div>
            <div class="zk-h-ar">الأذكار والصلاة على النبي</div>
            <div class="section-quran-verse" data-quran-verse="33:41"></div>
          </div>
        </div>
        <div class="zk-list-body">
          <div class="zk-list-tools">
            <div class="zk-list-tabs" role="tablist">
              <button type="button" class="zk-list-tab${_listFilter === 'all' ? ' active' : ''}" data-filter="all">${_T('Barchasi','Барчаси','Все','All')}</button>
              <button type="button" class="zk-list-tab${_listFilter === 'done' ? ' active' : ''}" data-filter="done">${_T('Bajarilgan','Бажарилган','Выполнено','Completed')}</button>
            </div>
            <label class="zk-list-search"><span aria-hidden="true">⌕</span><input id="zk-search" type="search" value="${_search.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" placeholder="${_T('Zikr qidirish...','Зикр қидириш...','Поиск зикра...','Search dhikr...')}" autocomplete="off"></label>
          </div>
          <div class="zk-list-hint">${_T('ZIKRNI BOSING — TASBEH REJIMI OCHILADI','ЗИКРНИ БОСИНГ — ТАСБЕҲ РЕЖИМИ ОЧИЛАДИ','НАЖМИТЕ НА ЗИКР — ОТКРОЕТСЯ РЕЖИМ ТАСБИХ','TAP DHIKR — TASBIH MODE OPENS')}</div>
          ${rows}
        </div>
      </div>`;
  }

  function _bindList(el) {
    el.querySelector('#zk-back')?.addEventListener('click', () => window.App.navigate('screen-dashboard'));
    el.querySelectorAll('.zk-list-tab').forEach(btn => btn.addEventListener('click', () => {
      _listFilter = btn.dataset.filter; el.innerHTML = _listHTML(); _bindList(el);
    }));
    el.querySelector('#zk-search')?.addEventListener('input', e => {
      _search = e.target.value; el.innerHTML = _listHTML(); _bindList(el);
      const input = el.querySelector('#zk-search'); if (input) { input.focus(); input.setSelectionRange(_search.length, _search.length); }
    });
    el.querySelectorAll('.zk-row').forEach(row => {
      row.addEventListener('click', () => {
        _zikr = ZIKIRLAR.find(z => z.id === row.dataset.id);
        _cnt = 0; _modal = null; _view = 'tasbeh';
        el.innerHTML = _tasbehHTML();
        _bindTasbeh(el);
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
      });
    });
  }

  /* ── SVG Ring ──────────────────────────────────────────────────────────── */
  function _ringHTML(cnt, max) {
    const S    = 200;
    const r    = (S - 20) / 2;
    const circ = 2 * Math.PI * r;
    const dash = (Math.min(cnt / max, 1) * circ).toFixed(2);
    return `
      <div style="position:relative;width:${S}px;height:${S}px;flex-shrink:0">
        <div style="position:absolute;inset:-4px;border-radius:50%;
          box-shadow:0 0 40px rgba(22,121,74,.13),0 0 80px rgba(22,121,74,.07);pointer-events:none"></div>
        <svg viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" style="transform:rotate(-90deg);position:absolute;inset:0">
          <defs>
            <linearGradient id="zkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stop-color="${GOLDD}"/>
              <stop offset="50%"  stop-color="${GOLD}"/>
              <stop offset="100%" stop-color="${GOLDL}"/>
            </linearGradient>
            <filter id="zkGlow">
              <feGaussianBlur stdDeviation="3" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <circle cx="${S/2}" cy="${S/2}" r="${r}" fill="none"
            stroke="rgba(255,255,255,.06)" stroke-width="10"/>
          <circle id="zk-arc" cx="${S/2}" cy="${S/2}" r="${r}" fill="none"
            stroke="url(#zkGrad)" stroke-width="10" stroke-linecap="round"
            stroke-dasharray="${dash} ${circ.toFixed(2)}"
            filter="url(#zkGlow)"
            style="transition:stroke-dasharray .25s cubic-bezier(.4,0,.2,1)"/>
        </svg>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
          <div class="zk-big-num" id="zk-num">${cnt}</div>
          <div style="font-size:16px;color:${CREAMD};margin-top:4px;font-family:'Inter',sans-serif;letter-spacing:-.5px">/ ${max}</div>
        </div>
      </div>`;
  }

  /* ── Milestone Line ────────────────────────────────────────────────────── */
  function _msHTML(cnt, ms, max) {
    const pct    = Math.min(cnt / max * 100, 100).toFixed(1);
    const labels = ms.length === 3 ? [_T('Birinchi','Биринчи','Первый','First'), _T('Ikkinchi','Иккинчи','Второй','Second'), _T('Mukammal','Мукаммал','Отлично','Done')]
                 : ms.length === 2 ? [_T('Yarim','Ярим','Половина','Halfway'), _T('Mukammal','Мукаммал','Отлично','Done')] : [_T('Maqsad','Мақсад','Цель','Goal')];
    const dots = ms.map(m => {
      const p = (m / max * 100).toFixed(1);
      const ok = cnt >= m;
      return `<div style="position:absolute;left:${p}%;top:50%;transform:translate(-50%,-50%);
        width:12px;height:12px;border-radius:50%;z-index:2;transition:all .3s;
        background:${ok ? GOLD : 'rgba(255,255,255,.15)'};
        border:2px solid ${ok ? GOLDL : 'rgba(255,255,255,.2)'};
        box-shadow:${ok ? `0 0 8px ${GOLD}` : 'none'}"></div>`;
    }).join('');
    const lbls = ms.map((m, i) => {
      const p  = (m / max * 100).toFixed(1);
      const ok = cnt >= m;
      return `<div style="position:absolute;left:${p}%;transform:translateX(-50%);text-align:center;top:8px">
        <div style="font-size:8px;font-weight:700;color:${ok?GOLD:CREAMM};font-family:'Inter',sans-serif;white-space:nowrap">${m}</div>
        <div style="font-size:7px;color:${CREAMM};font-family:'Inter',sans-serif;white-space:nowrap">${labels[i]}</div>
      </div>`;
    }).join('');
    return `
      <div style="width:100%;padding:0 4px">
        <div style="position:relative;height:3px;background:rgba(255,255,255,.08);border-radius:2px;margin-bottom:8px">
          <div id="zk-ms-fill" style="position:absolute;left:0;top:0;width:${pct}%;height:100%;
            background:linear-gradient(90deg,${GOLDD},${GOLD});border-radius:2px;transition:width .3s"></div>
          ${dots}
        </div>
        <div style="position:relative;height:22px">${lbls}</div>
      </div>`;
  }

  /* ── Modal ─────────────────────────────────────────────────────────────── */
  function _modalHTML(val, target) {
    const fin = val === target;
    return `
      <div class="zk-modal-bg" id="zk-modal">
        <div class="zk-modal-box" id="zk-modal-box">
          <div class="zk-modal-medal">✅</div>
          <div class="zk-modal-title">${_T('Tabriklaymiz!','Табриклаймиз!','Поздравляем!','Congratulations!')}</div>
          <div class="zk-modal-sub">${fin ? _T('Siz maqsadga yetdingiz!','Сиз мақсадга етдингиз!','Вы достигли цели!','You reached your goal!') : `${_T('Siz','Сиз','Вы','You')} ${val}-${_T('maqsadga yetdingiz!','мақсадга етдингиз!','-я цель достигнута!',' goal reached!')}`}</div>
          <div class="zk-modal-dua">${_T('Alloh qabul qilsin','Аллоҳ қабул қилсин','Да примет Аллах','May Allah accept')} 🤲</div>
          <button class="zk-modal-btn" id="zk-m-cont">${fin ? '✨ ' + _T('Yana bir marta','Яна бир марта','Ещё раз','Again') : '▶ ' + _T('Davom etish','Давом этиш','Продолжить','Continue')}</button>
          ${fin ? `<button class="zk-modal-btn2" id="zk-m-end">✓ ${_T('Tugatish','Тугатиш','Завершить','Finish')}</button>` : ''}
        </div>
      </div>`;
  }


  function _goalText(uz, ru, en) { return _lang === 'ru' ? ru : _lang === 'uz' || _lang === 'uz_cyr' ? uz : en; }
  const GOAL_KEY = 'istighfar_personal_v1';
  let goalState;
  function _goalDay() { const d = new Date(); return [d.getFullYear(), d.getMonth()+1, d.getDate()].join('-'); }
  function _goalLoad() {
    try { const s = JSON.parse(localStorage.getItem(GOAL_KEY)); if (s && Number.isSafeInteger(s.target) && s.target > 0 && Number.isSafeInteger(s.total) && s.total >= 0 && s.days && typeof s.days === 'object') return s; } catch {}
    return {target:100000,total:0,daily:1000,days:{}};
  }
  function _goalSave() { try { localStorage.setItem(GOAL_KEY, JSON.stringify(goalState)); return true; } catch { return false; } }
  function _goalHTML() {
    const s = goalState, today = s.days[_goalDay()] || 0, pct = Math.min(100,100*s.total/s.target);
    const T = _goalText;
    return `<div class="zk-personal" style="text-align:center;padding:8px 16px 20px;color:var(--text)">
      <div style="display:flex;justify-content:center;gap:12px;margin:4px 0 12px">
      <label style="flex:1;font-size:12px;color:var(--text-2)">${T("Jami maqsad","Общая цель","Total goal")}<input id="ig-target" type="number" min="1" max="100000000" value="${s.target}" style="display:block;width:100%;box-sizing:border-box;text-align:center;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:8px"></label>
      <label style="flex:1;font-size:12px;color:var(--text-2)">${T("Kunlik maqsad","Цель на день","Daily goal")}<input id="ig-daily" type="number" min="1" max="100000000" value="${s.daily}" style="display:block;width:100%;box-sizing:border-box;text-align:center;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:8px"></label></div>
      <div style="margin:8px auto;width:min(150px,40vw);aspect-ratio:1;border-radius:50%;padding:7px;background:conic-gradient(var(--gold) ${pct}%,var(--border) 0);box-sizing:border-box"><span style="display:flex;height:100%;border-radius:50%;background:var(--surface);align-items:center;justify-content:center;flex-direction:column"><strong style="font-size:34px">${s.total.toLocaleString()}</strong><span>/ ${s.target.toLocaleString()}</span></span></div>
      <button id="ig-tap" class="zk-tap" type="button" style="margin:8px auto;touch-action:manipulation" ${s.total>=s.target?'disabled':''}><span style="font-size:28px">&#128255;</span><strong>TASBEH</strong><span>+1</span></button>
      <div style="display:flex;justify-content:space-around;gap:8px;margin:12px 0;color:var(--text)"><div>${T("Bugun","Сегодня","Today")}<br><strong>${today} / ${s.daily}</strong></div><div>${T("Qoldi","Осталось","Remaining")}<br><strong>${Math.max(0,s.target-s.total).toLocaleString()}</strong></div></div>
      <div style="display:flex;justify-content:center;gap:8px"><button id="ig-undo" type="button" ${today<=0?'disabled':''}>${T("−1","−1","−1")}</button><button id="zk-vib" type="button" aria-pressed="${_vib}">${T("Vibratsiya","Вибрация","Vibration")} ${_vib?'✓':'○'}</button><button id="zk-snd" type="button" aria-pressed="${_snd}">${T("Ovoz","Звук","Sound")} ${_snd?'✓':'○'}</button></div>
      <p style="font-size:11px;color:var(--text-2);margin:12px 0 0">${T("Shaxsiy maqsad, diniy majburiyat emas.","Личная цель, не религиозная обязанность.","A personal goal, not a religious obligation.")} · Nuh 71:10 · Muslim 2702</p>
      <div id="ig-status" role="status"></div></div>`;
  }

  function _goalBind(el) {
    const panel = el.querySelector('.zk-personal'); if (!panel) return;
    function update() { const ok = _goalSave(); panel.outerHTML = _goalHTML(); _goalBind(el); _bindGoalPrefs(el); if (!ok) el.querySelector('#ig-status').textContent = _goalText("Saqlanmadi","Не сохранено","Not saved"); }
    el.querySelector('#ig-tap').onclick = () => { if(goalState.total>=goalState.target)return; const day=_goalDay(); goalState.total++; goalState.days[day]=(goalState.days[day]||0)+1; if(_vib)_vibrate(false); if(_snd)_playSound(false); update(); };
    el.querySelector('#ig-undo').onclick = () => { const day=_goalDay(); if(goalState.days[day]>0 && goalState.total>0){goalState.days[day]--;goalState.total--;update();} };
    for(const [id,key] of [['ig-target','target'],['ig-daily','daily']]) el.querySelector('#'+id).onchange = e => {const v=Number(e.target.value);if(Number.isSafeInteger(v)&&v>=1&&v<=100000000)goalState[key]=v;update();};
  }

  /* ── Tasbeh view ───────────────────────────────────────────────────────── */
  function _tasbehHTML() {
    if (!_zikr) return '';
    const z    = _zikr;
    if(z.id === "k5") {
      goalState = goalState || _goalLoad();
      return `<div class="zk-screen zk-personal-screen"><div class="ig-header"><button class="zk-back" id="zk-tb-back">← ${_goalText("Orqaga","Назад","Back")}</button><strong>${_goalText("Istig‘for","Истигфар","Istighfar")}</strong></div><div class="ig-ar"><div lang="ar" dir="rtl">${z.ar}</div><p class="ig-translit">${z.tr}</p><p>${_zUz(z)}</p></div>${_goalHTML()}</div>`;
    }
    const done = _cnt >= z.t;
    const next = z.ms.find(m => _cnt < m) || z.ms[z.ms.length - 1];

    return `
      <div class="zk-screen">
        ${_modal !== null ? _modalHTML(_modal, z.t) : ''}

        <div class="zk-hdr">
          <img class="zk-hdr-photo" src="assets/landing/hero-bg.webp" alt="Masjid al-Haram" loading="eager">
          <div class="zk-hdr-tile"></div>
          <div class="zk-hdr-ov"></div>
          <div class="zk-hdr-cnt">
            <div style="display:flex;align-items:center;justify-content:space-between">
              <button class="zk-back" id="zk-tb-back">← ${_T('Orqaga','Орқага','Назад','Back')}</button>
              <div style="font-size:14px;font-weight:800;color:${CREAM};letter-spacing:-.3px;font-family:'Inter',sans-serif">${z.tr}</div>
              <div class="zk-hdr-icon">📖</div>
            </div>
          </div>
        </div>

        <div class="zk-ar-block">
          <div class="zk-ar-big">${z.ar}</div>
          <div class="zk-uz-small">${_zUz(z)}</div>
        </div>

        ${z.id === "k5" ? _goalHTML() : ""}
        <div class="zk-ring-row">${_ringHTML(_cnt, z.t)}</div>

        <div class="zk-goal-row">
          <div class="zk-goal-badge">
            <span>🎯</span>
            <span style="font-family:'Inter',sans-serif;font-size:11px;font-weight:700;color:${GOLD}">${_T('Maqsad','Мақсад','Цель','Goal')}: ${next}</span>
          </div>
        </div>

        <div class="zk-ms-row">${_msHTML(_cnt, z.ms, z.t)}</div>

        <div class="zk-btns-row">
          <div class="zk-toggle${_vib ? ' zk-on' : ''}" id="zk-vib" role="switch" aria-checked="${_vib}" tabindex="0">
            <span class="zk-tog-ico">${_vib ? '📳' : '🔕'}</span>
            <span class="zk-tog-lbl" style="color:${_vib ? GOLD : CREAMM}">${_vib ? _T('Yoqilgan','Ёқилган','Включено','On') : _T("O'chiq","Ўчиқ","Выключено",'Off')}</span>
          </div>

          <button class="zk-tap${done ? ' zk-tap-done' : ''}" id="zk-tap" ${done ? 'disabled' : ''}>
            <span style="font-size:28px">📿</span>
            <span style="font-family:'Inter',sans-serif;font-size:12px;font-weight:800;letter-spacing:.5px;
              color:${done ? GREEN : NAVY}">${done ? '✅' : _T('TASBEH','ТАСБЕҲ','ТАСБИХ','TASBIH')}</span>
            <span style="font-family:'Inter',sans-serif;font-size:9px;
              color:${done ? GREEN : 'rgba(9,18,31,.6)'}">${done ? _T('Bajarildi','Бажарилди','Выполнено','Done') : _T('Bosish uchun','Босиш учун','Нажмите','Tap to count')}</span>
          </button>

          <div class="zk-toggle${_snd ? ' zk-on' : ''}" id="zk-snd">
            <span class="zk-tog-ico">${_snd ? '🔊' : '🔇'}</span>
            <span class="zk-tog-lbl" style="color:${_snd ? GOLD : CREAMM}">${_snd ? _T('Yoqilgan','Ёқилган','Включено','On') : _T("O'chiq","Ўчиқ","Выключено",'Off')}</span>
          </div>
        </div>

        ${_cnt > 0 && _modal === null
          ? `<button class="zk-reset" id="zk-reset">↺ ${_T('Qayta boshlash','Қайта бошлаш','Начать заново','Start over')}</button>`
          : '<div style="height:16px"></div>'}
      </div>`;
  }

  function _bindGoalPrefs(el) {
    const vib=el.querySelector('#zk-vib'), snd=el.querySelector('#zk-snd');
    if(vib) vib.onclick=()=>{_vib=!_vib;_savePrefs();if(_vib)_vibrate(false);_rerender(el);};
    if(snd) snd.onclick=()=>{if(!_snd)_getCtx();_snd=!_snd;_savePrefs();_rerender(el);};
  }
  function _bindTasbeh(el) {
    if (_zikr?.id === "k5") _goalBind(el);
    el.querySelector('#zk-tb-back')?.addEventListener('click', () => {
      _view = 'list'; _zikr = null; _cnt = 0; _modal = null;
      el.innerHTML = _listHTML(); _bindList(el);
    });
    if (_zikr?.id === "k5") { _bindGoalPrefs(el); return; }
    el.querySelector('#zk-tap')?.addEventListener('click', () => _onTap(el));
    el.querySelector('#zk-vib')?.addEventListener('click', () => {
      _vib = !_vib;
      _savePrefs();
      if (_vib) _vibrate(false); // immediate, observable confirmation
      _rerender(el);
    });
    el.querySelector('#zk-vib')?.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); }
    });
    el.querySelector('#zk-snd')?.addEventListener('click', () => {
      if (!_snd) _getCtx();   /* init AudioContext on user gesture (browser policy) */
      _snd = !_snd; _savePrefs(); _rerender(el);
    });
    el.querySelector('#zk-reset')?.addEventListener('click', () => {
      _cnt = 0; _modal = null; _rerender(el);
      if (_vib) _vibrate(false);
    });
    el.querySelector('#zk-modal')?.addEventListener('click', () => { _modal = null; _rerender(el); });
    el.querySelector('#zk-modal-box')?.addEventListener('click', e => e.stopPropagation());
    el.querySelector('#zk-m-cont')?.addEventListener('click', () => {
      if (_cnt >= _zikr.t) _cnt = 0;
      _modal = null; _rerender(el);
    });
    el.querySelector('#zk-m-end')?.addEventListener('click', () => {
      _cnt = 0; _modal = null; _view = 'list'; _zikr = null;
      el.innerHTML = _listHTML(); _bindList(el);
    });
  }

  /* ── Tap logic ─────────────────────────────────────────────────────────── */
  function _onTap(el) {
    if (!_zikr || _cnt >= _zikr.t) return;
    _cnt++;
    _addCnt(_zikr.id);

    const isMilestone = _zikr.ms.includes(_cnt);

    if (_vib) _vibrate(isMilestone);
    if (_snd) _playSound(isMilestone);

    if (isMilestone) {
      _modal = _cnt;
      _rerender(el);
      return;
    }

    _updateRing(el);
  }

  function _updateRing(el) {
    const z    = _zikr;
    const r    = (200 - 20) / 2;
    const circ = 2 * Math.PI * r;
    const dash = (Math.min(_cnt / z.t, 1) * circ).toFixed(2);

    const arc = el.querySelector('#zk-arc');
    if (arc) arc.setAttribute('stroke-dasharray', `${dash} ${circ.toFixed(2)}`);

    const num = el.querySelector('#zk-num');
    if (num) { num.textContent = _cnt; num.classList.remove('zk-pop'); void num.offsetWidth; num.classList.add('zk-pop'); }

    const fill = el.querySelector('#zk-ms-fill');
    if (fill) fill.style.width = `${Math.min(_cnt / z.t * 100, 100).toFixed(1)}%`;

    if (_cnt >= z.t) {
      const btn = el.querySelector('#zk-tap');
      if (btn) { btn.disabled = true; btn.classList.add('zk-tap-done'); }
    }
  }

  function _rerender(el) { el.innerHTML = _tasbehHTML(); _bindTasbeh(el); }

  return { render, load };
})();
