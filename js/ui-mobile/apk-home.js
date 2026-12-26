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
    var tot = cards.reduce(function (s, c) {
      return c.active === false ? s : (s + curCardBal(c, yr, P));
    }, 0);
    if (subEl) subEl.textContent = cards.length + ' kartu · Total ' + fmtRpH(tot);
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
    var curHeroBal = cards.length
      ? cards.reduce(function (s, c) { return c.active === false ? s : (s + curCardBal(c, y, P)); }, 0)
      : (P && typeof kasBal === 'function' ? kasBal(P).bal : (typeof S !== 'undefined' ? (+S.saldo || 0) : 0));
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

  /* ---------------- 3. Bottom Sheet Detail Tagihan (#m-fs-bill) ---------------- */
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
    return host;
  }

  function closeApkBillFs() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return;
    var host = ms.querySelector('#m-fs-bill');
    if (host) host.classList.remove('is-open', 'open');
    var csh = ms.querySelector('#m-sheet-bill-cards');
    if (csh) csh.classList.remove('open');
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
        '<div class="ms-head"><strong style="font-size:0.94rem">Pilih Kartu Sumber Dana</strong>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="m-bc-close">Tutup</button></div>' +
        '<div class="ms-body" id="m-bc-list" style="gap:8px"></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) {
        if (ev.target === sh || ev.target.closest('#m-bc-close')) sh.classList.remove('open');
      });
    }
    var list = sh.querySelector('#m-bc-list');
    var price = Math.max(0, Math.round(+billCtx.price || 0));
    list.innerHTML = cards.length
      ? cards.map(function (c) {
          var bal = curCardBal(c, yr, P);
          var insuff = bal < price;
          var sel = String(billCtx.selectedCardId || '') === String(c.id);
          return '<button type="button" class="m-sc-row m-bc-row' + (insuff ? ' is-insufficient' : '') + (sel ? ' is-selected' : '') + '" data-bc-id="' + escH(c.id) + '" style="width:100%;text-align:left;cursor:pointer">' +
            cardThumb(c, 'm-sc-thumb') +
            '<div class="m-sc-meta"><div class="m-sc-name">' + escH(c.alias || c.bank || 'Kartu Debit') + '</div>' +
            '<div class="m-sc-sub">' + escH(typeof fmtCardSubline === 'function' ? fmtCardSubline(c) : c.bank) + (insuff ? ' · Saldo kurang' : '') + '</div></div>' +
            '<div class="m-sc-bal pv">' + escH(fmtRpH(bal)) + '</div></button>';
        }).join('')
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
        sh.classList.remove('open');
        renderApkBillFs();
      });
    });
    sh.classList.add('open');
  }

  function renderApkBillFs() {
    var host = ensureBillHost();
    if (!host || !billCtx) return;
    var sheet = host.querySelector('#m-fsb-sheet');
    if (!sheet) return;
    var key = String(billCtx.id) + '|' + billCtx.iso;
    var yr = +(String(billCtx.iso || '').slice(0, 4)) || (typeof S !== 'undefined' ? +S.year : 2026);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(yr).filter(function (c) { return c.active !== false; });
    var isPaid = !!(typeof S !== 'undefined' && S.paid && S.paid[key]);
    var td = typeof todayISO === 'function' ? todayISO() : '';
    var st = typeof rkBillDueStatus === 'function'
      ? rkBillDueStatus(billCtx.iso, td)
      : { diff: 0, relLabel: billCtx.iso, apkActionCls: '' };

    var selCard = cards.find(function (c) { return String(c.id) === String(billCtx.selectedCardId || ''); }) || null;
    if (!isPaid && !selCard && cards.length) {
      var firstRich = cards.find(function (c) { return curCardBal(c, yr, P) >= (+billCtx.price || 0); });
      if (firstRich) { selCard = firstRich; billCtx.selectedCardId = firstRich.id; }
    }

    var paidCardLbl = '—';
    if (isPaid && S.real && S.real[key] && S.real[key].tx && P && Array.isArray(P.tx)) {
      var pTx = P.tx.find(function (x) { return x && String(x.id) === String(S.real[key].tx); });
      if (pTx && pTx.cardId) {
        var pC = yearCards(yr).find(function (c) { return String(c.id) === String(pTx.cardId); });
        if (pC) paidCardLbl = pC.alias || pC.bank || 'Kartu';
      }
    }

    var itObj = billCtx.rawItem || { id: billCtx.id, name: billCtx.name, cat: billCtx.cat };
    var dispNm = cleanName(itObj) || billCtx.name || 'Tagihan';

    sheet.innerHTML =
      '<div class="ms-handle"></div>' +
      '<div class="m-fsb-hd">' +
        '<button type="button" class="m-fsb-back" id="m-fsb-back" aria-label="Tutup">' + BACK_SVG + '</button>' +
        '<div class="m-fsb-htitle">' + (isPaid ? 'Pembayaran Berhasil!' : 'Detail Tagihan') + '</div>' +
        '<div style="width:36px"></div>' +
      '</div>' +
      '<div class="m-fsb-body" style="padding:14px 18px 20px;display:flex;flex-direction:column;gap:14px;flex:1;overflow-y:auto">' +
        '<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:8px 0">' +
          brandIcon(itObj, 50) +
          '<div style="font-size:1.05rem;font-weight:800;color:var(--text-primary)">' + escH(dispNm) + '</div>' +
          '<div class="pv" style="font-size:1.55rem;font-weight:800;letter-spacing:-0.03em;color:var(--text-primary)">' + escH(fmtRpH(billCtx.price)) + '</div>' +
          '<div class="m-ba-due' + (st.apkActionCls ? (' ' + st.apkActionCls) : '') + '">' + escH(isPaid ? ('Lunas · ' + fmtShortDayMon(billCtx.iso)) : (st.relLabel + ' · ' + fmtShortDayMon(billCtx.iso))) + '</div>' +
        '</div>' +
        '<div class="m-fs-tx-card">' +
          '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Kategori</span><span class="m-fs-tx-val">' + escH(billCtx.cat || 'Tagihan rutin') + '</span></div>' +
          '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Jatuh Tempo</span><span class="m-fs-tx-val">' + escH(fmtShortDayMon(billCtx.iso) + ' ' + yr) + '</span></div>' +
          '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Sumber Dana</span><span class="m-fs-tx-val">' + escH(isPaid ? paidCardLbl : (selCard ? (selCard.alias || selCard.bank) : 'Pilih kartu')) + '</span></div>' +
        '</div>' +
        (!isPaid
          ? '<button type="button" class="m-sc-row" id="m-fsb-card-pick" style="width:100%;text-align:left;cursor:pointer">' +
              (selCard ? cardThumb(selCard, 'm-sc-thumb') : '') +
              '<div class="m-sc-meta"><div class="m-sc-name">' + escH(selCard ? (selCard.alias || selCard.bank) : 'Pilih Kartu Sumber Dana') + '</div>' +
              '<div class="m-sc-sub">' + escH(selCard ? ('Saldo ' + fmtRpH(curCardBal(selCard, yr, P))) : 'Ketuk untuk memilih kartu') + '</div></div>' +
              CHEV_R_SVG +
            '</button>'
          : '') +
      '</div>' +
      '<div class="m-fsb-foot" style="padding:12px 18px 18px;display:flex;flex-direction:column;gap:8px">' +
        (!isPaid
          ? '<button type="button" class="btn btn-primary" id="m-fsb-pay-btn" style="width:100%;min-height:48px;justify-content:center;font-weight:700">✓ Bayar Tagihan</button>' +
            '<button type="button" class="btn btn-secondary" id="m-fsb-edit-sched" style="width:100%;min-height:44px;justify-content:center">Ubah Harga / Jadwal</button>'
          : '<button type="button" class="btn btn-secondary" id="m-fsb-unpaid-btn" style="width:100%;min-height:44px;justify-content:center;color:var(--crimson)">Batalkan Lunas</button>' +
            '<button type="button" class="btn btn-primary" id="m-fsb-done-btn" style="width:100%;min-height:46px;justify-content:center">Selesai</button>') +
      '</div>';

    var back = sheet.querySelector('#m-fsb-back');
    if (back) back.onclick = closeApkBillFs;
    var done = sheet.querySelector('#m-fsb-done-btn');
    if (done) done.onclick = closeApkBillFs;
    var pickBtn = sheet.querySelector('#m-fsb-card-pick');
    if (pickBtn) pickBtn.onclick = openBillCardPicker;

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
          openBillCardPicker();
          return;
        }
        var bal = curCardBal(chosen, yr, P);
        var price = Math.max(0, Math.round(+billCtx.price || 0));
        if (bal < price) {
          payBtn.classList.remove('is-shaking');
          void payBtn.offsetWidth;
          payBtn.classList.add('is-shaking');
          if (typeof rkHaptic === 'function') try { rkHaptic('edge'); } catch (_) {}
          if (typeof showMobToast === 'function') showMobToast('Saldo kartu tidak cukup (' + fmtRpH(bal) + ')');
          return;
        }
        if (typeof snap === 'function') snap('Sebelum bayar ' + dispNm);
        var txId = typeof kid === 'function' ? kid('b') : ('b_' + Date.now());
        if (P && Array.isArray(P.tx)) {
          P.tx.push({
            id: txId,
            d: billCtx.iso,
            t: '-',
            amt: price,
            cat: billCtx.cat || 'Tagihan rutin',
            note: dispNm,
            cardId: chosen.id,
            billItemId: String(billCtx.id),
            scheduleKey: key,
            brandMode: (itObj && itObj.brandMode) || 'auto',
            brandOnlineDomain: (itObj && itObj.brandOnlineDomain) || ''
          });
        }
        S.paid[key] = 1;
        S.real = S.real || {};
        S.real[key] = { tx: txId };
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
      selectedCardId: item.selectedCardId || ''
    };
    var host = ensureBillHost();
    if (!host) return;
    renderApkBillFs();
    host.classList.add('is-open', 'open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }
  window.openApkBillDetail = openApkBillDetail;

  /* ---------------- 4. Bottom Sheet Detail Transaksi (#m-fs-tx) ---------------- */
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
    return host;
  }

  function closeApkTxFs() {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return;
    var host = ms.querySelector('#m-fs-tx');
    if (host) host.classList.remove('is-open', 'open');
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
  }
  window.closeApkTxFs = closeApkTxFs;

  function openApkTxDetail(tx) {
    if (!tx) return;
    txCtx = tx;
    var host = ensureTxHost();
    if (!host) return;
    var sheet = host.querySelector('#m-fst-sheet');
    var yr = parseInt(String(tx.d || '').slice(0, 4), 10) || (typeof S !== 'undefined' ? +S.year : 2026);
    var info = resolveTransfer(tx, yr);
    var isIn = tx.t === '+';
    var cards = yearCards(yr);
    var cardObj = tx.cardId ? cards.find(function (c) { return String(c.id) === String(tx.cardId); }) : null;
    var cardLbl = cardObj ? (cardObj.alias || cardObj.bank) : '—';
    var titleTxt = info.isTrf ? (info.fromName + ' → ' + info.toName) : (cleanName(tx) || tx.note || tx.cat || 'Transaksi');
    var amtTxt = info.isTrf ? fmtRpH(tx.amt) : ((isIn ? '+' : '-') + fmtRpH(tx.amt));
    var icoHtml = info.isTrf ? softCat('Pindah Saldo', 50) : (!tx.debt ? brandIcon(tx, 50) : softCat(typeof brDebtLogoKey === 'function' ? brDebtLogoKey(tx) : tx.cat, 50));

    sheet.innerHTML =
      '<div class="ms-handle"></div>' +
      '<div class="m-fsb-hd">' +
        '<button type="button" class="m-fsb-back" id="m-fst-back" aria-label="Tutup">' + BACK_SVG + '</button>' +
        '<div class="m-fsb-htitle">' + (info.isTrf ? 'Detail Pindah Saldo' : 'Detail Transaksi') + '</div>' +
        '<div style="width:36px"></div>' +
      '</div>' +
      '<div class="m-fsb-body" style="padding:14px 18px 20px;display:flex;flex-direction:column;gap:14px;flex:1;overflow-y:auto">' +
        '<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:8px 0">' +
          icoHtml +
          '<div style="font-size:1.05rem;font-weight:800;color:var(--text-primary)">' + escH(titleTxt) + '</div>' +
          '<div class="pv" style="font-size:1.55rem;font-weight:800;letter-spacing:-0.03em;color:' + (info.isTrf ? 'var(--text-primary)' : (isIn ? 'var(--apk-income, #0F52BA)' : 'var(--crimson, #DC2626)')) + '">' + escH(amtTxt) + '</div>' +
          '<div style="font-size:0.78rem;color:var(--text-muted)">' + escH(fmtShortDayMon(tx.d) + ' ' + yr) + '</div>' +
        '</div>' +
        '<div class="m-fs-tx-card">' +
          '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Kategori</span><span class="m-fs-tx-val">' + escH(info.isTrf ? 'Pindah Saldo' : (tx.cat || 'Lainnya')) + '</span></div>' +
          (info.isTrf
            ? '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Dari</span><span class="m-fs-tx-val">' + escH(info.fromName) + '</span></div>' +
              '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Ke</span><span class="m-fs-tx-val">' + escH(info.toName) + '</span></div>' +
              (info.adminFee > 0 ? '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Biaya Admin</span><span class="m-fs-tx-val pv">' + escH(fmtRpH(info.adminFee)) + '</span></div>' : '')
            : '<div class="m-fs-tx-row"><span class="m-fs-tx-lbl">Kartu</span><span class="m-fs-tx-val">' + escH(cardLbl) + '</span></div>') +
        '</div>' +
      '</div>' +
      '<div class="m-fsb-foot" style="padding:12px 18px 18px;display:flex;flex-direction:column;gap:8px">' +
        (!tx.ro ? '<button type="button" class="btn btn-secondary" id="m-fst-del" style="width:100%;min-height:44px;justify-content:center;color:var(--crimson)">Hapus Transaksi</button>' : '') +
        '<button type="button" class="btn btn-primary" id="m-fst-done" style="width:100%;min-height:46px;justify-content:center">Tutup</button>' +
      '</div>';

    sheet.querySelector('#m-fst-back').onclick = closeApkTxFs;
    sheet.querySelector('#m-fst-done').onclick = closeApkTxFs;
    var delBtn = sheet.querySelector('#m-fst-del');
    if (delBtn) {
      delBtn.onclick = function () {
        var P = typeof kasLinked === 'function' ? kasLinked() : null;
        if (!P || !Array.isArray(P.tx)) return;
        if (info.isTrf && info.groupId && typeof rkCancelTransferGroup === 'function') {
          rkCancelTransferGroup(info.groupId);
        } else {
          P.tx = P.tx.filter(function (x) { return x && String(x.id) !== String(tx.id); });
          if (tx.scheduleKey && typeof S !== 'undefined') {
            delete S.paid[tx.scheduleKey];
            if (S.real) delete S.real[tx.scheduleKey];
          }
        }
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
        closeApkTxFs();
        if (typeof showMobToast === 'function') showMobToast('Transaksi dihapus');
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
    if (isMobShell()) refreshHomeAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { wrapHooks(); if (isMobShell()) refreshHomeAll(); });
})();
