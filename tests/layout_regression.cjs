/**
 * Regresi Layout Responsif 5 Viewport × 2 Tema (Light & Dark) menggunakan Playwright Chromium.
 * Menguji dist/index.html (tanpa puppeteer-core maupun path lokal lama):
 *   - APK (mode=app): 360x740 (Android kecil), 390x844 (Android standar)
 *   - Desktop (mode=browser): 768x1024 (tablet), 1280x800 (laptop), 1440x900 (desktop lebar)
 *
 * Jalankan: node tests/layout_regression.cjs
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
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

const VIEWPORTS = [
  { mode: 'mobile-app', q: 'app', w: 360, h: 740, label: 'APK kecil' },
  { mode: 'mobile-app', q: 'app', w: 390, h: 844, label: 'APK standar' },
  { mode: 'browser', q: 'browser', w: 768, h: 1024, label: 'Desktop tablet' },
  { mode: 'browser', q: 'browser', w: 1280, h: 800, label: 'Desktop laptop' },
  { mode: 'browser', q: 'browser', w: 1440, h: 900, label: 'Desktop lebar' },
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
        fs.createReadStream(fullPath).pipe(res);
      } catch (e) {
        res.writeHead(500); res.end(String(e));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function stubExternal(ctx) {
  await ctx.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.includes('127.0.0.1') && (url.endsWith('/index.html') || url.endsWith('/') || url.includes('/index.html?'))) {
      const resp = await route.fetch();
      const body = (await resp.text()).replace(/\s+integrity="[^"]*"/gi, '').replace(/\s+crossorigin="[^"]*"/gi, '');
      return route.fulfill({ response: resp, body });
    }
    if (url.startsWith('http://127.0.0.1') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) {
      return route.continue();
    }
    const lower = url.toLowerCase();
    if (lower.includes('favicon') || lower.includes('icons.duckduckgo.com') || /\.(png|jpe?g|webp|gif|ico)(\?|$)/.test(lower)) {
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

function overlaps(a, b) {
  if (!a || !b) return false;
  return a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2;
}

(async () => {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html belum ada. Jalankan: npm run build');
    process.exit(1);
  }
  const executablePath = findBrowserExecutable();
  const { server, port } = await startStaticServer();
  const fails = [];
  let browser;

  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
    });

    for (const v of VIEWPORTS) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({
          viewport: { width: v.w, height: v.h },
          deviceScaleFactor: 1,
          colorScheme: theme,
          reducedMotion: 'reduce',
        });
        await stubExternal(ctx);
        await ctx.addInitScript(({ mode, t }) => {
          window.__today = '2026-12-19';
          try {
            localStorage.setItem('rk-shell-mode', mode);
            localStorage.setItem('rk-theme', t);
          } catch (_) {}
        }, { mode: v.mode, t: theme });

        const page = await ctx.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

        await page.goto(`http://127.0.0.1:${port}/index.html?mode=${v.q}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector(v.mode === 'mobile-app' ? '#mobile-app-shell' : '#browser-shell', { state: 'visible', timeout: 15000 });

        await page.evaluate(({ mode, t }) => {
          window.__today = '2026-12-19';
          document.documentElement.setAttribute('data-theme', t);
          if (typeof window.setShellMode === 'function') window.setShellMode(mode);
          if (typeof window.switchYear === 'function') window.switchYear(2026);
          if (!window.S) return;
          window.S.startMonth = 11;
          window.S.smManual = true;
          const rawCards = [
            { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', bal: 1850000, active: true },
            { id: 'c_mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Utama', last4: '4820', bal: 3250000, active: true },
          ];
          window.S.cards = typeof window.rkHydrateCard === 'function'
            ? rawCards.map((c, i) => window.rkHydrateCard(c, i))
            : rawCards;
          window.S.items = [
            { id: 'b_nf', name: 'Netflix Premium', price: 186000, n: 1, unit: 'bulan', start: '2026-01-05', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
            { id: 'b_pln', name: 'Listrik PLN', price: 450000, n: 1, unit: 'bulan', start: '2026-01-20', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
          ];
          const P = typeof window.kasLinked === 'function' ? window.kasLinked() : null;
          if (P) {
            P.tx = [
              { id: 'tx_g', d: '2026-12-01', t: '+', amt: 5000000, cat: 'Gaji', note: 'Gaji Des', cardId: 'c_mandiri' },
              { id: 'tx_k', d: '2026-12-10', t: '-', amt: 45000, cat: 'Makanan', note: 'Kopi', cardId: 'c_bca' },
            ];
          }
          if (typeof window.rkSyncYearSaldoFromCards === 'function') window.rkSyncYearSaldoFromCards(2026);
          if (typeof window.save === 'function') window.save();
          if (typeof window.renderAll === 'function') window.renderAll();
        }, { mode: v.mode, t: theme });

        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await page.waitForTimeout(220);

        const report = await page.evaluate((mode) => {
          const rectOf = (sel) => {
            const list = Array.from(document.querySelectorAll(sel));
            for (const el of list) {
              const st = window.getComputedStyle(el);
              if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') === 0) continue;
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.height > 0) {
                return { sel, left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) };
              }
            }
            return null;
          };
          if (mode === 'mobile-app') {
            return {
              sw: document.documentElement.scrollWidth,
              iw: window.innerWidth,
              header: rectOf('#mobile-app-shell .m-topbar, #mobile-app-shell header'),
              hero: rectOf('#mobile-app-shell #m-rincian-saldo, #mobile-app-shell .wallet-hero.m-hero-sage, #mobile-app-shell .wallet-hero'),
              nav: rectOf('#mobile-app-shell #m-dock-pill, #mobile-app-shell .m-dock-pill'),
            };
          }
          return {
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
            header: rectOf('#browser-shell .topbar, #browser-shell .br-topbar, #browser-shell header'),
            hero: rectOf('#browser-shell .rk-h1, #browser-shell #rk-head h1, #browser-shell .bento-bal, #browser-shell .p5-hero-val, #browser-shell .hero-bal'),
            nav: rectOf('#browser-shell .sidebar, #browser-shell .br-sidebar, #browser-shell nav, #browser-shell #mobile-menu-btn, #browser-shell .nav-btn'),
          };
        }, v.mode);

        const tag = `${v.w}x${v.h} ${v.label} [${theme}]`;
        const caseFails = [];
        if (report.sw > v.w) caseFails.push(`overflow horizontal scrollWidth=${report.sw} > ${v.w}`);
        if (pageErrors.length) caseFails.push(`pageerror: ${pageErrors.join(' | ')}`);
        if (consoleErrors.length) caseFails.push(`console.error: ${consoleErrors.join(' | ')}`);

        for (const [k, r] of [['header', report.header], ['hero', report.hero], ['nav', report.nav]]) {
          if (!r) { caseFails.push(`elemen ${k} tidak terlihat`); continue; }
          if (r.left < -1 || r.right > v.w + 1) caseFails.push(`elemen ${k} keluar layar (${r.left}..${r.right}, viewport ${v.w})`);
        }
        if (report.hero && report.hero.top >= v.h) caseFails.push(`hero di bawah lipatan (top=${report.hero.top} >= ${v.h})`);
        if (overlaps(report.header, report.hero)) caseFails.push(`header menimpa hero`);
        if (v.mode === 'mobile-app' && overlaps(report.hero, report.nav)) caseFails.push(`hero menimpa dock navigasi APK`);

        if (caseFails.length) {
          console.error(`GAGAL  ${tag} — ${caseFails.join('; ')}`);
          fails.push(`${tag}: ${caseFails.join('; ')}`);
        } else {
          console.log(`OK     ${tag} — ox=0, header=${report.header.top}..${report.header.bottom}, hero=${report.hero.top}..${report.hero.bottom}, nav=${report.nav.left}..${report.nav.right}`);
        }
        await ctx.close();
      }
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  console.log(fails.length ? `\n${fails.length} kasus layout regression GAGAL.` : '\nSemua 10 kasus layout regression (5 viewport x 2 tema) LULUS.');
  process.exit(fails.length ? 1 : 0);
})();
