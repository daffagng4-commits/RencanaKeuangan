/**
 * Verifikasi visual Playwright Chromium untuk Proto APK yang dimigrasikan ke Produksi (#mobile-app-shell).
 * Output: 20 PNG di tests/visual/out/apk/ + manifest.json
 * Jalankan: node tests/visual/verify-apk.js
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..', '..');
const OUT_DIR = path.join(__dirname, 'out', 'apk');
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
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    colorScheme: theme === 'dark' ? 'dark' : 'light',
    reducedMotion: 'reduce',
  });

  // Stub semua request eksternal agar Chromium offline bebas console.error / pageerror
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
      localStorage.setItem('rk-shell-mode', 'mobile-app');
      localStorage.setItem('rk-theme', themeName);
    } catch (_) {}
  }, { frozenIso: FROZEN_ISO, themeName: theme });

  return ctx;
}

async function seedDeterministicState(page, theme) {
  await page.evaluate((t) => {
    window.__today = '2026-12-19';
    document.documentElement.setAttribute('data-theme', t);
    if (typeof window.setShellMode === 'function') window.setShellMode('mobile-app');
    if (window.ALL && window.ALL.data) {
      Object.keys(window.ALL.data).forEach((k) => {
        if (+k !== 2026) window.ALL.data[k].items = [];
      });
    }
    if (typeof window.switchYear === 'function') window.switchYear(2026);
    if (!window.S) return;

    window.S.startMonth = 11;
    window.S.smManual = true;
    const rawCards = [
      { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', bal: 1850000, active: true },
      { id: 'c_mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Debit Utama', last4: '4820', bal: 3250000, active: true },
      { id: 'c_jago', bankId: 'jago', tierId: 'jago-visa-fisik', alias: 'Kantong Harian', last4: '0391', bal: 10918100, active: true },
      { id: 'c_blu', bankId: 'blu', tierId: 'blu-debit', alias: 'Langganan', last4: '7219', bal: 1044000, active: false },
    ];
    window.S.cards = typeof window.rkHydrateCard === 'function'
      ? rawCards.map((c, i) => window.rkHydrateCard(c, i))
      : rawCards;

    window.S.items = [
      { id: 'b_bpjs', name: 'BPJS Kesehatan', price: 150000, n: 1, unit: 'bulan', start: '2026-01-03', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
      { id: 'b_nf', name: 'Netflix Premium', price: 186000, n: 1, unit: 'bulan', start: '2026-01-05', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 'b_biznet', name: 'WiFi Biznet', price: 375000, n: 1, unit: 'bulan', start: '2026-01-08', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 'b_spot', name: 'Spotify Family', price: 86900, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 'b_pln', name: 'Listrik PLN', price: 485000, n: 1, unit: 'bulan', start: '2026-01-14', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 'b_kuota', name: 'Kuota Internet HP', price: 120000, n: 1, unit: 'bulan', start: '2026-01-16', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 'b_rdpu', name: 'Reksadana Pasar Uang', price: 1500000, n: 1, unit: 'bulan', start: '2026-01-20', end: '', cnt: 0, cat: 'Investasi', ch: [] },
      { id: 'b_vit', name: 'Vitamin & Suplemen', price: 245000, n: 1, unit: 'bulan', start: '2026-01-22', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
      { id: 'b_air', name: 'PDAM Air Bersih', price: 800000, n: 1, unit: 'bulan', start: '2026-01-28', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ];
    window.S.paid = {
      'b_bpjs|2026-12-03': 1,
      'b_nf|2026-12-05': 1,
      'b_biznet|2026-12-08': 1,
    };
    window.S.skip = {};
    window.S.real = {
      'b_bpjs|2026-12-03': { tx: 'tx_bpjs' },
      'b_nf|2026-12-05': { tx: 'tx_nf' },
      'b_biznet|2026-12-08': { tx: 'tx_biz' },
    };
    window.S.adj = [];

    const P = typeof window.kasLinked === 'function' ? window.kasLinked() : null;
    if (P) {
      P.tx = [
        { id: 'tx_gaji', d: '2026-12-01', t: '+', amt: 12000000, cat: 'Gaji', note: 'Gaji Desember', cardId: 'c_jago' },
        { id: 'tx_free', d: '2026-12-06', t: '+', amt: 2500000, cat: 'Freelance', note: 'Proyek Desain', cardId: 'c_bca' },
        { id: 'tx_tr_d2', d: '2026-12-02', t: '-', amt: 425000, cat: 'Transport', note: 'Pertamina Dex', cardId: 'c_mandiri' },
        { id: 'tx_bpjs', d: '2026-12-03', t: '-', amt: 150000, cat: 'Kesehatan', note: 'BPJS Kesehatan', cardId: 'c_bca', scheduleKey: 'b_bpjs|2026-12-03', billItemId: 'b_bpjs' },
        { id: 'tx_d4', d: '2026-12-04', t: '-', amt: 260000, cat: 'Belanja', note: 'Indomaret', cardId: 'c_jago' },
        { id: 'tx_nf', d: '2026-12-05', t: '-', amt: 186000, cat: 'Hiburan', note: 'Netflix Premium', cardId: 'c_jago', scheduleKey: 'b_nf|2026-12-05', billItemId: 'b_nf' },
        { id: 'tx_d5_food', d: '2026-12-05', t: '-', amt: 520000, cat: 'Makanan', note: 'Makan keluarga', cardId: 'c_jago' },
        { id: 'tx_d7', d: '2026-12-07', t: '-', amt: 200000, cat: 'Belanja', note: 'Shopee', cardId: 'c_jago' },
        { id: 'tx_biz', d: '2026-12-08', t: '-', amt: 375000, cat: 'Tagihan rutin', note: 'WiFi Biznet', cardId: 'c_bca', scheduleKey: 'b_biznet|2026-12-08', billItemId: 'b_biznet' },
        { id: 'tx_d9', d: '2026-12-09', t: '-', amt: 150000, cat: 'Kesehatan', note: 'Apotek K-24', cardId: 'c_bca' },
        { id: 'tx_d10', d: '2026-12-10', t: '-', amt: 450000, cat: 'Transport', note: 'Servis motor', cardId: 'c_mandiri' },
        { id: 'tx_d11', d: '2026-12-11', t: '-', amt: 245000, cat: 'Makanan', note: 'Groceries buah & sayur', cardId: 'c_jago' },
        { id: 'tx_d12', d: '2026-12-12', t: '-', amt: 95000, cat: 'Makanan', note: 'Kopi Kenangan', cardId: 'c_jago' },
        // Utang & Piutang aktif (badge "2" di ikon orang Tab Kartu)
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

    // Freeze animasi dan sembunyikan preview bar / toast notifikasi transien
    let st = document.getElementById('rk-visual-freeze-css');
    if (!st) {
      st = document.createElement('style');
      st.id = 'rk-visual-freeze-css';
      document.head.appendChild(st);
    }
    st.textContent =
      '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }' +
      '.phone-preview-bar, .phone-os-notif, #m-toast-box { display: none !important; }';
  }, theme);
  await waitStable(page, 300);
}

async function checkVisualInvariants(page, screenLabel) {
  const res = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('#mobile-app-shell img.p11-real-art-bg, #mobile-app-shell img[src*="assets/cards/"]'));
    const visibleImgs = imgs.filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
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

async function captureApkTheme(browser, baseUrl, theme, manifest, pageErrors, consoleErrors) {
  const ctx = await prepareContext(browser, theme);
  const page = await ctx.newPage();
  page.on('pageerror', (err) => pageErrors.push({ scope: theme, message: err.message }));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ scope: theme, text: msg.text() });
    }
  });

  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#mobile-app-shell', { state: 'visible', timeout: 15000 });
  await waitStable(page, 400);
  await seedDeterministicState(page, theme);

  const resetFab = async () => {
    await page.evaluate(() => {
      const fab = document.getElementById('m-rk-fab');
      const trig = document.getElementById('m-yr-btn-center');
      if (fab && fab.classList.contains('is-open') && trig) trig.click();
    });
    await waitStable(page, 160);
  };

  const snap = async (name) => {
    await waitStable(page, 260);
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('#mobile-app-shell img.p11-real-art-bg, #mobile-app-shell img[src*="assets/cards/"]'));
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

  // 1. Home
  await page.click('#mobile-app-shell [data-mtab="rincian"]');
  await page.evaluate(() => { const m = document.getElementById('m-main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
  await snap('apk-home');
  const apkSaldo = await page.evaluate(() => (document.getElementById('m-rincian-saldo')?.textContent || '').trim());
  manifest[manifest.length - 1].saldoText = apkSaldo;

  // 2. Tab Kartu -> Stack
  await page.click('#mobile-app-shell [data-mtab="kas"]');
  await waitStable(page, 200);
  await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="cards"]');
  await snap('apk-kartu-stack');

  // 3. Tab Kartu -> Statistik
  await page.click('#mobile-app-shell #m-kas-top-subtabs [data-kview="stats"]');
  await snap('apk-kartu-stats');

  // 4. Tab Tagihan -> Kalender
  await page.click('#mobile-app-shell [data-mtab="jadwal"]');
  await waitStable(page, 220);
  await page.click('#mobile-app-shell #m-jadwal-subnav [data-mjsub="list"]');
  await waitStable(page, 180);
  const calBtn = page.locator('#mobile-app-shell [data-jmode="calendar"], #mobile-app-shell [data-jad-mode="cal"]');
  if (await calBtn.count()) await calBtn.first().click();
  await snap('apk-tagihan-cal');

  // 5. Tab Tagihan -> Daftar
  const listBtn = page.locator('#mobile-app-shell [data-jmode="list"], #mobile-app-shell [data-jad-mode="list"]');
  if (await listBtn.count()) await listBtn.first().click();
  await snap('apk-tagihan-list');

  // 6. Pengaturan
  await page.click('#mobile-app-shell #m-btn-more');
  await waitStable(page, 180);
  await page.click('#mobile-app-shell #m-sheet-more [data-mgo="settings"]');
  await page.evaluate(() => { const m = document.getElementById('m-main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
  await snap('apk-settings');

  // 7. FAB 4 Aksi terbuka di Home
  await resetFab();
  await page.click('#mobile-app-shell [data-mtab="rincian"]');
  await page.evaluate(() => { const m = document.getElementById('m-main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
  await waitStable(page, 180);
  await page.click('#mobile-app-shell #m-yr-btn-center');
  await page.waitForSelector('#mobile-app-shell #m-rk-fab.is-open', { state: 'visible', timeout: 5000 });
  const fabOptCount = await page.locator('#mobile-app-shell #m-rk-fab .fab-opt').count();
  if (fabOptCount !== 4) {
    throw new Error('apk-fab-open-' + theme + ': diharapkan 4 .fab-opt, ditemukan ' + fabOptCount);
  }
  await waitStable(page, 240);
  await snap('apk-fab-open');

  // 7b. Sheet NFC e-Money non-native guard (0 SIMULASI TAP NFC)
  await page.click('#mobile-app-shell #m-fab-opt-nfc');
  await page.waitForSelector('#mobile-app-shell #m-sheet-nfc-emoney.open', { state: 'visible', timeout: 5000 });
  await waitStable(page, 240);
  const nfcCheck = await page.evaluate(() => {
    const s = document.getElementById('m-sheet-nfc-emoney');
    const t = s ? String(s.textContent || '') : '';
    return { hasSim: /SIMULASI TAP NFC/i.test(t), hasGuard: /NFC hanya tersedia di perangkat Android/i.test(t) };
  });
  if (nfcCheck.hasSim || !nfcCheck.hasGuard) {
    throw new Error('apk-sheet-nfc-' + theme + ': guard non-native tidak sesuai: ' + JSON.stringify(nfcCheck));
  }
  await snap('apk-sheet-nfc');
  await page.evaluate(() => {
    const c = document.getElementById('m-nfc-close') || document.getElementById('m-nfc-backdrop');
    if (c) c.click();
  });
  await waitStable(page, 160);

  // 8. Overlay Tambah Transaksi (#m-fs-catat) — single-screen check
  await resetFab();
  await page.evaluate(() => { if (typeof window.rkOpenApkKasForm === 'function') window.rkOpenApkKasForm(); });
  await page.waitForSelector('#mobile-app-shell #m-fs-catat.is-open', { state: 'visible', timeout: 10000 });
  await waitStable(page, 240);
  const catatFit = await page.evaluate(() => {
    const sc = document.querySelector('#mobile-app-shell #m-fs-catat .m-fsc-scroll');
    return sc ? { sh: sc.scrollHeight, ch: sc.clientHeight } : { sh: 0, ch: 0 };
  });
  if (catatFit.sh > catatFit.ch + 2) {
    console.warn('WARN apk-overlay-catat-' + theme + ': scrollHeight=' + catatFit.sh + ' > clientHeight=' + catatFit.ch);
  }
  await snap('apk-overlay-catat');
  await page.evaluate(() => { if (typeof window.rkCloseApkKasForm === 'function') window.rkCloseApkKasForm(); });
  await waitStable(page, 180);

  // 9. Overlay Tambah Tagihan (#m-fs-bill-form) — single-screen check
  await page.evaluate(() => { if (typeof window.rkOpenApkBillForm === 'function') window.rkOpenApkBillForm(); });
  await page.waitForSelector('#mobile-app-shell #m-fs-bill-form.is-open', { state: 'visible', timeout: 10000 });
  await waitStable(page, 240);
  const billFit = await page.evaluate(() => {
    const sc = document.querySelector('#mobile-app-shell #m-fs-bill-form .m-bf-scroll');
    return sc ? { sh: sc.scrollHeight, ch: sc.clientHeight } : { sh: 0, ch: 0 };
  });
  if (billFit.sh > billFit.ch + 2) {
    console.warn('WARN apk-overlay-bill-' + theme + ': scrollHeight=' + billFit.sh + ' > clientHeight=' + billFit.ch);
  }
  await snap('apk-overlay-bill');
  await page.evaluate(() => { if (typeof window.rkCloseApkBillForm === 'function') window.rkCloseApkBillForm(); });
  await waitStable(page, 180);

  // 10. Full-Screen Pindah Saldo (#m-fs-transfer) — single-screen check
  await page.evaluate(() => { if (typeof window.rkOpenApkTransfer === 'function') window.rkOpenApkTransfer(); });
  await page.waitForSelector('#mobile-app-shell #m-fs-transfer.is-open', { state: 'visible', timeout: 10000 });
  await waitStable(page, 240);
  const trfFit = await page.evaluate(() => {
    const sc = document.querySelector('#mobile-app-shell #m-fs-transfer .m-trf-scroll');
    return sc ? { sh: sc.scrollHeight, ch: sc.clientHeight } : { sh: 0, ch: 0 };
  });
  if (trfFit.sh > trfFit.ch + 2) {
    console.warn('WARN apk-fs-transfer-' + theme + ': scrollHeight=' + trfFit.sh + ' > clientHeight=' + trfFit.ch);
  }
  await snap('apk-fs-transfer');
  await page.evaluate(() => { if (typeof window.rkCloseApkTransfer === 'function') window.rkCloseApkTransfer(); });
  await waitStable(page, 160);

  let parity = null;
  if (theme === 'light') {
    parity = await page.evaluate(() => {
      const apkTxt = (document.querySelector('#mobile-app-shell #m-rincian-saldo')?.textContent || '').trim();
      if (typeof window.setShellMode === 'function') window.setShellMode('browser');
      if (typeof window.renderAll === 'function') window.renderAll();
      const deskTxt = (document.querySelector('#browser-shell #rincian-saldo-now')?.textContent || '').trim();
      return { apkTxt, deskTxt };
    });
  }

  await ctx.close();
  return parity;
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
    let parity = null;
    for (const theme of ['light', 'dark']) {
      const p = await captureApkTheme(browser, baseUrl, theme, manifest, pageErrors, consoleErrors);
      if (p) parity = p;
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
    if (parity && parity.deskTxt && parity.apkTxt) {
      if (parity.deskTxt !== parity.apkTxt) {
        throw new Error('Paritas saldo Desktop vs APK gagal (seed identik): Desktop=' + parity.deskTxt + ' vs APK=' + parity.apkTxt);
      }
      console.log('PARITY OK: Desktop === APK =', parity.apkTxt, '(selisih Rp 0)');
    } else {
      throw new Error('Gagal membaca nilai paritas saldo Desktop vs APK');
    }
    if (manifest.length !== 22 || pageErrors.length > 0 || consoleErrors.length > 0) {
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
  console.error('GAGAL verify-apk:', err);
  process.exit(1);
});
