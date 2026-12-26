/**
 * APK v2 Home Module (Fase 4):
 * - Sagewell Hero (.wallet-hero.m-hero-sage) + Sheet Kartu Debit Terhubung (#m-sheet-cards)
 * - 2 KPI ringkas (Saldo akhir (inc tagihan) & Jatah harian)
 * - Tagihan Terdekat (maks 5, rkBrandIconHtml, rkBillDueStatus 3-tingkat, Semua ›)
 * - Transaksi Terakhir (maks 5, kolaps pasangan transfer, rkBrandIconHtml)
 * - Bottom Sheet Detail Tagihan (#m-fs-bill) & Detail Transaksi (#m-fs-tx)
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var SHIELD_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>';
  var ARROW_IN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/></svg>';
  var ARROW_OUT_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>';
  var BACK_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  var CHEV_R_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  var CAL_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
  var CLK_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
  var WLT_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20"/></svg>';
  var TAG_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>';
  var BILL_MORE_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.75"/><circle cx="12" cy="12" r="1.75"/><circle cx="12" cy="18.5" r="1.75"/></svg>';
  var BILL_CLOSE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var BILL_PAID_CHECK_SVG = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var BILL_EDIT_ROW_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var BILL_TRASH_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
  var TX_CAT_CHK_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var BILL_CONFETTI_SVG =
    '<svg class="m-fsb-confetti" viewBox="0 0 360 220" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMin slice">' +
      '<circle cx="46" cy="44" r="4" fill="#3B82F6" fill-opacity="0.34"/>' +
      '<circle cx="88" cy="24" r="2.5" fill="#60A5FA" fill-opacity="0.50"/>' +
      '<rect x="28" y="88" width="9" height="4" rx="2" transform="rotate(-24 28 88)" fill="#0F52BA" fill-opacity="0.28"/>' +
      '<rect x="112" y="64" width="6" height="6" rx="1.5" transform="rotate(28 112 64)" fill="#10B981" fill-opacity="0.34"/>' +
      '<circle cx="268" cy="28" r="3.5" fill="#F59E0B" fill-opacity="0.40"/>' +
      '<rect x="304" y="52" width="10" height="4" rx="2" transform="rotate(22 304 52)" fill="#3B82F6" fill-opacity="0.34"/>' +
      '<rect x="242" y="72" width="6" height="6" rx="1.5" transform="rotate(45 242 72)" fill="#60A5FA" fill-opacity="0.42"/>' +
      '<circle cx="326" cy="100" r="3" fill="#10B981" fill-opacity="0.34"/>' +
      '<path d="M62 118l4-4 4 4-4 4Z" fill="#60A5FA" fill-opacity="0.40"/>' +
      '<path d="M294 114l4-4 4 4-4 4Z" fill="#0F52BA" fill-opacity="0.26"/>' +
    '</svg>';
  var TRF_ICO_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h14"/><path d="m15 5 4 4-4 4"/><path d="M19 15H5"/><path d="m9 11-4 4 4 4"/></svg>';
  var MON_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  var billCtx = null;
  var txCtx = null;
  var lastHomeTxs = {};
  var lastHomeBills = {};

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return !!(document.body && document.body.getAttribute('data-shell') === 'mobile-app');
  }

  function escH(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtRpH(n) {
    if (typeof rp === 'function') return rp(n);
    var v = Math.round(+n || 0);
    return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
  }

  function fmtShortDayMon(iso) {
    var p = String(iso || '').split('-');
    if (p.length < 3) return iso || '-';
    return parseInt(p[2], 10) + ' ' + (MON_ID[parseInt(p[1], 10) - 1] || '');
  }

  function fmtShortAmt(n) {
    return typeof mobFmtShort === 'function' ? mobFmtShort(n) : fmtRpH(n);
  }

  function yearCards(y) {
    var yr = +(y != null ? y : (typeof S !== 'undefined' && S ? S.year : 2026));
    if (typeof rkGetYearCards === 'function') return rkGetYearCards(yr);
    return (typeof S !== 'undefined' && Array.isArray(S.cards)) ? S.cards : [];
  }

  function curCardBal(c, y, P) {
    if (!c) return 0;
    if (typeof cardCurrentBal === 'function') return cardCurrentBal(c, y, P);
    return Math.round(+c.bal || 0);
  }

  function cardThumb(c, cls) {
    if (typeof window.rkApkCardThumbHtml === 'function') return window.rkApkCardThumbHtml(c, 'div', cls || 'm-sc-thumb', false);
    var bg = (c && c.bg) || 'linear-gradient(135deg,#0F52BA,#1E293B)';
    var label = (c && (c.mark || c.bank)) || 'DB';
    return '<div class="' + (cls || 'm-sc-thumb') + '" style="background:' + escH(bg) + ';color:#fff;display:grid;place-items:center;font-size:10px;font-weight:800">' + escH(String(label).slice(0, 4)) + '</div>';
  }

  function softCat(cat, size) {
    if (typeof window.apkSoftCatLogo === 'function') return window.apkSoftCatLogo(cat, size || 34);
    if (typeof mobCatLogo === 'function') return mobCatLogo(cat, size || 34);
    return '';
  }

  function brandIcon(obj, size) {
    if (typeof window.rkBrandIconHtml === 'function') return window.rkBrandIconHtml(obj, size || 34);
    return softCat(obj && obj.cat, size || 34);
  }

  function cleanName(obj) {
    if (typeof window.rkCleanBrandDisplayName === 'function') return window.rkCleanBrandDisplayName(obj);
    return (obj && (obj.name || obj.note)) || '';
  }

  function resolveTransfer(tx, y) {
    if (typeof rkResolveTransferInfo === 'function') return rkResolveTransferInfo(tx, y);
    return { isTrf: false, isFee: false };
  }

  function calcYearlyTotals(y) {
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (typeof rkUnifiedYearTotals === 'function') return rkUnifiedYearTotals(y, P);
    var inc = 0, out = 0;
    var yStr = String(y);
    if (P && Array.isArray(P.tx)) {
      P.tx.forEach(function (tx) {
        if (!tx || String(tx.d || '').slice(0, 4) !== yStr) return;
        if (tx.cat === 'Penyesuaian saldo') return;
        var trf = resolveTransfer(tx, y);
        if (trf.isTrf) return;
        var amt = Math.max(0, Math.round(+tx.amt || 0));
        if (tx.t === '+') inc += amt;
        else if (tx.t === '-') out += amt;
      });
    }
    return { inc: inc, out: out };
  }

  function collapseTransfers(rows, y) {
    var seenGids = {};
    return (Array.isArray(rows) ? rows : []).filter(function (tx) {
      if (!tx) return false;
      var info = resolveTransfer(tx, y);
      if (info.isFee) return false;
      if (info.isTrf) {
        if (info.role === 'in') return false;
        if (info.groupId) {
          if (seenGids[info.groupId]) return false;
          seenGids[info.groupId] = true;
        }
        return true;
      }
      return true;
    });
  }

  /* ---------------- 1. Sagewell Hero + Sheet Kartu Terhubung ---------------- */
  function paintApkCardsSheet() {
    var sheet = document.querySelector('#mobile-app-shell .mob-shell #m-sheet-cards');
    if (!sheet) return;
    var listEl = sheet.querySelector('#m-sc-list');
    var subEl = sheet.querySelector('#m-sc-total-sub');
    var yr = (typeof S !== 'undefined' && S.year) ? +S.year : 2026;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(yr);
    var cardsTot = cards.reduce(function (s, c) {
      return c.active === false ? s : (s + curCardBal(c, yr, P));
    }, 0);
    var tot = (P && typeof kasBal === 'function') ? kasBal(P).bal : cardsTot;
    var diffNote = (cards.length && tot !== cardsTot) ? ' (sinkron saldo realtime)' : '';
    if (subEl) subEl.textContent = cards.length + ' kartu · Total ' + fmtRpH(tot) + diffNote;
    if (listEl) {
      listEl.innerHTML = cards.length
        ? cards.map(function (c) {
            var st = c.active === false ? 'Nonaktif' : 'Aktif';
            var sub = typeof fmtCardSubline === 'function' ? fmtCardSubline(c) : (c.bank || 'Kartu Debit');
            return '<div class="m-sc-row">' +
              cardThumb(c, 'm-sc-thumb') +
              '<div class="m-sc-meta">' +
                '<div class="m-sc-name">' + escH(c.alias || c.bank || 'Kartu Debit') + '</div>' +
                '<div class="m-sc-sub">' + escH(sub) + ' · ' + st + '</div>' +
              '</div>' +
              '<div class="m-sc-bal pv">' + escH(fmtRpH(curCardBal(c, yr, P))) + '</div>' +
            '</div>';
          }).join('')
        : '<div style="text-align:center;padding:18px 8px;font-size:0.82rem;color:var(--text-muted)">Belum ada kartu debit tersimpan.</div>' +
          '<button type="button" class="btn btn-primary" id="m-sc-add" style="min-height:48px;justify-content:center">Tambah Kartu</button>';
    }
  }
  window.paintApkCardsSheet = paintApkCardsSheet;

  function openApkCardsSheet() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return;
    var sheet = ms.querySelector('#m-sheet-cards');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'modal-backdrop';
      sheet.id = 'm-sheet-cards';
      sheet.innerHTML =
        '<div class="modal-sheet">' +
          '<div class="ms-handle"></div>' +
          '<div class="ms-head">' +
            '<div><strong style="font-size:0.94rem">Kartu Debit Terhubung</strong>' +
            '<div style="font-size:0.72rem;color:var(--text-muted)" id="m-sc-total-sub">Total saldo semua kartu</div></div>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="m-sc-close">Tutup</button>' +
          '</div>' +
          '<div class="ms-body" id="m-sc-list" style="gap:9px"></div>' +
        '</div>';
      ms.appendChild(sheet);
      sheet.addEventListener('click', function (ev) {
        if (ev.target === sheet || ev.target.closest('#m-sc-close')) sheet.classList.remove('open');
        else if (ev.target.closest('#m-sc-add')) {
          sheet.classList.remove('open');
          if (typeof window.openMobPeriodeSheet === 'function') window.openMobPeriodeSheet();
        }
      });
    }
    paintApkCardsSheet();
    sheet.classList.add('open');
  }

  function syncApkHeroAndKpis() {
    if (!isMobShell()) return;
    var hero = document.querySelector('#mobile-app-shell .wallet-hero.m-hero-sage');
    if (!hero) return;
    var y = (typeof S !== 'undefined' && S.year) ? +S.year : 2026;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(y);
    var curHeroBal = (P && typeof kasBal === 'function')
      ? kasBal(P).bal
      : (cards.length
        ? cards.reduce(function (s, c) { return c.active === false ? s : (s + curCardBal(c, y, P)); }, 0)
        : (typeof S !== 'undefined' ? (+S.saldo || 0) : 0));
    var saldoEl = hero.querySelector('#m-rincian-saldo');
    if (saldoEl) {
      saldoEl.style.removeProperty('color');
      saldoEl.classList.toggle('is-neg', curHeroBal < 0);
      saldoEl.textContent = fmtRpH(curHeroBal);
    }
    var totals = calcYearlyTotals(y);
    var incEl = hero.querySelector('#m-hs-inc-yr');
    var outEl = hero.querySelector('#m-hs-out-yr');
    if (incEl) incEl.textContent = fmtRpH(totals.inc);
    if (outEl) outEl.textContent = fmtRpH(totals.out);

    var endLbl = document.querySelector('#mobile-app-shell #m-metric-end-lbl');
    var endSub = document.querySelector('#mobile-app-shell #m-metric-end-sub');
    var jatLbl = document.querySelector('#mobile-app-shell #m-metric-jatah-lbl');
    var jatSub = document.querySelector('#mobile-app-shell #m-metric-jatah-sub');
    var endYearTxt = 'Akhir Des ' + y;
    if (endLbl) endLbl.textContent = 'Saldo akhir (inc tagihan)';
    if (endSub) endSub.textContent = endYearTxt;
    if (jatLbl) jatLbl.textContent = 'Jatah harian';
    if (jatSub) jatSub.textContent = endYearTxt;
  }

  function upgradeApkHero() {
    if (!isMobShell()) return;
    var hero = document.querySelector('#mobile-app-shell .wallet-hero');
    if (!hero) return;
    if (!hero.classList.contains('m-hero-sage')) {
      var curBal = (hero.querySelector('#m-rincian-saldo') || {}).textContent || 'Rp 0';
      var curYr = (hero.querySelector('#m-hero-lbl') || {}).textContent || '2026';
      hero.classList.add('m-hero-sage');
      hero.setAttribute('role', 'button');
      hero.setAttribute('tabindex', '0');
      hero.innerHTML =
        '<div class="rk-sync-hint"><span class="rk-sync-hint-dot" aria-hidden="true"></span>Menyinkronkan data cloud…</div>' +
        '<div class="m-hs-top">' +
          '<div class="m-hs-title-wrap">' +
            '<span class="m-hs-badge-ico" aria-hidden="true">' + SHIELD_SVG + '</span>' +
            '<span class="m-hs-title">Total Saldo Semua Kartu</span>' +
            '<span id="m-hero-lbl" hidden>' + escH(curYr) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="rk-skel-wrap"><div class="wallet-bal m-hs-bal pv" id="m-rincian-saldo">' + escH(curBal) + '</div></div>' +
        '<div class="m-hs-div-h" aria-hidden="true"></div>' +
        '<div class="m-hs-io">' +
          '<div class="m-hs-col">' +
            '<span class="m-hs-io-ico in" aria-hidden="true">' + ARROW_IN_SVG + '</span>' +
            '<div class="m-hs-io-meta">' +
              '<div class="m-hs-io-lbl">Total Pemasukan</div>' +
              '<div class="rk-skel-wrap"><div class="m-hs-io-val pv" id="m-hs-inc-yr">Rp 0</div></div>' +
              '<span id="m-hero-inc" hidden></span><span id="m-hero-inc-sub" hidden></span>' +
            '</div>' +
          '</div>' +
          '<div class="m-hs-div-v" aria-hidden="true"></div>' +
          '<div class="m-hs-col">' +
            '<span class="m-hs-io-ico out" aria-hidden="true">' + ARROW_OUT_SVG + '</span>' +
            '<div class="m-hs-io-meta">' +
              '<div class="m-hs-io-lbl">Total Pengeluaran</div>' +
              '<div class="rk-skel-wrap"><div class="m-hs-io-val pv" id="m-hs-out-yr">Rp 0</div></div>' +
              '<span id="m-hero-out" hidden></span><span id="m-hero-out-sub" hidden></span>' +
            '</div>' +
          '</div>' +
        '</div>';
      hero.addEventListener('click', openApkCardsSheet);
      hero.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openApkCardsSheet(); }
      });
    }
    syncApkHeroAndKpis();
  }

  /* ---------------- 2. Tagihan Terdekat & Transaksi Terakhir ---------------- */
  function renderApkUpcomingHome() {
    if (!isMobShell()) return;
    var box = document.querySelector('#mobile-app-shell #m-upcoming-bills');
    if (!box) return;
    var card = box.closest('.card');
    var allBtn = card ? card.querySelector('.card-hd [data-mnav="jadwal"]') : null;
    if (allBtn) allBtn.textContent = 'Semua \u203A';

    var list = [];
    try {
      if (typeof reminders === 'function') {
        var r = reminders(90);
        list = (r.late || []).concat(r.soon || []).slice(0, 5);
      }
    } catch (_) {}

    if (!list.length) {
      var emptyMsg = (typeof S !== 'undefined' && Array.isArray(S.items) && !S.items.length)
        ? 'Belum ada tagihan.'
        : 'Semua tagihan terdekat lunas ✓';
      box.innerHTML = '<div style="font-size:0.8rem;color:var(--text-muted);text-align:center;padding:12px 4px">' + emptyMsg + '</div>';
      return;
    }

    var td = typeof todayISO === 'function' ? todayISO() : '';
    lastHomeBills = {};
    box.innerHTML = list.map(function (x) {
      var iso = typeof isoD === 'function' ? isoD(x.t) : '';
      var key = String(x.it.id) + '|' + iso;
      var st = typeof rkBillDueStatus === 'function'
        ? rkBillDueStatus(iso, td)
        : { diff: 99, apkDateCls: '' };
      lastHomeBills[key] = { id: x.it.id, iso: iso, name: x.it.name, cat: x.it.cat || 'Tagihan rutin', price: x.price, rawItem: x.it };
      return '<button type="button" class="m-cc-bill-row" data-mcc-bill="' + escH(key) + '">' +
        '<span class="m-cc-bill-ico">' + brandIcon(x.it, 34) + '</span>' +
        '<span class="m-cc-bill-name">' + escH(cleanName(x.it) || x.it.name) + '</span>' +
        '<span class="m-cc-bill-right">' +
          '<span class="m-cc-bill-date' + (st.apkDateCls ? (' ' + st.apkDateCls) : '') + '">' + escH(fmtShortDayMon(iso)) + '</span>' +
          '<span class="m-cc-bill-amt pv">' + escH(fmtShortAmt(x.price)) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
  }

  function renderApkRecentHome(P) {
    if (!isMobShell()) return;
    var box = document.querySelector('#mobile-app-shell #m-recent-tx');
    if (!box) return;
    var card = box.closest('.card');
    var hd = card ? card.querySelector('.card-hd') : null;
    if (hd && !hd.querySelector('.m-cc-all-link')) {
      var lnk = document.createElement('button');
      lnk.type = 'button';
      lnk.className = 'm-cc-all-link';
      lnk.id = 'm-home-tx-all';
      lnk.textContent = 'Semua \u203A';
      lnk.addEventListener('click', function () {
        if (window.rkApkKas && typeof window.rkApkKas.openAllHistory === 'function') window.rkApkKas.openAllHistory();
        else if (typeof switchMobileTab === 'function') switchMobileTab('kas');
      });
      hd.appendChild(lnk);
    }

    var prof = P || (typeof kasLinked === 'function' ? kasLinked() : null);
    var yr = (typeof S !== 'undefined' && S.year) ? +S.year : 2026;
    if (!prof || !Array.isArray(prof.tx)) {
      box.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:12px 4px">Belum ada transaksi kas.</div>';
      return;
    }
    var raw = prof.tx.filter(function (x) { return x && x.cat !== 'Penyesuaian saldo'; })
      .slice().sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : 0); });
    var rows = collapseTransfers(raw, yr).slice(0, 5);
    if (!rows.length) {
      box.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:12px 4px">Belum ada transaksi kas.</div>';
      return;
    }

    lastHomeTxs = {};
    box.innerHTML = rows.map(function (x, idx) {
      var txKey = String(x.id || ('rtx-' + idx + '-' + x.d));
      lastHomeTxs[txKey] = x;
      var info = resolveTransfer(x, yr);
      if (info.isTrf) {
        var feeTxt = info.adminFee > 0 ? (' · +Admin ' + fmtShortAmt(info.adminFee)) : '';
        return '<button type="button" class="m-cc-bill-row" data-mcc-tx="' + escH(txKey) + '">' +
          '<span class="m-cc-bill-ico">' + softCat('Pindah Saldo', 34) + '</span>' +
          '<span class="m-cc-tx-copy">' +
            '<span class="m-cc-bill-name">' + escH(info.fromName + ' → ' + info.toName) + '</span>' +
            '<span class="m-cc-tx-meta">Pindah Saldo' + escH(feeTxt) + '</span>' +
          '</span>' +
          '<span class="m-cc-bill-right">' +
            '<span class="m-cc-bill-date">' + escH(fmtShortDayMon(x.d)) + '</span>' +
            '<span class="m-cc-bill-amt is-transfer pv">' + escH(fmtShortAmt(x.amt)) + '</span>' +
          '</span>' +
        '</button>';
      }
      var catKey = typeof brDebtLogoKey === 'function' ? brDebtLogoKey(x) : (x.cat || 'Lainnya');
      var isIn = x.t === '+';
      var dispNm = !x.debt ? (cleanName(x) || x.note || x.cat || 'Transaksi') : (x.note || x.cat || 'Transaksi');
      var ico = !x.debt ? brandIcon(x, 34) : softCat(catKey, 34);
      var meta = escH(x.cat || (isIn ? 'Pemasukan' : 'Pengeluaran'));
      return '<button type="button" class="m-cc-bill-row" data-mcc-tx="' + escH(txKey) + '">' +
        '<span class="m-cc-bill-ico">' + ico + '</span>' +
        '<span class="m-cc-tx-copy">' +
          '<span class="m-cc-bill-name">' + escH(dispNm) + '</span>' +
          '<span class="m-cc-tx-meta">' + meta + '</span>' +
        '</span>' +
        '<span class="m-cc-bill-right">' +
          '<span class="m-cc-bill-date">' + escH(fmtShortDayMon(x.d)) + '</span>' +
          '<span class="m-cc-bill-amt pv' + (isIn ? ' is-in' : '') + '">' + escH((isIn ? '+' : '-') + fmtShortAmt(x.amt)) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
  }

  /* ---------------- 3. Bottom Sheet Detail Tagihan (#m-fs-bill) — 1:1 Proto TAHAP 6 ---------------- */
  function attachSheetSwipeDown(sheet, closeFn) {
    if (!sheet || sheet.__rkSwipeCloseBound) return;
    sheet.__rkSwipeCloseBound = true;
    var startY = 0, curDy = 0, dragging = false;
    sheet.addEventListener('touchstart', function (ev) {
      var target = ev.target;
      var body = sheet.querySelector('.m-fsb-body');
      var inHead = target && target.closest ? !!target.closest('.ms-head, .m-fsb-unpaid-top, .m-fsb-paid-top, .ms-handle') : false;
      if (!inHead && body && body.scrollTop > 2) return;
      if (!ev.touches || !ev.touches[0]) return;
      dragging = true;
      startY = ev.touches[0].clientY;
      curDy = 0;
    }, { passive: true });
    sheet.addEventListener('touchmove', function (ev) {
      if (!dragging || !ev.touches || !ev.touches[0]) return;
      curDy = ev.touches[0].clientY - startY;
      if (curDy > 0) {
        sheet.style.transition = 'none';
        sheet.style.transform = 'translateY(' + Math.min(curDy, 260) + 'px)';
      }
    }, { passive: true });
    function endSwipe() {
      if (!dragging) return;
      dragging = false;
      sheet.style.transition = '';
      sheet.style.transform = '';
      if (curDy > 90) closeFn();
      curDy = 0;
    }
    sheet.addEventListener('touchend', endSwipe, { passive: true });
    sheet.addEventListener('touchcancel', endSwipe, { passive: true });
  }

  function fmtIndoFullDate(iso) {
    if (!iso) return '—';
    try {
      var dt = new Date(String(iso).slice(0, 10) + 'T00:00:00');
      return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(dt);
    } catch (_) {
      return typeof fmtD === 'function' ? fmtD(iso) : iso;
    }
  }

  function fmtIndoShortDateFull(iso) {
    if (!iso) return '—';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length < 3) return iso;
    return parseInt(p[2], 10) + ' ' + (MON_ID[parseInt(p[1], 10) - 1] || '') + ' ' + p[0];
  }

  function fmtRpHeroHtml(n) {
    var v = Math.abs(Math.round(+n || 0));
    var pref = (+n < 0) ? '-Rp' : 'Rp';
    return '<span class="m-fsb-rp">' + pref + '</span>' + v.toLocaleString('id-ID');
  }

  function fmtTxHeroHtml(amt, isIn) {
    var v = Math.abs(Math.round(+amt || 0));
    var pref = isIn ? '+Rp' : '-Rp';
    return '<span class="m-fsb-rp">' + pref + '</span>' + v.toLocaleString('id-ID');
  }

  function apkCatPillHtml(cat) {
    var k = String(cat || 'Tagihan rutin').trim();
    var meta = null;
    if (typeof window.APK_SOFT_CAT_META !== 'undefined' && window.APK_SOFT_CAT_META) {
      meta = window.APK_SOFT_CAT_META[k] || window.APK_SOFT_CAT_META.Lainnya;
    }
    var ico = softCat(k, 16);
    var styleAttr = meta ? (' style="--cp-bg:' + meta.bg + ';--cp-ink:' + meta.ink + ';--cp-dbg:' + meta.dbg + ';--cp-dink:' + meta.dink + '"') : '';
    return '<span class="m-fsb-cat-pill"' + styleAttr + '>' + ico + '<span>' + escH(k) + '</span></span>';
  }

  function txDisplayTime(tx) {
    if (tx && tx.time && /^\d{2}:\d{2}/.test(String(tx.time))) return String(tx.time).slice(0, 5);
    if (tx && tx.apkRecordedAt) {
      try {
        var d = new Date(+tx.apkRecordedAt);
        if (!isNaN(d.getTime())) return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      } catch (_) {}
    }
    return '—';
  }

  function computeNextBillDate(it, curIso) {
    if (!it || !curIso || typeof occ !== 'function' || typeof isoD !== 'function') return null;
    var yr = parseInt(String(curIso).slice(0, 4), 10) || (typeof S !== 'undefined' && +S.year) || 2026;
    var list = occ(it, yr) || [];
    for (var i = 0; i < list.length; i++) {
      var ds = isoD(list[i]);
      if (ds > curIso && !(typeof S !== 'undefined' && S.skip && S.skip[it.id + '|' + ds])) return ds;
    }
    if (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[yr + 1]) {
      var yrNext = ALL.data[yr + 1];
      var nextIt = Array.isArray(yrNext.items) ? yrNext.items.find(function (x) { return String(x.id) === String(it.id); }) : null;
      if (nextIt) {
        var nl = occ(nextIt, yr + 1) || [];
        for (var j = 0; j < nl.length; j++) {
          var ds2 = isoD(nl[j]);
          if (ds2 > curIso && !(yrNext.skip && yrNext.skip[nextIt.id + '|' + ds2])) return ds2;
        }
      }
    }
    return null;
  }

  function summarizeBillAdjustments(it, iso) {
    if (!it) return { edited: false, text: 'Atur harga / jadwal' };
    var ch = Array.isArray(it.ch) ? it.ch : [];
    if (!ch.length) return { edited: false, text: 'Atur harga / jadwal' };
    var curIso = String(iso || '');
    var curOrig = (typeof origDate === 'function' && curIso) ? origDate(it, curIso) : curIso;
    var entries = [];
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c) continue;
      if (c.mv && typeof c.mv === 'object') {
        var ks = Object.keys(c.mv);
        if (ks.length) {
          var mk = ks.find(function (k) { return c.mv[k] === curIso || k === curIso || k === curOrig; }) || ks[ks.length - 1];
          entries.push('Digeser ke ' + fmtShortDayMon(c.mv[mk]));
        }
      } else if (c.price != null && +c.price > 0) {
        entries.push((c.dates ? 'Promo ' : 'Ubah ') + fmtShortAmt(c.price));
      } else if (c.n || c.unit) {
        entries.push('Siklus diubah');
      }
    }
    if (!entries.length) return { edited: false, text: 'Atur harga / jadwal' };
    return { edited: true, text: entries[0] + (entries.length > 1 ? (' · +' + (entries.length - 1)) : '') };
  }

  function openApkDelConfirmSheet(sheetId, opts) {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms || !opts) return;
    var prefix = sheetId === 'm-sheet-tx-del-confirm' ? 'm-std' : 'm-sbd';
    var sheet = ms.querySelector('#' + sheetId);
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'modal-backdrop';
      sheet.id = sheetId;
      sheet.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title" id="' + prefix + '-title">Konfirmasi</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="' + prefix + '-close" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button></div>' +
        '<div class="ms-body" id="' + prefix + '-body"></div></div>';
      ms.appendChild(sheet);
      sheet.addEventListener('click', function (ev) { if (ev.target === sheet) sheet.classList.remove('open'); });
      sheet.querySelector('#' + prefix + '-close').onclick = function () { sheet.classList.remove('open'); };
    }
    sheet.querySelector('#' + prefix + '-title').textContent = opts.title || 'Konfirmasi';
    var body = sheet.querySelector('#' + prefix + '-body');
    body.innerHTML =
      '<div class="m-fsb-del-card">' + (opts.bodyHtml || '') + '</div>' +
      '<div class="m-fsb-del-acts">' +
        '<button type="button" class="m-fsb-del-cancel" id="' + prefix + '-cancel">' + escH(opts.cancelLabel || 'Batal') + '</button>' +
        '<button type="button" class="m-fsb-del-confirm" id="' + prefix + '-confirm">' + escH(opts.confirmLabel || 'Ya, Hapus') + '</button>' +
      '</div>';
    body.querySelector('#' + prefix + '-cancel').onclick = function () { sheet.classList.remove('open'); };
    body.querySelector('#' + prefix + '-confirm').onclick = function () {
      sheet.classList.remove('open');
      if (typeof opts.onConfirm === 'function') opts.onConfirm();
    };
    sheet.classList.add('open');
  }

  function openBillMoreSheet(opts) {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms || !opts) return;
    var sheet = ms.querySelector('#m-sheet-bill-more');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'modal-backdrop';
      sheet.id = 'm-sheet-bill-more';
      sheet.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title">Opsi Tagihan</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-sbm-close" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button></div>' +
        '<div class="ms-body" id="m-sbm-body"></div></div>';
      ms.appendChild(sheet);
      sheet.addEventListener('click', function (ev) { if (ev.target === sheet) sheet.classList.remove('open'); });
      sheet.querySelector('#m-sbm-close').onclick = function () { sheet.classList.remove('open'); };
    }
    var body = sheet.querySelector('#m-sbm-body');
    body.innerHTML =
      '<div class="m-fsb-menu-card">' +
        (opts.onEditMeta ? '<button type="button" class="m-fsb-menu-row" id="m-fs-bill-edit-meta">' + BILL_EDIT_ROW_SVG + '<span>Ubah nama &amp; kategori tagihan</span></button>' : '') +
        '<button type="button" class="m-fsb-menu-row is-danger" id="m-fs-bill-del-perm">' + BILL_TRASH_SVG + '<span>Hapus tagihan permanen</span></button>' +
      '</div>' +
      '<button type="button" class="m-fsb-menu-cancel" id="m-sbm-cancel">Batal</button>';
    body.querySelector('#m-sbm-cancel').onclick = function () { sheet.classList.remove('open'); };
    var em = body.querySelector('#m-fs-bill-edit-meta');
    if (em && opts.onEditMeta) em.onclick = function () { sheet.classList.remove('open'); opts.onEditMeta(); };
    var dl = body.querySelector('#m-fs-bill-del-perm');
    if (dl && opts.onDelete) dl.onclick = function () { sheet.classList.remove('open'); opts.onDelete(); };
    sheet.classList.add('open');
  }

  function ensureBillHost() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return null;
    var host = ms.querySelector('#m-fs-bill');
    if (!host) {
      host = document.createElement('div');
      host.id = 'm-fs-bill';
      host.className = 'modal-backdrop m-fsb-backdrop';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-label', 'Detail Tagihan');
      host.innerHTML = '<div class="modal-sheet m-fsb-sheet" id="m-fsb-sheet"></div>';
      ms.appendChild(host);
      host.addEventListener('click', function (ev) { if (ev.target === host) closeApkBillFs(); });
    }
    var sheet = host.querySelector('#m-fsb-sheet') || host.querySelector('.m-fsb-sheet');
    if (sheet) attachSheetSwipeDown(sheet, closeApkBillFs);
    return host;
  }

  function closeApkBillFs() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return;
    var host = ms.querySelector('#m-fs-bill');
    if (host) host.classList.remove('is-open', 'open');
    ['#m-sheet-bill-cards', '#m-sheet-bill-more', '#m-sheet-bill-del-confirm'].forEach(function (sel) {
      var s = ms.querySelector(sel);
      if (s) s.classList.remove('open');
    });
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
  }
  window.closeApkBillFs = closeApkBillFs;

  function openBillCardPicker() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms || !billCtx) return;
    var yr = +(String(billCtx.iso || '').slice(0, 4)) || (typeof S !== 'undefined' ? +S.year : 2026);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(yr).filter(function (c) { return c.active !== false; });
    var sh = ms.querySelector('#m-sheet-bill-cards');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-bill-cards';
      sh.className = 'modal-backdrop';
      sh.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title">Pilih Sumber Dana</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-bc-close" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button></div>' +
        '<div class="ms-body" id="m-bc-list" style="gap:8px"></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) {
        if (ev.target === sh || ev.target.closest('#m-bc-close')) sh.classList.remove('open');
      });
    }
    var list = sh.querySelector('#m-bc-list');
    var price = Math.max(0, Math.round(+billCtx.price || 0));
    list.innerHTML = cards.length
      ? '<div class="m-fs-cards-list">' + cards.map(function (c) {
          var bal = curCardBal(c, yr, P);
          var insuff = bal < price;
          var sel = String(billCtx.selectedCardId || '') === String(c.id);
          return '<button type="button" class="m-fs-card-opt m-bc-row' + (insuff ? ' is-insufficient' : '') + (sel ? ' is-selected' : '') + '" data-bc-id="' + escH(c.id) + '">' +
            cardThumb(c, 'm-fs-card-thumb') +
            '<span class="m-fs-card-meta"><div class="m-fs-card-name">' + escH(c.alias || c.bank || 'Kartu Debit') + '</div>' +
            '<div class="m-fs-card-sub">' + escH(typeof fmtCardSubline === 'function' ? fmtCardSubline(c) : c.bank) + (insuff ? ' · Saldo kurang' : '') + '</div></span>' +
            '<span class="m-fs-card-bal pv">' + escH(fmtRpH(bal)) + '</span></button>';
        }).join('') + '</div>'
      : '<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:0.82rem">Tambahkan kartu aktif terlebih dahulu di Saldo &amp; Kartu.</div>';

    list.querySelectorAll('[data-bc-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-bc-id');
        var card = cards.find(function (c) { return String(c.id) === String(cid); });
        if (!card) return;
        var bal = curCardBal(card, yr, P);
        if (bal < price) {
          btn.classList.remove('is-shaking');
          void btn.offsetWidth;
          btn.classList.add('is-shaking', 'is-insufficient');
          if (typeof rkHaptic === 'function') try { rkHaptic('edge'); } catch (_) {}
          if (typeof showMobToast === 'function') showMobToast('Saldo kartu tidak cukup (' + fmtRpH(bal) + ')');
          return;
        }
        billCtx.selectedCardId = card.id;
        billCtx.err = '';
        sh.classList.remove('open');
        renderApkBillFs();
      });
    });
    sh.classList.add('open');
  }

  function renderApkBillFs() {
    var host = ensureBillHost();
    if (!host || !billCtx) return;
    var sheet = host.querySelector('#m-fsb-sheet') || host.querySelector('.m-fsb-sheet');
    if (!sheet) return;
    var key = String(billCtx.id) + '|' + billCtx.iso;
    var yr = +(String(billCtx.iso || '').slice(0, 4)) || (typeof S !== 'undefined' ? +S.year : 2026);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(yr).filter(function (c) { return c.active !== false; });
    var isPaid = !!(typeof S !== 'undefined' && S.paid && S.paid[key]);
    var isSkip = !!(typeof S !== 'undefined' && S.skip && S.skip[key]);
    var td = typeof todayISO === 'function' ? todayISO() : '';
    var st = typeof rkBillDueStatus === 'function'
      ? rkBillDueStatus(billCtx.iso, td)
      : { diff: 0, isToday: false, relLabel: billCtx.iso, apkDotCls: '' };

    var selCard = cards.find(function (c) { return String(c.id) === String(billCtx.selectedCardId || ''); }) || null;
    if (!isPaid && !selCard && cards.length) {
      var firstRich = cards.find(function (c) { return curCardBal(c, yr, P) >= (+billCtx.price || 0); });
      if (firstRich) { selCard = firstRich; billCtx.selectedCardId = firstRich.id; }
    }

    var itObj = (typeof S !== 'undefined' && Array.isArray(S.items) ? S.items.find(function (x) { return x && String(x.id) === String(billCtx.id); }) : null) ||
      billCtx.rawItem || { id: billCtx.id, name: billCtx.name, cat: billCtx.cat };
    var dispNm = cleanName(itObj) || billCtx.name || 'Tagihan';
    var catTxt = (itObj && itObj.cat) || billCtx.cat || 'Tagihan rutin';
    var animateSuccess = !!billCtx.justPaid;
    billCtx.justPaid = false;

    if (isPaid) {
      var pTx = (typeof realTx === 'function' ? realTx(key) : null) ||
        (P && Array.isArray(P.tx) ? P.tx.find(function (x) { return x && x.scheduleKey === key; }) : null) ||
        null;
      var paidCardId = (pTx && pTx.cardId) || billCtx.selectedCardId || '';
      var paidCardObj = paidCardId ? yearCards(yr).find(function (c) { return String(c.id) === String(paidCardId); }) : null;
      var paidCardLbl = paidCardObj ? (paidCardObj.alias || paidCardObj.bank || 'Kartu Debit') : (paidCardId ? 'Kartu tidak tersedia' : 'Tanpa kartu');
      var payDateIso = (pTx && pTx.d) ? String(pTx.d).slice(0, 10) : ((S.real && S.real[key] && S.real[key].d) || billCtx.iso);
      var payTime = txDisplayTime(pTx || (S.real && S.real[key]));
      var confettiHtml = BILL_CONFETTI_SVG.replace('class="m-fsb-confetti"', 'class="m-fsb-confetti' + (animateSuccess ? ' is-pop' : '') + '"');

      sheet.innerHTML =
        '<div class="m-fsb-paid-top ms-head">' +
          confettiHtml +
          '<div class="ms-handle m-fsb-handle" style="position:relative;z-index:2"></div>' +
          '<button type="button" class="m-fsb-ico-sm m-fsb-paid-close m-fsb-back" id="m-fsb-back" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button>' +
          '<div class="m-fsb-ok-circle' + (animateSuccess ? ' is-pop' : '') + '" aria-hidden="true">' + BILL_PAID_CHECK_SVG + '</div>' +
          '<div class="m-fsb-amt is-paid-amt pv">' + fmtRpHeroHtml(pTx && pTx.amt ? pTx.amt : billCtx.price) + '</div>' +
          '<h2 class="m-fsb-ok-title">Pembayaran Berhasil!</h2>' +
          '<div class="m-fsb-ok-sub">Tagihan <strong>' + escH(dispNm) + '</strong> telah tercatat lunas dan saldo kartu telah diperbarui.</div>' +
        '</div>' +
        '<div class="m-fsb-body ms-body">' +
          '<div class="m-fsb-tx4-card">' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + CAL_SVG + '</span><span class="m-fsb-tx4-lbl">Tanggal</span><span class="m-fsb-tx4-val">' + escH(fmtIndoFullDate(payDateIso)) + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + CLK_SVG + '</span><span class="m-fsb-tx4-lbl">Waktu</span><span class="m-fsb-tx4-val">' + escH(payTime) + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + WLT_SVG + '</span><span class="m-fsb-tx4-lbl">Kartu</span><span class="m-fsb-tx4-val">' + escH(paidCardLbl) + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + TAG_SVG + '</span><span class="m-fsb-tx4-lbl">Kategori</span><span class="m-fsb-tx4-val is-cat-val">' + apkCatPillHtml(catTxt) + '</span></div>' +
          '</div>' +
          '<div class="m-fsb-acts-stack">' +
            '<button type="button" class="m-fsb-btn-unpaid" id="m-fsb-unpaid-btn">Tandai belum bayar</button>' +
            '<button type="button" class="m-fsb-btn-close" id="m-fsb-done-btn">Tutup</button>' +
          '</div>' +
        '</div>';
    } else {
      var inlineDate = st.isToday ? 'Hari ini' : fmtShortDayMon(billCtx.iso);
      var dotCls = isSkip ? 'is-skip' : (st.apkDotCls || '');
      var dotTxt = isSkip ? 'Dilewati' : st.relLabel;
      var nextIso = computeNextBillDate(itObj, billCtx.iso);
      var nextTxt = nextIso ? fmtShortDayMon(nextIso) : 'Tidak ada';
      var adj = summarizeBillAdjustments(itObj, billCtx.iso);
      var adjPillHtml =
        '<span class="m-fsb-adj-inline">' +
          (adj.edited ? '<span class="m-fsb-adj-pill is-edited"><span class="m-fsb-adj-txt">' + escH(adj.text) + '</span></span>' : '') +
          '<span class="m-fsb-chev" aria-hidden="true">›</span></span>';
      var selThumb = selCard ? cardThumb(selCard, 'm-fsb-mini-thumb') : '';
      var sumberRightHtml = selCard
        ? '<span class="m-fsb-src-inline">' + selThumb + '<span class="m-fsb-src-lbl">' + escH(selCard.alias || selCard.bank || 'Kartu Debit') + '</span><span class="m-fsb-chev" aria-hidden="true">›</span></span>'
        : '<span class="m-fsb-src-inline"><span class="m-fsb-src-lbl is-empty">Pilih kartu</span><span class="m-fsb-chev" aria-hidden="true">›</span></span>';

      sheet.innerHTML =
        '<div class="m-fsb-unpaid-top ms-head">' +
          '<div class="ms-handle m-fsb-handle"></div>' +
          '<button type="button" class="m-fsb-ico-sm m-fsb-top-left" id="m-fs-bill-more" aria-label="Opsi tagihan">' + BILL_MORE_SVG + '</button>' +
          '<button type="button" class="m-fsb-ico-sm m-fsb-paid-close m-fsb-back" id="m-fsb-back" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button>' +
          '<div class="m-fsb-hero-logo" aria-hidden="true">' + brandIcon(itObj, 52) + '</div>' +
          '<div class="m-fsb-amt is-paid-amt pv">' + fmtRpHeroHtml(billCtx.price) + '</div>' +
          '<h2 class="m-fsb-ok-title">' + escH(dispNm) + '</h2>' +
          '<div class="m-fsb-substatus"><span>' + escH(inlineDate) + '</span><span class="m-fsb-sep" aria-hidden="true">·</span>' +
            '<span class="m-fsb-dot-status ' + escH(dotCls) + '"><span class="m-fsb-sdot" aria-hidden="true"></span><span>' + escH(dotTxt) + '</span></span></div>' +
        '</div>' +
        '<div class="m-fsb-body ms-body">' +
          '<div class="m-fsb-tx4-card">' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + CAL_SVG + '</span><span class="m-fsb-tx4-lbl">Tanggal Selanjutnya</span><span class="m-fsb-tx4-val is-strong-val">' + escH(nextTxt) + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + TAG_SVG + '</span><span class="m-fsb-tx4-lbl">Kategori</span><span class="m-fsb-tx4-val is-cat-val">' + apkCatPillHtml(catTxt) + '</span></div>' +
            '<button type="button" class="m-fsb-tx4-row m-fsb-tx4-btn" id="m-fsb-edit-sched">' +
              '<span class="m-fsb-tx4-ico">' + BILL_EDIT_ROW_SVG + '</span><span class="m-fsb-tx4-lbl">Ubah Harga &amp; Jadwal</span>' + adjPillHtml + '</button>' +
            '<button type="button" class="m-fsb-tx4-row m-fsb-tx4-btn" id="m-fsb-card-pick">' +
              '<span class="m-fsb-tx4-ico">' + WLT_SVG + '</span><span class="m-fsb-tx4-lbl">Sumber Dana</span>' + sumberRightHtml + '</button>' +
          '</div>' +
          (billCtx.err ? '<div class="m-fsb-err" id="m-fs-bill-err" role="alert">' + escH(billCtx.err) + '</div>' : '') +
          '<div class="m-fsb-acts-stack">' +
            '<button type="button" class="m-fsb-btn-pri" id="m-fsb-pay-btn">Konfirmasi Lunas</button>' +
            '<button type="button" class="m-fsb-btn-skip" id="m-fs-bill-skip">' + (isSkip ? 'Batalkan Lewati Tagihan' : 'Lewati Tagihan') + '</button>' +
          '</div>' +
        '</div>';
    }

    var back = sheet.querySelector('#m-fsb-back');
    if (back) back.onclick = closeApkBillFs;
    var done = sheet.querySelector('#m-fsb-done-btn');
    if (done) done.onclick = closeApkBillFs;
    var pickBtn = sheet.querySelector('#m-fsb-card-pick');
    if (pickBtn) pickBtn.onclick = openBillCardPicker;
    var errEl = sheet.querySelector('#m-fs-bill-err');
    if (errEl) errEl.onclick = openBillCardPicker;

    var moreBtn = sheet.querySelector('#m-fs-bill-more');
    if (moreBtn) {
      moreBtn.onclick = function () {
        openBillMoreSheet({
          onEditMeta: (typeof window.rkOpenApkBillForm === 'function')
            ? function () { closeApkBillFs(); window.rkOpenApkBillForm({ editId: billCtx.id }); }
            : null,
          onDelete: function () {
            openApkDelConfirmSheet('m-sheet-bill-del-confirm', {
              title: 'Hapus Tagihan',
              bodyHtml: 'Hapus tagihan <strong>' + escH(dispNm) + '</strong>? Jadwal tagihan ini akan dihapus dari daftar tahun aktif.',
              cancelLabel: 'Batal',
              confirmLabel: 'Ya, Hapus',
              onConfirm: function () {
                var targetId = String(billCtx.id);
                if (typeof snap === 'function') snap('Sebelum hapus tagihan');
                if (typeof S !== 'undefined') {
                  var prefix = targetId + '|';
                  [S.paid, S.real, S.skip].forEach(function (map) {
                    if (!map) return;
                    Object.keys(map).forEach(function (k) {
                      if (k.indexOf(prefix) === 0) {
                        if (typeof window.p12RevokeBillPaymentByKey === 'function') window.p12RevokeBillPaymentByKey(k);
                        delete map[k];
                      }
                    });
                  });
                  if (Array.isArray(S.items)) S.items = S.items.filter(function (x) { return x && String(x.id) !== targetId; });
                }
                if (typeof save === 'function') save();
                if (typeof renderAll === 'function') renderAll();
                closeApkBillFs();
                if (typeof showMobToast === 'function') showMobToast('Tagihan dihapus');
              }
            });
          }
        });
      };
    }

    var skipBtn = sheet.querySelector('#m-fs-bill-skip');
    if (skipBtn) {
      skipBtn.onclick = function () {
        if (isSkip) {
          delete S.skip[key];
          if (typeof showMobToast === 'function') showMobToast('Tagihan diaktifkan kembali');
        } else {
          if (typeof window.p12RevokeBillPaymentByKey === 'function') window.p12RevokeBillPaymentByKey(key);
          delete S.paid[key];
          S.skip[key] = 1;
          if (typeof showMobToast === 'function') showMobToast('Tagihan dilewati');
        }
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
        renderApkBillFs();
      };
    }

    var editSched = sheet.querySelector('#m-fsb-edit-sched');
    if (editSched) {
      editSched.onclick = function () {
        var it = (typeof S !== 'undefined' && Array.isArray(S.items))
          ? S.items.find(function (x) { return x && String(x.id) === String(billCtx.id); })
          : null;
        if (it && typeof openMobScenarioSheet === 'function') {
          closeApkBillFs();
          openMobScenarioSheet(it, billCtx.iso);
        }
      };
    }

    var payBtn = sheet.querySelector('#m-fsb-pay-btn');
    if (payBtn) {
      payBtn.onclick = function () {
        var targetCards = yearCards(yr).filter(function (c) { return c.active !== false; });
        var chosen = targetCards.find(function (c) { return String(c.id) === String(billCtx.selectedCardId || ''); });
        if (!chosen) {
          billCtx.err = 'Pilih kartu debit terlebih dahulu';
          renderApkBillFs();
          openBillCardPicker();
          return;
        }
        var bal = curCardBal(chosen, yr, P);
        var price = Math.max(0, Math.round(+billCtx.price || 0));
        if (bal < price) {
          billCtx.err = 'Saldo kartu tidak cukup (' + fmtRpH(bal) + ')';
          renderApkBillFs();
          var trigLow = sheet.querySelector('#m-fsb-card-pick');
          if (trigLow) { trigLow.classList.remove('is-shaking'); void trigLow.offsetWidth; trigLow.classList.add('is-shaking'); }
          if (typeof rkHaptic === 'function') try { rkHaptic('edge'); } catch (_) {}
          if (typeof showMobToast === 'function') showMobToast(billCtx.err);
          return;
        }
        if (typeof snap === 'function') snap('Sebelum bayar ' + dispNm);
        var nowMs = Date.now();
        var nowClock = new Date(nowMs).toTimeString().slice(0, 5);
        var txId = typeof kid === 'function' ? kid('b') : ('b_' + nowMs);
        var payDate = (typeof todayISO === 'function' && String(todayISO()).slice(0, 4) === String(yr))
          ? todayISO()
          : (billCtx.iso || (typeof todayISO === 'function' ? todayISO() : ''));
        if (P && Array.isArray(P.tx)) {
          P.tx.push({
            id: txId,
            d: payDate,
            t: '-',
            amt: price,
            cat: catTxt,
            note: dispNm,
            time: nowClock,
            cardId: chosen.id,
            billItemId: String(billCtx.id),
            billDateKey: String(billCtx.iso || payDate),
            scheduleKey: key,
            brandMode: (itObj && itObj.brandMode) || 'auto',
            brandOnlineDomain: (itObj && itObj.brandOnlineDomain) || '',
            apkRecordedAt: nowMs
          });
        }
        S.paid[key] = 1;
        if (S.skip) delete S.skip[key];
        S.real = S.real || {};
        S.real[key] = { tx: txId, amt: price, d: payDate, time: nowClock, apkRecordedAt: nowMs };
        billCtx.err = '';
        billCtx.justPaid = true;
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
        renderApkBillFs();
        if (typeof showMobToast === 'function') showMobToast(dispNm + ' ditandai lunas');
      };
    }

    var unpaidBtn = sheet.querySelector('#m-fsb-unpaid-btn');
    if (unpaidBtn) {
      unpaidBtn.onclick = function () {
        if (S.real && S.real[key] && S.real[key].tx && P && Array.isArray(P.tx)) {
          var rId = String(S.real[key].tx);
          P.tx = P.tx.filter(function (x) { return x && String(x.id) !== rId; });
        }
        delete S.paid[key];
        if (S.real) delete S.real[key];
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
        renderApkBillFs();
        if (typeof showMobToast === 'function') showMobToast('Pembayaran dibatalkan');
      };
    }
  }

  function openApkBillDetail(item) {
    if (!item) return;
    billCtx = {
      id: item.id,
      iso: item.iso || (typeof todayISO === 'function' ? todayISO() : ''),
      name: item.name || 'Tagihan',
      cat: item.cat || 'Tagihan rutin',
      price: Math.max(0, Math.round(+item.price || 0)),
      rawItem: item.rawItem || null,
      selectedCardId: item.selectedCardId || '',
      err: '',
      justPaid: false
    };
    var host = ensureBillHost();
    if (!host) return;
    renderApkBillFs();
    host.classList.add('is-open', 'open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }
  window.openApkBillDetail = openApkBillDetail;

  /* ---------------- 4. Bottom Sheet Detail Transaksi (#m-fs-tx) — 1:1 Proto TAHAP 6 ---------------- */
  function ensureTxHost() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return null;
    var host = ms.querySelector('#m-fs-tx');
    if (!host) {
      host = document.createElement('div');
      host.id = 'm-fs-tx';
      host.className = 'modal-backdrop m-fsb-backdrop';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-label', 'Detail Transaksi');
      host.innerHTML = '<div class="modal-sheet m-fsb-sheet" id="m-fst-sheet"></div>';
      ms.appendChild(host);
      host.addEventListener('click', function (ev) { if (ev.target === host) closeApkTxFs(); });
    }
    var sheet = host.querySelector('#m-fst-sheet') || host.querySelector('.m-fsb-sheet');
    if (sheet) attachSheetSwipeDown(sheet, closeApkTxFs);
    return host;
  }

  function closeApkTxFs() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return;
    var host = ms.querySelector('#m-fs-tx');
    if (host) host.classList.remove('is-open', 'open');
    ['#m-sheet-tx-del-confirm', '#m-sheet-tx-cards', '#m-sheet-tx-cats'].forEach(function (sel) {
      var s = ms.querySelector(sel);
      if (s) s.classList.remove('open');
    });
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
  }
  window.closeApkTxFs = closeApkTxFs;

  function detectApkTxMetaCopy(tx, hasCard) {
    var isIn = tx.t === '+';
    var dk = String(tx.debtKind || '').toLowerCase();
    var map = {
      utang: { t: 'Catatan Utang Tersimpan!', l: 'Catatan utang', v: 'telah tersimpan', del: 'Batal Transaksi', pill: 'Utang' },
      'bayar-utang': { t: 'Pembayaran Utang Tercatat!', l: 'Pembayaran utang', v: 'telah tercatat', del: 'Batal Transaksi', pill: 'Bayar Utang' },
      piutang: { t: 'Catatan Piutang Tersimpan!', l: 'Catatan piutang', v: 'telah tersimpan', del: 'Batal Transaksi', pill: 'Piutang' },
      'bayar-piutang': { t: 'Penerimaan Piutang Tercatat!', l: 'Penerimaan piutang', v: 'telah tercatat', del: 'Batal Transaksi', pill: 'Terima Piutang' }
    };
    var cfg = map[dk] || (isIn
      ? { t: 'Pemasukan Tercatat!', l: 'Pemasukan', v: 'telah berhasil dicatat', del: 'Hapus Transaksi', pill: tx.cat || 'Pemasukan' }
      : { t: 'Pengeluaran Tercatat!', l: 'Pengeluaran', v: 'telah berhasil dicatat', del: 'Hapus Transaksi', pill: tx.cat || 'Lainnya' });
    var rawNm = tx.debt ? (tx.debtName || tx.note || tx.cat || 'Transaksi') : (cleanName(tx) || tx.note || tx.cat || 'Transaksi');
    var suffix = hasCard ? 'dan saldo kartu telah diperbarui.' : 'ke dalam riwayat keuanganmu.';
    return {
      title: cfg.t,
      subHtml: cfg.l + ' <strong>' + escH(rawNm) + '</strong> ' + cfg.v + ' ' + suffix,
      delLabel: cfg.del,
      catPill: cfg.pill,
      rawName: rawNm
    };
  }

  function openTxInlinePicker(sheetId, titleTxt, rowsHtml, onPick) {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return;
    var sh = ms.querySelector('#' + sheetId);
    if (!sh) {
      sh = document.createElement('div');
      sh.className = 'modal-backdrop';
      sh.id = sheetId;
      sh.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title"></div><button type="button" class="m-fsb-ico-sm" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button></div>' +
        '<div class="ms-body"></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh) sh.classList.remove('open'); });
      sh.querySelector('.m-fsb-ico-sm').onclick = function () { sh.classList.remove('open'); };
    }
    sh.querySelector('.ms-title').textContent = titleTxt;
    var body = sh.querySelector('.ms-body');
    body.innerHTML = '<div class="m-fs-cards-list">' + rowsHtml + '</div>';
    body.querySelectorAll('[data-pk-val]').forEach(function (b) {
      b.onclick = function () {
        sh.classList.remove('open');
        onPick(b.getAttribute('data-pk-val') || '');
      };
    });
    sh.classList.add('open');
  }

  function openApkTxEditInline(host, tx) {
    var sheet = host.querySelector('#m-fst-sheet') || host.querySelector('.m-fsb-sheet');
    if (!sheet) return;
    var yr = parseInt(String(tx.d || '').slice(0, 4), 10) || (typeof S !== 'undefined' ? +S.year : 2026);
    var isDebtTx = !!tx.debt;
    var curCards = yearCards(yr);
    var curCats = Array.from(new Set([tx.cat || 'Lainnya', 'Makan & Minum', 'Belanja', 'Transportasi', 'Tagihan rutin', 'Hiburan', 'Kesehatan', 'Gaji', 'Investasi', 'Lainnya']));
    var initTitle = isDebtTx ? String(tx.debtName || tx.note || '').slice(0, 40) : String(cleanName(tx) || tx.note || tx.cat || '').slice(0, 40);

    sheet.innerHTML =
      '<div class="ms-handle m-fsb-handle"></div>' +
      '<div class="m-fsb-edit-hd ms-head">' +
        '<button type="button" class="m-fsb-ico-sm" id="m-fs-tx-edit-back" aria-label="Kembali">' + BACK_SVG + '</button>' +
        '<div class="m-fsb-edit-title">Ubah Transaksi</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-fs-tx-edit-close" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button>' +
      '</div>' +
      '<div class="m-fsb-body ms-body">' +
        '<form class="kas-edit-form" id="m-tx-edit-form">' +
          '<label><span class="rk-lbl-row"><span>' + (isDebtTx ? 'Nama Orang' : 'Nama Transaksi') + '</span><span class="kas-note-cnt" id="m-txe-cnt">' + initTitle.length + '/40</span></span>' +
            '<input name="titleText" maxlength="40" value="' + escH(initTitle) + '" required></label>' +
          '<label>Nominal (Rp)<input name="amount" inputmode="numeric" value="' + Math.round(+tx.amt || 0).toLocaleString('id-ID') + '" required></label>' +
          '<label>Tanggal<input type="hidden" name="day" value="' + escH(tx.d) + '">' +
            '<button type="button" class="m-awc-field-trig" id="m-txe-day-trig"><span class="m-awc-field-txt" id="m-txe-day-lbl">' + escH(fmtIndoShortDateFull(tx.d)) + '</span><span class="m-awc-field-ico">' + CAL_SVG + '</span></button></label>' +
          '<label>Kategori<input type="hidden" name="category" value="' + escH(tx.cat || 'Lainnya') + '">' +
            '<button type="button" class="m-tx-pick-trig" id="m-txe-cat-trig"></button></label>' +
          '<label>Kartu<input type="hidden" name="card" value="' + escH(tx.cardId || '') + '">' +
            '<button type="button" class="m-tx-pick-trig" id="m-txe-card-trig"></button></label>' +
          '<div role="alert" style="color:var(--crimson);font-size:0.78rem;min-height:16px"></div>' +
          '<button type="submit" class="m-fsb-btn-pri">Simpan Perubahan</button>' +
          '<button type="button" class="m-fsb-del-cancel" id="m-txe-cancel">Batal</button>' +
        '</form>' +
      '</div>';

    var form = sheet.querySelector('#m-tx-edit-form');
    var fields = form.elements;
    var paintCat = function () {
      var cat = fields.category.value || 'Lainnya';
      form.querySelector('#m-txe-cat-trig').innerHTML = '<span class="m-tx-pick-lead">' + softCat(cat, 26) + '<span class="m-tx-pick-txt">' + escH(cat) + '</span></span>' + CHEV_R_SVG;
    };
    var paintCard = function () {
      var cid = fields.card.value || '';
      var cObj = cid ? curCards.find(function (c) { return String(c.id) === String(cid); }) : null;
      form.querySelector('#m-txe-card-trig').innerHTML = '<span class="m-tx-pick-lead">' + (cObj ? cardThumb(cObj, 'm-fs-mini-thumb') : '') + '<span class="m-tx-pick-txt">' + escH(cObj ? (cObj.alias || cObj.bank) : 'Tanpa kartu') + '</span></span>' + CHEV_R_SVG;
    };
    paintCat();
    paintCard();

    fields.titleText.addEventListener('input', function () {
      var c = form.querySelector('#m-txe-cnt');
      if (c) c.textContent = fields.titleText.value.length + '/40';
    });
    fields.amount.addEventListener('input', function () {
      var d = fields.amount.value.replace(/\D+/g, '');
      fields.amount.value = d ? Number(d).toLocaleString('id-ID') : '';
    });
    form.querySelector('#m-txe-day-trig').onclick = function () {
      if (!window.rkApkWheelCal || typeof window.rkApkWheelCal.open !== 'function') return;
      window.rkApkWheelCal.open({
        title: 'Tanggal Transaksi',
        value: fields.day.value || tx.d,
        minDate: yr + '-01-01',
        maxDate: yr + '-12-31',
        onSelect: function (ds) {
          fields.day.value = ds;
          form.querySelector('#m-txe-day-lbl').textContent = fmtIndoShortDateFull(ds);
        }
      });
    };
    form.querySelector('#m-txe-cat-trig').onclick = function () {
      var html = curCats.map(function (c) {
        var on = fields.category.value === c;
        return '<button type="button" class="m-fs-card-opt' + (on ? ' is-selected' : '') + '" data-pk-val="' + escH(c) + '">' + softCat(c, 32) + '<span class="m-fs-card-meta"><div class="m-fs-card-name">' + escH(c) + '</div></span>' + (on ? '<span class="m-tx-cat-chk">' + TX_CAT_CHK_SVG + '</span>' : '') + '</button>';
      }).join('');
      openTxInlinePicker('m-sheet-tx-cats', 'Pilih Kategori', html, function (v) { fields.category.value = v; paintCat(); });
    };
    form.querySelector('#m-txe-card-trig').onclick = function () {
      var act = curCards.filter(function (c) { return c.active !== false; });
      var html = act.map(function (c) {
        var on = String(fields.card.value) === String(c.id);
        return '<button type="button" class="m-fs-card-opt' + (on ? ' is-selected' : '') + '" data-pk-val="' + escH(c.id) + '">' + cardThumb(c, 'm-fs-card-thumb') +
          '<span class="m-fs-card-meta"><div class="m-fs-card-name">' + escH(c.alias || c.bank) + '</div><div class="m-fs-card-sub">' + escH(typeof fmtCardSubline === 'function' ? fmtCardSubline(c) : c.bank) + '</div></span>' +
          '<span class="m-fs-card-bal pv">' + escH(fmtRpH(curCardBal(c, yr, typeof kasLinked === 'function' ? kasLinked() : null))) + '</span></button>';
      }).join('');
      openTxInlinePicker('m-sheet-tx-cards', 'Pilih Sumber Dana', html, function (v) { fields.card.value = v; paintCard(); });
    };
    var restore = function () { openApkTxDetail(tx); };
    sheet.querySelector('#m-fs-tx-edit-back').onclick = restore;
    sheet.querySelector('#m-fs-tx-edit-close').onclick = closeApkTxFs;
    form.querySelector('#m-txe-cancel').onclick = restore;
    form.onsubmit = function (ev) {
      ev.preventDefault();
      var err = form.querySelector('[role="alert"]');
      var nm = fields.titleText.value.trim().slice(0, 40);
      var amt = Number(String(fields.amount.value || '').replace(/\./g, ''));
      if (!nm) { err.textContent = isDebtTx ? 'Isi nama orang.' : 'Isi nama transaksi.'; return; }
      if (!Number.isSafeInteger(amt) || amt <= 0) { err.textContent = 'Masukkan nominal yang valid.'; return; }
      if (typeof snap === 'function') snap('Sebelum mengubah transaksi');
      if (isDebtTx) { tx.debtName = nm; tx.note = nm; }
      else tx.note = nm;
      tx.amt = amt;
      tx.d = fields.day.value || tx.d;
      tx.cat = fields.category.value || tx.cat;
      tx.cardId = fields.card.value || '';
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      restore();
      if (typeof showMobToast === 'function') showMobToast('Transaksi diperbarui');
    };
  }

  function openApkTxDetail(tx) {
    if (!tx) return;
    txCtx = tx;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    // Bila transaksi ini tertaut ke tagihan lunas, arahkan ke #m-fs-bill
    var linkedKey = tx.scheduleKey || (tx.ro === 'tagihan' ? String(tx.id).slice(1) : '');
    if (linkedKey && typeof S !== 'undefined' && S.paid && S.paid[linkedKey] && Array.isArray(S.items)) {
      var bItem = S.items.find(function (it) { return String(it.id) === String(linkedKey).split('|')[0]; });
      if (bItem) {
        openApkBillDetail({ id: bItem.id, iso: String(linkedKey).split('|')[1], name: bItem.name, cat: bItem.cat, price: tx.amt, rawItem: bItem });
        return;
      }
    }
    var host = ensureTxHost();
    if (!host) return;
    var sheet = host.querySelector('#m-fst-sheet') || host.querySelector('.m-fsb-sheet');
    var yr = parseInt(String(tx.d || '').slice(0, 4), 10) || (typeof S !== 'undefined' ? +S.year : 2026);
    var info = resolveTransfer(tx, yr);
    var confettiHtml = BILL_CONFETTI_SVG.replace('class="m-fsb-confetti"', 'class="m-fsb-confetti is-pop"');

    if ((info.isTrf || info.isFee) && info.groupId) {
      var mainLeg = (info.isFee && P && Array.isArray(P.tx))
        ? (P.tx.find(function (x) { return x && x.transferGroupId === info.groupId && x.transferRole === 'out'; }) || tx)
        : tx;
      var mainAmt = Math.abs(Math.round(+mainLeg.amt || 0));
      var adminFee = info.isFee ? Math.abs(Math.round(+tx.amt || 0)) : (info.adminFee || 0);
      sheet.innerHTML =
        '<div class="m-fsb-paid-top ms-head">' +
          confettiHtml +
          '<div class="ms-handle m-fsb-handle" style="position:relative;z-index:2"></div>' +
          '<button type="button" class="m-fsb-ico-sm m-fsb-paid-close" id="m-fst-back" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button>' +
          '<div class="m-fsb-ok-circle is-transfer is-pop" aria-hidden="true">' + TRF_ICO_SVG + '</div>' +
          '<div class="m-fsb-amt is-paid-amt is-transfer-amt pv"><span class="m-fsb-rp">Rp</span>' + mainAmt.toLocaleString('id-ID') + '</div>' +
          '<h2 class="m-fsb-ok-title">Detail Pindah Saldo</h2>' +
          '<div class="m-fsb-ok-sub">' + escH(info.fromName + ' → ' + info.toName) + '</div>' +
        '</div>' +
        '<div class="m-fsb-body ms-body">' +
          '<div class="m-fsb-tx4-card">' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + WLT_SVG + '</span><span class="m-fsb-tx4-lbl">Dari Kartu</span><span class="m-fsb-tx4-val">' + escH(info.fromName) + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + WLT_SVG + '</span><span class="m-fsb-tx4-lbl">Ke Kartu</span><span class="m-fsb-tx4-val">' + escH(info.toName) + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + TAG_SVG + '</span><span class="m-fsb-tx4-lbl">Biaya Admin</span><span class="m-fsb-tx4-val pv">' + escH(adminFee > 0 ? fmtRpH(adminFee) : 'Gratis (Rp 0)') + '</span></div>' +
            '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + CAL_SVG + '</span><span class="m-fsb-tx4-lbl">Tanggal</span><span class="m-fsb-tx4-val">' + escH(fmtIndoShortDateFull(mainLeg.d)) + '</span></div>' +
          '</div>' +
          '<div class="m-fsb-acts-stack">' +
            '<button type="button" class="m-fsb-btn-unpaid" id="m-fst-del">Batalkan Pindah Saldo</button>' +
            '<button type="button" class="m-fsb-btn-close" id="m-fst-done">Tutup</button>' +
          '</div>' +
        '</div>';
      sheet.querySelector('#m-fst-back').onclick = closeApkTxFs;
      sheet.querySelector('#m-fst-done').onclick = closeApkTxFs;
      sheet.querySelector('#m-fst-del').onclick = function () {
        openApkDelConfirmSheet('m-sheet-tx-del-confirm', {
          title: 'Batalkan Pindah Saldo?',
          bodyHtml: 'Mutasi keluar dari <strong>' + escH(info.fromName) + '</strong>, mutasi masuk ke <strong>' + escH(info.toName) + '</strong>' + (adminFee > 0 ? (', serta biaya admin <strong>' + escH(fmtRpH(adminFee)) + '</strong>') : '') + ' akan dihapus dan saldo semua kartu dikembalikan.',
          cancelLabel: 'Kembali',
          confirmLabel: 'Batalkan Pindah Saldo',
          onConfirm: function () {
            if (typeof window.rkCancelTransferGroup === 'function') window.rkCancelTransferGroup(info.groupId);
            if (typeof save === 'function') save();
            if (typeof renderAll === 'function') renderAll();
            closeApkTxFs();
            if (typeof showMobToast === 'function') showMobToast('Pindah saldo dibatalkan · saldo dipulihkan');
          }
        });
      };
      host.classList.add('is-open', 'open');
      if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
      return;
    }

    var isIn = tx.t === '+';
    var cards = yearCards(yr);
    var cardObj = tx.cardId ? cards.find(function (c) { return String(c.id) === String(tx.cardId); }) : null;
    var cardLbl = cardObj ? (cardObj.alias || cardObj.bank) : 'Tanpa kartu';
    var copy = detectApkTxMetaCopy(tx, !!cardObj);
    var icoHtml = !tx.debt ? brandIcon(tx, 52) : softCat(typeof brDebtLogoKey === 'function' ? brDebtLogoKey(tx) : tx.cat, 52);
    var canEdit = !tx.ro;

    sheet.innerHTML =
      '<div class="m-fsb-paid-top ms-head">' +
        confettiHtml +
        '<div class="ms-handle m-fsb-handle" style="position:relative;z-index:2"></div>' +
        (canEdit ? '<button type="button" class="m-fsb-ico-sm m-fsb-top-left" id="m-fs-tx-edit" aria-label="Ubah transaksi">' + BILL_EDIT_ROW_SVG + '</button>' : '') +
        '<button type="button" class="m-fsb-ico-sm m-fsb-paid-close" id="m-fst-back" aria-label="Tutup">' + BILL_CLOSE_SVG + '</button>' +
        '<div class="m-fsb-hero-logo is-pop" aria-hidden="true">' + icoHtml + '</div>' +
        '<div class="m-fsb-amt is-paid-amt pv">' + fmtTxHeroHtml(tx.amt, isIn) + '</div>' +
        '<h2 class="m-fsb-ok-title">' + escH(copy.title) + '</h2>' +
        '<div class="m-fsb-ok-sub">' + copy.subHtml + '</div>' +
      '</div>' +
      '<div class="m-fsb-body ms-body">' +
        '<div class="m-fsb-tx4-card">' +
          '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + CAL_SVG + '</span><span class="m-fsb-tx4-lbl">Tanggal</span><span class="m-fsb-tx4-val">' + escH(fmtIndoFullDate(tx.d)) + '</span></div>' +
          '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + CLK_SVG + '</span><span class="m-fsb-tx4-lbl">Waktu</span><span class="m-fsb-tx4-val">' + escH(txDisplayTime(tx)) + '</span></div>' +
          '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + WLT_SVG + '</span><span class="m-fsb-tx4-lbl">Kartu</span><span class="m-fsb-tx4-val">' + escH(cardLbl) + '</span></div>' +
          '<div class="m-fsb-tx4-row"><span class="m-fsb-tx4-ico">' + TAG_SVG + '</span><span class="m-fsb-tx4-lbl">Kategori</span><span class="m-fsb-tx4-val is-cat-val">' + apkCatPillHtml(copy.catPill) + '</span></div>' +
        '</div>' +
        '<div class="m-fsb-acts-stack">' +
          (canEdit ? '<button type="button" class="m-fsb-btn-unpaid" id="m-fst-del">' + escH(copy.delLabel) + '</button>' : '') +
          '<button type="button" class="m-fsb-btn-close" id="m-fst-done">Tutup</button>' +
        '</div>' +
      '</div>';

    sheet.querySelector('#m-fst-back').onclick = closeApkTxFs;
    sheet.querySelector('#m-fst-done').onclick = closeApkTxFs;
    var editBtn = sheet.querySelector('#m-fs-tx-edit');
    if (editBtn) editBtn.onclick = function () { openApkTxEditInline(host, tx); };
    var delBtn = sheet.querySelector('#m-fst-del');
    if (delBtn) {
      delBtn.onclick = function () {
        openApkDelConfirmSheet('m-sheet-tx-del-confirm', {
          title: copy.delLabel,
          bodyHtml: 'Hapus transaksi <strong>' + escH(copy.rawName) + '</strong>? Nominal ini akan dihapus dari riwayat dan saldo kartu disesuaikan.',
          cancelLabel: 'Batal',
          confirmLabel: 'Ya, Hapus',
          onConfirm: function () {
            if (!P || !Array.isArray(P.tx)) return;
            if (typeof snap === 'function') snap('Sebelum hapus transaksi');
            P.tx = P.tx.filter(function (x) { return x && String(x.id) !== String(tx.id); });
            if (tx.scheduleKey && typeof S !== 'undefined') {
              delete S.paid[tx.scheduleKey];
              if (S.real) delete S.real[tx.scheduleKey];
            }
            if (typeof save === 'function') save();
            if (typeof renderAll === 'function') renderAll();
            closeApkTxFs();
            if (typeof showMobToast === 'function') showMobToast('Transaksi dihapus');
          }
        });
      };
    }
    host.classList.add('is-open', 'open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }
  window.openApkTxDetail = openApkTxDetail;

  /* ---------------- 5. Bind Delegation & Wrap Render Hooks ---------------- */
  function bindHomeDelegation() {
    var root = document.getElementById('mobile-app-shell');
    if (!root || root.__rkApkHomeBound) return;
    root.__rkApkHomeBound = true;
    root.addEventListener('click', function (ev) {
      var billRow = ev.target && ev.target.closest ? ev.target.closest('.m-cc-bill-row[data-mcc-bill]') : null;
      if (billRow) {
        ev.preventDefault();
        ev.stopPropagation();
        var item = lastHomeBills[billRow.getAttribute('data-mcc-bill')];
        if (item) openApkBillDetail(item);
        return;
      }
      var txRow = ev.target && ev.target.closest ? ev.target.closest('.m-cc-bill-row[data-mcc-tx]') : null;
      if (txRow) {
        ev.preventDefault();
        ev.stopPropagation();
        var tx = lastHomeTxs[txRow.getAttribute('data-mcc-tx')];
        if (tx) openApkTxDetail(tx);
      }
    });
  }

  function refreshHomeAll() {
    if (!isMobShell()) return;
    bindHomeDelegation();
    upgradeApkHero();
    renderApkUpcomingHome();
    renderApkRecentHome();
  }

  function wrapHooks() {
    ['renderMobRincian', 'renderMobileApp'].forEach(function (name) {
      if (typeof window[name] === 'function' && !window[name].__rkApkHomeWrapped) {
        var orig = window[name];
        var wrapped = function () {
          var r = orig.apply(this, arguments);
          refreshHomeAll();
          return r;
        };
        wrapped.__rkApkHomeWrapped = true;
        window[name] = wrapped;
      }
    });
    if (typeof window.renderMobUpcoming === 'function' && !window.renderMobUpcoming.__rkApkHomeWrapped) {
      var origUp = window.renderMobUpcoming;
      var wUp = function () {
        if (isMobShell()) { renderApkUpcomingHome(); return; }
        return origUp.apply(this, arguments);
      };
      wUp.__rkApkHomeWrapped = true;
      window.renderMobUpcoming = wUp;
    }
    if (typeof window.renderMobRecentTx === 'function' && !window.renderMobRecentTx.__rkApkHomeWrapped) {
      var origRc = window.renderMobRecentTx;
      var wRc = function (P) {
        if (isMobShell()) { renderApkRecentHome(P); return; }
        return origRc.apply(this, arguments);
      };
      wRc.__rkApkHomeWrapped = true;
      window.renderMobRecentTx = wRc;
    }
    if (typeof window.setShellMode === 'function' && !window.setShellMode.__rkApkHomeWrapped) {
      var origSet = window.setShellMode;
      var wSet = function (mode) {
        var r = origSet.apply(this, arguments);
        if (mode === 'mobile-app') refreshHomeAll();
        return r;
      };
      wSet.__rkApkHomeWrapped = true;
      window.setShellMode = wSet;
    }
  }

  function init() {
    wrapHooks();
    if (!window._rkApkHomeSyncEvBound) {
      window._rkApkHomeSyncEvBound = true;
      window.addEventListener('rk:state-synced', function () {
        if (!isMobShell()) return;
        refreshHomeAll();
      });
    }
    if (isMobShell()) refreshHomeAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { wrapHooks(); if (isMobShell()) refreshHomeAll(); });
})();
