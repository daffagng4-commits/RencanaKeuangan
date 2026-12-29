import { createRecorder, startDistServer, launchChrome, installOfflineRoute, safeShotPath } from './_common.mjs';

const rec = createRecorder('03-ui-consistency-audit');
const { server, port, baseUrl } = await startDistServer();
const browser = await launchChrome(['--enable-precise-memory-info']);

async function runAsync(opts, fn) {
  try {
    const out = await fn();
    if (out && out.status) rec.record({ ...opts, ...out });
    else rec.pass({ ...opts, actual: (out && out.actual) || opts.expected || 'OK', evidence: (out && out.evidence) || '' });
  } catch (err) {
    rec.fail({
      ...opts,
      severity: opts.severity || 'P1',
      actual: `Exception: ${err && err.message ? err.message : String(err)}`,
      evidence: String(err && err.stack ? err.stack : err).slice(0, 420),
    });
  }
}

function seedUiData() {
  window.__today = '2026-12-29';
  window.switchYear(2026);
  window.S.startMonth = 11;
  window.S.smManual = true;
  window.S.cards = [
    { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1234', bal: 4000000, active: true },
    { id: 'c_cash', bankId: 'cash', alias: 'Dompet Tunai', bal: 500000, active: true },
    { id: 'c_off', bankId: 'mandiri', tierId: 'mandiri-gold', alias: 'Mandiri Simpan', last4: '5678', bal: 300000, active: false },
  ];
  window.S.items = [
    { id: 1, name: 'Internet Fiber', cat: 'Utilitas', price: 350000, n: 1, unit: 'bulan', start: '2026-12-10', end: '', cnt: 0, ch: [] },
    { id: 2, name: 'Listrik PLN', cat: 'Utilitas', price: 450000, n: 1, unit: 'bulan', start: '2026-12-30', end: '', cnt: 0, ch: [] },
    { id: 3, name: 'Musik Family', cat: 'Hiburan', price: 120000, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, ch: [] },
  ];
  window.S.paid = { '1|2026-12-10': 1 };
  window.S.skip = { '3|2026-12-20': 1 };
  window.S.real = { '1|2026-12-10': { tx: 'tx_b1' } };
  const P = window.kasLinked();
  if (P) {
    P.tx = [
      { id: 'tx_b1', d: '2026-12-10', t: '-', amt: 350000, cat: 'Utilitas', note: 'Internet Fiber', cardId: 'c_bca', billItemId: '1', scheduleKey: '1|2026-12-10', realized: true },
      { id: 'tx_in', d: '2026-12-05', t: '+', amt: 1500000, cat: 'Gaji', note: 'Bonus', cardId: 'c_bca', realized: true },
      { id: 'tx_o1', d: '2026-12-18', t: '-', amt: 125000, cat: 'Makan & Minum', note: 'Makan Malam', cardId: 'c_cash', realized: true },
      { id: 'tx_sc', d: '2026-12-31', t: '-', amt: 700000, cat: 'Belanja', note: 'Rencana Belanja', cardId: 'c_bca' },
    ];
  }
  window.save();
  window.renderAll();
}

async function openSeededPage(mode, vp, theme = 'light') {
  const isApk = mode === 'mobile-app';
  const ctx = await browser.newContext({ viewport: vp, hasTouch: isApk });
  const page = await ctx.newPage();
  const errors = [];
  await installOfflineRoute(page, port);
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(`${baseUrl}?${isApk ? 'mode=app&' : ''}local=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.renderAll === 'function' && typeof window.setTheme === 'function', { timeout: 15000 });
  await page.evaluate(seedUiData);
  await page.evaluate((t) => {
    window.setTheme(t);
    document.querySelectorAll('.m-os-notif, .rk-os-notif').forEach((el) => el.remove());
  }, theme);
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}

try {
  // ===================== AREA 1: VISUAL & LAYOUT MULTI-LAYAR (APK + DESKTOP) =====================
  const apkVps = [
    { width: 360, height: 640, label: '360x640' },
    { width: 390, height: 844, label: '390x844' },
    { width: 430, height: 932, label: '430x932' },
    { width: 390, height: 460, label: '390x460 (keyboard)' },
  ];
  const apkTabs = ['rincian', 'kas', 'jadwal', 'sim', 'trip', 'settings'];

  for (const vp of apkVps) {
    const theme = vp.width === 390 && vp.height === 844 ? 'light' : (vp.width === 430 ? 'dark' : 'light');
    const { ctx, page, errors } = await openSeededPage('mobile-app', { width: vp.width, height: vp.height }, theme);
    try {
      for (const tab of apkTabs) {
        await runAsync({
          areaNo: 1, layer: 'L1', platform: `APK ${vp.label} (${theme})`, severity: 'P1',
          title: `Tab APK "${tab}" bebas horizontal overflow & error JS pada ${vp.label}`,
          expected: `scrollWidth <= ${vp.width} dan 0 error JS`,
        }, async () => {
          await page.evaluate((tb) => window.switchMobileTab(tb), tab);
          await page.waitForTimeout(180);
          const m = await page.evaluate(() => ({
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          }));
          let shot = '';
          if (m.overflow || errors.length > 0 || (vp.label === '390x844' && (tab === 'rincian' || tab === 'kas'))) {
            shot = safeShotPath(`apk-${vp.width}x${vp.height}-${tab}-${theme}`);
            await page.screenshot({ path: shot, fullPage: false });
          }
          if (m.overflow || errors.length > 0) {
            return { status: 'FAIL', actual: `scrollW=${m.sw}/${m.iw}, errors=${errors.length}`, evidence: errors.join(' | '), screenshotPath: shot };
          }
          return { status: 'PASS', actual: `scrollW=${m.sw}/${m.iw}, errors=0`, screenshotPath: shot };
        });
      }
    } finally { await ctx.close(); }
  }

  // APK dark mode snapshot & overlays on 390x844
  {
    const { ctx, page, errors } = await openSeededPage('mobile-app', { width: 390, height: 844 }, 'dark');
    try {
      const ovs = [
        ['catat', () => window.rkOpenApkKasForm && window.rkOpenApkKasForm()],
        ['bill-form', () => window.rkOpenApkBillForm && window.rkOpenApkBillForm()],
        ['transfer', () => window.rkOpenApkTransfer && window.rkOpenApkTransfer()],
      ];
      for (const [name, fn] of ovs) {
        await runAsync({
          areaNo: 1, layer: 'L1', platform: 'APK 390x844 (dark)', severity: 'P1',
          title: `Overlay APK "${name}" muat rapi di viewport 390x844 Dark`,
          expected: 'scrollWidth <= 390, 0 error JS',
        }, async () => {
          await page.evaluate(fn);
          await page.waitForTimeout(250);
          const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, ov: document.documentElement.scrollWidth > window.innerWidth + 1 }));
          const shot = safeShotPath(`apk-overlay-${name}-dark`);
          await page.screenshot({ path: shot, fullPage: false });
          await page.evaluate(() => { if (typeof window.rkHandleAndroidBack === 'function') window.rkHandleAndroidBack(); });
          await page.waitForTimeout(150);
          return { status: !m.ov && errors.length === 0 ? 'PASS' : 'FAIL', actual: `scrollW=${m.sw}/${m.iw}, errors=${errors.length}`, screenshotPath: shot };
        });
      }
    } finally { await ctx.close(); }
  }

  // Desktop 1280x800 (Light) & 1440x900 (Dark)
  for (const [vp, theme] of [[{ width: 1280, height: 800 }, 'light'], [{ width: 1440, height: 900 }, 'dark']]) {
    const { ctx, page, errors } = await openSeededPage('browser', vp, theme);
    try {
      const tabs = ['rincian', 'kas', 'jadwal', 'item', 'sim', 'trip'];
      for (const tab of tabs) {
        await runAsync({
          areaNo: 1, layer: 'L1', platform: `Desktop ${vp.width}x${vp.height} (${theme})`, severity: 'P1',
          title: `Tab Desktop "${tab}" bebas horizontal overflow & error JS`,
          expected: `scrollWidth <= ${vp.width}, 0 error`,
        }, async () => {
          await page.evaluate((tb) => {
            const btn = document.querySelector(`#browser-shell .nav-btn[data-tab="${tb}"], #browser-shell [data-t="${tb}"]`);
            if (btn) btn.click();
          }, tab);
          await page.waitForTimeout(200);
          const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, ov: document.documentElement.scrollWidth > window.innerWidth + 1 }));
          let shot = '';
          if (m.ov || errors.length > 0 || (tab === 'rincian' || tab === 'sim')) {
            shot = safeShotPath(`desk-${vp.width}-${tab}-${theme}`);
            await page.screenshot({ path: shot, fullPage: false });
          }
          return { status: !m.ov && errors.length === 0 ? 'PASS' : 'FAIL', actual: `scrollW=${m.sw}/${m.iw}, errors=${errors.length}`, screenshotPath: shot };
        });
      }
    } finally { await ctx.close(); }
  }

  // ===================== AREA 4 & 8: Z-INDEX, SPAM KLIK, BACK ANDROID & IZIN DITOLAK =====================
  {
    const { ctx, page, errors } = await openSeededPage('mobile-app', { width: 390, height: 844 }, 'light');
    try {
      await runAsync({
        areaNo: 4, layer: 'L3', platform: 'APK', severity: 'P1',
        title: 'Z-Index stack sheet bertingkat (#m-fs-catat -> Jenis Utang/Piutang) berada di lapisan paling atas',
        expected: 'elementFromPoint di tengah sheet mengenai .entry-sheet / tombol opsi',
      }, async () => {
        await page.evaluate(() => {
          window.rkOpenApkKasForm();
          document.getElementById('m-fsc-type-dd')?.click();
          document.querySelector('#m-sheet-catat-type [data-pick-type="debt"]')?.click();
          document.getElementById('m-kas-kind-open')?.click();
        });
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const btn = document.querySelector('#m-fs-catat [data-entry-panel="kind"] button');
          if (!btn) return { found: false };
          const rc = btn.getBoundingClientRect();
          const topEl = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2);
          return { found: true, hitSelf: topEl === btn || btn.contains(topEl), hitTag: topEl && topEl.tagName, hitCls: topEl && topEl.className };
        });
        return { status: r.found && r.hitSelf ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
      });

      await runAsync({
        areaNo: 8, layer: 'L3', platform: 'APK', severity: 'P0',
        title: 'Tombol Back Android (rkHandleAndroidBack) menutup overlay lapis demi lapis tanpa keluar aplikasi',
        expected: 'Lapis 1 tutup sheet jenis -> Lapis 2 tutup #m-fs-catat -> exitApp tidak dipanggil',
      }, async () => {
        const r = await page.evaluate(() => {
          window.__exitCalled = false;
          window.Capacitor = {
            isNativePlatform: () => true,
            Plugins: {
              App: {
                exitApp: () => { window.__exitCalled = true; },
                addListener: () => Promise.resolve({ remove: () => {} }),
              },
            },
          };
          const s1 = window.rkHandleAndroidBack();
          const fsStillOpenAfter1 = document.getElementById('m-fs-catat')?.classList.contains('is-open');
          const s2 = window.rkHandleAndroidBack();
          const fsOpenAfter2 = document.getElementById('m-fs-catat')?.classList.contains('is-open');
          return { s1, fsStillOpenAfter1, s2, fsOpenAfter2, exitCalled: window.__exitCalled };
        });
        return { status: r.fsStillOpenAfter1 && !r.fsOpenAfter2 && !r.exitCalled ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
      });

      await runAsync({
        areaNo: 8, layer: 'L3', platform: 'APK', severity: 'P0',
        title: 'Spam klik Simpan 5x dalam 200ms di #m-fs-catat hanya menyimpan tepat 1 transaksi',
        expected: 'delta txCount === 1 (tidak terduplikasi menjadi 2–5)',
      }, async () => {
        const r = await page.evaluate(async () => {
          window.rkOpenApkKasForm();
          await new Promise((res) => setTimeout(res, 150));
          const before = window.kasLinked().tx.length;
          const fs = document.getElementById('m-fs-catat');
          ['2', '5', 'aux'].forEach((k) => fs.querySelector(`[data-ikp="${k}"]`)?.click());
          const cardOpen = fs.querySelector('[data-entry-open="card"]');
          if (cardOpen) {
            cardOpen.click();
            const rad = fs.querySelector('#m-kas-source-card input[type="radio"][value="c_bca"]');
            if (rad) { rad.checked = true; rad.dispatchEvent(new Event('change', { bubbles: true })); }
            fs.querySelector('[data-entry-close]')?.click();
          }
          const note = document.getElementById('m-kas-note');
          if (note) { note.value = 'SpamTest'; note.dispatchEvent(new Event('input', { bubbles: true })); }
          const sub = document.getElementById('m-fsc-submit');
          for (let i = 0; i < 5; i++) {
            sub?.click();
            await new Promise((res) => setTimeout(res, 25));
          }
          await new Promise((res) => setTimeout(res, 250));
          const after = window.kasLinked().tx.length;
          const added = window.kasLinked().tx.filter((x) => x.note === 'SpamTest').length;
          return { before, after, delta: after - before, spamCount: added };
        });
        const shot = r.delta !== 1 ? safeShotPath('fail-spam-click-catat') : '';
        if (shot) await page.screenshot({ path: shot });
        return {
          status: r.delta === 1 ? 'PASS' : 'FAIL',
          severity: r.delta > 1 ? 'P0' : (r.delta === 0 ? 'P1' : 'INFO'),
          actual: `before=${r.before}, after=${r.after}, delta=${r.delta}, spamCount=${r.spamCount}`,
          evidence: r.delta > 1 ? 'Tombol Simpan tidak memiliki in-flight lock sehingga klik beruntun menggandakan transaksi!' : (r.delta === 0 ? 'Submit gagal menyimpan transaksi di skenario uji.' : ''),
          screenshotPath: shot,
        };
      });

      await runAsync({
        areaNo: 8, layer: 'L3', platform: 'APK', severity: 'P2',
        title: 'Simulasi izin kamera & mikrofon ditolak (NotAllowedError) tidak menimbulkan pageerror',
        expected: '0 uncaught error',
      }, async () => {
        const r = await page.evaluate(async () => {
          const orig = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
          if (navigator.mediaDevices) {
            navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
          }
          try {
            let caught = false;
            try { await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { caught = true; }
            return { caught, hasMediaDevices: !!navigator.mediaDevices };
          } finally {
            if (navigator.mediaDevices && orig) navigator.mediaDevices.getUserMedia = orig;
          }
        });
        return { status: errors.length === 0 ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
      });
    } finally { await ctx.close(); }
  }

  // Reduced motion check
  {
    const { ctx, page } = await openSeededPage('mobile-app', { width: 390, height: 844 }, 'light');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await runAsync({
        areaNo: 4, layer: 'L1', platform: 'APK', severity: 'P2',
        title: 'prefers-reduced-motion: reduce aktif & terdeteksi oleh matchMedia',
        expected: 'matches === true',
      }, async () => {
        const ok = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        return { status: ok ? 'PASS' : 'WARN', actual: `matches=${ok}` };
      });
    } finally { await ctx.close(); }
  }

  // ===================== AREA 11: CROSS-FEATURE COMPONENT CONSISTENCY AUDIT (LAPIS 4) =====================
  {
    const { ctx, page } = await openSeededPage('mobile-app', { width: 390, height: 844 }, 'light');
    try {
      await runAsync({
        areaNo: 11, layer: 'L4', platform: 'APK', severity: 'P2',
        title: 'Audit konsistensi warna merah saldo bahaya: Hero (#m-metric-end) === Laporan (#m-report-preview)',
        expected: 'Keduanya memakai token warna bahaya (rgb(201, 59, 59)) saat proyeksi <= 0',
      }, async () => {
        const r = await page.evaluate(() => {
          window.S.cards = [{ id: 'c1', bankId: 'cash', alias: 'Kas', bal: 100000, active: true }];
          window.S.items = [{ id: 9, name: 'Defisit', cat: 'Hunian', price: 2000000, n: 1, unit: 'bulan', start: '2026-12-30', end: '', cnt: 0, ch: [] }];
          window.S.paid = {}; window.S.skip = {}; window.S.real = {};
          window.renderAll();
          window.switchMobileTab('rincian');
          const heroCol = getComputedStyle(document.getElementById('m-metric-end')).color;
          window.switchMobileTab('settings');
          window.renderMobReportPreview('m');
          const repEl = document.querySelector('#m-report-preview .m-tile-v.is-rep-danger');
          const repCol = repEl ? getComputedStyle(repEl).color : 'MISSING';
          return { heroCol, repCol };
        });
        return { status: r.heroCol === r.repCol ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
      });

      await runAsync({
        areaNo: 11, layer: 'L4', platform: 'APK', severity: 'P2',
        title: 'Audit konsistensi Keypad Nominal: #m-fs-catat vs #m-fs-bill-form (dimensi tombol & radius)',
        expected: 'Selisih tinggi tombol <= 4px & border-radius seragam',
      }, async () => {
        const r = await page.evaluate(() => {
          window.rkOpenApkKasForm();
          const kBtn = document.querySelector('#m-fs-catat .m-fsp-ikp button');
          const ks = kBtn ? { h: Math.round(kBtn.getBoundingClientRect().height), br: getComputedStyle(kBtn).borderRadius, fs: getComputedStyle(kBtn).fontSize } : null;
          window.rkHandleAndroidBack();
          window.rkOpenApkBillForm();
          const bBtn = document.querySelector('#m-fs-bill-form .m-fsp-ikp button');
          const bs = bBtn ? { h: Math.round(bBtn.getBoundingClientRect().height), br: getComputedStyle(bBtn).borderRadius, fs: getComputedStyle(bBtn).fontSize } : null;
          window.rkHandleAndroidBack();
          return { catat: ks, billForm: bs };
        });
        const ok = r.catat && r.billForm && Math.abs(r.catat.h - r.billForm.h) <= 4 && r.catat.br === r.billForm.br;
        return { status: ok ? 'PASS' : 'WARN', actual: JSON.stringify(r), evidence: !ok ? 'Inkonsistensi gaya tombol keypad antar overlay APK.' : '' };
      });

      await runAsync({
        areaNo: 11, layer: 'L4', platform: 'APK', severity: 'P2',
        title: 'Audit konsistensi kunci tahun kalender 2027 pada form Catat & Tambah Tagihan APK',
        expected: 'Saat S.year=2027, label tanggal default keduanya merujuk tahun 27',
      }, async () => {
        const r = await page.evaluate(() => {
          window.ALL.data[2027] = Object.assign(JSON.parse(JSON.stringify(window.S)), { year: 2027, startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {} });
          window.switchYear(2027);
          window.rkOpenApkKasForm();
          const catatLbl = document.getElementById('m-kas-date-lbl')?.textContent?.trim();
          window.rkHandleAndroidBack();
          window.rkOpenApkBillForm();
          const billLbl = document.getElementById('m-bf-date-lbl')?.textContent?.trim() || document.getElementById('m-item-start-lbl')?.textContent?.trim();
          window.rkHandleAndroidBack();
          return { catatLbl, billLbl };
        });
        const ok = /27$/.test(r.catatLbl || '') && (!r.billLbl || /27$/.test(r.billLbl));
        return { status: ok ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
      });
    } finally { await ctx.close(); }
  }

  // ===================== AREA 14: MEMORY & EVENT LISTENER LEAK (5 skenario) =====================
  {
    const { ctx, page } = await openSeededPage('mobile-app', { width: 390, height: 844 }, 'light');
    try {
      await runAsync({
        areaNo: 14, layer: 'L3', platform: 'APK', severity: 'P1',
        title: 'Loop 30x buka-tutup #m-fs-catat + simpan 1x tidak menduplikasi transaksi (0 listener leak)',
        expected: 'delta tx === 1 & pertumbuhan DOM node <= 500',
      }, async () => {
        const r = await page.evaluate(async () => {
          const dom0 = document.querySelectorAll('*').length;
          const heap0 = performance.memory ? performance.memory.usedJSHeapSize : 0;
          for (let i = 0; i < 30; i++) {
            window.rkOpenApkKasForm();
            window.rkHandleAndroidBack();
          }
          const dom1 = document.querySelectorAll('*').length;
          const heap1 = performance.memory ? performance.memory.usedJSHeapSize : 0;
          const before = window.kasLinked().tx.length;
          window.rkOpenApkKasForm();
          const fs = document.getElementById('m-fs-catat');
          ['1', '0', 'aux'].forEach((k) => fs.querySelector(`[data-ikp="${k}"]`)?.click());
          const cardOpen = fs.querySelector('[data-entry-open="card"]');
          if (cardOpen) {
            cardOpen.click();
            const rad = fs.querySelector('#m-kas-source-card input[type="radio"][value="c_bca"]');
            if (rad) { rad.checked = true; rad.dispatchEvent(new Event('change', { bubbles: true })); }
            fs.querySelector('[data-entry-close]')?.click();
          }
          const noteEl = document.getElementById('m-kas-note');
          if (noteEl) { noteEl.value = 'LeakTest1x'; noteEl.dispatchEvent(new Event('input', { bubbles: true })); }
          document.getElementById('m-fsc-submit')?.click();
          await new Promise((res) => setTimeout(res, 150));
          const added = window.kasLinked().tx.filter((x) => x.note === 'LeakTest1x').length;
          return { domDelta: dom1 - dom0, heapDeltaMB: Math.round(((heap1 - heap0) / 1048576) * 100) / 100, added, before, after: window.kasLinked().tx.length };
        });
        return {
          status: r.added === 1 && r.domDelta <= 500 ? 'PASS' : (r.added > 1 ? 'FAIL' : 'WARN'),
          severity: r.added > 1 ? 'P0' : 'P2',
          actual: JSON.stringify(r),
        };
      });

      await runAsync({
        areaNo: 14, layer: 'L3', platform: 'APK', severity: 'P2',
        title: 'Loop 30x pindah tab APK menjaga pertumbuhan DOM node terkendali',
        expected: 'domDelta <= 600',
      }, async () => {
        const r = await page.evaluate(() => {
          const dom0 = document.querySelectorAll('*').length;
          const list = ['rincian', 'kas', 'jadwal', 'sim', 'trip', 'settings'];
          for (let i = 0; i < 30; i++) window.switchMobileTab(list[i % list.length]);
          const dom1 = document.querySelectorAll('*').length;
          return { dom0, dom1, domDelta: dom1 - dom0 };
        });
        return { status: r.domDelta <= 600 ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
      });

      await runAsync({
        areaNo: 14, layer: 'L3', platform: 'APK', severity: 'P2',
        title: 'Loop 30x ganti tema Light <-> Dark menjaga DOM node stabil',
        expected: 'domDelta <= 100',
      }, async () => {
        const r = await page.evaluate(() => {
          const dom0 = document.querySelectorAll('*').length;
          for (let i = 0; i < 30; i++) window.setTheme(i % 2 === 0 ? 'dark' : 'light');
          const dom1 = document.querySelectorAll('*').length;
          return { dom0, dom1, domDelta: dom1 - dom0 };
        });
        return { status: Math.abs(r.domDelta) <= 100 ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
      });
    } finally { await ctx.close(); }
  }

  // ===================== AREA 20: UI UBAH HARGA / JADWAL (Desktop #modal-scenario & APK #m-sheet-scenario) =====================
  for (const [vp, theme] of [[{ width: 1280, height: 800 }, 'light'], [{ width: 1440, height: 900 }, 'dark']]) {
    const { ctx, page, errors } = await openSeededPage('browser', vp, theme);
    try {
      await runAsync({
        areaNo: 20, layer: 'L3', platform: `Desktop ${vp.width}x${vp.height} (${theme})`, severity: 'P1',
        title: `Desktop #modal-scenario terbuka & seluruh mode (change_price/temp_price/cycle/shift/manual) bebas NaN & overflow`,
        expected: 'Semua mode merender pratinjau tanpa NaN/undefined, scrollW <= innerWidth, 0 error JS',
      }, async () => {
        await page.evaluate(() => window.brOpenScenarioModal(2, '2026-12-30'));
        await page.waitForTimeout(220);
        const modes = ['change_price', 'temp_price', 'cycle', 'shift', 'manual'];
        const report = await page.evaluate((ms) => {
          const modal = document.getElementById('modal-scenario');
          const out = [];
          ms.forEach((m) => {
            const btn = modal.querySelector(`[data-scen="${m}"]`);
            if (btn) btn.click();
            const pv = (document.getElementById('scen-preview')?.textContent || '').trim();
            out.push({ m, found: !!btn, hasNaN: /\bNaN\b|\bundefined\b/.test(pv), pvLen: pv.length });
          });
          return { out, sw: document.documentElement.scrollWidth, iw: window.innerWidth, hidden: modal.hidden };
        }, modes);
        const shot = theme === 'light' ? safeShotPath('desk-scenario-light') : '';
        if (shot) await page.screenshot({ path: shot, fullPage: false });
        const ok = !report.hidden && report.sw <= report.iw + 1 && report.out.every((x) => x.found && !x.hasNaN) && errors.length === 0;
        return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify(report), screenshotPath: shot };
      });

      if (theme === 'light') {
        await runAsync({
          areaNo: 20, layer: 'L3', platform: 'Desktop 1280x800 (light)', severity: 'P1',
          title: 'Desktop #modal-scenario menyimpan Harga Permanen & memperbarui state S.items',
          expected: 'Modal menutup & item Listrik PLN memiliki aturan ch[] baru',
        }, async () => {
          const r = await page.evaluate(() => {
            const modal = document.getElementById('modal-scenario');
            modal.querySelector('[data-scen="change_price"]')?.click();
            const inp = modal.querySelector('#sc-price, input[data-num-fmt="rp"], #scen-editor-fields input[type="text"]');
            if (inp) { inp.value = '600000'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
            document.getElementById('btn-save-scenario')?.click();
            const it = window.S.items.find((x) => x.id === 2);
            return { modalHidden: modal.hidden, chLen: it && it.ch ? it.ch.length : 0, priceDec: it ? window.priceAt(it, Date.UTC(2026, 11, 30)) : 0 };
          });
          return { status: r.chLen >= 1 && r.modalHidden ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
        });
      }
    } finally { await ctx.close(); }
  }

  for (const [vp, theme] of [
    [{ width: 360, height: 640 }, 'light'],
    [{ width: 390, height: 844 }, 'light'],
    [{ width: 390, height: 844 }, 'dark'],
    [{ width: 390, height: 460 }, 'light'],
  ]) {
    const { ctx, page, errors } = await openSeededPage('mobile-app', vp, theme);
    try {
      await runAsync({
        areaNo: 20, layer: 'L3', platform: `APK ${vp.width}x${vp.height} (${theme})`, severity: 'P1',
        title: `APK #m-sheet-scenario (${vp.width}x${vp.height} ${theme}): 4 mode tab, tanpa #m-scen-active-rules, bebas overflow & NaN`,
        expected: 'Tepat 4 tab, #m-scen-active-rules === null, scrollW <= innerWidth, 0 NaN',
      }, async () => {
        await page.evaluate(() => window.openMobScenarioSheet(window.S.items.find((x) => x.id === 2), '2026-12-30'));
        await page.waitForTimeout(250);
        const rep = await page.evaluate(() => {
          const sh = document.getElementById('m-sheet-scenario');
          const tabs = [...sh.querySelectorAll('#m-scen-tabs [data-mscen]')].map((b) => b.getAttribute('data-mscen'));
          let activeRulesFound = false;
          let hasNaN = false;
          tabs.forEach((k) => {
            const b = sh.querySelector(`#m-scen-tabs [data-mscen="${k}"]`);
            if (b && !b.disabled) b.click();
            if (document.getElementById('m-scen-active-rules')) activeRulesFound = true;
            const pv = (document.getElementById('m-scen-preview')?.textContent || '');
            if (/\bNaN\b|\bundefined\b/.test(pv)) hasNaN = true;
          });
          return { open: sh.classList.contains('open'), tabs, activeRulesFound, hasNaN, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
        });
        const shot = (vp.width === 390 && vp.height === 844 && theme === 'dark') ? safeShotPath('apk-scenario-dark') : (rep.activeRulesFound || rep.hasNaN || rep.sw > rep.iw + 1 ? safeShotPath(`fail-apk-scen-${vp.width}x${vp.height}-${theme}`) : '');
        if (shot) await page.screenshot({ path: shot, fullPage: false });
        const ok = rep.open && rep.tabs.length === 4 && !rep.activeRulesFound && !rep.hasNaN && rep.sw <= rep.iw + 1 && errors.length === 0;
        return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify(rep), screenshotPath: shot };
      });

      if (vp.width === 390 && vp.height === 844 && theme === 'dark') {
        await runAsync({
          areaNo: 20, layer: 'L3', platform: 'APK 390x844 (dark)', severity: 'P0',
          title: 'APK Back Android (stub Capacitor) menutup #m-sheet-scenario tanpa memanggil exitApp',
          expected: 'Sheet tertutup & exitCalled === false',
        }, async () => {
          const r = await page.evaluate(() => {
            window.__exitCalled = false;
            window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { exitApp: () => { window.__exitCalled = true; }, addListener: () => Promise.resolve({ remove: () => {} }) } } };
            const res = window.rkHandleAndroidBack();
            return { res, stillOpen: document.getElementById('m-sheet-scenario')?.classList.contains('open'), exitCalled: window.__exitCalled };
          });
          return { status: !r.stillOpen && !r.exitCalled ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
        });
      }

      if (vp.width === 390 && vp.height === 844 && theme === 'light') {
        await runAsync({
          areaNo: 20, layer: 'L4', platform: 'APK 390x844 (light)', severity: 'P1',
          title: 'APK #m-sheet-scenario: auto-format nominal #m-sc-price & tidak mengandung "Aturan Aktif"',
          expected: 'Input terformat Rp 550.000 / 550.000 & bebas teks "Aturan Aktif"',
        }, async () => {
          const r = await page.evaluate(() => {
            const sh = document.getElementById('m-sheet-scenario');
            sh.querySelector('#m-scen-tabs [data-mscen="change_price"]')?.click();
            const inp = document.getElementById('m-sc-price');
            if (inp) { inp.value = '550000'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
            return { val: inp ? inp.value : '', hasAturanAktif: /Aturan Aktif/i.test(sh.textContent) };
          });
          return { status: !r.hasAturanAktif && /550/.test(r.val) ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
        });

        await runAsync({
          areaNo: 1, layer: 'L3', platform: 'APK 390x844 (light)', severity: 'P1',
          title: 'Scan Struk renderScanBoundingBoxes(): clamp tepi, dukung w=0.98, sort atas->bawah, & >60 kotak',
          expected: '80 blok valid ter-render (<=120), ter-clamp ke [0..100%], urut atas->bawah',
        }, async () => {
          const r = await page.evaluate(() => {
            if (typeof window.rkRenderScanBoundingBoxes !== 'function') return { missing: true };
            const host = document.createElement('div');
            const blocks = Array.from({ length: 80 }, (_, i) => ({
              box: {
                x: i === 0 ? -0.01 : (i === 1 ? 0.01 : 0.05),
                y: (79 - i) * 0.012,
                w: i === 0 ? 1.02 : (i === 1 ? 0.98 : 0.45),
                h: 0.018,
              },
            }));
            const rendered = window.rkRenderScanBoundingBoxes(host, blocks);
            const spans = Array.from(host.querySelectorAll('.m-scs-ocr-box'));
            const tops = spans.map((el) => parseFloat(el.style.top));
            const lefts = spans.map((el) => parseFloat(el.style.left));
            const widths = spans.map((el) => parseFloat(el.style.width));
            const clamped = spans.every((_, idx) => lefts[idx] >= 0 && tops[idx] >= 0 && lefts[idx] + widths[idx] <= 100.01);
            const sorted = tops.every((v, idx) => idx === 0 || v >= tops[idx - 1] - 0.01);
            return { rendered, count: spans.length, clamped, sorted };
          });
          const ok = !r.missing && r.rendered === 80 && r.count === 80 && r.clamped && r.sorted;
          return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
        });
      }
    } finally { await ctx.close(); }
  }
} finally {
  await browser.close();
  server.close();
}

rec.flush();
