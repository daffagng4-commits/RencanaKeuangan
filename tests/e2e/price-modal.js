/**
 * Tes e2e v2 (jsdom): Ubah Harga / Jadwal 4-mode (change_price, temp_price termasuk siklus 2 hari,
 * cycle, shift terkunci S.year, tanpa mode stop & tanpa "Harga awal", dan hapus aturan aktif it.ch[]).
 * Diselaraskan 1:1 dengan verbatim Direct Lift proto (`js/ui/v2-runtime.js`).
 */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

function makeVC() {
  const vc = new VirtualConsole();
  vc.sendTo(console, { omitJSDOMErrors: true });
  vc.on('jsdomError', (e) => {
    if (/Could not parse CSS stylesheet/i.test(String((e && e.message) || e))) return;
    console.error(e);
  });
  return vc;
}

const ROOT = path.join(__dirname, '..', '..');
const HTML_PATH = process.argv[2] || path.join(ROOT, 'dist', 'index.html');
const html = fs.readFileSync(HTML_PATH, 'utf8');

let pass = 0;
const fail = [];
const ok = (c, m) => { if (c) pass++; else fail.push(m); };
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

(async () => {
  const errs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://t.test/',
    pretendToBeVisual: true,
    virtualConsole: makeVC(),
    beforeParse(w) {
      w.__today = '2026-12-19';
      w.addEventListener('error', (e) => errs.push(e.message));
      w.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
    },
  });
  const w = dom.window;
  const $ = (id) => w.document.getElementById(id);
  await new Promise((r) => {
    if (w.document.readyState === 'complete') return setTimeout(r, 20);
    w.addEventListener('load', () => setTimeout(r, 20), { once: true });
    setTimeout(r, 150);
  });

  try {
    w.switchYear(2026);
    w.S.startMonth = 0;
    w.S.smManual = true;
    const it = {
      id: 920,
      name: 'Biznet Home',
      price: 350000,
      n: 1,
      unit: 'bulan',
      start: '2026-01-10',
      end: '',
      cnt: 0,
      cat: 'Tagihan rutin',
      ch: [
        { from: '2026-07-01', to: '', price: 420000 },
        { from: '2026-08-01', to: '2026-09-30', price: 299000 },
        { dates: ['2026-10-15'], price: 250000 },
        { mv: { '2026-12-05': '2026-12-18' } },
        { from: '2026-06-01', n: 2, unit: 'bulan', anchor: '2026-06-05' },
      ],
    };
    const it2d = {
      id: 921,
      name: 'Obat 2 Hari',
      price: 25000,
      n: 2,
      unit: 'hari',
      start: '2026-12-10',
      end: '',
      cnt: 0,
      cat: 'Kesehatan',
      ch: [{ from: '2026-12-20', to: '', price: 30000, n: null, unit: null, cut: false }],
    };
    w.S.items = [it, it2d];
    w.save();
    w.setShellMode('browser');
    w.renderAll();

    // 1. Desktop #modal-scenario: 4 mode tanpa stop & tanpa "Harga awal"
    w.openPm(920, '2026-12-18');
    const ms = $('modal-scenario');
    ok(ms && !ms.hidden, 'Desktop #modal-scenario terbuka');
    const deskModes = Array.from($('scenario-cards-grid').querySelectorAll('[data-scen]')).map((b) => b.getAttribute('data-scen'));
    ok(deskModes.length === 5 && !deskModes.includes('stop'), 'Desktop mode skenario verbatim tanpa stop: ' + deskModes.join(','));
    ok(!$('scenario-cards-grid').querySelector('[data-scen="stop"]'), 'Desktop tidak memiliki mode stop');
    ok(!/harga\s*awal/i.test(ms.textContent), 'Desktop #modal-scenario tanpa label "Harga awal"');
    const occBefore = w.occ(w.item(920), 2026).map(w.isoD);
    ok(occBefore.includes('2026-12-18'), 'sebelum hapus aturan mv, tanggal 2026-12-18 ada di occ()');
    ms.hidden = true;

    // 2. APK #m-sheet-scenario: 4 mode tanpa stop, siklus 2 hari, aturan aktif & hapus aturan mv
    w.setShellMode('mobile-app');
    w.renderAll();
    w.openMobScenarioSheet(it, '2026-12-18');
    const sh = $('m-sheet-scenario');
    ok(sh && sh.classList.contains('open'), 'APK #m-sheet-scenario terbuka');
    const arBiz = $('m-scen-active-rules');
    const rulesTxt = (arBiz && arBiz.textContent) || '';
    ok(!rulesTxt.includes('Rp 0'), 'APK aturan aktif bebas Rp 0: ' + rulesTxt.slice(0, 80));
    ok(rulesTxt.includes('420.000') && rulesTxt.includes('299.000') && rulesTxt.includes('tiap 2 bulan'), 'APK menampilkan harga baru, sementara & siklus');

    const mvDelBtn = Array.from(arBiz.querySelectorAll('[data-apk-scen-del]')).find((b) => /mv/i.test(b.getAttribute('data-apk-scen-del') || ''));
    ok(!!mvDelBtn, 'APK tombol hapus aturan mv tersedia');
    click(w, mvDelBtn);
    const occAfter = w.occ(w.item(920), 2026).map(w.isoD);
    ok(!occAfter.includes('2026-12-18'), 'setelah hapus aturan mv, tanggal 2026-12-18 hilang dari occ()');

    // APK item 2-hari: temp_price aktif, shift terkunci 2026, hapus aturan mengembalikan harga awal
    w.openMobScenarioSheet(it2d, '2026-12-18');
    const modes = Array.from(sh.querySelectorAll('#m-scen-tabs [data-mscen]')).map((b) => b.getAttribute('data-mscen'));
    ok(modes.join(',') === 'change_price,temp_price,cycle,shift', 'APK tepat 4 mode: ' + modes.join(','));
    ok(!sh.querySelector('[data-mscen="stop"]'), 'APK tidak memiliki mode stop');
    ok(!/Harga awal/i.test(sh.textContent), 'APK #m-sheet-scenario tanpa label "Harga awal"');
    ok(sh.querySelector('#m-scen-tabs [data-mscen="temp_price"]').disabled === false, 'siklus 2 hari mengaktifkan mode temp_price');

    click(w, sh.querySelector('#m-scen-tabs [data-mscen="shift"]'));
    const origSel = $('m-sc-shift-orig');
    const monSel = $('m-sc-month');
    ok(!!(origSel && monSel), 'APK shift memakai #m-sc-shift-orig & #m-sc-month');
    const origVals = Array.from(origSel.options).map((o) => o.value);
    ok(origVals.length > 0 && origVals.every((v) => v.startsWith('2026-')), 'APK opsi shift terkunci di S.year=2026');

    const ar = $('m-scen-active-rules');
    ok(ar && ar.querySelectorAll('[data-apk-scen-del]').length === 1, 'APK menampilkan 1 aturan aktif');
    click(w, ar.querySelector('[data-apk-scen-del]'));
    ok(it2d.ch.length === 0 && w.priceAt(it2d, Date.UTC(2026, 11, 22)) === 25000, 'APK hapus aturan aktif mengembalikan harga awal 25.000');
    ok(errs.length === 0, 'tanpa error runtime: ' + errs.join(' | '));
  } finally {
    w.close();
  }

  console.log('SCENARIO-V2 LULUS', pass, '| GAGAL', fail.length);
  fail.forEach((f) => console.log(' x', f));
  process.exitCode = fail.length ? 1 : 0;
})();
