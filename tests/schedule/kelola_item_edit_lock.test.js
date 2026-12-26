const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire, errs } = t;
  const doc = w.document;
  const expectNote = 'Silahkan ganti lewat tab Jadwal Tagihan, klik tanggal tertentu -> lalu pilih "Ubah harga"';

  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.startMonth = 11;
  w.S.items = [
    {
      id: 951,
      name: 'WiFi Rumah',
      price: 350000,
      n: 1,
      unit: 'bulan',
      start: '2026-01-15',
      end: '',
      cnt: 0,
      cat: 'Tagihan rutin',
      ch: [{ from: '2026-12-01', to: '', price: 375000, n: null, unit: null, cut: false }],
    },
  ];
  w.S.paid = {};
  w.S.skip = {};
  w.renderAll();

  // =========================================================================
  // 1. Desktop: Kelola Item Tagihan -> klik Ubah hanya izinkan edit Nama & Kategori
  // =========================================================================
  w.setShellMode('browser');
  w.tab('item');

  const deskEditBtn = doc.querySelector('#manage-items-list [data-it-edit="951"]');
  assert(deskEditBtn, 'Desktop: tombol Ubah item harus ada di Kelola Item Tagihan');
  click(deskEditBtn);

  assert.strictEqual($('item-name').disabled, false, 'Desktop: input Nama harus tetap aktif saat edit item');
  assert.strictEqual($('item-price').disabled, true, 'Desktop: input Nominal harus mati saat edit item');
  assert.strictEqual($('item-cycle').disabled, true, 'Desktop: dropdown Siklus harus mati saat edit item');
  const mselectTrig = $('item-cycle').nextElementSibling && $('item-cycle').nextElementSibling.querySelector('.mselect-trigger');
  if (mselectTrig) assert.strictEqual(mselectTrig.disabled, true, 'Desktop: trigger modern select Siklus harus mati saat edit item');
  assert.strictEqual($('item-date-trigger').disabled, true, 'Desktop: tombol Tanggal harus mati saat edit item');

  const deskNote = $('item-edit-lock-note');
  assert(deskNote && !deskNote.hidden, 'Desktop: banner keterangan edit-lock harus tampil');
  assert(deskNote.textContent.includes('Kalender') && deskNote.textContent.includes('Tabel') && deskNote.textContent.includes('"Ubah harga"'), 'Desktop: banner harus memuat keterangan ganti lewat sub-tab Kalender / Tabel');

  // Ubah Nama & Kategori (sementara paksa nilai input lain di DOM tidak mengubah data asli)
  $('item-name').value = 'WiFi Biznet Baru';
  const hiburanPillDesk = doc.querySelector('#item-cat-pills [data-icat-opt="Hiburan"]');
  assert(hiburanPillDesk, 'Desktop: pill kategori Hiburan harus tersedia');
  click(hiburanPillDesk);
  fire($('item-form'), 'submit');

  const deskSaved = w.item(951);
  assert.strictEqual(deskSaved.name, 'WiFi Biznet Baru', 'Desktop: Nama item berhasil diperbarui');
  assert.strictEqual(deskSaved.cat, 'Hiburan', 'Desktop: Kategori item berhasil diperbarui');
  assert.strictEqual(deskSaved.price, 350000, 'Desktop: Nominal dasar tidak berubah saat edit di Kelola Item');
  assert.strictEqual(deskSaved.unit, 'bulan', 'Desktop: Siklus tidak berubah');
  assert.strictEqual(deskSaved.start, '2026-01-15', 'Desktop: Tanggal mulai tidak berubah');
  assert.strictEqual(deskSaved.ch.length, 1, 'Desktop: histori ch tidak terhapus');

  // Setelah submit -> form kembali normal (tidak terkunci)
  assert.strictEqual($('item-price').disabled, false, 'Desktop: setelah simpan, Nominal aktif kembali');
  assert.strictEqual($('item-cycle').disabled, false, 'Desktop: setelah simpan, Siklus aktif kembali');
  assert.strictEqual($('item-date-trigger').disabled, false, 'Desktop: setelah simpan, Tanggal aktif kembali');
  assert.strictEqual(deskNote.hidden, true, 'Desktop: setelah simpan, banner keterangan disembunyikan');

  // Batal edit juga membuka kembali field
  click(doc.querySelector('#manage-items-list [data-it-edit="951"]'));
  assert.strictEqual($('item-price').disabled, true, 'Desktop: Nominal mati saat edit ke-2');
  click($('item-cancel-btn'));
  assert.strictEqual($('item-price').disabled, false, 'Desktop: Batal edit membuka kembali Nominal');
  assert.strictEqual(deskNote.hidden, true, 'Desktop: Batal edit menyembunyikan banner');

  // =========================================================================
  // 2. APK: Kelola -> klik Ubah hanya izinkan edit Nama & Kategori
  // =========================================================================
  w.setShellMode('mobile-app', true);
  w.switchMobileTab('jadwal');
  click(doc.querySelector('#m-jadwal-subnav [data-mjsub="manage"]'));

  const mobEditBtn = doc.querySelector('#m-manage-items [data-medit-form-it="951"]');
  assert(mobEditBtn, 'APK: tombol Ubah item harus ada di daftar kelola');
  click(mobEditBtn);

  assert.strictEqual($('m-item-name').disabled, false, 'APK: input Nama harus tetap aktif saat edit');
  assert.strictEqual($('m-item-price').disabled, true, 'APK: input Nominal harus mati saat edit');
  assert.strictEqual($('m-item-price-slider').disabled, true, 'APK: slider Nominal harus mati saat edit');
  assert.strictEqual($('m-item-unit').disabled, true, 'APK: select Siklus harus mati saat edit');
  assert.strictEqual($('m-item-start-trig').disabled, true, 'APK: tombol Tanggal harus mati saat edit');

  const mobNote = $('m-item-edit-lock-note');
  assert(mobNote && !mobNote.hidden, 'APK: banner keterangan edit-lock harus tampil');
  assert(mobNote.textContent.includes(expectNote), 'APK: banner harus memuat keterangan ganti lewat tab Jadwal Tagihan');

  $('m-item-name').value = 'WiFi APK Final';
  const kesPillMob = doc.querySelector('#m-item-cat-pills [data-mitcat="Kesehatan"]');
  assert(kesPillMob, 'APK: pill kategori Kesehatan harus tersedia');
  click(kesPillMob);
  fire($('m-item-form'), 'submit');

  const mobSaved = w.item(951);
  assert.strictEqual(mobSaved.name, 'WiFi APK Final', 'APK: Nama item berhasil diperbarui');
  assert.strictEqual(mobSaved.cat, 'Kesehatan', 'APK: Kategori item berhasil diperbarui');
  assert.strictEqual(mobSaved.price, 350000, 'APK: Nominal tidak berubah saat edit di Kelola Item');
  assert.strictEqual(mobSaved.unit, 'bulan', 'APK: Siklus tidak berubah');
  assert.strictEqual(mobSaved.start, '2026-01-15', 'APK: Tanggal tidak berubah');
  assert.strictEqual(mobSaved.ch.length, 1, 'APK: histori ch tetap utuh');

  assert.strictEqual($('m-item-price').disabled, false, 'APK: setelah simpan, Nominal aktif kembali');
  assert.strictEqual($('m-item-price-slider').disabled, false, 'APK: setelah simpan, slider aktif kembali');
  assert.strictEqual($('m-item-unit').disabled, false, 'APK: setelah simpan, Siklus aktif kembali');
  assert.strictEqual($('m-item-start-trig').disabled, false, 'APK: setelah simpan, Tanggal aktif kembali');
  assert.strictEqual(mobNote.hidden, true, 'APK: setelah simpan, banner keterangan disembunyikan');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK kelola_item_edit_lock: lock edit item Desktop + APK lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
