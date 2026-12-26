/**
 * Smoke test browser sungguhan (Playwright Chromium) terhadap dist/index.html.
 * Menguji:
 *   1. APK Mobile (390x844, light & dark): rincian, kas (stack+stats), jadwal (cal+list),
 *      settings, FAB +, #m-fs-catat, #m-fs-bill-form, #m-fs-transfer, & #m-sheet-nfc-emoney
 *      guard non-native (0 SIMULASI TAP NFC), scrollWidth <= 390, 0 pageerror, 0 console.error.
 *   2. Desktop (1280x800, light): rincian, kas, jadwal, sim, & modal cadangan (#modal-backup)
 *      dengan unduhan nyata JSON + CSV + ICS (> 0 byte), scrollWidth <= 1280.
 *
 * Jalankan: npm run test:browser
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..', '..');
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(__dirname, 'out');
const DL_DIR = path.join(OUT_DIR, 'dl');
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
    if (url.includes('127.0.0.1') && (url.endsWith('/index.html') || url.endsWith('/'))) {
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

async function waitFrames(page, ms) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (ms) await page.waitForTimeout(ms);
}

async function seedSmokeData(page, shellMode, theme) {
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
  }, { mode: shellMode, t: theme });
  await waitFrames(page, 220);
}

(async () => {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html belum ada. Jalankan: npm run build');
    process.exit(1);
  }
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(DL_DIR, { recursive: true });

  const executablePath = findBrowserExecutable();
  const { server, port } = await startStaticServer();
  const baseUrl = 'http://127.0.0.1:' + port + '/index.html';
  const fails = [];
  const check = (ok, msg) => { if (!ok) fails.push(msg); };
  let browser;

  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
    });

    // 1. APK Mobile (390x844, light & dark)
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        colorScheme: theme,
        reducedMotion: 'reduce',
      });
      await stubExternal(ctx);
      await ctx.addInitScript((t) => {
        window.__today = '2026-12-19';
        try {
          localStorage.setItem('rk-shell-mode', 'mobile-app');
          localStorage.setItem('rk-theme', t);
        } catch (_) {}
      }, theme);
      const page = await ctx.newPage();
      const pageErrors = [];
      const consoleErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

      await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#mobile-app-shell', { state: 'visible', timeout: 15000 });
      await seedSmokeData(page, 'mobile-app', theme);

      const assertNoOverflow = async (label) => {
        const w = await page.evaluate(() => ({ iw: window.innerWidth, sw: document.documentElement.scrollWidth }));
        check(w.sw <= 390, `APK ${theme} ${label}: overflow horizontal (${w.sw} > 390)`);
      };

      // rincian
      await page.click('#mobile-app-shell [data-mtab="rincian"]');
      await waitFrames(page, 160);
      await assertNoOverflow('rincian');

      // kas -> stack & stats
      await page.click('#mobile-app-shell [data-mtab="kas"]');
      await waitFrames(page, 160);
      await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="cards"]');
      await waitFrames(page, 160);
      await assertNoOverflow('kas-stack');
      await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="stats"]');
      await waitFrames(page, 160);
      await assertNoOverflow('kas-stats');

      // jadwal -> cal & list
      await page.click('#mobile-app-shell [data-mtab="jadwal"]');
      await waitFrames(page, 160);
      const calBtn = page.locator('#mobile-app-shell [data-jmode="calendar"], #mobile-app-shell [data-jad-mode="cal"]');
      if (await calBtn.count()) { await calBtn.first().click(); await waitFrames(page, 140); }
      await assertNoOverflow('jadwal-cal');
      const listBtn = page.locator('#mobile-app-shell [data-jmode="list"], #mobile-app-shell [data-jad-mode="list"]');
      if (await listBtn.count()) { await listBtn.first().click(); await waitFrames(page, 140); }
      await assertNoOverflow('jadwal-list');

      // settings
      await page.click('#mobile-app-shell #m-btn-more');
      await waitFrames(page, 150);
      await page.click('#mobile-app-shell #m-sheet-more [data-mgo="settings"]');
      await waitFrames(page, 150);
      await assertNoOverflow('settings');

      // FAB + & NFC guard non-native (0 SIMULASI TAP NFC)
      await page.click('#mobile-app-shell [data-mtab="rincian"]');
      await waitFrames(page, 150);
      await page.click('#mobile-app-shell #m-yr-btn-center');
      await waitFrames(page, 180);
      const fabOpen = await page.evaluate(() => document.getElementById('m-rk-fab')?.classList.contains('is-open'));
      check(fabOpen === true, `APK ${theme}: FAB + terbuka`);
      await page.click('#mobile-app-shell #m-fab-opt-nfc');
      await waitFrames(page, 200);
      const nfcInfo = await page.evaluate(() => {
        const el = document.getElementById('m-sheet-nfc-emoney');
        return { open: !!(el && el.classList.contains('open')), text: el ? el.textContent : '' };
      });
      check(nfcInfo.open, `APK ${theme}: #m-sheet-nfc-emoney terbuka`);
      check(/NFC hanya tersedia di perangkat Android/i.test(nfcInfo.text), `APK ${theme}: pesan ramah non-native tampil`);
      check(!/SIMULASI TAP NFC/i.test(nfcInfo.text), `APK ${theme}: nol teks SIMULASI TAP NFC`);
      await page.evaluate(() => window.rkApkNfc && window.rkApkNfc.closeSheet());
      await waitFrames(page, 120);

      // Overlays: #m-fs-catat, #m-fs-bill-form, #m-fs-transfer
      for (const ov of [
        { name: 'catat', open: () => window.rkOpenApkKasForm(), close: () => window.rkCloseApkKasForm(), sel: '#m-fs-catat.is-open' },
        { name: 'bill-form', open: () => window.rkOpenApkBillForm(), close: () => window.rkCloseApkBillForm(), sel: '#m-fs-bill-form.is-open' },
        { name: 'transfer', open: () => window.rkOpenApkTransfer(), close: () => window.rkCloseApkTransfer(), sel: '#m-fs-transfer.is-open' },
      ]) {
        await page.evaluate(ov.open);
        await waitFrames(page, 180);
        const vis = await page.evaluate((s) => !!document.querySelector('#mobile-app-shell ' + s), ov.sel);
        check(vis, `APK ${theme}: overlay ${ov.name} terbuka (${ov.sel})`);
        await assertNoOverflow(ov.name);
        await page.evaluate(ov.close);
        await waitFrames(page, 120);
      }

      check(pageErrors.length === 0, `APK ${theme} pageerror: ${pageErrors.join(' | ')}`);
      check(consoleErrors.length === 0, `APK ${theme} console.error: ${consoleErrors.join(' | ')}`);
      await ctx.close();
      console.log(`OK     Smoke APK ${theme} (390x844)`);
    }

    // 2. Desktop (1280x800, light) + real downloads (JSON + CSV + ICS)
    const dCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
      colorScheme: 'light',
      acceptDownloads: true,
      reducedMotion: 'reduce',
    });
    await stubExternal(dCtx);
    await dCtx.addInitScript(() => {
      window.__today = '2026-12-19';
      try {
        localStorage.setItem('rk-shell-mode', 'browser');
        localStorage.setItem('rk-theme', 'light');
      } catch (_) {}
    });
    const dPage = await dCtx.newPage();
    const dPageErrors = [];
    const dConsoleErrors = [];
    dPage.on('pageerror', (e) => dPageErrors.push(e.message));
    dPage.on('console', (m) => { if (m.type() === 'error') dConsoleErrors.push(m.text()); });

    await dPage.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await dPage.waitForSelector('#browser-shell', { state: 'visible', timeout: 15000 });
    await seedSmokeData(dPage, 'browser', 'light');

    for (const tab of ['rincian', 'kas', 'jadwal', 'sim']) {
      await dPage.click(`#browser-shell .nav-btn[data-tab="${tab}"]`);
      await waitFrames(dPage, 160);
      const w = await dPage.evaluate(() => ({ sw: document.documentElement.scrollWidth }));
      check(w.sw <= 1280, `Desktop tab ${tab}: overflow horizontal (${w.sw} > 1280)`);
    }

    // Modal Cadangan + unduhan nyata JSON, CSV (tx), ICS
    await dPage.evaluate(() => {
      if (typeof window.openBrModal === 'function') window.openBrModal('modal-backup');
      else {
        const m = document.getElementById('modal-backup');
        if (m) { m.hidden = false; m.classList.add('open'); }
      }
    });
    await waitFrames(dPage, 200);
    const downloaded = [];
    for (const ex of ['json', 'tx', 'ics']) {
      const dlPromise = dPage.waitForEvent('download', { timeout: 10000 });
      await dPage.click(`#modal-backup [data-ex="${ex}"]`);
      const dl = await dlPromise;
      const saveTo = path.join(DL_DIR, dl.suggestedFilename() || `export-${ex}`);
      await dl.saveAs(saveTo);
      const sz = fs.statSync(saveTo).size;
      check(sz > 0, `Desktop download ${ex}: file kosong`);
      downloaded.push(`${path.basename(saveTo)} (${sz} B)`);
    }

    check(dPageErrors.length === 0, `Desktop pageerror: ${dPageErrors.join(' | ')}`);
    check(dConsoleErrors.length === 0, `Desktop console.error: ${dConsoleErrors.join(' | ')}`);
    await dCtx.close();
    console.log('OK     Smoke Desktop (1280x800), downloads: ' + downloaded.join(', '));
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  console.log(fails.length ? 'GAGAL:\n - ' + fails.join('\n - ') : 'Tes browser smoke LULUS (APK light/dark + Desktop + 3 unduhan nyata).');
  process.exit(fails.length ? 1 : 0);
})();
