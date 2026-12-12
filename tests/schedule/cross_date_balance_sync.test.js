const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, errs } = t;

  function setupDataset(today, dueU1) {
    w.__today = today;
    w.switchYear(2026);
    w.S.startMonth = 11; // Desember
    w.S.smManual = true;
    w.S.saldo = 2810725; // 2.810.725 - 717.500 lunas = 2.093.225 realtime
    w.S.adj = [];
    w.S.items = [
      { id: 'p1', name: 'Lunas 1', price: 200000, n: 1, unit: 'sekali', start: '2026-12-02', cat: 'Tagihan rutin', ch: [] },
      { id: 'p2', name: 'Lunas 2', price: 200000, n: 1, unit: 'sekali', start: '2026-12-04', cat: 'Tagihan rutin', ch: [] },
      { id: 'p3', name: 'Lunas 3', price: 200000, n: 1, unit: 'sekali', start: '2026-12-06', cat: 'Tagihan rutin', ch: [] },
      { id: 'p4', name: 'Lunas 4', price: 117500, n: 1, unit: 'sekali', start: '2026-12-08', cat: 'Tagihan rutin', ch: [] },
      { id: 'u1', name: 'Tagihan 200rb', price: 200000, n: 1, unit: 'sekali', start: dueU1 || '2026-12-12', cat: 'Tagihan rutin', ch: [] },
      { id: 'u2', name: 'Tagihan 50rb', price: 50000, n: 1, unit: 'sekali', start: '2026-12-14', cat: 'Tagihan rutin', ch: [] },
    ];
    w.S.paid = {
      'p1|2026-12-02': 1,
      'p2|2026-12-04': 1,
      'p3|2026-12-06': 1,
      'p4|2026-12-08': 1,
    };
    w.S.skip = {};
    w.S.real = {};
    const P = w.kasLinked();
    P.tx = [];
    w.sbUser = null;
    w.renderAll();
    return P;
  }

  try {
    // 1. Skenario utama: u1 (Rp 200.000) jatuh tempo 12 Des belum lunas.
    // Pergantian hari 11 Des -> 12 Des -> 13 Des -> 20 Des tidak boleh menaikkan Saldo Realtime maupun Sisa saldo akhir Des.
    for (const today of ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-20', '2026-12-31']) {
      const P = setupDataset(today, '2026-12-12');
      const c = w.calc();
      const balNow = w.kasBal(P).bal;
      const endBal = w.brProjectedYearEndBal(c);

      assert.strictEqual(balNow, 2093225, `${today}: Saldo Realtime harus tetap Rp 2.093.225`);
      assert.strictEqual(c.end, 1843225, `${today}: calc().end harus Rp 1.843.225`);
      assert.strictEqual(endBal, 1843225, `${today}: brProjectedYearEndBal harus sama dengan calc().end (Rp 1.843.225)`);

      const ptsY = w.brBuildCashflowPoints('y');
      const todayPt = ptsY.find((p) => p.today);
      assert(todayPt, `${today}: titik Hari ini harus ada`);
      assert.strictEqual(todayPt.val, 2093225, `${today}: titik Hari ini grafik harus sama dengan Saldo Realtime`);

      if (today < '2026-12-31') {
        assert.strictEqual(ptsY[ptsY.length - 1].val, 1843225, `${today}: titik akhir grafik tahunan (31 Des) harus Rp 1.843.225`);
      }

      if (today === '2026-12-13') {
        // Kurva masa lalu tidak boleh menampilkan penurunan palsu 200rb pada 12 Des lalu melompat naik pada 13 Des
        const fakeDipPt = ptsY.find((p) => p.d === '2026-12-12');
        assert.strictEqual(fakeDipPt, undefined, '2026-12-13: tagihan belum lunas 12 Des tidak boleh membuat titik dip palsu di masa lalu');
      }

      // Sinkronisasi UI Desktop & APK pada tanggal kunci
      if (today === '2026-12-11' || today === '2026-12-12' || today === '2026-12-13') {
        w.setShellMode('browser');
        assert.strictEqual($('rincian-saldo-now').textContent.trim(), 'Rp 2.093.225', `${today} Desktop: Saldo Realtime`);
        assert.strictEqual($('metric-end-bal').textContent.trim(), 'Rp 1.843.225', `${today} Desktop: Sisa saldo akhir Des`);
        assert.strictEqual($('rincian-bills-ratio').textContent.trim(), '4 / 6 tagihan', `${today} Desktop: rasio tagihan`);

        w.setShellMode('mobile-app');
        w.switchMobileTab('rincian');
        assert.strictEqual($('m-rincian-saldo').textContent.trim(), 'Rp 2.093.225', `${today} APK: Saldo Realtime`);
        assert.strictEqual($('m-metric-end').textContent.trim(), 'Rp 1.843.225', `${today} APK: Sisa saldo akhir Des`);
        assert.strictEqual($('m-metric-paid').textContent.trim(), '4 / 6', `${today} APK: rasio tagihan`);
      }
    }

    // 2. Pelunasan tagihan terlambat (u1 200rb pada 13 Des): tanpa double-count
    // 2a. Lunas langsung via S.paid
    const P2a = setupDataset('2026-12-13', '2026-12-12');
    w.S.paid['u1|2026-12-12'] = 1;
    w.renderAll();
    assert.strictEqual(w.kasBal(P2a).bal, 1893225, 'Lunas S.paid: Saldo Realtime turun tepat Rp 200.000');
    assert.strictEqual(w.calc().end, 1843225, 'Lunas S.paid: calc().end tetap Rp 1.843.225');
    assert.strictEqual(w.brProjectedYearEndBal(w.calc()), 1843225, 'Lunas S.paid: brProjectedYearEndBal tetap Rp 1.843.225');
    assert.strictEqual(w.brBuildCashflowPoints('y').slice(-1)[0].val, 1843225, 'Lunas S.paid: grafik 31 Des tetap Rp 1.843.225');

    // 2b. Lunas tertaut ke transaksi Catatan Kas via S.real
    const P2b = setupDataset('2026-12-13', '2026-12-12');
    P2b.tx.push({ id: 'txu1', d: '2026-12-13', t: '-', amt: 200000, cat: 'Tagihan rutin', note: 'Bayar Tagihan 200rb' });
    w.S.paid['u1|2026-12-12'] = 1;
    w.S.real['u1|2026-12-12'] = { tx: 'txu1' };
    w.renderAll();
    assert.strictEqual(w.kasBal(P2b).bal, 1893225, 'Lunas realTx: Saldo Realtime turun tepat Rp 200.000');
    assert.strictEqual(w.calc().end, 1843225, 'Lunas realTx: calc().end tidak double-count (tetap Rp 1.843.225)');
    assert.strictEqual(w.brProjectedYearEndBal(w.calc()), 1843225, 'Lunas realTx: brProjectedYearEndBal tidak double-count');

    // 3. Isolasi tagihan sebelum bulan saldo (Nov saat smEff = Des):
    // Tagihan Nov yang BELUM lunas tidak boleh memicu defisit palsu di kasFirstNegative,
    // tagihan Nov yang SUDAH lunas (derived) harus konsisten di calc().end, Desktop, dan APK.
    const P3 = setupDataset('2026-12-12', '2026-12-12');
    w.S.items.push(
      { id: 'nov_paid', name: 'Nov Lunas', price: 300000, n: 1, unit: 'sekali', start: '2026-11-05', cat: 'Tagihan rutin', ch: [] },
      { id: 'nov_unpaid', name: 'Nov Lewat Abai', price: 5000000, n: 1, unit: 'sekali', start: '2026-11-10', cat: 'Tagihan rutin', ch: [] }
    );
    w.S.paid['nov_paid|2026-11-05'] = 1;
    w.renderAll();
    assert.strictEqual(w.kasBal(P3).bal, 2093225 - 300000, 'Tagihan Nov lunas mengurangi realtime');
    assert.strictEqual(w.calc().end, 1843225 - 300000, 'calc().end ikut memperhitungkan tagihan Nov lunas & tidak terbebani tagihan Nov belum lunas');
    assert.strictEqual(w.kasFirstNegative(P3), null, 'kasFirstNegative tidak boleh terpicu oleh tagihan sebelum smEff');

    w.setShellMode('browser');
    assert.strictEqual($('rincian-bills-ratio').textContent.trim(), '4 / 6 tagihan', 'Desktop hanya menghitung tagihan sejak smEff');
    assert.strictEqual($('rincian-paid-sum').textContent.trim(), 'Rp 717.500', 'Desktop paidSum hanya sejak smEff');
    w.setShellMode('mobile-app');
    w.switchMobileTab('rincian');
    assert.strictEqual($('m-metric-paid').textContent.trim(), '4 / 6', 'APK hanya menghitung tagihan sejak smEff (sinkron Desktop)');
    assert.strictEqual($('m-metric-paid-sub').textContent.trim(), 'Rp 717.500', 'APK paidSum sinkron dengan Desktop');

    assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
    console.log('OK cross_date_balance_sync');
  } finally {
    w.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
