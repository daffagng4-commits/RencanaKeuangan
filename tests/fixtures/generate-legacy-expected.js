/**
 * Generator & verifier patokan eksak untuk fixture user lama (sv: 3).
 * Memakai engine produksi asli: js/core/*.js + helper murni dari js/ui/kas.js.
 *
 *   node tests/fixtures/generate-legacy-expected.js            tulis legacy-sv3-expected.json
 *   node tests/fixtures/generate-legacy-expected.js --verify   bandingkan (selisih wajib Rp 0)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { loadCore } = require('../helpers/core');

const ROOT = path.join(__dirname, '..', '..');
const FIXTURE_PATH = path.join(__dirname, 'legacy-sv3-user.json');
const EXPECTED_PATH = path.join(__dirname, 'legacy-sv3-expected.json');

function loadKasPureHelpers(ctx) {
  const kasSrc = fs.readFileSync(path.join(ROOT, 'js', 'ui', 'kas.js'), 'utf8');
  const extractFn = (name) => {
    const start = kasSrc.indexOf('function ' + name + '(');
    if (start < 0) throw new Error('Fungsi tidak ditemukan di js/ui/kas.js: ' + name);
    let depth = 0;
    let bodyStarted = false;
    for (let i = start; i < kasSrc.length; i++) {
      const ch = kasSrc[i];
      if (ch === '{') { depth++; bodyStarted = true; }
      else if (ch === '}') {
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
  ].map(extractFn).join('\n\n');
  vm.runInContext(snippet, ctx, { filename: 'kas-pure.js' });
}

function assertNoCardFields(raw) {
  const hasCards = (obj, trail) => {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
      obj.forEach((v, idx) => hasCards(v, trail + '[' + idx + ']'));
      return;
    }
    for (const k of Object.keys(obj)) {
      if (k === 'cards' || k === 'cardId') {
        throw new Error('Fixture sv:3 tidak boleh memiliki properti "' + k + '" di ' + trail + '.' + k);
      }
      hasCards(obj[k], trail + '.' + k);
    }
  };
  assert.strictEqual(raw.sv, 3, 'Fixture harus memiliki sv: 3');
  hasCards(raw, 'root');
}

function computeExpected() {
  const raw = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));
  assertNoCardFields(raw);

  const ctx = loadCore();
  loadKasPureHelpers(ctx);

  ctx.ALL = ctx.norm(JSON.parse(JSON.stringify(raw)));
  const linked = ctx.kasLinked();
  assert(linked, 'Profil kas tergabung harus ada');

  const years = Object.keys(ctx.ALL.data).sort();
  const byYear = {};
  let totalLinkedTx = 0;

  for (const yk of years) {
    ctx.ALL.year = +yk;
    ctx.S = ctx.ALL.data[yk];
    const c = ctx.calc();
    const rows = ctx.kasRows(linked);
    const sum = ctx.kasSum(rows);
    const realtimeBal = ctx.kasBase(linked) + sum.i - sum.o;
    const realKeys = Object.keys(ctx.S.real || {});
    totalLinkedTx += realKeys.length;

    byYear[yk] = {
      year: +yk,
      saldoAwal: ctx.S.saldo,
      startMonth: ctx.S.startMonth,
      itemCount: ctx.S.items.length,
      paidCount: Object.keys(ctx.S.paid || {}).filter((k) => ctx.S.paid[k]).length,
      skipCount: Object.keys(ctx.S.skip || {}).filter((k) => ctx.S.skip[k]).length,
      realCount: realKeys.length,
      totalTagihanTahunan: c.total,
      saldoAwalEfektif: c.open,
      saldoAkhirDesember: c.end,
      invest: c.invest,
      kasPemasukan: sum.i,
      kasPengeluaran: sum.o,
      kasTxCount: rows.length,
      kasRawTxCount: linked.tx.filter((x) => +x.d.slice(0, 4) === +yk).length,
      saldoKasRealtime: realtimeBal,
    };
  }

  // Kembalikan ke tahun awal fixture
  ctx.ALL.year = +raw.year;
  ctx.S = ctx.ALL.data[raw.year];

  const debtActive = ctx.debtData(linked)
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

  const totalSisaUtang = debtActive.reduce((s, d) => s + d.sisaU, 0);
  const totalSisaPiutang = debtActive.reduce((s, d) => s + d.sisaP, 0);

  const profileIds = Object.keys(ctx.ALL.kas.pr).sort();
  const tripProfiles = profileIds
    .filter((id) => !ctx.ALL.kas.pr[id].link)
    .map((id) => {
      const p = ctx.ALL.kas.pr[id];
      return {
        id: p.id,
        name: p.name,
        cur: p.cur,
        rate: p.rate,
        budget: p.budget,
        start: p.start,
        end: p.end,
        itCount: (p.it || []).length,
        bkCount: (p.bk || []).length,
        fxsCount: (p.fxs || []).length,
        acCount: (p.ac || []).length,
      };
    });

  return {
    schemaVersion: raw.sv,
    sourceFixture: 'tests/fixtures/legacy-sv3-user.json',
    years: years.map(Number),
    totalRawTxAllYears: linked.tx.length,
    totalLinkedRealKeys: totalLinkedTx,
    byYear,
    debtActive,
    totalSisaUtang,
    totalSisaPiutang,
    profiles: {
      profileCount: profileIds.length,
      linkedProfileId: linked.id,
      tripProfiles,
    },
  };
}

const actual = computeExpected();
if (process.argv.includes('--verify')) {
  assert(fs.existsSync(EXPECTED_PATH), 'File expected belum ada: ' + EXPECTED_PATH);
  const expected = JSON.parse(fs.readFileSync(EXPECTED_PATH, 'utf8'));
  assert.deepStrictEqual(actual, expected, 'Angka hasil kalkulasi berbeda dari legacy-sv3-expected.json!');
  console.log('OK: legacy-sv3-expected.json identik 100% (selisih Rp 0) untuk tahun ' + actual.years.join(', ') + '.');
} else {
  fs.writeFileSync(EXPECTED_PATH, JSON.stringify(actual, null, 2) + '\n', 'utf8');
  console.log('GENERATED: ' + path.relative(ROOT, EXPECTED_PATH));
  console.log(JSON.stringify(actual, null, 2));
}
