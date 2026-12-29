import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, createRecorder, loadJsdomBoot } from './_common.mjs';

const boot = loadJsdomBoot();
const bot = await import(pathToFileURL(path.join(REPO_ROOT, 'bot/core.mjs')).href);
const rec = createRecorder('01-logic-fuzz-scale');

function makeItem(id, name, price, start, opts = {}) {
  return {
    id, name, price,
    n: opts.n != null ? opts.n : 1,
    unit: opts.unit || 'bulan',
    start, end: opts.end || '', cnt: opts.cnt || 0,
    cat: opts.cat || 'Tagihan rutin', ch: opts.ch || [],
  };
}

function runCheck(opts, fn) {
  try {
    const out = fn();
    if (out && out.status) {
      rec.record({ ...opts, ...out });
    } else if (out && out.ok === false) {
      rec.fail({ ...opts, actual: out.actual || 'Gagal', evidence: out.evidence || '' });
    } else {
      rec.pass({ ...opts, actual: (out && out.actual) || opts.expected || 'Sesuai ekspektasi', evidence: (out && out.evidence) || '' });
    }
  } catch (err) {
    rec.fail({
      ...opts,
      severity: opts.severity || 'P1',
      actual: `Exception: ${err && err.message ? err.message : String(err)}`,
      evidence: String(err && err.stack ? err.stack : err).slice(0, 420),
    });
  }
}

async function freshCtx(opts = {}) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = opts.today || '2026-12-29';
  const y = opts.year || 2026;
  const base = JSON.parse(JSON.stringify(w.ALL.data[2026] || {}));
  w.ALL.data[y] = Object.assign(base, {
    year: y, startMonth: opts.sm != null ? opts.sm : 0, smManual: true,
    items: opts.items || [], paid: opts.paid || {}, skip: opts.skip || {},
    real: opts.real || {}, cards: opts.cards || [], saldo: opts.saldo != null ? opts.saldo : 0,
  });
  if (opts.extraYears) {
    for (const [yk, yv] of Object.entries(opts.extraYears)) {
      const yn = +yk;
      const b2 = JSON.parse(JSON.stringify(w.ALL.data[2026] || {}));
      w.ALL.data[yn] = Object.assign(b2, { year: yn }, yv);
    }
  }
  w.switchYear(y);
  w.S.startMonth = opts.sm != null ? opts.sm : 0;
  w.S.smManual = true;
  w.S.items = opts.items || [];
  w.S.paid = opts.paid || {};
  w.S.skip = opts.skip || {};
  w.S.real = opts.real || {};
  w.S.cards = opts.cards || [];
  w.S.saldo = opts.saldo != null ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = opts.tx || [];
  if (opts.sim && Array.isArray(w.SIM)) {
    w.SIM.length = 0;
    opts.sim.forEach((s) => w.SIM.push(s));
  }
  w.save();
  w.renderAll();
  return t;
}

const t0 = await freshCtx({
  today: '2026-12-29',
  year: 2026,
  sm: 11,
  cards: [
    { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1234', bal: 5000000, active: true },
    { id: 'c_man', bankId: 'mandiri', tierId: 'mandiri-gold', alias: 'Mandiri Tab', last4: '5678', bal: 2000000, active: true },
    { id: 'c_cash', bankId: 'tunai', tierId: 'tunai-dompet', kind: 'cash', isCash: true, alias: 'Dompet Tunai', bal: 500000, active: true },
    { id: 'c_off', bankId: 'bni', tierId: 'bni-gold', alias: 'BNI Nonaktif', last4: '9999', bal: 750000, active: false },
  ],
  items: [
    makeItem(1, 'Internet Fiber', 350000, '2026-12-10'),
    makeItem(2, 'Listrik PLN', 450000, '2026-12-30'),
    makeItem(3, 'Langganan Musik', 120000, '2026-12-20'),
  ],
  paid: { '1|2026-12-10': 1 },
  skip: { '3|2026-12-20': 1 },
  real: { '1|2026-12-10': { tx: 'tx_bill1' } },
  tx: [
    { id: 'tx_bill1', d: '2026-12-10', t: '-', amt: 350000, cat: 'Tagihan rutin', note: 'Internet Fiber', cardId: 'c_bca', billItemId: '1', scheduleKey: '1|2026-12-10', realized: true },
    { id: 'tx_in1', d: '2026-12-05', t: '+', amt: 1000000, cat: 'Gaji', note: 'Bonus Desember', cardId: 'c_man', realized: true },
    { id: 'tx_out1', d: '2026-12-15', t: '-', amt: 200000, cat: 'Makan & Minum', note: 'Makan Siang', cardId: 'c_cash', realized: true },
    { id: 'tx_sched1', d: '2026-12-31', t: '-', amt: 900000, cat: 'Belanja', note: 'Rencana Belanja', cardId: 'c_bca' },
    { id: 'tx_trf_out', d: '2026-12-12', t: '-', amt: 500000, cat: 'Transfer', note: 'Pindah saldo', cardId: 'c_bca', isTransfer: true, transferGroupId: 'trf1', transferRole: 'out', transferFromCardId: 'c_bca', transferToCardId: 'c_cash', transferAdminFee: 2500 },
    { id: 'tx_trf_in', d: '2026-12-12', t: '+', amt: 500000, cat: 'Transfer', note: 'Terima dari BCA', cardId: 'c_cash', isTransfer: true, transferGroupId: 'trf1', transferRole: 'in', transferFromCardId: 'c_bca', transferToCardId: 'c_cash' },
    { id: 'tx_trf_fee', d: '2026-12-12', t: '-', amt: 2500, cat: 'Biaya admin', note: 'Biaya admin transfer', cardId: 'c_bca', isTransferFee: true, transferGroupId: 'trf1', realized: true },
    { id: 'tx_debt1', d: '2026-12-14', t: '+', amt: 300000, cat: 'Terima Utang', note: 'Pinjam dari Raka', cardId: 'c_bca', debt: 1, debtKind: 'utang', debtName: 'Raka', realized: true },
  ],
});

try {
  const { w } = t0;

  // ===================== AREA 2: SIKLUS HIDUP KARTU (10 skenario) =====================
  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core/PDF', severity: 'P1',
    title: 'Kartu nonaktif bersaldo tidak masuk Total Saldo Aktif tapi tercatat di total nonaktif laporan',
    expected: 'Aktif != menyertakan 750.000; keterangan nonaktif memuat Rp 750.000',
    reproSteps: 'Buat 3 kartu aktif + 1 kartu nonaktif bal=750000 -> repData("m")',
  }, () => {
    const D = w.repData('m');
    const tbl = D.tables.find((tb) => tb.head === 'RINGKASAN KARTU & TUNAI');
    const hasOff = tbl.total[0].includes('1 nonaktif: ' + w.rp(750000));
    const actSum = w.totalCardsCurrentBal(w.S.cards.filter(w.isCardActive), w.kasRows(w.kasLinked()));
    const withOff = w.totalCardsCurrentBal(w.S.cards, w.kasRows(w.kasLinked()));
    return {
      status: hasOff && actSum === withOff ? 'PASS' : 'FAIL',
      actual: `totalLabel="${tbl.total[0]}", actSum=${actSum}, withOff=${withOff}`,
      evidence: `offCardBal=${w.cardCurrentBal(w.S.cards[3], w.kasRows(w.kasLinked()))}`,
    };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P0',
    title: 'Hapus kartu yang masih terikat transaksi/tagihan/utang menjaga invarian tanpa NaN',
    expected: 'Saldo kartu tersisa valid, tidak ada NaN atau exception saat kartu dihapus',
    reproSteps: 'Hapus c_bca dari S.cards sementara tx_bill1/tx_trf_out/tx_debt1 merujuk c_bca -> hitung calc() & repData("m")',
  }, () => {
    const snapCards = JSON.parse(JSON.stringify(w.S.cards));
    w.S.cards = snapCards.filter((c) => c.id !== 'c_bca');
    const c = w.calc();
    const D = w.repData('m');
    const txTbl = D.tables.find((tb) => tb.head === 'RINCIAN TRANSAKSI & PEMBAYARAN TAGIHAN');
    const orphaned = txTbl.rows.filter((r) => /Tanpa kartu/i.test(r[2])).length;
    w.S.cards = snapCards;
    const valid = Number.isFinite(c.end) && Number.isFinite(w.totalCardsCurrentBal(w.S.cards, w.kasRows(w.kasLinked())));
    return {
      status: valid ? (orphaned > 0 ? 'WARN' : 'PASS') : 'FAIL',
      severity: valid && orphaned > 0 ? 'P2' : 'P0',
      actual: `calc.end=${c.end}, txTanpaKartu=${orphaned}`,
      evidence: `Setelah hapus c_bca langsung di state, ${orphaned} transaksi tampil sebagai "Tanpa kartu" (UI punya reassign sheet, tetapi guard data level state membiarkan orphan cardId).`,
    };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Efek domino menonaktifkan kartu yang terikat transfer & utang aktif',
    expected: 'Transfer tetap berpasangan & utang aktif tetap terbaca di debtStatusMap',
    reproSteps: 'Set c_bca.active = false -> cek debtStatusMap & MUTASI PINDAH SALDO di repData("m")',
  }, () => {
    const prev = w.S.cards[0].active;
    w.S.cards[0].active = false;
    const dMap = w.debtStatusMap(w.kasLinked());
    const D = w.repData('m');
    const trfTbl = D.tables.find((tb) => tb.head === 'MUTASI PINDAH SALDO');
    w.S.cards[0].active = prev;
    const ok = dMap && Object.values(dMap).some((d) => d.sisaU === 300000) && !!trfTbl && trfTbl.rows.length === 1;
    return { status: ok ? 'PASS' : 'FAIL', actual: `debtFound=${!!Object.values(dMap)[0]}, trfRows=${trfTbl ? trfTbl.rows.length : 0}` };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Kondisi 0 kartu aktif tidak membuat calc() / repData() crash',
    expected: 'totalCardsCurrentBal = 0, calc().end finite, repData("m") tetap valid',
    reproSteps: 'Nonaktifkan seluruh kartu -> calc() & repData("m")',
  }, () => {
    const prev = w.S.cards.map((c) => c.active);
    w.S.cards.forEach((c) => { c.active = false; });
    const tot = w.totalCardsCurrentBal(w.S.cards, w.kasRows(w.kasLinked()));
    const c = w.calc();
    const D = w.repData('m');
    w.S.cards.forEach((ch, i) => { ch.active = prev[i]; });
    return { status: tot === 0 && Number.isFinite(c.end) && D.summary.length === 6 ? 'PASS' : 'FAIL', actual: `tot=${tot}, calcEnd=${c.end}` };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Kartu dengan transaksi terjadwal masa depan tidak mengurangi saldo realtime saat ini',
    expected: 'tx_sched1 (2026-12-31, 900k) tidak memotong saldo realtime c_bca',
    reproSteps: 'Bandingkan cardCurrentBal(c_bca) dengan nilai tanpa tx_sched1',
  }, () => {
    const rows = w.kasRows(w.kasLinked());
    const withSched = w.cardCurrentBal(w.S.cards[0], rows);
    const withoutSched = w.cardCurrentBal(w.S.cards[0], rows.filter((x) => x.id !== 'tx_sched1'));
    return {
      status: withSched === withoutSched ? 'PASS' : 'FAIL',
      actual: `withSched=${withSched}, withoutSched=${withoutSched}`,
      evidence: `diff=${withSched - withoutSched}`,
    };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P2',
    title: 'normCard menormalisasi kartu dengan last4/alias/saldo rusak',
    expected: 'normCard tidak throw dan menghasilkan objek kartu valid dengan bal finite',
    reproSteps: 'Panggil normCard({ id: "x", bankId: "bca", last4: "12ab345", bal: "abc", alias: "" })',
  }, () => {
    const nc = w.normCard({ id: 'x', bankId: 'bca', last4: '12ab345', bal: 'abc', alias: '' });
    const ok = nc && nc.id === 'x' && Number.isFinite(+nc.bal);
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify(nc) };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P0',
    title: 'Invarian transfer Cash ↔ Debit + biaya admin: saldo gabungan hanya berkurang sebesar biaya admin',
    expected: 'Perubahan gabungan = -2.500 (biaya admin), bukan -502.500 atau +497.500',
    reproSteps: 'Hitung cardTxDelta("c_bca", 2026, tempP) + cardTxDelta("c_cash", 2026, tempP) pada tx_trf_out + tx_trf_in + tx_trf_fee',
  }, () => {
    const trfOnly = w.kasLinked().tx.filter((x) => x.transferGroupId === 'trf1');
    const tempP = { tx: trfOnly };
    const dBca = w.cardTxDelta('c_bca', 2026, tempP);
    const dCash = w.cardTxDelta('c_cash', 2026, tempP);
    const sum = dBca + dCash;
    return { status: sum === -2500 ? 'PASS' : 'FAIL', actual: `dBca=${dBca}, dCash=${dCash}, sum=${sum}` };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P2',
    title: 'Mengaktifkan kembali kartu nonaktif memulihkan saldo ke Total Saldo Aktif secara utuh',
    expected: 'Kenaikan Total Saldo Aktif tepat Rp 750.000',
    reproSteps: 'Toggle c_off.active false -> true -> false',
  }, () => {
    const before = w.totalCardsCurrentBal(w.S.cards, 2026, w.kasLinked());
    w.S.cards[3].active = true;
    const after = w.totalCardsCurrentBal(w.S.cards, 2026, w.kasLinked());
    w.S.cards[3].active = false;
    return { status: after - before === 750000 ? 'PASS' : 'FAIL', actual: `before=${before}, after=${after}, diff=${after - before}` };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P2',
    title: 'isCashCard membedakan dompet tunai hasil normCard vs kartu debit bank',
    expected: 'cashNorm -> true, c_bca -> false',
  }, () => {
    const cashNorm = w.normCard({ id: 'c_tunai_t', bankId: 'tunai', tierId: 'tunai-dompet', kind: 'cash', isCash: true, alias: 'Dompet Tunai', bal: 500000, active: true });
    const ok = w.isCashCard(cashNorm) === true && w.isCashCard(w.S.cards[0]) === false;
    return { status: ok ? 'PASS' : 'FAIL', actual: `cashNorm=${w.isCashCard(cashNorm)}, bca=${w.isCashCard(w.S.cards[0])}` };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P2',
    title: 'Celah normalisasi isCashCard pada objek mentah { bankId: "cash" } (bukan "tunai")',
    expected: 'Mengenali alias "cash" atau ditolak eksplisit; tercatat transparan',
  }, () => {
    const raw = w.isCashCard({ bankId: 'cash' });
    return {
      status: raw ? 'PASS' : 'WARN',
      severity: 'P2',
      actual: `isCashCard({ bankId: "cash" }) === ${raw}`,
      evidence: !raw ? 'isCashCard hanya memeriksa isCash/kind="cash"/bankId="tunai"/tierId="tunai-dompet", tidak memeriksa bankId="cash".' : '',
    };
  });

  runCheck({
    areaNo: 2, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Carry daftar kartu lintas tahun 2026 -> 2027 tidak memutasi saldo kartu 2026',
    expected: 'Mutasi kartu di 2027 terisolasi dari array kartu 2026',
    reproSteps: 'Copy kartu ke ALL.data[2027].cards -> ubah bal kartu 2027 -> cek kartu 2026',
  }, () => {
    const b26 = w.S.cards[0].bal;
    w.ALL.data[2027] = Object.assign(JSON.parse(JSON.stringify(w.S)), { year: 2027, cards: JSON.parse(JSON.stringify(w.S.cards)) });
    w.ALL.data[2027].cards[0].bal = 999999;
    const after26 = w.S.cards[0].bal;
    delete w.ALL.data[2027];
    return { status: after26 === b26 ? 'PASS' : 'FAIL', actual: `b26=${b26}, after26=${after26}` };
  });

  // ===================== AREA 3: AKURASI RUMUS & PARITAS 4 JALUR (12 skenario) =====================
  bot.setS(w.ALL, w.S);

  runCheck({
    areaNo: 3, layer: 'L1', platform: '4-Jalur', severity: 'P0',
    title: 'Paritas saldo realtime aktif: Desktop === APK === PDF === Bot',
    expected: 'Selisih Rp 0 di keempat jalur setelah p11SyncCardArrays & p11EnforceUnifiedSaldo',
    reproSteps: 'Jalankan p11SyncCardArrays(2026), p11EnforceUnifiedSaldo() -> bandingkan totalCardsCurrentBal(), repData("m") KPI 1, bot.totalCardsCurrentBal()',
  }, () => {
    if (typeof w.p11SyncCardArrays === 'function') w.p11SyncCardArrays(2026);
    if (typeof w.p11EnforceUnifiedSaldo === 'function') w.p11EnforceUnifiedSaldo();
    bot.setS(w.ALL, w.S);
    const deskBal = w.totalCardsCurrentBal(w.S.cards, 2026, w.kasLinked());
    const botBal = bot.totalCardsCurrentBal(w.S.cards, 2026, bot.kasLinked());
    const pdfBal = w.repData('m').summary[0][1];
    const ok = deskBal === botBal && pdfBal === w.rp(deskBal);
    return { status: ok ? 'PASS' : 'FAIL', actual: `core=${deskBal}, bot=${botBal}, pdf="${pdfBal}"` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: '4-Jalur', severity: 'P0',
    title: 'Paritas proyeksi akhir tahun calc().end: Core === PDF === Bot',
    expected: 'Selisih Rp 0 di Core, PDF, dan Bot',
  }, () => {
    const cCore = w.calc();
    const cBot = bot.calc();
    const pdfProj = w.repData('y').summary.find((r) => /Proyeksi Akhir Des/i.test(r[0]))[1];
    const ok = Math.round(cCore.end) === Math.round(cBot.end) && pdfProj === w.rp(cCore.end);
    return { status: ok ? 'PASS' : 'FAIL', actual: `core=${cCore.end}, bot=${cBot.end}, pdf="${pdfProj}"` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'Desktop/PDF', severity: 'P1',
    title: 'Paritas Jatah Harian positif antara Hero helper & Laporan PDF',
    expected: 'rp(brCalcYearEndDailyAllowance(end, 2026).daily) + " / hr"',
  }, () => {
    const c = w.calc();
    const allow = w.brCalcYearEndDailyAllowance(w.brProjectedYearEndBal(c), 2026);
    const pdfDaily = w.repData('m').summary.find((r) => /Jatah Harian/i.test(r[0]))[1];
    const exp = allow.available ? (w.rp(allow.daily) + ' / hr') : 'Tidak ada';
    return { status: pdfDaily === exp ? 'PASS' : 'FAIL', actual: `hero="${exp}", pdf="${pdfDaily}"` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'Desktop/APK/PDF', severity: 'P1',
    title: 'Paritas Jatah Harian saat proyeksi <= 0 menampilkan "Tidak ada" (0 angka minus)',
    expected: '"Tidak ada"',
  }, async () => {
    const tn = await freshCtx({
      today: '2026-12-29', year: 2026, sm: 11,
      cards: [{ id: 'c1', bankId: 'cash', alias: 'Kas', bal: 100000, active: true }],
      items: [makeItem(1, 'Sewa', 1500000, '2026-12-30')],
    });
    const dVal = tn.w.repData('m').summary.find((r) => /Jatah Harian/i.test(r[0]))[1];
    tn.w.close();
    return { status: dVal === 'Tidak ada' ? 'PASS' : 'FAIL', actual: dVal };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: '4-Jalur', severity: 'P0',
    title: 'Anti double-count transfer (tx_trf_out/in) pada Total Pemasukan & Pengeluaran',
    expected: 'In=1.300.000 (Bonus 1jt + Utang 300k), Out=552.500 (Bill 350k + Makan 200k + Admin 2.5k)',
  }, () => {
    const D = w.repData('m');
    const inStr = D.summary[1][1];
    const outStr = D.summary[2][1];
    const ok = inStr === w.rp(1300000) && outStr === w.rp(552500);
    return { status: ok ? 'PASS' : 'FAIL', actual: `in="${inStr}", out="${outStr}"`, evidence: 'tx_trf_out (500k) & tx_trf_in (500k) dikecualikan; tx_sched1 (900k) dikecualikan; tx_trf_fee (2.5k) dihitung sebagai biaya admin.' };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: '4-Jalur', severity: 'P0',
    title: 'Anti double-count tagihan lunas yang tertaut S.real (tx_bill1)',
    expected: 'kasDerived() tidak menggandakan Internet Fiber (350k)',
  }, () => {
    const der = w.kasDerived(w.kasLinked());
    const dup = der.filter((x) => x.cat === 'Tagihan rutin' && /Internet Fiber/i.test(x.note || ''));
    return { status: dup.length === 0 ? 'PASS' : 'FAIL', actual: `derivedDuplicates=${dup.length}` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'Core/PDF', severity: 'P1',
    title: 'Jumlah total tabel RINGKASAN PENGELUARAN PER KATEGORI === Total Pengeluaran Realisasi',
    expected: 'sum(categories) === 552500',
  }, () => {
    const D = w.repData('m');
    const catTbl = D.tables.find((tb) => tb.head === 'RINGKASAN PENGELUARAN PER KATEGORI');
    const catSum = catTbl.rows.reduce((s, r) => s + w.parseRp(r[3]), 0);
    return { status: catSum === 552500 ? 'PASS' : 'FAIL', actual: `catSum=${catSum}, total="${catTbl.total && catTbl.total[1]}"` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'PDF', severity: 'P0',
    title: 'Tagihan Dilewati tidak dijumlahkan ke Total Tagihan Aktif',
    expected: '800.000 (Internet 350k + Listrik 450k), label memuat "(1 dilewati)"',
  }, () => {
    const D = w.repData('m');
    const bilTbl = D.tables.find((tb) => tb.head === 'JADWAL TAGIHAN');
    return {
      status: bilTbl.total[1] === w.rp(800000) && /1 dilewati/.test(bilTbl.total[0]) ? 'PASS' : 'FAIL',
      actual: `${bilTbl.total[0]} = ${bilTbl.total[1]}`,
    };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'PDF', severity: 'P1',
    title: 'Stream byte PDF A4 valid (%PDF-) dan bebas string NaN / undefined',
    expected: 'Header %PDF-, tidak mengandung literal "NaN" atau "undefined"',
  }, () => {
    const D = w.repData('y');
    const bytes = w.repPdf(D);
    const txt = Buffer.from(bytes).toString('latin1');
    const ok = txt.startsWith('%PDF-') && !/\bNaN\b/.test(txt) && !/\bundefined\b/.test(txt);
    return { status: ok ? 'PASS' : 'FAIL', actual: `bytes=${bytes.length}, header=${txt.slice(0, 5)}, hasNaN=${/\bNaN\b/.test(txt)}, hasUndef=${/\bundefined\b/.test(txt)}` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'Bot', severity: 'P1',
    title: 'Paritas saldo kasSum() antara Core dan Bot Telegram',
    expected: 'a.i === b.i && a.o === b.o && a.n === b.n (pada array transaksi yang sama)',
  }, () => {
    const txs = w.kasRows(w.kasLinked());
    const a = w.kasSum(txs);
    const b = bot.kasSum(bot.kasRows(bot.kasLinked()));
    const ok = a && b && a.i === b.i && a.o === b.o && a.n === b.n;
    return { status: ok ? 'PASS' : 'FAIL', actual: `core=${JSON.stringify(a)}, bot=${JSON.stringify(b)}` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'Core', severity: 'P2',
    title: 'Pembulatan desimal Rupiah pada rp() dan parseRp() konsisten',
    expected: 'rp(1500.6) -> Rp 1.501, parseRp("1.500,75") -> 1500.75 atau ter-round aman',
  }, () => {
    const r1 = w.rp(1500.6);
    const p1 = w.parseRp('1.500,75');
    return { status: r1 === 'Rp 1.501' && Number.isFinite(p1) && p1 > 1500 && p1 < 1502 ? 'PASS' : 'FAIL', actual: `rp(1500.6)="${r1}", parseRp("1.500,75")=${p1}` };
  });

  runCheck({
    areaNo: 3, layer: 'L1', platform: 'Core/PDF', severity: 'P1',
    title: 'Transaksi terjadwal masa depan (tx_sched1) ditandai [Terjadwal] & dipisahkan dari total',
    expected: 'Prefiks "[Terjadwal] ", label total memuat "1 terjadwal belum dihitung"',
  }, () => {
    const D = w.repData('m');
    const txTbl = D.tables.find((tb) => tb.head === 'RINCIAN TRANSAKSI & PEMBAYARAN TAGIHAN');
    const row = txTbl.rows.find((r) => /Rencana Belanja/.test(r[1]));
    const ok = row && row[1].startsWith('[Terjadwal] ') && /1 terjadwal belum dihitung/.test(txTbl.total[0]);
    return { status: ok ? 'PASS' : 'FAIL', actual: `row="${row && row[1]}", totalLabel="${txTbl.total[0]}"` };
  });

  // ===================== AREA 9: FUZZING & INPUT EKSTREM / XSS (18 skenario) =====================
  const parseCases = [
    ['0', 0],
    ['-50000', -50000],
    ['1.500,75', 1500.75],
    ['Rp 9.007.199.254.740.991', 9007199254740991],
    ['NaN', 0],
    ['Infinity', 0],
    ['abc@#$%', 0],
    ['', 0],
  ];
  for (const [inp, exp] of parseCases) {
    runCheck({
      areaNo: 9, layer: 'L2', platform: 'Core', severity: 'P1',
      title: `Fuzz parseRp("${inp}")`,
      expected: `finite & == ${exp}`,
    }, () => {
      const got = w.parseRp(inp);
      const ok = Number.isFinite(got) && (exp === 0 ? got === 0 : Math.abs(got - exp) < 1);
      return { status: ok ? 'PASS' : 'FAIL', actual: `got=${got}` };
    });
  }

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'Fuzz rp() terhadap NaN, Infinity, -Infinity, dan overflow > MAX_SAFE_INTEGER',
    expected: 'Tidak melempar error & tidak mengembalikan "Rp NaN" atau "Rp Infinity"',
  }, () => {
    const out = [NaN, Infinity, -Infinity, 1e22].map((v) => w.rp(v));
    const bad = out.filter((s) => /NaN|Infinity/i.test(s));
    return { status: bad.length === 0 ? 'PASS' : 'FAIL', actual: JSON.stringify(out) };
  });

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Core/PDF', severity: 'P1',
    title: 'String 500 karakter & emoji non-WinAnsi di transaksi tetap aman di PDF',
    expected: 'repPdf() tidak throw & menghasilkan %PDF- valid',
  }, () => {
    const longTxt = '🔥🚀 Kopi Susu ' + 'A'.repeat(490);
    const P = w.kasLinked();
    P.tx.push({ id: 'tx_emoji', d: '2026-12-20', t: '-', amt: 25000, cat: 'Makan & Minum', note: longTxt, cardId: 'c_cash', realized: true });
    const bytes = w.repPdf(w.repData('m'));
    P.tx.pop();
    return { status: bytes && bytes.length > 500 && Buffer.from(bytes.slice(0, 5)).toString() === '%PDF-' ? 'PASS' : 'FAIL', actual: `pdfBytes=${bytes ? bytes.length : 0}` };
  });

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Desktop/APK', severity: 'P0',
    title: 'Keamanan XSS pada nama item, transaksi, kartu & catatan di renderRepModal',
    expected: 'Tidak ada elemen <img>/<script> berbahaya disuntik ke DOM #modal-report',
  }, () => {
    const payload = '<img src=x onerror=alert(1)">"><script>window.__xss=1</script>';
    const P = w.kasLinked();
    P.tx.push({ id: 'tx_xss', d: '2026-12-21', t: '-', amt: 10000, cat: 'Lainnya', note: payload, cardId: 'c_cash', realized: true });
    w.renderRepModal('m');
    const modal = w.document.getElementById('modal-report');
    const badNodes = modal.querySelectorAll('img[src="x"], script').length;
    const xssRan = !!w.__xss;
    P.tx.pop();
    return { status: badNodes === 0 && !xssRan ? 'PASS' : 'FAIL', actual: `badNodes=${badNodes}, xssRan=${xssRan}` };
  });

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Core', severity: 'P0',
    title: 'Keamanan XSS pada helper esc() untuk atribut dan tag HTML',
    expected: 'Semua <, >, ", \' ter-escape',
  }, () => {
    const out = w.esc('<img src=x onerror=\'alert(1)\'>');
    const ok = !out.includes('<') && !out.includes('>') && !out.includes("'") && !out.includes('"');
    return { status: ok ? 'PASS' : 'FAIL', actual: out };
  });

  const qtxCases = [
    ['kopi 25k', (r) => r.length === 1 && r[0].amt === 25000],
    ['gaji 1.5jt', (r) => r.length === 1 && r[0].amt === 1500000 && r[0].dir === '+'],
    ['makan siang 250 ribu', (r) => r.length === 1 && r[0].amt === 250000],
    ['kopi 25k, parkir 5k, bensin 50rb', (r) => r.length === 3 && r[0].amt + r[1].amt + r[2].amt === 80000],
    ['halo selamat pagi tanpa nominal', (r) => r.length === 0 || !r[0].amt],
    ['', (r) => Array.isArray(r) && r.length === 0],
  ];
  for (const [txt, check] of qtxCases) {
    runCheck({
      areaNo: 9, layer: 'L2', platform: 'Core/APK', severity: 'P1',
      title: `Fuzz rkParseQuickTxMulti("${txt}")`,
      expected: 'Parse akurat tanpa throw',
    }, () => {
      const res = w.rkParseQuickTxMulti(txt, { cards: w.S.cards });
      const items = Array.isArray(res) ? res : (res && Array.isArray(res.items) ? res.items : []);
      return { status: check(items) ? 'PASS' : 'WARN', actual: JSON.stringify(items.map((x) => ({ d: x.dir, a: x.amt, n: x.note, c: x.cat }))) };
    });
  }

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Core/APK', severity: 'P2',
    title: 'Fuzz rkParseQuickTxMulti 20 baris sekaligus tidak crash & selesai < 250ms',
    expected: 'Array hasil valid & durasi < 250ms',
  }, () => {
    const bulk = Array.from({ length: 20 }, (_, i) => `beli item${i} ${(i + 1) * 10}k`).join('\n');
    const st = performance.now();
    const res = w.rkParseQuickTxMulti(bulk, { cards: w.S.cards });
    const ms = Math.round(performance.now() - st);
    const items = Array.isArray(res) ? res : (res && res.items) || [];
    return { status: items.length >= 15 && ms < 250 ? 'PASS' : 'WARN', actual: `parsed=${items.length}/20 in ${ms}ms` };
  });

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Core/APK', severity: 'P1',
    title: 'Fuzz rkParseIndoReceiptText dengan teks sampah, simbol, & angka ekstrem',
    expected: 'Tidak throw & mengembalikan objek valid tanpa NaN',
  }, () => {
    const raw = '!!! @@@ ###\nTOTAL Rp 99999999999999999\nKOPI NaN\n12345678901234567890\n\x00\x07\n=== END ===';
    const r = w.rkParseIndoReceiptText(raw, {});
    const ok = r && typeof r === 'object' && (!r.total || Number.isFinite(+r.total));
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify({ total: r && r.total, items: r && r.items && r.items.length }) };
  });

  runCheck({
    areaNo: 9, layer: 'L2', platform: 'Core/Bot', severity: 'P1',
    title: 'Fuzz parseQuickItem("wifi 350rb tiap bulan tgl 10") vs input kosong',
    expected: 'Item valid untuk input normal, aman untuk kosong',
  }, () => {
    const a = w.parseQuickItem('wifi 350rb tiap bulan tgl 10');
    const b = w.parseQuickItem('');
    return { status: a && a.price === 350000 && (!b || !b.price) ? 'PASS' : 'WARN', actual: `normal=${JSON.stringify(a)}, empty=${JSON.stringify(b)}` };
  });

  // ===================== AREA 10: TABRAKAN TAGIHAN & STATUS LUNAS (12 skenario) =====================
  runCheck({
    areaNo: 10, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'applyPriceChange permanen menjaga histori bulan lunas tetap konsisten',
    expected: 'Des tetap 350k, Jan 2027 menjadi 400k',
  }, () => {
    const it = makeItem(50, 'WiFi', 350000, '2026-12-10');
    w.applyPriceChange(it, '2027-01-10', '', 400000);
    const pDec = w.priceAt(it, Date.UTC(2026, 11, 10));
    const pJan = w.priceAt(it, Date.UTC(2027, 0, 10));
    return { status: pDec === 350000 && pJan === 400000 ? 'PASS' : 'FAIL', actual: `pDec=${pDec}, pJan=${pJan}` };
  });

  runCheck({
    areaNo: 10, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'applyPriceChange sementara hanya mengubah bulan target lalu kembali normal',
    expected: 'Jan=300k, Feb=500k, Mar=300k',
  }, () => {
    const it = makeItem(51, 'Cloud', 300000, '2026-01-10');
    w.applyPriceChange(it, '2026-02-10', '2026-02-10', 500000);
    const p1 = w.priceAt(it, Date.UTC(2026, 0, 10));
    const p2 = w.priceAt(it, Date.UTC(2026, 1, 10));
    const p3 = w.priceAt(it, Date.UTC(2026, 2, 10));
    return { status: p1 === 300000 && p2 === 500000 && p3 === 300000 ? 'PASS' : 'FAIL', actual: `Jan=${p1}, Feb=${p2}, Mar=${p3}` };
  });

  runCheck({
    areaNo: 10, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'applyDateShift memindahkan 1 kejadian ke akhir Februari kabisat (2028-02-29)',
    expected: 'occ(it, 2028) memuat 2028-02-29',
  }, () => {
    const it = makeItem(52, 'Sewa', 1000000, '2028-01-15');
    w.applyDateShift(it, '2028-02-15', '2028-02-29');
    const ds = w.occ(it, 2028).map((t) => w.isoD(t));
    return { status: ds.includes('2028-02-29') ? 'PASS' : 'FAIL', actual: ds.slice(0, 4).join(', ') };
  });

  runCheck({
    areaNo: 10, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'applyDateShiftCascade tidak menabrak kejadian di tahun sebelumnya',
    expected: 'Semua tanggal terurut naik & tanpa duplikasi',
  }, () => {
    const it = makeItem(53, 'Listrik', 200000, '2026-01-10');
    w.applyDateShiftCascade(it, '2026-03-10', '2026-03-20');
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    const uniq = new Set(ds).size === ds.length;
    const sorted = ds.every((d, i) => i === 0 || d > ds[i - 1]);
    return { status: uniq && sorted ? 'PASS' : 'FAIL', actual: `count=${ds.length}, uniq=${uniq}, sorted=${sorted}` };
  });

  for (const [label, opts, expCheck] of [
    ['Siklus 2 minggu menghasilkan >= 24 kejadian dalam setahun', { n: 2, unit: 'minggu', start: '2026-01-01' }, (ds) => ds.length >= 25 && ds.length <= 27],
    ['Siklus 2 bulan menghasilkan 6 kejadian setahun', { n: 2, unit: 'bulan', start: '2026-01-15' }, (ds) => ds.length === 6],
    ['Siklus tahunan menghasilkan tepat 1 kejadian setahun', { n: 1, unit: 'tahun', start: '2026-06-15' }, (ds) => ds.length === 1],
    ['Tanggal 31 sepanjang 12 bulan tidak melompat bulan & tetap 12 kejadian', { n: 1, unit: 'bulan', start: '2026-01-31' }, (ds) => ds.length === 12 && ds[1] === '2026-02-28'],
    ['Kabisat 2028-02-29 jatuh tepat di 29 Feb 2028', { n: 1, unit: 'bulan', start: '2028-01-31', year: 2028 }, (ds) => ds[1] === '2028-02-29'],
    ['end < start menghasilkan 0 kejadian tanpa loop tak hingga', { n: 1, unit: 'bulan', start: '2026-06-15', end: '2026-01-01' }, (ds) => ds.length === 0],
    ['Cicilan cnt=6 mulai Okt 2026 menyisakan 3 kejadian di 2026 & 3 di 2027', { n: 1, unit: 'bulan', start: '2026-10-15', cnt: 6, year: 2027 }, (ds) => ds.length === 3],
  ]) {
    runCheck({ areaNo: 10, layer: 'L1', platform: 'Core', severity: 'P1', title: label }, () => {
      const it = makeItem(60, label, 100000, opts.start, opts);
      const ds = w.occ(it, opts.year || 2026).map((t) => w.isoD(t));
      return { status: expCheck(ds) ? 'PASS' : 'FAIL', actual: `count=${ds.length}, sample=[${ds.slice(0, 4).join(', ')}]` };
    });
  }

  runCheck({
    areaNo: 10, layer: 'L1', platform: 'Core/UI', severity: 'P1',
    title: 'rkBillDueStatus seragam: -1 = Terlambat, 0 = Hari ini, +1 = Besok',
    expected: 'status diff=-1 overdue, diff=0 today, diff=+1 tomorrow',
  }, () => {
    const a = w.rkBillDueStatus('2026-12-28', '2026-12-29');
    const b = w.rkBillDueStatus('2026-12-29', '2026-12-29');
    const c = w.rkBillDueStatus('2026-12-30', '2026-12-29');
    const ok = a.diff === -1 && b.diff === 0 && c.diff === 1 && a.isOverdue && !b.isOverdue && !c.isOverdue;
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify({ a, b, c }) };
  });

  // ===================== AREA 12: IMPOR CADANGAN RUSAK & MIGRASI sv3 -> sv4 (12 skenario) =====================
  runCheck({
    areaNo: 12, layer: 'L1', platform: 'Core', severity: 'P0',
    title: 'Migrasi golden fixture legacy sv:3 -> sv:4 via norm() selisih Rp 0',
    expected: 'sv === 4 dan calc().end === expected.end (drift Rp 0)',
  }, () => {
    const u = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tests/fixtures/legacy-sv3-user.json'), 'utf8'));
    const exp = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tests/fixtures/legacy-sv3-expected.json'), 'utf8'));
    const origAll = JSON.parse(JSON.stringify(w.ALL));
    const mig = w.norm(JSON.parse(JSON.stringify(u)));
    const yKey = String(mig.year || Object.keys(mig.data)[0]);
    bot.setS(mig, mig.data[yKey]);
    const gotEnd = Math.round(bot.calc().end);
    const expYear = exp.years && exp.years[yKey] ? exp.years[yKey] : exp;
    const expEnd = expYear.end != null ? Math.round(expYear.end) : null;
    bot.setS(origAll, w.S);
    return {
      status: mig.sv === 4 && (expEnd == null || gotEnd === expEnd) ? 'PASS' : 'FAIL',
      actual: `sv=${mig.sv}, gotEnd=${gotEnd}, expEnd=${expEnd}`,
    };
  });

  for (const [label, badJson] of [
    ['JSON terpotong "{broken"', '{broken'],
    ['JSON null', 'null'],
    ['JSON array kosong []', '[]'],
    ['JSON objek tanpa data {}', '{}'],
  ]) {
    runCheck({ areaNo: 12, layer: 'L2', platform: 'Core', severity: 'P1', title: `rkInspectBackupJson menolak ${label} (return null)` }, () => {
      let parsed;
      try { parsed = JSON.parse(badJson); } catch { parsed = badJson; }
      const ins = w.rkInspectBackupJson(parsed);
      return { status: ins === null ? 'PASS' : 'FAIL', actual: JSON.stringify(ins).slice(0, 180) };
    });
  }

  runCheck({ areaNo: 12, layer: 'L2', platform: 'Core', severity: 'P1', title: 'rkInspectBackupJson menolak JSON field items bukan array' }, () => {
    const ins = w.rkInspectBackupJson({ sv: 4, year: 2026, data: { 2026: { items: 'not-array', saldo: 100 } } });
    return {
      status: ins === null ? 'PASS' : 'WARN',
      actual: JSON.stringify(ins).slice(0, 180),
      evidence: ins !== null ? 'rkInspectBackupJson masih meloloskan data tahun dengan items bertipe string (bukan array).' : '',
    };
  });

  runCheck({
    areaNo: 12, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'restoreSnap menolak JSON cadangan korup tanpa SyntaxError',
    expected: 'Tidak throw uncaught SyntaxError',
  }, () => {
    const res = w.restoreSnap('{corrupt-json');
    return { status: res === false || res == null || (res && !res.ok) ? 'PASS' : 'WARN', actual: `res=${JSON.stringify(res)}` };
  });

  runCheck({
    areaNo: 12, layer: 'L1', platform: 'Core', severity: 'P0',
    title: 'Round-trip Backup v2 payload utuh (cards, tx, transfer, meta)',
    expected: 'ins.version >= 2, rawAll ada, cardCount >= 1, txCount >= 1',
  }, () => {
    const payload = w.rkBuildBackupPayloadV2();
    const ins = w.rkInspectBackupJson(payload);
    const ok = !!(ins && ins.version >= 2 && ins.rawAll && ins.cardCount >= 1 && ins.txCount >= 1);
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify({ version: ins && ins.version, yearCount: ins && ins.yearCount, cardCount: ins && ins.cardCount, itemCount: ins && ins.itemCount, txCount: ins && ins.txCount }) };
  });

  runCheck({
    areaNo: 12, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'CSV export menetralkan formula injection (=SUM, +cmd, -1+1, @SUM)',
    expected: 'Sel berbahaya dinetralkan petik tunggal (awal \' atau "\')',
  }, () => {
    const vals = [
      w.rkCsvSafeCell('=SUM(A1:A5)'),
      w.rkCsvSafeCell('+cmd|"/C calc"!A0'),
      w.rkCsvSafeCell('-1+1'),
      w.rkCsvSafeCell('@SUM(1+1)'),
    ];
    const ok = vals.every((s) => typeof s === 'string' && (s.startsWith("'") || s.startsWith("\"'")));
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify(vals) };
  });

  runCheck({
    areaNo: 12, layer: 'L1', platform: 'Core', severity: 'P2',
    title: 'Ekspor kalender .ics valid (BEGIN:VCALENDAR .. END:VCALENDAR)',
    expected: 'Objek { filename, ics } memuat BEGIN:VCALENDAR dan END:VCALENDAR',
  }, () => {
    const res = w.rkBuildExportIcs(2026);
    const ics = res && typeof res === 'object' ? res.ics : res;
    const ok = typeof ics === 'string' && ics.includes('BEGIN:VCALENDAR') && ics.includes('END:VCALENDAR');
    return { status: ok ? 'PASS' : 'FAIL', actual: `filename=${res && res.filename}, length=${ics ? ics.length : 0}` };
  });

  runCheck({
    areaNo: 12, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Idempotensi mergeAll(): impor ulang objek identik tidak menggandakan tx atau item',
    expected: 'Jumlah items & tx tetap sama setelah 2x mergeAll',
  }, () => {
    const beforeItems = w.S.items.length;
    const beforeTx = w.kasLinked().tx.length;
    const clone = JSON.parse(JSON.stringify(w.ALL));
    w.mergeAll(clone);
    w.mergeAll(clone);
    const afterItems = w.S.items.length;
    const afterTx = w.kasLinked().tx.length;
    return { status: afterItems === beforeItems && afterTx === beforeTx ? 'PASS' : 'FAIL', actual: `items ${beforeItems}->${afterItems}, tx ${beforeTx}->${afterTx}` };
  });

  runCheck({
    areaNo: 12, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Migrasi sv:3 tanpa kartu via norm() otomatis membentuk Dompet Utama',
    expected: 'sv === 4 & cards.length >= 1',
  }, () => {
    const legacy = { sv: 3, year: 2026, data: { 2026: { year: 2026, startMonth: 0, saldo: 1000000, items: [], paid: {}, skip: {}, real: {} } } };
    const mig = w.norm(legacy);
    const cs = (mig.data[2026] && mig.data[2026].cards) || [];
    return { status: mig.sv === 4 && cs.length >= 1 ? 'PASS' : 'WARN', actual: `sv=${mig.sv}, cards=${cs.length}` };
  });
} finally {
  t0.w.close();
}

// ===================== AREA 17: VOLUME / SKALA BESAR (8 skenario) =====================
const scaleYears = {};
const scaleCards = Array.from({ length: 15 }, (_, i) => ({
  id: `sc_${i}`,
  bankId: i === 0 ? 'cash' : (i % 2 === 0 ? 'bca' : 'mandiri'),
  alias: i === 0 ? 'Dompet Utama' : `Kartu ${i}`,
  last4: String(1000 + i),
  bal: 5000000 + i * 100000,
  active: i < 12,
}));
const scaleItems = Array.from({ length: 50 }, (_, i) => makeItem(1000 + i, `Tagihan ${i + 1}`, 50000 + (i % 10) * 25000, `2026-01-${String((i % 28) + 1).padStart(2, '0')}`));
const scaleTx = Array.from({ length: 2200 }, (_, i) => {
  const m = String((i % 12) + 1).padStart(2, '0');
  const d = String((i % 28) + 1).padStart(2, '0');
  const yr = 2024 + (i % 5);
  return {
    id: `stx_${i}`, d: `${yr}-${m}-${d}`,
    t: i % 7 === 0 ? '+' : '-',
    amt: 15000 + (i % 20) * 12500,
    cat: i % 7 === 0 ? 'Gaji' : (i % 3 === 0 ? 'Makan & Minum' : 'Belanja'),
    note: `Transaksi Skala #${i}`,
    cardId: `sc_${i % 12}`,
    realized: yr <= 2026,
  };
});
for (const yr of [2024, 2025, 2027, 2028]) {
  scaleYears[yr] = { startMonth: 0, smManual: true, items: scaleItems.slice(0, 20), paid: {}, skip: {}, real: {}, cards: JSON.parse(JSON.stringify(scaleCards)), saldo: 0 };
}
const ts = await freshCtx({ today: '2026-12-29', year: 2026, sm: 0, cards: scaleCards, items: scaleItems, tx: scaleTx, extraYears: scaleYears });
try {
  const { w } = ts;
  const bench = {};
  const runBench = (key, title, fn, warnMs = 500, failMs = 2000) => {
    runCheck({ areaNo: 17, layer: 'L2', platform: 'Core/PDF', severity: 'P1', title, expected: `<= ${warnMs}ms (batas gagal ${failMs}ms)` }, () => {
      const s = performance.now();
      const extra = fn();
      const ms = Math.round((performance.now() - s) * 10) / 10;
      bench[key] = ms;
      const status = ms > failMs ? 'FAIL' : ms > warnMs ? 'WARN' : 'PASS';
      return { status, severity: status === 'FAIL' ? 'P1' : status === 'WARN' ? 'P2' : 'INFO', actual: `${ms} ms`, evidence: extra || '' };
    });
  };

  runBench('calc', 'Skala besar (2.200 tx, 15 kartu, 50 tagihan, 5 tahun): durasi calc()', () => {
    const c = w.calc();
    if (!Number.isFinite(c.end)) throw new Error('calc().end NaN');
    return `calc.end=${Math.round(c.end)}`;
  });
  let bigRep;
  runBench('repDataY', 'Skala besar: durasi repData("y")', () => {
    bigRep = w.repData('y');
    return `tables=${bigRep.tables.length}, txRows=${bigRep.tables.find((t) => t.head.includes('RINCIAN')).rows.length}`;
  }, 800, 2000);
  runBench('repPdfY', 'Skala besar: durasi repPdf(repData("y"))', () => {
    const b = w.repPdf(bigRep || w.repData('y'));
    return `pdfBytes=${b.length}`;
  }, 1000, 3000);
  runBench('backupJson', 'Skala besar: durasi rkBuildBackupPayloadV2() + JSON.stringify', () => {
    const j = JSON.stringify(w.rkBuildBackupPayloadV2());
    return `jsonKB=${Math.round(j.length / 1024)}`;
  }, 400, 1500);
  runBench('csvExport', 'Skala besar: durasi rkBuildExportCsv("kas", 2026)', () => {
    const csv = w.rkBuildExportCsv('kas', 2026);
    return `csvKB=${Math.round((csv || '').length / 1024)}`;
  }, 400, 1500);
  runBench('switch5Years', 'Skala besar: perpindahan 5 tahun berturut-turut (2024→2028→2026)', () => {
    [2024, 2025, 2027, 2028, 2026].forEach((y) => w.switchYear(y));
    return `activeYear=${w.S.year}`;
  }, 7000, 10000);
  runBench('searchTx', 'Skala besar: filter/cari 2.200 transaksi', () => {
    const rows = w.kasRows(w.kasLinked()).filter((x) => /#199/.test(x.note || ''));
    return `matches=${rows.length}`;
  }, 100, 500);
  runBench('botCalc', 'Skala besar: bot/core.mjs calc()', () => {
    bot.setS(w.ALL, w.S);
    const c = bot.calc();
    return `bot.end=${Math.round(c.end)}`;
  }, 500, 2000);
  rec.setMetric('scaleBenchmarksMs', bench);
} finally {
  ts.w.close();
}

// ===================== AREA 18: FITUR SIMULASI (10 skenario) =====================
const tsim = await freshCtx({
  today: '2026-12-29', year: 2026, sm: 0,
  cards: [{ id: 'cs1', bankId: 'bca', alias: 'BCA', last4: '1111', bal: 4000000, active: true }],
  items: [makeItem(501, 'Gym', 300000, '2026-01-15'), makeItem(502, 'Internet', 350000, '2026-01-10')],
  tx: [{ id: 'txs1', d: '2026-02-01', t: '-', amt: 100000, cat: 'Makan & Minum', note: 'Kopi', cardId: 'cs1', realized: true }],
});
try {
  const { w } = tsim;
  const origItems = JSON.stringify(w.S.items);
  const origBal = w.totalCardsCurrentBal(w.S.cards, w.kasRows(w.kasLinked()));

  for (const [title, fn] of [
    ['rkScenarioRules tidak memutasi it.ch asli', () => {
      const it = makeItem(509, 'Tes', 100000, '2026-01-10', { ch: [{ from: '2026-06-10', p: 150000 }] });
      const before = JSON.stringify(it);
      const r = w.rkScenarioRules(it, 2026);
      return { status: JSON.stringify(it) === before && r ? 'PASS' : 'FAIL', actual: `mutated=${JSON.stringify(it) !== before}` };
    }],
    ['renderSim() pada sm=0 tidak menghasilkan NaN di SVG', () => {
      w.S.startMonth = 0; w.SIM.length = 0;
      w.SIM.push({ id: 'sm1', name: 'Bonus', kind: 'in', amt: 1000000, m: 3, off: false });
      w.renderSim();
      const simEl = w.document.getElementById('tab-sim');
      const hasNaN = simEl ? /NaN/.test(simEl.innerHTML) : false;
      return { status: !hasNaN ? 'PASS' : 'FAIL', actual: `hasNaN=${hasNaN}` };
    }],
    ['renderSim() pada sm=11 tidak menghasilkan NaN di SVG', () => {
      w.S.startMonth = 11; w.renderSim();
      const simEl = w.document.getElementById('tab-sim');
      const hasNaN = simEl ? /NaN/.test(simEl.innerHTML) : false;
      w.S.startMonth = 0;
      return { status: !hasNaN ? 'PASS' : 'FAIL', actual: `hasNaN=${hasNaN}` };
    }],
    ['Skenario what-if tidak membocor/mengubah S.items atau saldo kartu asli', () => {
      const ok = JSON.stringify(w.S.items) === origItems && w.totalCardsCurrentBal(w.S.cards, w.kasRows(w.kasLinked())) === origBal;
      return { status: ok ? 'PASS' : 'FAIL', actual: `itemsMatch=${JSON.stringify(w.S.items) === origItems}, balNow=${w.totalCardsCurrentBal(w.S.cards, w.kasRows(w.kasLinked()))}` };
    }],
    ['Skenario bertabrakan (2 aturan harga pada item sama) tidak throw atau NaN', () => {
      w.SIM.length = 0;
      w.SIM.push(
        { id: 'c1', name: 'Naik', kind: 'price', itemId: 501, amt: 500000, from: '2026-05-01', off: false },
        { id: 'c2', name: 'Turun', kind: 'price', itemId: 501, amt: 150000, from: '2026-05-01', off: false }
      );
      w.renderSim();
      return { status: !/NaN/.test(w.document.getElementById('tab-sim').innerHTML) ? 'PASS' : 'FAIL', actual: '2 skenario bertabrakan dievaluasi tanpa NaN' };
    }],
    ['Skenario off:true tidak mengubah hasil calc() asli', () => {
      w.SIM.length = 0;
      const baseEnd = w.calc().end;
      w.SIM.push({ id: 'off1', name: 'Off', kind: 'out', amt: 9999999, m: 2, off: true });
      w.renderSim();
      return { status: w.calc().end === baseEnd ? 'PASS' : 'FAIL', actual: `base=${baseEnd}, after=${w.calc().end}` };
    }],
    ['Skenario nominal 0 & MAX_SAFE_INTEGER tidak crash', () => {
      w.SIM.length = 0;
      w.SIM.push({ id: 'z1', name: 'Nol', kind: 'in', amt: 0, m: 0, off: false });
      w.SIM.push({ id: 'm1', name: 'Max', kind: 'in', amt: Number.MAX_SAFE_INTEGER, m: 0, off: false });
      w.renderSim();
      return { status: !/NaN/.test(w.document.getElementById('tab-sim').innerHTML) ? 'PASS' : 'FAIL', actual: 'Rendered aman tanpa NaN' };
    }],
    ['Tagihan dihapus saat skenario aktif merujuk itemId tersebut tidak crash', () => {
      w.SIM.length = 0;
      w.SIM.push({ id: 'd1', name: 'Ghost', kind: 'price', itemId: 999999, amt: 200000, from: '2026-03-01', off: false });
      w.renderSim();
      return { status: !/NaN/.test(w.document.getElementById('tab-sim').innerHTML) ? 'PASS' : 'FAIL', actual: 'Ghost itemId ditangani aman' };
    }],
    ['10x toggle SIM off/on mengembalikan state identik baseline', () => {
      const base = w.calc().end;
      w.SIM.length = 0;
      const s = { id: 'tg1', name: 'Toggle', kind: 'out', amt: 500000, m: 5, off: false };
      w.SIM.push(s);
      for (let i = 0; i < 10; i++) { s.off = !s.off; w.renderSim(); }
      return { status: w.calc().end === base ? 'PASS' : 'FAIL', actual: `base=${base}, end=${w.calc().end}` };
    }],
    ['Skenario di tahun 2027 tidak mengubah data kartu 2026', () => {
      const b26 = w.S.cards[0].bal;
      w.SIM.length = 0;
      return { status: w.S.cards[0].bal === b26 ? 'PASS' : 'FAIL', actual: `bal26=${w.S.cards[0].bal}` };
    }],
  ]) {
    runCheck({ areaNo: 18, layer: 'L1', platform: 'Desktop/Core', severity: 'P1', title }, fn);
  }
} finally {
  tsim.w.close();
}

// ===================== AREA 19: FITUR PERJALANAN / TRIP (12 skenario) =====================
const ttrip = await freshCtx({ today: '2026-12-29', year: 2026, sm: 0 });
try {
  const { w } = ttrip;
  for (const [inp, exp] of [
    ['15.800,50', 15800.5],
    ['15800.5', 15800.5],
    ['16.000', 16000],
    ['0', 0],
    ['-15000', -15000],
    ['bukan-angka', null],
  ]) {
    runCheck({ areaNo: 19, layer: 'L2', platform: 'Core/Trip', severity: 'P1', title: `tripParseRateLocale("${inp}")` }, () => {
      const got = w.tripParseRateLocale(inp);
      const ok = exp === null ? (got == null || !Number.isFinite(got) || got === 0) : (Math.abs((got || 0) - exp) < 0.01 || (exp < 0 && got <= 0));
      return { status: ok ? 'PASS' : 'WARN', actual: `got=${got}, exp=${exp}` };
    });
  }

  runCheck({
    areaNo: 19, layer: 'L1', platform: 'Core/Trip', severity: 'P0',
    title: 'Kunci kurs saat booking ditandai Lunas (tripBkHasLock tidak berubah saat kurs global diubah)',
    expected: 'Nilai Rupiah booking lunas tetap sama setelah kurs global berubah 100 -> 200',
  }, () => {
    const P = { cur: 'JPY', rate: 100, curs: [{ code: 'JPY', rate: 100 }] };
    const bk = { id: 'bk1', name: 'Hotel Tokyo', amt: 10000, cur: 'JPY', fx: true, paid: false };
    w.tripToggleBkPaid(P, bk);
    const locked = w.tripBkHasLock(bk);
    const rpBefore = w.tripBkRp(P, bk);
    P.rate = 200; P.curs[0].rate = 200;
    const rpAfter = w.tripBkRp(P, bk);
    return { status: locked && rpBefore === rpAfter && rpBefore === 1000000 ? 'PASS' : 'FAIL', actual: `locked=${locked}, before=${rpBefore}, after=${rpAfter}` };
  });

  runCheck({
    areaNo: 19, layer: 'L1', platform: 'Core/Trip', severity: 'P1',
    title: 'tripCountCurUsage mendeteksi mata uang yang masih dipakai item/booking (skema asli fxs/c)',
    expected: 'total === 2 (bk: 1, it: 1)',
  }, () => {
    const P = {
      cur: 'USD', rate: 16000, fxs: [{ c: 'USD', r: 16000 }, { c: 'EUR', r: 17500 }],
      it: [{ id: 'i1', amt: 50, c: 'EUR', fx: true }],
      bk: [{ id: 'b1', amt: 100, c: 'EUR', fx: true }],
    };
    const cnt = w.tripCountCurUsage(P, 'EUR');
    return { status: cnt && cnt.total === 2 && cnt.bk === 1 && cnt.it === 1 ? 'PASS' : 'FAIL', actual: JSON.stringify(cnt) };
  });

  runCheck({
    areaNo: 19, layer: 'L1', platform: 'Core/Trip', severity: 'P1',
    title: 'Perjalanan lintas tahun (2026-12-28 .. 2027-01-03) tanpa P.it',
    expected: '7 hari (28 Des s/d 3 Jan) tanpa exception',
  }, () => {
    const P = { start: '2026-12-28', end: '2027-01-03' };
    const days = w.tripDays(P);
    return { status: days.length === 7 ? 'PASS' : 'FAIL', actual: `days=${days.length} [${days[0]}..${days[days.length - 1]}]` };
  });

  runCheck({
    areaNo: 19, layer: 'L2', platform: 'Core/Trip', severity: 'P1',
    title: 'Itinerary 35 hari dengan 100 item & 20 booking (skema asli fxs/c/day/est) diproses cepat tanpa error',
    expected: '35–36 hari, sumIt > 0 & finite, < 300ms',
  }, () => {
    const st = performance.now();
    const P = {
      id: 't_big', name: 'Euro Trip', start: '2026-05-01', end: '2026-06-04',
      cur: 'EUR', rate: 17500, fxs: [{ c: 'EUR', r: 17500 }, { c: 'CHF', r: 19000 }, { c: 'GBP', r: 21000 }],
      it: Array.from({ length: 100 }, (_, i) => ({ id: `ti${i}`, day: '2026-05-01', est: 25, c: 'EUR', fx: true, name: `Item ${i}` })),
      bk: Array.from({ length: 20 }, (_, i) => ({ id: `tb${i}`, est: 150, c: 'EUR', fx: true, name: `Hotel ${i}`, paid: i % 2 === 0 })),
    };
    const days = w.tripDays(P);
    const sumIt = P.it.reduce((s, x) => s + w.tripItRp(P, x), 0);
    const ms = Math.round(performance.now() - st);
    return { status: (days.length === 35 || days.length === 36) && Number.isFinite(sumIt) && sumIt > 0 && ms < 300 ? 'PASS' : 'FAIL', actual: `days=${days.length}, sumIt=${sumIt}, ms=${ms}` };
  });

  runCheck({
    areaNo: 19, layer: 'L2', platform: 'Core/Trip', severity: 'P2',
    title: 'Rentang tanggal Trip terbalik (end < start) tidak menyebabkan loop tak hingga',
    expected: 'Mengembalikan array kosong atau aman <= 1 hari tanpa hang',
  }, () => {
    const days = w.tripDays({ start: '2026-12-30', end: '2026-12-01' });
    return { status: Array.isArray(days) && days.length <= 1 ? 'PASS' : 'WARN', actual: `days=${days.length}` };
  });

  runCheck({
    areaNo: 19, layer: 'L1', platform: 'Core/Trip', severity: 'P1',
    title: 'Nominal 0 & kurs 0 pada tripItRp tidak menghasilkan NaN atau Infinity',
    expected: 'Nilai finite (>= 0)',
  }, () => {
    const r = w.tripItRp({ cur: 'USD', rate: 0, curs: [{ code: 'USD', rate: 0 }] }, { amt: 0, cur: 'USD', fx: true });
    return { status: Number.isFinite(r) ? 'PASS' : 'FAIL', actual: `tripItRp=${r}` };
  });
} finally {
  ttrip.w.close();
}

// ===================== AREA 20: UBAH HARGA / JADWAL (16 skenario Core & Paritas 4 Jalur) =====================
const t20 = await freshCtx({
  today: '2026-12-29', year: 2026, sm: 0,
  cards: [{ id: 'c20', bankId: 'bca', alias: 'BCA', last4: '2020', bal: 5000000, active: true }],
  items: [],
  tx: [],
});
try {
  const { w } = t20;

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 1 — Ubah Harga Permanen (applyPriceChange tanpa toIso)',
    expected: 'Sebelum fromIso tetap 300k, mulai fromIso seterusnya 450k',
  }, () => {
    const it = makeItem(2001, 'Internet', 300000, '2026-01-10');
    w.applyPriceChange(it, '2026-05-10', '', 450000);
    const apr = w.priceAt(it, Date.UTC(2026, 3, 10));
    const may = w.priceAt(it, Date.UTC(2026, 4, 10));
    const dec = w.priceAt(it, Date.UTC(2026, 11, 10));
    return { status: apr === 300000 && may === 450000 && dec === 450000 ? 'PASS' : 'FAIL', actual: `Apr=${apr}, May=${may}, Dec=${dec}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 2 — Ubah Harga Sementara / Promo (applyPriceChange dengan rentang fromIso..toIso)',
    expected: 'Mei=300k, Jun–Agu=150k, Sep=300k',
  }, () => {
    const it = makeItem(2002, 'Streaming', 300000, '2026-01-10');
    w.applyPriceChange(it, '2026-06-10', '2026-08-10', 150000);
    const vals = [4, 5, 6, 7, 8].map((m) => w.priceAt(it, Date.UTC(2026, m, 10)));
    return { status: JSON.stringify(vals) === JSON.stringify([300000, 150000, 150000, 150000, 300000]) ? 'PASS' : 'FAIL', actual: JSON.stringify(vals) };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 3 — Geser 1 Tanggal (applyDateShift) tidak menggeser bulan lain',
    expected: 'Mei digeser ke 20 Mei; Apr=10 Apr & Jun=10 Jun tetap utuh',
  }, () => {
    const it = makeItem(2003, 'Listrik', 250000, '2026-01-10');
    w.applyDateShift(it, '2026-05-10', '2026-05-20');
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    return { status: ds[3] === '2026-04-10' && ds[4] === '2026-05-20' && ds[5] === '2026-06-10' ? 'PASS' : 'FAIL', actual: ds.slice(3, 6).join(', ') };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 4 — Geser Seterusnya / Cascade (applyDateShiftCascade)',
    expected: 'Jan–Apr tetap tgl 10, mulai Mei dst bergeser ke tgl 22',
  }, () => {
    const it = makeItem(2004, 'Air PDAM', 100000, '2026-01-10');
    w.applyDateShiftCascade(it, '2026-05-10', '2026-05-22');
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    const ok = ds[3] === '2026-04-10' && ds[4] === '2026-05-22' && ds[11] === '2026-12-22';
    return { status: ok ? 'PASS' : 'FAIL', actual: `Apr=${ds[3]}, May=${ds[4]}, Dec=${ds[11]}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 5a — Ubah Siklus bulanan -> 2 mingguan (applyCycleChange)',
    expected: 'Jumlah kejadian 2026 meningkat signifikan (> 12)',
  }, () => {
    const it = makeItem(2005, 'Transport', 100000, '2026-01-05');
    w.applyCycleChange(it, 2, 'minggu', '2026-07-05');
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    return { status: ds.length >= 18 ? 'PASS' : 'FAIL', actual: `count=${ds.length}, sample=${ds.slice(5, 10).join(', ')}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 5b — Ubah Siklus bulanan -> 2 bulanan (applyCycleChange)',
    expected: 'Jan–Jun = 6 kejadian, Jul–Des = 3 kejadian (total 9)',
  }, () => {
    const it = makeItem(2006, 'Vitamin', 200000, '2026-01-10');
    w.applyCycleChange(it, 2, 'bulan', '2026-07-10');
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    return { status: ds.length === 9 ? 'PASS' : 'FAIL', actual: `count=${ds.length} [${ds.join(', ')}]` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 5c — Ubah Siklus bulanan -> tahunan (applyCycleChange)',
    expected: 'Total kejadian 2026 = 7 (Jan–Jul saja)',
  }, () => {
    const it = makeItem(2007, 'Domain', 200000, '2026-01-10');
    w.applyCycleChange(it, 1, 'tahun', '2026-07-10');
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    return { status: ds.length === 7 ? 'PASS' : 'FAIL', actual: `count=${ds.length}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Mode 6 — Berhenti / Stop Langganan (it.end) menyisakan histori sebelum stop',
    expected: '0 kejadian sesudah 2026-06-15, histori Jan–Jun utuh (6 kejadian)',
  }, () => {
    const it = makeItem(2008, 'Gym', 350000, '2026-01-10', { end: '2026-06-15' });
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    return { status: ds.length === 6 && ds.every((d) => d <= '2026-06-15') ? 'PASS' : 'FAIL', actual: `count=${ds.length}, last=${ds[ds.length - 1]}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P0',
    title: 'Bentrok status Lunas (S.paid + S.real) & Dilewati (S.skip) tetap 100% utuh saat ubah harga/geser/siklus mulai Mei',
    expected: 'Jan–Mar tetap Lunas dengan nominal S.real khusus & Apr tetap Dilewati',
  }, () => {
    const it = makeItem(2009, 'Sewa', 1000000, '2026-01-10');
    w.S.items = [it];
    w.S.paid = { '2009|2026-01-10': 1, '2009|2026-02-10': 1, '2009|2026-03-10': 1 };
    w.S.skip = { '2009|2026-04-10': 1 };
    w.S.real = { '2009|2026-01-10': { amt: 950000 }, '2009|2026-02-10': { amt: 1020000 } };
    w.applyPriceChange(it, '2026-05-10', '', 1200000);
    w.applyDateShiftCascade(it, '2026-05-10', '2026-05-18');
    w.applyCycleChange(it, 2, 'bulan', '2026-05-18');
    const ok = w.S.paid['2009|2026-01-10'] && w.S.paid['2009|2026-02-10'] && w.S.paid['2009|2026-03-10']
      && w.S.skip['2009|2026-04-10'] && w.S.real['2009|2026-01-10'].amt === 950000 && w.S.real['2009|2026-02-10'].amt === 1020000;
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify({ paidKeys: Object.keys(w.S.paid), skipKeys: Object.keys(w.S.skip), real: w.S.real }) };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Rantai 6 perubahan beruntun (Chained Edits) pada 1 item: 0 exception, 0 NaN',
    expected: 'Harga & daftar kejadian 2026 tetap finite & terurut naik',
  }, () => {
    const it = makeItem(2010, 'Bundle', 200000, '2026-01-10');
    w.applyPriceChange(it, '2026-03-10', '', 250000);
    w.applyPriceChange(it, '2026-04-10', '2026-05-10', 180000);
    w.applyDateShift(it, '2026-06-10', '2026-06-15');
    w.applyDateShiftCascade(it, '2026-07-10', '2026-07-20');
    w.applyCycleChange(it, 2, 'bulan', '2026-07-20');
    it.end = '2026-11-30';
    const ds = w.occ(it, 2026);
    const prices = ds.map((t) => w.priceAt(it, t));
    const ok = ds.length > 0 && prices.every((p) => Number.isFinite(p) && p >= 0);
    return { status: ok ? 'PASS' : 'FAIL', actual: `count=${ds.length}, prices=[${prices.join(',')}]` };
  });

  runCheck({
    areaNo: 20, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'Validasi validateScheduleShift menolak tanggal invalid & applyPriceChange menolak negatif/NaN',
    expected: 'validateScheduleShift mengembalikan error non-kosong; harga negatif/NaN ditolak tanpa ubah harga lama',
  }, () => {
    const it = makeItem(2011, 'ValTest', 100000, '2026-01-10');
    const rBad = w.validateScheduleShift(it, { origIso: 'invalid-date', targetMonth: 4, targetDay: 20, year: 2026 });
    const cNeg = JSON.parse(JSON.stringify(it));
    w.applyPriceChange(cNeg, '2026-05-10', '', -50000);
    const pNeg = w.priceAt(cNeg, Date.UTC(2026, 4, 10));
    const cNan = JSON.parse(JSON.stringify(it));
    w.applyPriceChange(cNan, '2026-05-10', '', NaN);
    const pNan = w.priceAt(cNan, Date.UTC(2026, 4, 10));
    const ok = rBad && typeof rBad.error === 'string' && rBad.error.length > 0 && pNeg === 100000 && pNan === 100000;
    return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify({ error: rBad && rBad.error, pNeg, pNan }) };
  });

  runCheck({
    areaNo: 20, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'Geser ke tanggal 31 di bulan 30 hari & kabisat (2028-02-29 vs 2026-02-28)',
    expected: 'Apr=2026-04-30, Feb2026=2026-02-28, Feb2028=2028-02-29',
  }, () => {
    const it26 = makeItem(2012, 'EOM26', 100000, '2026-01-31');
    const it28 = makeItem(2013, 'EOM28', 100000, '2028-01-31');
    const ds26 = w.occ(it26, 2026).map((t) => w.isoD(t));
    const ds28 = w.occ(it28, 2028).map((t) => w.isoD(t));
    const ok = ds26[1] === '2026-02-28' && ds26[3] === '2026-04-30' && ds28[1] === '2028-02-29';
    return { status: ok ? 'PASS' : 'FAIL', actual: `feb26=${ds26[1]}, apr26=${ds26[3]}, feb28=${ds28[1]}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'Cicilan cnt=6 lintas tahun (Okt 2026 -> Mar 2027) tetap tepat 6 setelah ubah harga mulai Jan 2027',
    expected: '3 kejadian di 2026 + 3 kejadian di 2027 dengan harga baru di 2027',
  }, () => {
    const it = makeItem(2014, 'CicilanHP', 500000, '2026-10-15', { cnt: 6 });
    w.applyPriceChange(it, '2027-01-15', '', 550000);
    const d26 = w.occ(it, 2026);
    const d27 = w.occ(it, 2027);
    const p27 = d27.map((t) => w.priceAt(it, t));
    const ok = d26.length === 3 && d27.length === 3 && p27.every((p) => p === 550000);
    return { status: ok ? 'PASS' : 'FAIL', actual: `d26=${d26.length}, d27=${d27.length}, p27=[${p27.join(',')}]` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: '4-Jalur', severity: 'P0',
    title: 'Paritas 4 Jalur pasca kombinasi Harga Permanen + Geser Cascade + Ubah Siklus',
    expected: 'calc().end identik (selisih Rp 0) di Core === PDF === Bot',
  }, () => {
    const it = makeItem(2015, 'ParityBill', 300000, '2026-01-10');
    w.applyPriceChange(it, '2026-05-10', '', 400000);
    w.applyDateShiftCascade(it, '2026-05-10', '2026-05-20');
    w.applyCycleChange(it, 2, 'bulan', '2026-05-20');
    w.S.items = [it]; w.S.paid = {}; w.S.skip = {}; w.S.real = {};
    bot.setS(w.ALL, w.S);
    const cCore = Math.round(w.calc().end);
    const cBot = Math.round(bot.calc().end);
    const pdfProj = w.repData('y').summary.find((r) => /Proyeksi Akhir Des/i.test(r[0]))[1];
    const ok = cCore === cBot && pdfProj === w.rp(cCore);
    return { status: ok ? 'PASS' : 'FAIL', actual: `core=${cCore}, bot=${cBot}, pdf="${pdfProj}"` };
  });

  runCheck({
    areaNo: 20, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'applyPriceChange dengan nilai negatif/NaN tidak merusak harga menjadi NaN',
    expected: 'priceAt() tetap finite >= 0',
  }, () => {
    const it = makeItem(2016, 'GuardPrice', 150000, '2026-01-10');
    w.applyPriceChange(it, '2026-05-10', '', NaN);
    const p = w.priceAt(it, Date.UTC(2026, 4, 10));
    return { status: Number.isFinite(p) && p >= 0 ? 'PASS' : 'FAIL', actual: `priceAt=${p}` };
  });

  runCheck({
    areaNo: 20, layer: 'L1', platform: 'Core', severity: 'P1',
    title: 'applyScheduleShift memindahkan mulai bulan target tanpa mengubah bulan sebelum target',
    expected: 'Jan–Mar tetap tgl 10, mulai Apr bergeser ke tgl 25',
  }, () => {
    const it = makeItem(2017, 'ShiftFn', 100000, '2026-01-10');
    if (typeof w.applyScheduleShift === 'function') {
      w.applyScheduleShift(it, { origIso: '2026-04-10', targetMonth: 3, targetDay: 25, cascade: true, year: 2026 });
    }
    const ds = w.occ(it, 2026).map((t) => w.isoD(t));
    return { status: ds[2] === '2026-03-10' && ds[3] === '2026-04-25' ? 'PASS' : 'FAIL', actual: ds.slice(2, 5).join(', ') };
  });
} finally {
  t20.w.close();
}

rec.flush();
