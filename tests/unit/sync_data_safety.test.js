/** Tes keamanan data sinkronisasi: reload akun sama, edit konkuren, ganti akun, cloud kosong, dan mode file://. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadCore } = require('../helpers/core');

function loadSyncEnv(opts = {}) {
  const store = Object.assign({}, opts.initialStorage || {});
  const els = {};
  const ls = {
    get length() { return Object.keys(store).length; },
    key(i) { return Object.keys(store)[i] ?? null; },
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; },
  };
  let pushedPayload = null;
  const pushedList = [];
  let remoteRow = opts.remoteRow !== undefined ? opts.remoteRow : null;
  let createClientCalls = 0;
  const mockSupabase = {
    createClient() {
      createClientCalls++;
      return {
        auth: {
          getSession: async () => ({ data: { session: opts.session || null } }),
          onAuthStateChange() {},
          signInWithOAuth: async () => ({ data: { url: 'https://accounts.google.com/o/oauth2/auth' }, error: null }),
          signOut: async () => ({ error: null }),
        },
        from(tbl) {
          return {
            select() {
              return {
                eq() {
                  return {
                    maybeSingle: async () => ({ data: tbl === 'rk_state' ? remoteRow : null, error: null }),
                  };
                },
              };
            },
            upsert(p) {
              pushedPayload = p;
              pushedList.push(p);
              remoteRow = { rev: p.rev, data: JSON.parse(JSON.stringify(p.data)) };
              return { select: async () => ({ data: [{ rev: p.rev }], error: null }) };
            },
            update(p) {
              pushedPayload = p;
              pushedList.push(p);
              let eqRev = null;
              const chain = {
                eq(col, val) {
                  if (col === 'rev') eqRev = val;
                  return chain;
                },
                select: async () => {
                  if (remoteRow && eqRev !== null && +remoteRow.rev !== +eqRev) {
                    return { data: [], error: null };
                  }
                  remoteRow = { rev: p.rev, data: JSON.parse(JSON.stringify(p.data)) };
                  return { data: [{ rev: p.rev }], error: null };
                },
              };
              return chain;
            },
          };
        },
      };
    },
  };
  const loc = opts.location || {
    protocol: 'https:',
    origin: 'https://user.github.io',
    pathname: '/RencanaKeuangan/',
    search: '?mode=app',
    hash: '',
    assign() {},
  };
  const ctx = loadCore({
    URL,
    URLSearchParams,
    SB_URL: 'https://example.supabase.co',
    SB_KEY: 'sb_publishable_test',
    localStorage: ls,
    location: loc,
    document: {
      getElementById(id) {
        if (!els[id]) els[id] = { style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => null };
        return els[id];
      },
    },
    $(id) {
      if (!els[id]) els[id] = { style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => null };
      return els[id];
    },
    supabase: mockSupabase,
    window: { supabase: mockSupabase },
    setSaveStatus() {},
    syncUI() {},
    toolsPull() {},
    toast() {},
    getShellMode() { return 'mobile-app'; },
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'sync.js'), 'utf8'), ctx);
  ctx.sbInit();
  return {
    ctx,
    store,
    getPushed: () => pushedPayload,
    getPushedList: () => pushedList,
    getRemote: () => remoteRow,
    getCreateClientCalls: () => createClientCalls,
  };
}

function makeState(rev, cards, items) {
  return {
    sv: 4,
    year: 2026,
    rev,
    data: {
      2026: {
        year: 2026,
        saldo: cards.reduce((s, c) => s + (c.bal || 0), 0),
        startMonth: 0,
        items,
        paid: {},
        skip: {},
        real: {},
        adj: [],
        cards,
      },
    },
    kas: { pr: { utama: { id: 'utama', name: 'Utama', saldo: 0, link: true, tx: [] } } },
  };
}

test('reload akun sama mempertahankan rk-sync, rk-undo, dan mendorong edit lokal yang belum ter-push (lr > ls, rr === ls)', async () => {
  const cloudState = makeState(
    1000,
    [{ id: 'c-bca', bankId: 'bca', alias: 'BCA', isCash: false, kind: 'debit', active: true, bal: 2000000 }],
    [{ id: 1, name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2026-01-15' }],
  );
  const localState = makeState(
    2500,
    [
      { id: 'c-bca', bankId: 'bca', alias: 'BCA', isCash: false, kind: 'debit', active: true, bal: 2000000 },
      { id: 'c-jago', bankId: 'jago', alias: 'Jago', isCash: false, kind: 'debit', active: true, bal: 500000 },
    ],
    [
      { id: 1, name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2026-01-15' },
      { id: 2, name: 'Spotify', price: 54990, n: 1, unit: 'bulan', start: '2026-01-20' },
    ],
  );
  const undoSnap = JSON.stringify([{ t: 1700000000000, l: 'Cadangan sebelum ubah', d: JSON.stringify(cloudState) }]);
  const { ctx, store, getPushed } = loadSyncEnv({
    remoteRow: { rev: 1000, data: cloudState },
    initialStorage: {
      'rk-sync': JSON.stringify({ u: 'u1', rev: 1000 }),
      'rk-undo': undoSnap,
      'rencana-keuangan-v1:u1': JSON.stringify(localState),
    },
  });
  await new Promise((r) => setTimeout(r, 15));
  ctx.setUser({ user: { id: 'u1', email: 'u1@example.com' } });
  await new Promise((r) => setTimeout(r, 40));

  assert.equal(store['rk-undo'], undoSnap, 'rk-undo tidak boleh terhapus saat reload akun sama');
  assert.ok(store['rk-sync'], 'rk-sync tidak boleh terhapus saat reload akun sama');
  assert.equal(ctx.ALL.data[2026].cards.length, 2, 'kartu lokal baru tetap utuh');
  assert.equal(ctx.ALL.data[2026].items.length, 2, 'item lokal baru tetap utuh');
  const pushed = getPushed();
  assert.ok(pushed, 'perubahan lokal belum ter-push harus didorong ke cloud');
  assert.equal(pushed.data.data[2026].cards.length, 2);
  assert.equal(pushed.data.data[2026].items.length, 2);
});

test('edit konkuren lintas perangkat pasca-reload (lr > ls dan rr > ls) digabung via mergeAll()', async () => {
  const cloudState = makeState(
    1800,
    [
      { id: 'c-bca', bankId: 'bca', alias: 'BCA', isCash: false, kind: 'debit', active: true, bal: 2000000 },
      { id: 'c-mandiri', bankId: 'mandiri', alias: 'Mandiri', isCash: false, kind: 'debit', active: true, bal: 1500000 },
    ],
    [
      { id: 1, name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2026-01-15' },
      { id: 3, name: 'Internet', price: 375000, n: 1, unit: 'bulan', start: '2026-01-28' },
    ],
  );
  const localState = makeState(
    2500,
    [
      { id: 'c-bca', bankId: 'bca', alias: 'BCA', isCash: false, kind: 'debit', active: true, bal: 2000000 },
      { id: 'c-jago', bankId: 'jago', alias: 'Jago', isCash: false, kind: 'debit', active: true, bal: 500000 },
    ],
    [
      { id: 1, name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2026-01-15' },
      { id: 2, name: 'Spotify', price: 54990, n: 1, unit: 'bulan', start: '2026-01-20' },
    ],
  );
  const { ctx, getPushed } = loadSyncEnv({
    remoteRow: { rev: 1800, data: cloudState },
    initialStorage: {
      'rk-sync': JSON.stringify({ u: 'u1', rev: 1000 }),
      'rk-undo': '[{"t":1,"l":"ok","d":"{}"}]',
      'rencana-keuangan-v1:u1': JSON.stringify(localState),
    },
  });
  await new Promise((r) => setTimeout(r, 15));
  ctx.setUser({ user: { id: 'u1', email: 'u1@example.com' } });
  await new Promise((r) => setTimeout(r, 40));

  const cardIds = Array.from(ctx.ALL.data[2026].cards.map((c) => c.id)).sort();
  const itemNames = Array.from(ctx.ALL.data[2026].items.map((it) => it.name)).sort();
  assert.deepEqual(cardIds, ['c-bca', 'c-jago', 'c-mandiri'], 'kartu lokal dan cloud harus tergabung semua');
  assert.deepEqual(itemNames, ['Internet', 'Netflix', 'Spotify'], 'item lokal dan cloud harus tergabung semua');
  const pushed = getPushed();
  assert.ok(pushed, 'hasil merge harus didorong ke cloud');
  assert.equal(pushed.data.data[2026].cards.length, 3);
  assert.equal(pushed.data.data[2026].items.length, 3);
});

test('ganti akun berbeda pada perangkat sama tetap membersihkan cache lintas akun u1 saat u2 login', async () => {
  const u1Data = makeState(
    1000,
    [{ id: 'c-u1', bankId: 'bca', alias: 'BCA u1', isCash: false, kind: 'debit', active: true, bal: 9000000 }],
    [{ id: 9, name: 'RahasiaU1', price: 100000, n: 1, unit: 'bulan', start: '2026-01-01' }],
  );
  const { ctx, store } = loadSyncEnv({
    remoteRow: null,
    initialStorage: {
      'rk-sync': JSON.stringify({ u: 'u1', rev: 1000 }),
      'rk-undo': '[{"t":1,"l":"u1-snap","d":"{}"}]',
      'rencana-keuangan-v1:u1': JSON.stringify(u1Data),
      rk_brand_online_cache_v1: '{"netflix":"netflix.com"}',
    },
  });
  await new Promise((r) => setTimeout(r, 15));
  ctx.setUser({ user: { id: 'u2', email: 'u2@example.com' } });
  await new Promise((r) => setTimeout(r, 40));

  assert.equal(store['rencana-keuangan-v1:u1'], undefined, 'cache akun u1 wajib dihapus saat u2 login');
  assert.equal(store['rk-undo'], undefined, 'rk-undo milik u1 wajib dihapus saat u2 login');
  assert.equal(store.rk_brand_online_cache_v1, undefined, 'cache brand milik u1 wajib dihapus');
  assert.equal(ctx.ALL.data[2026].cards.length, 0, 'akun baru u2 mulai tanpa kartu u1');
  assert.equal(ctx.ALL.data[2026].items.length, 0, 'akun baru u2 mulai tanpa item u1');
});

test('cloud kosong (!row) saat cache milik akun sendiri berisi data riil mempertahankan & mendorong data ke cloud', async () => {
  const ownData = makeState(
    3000,
    [{ id: 'c-own', bankId: 'mandiri', alias: 'Mandiri Saya', isCash: false, kind: 'debit', active: true, bal: 4250000 }],
    [{ id: 7, name: 'BPJS', price: 150000, n: 1, unit: 'bulan', start: '2026-01-10' }],
  );
  const { ctx, getPushed } = loadSyncEnv({
    remoteRow: null,
    initialStorage: {
      'rk-sync': JSON.stringify({ u: 'u-own', rev: 3000 }),
      'rencana-keuangan-v1:u-own': JSON.stringify(ownData),
    },
  });
  await new Promise((r) => setTimeout(r, 15));
  ctx.setUser({ user: { id: 'u-own', email: 'own@example.com' } });
  await new Promise((r) => setTimeout(r, 40));

  assert.equal(ctx.ALL.data[2026].cards.length, 1, 'kartu lokal milik sendiri tidak boleh dihapus saat cloud kosong');
  assert.equal(ctx.ALL.data[2026].items.length, 1, 'tagihan lokal milik sendiri tidak boleh dihapus saat cloud kosong');
  assert.equal(ctx.S.saldo, 4250000, 'saldo awal milik sendiri tetap utuh');
  const pushed = getPushed();
  assert.ok(pushed, 'data lokal milik sendiri harus dipulihkan/didorong ke cloud');
  assert.equal(pushed.user_id, 'u-own');
  assert.equal(pushed.data.data[2026].cards[0].id, 'c-own');
  assert.equal(pushed.data.data[2026].items[0].name, 'BPJS');
});

test('sbInit() pada protokol file:// berhenti di mode lokal tanpa menghapus rencana-keuangan-v1', async () => {
  const localRaw = JSON.stringify(
    makeState(
      500,
      [{ id: 'c-lokal', bankId: 'tunai', alias: 'Dompet Lokal', isCash: true, kind: 'cash', active: true, bal: 750000 }],
      [],
    ),
  );
  const { ctx, store, getCreateClientCalls } = loadSyncEnv({
    location: {
      protocol: 'file:',
      origin: 'null',
      pathname: '/C:/app/index.html',
      search: '',
      hash: '',
      assign() {},
    },
    initialStorage: {
      'rencana-keuangan-v1': localRaw,
    },
  });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(getCreateClientCalls(), 0, 'Supabase client tidak boleh dibuat pada file://');
  assert.equal(ctx.sb, null, 'sb harus tetap null pada mode lokal');
  assert.equal(store['rencana-keuangan-v1'], localRaw, 'data lokal file:// tidak boleh terhapus');
});
