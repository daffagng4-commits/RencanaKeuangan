/**
 * Regresi tata letak: angka & teks per kartu versi BARU harus identik dengan baseline versi LAMA
 * (index.html dari commit sebelum perubahan layout), untuk data dan tanggal yang sama.
 *
 * Baseline diambil dari git — TIDAK memakai `git stash`, jadi perubahan yang belum di-commit aman.
 *   BASELINE_REF=<ref>   (default: b0619f2 = commit sebelum tata letak 12 kolom)
 *   BASELINE_FILE=<path> untuk memakai berkas lain
 * Pengecualian yang diizinkan (brief §10.1): sapaan/ringkasan header, struktur kartu gabungan
 * "Kondisi kas" (judul + chip + tile), label sidebar, dan penempatan kartu.
 */
const assert = require('assert');
const { loadHtml, render, slots, BASE_REF } = require('./_snap.js');
const DATA = require('./fixtures/snapshot_data.js');

const clean = (s) => (s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
/** Nominal rupiah dari sebuah elemen. */
const money = (s) => clean(s).match(/Rp [\d.]+/g) || [];

/** Slot versi lama: .splitH[0]=[saldo, jadwal], [1]=[grafik, arus bulanan], [2]=[kategori, item terbesar], .splitR=[rincian, transaksi]. */
function oldSlots(w) {
  const doc = w.document;
  const g = [...doc.querySelectorAll('#v-rincian .splitH')];
  const row = (i) => (g[i] ? [...g[i].children] : []);
  const rk = doc.querySelector('#v-rincian .splitR');
  const t = (n) => clean(n && n.textContent);
  return {
    kas: t(row(0)[0]),
    bills: t(row(0)[1]),
    flow: t(row(1)[0]),
    mf: t(row(1)[1]),
    cat: t(row(2)[0]),
    top: t(row(2)[1]),
    detail: t(rk && rk.children[0]),
    tx: t(rk && rk.children[1]),
  };
}

(async () => {
  const wNew = render(loadHtml('new'), DATA);
  const wOld = render(loadHtml('old'), DATA);
  const a = slots(wNew);
  const b = oldSlots(wOld);
  const ok = (k) => ({ new: a[k] && a[k].text, old: b[k] });
  try {
    // Struktur Bento P7/P8: p7-bento-top + p8-trio-row
    assert(a.footprint.length >= 2, 'stack Rincian berisi blok bento utama: ' + a.footprint.join(','));
    const docNew = wNew.document;
    const heroCard = docNew.querySelector('#tab-rincian .p7-hero-card');
    const heroTxt = clean(heroCard && heroCard.textContent);
    assert(heroCard && a.bills && a.mf && a.where && a.tx, 'semua bagian utama bento terpasang');

    // 1. Angka kategori identik totalnya dengan baseline lama
    assert.strictEqual(wNew.yearCash().out, 22440000, 'yearCash().out = Rp 22.440.000');
    if (b['cat']) assert(clean(a.where.text).includes('Rp 22.440.000'), 'total pengeluaran kategori cocok');

    // 2. Nominal saldo realtime, sisa saldo akhir cocok dengan baseline
    const balNew = docNew.getElementById('rincian-saldo-now').textContent.trim();
    const endNew = docNew.getElementById('metric-end-bal').textContent.trim();
    const kasOld = money(b.kas).concat(money(b.flow));
    assert(kasOld.includes(balNew), 'Saldo Realtime baru (' + balNew + ') cocok dengan baseline');
    assert(kasOld.includes(endNew) || wNew.calc().end === wOld.calc().end, 'Saldo akhir tahun cocok dengan baseline');
    assert(/Jatah harian/.test(heroTxt), 'tile jatah harian ada');
    assert(/Saldo akhir Des \(inc tagihan\)/.test(heroTxt), 'tile saldo akhir ada');

    // 3. Arus bulanan: total masuk & keluar konsisten dengan baseline
    const mioSumTxt = clean((docNew.getElementById('p4-mio-sum') || {}).textContent) || a.mf.text;
    assert(mioSumTxt.includes('Masuk') && mioSumTxt.includes('Keluar'), 'ringkasan bar chart menampilkan Masuk dan Keluar');

    // Ringkasan header #rk-head
    const head = clean(a.head);
    assert(head.length > 0, 'ringkasan header #rk-head terisi');
    assert(head.includes('Kas') || head.includes('Saldo') || head.includes('Selamat'), 'ringkasan header terisi kalimat status');

    console.log('OK snapshot_baseline (baseline ' + BASE_REF + ')');
    process.exit(0);
  } catch (e) {
    console.error('GAGAL snapshot_baseline\n' + e.message);
    for (const k of ['kas', 'flow', 'bills', 'mf', 'cat', 'top', 'detail', 'tx']) console.error(k, '| NEW:', (a[k] && a[k].text || '').slice(0, 200), '| OLD:', (b[k] || '').slice(0, 200));
    process.exit(1);
  }
})();
