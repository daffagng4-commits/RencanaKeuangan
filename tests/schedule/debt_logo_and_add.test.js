const assert = require('assert');
const { boot } = require('./ui.js');

function click(el) {
  assert(el, 'elemen klik harus ada');
  el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function fire(el, type) {
  assert(el, 'elemen event harus ada');
  el.dispatchEvent(new el.ownerDocument.defaultView.Event(type, { bubbles: true, cancelable: true }));
}

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, errs } = t;
  const doc = w.document;

  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.startMonth = 11;
  w.S.saldo = 5000000;
  w.S.items = [];
  w.S.paid = {};
  w.S.skip = {};
  const P = w.kasLinked();
  P.tx = [
    { id: 'd_u1', d: '2026-12-01', t: '+', amt: 500000, cat: 'Lainnya', note: 'Pinjam Budi', debt: 1, debtKind: 'utang', debtName: 'Budi' },
    { id: 'd_p1', d: '2026-12-01', t: '-', amt: 600000, cat: 'Lainnya', note: 'Hutang Mamah', debt: 1, debtKind: 'piutang', debtName: 'Mamah' },
  ];
  w.sbUser = null;
  w.renderAll();

  // 1. BR_CAT_META & MOB_CAT_META punya logo Utang & Piutang yang identik dan berbeda dari Gaji / Tagihan rutin
  for (const key of ['Utang', 'Piutang', 'Bayar Utang', 'Terima Piutang']) {
    const bm = w.BR_CAT_META[key];
    const mm = w.MOB_CAT_META[key];
    assert(bm && bm.hex && Array.isArray(bm.grad) && bm.svg, `BR_CAT_META harus punya "${key}"`);
    assert.deepStrictEqual(mm, bm, `MOB_CAT_META["${key}"] harus identik dengan BR_CAT_META["${key}"]`);
    assert.notStrictEqual(bm.svg, w.BR_CAT_META.Gaji.svg, `Logo "${key}" tidak boleh memakai logo Gaji`);
    assert.notStrictEqual(bm.svg, w.BR_CAT_META['Tagihan rutin'].svg, `Logo "${key}" tidak boleh memakai logo Tagihan rutin`);
  }

  // 2. Desktop: semua card yg menampilkan utang/piutang (#debt-list, #kas-history-list, #recent-tx-groups) pakai logo Utang/Piutang
  w.setShellMode('browser');
  const debtTitlesDesk = Array.from(doc.querySelectorAll('#debt-list .cat-logo')).map((el) => el.getAttribute('title'));
  assert(debtTitlesDesk.includes('Utang') && debtTitlesDesk.includes('Piutang'), '#debt-list harus memakai logo Utang dan Piutang: ' + debtTitlesDesk.join(', '));
  assert(!debtTitlesDesk.includes('Gaji'), '#debt-list tidak boleh lagi memakai logo Gaji');

  const histTitlesDesk = Array.from(doc.querySelectorAll('#kas-history-list .cat-logo')).map((el) => el.getAttribute('title'));
  assert(histTitlesDesk.includes('Utang') && histTitlesDesk.includes('Piutang'), '#kas-history-list harus memakai logo Utang/Piutang untuk transaksi utang: ' + histTitlesDesk.join(', '));

  const recentTitlesDesk = Array.from(doc.querySelectorAll('#recent-tx-groups .cat-logo')).map((el) => el.getAttribute('title'));
  assert(recentTitlesDesk.includes('Utang') && recentTitlesDesk.includes('Piutang'), '#recent-tx-groups harus memakai logo Utang/Piutang untuk transaksi utang: ' + recentTitlesDesk.join(', '));

  // 3. Desktop: tombol Tambah di header (#btn-debt-new) & per baris ([data-debt-add]) berfungsi
  const btnDebtNewDesk = $('btn-debt-new');
  assert(btnDebtNewDesk && /Tambah/.test(btnDebtNewDesk.textContent), 'Header kartu Utang & Piutang Aktif Desktop harus punya tombol Tambah');
  click(btnDebtNewDesk);
  assert.strictEqual($('kas-is-debt').checked, true, 'Klik + Tambah header Desktop mencentang Utang/Piutang');
  assert.strictEqual($('kas-debt-kind').value, 'utang', 'Klik + Tambah header Desktop memilih jenis utang');
  assert.strictEqual(w.BR_STATE.kasType, '+', 'Klik + Tambah header Desktop mengarahkan tipe kas ke + Pemasukan');

  const addMamahDesk = doc.querySelector('#debt-list [data-debt-add="Mamah"][data-dk="piutang"]');
  assert(addMamahDesk && addMamahDesk.textContent.trim() === 'Tambah', 'Baris Mamah Desktop harus punya tombol Tambah');
  click(addMamahDesk);
  assert.strictEqual(w.BR_STATE.kasType, '-', 'Tambah piutang Mamah Desktop mengarahkan form ke - Pengeluaran');
  assert.strictEqual($('kas-is-debt').checked, true, 'Tambah piutang Mamah mencentang Utang/Piutang');
  assert.strictEqual($('kas-debt-kind').value, 'piutang', 'Jenis otomatis piutang');
  assert.strictEqual($('kas-debt-person').value, 'Mamah', 'Nama otomatis Mamah');
  $('kas-amount').value = '200000';
  fire($('kas-amount'), 'input');
  $('kas-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  assert($('debt-list').textContent.includes('800.000'), 'Sisa piutang Mamah di Desktop bertambah dari 600.000 menjadi 800.000');

  // 4. APK: logo Utang/Piutang di #m-debt-list, #m-kas-hist-list, #m-recent-tx + tombol Tambah header & per baris
  w.setShellMode('mobile-app');
  w.switchMobileTab('rincian');
  const recentTitlesMob = Array.from(doc.querySelectorAll('#m-recent-tx .cat-logo')).map((el) => el.getAttribute('title'));
  assert(recentTitlesMob.includes('Utang') && recentTitlesMob.includes('Piutang'), '#m-recent-tx APK harus memakai logo Utang/Piutang: ' + recentTitlesMob.join(', '));

  w.switchMobileTab('kas');
  const debtTitlesMob = Array.from(doc.querySelectorAll('#m-debt-list .cat-logo')).map((el) => el.getAttribute('title'));
  assert(debtTitlesMob.includes('Utang') && debtTitlesMob.includes('Piutang'), '#m-debt-list APK harus menampilkan logo Utang dan Piutang: ' + debtTitlesMob.join(', '));

  const histTitlesMob = Array.from(doc.querySelectorAll('#m-kas-hist-list .cat-logo')).map((el) => el.getAttribute('title'));
  assert(histTitlesMob.includes('Utang') && histTitlesMob.includes('Piutang'), '#m-kas-hist-list APK harus memakai logo Utang/Piutang: ' + histTitlesMob.join(', '));

  const btnDebtNewMob = $('m-btn-debt-new');
  assert(btnDebtNewMob && /Tambah/.test(btnDebtNewMob.textContent), 'Header kartu Utang & Piutang APK harus punya tombol Tambah');
  click(btnDebtNewMob);
  assert.strictEqual($('m-kas-debt').checked, true, 'Klik + Tambah header APK mencentang Utang/Piutang');
  assert.strictEqual($('m-kas-debt-kind').value, 'utang', 'Klik + Tambah header APK memilih jenis utang');
  assert.strictEqual(w.MOB_STATE.kasType, '+', 'Klik + Tambah header APK mengarahkan form ke + Masuk');

  const addBudiMob = doc.querySelector('#m-debt-list [data-mdebt-add="Budi"][data-mkind="utang"]');
  assert(addBudiMob && addBudiMob.textContent.trim() === 'Tambah', 'Baris Budi APK harus punya tombol Tambah');
  click(addBudiMob);
  assert.strictEqual(w.MOB_STATE.kasType, '+', 'Tambah utang Budi APK mengarahkan form ke + Masuk');
  assert.strictEqual($('m-kas-debt').checked, true, 'Tambah utang Budi APK mencentang Utang/Piutang');
  assert.strictEqual($('m-kas-debt-kind').value, 'utang', 'Jenis otomatis utang');
  assert.strictEqual($('m-kas-debt-name').value, 'Budi', 'Nama otomatis Budi');
  $('m-kas-amt').value = '150000';
  fire($('m-kas-amt'), 'input');
  fire($('m-kas-form'), 'submit');
  assert($('m-debt-list').textContent.includes('650rb') || $('m-debt-list').textContent.includes('650.000'), 'Sisa utang Budi di APK bertambah dari 500rb menjadi 650rb');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK debt_logo_and_add: logo Utang/Piutang seragam di semua card & tombol Tambah Desktop + APK lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
