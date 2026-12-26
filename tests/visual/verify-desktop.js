/**
 * Verifikasi visual Playwright Chromium untuk Proto Desktop yang dimigrasikan ke Produksi (#browser-shell).
 * Output: 16 PNG di tests/visual/out/desktop/ + manifest.json
 * Jalankan: node tests/visual/verify-desktop.js
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..', '..');
const OUT_DIR = path.join(__dirname, 'out', 'desktop');
const FROZEN_ISO = '2026-12-19T09:00:00+07:00';
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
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

async function prepareContext(browser, theme) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: theme === 'dark' ? 'dark' : 'light',
    reducedMotion: 'reduce',
  });

  // Stub semua request eksternal agar Chromium offline tidak memunculkan console.error / pageerror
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
    if (lower.includes('favicon') || lower.includes('s2/favicons') || lower.includes('icons.duckduckgo.com') || /\.(png|jpe?g|webp|gif|ico)(\?|$)/.test(lower)) {
      return route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG });
    }
    if (lower.endsWith('.js') || lower.includes('cdn.jsdelivr.net')) {
      return route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', body: '/* stubbed offline */' });
    }
    if (lower.includes('fonts.googleapis.com') || lower.endsWith('.css')) {
      return route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: '' });
    }
    return route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: '' });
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

    window.__today = '2026-12-19';
    try {
      localStorage.setItem('rk-shell-mode', 'browser');
      localStorage.setItem('rk-theme', themeName);
    } catch (_) {}
  }, { frozenIso: FROZEN_ISO, themeName: theme });

  return ctx;
}

async function seedDeterministicState(page, theme) {
  await page.evaluate((t) => {
    window.__today = '2026-12-19';
    document.documentElement.setAttribute('data-theme', t);
    if (typeof window.setShellMode === 'function') window.setShellMode('browser');
    if (typeof window.switchYear === 'function') window.switchYear(2026);
    if (!window.S) return;

    window.S.startMonth = 11;
    window.S.smManual = true;
    const rawCards = [
      { id: 'c_jago', bankId: 'jago', tierId: 'jago-visa-fisik', alias: 'Kantong Rumah Tangga', last4: '0391', bal: 6850000, active: true },
      { id: 'c_mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Debit Utama', last4: '4820', bal: 4200000, active: true },
      { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', bal: 3200000, active: true },
      { id: 'c_blu', bankId: 'blu', tierId: 'blu-debit', alias: 'Langganan Digital', last4: '7219', bal: 1044000, active: false },
    ];
    window.S.cards = typeof window.rkHydrateCard === 'function'
      ? rawCards.map((c, i) => window.rkHydrateCard(c, i))
      : rawCards;
    window.S.saldo = window.S.cards.filter((c) => c.active !== false).reduce((s, c) => s + (+c.bal || 0), 0);

    window.S.items = [
      { id: 'b_biznet', name: 'WiFi Biznet', price: 375000, n: 1, unit: 'bulan', start: '2026-01-17', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 'b_pln', name: 'Listrik PLN', price: 450000, n: 1, unit: 'bulan', start: '2026-01-19', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 'b_netflix', name: 'Netflix Premium', price: 186000, n: 1, unit: 'bulan', start: '2026-01-22', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 'b_spotify', name: 'Spotify Family', price: 86900, n: 1, unit: 'bulan', start: '2026-01-12', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 'b_bpjs', name: 'BPJS Kesehatan', price: 150000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
    ];
    window.S.paid = {
      'b_bpjs|2026-12-10': 1,
      'b_spotify|2026-12-12': 1,
    };
    window.S.skip = {};
    window.S.real = {
      'b_bpjs|2026-12-10': { tx: 'tx_bpjs' },
      'b_spotify|2026-12-12': { tx: 'tx_spot' },
    };
    window.S.adj = [];

    const P = typeof window.kasLinked === 'function' ? window.kasLinked() : null;
    if (P) {
      P.tx = [
        // Okt 2026 (agar grafik Verdelo multi-minggu terisi)
        { id: 'tx_oct_g', d: '2026-10-05', t: '+', amt: 8200000, cat: 'Gaji', note: 'Gaji Oktober', cardId: 'c_mandiri' },
        { id: 'tx_oct_1', d: '2026-10-08', t: '-', amt: 1450000, cat: 'Belanja', note: 'Tokopedia', cardId: 'c_jago' },
        { id: 'tx_oct_2', d: '2026-10-16', t: '-', amt: 980000, cat: 'Makanan', note: 'Superindo', cardId: 'c_jago' },
        { id: 'tx_oct_3', d: '2026-10-27', t: '-', amt: 620000, cat: 'Transport', note: 'Pertamina', cardId: 'c_mandiri' },
        // Nov 2026
        { id: 'tx_nov_g', d: '2026-11-02', t: '+', amt: 8500000, cat: 'Gaji', note: 'Gaji November', cardId: 'c_mandiri' },
        { id: 'tx_nov_1', d: '2026-11-06', t: '-', amt: 1850000, cat: 'Belanja', note: 'Shopee', cardId: 'c_jago' },
        { id: 'tx_nov_2', d: '2026-11-18', t: '-', amt: 740000, cat: 'Makanan', note: 'GoFood', cardId: 'c_jago' },
        { id: 'tx_nov_3', d: '2026-11-26', t: '-', amt: 520000, cat: 'Hiburan', note: 'Netflix', cardId: 'c_blu' },
        // Des 2026
        { id: 'tx_gaji', d: '2026-12-01', t: '+', amt: 8500000, cat: 'Gaji', note: 'Gaji Desember', cardId: 'c_mandiri' },
        { id: 'tx_free', d: '2026-12-06', t: '+', amt: 1800000, cat: 'Freelance', note: 'Fee konsultasi desain', cardId: 'c_bca' },
        { id: 'tx_bpjs', d: '2026-12-10', t: '-', amt: 150000, cat: 'Kesehatan', note: 'BPJS Kesehatan', cardId: 'c_bca', scheduleKey: 'b_bpjs|2026-12-10' },
        { id: 'tx_spot', d: '2026-12-12', t: '-', amt: 86900, cat: 'Hiburan', note: 'Spotify Family', cardId: 'c_jago', scheduleKey: 'b_spotify|2026-12-12' },
        { id: 'tx_idm', d: '2026-12-15', t: '-', amt: 245000, cat: 'Belanja', note: 'Indomaret', cardId: 'c_jago' },
        { id: 'tx_kopi', d: '2026-12-18', t: '-', amt: 52000, cat: 'Makanan', note: 'Kopi Kenangan', cardId: 'c_jago' },
        { id: 'tx_nf_blu', d: '2026-12-05', t: '-', amt: 186000, cat: 'Hiburan', note: 'Netflix Premium', cardId: 'c_blu' },
        // Utang & Piutang aktif (2 utang di badge sidebar Kartu)
        { id: 'tx_debt_p', d: '2026-12-05', t: '-', amt: 450000, cat: 'Piutang', note: 'Raka · Talangan tiket', debt: true, debtKind: 'piutang', debtName: 'Raka', cardId: 'c_mandiri' },
        { id: 'tx_debt_u', d: '2026-12-09', t: '+', amt: 300000, cat: 'Utang', note: 'Dina · Patungan makan', debt: true, debtKind: 'utang', debtName: 'Dina', cardId: 'c_mandiri' },
      ];
      if (typeof window.rkCreateTransferPair === 'function') {
        window.rkCreateTransferPair({
          fromCardId: 'c_mandiri',
          toCardId: 'c_jago',
          amount: 500000,
          adminFee: 0,
          date: '2026-12-14',
          note: 'Top up belanja',
          year: 2026,
        });
      }
    }
    if (typeof window.rkSyncYearSaldoFromCards === 'function') window.rkSyncYearSaldoFromCards(2026);

    if (typeof window.save === 'function') window.save();
    if (typeof window.renderAll === 'function') window.renderAll();

    // Freeze animasi untuk screenshot deterministik
    let st = document.getElementById('rk-visual-freeze-css');
    if (!st) {
      st = document.createElement('style');
      st.id = 'rk-visual-freeze-css';
      document.head.appendChild(st);
    }
    st.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }';
  }, theme);
  await waitStable(page, 300);
}

async function checkVisualInvariants(page, screenLabel) {
  const res = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img.p11-real-art-bg, img[src*="assets/cards/"]'));
    const visibleImgs = imgs.filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && img.offsetParent !== null;
    });
    const brokenImgs = visibleImgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src') || img.src);
    const overflowX = document.documentElement.scrollWidth - window.innerWidth;
    const p1BarCount = Array.from(document.querySelectorAll('#p1-bar, .p1-bar, #p1-preview-bar, .phone-preview-bar'))
      .filter((el) => {
        const st = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      }).length;
    return {
      overflowX,
      p1BarCount,
      visibleCardArtCount: visibleImgs.length,
      brokenImgs,
    };
  });
  if (res.p1BarCount > 0) {
    throw new Error(screenLabel + ': toolbar prototipe P1 masih muncul (count=' + res.p1BarCount + ')');
  }
  if (res.overflowX > 1) {
    throw new Error(screenLabel + ': horizontal overflow terdeteksi (+' + res.overflowX + 'px)');
  }
  if (res.brokenImgs.length > 0) {
    throw new Error(screenLabel + ': gambar kartu gagal dimuat: ' + res.brokenImgs.join(', '));
  }
  return res;
}

async function captureDesktopTheme(browser, baseUrl, theme, manifest, pageErrors, consoleErrors) {
  const ctx = await prepareContext(browser, theme);
  const page = await ctx.newPage();
  page.on('pageerror', (err) => pageErrors.push({ scope: theme, message: err.message }));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ scope: theme, text: msg.text() });
    }
  });

  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#browser-shell', { state: 'visible', timeout: 15000 });
  await waitStable(page, 400);
  await seedDeterministicState(page, theme);

  const snap = async (name) => {
    await waitStable(page, 260);
    // Pastikan semua gambar lokal selesai decode
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img.p11-real-art-bg, img[src*="assets/cards/"]'));
      await Promise.all(imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((r) => { img.onload = r; img.onerror = r; setTimeout(r, 1500); });
      }));
    });
    const inv = await checkVisualInvariants(page, name + '-' + theme);
    const fname = name + '-' + theme + '.png';
    const outPath = path.join(OUT_DIR, fname);
    await page.screenshot({ path: outPath, fullPage: false, animations: 'disabled' });
    const size = fs.statSync(outPath).size;
    if (size <= 10240) throw new Error('PNG terlalu kecil (<=10KB): ' + fname + ' (' + size + ' B)');
    manifest.push({
      screen: name,
      theme,
      file: fname,
      bytes: size,
      overflowX: inv.overflowX,
      p1BarCount: inv.p1BarCount,
      visibleCardArtCount: inv.visibleCardArtCount,
    });
    console.log('CAPTURED ' + fname + ' (' + (size / 1024).toFixed(1) + ' KB, imgs=' + inv.visibleCardArtCount + ', ox=' + inv.overflowX + ')');
  };

  // 1. Home / Rincian
  await page.click('#rk-nav [data-tab="rincian"]');
  await snap('desktop-home');
  const homeSaldo = await page.evaluate(() => (document.getElementById('rincian-saldo-now')?.textContent || '').trim());
  manifest[manifest.length - 1].saldoText = homeSaldo;

  // 2. Tab Kartu -> Sub-tab Transaksi
  await page.click('#rk-nav [data-tab="kas"]');
  await waitStable(page, 220);
  await page.click('[data-p10-sub="tx"]');
  await snap('desktop-kartu-tx');

  // 3. Tab Kartu -> Sub-tab Kartu
  await page.click('[data-p10-sub="cards"]');
  await snap('desktop-kartu-cards');

  // 4. Tab Tagihan -> Kalender / Jadwal
  await page.click('#rk-nav [data-tab="jadwal"]');
  await waitStable(page, 200);
  await snap('desktop-jadwal');

  // 5. Tab Tagihan -> Kelola Item Tagihan
  await page.click('#p6-tagihan-bar [data-p6-sub="kelola"]');
  await snap('desktop-item');

  // 6. Modal Pindah Saldo
  await page.click('#rk-nav [data-tab="kas"]');
  await waitStable(page, 200);
  await page.click('#p10-btn-transfer');
  await waitStable(page, 240);
  await snap('desktop-modal-transfer');
  await page.evaluate(() => {
    const x = document.getElementById('p10-trf-x');
    if (x) x.click();
    else if (typeof window.brCloseModal === 'function') window.brCloseModal('p10-transfer-modal');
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

  // 8. Modal Cadangan & Ekspor
  await page.evaluate(() => {
    if (typeof window.brOpenModal === 'function') window.brOpenModal('modal-backup');
    else {
      const m = document.getElementById('modal-backup');
      if (!m) throw new Error('modal-backup tidak ditemukan');
      m.hidden = false;
      m.classList.add('open');
    }
  });
  await waitStable(page, 240);
  await snap('desktop-modal-backup');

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
  const pageErrors = [];
  const consoleErrors = [];
  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
    });
    for (const theme of ['light', 'dark']) {
      await captureDesktopTheme(browser, baseUrl, theme, manifest, pageErrors, consoleErrors);
    }
    const manifestPath = path.join(OUT_DIR, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify({
      generatedAt: new Date().toISOString(),
      frozenDate: FROZEN_ISO,
      source: 'index.html',
      browser: path.basename(executablePath),
      totalScreenshots: manifest.length,
      pageErrors,
      consoleErrors,
      entries: manifest,
    }, null, 2) + '\n', 'utf8');

    console.log('\nDONE:', manifest.length, 'PNGs,', pageErrors.length, 'pageErrors,', consoleErrors.length, 'consoleErrors');
    if (manifest.length !== 16 || pageErrors.length > 0 || consoleErrors.length > 0) {
      if (pageErrors.length) console.error('PAGE ERRORS:', JSON.stringify(pageErrors, null, 2));
      if (consoleErrors.length) console.error('CONSOLE ERRORS:', JSON.stringify(consoleErrors, null, 2));
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('GAGAL verify-desktop:', err);
  process.exit(1);
});
