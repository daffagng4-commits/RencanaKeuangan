'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');
const smartInput = require('../../js/core/smart-input.js');

const BCA_5_CARDS = [
  { id: 'dompet-utama', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet Utama', last4: '', bal: 500000, active: true },
  { id: 'bca-jajan', bankId: 'bca', bank: 'BCA', tierId: 'bca-platinum-gpn', tierName: 'Platinum', alias: 'BCA Jajan', last4: '1120', bal: 500000, active: true },
  { id: 'bca-gaji', bankId: 'bca', bank: 'BCA', tierId: 'bca-gold-gpn', tierName: 'Gold', alias: 'BCA Gaji', last4: '4820', bal: 5000000, active: true },
  { id: 'bca-tabungan', bankId: 'bca', bank: 'BCA', tierId: 'bca-platinum-mastercard', tierName: 'Platinum', alias: 'BCA Tabungan', last4: '9104', bal: 10000000, active: true },
  { id: 'bca-xpresi', bankId: 'bca', bank: 'BCA', tierId: 'bca-xpresi', tierName: 'Xpresi', alias: 'BCA Xpresi', last4: '3301', bal: 300000, active: true },
  { id: 'bca-bisnis', bankId: 'bca', bank: 'BCA', tierId: 'bca-bisnis', tierName: 'Bisnis', alias: 'BCA Bisnis', last4: '7782', bal: 2000000, active: true },
];

function cloneCards(list) {
  return JSON.parse(JSON.stringify(list));
}

async function freshApkBoot(opts) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = (opts && opts.today) || '2026-12-27';
  Object.keys(w.ALL.data).forEach((k) => { if (+k !== 2026) w.ALL.data[k].items = []; });
  w.switchYear(2026);
  w.S.startMonth = (opts && opts.startMonth != null) ? opts.startMonth : 11;
  w.S.smManual = true;
  w.S.items = (opts && opts.items) || [];
  w.S.paid = (opts && opts.paid) || {};
  w.S.skip = {};
  w.S.real = (opts && opts.real) || {};
  w.S.cards = (opts && opts.cards) || cloneCards(BCA_5_CARDS);
  w.S.saldo = (opts && opts.saldo != null) ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  w.setShellMode('mobile-app');
  w.renderAll();
  return t;
}

test('1. Core exports, normalizer, normKas & Backup v2 preserve batchGroupId', async () => {
  assert.equal(typeof smartInput.rkMatchCardFromText, 'function');
  assert.equal(typeof smartInput.rkComputePerCardNetDeltas, 'function');
  assert.equal(typeof smartInput.rkNormalizeSpokenQuickText, 'function');
  assert.equal(typeof smartInput.rkSplitQuickMultiEntries, 'function');
  assert.equal(typeof smartInput.rkParseQuickTxSingle, 'function');
  assert.equal(typeof smartInput.rkParseQuickTxMulti, 'function');

  const t = await freshApkBoot();
  const { w } = t;
  try {
    assert.equal(w.rkNormalizeSpokenQuickText('186 .000'), '186.000');
    assert.equal(w.rkNormalizeSpokenQuickText('186. 000'), '186.000');
    assert.equal(w.rkNormalizeSpokenQuickText('186 ,000'), '186.000');
    assert.equal(w.rkNormalizeSpokenQuickText('1 .500 .000'), '1.500.000');
    assert.equal(w.rkNormalizeSpokenQuickText('Rp 25 .000'), 'Rp25.000');

    const segs = w.rkSplitQuickMultiEntries('susu Rp25.000 lalu kopi Rp30.000 Makan ayam Rp30.000 sepeda 200.000');
    assert.equal(segs.length, 4, `expected 4 segments, got ${JSON.stringify(segs)}`);
    assert.deepEqual(
      JSON.parse(JSON.stringify(segs.map((s) => w.rkParseQuickTxSingle(s).amt))),
      [25000, 30000, 30000, 200000]
    );

    const longGid = 'bg-' + 'x'.repeat(80);
    const outKas = w.normKas({
      pr: {
        p1: {
          nama: 'Utama',
          awal: 1000000,
          tx: [
            { id: 't1', d: '2026-12-27', t: '-', amt: 25000, cat: 'Makan & Minum', note: 'Susu', batchGroupId: 'bg-abc-out' },
            { id: 't2', d: '2026-12-27', t: '-', amt: 30000, cat: 'Makan & Minum', note: 'Kopi', batchGroupId: '' },
            { id: 't3', d: '2026-12-27', t: '-', amt: 10000, cat: 'Lainnya', note: 'Parkir', batchGroupId: longGid },
          ],
        },
      },
    });
    const outTx = outKas.pr.p1.tx;
    assert.equal(outTx[0].batchGroupId, 'bg-abc-out');
    assert.equal(Object.prototype.hasOwnProperty.call(outTx[1], 'batchGroupId'), false);
    assert.equal(outTx[2].batchGroupId.length, 60);

    const P = w.kasLinked();
    P.tx = outTx;
    w.save();
    assert.ok(JSON.stringify(w.rkBuildBackupPayloadV2(w.ALL)).includes('bg-abc-out'));
  } finally {
    w.close();
  }
});

test('2. Matrix A: Tx nominal parity, anti-false-parse guards & 5-item mixed multi-card', () => {
  const cases = [
    ['kopi 5k', 5000],
    ['makan 25K', 25000],
    ['kuota 50k', 50000],
    ['cilok 5rb', 5000],
    ['kopi 18.5rb', 18500],
    ['kopi 18,5rb', 18500],
    ['bensin 50 ribu', 50000],
    ['jajan 15ribu', 15000],
    ['sepatu 1.5jt', 1500000],
    ['sepatu 1,5 juta', 1500000],
    ['laptop 2jt', 2000000],
    ['parkir 1.000', 1000],
    ['air mineral 3.500', 3500],
    ['belanja 100.000', 100000],
    ['servis 1.250.000', 1250000],
    ['makan 50000', 50000],
    ['baju 100000', 100000],
    ['ojol Rp 15.000', 15000],
    ['grab Rp100.000', 100000],
    ['netflix 186 .000', 186000],
    ['belanja 100 .000', 100000],
    ['parkir 1 .000', 1000],
    ['cilok ', 0],
    ['bensin 50', 0],
    ['5 kuota XL 50rb', 50000],
    ['Vitamin D3 135rb', 135000],
  ];
  for (const [raw, expected] of cases) {
    const parsed = smartInput.rkParseQuickTxSingle(raw);
    assert.equal(parsed.amt, expected, `Tx "${raw}" expected ${expected}, got ${parsed.amt}`);
  }
  const sttNetflix = smartInput.rkParseQuickTxSingle('netflix 186 .000');
  assert.match(sttNetflix.note, /^Netflix$/i);

  const mixed = 'parkir 1.000 tunai, cilok 5rb tunai, kopi 25k bca jajan, bensin 100.000 bca 9104, makan 35 ribu';
  const segs = smartInput.rkSplitQuickMultiEntries(mixed);
  assert.equal(segs.length, 5, `expected 5 segments, got ${JSON.stringify(segs)}`);

  const expectedMix = [
    { amt: 1000, cardId: 'dompet-utama' },
    { amt: 5000, cardId: 'dompet-utama' },
    { amt: 25000, cardId: 'bca-jajan' },
    { amt: 100000, cardId: 'bca-tabungan' },
    { amt: 35000, cardId: 'bca-gaji' },
  ];
  segs.forEach((seg, idx) => {
    const cm = smartInput.rkMatchCardFromText(seg, BCA_5_CARDS, 'bca-gaji');
    const tx = smartInput.rkParseQuickTxSingle(cm.stripped);
    assert.equal(tx.amt, expectedMix[idx].amt, `seg[${idx}] "${seg}" amt`);
    assert.equal(cm.card && cm.card.id, expectedMix[idx].cardId, `seg[${idx}] "${seg}" cardId`);
  });
});

test('3. Matrix C pure: 5 BCA disambiguation & per-card net deltas', () => {
  const ambig = smartInput.rkMatchCardFromText('bensin 50rb bca', BCA_5_CARDS, 'bca-gaji');
  assert.equal(ambig.status, 'ambiguous');
  assert.equal(ambig.query, 'BCA');
  assert.equal(ambig.candidates.length, 5);
  assert.match(smartInput.rkParseQuickTxSingle(ambig.stripped).note, /^Bensin$/i);

  const byAlias = smartInput.rkMatchCardFromText('bensin 50rb bca jajan', BCA_5_CARDS, 'bca-gaji');
  assert.equal(byAlias.status, 'resolved');
  assert.equal(byAlias.card.id, 'bca-jajan');

  const byTier = smartInput.rkMatchCardFromText('bensin 50rb bca xpresi', BCA_5_CARDS, 'bca-gaji');
  assert.equal(byTier.status, 'resolved');
  assert.equal(byTier.card.id, 'bca-xpresi');

  const byLast4 = smartInput.rkMatchCardFromText('bensin 50rb 9104', BCA_5_CARDS, 'bca-gaji');
  assert.equal(byLast4.status, 'resolved');
  assert.equal(byLast4.card.id, 'bca-tabungan');

  const byBankLast4 = smartInput.rkMatchCardFromText('bensin 100.000 bca 9104', BCA_5_CARDS, 'bca-gaji');
  assert.equal(byBankLast4.status, 'resolved');
  assert.equal(byBankLast4.card.id, 'bca-tabungan');
  assert.equal(smartInput.rkParseQuickTxSingle(byBankLast4.stripped).amt, 100000);

  const byCash = smartInput.rkMatchCardFromText('cilok 5rb tunai', BCA_5_CARDS, 'bca-gaji');
  assert.equal(byCash.status, 'resolved');
  assert.equal(byCash.card.id, 'dompet-utama');

  const deltas = smartInput.rkComputePerCardNetDeltas([
    { dir: '-', amt: 5000, cardId: 'dompet-utama' },
    { dir: '-', amt: 50000, cardId: 'bca-jajan' },
    { dir: '+', amt: 20000, cardId: 'bca-jajan' },
    { dir: 'debt', debtKind: 'utang', amt: 10000, cardId: 'dompet-utama' },
    { dir: 'debt', debtKind: 'bayar-utang', amt: 5000 },
  ], 'bca-gaji');
  assert.deepEqual(JSON.parse(JSON.stringify(deltas)), {
    'dompet-utama': 5000,
    'bca-jajan': -30000,
    'bca-gaji': -5000,
  });
});

test('4. Matrix B: Bill nominal parity, STT, guards & #m-sheet-bf-quick multi-save + Undo', async () => {
  const t = await freshApkBoot();
  const { w, $, click } = t;
  try {
    const billCases = [
      ['Spotify 55k tiap bulan', 55000],
      ['Netflix 186rb tiap 2 bulan mulai 3 Jan', 186000],
      ['iCloud 15 ribu tiap bulan tgl 10', 15000],
      ['Iuran RT 1.000 tiap minggu', 1000],
      ['WiFi Biznet 100.000 tiap bulan', 100000],
      ['Kontrakan 1.500.000 tiap bulan', 1500000],
      ['Asuransi 1.5jt tiap tahun', 1500000],
      ['Netflix 186 .000 tiap 2 bulan mulai 3 Jan', 186000],
      ['WiFi Rp100.000 tiap bulan', 100000],
      ['Vitamin D3 135rb tiap bulan', 135000],
      ['5 kuota XL 50rb tiap bulan', 50000],
    ];
    for (const [raw, expected] of billCases) {
      const p = w.parseQuickItem(raw, 2026);
      assert.ok(p && !p.error, `Bill "${raw}" should parse, got ${JSON.stringify(p)}`);
      assert.equal(p.price, expected, `Bill "${raw}" expected ${expected}, got ${p.price}`);
    }
    const sttBill = w.parseQuickItem('Netflix 186 .000 tiap 2 bulan mulai 3 Jan', 2026);
    assert.match(sttBill.name, /^Netflix$/i);
    assert.equal(sttBill.n, 2);
    assert.equal(sttBill.unit, 'bulan');

    const badBill = w.parseQuickItem('bensin 50', 2026);
    assert.ok(badBill && badBill.error, 'bare 2-digit "bensin 50" must return error for bills');

    // UI Saku-style Bill Quick Sheet
    w.rkProtoApkBillOverlay.openAdd();
    click($('m-bf-btn-quick'));
    const qSheet = $('m-sheet-bf-quick');
    assert.ok(qSheet && qSheet.classList.contains('open'));
    assert.equal(qSheet.querySelectorAll('[data-bf-qtab]').length, 0, 'Ketik|Suara tabs must be removed');
    assert.equal(qSheet.querySelector('.m-qp-voice-stage'), null, 'big mic stage must be removed');
    assert.equal(qSheet.querySelector('#m-bf-qp-apply'), null, 'Isi ke Form button must be removed');
    const qIn = qSheet.querySelector('#m-qp-input');
    assert.ok(qIn && qIn.tagName === 'TEXTAREA', '#m-qp-input must be textarea');
    assert.equal(qIn.getAttribute('spellcheck'), 'false', '#m-qp-input must disable spellcheck');
    assert.match(qIn.getAttribute('placeholder') || '', /Netflix 186rb tiap bulan,\s*WiFi 375rb tgl 10/i);

    // 1 item bill: 0 dropdowns / 0 buttons inside preview, static metadata shown
    qIn.value = 'netflix 100k';
    qIn.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(qSheet.querySelectorAll('[data-bfq-pick]').length, 0, 'bill 1-item must have 0 [data-bfq-pick]');
    assert.equal(qSheet.querySelectorAll('#m-bf-qp-preview button').length, 0, 'bill 1-item preview must have 0 buttons');
    assert.match(qSheet.querySelector('#m-bf-qp-preview').textContent, /Tiap 1 bulan ·/i);

    qIn.value = 'Spotify 55k tiap bulan, Iuran 1.000 tiap minggu, WiFi 100.000 tiap bulan tgl 5, BPJS 150 ribu tiap bulan';
    qIn.dispatchEvent(new w.Event('input', { bubbles: true }));
    const rows = qSheet.querySelectorAll('.m-qp-multi-card');
    assert.equal(rows.length, 4, '4 bill preview rows expected');
    assert.equal(qSheet.querySelectorAll('[data-bfq-pick]').length, 0, 'bill multi-item must have 0 [data-bfq-pick]');
    assert.equal(
      qSheet.querySelectorAll('#m-bf-qp-preview button:not([data-bfq-rm-idx])').length,
      0,
      'only remove buttons allowed in bill multi-item preview'
    );

    click(qSheet.querySelector('#m-qp-submit'));
    assert.equal(w.S.items.length, 4, '4 bills saved to S.items');
    assert.deepEqual(
      JSON.parse(JSON.stringify(w.S.items.map((x) => x.price))),
      [55000, 1000, 100000, 150000]
    );
    const toastBox = $('m-toast-box');
    assert.ok(toastBox && /Tercatat · 4 tagihan/i.test(toastBox.textContent));
    const undoBtn = toastBox.querySelector('.m-toast-undo');
    assert.ok(undoBtn, 'Undo button must appear on bill save toast');
    click(undoBtn);
    assert.equal(w.S.items.length, 0, 'Undo restores S.items to 0');
  } finally {
    w.close();
  }
});

test('5. Matrix C UI: Saku Tx layout, inline mic, 5 BCA picker, apply-all, multi-card group, Undo & low-bal reject', async () => {
  const t = await freshApkBoot();
  const { w, $, click } = t;
  const doc = w.document;
  try {
    w.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} };
    w.isSecureContext = true;
    const srInstances = [];
    w.SpeechRecognition = class MockSR {
      constructor() {
        this.lang = 'id-ID';
        this.continuous = true;
        this.interimResults = true;
        srInstances.push(this);
      }
      start() { if (this.onstart) this.onstart(); }
      stop() { if (this.onend) this.onend(); }
      abort() { if (this.onend) this.onend(); }
    };

    const P = w.kasLinked();
    const cashBefore = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'dompet-utama'), w.S.year, P);
    const jajanBefore = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, P);

    w.rkProtoApkKas.openCatatOverlay();
    click($('m-fsc-btn-voice'));
    const scv = $('m-sheet-catat-voice');
    assert.ok(scv && scv.classList.contains('open'));
    assert.equal(scv.querySelectorAll('[data-scv-tab]').length, 0, 'Ketik|Suara tabs must be removed');
    assert.equal(scv.querySelector('.m-qp-voice-stage'), null, 'big mic stage must be removed');
    assert.equal(scv.querySelector('#m-scv-apply'), null, 'Isi ke Form button must be removed');
    const inp = scv.querySelector('#m-scv-input');
    const micBtn = scv.querySelector('#m-scv-mic');
    const submitBtn = scv.querySelector('#m-scv-submit');
    assert.ok(inp && inp.tagName === 'TEXTAREA', '#m-scv-input must be textarea');
    assert.equal(inp.getAttribute('spellcheck'), 'false', '#m-scv-input must disable spellcheck');
    assert.equal(typeof w.rkOpenSakuPickerSheet, 'undefined', 'orphan rkOpenSakuPickerSheet must be removed');
    assert.ok(micBtn && submitBtn, 'inline mic & submit buttons must exist');
    assert.equal(submitBtn.disabled, true, 'submit disabled when input empty');

    // 1 item tx: category static, ONLY Sumber Dana is a dropdown, no hanging dot
    inp.value = 'cilok 100k bca';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(scv.querySelectorAll('[data-saku-pick="cat"]').length, 0, '1-item tx must have no cat dropdown');
    assert.equal(scv.querySelectorAll('#m-scv-preview button[data-saku-pick]').length, 1, '1-item tx has only 1 dropdown (card)');
    assert.equal(scv.querySelectorAll('.m-saku-dot').length, 0, 'no hanging dot separator');
    assert.match(scv.textContent, /Pilih BCA \(5\)/);
    inp.value = '';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));

    // Inline mic active state feeds directly into textarea & live preview
    click(micBtn);
    const activeSr = srInstances[srInstances.length - 1];
    assert.ok(micBtn.classList.contains('is-listening'));
    assert.match(scv.querySelector('#m-scv-status').textContent, /Mendengarkan… Ketuk mic untuk berhenti/i);
    activeSr.onresult({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: 'cilok 5rb' }, length: 1 }],
    });
    assert.equal(inp.value, 'cilok 5rb');
    assert.equal(submitBtn.disabled, false);
    click(micBtn);
    assert.equal(micBtn.classList.contains('is-listening'), false);

    // 2 items: 1 resolved (Dompet Utama), 1 ambiguous (5 BCA)
    inp.value = 'cilok 5rb tunai, bensin 50rb bca';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(scv.querySelectorAll('.m-qp-multi-card').length, 2);
    assert.equal(scv.querySelectorAll('[data-saku-pick="cat"]').length, 0, 'multi-item tx must have no cat dropdown');
    assert.equal(scv.querySelectorAll('#m-scv-preview button[data-saku-pick]').length, 2, 'multi-item tx has only card dropdowns');
    assert.equal(scv.querySelectorAll('.m-saku-dot').length, 0, 'no hanging dot separator in multi-item tx');
    assert.match(scv.textContent, /Pilih BCA \(5\)/);

    // Clicking submit opens filtered 5-BCA picker
    click(submitBtn);
    const cardSheet = $('m-sheet-scv-cards');
    assert.ok(cardSheet && cardSheet.classList.contains('open'));
    assert.equal(cardSheet.querySelectorAll('[data-scv-pick-card]').length, 5, 'only 5 BCA cards shown');
    assert.ok(cardSheet.querySelector('#m-scv-show-all-cards'), 'Lihat semua kartu lain link present');

    // Android Back closes picker before Tambah Cepat sheet
    assert.equal(w.rkHandleAndroidBack(), 'v2-m-sheet-scv-cards');
    assert.ok(!cardSheet.classList.contains('open'));
    assert.ok(scv.classList.contains('open'));

    // Reopen via submit & pick BCA Jajan -> auto-continues save
    click(submitBtn);
    click(cardSheet.querySelector('[data-scv-pick-card="bca-jajan"]'));
    assert.ok(!cardSheet.classList.contains('open'));
    assert.ok(!scv.classList.contains('open'));
    assert.equal(P.tx.length, 2);
    assert.equal(cashBefore - w.cardCurrentBal(w.S.cards.find((c) => c.id === 'dompet-utama'), w.S.year, P), 5000);
    assert.equal(jajanBefore - w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, P), 50000);

    // Multi-card batch group on Home & Rincian Grup shows per-item card labels
    w.renderAll();
    const homeRow = doc.querySelector('#m-recent-tx [data-mcc-batch-gid]');
    assert.ok(homeRow, 'Home shows collapsed multi-card batch group');
    assert.match(homeRow.textContent, /Cilok & 1 lainnya/i);
    assert.match(homeRow.textContent, /Dompet Utama,\s*BCA Jajan/i);
    click(homeRow);
    const bgSheet = $('m-sheet-batch-group');
    assert.ok(bgSheet && bgSheet.classList.contains('open'));
    const subTexts = Array.from(bgSheet.querySelectorAll('.m-bg-sub-row')).map((el) => el.textContent);
    assert.ok(subTexts.some((s) => /Dompet Utama/.test(s)), 'Rincian Grup lists Dompet Utama');
    assert.ok(subTexts.some((s) => /BCA Jajan/.test(s)), 'Rincian Grup lists BCA Jajan');
    w.rkCloseApkBatchGroup();

    // Undo toast restores both cards & removes 2 tx
    const toastBox = $('m-toast-box');
    assert.ok(toastBox && /Tercatat · 2 transaksi/i.test(toastBox.textContent));
    click(toastBox.querySelector('.m-toast-undo'));
    const PAfterUndo = w.kasLinked();
    assert.equal(PAfterUndo.tx.length, 0);
    assert.equal(w.cardCurrentBal(w.S.cards.find((c) => c.id === 'dompet-utama'), w.S.year, PAfterUndo), cashBefore);
    assert.equal(w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, PAfterUndo), jajanBefore);

    // 2 ambiguous BCA items with checked apply-all checkbox -> 1 tap resolves & saves both
    w.rkProtoApkKas.openCatatOverlay();
    click($('m-fsc-btn-voice'));
    inp.value = 'bensin 50rb bca, tol 20rb bca';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    click(submitBtn);
    const applyAllChk = cardSheet.querySelector('#m-scv-apply-all-bank');
    assert.ok(applyAllChk && applyAllChk.checked, 'Terapkan ke semua item BCA checkbox checked by default');
    click(cardSheet.querySelector('[data-scv-pick-card="bca-jajan"]'));
    const PAfterApplyAll = w.kasLinked();
    assert.equal(PAfterApplyAll.tx.length, 2);
    assert.ok(PAfterApplyAll.tx.every((tx) => tx.cardId === 'bca-jajan'));
    assert.equal(jajanBefore - w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, PAfterApplyAll), 70000);

    // Low balance rejection -> 0 mutation & card-specific red message
    const txLenBefore = PAfterApplyAll.tx.length;
    const jajanMid = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, PAfterApplyAll);
    w.rkProtoApkKas.openCatatOverlay();
    click($('m-fsc-btn-voice'));
    inp.value = 'sepatu 2jt bca jajan';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    click(submitBtn);
    const PAfterReject = w.kasLinked();
    assert.equal(PAfterReject.tx.length, txLenBefore, 'low balance save must not mutate P.tx');
    assert.equal(w.cardCurrentBal(w.S.cards.find((c) => c.id === 'bca-jajan'), w.S.year, PAfterReject), jajanMid, 'low balance save must not mutate card balance');
    assert.match(scv.querySelector('#m-scv-status').textContent, /Saldo BCA Jajan kurang/i);
  } finally {
    w.close();
  }
});
