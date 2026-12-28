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
