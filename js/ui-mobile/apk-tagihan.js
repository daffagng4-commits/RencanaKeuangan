/**
 * APK v2 Tab Tagihan Module (Fase 4):
 * - 2 sub-tab: Jadwal Tagihan (#m-jad-v2) & Daftar Tagihan (#m-manage-items)
 * - Mode Kalender (tinggi sel seragam, bulan terkunci ketat di S.year) & Mode Daftar
 * - Kartu kategori berwarna (J_CARD_PALETTES), brand icon, status 3-tingkat rkBillDueStatus(), coretan jatuh tempo lunas
 * - Ketuk kartu / Catat Bayar -> #m-fs-bill (pilih kartu sumber dana & validasi saldo shake)
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var J_FULL_MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var J_SHORT_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var J_DOW_MON = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var J_CAL_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
  var J_LIST_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>';
  var J_PREV_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  var J_NEXT_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  var J_CARD_PALETTES = {
    'Tagihan rutin': ['#0F2958', '#1A4485'],
    Hiburan: ['#3A1858', '#60237F'],
    Investasi: ['#0F3D34', '#166353'],
    Kesehatan: ['#113D31', '#1D6B57'],
    Belanja: ['#4A2411', '#7A3E1D'],
    Langganan: ['#2B1F5C', '#46338A'],
    Pendidikan: ['#0E3651', '#19577D'],
    Lainnya: ['#1E293B', '#334155']
  };

  var jadState = { viewY: 2026, viewM: 11, mode: 'calendar', statusFilter: 'all', selectedIso: null, syncedYear: null };

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return !!(document.body && document.body.getAttribute('data-shell') === 'mobile-app');
  }

  function escJ(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtRpJ(n) {
    if (typeof rp === 'function') return rp(n);
    var v = Math.round(+n || 0);
    return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
  }

  function fmtShort(n) {
    return typeof mobFmtShort === 'function' ? mobFmtShort(n) : fmtRpJ(n);
  }

  function paletteFor(cat) {
    return J_CARD_PALETTES[cat] || J_CARD_PALETTES['Tagihan rutin'];
  }

  function syncYear() {
    var y = (typeof S !== 'undefined' && S.year) ? +S.year : 2026;
    if (jadState.syncedYear !== y) {
      jadState.syncedYear = y;
      jadState.viewY = y;
      var td = typeof todayISO === 'function' ? todayISO() : '';
      jadState.viewM = (td && +td.slice(0, 4) === y) ? (+td.slice(5, 7) - 1) : (typeof smEff === 'function' ? smEff() : 11);
      jadState.selectedIso = null;
    }
  }

  function resolvePaidCardLabel(key, y) {
    if (!S || !S.real || !S.real[key] || !S.real[key].tx) return '';
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (!P || !Array.isArray(P.tx)) return '';
    var tx = P.tx.find(function (t) { return t && String(t.id) === String(S.real[key].tx); });
    if (!tx || !tx.cardId) return '';
    var cards = typeof rkGetYearCards === 'function' ? rkGetYearCards(y) : [];
    var c = cards.find(function (x) { return String(x.id) === String(tx.cardId); });
    return c ? (c.alias || c.bank || '') : '';
  }

  function collectMonth(y, m) {
    var ym = y + '-' + String(m + 1).padStart(2, '0');
    var all = [];
    var byDate = {};
    var totalAmt = 0, paidAmt = 0, unpaidAmt = 0, paidCnt = 0, unpaidCnt = 0;
    var items = (typeof S !== 'undefined' && Array.isArray(S.items)) ? S.items : [];
    items.forEach(function (it) {
      if (!it || typeof occ !== 'function') return;
      occ(it, y).forEach(function (t) {
        var iso = typeof isoD === 'function' ? isoD(t) : '';
        if (!iso || iso.slice(0, 7) !== ym) return;
        var key = String(it.id) + '|' + iso;
        if (S.skip && S.skip[key]) return;
        var amt = typeof priceAt === 'function' ? priceAt(it, t) : (+it.price || 0);
        var paid = !!(S.paid && S.paid[key]);
        totalAmt += amt;
        if (paid) { paidAmt += amt; paidCnt++; }
        else { unpaidAmt += amt; unpaidCnt++; }
        var row = {
          it: it,
          iso: iso,
          day: parseInt(iso.slice(8, 10), 10),
          key: key,
          amt: amt,
          paid: paid,
          cardLabel: paid ? resolvePaidCardLabel(key, y) : '',
          cycleLabel: typeof every === 'function' && typeof effectiveCycle === 'function' ? every(effectiveCycle(it)) : 'tiap bulan'
        };
        all.push(row);
        byDate[iso] = byDate[iso] || [];
        byDate[iso].push(row);
      });
    });
    all.sort(function (a, b) { return a.iso < b.iso ? -1 : (a.iso > b.iso ? 1 : 0); });
    return { all: all, byDate: byDate, totalAmt: totalAmt, paidAmt: paidAmt, unpaidAmt: unpaidAmt, paidCnt: paidCnt, unpaidCnt: unpaidCnt };
  }

  function renderApkJadwalV2() {
    if (!isMobShell()) return;
    var root = document.querySelector('#mobile-app-shell #m-jad-v2');
    if (!root) return;
    syncYear();

    var y = jadState.viewY;
    var m = jadState.viewM;
    var data = collectMonth(y, m);
    var tdIso = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var canPrev = m > 0;
    var canNext = m < 11;

    if (jadState.selectedIso && (!data.byDate[jadState.selectedIso] || jadState.mode !== 'calendar')) {
      jadState.selectedIso = null;
    }

    var totalCnt = data.paidCnt + data.unpaidCnt;
    var heroHtml =
      '<div class="m-jad-hero">' +
        '<div class="m-jad-hero-left">' +
          '<span class="m-jad-hero-lbl">Tagihan Bulanan · ' + escJ(J_SHORT_MON[m] + ' ' + y) + '</span>' +
          '<div class="m-jad-hero-amt-row"><strong class="m-jad-hero-amt pv">' + escJ(fmtRpJ(data.totalAmt)) + '</strong><span class="m-jad-hero-per">/bln</span></div>' +
        '</div>' +
        '<div class="m-jad-view-toggle" role="group" aria-label="Tampilan jadwal">' +
          '<button type="button" class="m-jad-vt-btn' + (jadState.mode === 'calendar' ? ' is-active' : '') + '" data-jmode="calendar" aria-label="Mode Kalender">' + J_CAL_SVG + '</button>' +
          '<button type="button" class="m-jad-vt-btn' + (jadState.mode === 'list' ? ' is-active' : '') + '" data-jmode="list" aria-label="Mode Daftar">' + J_LIST_SVG + '</button>' +
        '</div>' +
      '</div>';

    var stripHtml =
      '<div class="m-jad-stat-strip" role="group" aria-label="Filter status tagihan">' +
        '<button type="button" class="m-jad-sp-pill' + (jadState.statusFilter === 'all' ? ' is-active' : '') + '" data-jstat="all">Semua <strong class="pv">' + totalCnt + '</strong></button>' +
        '<button type="button" class="m-jad-sp-pill is-unpaid' + (jadState.statusFilter === 'unpaid' ? ' is-active' : '') + '" data-jstat="unpaid">Belum · <span class="pv">' + escJ(fmtShort(data.unpaidAmt)) + '</span> (' + data.unpaidCnt + ')</button>' +
        '<button type="button" class="m-jad-sp-pill is-paid' + (jadState.statusFilter === 'paid' ? ' is-active' : '') + '" data-jstat="paid">✓ Lunas · <span class="pv">' + escJ(fmtShort(data.paidAmt)) + '</span> (' + data.paidCnt + ')</button>' +
      '</div>';

    var navHtml =
      '<div class="m-jad-cal-nav">' +
        '<h3 class="m-jad-cal-mon">' + escJ(J_FULL_MON[m] + ' ' + y) + '</h3>' +
        '<div class="m-jad-cal-arrows">' +
          '<button type="button" class="m-jad-arrow" id="m-jad-prev-m" aria-label="Bulan sebelumnya"' + (canPrev ? '' : ' disabled aria-disabled="true"') + '>' + J_PREV_SVG + '</button>' +
          '<button type="button" class="m-jad-arrow" id="m-jad-next-m" aria-label="Bulan berikutnya"' + (canNext ? '' : ' disabled aria-disabled="true"') + '>' + J_NEXT_SVG + '</button>' +
        '</div>' +
      '</div>';

    var midHtml;
    if (jadState.mode === 'calendar') {
      var firstDowMon0 = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
      var dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      var cells = [];
      for (var e = 0; e < firstDowMon0; e++) cells.push('<div class="m-jad-day-pad" aria-hidden="true"></div>');
      for (var d = 1; d <= dim; d++) {
        var isoCell = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        var dayBills = data.byDate[isoCell] || [];
        var hasBills = dayBills.length > 0;
        var allDone = hasBills && dayBills.every(function (b) { return b.paid; });
        var cls = 'm-jad-day' + (hasBills ? ' has-bill' : '') + (jadState.selectedIso === isoCell ? ' is-selected' : '') + (isoCell === tdIso ? ' is-today' : '') + (allDone ? ' is-all-paid' : '');
        var inner = '<span class="m-jad-day-num">' + d + '</span>';
        if (hasBills) {
          var lead = dayBills[0];
          var ico = typeof window.rkBrandIconHtml === 'function' ? window.rkBrandIconHtml(lead.it, 22) : (typeof window.apkSoftCatLogo === 'function' ? window.apkSoftCatLogo(lead.it.cat, 22) : '');
          inner += '<span class="m-jad-day-ico">' + ico +
            (dayBills.length > 1 ? '<span class="m-jad-day-plus">+' + (dayBills.length - 1) + '</span>' : '') +
            (allDone ? '<span class="m-jad-day-done" aria-label="Semua lunas">✓</span>' : '') +
          '</span>';
        }
        cells.push('<button type="button" class="' + cls + '" data-jday="' + isoCell + '">' + inner + '</button>');
      }
      midHtml = '<div class="m-jad-cal-card">' + navHtml +
        '<div class="m-jad-dows" aria-hidden="true">' + J_DOW_MON.map(function (dw) { return '<span>' + dw + '</span>'; }).join('') + '</div>' +
        '<div class="m-jad-cal-grid">' + cells.join('') + '</div></div>';
    } else {
      midHtml = '<div class="m-jad-list-nav">' + navHtml + '</div>';
    }

    var rawVis = (jadState.mode === 'calendar' && jadState.selectedIso) ? (data.byDate[jadState.selectedIso] || []).slice() : data.all.slice();
    var vis = rawVis.filter(function (b) {
      if (jadState.statusFilter === 'unpaid') return !b.paid;
      if (jadState.statusFilter === 'paid') return b.paid;
      return true;
    });
    var shownTotal = vis.reduce(function (s, b) { return s + b.amt; }, 0);
    var secLeft = jadState.selectedIso ? (parseInt(jadState.selectedIso.slice(8, 10), 10) + ' ' + J_FULL_MON[m] + ' ' + y) : ('Semua ' + J_FULL_MON[m] + ' ' + y);

    var cardsHtml = !vis.length
      ? '<div class="m-jad-empty"><p>' + (totalCnt === 0 ? ('Belum ada jadwal tagihan di ' + J_FULL_MON[m] + ' ' + y + '.') : 'Tidak ada tagihan pada filter ini.') + '</p></div>'
      : '<div class="m-jad-cards-list">' + vis.map(function (b) {
          var pal = paletteFor(b.it.cat);
          var dueSt = typeof rkBillDueStatus === 'function' ? rkBillDueStatus(b.iso, tdIso) : { relLabel: b.iso, state: 'upcoming' };
          var cdCls = b.paid ? 'is-paid' : (dueSt.state === 'overdue' ? 'is-late' : (dueSt.state === 'today' ? 'is-today' : 'is-soon'));
          var cdTxt = b.paid ? 'Lunas' : dueSt.relLabel;
          var ico = typeof window.rkBrandIconHtml === 'function' ? window.rkBrandIconHtml(b.it, 38) : (typeof window.apkSoftCatLogo === 'function' ? window.apkSoftCatLogo(b.it.cat, 38) : '');
          var dispNm = typeof window.rkCleanBrandDisplayName === 'function' ? window.rkCleanBrandDisplayName(b.it) : (b.it.name || 'Tagihan');
          var footDetail = b.paid ? (b.cardLabel || 'Tercatat lunas') : b.cycleLabel;
          return '<div class="m-jad-bcard' + (b.paid ? ' is-paid' : '') + '" role="button" tabindex="0" data-jcard="' + escJ(b.it.id) + '|' + b.iso + '" style="--jcard-g1:' + pal[0] + ';--jcard-g2:' + pal[1] + '">' +
            '<div class="m-jad-bc-top">' +
              '<div class="m-jad-bc-left">' +
                '<span class="m-jad-bc-ico" aria-hidden="true">' + ico + '</span>' +
                '<div class="m-jad-bc-id"><div class="m-jad-bc-name">' + escJ(dispNm) + '</div><div class="m-jad-bc-cat">' + escJ(b.it.cat || 'Tagihan rutin') + '</div></div>' +
              '</div>' +
              '<div class="m-jad-bc-right"><strong class="m-jad-bc-amt pv">' + escJ(fmtRpJ(b.amt)) + '</strong><span class="m-jad-bc-cd ' + cdCls + '">' + escJ(cdTxt) + '</span></div>' +
            '</div>' +
            '<div class="m-jad-bc-bot">' +
              '<span class="m-jad-bc-meta"><span class="m-jad-bc-due">Jatuh Tempo · Tgl ' + b.day + '</span> · ' + escJ(footDetail) + '</span>' +
              '<button type="button" class="m-jad-bc-cta' + (b.paid ? ' is-paid' : '') + '" data-jcard="' + escJ(b.it.id) + '|' + b.iso + '">' + (b.paid ? '✓ Lunas' : '✓ Catat Bayar') + '</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';

    root.innerHTML = heroHtml + stripHtml + midHtml +
      '<section class="m-jad-cards-sec"><div class="m-jad-sec-hd"><div class="m-jad-sec-left"><span class="m-jad-sec-title">' + escJ(secLeft) + '</span></div>' +
      '<strong class="m-jad-sec-total pv">' + escJ(fmtRpJ(shownTotal)) + '</strong></div>' + cardsHtml + '</section>';

    root.querySelectorAll('[data-jmode]').forEach(function (btn) {
      btn.onclick = function () { jadState.mode = btn.getAttribute('data-jmode'); if (jadState.mode === 'list') jadState.selectedIso = null; renderApkJadwalV2(); };
    });
    root.querySelectorAll('[data-jstat]').forEach(function (btn) {
      btn.onclick = function () { jadState.statusFilter = btn.getAttribute('data-jstat'); renderApkJadwalV2(); };
    });
    var prevBtn = root.querySelector('#m-jad-prev-m');
    var nextBtn = root.querySelector('#m-jad-next-m');
    if (prevBtn) prevBtn.onclick = function () { if (jadState.viewM > 0) { jadState.viewM--; jadState.selectedIso = null; renderApkJadwalV2(); } };
    if (nextBtn) nextBtn.onclick = function () { if (jadState.viewM < 11) { jadState.viewM++; jadState.selectedIso = null; renderApkJadwalV2(); } };
    root.querySelectorAll('[data-jday]').forEach(function (btn) {
      btn.onclick = function () {
        var iso = btn.getAttribute('data-jday');
        jadState.selectedIso = jadState.selectedIso === iso ? null : iso;
        renderApkJadwalV2();
      };
    });
    root.querySelectorAll('.m-jad-bcard[data-jcard]').forEach(function (cardEl) {
      var open = function () {
        var ps = (cardEl.getAttribute('data-jcard') || '').split('|');
        var it = (S.items || []).find(function (x) { return x && String(x.id) === String(ps[0]); });
        if (it && typeof window.openApkBillDetail === 'function') {
          window.openApkBillDetail({
            id: it.id,
            iso: ps[1],
            name: it.name,
            cat: it.cat || 'Tagihan rutin',
            price: typeof priceAt === 'function' ? priceAt(it, Date.parse(ps[1] + 'T00:00:00Z')) : (+it.price || 0),
            rawItem: it
          });
        }
      };
      cardEl.onclick = open;
    });
  }

  window.rkApkJadwalRender = renderApkJadwalV2;
  window.rkOpenApkBillForm = function () {
    if (typeof MOB_STATE !== 'undefined') MOB_STATE.jadwalSub = 'add';
    if (typeof switchMobileTab === 'function') switchMobileTab('jadwal');
  };

  function wrapHooks() {
    if (typeof window.renderMobJadwal === 'function' && !window.renderMobJadwal.__rkApkJadWrapped) {
      var orig = window.renderMobJadwal;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        if (isMobShell()) renderApkJadwalV2();
        return r;
      };
      wrapped.__rkApkJadWrapped = true;
      window.renderMobJadwal = wrapped;
    }
    if (typeof window.renderMobileApp === 'function' && !window.renderMobileApp.__rkApkJadWrapped) {
      var origM = window.renderMobileApp;
      var wM = function () {
        var r = origM.apply(this, arguments);
        if (isMobShell()) renderApkJadwalV2();
        return r;
      };
      wM.__rkApkJadWrapped = true;
      window.renderMobileApp = wM;
    }
  }

  function init() {
    wrapHooks();
    if (isMobShell()) renderApkJadwalV2();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { wrapHooks(); if (isMobShell()) renderApkJadwalV2(); });
})();
