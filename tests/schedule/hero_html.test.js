// Kartu "Kondisi kas": satu section tertutup rapi, memuat saldo besar, grafik, dan 4 tile.
const assert = require('assert');
const { boot } = require('./ui.js');
(async () => {
  const t = boot();
  await t.ready();
  const { $ } = t;
  try {
    const root = $('tab-rincian');
    assert(root, '#tab-rincian ada');
    const hero = root.querySelector('.p7-hero-card');
    assert(hero, 'kartu pertama (hero) ada');
    assert(hero.querySelector('.p7-hero-top') && hero.querySelector('.p7-hero-mid'), 'hero memuat .p7-hero-top dan .p7-hero-mid');
    assert(hero.querySelector('#rincian-saldo-now.hero-amount'), 'kartu memuat saldo utama #rincian-saldo-now');
    assert(hero.querySelector('#svg-cashflow'), 'grafik arus saldo #svg-cashflow di dalam kartu kondisi kas');
    assert(hero.querySelector('.p7-hero-kpis') && hero.querySelectorAll('.p7-hero-kpis .metric-tile').length === 2, 'kartu memuat 2 metric-tile utama di .p7-hero-kpis');
    assert(hero.querySelector('#metric-end-bal') && hero.querySelector('#metric-daily-val') && root.querySelector('#metric-avg-bill') && root.querySelector('#metric-total-year'), '4 metrik utama terpasang di #tab-rincian');
    assert.strictEqual(hero.querySelector('#upcoming-bills-list, #svg-bar-compare, #card-where-money, #monthly-flow-tbody, #recent-tx-groups'), null, 'kartu lain tidak masuk ke dalam kartu hero');
    console.log('OK hero_html');
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
