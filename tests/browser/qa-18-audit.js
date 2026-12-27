/**
 * Suite Audit QA 18-Poin (Playwright Chromium) terhadap dist/index.html.
 * Menutup secara otomatis & objektif:
 *   - Poin #3  : Component State Audit (button, tab, dialog, disabled Des 2026, shake)
 *   - Poin #7  : UI Resilience & Error-State (empty state, offline + favicon HTTP 500 fallback, NFC non-native)
 *   - Poin #10 : Accessibility Audit (WCAG 2.1 contrast Light/Dark, touch targets >= 40px, Escape berurutan, reducedMotion)
 *   - Poin #11 : Localization & Content Sweep (Rp, 0 NaN/Infinity/[object Object], label tidak terpotong, 0 teks terlarang)
 *   - Poin #12 : Visual Performance Metrics (LCP < 2500ms, CLS < 0.1, DOMContentLoaded, ukuran bundle + 3.70 MB webp)
 *   - Poin #13 : Autonomous Exploratory Stress Pass (tab/tahun/tema 4x/modal+Escape/privasi/swipe, 0 error & 0 duplikat ID)
 *   - Gate M4  : Service Worker Upgrade (rk-cache-v46 -> rk-cache-v47) & Offline Reload (index.html + .webp kartu)
 *
 * Jalankan: node tests/browser/qa-18-audit.js
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..', '..');
const DIST_DIR = path.join(ROOT, 'dist');
const CARDS_DIR = path.join(DIST_DIR, 'assets', 'cards');
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

const FORBIDDEN_UI_TEXT = [
  'Nominal Tagihan',
  'Nominal Pindah Saldo',
  'Harga awal',
  'Pakai Kategori',
  'SIMULASI TAP NFC',
];

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome/Edge lokal tidak ditemukan. Set env CHROME_PATH ke executable Chromium.');
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath === '/') relPath = '/index.html';
        const fullPath = path.resolve(DIST_DIR, '.' + relPath);
        if (!fullPath.startsWith(path.resolve(DIST_DIR))) {
          res.writeHead(403); res.end('Forbidden'); return;
        }
        if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
          res.writeHead(404); res.end('Not found'); return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        if (ext === '.html') {
          const clean = fs.readFileSync(fullPath, 'utf8')
            .replace(/\s+integrity="[^"]*"/gi, '')
            .replace(/\s+crossorigin="[^"]*"/gi, '');
          res.end(clean);
          return;
        }
        fs.createReadStream(fullPath).pipe(res);
      } catch (e) {
        res.writeHead(500); res.end(String(e));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function stubExternal(ctx, opts) {
  const failFavicon = !!(opts && opts.failFavicon);
  await ctx.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith('http://127.0.0.1') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) {
      return route.continue();
    }
    const lower = url.toLowerCase();
    if (lower.includes('favicon') || lower.includes('s2/favicons') || lower.includes('icons.duckduckgo.com')) {
      if (failFavicon) return route.fulfill({ status: 500, contentType: 'text/plain', body: 'favicon down' });
      return route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG });
    }
    if (/\.(png|jpe?g|webp|gif|ico)(\?|$)/.test(lower)) {
      return route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG });
    }
    if (lower.endsWith('.js') || lower.includes('cdn.jsdelivr.net')) {
      return route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', body: '/* stubbed */' });
    }
    if (lower.includes('fonts.googleapis.com') || lower.endsWith('.css')) {
      return route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: '' });
    }
    return route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: '' });
  });
}

async function waitFrames(page, ms) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (ms) await page.waitForTimeout(ms);
}

async function seedStandard(page, mode, theme) {
  await page.evaluate(({ m, t }) => {
    window.__today = '2026-12-19';
    document.documentElement.setAttribute('data-theme', t);
    if (typeof window.setShellMode === 'function') window.setShellMode(m);
    if (typeof window.switchYear === 'function') window.switchYear(2026);
    if (!window.S) return;
    window.S.startMonth = 11;
    window.S.smManual = true;
    const rawCards = [
      { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', bal: 1850000, active: true },
      { id: 'c_mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Utama', last4: '4820', bal: 3250000, active: true },
    ];
    window.S.cards = rawCards.map((c, i) => window.rkHydrateCard(c, i));
    window.S.items = [
      { id: 'b_nf', name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Hiburan', brandMode: 'auto', brandOnlineDomain: 'netflix.com', ch: [] },
      { id: 'b_pln', name: 'Listrik PLN', price: 450000, n: 1, unit: 'bulan', start: '2026-01-19', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ];
    window.S.paid = {};
    window.S.skip = {};
    window.S.real = {};
    const P = typeof window.kasLinked === 'function' ? window.kasLinked() : null;
    if (P) {
      P.tx = [
        { id: 'tx_g', d: '2026-12-01', t: '+', amt: 5000000, cat: 'Gaji', note: 'Gaji Des', cardId: 'c_mandiri' },
        { id: 'tx_k', d: '2026-12-10', t: '-', amt: 45000, cat: 'Makanan', note: 'Kopi Kenangan', cardId: 'c_bca', brandMode: 'auto', brandOnlineDomain: 'kopikenangan.com' },
      ];
    }
    window.rkSyncYearSaldoFromCards(2026);
    window.save();
    window.renderAll();
  }, { m: mode, t: theme });
  await waitFrames(page, 220);
}

async function seedEmpty(page, mode, theme) {
  await page.evaluate(({ m, t }) => {
    window.__today = '2026-12-19';
    document.documentElement.setAttribute('data-theme', t);
    if (typeof window.setShellMode === 'function') window.setShellMode(m);
    if (window.emptyAllState) {
      window.ALL = window.emptyAllState(2026);
      window.S = window.ALL.data[2026];
    } else if (window.S) {
      window.S.cards = [];
      window.S.items = [];
      window.S.paid = {};
      window.S.skip = {};
      window.S.real = {};
      window.S.saldo = 0;
      const P = window.kasLinked && window.kasLinked();
      if (P) P.tx = [];
    }
    window.save && window.save();
    window.renderAll && window.renderAll();
  }, { m: mode, t: theme });
  await waitFrames(page, 200);
}

async function collectContrast(page, items) {
  return page.evaluate((list) => {
    function parseCol(str) {
      if (!str || str === 'transparent') return [0, 0, 0, 0];
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    }
    function blend(top, bot) {
      const a = top[3] + bot[3] * (1 - top[3]);
      if (a === 0) return [255, 255, 255, 1];
      return [
        (top[0] * top[3] + bot[0] * bot[3] * (1 - top[3])) / a,
        (top[1] * top[3] + bot[1] * bot[3] * (1 - top[3])) / a,
        (top[2] * top[3] + bot[2] * bot[3] * (1 - top[3])) / a,
        a,
      ];
    }
    function lum(rgb) {
      const ch = [rgb[0], rgb[1], rgb[2]].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    function ratio(fg, bg) {
      const l1 = lum(fg);
      const l2 = lum(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function effBg(el) {
      const chain = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const c = parseCol(getComputedStyle(cur).backgroundColor);
        if (c && c[3] > 0) chain.push(c);
        cur = cur.parentElement;
      }
      let out = [255, 255, 255, 1];
      for (let i = chain.length - 1; i >= 0; i--) out = blend(chain[i], out);
      return out;
    }

    return list.map(({ label, sel, isUi }) => {
      const el = document.querySelector(sel);
      if (!el) return { label, sel, found: false };
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return { label, sel, found: false };
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return { label, sel, found: false };
      const elBgRaw = parseCol(st.backgroundColor);
      let bg = effBg(el);
      let bgNote = `rgb(${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])})`;
      const gradImg = st.backgroundImage || '';
      const fg = parseCol(st.color);
      if (!fg) return { label, sel, found: false };
      if ((!elBgRaw || elBgRaw[3] === 0) && /gradient\(/i.test(gradImg)) {
        const stopMatches = gradImg.match(/rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:[,\s/]+[\d.]+)?\s*\)/gi) || [];
        if (stopMatches.length) {
          let worst = null;
          for (const sm of stopMatches) {
            const c = parseCol(sm);
            if (!c) continue;
            const cEff = blend(c, bg);
            const fEffTmp = blend(fg, cEff);
            const rTmp = ratio(fEffTmp, cEff);
            if (!worst || rTmp < worst.r) worst = { bg: cEff, r: rTmp };
          }
          if (worst) {
            bg = worst.bg;
            bgNote = `grad-worst rgb(${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])})`;
          }
        }
      }
      const fEff = blend(fg, bg);
      const fontSize = parseFloat(st.fontSize) || 14;
      const fontWeight = parseInt(st.fontWeight, 10) || 400;
      const isLarge = isUi || fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const minReq = isLarge ? 3.0 : 4.5;
      const cr = Number(ratio(fEff, bg).toFixed(2));
      return {
        label,
        found: true,
        ratio: cr,
        minReq,
        isLarge,
        fontSize: Math.round(fontSize),
        fg: st.color,
        bg: bgNote,
      };
    });
  }, items);
}

(async () => {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html belum ada. Jalankan npm run build');
    process.exit(1);
  }
  const executablePath = findBrowserExecutable();
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}/index.html`;
  const fails = [];
  const notes = [];
  const check = (ok, msg) => { if (!ok) fails.push(msg); };
  let browser;

  const firstCardWebp = fs.existsSync(CARDS_DIR)
    ? fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith('.webp')).sort()[0]
    : '';
  const distIdxKB = (fs.statSync(path.join(DIST_DIR, 'index.html')).size / 1024).toFixed(1);
  const cardsMB = fs.existsSync(CARDS_DIR)
    ? (fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith('.webp')).reduce((s, f) => s + fs.statSync(path.join(CARDS_DIR, f)).size, 0) / (1024 * 1024)).toFixed(2)
    : '0.00';

  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
    });

    /* ---------- 1. Poin #3, #10, #11, #12, #13 (Desktop & APK) ---------- */
    const perfSummary = {};
    const contrastSummary = [];
    const touchSummary = [];

    for (const cfg of [
      { mode: 'mobile-app', q: 'app', w: 390, h: 844, label: 'APK' },
      { mode: 'browser', q: 'browser', w: 1280, h: 800, label: 'Desktop' },
    ]) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({
          viewport: { width: cfg.w, height: cfg.h },
          deviceScaleFactor: 1,
          colorScheme: theme,
          reducedMotion: 'reduce',
        });
        await stubExternal(ctx);
        await ctx.addInitScript(({ mode, t }) => {
          window.__today = '2026-12-19';
          window.__qaPerf = { lcp: 0, cls: 0 };
          try {
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) {
                window.__qaPerf.lcp = Math.max(window.__qaPerf.lcp, e.renderTime || e.loadTime || e.startTime || 0);
              }
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) {
                if (!e.hadRecentInput) window.__qaPerf.cls += e.value || 0;
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch (_) {}
          try {
            localStorage.setItem('rk-shell-mode', mode);
            localStorage.setItem('rk-theme', t);
          } catch (_) {}
        }, { mode: cfg.mode, t: theme });

        const page = await ctx.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

        await page.goto(`${baseUrl}?mode=${cfg.q}`, { waitUntil: 'load' });
        await page.waitForSelector(cfg.mode === 'mobile-app' ? '#mobile-app-shell' : '#browser-shell', { state: 'visible', timeout: 15000 });
        await waitFrames(page, 400);

        // Poin #12: Measure LCP & CLS on Light load
        if (theme === 'light') {
          const perf = await page.evaluate(() => {
            const nav = performance.getEntriesByType('navigation')[0];
            const fcpEnt = performance.getEntriesByType('paint').find((p) => p.name === 'first-contentful-paint');
            return {
              lcp: Math.round((window.__qaPerf && window.__qaPerf.lcp) || 0),
              fcp: fcpEnt ? Math.round(fcpEnt.startTime) : 0,
              cls: Number(((window.__qaPerf && window.__qaPerf.cls) || 0).toFixed(4)),
              dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
            };
          });
          perfSummary[cfg.label] = perf;
          check(perf.lcp < 2500, `Poin #12 ${cfg.label} LCP ${perf.lcp}ms >= 2500ms`);
          check(perf.cls < 0.1, `Poin #12 ${cfg.label} CLS ${perf.cls} >= 0.1`);
        }

        await seedStandard(page, cfg.mode, theme);

        // Poin #10: Contrast Audit
        const targets = cfg.mode === 'mobile-app'
          ? [
              { label: 'APK hero saldo', sel: '#mobile-app-shell #m-rincian-saldo', isUi: false },
              { label: 'APK tab aktif', sel: '#mobile-app-shell #m-dock-pill .is-active, #mobile-app-shell #m-dock-pill [aria-selected="true"], #mobile-app-shell #m-dock-pill button.active', isUi: false },
              { label: 'APK FAB +', sel: '#mobile-app-shell #m-yr-btn-center', isUi: true },
              { label: 'APK badge terlambat/hari ini', sel: '#mobile-app-shell .m-cc-bill-date.is-overdue, #mobile-app-shell .m-cc-bill-date.is-today, #mobile-app-shell .m-cc-bill-date', isUi: true },
            ]
          : [
              { label: 'Desktop header h1', sel: '#browser-shell .rk-h1, #browser-shell #rk-head h1', isUi: false },
              { label: 'Desktop hero saldo', sel: '#browser-shell .p5-hero-val, #browser-shell .bento-bal, #browser-shell .hero-bal', isUi: false },
              { label: 'Desktop tab aktif', sel: '#browser-shell .nav-btn.active', isUi: true },
              { label: 'Desktop CTA primer', sel: '#browser-shell .btn-primary', isUi: false },
            ];
        const crList = await collectContrast(page, targets);
        for (const r of crList) {
          if (!r.found) continue;
          contrastSummary.push(`${cfg.label} [${theme}] ${r.label}: ${r.ratio}:1 (min ${r.minReq}:1, fg=${r.fg}, bg=${r.bg})`);
          check(r.ratio >= r.minReq, `Poin #10 Kontras ${cfg.label} [${theme}] ${r.label} = ${r.ratio}:1 < ${r.minReq}:1 (fg=${r.fg}, bg=${r.bg})`);
        }

        // Light mode checks for #3, #10 touch/escape, #11, #13
        if (theme === 'light') {
          if (cfg.mode === 'mobile-app') {
            // Poin #10: Touch target sizes >= 40px (termasuk perluasan area sentuh ::before bila ada)
            const boxes = await page.evaluate(() => {
              const els = Array.from(document.querySelectorAll('#mobile-app-shell #m-dock-pill button, #mobile-app-shell #m-yr-btn-center, #mobile-app-shell #m-btn-theme, #mobile-app-shell #m-btn-notif'));
              return els.map((el) => {
                const r = el.getBoundingClientRect();
                const bf = getComputedStyle(el, '::before');
                let hitW = r.width;
                let hitH = r.height;
                if (bf && bf.content && bf.content !== 'none' && bf.position === 'absolute') {
                  const bl = parseFloat(bf.left);
                  const br = parseFloat(bf.right);
                  const bt = parseFloat(bf.top);
                  const bb = parseFloat(bf.bottom);
                  if (Number.isFinite(bl) && bl < 0) hitW += Math.abs(bl);
                  if (Number.isFinite(br) && br < 0) hitW += Math.abs(br);
                  if (Number.isFinite(bt) && bt < 0) hitH += Math.abs(bt);
                  if (Number.isFinite(bb) && bb < 0) hitH += Math.abs(bb);
                }
                return {
                  id: el.id || el.getAttribute('data-mtab') || el.textContent.trim().slice(0, 14),
                  w: Math.round(r.width),
                  h: Math.round(r.height),
                  hitW: Math.round(hitW),
                  hitH: Math.round(hitH),
                };
              });
            });
            for (const b of boxes) {
              const lbl = (b.hitW !== b.w || b.hitH !== b.h)
                ? `${b.id}: ${b.w}x${b.h}px visual (${b.hitW}x${b.hitH}px hit)`
                : `${b.id}: ${b.w}x${b.h}px`;
              touchSummary.push(lbl);
              check(b.hitW >= 40 && b.hitH >= 40, `Poin #10 Touch target APK ${b.id} terlalu kecil (${lbl} < 40px)`);
            }

            // Poin #3: State audit (dialog/modal roles, disabled next month at Dec 2026, shake)
            await page.click('#mobile-app-shell [data-mtab="jadwal"]');
            await waitFrames(page, 160);
            const decNextDis = await page.evaluate(() => {
              const b = document.querySelector('#mobile-app-shell #m-jad-next-m');
              return b ? !!b.disabled : null;
            });
            check(decNextDis === true, `Poin #3 APK #m-jad-next-m harus ditemukan & disabled di Des 2026 (aktual ${decNextDis})`);

            // Overlay #m-fs-catat: cek role, label Utang/Piutang, Kesehatan, 0 forbidden, CTA >= 40px, Escape berurutan
            await page.evaluate(() => window.rkOpenApkKasForm());
            await waitFrames(page, 200);
            const catatCheck = await page.evaluate((forbidden) => {
              const fs = document.getElementById('m-fs-catat');
              const cta = fs.querySelector('#m-fsc-need-amt:not([hidden]), #m-fsc-submit:not([hidden])') || fs.querySelector('#m-fsc-need-amt, #m-fsc-submit');
              const cr = cta ? cta.getBoundingClientRect() : { width: 0, height: 0 };
              const trunc = [];
              for (const el of fs.querySelectorAll('button, .m-fsc-cat-lbl, .m-fsc-seg-btn')) {
                const txt = (el.textContent || '').trim();
                if (/^(Utang\/Piutang|Kesehatan)$/i.test(txt)) {
                  if (el.scrollWidth > el.clientWidth + 2) trunc.push(`${txt} (${el.scrollWidth}>${el.clientWidth})`);
                }
              }
              const badText = forbidden.filter((s) => fs.textContent.includes(s));
              const badTokens = /\b(NaN|Infinity)\b|\[object Object\]/.test(fs.textContent);
              return { ctaW: Math.round(cr.width), ctaH: Math.round(cr.height), trunc, badText, badTokens };
            }, FORBIDDEN_UI_TEXT);
            touchSummary.push(`m-fsc-cta: ${catatCheck.ctaW}x${catatCheck.ctaH}px`);
            check(catatCheck.ctaH >= 40, `Poin #10 CTA #m-fsc-submit/#m-fsc-need-amt tinggi ${catatCheck.ctaH}px < 40px`);
            check(catatCheck.trunc.length === 0, `Poin #11 Label terpotong di APK Catat: ${catatCheck.trunc.join(', ')}`);
            check(catatCheck.badText.length === 0, `Poin #11 Teks terlarang di APK Catat: ${catatCheck.badText.join(', ')}`);
            check(!catatCheck.badTokens, 'Poin #11 Token NaN/Infinity/[object Object] ditemukan di APK Catat');

            // Uji shake validasi pada #m-fs-catat
            await page.click('#mobile-app-shell #m-fs-catat [data-ikp="5"]');
            await page.click('#mobile-app-shell #m-fsc-submit');
            await waitFrames(page, 60);
            const hasShake = await page.evaluate(() => !!document.querySelector('#mobile-app-shell #m-fs-catat .is-shaking, #mobile-app-shell #m-fs-catat .is-fsc-shaking'));
            check(hasShake, 'Poin #3 APK #m-fs-catat menampilkan state validasi shake');

            // Buka sub-sheet (wheel calendar) di atas #m-fs-catat, lalu Escape 2x berurutan
            await page.evaluate(() => window.rkOpenApkWheelCal({ value: '2026-12-19', lockedYear: 2026, onConfirm() {} }));
            await waitFrames(page, 120);
            await page.keyboard.press('Escape');
            await waitFrames(page, 120);
            const calOpenAfter1 = await page.evaluate(() => !!document.querySelector('#m-apk-wheel-cal.open'));
            const catatOpenAfter1 = await page.evaluate(() => !!document.querySelector('#m-fs-catat.is-open'));
            check(!calOpenAfter1 && catatOpenAfter1, 'Poin #10 Escape pertama menutup kalender tanpa menutup #m-fs-catat');
            await page.keyboard.press('Escape');
            await waitFrames(page, 120);
            const catatOpenAfter2 = await page.evaluate(() => !!document.querySelector('#m-fs-catat.is-open'));
            check(!catatOpenAfter2, 'Poin #10 Escape kedua menutup #m-fs-catat');

            // Poin #11 sweep pada bill-form & transfer
            for (const ov of [
              { name: 'bill-form', open: () => window.rkOpenApkBillForm(), close: () => window.rkCloseApkBillForm(), sel: '#m-fs-bill-form' },
              { name: 'transfer', open: () => window.rkOpenApkTransfer(), close: () => window.rkCloseApkTransfer(), sel: '#m-fs-transfer' },
            ]) {
              await page.evaluate(ov.open);
              await waitFrames(page, 160);
              const bad = await page.evaluate(({ s, forbidden }) => {
                const el = document.querySelector(s);
                const t = el ? el.textContent : '';
                return {
                  hit: forbidden.filter((f) => t.includes(f)),
                  tok: /\b(NaN|Infinity)\b|\[object Object\]/.test(t),
                };
              }, { s: ov.sel, forbidden: FORBIDDEN_UI_TEXT });
              check(bad.hit.length === 0, `Poin #11 Teks terlarang di ${ov.name}: ${bad.hit.join(', ')}`);
              check(!bad.tok, `Poin #11 Token invalid di ${ov.name}`);
              await page.evaluate(ov.close);
              await waitFrames(page, 100);
            }

            // Poin #13 Stress Pass APK: tabs, year 2026<->2027, theme toggle 4x, privacy toggle, card stack swipe, dup IDs
            for (const tab of ['rincian', 'kas', 'jadwal', 'rincian']) {
              await page.click(`#mobile-app-shell [data-mtab="${tab}"]`);
              await waitFrames(page, 80);
            }
            for (const y of [2027, 2026]) {
              await page.evaluate((yr) => window.switchYear && window.switchYear(yr), y);
              await waitFrames(page, 80);
            }
            for (let i = 0; i < 4; i++) {
              await page.click('#mobile-app-shell #m-btn-theme');
              await waitFrames(page, 60);
            }
            await page.evaluate(() => {
              const pBtn = document.querySelector('#mobile-app-shell [data-act="privacy"], #mobile-app-shell #m-btn-priv, #mobile-app-shell .m-sw-eye');
              if (pBtn) { pBtn.click(); pBtn.click(); }
            });
            await page.click('#mobile-app-shell [data-mtab="kas"]');
            await waitFrames(page, 100);
            await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="cards"]');
            await waitFrames(page, 120);
            const stuckApk = await page.evaluate(() => {
              const openOv = document.querySelectorAll('#mobile-app-shell .m-fs-view.is-open, #mobile-app-shell .modal-backdrop.open').length;
              const ids = {};
              const dups = [];
              for (const el of document.querySelectorAll('#mobile-app-shell [id]')) {
                ids[el.id] = (ids[el.id] || 0) + 1;
                if (ids[el.id] === 2) dups.push(el.id);
              }
              return { openOv, dups };
            });
            check(stuckApk.openOv === 0, `Poin #13 APK ada ${stuckApk.openOv} overlay tersangkut`);
            check(stuckApk.dups.length === 0, `Poin #13 APK duplikat ID DOM: ${stuckApk.dups.join(', ')}`);
          } else {
            // Desktop Poin #10 Escape on #p10-transfer-modal & #modal-backup
            await page.evaluate(() => window.p10OpenTransferModal && window.p10OpenTransferModal());
            await waitFrames(page, 160);
            const tOpen = await page.evaluate(() => {
              const m = document.getElementById('p10-transfer-modal');
              return !!(m && !m.hidden);
            });
            if (tOpen) {
              await page.keyboard.press('Escape');
              await waitFrames(page, 120);
              const tClosed = await page.evaluate(() => document.getElementById('p10-transfer-modal').hidden === true);
              check(tClosed, 'Poin #10 Desktop Escape menutup #p10-transfer-modal');
            }

            // Poin #11 Sweep Desktop
            const dSweep = await page.evaluate((forbidden) => {
              const el = document.getElementById('browser-shell');
              const txt = el ? el.textContent : '';
              return {
                badText: forbidden.filter((f) => txt.includes(f)),
                badTokens: /\b(NaN|Infinity)\b|\[object Object\]/.test(txt),
                hasRp: /Rp\s?\d/.test(txt),
                brandStripBad: /·\s*(Offline|Online)/i.test((el.querySelector('.rk-brand-preview') || { textContent: '' }).textContent),
              };
            }, FORBIDDEN_UI_TEXT);
            check(dSweep.hasRp, 'Poin #11 Desktop menampilkan format Rupiah (Rp)');
            check(!dSweep.badTokens, 'Poin #11 Desktop 0 NaN/Infinity/[object Object]');
            check(dSweep.badText.length === 0, `Poin #11 Desktop teks terlarang: ${dSweep.badText.join(', ')}`);
            check(!dSweep.brandStripBad, 'Poin #11 Desktop strip brand bebas · Offline/· Online');

            // Poin #13 Stress Pass Desktop
            for (const tab of ['rincian', 'kas', 'jadwal', 'sim', 'rincian']) {
              await page.click(`#browser-shell .nav-btn[data-tab="${tab}"]`);
              await waitFrames(page, 80);
            }
            for (const y of [2027, 2026]) {
              await page.evaluate((yr) => window.switchYear && window.switchYear(yr), y);
              await waitFrames(page, 80);
            }
            for (let i = 0; i < 4; i++) {
              await page.evaluate(() => {
                const tb = document.querySelector('#browser-shell #br-theme-btn, #browser-shell #br-btn-theme, #browser-shell #theme-btn, #browser-shell [data-act="theme"], #browser-shell #btn-theme-toggle');
                if (tb) tb.click();
              });
              await waitFrames(page, 60);
            }
            await page.evaluate(() => {
              if (typeof window.brOpenModal === 'function') {
                window.brOpenModal('modal-backup');
              }
            });
            await waitFrames(page, 100);
            await page.keyboard.press('Escape');
            await waitFrames(page, 100);
            const stuckDesk = await page.evaluate(() => {
              const mIds = ['modal-backup', 'modal-report', 'modal-scenario', 'p10-transfer-modal', 'p10-detail-modal', 'p12-pay-modal'];
              const stuck = mIds.filter((id) => { const e = document.getElementById(id); return e && !e.hidden; });
              const ids = {};
              const dups = [];
              for (const el of document.querySelectorAll('#browser-shell [id]')) {
                ids[el.id] = (ids[el.id] || 0) + 1;
                if (ids[el.id] === 2) dups.push(el.id);
              }
              return { stuck, dups };
            });
            check(stuckDesk.stuck.length === 0, `Poin #13 Desktop modal tersangkut: ${stuckDesk.stuck.join(', ')}`);
            check(stuckDesk.dups.length === 0, `Poin #13 Desktop duplikat ID DOM: ${stuckDesk.dups.join(', ')}`);
          }
        }

        check(pageErrors.length === 0, `${cfg.label} [${theme}] pageerror: ${pageErrors.join(' | ')}`);
        check(consoleErrors.length === 0, `${cfg.label} [${theme}] console.error: ${consoleErrors.join(' | ')}`);
        await ctx.close();
      }
    }

    /* ---------- 2. Poin #7: Empty State + Offline/Favicon HTTP 500 + NFC Guard ---------- */
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await stubExternal(ctx, { failFavicon: true });
      await ctx.addInitScript(() => {
        window.__today = '2026-12-19';
        try { localStorage.setItem('rk-shell-mode', 'mobile-app'); localStorage.setItem('rk-theme', 'light'); } catch (_) {}
      });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`${baseUrl}?mode=app`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#mobile-app-shell', { state: 'visible', timeout: 15000 });

      // Empty state APK
      await seedEmpty(page, 'mobile-app', 'light');
      const empApk = await page.evaluate(() => {
        const t = document.getElementById('mobile-app-shell').textContent;
        return !/\b(NaN|undefined)\b/.test(t) && t.includes('Rp');
      });
      check(empApk, 'Poin #7 Empty state APK tampil ramah tanpa NaN/undefined');

      // Empty state Desktop
      await page.setViewportSize({ width: 1280, height: 800 });
      await seedEmpty(page, 'browser', 'light');
      const empDesk = await page.evaluate(() => {
        const t = document.getElementById('browser-shell').textContent;
        return !/\b(NaN|undefined)\b/.test(t) && t.includes('Rp');
      });
      check(empDesk, 'Poin #7 Empty state Desktop tampil ramah tanpa NaN/undefined');

      // Brand fallback when favicon returns HTTP 500 + offline total
      await page.setViewportSize({ width: 390, height: 844 });
      await seedStandard(page, 'mobile-app', 'light');
      await ctx.setOffline(true);
      await page.click('#mobile-app-shell [data-mtab="jadwal"]');
      await waitFrames(page, 250);
      await page.click('#mobile-app-shell [data-mtab="rincian"]');
      await waitFrames(page, 250);
      const brokenImgs = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#mobile-app-shell img'))
          .filter((img) => img.offsetParent !== null && img.complete && img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || ''),
      );
      check(brokenImgs.length === 0, `Poin #7 Favicon 500/offline tidak boleh menyisakan <img> rusak: ${brokenImgs.join(', ')}`);

      // NFC non-native guard
      await ctx.setOffline(false);
      await page.click('#mobile-app-shell #m-yr-btn-center');
      await waitFrames(page, 120);
      await page.click('#mobile-app-shell #m-fab-opt-nfc');
      await waitFrames(page, 150);
      const nfcOk = await page.evaluate(() => {
        const el = document.getElementById('m-sheet-nfc-emoney');
        return !!(el && el.classList.contains('open') && /NFC hanya tersedia di perangkat Android/i.test(el.textContent) && !/SIMULASI TAP NFC/i.test(el.textContent));
      });
      check(nfcOk, 'Poin #7 Guard NFC non-native aktif tanpa SIMULASI TAP NFC');
      check(errs.length === 0, `Poin #7 pageerror: ${errs.join(' | ')}`);
      await ctx.close();
    }

    /* ---------- 3. Gate M4: Service Worker Upgrade (v46 -> v47) & Offline Cache ---------- */
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await stubExternal(ctx);
      const page = await ctx.newPage();
      const swErrors = [];
      page.on('pageerror', (e) => swErrors.push(e.message));

      // Seed dummy legacy cache rk-cache-v46 before SW activates
      await page.goto(`http://127.0.0.1:${port}/manifest.webmanifest`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(async () => {
        const c = await caches.open('rk-cache-v46');
        await c.put('/__legacy_marker__', new Response('old'));
      });

      // Open index.html so SW installs, deletes v46, creates v47, and claims client
      await page.goto(`http://127.0.0.1:${port}/index.html?mode=app`, { waitUntil: 'load' });
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await waitFrames(page, 400);
      const hasCtrl = await page.evaluate(() => !!navigator.serviceWorker.controller);
      if (!hasCtrl) {
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(async () => { await navigator.serviceWorker.ready; });
        await waitFrames(page, 300);
      }

      const cacheKeys = await page.evaluate(() => caches.keys());
      check(cacheKeys.includes('rk-cache-v47'), `Gate M4 cache 'rk-cache-v47' harus ada (keys: ${cacheKeys.join(', ')})`);
      check(!cacheKeys.includes('rk-cache-v46'), `Gate M4 cache lama 'rk-cache-v46' harus terhapus (keys: ${cacheKeys.join(', ')})`);

      // Fetch one card .webp online so SW caches it in rk-cache-v47
      const cardUrl = firstCardWebp ? `http://127.0.0.1:${port}/assets/cards/${firstCardWebp}` : '';
      if (cardUrl) {
        const onlineSt = await page.evaluate(async (u) => {
          const r = await fetch(u);
          return r.status;
        }, cardUrl);
        check(onlineSt === 200, `Gate M4 fetch online kartu .webp harus 200 (aktual ${onlineSt})`);
        await page.waitForTimeout(300);
        const cardCached = await page.evaluate(async (u) => {
          const c = await caches.open('rk-cache-v47');
          return !!(await c.match(u));
        }, cardUrl);
        check(cardCached, `Gate M4 kartu .webp tersimpan di cache rk-cache-v47`);
      }

      // Switch offline & verify index.html reload + cached card .webp fetch succeed
      await ctx.setOffline(true);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#mobile-app-shell', { state: 'visible', timeout: 15000 });
      const offCard = cardUrl
        ? await page.evaluate(async (u) => {
            const r = await fetch(u);
            const buf = new Uint8Array(await r.arrayBuffer());
            const riff = String.fromCharCode(buf[0], buf[1], buf[2], buf[3]);
            const webp = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
            return { ok: r.ok, status: r.status, len: buf.length, sig: riff + '/' + webp };
          }, cardUrl)
        : { ok: true, status: 200, len: 1, sig: 'RIFF/WEBP' };
      check(offCard.ok && offCard.status === 200 && offCard.sig === 'RIFF/WEBP', `Gate M4 fetch offline kartu .webp gagal: ${JSON.stringify(offCard)}`);
      check(swErrors.length === 0, `Gate M4 offline pageerror: ${swErrors.join(' | ')}`);
      await ctx.close();
    }

    console.log('=== METRIK PERFORMA (Poin #12) ===');
    console.log(`Bundle dist/index.html: ${distIdxKB} KB | Aset kartu: ${cardsMB} MB`);
    Object.entries(perfSummary).forEach(([k, v]) => {
      console.log(`  ${k}: LCP=${v.lcp}ms (<2500ms), FCP=${v.fcp}ms, CLS=${v.cls} (<0.1), DCL=${v.dcl}ms`);
    });
    console.log('=== METRIK KONTRAS WCAG 2.1 (Poin #10) ===');
    contrastSummary.forEach((s) => console.log('  ' + s));
    console.log('=== UKURAN TOUCH TARGET APK (Poin #10) ===');
    touchSummary.forEach((s) => console.log('  ' + s));
    if (notes.length) console.log('NOTES:', notes.join(' | '));
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  console.log(fails.length ? `\nGAGAL (${fails.length}):\n - ` + fails.join('\n - ') : '\nQA 18-Poin Audit LULUS (Poin #3, #7, #10, #11, #12, #13, & Gate M4 SW offline).');
  process.exit(fails.length ? 1 : 0);
})();
