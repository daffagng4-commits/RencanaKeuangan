const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire, errs } = t;
  const doc = w.document;
  const plain = (v) => JSON.parse(JSON.stringify(v));

  // =========================================================================
  // 1. Helper parsing & konversi round-trip (Desktop + APK)
  // =========================================================================
  assert.deepStrictEqual(plain(w.brResolveCycleInput('custom', '1', 'hari')), { n: 1, unit: 'hari', error: '' });
  assert.deepStrictEqual(plain(w.brResolveCycleInput('custom', '1000', 'tahun')), { n: 1000, unit: 'tahun', error: '' });
  ['', '0', '-1', '2.5', '1001', 'abc'].forEach((bad) => {
    const res = w.brResolveCycleInput('custom', bad, 'bulan');
    assert(res.error && res.field === 'n', 'Input invalid "' + bad + '" harus ditolak');
  });
  assert(w.brResolveCycleInput('custom', '3', 'jam').error, 'Satuan tidak dikenal harus ditolak');

  assert.strictEqual(w.brCoreToCycle({ n: 3, unit: 'bulan' }), 'custom');
  assert.strictEqual(w.brCoreToCycle({ n: 2, unit: 'minggu' }), 'custom');
  assert.strictEqual(w.brCoreToCycle({ n: 1, unit: 'minggu' }), 'custom');
  assert.strictEqual(w.brCoreToCycle({ n: 2, unit: 'tahun' }), 'custom');
  assert.strictEqual(w.brCoreToMobItemCycle({ n: 2, unit: 'minggu' }), 'custom');
  assert.strictEqual(w.brCoreToMobItemCycle({ n: 1, unit: 'minggu' }), 'minggu');
  assert.deepStrictEqual(plain(w.brCustomCycleDefaults({ n: 5, unit: 'bulan' }, false)), { n: 5, unit: 'bulan' });

  w.__today = '2026-01-05';
  w.switchYear(2026);
  w.S.startMonth = 0;
  w.S.smManual = true;
  w.S.items = [];
  w.S.paid = {};
  w.S.skip = {};
  w.renderAll();

  // =========================================================================
  // 2. Desktop: Form Tambah Item Berulang -> Custom + .mselect + validasi + edit lock
  // =========================================================================
  w.setShellMode('browser');
  w.tab('item');

  assert.strictEqual($('item-cycle-custom-row').hidden, true, 'Desktop: baris custom tersembunyi saat preset dipilih');
  const unitOptsD = [...$('item-cycle-custom-unit').options].map((o) => o.value);
  assert.deepStrictEqual(unitOptsD, ['hari', 'minggu', 'bulan', 'tahun'], 'Desktop: dropdown satuan custom berisi 4 satuan');
  assert($('item-cycle-custom-unit')._mselect, 'Desktop: #item-cycle-custom-unit terintegrasi dengan .mselect');

  $('item-cycle').value = 'custom';
  fire($('item-cycle'), 'change');
  assert.strictEqual($('item-cycle-custom-row').hidden, false, 'Desktop: memilih Custom menampilkan baris input custom');

  $('item-name').value = 'Servis AC';
  $('item-price').value = '250000';
  fire($('item-price'), 'input');
  $('item-date').value = '2026-01-31';
  fire($('item-date'), 'change');

  for (const bad of ['', '0', '2.5', '1001']) {
    $('item-cycle-custom-n').value = bad;
    fire($('item-form'), 'submit');
    assert($('item-form-err').textContent.length > 0, 'Desktop form: menolak interval "' + bad + '"');
    assert($('item-cycle-custom-n').classList.contains('rk-input-error'), 'Desktop form: menandai input invalid "' + bad + '"');
    assert.strictEqual(w.S.items.length, 0, 'Desktop form: tidak menyimpan saat interval invalid');
  }

  $('item-cycle-custom-n').value = '5';
  fire($('item-cycle-custom-n'), 'input');
  $('item-cycle-custom-unit').value = 'bulan';
  fire($('item-cycle-custom-unit'), 'change');
  fire($('item-form'), 'submit');

  const deskCreated = w.S.items.find((x) => x.name === 'Servis AC');
  assert(deskCreated, 'Desktop: item custom 5 bulan berhasil disimpan');
  assert.strictEqual(deskCreated.n, 5);
  assert.strictEqual(deskCreated.unit, 'bulan');
  assert.strictEqual($('item-cycle-custom-row').hidden, true, 'Desktop: setelah simpan, baris custom tersembunyi kembali');
  assert(doc.querySelector('#manage-items-list').textContent.includes('tiap 5 bulan'), 'Desktop: Daftar Item Aktif menampilkan "tiap 5 bulan"');

  // Edit prefill + lock
  click(doc.querySelector('#manage-items-list [data-it-edit="' + deskCreated.id + '"]'));
  assert.strictEqual($('item-cycle').value, 'custom', 'Desktop edit: dropdown siklus memilih custom');
  assert.strictEqual($('item-cycle-custom-row').hidden, false, 'Desktop edit: baris custom terbuka untuk item custom');
  assert.strictEqual($('item-cycle-custom-n').value, '5', 'Desktop edit: prefill interval = 5');
  assert.strictEqual($('item-cycle-custom-unit').value, 'bulan', 'Desktop edit: prefill satuan = bulan');
  assert.strictEqual($('item-cycle-custom-n').disabled, true, 'Desktop edit-lock: angka custom terkunci');
  assert.strictEqual($('item-cycle-custom-unit').disabled, true, 'Desktop edit-lock: satuan custom terkunci');
  const custMsTrig = $('item-cycle-custom-unit')._mselect.querySelector('.mselect-trigger');
  assert.strictEqual(custMsTrig.disabled, true, 'Desktop edit-lock: .mselect-trigger satuan custom terkunci');

  click($('item-cancel-btn'));
  assert.strictEqual($('item-cycle-custom-row').hidden, true, 'Desktop cancel: baris custom tersembunyi lagi');
  assert.strictEqual($('item-cycle-custom-n').disabled, false, 'Desktop cancel: angka custom aktif kembali');
  assert.strictEqual($('item-cycle-custom-unit').disabled, false, 'Desktop cancel: satuan custom aktif kembali');
  assert.strictEqual(custMsTrig.disabled, false, 'Desktop cancel: .mselect-trigger satuan aktif kembali');

  // =========================================================================
  // 3. Desktop: Modal "Ubah Harga / Jadwal" -> "Ganti siklus" (prefill + live preview + save)
  // =========================================================================
  w.S.items.push({ id: 902, name: 'Les Musik', price: 300000, n: 3, unit: 'bulan', start: '2026-01-31', end: '', cnt: 0, cat: 'Lainnya', ch: [] });
  w.renderAll();

  w.openPm(902, '2026-01-31');
  click(doc.querySelector('#scenario-cards-grid [data-scen="cycle"]'));
  assert.strictEqual($('scen-cycle-val').value, 'custom', 'Desktop modal: item 3 bulan otomatis memilih Custom');
  assert.strictEqual($('scen-cycle-custom-row').hidden, false, 'Desktop modal: baris custom tampil');
  assert.strictEqual($('scen-cycle-custom-n').value, '3', 'Desktop modal: prefill n = 3');
  assert.strictEqual($('scen-cycle-custom-unit').value, 'bulan', 'Desktop modal: prefill unit = bulan');
  assert($('scen-cycle-custom-unit')._mselect, 'Desktop modal: #scen-cycle-custom-unit memakai .mselect');

  $('scen-cycle-custom-n').value = '5';
  fire($('scen-cycle-custom-n'), 'input');
  assert($('scen-preview').textContent.includes('tiap 5 bulan'), 'Desktop modal: live preview menampilkan "tiap 5 bulan"');
  assert($('scen-preview').textContent.includes('30 Jun'), 'Desktop modal: live preview menghitung 31 Jan + 5 bulan = 30 Jun');

  $('scen-cycle-custom-n').value = '0';
  fire($('scen-cycle-custom-n'), 'input');
  assert($('scen-preview').textContent.includes('1–1000'), 'Desktop modal: live preview menampilkan peringatan angka invalid');
  click($('btn-save-scenario'));
  assert($('ms-err').textContent.length > 0, 'Desktop modal: menolak simpan saat interval 0');
  assert.strictEqual(w.item(902).n, 3, 'Desktop modal: data item tidak tertimpa saat invalid');
  assert(!$('modal-scenario').hidden, 'Desktop modal: tetap terbuka saat validasi gagal');

  $('scen-cycle-custom-n').value = '5';
  fire($('scen-cycle-custom-n'), 'input');
  click($('btn-save-scenario'));
  assert.strictEqual(w.item(902).n, 5);
  assert.strictEqual(w.item(902).unit, 'bulan');
  assert.deepStrictEqual(plain(w.occ(w.item(902), 2026).map(w.isoD)), ['2026-01-31', '2026-06-30', '2026-11-30'], 'Desktop modal: 31 Jan + 5 bulan menjepit akhir bulan');

  // =========================================================================
  // 4. Mobile / APK: #m-item-form -> Custom + validasi + edit prefill & lock
  // =========================================================================
  w.setShellMode('mobile-app', true);
  w.switchMobileTab('jadwal');
  click(doc.querySelector('#m-jadwal-subnav [data-mjsub="add"]'));

  assert.strictEqual($('m-item-cycle-custom-row').hidden, true, 'APK: baris custom tersembunyi awalnya');
  const mobUnitOpts = [...$('m-item-cycle-custom-unit').options].map((o) => o.value);
  assert.deepStrictEqual(mobUnitOpts, ['hari', 'minggu', 'bulan', 'tahun'], 'APK: dropdown satuan custom berisi 4 satuan');

  $('m-item-unit').value = 'custom';
  fire($('m-item-unit'), 'change');
  assert.strictEqual($('m-item-cycle-custom-row').hidden, false, 'APK: memilih Custom menampilkan baris custom');

  $('m-item-name').value = 'Vitaminku';
  $('m-item-price').value = '120000';
  fire($('m-item-price'), 'input');
  $('m-item-start').value = '2026-01-05';
  const countBeforeMob = w.S.items.length;

  $('m-item-cycle-custom-n').value = '1001';
  fire($('m-item-form'), 'submit');
  assert($('m-item-form-err').textContent.length > 0, 'APK form: menolak angka > 1000');
  assert($('m-item-cycle-custom-n').classList.contains('rk-input-error'), 'APK form: menandai input invalid');
  assert.strictEqual(w.S.items.length, countBeforeMob, 'APK form: tidak menyimpan item invalid');

  $('m-item-cycle-custom-n').value = '2';
  $('m-item-cycle-custom-unit').value = 'minggu';
  fire($('m-item-form'), 'submit');
  const mobCreated = w.S.items.find((x) => x.name === 'Vitaminku');
  assert(mobCreated, 'APK: item custom 2 minggu berhasil disimpan');
  assert.strictEqual(mobCreated.n, 2);
  assert.strictEqual(mobCreated.unit, 'minggu');
  assert.strictEqual($('m-item-cycle-custom-row').hidden, true, 'APK: setelah simpan baris custom tersembunyi');

  click(doc.querySelector('#m-jadwal-subnav [data-mjsub="manage"]'));
  click(doc.querySelector('#m-manage-items [data-medit-form-it="' + mobCreated.id + '"]'));
  assert.strictEqual($('m-item-unit').value, 'custom', 'APK edit: prefill dropdown memilih custom');
  assert.strictEqual($('m-item-cycle-custom-row').hidden, false, 'APK edit: baris custom terbuka');
  assert.strictEqual($('m-item-cycle-custom-n').value, '2', 'APK edit: prefill n = 2');
  assert.strictEqual($('m-item-cycle-custom-unit').value, 'minggu', 'APK edit: prefill unit = minggu');
  assert.strictEqual($('m-item-cycle-custom-n').disabled, true, 'APK edit-lock: angka custom terkunci');
  assert.strictEqual($('m-item-cycle-custom-unit').disabled, true, 'APK edit-lock: satuan custom terkunci');

  click($('m-item-cancel'));
  assert.strictEqual($('m-item-cycle-custom-row').hidden, true, 'APK cancel: baris custom tersembunyi');
  assert.strictEqual($('m-item-cycle-custom-n').disabled, false, 'APK cancel: angka custom aktif kembali');
  assert.strictEqual($('m-item-cycle-custom-unit').disabled, false, 'APK cancel: satuan custom aktif kembali');

  // =========================================================================
  // 5. Mobile / APK: Bottom Sheet "Ubah Harga / Jadwal" -> "Ganti siklus"
  // =========================================================================
  const itMobSc = { id: 903, name: 'Kontrol Dokter', price: 400000, n: 3, unit: 'bulan', start: '2026-01-31', end: '', cnt: 0, cat: 'Kesehatan', ch: [] };
  w.S.items.push(itMobSc);
  w.renderAll();

  w.openMobScenarioSheet(itMobSc, '2026-01-31');
  click(doc.querySelector('#m-scen-tabs [data-mscen="cycle"]'));
  assert.strictEqual($('m-sc-cycle').value, 'custom', 'APK sheet: item 3 bulan otomatis memilih Custom');
  assert.strictEqual($('m-sc-cycle-custom-row').hidden, false, 'APK sheet: baris custom tampil');
  assert.strictEqual($('m-sc-cycle-custom-n').value, '3', 'APK sheet: prefill n = 3');
  assert.strictEqual($('m-sc-cycle-custom-unit').value, 'bulan', 'APK sheet: prefill unit = bulan');

  $('m-sc-cycle-custom-n').value = '5';
  $('m-sc-cycle-custom-unit').value = 'tahun';
  fire($('m-sc-cycle-custom-unit'), 'change');
  assert($('m-scen-preview').textContent.includes('tiap 5 tahun'), 'APK sheet: live preview menampilkan "tiap 5 tahun"');

  $('m-sc-cycle-custom-n').value = '2.5';
  click($('m-btn-save-scen'));
  assert($('m-ms-err').textContent.length > 0, 'APK sheet: menolak interval desimal non-integer');
  assert($('m-sheet-scenario').classList.contains('open'), 'APK sheet: tetap terbuka saat gagal validasi');
  assert.strictEqual(w.item(903).n, 3, 'APK sheet: data item tidak tertimpa saat gagal validasi');

  $('m-sc-cycle-custom-n').value = '5';
  $('m-sc-cycle-custom-unit').value = 'bulan';
  fire($('m-sc-cycle-custom-unit'), 'change');
  click($('m-btn-save-scen'));
  assert.strictEqual(w.item(903).n, 5);
  assert.strictEqual(w.item(903).unit, 'bulan');
  assert(!$('m-sheet-scenario').classList.contains('open'), 'APK sheet: tertutup setelah simpan valid');
  assert.deepStrictEqual(plain(w.occ(w.item(903), 2026).map(w.isoD)), ['2026-01-31', '2026-06-30', '2026-11-30'], 'APK sheet: 31 Jan + 5 bulan akurat');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK custom_cycle: siklus Custom Desktop + APK (form, modal, sheet, edit-lock, validasi, preview) lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
