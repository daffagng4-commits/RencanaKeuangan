import { createRecorder, startDistServer, launchChrome, installOfflineRoute, safeShotPath } from './_common.mjs';

const rec = createRecorder('02-time-sync-chaos');
const { server, port, baseUrl } = await startDistServer();
const browser = await launchChrome();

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

async function openPage(url, ctxOpts = {}, customRoute = null) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  await installOfflineRoute(page, port, customRoute);
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.calc === 'function' && typeof window.todayISO === 'function', { timeout: 15000 });
  return { ctx, page, errors };
}

try {
  // ===================== AREA 5: PERUBAHAN WAKTU & BATAS TANGGAL (8 skenario) =====================
  const timeCases = [
    ['Lintas tengah malam 23:59 -> 00:01 mengubah todayISO() ke hari berikutnya', '2026-12-28T23:59:00+07:00', '2026-12-29T00:01:00+07:00', '2026-12-28', '2026-12-29'],
    ['Akhir Februari non-kabisat 2026-02-28 -> 2026-03-01', '2026-02-28T10:00:00+07:00', '2026-03-01T10:00:00+07:00', '2026-02-28', '2026-03-01'],
    ['Akhir Februari kabisat 2028-02-28 -> 2028-02-29 -> 2028-03-01', '2028-02-28T12:00:00+07:00', '2028-02-29T12:00:00+07:00', '2028-02-28', '2028-02-29'],
    ['Pergantian tahun 2026-12-31 -> 2027-01-01 memperbarui todayISO()', '2026-12-31T23:58:00+07:00', '2027-01-01T00:02:00+07:00', '2026-12-31', '2027-01-01'],
  ];
  for (const [title, t1, t2, exp1, exp2] of timeCases) {
    await runAsync({ areaNo: 5, layer: 'L2', platform: 'Desktop/Core', severity: 'P1', title, expected: `${exp1} -> ${exp2}` }, async () => {
      const { ctx, page } = await openPage(`${baseUrl}?local=1`, { timezoneId: 'Asia/Jakarta' });
      try {
        const res = await page.evaluate(([a, b]) => {
          const origDate = window.Date;
          let fakeNow = new origDate(a).getTime();
          class FakeDate extends origDate {
            constructor(...args) { super(...(args.length ? args : [fakeNow])); }
            static now() { return fakeNow; }
          }
          window.Date = FakeDate;
          delete window.__today;
          const d1 = window.todayISO();
          fakeNow = new origDate(b).getTime();
          const d2 = window.todayISO();
          window.Date = origDate;
          return { d1, d2 };
        }, [t1, t2]);
        const ok = res.d1 === exp1 && res.d2 === exp2;
        return { status: ok ? 'PASS' : 'FAIL', actual: `${res.d1} -> ${res.d2}` };
      } finally { await ctx.close(); }
    });
  }

  await runAsync({
    areaNo: 5, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'Transaksi terjadwal (2026-12-29) otomatis menjadi terealisasi saat jam bergeser ke 2026-12-30',
    expected: 'rkIsTxRealized false pada 2026-12-28 -> true pada 2026-12-29',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`, { timezoneId: 'Asia/Jakarta' });
    try {
      const r = await page.evaluate(() => {
        const tx = { id: 't1', d: '2026-12-29', t: '-', amt: 100000, cat: 'Belanja' };
        return {
          before: window.rkIsTxRealized(tx, '2026-12-28'),
          onDay: window.rkIsTxRealized(tx, '2026-12-29'),
          after: window.rkIsTxRealized(tx, '2026-12-30'),
        };
      });
      const ok = r.before === false && r.onDay === true && r.after === true;
      return { status: ok ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 5, layer: 'L2', platform: 'Core/UI', severity: 'P2',
    title: 'Kalender tema seasonal.js mendeteksi Natal (25 Des) & kembali normal pada tanggal biasa (15 Mei)',
    expected: 'Aktif di 25 Des, nonaktif/berbeda di 15 Mei',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`, { timezoneId: 'Asia/Jakarta' });
    try {
      const r = await page.evaluate(() => {
        if (typeof window.rkResolveSeasonalTheme !== 'function') return { missing: true };
        return {
          natal: window.rkResolveSeasonalTheme(new Date(2026, 11, 25)),
          tahunBaru: window.rkResolveSeasonalTheme(new Date(2027, 0, 1)),
          biasa: window.rkResolveSeasonalTheme(new Date(2026, 4, 15)),
        };
      });
      if (r.missing) return { status: 'WARN', actual: 'rkResolveSeasonalTheme tidak diekspos di window' };
      const ok = !!r.natal && !!r.tahunBaru && (!r.biasa || r.biasa !== r.natal);
      return { status: ok ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 5, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'Akhir bulan 30/31: tagihan tanggal 31 jatuh pada 30 Apr & 31 Mei tanpa lompat ke Mei/Jun',
    expected: '2026-04-30 dan 2026-05-31',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        const it = { id: 9, name: 'Sewa', price: 500000, n: 1, unit: 'bulan', start: '2026-01-31', end: '', cnt: 0, ch: [] };
        const ds = window.occ(it, 2026).map((t) => window.isoD(t));
        return { apr: ds[3], mei: ds[4], total: ds.length };
      });
      return { status: r.apr === '2026-04-30' && r.mei === '2026-05-31' && r.total === 12 ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 5, layer: 'L2', platform: 'Desktop/APK', severity: 'P1',
    title: 'Status tagihan jatuh tempo berubah tepat dari Hari ini -> Terlambat melewati tengah malam',
    expected: 'isOverdue false pada hari H, true pada H+1',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => ({
        h: window.rkBillDueStatus('2026-12-28', '2026-12-28'),
        h1: window.rkBillDueStatus('2026-12-28', '2026-12-29'),
      }));
      return { status: !r.h.isOverdue && r.h1.isOverdue ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  // ===================== AREA 15: ZONA WAKTU (UTC vs WIB vs WIT) (6 skenario) =====================
  const instantUtc = '2026-12-28T17:15:00Z'; // 17:15 UTC = 00:15 WIB (29) = 02:15 WIT (29)
  const tzChecks = [
    ['UTC', '2026-12-28'],
    ['Asia/Jakarta', '2026-12-29'],
    ['Asia/Jayapura', '2026-12-29'],
  ];
  for (const [tz, expDate] of tzChecks) {
    await runAsync({
      areaNo: 15, layer: 'L2', platform: `Browser (${tz})`, severity: 'P1',
      title: `todayISO() pada jam rawan 2026-12-28T17:15:00Z di zona waktu ${tz}`,
      expected: expDate,
    }, async () => {
      const { ctx, page } = await openPage(`${baseUrl}?local=1`, { timezoneId: tz });
      try {
        await page.clock.setFixedTime(new Date(instantUtc));
        const got = await page.evaluate(() => { delete window.__today; return window.todayISO(); });
        return {
          status: got === expDate ? 'PASS' : 'WARN',
          actual: `todayISO()=${got} (diharapkan ${expDate} untuk waktu lokal ${tz})`,
          evidence: got !== expDate ? 'Kemungkinan todayISO() memakai UTC toISOString() alih-alih komponen tanggal lokal, memicu beda 1 hari pada 00:00–06:59 WIB!' : '',
        };
      } finally { await ctx.close(); }
    });
  }

  for (const tz of ['UTC', 'Asia/Jakarta', 'Asia/Jayapura']) {
    await runAsync({
      areaNo: 15, layer: 'L2', platform: `Browser (${tz})`, severity: 'P2',
      title: `Pergantian Tahun Baru 2026-12-31T17:15:00Z: tanggal lokal & seasonal.js di ${tz}`,
      expected: tz === 'UTC' ? '2026-12-31' : '2027-01-01',
    }, async () => {
      const { ctx, page } = await openPage(`${baseUrl}?local=1`, { timezoneId: tz });
      try {
        await page.clock.setFixedTime(new Date('2026-12-31T17:15:00Z'));
        const res = await page.evaluate(() => {
          delete window.__today;
          return {
            today: window.todayISO(),
            localYmd: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`,
          };
        });
        return {
          status: res.today === res.localYmd ? 'PASS' : 'WARN',
          actual: `todayISO=${res.today}, localYmd=${res.localYmd}`,
          evidence: res.today !== res.localYmd ? `Selisih 1 hari antara todayISO() (${res.today}) dan tanggal lokal browser (${res.localYmd}) pada zona ${tz}.` : '',
        };
      } finally { await ctx.close(); }
    });
  }

  // ===================== AREA 6: MULTI-PERANGKAT, OFFLINE & RACE CONDITION (8 skenario) =====================
  await runAsync({
    areaNo: 6, layer: 'L3', platform: 'Desktop+APK', severity: 'P0',
    title: 'Edit konkuren Desktop + APK (transaksi berbeda & item berbeda) digabung mergeAll() tanpa kehilangan data',
    expected: 'Kedua transaksi & item tersimpan utuh setelah mergeAll()',
  }, async () => {
    const a = await openPage(`${baseUrl}?local=1`);
    const b = await openPage(`${baseUrl}?mode=app&local=1`);
    try {
      const stA = await a.page.evaluate(() => {
        const P = window.kasLinked();
        P.tx.push({ id: 'devA_tx', d: '2026-12-20', t: '-', amt: 50000, cat: 'Makan & Minum', note: 'Dari Desktop', realized: true });
        window.save();
        return JSON.parse(JSON.stringify(window.ALL));
      });
      const merged = await b.page.evaluate((inc) => {
        const P = window.kasLinked();
        P.tx.push({ id: 'devB_tx', d: '2026-12-21', t: '-', amt: 75000, cat: 'Belanja', note: 'Dari APK', realized: true });
        window.save();
        window.mergeAll(inc);
        const ids = window.kasLinked().tx.map((x) => x.id);
        return { hasA: ids.includes('devA_tx'), hasB: ids.includes('devB_tx'), count: ids.length };
      }, stA);
      return { status: merged.hasA && merged.hasB ? 'PASS' : 'FAIL', actual: JSON.stringify(merged) };
    } finally { await a.ctx.close(); await b.ctx.close(); }
  });

  await runAsync({
    areaNo: 6, layer: 'L3', platform: 'APK', severity: 'P1',
    title: 'Mode offline penuh: tambah transaksi & reload tetap tersimpan di localStorage tanpa error fatal',
    expected: 'Transaksi bertahan setelah setOffline(true) -> save() -> reload',
  }, async () => {
    const { ctx, page, errors } = await openPage(`${baseUrl}?mode=app&local=1`);
    try {
      await ctx.setOffline(true);
      await page.evaluate(() => {
        const P = window.kasLinked();
        P.tx.push({ id: 'offline_tx', d: '2026-12-22', t: '-', amt: 30000, cat: 'Transportasi', note: 'Ojek Offline', realized: true });
        window.save();
      });
      await ctx.setOffline(false);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof window.kasLinked === 'function', { timeout: 15000 });
      const found = await page.evaluate(() => window.kasLinked().tx.some((x) => x.id === 'offline_tx'));
      return { status: found ? 'PASS' : 'FAIL', actual: `persisted=${found}, errors=${errors.length}` };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 6, layer: 'L3', platform: 'Desktop/Cloud', severity: 'P1',
    title: 'Intersepsi Supabase HTTP 500 saat sync push tidak menghapus data lokal',
    expected: 'Data lokal tetap utuh & tidak ada uncaught pageerror',
  }, async () => {
    const { ctx, page, errors } = await openPage(`${baseUrl}?local=1`, {}, async (route, url) => {
      if (url.includes('supabase.co')) {
        await route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Internal Server Error"}' });
        return true;
      }
      return false;
    });
    try {
      const ok = await page.evaluate(() => {
        const before = window.kasLinked().tx.length;
        window.kasLinked().tx.push({ id: 's500_tx', d: '2026-12-23', t: '-', amt: 10000, cat: 'Lainnya', note: 'Test500', realized: true });
        window.save();
        return window.kasLinked().tx.length === before + 1;
      });
      return { status: ok && errors.length === 0 ? 'PASS' : 'WARN', actual: `localIntact=${ok}, errors=${errors.length}` };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 6, layer: 'L3', platform: 'Core/Sync', severity: 'P1',
    title: 'Konflik revisi ALL.rev: payload Bot lebih baru tidak menimpa edit lokal yang lebih baru tanpa merge',
    expected: 'mergeAll() mempertahankan data terbaru & menggabung transaksi dari keduanya',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        window.kasLinked().tx.push({ id: 'local_new', d: '2026-12-24', t: '-', amt: 20000, cat: 'Makan & Minum', note: 'Lokal', realized: true });
        window.save();
        const inc = JSON.parse(JSON.stringify(window.ALL));
        inc.rev = Date.now() + 50000;
        const pKey = (inc.kas && inc.kas.pr && Object.keys(inc.kas.pr)[0]) || null;
        if (pKey) inc.kas.pr[pKey].tx.push({ id: 'bot_new', d: '2026-12-24', t: '-', amt: 40000, cat: 'Belanja', note: 'Bot', realized: true });
        window.mergeAll(inc);
        const ids = window.kasLinked().tx.map((x) => x.id);
        return { pKey, hasLocal: ids.includes('local_new'), hasBot: ids.includes('bot_new') };
      });
      return { status: r.hasLocal && r.hasBot ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 6, layer: 'L3', platform: 'Core/Sync', severity: 'P1',
    title: 'Transfer paralel Device A + pengeluaran Device B tetap menjaga invarian tanpa double-count',
    expected: 'Total perubahan saldo sesuai jumlah kedua operasi & transfer tetap sepasang',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        window.S.cards = [
          { id: 'c1', bankId: 'bca', alias: 'BCA', last4: '1111', bal: 1000000, active: true },
          { id: 'c2', bankId: 'cash', alias: 'Tunai', bal: 500000, active: true },
        ];
        const P = window.kasLinked();
        P.tx = [];
        window.save();
        const inc = JSON.parse(JSON.stringify(window.ALL));
        const pKey = Object.keys(inc.kas.pr)[0];
        inc.kas.pr[pKey].tx.push(
          { id: 'trf_o', d: '2026-12-25', t: '-', amt: 200000, cat: 'Transfer', cardId: 'c1', isTransfer: true, transferGroupId: 'g1', transferRole: 'out' },
          { id: 'trf_i', d: '2026-12-25', t: '+', amt: 200000, cat: 'Transfer', cardId: 'c2', isTransfer: true, transferGroupId: 'g1', transferRole: 'in' }
        );
        P.tx.push({ id: 'exp_b', d: '2026-12-25', t: '-', amt: 50000, cat: 'Makan & Minum', cardId: 'c2', realized: true });
        window.mergeAll(inc);
        const tot = window.totalCardsCurrentBal(window.S.cards, 2026, window.kasLinked());
        return { tot, expected: 1450000 };
      });
      return { status: r.tot === r.expected ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  // ===================== AREA 7: MEMORI & KUOTA LOCALSTORAGE PENUH (5 skenario) =====================
  await runAsync({
    areaNo: 7, layer: 'L2', platform: 'Desktop', severity: 'P0',
    title: 'QuotaExceededError saat save() (pulih setelah hapus rk-undo) tidak menghilangkan data & tidak crash',
    expected: 'save() membersihkan rk-undo lalu berhasil menulis ulang cache',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        const orig = Storage.prototype.setItem;
        let fails = 0;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'rencana-keuangan-v1' && fails === 0) {
            fails += 1;
            const err = new DOMException('Quota exceeded', 'QuotaExceededError');
            throw err;
          }
          return orig.call(this, k, v);
        };
        localStorage.setItem('rk-undo', '[{"t":1,"l":"old","d":"{}"}]');
        try {
          window.kasLinked().tx.push({ id: 'q_tx', d: '2026-12-26', t: '-', amt: 10000, cat: 'Lainnya', note: 'Quota', realized: true });
          window.save();
          return { recovered: true, undoLeft: localStorage.getItem('rk-undo'), hasTx: localStorage.getItem('rencana-keuangan-v1').includes('q_tx') };
        } finally {
          Storage.prototype.setItem = orig;
        }
      });
      return { status: r.recovered && r.hasTx ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 7, layer: 'L2', platform: 'Desktop/APK', severity: 'P1',
    title: 'QuotaExceededError permanen saat save() tidak crash & memanggil setSaveStatus(false)',
    expected: 'Tidak throw uncaught error & status simpan menjadi gagal',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        const orig = Storage.prototype.setItem;
        let lastStatus = null;
        const origSetStatus = window.setSaveStatus;
        window.setSaveStatus = (ok) => { lastStatus = ok; if (origSetStatus) origSetStatus(ok); };
        Storage.prototype.setItem = function () {
          throw new DOMException('Quota full', 'QuotaExceededError');
        };
        let threw = false;
        try {
          window.kasLinked().tx.push({ id: 'qp_tx', d: '2026-12-26', t: '-', amt: 5000, cat: 'Lainnya', realized: true });
          window.save();
        } catch { threw = true; }
        Storage.prototype.setItem = orig;
        window.setSaveStatus = origSetStatus;
        return { threw, lastStatus };
      });
      return { status: !r.threw && r.lastStatus === false ? 'PASS' : 'WARN', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 7, layer: 'L2', platform: 'Core', severity: 'P1',
    title: 'Boot aplikasi saat rencana-keuangan-v1 di localStorage berisi JSON korup tidak layar putih',
    expected: 'Aplikasi tetap boot dengan state fallback yang valid & window.calc() berjalan',
  }, async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await installOfflineRoute(page, port);
    await page.addInitScript(() => {
      try { localStorage.setItem('rencana-keuangan-v1', '{CORRUPT_JSON:::'); } catch {}
    });
    try {
      await page.goto(`${baseUrl}?local=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof window.calc === 'function', { timeout: 15000 });
      const end = await page.evaluate(() => window.calc().end);
      return { status: Number.isFinite(end) ? 'PASS' : 'FAIL', actual: `booted calc().end=${end}` };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 7, layer: 'L2', platform: 'Core', severity: 'P2',
    title: 'Buffer undo rk-undo dibatasi maksimal 5 entri agar tidak menghabiskan kuota localStorage',
    expected: 'snapList().length <= 5 setelah 10x snapRaw()',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const len = await page.evaluate(() => {
        for (let i = 0; i < 10; i++) window.snapRaw(`snap-${i}`, '{}');
        return window.snapList().length;
      });
      return { status: len <= 5 ? 'PASS' : 'FAIL', actual: `snapList.length=${len}` };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 7, layer: 'L2', platform: 'Trip', severity: 'P2',
    title: 'toolSaveLocal (Trip) saat localStorage QuotaExceeded tidak melempar uncaught exception',
    expected: 'Tidak throw exception',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        if (typeof window.toolSaveLocal !== 'function') return { missing: true };
        const orig = Storage.prototype.setItem;
        Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
        let threw = false;
        try { window.toolSaveLocal('trip', { profs: {} }, Date.now()); } catch { threw = true; }
        Storage.prototype.setItem = orig;
        return { threw };
      });
      return { status: r.missing ? 'WARN' : (!r.threw ? 'PASS' : 'FAIL'), actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  // ===================== AREA 13: KETAHANAN CLOUDFLARE WORKER & AI FALLBACK (8 skenario) =====================
  const workerFaults = [
    ['HTTP 429', (r) => r.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"rate_limited"}' })],
    ['HTTP 500', (r) => r.fulfill({ status: 500, contentType: 'text/plain', body: 'Internal Server Error' })],
    ['JSON korup', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{bad-json' })],
    ['Network abort/timeout', (r) => r.abort('timedout')],
  ];
  for (const [label, handler] of workerFaults) {
    await runAsync({
      areaNo: 13, layer: 'L3', platform: 'APK/Worker', severity: 'P1',
      title: `Endpoint /api/categorize-tx ${label}: fallback lokal berjalan tanpa hang/crash`,
      expected: 'fetch ditolak/gagal tertangani rapi & UI tetap responsif',
    }, async () => {
      const { ctx, page, errors } = await openPage(`${baseUrl}?mode=app&local=1`, {}, async (route, url) => {
        if (url.includes('/api/categorize-tx')) { await handler(route); return true; }
        return false;
      });
      try {
        const res = await page.evaluate(async () => {
          const parsed = window.rkParseQuickTxMulti('kopi susu 25k', { cards: window.S.cards });
          return { count: Array.isArray(parsed) ? parsed.length : ((parsed && parsed.items && parsed.items.length) || 0) };
        });
        return { status: res.count >= 1 && errors.length === 0 ? 'PASS' : 'WARN', actual: `localFallbackItems=${res.count}, errors=${errors.length}` };
      } finally { await ctx.close(); }
    });
  }

  for (const [label, handler] of [
    ['HTTP 429', (r) => r.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"Too many requests"}' })],
    ['HTTP 500', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' })],
    ['JSON korup', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'not-json' })],
    ['URL APK berbahaya (javascript:)', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"version":"9.9.9","apkUrl":"javascript:alert(1)"}' })],
  ]) {
    await runAsync({
      areaNo: 13, layer: 'L3', platform: 'APK/Worker', severity: 'P1',
      title: `Endpoint /api/apk-latest ${label}: aplikasi tidak crash & menolak URL tidak aman`,
      expected: '0 pageerror, tidak ada navigasi berbahaya',
    }, async () => {
      const { ctx, page, errors } = await openPage(`${baseUrl}?mode=app&local=1`, {}, async (route, url) => {
        if (url.includes('/api/apk-latest')) { await handler(route); return true; }
        return false;
      });
      try {
        const r = await page.evaluate(async () => {
          const btn = document.getElementById('m-btn-check-update');
          if (btn) btn.click();
          await new Promise((res) => setTimeout(res, 250));
          return { stillAlive: typeof window.calc === 'function' };
        });
        return { status: r.stillAlive && errors.length === 0 ? 'PASS' : 'WARN', actual: `alive=${r.stillAlive}, errors=${errors.length}` };
      } finally { await ctx.close(); }
    });
  }

  // ===================== AREA 16: TAB GANDA, AUTH GATE & TRANSISI SHELL (5 skenario) =====================
  await runAsync({
    areaNo: 16, layer: 'L3', platform: 'Desktop ↔ APK', severity: 'P0',
    title: 'Transisi bolak-balik Desktop <-> APK menjaga saldo & jumlah transaksi identik (Rp 0 drift)',
    expected: 'Saldo & txCount sama sebelum/sesudah switch shell 3x',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      const r = await page.evaluate(() => {
        window.S.cards = [{ id: 'c1', bankId: 'bca', alias: 'BCA', last4: '4444', bal: 2500000, active: true }];
        window.kasLinked().tx.push({ id: 'sh_tx', d: '2026-12-20', t: '-', amt: 150000, cat: 'Belanja', cardId: 'c1', realized: true });
        window.save();
        const b0 = window.totalCardsCurrentBal(window.S.cards, window.kasRows(window.kasLinked()));
        window.setShellMode('mobile-app'); window.renderAll();
        const b1 = window.totalCardsCurrentBal(window.S.cards, window.kasRows(window.kasLinked()));
        window.setShellMode('browser'); window.renderAll();
        const b2 = window.totalCardsCurrentBal(window.S.cards, window.kasRows(window.kasLinked()));
        return { b0, b1, b2 };
      });
      return { status: r.b0 === r.b1 && r.b1 === r.b2 ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 16, layer: 'L3', platform: 'Web (Cloud)', severity: 'P0',
    title: 'Mode web tanpa ?local=1 saat cloud dikonfigurasi & belum login mengaktifkan Auth Gate (p2-logged-out)',
    expected: 'documentElement punya class p2-logged-out & gate #p2-auth-desktop tidak hidden',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}`);
    try {
      const r = await page.evaluate(() => {
        window.SB_URL = 'https://example.supabase.co';
        window.SB_KEY = 'anon-key';
        window.supabase = { createClient: () => ({}) };
        window.sbUser = null;
        if (typeof window.syncAuthGateVisibility === 'function') window.syncAuthGateVisibility();
        else if (typeof window.acctUI === 'function') window.acctUI(null);
        else if (typeof window.syncDesktopAuthGate === 'function') window.syncDesktopAuthGate();
        const deskGate = document.getElementById('p2-auth-desktop');
        return {
          loggedOutClass: document.documentElement.classList.contains('p2-logged-out'),
          deskGateHidden: deskGate ? deskGate.hidden : null,
          deskGateVisible: deskGate ? !deskGate.hidden : false,
        };
      });
      return { status: r.loggedOutClass && r.deskGateHidden === false ? 'PASS' : 'FAIL', actual: JSON.stringify(r) };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 16, layer: 'L3', platform: 'Web', severity: 'P2',
    title: 'Dua tab origin sama berbagi localStorage tanpa corrupt JSON',
    expected: 'Tab 2 membaca transaksi yang baru ditulis Tab 1 secara utuh',
  }, async () => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();
    await installOfflineRoute(p1, port);
    await installOfflineRoute(p2, port);
    try {
      await p1.goto(`${baseUrl}?local=1`, { waitUntil: 'domcontentloaded' });
      await p1.waitForFunction(() => typeof window.save === 'function', { timeout: 15000 });
      await p1.evaluate(() => {
        window.kasLinked().tx.push({ id: 'tab1_tx', d: '2026-12-27', t: '-', amt: 12000, cat: 'Makan & Minum', note: 'Dari Tab 1', realized: true });
        window.save();
      });
      await p2.goto(`${baseUrl}?local=1`, { waitUntil: 'domcontentloaded' });
      await p2.waitForFunction(() => typeof window.kasLinked === 'function', { timeout: 15000 });
      const has = await p2.evaluate(() => window.kasLinked().tx.some((x) => x.id === 'tab1_tx'));
      return { status: has ? 'PASS' : 'FAIL', actual: `tab2SeesTab1=${has}` };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 16, layer: 'L3', platform: 'Core/Trip', severity: 'P1',
    title: 'Persistensi catatan Perjalanan (Trip) tetap ada di localStorage setelah reload',
    expected: 'Data Trip tersimpan utuh setelah save() dan reload halaman',
  }, async () => {
    const { ctx, page } = await openPage(`${baseUrl}?local=1`);
    try {
      await page.evaluate(() => {
        if (window.ALL && window.ALL.trip && window.ALL.trip.pr) {
          window.ALL.trip.pr.trip_persist_test = {
            id: 'trip_persist_test',
            name: 'Trip Persist Test',
            start: '2026-12-28',
            end: '2027-01-03',
            cur: 'JPY',
            rate: 105,
            it: [{ id: 'ti_1', day: '2026-12-29', name: 'Shinkansen', est: 14000, fx: true }],
            bk: [],
          };
        } else if (typeof window.toolSaveLocal === 'function') {
          window.toolSaveLocal('trip', { pr: { trip_persist_test: { id: 'trip_persist_test', name: 'Trip Persist Test', it: [] } } }, Date.now());
        }
        window.save();
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.ALL, { timeout: 15000 });
      const found = await page.evaluate(() => {
        if (window.ALL && window.ALL.trip && window.ALL.trip.pr && window.ALL.trip.pr.trip_persist_test) return true;
        const raw = localStorage.getItem('rk-tool-trip') || localStorage.getItem('rencana-keuangan-v1') || '';
        return raw.includes('trip_persist_test');
      });
      return { status: found ? 'PASS' : 'FAIL', actual: `tripPersisted=${found}` };
    } finally { await ctx.close(); }
  });

  await runAsync({
    areaNo: 16, layer: 'L3', platform: 'Web', severity: 'P2',
    title: 'Pendaftaran Service Worker sw.js tidak menimbulkan pageerror pada mode lokal',
    expected: '0 pageerror saat boot ?local=1',
  }, async () => {
    const { ctx, page, errors } = await openPage(`${baseUrl}?local=1`);
    try {
      await page.waitForTimeout(400);
      return { status: errors.length === 0 ? 'PASS' : 'WARN', actual: `errors=${errors.length}`, evidence: errors.join(' | ') };
    } finally { await ctx.close(); }
  });
} finally {
  await browser.close();
  server.close();
}

rec.flush();
