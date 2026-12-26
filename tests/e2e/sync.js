/**
 * Tes e2e v2 (jsdom): Sinkron Supabase tiruan (sv:4 push/pull, blokir syncSchemaBlocked
 * saat remote sv lebih tinggi, dan logout bersih menghapus seluruh cache lintas akun).
 * Jalankan: node tests/e2e/sync.js [path/ke/index.html]
 */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

function makeVC() {
  const vc = new VirtualConsole();
  vc.sendTo(console, { omitJSDOMErrors: true });
  vc.on('jsdomError', (e) => {
    if (/Could not parse CSS stylesheet/i.test(String((e && e.message) || e))) return;
    console.error(e);
  });
  return vc;
}

const ROOT = path.join(__dirname, '..', '..');
const HTML_PATH = process.argv[2] || path.join(ROOT, 'dist', 'index.html');
const html = fs.readFileSync(HTML_PATH, 'utf8');

let pass = 0;
const fail = [];
const ok = (c, m) => { if (c) pass++; else fail.push(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function boot(remote, local, syncRev, opts) {
  const srv = { row: remote ? { data: remote, rev: remote.rev } : null, upserts: 0, updates: 0 };
  let cb = null;
  const errs = [];
  const client = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: (f) => { cb = f; },
      signOut: () => { if (cb) cb('SIGNED_OUT', null); return Promise.resolve({}); },
    },
    from: (table) => ({
      select: () => ({
        eq: () => {
          const res = Promise.resolve({ data: [], error: null });
          return {
            then: res.then.bind(res),
            catch: res.catch.bind(res),
            maybeSingle: () => {
              if (table !== 'rk_state') return Promise.resolve({ data: null, error: null });
              return Promise.resolve({ data: srv.row ? { data: JSON.parse(JSON.stringify(srv.row.data)), rev: srv.row.rev } : null, error: null });
            },
          };
        },
      }),
      upsert: (r) => {
        if (table === 'rk_state') {
          srv.upserts++;
          srv.row = { data: JSON.parse(JSON.stringify(r.data)), rev: r.rev };
        }
        return { select: () => Promise.resolve({ data: [{ rev: r.rev }], error: null }) };
      },
      update: (r) => ({
        eq: () => ({
          eq: () => ({
            select: () => {
              if (table === 'rk_state') {
                srv.updates++;
                srv.row = { data: JSON.parse(JSON.stringify(r.data)), rev: r.rev };
              }
              return Promise.resolve({ data: [{ rev: r.rev }], error: null });
            },
          }),
        }),
      }),
    }),
  };

  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://t.test/',
    pretendToBeVisual: true,
    virtualConsole: makeVC(),
    beforeParse(w) {
      w.__today = '2026-12-19';
      w.addEventListener('error', (e) => errs.push(e.message));
      w.Element.prototype.scrollIntoView = () => {};
      if (local) w.localStorage.setItem('rencana-keuangan-v1', JSON.stringify(local));
      if (syncRev != null) w.localStorage.setItem('rk-sync', JSON.stringify({ u: (opts && opts.uid) || 'u1', rev: syncRev }));
      w.localStorage.setItem('rk_brand_online_cache_v1', JSON.stringify({ contoh: 'contoh.id' }));
      w.localStorage.setItem('rk-undo', JSON.stringify([{ l: 'uji', d: '{}' }]));
      w.supabase = { createClient: () => client };
    },
  });

  const w = dom.window;
  return {
    w,
    srv,
    errs,
    $: (id) => w.document.getElementById(id),
    login: (uid, email) => cb('SIGNED_IN', { user: { id: uid || 'u1', email: email || 'u1@test.id' } }),
  };
}

function makeAll(sv, rev, saldo, cardAlias, txNote) {
  const tx = txNote ? [{ id: 'tx_' + rev, d: '2026-12-10', t: '-', amt: 25000, cat: 'Makanan', note: txNote, cardId: 'c1' }] : [];
  return {
    sv,
    rev,
    year: 2026,
    data: {
      2026: {
        year: 2026,
        saldo,
        startMonth: 11,
        smManual: true,
        items: [],
        paid: {},
        skip: {},
        real: {},
        adj: [],
        cards: cardAlias ? [{ id: 'c1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: cardAlias, last4: '1111', bal: saldo, active: true }] : [],
      },
    },
    kas: { active: 'p_main', pr: { p_main: { name: 'Utama', link: true, dt: {}, it: [], ck: [], bk: [], lk: [], tx } } },
  };
}

(async () => {
  // a. Akun baru tanpa data cloud -> dorong state kosong sv:4
  let t = boot(null, null, null);
  try {
    await sleep(40);
    t.login('u1', 'baru@test.id');
    await sleep(120);
    ok(t.srv.upserts >= 1 && t.srv.row && t.srv.row.data.sv === 4, 'akun baru mendorong state sv:4 bersih ke cloud');
    ok(t.w.S.items.length === 0 && (t.w.S.cards || []).length === 0, 'akun baru mulai kosong tanpa bocoran seed lokal');
  } finally { t.w.close(); }

  // b. Cloud lebih baru -> memuat cards + tx secara diam-diam
  const rem = makeAll(4, 9500, 1234000, 'BCA Cloud', 'Kopi Cloud');
  t = boot(rem, makeAll(4, 9000, 500000, 'BCA Lama', ''), 9000);
  try {
    await sleep(40);
    t.login('u1', 'u1@test.id');
    await sleep(120);
    ok(t.w.S.saldo === 1234000, `cloud lebih baru dimuat otomatis (saldo ${t.w.S.saldo})`);
    ok(t.w.S.cards.length === 1 && t.w.S.cards[0].alias === 'BCA Cloud', 'cards cloud ikut termuat');
    ok(t.w.kasLinked().tx.some((x) => x.note === 'Kopi Cloud'), 'transaksi cloud ikut termuat');

    // c. Perubahan lokal -> push sv:4 + cards ke cloud
    t.w.S.cards.push(t.w.rkHydrateCard({ id: 'c2', bankId: 'tunai', alias: 'Dompet Tunai', bal: 100000, active: true }, 1));
    t.w.rkSyncYearSaldoFromCards(2026);
    t.w.save();
    await sleep(450);
    ok(t.srv.updates >= 1 && t.srv.row.data.sv === 4, 'perubahan lokal mendorong sv:4 ke cloud');
    ok(t.srv.row.data.data[2026].cards.length === 2, 'kartu baru ikut tersinkron ke cloud');
  } finally { t.w.close(); }

  // d. Remote sv:99 lebih tinggi -> syncSchemaBlocked=true, banner #sbs tampil, push diblokir
  t = boot(makeAll(99, 99999, 777000, 'Future Card', ''), makeAll(4, 9000, 500000, 'Local Card', ''), 9000);
  try {
    await sleep(40);
    t.login('u1', 'u1@test.id');
    await sleep(120);
    const blocked = t.w.eval('typeof syncSchemaBlocked !== "undefined" && syncSchemaBlocked === true');
    ok(blocked, 'remote sv:99 mengaktifkan syncSchemaBlocked');
    const sbsTxt = (t.$('sbs') && t.$('sbs').textContent) || '';
    ok(/lebih baru|Perbarui aplikasi/i.test(sbsTxt), `banner #sbs memperingatkan skema lebih baru (${sbsTxt.slice(0, 60)})`);
    const uBefore = t.srv.upserts + t.srv.updates;
    t.w.S.saldo = 1;
    t.w.save();
    await sleep(450);
    ok((t.srv.upserts + t.srv.updates) === uBefore && t.srv.row.data.sv === 99, 'push() diblokir total saat syncSchemaBlocked=true');
  } finally { t.w.close(); }

  // e. Logout bersih menghapus seluruh cache lintas akun
  t = boot(makeAll(4, 9500, 888000, 'Akun Satu', 'Tx Satu'), null, null);
  try {
    await sleep(40);
    t.login('u1', 'satu@test.id');
    await sleep(120);
    t.w.localStorage.setItem('rk_brand_online_cache_v1', JSON.stringify({ netflix: 'netflix.com' }));
    t.w.localStorage.setItem('rk-undo', JSON.stringify([{ l: 'rah', d: '{}' }]));
    await t.w.rkSignOut();
    await sleep(80);
    ok((t.w.S.cards || []).length === 0 && t.w.S.items.length === 0 && t.w.kasLinked().tx.length === 0, 'rkSignOut mengosongkan cards, items, & tx');
    ok(t.w.localStorage.getItem('rencana-keuangan-v1') === null, 'rkSignOut menghapus rencana-keuangan-v1');
    ok(t.w.localStorage.getItem('rk-sync') === null, 'rkSignOut menghapus rk-sync');
    ok(t.w.localStorage.getItem('rk-undo') === null, 'rkSignOut menghapus rk-undo');
    ok(t.w.localStorage.getItem('rk_brand_online_cache_v1') === null, 'rkSignOut menghapus rk_brand_online_cache_v1');
    t.srv.row = null;
    t.login('u2', 'dua@test.id');
    await sleep(120);
    ok((t.w.S.cards || []).length === 0 && t.w.kasLinked().tx.length === 0, 'akun kedua mulai bersih tanpa bocoran akun pertama');
    ok(t.errs.length === 0, 'tanpa error runtime: ' + t.errs.join(' | '));
  } finally { t.w.close(); }

  console.log('SINKRON-V2 LULUS', pass, '| GAGAL', fail.length);
  fail.forEach((f) => console.log(' x', f));
  process.exitCode = fail.length ? 1 : 0;
})();
