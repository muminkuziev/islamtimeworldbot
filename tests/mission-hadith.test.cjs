/* About screen MISSIYA quote must be the verified HadeethEnc 5354 wording (Sahih Muslim 1893), not a paraphrase. */
const test = require('node:test'); const assert = require('node:assert/strict');
const vm = require('node:vm'); const fs = require('node:fs');

const src = fs.readFileSync('webapp/js/screens/settings.js', 'utf8');
const block = src.slice(src.indexOf('  const MISSION_HADITH'), src.indexOf('\n  function _htmlAbout'));
const fixture = JSON.parse(fs.readFileSync('tests/fixtures/hadeethenc-5354.json', 'utf8'));
const norm = s => s.replace(/\s+/g, ' ').trim();
const ctx = { _lang: 'uz' };
vm.createContext(ctx);
vm.runInContext(block + ';globalThis.M=MISSION_HADITH;globalThis.get=_missionHadith', ctx);

test('every language quote appears verbatim in the HadeethEnc translation of hadith 5354', () => {
  for (const [lang, quote] of Object.entries(ctx.M)) {
    if (lang === 'uz') continue; // Latin is a transliteration of HadeethEnc Cyrillic, checked below
    const source = norm(fixture[lang === 'uz_cyr' ? 'uz' : lang].hadeeth);
    // only terminal sentence punctuation may differ (source ends the sentence with a closing quote mark)
    assert.ok(source.includes(norm(quote).replace(/[.]$/, '')), `${lang}: quote not found in HadeethEnc text`);
  }
});

test('Uzbek Latin is the owner-approved transliteration of the HadeethEnc Cyrillic sentence', () => {
  assert.equal(ctx.M.uz, "Kim bir yaxshilikka dalolat qilsa, unga qiluvchining ajri mislicha (ajr) beriladi.");
  assert.equal(ctx.M.uz_cyr, 'Ким бир яхшиликка далолат қилса, унга қилувчининг ажри мислича (ажр) берилади.');
});

test('old paraphrase is gone and the source link is language-specific', () => {
  assert.ok(!src.includes('sababchi bo'));
  const cases = { uz: 'uz', uz_cyr: 'uz', en: 'en', ru: 'ru', ar: 'ar', kk: 'ru', ky: 'ru', ms: 'en', ce: 'en', av: 'en' };
  for (const [lang, linkLang] of Object.entries(cases)) {
    ctx._lang = lang;
    assert.equal(ctx.get().href, `https://hadeethenc.com/${linkLang}/browse/hadith/5354`, lang);
  }
});
