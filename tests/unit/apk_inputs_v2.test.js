/**
 * Uji Unit & Integrasi JSDOM Fase 5 — Overlay Input Pintar APK (#mobile-app-shell).
 * Diselaraskan 1:1 dengan verbatim Direct Lift proto (`js/ui/v2-runtime.js`).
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

test('1. apk-inputs.js: #m-apk-numpad, rkMountApkInlineKeypad, SVG backspace transfer, & #m-apk-wheel-cal terkunci ke S.year', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_a', bankId: 'bca', tierId: 'bca-platinum-gpn', alias: 'Utama', last4: '4820', bal: 500000, active: true },
      { id: 'c_b', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet', last4: '', bal: 100000, active: true },
    ],
  });
  const { w, $, click, errs } = t;
  try {
    assert.ok(w.rkApkNumpad && typeof w.rkApkNumpad.bindInput === 'function', 'window.rkApkNumpad harus tersedia');
    assert.equal(typeof w.rkMountApkInlineKeypad, 'function', 'window.rkMountApkInlineKeypad harus tersedia');
    assert.equal(typeof w.rkOpenApkWheelCal, 'function', 'window.rkOpenApkWheelCal harus tersedia');

    // Bind input & open floating numpad via openFor()
    const inp = w.document.createElement('input');
    inp.id = 'test-np-inp';
    inp.type = 'text';
    $('mobile-app-shell').appendChild(inp);
    w.rkApkNumpad.bindInput(inp, { title: 'Test Nominal', min: 0 });
    assert.equal(inp.readOnly, true, 'input terikat numpad diset readOnly');
    assert.equal(inp.getAttribute('inputmode'), 'none', 'input terikat numpad mematikan keyboard native');

    w.rkApkNumpad.openFor(inp);
    const np = $('m-apk-numpad');
    assert.ok(np && np.classList.contains('is-open'), '#m-apk-numpad.is-open terbuka');
    click(np.querySelector('[data-np-key="1"]'));
    click(np.querySelector('[data-np-key="000"]'));
    click(np.querySelector('#m-np-done'));
    assert.equal(inp.value, '1.000', 'numpad memformat 1.000 dan commit ke input');
    assert.equal(np.classList.contains('is-open'), false, 'numpad tertutup setelah Done');
    inp.remove();

    // Inline keypad rkMountApkInlineKeypad (verbatim) menghapus digit dengan [data-ikp="back"]
    const kpHost = w.document.createElement('div');
    $('mobile-app-shell').appendChild(kpHost);
    let kpVal = '12';
    w.rkMountApkInlineKeypad(kpHost, {
      getDigits: () => kpVal,
      applyDigits: (v) => { kpVal = v; },
    });
    const backBtn = kpHost.querySelector('[data-ikp="back"]');
    assert.ok(backBtn, 'tombol backspace tersedia di inline keypad');
    click(backBtn);
    assert.equal(kpVal, '1', 'tombol [data-ikp="back"] menghapus satu digit');
    kpHost.remove();

    // Verifikasi tombol backspace ikon SVG asli pada #m-trf-kp
    w.rkOpenApkTransfer();
    const trfBack = w.document.querySelector('#m-trf-kp [data-trf-k="back"]');
    assert.ok(trfBack && trfBack.querySelector('svg'), 'tombol backspace #m-trf-kp memakai ikon SVG');
    w.rkCloseApkTransfer();

    // Wheel calendar locked strictly to S.year (2026) via lockedYear -> minDate/maxDate
    let pickedIso = '';
    w.rkOpenApkWheelCal({
      value: '2026-12-19',
      lockedYear: 2026,
      onConfirm: (iso) => { pickedIso = iso; },
    });
    const cal = $('m-apk-wheel-cal');
    assert.ok(cal && cal.classList.contains('open'), '#m-apk-wheel-cal.open terbuka');
    assert.equal(cal.querySelector('.m-awc-head-row'), null, '#m-apk-wheel-cal tidak memiliki .m-awc-head-row tambahan');
    const yrItems = Array.from(cal.querySelectorAll('#m-awc-col-year .m-awc-item[data-val]'));
    assert.ok(yrItems.length >= 1, 'opsi tahun tersedia di #m-awc-col-year');
    const enabledYrs = yrItems.filter((el) => !el.classList.contains('is-oob')).map((el) => el.getAttribute('data-val'));
    assert.deepEqual(enabledYrs, ['2026'], 'hanya tahun 2026 yang aktif/tidak out-of-bounds: ' + enabledYrs.join(','));
    const day15 = cal.querySelector('[data-awc-iso="2026-12-15"]');
    assert.ok(day15, 'sel tanggal 2026-12-15 tersedia');
    click(day15);
    click(cal.querySelector('#m-awc-confirm'));
    assert.equal(pickedIso, '2026-12-15', 'konfirmasi kalender mengembalikan 2026-12-15');
    assert.equal(cal.classList.contains('open'), false, 'kalender tertutup setelah konfirmasi');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('2. apk-catat.js: #m-fs-catat 1-layar, shake validation, Auto Brand Logo, multi-item & Scan Struk 2-input', async () => {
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

    // Layout baru: dropdown jenis pill, 2 baris kartu, baris split note + tanggal terpisah
    const typeDd = fs.querySelector('#m-fsc-type-dd');
    assert.ok(typeDd, 'dropdown pill #m-fsc-type-dd tersedia');
    assert.match(typeDd.textContent, /Keluar/i, 'default dropdown Keluar');
    assert.ok(fs.querySelector('#m-kas-card-open') && fs.querySelector('#m-kas-cat-open'), '2 baris kartu Sumber Dana & Kategori tersedia');
    assert.ok(fs.querySelector('.m-fsc-split-row #m-kas-note-wrap') && fs.querySelector('.m-fsc-split-row .m-fsc-date-box'), 'baris split Note & Tanggal terpisah tersedia');
    assert.match($('m-kas-date-lbl').textContent.trim(), /^\d{1,2}\s+[A-Za-z]{3}\s+\d{2}$/, 'label tanggal ringkas 2 digit tahun (mis. 28 Des 27)');
    w.mobSetDateVal('m-kas-date', '2027-12-28');
    assert.equal($('m-kas-date-lbl').textContent.trim(), '28 Des 27', 'mobSetDateVal m-kas-date -> 28 Des 27');
    w.mobSetDateVal('m-item-start', '2027-12-28');
    if ($('m-item-start-lbl')) assert.equal($('m-item-start-lbl').textContent.trim(), '28 Des 27', 'mobSetDateVal m-item-start -> 28 Des 27');

    // Ganti mode ke Utang/Piutang lalu kembali ke Keluar via #m-sheet-catat-type
    click(typeDd);
    const typeSheet = $('m-sheet-catat-type');
    assert.ok(typeSheet && typeSheet.classList.contains('open'), '#m-sheet-catat-type terbuka');
    click(typeSheet.querySelector('[data-pick-type="debt"]'));
    assert.equal(fs.querySelector('#m-fsc-btn-scan').hidden, true, 'Scan Struk tersembunyi di mode Utang/Piutang');
    assert.equal(fs.querySelector('#m-kas-cat-open').hidden, true, 'Baris Kategori tersembunyi di mode Utang/Piutang');
    assert.equal(fs.querySelector('#m-kas-kind-open').hidden, false, 'Baris Jenis Utang/Piutang tampil di mode Utang/Piutang');
    assert.equal($('m-kas-kind-val').textContent.trim(), 'Saya berhutang ke orang lain', 'Label awal Jenis Utang/Piutang identik dengan Desktop');
    click(fs.querySelector('#m-kas-kind-open'));
    const kindBtns = Array.from(fs.querySelectorAll('[data-entry-panel="kind"] button'));
    assert.deepEqual(
      kindBtns.map((b) => b.textContent.trim()),
      [
        'Saya berhutang ke orang lain',
        'Orang lain berhutang ke saya',
        'Saya membayar hutang ke orang lain',
        'Orang lain membayar hutang ke saya',
      ],
      'Keempat label opsi Jenis Utang/Piutang identik dan berurutan dengan BR_DEBT_KIND_OPTS'
    );
    click(fs.querySelector('[data-entry-kind="bayar-utang"]'));
    assert.equal($('m-kas-kind-val').textContent.trim(), 'Saya membayar hutang ke orang lain', 'Memilih bayar-utang memperbarui label');
    click(fs.querySelector('#m-kas-kind-open'));
    click(fs.querySelector('[data-entry-kind="utang"]'));
    click(typeDd);
    click($('m-sheet-catat-type').querySelector('[data-pick-type="-"]'));
    assert.equal(fs.querySelector('#m-fsc-btn-scan').hidden, false, 'Scan Struk tampil kembali di mode Keluar');

    const needBtn = fs.querySelector('#m-fsc-need-amt');
    const submitBtn = fs.querySelector('#m-fsc-submit');
    assert.ok(needBtn && submitBtn, 'tombol #m-fsc-need-amt dan #m-fsc-submit tersedia');
    assert.match(needBtn.textContent, /masukkan nominal/i, 'CTA awal meminta masukkan nominal');

    // Pastikan tidak ada kotak "Jadwalkan saja" & #m-kas-note benar-benar opsional
    assert.equal($('m-kas-sched-wrap'), null, '#m-kas-sched-wrap sudah dihapus');
    assert.equal($('m-kas-sched-only'), null, '#m-kas-sched-only sudah dihapus');
    const noteEl = $('m-kas-note');
    assert.equal(noteEl.hasAttribute('required'), false, '#m-kas-note tidak boleh memiliki atribut required');
    const noteWrap = $('m-kas-note-wrap');
    assert.equal(noteWrap.classList.contains('has-val'), false, 'saat kosong #m-kas-note-wrap tidak punya kelas has-val');
    noteEl.value = 'Kopi susu';
    fire(noteEl, 'input');
    assert.equal(noteWrap.classList.contains('has-val'), true, 'saat berisi teks #m-kas-note-wrap punya kelas has-val');
    assert.match($('m-fsc-note-cnt').textContent, /9\/40/, 'counter #m-fsc-note-cnt tampil 9/40');
    noteEl.value = '';
    fire(noteEl, 'input');
    assert.equal(noteWrap.classList.contains('has-val'), false, 'saat dikosongkan kembali has-val terhapus');

    // Ketik nominal 500.000 (melebihi saldo kartu 100.000) -> validasi shake saat submit
    click(fs.querySelector('[data-ikp="5"]'));
    click(fs.querySelector('[data-ikp="0"]'));
    click(fs.querySelector('[data-ikp="0"]'));
    click(fs.querySelector('[data-ikp="aux"]'));
    noteEl.value = '';
    fire(noteEl, 'input');
    click(submitBtn);
    assert.equal(w.kasLinked().tx.length, 0, 'tidak menyimpan transaksi saat saldo kurang');
    assert.ok(fs.querySelector('.is-fsc-shaking, .is-fsc-invalid'), 'muncul feedback shake saat saldo kurang');

    // Nominal 50.000 dengan kartu c_bca terpilih & #m-kas-note KOSONG -> tersimpan mulus tanpa shake
    click(fs.querySelector('[data-ikp="back"]'));
    click(fs.querySelector('[data-ikp="back"]'));
    click(fs.querySelector('[data-ikp="back"]'));
    click(fs.querySelector('[data-ikp="back"]'));
    click(fs.querySelector('[data-ikp="aux"]'));
    const cardOpenBtn = fs.querySelector('[data-entry-open="card"]');
    if (cardOpenBtn) {
      click(cardOpenBtn);
      const pickCard = fs.querySelector('#m-kas-source-card input[type="radio"][value="c_bca"]');
      if (pickCard) { pickCard.checked = true; fire(pickCard, 'change'); }
    }
    noteEl.value = '';
    fire(noteEl, 'input');
    click(submitBtn);
    assert.equal(fs.querySelector('.is-fsc-shaking, .is-fsc-invalid'), null, 'tidak ada shake error saat note kosong');
    const emptyNoteTx = w.kasLinked().tx[0];
    assert.ok(emptyNoteTx, 'transaksi dengan note kosong tetap tersimpan');
    assert.equal(emptyNoteTx.note, '', 'note kosong tersimpan sebagai string kosong');
    assert.equal(emptyNoteTx.amt, 50000, 'nominal tersimpan 50000');
    assert.equal(emptyNoteTx.realized, true, 'transaksi UI langsung realized:true');
    assert.equal(w.cardCurrentBal(w.S.cards.find((c) => c.id === 'c_bca'), w.S.year, w.kasLinked()), 50000, 'saldo kartu langsung berkurang 50.000');

    // Buka ulang -> Auto Brand Logo: Netflix.com -> strip tanpa Offline/Online & simpan 25.000
    await new Promise((r) => setTimeout(r, 40));
    w.rkOpenApkKasForm();
    const noteEl2 = $('m-kas-note');
    noteEl2.value = 'Netflix.com';
    fire(noteEl2, 'input');
    const strip = $('m-kas-brand-strip');
    assert.ok(strip && strip.innerHTML.trim().length > 0, '#m-kas-brand-strip tampil saat mengetik Netflix.com');
    assert.equal(/\b(Offline|Online)\b/i.test(strip.textContent), false, 'strip brand tanpa label Offline/Online');
    assert.equal(/Pakai Kategori/i.test(strip.textContent), false, 'tanpa tombol Pakai Kategori');

    click(fs.querySelector('[data-ikp="2"]'));
    click(fs.querySelector('[data-ikp="5"]'));
    click(fs.querySelector('[data-ikp="aux"]'));
    const cardOpenBtn2 = fs.querySelector('[data-entry-open="card"]');
    if (cardOpenBtn2) {
      click(cardOpenBtn2);
      const pickCard2 = fs.querySelector('#m-kas-source-card input[type="radio"][value="c_bca"]');
      if (pickCard2) { pickCard2.checked = true; fire(pickCard2, 'change'); }
    }
    click(fs.querySelector('#m-fsc-submit'));
    const savedTx = w.kasLinked().tx[1];
    assert.ok(savedTx, 'transaksi Netflix valid tersimpan (amt=' + $('m-kas-amt').value + ')');
    assert.match(savedTx.note, /^netflix$/i, 'domain .com di-strip dari tx.note: ' + savedTx.note);
    assert.equal(savedTx.brandOnlineDomain, 'netflix.com', 'domain disimpan di tx.brandOnlineDomain');
    assert.equal(savedTx.amt, 25000, 'nominal tersimpan 25000');

    // Buka ulang & uji Tambah Cepat multi-item + silenceMs === 10000
    w.rkOpenApkKasForm();
    const voiceBtn = fs.querySelector('#m-fsc-btn-voice');
    assert.ok(voiceBtn && /Tambah Cepat/i.test(voiceBtn.textContent), 'tombol shortcut berlabel Tambah Cepat');
    click(voiceBtn);
    const vSheet = $('m-sheet-catat-voice');
    assert.ok(vSheet && vSheet.classList.contains('open'), '#m-sheet-catat-voice terbuka');
    assert.equal(w.RK_APK_VOICE_CFG && w.RK_APK_VOICE_CFG.silenceMs, 10000, 'jeda silence input suara = 10000ms');
    assert.equal(vSheet.querySelector('#m-scv-microhint'), null, 'Revisi #1: teks keterangan panjang #m-scv-microhint dihapus');
    assert.equal(/Mendukung input suara|otomatis baca jenis/i.test(vSheet.textContent), false, 'Revisi #1: tidak ada teks penjelasan panjang di #m-sheet-catat-voice');
    const vTa = vSheet.querySelector('#m-scv-input');
    vTa.value = 'kopi 50k, susu 100k';
    fire(vTa, 'input');
    const vRows = vSheet.querySelectorAll('.m-qp-multi-card');
    assert.equal(vRows.length, 2, 'multi-item "kopi 50k, susu 100k" terurai menjadi 2 baris pratinjau');
    click(vSheet.querySelector('#m-scv-close'));

    // Uji Scan Struk: 2 input file terpisah (kamera capture="environment" vs galeri tanpa capture) & timeoutMs
    click(fs.querySelector('#m-fsc-btn-scan'));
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

test('3. apk-bill-form.js: #m-fs-bill-form tanpa "Nominal Tagihan", shake, Auto Brand Logo & multi-item', async () => {
  const t = await freshApkBoot();
  const { w, $, click, fire, errs } = t;
  try {
    w.rkOpenApkBillForm();
    const fs = $('m-fs-bill-form');
    assert.ok(fs && fs.classList.contains('is-open'), '#m-fs-bill-form.is-open terbuka');
    assert.equal(fs.textContent.includes('Nominal Tagihan'), false, 'label terlihat "Nominal Tagihan" dihapus dari hero');
    assert.equal(fs.textContent.includes('Pakai Kategori'), false, 'tanpa tombol Pakai Kategori');
    assert.ok(fs.querySelector('#m-bf-cat-all') && fs.querySelector('#m-bf-cyc-row'), '2 baris kartu Kategori & Siklus Tagihan tersedia');
    assert.ok(fs.querySelector('.m-bf-split-row #m-bf-name-row') && fs.querySelector('.m-bf-split-row #m-bf-date-row'), 'baris split Nama & Tanggal terpisah tersedia');
    assert.ok(fs.querySelector('.m-bf-cta-row #m-item-save-btn') && fs.querySelector('.m-bf-cta-row #m-bf-btn-quick'), 'CTA row berisi Simpan Tagihan + icon Tambah Cepat');

    let kesBtn = Array.from(fs.querySelectorAll('.m-bf-cat-tile')).find((b) => /Kesehatan/.test(b.textContent));
    if (!kesBtn) {
      const allBtn = fs.querySelector('#m-bf-cat-all');
      assert.ok(allBtn, 'tombol #m-bf-cat-all tersedia');
      click(allBtn);
      const catsSheet = $('m-sheet-bf-cats');
      assert.ok(catsSheet && catsSheet.classList.contains('open'), '#m-sheet-bf-cats terbuka');
      kesBtn = Array.from(catsSheet.querySelectorAll('button')).find((b) => /Kesehatan/.test(b.textContent));
      assert.ok(kesBtn && kesBtn.textContent.trim() === 'Kesehatan', 'kategori Kesehatan utuh tanpa terpotong');
      const clsCats = catsSheet.querySelector('[data-mclose="m-sheet-bf-cats"], .m-bfs-close');
      if (clsCats) click(clsCats);
    } else {
      assert.equal(kesBtn.textContent.trim(), 'Kesehatan', 'tombol kategori Kesehatan utuh tanpa terpotong');
    }

    // Shake pada submit kosong
    const saveBtn = fs.querySelector('#m-item-save-btn');
    assert.ok(saveBtn, 'tombol #m-item-save-btn tersedia');
    click(saveBtn);
    assert.equal(w.S.items.length, 0, 'tidak menambah tagihan kosong');
    assert.ok(fs.querySelector('.is-bf-shaking, .is-bf-invalid'), 'muncul shake feedback saat validasi gagal');

    // Isi nominal 186000 & nama Netflix.com -> brand strip & simpan
    click(fs.querySelector('[data-ikp="1"]'));
    click(fs.querySelector('[data-ikp="8"]'));
    click(fs.querySelector('[data-ikp="6"]'));
    click(fs.querySelector('[data-ikp="aux"]'));
    const nm = $('m-item-name');
    nm.value = 'Netflix.com';
    fire(nm, 'input');
    const strip = $('m-bf-brand-strip');
    assert.ok(strip && strip.innerHTML.trim().length > 0, '#m-bf-brand-strip tampil untuk Netflix.com');
    click(saveBtn);
    const saved = w.S.items.find((x) => /^netflix$/i.test(x.name));
    assert.ok(saved, 'tagihan tersimpan dengan nama Netflix (domain ter-strip)');
    assert.equal(saved.brandOnlineDomain, 'netflix.com', 'brandOnlineDomain tersimpan');
    assert.equal(saved.price, 186000, 'harga tagihan = 186000');

    // Multi-item Tambah Cepat tagihan
    w.rkOpenApkBillForm();
    click(fs.querySelector('#m-bf-btn-quick'));
    const qSheet = $('m-sheet-bf-quick');
    assert.ok(qSheet && qSheet.classList.contains('open'), '#m-sheet-bf-quick terbuka');
    const qTa = qSheet.querySelector('#m-qp-input');
    assert.ok(qTa, '#m-qp-input tersedia di #m-sheet-bf-quick');
    assert.equal(qSheet.querySelector('#m-bf-qp-microhint'), null, 'Revisi #1: teks keterangan panjang #m-bf-qp-microhint dihapus');
    assert.match(qTa.getAttribute('placeholder') || '', /Netflix 186rb tiap bulan,\s*WiFi 375rb tgl 10/i, 'Revisi #2: placeholder khusus format Tambah Tagihan');
    qTa.value = 'Netflix 186k tiap tgl 5, Listrik PLN 450k tiap tgl 20';
    fire(qTa, 'input');
    const qRows = qSheet.querySelectorAll('.m-qp-multi-card');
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

    // Pastikan kartu sumber = c_mandiri (saldo 500.000); jika default c_cash (100.000), tukar lewat #m-trf-swap
    const swapBtn = fs.querySelector('#m-trf-swap');
    if (swapBtn && /Dompet Tunai/i.test(fs.querySelector('.m-trf-pair')?.textContent?.split('Ke Kartu')[0] || '')) {
      click(swapBtn);
    }

    // Nominal 600.000 > saldo 500.000 -> clamp / peringatan saldo tidak cukup + animasi shake
    click(fs.querySelector('[data-trf-k="6"]'));
    click(fs.querySelector('[data-trf-k="0"]'));
    click(fs.querySelector('[data-trf-k="0"]'));
    click(fs.querySelector('[data-trf-k="aux"]'));
    assert.match(fs.textContent, /Saldo tidak cukup/i, 'muncul peringatan saldo tidak cukup saat mengetik > saldo kartu');
    assert.ok(fs.querySelector('.is-shaking') || /600/.test(fs.textContent), 'animasi shake / clamp saldo aktif');

    // Nominal 200.000 -> atomik ke Dompet Tunai + bebas double-count + rollback
    for (let i = 0; i < 6; i++) click(fs.querySelector('[data-trf-k="back"]'));
    click(fs.querySelector('[data-trf-k="2"]'));
    click(fs.querySelector('[data-trf-k="0"]'));
    click(fs.querySelector('[data-trf-k="0"]'));
    click(fs.querySelector('[data-trf-k="aux"]'));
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

test('5. apk-scenario.js: #m-sheet-scenario 4 mode (tanpa stop), tanpa "Harga awal", siklus 2 hari, shift 2026 & active rules delete', async () => {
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
    assert.ok(priceInp && priceInp.readOnly === false && priceInp.getAttribute('inputmode') === 'numeric', '#m-sc-price input numerik native');

    const tempBtn = sh.querySelector('#m-scen-tabs [data-mscen="temp_price"]');
    assert.equal(tempBtn.disabled, false, 'siklus 2 hari mengaktifkan mode temp_price');

    // Mode shift memakai #m-sc-shift-orig & #m-sc-month terkunci tahun aktif 2026
    click(sh.querySelector('#m-scen-tabs [data-mscen="shift"]'));
    const origSel = $('m-sc-shift-orig');
    const monSel = $('m-sc-month');
    assert.ok(origSel && monSel, '#m-sc-shift-orig dan #m-sc-month tersedia');
    const origVals = Array.from(origSel.options).map((o) => o.value);
    assert.ok(origVals.length > 0 && origVals.every((v) => v.startsWith('2026-')), 'opsi tanggal asal shift terkunci tahun 2026');

    // Active rules section (#m-scen-active-rules) must be absent across all 4 modes in APK
    ['change_price', 'temp_price', 'cycle', 'shift'].forEach((k) => {
      const btn = sh.querySelector('#m-scen-tabs [data-mscen="' + k + '"]');
      if (btn && !btn.disabled) click(btn);
      assert.equal($('m-scen-active-rules'), null, '#m-scen-active-rules tidak tampil di mode ' + k);
      assert.equal(/Aturan Aktif/i.test(sh.textContent), false, 'teks "Aturan Aktif" tidak tampil di mode ' + k);
    });
    assert.ok($('m-scen-preview'), 'pratinjau #m-scen-preview tetap tersedia');
    assert.equal(w.S.items[0].ch.length, 1, 'data it.ch[] tetap utuh');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('6. Tombol Back Android (window.rkHandleAndroidBack) menutup overlay v2 satu lapis demi satu lapis tanpa keluar app', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_b1', bankId: 'bca', tierId: 'bca-platinum-gpn', alias: 'Utama', last4: '4820', bal: 500000, active: true },
    ],
  });
  const { w, $, click, errs } = t;
  try {
    let exitCalls = 0;
    let backCb = null;
    w.Capacitor = {
      isNativePlatform: () => true,
      Plugins: {
        App: {
          exitApp: () => { exitCalls++; },
          addListener: (evt, cb) => {
            if (evt === 'backButton') backCb = cb;
            return Promise.resolve({ remove: () => {} });
          },
        },
        NfcEmoney: {
          isSupported: () => Promise.resolve({ supported: true }),
          isEnabled: () => Promise.resolve({ enabled: true }),
          openNfcSettings: () => Promise.resolve(),
          startScan: () => Promise.resolve(),
          stopScan: () => Promise.resolve(),
          addListener: () => Promise.resolve({ remove: () => {} }),
        },
      },
    };
    w._rkCapBackBound = false;
    w.rkInitCapacitorBackButton();
    assert.equal(typeof backCb, 'function', 'listener Capacitor backButton terdaftar');

    // 1. #m-fs-periode (Tambah Kartu)
    w.openMobPeriodeSheet();
    const fsp = $('m-fs-periode');
    assert.ok(fsp && fsp.classList.contains('is-open'), '#m-fs-periode terbuka');
    let guard = 0;
    while (fsp.classList.contains('is-open') && guard < 4) {
      guard++;
      const res = w.rkHandleAndroidBack();
      assert.notEqual(res, 'toast-exit', 'Back di #m-fs-periode tidak boleh memicu toast keluar');
    }
    assert.equal(fsp.classList.contains('is-open'), false, '#m-fs-periode tertutup lewat Back Android');

    // 2. #m-fs-catat + #m-sheet-catat-type (2 lapis)
    w.rkOpenApkKasForm();
    const fsc = $('m-fs-catat');
    assert.ok(fsc && fsc.classList.contains('is-open'), '#m-fs-catat terbuka');
    click(fsc.querySelector('#m-fsc-type-dd'));
    const tSh = $('m-sheet-catat-type');
    assert.ok(tSh && tSh.classList.contains('open'), '#m-sheet-catat-type terbuka');
    const rCatSub = w.rkHandleAndroidBack();
    assert.notEqual(rCatSub, 'toast-exit');
    assert.equal(tSh.classList.contains('open'), false, 'Back ke-1 menutup #m-sheet-catat-type');
    assert.equal(fsc.classList.contains('is-open'), true, '#m-fs-catat tetap terbuka setelah Back ke-1');
    backCb();
    assert.equal(fsc.classList.contains('is-open'), false, 'Back ke-2 via Capacitor backButton menutup #m-fs-catat');

    // 3. #m-fs-bill-form + #m-sheet-bf-quick (2 lapis)
    w.rkOpenApkBillForm();
    const fsb = $('m-fs-bill-form');
    assert.ok(fsb && fsb.classList.contains('is-open'), '#m-fs-bill-form terbuka');
    click(fsb.querySelector('#m-bf-btn-quick'));
    const bfQ = $('m-sheet-bf-quick');
    assert.ok(bfQ && bfQ.classList.contains('open'), '#m-sheet-bf-quick terbuka');
    w.rkHandleAndroidBack();
    assert.equal(bfQ.classList.contains('open'), false, 'Back ke-1 menutup #m-sheet-bf-quick');
    assert.equal(fsb.classList.contains('is-open'), true, '#m-fs-bill-form tetap terbuka setelah Back ke-1');
    w.rkHandleAndroidBack();
    assert.equal(fsb.classList.contains('is-open'), false, 'Back ke-2 menutup #m-fs-bill-form');

    // 4. #m-sheet-nfc-emoney
    w.rkApkNfc.openSheet();
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(w.rkApkNfc.isOpen(), true, 'Sheet NFC terbuka');
    const rNfc = w.rkHandleAndroidBack();
    assert.notEqual(rNfc, 'toast-exit');
    assert.equal(w.rkApkNfc.isOpen(), false, 'Back menutup #m-sheet-nfc-emoney');

    // 5. #m-rk-fab.is-open
    w.rkApkFab.open();
    assert.equal(w.rkApkFab.isOpen(), true, 'FAB terbuka');
    const rFab = w.rkHandleAndroidBack();
    assert.notEqual(rFab, 'toast-exit');
    assert.equal($('m-rk-fab').classList.contains('is-open'), false, 'Back menutup #m-rk-fab');

    assert.equal(exitCalls, 0, 'exitApp() tidak pernah dipanggil selama menutup overlay');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
