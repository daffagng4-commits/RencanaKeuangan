// renderShell harus benar-benar tampil di DOM: shell (judul+ringkasan), header/nav, dan grid
// Rincian berisi kartu yang benar — bukan sekadar lolos build.
const assert = require('assert');
const { boot } = require('./ui.js');
(async () => {
  const t = boot();
  await t.ready();
  const { w, $ } = t;
  const doc = w.document;
  try {
    // 1. Shell: sapaan + ringkasan (tanggal · status kas · tagihan) terisi.
    const head = $('rk-head');
    assert(head, '#rk-head ada di DOM');
    const h1 = head.querySelector('h1.rk-h1');
    assert(h1 && /^Selamat (pagi|siang|sore|malam), XXX$/.test(h1.textContent.trim()), '#rk-head memuat sapaan default XXX saat belum login: ' + (h1 && h1.textContent));
    assert.strictEqual($('sb-name').textContent.trim(), 'Halo, XXX', '#sb-name menampilkan Halo, XXX saat belum login');
    assert.strictEqual($('sb-ini').textContent.trim(), '', 'lingkaran avatar kosong (tanpa huruf) saat belum login');
    assert($('acct').querySelector('.av-circle').classList.contains('anon'), 'lingkaran avatar abu-abu (.anon) saat belum login');
    w.acctUI({ email: 'davinagng@gmail.com', user_metadata: { full_name: 'Davina Pratama' } });
    assert.strictEqual($('sb-ini').textContent.trim(), 'D', 'lingkaran avatar menampilkan D saat login Google Davina Pratama');
    assert.strictEqual($('sb-name').textContent.trim(), 'Halo, Davina', '#sb-name menampilkan nama depan Halo, Davina');
    assert(/^Selamat (pagi|siang|sore|malam), Davina$/.test(head.querySelector('h1.rk-h1').textContent.trim()), 'hero menampilkan Selamat ..., Davina');
    assert(!$('acct').querySelector('.av-circle').classList.contains('anon'), 'class .anon dihapus saat sudah login');
    w.acctUI(null);
    const sum = head.querySelector('p.rk-sum');
    assert(sum && sum.textContent.trim().length > 5, 'ringkasan terisi teks');
    const isCurYrInit = typeof w.rkTodayYear === 'function' ? (+w.S.year === w.rkTodayYear()) : (+w.S.year === new Date().getFullYear());
    assert(sum.querySelector(isCurYrInit ? '.rk-date' : '.rk-year-ctx'), 'ringkasan diawali tanggal pada tahun berjalan atau konteks tahun pada tahun non-berjalan');
    if (!isCurYrInit) {
      w.__today = String(w.S.year) + '-12-15';
      w.renderAll();
      assert(head.querySelector('p.rk-sum .rk-date'), 'ringkasan diawali tanggal saat tahun aktif = tahun berjalan (cleanDesktopHead)');
      delete w.__today;
      w.renderAll();
    }

    // 2. Pembungkus layout + sidebar + main-shell.
    const app = doc.querySelector('#browser-shell.app-shell.app');
    assert(app, '#browser-shell.app-shell.app (pembungkus grid) ada');
    const aside = app.querySelector(':scope > aside.sidebar');
    assert(aside, '<aside class="sidebar"> adalah anak langsung .app');
    const nav = aside.querySelector('#rk-nav[role="tablist"]');
    assert(nav, '#rk-nav[role=tablist] ada di dalam aside.sidebar');
    assert(aside.querySelector('#sb-toggle'), '#sb-toggle ada di sidebar');
    assert(aside.querySelector('#sb-name'), '#sb-name (nama sidebar) terisi');
    const mainShell = app.querySelector(':scope > .main-shell');
    assert(mainShell, '.main-shell (kolom utama) adalah anak langsung .app');
    assert(mainShell.querySelector('header.topbar'), 'header.topbar ada di dalam .main-shell');

    // 3. Isi Tab Rincian Bento P7/P8: hero saldo+grafik arus kas, tagihan mendatang, Verdelo, where card, transaksi terakhir.
    const root = $('tab-rincian');
    assert(root && !root.hidden, '#tab-rincian ada dan aktif');
    const needSel = {
      '#rincian-saldo-now': '.hero-amount',
      '#svg-cashflow': 'path',
      '#upcoming-bills-list': '.upcoming-item, .p5-up-row, div',
      '#p4-mio-plot': '.p4-mio-col, div',
      '#p8-where-view': '.p8-seg-bar, div',
      '#recent-tx-groups': 'div',
    };
    for (const [id, inner] of Object.entries(needSel)) {
      const el = root.querySelector(id);
      assert(el, id + ' terpasang');
      assert(el.querySelector(inner) || el.textContent.trim().length > 0, id + ' terisi konten nyata');
    }

    // 4. Kartu "Ke mana uang pergi" P8 terpasang di #tab-rincian
    const where = $('card-where-money');
    assert(where, '#card-where-money terpasang');
    assert(where.querySelector('#p8-where-view'), 'memuat #p8-where-view');

    console.log('OK render_shell_dom');
    process.exit(0);
  } catch (e) {
    console.error(e.message || e);
    process.exit(1);
  }
})();
