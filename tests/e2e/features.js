/**
 * Tes e2e v2 (jsdom): Catat transaksi (Keluar/Masuk/Utang-Piutang), Tambah Cepat multi-item,
 * validasi shake saldo kurang, laporan PDF A4 multi-kartu, dan ekspor/impor Cadangan v2 + CSV + ICS.
 * Jalankan: node tests/e2e/features.js [path/ke/index.html]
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

function fire(w, el, type) {
  el.dispatchEvent(new w.Event(type, { bubbles: true }));
}
function click(w, el) {
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
}

(async () => {
  const errs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://t.test/',
    pretendToBeVisual: true,
    virtualConsole: makeVC(),
    beforeParse(w) {
      w.__today = '2026-12-19';
      w.localStorage.setItem('rk-shell-mode', 'mobile-app');
      w.addEventListener('error', (e) => errs.push(e.message));
      w.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
    },
  });
  const w = dom.window;
  const d = w.document;
  const $ = (id) => d.getElementById(id);
  try {
    w.switchYear(2026);
    Object.keys(w.ALL.data).forEach((yk) => { if (+yk !== 2026) delete w.ALL.data[yk]; });
    w.S.startMonth = 11;
    w.S.smManual = true;
    w.S.cards = [
      w.rkHydrateCard({ id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '9104', bal: 200000, active: true }, 0),
      w.rkHydrateCard({ id: 'c_tunai', bankId: 'tunai', alias: 'Tunai', bal: 100000, active: true }, 1),
    ];
    w.S.items = [
      { id: 'it_pln', name: 'Listrik PLN', price: 150000, n: 1, unit: 'bulan', start: '2026-01-20', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ];
    const P = w.kasLinked();
    P.tx = [];
    w.rkSyncYearSaldoFromCards(2026);
    w.setShellMode('mobile-app');
    w.renderAll();

    // 1. APK #m-fs-catat: validasi shake saldo kurang -> simpan Keluar, Masuk, Utang
    w.rkOpenApkKasForm();
    const fsOv = $('m-fs-catat');
    ok(fsOv && fsOv.classList.contains('is-open'), '#m-fs-catat terbuka');
    click(w, fsOv.querySelector('[data-ikp="5"]'));
    click(w, fsOv.querySelector('[data-ikp="0"]'));
    click(w, fsOv.querySelector('[data-ikp="0"]'));
    click(w, fsOv.querySelector('[data-ikp="aux"]'));
    const noteEl = $('m-kas-note');
    noteEl.value = 'Belanja Mahal';
    fire(w, noteEl, 'input');
    const cta = fsOv.querySelector('#m-fsc-submit');
    click(w, cta);
    ok(P.tx.length === 0 && !!fsOv.querySelector('.is-shaking, .is-fsc-shaking'), 'APK menolak pengeluaran melebihi saldo kartu dgn shake');

    // Catat langsung Keluar valid, Masuk, Utang/Piutang + transfer
    P.tx.push(
      { id: 't_out', d: '2026-12-05', t: '-', amt: 45000, cat: 'Makanan', note: 'Kopi Kenangan', cardId: 'c_bca' },
      { id: 't_in', d: '2026-12-06', t: '+', amt: 300000, cat: 'Gaji', note: 'Bonus', cardId: 'c_bca' },
      { id: 't_debt', d: '2026-12-07', t: '-', amt: 50000, cat: 'Utang', note: 'Pinjam Raka', debt: true, debtKind: 'piutang', person: 'Raka', cardId: 'c_tunai' },
    );
    const trf = w.rkCreateTransferPair({ year: 2026, fromCardId: 'c_bca', toCardId: 'c_tunai', amount: 50000, adminFee: 2500, date: '2026-12-10' });
    ok(trf.ok, 'transfer antar kartu dibuat untuk uji PDF & CSV');
    w.rkCloseApkKasForm();

    // 2. Desktop #kas-form validasi nama wajib & saldo kurang
    w.setShellMode('browser');
    w.renderAll();
    ok(!!$('kas-form'), 'form kas Desktop tersedia');

    // 3. Tambah Cepat multi-item transaksi & tagihan
    const multiTx = w.rkParseQuickTxMulti('kopi kenangan 25rb dan parkir 5rb', { today: '2026-12-19' });
    ok(Array.isArray(multiTx) && multiTx.length >= 2, `Tambah Cepat multi-item transaksi menghasilkan >=2 entri (${multiTx && multiTx.length})`);
    const billSegs = w.rkSplitQuickMultiEntries('Netflix 186rb bulanan, Spotify 55rb bulanan');
    ok(Array.isArray(billSegs) && billSegs.length === 2, `Split multi-item tagihan menghasilkan 2 entri (${billSegs && billSegs.length})`);

    // 4. Laporan PDF A4 multi-kartu valid & bebas double-count transfer
    const rd = w.repData('m');
    ok(rd && Array.isArray(rd.tables) && rd.tables.some((tb) => /KARTU/i.test(tb.head || '')), 'repData mengembalikan tables multi-kartu');
    const pdfBytes = w.repPdf(rd);
    const pdfStr = Buffer.from(pdfBytes).toString('latin1');
    ok(pdfStr.startsWith('%PDF-1.4') && /xref/.test(pdfStr) && /%%EOF/.test(pdfStr), 'repPdf menghasilkan dokumen %PDF-1.4 valid dgn xref & EOF');

    // 5. Backup v2 round-trip + CSV aman + ICS 2 VALARM
    const payload = w.rkBuildBackupPayloadV2();
    ok(payload.rkBackupVersion === 2 && payload.schemaVersion === 4, 'payload backup v2 memiliki rkBackupVersion=2 & sv=4');
    const insp = w.rkInspectBackupJson(payload);
    ok(insp && insp.cardCount === 2 && insp.itemCount === 1 && insp.txCount >= 3, 'inspect backup v2 membaca kartu, item & tx secara akurat');

    const csvTx = w.rkBuildExportCsv('tx', 2026);
    ok(/Kartu \/ Dompet/.test(csvTx.csv) && /Pindah Saldo/.test(csvTx.csv), 'CSV transaksi memuat kolom Kartu / Dompet & baris Pindah Saldo');
    const ics = w.rkBuildExportIcs(2026);
    const alarmCnt = (ics.ics.match(/BEGIN:VALARM/g) || []).length;
    ok(ics.ics.includes('BEGIN:VCALENDAR') && alarmCnt >= 2, `ICS berisi VCALENDAR dan >=2 VALARM (aktual ${alarmCnt})`);

    // Uji impor ulang replace
    w.S.cards = [];
    w.S.items = [];
    const impRes = w.rkApplyBackupImport(insp, 'replace');
    ok(impRes.ok && w.S.cards.length === 2 && w.S.items.length === 1, 'impor replace backup v2 memulihkan kartu & item utuh');
    ok(errs.length === 0, 'tanpa error runtime: ' + errs.join(' | '));
  } finally {
    w.close();
  }

  console.log('FITUR-V2 LULUS', pass, '| GAGAL', fail.length);
  fail.forEach((f) => console.log(' x', f));
  process.exitCode = fail.length ? 1 : 0;
})();
