// Worker Cloudflare: webhook Telegram -> router -> Supabase -> balas Telegram.
import { reply } from './router.mjs';
import { reportKind, reportArg, build } from './report.mjs';
import { toPdf } from './pdf.mjs';
import { send, sendDoc } from './telegram.mjs';
import { load, save } from './store.mjs';

const allowed = (env) => String(env.MY_TG || '').split(',').map((x) => x.trim()).filter(Boolean);
const MAX_SCAN_B64 = 2800000;
const ALLOWED_SCAN_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_SCAN_CATS = new Set([
  'Makanan', 'Transport', 'Belanja', 'Tagihan rutin', 'Langganan',
  'Kesehatan', 'Pendidikan', 'Hiburan', 'Investasi', 'Penginapan', 'Lainnya',
  'Gaji', 'Bonus', 'Freelance', 'Usaha', 'Hadiah', 'Refund', 'Transfer',
]);
const ALLOWED_CATEGORIZE_OUT_CATS = [
  'Makanan', 'Transport', 'Belanja', 'Tagihan rutin',
  'Investasi', 'Kesehatan', 'Hiburan', 'Penginapan', 'Lainnya',
];
const ALLOWED_CATEGORIZE_IN_CATS = [
  'Gaji', 'Bonus', 'Freelance', 'Usaha',
  'Investasi', 'Hadiah', 'Refund', 'Transfer', 'Lainnya',
];

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
  };
}

const APK_LATEST_META_URL = 'https://github.com/daffagng4-commits/RencanaKeuangan/releases/download/apk-latest/apk-meta.json';
const APK_LATEST_DL_PREFIX = 'https://github.com/daffagng4-commits/RencanaKeuangan/releases/download/';

export function sanitizeApkLatestPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const run = Number(raw.run);
  const assetName = String(raw.assetName || '').trim();
  const dlUrl = String(raw.url || '').trim();
  if (!Number.isInteger(run) || run <= 0) return null;
  if (!/\.apk$/i.test(assetName)) return null;
  if (!dlUrl.startsWith(APK_LATEST_DL_PREFIX)) return null;
  const vc = Number(raw.versionCode);
  return {
    run,
    sha: String(raw.sha || '').trim().slice(0, 16),
    versionCode: Number.isInteger(vc) && vc > 0 ? vc : run,
    builtAt: String(raw.builtAt || '').trim().slice(0, 40),
    sha256: String(raw.sha256 || '').trim().slice(0, 128),
    msg: String(raw.msg || '').trim().slice(0, 200),
    assetName: assetName.slice(0, 120),
    url: dlUrl,
  };
}

export async function handleApkLatest(req) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'GET') return jsonResp({ ok: false, error: 'method_not_allowed', status: 405 }, 405);
  const signal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
    ? AbortSignal.timeout(6000)
    : undefined;
  let resp;
  try {
    resp = await fetch(APK_LATEST_META_URL, {
      method: 'GET',
      redirect: 'follow',
      signal,
      headers: { accept: 'application/json' },
      cf: { cacheTtl: 60, cacheEverything: true },
    });
  } catch (err) {
    const isTimeout = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return jsonResp({ ok: false, error: isTimeout ? 'upstream_timeout' : 'network_error', status: 502 }, 502);
  }
  if (!resp || !resp.ok) {
    const st = resp ? resp.status : 502;
    if (st === 404) return jsonResp({ ok: false, error: 'not_found', status: 404 }, 404);
    return jsonResp({ ok: false, error: 'upstream_' + st, status: 502 }, 502);
  }
  const raw = await resp.json().catch(() => null);
  const data = sanitizeApkLatestPayload(raw);
  if (!data) return jsonResp({ ok: false, error: 'invalid_meta', status: 502 }, 502);
  return new Response(JSON.stringify({ ok: true, data }), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=60',
      ...corsHeaders(),
    },
  });
}

function jsonResp(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders() },
  });
}

function parseLooseJson(rawText) {
  const txt = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const i0 = txt.indexOf('{');
  const i1 = txt.lastIndexOf('}');
  if (i0 < 0 || i1 <= i0) return null;
  try {
    return JSON.parse(txt.slice(i0, i1 + 1));
  } catch (_) {
    return null;
  }
}

export function sanitizeReceiptPayload(raw, activeYear) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const dir = src.dir === '+' ? '+' : '-';
  const total = Math.max(0, Math.round(Number(src.total) || 0));
  const year = Number(activeYear) || new Date().getUTCFullYear();
  const rawDate = String(src.date || '').slice(0, 10);
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && Number(rawDate.slice(0, 4)) === year;
  const cat = ALLOWED_SCAN_CATS.has(src.category) ? src.category : (dir === '+' ? 'Lainnya' : 'Belanja');
  const items = Array.isArray(src.items)
    ? src.items
        .map((it) => ({
          name: String((it && it.name) || '').trim().slice(0, 48),
          qty: String((it && it.qty) || '').trim().slice(0, 24),
          unitPrice: Math.max(0, Math.round(Number(it && it.unitPrice) || 0)),
          amt: Math.max(0, Math.round(Number(it && it.amt) || 0)),
        }))
        .filter((it) => it.name && it.amt > 0)
        .slice(0, 40)
    : [];
  const discount = Math.max(0, Math.round(Number(src.discount) || 0));
  let tax = Math.max(0, Math.round(Number(src.tax) || 0));
  if (tax > 0 && items.length > 0 && total > 0) {
    const itemsSum = items.reduce((acc, it) => acc + it.amt, 0);
    if (itemsSum === total) tax = 0;
  }
  return {
    merchant: String(src.merchant || 'Struk Belanja').trim().slice(0, 40) || 'Struk Belanja',
    total,
    discount,
    tax,
    dir,
    date: dateOk ? rawDate : '',
    category: cat,
    note: String(src.note || '').trim().slice(0, 80),
    paymentHint: String(src.paymentHint || '').trim().slice(0, 32),
    items,
  };
}

function supportsThinkingBudget(model) {
  return !/^gemini-2\.0\b/i.test(String(model || '').trim());
}

function buildGeminiReceiptRequest(imageBase64, mimeType, activeYear, model) {
  const prompt =
    'Ekstrak data struk/nota Indonesia ke JSON ketat tanpa markdown. ' +
    'Format: {"merchant":string,"total":number,"discount":number,"tax":number,"dir":"-"|"+","date":"YYYY-MM-DD","category":string,"note":string,"paymentHint":string,"items":[{"name":string,"qty":string,"unitPrice":number,"amt":number}]}. ' +
    'merchant adalah nama toko/bengkel di header (bukan alamat jalan). ' +
    'total adalah grand total akhir yang dibayar (integer Rupiah). Tahun aktif: ' + activeYear + '. ' +
    'discount adalah total seluruh potongan/diskon/promo/voucher yang tertulis eksplisit di struk (integer Rupiah >= 0); jika tidak tertulis wajib 0, dilarang menghitung dari selisih angka. ' +
    'tax adalah total pajak tambahan/PB1/service charge di luar harga item yang tertulis eksplisit di struk (integer Rupiah >= 0); wajib abaikan DPP/PPN inklusif (harga item sudah termasuk PPN); jika tidak tertulis wajib 0. ' +
    'dir wajib "-" untuk semua struk belanja/pembelian/pembayaran; gunakan "+" hanya jika bukti uang masuk/refund/gaji. ' +
    'category pilih dari: Makanan, Transport (bengkel/servis/oli/spare part/BBM), Belanja (minimarket), Tagihan rutin, Langganan, Kesehatan, Pendidikan, Hiburan, Investasi, Penginapan, Lainnya. ' +
    'paymentHint diisi nama bank/e-wallet/Tunai jika tertulis (mis. "BCA", "Mandiri", "Tunai"). ' +
    'items memuat semua baris barang/jasa dengan amt integer Rupiah.';
  const generationConfig = { responseMimeType: 'application/json', temperature: 0.1 };
  if (supportsThinkingBudget(model)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }
  return {
    contents: [{
      parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: imageBase64 } },
      ],
    }],
    generationConfig,
  };
}

function buildGeminiModelCandidates(env) {
  const raw = [
    env && env.GEMINI_MODEL,
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-flash-latest',
  ];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const m = String(item || '').trim();
    if (!m || seen.has(m)) continue;
    seen.add(m);
    out.push(m);
  }
  return out;
}

function isRetryableGeminiStatus(status, errText) {
  if (status === 401 || status === 403) return false;
  if (status === 404 || status === 429 || (status >= 500 && status <= 599)) return true;
  if (status !== 400) return false;
  return /not\s*found|invalid\s*model|unsupported|models\/|thinkingConfig|thinking_budget/i.test(String(errText || ''));
}

async function callGeminiWithFallback(rawB64, mimeType, activeYear, env) {
  const candidates = buildGeminiModelCandidates(env);
  const perModelMs = Math.max(50, Math.min(15000, Number(env && env.GEMINI_TIMEOUT_MS) || 7000));
  const modelTried = [];
  let lastErr = 'upstream_error';
  let lastStatus = 502;
  for (const model of candidates) {
    modelTried.push(model);
    const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    const payload = JSON.stringify(buildGeminiReceiptRequest(rawB64, mimeType, activeYear, model));
    const signal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
      ? AbortSignal.timeout(perModelMs)
      : undefined;
    let r;
    try {
      r = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: payload,
        signal,
      });
    } catch (err) {
      if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        lastErr = 'upstream_timeout';
        lastStatus = 504;
        continue;
      }
      return { ok: false, error: 'network_error', modelTried, upstreamStatus: 0 };
    }
    if (!r.ok) {
      const errText = typeof r.text === 'function' ? await r.text().catch(() => '') : '';
      lastErr = 'upstream_' + r.status;
      lastStatus = r.status;
      if (isRetryableGeminiStatus(r.status, errText)) continue;
      return { ok: false, error: lastErr, modelTried, upstreamStatus: lastStatus };
    }
    const j = await r.json().catch(() => null);
    const rawText = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
    const parsed = parseLooseJson(rawText);
    if (!parsed) {
      lastErr = 'invalid_ai_json';
      lastStatus = r.status;
      continue;
    }
    return { ok: true, data: sanitizeReceiptPayload(parsed, activeYear) };
  }
  return { ok: false, error: lastErr, modelTried, upstreamStatus: lastStatus };
}

export async function handleScanReceipt(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return jsonResp({ ok: false, error: 'method_not_allowed' }, 405);
  let body;
  try {
    body = await req.json();
  } catch (_) {
    return jsonResp({ ok: false, error: 'bad_json' }, 400);
  }
  const rawB64 = String((body && body.imageBase64) || '').replace(/^data:[^;]+;base64,/i, '').trim();
  const mimeType = String((body && body.mimeType) || 'image/jpeg').trim().toLowerCase();
  if (!rawB64 || rawB64.length > MAX_SCAN_B64 || !ALLOWED_SCAN_MIME.has(mimeType)) {
    return jsonResp({ ok: false, error: 'invalid_image' }, 400);
  }
  if (!env.GEMINI_API_KEY) {
    return jsonResp({ ok: false, fallback: true, error: 'not_configured' }, 503);
  }
  const activeYear = Number(body && body.activeYear) || new Date().getUTCFullYear();
  const res = await callGeminiWithFallback(rawB64, mimeType, activeYear, env);
  if (!res.ok) {
    return jsonResp({
      ok: false,
      fallback: true,
      error: res.error,
      modelTried: res.modelTried,
      upstreamStatus: res.upstreamStatus,
    }, 502);
  }
  return jsonResp({ ok: true, data: res.data }, 200);
}

export function sanitizeCategorizePayload(raw, reqItems) {
  const list = raw && Array.isArray(raw.categories) ? raw.categories : [];
  const byIdx = new Map();
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const idx = Number(entry.idx);
    if (!Number.isInteger(idx)) continue;
    byIdx.set(idx, String(entry.category || '').trim().toLowerCase());
  }
  return reqItems.map((it) => {
    const allowedList = it.dir === '+' ? ALLOWED_CATEGORIZE_IN_CATS : ALLOWED_CATEGORIZE_OUT_CATS;
    const cand = byIdx.get(it.idx) || '';
    const match = allowedList.find((c) => c.toLowerCase() === cand);
    return { idx: it.idx, category: match || 'Lainnya' };
  });
}

function buildGeminiCategorizeRequest(items, model) {
  const prompt =
    'Klasifikasikan setiap transaksi singkat Indonesia ke JSON ketat tanpa markdown. ' +
    'Format: {"categories":[{"idx":number,"category":string}]}. ' +
    'Untuk dir:"-" pilih tepat 1 dari: ' + ALLOWED_CATEGORIZE_OUT_CATS.join(', ') + '. ' +
    'Seluruh makanan, minuman, jajanan, es krim, dessert, yogurt, bahan pangan siap konsumsi, dan brand kuliner/F&B (seperti kentang, Sour Sally, es dung dung, Mixue, kopi) wajib masuk "Makanan". ' +
    'Untuk dir:"+" pilih tepat 1 dari: ' + ALLOWED_CATEGORIZE_IN_CATS.join(', ') + '. ' +
    'Input: ' + JSON.stringify(items);
  const generationConfig = { responseMimeType: 'application/json', temperature: 0 };
  if (supportsThinkingBudget(model)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }
  return { contents: [{ parts: [{ text: prompt }] }], generationConfig };
}

async function callGeminiCategorizeWithFallback(items, env) {
  const candidates = buildGeminiModelCandidates(env);
  const perModelMs = Math.max(50, Math.min(10000, Number(env && env.GEMINI_CAT_TIMEOUT_MS) || 2500));
  const modelTried = [];
  let lastErr = 'upstream_error';
  let lastStatus = 502;
  for (const model of candidates) {
    modelTried.push(model);
    const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    const payload = JSON.stringify(buildGeminiCategorizeRequest(items, model));
    const signal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
      ? AbortSignal.timeout(perModelMs)
      : undefined;
    let r;
    try {
      r = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: payload,
        signal,
      });
    } catch (err) {
      if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        lastErr = 'upstream_timeout';
        lastStatus = 504;
        continue;
      }
      return { ok: false, error: 'network_error', modelTried, upstreamStatus: 0 };
    }
    if (!r.ok) {
      const errText = typeof r.text === 'function' ? await r.text().catch(() => '') : '';
      lastErr = 'upstream_' + r.status;
      lastStatus = r.status;
      if (isRetryableGeminiStatus(r.status, errText)) continue;
      return { ok: false, error: lastErr, modelTried, upstreamStatus: lastStatus };
    }
    const j = await r.json().catch(() => null);
    const rawText = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
    const parsed = parseLooseJson(rawText);
    if (!parsed || !Array.isArray(parsed.categories)) {
      lastErr = 'invalid_ai_json';
      lastStatus = r.status;
      continue;
    }
    return { ok: true, categories: sanitizeCategorizePayload(parsed, items) };
  }
  return { ok: false, error: lastErr, modelTried, upstreamStatus: lastStatus };
}

function normalizeCategorizeItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 20) return null;
  const out = [];
  for (const it of rawItems) {
    if (!it || typeof it !== 'object') return null;
    const idx = Number(it.idx);
    const dir = it.dir === '+' ? '+' : (it.dir === '-' ? '-' : '');
    const text = String(it.text || '').trim().slice(0, 60);
    if (!Number.isInteger(idx) || idx < 0 || !dir || !text) return null;
    out.push({ idx, text, dir });
  }
  return out;
}

export async function handleCategorizeTx(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return jsonResp({ ok: false, error: 'method_not_allowed' }, 405);
  let body;
  try {
    body = await req.json();
  } catch (_) {
    return jsonResp({ ok: false, error: 'bad_json' }, 400);
  }
  const items = normalizeCategorizeItems(body && body.items);
  if (!items) return jsonResp({ ok: false, error: 'invalid_items' }, 400);
  if (!env || !env.GEMINI_API_KEY) {
    return jsonResp({ ok: false, fallback: true, error: 'not_configured' }, 503);
  }
  const res = await callGeminiCategorizeWithFallback(items, env);
  if (!res.ok) {
    return jsonResp({
      ok: false,
      fallback: true,
      error: res.error,
      modelTried: res.modelTried,
      upstreamStatus: res.upstreamStatus,
    }, 502);
  }
  return jsonResp({ ok: true, categories: res.categories }, 200);
}

// Secret yang ditempel lewat prompt sering membawa spasi/baris baru; rapikan sekali di sini.
function clean(raw) {
  const e = {};
  for (const k of Object.keys(raw || {})) {
    let v = raw[k];
    if (typeof v === 'string') {
      v = v.trim();
      if (k === 'SB_URL') v = v.replace(/\/+$/, '');
    }
    e[k] = v;
  }
  return e;
}

async function kirimLaporan(env, chatId, kind, arg) {
  const row = await load(env);
  const rep = build(kind, arg, row.data);
  if (rep.error) return send(env, chatId, '⚠️ ' + rep.error);
  const bytes = await toPdf(rep);
  return sendDoc(env, chatId, rep.filename, bytes, rep.title + ' — ' + rep.subtitle);
}

export default {
  async fetch(req, env) {
    env = clean(env);
    const url = new URL(req.url);
    if (url.pathname === '/api/scan-receipt') return handleScanReceipt(req, env);
    if (url.pathname === '/api/categorize-tx') return handleCategorizeTx(req, env);
    if (url.pathname === '/api/apk-latest') return handleApkLatest(req);
    if (req.method === 'GET') {
      // Diagnosa cepat: buka URL worker di browser. Nilai token tidak ditampilkan, hanya ada/kosong.
      const has = (k) => (env[k] ? 'ada' : 'KOSONG');
      const flags =
        'TG_TOKEN=' + has('TG_TOKEN') + '\n' +
        'TG_SECRET=' + has('TG_SECRET') + '\n' +
        'MY_TG=' + (env.MY_TG || 'KOSONG') + '\n' +
        'SB_URL=' + has('SB_URL') + '\n' +
        'SB_KEY=' + has('SB_KEY') + '\n' +
        'GEMINI_API_KEY=' + has('GEMINI_API_KEY') + '\n';
      if (url.pathname !== '/diag') return new Response('rencana-bot ok\n' + flags);

      const out = [flags];
      try {
        const r = await fetch('https://api.telegram.org/bot' + (env.TG_TOKEN || '') + '/getMe');
        const j = await r.json().catch(() => ({ ok: false }));
        out.push('getMe=' + (j.ok ? 'ok @' + j.result.username : 'GAGAL ' + (j.error_code || r.status) + ' ' + (j.description || '')));
      } catch (e) {
        out.push('getMe=ERROR ' + e.message);
      }
      try {
        const row = await load(env);
        out.push('rk_state=ok rev=' + row.rev + ' user=' + row.user_id);
      } catch (e) {
        out.push('rk_state=GAGAL ' + e.message);
      }
      return new Response(out.join('\n'));
    }

    if (url.pathname !== '/tg') return new Response('not found', { status: 404 });
    if (env.TG_SECRET && req.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET)
      return new Response('forbidden', { status: 403 });

    let up;
    try {
      up = await req.json();
    } catch (e) {
      return new Response('bad json', { status: 400 });
    }

    const msg = up.message || up.edited_message;
    const chatId = msg && msg.chat && msg.chat.id;
    const text = msg && typeof msg.text === 'string' ? msg.text : '';
    // Selalu 200 supaya Telegram tidak mengulang kirim; kesalahan dilaporkan lewat chat.
    if (!chatId || !text) return new Response('ok');

    if (!allowed(env).includes(String(chatId))) {
      console.error('chat ditolak:', chatId, 'MY_TG=', env.MY_TG);
      await send(env, chatId, '🚫 Bot ini privat. Chat id Anda: ' + chatId);
      return new Response('ok');
    }

    try {
      const kind = reportKind(text);
      if (kind) {
        await kirimLaporan(env, chatId, kind, reportArg(text));
        return new Response('ok');
      }

      const row = await load(env);
      const res = reply(text, row.data);
      let note = '';
      if (res.changed) {
        const w = await save(env, row, row.data);
        note = w.ok ? '' : '\n\n⚠️ Data tidak tersimpan: web sedang mengubah data lain. Coba lagi.';
      }
      await send(env, chatId, res.text + note);
    } catch (e) {
      await send(env, chatId, '⚠️ Error: ' + (e && e.message ? e.message : String(e)));
    }
    return new Response('ok');
  },

  // Cron tgl 1: laporan bulanan bulan lalu dikirim otomatis.
  async scheduled(event, env) {
    const chat = allowed(env)[0];
    if (!chat) return;
    const now = new Date();
    const slip = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    await kirimLaporan(env, chat, 'bulanan', String(slip.getUTCMonth() + 1));
  },
};
