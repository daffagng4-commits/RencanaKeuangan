/**
 * Pengujian otomatis Fase 1 (Gates M1, M1b, M1c, M2):
 * - M1:  Skema sv:4, sanitasi normCard/normItem/normKas/dsig/mergeAll, migrasi Dompet Utama nol drift & idempotensi 3x, snapshot pre-migrasi
 * - M1b: Helper kartu & Pindah Saldo (isTransferTx, cardCurrentBal, calc, incomeYear, kasSum tanpa double-count)
 * - M1c: Penguatan 4-mode konflik jadwal (priceSeg dates > permanent, applyPriceChange menjaga dates, applyDateShift menjaga dates, temp_price harian/mingguan)
 * - M2:  Sinkronisasi Supabase (pull sv:3 -> sv:4 tanpa konflik, sv:4 OK, sv:5 syncSchemaBlocked) & isolasi akun (bersihkan rk_brand_online_cache_v1 & rk-undo)
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadCore } = require('../helpers/core');

const ROOT = path.join(__dirname, '..', '..');
const LEGACY_FIXTURE_PATH = path.join(ROOT, 'tests', 'fixtures', 'legacy-sv3-user.json');
const LEGACY_EXPECTED_PATH = path.join(ROOT, 'tests', 'fixtures', 'legacy-sv3-expected.json');

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function loadKasPureHelpers(ctx) {
  const kasSrc = fs.readFileSync(path.join(ROOT, 'js', 'ui', 'kas.js'), 'utf8');
  const extractFn = (name) => {
    const start = kasSrc.indexOf('function ' + name + '(');
    if (start < 0) throw new Error('Fungsi tidak ditemukan di js/ui/kas.js: ' + name);
    let depth = 0;
    let bodyStarted = false;
    for (let i = start; i < kasSrc.length; i++) {
      const ch = kasSrc[i];
      if (ch === '{') {
        depth++;
        bodyStarted = true;
      } else if (ch === '}') {
        depth--;
        if (bodyStarted && depth === 0) return kasSrc.slice(start, i + 1);
      }
    }
    throw new Error('Kurung fungsi tidak seimbang: ' + name);
  };
  const snippet = [
    'kasSum',
    'debtNameOf',
    'debtStatusMap',
    'debtData',
    'kasLinked',
    'kasBase',
    'kasDerived',
    'kasRows',
  ]
    .map(extractFn)
    .join('\n\n');
  vm.runInContext(snippet, ctx, { filename: 'kas-pure.js' });
}

function makeMemStorage(initial) {
  const store = Object.assign({}, initial || {});
  return {
    store,
    ls: {
      get length() {
        return Object.keys(store).length;
      },
      key(i) {
        return Object.keys(store)[i] ?? null;
      },
      getItem(k) {
        return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
      },
      setItem(k, v) {
        store[k] = String(v);
      },
      removeItem(k) {
        delete store[k];
      },
    },
  };
}

function loadSyncEnv(opts = {}) {
  const { store, ls } = makeMemStorage(opts.initialStorage);
  const els = {};
  const pushedPayloads = [];
  let remoteRow = opts.remoteRow !== undefined ? opts.remoteRow : null;
  const mockSupabase = {
    createClient() {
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
              pushedPayloads.push(clone(p));
              return { select: async () => ({ data: [{ rev: p.rev }], error: null }) };
            },
            update(p) {
              pushedPayloads.push(clone(p));
              return {
                eq() {
                  return this;
                },
                select: async () => ({ data: [{ rev: p.rev }], error: null }),
              };
            },
          };
        },
      };
    },
  };
  const ctx = loadCore({
    URL,
    URLSearchParams,
    SB_URL: 'https://example.supabase.co',
    SB_KEY: 'sb_publishable_test',
    localStorage: ls,
    location: { origin: 'https://user.github.io', pathname: '/RencanaKeuangan/', search: '', hash: '', assign() {} },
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
    getShellMode() {
      return 'mobile-app';
    },
  });
  loadKasPureHelpers(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'sync.js'), 'utf8'), ctx, { filename: 'sync.js' });
  ctx.sbInit();
  return {
    ctx,
    store,
    pushedPayloads,
    setRemote(r) {
      remoteRow = r;
    },
  };
}

// ============================================================================
// GATE M1 — Skema sv:4, Sanitasi, Migrasi Dompet Utama, Nol Drift, Idempotensi
// ============================================================================
test('Gate M1: RK_SCHEMA_VER === 4, emptyAllState dan tahun kosong tidak membuat kartu hantu', () => {
  const ctx = loadCore();
  assert.equal(ctx.RK_SCHEMA_VER, 4);
  const empty = ctx.emptyAllState(2026);
  assert.equal(empty.sv, 4);
  assert.deepEqual(Array.from(empty.data[2026].cards), []);

  const legacyEmptyYear = ctx.norm({
    sv: 3,
    year: 2026,
    data: {
      2026: { year: 2026, saldo: 0, startMonth: 0, items: [], paid: {}, skip: {}, real: {}, adj: [] },
    },
    kas: { pr: { utama: { id: 'utama', name: 'Utama', link: true, tx: [] } } },
  });
  assert.equal(legacyEmptyYear.sv, 4);
  assert.deepEqual(Array.from(legacyEmptyYear.data[2026].cards), []);
});

test('Gate M1: migrasi legacy-sv3-user.json -> sv:4 (Dompet Utama), Rp 0 drift vs expected, dan tautan tx.cardId', () => {
  const raw = JSON.parse(fs.readFileSync(LEGACY_FIXTURE_PATH, 'utf8'));
  const expected = JSON.parse(fs.readFileSync(LEGACY_EXPECTED_PATH, 'utf8'));
  const ctx = loadCore();
  loadKasPureHelpers(ctx);

  ctx.ALL = ctx.norm(clone(raw));
  assert.equal(ctx.ALL.sv, 4);

  const linked = ctx.kasLinked();
  assert.ok(linked, 'profil tergabung wajib ada');

  for (const yk of expected.years.map(String)) {
    ctx.ALL.year = +yk;
    ctx.S = ctx.ALL.data[yk];
    assert.equal(ctx.S.cards.length, 1, 'tahun ' + yk + ' harus punya tepat 1 kartu');
    const card = ctx.S.cards[0];
    assert.equal(card.id, 'legacy-main');
    assert.equal(card.bankId, 'tunai');
    assert.equal(card.bank, 'Tunai');
    assert.equal(card.bankFull, 'Tunai / Dompet Utama');
    assert.equal(card.tierId, 'tunai-dompet');
    assert.equal(card.tierName, 'Dompet Tunai');
    assert.equal(card.isCash, true);
    assert.equal(card.kind, 'cash');
    assert.equal(card.alias, 'Dompet Utama');
    assert.equal(card.last4, '');
    assert.equal(card.active, true);
    assert.equal(card.bal, ctx.S.saldo);

    const yearTxs = linked.tx.filter((tx) => +tx.d.slice(0, 4) === +yk);
    assert.ok(yearTxs.length > 0, 'fixture tahun ' + yk + ' punya transaksi');
    for (const tx of yearTxs) {
      assert.equal(tx.cardId, 'legacy-main', 'tx ' + tx.id + ' harus tertaut ke legacy-main');
    }

    const c = ctx.calc();
    const rows = ctx.kasRows(linked);
    const sum = ctx.kasSum(rows);
    const expY = expected.byYear[yk];
    assert.equal(ctx.S.saldo, expY.saldoAwal);
    assert.equal(c.total, expY.totalTagihanTahunan);
    assert.equal(c.open, expY.saldoAwalEfektif);
    assert.equal(c.end, expY.saldoAkhirDesember);
    assert.equal(c.invest, expY.invest);
    assert.equal(sum.i, expY.kasPemasukan);
    assert.equal(sum.o, expY.kasPengeluaran);
    assert.equal(rows.length, expY.kasTxCount);
    assert.equal(ctx.kasBase(linked) + sum.i - sum.o, expY.saldoKasRealtime);
  }

  ctx.ALL.year = +raw.year;
  ctx.S = ctx.ALL.data[raw.year];
  const debts = ctx
    .debtData(linked)
    .map((d) => ({
      name: d.name,
      utang: d.utang,
      bayarU: d.bayarU,
      sisaU: d.sisaU,
      piutang: d.piutang,
      bayarP: d.bayarP,
      sisaP: d.sisaP,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  assert.deepEqual(debts, expected.debtActive);

  const jp = ctx.ALL.kas.pr.trip_jp_2026;
  const expJp = expected.profiles.tripProfiles.find((p) => p.id === 'trip_jp_2026');
  assert.equal(jp.it.length, expJp.itCount);
  assert.equal(jp.bk.length, expJp.bkCount);
  assert.equal(jp.fxs.length, expJp.fxsCount);
  assert.equal(jp.ac.length, expJp.acCount);
});

test('Gate M1: idempotensi 3x norm(norm(norm(legacy))) identik 100%', () => {
  const raw = JSON.parse(fs.readFileSync(LEGACY_FIXTURE_PATH, 'utf8'));
  const ctx = loadCore();
  const n1 = ctx.norm(clone(raw));
  const n2 = ctx.norm(clone(n1));
  const n3 = ctx.norm(clone(n2));
  assert.deepStrictEqual(clone(n2), clone(n1));
  assert.deepStrictEqual(clone(n3), clone(n1));
  assert.equal(n3.data[2026].cards.length, 1);
  assert.equal(n3.data[2027].cards.length, 1);
});

test('Gate M1: normCard sanitasi debit/cash, dedup id, customArt aman, dan normItem/cloneItem/normKas/dsig/mergeAll', () => {
  const ctx = loadCore();
  const safePng = 'data:image/png;base64,iVBORw0KGgo=';
  const tooLongPng = 'data:image/png;base64,' + 'A'.repeat(600050);

  const cards = ctx.normCardsList([
    {
      id: 'c-bca',
      bankId: 'bca',
      bank: 'BCA',
      bankFull: 'Bank Central Asia',
      mark: 'BCA',
      callCenter: '1500888',
      tierId: 'bca-xpresi',
      tierName: 'Tahapan Xpresi',
      isCash: false,
      kind: 'debit',
      alias: 'Gaji BCA',
      last4: '42',
      exp: '12/30',
      network: 'GPN',
      virt: false,
      motif: 'wave',
      artImg: 'assets/cards/bca-xpresi.webp',
      customArt: safePng,
      solid: '#0066AE',
      bg: 'linear-gradient(135deg,#0066AE,#003E7E)',
      backBg: '#003E7E',
      isLight: true,
      active: true,
      bal: 1500000.6,
      spent: 10000.2,
      limit: 5000000,
      cats: ['Makanan', 123, 'Transport'],
    },
    // Duplikat id -> harus dibuang
    { id: 'c-bca', bankId: 'mandiri', alias: 'Duplikat', bal: 999 },
    // Kartu tunai dengan customArt berbahaya & last4 sisa
    {
      id: 'c-cash',
      kind: 'cash',
      alias: 'Dompet',
      last4: '9999',
      exp: '10/29',
      network: 'VISA',
      artImg: 'https://evil.example/x.webp',
      customArt: 'javascript:alert(1)',
      bal: -500,
    },
    // customArt SVG & payload terlalu besar -> harus dikosongkan
    { id: 'c-svg', bankId: 'bni', customArt: 'data:image/svg+xml;base64,PHN2Zz4=' },
    { id: 'c-big', bankId: 'bri', customArt: tooLongPng },
  ]);

  assert.equal(cards.length, 4);
  assert.equal(cards[0].id, 'c-bca');
  assert.equal(cards[0].alias, 'Gaji BCA');
  assert.equal(cards[0].last4, '0042');
  assert.equal(cards[0].customArt, safePng);
  assert.equal(cards[0].isLight, false);
  assert.equal(cards[0].ink, '#FFFFFF');
  assert.equal(cards[0].bal, 1500001);
  assert.deepEqual(Array.from(cards[0].cats), ['Makanan', '123', 'Transport']);

  assert.equal(cards[1].id, 'c-cash');
  assert.equal(cards[1].isCash, true);
  assert.equal(cards[1].kind, 'cash');
  assert.equal(cards[1].bankId, 'tunai');
  assert.equal(cards[1].tierId, 'tunai-dompet');
  assert.equal(cards[1].last4, '');
  assert.equal(cards[1].exp, '');
  assert.equal(cards[1].network, '');
  assert.equal(cards[1].artImg, '');
  assert.equal(cards[1].customArt, '');
  assert.equal(cards[1].bal, 0);

  assert.equal(cards[2].customArt, '');
  assert.equal(cards[3].customArt, '');

  // normItem & cloneItem mempertahankan brandMode & brandOnlineDomain
  const it = ctx.normItem(
    {
      id: 10,
      name: 'Listrik',
      price: 250000,
      n: 1,
      unit: 'bulan',
      start: '2026-01-01',
      brandMode: 'category',
      brandOnlineDomain: 'https://www.PLN.co.id/bayar?x=1',
    },
    0,
    2026
  );
  assert.equal(it.brandMode, 'category');
  assert.equal(it.brandOnlineDomain, 'www.pln.co.id');
  const itBad = ctx.normItem({ id: 11, name: 'X', price: 1000, brandOnlineDomain: 'javascript:alert(1)' }, 1, 2026);
  assert.equal(itBad.brandMode, 'auto');
  assert.equal(itBad.brandOnlineDomain, '');
  const itCloned = ctx.cloneItem(it, 99);
  assert.equal(itCloned.brandMode, 'category');
  assert.equal(itCloned.brandOnlineDomain, 'www.pln.co.id');

  // normKas mempertahankan seluruh 10 field lama + 14 field v2
  const nk = ctx.normKas({
    pr: {
      u: {
        id: 'u',
        name: 'Utama',
        link: true,
        tx: [
          {
            id: 'tx-v2',
            d: '2026-06-15',
            t: '-',
            amt: 500000,
            cat: 'Pindah Saldo',
            note: 'Top up',
            debt: false,
            debtName: '',
            debtKind: '',
            debtDone: false,
            cardId: 'c-bca',
            isTransfer: true,
            isTransferFee: false,
            transferGroupId: 'trf-1',
            transferRole: 'out',
            transferFromCardId: 'c-bca',
            transferToCardId: 'c-cash',
            transferAdminFee: 2500,
            billItemId: '10',
            billDateKey: '2026-06-15',
            scheduleKey: '10|2026-06-15',
            brandMode: 'category',
            brandOnlineDomain: 'https://Indomaret.co.id/promo',
            apkRecordedAt: 1765000000123.4,
          },
        ],
      },
    },
  });
  const tx = nk.pr.u.tx[0];
  assert.equal(tx.cardId, 'c-bca');
  assert.equal(tx.isTransfer, true);
  assert.equal(tx.isTransferFee, false);
  assert.equal(tx.transferGroupId, 'trf-1');
  assert.equal(tx.transferRole, 'out');
  assert.equal(tx.transferFromCardId, 'c-bca');
  assert.equal(tx.transferToCardId, 'c-cash');
  assert.equal(tx.transferAdminFee, 2500);
  assert.equal(tx.billItemId, '10');
  assert.equal(tx.billDateKey, '2026-06-15');
  assert.equal(tx.scheduleKey, '10|2026-06-15');
  assert.equal(tx.brandMode, 'category');
  assert.equal(tx.brandOnlineDomain, 'indomaret.co.id');
  assert.equal(tx.apkRecordedAt, 1765000000123);

  // dsig() berubah saat cards atau metadata transaksi berubah
  ctx.ALL = ctx.emptyAllState(2026);
  ctx.S = ctx.ALL.data[2026];
  const sig0 = ctx.dsig();
  ctx.S.cards.push(cards[0]);
  const sig1 = ctx.dsig();
  assert.notEqual(sig1, sig0);
  ctx.ALL.kas.pr.utama.tx.push(clone(tx));
  const sig2 = ctx.dsig();
  assert.notEqual(sig2, sig1);
  ctx.ALL.kas.pr.utama.tx[0].transferGroupId = 'trf-2';
  const sig3 = ctx.dsig();
  assert.notEqual(sig3, sig2);

  // mergeAll() menggabungkan cards tanpa duplikasi id & mempertahankan metadata v2
  const incoming = ctx.emptyAllState(2026);
  incoming.data[2026].cards = [clone(cards[0]), clone(cards[1])];
  incoming.data[2026].items = [clone(it)];
  incoming.kas.pr.utama.tx = [clone(tx)];
  ctx.mergeAll(incoming);
  assert.equal(ctx.ALL.data[2026].cards.length, 2);
  assert.deepEqual(
    Array.from(ctx.ALL.data[2026].cards, (c) => c.id),
    ['c-bca', 'c-cash']
  );
  assert.equal(ctx.ALL.data[2026].items[0].brandOnlineDomain, 'www.pln.co.id');
  assert.equal(ctx.ALL.kas.pr.utama.tx[0].transferGroupId, 'trf-2');
});

test('Gate M1: loadState() membuat tepat 1 snapshot pre-migrasi sv:3 -> sv:4 dan restoreSnap() memulihkannya', () => {
  const raw = JSON.parse(fs.readFileSync(LEGACY_FIXTURE_PATH, 'utf8'));
  const expected = JSON.parse(fs.readFileSync(LEGACY_EXPECTED_PATH, 'utf8'));
  const { ls } = makeMemStorage({ 'rencana-keuangan-v1': JSON.stringify(raw) });
  const ctx = loadCore({ localStorage: ls });
  loadKasPureHelpers(ctx);

  ctx.loadState();
  assert.equal(ctx.ALL.sv, 4);
  const snaps1 = ctx.snapList().filter((s) => s.l === 'Sebelum migrasi Multi-Kartu v4');
  assert.equal(snaps1.length, 1);

  // Panggil loadState() ulang & norm() berulang -> tidak menumpuk snapshot
  ctx.loadState();
  ctx.norm(clone(raw));
  const snaps2 = ctx.snapList().filter((s) => s.l === 'Sebelum migrasi Multi-Kartu v4');
  assert.equal(snaps2.length, 1);

  // Ubah saldo lalu pulihkan lewat restoreSnap
  ctx.S.saldo = 1;
  ctx.restoreSnap(snaps1[0].t);
  assert.equal(ctx.ALL.sv, 4);
  assert.equal(ctx.ALL.data[2026].saldo, expected.byYear['2026'].saldoAwal);
  assert.equal(ctx.ALL.data[2027].saldo, expected.byYear['2027'].saldoAwal);
});

// ============================================================================
// GATE M1b — Pindah Saldo & Biaya Admin (Anti Double-Count)
// ============================================================================
test('Gate M1b: Pindah Saldo + Biaya Admin menghitung saldo per kartu akurat tanpa double-count arus kas', () => {
  const ctx = loadCore();
  loadKasPureHelpers(ctx);

  ctx.ALL = ctx.norm({
    sv: 4,
    year: 2026,
    data: {
      2026: {
        year: 2026,
        saldo: 2500000,
        startMonth: 0,
        smManual: true,
        items: [],
        paid: {},
        skip: {},
        real: {},
        adj: [],
        cards: [
          { id: 'bca', bankId: 'bca', alias: 'BCA', isCash: false, kind: 'debit', active: true, bal: 2000000 },
          { id: 'tunai', bankId: 'tunai', alias: 'Dompet Tunai', isCash: true, kind: 'cash', active: true, bal: 500000 },
          { id: 'arsip', bankId: 'bni', alias: 'BNI Lama', isCash: false, kind: 'debit', active: false, bal: 300000 },
        ],
      },
    },
    kas: {
      pr: {
        utama: {
          id: 'utama',
          name: 'Utama',
          link: true,
          tx: [
            {
              id: 'trf-out',
              d: '2026-03-10',
              t: '-',
              amt: 500000,
              cat: 'Pindah Saldo',
              note: 'Tarik tunai',
              cardId: 'bca',
              isTransfer: true,
              transferGroupId: 'grp-1',
              transferRole: 'out',
              transferFromCardId: 'bca',
              transferToCardId: 'tunai',
              transferAdminFee: 2500,
            },
            {
              id: 'trf-in',
              d: '2026-03-10',
              t: '+',
              amt: 500000,
              cat: 'Pindah Saldo',
              note: 'Tarik tunai',
              cardId: 'tunai',
              isTransfer: true,
              transferGroupId: 'grp-1',
              transferRole: 'in',
              transferFromCardId: 'bca',
              transferToCardId: 'tunai',
              transferAdminFee: 2500,
            },
            {
              id: 'trf-fee',
              d: '2026-03-10',
              t: '-',
              amt: 2500,
              cat: 'Biaya Admin',
              note: 'Biaya admin transfer',
              cardId: 'bca',
              isTransfer: false,
              isTransferFee: true,
              transferGroupId: 'grp-1',
              transferRole: 'fee',
              transferFromCardId: 'bca',
              transferToCardId: 'tunai',
            },
          ],
        },
      },
    },
  });
  ctx.S = ctx.ALL.data[2026];
  const P = ctx.kasLinked();
  const [outTx, inTx, feeTx] = P.tx;

  assert.equal(ctx.isTransferTx(outTx), true);
  assert.equal(ctx.isTransferTx(inTx), true);
  assert.equal(ctx.isTransferTx(feeTx), false);
  assert.equal(ctx.isCashCard(ctx.S.cards[0]), false);
  assert.equal(ctx.isCashCard(ctx.S.cards[1]), true);
  assert.equal(ctx.isCardActive(ctx.S.cards[0]), true);
  assert.equal(ctx.isCardActive(ctx.S.cards[2]), false);

  assert.equal(ctx.cardCurrentBal(ctx.S.cards[0], 2026, P), 1497500);
  assert.equal(ctx.cardCurrentBal(ctx.S.cards[1], 2026, P), 1000000);
  assert.equal(ctx.totalCardsInitialBal(ctx.S.cards), 2500000);
  assert.equal(ctx.totalCardsInitialBal(ctx.S.cards, false), 2800000);
  assert.equal(ctx.totalCardsCurrentBal(ctx.S.cards, 2026, P), 2497500);
  assert.equal(ctx.totalCardsCurrentBal(ctx.S.cards, 2026, P, false), 2797500);

  const sum = ctx.kasSum(ctx.kasRows(P));
  assert.deepEqual({ i: sum.i, o: sum.o, n: sum.n }, { i: 0, o: 2500, n: 1 });
  assert.equal(ctx.incomeYear(), 0);
  assert.equal(ctx.calc().end, 2497500);
});

// ============================================================================
// GATE M1c — Penguatan 4-Mode Konflik Jadwal
// ============================================================================
test('Gate M1c: Harga sementara (dates) menang atas Harga berubah permanen yang dipasang belakangan & tahan Geser tanggal berulang', () => {
  const ctx = loadCore();
  const it = {
    id: 50,
    name: 'Internet',
    price: 200000,
    n: 1,
    unit: 'bulan',
    start: '2026-01-10',
    end: '',
    cnt: 0,
    ch: [{ from: '2026-08-10', to: '2026-08-10', dates: ['2026-08-10'], price: 95000, n: null, unit: null, cut: false }],
  };
  // Pasang Harga berubah permanen BELAKANGAN pada rentang yang melingkupi Agustus
  ctx.applyPriceChange(it, '2026-07-01', '', 250000);
  // Geser tanggal Agustus dua kali
  ctx.applyDateShift(it, '2026-08-10', '2026-08-15');
  ctx.applyDateShift(it, '2026-08-15', '2026-08-22');

  assert.equal(ctx.priceAt(it, Date.parse('2026-07-10T00:00:00Z')), 250000);
  assert.equal(ctx.priceAt(it, Date.parse('2026-08-22T00:00:00Z')), 95000);
  assert.equal(ctx.priceAt(it, Date.parse('2026-09-10T00:00:00Z')), 250000);

  // Kasus legacy: promo dates menunjuk ke tanggal hasil geser pertama ('2026-08-15'), lalu digeser ke '2026-08-22'
  const itLegacy = {
    id: 51,
    name: 'Internet Legacy',
    price: 200000,
    n: 1,
    unit: 'bulan',
    start: '2026-01-10',
    end: '',
    cnt: 0,
    ch: [
      { from: '2026-08-10', to: '2026-08-15', price: null, n: null, unit: null, cut: false, mv: { '2026-08-10': '2026-08-15' } },
      { from: '2026-08-15', to: '2026-08-15', dates: ['2026-08-15'], price: 95000, n: null, unit: null, cut: false },
    ],
  };
  ctx.applyDateShift(itLegacy, '2026-08-15', '2026-08-22');
  assert.equal(ctx.priceAt(itLegacy, Date.parse('2026-08-22T00:00:00Z')), 95000);
});

test('Gate M1c: rkScenarioRules memperbolehkan temp_price untuk siklus harian dengan >= 2 jadwal aktif dalam 1 bulan', () => {
  const ctx = loadCore();
  ctx.ALL = ctx.norm({
    sv: 4,
    year: 2026,
    data: {
      2026: { year: 2026, saldo: 1000000, startMonth: 11, smManual: true, items: [], paid: {}, skip: {}, real: {}, adj: [], cards: [] },
    },
  });
  ctx.S = ctx.ALL.data[2026];

  const daily2 = { id: 1, name: 'Kopi 2 Hari', price: 20000, n: 2, unit: 'hari', start: '2026-12-01', end: '', cnt: 0, ch: [] };
  const monthly1 = { id: 2, name: 'Kos', price: 1000000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, ch: [] };

  assert.equal(ctx.rkScenarioRules(daily2, 2026).temp_price.allowed, true);
  assert.equal(ctx.rkScenarioRules(monthly1, 2026).temp_price.allowed, false);
});

// ============================================================================
// GATE M2 — Sinkronisasi Supabase & Isolasi Multi-Akun
// ============================================================================
test('Gate M2: pull sv:3 -> sv:4 tanpa konflik/drift, pull sv:4 mulus, pull sv:5 blokir, dan reset membersihkan cache', async () => {
  const rawSv3 = JSON.parse(fs.readFileSync(LEGACY_FIXTURE_PATH, 'utf8'));
  const expected = JSON.parse(fs.readFileSync(LEGACY_EXPECTED_PATH, 'utf8'));
  const session = { user: { id: 'user-a', email: 'a@example.com' } };

  // 1. pull() sv:3 -> auto migrasi ke sv:4, Rp 0 drift, pull ulang tidak memicu konflik/push
  const env3 = loadSyncEnv({
    session,
    remoteRow: { rev: 5000, data: clone(rawSv3) },
    initialStorage: {
      rk_brand_online_cache_v1: '{"netflix":"netflix.com"}',
      'rk-undo': '[{"t":1,"l":"lama","d":"{}"}]',
      'rencana-keuangan-v1': '{"stale":true}',
      'rencana-keuangan-v1:user-a': JSON.stringify(rawSv3),
    },
  });
  env3.ctx.sbUser = session.user;
  env3.ctx.ALL = env3.ctx.emptyAllState(2026);
  env3.ctx.S = env3.ctx.ALL.data[2026];
  await env3.ctx.pull();
  assert.equal(env3.ctx.ALL.sv, 4);
  assert.equal(env3.ctx.syncBlocked, false);
  assert.equal(env3.ctx.syncSchemaBlocked, false);
  assert.equal(env3.ctx.ALL.data[2026].cards[0].id, 'legacy-main');
  assert.equal(env3.ctx.calc().end, expected.byYear['2026'].saldoAkhirDesember);
  env3.pushedPayloads.length = 0;
  await env3.ctx.pull();
  assert.equal(env3.pushedPayloads.length, 0, 'pull kedua sv:3 tidak boleh memicu loop push');

  // 2. pull() sv:4 diterima mulus
  const sv4State = env3.ctx.emptyAllState(2026);
  sv4State.data[2026].cards = [{ id: 'c1', bankId: 'bca', alias: 'BCA', isCash: false, kind: 'debit', bal: 1200000 }];
  sv4State.kas.pr.utama.tx = [{ id: 'tx1', d: '2026-04-01', t: '-', amt: 50000, cat: 'Makanan', cardId: 'c1', brandOnlineDomain: 'grab.com' }];
  env3.setRemote({ rev: 6000, data: sv4State });
  await env3.ctx.pull();
  assert.equal(env3.ctx.syncSchemaBlocked, false);
  assert.equal(env3.ctx.ALL.data[2026].cards[0].id, 'c1');
  assert.equal(env3.ctx.ALL.kas.pr.utama.tx[0].brandOnlineDomain, 'grab.com');

  // 3. pull() sv:5 memblokir push
  const sv5State = clone(sv4State);
  sv5State.sv = 5;
  env3.setRemote({ rev: 7000, data: sv5State });
  await env3.ctx.pull();
  assert.equal(env3.ctx.syncSchemaBlocked, true);
  assert.equal(env3.ctx.syncBlocked, true);
  env3.pushedPayloads.length = 0;
  await env3.ctx.push();
  assert.equal(env3.pushedPayloads.length, 0);

  // 4. rkResetToEmptyState membersihkan seluruh cache sensitif lintas akun
  env3.store.rk_brand_online_cache_v1 = '{"pln":"pln.co.id"}';
  env3.store['rk-undo'] = '[{"t":2,"l":"x","d":"{}"}]';
  env3.store['rk-sync'] = '{"u":"user-a","rev":7000}';
  env3.store['rk-snap'] = '1';
  env3.store['rencana-keuangan-v1'] = '{"a":1}';
  env3.store['rencana-keuangan-v1:user-a'] = '{"b":2}';
  env3.ctx.rkResetToEmptyState('user-a');
  assert.equal(env3.store.rk_brand_online_cache_v1, undefined);
  assert.equal(env3.store['rk-undo'], undefined);
  assert.equal(env3.store['rk-sync'], undefined);
  assert.equal(env3.store['rk-snap'], undefined);
  assert.equal(env3.store['rencana-keuangan-v1'], undefined);
  assert.equal(env3.store['rencana-keuangan-v1:user-a'], undefined);
  assert.deepEqual(Array.from(env3.ctx.ALL.data[env3.ctx.ALL.year].cards), []);
});
