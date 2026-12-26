/**
 * TDD Step 1b: Auth Gate wajib dilewati pada protokol file:// dan ?local=1,
 * namun tetap aktif pada origin https:// saat cloud terkonfigurasi tanpa sesi login.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const INDEX_HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8')
  .replace(/<script[^>]*src="https?:[^"]*"[^>]*><\/script>/g, '')
  .replace(/<link[^>]*href="https?:[^"]*"[^>]*>/g, '');

function bootAtUrl(url) {
  const vc = new VirtualConsole();
  vc.sendTo(console, { omitJSDOMErrors: true });
  vc.on('jsdomError', (e) => {
    if (/Could not parse CSS stylesheet/i.test(String((e && e.message) || e))) return;
    console.error(e);
  });
  return new JSDOM(INDEX_HTML, {
    url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.Element.prototype.scrollIntoView = function () {};
      w.SB_URL = 'https://example.supabase.co';
      w.SB_KEY = 'anon-key-test';
      w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => {} } }) };
      w.sbUser = null;
    },
  }).window;
}

test('rkIsCloudConfigured() false pada file:// dan ?local=1, true pada https:// tanpa local=1', async () => {
  const cases = [
    { url: 'file:///C:/renkeu/index.html', expectedCloud: false, expectedLoggedOut: false },
    { url: 'https://localhost:3000/?local=1', expectedCloud: false, expectedLoggedOut: false },
    { url: 'https://t.test/?shell=apk&local=1', expectedCloud: false, expectedLoggedOut: false },
    { url: 'https://t.test/', expectedCloud: true, expectedLoggedOut: true },
    { url: 'https://localhost/', expectedCloud: true, expectedLoggedOut: true },
  ];
  for (const tc of cases) {
    const w = bootAtUrl(tc.url);
    try {
      await new Promise((r) => setTimeout(r, 80));
      assert.equal(typeof w.rkIsCloudConfigured, 'function', `${tc.url}: window.rkIsCloudConfigured harus diekspos`);
      w.syncDesktopAuthGate && w.syncDesktopAuthGate();
      assert.equal(w.rkIsCloudConfigured(), tc.expectedCloud, `${tc.url}: rkIsCloudConfigured()`);
      assert.equal(
        w.document.documentElement.classList.contains('p2-logged-out'),
        tc.expectedLoggedOut,
        `${tc.url}: p2-logged-out`
      );
    } finally {
      w.close();
    }
  }
});
