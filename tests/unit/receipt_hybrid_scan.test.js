/**
 * Uji TDD Scan Struk Hybrid:
 * 1. Rekonsiliasi murni rkBuildReceiptSavedTransactions (1 item, >=2 item batchGroupId, ongkir, diskon, selisih Rp 0).
 * 2. Endpoint Worker POST/OPTIONS /api/scan-receipt (CORS, validasi 400, fallback 503, mock sukses 200).
 * 3. UI 4-tahap #m-sheet-catat-scan (0 teks model scan, ambigu 5 BCA, saldo kurang reject, simpan grup + Rincian Grup + Undo).
 * 4. NFC modal scroll lock (.is-modal-open) & cleanup hook drag-to-dismiss.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { boot } = require('../schedule/ui.js');
const smartInput = require('../../js/core/smart-input.js');

const ROOT = path.join(__dirname, '..', '..');

const BCA_5_CARDS = [
  { id: 'dompet-utama', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet Utama', last4: '', bal: 500000, active: true },
  { id: 'bca-jajan', bankId: 'bca', bank: 'BCA', tierId: 'bca-platinum-gpn', tierName: 'Platinum', alias: 'BCA Jajan', last4: '1120', bal: 500000, active: true },
  { id: 'bca-gaji', bankId: 'bca', bank: 'BCA', tierId: 'bca-gold-gpn', tierName: 'Gold', alias: 'BCA Gaji', last4: '4820', bal: 5000000, active: true },
  { id: 'bca-tabungan', bankId: 'bca', bank: 'BCA', tierId: 'bca-platinum-mastercard', tierName: 'Platinum', alias: 'BCA Tabungan', last4: '9104', bal: 10000000, active: true },
  { id: 'bca-xpresi', bankId: 'bca', bank: 'BCA', tierId: 'bca-xpresi', tierName: 'Xpresi', alias: 'BCA Xpresi', last4: '3301', bal: 300000, active: true },
  { id: 'bca-bisnis', bankId: 'bca', bank: 'BCA', tierId: 'bca-bisnis', tierName: 'Bisnis', alias: 'BCA Bisnis', last4: '7782', bal: 2000000, active: true },
];

async function freshApkBoot() {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = '2026-12-28';
  Object.keys(w.ALL.data).forEach((k) => { if (+k !== 2026) w.ALL.data[k].items = []; });
  w.switchYear(2026);
  w.S.startMonth = 11;
  w.S.smManual = true;
  w.S.items = [];
  w.S.paid = {};
  w.S.skip = {};
  w.S.real = {};
  w.S.cards = JSON.parse(JSON.stringify(BCA_5_CARDS));
  w.S.saldo = 0;
  const P = w.kasLinked();
  if (P) P.tx = [];
  w.save();
  w.setShellMode('mobile-app');
  w.renderAll();
  return t;
}

test('1. rkBuildReceiptSavedTransactions: 1 item tunggal, >=2 item grup batchGroupId, ongkir & diskon (selisih Rp 0)', () => {
  assert.equal(typeof smartInput.rkBuildReceiptSavedTransactions, 'function');

  // 1 item -> tunggal tanpa batchGroupId
  const single = smartInput.rkBuildReceiptSavedTransactions({
    merchant: 'Balai Ku Laundry',
    total: 48000,
    dir: '-',
    cat: 'Lainnya',
    date: '2026-12-28',
    items: [{ name: 'Cuci Kering 6kg', qty: '6 x 8.000', amt: 48000 }],
  }, { cardId: 'bca-jajan', nowTs: 1700000000000 });
  assert.equal(single.length, 1);
  assert.equal(single[0].batchGroupId, undefined);
  assert.equal(single[0].amt, 48000);
  assert.equal(single[0].note, 'Balai Ku Laundry');
  assert.equal(single[0].cardId, 'bca-jajan');

  // >=2 item jumlah tepat sama
  const exact = smartInput.rkBuildReceiptSavedTransactions({
    merchant: 'Alfamart Dago',
    total: 37500,
    dir: '-',
    cat: 'Belanja',
    date: '2026-12-28',
    items: [
      { name: 'Air Mineral 600ml', qty: '2 x 3.500', amt: 7000 },
      { name: 'Roti Tawar Kupas', qty: '1 x 18.500', amt: 18500 },
      { name: 'Susu UHT 1L', qty: '1 x 12.000', amt: 12000 },
    ],
  }, { cardId: 'dompet-utama', nowTs: 1700000000100 });
  assert.equal(exact.length, 3);
  assert.ok(exact[0].batchGroupId && exact.every((x) => x.batchGroupId === exact[0].batchGroupId));
  assert.equal(exact.reduce((s, x) => s + x.amt, 0), 37500);

  // >=2 item selisih positif (ongkir/pajak belum masuk items) -> tambah Biaya Lain / Ongkir
  const withFee = smartInput.rkBuildReceiptSavedTransactions({
    merchant: "Se'Indonesia",
    total: 51551,
    dir: '-',
    cat: 'Makanan',
    date: '2026-12-28',
    items: [
      { name: 'Reguler Sei Ayam', qty: '3 x 10.900', amt: 32700 },
      { name: 'Sambal Matah Extra', qty: '1 x 6.000', amt: 6000 },
    ],
  }, { cardId: 'dompet-utama', nowTs: 1700000000200 });
  assert.equal(withFee.length, 3);
  assert.equal(withFee[2].note, 'Biaya Lain / Ongkir');
  assert.equal(withFee[2].amt, 12851);
  assert.equal(withFee.reduce((s, x) => s + x.amt, 0), 51551);

  // >=2 item selisih negatif (diskon/voucher) -> proporsional bulat, semua >= 1, total Rp 0 drift
  const withDisc = smartInput.rkBuildReceiptSavedTransactions({
    merchant: 'Kopi Kenangan',
    total: 35001,
    dir: '-',
    cat: 'Makanan',
    date: '2026-12-28',
    items: [
      { name: 'Kopi Susu', qty: '1x', amt: 25000 },
      { name: 'Roti Coklat', qty: '1x', amt: 25000 },
    ],
  }, { cardId: 'bca-jajan', nowTs: 1700000000300 });
  assert.equal(withDisc.length, 2);
  assert.ok(withDisc.every((x) => x.amt >= 1 && Number.isInteger(x.amt)));
  assert.equal(withDisc.reduce((s, x) => s + x.amt, 0), 35001);
});

test('2. Worker /api/scan-receipt: CORS OPTIONS, validasi 400, fallback 503 tanpa key, mock sukses 200', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'bot', 'worker.mjs')).href);
  const worker = mod.default;

  // OPTIONS CORS
  const optRes = await worker.fetch(new Request('https://worker.example/api/scan-receipt', { method: 'OPTIONS' }), {});
  assert.equal(optRes.status, 204);
  assert.ok(optRes.headers.get('access-control-allow-origin'));

  // Missing GEMINI_API_KEY -> 503 fallback: true
  const noKeyRes = await worker.fetch(new Request('https://worker.example/api/scan-receipt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ imageBase64: 'AAAA', mimeType: 'image/jpeg', activeYear: 2026 }),
  }), {});
  assert.equal(noKeyRes.status, 503);
  const noKeyJson = await noKeyRes.json();
  assert.equal(noKeyJson.ok, false);
  assert.equal(noKeyJson.fallback, true);

  // Bad MIME -> 400
  const badMimeRes = await worker.fetch(new Request('https://worker.example/api/scan-receipt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ imageBase64: 'AAAA', mimeType: 'image/gif', activeYear: 2026 }),
  }), { GEMINI_API_KEY: 'test-key' });
  assert.equal(badMimeRes.status, 400);

  // Oversized base64 -> 400
  const bigRes = await worker.fetch(new Request('https://worker.example/api/scan-receipt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ imageBase64: 'A'.repeat(2800005), mimeType: 'image/jpeg', activeYear: 2026 }),
  }), { GEMINI_API_KEY: 'test-key' });
  assert.equal(bigRes.status, 400);

  // Mock Gemini 200 success
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    async json() {
      return {
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                merchant: "Se'Indonesia",
                total: 51551.4,
                dir: 'invalid',
                date: '2026-12-28',
                category: 'Makanan',
                note: 'Order SF95',
                paymentHint: 'BCA',
                items: [
                  { name: 'Sei Ayam', qty: '3x', unitPrice: 10900, amt: 32700 },
                  { name: 'Sambal', qty: '1x', unitPrice: 6000, amt: 6000 },
                  { name: 'Ongkir', qty: 'Biaya', unitPrice: 12851, amt: 12851 },
                ],
              }),
            }],
          },
        }],
      };
    },
  });
  try {
    const okRes = await worker.fetch(new Request('https://worker.example/api/scan-receipt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ imageBase64: 'AAAA', mimeType: 'image/jpeg', activeYear: 2026 }),
    }), { GEMINI_API_KEY: 'test-key' });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.data.merchant, "Se'Indonesia");
    assert.equal(body.data.total, 51551);
    assert.equal(body.data.dir, '-');
    assert.equal(body.data.paymentHint, 'BCA');
    assert.equal(body.data.items.length, 3);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('3. UI Scan Struk 4-tahap: 0 label model, ambigu 5 BCA, saldo kurang reject, grup batchGroupId + Undo', async () => {
  const t = await freshApkBoot();
  const { w, $, click } = t;
  const doc = w.document;
  try {
    const P = w.kasLinked();
    const cashBefore = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'dompet-utama'), w.S.year, P);
    const jajanBefore = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, P);

    // Stage 1: pilih kamera vs galeri terpisah
    w.rkProtoApkKas.openCatatOverlay();
    click($('m-fsc-btn-scan'));
    const sSheet = $('m-sheet-catat-scan');
    assert.ok(sSheet && sSheet.classList.contains('open'));
    assert.equal($('m-scs-file-cam').getAttribute('capture'), 'environment');
    assert.equal($('m-scs-file-gal').hasAttribute('capture'), false);
    assert.doesNotMatch(sSheet.textContent, /Gemini|ML Kit|Tesseract|AI Vision|Google ML/i);

    // Stage 3: Ambigu 5 BCA
    assert.equal(typeof w.rkProtoApkKas.openScanConfirm, 'function');
    w.rkProtoApkKas.openScanConfirm({
      merchant: 'Balai Ku Laundry',
      total: 48000,
      dir: '-',
      cat: 'Lainnya',
      date: '2026-12-28',
      note: 'Transfer BCA',
      paymentHint: 'Transfer BCA',
      items: [{ name: 'Cuci Kering 6kg', qty: '6 x 8.000', amt: 48000 }],
    });
    assert.doesNotMatch(sSheet.textContent, /Gemini|ML Kit|Tesseract|AI Vision|Google ML/i);
    assert.match($('m-scs-card-btn').textContent, /Pilih BCA \(5\)/);
    assert.ok($('m-scs-card-btn').classList.contains('is-ambig'));

    click($('m-scs-card-btn'));
    const picker = $('m-sheet-scs-picker');
    assert.ok(picker && picker.classList.contains('open'));
    assert.equal(picker.querySelectorAll('[data-scs-pick-card]').length, 5);
    click(picker.querySelector('[data-scs-pick-card="bca-jajan"]'));
    assert.ok(!picker.classList.contains('open'));
    assert.match($('m-scs-card-btn').textContent, /BCA Jajan/);

    // Saldo kurang reject -> 0 mutasi
    w.rkProtoApkKas.openScanConfirm({
      merchant: 'Erastore Gadget',
      total: 2450000,
      dir: '-',
      cat: 'Belanja',
      date: '2026-12-28',
      note: 'Debit BCA Jajan',
      paymentHint: 'bca jajan',
      items: [{ name: 'Earbuds Pro', qty: '1x', amt: 2450000 }],
    });
    click($('m-scs-save'));
    assert.equal($('m-scs-err').hidden, false);
    assert.match($('m-scs-err').textContent, /Saldo BCA Jajan kurang/i);
    assert.equal(w.kasLinked().tx.length, 0);
    assert.equal(w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, w.kasLinked()), jajanBefore);

    // 3 item struk -> simpan grup batchGroupId -> Home tampil grup -> Rincian Grup -> Undo
    w.rkProtoApkKas.openScanConfirm({
      merchant: "Se'Indonesia",
      total: 51551,
      dir: '-',
      cat: 'Makanan',
      date: '2026-12-28',
      note: 'Order SF95',
      paymentHint: 'tunai',
      items: [
        { name: 'Reguler Sei Ayam', qty: '3 x 10.900', amt: 32700 },
        { name: 'Sambal Matah Extra', qty: '1 x 6.000', amt: 6000 },
        { name: 'Ongkir & Layanan', qty: 'Biaya', amt: 12851 },
      ],
    });
    assert.doesNotMatch(sSheet.textContent, /Gemini|ML Kit|Tesseract|AI Vision|Google ML/i);
    click($('m-scs-save'));
    assert.ok(!sSheet.classList.contains('open'));

    const PAfter = w.kasLinked();
    assert.equal(PAfter.tx.length, 3);
    const gid = PAfter.tx[0].batchGroupId;
    assert.ok(gid && PAfter.tx.every((x) => x.batchGroupId === gid));
    assert.equal(cashBefore - w.cardCurrentBal(w.S.cards.find((c) => c.id === 'dompet-utama'), w.S.year, PAfter), 51551);

    w.renderAll();
    const homeRow = doc.querySelector('#m-recent-tx [data-mcc-batch-gid="' + gid + '"]');
    assert.ok(homeRow, 'Home menampilkan baris grup untuk struk >=2 item');
    assert.match(homeRow.textContent, /Reguler Sei Ayam & 2 lainnya/i);
    click(homeRow);
    const bgSheet = $('m-sheet-batch-group');
    assert.ok(bgSheet && bgSheet.classList.contains('open'));
    assert.equal(bgSheet.querySelectorAll('.m-bg-sub-row').length, 3);
    w.rkCloseApkBatchGroup();

    const undoBtn = $('m-toast-box').querySelector('.m-toast-undo');
    assert.ok(undoBtn, 'Tombol Urungkan tersedia di toast');
    click(undoBtn);
    const PUndo = w.kasLinked();
    assert.equal(PUndo.tx.length, 0);
    assert.equal(w.cardCurrentBal(w.S.cards.find((c) => c.id === 'dompet-utama'), w.S.year, PUndo), cashBefore);
  } finally {
    w.close();
  }
});

test('4. NFC modal scroll lock (.is-modal-open) & cleanup hook drag-to-dismiss', async () => {
  const t = await freshApkBoot();
  const { w } = t;
  const doc = w.document;
  try {
    const ms = doc.querySelector('#mobile-app-shell .mob-shell');
    assert.ok(ms);
    assert.equal(ms.classList.contains('is-modal-open'), false);

    w.rkApkNfc.openSheet();
    await new Promise((r) => setTimeout(r, 30));
    assert.ok(doc.getElementById('m-sheet-nfc-emoney').classList.contains('open'));
    assert.ok(ms.classList.contains('is-modal-open'), '.mob-shell wajib punya .is-modal-open saat NFC terbuka');

    w.mobCloseSheet('m-sheet-nfc-emoney');
    assert.equal(doc.getElementById('m-sheet-nfc-emoney').classList.contains('open'), false);
    assert.equal(w.rkApkNfc.isOpen(), false);
    assert.equal(ms.classList.contains('is-modal-open'), false, '.is-modal-open wajib dicabut saat NFC ditutup');
  } finally {
    w.close();
  }
});

const OKE_MOTOR_TEXT = [
  'OKE MOTOR',
  'BENGKEL UMUM SEPEDA MOTOR',
  'Service & Spare Part',
  'Jl. Villa Mutiara 2 Ruko Ivory Mansion',
  'Blok R07-26 Cifest, Cikarang Selatan 17532',
  'Telp/Wa: 0856 9776 9836',
  'Tanggal: 28-12-26',
  'Merk/Type: Beat FI',
  'Servis Injektor 95.000',
  'Oli MPX 2 0,8 90.000',
  'Seal Kruk As 25.000',
  'Total Rp. 210.000',
  'Transfer Rekening BCA',
  'No. Rek: 3432451752',
].join('\n');

test('5. Nota Oke MOTOR: filter alamat Jl. Villa, kategori Transport, paymentHint BCA, total 210000', () => {
  const res = smartInput.rkParseIndoReceiptText(OKE_MOTOR_TEXT, { today: '2026-12-28' });
  assert.notEqual(res.merchant, 'Villa');
  assert.match(res.merchant, /Oke\s*Motor/i);
  assert.equal(res.cat, 'Transport');
  assert.equal(res.paymentHint, 'BCA');
  assert.equal(res.date, '2026-12-28');
  assert.equal(res.total, 210000);

  const inlineAddr = OKE_MOTOR_TEXT.replace(
    'Service & Spare Part\nJl. Villa Mutiara 2 Ruko Ivory Mansion',
    'Service & Spare Part Jl. Villa Mutiara 2 Ruko Ivory Mansion',
  );
  const resInline = smartInput.rkParseIndoReceiptText(inlineAddr, { today: '2026-12-28' });
  assert.notEqual(resInline.merchant, 'Villa');
  assert.notEqual(resInline.cat, 'Penginapan');
});

test('6. Worker fallback chain: 404/400 model-not-found retry, 502 diag tanpa leak key, 401 stop cepat', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'bot', 'worker.mjs')).href);
  const worker = mod.default;
  const origFetch = globalThis.fetch;
  const okJson = {
    candidates: [{
      content: { parts: [{ text: JSON.stringify({ merchant: 'Oke Motor', total: 210000, dir: '-', date: '2026-12-28', category: 'Transport', paymentHint: 'BCA', items: [] }) }] },
    }],
  };
  const makeReq = () => new Request('https://worker.example/api/scan-receipt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ imageBase64: 'AAAA', mimeType: 'image/jpeg', activeYear: 2026 }),
  });

  try {
    // Skenario A: 404 di model pertama -> retry ke gemini-flash-latest -> 200
    const callsA = [];
    globalThis.fetch = async (url) => {
      callsA.push(String(url));
      if (callsA.length === 1) return { ok: false, status: 404, async text() { return 'not found'; } };
      return { ok: true, status: 200, async json() { return okJson; } };
    };
    const resA = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-never-leak', GEMINI_MODEL: 'gemini-2.5-flash' });
    assert.equal(resA.status, 200);
    assert.equal(callsA.length, 2);
    assert.match(callsA[0], /models\/gemini-2\.5-flash:/);
    assert.match(callsA[1], /models\/gemini-2\.5-flash-lite:/);
    assert.equal((await resA.json()).ok, true);

    // Skenario B: 400 model not found -> lanjut kandidat berikutnya -> 200
    const callsB = [];
    globalThis.fetch = async (url) => {
      callsB.push(String(url));
      if (callsB.length === 1) return { ok: false, status: 400, async text() { return 'Model models/gemini-2.5-flash is not found'; } };
      return { ok: true, status: 200, async json() { return okJson; } };
    };
    const resB = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-never-leak', GEMINI_MODEL: 'gemini-2.5-flash' });
    assert.equal(resB.status, 200);
    assert.equal(callsB.length, 2);

    // Skenario C: semua kandidat 404 -> 502 dengan modelTried & upstreamStatus tanpa leak key
    const callsC = [];
    globalThis.fetch = async (url) => {
      callsC.push(String(url));
      return { ok: false, status: 404, async text() { return 'not found'; } };
    };
    const resC = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-never-leak', GEMINI_MODEL: 'gemini-2.5-flash' });
    assert.equal(resC.status, 502);
    const bodyC = await resC.json();
    assert.equal(bodyC.ok, false);
    assert.equal(bodyC.fallback, true);
    assert.equal(bodyC.error, 'upstream_404');
    assert.equal(bodyC.upstreamStatus, 404);
    assert.ok(Array.isArray(bodyC.modelTried) && bodyC.modelTried.length >= 3);
    assert.equal(JSON.stringify(bodyC).includes('secret-never-leak'), false);

    // Skenario D: 401 auth error -> berhenti tanpa retry
    const callsD = [];
    globalThis.fetch = async (url) => {
      callsD.push(String(url));
      return { ok: false, status: 401, async text() { return 'unauthorized'; } };
    };
    const resD = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-never-leak', GEMINI_MODEL: 'gemini-2.5-flash' });
    assert.equal(resD.status, 502);
    assert.equal(callsD.length, 1);
    const bodyD = await resD.json();
    assert.equal(bodyD.upstreamStatus, 401);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('7. UI Konfirmasi Transaksi hygiene: 0 glif Unicode mentah, SVG lengkap, copy error nominal kosong benar', async () => {
  const t = await freshApkBoot();
  const { w, $ } = t;
  try {
    // State populated: Oke MOTOR 210000 ambigu 5 BCA
    const parsed = smartInput.rkParseIndoReceiptText(OKE_MOTOR_TEXT, { today: '2026-12-28' });
    w.rkProtoApkKas.openScanConfirm(parsed);
    const sSheet = $('m-sheet-catat-scan');
    assert.ok(sSheet && sSheet.classList.contains('open'));
    assert.doesNotMatch(sSheet.innerHTML, /[⌄↻✎▼▲]/);
    assert.doesNotMatch(sSheet.textContent, /Gemini|ML Kit|Tesseract|AI Vision|Google ML/i);
    assert.ok($('m-scs-rescan').querySelector('svg'), '#m-scs-rescan wajib memakai inline SVG');
    assert.ok($('m-scs-edit').querySelector('svg'), '#m-scs-edit wajib memakai inline SVG');
    assert.ok($('m-scs-card-btn').querySelector('svg'), '#m-scs-card-btn wajib memakai inline SVG');
    assert.ok($('m-scs-cat-btn').querySelector('svg'), '#m-scs-cat-btn wajib memakai inline SVG');
    assert.equal(sSheet.querySelectorAll('.m-scs-detail-ico svg').length, 2, '2 baris detail wajib memakai ikon SVG');

    // State empty nominal: total 0
    w.rkProtoApkKas.openScanConfirm({
      merchant: 'Oke Motor',
      total: 0,
      dir: '-',
      cat: 'Transport',
      date: '2026-12-28',
      paymentHint: 'Transfer Rekening BCA',
      note: '',
    });
    assert.doesNotMatch(sSheet.innerHTML, /[⌄↻✎▼▲]/);
    assert.doesNotMatch(sSheet.textContent, /Gemini|ML Kit|Tesseract|AI Vision|Google ML/i);
    const manInp = $('m-scs-manual-amt');
    assert.ok(manInp, 'Input nominal manual wajib tersedia saat total === 0');
    assert.equal(manInp.getAttribute('spellcheck'), 'false');
    const errEl = $('m-scs-err');
    assert.equal(errEl.hidden, false);
    assert.match(errEl.textContent, /Ketuk kotak Rp di atas untuk mengisi\./);
    assert.doesNotMatch(errEl.textContent, /di bawah/i);
  } finally {
    w.close();
  }
});

const ALFAMART_NOISY_2LINE = [
  'Alfamart Jogja',
  '31. Kenangan',
  'Jogja',
  '08897482739',
  '18.7.2024 08:49 #281',
  'Cimory',
  'Tx 2.000 2.000',
  'Cimory hazelnut',
  'Ix 9.000 9.000',
  'Frestea madu',
  '1% 8.000 8.000',
  'Ice cream aice',
  '14 5.000 5.000',
  'Kanzler',
  '1x 10.000 10.000',
  'Le Minerale',
  'x 4.000 4.000',
  'Total Rp38.000',
  'Tunai Rp38.000',
  'Lunas',
  'Kasir : Sinta',
].join('\n');

test('8. Worker resmi: tanpa model karangan, thinkingBudget 0 pada 2.5, retry 503/429/timeout, stop 401/403', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'bot', 'worker.mjs')).href);
  const worker = mod.default;
  const origFetch = globalThis.fetch;
  const okJson = {
    candidates: [{
      content: { parts: [{ text: JSON.stringify({ merchant: 'Alfamart', total: 38000, dir: '-', date: '2026-12-28', category: 'Belanja', paymentHint: 'Tunai', items: [] }) }] },
    }],
  };
  const makeReq = () => new Request('https://worker.example/api/scan-receipt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ imageBase64: 'AAAA', mimeType: 'image/jpeg', activeYear: 2026 }),
  });

  try {
    // Cek tidak ada model karangan & thinkingBudget=0 untuk 2.5, tidak untuk 2.0
    const seen = [];
    globalThis.fetch = async (url, init) => {
      seen.push({ url: String(url), body: JSON.parse(init.body) });
      if (seen.length <= 2) return { ok: false, status: seen.length === 1 ? 503 : 429, async text() { return 'busy'; } };
      return { ok: true, status: 200, async json() { return okJson; } };
    };
    const rRetry = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-no-leak' });
    assert.equal(rRetry.status, 200);
    assert.ok(seen.length === 3, 'Harus retry pada 503 lalu 429 dan sukses di kandidat ke-3');
    for (const s of seen) {
      assert.doesNotMatch(s.url, /gemini-3\.5-flash-lite|gemini-3\.8-flash/);
    }
    assert.equal(seen[0].body.generationConfig.thinkingConfig.thinkingBudget, 0);
    assert.match(seen[0].url, /models\/gemini-2\.5-flash-lite:/);
    assert.match(seen[1].url, /models\/gemini-flash-lite-latest:/);
    assert.match(seen[2].url, /models\/gemini-2\.5-flash:/);
    for (const s of seen) {
      assert.doesNotMatch(s.url, /gemini-2\.0-flash/);
    }

    // Retry per-model timeout (AbortSignal.timeout)
    const callsT = [];
    globalThis.fetch = async (url, init) => {
      callsT.push(String(url));
      if (callsT.length === 1) {
        return new Promise((_, reject) => {
          const onAbort = () => {
            const e = new Error('timeout');
            e.name = 'TimeoutError';
            reject(e);
          };
          if (init.signal) init.signal.addEventListener('abort', onAbort, { once: true });
        });
      }
      return { ok: true, status: 200, async json() { return okJson; } };
    };
    const rTime = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-no-leak', GEMINI_TIMEOUT_MS: 60 });
    assert.equal(rTime.status, 200);
    assert.equal(callsT.length, 2, 'Timeout model ke-1 wajib retry ke model ke-2');

    // Fast-stop pada 403
    const calls403 = [];
    globalThis.fetch = async (url) => {
      calls403.push(String(url));
      return { ok: false, status: 403, async text() { return 'forbidden'; } };
    };
    const r403 = await worker.fetch(makeReq(), { GEMINI_API_KEY: 'secret-no-leak' });
    assert.equal(r403.status, 502);
    assert.equal(calls403.length, 1);
    const body403 = await r403.json();
    assert.equal(JSON.stringify(body403).includes('secret-no-leak'), false);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('9. Parser offline tahan noise: Alfamart 2-baris OCR + filter typo alamat 1. Villa + ansfer ng BCA', () => {
  const alfa = smartInput.rkParseIndoReceiptText(ALFAMART_NOISY_2LINE, { today: '2026-12-28' });
  assert.equal(alfa.merchant, 'Alfamart');
  assert.equal(alfa.total, 38000);
  assert.equal(alfa.paymentHint, 'Tunai');
  assert.equal(alfa.items.length, 6);
  assert.deepEqual(
    alfa.items.map((x) => x.name),
    ['Cimory', 'Cimory hazelnut', 'Frestea madu', 'Ice cream aice', 'Kanzler', 'Le Minerale'],
  );
  assert.equal(alfa.items.reduce((s, x) => s + x.amt, 0), 38000);
  for (const it of alfa.items) {
    assert.doesNotMatch(it.name, /^(?:tx|ix|1x|1%|14|x)\b/i);
  }

  const okeNoisy = [
    'OKE MOTOR',
    'Service & Spare Part',
    '1. Villa Mutiara 2 Ruko Ivory Mansion',
    'Blok R07-26 Cifest',
    'Servis Injektor 95.000',
    'Oli MPX 2 0,8 90.000',
    'Seal Kruk As 25.000',
    'Total Rp. 210.000',
    'ansfer ng BCA',
  ].join('\n');
  const oke = smartInput.rkParseIndoReceiptText(okeNoisy, { today: '2026-12-28' });
  assert.notEqual(oke.merchant, 'Villa');
  assert.equal(oke.cat, 'Transport');
  assert.equal(oke.paymentHint, 'BCA');
  assert.equal(oke.total, 210000);

  const alfaTotaParen = [
    'Alfamart',
    'Cinory',
    'x 2.000 2.000',
    'Tota)                 Rp38.000',
    'Tuna                 039.000',
  ].join('\n');
  const parsedParen = smartInput.rkParseIndoReceiptText(alfaTotaParen, { today: '2026-12-28' });
  assert.equal(parsedParen.total, 38000);
  assert.equal(parsedParen.paymentHint, 'Tunai');
});

test('10. Viewfinder scan: tanpa .m-scs-badge dan 0 kotak palsu saat blocks kosong', async () => {
  const t = await freshApkBoot();
  const { w, $, click } = t;
  try {
    w.rkProtoApkKas.openCatatOverlay();
    click($('m-fsc-btn-scan'));
    // Pemicu ensureScanStageOverlay lewat file input dummy tanpa menjalankan OCR nyata
    const stage = w.document.querySelector('#m-scan-stage');
    if (stage) {
      assert.equal(stage.querySelector('.m-scs-badge'), null, '.m-scs-badge wajib dihapus');
    }
    assert.equal(typeof w.rkRenderScanBoundingBoxes, 'function', 'Helper rkRenderScanBoundingBoxes wajib tersedia');
    const boxesEl = w.document.createElement('div');
    const cnt0 = w.rkRenderScanBoundingBoxes(boxesEl, []);
    assert.equal(cnt0, 0);
    assert.equal(boxesEl.querySelectorAll('.m-scs-ocr-box').length, 0, '0 kotak palsu saat blocks kosong');
    const sample12 = Array.from({ length: 12 }, (_, i) => ({
      text: 'Baris ' + (i + 1),
      box: { x: 0.1, y: 0.05 + i * 0.07, w: 0.7, h: 0.04 },
    }));
    const cnt12 = w.rkRenderScanBoundingBoxes(boxesEl, sample12);
    assert.equal(cnt12, 12);
    assert.equal(boxesEl.querySelectorAll('.m-scs-ocr-box').length, 12, 'Tidak boleh dipotong slice(0, 8)');
    const noisy = [
      { text: 'Valid', box: { x: 0.1, y: 0.1, w: 0.5, h: 0.03 } },
      { text: 'Tall', box: { x: 0.1, y: 0.2, w: 0.3, h: 0.15 } },
      { text: 'Area', box: { x: 0.05, y: 0.4, w: 0.9, h: 0.10 } },
    ];
    const cntNoisy = w.rkRenderScanBoundingBoxes(boxesEl, noisy);
    assert.equal(cntNoisy, 1, 'Blok tinggi (>0.11) dan luas (>0.085) wajib ditolak');
    const sample95 = Array.from({ length: 95 }, (_, i) => ({
      text: 'L' + i,
      box: { x: 0.05, y: (i % 40) * 0.022, w: 0.4, h: 0.015 },
    }));
    const cnt95 = w.rkRenderScanBoundingBoxes(boxesEl, sample95);
    assert.equal(cnt95, 85, 'Batas maksimum kotak animasi adalah 85');
  } finally {
    w.close();
  }
});

test('11. sanitizeReceiptPayload(): discount & tax eksplisit, default 0, guard PPN inklusif', async () => {
  const { sanitizeReceiptPayload } = await import(pathToFileURL(path.join(ROOT, 'bot', 'worker.mjs')).href);

  const matahari = sanitizeReceiptPayload({
    merchant: 'Matahari',
    total: 116950,
    discount: 114950,
    tax: 0,
    items: [
      { name: 'LONG PANTS CULLOUE', qty: '1', amt: 229900 },
      { name: 'KSB SIZE S', qty: '1', amt: 2000 },
    ],
  }, 2026);
  assert.equal(matahari.discount, 114950);
  assert.equal(matahari.tax, 0);

  const resto = sanitizeReceiptPayload({
    merchant: 'Solaria',
    total: 132000,
    discount: 0,
    tax: 12000,
    items: [{ name: 'Nasi Goreng', qty: '2', amt: 120000 }],
  }, 2026);
  assert.equal(resto.discount, 0);
  assert.equal(resto.tax, 12000);

  const defaults = sanitizeReceiptPayload({
    merchant: 'Alfamart',
    total: 38000,
    discount: -500,
    items: [],
  }, 2026);
  assert.equal(defaults.discount, 0);
  assert.equal(defaults.tax, 0);

  const ppnInklusif = sanitizeReceiptPayload({
    merchant: 'Alfamart',
    total: 38000,
    tax: 3800,
    items: [
      { name: 'Cimory', amt: 2000 },
      { name: 'Kanzler', amt: 36000 },
    ],
  }, 2026);
  assert.equal(ppnInklusif.tax, 0, 'PPN inklusif (sum(items) === total) wajib di-reset ke 0');
});

test('12. rkBuildReceiptSavedTransactions & rkParseIndoReceiptText: Pajak / Layanan, Diskon Rp 0 drift & note bersih', () => {
  const restoTx = smartInput.rkBuildReceiptSavedTransactions({
    merchant: 'Restoran Sederhana',
    total: 132000,
    tax: 12000,
    dir: '-',
    cat: 'Makanan',
    date: '2026-12-28',
    items: [
      { name: 'Rendang', qty: '2 x 35.000', amt: 70000 },
      { name: 'Ayam Pop', qty: '2 pcs', amt: 50000 },
    ],
  }, { cardId: 'dompet-utama', nowTs: 1700000001000 });
  assert.equal(restoTx.length, 3);
  assert.equal(restoTx[2].note, 'Pajak / Layanan');
  assert.equal(restoTx[2].amt, 12000);
  assert.equal(restoTx.reduce((s, x) => s + x.amt, 0), 132000);

  const matahariTx = smartInput.rkBuildReceiptSavedTransactions({
    merchant: 'Matahari',
    total: 116950,
    discount: 114950,
    dir: '-',
    cat: 'Belanja',
    date: '2026-12-28',
    items: [
      { name: 'LONG PANTS CULLOUE', qty: '1x', amt: 229900 },
      { name: 'KSB SIZE S', qty: '1', amt: 2000 },
    ],
  }, { cardId: 'dompet-utama', nowTs: 1700000002000 });
  assert.equal(matahariTx.length, 2);
  assert.equal(matahariTx.reduce((s, x) => s + x.amt, 0), 116950);
  assert.equal(matahariTx[0].note, 'LONG PANTS CULLOUE');
  assert.equal(matahariTx[1].note, 'KSB SIZE S');

  const parsedDisc = smartInput.rkParseIndoReceiptText([
    'MATAHARI',
    'LONG PANTS CULLOUE 229.900',
    'KSB SIZE S 2.000',
    'Diskon -114.950',
    'TOTAL Rp 116.950',
  ].join('\n'), { today: '2026-12-28' });
  assert.equal(parsedDisc.discount, 114950);
  assert.equal(parsedDisc.tax, 0);

  const parsedTax = smartInput.rkParseIndoReceiptText([
    'RESTO PADANG',
    'Rendang 70.000',
    'Ayam Pop 50.000',
    'PB1 12.000',
    'TOTAL Rp 132.000',
  ].join('\n'), { today: '2026-12-28' });
  assert.equal(parsedTax.tax, 12000);
  assert.equal(parsedTax.discount, 0);

  const parsedIncl = smartInput.rkParseIndoReceiptText([
    'ALFAMART',
    'Cimory 2.000',
    'Kanzler 36.000',
    'PPN 3.800',
    'TOTAL Rp 38.000',
  ].join('\n'), { today: '2026-12-28' });
  assert.equal(parsedIncl.tax, 0, 'PPN inklusif saat sum(items) === total wajib 0');
});

test('13. UI #m-sheet-catat-scan: 0 badge Grup, format 1-baris qty, baris kondisional Diskon & Pajak tanpa Total bawah', async () => {
  const t = await freshApkBoot();
  const { w, $ } = t;
  try {
    const sSheet = $('m-sheet-catat-scan') || null;
    // Cabang A: Struk diskon Matahari
    w.rkProtoApkKas.openScanConfirm({
      merchant: 'Matahari',
      total: 116950,
      discount: 114950,
      tax: 0,
      cat: 'Belanja',
      date: '2026-12-28',
      items: [
        { name: 'LONG PANTS CULLOUE', qty: '1x', amt: 229900 },
        { name: 'KSB SIZE S', qty: '1 pcs', amt: 2000 },
      ],
    });
    const sh = $('m-sheet-catat-scan');
    assert.ok(sh && sh.classList.contains('open'));
    assert.equal(sh.querySelector('.m-scs-items-badge'), null, 'Badge Grup/1 item wajib dihapus');
    assert.doesNotMatch(sh.textContent, /Grup\s+\d+\s+item|\b1\s+item\b/i);
    assert.match(sh.querySelector('.m-scs-items-hd').textContent, /Daftar Item \(2\)/);
    assert.equal(sh.querySelectorAll('.m-scs-item-sub').length, 0, 'Sub-baris qty lama wajib dihapus');
    assert.equal(sh.querySelectorAll('.m-scs-item-qty')[0].textContent, '1');
    assert.equal(sh.querySelectorAll('.m-scs-item-nm')[0].textContent, 'LONG PANTS CULLOUE');
    const adjA = sh.querySelector('.m-scs-adj-wrap');
    assert.ok(adjA, 'Baris penyesuaian wajib tampil saat discount > 0');
    assert.match(adjA.textContent, /Diskon \/ Potongan/);
    assert.match(adjA.textContent, /−Rp\s*114\.950/);
    assert.doesNotMatch(adjA.textContent, /Pajak \/ Layanan/);
    assert.doesNotMatch(adjA.textContent, /\bTotal\b/i, 'Dilarang menampilkan baris Total di bawah daftar item');

    // Cabang B: Struk restoran dengan pajak
    w.rkProtoApkKas.openScanConfirm({
      merchant: 'Restoran Sederhana',
      total: 132000,
      discount: 0,
      tax: 12000,
      cat: 'Makanan',
      date: '2026-12-28',
      items: [
        { name: 'Rendang', qty: '2 x 35.000', amt: 70000 },
        { name: 'Ayam Pop', qty: '2 pcs', amt: 50000 },
      ],
    });
    assert.equal(sh.querySelectorAll('.m-scs-item-qty')[0].textContent, '2');
    const adjB = sh.querySelector('.m-scs-adj-wrap');
    assert.ok(adjB, 'Baris penyesuaian wajib tampil saat tax > 0');
    assert.match(adjB.textContent, /Pajak \/ Layanan/);
    assert.match(adjB.textContent, /\+Rp\s*12\.000/);
    assert.doesNotMatch(adjB.textContent, /Diskon \/ Potongan/);
    assert.doesNotMatch(adjB.textContent, /\bTotal\b/i);

    // Cabang C: Minimarket bersih tanpa diskon & pajak + normalisasi qty
    w.rkProtoApkKas.openScanConfirm({
      merchant: 'Alfamart',
      total: 58000,
      discount: 0,
      tax: 0,
      cat: 'Belanja',
      date: '2026-12-28',
      items: [
        { name: 'Cimory', qty: '', amt: 2000 },
        { name: 'Le Minerale', qty: '2x', amt: 8000 },
        { name: 'Cuci Kering', qty: '6 KG', amt: 48000 },
      ],
    });
    const qtysC = Array.from(sh.querySelectorAll('.m-scs-item-qty')).map((el) => el.textContent);
    assert.deepEqual(qtysC, ['1', '2', '6 KG']);
    assert.equal(sh.querySelector('.m-scs-adj-wrap'), null, 'Tidak boleh ada baris penyesuaian/divider saat discount=0 & tax=0');
    void sSheet;
  } finally {
    w.close();
  }
});
