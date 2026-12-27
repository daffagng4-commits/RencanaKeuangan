'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot } = require('../schedule/ui.js');

const ROOT = path.resolve(__dirname, '..', '..');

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
  w.S.cards = (opts && opts.cards) || [
    { id: 'c_a', bankId: 'bca', tierId: 'bca-platinum-gpn', alias: 'Utama', last4: '4820', bal: 1000000, active: true },
    { id: 'c_b', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet', last4: '', bal: 500000, active: true },
  ];
  w.S.saldo = (opts && opts.saldo != null) ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  w.setShellMode('mobile-app');
  w.renderAll();
  return t;
}

test('1. Core normalizer, 2-layer splitter, normKas & Backup v2 preserve batchGroupId', async () => {
  const t = await freshApkBoot();
  const { w } = t;
  try {
    assert.equal(typeof w.rkNormalizeSpokenQuickText, 'function');
    assert.equal(w.rkNormalizeSpokenQuickText('186 .000'), '186.000');
    assert.equal(w.rkNormalizeSpokenQuickText('186. 000'), '186.000');
    assert.equal(w.rkNormalizeSpokenQuickText('186 ,000'), '186.000');
    assert.equal(w.rkNormalizeSpokenQuickText('1 .500 .000'), '1.500.000');
    assert.equal(w.rkNormalizeSpokenQuickText('Rp 25 .000'), 'Rp25.000');

    const parsedBill = w.parseQuickItem('netflix 186 .000 tiap 2 bulan mulai 3 Jan', 2026);
    assert.ok(parsedBill && !parsedBill.error, 'parseQuickItem should succeed');
    assert.match(parsedBill.name, /^Netflix$/i);
    assert.equal(parsedBill.price, 186000);
    assert.equal(parsedBill.n, 2);
    assert.equal(parsedBill.unit, 'bulan');

    const segs = w.rkSplitQuickMultiEntries('susu Rp25.000 lalu kopi Rp30.000 Makan ayam Rp30.000 sepeda 200.000');
    assert.equal(segs.length, 4, `expected 4 segments, got ${JSON.stringify(segs)}`);
    const amts = segs.map((s) => w.rkParseQuickTxSingle(s).amt);
    assert.deepEqual(JSON.parse(JSON.stringify(amts)), [25000, 30000, 30000, 200000]);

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
    const payload = w.rkBuildBackupPayloadV2(w.ALL);
    const jsonStr = JSON.stringify(payload);
    assert.ok(jsonStr.includes('bg-abc-out'), 'backup payload v2 must preserve batchGroupId');
  } finally {
    w.close();
  }
});

test('2. APK Tambah Cepat Transaksi, batch save, grouping, auto-close, Back stack & Desktop 1-row collapse', async () => {
  const t = await freshApkBoot();
  const { w, $, click } = t;
  const doc = w.document;
  try {
    // Force Capacitor native check true for rkHandleAndroidBack
    w.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} };

    const cardBefore = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'c_a'), w.S.year, w.kasLinked());
    w.rkProtoApkKas.openCatatOverlay();
    const voiceBtn = $('m-fsc-btn-voice');
    assert.ok(voiceBtn, '#m-fsc-btn-voice must exist');
    click(voiceBtn);

    const scv = $('m-sheet-catat-voice');
    assert.ok(scv && scv.classList.contains('open'), '#m-sheet-catat-voice must open');
    assert.equal(scv.querySelector('#m-scv-microhint'), null);
    assert.equal(scv.querySelectorAll('[data-scv-tab]').length, 2);
    assert.ok(scv.querySelector('[data-scv-tab="voice"].is-active'), 'opens on Suara tab');
    assert.equal(scv.querySelector('#m-scv-inp-wrap #m-scv-mic'), null, 'no mic button inside text input');

    // Switch to Ketik, type 2 items, verify STRICT isolation from Suara
    click(scv.querySelector('[data-scv-tab="type"]'));
    assert.ok(scv.querySelector('[data-scv-tab="type"].is-active'));
    const inp = scv.querySelector('#m-scv-input');
    const vInp = scv.querySelector('#m-scv-voice-input');
    const statusEl = scv.querySelector('#m-scv-status');
    inp.value = 'kopi 40k, ayam 20k';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(vInp.value, '', 'voice textarea must stay isolated & empty when typing in Ketik');
    assert.equal(scv.querySelectorAll('.m-qp-multi-card').length, 2, '2 preview cards on Ketik');
    assert.equal(statusEl.hidden, true, '#m-scv-status must stay hidden on Ketik tab');

    // Switch to Suara -> preview & textarea must be empty (no leakage from Ketik)
    click(scv.querySelector('[data-scv-tab="voice"]'));
    assert.ok(scv.querySelector('[data-scv-tab="voice"].is-active'));
    assert.equal(vInp.value, '', 'LIVE TRANSKRIP remains empty on Suara tab');
    assert.equal(scv.querySelectorAll('.m-qp-multi-card').length, 0, 'preview cleared on empty Suara tab');

    // Switch back to Ketik -> Ketik text & 2 preview cards remain intact
    click(scv.querySelector('[data-scv-tab="type"]'));
    assert.equal(inp.value, 'kopi 40k, ayam 20k');
    assert.equal(scv.querySelectorAll('.m-qp-multi-card').length, 2);

    // Now test 4-item batch save
    inp.value = 'susu Rp25.000 lalu kopi Rp30.000 Makan ayam Rp30.000 sepeda 200.000';
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(vInp.value, '', 'voice textarea still empty after editing Ketik');
    assert.equal(scv.querySelectorAll('.m-qp-multi-card').length, 4);

    // Source selector trigger -> bottom sheet (no pills)
    assert.equal(scv.querySelector('.m-qp-batch-pills'), null);
    const srcBtn = scv.querySelector('#m-scv-src-btn');
    assert.ok(srcBtn, '#m-scv-src-btn must exist');
    click(srcBtn);
    const srcSheet = $('m-sheet-scv-cards');
    assert.ok(srcSheet && srcSheet.classList.contains('open'), '#m-sheet-scv-cards must open');

    // Android Back closes #m-sheet-scv-cards before #m-sheet-catat-voice
    assert.equal(w.rkHandleAndroidBack(), 'v2-m-sheet-scv-cards');
    assert.ok(!srcSheet.classList.contains('open'));
    assert.ok(scv.classList.contains('open'));

    // Pick card c_a explicitly via source sheet, then save batch
    click(srcBtn);
    const pickCa = srcSheet.querySelector('[data-scv-pick-card="c_a"]');
    assert.ok(pickCa);
    click(pickCa);
    assert.ok(!srcSheet.classList.contains('open'));
    click(scv.querySelector('#m-scv-save-all'));

    const P = w.kasLinked();
    assert.equal(P.tx.length, 4, '4 transactions must be saved');
    const gid = P.tx[0].batchGroupId;
    assert.match(String(gid || ''), /^bg-.*-out$/);
    assert.ok(P.tx.every((tx) => tx.batchGroupId === gid && tx.realized === true));
    const cardAfter = w.cardCurrentBal(w.S.cards.find((c) => c.id === 'c_a'), w.S.year, w.kasLinked());
    assert.equal(cardBefore - cardAfter, 285000, 'card balance must decrease by Rp 285.000');

    // APK Home collapses into 1 row
    w.renderAll();
    const homeRows = doc.querySelectorAll('#m-recent-tx [data-mcc-batch-gid]');
    assert.equal(homeRows.length, 1, 'Home must show 1 batch group head row');
    assert.match(homeRows[0].textContent, /Susu & 3 lainnya/i);
    assert.match(homeRows[0].textContent, /4 item/i);
    assert.match(homeRows[0].textContent, /285rb|285\.000/);

    // APK All History collapses when unfiltered, ungroups when search active
    w.rkProtoApkKas.openAllHistoryOverlay();
    const histList = $('m-kas-hist-list');
    const histBatchRows = histList.querySelectorAll('[data-batch-gid]');
    assert.equal(histBatchRows.length, 1, 'All History must show 1 batch row');
    assert.equal(histBatchRows[0].children.length, 3, '.m-bg-head-row must have exactly 3 direct children for 3-col grid');
    assert.ok(histBatchRows[0].children[2].classList.contains('m-bg-hist-right'), '3rd child must be .m-bg-hist-right');
    assert.ok(histBatchRows[0].children[2].querySelector('.kas-row-amount'), '.m-bg-hist-right contains amount');
    assert.ok(histBatchRows[0].children[2].querySelector('.m-bg-chev'), '.m-bg-hist-right contains chevron');

    const searchInp = $('m-kas-search');
    searchInp.value = 'kopi';
    searchInp.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(histList.querySelectorAll('[data-batch-gid]').length, 0, 'search filter ungroups batch');
    searchInp.value = '';
    searchInp.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(histList.querySelectorAll('[data-batch-gid]').length, 1);

    // Click batch row -> #m-sheet-batch-group -> click sub-item -> #m-fs-tx
    click(histList.querySelector('[data-batch-gid]'));
    const bgSheet = $('m-sheet-batch-group');
    assert.ok(bgSheet && bgSheet.classList.contains('open'));
    assert.equal(bgSheet.querySelectorAll('.m-bg-sub-row').length, 4);
    click(bgSheet.querySelector('.m-bg-sub-row'));
    const txFs = $('m-fs-tx');
    assert.ok(txFs && (txFs.classList.contains('is-open') || txFs.classList.contains('open')));

    // Android Back layering: #m-fs-tx -> #m-sheet-batch-group -> #m-fs-all-hist
    assert.equal(w.rkHandleAndroidBack(), 'v2-fs-tx');
    assert.equal(w.rkHandleAndroidBack(), 'v2-sheet-batch-group');
    assert.equal(w.rkHandleAndroidBack(), 'v2-fs-all-hist');

    // Re-open batch group, delete 3 items leaving 1 -> auto-close & ungrouped single row
    w.rkProtoApkKas.openAllHistoryOverlay();
    click(histList.querySelector('[data-batch-gid]'));
    assert.ok(bgSheet.classList.contains('open'));
    P.tx.splice(1, 3);
    w.save();
    w.renderAll();
    w.rkRefreshBatchGroupSheetIfOpen();
    assert.ok(!bgSheet.classList.contains('open'), '#m-sheet-batch-group must auto-close when 1 item remains');
    assert.equal(histList.querySelectorAll('[data-batch-gid]').length, 0);

    // Desktop collapse check with 2-item batch group
    P.tx.push({ id: 'td2', d: '2026-12-27', t: '-', amt: 30000, cat: 'Makan & Minum', note: 'Kopi', cardId: 'c_a', realized: true, batchGroupId: gid });
    w.save();
    w.setShellMode('browser');
    w.renderAll();
    assert.equal(doc.querySelectorAll('#recent-tx-groups .is-batch-group').length, 1, 'Desktop Home collapses batch');
    assert.equal(doc.querySelectorAll('#kas-history-list .is-batch-group').length, 1, 'Desktop History collapses batch');
  } finally {
    w.close();
  }
});

test('3. APK Tambah Cepat Tagihan: 2 tabs, default Ketik, strict isolation & silent parse', async () => {
  const t = await freshApkBoot();
  const { w, $, click } = t;
  try {
    w.rkProtoApkBillOverlay.openAdd();
    const qBtn = $('m-bf-btn-quick');
    assert.ok(qBtn, '#m-bf-btn-quick must exist');
    qBtn.click();

    const qSheet = $('m-sheet-bf-quick');
    assert.ok(qSheet && qSheet.classList.contains('open'));
    assert.equal(qSheet.querySelector('#m-bf-qp-microhint'), null);
    assert.equal(qSheet.querySelectorAll('[data-bf-qtab]').length, 2);
    assert.ok(qSheet.querySelector('[data-bf-qtab="type"].is-active'), 'opens in Ketik tab');
    assert.equal(qSheet.querySelector('#m-bf-qp-inp-wrap #m-bf-qp-mic'), null, 'no mic button inside text input');

    const qIn = qSheet.querySelector('#m-qp-input');
    const vIn = qSheet.querySelector('#m-bf-qp-voice-input');
    assert.match(qIn.getAttribute('placeholder') || '', /Netflix 186rb tiap bulan,\s*WiFi 375rb tgl 10/i);

    // Strict isolation between Ketik & Suara on bill quick sheet
    qIn.value = 'Netflix 186rb tiap 2 bulan, Spotify 55rb tiap bulan';
    qIn.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(vIn.value, '', 'bill voice textarea stays empty when typing in Ketik');
    assert.equal(qSheet.querySelectorAll('.m-qp-multi-card').length, 2);

    click(qSheet.querySelector('[data-bf-qtab="voice"]'));
    assert.equal(vIn.value, '', 'bill LIVE TRANSKRIP remains empty on Suara tab');
    assert.equal(qSheet.querySelectorAll('.m-qp-multi-card').length, 0, 'bill preview empty on empty Suara tab');

    click(qSheet.querySelector('[data-bf-qtab="type"]'));
    assert.equal(qIn.value, 'Netflix 186rb tiap 2 bulan, Spotify 55rb tiap bulan');
    assert.equal(qSheet.querySelectorAll('.m-qp-multi-card').length, 2);

    // Silent STT spacing normalization test
    qIn.value = 'netflix 186 .000 tiap 2 bulan mulai 3 Jan';
    qIn.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(vIn.value, '', 'voice textarea still empty');
    const prevTxt = (qSheet.querySelector('#m-bf-qp-preview') || {}).textContent || '';
    assert.match(prevTxt, /Netflix/i);
    assert.match(prevTxt, /186\.000/);
    assert.doesNotMatch(prevTxt, /dirapikan otomatis/i);
  } finally {
    w.close();
  }
});

test('4. CSS guards for thumbnail containment, Home batch row copy/badge & History 3-col wrap', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css', 'v2-ui.css'), 'utf8');
  const srcThumbMatch = css.match(/body\[data-shell="mobile-app"\]\s+#mobile-app-shell\s+\.m-qp-src-thumb\s*\{([^}]*)\}/);
  assert.ok(srcThumbMatch, '.m-qp-src-thumb rule must exist');
  assert.match(srcThumbMatch[1], /position:\s*relative/, '.m-qp-src-thumb must have position: relative');
  assert.match(srcThumbMatch[1], /overflow:\s*hidden/, '.m-qp-src-thumb must have overflow: hidden');

  const sheetThumbMatch = css.match(/body\[data-shell="mobile-app"\]\s+#mobile-app-shell\s+#m-sheet-scv-cards\s+\.m-fs-card-thumb\s*\{([^}]*)\}/);
  assert.ok(sheetThumbMatch, '#m-sheet-scv-cards .m-fs-card-thumb rule must exist');
  assert.match(sheetThumbMatch[1], /position:\s*relative/, '#m-sheet-scv-cards .m-fs-card-thumb must have position: relative');
  assert.match(sheetThumbMatch[1], /overflow:\s*hidden/, '#m-sheet-scv-cards .m-fs-card-thumb must have overflow: hidden');

  assert.match(css, /:is\(\[data-mcc-tx\],\s*\[data-mcc-batch-gid\]\)\s+\.m-cc-tx-copy/, '.m-cc-tx-copy selector must cover [data-mcc-batch-gid]');
  const homeIcoMatch = css.match(/body\[data-shell="mobile-app"\]\s+#mobile-app-shell\s+\[data-mcc-batch-gid\]\s+\.m-cc-bill-ico\s*\{([^}]*)\}/);
  assert.ok(homeIcoMatch, '[data-mcc-batch-gid] .m-cc-bill-ico rule must exist');
  assert.match(homeIcoMatch[1], /overflow:\s*visible/, '[data-mcc-batch-gid] .m-cc-bill-ico must have overflow: visible');
});
