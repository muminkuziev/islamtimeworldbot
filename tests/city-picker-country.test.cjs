/* City picker: Uzbek country names do not depend on the WebView's locale data,
   and "Searching…" never stays on screen (owner report 2026-12-06). */
const test = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync('webapp/js/screens/city-picker.js', 'utf8');

test('Uzbek country names are bundled (O\'zbekiston, Ўзбекистон)', () => {
  assert.match(src, /UZ:"O'zbekiston"/);
  assert.match(src, /UZ:"Ўзбекистон"/);
  assert.match(src, /const fixed = COUNTRY_NAMES\[l\] && COUNTRY_NAMES\[l\]\[cc\];/);
});

test('online city search clears its status on every outcome and times out', () => {
  assert.match(src, /if \(!_items\.length\) setStatus\(t\('searching', l\)\);/);
  assert.match(src, /ctl\.abort\(\); \} catch \(_\) \{\} \}, 6000\)/);
  assert.match(src, /\.catch\(\(\) => \{\}\)\.then\(settle\);/);
});
