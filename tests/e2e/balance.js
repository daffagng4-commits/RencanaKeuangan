/**
 * Tes e2e v2 (jsdom): Migrasi sv:3 -> sv:4 (Dompet Utama, selisih Rp 0),
 * tambah kartu debit + Dompet Tunai, Pindah Saldo + Biaya Admin + rollback tanpa double-count.
 * Jalankan: node tests/e2e/balance.js [path/ke/index.html]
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
const legacyInput = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'legacy-sv3-user.json'), 'utf8'));
const legacyExpected = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'legacy-sv3-expected.json'), 'utf8'));

let pass = 0;
const fail = [];
const ok = (c, m) => { if (c) pass++; else fail.push(m); };

function boot(preLocal) {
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
      if (preLocal) w.localStorage.setItem('rencana-keuangan-v1', JSON.stringify(preLocal));
    },
  });
  return { w: dom.window, errs };
}

(async () => {
  // 1. Migrasi otomatis sv:3 -> sv:4 (Dompet Utama, selisih Rp 0)
  const m = boot(legacyInput);
  const { w, errs } = m;
  try {
    ok(w.ALL && w.ALL.sv === 4, 'sv:3 dimigrasikan otomatis ke sv:4');
    for (const yr of legacyExpected.years) {
      w.switchYear(yr);
      const exp = legacyExpected.byYear[String(yr)];
      const cards = w.rkGetYearCards(yr);
      ok(cards.length >= 1, `tahun ${yr}: kartu Dompet Utama dibuat`);
      const c = w.calc();
      ok(Math.abs(c.total - exp.totalTagihanTahunan) === 0, `tahun ${yr}: selisih total tagihan Rp 0 (${c.total} vs ${exp.totalTagihanTahunan})`);
      ok(Math.abs(c.open - exp.saldoAwalEfektif) === 0, `tahun ${yr}: selisih saldo awal efektif Rp 0 (${c.open} vs ${exp.saldoAwalEfektif})`);
      ok(Math.abs(c.end - exp.saldoAkhirDesember) === 0, `tahun ${yr}: selisih saldo akhir Rp 0 (${c.end} vs ${exp.saldoAkhirDesember})`);
      const linkedP = w.kasLinked();
      const kRows = w.kasRows(linkedP);
      const kSum = w.kasSum(kRows);
      const realtimeBal = w.kasBase(linkedP) + kSum.i - kSum.o;
      ok(Math.abs(realtimeBal - exp.saldoKasRealtime) === 0, `tahun ${yr}: selisih kas realtime Rp 0 (${realtimeBal} vs ${exp.saldoKasRealtime})`);
    }
    const domUtama = w.rkGetYearCards(2026).find((c) => /dompet utama/i.test(c.alias || ''));
    ok(!!domUtama, 'kartu migrasi bernama Dompet Utama');

    // 2. Tambah kartu BCA + Dompet Tunai & sinkron saldo
    w.switchYear(2026);
    w.S.startMonth = 11;
    w.S.smManual = true;
    w.S.items = [];
    w.S.paid = {};
    w.S.skip = {};
    w.S.real = {};
    w.S.adj = [];
    const P = w.kasLinked();
    P.tx = [];
    w.S.cards = [
      w.rkHydrateCard({ id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '9104', bal: 2000000, active: true }, 0),
      w.rkHydrateCard({ id: 'c_tunai', bankId: 'tunai', alias: 'Dompet Tunai', bal: 500000, active: true }, 1),
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.renderAll();
    ok(w.S.saldo === 2500000, `saldo awal mengikuti jumlah kartu aktif (2.500.000, aktual ${w.S.saldo})`);
    ok(w.calc().open === 2500000, 'calc().open cocok dengan total kartu aktif');

    // 3. Pindah Saldo + Biaya Admin -> 3 leg, saldo akurat, bebas double-count
    const badRes = w.rkCreateTransferPair({
      year: 2026,
      fromCardId: 'c_tunai',
      toCardId: 'c_bca',
      amount: 900000,
      adminFee: 0,
      date: '2026-12-19',
    });
    ok(!badRes.ok && badRes.code === 'INSUFFICIENT_BALANCE', 'tolak transfer melebihi saldo kartu asal');
    ok(P.tx.length === 0, 'transfer gagal tidak mengubah P.tx');

    const kbBefore = w.kasBal(P);
    const trfRes = w.rkCreateTransferPair({
      year: 2026,
      fromCardId: 'c_bca',
      toCardId: 'c_tunai',
      amount: 400000,
      adminFee: 6500,
      date: '2026-12-19',
      note: 'Tarik tunai',
    });
    ok(trfRes.ok && trfRes.createdIds.length === 3, 'transfer + biaya admin membuat tepat 3 leg (out/in/fee)');
    ok(P.tx.some((x) => x.transferRole === 'out') && P.tx.some((x) => x.transferRole === 'in') && P.tx.some((x) => x.transferRole === 'fee'), 'ketiga peran leg lengkap');
    const kbAfter = w.kasBal(P);
    ok(kbAfter.bal === kbBefore.bal - 6500, `saldo total hanya berkurang biaya admin 6.500 (sebelum ${kbBefore.bal}, sesudah ${kbAfter.bal})`);
    ok(kbAfter.A.i === kbBefore.A.i && kbAfter.A.o === kbBefore.A.o + 6500, 'transfer pokok tidak double-count pada pemasukan/pengeluaran');

    // 4. Rollback transfer mengembalikan seluruh saldo & membersihkan 3 leg
    const rb = w.rkRollbackTransferGroup(trfRes.groupId);
    ok(rb.ok && rb.removedCount === 3, 'rollback menghapus tepat 3 leg transfer');
    ok(P.tx.length === 0, 'tidak ada leg tersisa setelah rollback');
    ok(w.kasBal(P).bal === kbBefore.bal, 'saldo kembali persis semula setelah rollback');
    ok(errs.length === 0, 'tanpa error runtime: ' + errs.join(' | '));
  } finally {
    w.close();
  }

  console.log('SALDO-V2 LULUS', pass, '| GAGAL', fail.length);
  fail.forEach((f) => console.log(' x', f));
  process.exitCode = fail.length ? 1 : 0;
})();
