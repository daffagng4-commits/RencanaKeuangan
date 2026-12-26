/**
 * Menangkap baseline screenshot visual deterministik dari proto/app-proto.html
 * menggunakan playwright-core + Chrome/Edge lokal (tanpa mengunduh Chromium 150 MB).
 *
 * Output: tests/visual/baselines/proto/<screen>-<theme>.png + manifest.json
 * Jalankan: node tests/visual/capture-proto-baseline.js
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..', '..');
const OUT_DIR = path.join(__dirname, 'baselines', 'proto');
const FROZEN_ISO = '2026-12-19T09:00:00+07:00';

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
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome/Edge lokal tidak ditemukan. Set env CHROME_PATH ke executable browser Chromium.');
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath === '/') relPath = '/proto/app-proto.html';
        const fullPath = path.resolve(ROOT, '.' + relPath);
        if (!fullPath.startsWith(path.resolve(ROOT))) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(fullPath).pipe(res);
      } catch (e) {
        res.writeHead(500);
        res.end(String(e));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function waitStable(page, ms) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (ms) await page.waitForTimeout(ms);
}

async function prepareContext(browser, viewport, theme) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: theme === 'dark' ? 'dark' : 'light',
    reducedMotion: 'reduce',
  });
  await ctx.addInitScript(({ frozenIso, themeName }) => {
    const FIXED = new Date(frozenIso).getTime();
    const RealDate = Date;
    function FakeDate(...args) {
      if (!(this instanceof FakeDate)) return new RealDate(FIXED).toString();
      if (!args.length) return new RealDate(FIXED);
      return new RealDate(...args);
    }
    FakeDate.now = () => FIXED;
    FakeDate.parse = RealDate.parse.bind(RealDate);
    FakeDate.UTC = RealDate.UTC.bind(RealDate);
    FakeDate.prototype = RealDate.prototype;
    Object.defineProperty(window, 'Date', { value: FakeDate, configurable: true, writable: true });

    try {
      localStorage.setItem('rk-theme', themeName);
      localStorage.setItem('rk-proto-theme', themeName);
    } catch (_) {}
  }, { frozenIso: FROZEN_ISO, themeName: theme });
  return ctx;
}

async function ensureProtoLoggedIn(page, wantApk) {
  await page.evaluate((apk) => {
    const authBtn = document.getElementById('p1-sw-auth');
    if (authBtn && (document.documentElement.classList.contains('p2-logged-out') || /Belum Login/i.test(authBtn.textContent || ''))) {
      authBtn.click();
    }
    const modeBtn = document.getElementById(apk ? 'p1-sw-apk' : 'p1-sw-desktop');
    if (modeBtn && !modeBtn.classList.contains('is-active')) {
      modeBtn.click();
    }
  }, wantApk);
  await waitStable(page, 350);
}

async function applyDeterministicStyleAndTheme(page, theme, hideProtoBar) {
  await page.evaluate(({ t, hideBar }) => {
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem('rk-theme', t);
      localStorage.setItem('rk-proto-theme', t);
    } catch (_) {}
    if (hideBar) {
      document.documentElement.classList.add('p1-minimized');
      document.documentElement.style.setProperty('--p1-bar-h', '0px');
    }
    let st = document.getElementById('rk-visual-freeze-css');
    if (!st) {
      st = document.createElement('style');
      st.id = 'rk-visual-freeze-css';
      document.head.appendChild(st);
    }
    st.textContent =
      '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }' +
      (hideBar ? '#rk-p1-bar, #p1-restore-pill { display: none !important; } body { padding-top: 0 !important; } #mobile-app-shell { top: 0 !important; height: 100vh !important; min-height: 100vh !important; } #mobile-app-shell .mob-shell { margin-top: 0 !important; }' : '');
  }, { t: theme, hideBar: hideProtoBar });
  await waitStable(page, 180);
}

async function captureDesktop(browser, baseUrl, theme, manifest, errors) {
  const ctx = await prepareContext(browser, { width: 1440, height: 900 }, theme);
  const page = await ctx.newPage();
  page.on('pageerror', (err) => errors.push({ scope: 'desktop-' + theme, message: err.message }));
  await page.goto(baseUrl + '/proto/app-proto.html', { waitUntil: 'domcontentloaded' });
  await waitStable(page, 500);
  await ensureProtoLoggedIn(page, false);
  await page.waitForSelector('#browser-shell', { state: 'visible', timeout: 15000 });
  await applyDeterministicStyleAndTheme(page, theme, false);

  const snap = async (name) => {
    await waitStable(page, 220);
    const fname = name + '-' + theme + '.png';
    const outPath = path.join(OUT_DIR, fname);
    await page.screenshot({ path: outPath, fullPage: false, animations: 'disabled' });
    const size = fs.statSync(outPath).size;
    if (size <= 0) throw new Error('PNG kosong: ' + fname);
    manifest.push({ screen: name, shell: 'desktop', theme, viewport: '1440x900', file: fname, bytes: size });
    console.log('CAPTURED ' + fname + ' (' + (size / 1024).toFixed(1) + ' KB)');
  };

  // 1. Home / Rincian
  await page.click('#rk-nav [data-tab="rincian"]');
  await snap('desktop-home');

  // 2. Tab Kartu -> Sub-tab Transaksi
  await page.click('#rk-nav [data-tab="kas"]');
  await waitStable(page, 200);
  await page.click('[data-p10-sub="tx"]');
  await snap('desktop-kartu-tx');

  // 3. Tab Kartu -> Sub-tab Kartu
  await page.click('[data-p10-sub="cards"]');
  await snap('desktop-kartu-cards');

  // 4. Tab Jadwal
  await page.click('#rk-nav [data-tab="jadwal"]');
  await snap('desktop-jadwal');

  // 5. Tab Item / Tagihan (sub-tab Kelola Item Tagihan di dalam Tagihan)
  await page.click('[data-p6-sub="kelola"]');
  await snap('desktop-item');

  // 6. Modal Pindah Saldo
  await page.click('#rk-nav [data-tab="kas"]');
  await waitStable(page, 200);
  await page.click('#p10-btn-transfer');
  await waitStable(page, 220);
  await snap('desktop-modal-transfer');
  await page.evaluate(() => {
    const x = document.getElementById('p10-trf-x');
    if (x) x.click();
  });
  await waitStable(page, 180);

  // 7. Modal Laporan PDF
  await page.evaluate(() => {
    if (typeof window.openRepModal === 'function') window.openRepModal('m');
    else throw new Error('window.openRepModal tidak ditemukan');
  });
  await waitStable(page, 260);
  await snap('desktop-modal-pdf');
  await page.evaluate(() => {
    const b = document.querySelector('[data-close-modal="modal-report"]');
    if (b) b.click();
  });
  await waitStable(page, 180);

  // 8. Modal Cadangan
  await page.evaluate(() => {
    if (typeof window.brOpenModal === 'function') window.brOpenModal('modal-backup');
    else {
      const m = document.getElementById('modal-backup');
      if (!m) throw new Error('modal-backup tidak ditemukan');
      m.hidden = false;
      m.classList.add('open');
    }
  });
  await waitStable(page, 220);
  await snap('desktop-modal-backup');

  await ctx.close();
}

async function captureApk(browser, baseUrl, theme, manifest, errors) {
  const ctx = await prepareContext(browser, { width: 390, height: 844 }, theme);
  const page = await ctx.newPage();
  page.on('pageerror', (err) => errors.push({ scope: 'apk-' + theme, message: err.message }));
  await page.goto(baseUrl + '/proto/app-proto.html?mode=apk', { waitUntil: 'domcontentloaded' });
  await waitStable(page, 500);
  await ensureProtoLoggedIn(page, true);
  await page.waitForSelector('#mobile-app-shell', { state: 'visible', timeout: 15000 });
  await applyDeterministicStyleAndTheme(page, theme, true);

  const resetOverlays = async () => {
    await page.evaluate(() => {
      document.querySelectorAll('#mobile-app-shell .modal-backdrop.open').forEach((el) => el.classList.remove('open'));
      document.querySelectorAll('#mobile-app-shell :is(#m-fs-periode, #m-fs-notif, #m-fs-catat, #m-fs-all-hist, #m-fs-bill-form, #m-fs-transfer, #m-fs-stats, .m-fs-view).is-open, #mobile-app-shell .m-fs-view.m-fs-open').forEach((el) => {
        el.classList.remove('is-open', 'm-fs-open');
        el.setAttribute('aria-hidden', 'true');
      });
      document.querySelectorAll('#mobile-app-shell #m-fab-menu.open, #mobile-app-shell .fab-menu.open, #mobile-app-shell .fab-speed.is-open').forEach((el) => el.classList.remove('open', 'is-open'));
      const fab = document.querySelector('#mobile-app-shell #m-yr-btn-center');
      if (fab && (fab.classList.contains('is-open') || fab.getAttribute('aria-expanded') === 'true')) fab.click();
    });
    await waitStable(page, 180);
  };

  const snap = async (name) => {
    await waitStable(page, 240);
    const fname = name + '-' + theme + '.png';
    const outPath = path.join(OUT_DIR, fname);
    await page.screenshot({ path: outPath, fullPage: false, animations: 'disabled' });
    const size = fs.statSync(outPath).size;
    if (size <= 0) throw new Error('PNG kosong: ' + fname);
    manifest.push({ screen: name, shell: 'apk', theme, viewport: '390x844', file: fname, bytes: size });
    console.log('CAPTURED ' + fname + ' (' + (size / 1024).toFixed(1) + ' KB)');
  };

  // 1. APK Home
  await page.click('#mobile-app-shell [data-mtab="rincian"]');
  await snap('apk-home');

  // 2. APK Tab Kartu -> Stack
  await page.click('#mobile-app-shell [data-mtab="kas"]');
  await waitStable(page, 200);
  await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="cards"]');
  await snap('apk-kartu-stack');

  // 3. APK Tab Kartu -> Statistik
  await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="stats"]');
  await snap('apk-kartu-stats');

  // 4. APK Tab Tagihan -> Kalender
  await page.click('#mobile-app-shell [data-mtab="jadwal"]');
  await waitStable(page, 220);
  await page.click('#mobile-app-shell #m-jadwal-subnav [data-mjsub="list"]');
  await waitStable(page, 180);
  const calBtn = page.locator('#mobile-app-shell [data-jmode="calendar"]');
  if (await calBtn.count()) await calBtn.first().click();
  await snap('apk-tagihan-cal');

  // 5. APK Tab Tagihan -> Daftar
  const listBtn = page.locator('#mobile-app-shell [data-jmode="list"]');
  if (await listBtn.count()) await listBtn.first().click();
  await snap('apk-tagihan-list');

  // 6. APK Pengaturan
  await page.click('#mobile-app-shell #m-btn-more');
  await waitStable(page, 180);
  await page.click('#mobile-app-shell #m-sheet-more [data-mgo="settings"]');
  await snap('apk-settings');

  // 7. APK FAB 4 Aksi terbuka
  await resetOverlays();
  await page.click('#mobile-app-shell [data-mtab="rincian"]');
  await waitStable(page, 180);
  await page.click('#mobile-app-shell #m-yr-btn-center');
  await waitStable(page, 220);
  await snap('apk-fab-open');

  // 8. APK Overlay Tambah Transaksi
  await page.click('#mobile-app-shell #m-fab-opt-tx');
  await waitStable(page, 260);
  await snap('apk-overlay-catat');

  // 9. APK Overlay Tambah Tagihan
  await resetOverlays();
  await page.click('#mobile-app-shell #m-yr-btn-center');
  await waitStable(page, 180);
  await page.click('#mobile-app-shell #m-fab-opt-bill');
  await waitStable(page, 260);
  await snap('apk-overlay-bill');

  // 10. APK Bottom Sheet Cek e-Money (NFC)
  await resetOverlays();
  await page.click('#mobile-app-shell #m-yr-btn-center');
  await waitStable(page, 180);
  await page.evaluate(() => {
    const nfcBtn = document.querySelector('#mobile-app-shell #m-fab-opt-nfc');
    if (nfcBtn) {
      nfcBtn.classList.remove('is-nfc-unsupported');
      nfcBtn.hidden = false;
      nfcBtn.disabled = false;
      nfcBtn.setAttribute('aria-hidden', 'false');
      nfcBtn.click();
    } else {
      throw new Error('#m-fab-opt-nfc tidak ditemukan');
    }
  });
  await waitStable(page, 260);
  await snap('apk-sheet-nfc');

  await ctx.close();
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const executablePath = findBrowserExecutable();
  console.log('Browser:', executablePath);
  const { server, port } = await startStaticServer();
  const baseUrl = 'http://127.0.0.1:' + port;
  let browser;
  const manifest = [];
  const errors = [];
  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
    });
    for (const theme of ['light', 'dark']) {
      await captureDesktop(browser, baseUrl, theme, manifest, errors);
      await captureApk(browser, baseUrl, theme, manifest, errors);
    }
    const manifestPath = path.join(OUT_DIR, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify({
      generatedAt: new Date().toISOString(),
      frozenDate: FROZEN_ISO,
      source: 'proto/app-proto.html',
      browser: path.basename(executablePath),
      totalScreenshots: manifest.length,
      pageErrors: errors,
      entries: manifest,
    }, null, 2) + '\n', 'utf8');
    console.log('\nMANIFEST:', path.relative(ROOT, manifestPath), '(' + manifest.length + ' screenshots, ' + errors.length + ' page errors)');
    if (errors.length) {
      console.error('PAGE ERRORS:', JSON.stringify(errors, null, 2));
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('GAGAL capture-proto-baseline:', err);
  process.exit(1);
});
