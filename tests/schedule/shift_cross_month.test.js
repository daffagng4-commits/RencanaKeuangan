const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire, errs } = t;
  const doc = w.document;

  const setupYear = (modeItems) => {
    w.__today = '2027-01-05';
    w.switchYear(2027);
    w.S.startMonth = 0;
    w.S.smManual = true;
    w.S.paid = {};
    w.S.skip = {};
    w.S.real = {};
    w.S.items = modeItems;
    w.renderAll();
  };

  const deskChipsOf = (id) =>
    [...doc.querySelectorAll('#jadwal-tbody [data-chip-it="' + id + '"]')].map((el) => el.getAttribute('data-chip-iso'));
  const mobChipsOf = (id) =>
    [...doc.querySelectorAll('#m-jadwal-list [data-mchip^="' + id + '|"]')].map((el) => el.getAttribute('data-mchip').split('|')[1]);
  const isoList = (id, y) => Array.from(w.occ(w.item(id), y).map(w.isoD));

  // =========================================================================
  // 1. Desktop (#browser-shell): Tahunan 15 Jan 2027 -> 15 Mei 2027 (tunggal + cascade)
  // =========================================================================
  w.setShellMode('browser');
  setupYear([
    { id: 'ann-desk', name: 'Pajak Domain', price: 1200000, n: 1, unit: 'tahun', start: '2026-01-15', end: '', cnt: 0, cat: 'Langganan', ch: [] },
    { id: 'mon-desk', name: 'Internet Rumah', price: 300000, n: 1, unit: 'bulan', start: '2027-01-15', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    { id: 'once-desk', name: 'Kursus Singkat', price: 500000, n: 1, unit: 'sekali', start: '2027-02-10', end: '', cnt: 0, cat: 'Lainnya', ch: [] },
  ]);
  w.tab('jadwal');

  // Buka lewat chip 15 Jan 2027 -> Geser tanggal
  click(doc.querySelector('#jadwal-tbody [data-chip-it="ann-desk"][data-chip-iso="2027-01-15"]'));
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  click(doc.querySelector('#scenario-cards-grid [data-scen="shift"]'));

  assert($('scen-shift-orig') && $('scen-shift-orig')._mselect, 'Desktop: #scen-shift-orig ada & terintegrasi .mselect');
  assert($('scen-month') && $('scen-month')._mselect, 'Desktop: #scen-month ada & terintegrasi .mselect');
  assert.strictEqual($('scen-shift-orig').value, '2027-01-15', 'Desktop: default asal terpilih 2027-01-15');
  assert.deepStrictEqual([...$('scen-month').options].map((o) => +o.value), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 'Desktop: #scen-month menampilkan seluruh bulan tujuan aktif');
  assert($('scen-shift-cascade') && $('scen-shift-cascade').checked === false, 'Desktop: checkbox cascade tampil & unchecked default');

  // No-op check
  assert($('scen-preview').textContent.includes('Belum ada perbedaan'), 'Desktop preview: no-op saat tanggal belum diubah');

  // Clamping check: 31 + Februari 2027 -> 28 Feb 2027
  $('scen-month').value = '1';
  fire($('scen-month'), 'change');
  $('scen-shift-day').value = '31';
  fire($('scen-shift-day'), 'input');
  assert($('scen-preview').textContent.includes('28 Feb 2027'), 'Desktop preview: 31 Feb 2027 otomatis terjepit ke 28 Feb 2027');

  // Geser 1 tagihan: 15 Jan 2027 -> 15 Mei 2027
  $('scen-month').value = '4'; // Mei
  fire($('scen-month'), 'change');
  $('scen-shift-day').value = '15';
  fire($('scen-shift-day'), 'input');
  const prevSingleD = $('scen-preview').textContent;
  assert(
    prevSingleD.includes('15 Jan 2027') && prevSingleD.includes('15 Mei 2027') && prevSingleD.includes('15 Jan 2028'),
    'Desktop preview: geser 1 tagihan tampilkan 15 Mei 2027 dan tahun berikutnya tetap 15 Jan 2028'
  );
  click($('btn-save-scenario'));
  assert($('modal-scenario').hidden, 'Desktop: modal tertutup setelah simpan');
  assert.deepStrictEqual(deskChipsOf('ann-desk'), ['2027-05-15'], 'Desktop Jadwal: chip berpindah ke Mei 2027');
  const janCellTxt = doc.querySelector('#jadwal-tbody tr[data-r="ann-desk"] td:nth-child(2)').textContent.trim();
  assert(janCellTxt === '0' || janCellTxt === '-', 'Desktop Jadwal: kolom Jan kosong setelah geser: ' + janCellTxt);
  const mayChipD = doc.querySelector('#jadwal-tbody tr[data-r="ann-desk"] td:nth-child(6) [data-chip-iso="2027-05-15"]');
  assert(mayChipD && mayChipD.textContent.trim() === '15', 'Desktop Jadwal: kolom Mei memuat chip tanggal 15');
  const spendD = w.calc().rows;
  assert.strictEqual(spendD[4].sp, 1500000, 'Desktop: total bulan Mei terbarui menjadi 1.500.000');
  assert.strictEqual(spendD[0].sp, 300000, 'Desktop: total bulan Jan turun menjadi 300.000');
  assert.strictEqual(doc.querySelector('#jadwal-tfoot td:nth-child(6)').textContent.trim(), w.brFmtShort(1500000), 'Desktop tfoot: sel Mei memperbarui nominal');
  assert.deepStrictEqual(isoList('ann-desk', 2028), ['2028-01-15'], 'Desktop: mode 1 tagihan menjaga 2028 tetap 15 Jan');

  // Geser lintas bulan + "Ikut geser jadwal seterusnya" (2027-05-15 -> 20 Agu 2027)
  click(doc.querySelector('#jadwal-tbody [data-chip-it="ann-desk"][data-chip-iso="2027-05-15"]'));
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  click(doc.querySelector('#scenario-cards-grid [data-scen="shift"]'));
  $('scen-month').value = '7'; // Agustus
  fire($('scen-month'), 'change');
  $('scen-shift-day').value = '20';
  fire($('scen-shift-day'), 'input');
  $('scen-shift-cascade').checked = true;
  fire($('scen-shift-cascade'), 'change');
  const prevCasD = $('scen-preview').textContent;
  assert(
    prevCasD.includes('20 Agu 2027') && prevCasD.includes('20 Agu 2028'),
    'Desktop preview cascade: menampilkan 20 Agu 2027 dan 20 Agu 2028'
  );
  click($('btn-save-scenario'));
  assert.deepStrictEqual(deskChipsOf('ann-desk'), ['2027-08-20'], 'Desktop Jadwal cascade: chip pindah ke 20 Agu 2027');
  assert.deepStrictEqual(isoList('ann-desk', 2028), ['2028-08-20'], 'Desktop cascade: 2028 ikut menjadi 20 Agu 2028');
  assert.deepStrictEqual(isoList('ann-desk', 2026), ['2026-01-15'], 'Desktop cascade: histori 2026 tidak berubah');

  // Persistensi norm(ALL)
  w.ALL = w.norm(w.ALL);
  w.S = w.ALL.data[2027];
  w.renderAll();
  assert.deepStrictEqual(deskChipsOf('ann-desk'), ['2027-08-20'], 'Desktop cascade: chip 20 Agu 2027 bertahan setelah norm()');
  assert.deepStrictEqual(isoList('ann-desk', 2028), ['2028-08-20'], 'Desktop cascade: 2028 bertahan setelah norm()');

  // Bentrok di item bulanan + userEdited
  click(doc.querySelector('#jadwal-tbody [data-chip-it="mon-desk"][data-chip-iso="2027-01-15"]'));
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  click(doc.querySelector('#scenario-cards-grid [data-scen="shift"]'));
  $('scen-shift-orig').value = '2027-03-15';
  fire($('scen-shift-orig'), 'change');
  assert.strictEqual($('scen-month').value, '2', 'Desktop userEdited=false: ganti asal memperbarui bulan tujuan ke Mar');
  assert(
    $('scen-month')._mselect.querySelector('.mselect-val-text').textContent.includes('Maret'),
    'Desktop .mselect: label Ke Bulan tersinkron saat asal berganti'
  );
  $('scen-month').value = '1'; // Feb (sudah ada 2027-02-15)
  fire($('scen-month'), 'change');
  $('scen-shift-day').value = '15';
  fire($('scen-shift-day'), 'input');
  assert($('scen-preview').textContent.includes('Sudah ada tagihan lain'), 'Desktop preview: mendeteksi bentrok tanggal');
  click($('btn-save-scenario'));
  assert($('ms-err').textContent.includes('Sudah ada tagihan lain'), 'Desktop save: menampilkan error bentrok');
  assert($('scen-shift-day').classList.contains('rk-input-error'), 'Desktop save: memberi class error pada tanggal tujuan');
  assert(!$('modal-scenario').hidden, 'Desktop save: modal tetap terbuka saat bentrok');
  assert.strictEqual(w.item('mon-desk').ch.length, 0, 'Desktop save: item tidak termutasi saat bentrok');
  // Test userEdited bertahan saat ganti asal
  $('scen-shift-orig').value = '2027-04-15';
  fire($('scen-shift-orig'), 'change');
  assert.strictEqual($('scen-month').value, '1', 'Desktop userEdited: bulan tujuan tetap bertahan');
  click($('modal-scenario').querySelector('[data-close-modal="modal-scenario"]'));

  // Item sekali: opsi cascade disembunyikan & bisa geser lintas bulan
  click(doc.querySelector('#jadwal-tbody [data-chip-it="once-desk"][data-chip-iso="2027-02-10"]'));
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  click(doc.querySelector('#scenario-cards-grid [data-scen="shift"]'));
  assert(!$('scen-shift-cascade'), 'Desktop sekali: opsi cascade disembunyikan');
  $('scen-month').value = '6'; // Jul
  fire($('scen-month'), 'change');
  $('scen-shift-day').value = '25';
  fire($('scen-shift-day'), 'input');
  click($('btn-save-scenario'));
  assert.deepStrictEqual(deskChipsOf('once-desk'), ['2027-07-25'], 'Desktop sekali: berhasil geser lintas bulan ke 25 Jul 2027');

  // =========================================================================
  // 2. APK / Mobile (#mobile-app-shell): Geser lintas bulan + cascade + clamping + bentrok
  // =========================================================================
  w.setShellMode('mobile-app', true);
  setupYear([
    { id: 'ann-mob', name: 'PBB Rumah', price: 900000, n: 1, unit: 'tahun', start: '2026-01-15', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    { id: 'mon-mob', name: 'Air PDAM', price: 150000, n: 1, unit: 'bulan', start: '2027-01-15', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    { id: 'once-mob', name: 'Servis Besar', price: 750000, n: 1, unit: 'sekali', start: '2027-03-10', end: '', cnt: 0, cat: 'Lainnya', ch: [] },
  ]);
  w.switchMobileTab('jadwal');

  const gotoMobMonth = (mIdx) => {
    const listBtn = doc.querySelector('#m-jad-v2 [data-jmode="list"]');
    if (listBtn) click(listBtn);
    let guard = 15;
    while (guard-- > 0) {
      const p = doc.querySelector('#m-jad-prev-m');
      if (!p || p.disabled) break;
      click(p);
    }
    for (let i = 0; i < mIdx; i++) {
      const n = doc.querySelector('#m-jad-next-m');
      if (n && !n.disabled) click(n);
    }
  };
  const mobCardsOf = (id) => {
    const out = [];
    for (let m = 0; m < 12; m++) {
      gotoMobMonth(m);
      doc.querySelectorAll('#m-jad-v2 .m-jad-bcard[data-jcard^="' + id + '|"]').forEach((el) => {
        const iso = el.getAttribute('data-jcard').split('|')[1];
        if (iso && !out.includes(iso)) out.push(iso);
      });
    }
    return out;
  };

  gotoMobMonth(0); // Jan 2027
  click(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="ann-mob|2027-01-15"]'));
  click(doc.querySelector('#m-fs-bill #m-fs-bill-edit'));
  click(doc.querySelector('#m-scen-tabs [data-mscen="shift"]'));

  assert($('m-sc-shift-orig') && $('m-sc-shift-day') && $('m-sc-month'), 'APK: seluruh input shift tersedia');
  assert($('m-sc-shift-cascade') && $('m-sc-shift-cascade').checked === false, 'APK: checkbox cascade tersedia & unchecked default');

  // Clamping 31 Feb -> 28 Feb
  $('m-sc-month').value = '1';
  fire($('m-sc-month'), 'change');
  $('m-sc-shift-day').value = '31';
  fire($('m-sc-shift-day'), 'input');
  assert($('m-scen-preview').textContent.includes('28 Feb 2027'), 'APK preview: 31 Feb 2027 otomatis clamped ke 28 Feb 2027');

  // Geser 1 tagihan: 15 Jan -> 15 Mei
  $('m-sc-month').value = '4';
  fire($('m-sc-month'), 'change');
  $('m-sc-shift-day').value = '15';
  fire($('m-sc-shift-day'), 'input');
  click($('m-btn-save-scen'));
  assert(!$('m-sheet-scenario').classList.contains('open'), 'APK: sheet tertutup setelah simpan');
  assert.deepStrictEqual(mobCardsOf('ann-mob'), ['2027-05-15'], 'APK Jadwal: kartu pindah ke Mei 2027');
  const spendM = w.calc().rows;
  assert.strictEqual(spendM[4].sp, 1050000, 'APK: total bulan Mei terbarui menjadi 1.050.000');
  assert.strictEqual(spendM[0].sp, 150000, 'APK: total bulan Jan turun menjadi 150.000');
  assert.deepStrictEqual(isoList('ann-mob', 2028), ['2028-01-15'], 'APK: mode 1 tagihan mempertahankan 2028-01-15');

  // Cascade: 15 Mei 2027 -> 20 Agu 2027
  gotoMobMonth(4); // Mei 2027
  click(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="ann-mob|2027-05-15"]'));
  click(doc.querySelector('#m-fs-bill #m-fs-bill-edit'));
  click(doc.querySelector('#m-scen-tabs [data-mscen="shift"]'));
  $('m-sc-month').value = '7';
  fire($('m-sc-month'), 'change');
  $('m-sc-shift-day').value = '20';
  fire($('m-sc-shift-day'), 'input');
  $('m-sc-shift-cascade').checked = true;
  fire($('m-sc-shift-cascade'), 'change');
  assert($('m-scen-preview').textContent.includes('20 Agu 2028'), 'APK preview cascade: menampilkan 20 Agu 2028');
  click($('m-btn-save-scen'));
  assert.deepStrictEqual(mobCardsOf('ann-mob'), ['2027-08-20'], 'APK Jadwal cascade: kartu pindah ke 20 Agu 2027');
  assert.deepStrictEqual(isoList('ann-mob', 2028), ['2028-08-20'], 'APK cascade: 2028 ikut ke 20 Agu 2028');

  w.ALL = w.norm(w.ALL);
  w.S = w.ALL.data[2027];
  w.syncUI();
  assert.deepStrictEqual(mobCardsOf('ann-mob'), ['2027-08-20'], 'APK cascade: bertahan setelah norm()');

  // APK Bentrok + sheet stays open
  gotoMobMonth(0); // Jan 2027
  click(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="mon-mob|2027-01-15"]'));
  click(doc.querySelector('#m-fs-bill #m-fs-bill-edit'));
  click(doc.querySelector('#m-scen-tabs [data-mscen="shift"]'));
  $('m-sc-month').value = '1'; // Feb (bentrok 2027-02-15)
  fire($('m-sc-month'), 'change');
  $('m-sc-shift-day').value = '15';
  fire($('m-sc-shift-day'), 'input');
  click($('m-btn-save-scen'));
  assert($('m-ms-err').textContent.includes('Sudah ada tagihan lain'), 'APK save: menampilkan error bentrok');
  assert($('m-sc-shift-day').classList.contains('rk-input-error'), 'APK save: menandai input invalid');
  assert($('m-sheet-scenario').classList.contains('open'), 'APK save: sheet tetap terbuka saat bentrok');
  assert.strictEqual(w.item('mon-mob').ch.length, 0, 'APK save: item tidak termutasi saat bentrok');
  click($('m-sheet-scenario').querySelector('[data-mclose="m-sheet-scenario"]'));

  // APK sekali: tidak ada checkbox cascade
  gotoMobMonth(2); // Mar 2027
  click(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="once-mob|2027-03-10"]'));
  click(doc.querySelector('#m-fs-bill #m-fs-bill-edit'));
  click(doc.querySelector('#m-scen-tabs [data-mscen="shift"]'));
  assert(!$('m-sc-shift-cascade'), 'APK sekali: opsi cascade disembunyikan');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK shift_cross_month: Desktop & APK geser lintas bulan, cascade, clamping, & bentrok lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
