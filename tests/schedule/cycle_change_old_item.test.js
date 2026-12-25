const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire, errs } = t;
  const doc = w.document;

  w.__today = '2026-01-10';
  w.switchYear(2026);
  w.S.startMonth = 0;
  w.S.smManual = true;
  w.S.paid = {};
  w.S.skip = {};
  w.S.real = {};
  w.S.items = [
    {
      id: 'old-cut-str',
      name: 'Hosting VPS',
      price: 250000,
      n: 1,
      unit: 'tahun',
      start: '2026-01-16',
      end: '',
      cnt: 0,
      cat: 'Langganan',
      ch: [{ from: '2026-03-16', to: '', price: 337000, n: 6, unit: 'bulan', cut: true }],
    },
    {
      id: 'old-anchor-desk',
      name: 'Asuransi',
      price: 150000,
      n: 1,
      unit: 'bulan',
      start: '2026-01-05',
      end: '',
      cnt: 0,
      cat: 'Tagihan rutin',
      ch: [{ from: '2026-02-05', to: '', price: null, n: 3, unit: 'bulan', cut: true, anchor: '2026-02-10' }],
    },
  ];
  w.renderAll();

  const deskChipsOf = (id) =>
    [...doc.querySelectorAll('#jadwal-tbody [data-chip-it="' + id + '"]')].map((el) => el.getAttribute('data-chip-iso'));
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
  const mobChipsOf = (id) => {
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

  // =========================================================================
  // 1. Desktop (#browser-shell): Item lama dengan ch[] (cut + n + unit + price)
  // =========================================================================
  w.setShellMode('browser');
  w.tab('jadwal');

  const rowCutBefore = doc.querySelector('#jadwal-tbody tr[data-r="old-cut-str"]');
  assert(rowCutBefore, 'Desktop: baris item lama old-cut-str harus ada di tabel Jadwal');
  assert(
    rowCutBefore.querySelector('.item-sub').textContent.includes('tiap 6 bulan'),
    'Desktop: label .item-sub harus menampilkan siklus efektif lama (tiap 6 bulan), bukan ' +
      rowCutBefore.querySelector('.item-sub').textContent
  );

  // Klik chip di tabel Jadwal -> Ubah Harga/Jadwal -> Ganti siklus -> Custom 5 bulan
  const chipBefore = doc.querySelector('#jadwal-tbody [data-chip-it="old-cut-str"][data-chip-iso="2026-03-16"]');
  assert(chipBefore, 'Desktop: chip awal 2026-03-16 ditemukan');
  click(chipBefore);
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  assert(!$('modal-scenario').hidden, 'Desktop: modal Ubah Harga/Jadwal terbuka');

  click(doc.querySelector('#scenario-cards-grid [data-scen="cycle"]'));
  assert.strictEqual($('scen-cycle-val').value, 'custom', 'Desktop prefill: siklus efektif 6 bulan dipilih sebagai Custom');
  assert.strictEqual($('scen-cycle-custom-n').value, '6', 'Desktop prefill: angka siklus efektif = 6');
  assert.strictEqual($('scen-cycle-custom-unit').value, 'bulan', 'Desktop prefill: satuan siklus efektif = bulan');

  const totalBeforeCut = w.calc().total;
  $('scen-cycle-custom-n').value = '5';
  fire($('scen-cycle-custom-n'), 'input');
  const prevDesk = $('scen-preview').textContent;
  assert(
    prevDesk.includes('tiap 6 bulan') && prevDesk.includes('tiap 5 bulan') && prevDesk.includes('16 Jun'),
    'Desktop preview: menampilkan perubahan tiap 6 bulan -> tiap 5 bulan dan jadwal 16 Jun'
  );

  click($('btn-save-scenario'));
  assert($('modal-scenario').hidden, 'Desktop: modal tertutup setelah Simpan');

  const expectedCutDates = ['2026-01-16', '2026-06-16', '2026-11-16'];
  assert.deepStrictEqual(
    deskChipsOf('old-cut-str'),
    expectedCutDates,
    'Desktop Jadwal: chip item lama old-cut-str harus berubah menjadi siklus 5 bulan'
  );
  const rowCutAfter = doc.querySelector('#jadwal-tbody tr[data-r="old-cut-str"]');
  assert(rowCutAfter.querySelector('.item-sub').textContent.includes('tiap 5 bulan'), 'Desktop Jadwal: label siklus .item-sub diperbarui menjadi tiap 5 bulan');
  assert.notStrictEqual(w.calc().total, totalBeforeCut, 'Desktop: total tahunan diperbarui setelah ganti siklus');
  assert.strictEqual(w.priceAt(w.item('old-cut-str'), Date.UTC(2026, 0, 16)), 250000, 'Desktop: harga dasar sebelum segmen tetap 250.000');
  assert.strictEqual(w.priceAt(w.item('old-cut-str'), Date.UTC(2026, 5, 16)), 337000, 'Desktop: override harga 337.000 tetap dilestarikan');
  assert($('jadwal-tfoot').textContent.includes('Total'), 'Desktop: footer total tabel ter-render');

  // Survive norm() reload
  w.ALL = w.norm(w.ALL);
  w.S = w.ALL.data[2026];
  w.renderAll();
  assert.deepStrictEqual(deskChipsOf('old-cut-str'), expectedCutDates, 'Desktop: jadwal baru bertahan setelah norm(ALL)');

  // =========================================================================
  // 2. Desktop: Item lama dengan ch[] (anchor + cut) -> ganti ke preset Tiap 1 tahun
  // =========================================================================
  const chipAnchor = doc.querySelector('#jadwal-tbody [data-chip-it="old-anchor-desk"][data-chip-iso="2026-02-10"]');
  assert(chipAnchor, 'Desktop: chip item lama anchor 2026-02-10 ditemukan');
  click(chipAnchor);
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  click(doc.querySelector('#scenario-cards-grid [data-scen="cycle"]'));
  assert.strictEqual($('scen-cycle-val').value, 'custom', 'Desktop prefill anchor: 3 bulan memilih Custom');
  assert.strictEqual($('scen-cycle-custom-n').value, '3', 'Desktop prefill anchor: n = 3');

  $('scen-cycle-val').value = 'tiap tahun';
  fire($('scen-cycle-val'), 'change');
  click($('btn-save-scenario'));
  assert.deepStrictEqual(deskChipsOf('old-anchor-desk'), ['2026-01-05'], 'Desktop Jadwal: item anchor berubah menjadi tiap 1 tahun');
  assert(doc.querySelector('#jadwal-tbody tr[data-r="old-anchor-desk"] .item-sub').textContent.includes('tiap tahun'), 'Desktop Jadwal: label menjadi tiap tahun');

  // =========================================================================
  // 3. APK / Mobile (#mobile-app-shell): Item lama ch[] + bekas sekali -> Ganti siklus
  // =========================================================================
  w.S.items.push(
    {
      id: 'mob-old-1',
      name: 'Kontrak Cloud',
      price: 200000,
      n: 1,
      unit: 'tahun',
      start: '2026-01-20',
      end: '',
      cnt: 0,
      cat: 'Langganan',
      ch: [{ from: '2026-04-20', to: '', price: 275000, n: 6, unit: 'bulan', cut: true }],
    },
    {
      id: 'mob-old-once',
      name: 'Lisensi Lama',
      price: 500000,
      n: 1,
      unit: 'sekali',
      start: '2026-01-15',
      end: '',
      cnt: 1,
      cat: 'Lainnya',
      ch: [],
    }
  );
  w.setShellMode('mobile-app', true);
  w.switchMobileTab('jadwal');
  w.renderAll();

  gotoMobMonth(3); // April 2026
  const mobCardBefore = doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="mob-old-1|2026-04-20"]');
  assert(mobCardBefore, 'APK: kartu item lama mob-old-1 ter-render di Apr 2026');
  assert(mobCardBefore.querySelector('.m-jad-bc-meta').textContent.includes('tiap 6 bulan'), 'APK: metadata menampilkan siklus efektif lama (tiap 6 bulan)');

  click(mobCardBefore);
  click(doc.querySelector('#m-fs-bill #m-fsb-edit-sched'));
  assert($('m-sheet-scenario').classList.contains('open'), 'APK: sheet Ubah Harga/Jadwal terbuka dari Detail Tagihan');

  click(doc.querySelector('#m-scen-tabs [data-mscen="cycle"]'));
  assert.strictEqual($('m-sc-cycle').value, 'custom', 'APK prefill: siklus efektif 6 bulan memilih Custom');
  assert.strictEqual($('m-sc-cycle-custom-n').value, '6', 'APK prefill: angka siklus efektif = 6');
  assert.strictEqual($('m-sc-cycle-custom-unit').value, 'bulan', 'APK prefill: satuan siklus efektif = bulan');

  $('m-sc-cycle-custom-n').value = '5';
  fire($('m-sc-cycle-custom-n'), 'input');
  const prevMob = $('m-scen-preview').textContent;
  assert(
    prevMob.includes('tiap 6 bulan') && prevMob.includes('tiap 5 bulan') && prevMob.includes('20 Jun'),
    'APK preview: menampilkan perubahan tiap 6 bulan -> tiap 5 bulan dan tanggal 20 Jun'
  );

  click($('m-btn-save-scen'));
  assert(!$('m-sheet-scenario').classList.contains('open'), 'APK: sheet tertutup setelah Simpan');
  assert.deepStrictEqual(
    mobChipsOf('mob-old-1'),
    ['2026-01-20', '2026-06-20', '2026-11-20'],
    'APK Jadwal: kartu mob-old-1 berubah menjadi siklus 5 bulan'
  );
  gotoMobMonth(5); // Juni 2026
  assert(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="mob-old-1|2026-06-20"] .m-jad-bc-meta').textContent.includes('tiap 5 bulan'), 'APK Jadwal: .m-jad-bc-meta diperbarui ke tiap 5 bulan');
  assert.strictEqual(w.priceAt(w.item('mob-old-1'), Date.UTC(2026, 5, 20)), 275000, 'APK: override harga 275.000 tetap terjaga');

  // Item bekas 'sekali' (cnt: 1) -> Ganti siklus 3 bulan
  gotoMobMonth(0); // Januari 2026
  click(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="mob-old-once|2026-01-15"]'));
  click(doc.querySelector('#m-fs-bill #m-fsb-edit-sched'));
  click(doc.querySelector('#m-scen-tabs [data-mscen="cycle"]'));
  $('m-sc-cycle').value = 'custom';
  fire($('m-sc-cycle'), 'change');
  $('m-sc-cycle-custom-n').value = '3';
  $('m-sc-cycle-custom-unit').value = 'bulan';
  fire($('m-sc-cycle-custom-unit'), 'change');
  click($('m-btn-save-scen'));

  const expectedOnceRec = ['2026-01-15', '2026-04-15', '2026-07-15', '2026-10-15'];
  assert.deepStrictEqual(
    mobChipsOf('mob-old-once'),
    expectedOnceRec,
    'APK Jadwal: item bekas sekali (cnt: 1) harus memunculkan 4 tagihan tiap 3 bulan'
  );

  // Survive norm() reload di APK
  w.ALL = w.norm(w.ALL);
  w.S = w.ALL.data[2026];
  w.renderAll();
  assert.deepStrictEqual(mobChipsOf('mob-old-1'), ['2026-01-20', '2026-06-20', '2026-11-20'], 'APK: mob-old-1 bertahan setelah norm(ALL)');
  assert.deepStrictEqual(mobChipsOf('mob-old-once'), expectedOnceRec, 'APK: mob-old-once bertahan setelah norm(ALL)');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK cycle_change_old_item: Desktop & APK ganti siklus item lama lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
