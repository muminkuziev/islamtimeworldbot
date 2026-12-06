/* "Kun hadisi" card must open exactly the hadith it shows (owner report 2026-12-06). */
const test = require('node:test'); const assert = require('node:assert/strict');
const vm = require('node:vm'); const fs = require('node:fs');

const dash = fs.readFileSync('webapp/js/screens/dashboard.js', 'utf8');
const block = dash.slice(dash.indexOf('  let _dailyHadithRequest'), dash.indexOf('\n  function _renderWeather'));

/* Owner change 2026-12-06: the card opens a sheet ON the dashboard (no navigation). */
test('dashboard card opens the daily hadith sheet over the dashboard, X closes it', async () => {
  const calls = [];
  const nodes = { '#db-hadith-daily': {}, '#db-hadith-source': {}, '.db-hadith-grade': {} };
  const appended = [];
  const mkRoot = () => {
    const root = {
      id: '', className: '', innerHTML: '', removed: false, listeners: {},
      classList: { add() {}, remove() {} },
      addEventListener(type, fn) { this.listeners[type] = fn; },
      querySelector: () => ({ focus() {}, querySelectorAll: () => [] }),
      remove() { this.removed = true; appended.splice(appended.indexOf(this), 1); },
    };
    return root;
  };
  const c = {
    _lang: 'en', _el: { querySelector: s => nodes[s] }, AbortSignal, t: k => k,
    _T: (a, b, c2, d) => d,
    fetch: async () => ({ ok: true, json: async () => ({ language: 'en', verified: true, hadith: { id: '5354', language: 'en', text: 'Whoever guides to good', grade: 'Sahih' } }) }),
    HadithScreen: { load: (lang, opts) => calls.push(['load', lang, opts]) },
    document: {
      activeElement: null,
      createElement: () => mkRoot(),
      getElementById: id => appended.find(n => n.id === id) || null,
      body: { appendChild: n => appended.push(n) },
      addEventListener() {}, removeEventListener() {},
    },
    requestAnimationFrame: fn => fn(), setTimeout,
    window: { App: { state: { lang: 'en' }, navigate: s => calls.push(['nav', s]) }, matchMedia: () => ({ matches: true }) },
  };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync('webapp/js/hadith-display.js', 'utf8'), c);
  vm.runInContext(block + ';globalThis.load=_loadDailyHadith;globalThis.open=_openDailyHadith', c);
  await c.load(); c.open();
  assert.equal(calls.length, 0, 'must not navigate away from the dashboard');
  assert.equal(appended.length, 1);
  const sheet = appended[0];
  assert.equal(sheet.id, 'hm-root');
  assert.match(sheet.innerHTML, /aria-modal="true"/);
  assert.match(sheet.innerHTML, /Whoever guides to good/);
  assert.match(sheet.innerHTML, /hm-grade">Sahih/);
  assert.match(sheet.innerHTML, /data-hm="close" aria-label="Close"/);
  assert.match(sheet.innerHTML, /hadeethenc\.com\/en\/browse\/hadith\/5354/);
  c.open();
  assert.equal(appended.length, 1, 'second tap does not stack sheets');
  assert.equal(typeof c.window.ITWOverlayClose, 'function', 'back button closes the sheet first');
  sheet.listeners.click({ target: { closest: () => ({ dataset: { hm: 'close' } }) } });
  assert.equal(sheet.removed, true);
  assert.equal(c.window.ITWOverlayClose, null);
  assert.equal(calls.length, 0);
});

test('dashboard card is bound to the sheet, not to the Hadith section', () => {
  assert.match(dash, /#db-hadith-card'\)\?\.addEventListener\('click', \(\) => _openDailyHadith\(\)\)/);
});

function hadithEnv(detailRows) {
  const bodyNode = { innerHTML: '' };
  const el = { innerHTML: '', querySelector: s => s === '#hd-body' ? bodyNode : null, querySelectorAll: () => [], get all() { return this.innerHTML + bodyNode.innerHTML; } };
  const listCalls = [];
  const mk = id => ({ id, language: 'en', text: 't' + id, source: 'hadeethenc.com' });
  const c = {
    document: { getElementById: () => el }, AbortController, console,
    _resolveT: (a, b, c2, d) => d, t: () => '', HadithDisplay: { field: (r, k) => r[k] || '', bookName: b => b.name },
    window: { App: { state: { lang: 'en' } }, HadithRegistry: {
      get: () => ({
        list: async () => { listCalls.push('list'); return { hadiths: [mk('1'), mk('2')], pages: 1 }; },
        detail: async id => ({ hadiths: detailRows(id, mk) }),
        books: async () => ({ books: [] }),
      }),
    } },
  };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync('webapp/js/screens/hadith.js', 'utf8') + ';globalThis.H=HadithScreen', c);
  return { c, el, listCalls };
}
const tick = () => new Promise(r => setTimeout(r, 5));

test('HadithScreen.load({focusId}) shows that hadith detail, not list page 1', async () => {
  const { c, el, listCalls } = hadithEnv((id, mk) => [mk(id)]);
  c.H.load('en', { focusId: '5354' }); await tick();
  assert.match(el.all, /hd-detail-box/);
  assert.match(el.all, /HadeethEnc · 5354/);
  assert.equal(listCalls.length, 0);
});

test('unknown focusId falls back to the normal list', async () => {
  const { c, el, listCalls } = hadithEnv(() => []);
  c.H.load('en', { focusId: '999' }); await tick();
  assert.equal(listCalls.length, 1);
  assert.doesNotMatch(el.all, /hd-detail-box/);
});
