/**
 * Uji Unit & Integrasi Paritas Sinkronisasi Desktop <-> APK <-> Cloud (TAHAP 1D).
 * Menjalankan 2 instance JSDOM terisolasi yang berbagi 1 mock Supabase + Realtime postgres_changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

function createSharedMockSupabase(initialRow) {
  let cloudRow = initialRow ? JSON.parse(JSON.stringify(initialRow)) : null;
  const listeners = new Set();
  const removed = [];

  function emitRealtime(row) {
    for (const cb of Array.from(listeners)) {
      cb({ eventType: 'UPDATE', new: { user_id: row.user_id || 'u-parity', rev: row.rev, updated_at: row.updated_at || new Date().toISOString() } });
    }
  }

  function makeClient() {
    return {
      auth: {
        getSession: async () => ({ data: { session: null } }),
        onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
        signOut: async () => ({ error: null }),
      },
      channel(name) {
        const ch = {
          name,
          _cb: null,
          on(_type, _filter, cb) {
            ch._cb = cb;
            return ch;
          },
          subscribe() {
            if (ch._cb) listeners.add(ch._cb);
            return ch;
          },
        };
        return ch;
      },
      removeChannel(ch) {
        removed.push(ch && ch.name);
        if (ch && ch._cb) listeners.delete(ch._cb);
      },
      from(table) {
        if (table !== 'rk_state') {
          return {
            select() { return { eq() { return { maybeSingle: async () => ({ data: null, error: null }) }; } }; },
            upsert: async () => ({ data: [], error: null }),
          };
        }
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({
                    data: cloudRow ? JSON.parse(JSON.stringify(cloudRow)) : null,
                    error: null,
                  }),
                };
              },
            };
          },
          update(payload) {
            let eqRev = null;
            const chain = {
              eq(col, val) {
                if (col === 'rev') eqRev = val;
                return chain;
              },
              select: async () => {
                if (cloudRow && eqRev === cloudRow.rev) {
                  cloudRow = JSON.parse(JSON.stringify(payload));
                  emitRealtime(cloudRow);
                  return { data: [{ rev: cloudRow.rev }], error: null };
                }
                return { data: [], error: null };
              },
            };
            return chain;
          },
          upsert(payload) {
            cloudRow = JSON.parse(JSON.stringify(payload));
            emitRealtime(cloudRow);
            return { select: async () => ({ data: [{ rev: cloudRow.rev }], error: null }) };
          },
        };
      },
    };
  }

  return {
    getCloudRow: () => (cloudRow ? JSON.parse(JSON.stringify(cloudRow)) : null),
    getListenerCount: () => listeners.size,
    getRemoved: () => removed.slice(),
    supabaseGlobal: { createClient: () => makeClient() },
  };
}

async function flushMicrotasks(ms = 40) {
  await new Promise((r) => setTimeout(r, ms));
}

async function bootDevice(mode, mockSb, userId = 'u-parity') {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = '2026-12-19';
  w.switchYear(2026);
  w.SB_URL = 'https://example.supabase.co';
  w.SB_KEY = 'sb_publishable_test';
  w.supabase = mockSb.supabaseGlobal;
  w.sb = mockSb.supabaseGlobal.createClient();
  w.sbUser = { id: userId, email: userId + '@example.com' };
  w.setShellMode(mode);
  return t;
}

function makeBaseState(rev = 100) {
  return {
    sv: 4,
    year: 2026,
    rev,
    data: {
      2026: {
        year: 2026,
        saldo: 3000000,
        startMonth: 11,
        smManual: true,
        cards: [
          { id: 'c-bca', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-blue', alias: 'BCA Utama', last4: '1234', bal: 2000000, active: true },
          { id: 'c-tunai', bankId: 'tunai', bank: 'Tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', last4: '', bal: 1000000, active: true, isCash: true },
        ],
        items: [
          { id: 'bill-net', name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2026-12-20', cat: 'Hiburan', ch: [] },
        ],
        paid: {},
        skip: {},
        real: {},
        adj: [],
      },
      2027: {
        year: 2027,
        saldo: 1500000,
        startMonth: 0,
        smManual: false,
        cards: [
          { id: 'c-bca-27', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-blue', alias: 'BCA 2027', last4: '1234', bal: 1500000, active: true },
        ],
        items: [],
        paid: {},
        skip: {},
        real: {},
        adj: [],
      },
    },
    kas: {
      cur: 'utama',
      pr: {
        utama: {
          id: 'utama',
          name: 'Utama',
          saldo: 0,
          link: true,
          tx: [
            { id: 'tx-legacy', d: '2026-12-10', t: '-', amt: 50000, cat: 'Makan', note: 'Warung Legacy' },
          ],
        },
      },
    },
  };
}

test('Scenario A & B: APK -> Desktop & Desktop -> APK Realtime parity (termasuk legacy tx tanpa cardId & tagihan turunan)', async () => {
  const baseData = makeBaseState(100);
  const mockSb = createSharedMockSupabase({ user_id: 'u-parity', rev: 100, data: baseData });
  const desk = await bootDevice('browser', mockSb);
  const apk = await bootDevice('mobile-app', mockSb);
  try {
    desk.w.rkStartRealtime();
    apk.w.rkStartRealtime();
    await desk.w.pull();
    await apk.w.pull();
    await flushMicrotasks();
    desk.w.switchYear(2026);
    apk.w.switchYear(2026);
    await flushMicrotasks();

    // Awal: saldo kedua shell wajib identik tepat dengan Total Saldo Kartu Aktif (3.000.000; tx-legacy tanpa cardId dikecualikan sampai ditautkan)
    assert.equal(desk.w.$('rincian-saldo-now').textContent.trim(), 'Rp 3.000.000', 'Desktop awal = 3.000.000');
    assert.equal(apk.w.$('m-rincian-saldo').textContent.trim(), 'Rp 3.000.000', 'APK awal = 3.000.000');
    assert.equal(desk.w.rkGetUnlinkedYearTxs(2026).length, 1, 'tx-legacy tanpa cardId terdeteksi untuk ditautkan');
    assert.equal(mockSb.getListenerCount(), 2, 'Kedua perangkat berlangganan Realtime');

    // Scenario A: APK catat pengeluaran + bayar tagihan (via S.paid + real) + pindah saldo 300rb
    const apkP = apk.w.kasLinked();
    apkP.tx.push({ id: 'tx-apk-out', d: '2026-12-19', t: '-', amt: 100000, cat: 'Makan', note: 'Bakso APK', cardId: 'c-bca' });
    const trfRes = apk.w.rkCreateTransferPair({ year: 2026, fromCardId: 'c-bca', toCardId: 'c-tunai', amount: 300000, adminFee: 2500, date: '2026-12-19', note: 'Tarik Tunai' });
    assert.equal(trfRes.ok, true, 'Transfer APK berhasil: ' + (trfRes.error || ''));
    apk.w.ALL.rev = 110;
    apk.w.save();
    apk.w.renderAll();
    await apk.w.push();
    await flushMicrotasks();

    // 3.000.000 - 100.000 - 2.500 = 2.897.500
    assert.equal(apk.w.$('m-rincian-saldo').textContent.trim(), 'Rp 2.897.500', 'APK setelah transaksi & transfer');
    assert.equal(desk.w.$('rincian-saldo-now').textContent.trim(), 'Rp 2.897.500', 'Desktop otomatis sync via Realtime');
    assert.equal(desk.w.kasBal(desk.w.kasLinked()).bal, apk.w.kasBal(apk.w.kasLinked()).bal, 'kasBal identik');

    // Scenario B: Desktop catat pemasukan + tandai tagihan lunas derived (tanpa realTx) + push
    const deskP = desk.w.kasLinked();
    deskP.tx.push({ id: 'tx-desk-in', d: '2026-12-19', t: '+', amt: 500000, cat: 'Gaji', note: 'Bonus Desktop', cardId: 'c-bca' });
    desk.w.S.paid['bill-net|2026-12-20'] = 1;
    desk.w.ALL.rev = 120;
    desk.w.save();
    desk.w.renderAll();
    await desk.w.push();
    await flushMicrotasks();

    // 2.897.500 + 500.000 - 186.000 (bill derived lunas awal) = 3.211.500
    assert.equal(desk.w.$('rincian-saldo-now').textContent.trim(), 'Rp 3.211.500', 'Desktop setelah income & bill lunas');
    assert.equal(apk.w.$('m-rincian-saldo').textContent.trim(), 'Rp 3.211.500', 'APK otomatis sync via Realtime');
    assert.equal(apk.w.$('m-hs-inc-yr').textContent.trim(), 'Rp 500.000', 'APK total pemasukan tahunan akurat');

    // Cleanup Realtime saat logout
    desk.w.rkResetToEmptyState('u-parity');
    assert.equal(mockSb.getListenerCount(), 1, 'Channel Realtime dibersihkan saat logout');
    assert.equal(desk.errs.length, 0, 'Desktop bebas error JS: ' + desk.errs.join('; '));
    assert.equal(apk.errs.length, 0, 'APK bebas error JS: ' + apk.errs.join('; '));
  } finally {
    desk.w.close();
    apk.w.close();
  }
});

test('Scenario C: Edit konkuren offline (lr < rr, keduanya > ls) digabung via mergeAll tanpa saling menimpa', async () => {
  const baseData = makeBaseState(100);
  const mockSb = createSharedMockSupabase({ user_id: 'u-parity', rev: 100, data: baseData });
  const desk = await bootDevice('browser', mockSb);
  const apk = await bootDevice('mobile-app', mockSb);
  try {
    await desk.w.pull();
    await apk.w.pull();

    // Keduanya offline dari rev=100: APK edit lebih baru (rev=150) & push duluan
    apk.w.kasLinked().tx.push({ id: 'tx-apk-x', d: '2026-12-19', t: '-', amt: 75000, cat: 'Kopi', note: 'Kopi APK', cardId: 'c-bca' });
    apk.w.ALL.rev = 150;
    await apk.w.push();
    assert.equal(mockSb.getCloudRow().rev, 150, 'Cloud berada di rev 150 dari APK');

    // Desktop edit offline dengan rev=140 (< 150, tapi > ls=100!)
    desk.w.S.items.push({ id: 'bill-desk-y', name: 'Spotify', price: 54990, n: 1, unit: 'bulan', start: '2026-12-25', cat: 'Hiburan', ch: [] });
    desk.w.kasLinked().tx.push({ id: 'tx-desk-z', d: '2026-12-19', t: '-', amt: 25000, cat: 'Makan', note: 'Snack Desk', cardId: 'c-tunai' });
    desk.w.ALL.rev = 140;
    await desk.w.pull();
    await flushMicrotasks();

    // Cloud harus sudah punya rev=151 dan berisi X, Y, dan Z sekaligus
    const cloud = mockSb.getCloudRow();
    assert.equal(cloud.rev, 151, 'rev cloud naik ke rr+1 = 151');
    const cTxIds = cloud.data.kas.pr.utama.tx.map((x) => x.id);
    assert.ok(cTxIds.includes('tx-apk-x'), 'tx-apk-x dari APK tetap aman');
    assert.ok(cTxIds.includes('tx-desk-z'), 'tx-desk-z dari Desktop tetap aman');
    assert.ok(cloud.data.data[2026].items.some((it) => it.name === 'Spotify'), 'item Spotify dari Desktop tetap aman');

    // APK tarik kembali -> konvergen 100%
    await apk.w.pull();
    await flushMicrotasks();
    assert.equal(apk.w.kasBal(apk.w.kasLinked()).bal, desk.w.kasBal(desk.w.kasLinked()).bal, 'Saldo Desktop & APK konvergen');
  } finally {
    desk.w.close();
    apk.w.close();
  }
});

test('Scenario D & E: 4x toggle shell mode bebas drift + applyRemote menjaga tahun tampilan perangkat', async () => {
  const baseData = makeBaseState(200);
  const mockSb = createSharedMockSupabase({ user_id: 'u-parity', rev: 200, data: baseData });
  const dev = await bootDevice('browser', mockSb);
  try {
    await dev.w.pull();
    await flushMicrotasks();

    // Scenario E: Perangkat sedang melihat 2027, cloud mendorong update tahun 2026
    dev.w.switchYear(2027);
    assert.equal(dev.w.ALL.year, 2027, 'Perangkat berada di 2027');
    const nextRemote = JSON.parse(JSON.stringify(baseData));
    nextRemote.year = 2026;
    nextRemote.kas.pr.utama.tx.push({ id: 'tx-2026-new', d: '2026-12-19', t: '+', amt: 200000, cat: 'Gaji', note: 'Tambahan', cardId: 'c-bca' });
    dev.w.applyRemote({ rev: 210, data: nextRemote });
    assert.equal(dev.w.ALL.year, 2027, 'applyRemote tidak menarik perangkat keluar dari tahun 2027');
    assert.ok(dev.w.kasLinked().tx.some((x) => x.id === 'tx-2026-new'), 'Data baru 2026 tetap masuk');

    // Scenario D: Kembali ke 2026 & toggle 4x tanpa drift saldo / DOM lepas
    dev.w.switchYear(2026);
    const refBal = dev.w.kasBal(dev.w.kasLinked()).bal;
    for (let i = 0; i < 4; i++) {
      dev.w.setShellMode('mobile-app');
      dev.w.renderAll();
      assert.equal(dev.w.$('m-rincian-saldo').textContent.trim(), dev.w.rp(refBal), `APK toggle #${i + 1}`);
      if (dev.w.rkApkNumpad && typeof dev.w.rkApkNumpad.open === 'function') {
        dev.w.rkApkNumpad.open({ value: '1000', title: 'Uji' });
        assert.ok(dev.w.document.querySelector('#mobile-app-shell #m-apk-numpad').isConnected, `Numpad tersambung #${i + 1}`);
        dev.w.rkApkNumpad.close(false);
      }
      dev.w.setShellMode('browser');
      dev.w.renderAll();
      assert.equal(dev.w.$('rincian-saldo-now').textContent.trim(), dev.w.rp(refBal), `Desktop toggle #${i + 1}`);
    }
    assert.equal(dev.errs.length, 0, 'Bebas error JS setelah 4x toggle: ' + dev.errs.join('; '));
  } finally {
    dev.w.close();
  }
});
