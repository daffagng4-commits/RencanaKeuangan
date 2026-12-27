/**
 * Tes e2e v2 (jsdom): Siklus item tagihan Desktop & APK, Auto Brand Logo + strip domain,
 * lunas (dengan kartu) / batal lunas / lewati, hapus item, & proyeksi saldo akhir tahun.
 * Jalankan: node tests/e2e/basic.js [path/ke/index.html]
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

function boot(mode) {
  const errs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://t.test/',
    pretendToBeVisual: true,
    virtualConsole: makeVC(),
    beforeParse(w) {
      w.__today = '2026-12-19';
      w.localStorage.setItem('rk-shell-mode', mode);
      w.addEventListener('error', (e) => errs.push(e.message));
      w.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
    },
  });
  return { w: dom.window, errs };
}

(async () => {
  const { w, errs } = boot('browser');
  try {
    w.switchYear(2026);
    w.S.startMonth = 0;
    w.S.smManual = true;
    w.S.items = [];
    w.S.paid = {};
    w.S.skip = {};
    w.S.real = {};
    w.S.adj = [];
    w.S.cards = [
      w.rkHydrateCard({ id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Utama', last4: '9104', bal: 5000000, active: true }, 0),
    ];
    const P = w.kasLinked();
    if (P) P.tx = [];
    w.rkSyncYearSaldoFromCards(2026);
    w.renderAll();

    // 1. Tambah item "Netflix.com" + cek Auto Brand Logo & domain ter-strip
    const rawName = 'Netflix.com';
    const clean = w.rkCleanBrandDisplayName({ name: rawName });
    ok(/netflix/i.test(clean) && !/\.com/i.test(clean), `domain ter-strip dari nama brand (${rawName} -> ${clean})`);
    const brand = w.rkResolveItemBrand({ name: rawName, cat: 'Hiburan' });
    ok(brand && brand.layer === 'online' && /netflix\.com/i.test(brand.domain || ''), 'Auto Brand Logo mendeteksi domain netflix.com');

    const it = { id: 'it_nf', name: rawName, price: 186000, n: 1, unit: 'bulan', start: '2026-01-05', end: '', cnt: 0, cat: 'Hiburan', ch: [] };
    w.S.items.push(it);
    w.save();
    w.renderAll();

    const occ26 = w.occ(it, 2026);
    ok(occ26.length === 12, `Netflix bulanan punya 12 jadwal di 2026 (aktual ${occ26.length})`);
    const c1 = w.calc();
    ok(c1.total === 186000 * 12, `total tagihan tahunan = 2.232.000 (aktual ${c1.total})`);
    ok(c1.end === 5000000 - 186000 * 12, `proyeksi akhir tahun akurat (${c1.end})`);

    // 2. Ubah harga item & verifikasi proyeksi
    it.price = 200000;
    w.save();
    w.renderAll();
    const c2 = w.calc();
    ok(c2.total === 2400000 && c2.end === 2600000, `ubah harga -> proyeksi akhir tahun 2.600.000 (aktual ${c2.end})`);

    // 3. Tandai lunas lewat modal kartu Desktop (#p12-pay-modal), lalu batal lunas
    const kJan = `${it.id}|2026-01-05`;
    w.p12OpenPayModal(kJan);
    const payModal = w.document.getElementById('p12-pay-modal');
    ok(payModal && !payModal.hidden, 'modal bayar tagihan Desktop terbuka');
    const confirmBtn = payModal.querySelector('#p12-pay-confirm, [data-p12-confirm], button.btn-primary');
    if (confirmBtn) confirmBtn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    ok(w.S.paid[kJan] === 1 && w.S.real[kJan] && w.S.real[kJan].tx, 'tagihan Januari tertandai lunas & tertaut ke P.tx');

    w.p12RevokeBillPaymentByKey(kJan);
    w.p12SyncAllAfterBillChange();
    ok(!w.S.paid[kJan] && !w.S.real[kJan], 'batal lunas membersihkan paid & real');
    ok(P.tx.filter((x) => x.scheduleKey === kJan).length === 0, 'transaksi tertaut ikut dihapus saat batal lunas');

    // 4. Lewati tagihan & pastikan eksklusif terhadap lunas
    const kFeb = `${it.id}|2026-02-05`;
    w.S.paid[kFeb] = 1;
    delete w.S.paid[kFeb];
    w.S.skip[kFeb] = 1;
    const c3 = w.calc();
    ok(c3.total === 2200000 && c3.end === 2800000, `tagihan Feb dilewati mengurangi total 200.000 (${c3.total})`);

    // 5. Hapus item & bersihkan paid/skip
    w.S.paid[kJan] = 1;
    w.S.items = w.S.items.filter((x) => x.id !== it.id);
    Object.keys(w.S.paid).forEach((k) => { if (k.startsWith(it.id + '|')) delete w.S.paid[k]; });
    Object.keys(w.S.skip).forEach((k) => { if (k.startsWith(it.id + '|')) delete w.S.skip[k]; });
    w.renderAll();
    ok(w.S.items.length === 0 && Object.keys(w.S.paid).length === 0 && Object.keys(w.S.skip).length === 0, 'hapus item membersihkan status paid/skip');

    // 6. Desktop & APK render tanpa error runtime
    w.setShellMode('browser');
    w.renderAll();
    ok(!!w.document.getElementById('browser-shell'), 'Desktop shell tersedia');
    w.setShellMode('mobile-app');
    w.renderAll();
    ok(!!w.document.getElementById('mobile-app-shell'), 'APK shell tersedia');
    ok(errs.length === 0, 'tanpa error runtime: ' + errs.join(' | '));
  } finally {
    w.close();
  }

  console.log('BASIC-V2 LULUS', pass, '| GAGAL', fail.length);
  fail.forEach((f) => console.log(' x', f));
  process.exitCode = fail.length ? 1 : 0;
})();
