/**
 * Uji Unit & Integrasi JSDOM Fase 5 — Overlay Input Pintar APK (#mobile-app-shell).
 * Menguji 5 modul Fase 5:
 *   1. apk-inputs.js (#m-apk-numpad, rkMountApkInlineKeypad, #m-apk-wheel-cal locked to S.year)
 *   2. apk-catat.js (#m-fs-catat, Auto Brand Logo + lock, multi-item Tambah Cepat, Scan Struk 2-input)
 *   3. apk-bill-form.js (#m-fs-bill-form, tanpa "Nominal Tagihan", Auto Brand Logo + multi-item)
 *   4. apk-transfer.js (#m-fs-transfer, tanpa "Nominal Pindah Saldo", shake saldo kurang, atomik & rollback)
 *   5. apk-scenario.js (#m-sheet-scenario, 4 mode tanpa stop, tanpa "Harga awal", 2-hari temp_price, active rules)
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

async function freshApkBoot(opts) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = (opts && opts.today) || '2026-12-19';
  Object.keys(w.ALL.data).forEach((k) => { if (+k !== 2026) w.ALL.data[k].items = []; });
  w.switchYear(2026);
  w.S.startMonth = (opts && opts.startMonth != null) ? opts.startMonth : 11;
  w.S.smManual = true;
  w.S.items = (opts && opts.items) || [];
  w.S.paid = (opts && opts.paid) || {};
  w.S.skip = {};
  w.S.real = (opts && opts.real) || {};
  w.S.cards = (opts && opts.cards) || [];
  w.S.saldo = (opts && opts.saldo != null) ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  w.setShellMode('mobile-app');
  w.renderAll();
  return t;
}

test('1. apk-inputs.js: #m-apk-numpad, rkMountApkInlineKeypad (SVG backspace), & #m-apk-wheel-cal terkunci ke S.year', async () => {
  const t = await freshApkBoot();
  const { w, $, click, errs } = t;
  try {
    assert.ok(w.rkApkNumpad && typeof w.rkApkNumpad.bindInput === 'function', 'window.rkApkNumpad harus tersedia');
    assert.equal(typeof w.rkMountApkInlineKeypad, 'function', 'window.rkMountApkInlineKeypad harus tersedia');
    assert.equal(typeof w.rkOpenApkWheelCal, 'function', 'window.rkOpenApkWheelCal harus tersedia');

    // Bind input & open floating numpad
    const inp = w.document.createElement('input');
    inp.id = 'test-np-inp';
    inp.type = 'text';
    $('mobile-app-shell').appendChild(inp);
    w.rkApkNumpad.bindInput(inp, { title: 'Test Nominal', min: 0 });
    assert.equal(inp.readOnly, true, 'input terikat numpad diset readOnly');
    assert.equal(inp.getAttribute('inputmode'), 'none', 'input terikat numpad mematikan keyboard native');

    w.rkApkNumpad.open(inp, { title: 'Test Nominal' });
    const np = $('m-apk-numpad');
    assert.ok(np && np.classList.contains('is-open'), '#m-apk-numpad.is-open terbuka');
    click(np.querySelector('[data-np-k="1"]'));
    click(np.querySelector('[data-np-k="000"]'));
    click(np.querySelector('[data-np-k="done"]'));
    assert.equal(inp.value, '1.000', 'numpad memformat 1.000 dan commit ke input');
    assert.equal(np.classList.contains('is-open'), false, 'numpad tertutup setelah Done');
    inp.remove();

    // Inline keypad uses SVG backspace (no raw Unicode ⌫)
    const kpHost = w.document.createElement('div');
    $('mobile-app-shell').appendChild(kpHost);
    let kpVal = '';
    w.rkMountApkInlineKeypad(kpHost, {
      onKey: (k) => { if (k === 'back') kpVal = kpVal.slice(0, -1); else kpVal += k; },
    });
    const backBtn = kpHost.querySelector('[data-ikp="back"], [data-kp="back"]');
    assert.ok(backBtn, 'tombol backspace tersedia di inline keypad');
    assert.ok(backBtn.querySelector('svg'), 'tombol backspace memakai ikon SVG seragam');
    assert.equal(backBtn.textContent.includes('⌫'), false, 'tidak memakai karakter teks ⌫');
    kpHost.remove();

    // Wheel calendar locked strictly to S.year (2026)
    let pickedIso = '';
    w.rkOpenApkWheelCal({
      value: '2026-12-19',
      lockedYear: 2026,
      onConfirm: (iso) => { pickedIso = iso; },
    });
    const cal = $('m-apk-wheel-cal');
    assert.ok(cal && cal.classList.contains('open'), '#m-apk-wheel-cal.open terbuka');
    assert.equal(cal.querySelector('.m-awc-head-row'), null, '#m-apk-wheel-cal tidak memiliki .m-awc-head-row tambahan');
    const yrItems = Array.from(cal.querySelectorAll('[data-awc-year]')).map((el) => el.getAttribute('data-awc-year'));
    assert.ok(yrItems.length >= 1, 'opsi tahun tersedia');
    assert.ok(yrItems.every((y) => y === '2026'), 'roda tahun terkunci ketat hanya pada S.year=2026: ' + yrItems.join(','));
    const day15 = cal.querySelector('[data-awc-iso="2026-12-15"]');
    assert.ok(day15, 'sel tanggal 2026-12-15 tersedia');
    click(day15);
    click(cal.querySelector('#m-awc-confirm, [data-awc-act="confirm"]'));
    assert.equal(pickedIso, '2026-12-15', 'konfirmasi kalender mengembalikan 2026-12-15');
    assert.equal(cal.classList.contains('open'), false, 'kalender tertutup setelah konfirmasi');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('2. apk-catat.js: #m-fs-catat 1-layar, shake validation, Auto Brand Logo + lock, multi-item & Scan Struk 2-input', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_bca', bankId: 'bca', tierId: 'bca-platinum-gpn', alias: 'Utama', last4: '4820', bal: 100000, active: true },
    ],
  });
  const { w, $, click, fire, errs } = t;
  try {
    assert.equal(typeof w.rkOpenApkKasForm, 'function', 'window.rkOpenApkKasForm tersedia');
    w.rkOpenApkKasForm();
    const fs = $('m-fs-catat');
    assert.ok(fs && fs.classList.contains('is-open'), '#m-fs-catat.is-open terbuka');
    assert.equal(fs.textContent.includes('Ketuk angka, scan struk, atau ucapkan'), false, 'teks bantuan bawah nominal dihapus');
    assert.equal(fs.textContent.includes('Vision Cloud API'), false, 'tanpa UI Cloud AI / Vision Cloud API');

    const cta = fs.querySelector('#m-kas-submit, .m-fsc-cta');
    assert.ok(cta, 'tombol CTA simpan tersedia');
    assert.match(cta.textContent, /masukkan nominal/i, 'CTA awal meminta masukkan nominal');

    // Ketik nominal 500.000 (melebihi saldo kartu 100.000) -> validasi shake saat submit
    click(fs.querySelector('[data-fsc-kp="5"], [data-ikp="5"]'));
    click(fs.querySelector('[data-fsc-kp="0"], [data-ikp="0"]'));
    click(fs.querySelector('[data-fsc-kp="0"], [data-ikp="0"]'));
    click(fs.querySelector('[data-fsc-kp="000"], [data-ikp="000"]'));

    // Kosongkan nama -> shake & tidak simpan
    const noteEl = $('m-kas-note');
    noteEl.value = '';
    fire(noteEl, 'input');
    click(cta);
    assert.equal(w.kasLinked().tx.length, 0, 'tidak menyimpan transaksi saat nama kosong');
    assert.ok(fs.querySelector('.is-shaking, .is-fsc-shaking'), 'muncul feedback shake saat validasi gagal');

    // Isi nama melebihi saldo kartu -> shake & tidak simpan
    noteEl.value = 'Belanja Besar';
    fire(noteEl, 'input');
    click(cta);
    assert.equal(w.kasLinked().tx.length, 0, 'menolak transaksi jika nominal > saldo kartu');

    // Auto Brand Logo: Netflix.com -> strip tanpa Offline/Online & tanpa Pakai Kategori + grid kategori terkunci
    noteEl.value = 'Netflix.com';
    fire(noteEl, 'input');
    const strip = $('m-kas-brand-strip');
    assert.ok(strip && strip.innerHTML.trim().length > 0, '#m-kas-brand-strip tampil saat mengetik Netflix.com');
    assert.equal(/\b(Offline|Online)\b/i.test(strip.textContent), false, 'strip brand tanpa label Offline/Online');
    assert.equal(/Pakai Kategori/i.test(strip.textContent), false, 'tanpa tombol Pakai Kategori');
    const catField = $('m-kas-cat-field');
    assert.ok(catField && catField.classList.contains('is-brand-locked'), 'grid kategori terkunci saat logo brand terdeteksi');

    // Turunkan nominal ke 50.000 -> simpan -> domain .com di-strip dari note & disimpan ke brandOnlineDomain
    click(fs.querySelector('[data-fsc-kp="back"], [data-ikp="back"]'));
    click(fs.querySelector('[data-fsc-kp="back"], [data-ikp="back"]'));
    click(fs.querySelector('[data-fsc-kp="back"], [data-ikp="back"]'));
    click(fs.querySelector('[data-fsc-kp="back"], [data-ikp="back"]'));
    click(fs.querySelector('[data-fsc-kp="000"], [data-ikp="000"]'));
    click(cta);
    const savedTx = w.kasLinked().tx[0];
    assert.ok(savedTx, 'transaksi valid tersimpan');
    assert.equal(savedTx.note, 'Netflix', 'domain .com di-strip dari tx.note');
    assert.equal(savedTx.brandOnlineDomain, 'netflix.com', 'domain disimpan di tx.brandOnlineDomain');
    assert.equal(savedTx.amt, 50000, 'nominal tersimpan 50000');

    // Buka ulang & uji Tambah Cepat multi-item + silenceMs === 10000
    w.rkOpenApkKasForm();
    const voiceBtn = fs.querySelector('#m-fsc-voice-btn');
    assert.ok(voiceBtn && /Tambah Cepat/i.test(voiceBtn.textContent), 'tombol shortcut berlabel Tambah Cepat');
    click(voiceBtn);
    const vSheet = $('m-sheet-catat-voice');
    assert.ok(vSheet && vSheet.classList.contains('open'), '#m-sheet-catat-voice terbuka');
    assert.equal(w.RK_APK_VOICE_CFG && w.RK_APK_VOICE_CFG.silenceMs, 10000, 'jeda silence input suara = 10000ms');
    const vTa = vSheet.querySelector('#m-cv-input, textarea');
    vTa.value = 'kopi 50k, susu 100k';
    fire(vTa, 'input');
    const vRows = vSheet.querySelectorAll('[data-cv-row], .m-bfq-row');
    assert.equal(vRows.length, 2, 'multi-item "kopi 50k, susu 100k" terurai menjadi 2 baris pratinjau');
    click(vSheet.querySelector('#m-cv-close, [data-cv-close]'));

    // Uji Scan Struk: 2 input file terpisah (kamera capture="environment" vs galeri tanpa capture) & timeoutMs
    click(fs.querySelector('#m-fsc-scan-btn'));
    const sSheet = $('m-sheet-catat-scan');
    assert.ok(sSheet && sSheet.classList.contains('open'), '#m-sheet-catat-scan terbuka');
    const camInp = $('m-scs-file-cam');
    const galInp = $('m-scs-file-gal');
    assert.ok(camInp && camInp.getAttribute('capture') === 'environment', '#m-scs-file-cam punya capture="environment"');
    assert.ok(galInp && !galInp.hasAttribute('capture'), '#m-scs-file-gal tidak punya atribut capture');
    assert.ok(w.RK_APK_SCAN_CFG && w.RK_APK_SCAN_CFG.timeoutMs > 0 && w.RK_APK_SCAN_CFG.timeoutMs <= 15000, 'scan struk punya guard timeoutMs <= 15000');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('3. apk-bill-form.js: #m-fs-bill-form tanpa "Nominal Tagihan", shake, Auto Brand Logo + lock & multi-item', async () => {
  const t = await freshApkBoot();
  const { w, $, click, fire, errs } = t;
  try {
    w.rkOpenApkBillForm();
    const fs = $('m-fs-bill-form');
    assert.ok(fs && fs.classList.contains('is-open'), '#m-fs-bill-form.is-open terbuka');
    assert.equal(fs.textContent.includes('Nominal Tagihan'), false, 'label terlihat "Nominal Tagihan" dihapus dari hero');
    assert.equal(fs.textContent.includes('Pakai Kategori'), false, 'tanpa tombol Pakai Kategori');
    const kesBtn = Array.from(fs.querySelectorAll('.m-bf-cat-btn')).find((b) => /Kesehatan/.test(b.textContent));
    assert.ok(kesBtn && kesBtn.textContent.trim() === 'Kesehatan', 'tombol kategori Kesehatan utuh tanpa terpotong');

    // Shake pada submit kosong
    click(fs.querySelector('#m-bf-cta'));
    assert.equal(w.S.items.length, 0, 'tidak menambah tagihan kosong');
    assert.ok(fs.querySelector('.is-shaking, .is-bf-shaking'), 'muncul shake feedback saat validasi gagal');

    // Isi nominal 186000 & nama Netflix.com -> lock kategori & simpan
    click(fs.querySelector('[data-bf-kp="1"], [data-ikp="1"]'));
    click(fs.querySelector('[data-bf-kp="8"], [data-ikp="8"]'));
    click(fs.querySelector('[data-bf-kp="6"], [data-ikp="6"]'));
    click(fs.querySelector('[data-bf-kp="000"], [data-ikp="000"]'));
    const nm = $('m-item-name');
    nm.value = 'Netflix.com';
    fire(nm, 'input');
    const strip = $('m-bf-brand-strip');
    assert.ok(strip && strip.innerHTML.trim().length > 0, '#m-bf-brand-strip tampil untuk Netflix.com');
    assert.ok(fs.querySelector('.m-bf-cat-sec.is-brand-locked'), 'seksi kategori terkunci saat brand terdeteksi');
    click(fs.querySelector('#m-bf-cta'));
    const saved = w.S.items.find((x) => x.name === 'Netflix');
    assert.ok(saved, 'tagihan tersimpan dengan nama Netflix (domain ter-strip)');
    assert.equal(saved.brandOnlineDomain, 'netflix.com', 'brandOnlineDomain tersimpan');
    assert.equal(saved.price, 186000, 'harga tagihan = 186000');

    // Multi-item Tambah Cepat tagihan
    w.rkOpenApkBillForm();
    click(fs.querySelector('#m-bf-quick-btn'));
    const qSheet = $('m-sheet-bf-quick');
    assert.ok(qSheet && qSheet.classList.contains('open'), '#m-sheet-bf-quick terbuka');
    const qTa = qSheet.querySelector('#m-bfq-input, textarea');
    qTa.value = 'Netflix 186k tiap tgl 5, Listrik PLN 450k tiap tgl 20';
    fire(qTa, 'input');
    const qRows = qSheet.querySelectorAll('[data-bfq-row], .m-bfq-row');
    assert.equal(qRows.length, 2, 'multi-item tagihan terurai menjadi 2 baris pratinjau');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('4. apk-transfer.js: #m-fs-transfer tanpa "Nominal Pindah Saldo", shake saldo kurang, atomik & rollback', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Utama', last4: '4820', bal: 500000, active: true },
      { id: 'c_cash', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet Tunai', last4: '', bal: 100000, active: true },
    ],
  });
  const { w, $, click, errs } = t;
  try {
    w.switchMobileTab('kas');
    const trfBtn = $('m-kas-btn-transfer');
    assert.ok(trfBtn, '#m-kas-btn-transfer tersedia di Tab Kartu');
    click(trfBtn);
    const fs = $('m-fs-transfer');
    assert.ok(fs && fs.classList.contains('is-open'), '#m-fs-transfer.is-open terbuka (bukan sheet lama)');
    assert.equal($('m-sheet-trf-quick'), null, 'sheet sementara #m-sheet-trf-quick tidak lagi dipakai');
    assert.equal(fs.textContent.includes('Nominal Pindah Saldo'), false, 'label "Nominal Pindah Saldo" dihapus');

    // Nominal 600.000 > saldo 500.000 -> shake & tidak mutasi P.tx
    click(fs.querySelector('[data-trf-kp="6"], [data-ikp="6"]'));
    click(fs.querySelector('[data-trf-kp="0"], [data-ikp="0"]'));
    click(fs.querySelector('[data-trf-kp="0"], [data-ikp="0"]'));
    click(fs.querySelector('[data-trf-kp="000"], [data-ikp="000"]'));
    click(fs.querySelector('#m-trf-cta'));
    assert.equal(w.kasLinked().tx.length, 0, 'menolak transfer saldo kurang');
    assert.ok(fs.querySelector('.is-shaking'), 'muncul animasi shake saat saldo tidak cukup');

    // Nominal 200.000 -> atomik ke Dompet Tunai + bebas double-count + rollback
    for (let i = 0; i < 6; i++) click(fs.querySelector('[data-trf-kp="back"], [data-ikp="back"]'));
    click(fs.querySelector('[data-trf-kp="2"], [data-ikp="2"]'));
    click(fs.querySelector('[data-trf-kp="0"], [data-ikp="0"]'));
    click(fs.querySelector('[data-trf-kp="0"], [data-ikp="0"]'));
    click(fs.querySelector('[data-trf-kp="000"], [data-ikp="000"]'));
    click(fs.querySelector('#m-trf-cta'));
    const txs = w.kasLinked().tx;
    assert.ok(txs.length >= 2, 'transfer membuat pasangan transaksi atomik');
    const grp = txs[0].transferGroupId;
    assert.ok(grp, 'transferGroupId tersimpan');
    assert.equal($('m-hs-inc-yr').textContent.trim(), 'Rp 0', 'transfer tidak dihitung sebagai Pemasukan');
    assert.equal($('m-hs-out-yr').textContent.trim(), 'Rp 0', 'transfer tidak dihitung sebagai Pengeluaran');

    w.rkRollbackTransferGroup(grp);
    w.renderAll();
    assert.equal(w.kasLinked().tx.length, 0, 'rollback menghapus pasangan transfer atomik');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('5. apk-scenario.js: #m-sheet-scenario 4 mode (tanpa stop), tanpa "Harga awal", numpad, siklus 2 hari & active rules delete', async () => {
  const it2d = {
    id: 551,
    name: 'Obat Harian',
    price: 25000,
    n: 2,
    unit: 'hari',
    start: '2026-12-10',
    end: '',
    cnt: 0,
    cat: 'Kesehatan',
    ch: [{ from: '2026-12-20', to: '', price: 30000, n: null, unit: null, cut: false }],
  };
  const t = await freshApkBoot({ items: [it2d] });
  const { w, $, click, errs } = t;
  try {
    w.openMobScenarioSheet(it2d, '2026-12-18');
    const sh = $('m-sheet-scenario');
    assert.ok(sh && sh.classList.contains('open'), '#m-sheet-scenario terbuka');
    const modeBtns = Array.from(sh.querySelectorAll('#m-scen-tabs [data-mscen]')).map((b) => b.getAttribute('data-mscen'));
    assert.deepEqual(modeBtns, ['change_price', 'temp_price', 'cycle', 'shift'], 'tepat 4 mode tanpa stop');
    assert.equal(sh.querySelector('[data-mscen="stop"]'), null, 'mode stop telah dihapus');
    assert.equal(/Harga awal/i.test(sh.textContent), false, 'teks "Harga awal" tidak tampil');

    const priceInp = $('m-sc-price');
    assert.ok(priceInp && priceInp.readOnly === true && priceInp.getAttribute('inputmode') === 'none', '#m-sc-price terikat numpad');

    const tempBtn = sh.querySelector('#m-scen-tabs [data-mscen="temp_price"]');
    assert.equal(tempBtn.disabled, false, 'siklus 2 hari mengaktifkan mode temp_price');

    // Shift calendar locked to S.year
    click(sh.querySelector('#m-scen-tabs [data-mscen="shift"]'));
    const calBtn = $('m-sc-shift-cal-btn');
    assert.ok(calBtn, 'tombol kalender shift #m-sc-shift-cal-btn tersedia');
    click(calBtn);
    const cal = $('m-apk-wheel-cal');
    assert.ok(cal && cal.classList.contains('open'), 'kalender shift membuka #m-apk-wheel-cal');
    const yrs = Array.from(cal.querySelectorAll('[data-awc-year]')).map((e) => e.getAttribute('data-awc-year'));
    assert.ok(yrs.every((y) => y === '2026'), 'kalender shift terkunci ke S.year=2026');
    click(cal.querySelector('[data-awc-act="close"], .m-awc-backdrop') || cal);

    // Active rules section + delete
    const ar = $('m-scen-active-rules');
    assert.ok(ar && ar.querySelectorAll('[data-del-rule]').length === 1, '#m-scen-active-rules menampilkan 1 aturan aktif');
    click(ar.querySelector('[data-del-rule]'));
    assert.equal(w.S.items[0].ch.length, 0, 'hapus aturan menghapus entri dari it.ch[]');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
