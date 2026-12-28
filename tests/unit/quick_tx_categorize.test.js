'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { boot } = require('../schedule/ui.js');
const smartInput = require('../../js/core/smart-input.js');

const ROOT = path.join(__dirname, '..', '..');

const OUT_CATS = ['Makanan', 'Transport', 'Belanja', 'Tagihan rutin', 'Investasi', 'Kesehatan', 'Hiburan', 'Penginapan', 'Lainnya'];
const IN_CATS = ['Gaji', 'Bonus', 'Freelance', 'Usaha', 'Investasi', 'Hadiah', 'Refund', 'Transfer', 'Lainnya'];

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
  w.S.cards = [
    { id: 'dompet-utama', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet Utama', last4: '', bal: 500000, active: true },
  ];
  w.S.saldo = 0;
  const P = w.kasLinked();
  if (P) P.tx = [];
  w.save();
  if (typeof w.setShellMode === 'function') w.setShellMode('mobile-app');
  if (typeof w.syncUI === 'function') w.syncUI();
  if (w.localStorage) w.localStorage.removeItem('rk_tx_cat_ai_cache_v1');
  return t;
}

function openQuickTxSheet(w) {
  const fab = w.document.querySelector('#m-rk-fab');
  if (fab) fab.click();
  const optTx = w.document.querySelector('#m-fab-opt-tx');
  if (optTx) optTx.click();
  const btnVoice = w.document.querySelector('#m-fsc-btn-voice');
  if (btnVoice) btnVoice.click();
  return w.document.querySelector('#mobile-app-shell #m-sheet-catat-voice');
}

function typeQuickTx(w, val) {
  const inp = w.document.querySelector('#m-scv-input');
  assert.ok(inp, '#m-scv-input harus ada');
  inp.value = val;
  inp.dispatchEvent(new w.Event('input', { bubbles: true }));
}

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

test('1. Offline anti-halusinasi c3: dung dung tidak masuk Investasi & rule/NB normal tetap akurat', () => {
  const res = smartInput.rkParseQuickTxMulti('beli kentang Rp50.000 beli Sour Sally Rp70.000 beli dung dung Rp20.000');
  assert.equal(res.length, 3);
  assert.deepEqual(res.map((x) => x.amt), [50000, 70000, 20000]);

  const dung = res[2];
  assert.equal(dung.cat, 'Lainnya', 'beli dung dung tidak boleh halusinasi menjadi Investasi');
  assert.equal(dung.mlSource, 'fallback', 'beli dung dung wajib jatuh ke fallback saat offline');

  assert.equal(smartInput.rkParseQuickTxSingle('kopi 25rb').cat, 'Makanan');
  assert.equal(smartInput.rkParseQuickTxSingle('bensin 50rb').cat, 'Transport');
  assert.equal(smartInput.rkParseQuickTxSingle('gaji bulanan 10jt').cat, 'Gaji');
  assert.equal(smartInput.rkParseQuickTxSingle('nabung emas 500rb').cat, 'Investasi');
});

test('2. Worker /api/categorize-tx: CORS, validasi 400, 503 tanpa key, sanitasi 9/9, retry 503/429 & stop 401', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'bot', 'worker.mjs')).href);
  assert.equal(typeof mod.handleCategorizeTx, 'function');
  assert.equal(typeof mod.sanitizeCategorizePayload, 'function');
  const worker = mod.default;

  const optRes = await worker.fetch(new Request('https://example.com/api/categorize-tx', { method: 'OPTIONS' }), {});
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('access-control-allow-origin'), '*');

  const getRes = await worker.fetch(new Request('https://example.com/api/categorize-tx', { method: 'GET' }), {});
  assert.equal(getRes.status, 405);

  const badJsonRes = await mod.handleCategorizeTx(
    new Request('https://example.com/api/categorize-tx', { method: 'POST', body: '{bad' }),
    { GEMINI_API_KEY: 'secret-test' }
  );
  assert.equal(badJsonRes.status, 400);

  const badCases = [
    { items: [] },
    { items: Array.from({ length: 21 }, (_, i) => ({ idx: i, text: 'kopi', dir: '-' })) },
    { items: [{ idx: 0, text: 'kopi', dir: 'x' }] },
    { items: [{ idx: 0, text: '   ', dir: '-' }] },
  ];
  for (const bc of badCases) {
    const r = await mod.handleCategorizeTx(
      new Request('https://example.com/api/categorize-tx', { method: 'POST', body: JSON.stringify(bc) }),
      { GEMINI_API_KEY: 'secret-test' }
    );
    assert.equal(r.status, 400);
  }

  const noKeyRes = await mod.handleCategorizeTx(
    new Request('https://example.com/api/categorize-tx', {
      method: 'POST',
      body: JSON.stringify({ items: [{ idx: 0, text: 'beli kentang', dir: '-' }] }),
    }),
    {}
  );
  assert.equal(noKeyRes.status, 503);
  const noKeyJson = await noKeyRes.json();
  assert.equal(noKeyJson.fallback, true);
  assert.equal(noKeyJson.error, 'not_configured');

  const reqItems = [
    { idx: 0, text: 'kentang', dir: '-' },
    { idx: 1, text: 'crossed', dir: '-' },
    { idx: 2, text: 'langganan', dir: '-' },
    { idx: 3, text: 'endorse', dir: '+' },
    { idx: 4, text: 'wrong-in', dir: '+' },
  ];
  const sanitized = mod.sanitizeCategorizePayload({
    categories: [
      { idx: 0, category: 'Makanan' },
      { idx: 1, category: 'Gaji' },
      { idx: 2, category: 'Langganan' },
      { idx: 3, category: 'Freelance' },
      { idx: 4, category: 'Makanan' },
    ],
  }, reqItems);
  assert.deepEqual(sanitized, [
    { idx: 0, category: 'Makanan' },
    { idx: 1, category: 'Lainnya' },
    { idx: 2, category: 'Lainnya' },
    { idx: 3, category: 'Freelance' },
    { idx: 4, category: 'Lainnya' },
  ]);
  for (const s of sanitized) {
    const allowed = reqItems.find((it) => it.idx === s.idx).dir === '+' ? IN_CATS : OUT_CATS;
    assert.ok(allowed.includes(s.category));
  }

  const origFetch = globalThis.fetch;
  try {
    const calls = [];
    let attempt = 0;
    globalThis.fetch = async (url, init) => {
      attempt++;
      calls.push({ url: String(url), body: JSON.parse(init.body) });
      if (attempt === 1) return new Response('busy', { status: 503 });
      if (attempt === 2) return new Response('rate', { status: 429 });
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                categories: [
                  { idx: 0, category: 'Makanan' },
                  { idx: 1, category: 'Makanan' },
                ],
              }),
            }],
          },
        }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const longText = 'beli ' + 'x'.repeat(80);
    const okRes = await mod.handleCategorizeTx(
      new Request('https://example.com/api/categorize-tx', {
        method: 'POST',
        body: JSON.stringify({
          items: [
            { idx: 0, text: longText, dir: '-' },
            { idx: 1, text: 'beli dung dung', dir: '-' },
          ],
        }),
      }),
      { GEMINI_API_KEY: 'top-secret-key-999' }
    );
    assert.equal(okRes.status, 200);
    assert.equal(attempt, 3);
    const okJson = await okRes.json();
    assert.deepEqual(okJson, {
      ok: true,
      categories: [
        { idx: 0, category: 'Makanan' },
        { idx: 1, category: 'Makanan' },
      ],
    });
    assert.equal(calls[0].body.generationConfig.temperature, 0);
    assert.equal(calls[0].body.generationConfig.responseMimeType, 'application/json');
    assert.equal(calls[0].body.generationConfig.thinkingConfig.thinkingBudget, 0);
    assert.ok(calls[0].body.contents[0].parts[0].text.includes('x'.repeat(55)));
    assert.ok(!calls[0].body.contents[0].parts[0].text.includes('x'.repeat(65)));

    let authCalls = 0;
    globalThis.fetch = async () => {
      authCalls++;
      return new Response('unauthorized top-secret-key-999', { status: 401 });
    };
    const authRes = await mod.handleCategorizeTx(
      new Request('https://example.com/api/categorize-tx', {
        method: 'POST',
        body: JSON.stringify({ items: [{ idx: 0, text: 'kentang', dir: '-' }] }),
      }),
      { GEMINI_API_KEY: 'top-secret-key-999' }
    );
    assert.equal(authRes.status, 502);
    assert.equal(authCalls, 1);
    const authTxt = await authRes.text();
    assert.ok(!authTxt.includes('top-secret-key-999'));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('3. UI Hybrid Orchestrator: debounce 600ms, shimmer, cache 0ms, anti-race, non-blocking & silent fail', async () => {
  const { w } = await freshApkBoot();
  w.RK_RECEIPT_API_URL = 'https://rencana-bot.daffagng.workers.dev/api/scan-receipt';
  const requests = [];
  let releasePending = null;
  let nextMode = 'hold-makanan';

  w.fetch = async (url, init) => {
    const body = JSON.parse(init.body || '{}');
    requests.push({ url: String(url), body });
    if (nextMode === 'hold-makanan') {
      return new Promise((resolve) => {
        releasePending = () => resolve({
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            categories: body.items.map((it) => ({ idx: it.idx, category: 'Makanan' })),
          }),
        });
      });
    }
    if (nextMode === 'delay-hiburan') {
      return new Promise((resolve) => {
        releasePending = () => resolve({
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            categories: body.items.map((it) => ({ idx: it.idx, category: 'Hiburan' })),
          }),
        });
      });
    }
    if (nextMode === 'fail-500') {
      return { ok: false, status: 500, json: async () => ({ ok: false }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, categories: [] }),
    };
  };

  try {
    openQuickTxSheet(w);
    const sample = 'beli kentang Rp50.000 beli Sour Sally Rp70.000 beli dung dung Rp20.000';
    typeQuickTx(w, sample);

    const tagsBefore = Array.from(w.document.querySelectorAll('#m-scv-preview .m-saku-meta-tag'));
    assert.equal(tagsBefore.length, 3);
    assert.ok(tagsBefore.every((el) => el.classList.contains('is-ai-pending')), 'Semua item belum pasti harus shimmer saat menunggu AI');
    assert.equal(w.document.querySelector('#m-scv-submit').disabled, false, 'Tombol Simpan tetap aktif saat AI berjalan');

    await waitMs(700);
    assert.equal(requests.length, 1, 'Harus mengirim tepat 1 batch request');
    assert.equal(requests[0].url, 'https://rencana-bot.daffagng.workers.dev/api/categorize-tx');
    assert.deepEqual(
      Object.keys(requests[0].body.items[0]).sort(),
      ['dir', 'idx', 'text'],
      'Payload privasi hanya boleh berisi idx, text, dir'
    );

    assert.equal(typeof releasePending, 'function');
    releasePending();
    await waitMs(60);

    const tagsAfter = Array.from(w.document.querySelectorAll('#m-scv-preview .m-saku-meta-tag'));
    assert.deepEqual(tagsAfter.map((el) => el.textContent.trim()), ['Makanan', 'Makanan', 'Makanan']);
    assert.ok(tagsAfter.every((el) => !el.classList.contains('is-ai-pending')));

    const cache = JSON.parse(w.localStorage.getItem('rk_tx_cat_ai_cache_v1') || '{}');
    assert.equal(cache['-:kentang'], 'Makanan');
    assert.equal(cache['-:sour sally'], 'Makanan');
    assert.equal(cache['-:dung dung'], 'Makanan');

    // Re-input must hit local cache at 0 ms with 0 additional fetches.
    w.document.querySelector('#m-scv-clear').click();
    typeQuickTx(w, sample);
    await waitMs(700);
    assert.equal(requests.length, 1, 'Input ulang harus memakai cache tanpa fetch baru');
    assert.deepEqual(
      Array.from(w.document.querySelectorAll('#m-scv-preview .m-saku-meta-tag')).map((el) => el.textContent.trim()),
      ['Makanan', 'Makanan', 'Makanan']
    );

    // Anti-race: stale delayed response must be ignored when text changes.
    nextMode = 'delay-hiburan';
    releasePending = null;
    typeQuickTx(w, 'beli cireng Rp15.000');
    await waitMs(700);
    assert.equal(requests.length, 2);
    typeQuickTx(w, 'beli bakso Rp20.000');
    if (releasePending) releasePending();
    await waitMs(60);
    const baksoTag = w.document.querySelector('#m-scv-preview .m-saku-meta-tag');
    assert.equal(baksoTag.textContent.trim(), 'Makanan');

    // Silent failure + non-blocking submit while AI is pending.
    nextMode = 'fail-500';
    typeQuickTx(w, 'beli martabak misteri Rp35.000');
    await waitMs(700);
    const statusEl = w.document.querySelector('#m-scv-status');
    assert.ok(!statusEl || statusEl.hidden || !statusEl.textContent.trim(), 'Gagal AI harus senyap tanpa banner error');
    const P = w.kasLinked();
    const txBefore = P.tx.length;
    w.document.querySelector('#m-scv-submit').click();
    assert.equal(P.tx.length, txBefore + 1, 'Tombol Simpan tetap langsung menyimpan');
  } finally {
    w.close();
  }
});
