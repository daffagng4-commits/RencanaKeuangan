/**
 * Mode Aplikasi HP (PWA / Standalone): UI mandiri di #mobile-app-shell
 * yang merujuk pada mockup-mobile.html dan terhubung penuh ke js/core/* & Supabase (js/sync.js).
 */
'use strict';

var MOB_STATE = {
  tab: 'rincian',
  frame: null,
  cashRange: 'm',
  zoomRange: 'm',
  zoomWide: false,
  zoomTouch: 'scrub',
  zoomPin: null,
  cashExpand: false,
  wherePeriod: 'y',
  whereDir: '-',
  whereStyle: 'jar',
  whereMonth: null,
  whereLock: null,
  bsPeriod: 'y',
  txDir: 'all',
  kasSub: 'cards',
  kasType: '-',
  kasCat: 'Makanan',
  kasDebtKind: 'utang',
  kasFilterCat: 'all',
  kasFilterDir: 'all',
  kasSearch: '',
  jadwalSub: 'list',
  jadwalMonth: 'all',
  jadwalFilter: 'all',
  chipCtx: null,
  scenItemId: null,
  scenIso: '',
  scenMode: 'change_price',
  scenMonth: null,
  dismissedNotifs: null,
  itemSub: 'all',
  itemCat: 'Tagihan rutin',
  itemEditId: null,
  tripView: 'list',
  tripId: '',
  tripSub: 'ring',
  tripEditIt: null,
  tripEditBk: null,
  tripGoalEdit: false,
  tripOpenDays: {},
  tripExpandedItems: {},
  tripRingDisclosures: {},
  _tripSubScrollLeft: 0,
  _tripSubResetScroll: false,
  _tripSubCenterSmooth: false,
  tripModalMode: 'new',
  notifEnabled: true,
  notifHorizon: null,
  notifToday: true,
  notifSoon: true,
  notifLate: true,
  repKind: 'm',
  repExpanded: {},
};

var MOB_BANNER_DUE = null;
var mobToastTimer = null;
var mobNotifTimer = null;
var MOB_CAL_VIEW = {};

var RK_UPDATE_REPO = 'daffagng4-commits/RencanaKeuangan';
var RK_UPDATE_DL_PREFIX = 'https://github.com/' + RK_UPDATE_REPO + '/releases/download/';
var RK_UPDATE_META_URL = RK_UPDATE_DL_PREFIX + 'apk-latest/apk-meta.json';
var RK_UPDATE_WORKER_FALLBACK = 'https://rencana-bot.daffagng.workers.dev/api/apk-latest';
var RK_UPDATE_CHECK_LS = 'rk-apk-last-check';
var RK_UPDATE_INTERVAL_MS = 15 * 60 * 1000;
var RK_UPDATE_TIMEOUT_MS = 10000;
var RK_UPDATE_DIR = 'rk-update';
var RK_UPDATE_STALL_MS = 30000;
var RK_UPDATE_HASH_MAX_BYTES = 35 * 1024 * 1024;
var _rkUpdStallTimer = null;
var _rkUpdLastPaintAt = 0;
var _rkUpdRunSeq = 0;
var _rkUpdInFlightPaths = {};
var _rkColdStartUpdateChecked = false;
var _rkForceUpdateActive = false;
var _rkForceUpdateLocked = false;
var MOB_UPDATE_STATE = {
  checking: false,
  status: 'idle',
  phase: 'idle',
  message: '',
  info: null,
  checkedAt: 0,
  showSteps: false,
  progressBytes: 0,
  progressTotal: 0,
  progressPct: 0,
  indeterminate: false,
  downloadedPath: '',
  downloadedRun: 0,
  unverifiedNote: '',
};

function mobFmtCalLbl(ds) {
  if (!ds || !ISO_RE.test(ds)) return 'Pilih tanggal';
  return +ds.slice(8, 10) + ' ' + MON[+ds.slice(5, 7) - 1] + ' ' + ds.slice(0, 4);
}

function mobFmtShortDatePill(ds) {
  if (!ds || !ISO_RE.test(ds)) return 'Pilih tanggal';
  var yy = ds.slice(2, 4);
  var mon = (typeof MON !== 'undefined' && MON[+ds.slice(5, 7) - 1]) || '';
  return ((+ds.slice(8, 10)) + ' ' + mon + ' ' + yy).trim();
}

function mobDateFieldHtml(id, val, rightAlign, opts) {
  var v = ISO_RE.test(val || '') ? val : '';
  var isSheet = !!(opts && opts.sheet);
  var titleAttr = isSheet && opts.title ? ' data-pk-title="' + esc(opts.title) + '"' : '';
  var isShortApkPill = (id === 'm-kas-date' || id === 'm-item-start') && v && typeof document !== 'undefined' && document.body && document.body.dataset.shell === 'mobile-app';
  var initLbl = v ? (isShortApkPill ? mobFmtShortDatePill(v) : mobFmtCalLbl(v)) : 'Pilih tanggal';
  return (
    '<div class="picker-wrap">' +
    '<input type="hidden" id="' + esc(id) + '" value="' + esc(v) + '"' + (isSheet ? ' data-pk-sheet="1"' + titleAttr : '') + ' />' +
    '<button type="button" class="cal-trigger" id="' + esc(id) + '-trig" data-mcal-trig="' + esc(id) + '">' +
    '<span id="' + esc(id) + '-lbl">' + esc(initLbl) + '</span>' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
    '</button>' +
    (isSheet ? '' : '<div class="picker-popover' + (rightAlign ? ' align-right' : '') + '" id="' + esc(id) + '-cal"></div>') +
    '</div>'
  );
}

function mobSetDateVal(id, ds) {
  var inp = $(id), lbl = $(id + '-lbl');
  if (inp) inp.value = ds || '';
  if (lbl) {
    if ((id === 'm-kas-date' || id === 'm-item-start') && document.body.dataset.shell === 'mobile-app' && ds && ISO_RE.test(ds)) {
      lbl.textContent = mobFmtShortDatePill(ds);
    } else {
      lbl.textContent = ds ? mobFmtCalLbl(ds) : 'Pilih tanggal';
    }
  }
  if (ds && ISO_RE.test(ds)) MOB_CAL_VIEW[id] = { y: +ds.slice(0, 4), m: +ds.slice(5, 7) - 1 };
}

function mobCalMinDate(id) {
  if (id === 'm-kp-end' && $('m-kp-start') && ISO_RE.test($('m-kp-start').value)) {
    return $('m-kp-start').value;
  }
  return '';
}

function mobBuildCalParts(id) {
  var inp = $(id);
  if (!inp) return null;
  var tr = typeof mobActiveTrip === 'function' ? mobActiveTrip() : null;
  var isTripRangeCal = (id === 'm-it-day' || id === 'm-bk-start' || id === 'm-bk-end');
  var isYrLockedCal = (id === 'm-kas-date' || id === 'm-item-start');
  var ay = (typeof S !== 'undefined' && S && S.year) ? +S.year : +todayISO().slice(0, 4);
  var hasRng = isTripRangeCal && tr && typeof tripHasFullRange === 'function' && tripHasFullRange(tr);
  var minDate = isYrLockedCal ? (ay + '-01-01') : mobCalMinDate(id);
  var maxDate = isYrLockedCal ? (ay + '-12-31') : '';
  var today = todayISO(), cur = ISO_RE.test(inp.value) ? inp.value : (hasRng ? tr.start : (minDate && today < minDate ? minDate : (maxDate && today > maxDate ? maxDate : today)));
  var v = MOB_CAL_VIEW[id] || (hasRng && (cur < tr.start || cur > tr.end)
    ? { y: +tr.start.slice(0, 4), m: +tr.start.slice(5, 7) - 1 }
    : (isYrLockedCal
      ? { y: ay, m: cur.slice(0, 4) === String(ay) ? (+cur.slice(5, 7) - 1) : 0 }
      : (minDate && cur < minDate
        ? { y: +minDate.slice(0, 4), m: +minDate.slice(5, 7) - 1 }
        : { y: +cur.slice(0, 4), m: +cur.slice(5, 7) - 1 })));
  if (isYrLockedCal) {
    v.y = ay;
    v.m = Math.max(0, Math.min(11, +v.m || 0));
  }
  MOB_CAL_VIEW[id] = v;
  var first = new Date(Date.UTC(v.y, v.m, 1)).getUTCDay(),
    dim = new Date(Date.UTC(v.y, v.m + 1, 0)).getUTCDate(),
    cells = '';
  for (var i = 0; i < first; i++) cells += '<span></span>';
  for (var d = 1; d <= dim; d++) {
    var ds = v.y + '-' + pad2(v.m + 1) + '-' + pad2(d);
    var outRng = (hasRng && (ds < tr.start || ds > tr.end)) || (!!minDate && ds < minDate) || (!!maxDate && ds > maxDate);
    var cls = 'cal-day' + (ds === cur ? ' selected' : '') + (ds === today ? ' today' : '') + (outRng ? ' is-disabled' : '');
    cells += '<button type="button" class="' + cls + '" data-mcal-pick="' + esc(id) + '|' + ds + '"' + (outRng ? ' disabled aria-disabled="true"' : '') + '>' + d + '</button>';
  }
  var todayDisabled = (hasRng && (today < tr.start || today > tr.end)) || (!!minDate && today < minDate) || (!!maxDate && today > maxDate);
  var prevDis = isYrLockedCal && v.m <= 0 ? ' disabled aria-disabled="true"' : '';
  var nextDis = isYrLockedCal && v.m >= 11 ? ' disabled aria-disabled="true"' : '';
  var gridHtml =
    '<div class="cal-head"><button type="button" class="btn btn-secondary btn-sm" data-mcal-mv="' + esc(id) + '|-1"' + prevDis + ' aria-label="Bulan sebelumnya">‹</button>' +
    '<strong style="font-size:0.86rem">' + esc(FULL_MON[v.m] + ' ' + v.y) + '</strong>' +
    '<button type="button" class="btn btn-secondary btn-sm" data-mcal-mv="' + esc(id) + '|1"' + nextDis + ' aria-label="Bulan berikutnya">›</button></div>' +
    '<div class="cal-grid"><span class="cal-dow">Min</span><span class="cal-dow">Sen</span><span class="cal-dow">Sel</span><span class="cal-dow">Rab</span><span class="cal-dow">Kam</span><span class="cal-dow">Jum</span><span class="cal-dow">Sab</span>' + cells + '</div>';
  return {
    id: id,
    inp: inp,
    today: today,
    todayDisabled: todayDisabled,
    gridHtml: gridHtml,
    title: inp.getAttribute('data-pk-title') || 'Pilih tanggal',
  };
}

function mobCloseCalPopover(pop) {
  if (!pop) return;
  pop.classList.remove('open', 'is-cal-portal');
  pop.style.top = '';
  pop.style.left = '';
  pop.style.right = '';
  pop.style.bottom = '';
  pop.style.transformOrigin = '';
  if (pop._rkOrigParent && pop._rkOrigParent.isConnected && pop.parentNode !== pop._rkOrigParent) {
    pop._rkOrigParent.appendChild(pop);
  }
  pop._rkOrigParent = null;
  pop._rkTrigEl = null;
}

function mobCloseAllCalPopovers(exceptPop) {
  var root = $('mobile-app-shell');
  if (!root) return;
  root.querySelectorAll('.picker-popover.open, .picker-popover.is-cal-portal').forEach(function (p) {
    if (exceptPop && p === exceptPop) return;
    mobCloseCalPopover(p);
  });
}

function mobPositionCalPopover(pop, trigEl) {
  if (!pop || !trigEl || typeof trigEl.getBoundingClientRect !== 'function') return;
  var r = trigEl.getBoundingClientRect();
  if (!r || (r.width === 0 && r.height === 0)) return;
  var shell = document.querySelector('#mobile-app-shell .mob-shell');
  var inSheet = !!trigEl.closest('.modal-sheet');
  var vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 360;
  var vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 740;
  var hostRect = shell && typeof shell.getBoundingClientRect === 'function' ? shell.getBoundingClientRect() : null;
  var usePortal = inSheet || (hostRect && hostRect.width > 0);
  if (usePortal && shell) {
    if (pop.parentNode !== shell) {
      pop._rkOrigParent = pop.parentNode;
      shell.appendChild(pop);
    }
    pop._rkTrigEl = trigEl;
    pop.classList.add('is-cal-portal');
    var pad = 12;
    var isFull = vw <= 520 || (document.body && document.body.getAttribute('data-phone-frame') === 'full');
    var minX = isFull ? pad : (hostRect ? hostRect.left + pad : pad);
    var maxX = isFull ? (vw - pad) : (hostRect ? hostRect.right - pad : vw - pad);
    var minY = isFull ? pad : (hostRect ? hostRect.top + pad : pad);
    var maxY = isFull ? (vh - pad) : (hostRect ? hostRect.bottom - pad : vh - pad);
    var popW = Math.min(292, Math.max(220, (maxX - minX)));
    var popH = pop.offsetHeight || 286;
    var isRight = pop.classList.contains('align-right');
    var leftVp = isRight ? (r.right - popW) : r.left;
    if (leftVp + popW > maxX) leftVp = maxX - popW;
    if (leftVp < minX) leftVp = minX;
    var belowSpace = maxY - (r.bottom + 6);
    var aboveSpace = (r.top - 6) - minY;
    var openAbove = belowSpace < popH && aboveSpace > belowSpace;
    var topVp = openAbove ? Math.max(minY, r.top - 6 - popH) : Math.min(maxY - popH, r.bottom + 6);
    if (topVp < minY) topVp = minY;
    var refLeft = (!isFull && hostRect) ? hostRect.left : 0;
    var refTop = (!isFull && hostRect) ? hostRect.top : 0;
    pop.style.left = Math.round(leftVp - refLeft) + 'px';
    pop.style.right = 'auto';
    pop.style.top = Math.round(topVp - refTop) + 'px';
    pop.style.bottom = 'auto';
    pop.style.transformOrigin = (openAbove ? 'bottom ' : 'top ') + (isRight ? 'right' : 'left');
  }
}

function mobDrawCal(id) {
  var pop = $(id + '-cal');
  if (!pop) return;
  var p = mobBuildCalParts(id);
  if (!p) return;
  pop.innerHTML = p.gridHtml +
    (p.todayDisabled ? '' : '<div style="display:flex;justify-content:flex-start;margin-top:8px;padding-top:6px;border-top:1px solid var(--border-subtle)"><button type="button" class="badge b-ac" data-mcal-pick="' + esc(id) + '|' + p.today + '">Hari Ini</button></div>');
}

function mobDrawCalSheet(id) {
  var bodyEl = $('m-cal-sheet-body'), footEl = $('m-cal-sheet-foot'), titleEl = $('m-cal-sheet-title');
  var p = mobBuildCalParts(id);
  if (!bodyEl || !p) return;
  if (titleEl) titleEl.textContent = p.title;
  bodyEl.innerHTML = p.gridHtml;
  if (footEl) {
    footEl.innerHTML =
      '<button type="button" class="btn btn-secondary" data-mcal-pick="' + esc(id) + '|' + p.today + '"' + (p.todayDisabled ? ' disabled aria-disabled="true"' : '') + '>Hari ini</button>' +
      '<button type="button" class="btn btn-secondary" data-mcal-close="1">Batal</button>';
  }
}

function mobOpenCalSheet(id, trigEl) {
  var bd = $('m-cal-sheet-backdrop'), inp = $(id);
  if (!bd || !inp) return;
  document.querySelectorAll('#mobile-app-shell .picker-popover.open').forEach(function (p) { p.classList.remove('open'); });
  var tr = typeof mobActiveTrip === 'function' ? mobActiveTrip() : null;
  var isTripRangeCal = (id === 'm-it-day' || id === 'm-bk-start' || id === 'm-bk-end');
  if (isTripRangeCal && tr && typeof tripHasFullRange === 'function' && tripHasFullRange(tr)) {
    var curVal = inp.value || '';
    if (!curVal || curVal < tr.start || curVal > tr.end) {
      MOB_CAL_VIEW[id] = { y: +tr.start.slice(0, 4), m: +tr.start.slice(5, 7) - 1 };
    }
  }
  var minD = mobCalMinDate(id);
  if (minD && (!ISO_RE.test(inp.value) || inp.value < minD)) {
    MOB_CAL_VIEW[id] = { y: +minD.slice(0, 4), m: +minD.slice(5, 7) - 1 };
  }
  MOB_STATE._calSheetTrigger = trigEl || $(id + '-trig');
  clearTimeout(bd._mCloseT);
  bd.classList.remove('is-closing');
  mobDrawCalSheet(id);
  bd.setAttribute('data-cal-for', id);
  bd.setAttribute('aria-hidden', 'false');
  if (bd.offsetWidth > 0) void bd.offsetWidth;
  bd.classList.add('open');
  if (document.body) document.body.setAttribute('data-cal-sheet-open', '1');
}

function mobCloseCalSheet(restoreFocus) {
  var bd = $('m-cal-sheet-backdrop');
  if (!bd) return;
  var wasOpen = bd.classList.contains('open');
  bd.classList.remove('open', 'is-closing');
  bd.setAttribute('aria-hidden', 'true');
  bd.removeAttribute('data-cal-for');
  if (document.body) document.body.removeAttribute('data-cal-sheet-open');
  var trig = MOB_STATE._calSheetTrigger;
  MOB_STATE._calSheetTrigger = null;
  if (wasOpen && restoreFocus !== false && trig && trig.isConnected && typeof trig.focus === 'function') {
    try { trig.focus({ preventScroll: true }); } catch (e) { try { trig.focus(); } catch (e2) {} }
  }
}

var MOB_CAT_META = {
  Langganan: { hex: '#4F46E5', grad: ['#6366F1', '#4338CA'], svg: '<path d="M17 2l4 4-4 4" fill="none" stroke="#FEF08A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 13v1a4 4 0 0 1-4 4H3" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  Pendidikan: { hex: '#0891B2', grad: ['#06B6D4', '#0284C7'], svg: '<path d="M2 10l10-5 10 5-10 5-10-5z" fill="#FFFFFF"/><path d="M6 12.5v4.5c0 1.8 2.7 3 6 3s6-1.2 6-3v-4.5" fill="none" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>' },
  Investasi: { hex: '#0D9488', grad: ['#10B981', '#0284C7'], svg: '<rect x="5" y="13" width="3" height="6" rx="1" fill="#FDE047"/><rect x="10.5" y="9" width="3" height="10" rx="1" fill="#FFFFFF"/><rect x="16" y="5" width="3" height="14" rx="1" fill="#A7F3D0"/><path d="M5 10l5-4 4 3 5-5" fill="none" stroke="#FDE047" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  'Tagihan rutin': { hex: '#2563EB', grad: ['#3B82F6', '#4F46E5'], svg: '<path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" fill="#FDE047" stroke="#FFFFFF" stroke-width="1.3" stroke-linejoin="round"/>' },
  Tagihan: { hex: '#2563EB', grad: ['#3B82F6', '#4F46E5'], svg: '<path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" fill="#FDE047" stroke="#FFFFFF" stroke-width="1.3" stroke-linejoin="round"/>' },
  Kesehatan: { hex: '#059669', grad: ['#10B981', '#0D9488'], svg: '<path d="M12 3.5l7 3v5c0 4.6-3 8.1-7 9.5-4-1.4-7-4.9-7-9.5v-5l7-3z" fill="#FFFFFF" fill-opacity="0.94"/><path d="M12 8v7M8.5 11.5h7" stroke="#EF4444" stroke-width="2.4" stroke-linecap="round"/>' },
  Hiburan: { hex: '#9333EA', grad: ['#A855F7', '#EC4899'], svg: '<rect x="3.5" y="6" width="17" height="12" rx="3" fill="#FFFFFF" fill-opacity="0.92"/><polygon points="10,9.5 16,12.5 10,15.5" fill="#9333EA"/><circle cx="18" cy="7" r="2.3" fill="#FACC15"/>' },
  Makanan: { hex: '#EA580C', grad: ['#F97316', '#EAB308'], svg: '<path d="M4 12h16c0 4.5-3.4 7.5-8 7.5S4 16.5 4 12z" fill="#FFFFFF"/><path d="M8 8.5c0-1.3 1-1.8 1-3M12 8.5c0-1.3 1-1.8 1-3M16 8.5c0-1.3 1-1.8 1-3" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>' },
  'Makan & Minum': { hex: '#EA580C', grad: ['#F97316', '#EAB308'], svg: '<path d="M4 12h16c0 4.5-3.4 7.5-8 7.5S4 16.5 4 12z" fill="#FFFFFF"/><path d="M8 8.5c0-1.3 1-1.8 1-3M12 8.5c0-1.3 1-1.8 1-3M16 8.5c0-1.3 1-1.8 1-3" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>' },
  Transport: { hex: '#0284C7', grad: ['#0EA5E9', '#2563EB'], svg: '<rect x="6" y="4" width="12" height="12" rx="3" fill="#FFFFFF"/><rect x="8.5" y="6.5" width="7" height="4" rx="1" fill="#0284C7"/><circle cx="9.5" cy="13.5" r="1.2" fill="#0284C7"/><circle cx="14.5" cy="13.5" r="1.2" fill="#0284C7"/>' },
  Transportasi: { hex: '#0284C7', grad: ['#0EA5E9', '#2563EB'], svg: '<rect x="6" y="4" width="12" height="12" rx="3" fill="#FFFFFF"/><rect x="8.5" y="6.5" width="7" height="4" rx="1" fill="#0284C7"/><circle cx="9.5" cy="13.5" r="1.2" fill="#0284C7"/><circle cx="14.5" cy="13.5" r="1.2" fill="#0284C7"/>' },
  Belanja: { hex: '#D97706', grad: ['#F59E0B', '#D97706'], svg: '<path d="M6 8h12l-1 11H7L6 8z" fill="#FFFFFF" fill-opacity="0.94"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>' },
  Penginapan: { hex: '#4F46E5', grad: ['#6366F1', '#3B82F6'], svg: '<path d="M3 18v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 14h18" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>' },
  Gaji: { hex: '#16A34A', grad: ['#16A34A', '#65A30D'], svg: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.5" fill="#ECFDF5"/><circle cx="12" cy="12" r="2.8" fill="#16A34A"/><path d="M17 4.5l2.5-1.5M20 7.5l2 0" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>' },
  Bonus: { hex: '#D97706', grad: ['#F59E0B', '#E11D48'], svg: '<path d="M12 3.5l2.5 5.1 5.6.8-4.1 4 1 5.6L12 16.3 7 19l1-5.6-4.1-4 5.6-.8L12 3.5z" fill="#FFFFFF" fill-opacity="0.96"/><circle cx="18.5" cy="5.5" r="1.7" fill="#FDE047"/>' },
  Freelance: { hex: '#7C3AED', grad: ['#8B5CF6', '#4F46E5'], svg: '<rect x="4.5" y="5.5" width="15" height="10" rx="2" fill="#FFFFFF" fill-opacity="0.95"/><rect x="7" y="8" width="10" height="5" rx="1" fill="#7C3AED"/><path d="M9.5 10.5h5" stroke="#FDE047" stroke-width="1.8" stroke-linecap="round"/><path d="M2.5 18h19" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>' },
  Usaha: { hex: '#EA580C', grad: ['#F97316', '#DC2626'], svg: '<path d="M4 10.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-8.5" fill="#FFFFFF" fill-opacity="0.95"/><path d="M3 10.5l1.6-5h14.8l1.6 5a2.2 2.2 0 0 1-2.2 2.3H5.2A2.2 2.2 0 0 1 3 10.5z" fill="#FEF08A"/><rect x="9.5" y="14.5" width="5" height="6" rx="1" fill="#EA580C"/>' },
  Hadiah: { hex: '#DB2777', grad: ['#EC4899', '#F43F5E'], svg: '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2" fill="#FFFFFF" fill-opacity="0.95"/><rect x="3.5" y="7.5" width="17" height="3.5" rx="1.2" fill="#FFFFFF"/><path d="M12 7.5V20" stroke="#FDE047" stroke-width="2.4"/><path d="M12 7.5c-1.2-2.6-4.5-2.6-4.5-.6 0 1.4 2.2 1.6 4.5.6 2.3 1 4.5.8 4.5-.6 0-2-3.3-2-4.5.6z" fill="#FDE047"/>' },
  Refund: { hex: '#0284C7', grad: ['#06B6D4', '#2563EB'], svg: '<path d="M4.5 11.5a7.5 7.5 0 1 1 2.2 5.3" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M4.5 6.5v5h5" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.6" fill="#FDE047"/>' },
  Transfer: { hex: '#0D9488', grad: ['#14B8A6', '#0284C7'], svg: '<path d="M5 9h14M15 5l4 4-4 4M19 15H5M9 11l-4 4 4 4" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' },
  Utang: { hex: '#DC2626', grad: ['#F43F5E', '#BE123C'], svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M15 16.5h3" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/>' },
  'Bayar Utang': { hex: '#DC2626', grad: ['#F43F5E', '#BE123C'], svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M15 16.5h3" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/>' },
  Piutang: { hex: '#0D9488', grad: ['#0D9488', '#047857'], svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M16.5 15v3M15 16.5h3" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/>' },
  'Terima Piutang': { hex: '#0D9488', grad: ['#0D9488', '#047857'], svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M16.5 15v3M15 16.5h3" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/>' },
  'Gaji & Pemasukan': { hex: '#16A34A', grad: ['#16A34A', '#65A30D'], svg: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.5" fill="#ECFDF5"/><circle cx="12" cy="12" r="2.8" fill="#16A34A"/><path d="M17 4.5l2.5-1.5M20 7.5l2 0" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>' },
  Pemasukan: { hex: '#16A34A', grad: ['#16A34A', '#65A30D'], svg: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.5" fill="#ECFDF5"/><circle cx="12" cy="12" r="2.8" fill="#16A34A"/><path d="M17 4.5l2.5-1.5M20 7.5l2 0" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>' },
  'Tabungan perjalanan': { hex: '#0284C7', grad: ['#38BDF8', '#0284C7'], svg: '<path d="M12 3l8 6-8 12L4 9l8-6z" fill="#FFFFFF" fill-opacity="0.92"/><circle cx="12" cy="10" r="2.2" fill="#0284C7"/>' },
  Lainnya: { hex: '#64748B', grad: ['#64748B', '#475569'], svg: '<circle cx="8" cy="12" r="1.8" fill="#FFFFFF"/><circle cx="12" cy="12" r="1.8" fill="#FFFFFF"/><circle cx="16" cy="12" r="1.8" fill="#FFFFFF"/>' },
};

function mobFmtShort(n) {
  var v = Number(n) || 0,
    a = Math.abs(v),
    s = v < 0 ? '-' : '';
  if (a >= 1e9) return s + (a / 1e9).toFixed(a % 1e9 === 0 ? 0 : 1).replace('.', ',') + 'M';
  if (a >= 1e6) return s + (a / 1e6).toFixed(a % 1e6 === 0 ? 0 : 1).replace('.', ',') + 'jt';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'rb';
  return String(Math.round(v));
}

function mobGetCatMeta(cat) {
  if (MOB_CAT_META[cat]) return MOB_CAT_META[cat];
  var hex = typeof catColor === 'function' ? catColor(cat) : '#2563EB';
  return { hex: hex, grad: [hex, '#1E293B'], svg: '<circle cx="12" cy="12" r="5" fill="#FFFFFF" fill-opacity="0.92"/>' };
}

function mobCatLogo(cat, size) {
  var sz = size || 26,
    m = mobGetCatMeta(cat || 'Tagihan rutin'),
    c0 = m.grad ? m.grad[0] : m.hex,
    c1 = m.grad ? m.grad[1] : m.hex,
    ico = Math.round(sz * 0.64);
  return (
    '<span class="cat-logo" style="width:' + sz + 'px;height:' + sz + 'px;background:linear-gradient(135deg,' +
    c0 + ',' + c1 + ');" title="' + esc(cat || 'Lainnya') + '">' +
    '<svg width="' + ico + '" height="' + ico + '" viewBox="0 0 24 24" aria-hidden="true">' + m.svg + '</svg></span>'
  );
}

function mobTripCatMapped(c) {
  var m = { Makanan: 'Makan & Minum', Makan: 'Makan & Minum', Transport: 'Transportasi', 'Tiket & Tour': 'Hiburan', Penginapan: 'Tagihan rutin', Belanja: 'Belanja', Persiapan: 'Kesehatan', Lainnya: 'Tagihan rutin' };
  return m[c] || 'Tagihan rutin';
}

function mobFmtShortCal(ds) {
  if (!ds || ds.length < 10) return '—';
  return +ds.slice(8, 10) + ' ' + MON[+ds.slice(5, 7) - 1];
}

function mobEnsureActiveTripChipVisible(smooth) {
  var nav = $('m-trip-subnav');
  if (!nav) return;
  var active = nav.querySelector('.p-chip.active');
  if (!active) return;
  var cw = nav.clientWidth || 0;
  var sw = nav.scrollWidth || 0;
  if (!(sw > cw && cw > 0)) return;
  var cLeft = active.offsetLeft || 0;
  var cWidth = active.offsetWidth || 0;
  var cRight = cLeft + cWidth;
  var vLeft = nav.scrollLeft || 0;
  var vRight = vLeft + cw;
  if (cLeft >= vLeft && cRight <= vRight) return;
  var target = Math.max(0, Math.min(sw - cw, Math.round(cLeft - (cw - cWidth) / 2)));
  var reduceMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var behavior = smooth && !reduceMotion ? 'smooth' : 'auto';
  if (typeof nav.scrollTo === 'function') {
    try {
      nav.scrollTo({ left: target, behavior: behavior });
    } catch (e) {
      nav.scrollLeft = target;
    }
  } else {
    nav.scrollLeft = target;
  }
  MOB_STATE._tripSubScrollLeft = target;
}

function mobPreserveScroll(fn) {
  var mm = $('m-main');
  var sy = typeof window !== 'undefined' ? (window.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0) : 0;
  var mTop = mm ? mm.scrollTop : 0;
  var oldNav = $('m-trip-subnav');
  var prevNavLeft = oldNav ? oldNav.scrollLeft : (MOB_STATE._tripSubScrollLeft || 0);
  fn();
  if (mm && mTop) mm.scrollTop = mTop;
  if (sy > 0 && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    try { window.scrollTo(0, sy); } catch (e) {}
  }
  var newNav = $('m-trip-subnav');
  if (newNav && !MOB_STATE._tripSubResetScroll && prevNavLeft > 0 && newNav.scrollLeft === 0) {
    newNav.scrollLeft = prevNavLeft;
  }
}

function mobOpenExternalUrl(rawUrl) {
  var u = typeof safeHref === 'function' ? safeHref(rawUrl) : '';
  if (!u) {
    showMobToast('Tautan tidak valid');
    return false;
  }
  var br = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser;
  if (rkIsCapacitorNative() && br && typeof br.open === 'function') {
    Promise.resolve(br.open({ url: u })).catch(function () {
      try { window.open(u, '_blank', 'noopener,noreferrer'); } catch (e) {}
    });
    return true;
  }
  try {
    window.open(u, '_blank', 'noopener,noreferrer');
  } catch (e) {}
  return true;
}

var MOB_WA_URL_MAX = 1800;
var MOB_XL_LOAD_TIMEOUT_MS = 15000;
var MOB_XL_DATA = null;
var MOB_XL_BUSY = false;

function mobLoadXlsxWithTimeout() {
  if (typeof loadXlsx !== 'function') return Promise.reject(new Error('Pustaka Excel tidak tersedia.'));
  var ms = (typeof MOB_XL_LOAD_TIMEOUT_MS === 'number' && MOB_XL_LOAD_TIMEOUT_MS > 0) ? MOB_XL_LOAD_TIMEOUT_MS : 15000;
  var tid;
  var tout = new Promise(function (_, reject) {
    tid = setTimeout(function () {
      reject(new Error('Waktu muat pustaka Excel habis (' + Math.round(ms / 1000) + ' dtk). Periksa koneksi internet.'));
    }, ms);
  });
  return Promise.race([Promise.resolve(loadXlsx()), tout]).then(
    function (X) { clearTimeout(tid); return X; },
    function (err) { clearTimeout(tid); throw err; }
  );
}

function mobHasNonWinAnsi(s) {
  return typeof tripHasNonWinAnsi === 'function' ? tripHasNonWinAnsi(s) : false;
}

function mobTripHasNonWinAnsi(P) {
  return typeof tripPdfHasNonWinAnsi === 'function' ? tripPdfHasNonWinAnsi(P) : false;
}

function mobWrapPdfText(str, maxW, bold) {
  return typeof tripWrapPdfText === 'function' ? tripWrapPdfText(str, maxW, bold) : [String(str == null ? '' : str).trim() || ''];
}

function mobSafePdfFilename(name) {
  return typeof tripSafePdfFilename === 'function' ? tripSafePdfFilename(name) : 'itinerary-perjalanan.pdf';
}

function mobSetXlBusy(busy) {
  MOB_XL_BUSY = !!busy;
  if ($('m-btn-trip-xl')) $('m-btn-trip-xl').disabled = MOB_XL_BUSY;
  if ($('m-btn-trip-tpl')) $('m-btn-trip-tpl').disabled = MOB_XL_BUSY;
}

function mobItemShade(cat, idx) {
  var base = mobGetCatMeta(cat).hex || '#2563EB';
  if (!idx) return base;
  var opac = Math.max(0.45, 0.92 - idx * 0.14);
  return base + Math.round(opac * 255).toString(16).padStart(2, '0');
}

function mobPaintSlider(el) {
  if (!el) return;
  var min = Number(el.min || 0), max = Number(el.max || 100), val = Number(el.value || 0);
  var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  el.style.setProperty('--pct', Math.max(0, Math.min(100, pct)).toFixed(1) + '%');
}

function mobPaintAllSliders(scope) {
  (scope || $('mobile-app-shell') || document).querySelectorAll('.modern-slider').forEach(mobPaintSlider);
}

function syncMobDesktopSwitchVisibility() {
  var isNat = typeof isNativeShellEnv === 'function' && isNativeShellEnv();
  if (typeof document !== 'undefined' && document.body) {
    if (isNat) document.body.setAttribute('data-native-shell', '1');
    else document.body.removeAttribute('data-native-shell');
  }
  var extBar = $('m-ext-web-bar');
  if (extBar) extBar.hidden = isNat;
  var setCard = $('m-card-settings-desktop');
  if (setCard) setCard.hidden = isNat;
}

function initMobDragSliders(scope) {
  var root = scope || $('mobile-app-shell');
  if (!root) return;
  root.querySelectorAll('.pill-slider, .card-slider').forEach(function (el) {
    if (el.id === 'm-kpi-slider') return;
    if (el.dataset.dragInit === '1') return;
    el.dataset.dragInit = '1';
    var isDown = false, startX = 0, scrollStart = 0, moved = 0;
    el.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      isDown = true; moved = 0; startX = e.clientX; scrollStart = el.scrollLeft;
    });
    window.addEventListener('mousemove', function (e) {
      if (!isDown) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = Math.abs(dx); el.classList.add('is-dragging'); }
      el.scrollLeft = scrollStart - dx;
    });
    window.addEventListener('mouseup', function () {
      if (!isDown) return;
      isDown = false;
      el.classList.remove('is-dragging');
      if (moved > 5) {
        var sup = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
        el.addEventListener('click', sup, { capture: true, once: true });
        setTimeout(function () { el.removeEventListener('click', sup, { capture: true }); }, 60);
      }
      moved = 0;
    });
    el.addEventListener('wheel', function (e) {
      if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  });
}

function showMobToast(msg, undo, opts) {
  var box = $('m-toast-box');
  if (box) {
    var hasActM = !!(opts && opts.action && typeof opts.action.onClick === 'function');
    var clearMobT = function () {
      clearTimeout(mobToastTimer);
      mobToastTimer = null;
    };
    var closeMobT = function () {
      clearMobT();
      box._mobToastPaused = false;
      box._mobToastRem = 0;
      box.classList.remove('show', 'has-undo', 'has-action', 'is-success');
    };
    var startMobT = function (ms) {
      clearMobT();
      box._mobToastRem = Math.max(0, ms);
      box._mobToastStart = Date.now();
      box._mobToastPaused = false;
      mobToastTimer = setTimeout(closeMobT, box._mobToastRem);
    };
    if (!box._rkMobToastTimerHelpers) {
      box._rkMobToastTimerHelpers = {
        pause: function () {
          if (!box.classList.contains('show') || box._mobToastPaused || !mobToastTimer) return;
          box._mobToastPaused = true;
          var elapsed = Date.now() - (box._mobToastStart || Date.now());
          box._mobToastRem = Math.max(50, (box._mobToastRem || 0) - elapsed);
          clearMobT();
        },
        resume: function () {
          if (!box.classList.contains('show') || !box._mobToastPaused) return;
          startMobT(box._mobToastRem);
        },
      };
      box.addEventListener('mouseenter', box._rkMobToastTimerHelpers.pause);
      box.addEventListener('focusin', box._rkMobToastTimerHelpers.pause);
      box.addEventListener('touchstart', box._rkMobToastTimerHelpers.pause, { passive: true });
      box.addEventListener('mouseleave', box._rkMobToastTimerHelpers.resume);
      box.addEventListener('focusout', function (ev) {
        if (!ev || !ev.relatedTarget || !box.contains(ev.relatedTarget)) box._rkMobToastTimerHelpers.resume();
      });
      box.addEventListener('touchend', box._rkMobToastTimerHelpers.resume);
    }
    box.classList.remove('has-undo', 'has-action', 'is-success');
    if (hasActM) {
      var lblM = opts.action.label || 'Lihat';
      box.innerHTML =
        '<span class="m-toast-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>' +
        '<span class="m-toast-msg">' + esc(msg) + '</span>' +
        '<button type="button" class="m-toast-act" data-toast-act="1" data-label="' + esc(lblM) + '" aria-label="' + esc(lblM) + '"></button>' +
        '<button type="button" class="m-toast-close" data-toast-close="1" data-label="✕" aria-label="Tutup"></button>';
      box.classList.add('has-action');
      if (opts.tone === 'success') box.classList.add('is-success');
      var actBtnM = box.querySelector('[data-toast-act]');
      if (actBtnM) {
        actBtnM.onclick = function () {
          var fnM = opts.action.onClick;
          closeMobT();
          if (typeof fnM === 'function') fnM();
        };
      }
      var clsBtnM = box.querySelector('[data-toast-close]');
      if (clsBtnM) clsBtnM.onclick = closeMobT;
    } else if (typeof undo === 'function') {
      box.innerHTML = '<span>' + esc(msg) + '</span><button type="button" class="m-toast-undo">Urungkan</button>';
      box.classList.add('has-undo');
      var uBtn = box.querySelector('.m-toast-undo');
      if (uBtn) {
        uBtn.onclick = function () {
          closeMobT();
          undo();
        };
      }
    } else {
      box.textContent = msg;
    }
    box.classList.add('show');
    var durM = hasActM ? ((opts && opts.duration) || 7000) : (typeof undo === 'function' ? 8000 : 2000);
    startMobT(durM);
  } else if (typeof toast === 'function') {
    toast(msg, undo, opts);
  }
}

function mobOpenSheet(id) {
  var el = $(id);
  if (!el) return;
  clearTimeout(el._mCloseT);
  clearTimeout(el._mSnapT);
  el.hidden = false;
  if (el.hasAttribute('hidden')) el.removeAttribute('hidden');
  el.classList.remove('is-closing', 'is-dragging');
  var sh = el.querySelector('.modal-sheet');
  if (sh) { sh.style.transform = ''; sh.style.transition = ''; }
  el.style.opacity = '';
  el.style.transition = '';
  if (el.offsetWidth > 0) void el.offsetWidth;
  el.classList.add('open');
  if (typeof window.rkSyncMobModalLock === 'function') window.rkSyncMobModalLock();
  if (typeof rkSyncSegPills === 'function') rkSyncSegPills(el, false);
}

function mobCloseSheet(id) {
  var el = $(id);
  if (!el) return;
  clearTimeout(el._mSnapT);
  if (typeof window.rkCleanupClosedSheet === 'function') window.rkCleanupClosedSheet(id);
  if (id === 'm-sheet-trip') {
    mobCloseCalSheet(false);
    mobCloseAllCalPopovers();
  }
  if (id === 'm-sheet-trip-xl') MOB_XL_DATA = null;
  var red = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
  var wasOpen = el.classList.contains('open') && el.offsetWidth > 0 && !red;
  el.classList.remove('open', 'is-dragging');
  if (typeof window.rkSyncMobModalLock === 'function') window.rkSyncMobModalLock();
  var sh = el.querySelector('.modal-sheet');
  if (wasOpen) {
    el.classList.add('is-closing');
    if (sh) { sh.style.transform = ''; sh.style.transition = ''; }
    el.style.opacity = '';
    el.style.transition = '';
    clearTimeout(el._mCloseT);
    el._mCloseT = setTimeout(function () { el.classList.remove('is-closing'); }, 250);
  } else {
    el.classList.remove('is-closing');
    if (sh) { sh.style.transform = ''; sh.style.transition = ''; }
    el.style.opacity = '';
    el.style.transition = '';
  }
  if (id === 'm-sheet-actual') {
    var retFocusM = MOB_STATE._tripActReturnFocus;
    MOB_STATE._tripActReturnFocus = null;
    MOB_STATE.tripActTarget = null;
    if (retFocusM && retFocusM.isConnected && typeof retFocusM.focus === 'function') {
      try { retFocusM.focus({ preventScroll: true }); } catch (e) { try { retFocusM.focus(); } catch (e2) {} }
    }
  }
}

function mobSyncRateReadHints() {
  if (typeof tripSyncRateReadEl !== 'function') return;
  if ($('m-kp-rate-read')) tripSyncRateReadEl($('m-kp-rate-read'), $('m-kp-rate') && $('m-kp-rate').value, $('m-kp-cur') && $('m-kp-cur').value);
  if ($('m-xl-rate-read')) tripSyncRateReadEl($('m-xl-rate-read'), $('m-xl-rate') && $('m-xl-rate').value, $('m-xl-cur') && $('m-xl-cur').value);
}

function mobSyncActualPreview() {
  var tgt = MOB_STATE.tripActTarget, tr = typeof mobActiveTrip === 'function' ? mobActiveTrip() : null;
  if (!tgt || !tr) return;
  var arr = tgt.kind === 'bk' ? (tr.bk || []) : (tr.it || []);
  var x = arr.find(function (o) { return o && o.id === tgt.id; });
  if (!x) return;
  if (typeof tripSyncActualDialogLive === 'function') {
    tripSyncActualDialogLive(tr, x, tgt.kind === 'bk', 'm-act');
  }
}

function mobOpenActualSheet(kind, itemId, triggerEl) {
  var tr = typeof mobActiveTrip === 'function' ? mobActiveTrip() : null;
  if (!tr) return;
  var isBk = kind === 'bk';
  var arr = isBk ? (tr.bk || []) : (tr.it || []);
  var x = arr.find(function (o) { return o && o.id === itemId; });
  if (!x || (typeof tripItemHasActualBtn === 'function' ? !tripItemHasActualBtn(x, isBk) : (!isBk && x.pay === 'on'))) return;
  MOB_STATE.tripActTarget = { kind: kind, id: itemId };
  MOB_STATE._tripActReturnFocus = triggerEl || null;
  if (typeof tripSetupActualDialog === 'function') {
    tripSetupActualDialog(tr, x, isBk, 'm-act', true);
  }
  mobOpenSheet('m-sheet-actual');
  if ($('m-act-ax') && typeof $('m-act-ax').focus === 'function') {
    try { $('m-act-ax').focus({ preventScroll: true }); } catch (e) { try { $('m-act-ax').focus(); } catch (e2) {} }
  }
}

function mobDefaultFrame() {
  if (MOB_STATE.frame) return MOB_STATE.frame;
  var standalone = false;
  try {
    standalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (typeof navigator !== 'undefined' && navigator.standalone === true) ||
      window.innerWidth <= 520;
  } catch (e) {}
  return standalone ? 'full' : '360';
}

function setMobPhoneFrame(mode) {
  MOB_STATE.frame = mode;
  if (document.body) document.body.setAttribute('data-phone-frame', mode);
  document.querySelectorAll('#m-phone-preview-bar [data-mpframe]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-mpframe') === mode);
  });
  if (typeof rkSyncMobNavLayout === 'function') rkSyncMobNavLayout(true);
}

function unmountMobileShell() {
  if (typeof window !== 'undefined' && typeof window._rkPtrReset === 'function') window._rkPtrReset();
  var root = $('mobile-app-shell');
  if (root) root.innerHTML = '';
  if (document.body) document.body.removeAttribute('data-phone-frame');
}

var _rkInRefreshRender = false;

function syncMobileCloudUI() {
  if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return;
  var u = typeof sbUser !== 'undefined' ? sbUser : null;
  var nextUid = u && u.id ? String(u.id) : '';
  if (!_rkInRefreshRender && MOB_STATE._lastCloudUid && MOB_STATE._lastCloudUid !== nextUid) {
    if (typeof window !== 'undefined' && typeof window._rkPtrReset === 'function') window._rkPtrReset();
  }
  MOB_STATE._lastCloudUid = nextUid;
  var du = typeof rkDisplayUser === 'function'
    ? rkDisplayUser(u)
    : { loggedIn: !!u, name: u ? 'Pengguna' : 'XXX', initial: u ? 'P' : '' };
  if (typeof USER_NAME !== 'undefined') USER_NAME = du.name;
  var av = $('m-acct-btn') && $('m-acct-btn').querySelector('.av-circle');
  if (av) av.classList.toggle('anon', !du.loggedIn);
  var popAv = $('m-menu-acct') && $('m-menu-acct').querySelector('.ap-av');
  if (popAv) popAv.classList.toggle('anon', !du.loggedIn);
  if ($('m-acct-ini')) $('m-acct-ini').textContent = du.initial;
  if ($('m-pop-acct-ini')) $('m-pop-acct-ini').textContent = du.initial;
  if ($('m-user-name')) $('m-user-name').innerHTML = 'Halo, <b>' + esc(du.name) + '</b>';
  if ($('m-pop-user-name')) $('m-pop-user-name').textContent = 'Halo, ' + du.name;
  var lbl = $('m-sync-lbl'), setSt = $('m-set-acct-status');
  var isSchemaBlk = typeof syncSchemaBlocked !== 'undefined' && !!syncSchemaBlocked;
  var ban = $('m-sync-banner');
  if (ban) {
    ban.hidden = !isSchemaBlk;
    if (isSchemaBlk) {
      ban.innerHTML =
        '<div class="m-sync-banner-title">Data cloud dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi agar tidak ada data yang hilang.</div>' +
        '<div class="m-sync-banner-sub">Buka <strong>Pengaturan &rarr; Cek pembaruan</strong> untuk memperbarui aplikasi.</div>';
    } else {
      ban.textContent = '';
    }
  }
  var statusTxt = '● Mode Lokal', statusCol = 'var(--text-muted)';
  if (isSchemaBlk) {
    statusTxt = '! Perlu pembaruan aplikasi (sinkron dijeda)';
    statusCol = 'var(--crimson)';
  } else if (typeof sb !== 'undefined' && sb) {
    if (u) {
      statusTxt = '● Sinkron Cloud (' + (u.email || du.name) + ')';
      statusCol = 'var(--emerald)';
    } else {
      statusTxt = '○ Belum Masuk Cloud';
      statusCol = 'var(--amber)';
    }
  }
  if (lbl) {
    lbl.textContent = isSchemaBlk ? '! Perlu pembaruan' : (u ? '● Sinkron Cloud' : (typeof sb !== 'undefined' && sb ? '○ Belum Masuk' : '● Mode Lokal'));
    lbl.style.color = statusCol;
  }
  if (setSt) {
    setSt.textContent = statusTxt;
    setSt.style.color = statusCol;
  }
  if ($('m-set-open-acct')) $('m-set-open-acct').textContent = u ? 'Kelola' : 'Masuk';
  var priv = document.body && document.body.classList.contains('privacy-mode');
  if (document.body) document.body.classList.toggle('privacy-on', !!priv);
  var pbtn = $('m-btn-privacy');
  if (pbtn) {
    pbtn.classList.toggle('on', !!priv);
    pbtn.setAttribute('aria-pressed', priv ? 'true' : 'false');
    pbtn.title = priv ? 'Mode Privasi: AKTIF (ketuk untuk tampilkan)' : 'Kaburkan Nominal';
    var morph = pbtn.querySelector('.rk-morph-icon');
    if (morph) {
      morph.classList.toggle('is-morphed', !!priv);
    } else {
      var pic = pbtn.querySelector('svg');
      if (pic) {
        pic.innerHTML = priv
          ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
          : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
      }
    }
  }
}

/* Pacifico (Vernon Adams), SIL Open Font License 1.1 */
var RK_WM_VIEWBOX = '0 0 132.92 31.78';
var RK_WM_GLYPHS = [
  'M33.84 22.96Q34.30 22.96 34.57 23.40Q34.84 23.83 34.84 24.58L34.84 24.58Q34.84 25.99 34.16 26.82L34.16 26.82Q32.43 28.90 30.67 30.04Q28.90 31.17 26.49 31.17L26.49 31.17Q24.15 31.17 22.51 29.91Q20.88 28.65 19.40 25.59L19.40 25.59Q18.21 23.14 17.53 21.97Q16.84 20.80 16.18 20.30Q15.51 19.80 14.54 19.69L14.54 19.69Q14.40 20.44 13.71 24.44L13.71 24.44Q13.42 26.24 13.35 26.64L13.35 26.64Q12.99 28.83 11.91 30.00Q10.83 31.17 8.64 31.17L8.64 31.17Q6.22 31.17 4.37 29.75Q2.52 28.33 1.51 25.79Q0.50 23.25 0.50 20.01L0.50 20.01Q0.50 13.96 2.61 9.57Q4.71 5.18 8.51 2.86Q12.31 0.54 17.28 0.54L17.28 0.54Q20.73 0.54 23.07 1.58Q25.41 2.62 26.55 4.46Q27.68 6.30 27.68 8.60L27.68 8.60Q27.68 10.62 26.73 12.54Q25.77 14.47 23.86 15.94Q21.96 17.42 19.22 18.14L19.22 18.14Q20.95 18.61 21.88 19.65Q22.82 20.70 23.76 22.71L23.76 22.71Q24.76 24.87 25.75 25.88Q26.74 26.89 28.04 26.89L28.04 26.89Q29.19 26.89 30.24 26.11Q31.28 25.34 32.86 23.47L32.86 23.47Q33.30 22.96 33.84 22.96L33.84 22.96ZM8.60 25.05L9.57 19.65Q8.35 19.65 7.90 19.08Q7.45 18.50 7.45 17.78L7.45 17.78Q7.45 16.92 8.01 16.41Q8.56 15.91 9.28 15.91L9.28 15.91L10.18 15.91Q10.76 12.38 11.26 9.82L11.26 9.82Q11.73 7.48 14.29 7.48L14.29 7.48Q16.34 7.48 16.34 9.32L16.34 9.32Q16.34 9.72 16.30 9.93L16.30 9.93L15.22 15.91Q17.17 15.80 18.77 14.97Q20.37 14.14 21.33 12.67Q22.28 11.19 22.28 9.32L22.28 9.32Q22.28 7.05 20.73 5.76Q19.18 4.46 16.20 4.46L16.20 4.46Q12.67 4.46 10.02 6.21Q7.38 7.95 5.90 11.39Q4.42 14.83 4.42 19.76L4.42 19.76Q4.42 22.06 4.89 23.72Q5.36 25.38 6.04 26.20Q6.73 27.03 7.34 27.03L7.34 27.03Q7.81 27.03 8.11 26.56Q8.42 26.10 8.60 25.05L8.60 25.05Z',
  'M47.76 22.96Q48.23 22.96 48.50 23.40Q48.77 23.83 48.77 24.58L48.77 24.58Q48.77 26.02 48.09 26.82L48.09 26.82Q46.76 28.44 44.33 29.80Q41.90 31.17 39.12 31.17L39.12 31.17Q35.34 31.17 33.26 29.12Q31.17 27.07 31.17 23.50L31.17 23.50Q31.17 21.02 32.21 18.88Q33.26 16.74 35.11 15.48Q36.96 14.22 39.30 14.22L39.30 14.22Q41.39 14.22 42.65 15.46Q43.91 16.70 43.91 18.82L43.91 18.82Q43.91 21.31 42.13 23.09Q40.35 24.87 36.10 25.92L36.10 25.92Q37.00 27.57 39.52 27.57L39.52 27.57Q41.14 27.57 43.21 26.44Q45.28 25.30 46.79 23.47L46.79 23.47Q47.22 22.96 47.76 22.96L47.76 22.96ZM38.69 17.74Q37.36 17.74 36.44 19.29Q35.52 20.84 35.52 23.04L35.52 23.04L35.52 23.11Q37.65 22.60 38.87 21.60Q40.10 20.59 40.10 19.26L40.10 19.26Q40.10 18.57 39.72 18.16Q39.34 17.74 38.69 17.74L38.69 17.74Z',
  'M48.91 31.17Q47.54 31.17 46.99 29.73Q46.43 28.29 46.43 25.12L46.43 25.12Q46.43 20.44 47.76 16.23L47.76 16.23Q48.08 15.19 48.82 14.70Q49.56 14.22 50.89 14.22L50.89 14.22Q51.61 14.22 51.90 14.40Q52.19 14.58 52.19 15.08L52.19 15.08Q52.19 15.66 51.65 17.67L51.65 17.67Q51.29 19.11 51.07 20.19Q50.86 21.27 50.71 22.86L50.71 22.86Q51.90 19.76 53.38 17.82Q54.85 15.87 56.27 15.04Q57.70 14.22 58.88 14.22L58.88 14.22Q61.22 14.22 61.22 16.56L61.22 16.56Q61.22 17.96 60.43 21.63L60.43 21.63Q59.75 24.76 59.75 25.77L59.75 25.77Q59.75 27.21 60.79 27.21L60.79 27.21Q61.51 27.21 62.50 26.33Q63.49 25.45 65.15 23.47L65.15 23.47Q65.58 22.96 66.12 22.96L66.12 22.96Q66.59 22.96 66.86 23.40Q67.13 23.83 67.13 24.58L67.13 24.58Q67.13 26.02 66.44 26.82L66.44 26.82Q64.90 28.72 63.11 29.95Q61.33 31.17 59.06 31.17L59.06 31.17Q57.23 31.17 56.29 30.11Q55.36 29.05 55.36 27.03L55.36 27.03Q55.36 26.02 55.86 23.43L55.86 23.43Q56.33 21.16 56.33 20.30L56.33 20.30Q56.33 19.72 55.93 19.72L55.93 19.72Q55.46 19.72 54.62 20.93Q53.77 22.14 52.89 24.12Q52.01 26.10 51.47 28.29L51.47 28.29Q51.07 29.98 50.55 30.58Q50.03 31.17 48.91 31.17L48.91 31.17Z',
  'M100.35 22.96Q100.82 22.96 101.09 23.40Q101.36 23.83 101.36 24.58L101.36 24.58Q101.36 25.99 100.68 26.82L100.68 26.82Q98.95 28.90 97.18 30.04Q95.42 31.17 93.01 31.17L93.01 31.17Q90.34 31.17 88.65 29.61Q86.96 28.04 85.48 24.73L85.48 24.73Q84.40 22.35 83.70 21.18Q83.00 20.01 82.32 19.53Q81.63 19.04 80.59 18.93L80.59 18.93L80.19 21.60Q79.44 26.74 77.26 29.01Q75.08 31.28 71.26 31.28L71.26 31.28Q68.78 31.28 66.85 30.07Q64.93 28.87 64.17 27.00L64.17 27.00Q63.92 26.35 63.92 25.59L63.92 25.59Q63.92 24.51 64.42 23.72Q64.93 22.93 65.72 22.93L65.72 22.93Q66.19 22.93 66.51 23.16Q66.84 23.40 67.12 23.97L67.12 23.97Q68.24 26.06 69.09 26.89Q69.93 27.72 71.19 27.72L71.19 27.72Q72.63 27.72 73.66 26.40Q74.68 25.09 75.12 22.35L75.12 22.35L75.62 18.93L75.04 18.93Q74.22 18.93 73.75 18.46Q73.28 18.00 73.28 17.17L73.28 17.17Q73.28 16.23 73.77 15.67Q74.25 15.12 74.97 15.12L74.97 15.12L76.16 15.12Q76.41 13.35 76.52 12.67L76.52 12.67L77.64 4.57Q76.70 4.46 75.87 4.46L75.87 4.46Q72.81 4.46 71.23 5.52Q69.64 6.58 69.64 8.56L69.64 8.56Q69.64 9.46 69.84 10.02Q70.04 10.58 70.36 11.26L70.36 11.26Q70.51 11.55 70.51 11.91L70.51 11.91Q70.51 12.70 69.77 13.30Q69.03 13.89 68.13 13.89L68.13 13.89Q66.98 13.89 66.44 12.88L66.44 12.88Q65.36 10.98 65.36 8.78L65.36 8.78Q65.36 6.51 66.60 4.64Q67.84 2.77 70.36 1.63Q72.88 0.50 76.59 0.50L76.59 0.50Q78.21 0.50 79.56 0.68Q80.91 0.86 82.53 1.36L82.53 1.36Q84.30 1.90 84.30 3.38L84.30 3.38Q84.30 5.36 82.60 5.36L82.60 5.36L81.20 15.04Q85.41 14.61 88.06 11.43Q90.70 8.24 92.47 2.77L92.47 2.77Q92.79 1.76 93.57 1.22Q94.34 0.68 95.53 0.68L95.53 0.68Q96.54 0.68 97.09 1.13Q97.65 1.58 97.65 2.41L97.65 2.41Q97.65 2.66 97.51 3.24L97.51 3.24Q95.71 9.18 92.36 12.67Q89.01 16.16 85.05 17.31L85.05 17.31Q86.42 17.64 87.30 18.28Q88.18 18.93 88.80 19.89Q89.41 20.84 90.20 22.53L90.20 22.53Q91.32 24.91 92.29 25.90Q93.26 26.89 94.56 26.89L94.56 26.89Q95.71 26.89 96.75 26.11Q97.80 25.34 99.38 23.47L99.38 23.47Q99.81 22.96 100.35 22.96L100.35 22.96Z',
  'M114.28 22.96Q114.75 22.96 115.02 23.40Q115.29 23.83 115.29 24.58L115.29 24.58Q115.29 26.02 114.60 26.82L114.60 26.82Q113.27 28.44 110.84 29.80Q108.41 31.17 105.64 31.17L105.64 31.17Q101.86 31.17 99.77 29.12Q97.68 27.07 97.68 23.50L97.68 23.50Q97.68 21.02 98.73 18.88Q99.77 16.74 101.63 15.48Q103.48 14.22 105.82 14.22L105.82 14.22Q107.91 14.22 109.17 15.46Q110.43 16.70 110.43 18.82L110.43 18.82Q110.43 21.31 108.65 23.09Q106.86 24.87 102.62 25.92L102.62 25.92Q103.52 27.57 106.04 27.57L106.04 27.57Q107.66 27.57 109.73 26.44Q111.80 25.30 113.31 23.47L113.31 23.47Q113.74 22.96 114.28 22.96L114.28 22.96ZM105.21 17.74Q103.88 17.74 102.96 19.29Q102.04 20.84 102.04 23.04L102.04 23.04L102.04 23.11Q104.16 22.60 105.39 21.60Q106.61 20.59 106.61 19.26L106.61 19.26Q106.61 18.57 106.23 18.16Q105.86 17.74 105.21 17.74L105.21 17.74Z',
  'M116.54 31.17Q114.92 31.17 113.90 29.68Q112.87 28.18 112.87 25.95L112.87 25.95Q112.87 23.25 113.23 21.00Q113.59 18.75 114.42 16.23L114.42 16.23Q114.78 15.15 115.43 14.68Q116.08 14.22 117.48 14.22L117.48 14.22Q118.27 14.22 118.58 14.47Q118.88 14.72 118.88 15.22L118.88 15.22Q118.88 15.51 118.49 17.17L118.49 17.17Q118.13 18.50 117.91 19.58L117.91 19.58Q117.19 23.36 117.19 24.62L117.19 24.62Q117.19 25.38 117.37 25.68Q117.55 25.99 117.95 25.99L117.95 25.99Q118.49 25.99 119.30 24.91Q120.11 23.83 121.03 21.63Q121.94 19.44 122.81 16.23L122.81 16.23Q123.10 15.15 123.69 14.68Q124.28 14.22 125.47 14.22L125.47 14.22Q126.30 14.22 126.62 14.41Q126.95 14.61 126.95 15.15L126.95 15.15Q126.95 16.05 126.05 20.08L126.05 20.08Q125.04 24.69 125.04 25.77L125.04 25.77Q125.04 26.46 125.33 26.83Q125.62 27.21 126.08 27.21L126.08 27.21Q126.80 27.21 127.79 26.33Q128.78 25.45 130.44 23.47L130.44 23.47Q130.87 22.96 131.41 22.96L131.41 22.96Q131.88 22.96 132.15 23.40Q132.42 23.83 132.42 24.58L132.42 24.58Q132.42 26.02 131.74 26.82L131.74 26.82Q130.19 28.72 128.41 29.95Q126.62 31.17 124.36 31.17L124.36 31.17Q122.63 31.17 121.82 29.84Q121.01 28.51 121.01 26.10L121.01 26.10Q120.40 28.54 119.17 29.86Q117.95 31.17 116.54 31.17L116.54 31.17Z',
];
// 9 jalur sumbu tengah (centerline) tulisan tangan Pacifico di dalam tubuh huruf (R:2, e:1, n:1, K:3, e:1, u:1)
var RK_WM_STROKES = [
  [
    { li: 0, d: 'M13.8 8.6Q12.2 18.2 10.2 27.2Q8.2 29.8 5.2 28.0Q2.2 24.8 2.4 19.6Q2.8 11.2 7.8 5.6Q12.6 1.8 18.4 2.4Q24.4 3.4 25.0 8.8Q25.2 14.2 18.2 17.0Q13.4 17.9 8.2 17.8', len: 91.89 },
    { li: 0, d: 'M14.2 17.8Q19.5 18.8 21.8 24.4Q24.0 29.2 27.6 29.0Q30.8 28.8 33.8 25.0', len: 26.05 },
  ],
  [
    { li: 1, d: 'M33.8 24.4Q39.2 23.6 41.6 20.8Q42.6 18.0 40.4 16.4Q37.4 15.2 34.8 18.4Q32.4 21.8 33.4 26.2Q34.8 29.6 39.4 29.4Q44.0 29.2 47.8 25.0', len: 45.4 },
  ],
  [
    { li: 2, d: 'M49.8 15.6Q48.0 22.8 48.8 29.2Q50.6 22.2 54.4 18.0Q58.6 15.0 58.6 19.2Q57.6 24.4 58.2 28.4Q59.6 30.2 62.6 28.2Q64.8 26.8 66.2 25.0', len: 51.64 },
  ],
  [
    { li: 3, d: 'M68.2 12.2Q66.8 7.8 69.2 4.6Q73.0 1.8 81.2 2.8Q79.6 11.5 78.0 21.2Q76.8 28.4 72.0 29.4Q67.6 29.6 65.8 25.0', len: 58.14 },
    { li: 3, d: 'M95.2 2.2Q92.6 10.6 86.2 15.2Q81.2 17.2 73.8 17.0', len: 28.72 },
    { li: 3, d: 'M81.2 17.4Q86.2 19.2 88.6 24.4Q90.8 29.2 94.4 29.0Q97.6 28.8 100.4 25.0', len: 25.83 },
  ],
  [
    { li: 4, d: 'M100.3 24.4Q105.7 23.6 108.1 20.8Q109.1 18.0 106.9 16.4Q103.9 15.2 101.3 18.4Q98.9 21.8 99.9 26.2Q101.3 29.6 105.9 29.4Q110.5 29.2 114.3 25.0', len: 45.4 },
  ],
  [
    { li: 5, d: 'M116.4 15.8Q114.4 23.0 115.6 28.2Q117.4 30.2 120.4 26.2Q123.2 21.8 124.8 15.8Q123.2 22.8 123.2 27.8Q124.2 30.0 127.6 28.2Q129.8 26.8 131.4 25.0', len: 52.11 },
  ],
];
var _rkWmGlyphClipSeq = 0;
var RK_WM_SEGS = [];
for (var _wli = 0; _wli < RK_WM_STROKES.length; _wli++) {
  for (var _wci = 0; _wci < RK_WM_STROKES[_wli].length; _wci++) {
    RK_WM_SEGS.push(RK_WM_STROKES[_wli][_wci]);
  }
}
var RK_WORDMARK_PATH = RK_WM_GLYPHS.join('');

function rkWmStrokeState(p, segs) {
  var list = segs && segs.length ? segs : RK_WM_SEGS;
  var n = list.length;
  var totalLen = 0;
  for (var i = 0; i < n; i++) totalLen += list[i].len;
  var clamped = p <= 0 ? 0 : (p >= 1 ? 1 : p);
  var fracs = new Array(n);
  if (clamped <= 0 || totalLen <= 0) {
    for (var z = 0; z < n; z++) fracs[z] = 0;
    return { p: 0, activeIdx: -1, totalLen: totalLen, drawnLen: 0, fracs: fracs };
  }
  if (clamped >= 1) {
    for (var o = 0; o < n; o++) fracs[o] = 1;
    return { p: 1, activeIdx: -1, totalLen: totalLen, drawnLen: totalLen, fracs: fracs };
  }
  var target = clamped * totalLen;
  var acc = 0;
  var activeIdx = -1;
  for (var k = 0; k < n; k++) {
    var segLen = list[k].len;
    if (target >= acc + segLen) {
      fracs[k] = 1;
      if (Math.abs(target - (acc + segLen)) <= 1e-9 && activeIdx < 0) activeIdx = k;
    } else if (target <= acc) {
      fracs[k] = 0;
    } else {
      fracs[k] = (target - acc) / segLen;
      activeIdx = k;
    }
    acc += segLen;
  }
  return { p: clamped, activeIdx: activeIdx, totalLen: totalLen, drawnLen: target, fracs: fracs };
}

if (typeof window !== 'undefined') {
  window.RK_WM_VIEWBOX = RK_WM_VIEWBOX;
  window.RK_WM_GLYPHS = RK_WM_GLYPHS;
  window.RK_WM_STROKES = RK_WM_STROKES;
  window.RK_WORDMARK_PATH = RK_WORDMARK_PATH;
  window.rkWmStrokeState = rkWmStrokeState;
}

function mobWordmarkSvgHtml() {
  _rkWmGlyphClipSeq += 1;
  var pfx = 'rk-wm-g-' + _rkWmGlyphClipSeq + '-';
  var defs = '<defs>';
  var body = '';
  for (var i = 0; i < RK_WM_GLYPHS.length; i++) {
    var d = RK_WM_GLYPHS[i];
    defs += '<clipPath class="mt-wm-glyph-clip" id="' + pfx + i + '"><path d="' + d + '"/></clipPath>';
    body += '<g class="mt-wm-letter" data-wm-idx="' + i + '" aria-hidden="true">' +
      '<path class="mt-wm-white" d="' + d + '"/>' +
      '<path class="mt-wm-dead" d="' + d + '"/>' +
      '<path class="mt-wm-flash" d="' + d + '"/>' +
      '</g>';
  }
  defs += '</defs>';
  var strokes = '<g class="mt-wm-strokes" data-wm-clip-pfx="' + pfx + '" aria-hidden="true"><g class="mt-wm-drawn-grp">';
  for (var k = 0; k < RK_WM_SEGS.length; k++) {
    var seg = RK_WM_SEGS[k];
    strokes += '<path class="mt-wm-drawn" data-wm-seg="' + k + '" d="' + seg.d + '" clip-path="url(#' + pfx + seg.li + ')" pathLength="1" style="opacity:0;stroke-dasharray:0 2;stroke-dashoffset:1"/>';
  }
  var d0 = RK_WM_SEGS[0].d;
  var c0 = 'url(#' + pfx + '0)';
  strokes += '</g>' +
    '<path class="mt-wm-trail mt-wm-halo-outer" d="' + d0 + '" pathLength="1" style="opacity:0;stroke-dasharray:0 2;stroke-dashoffset:0"/>' +
    '<path class="mt-wm-trail mt-wm-halo-inner" d="' + d0 + '" pathLength="1" style="opacity:0;stroke-dasharray:0 2;stroke-dashoffset:0"/>' +
    '<path class="mt-wm-trail mt-wm-tail-2" d="' + d0 + '" clip-path="' + c0 + '" pathLength="1" style="opacity:0;stroke-dasharray:0 2;stroke-dashoffset:0"/>' +
    '<path class="mt-wm-trail mt-wm-tail-1" d="' + d0 + '" clip-path="' + c0 + '" pathLength="1" style="opacity:0;stroke-dasharray:0 2;stroke-dashoffset:0"/>' +
    '<path class="mt-wm-trail mt-wm-head" d="' + d0 + '" clip-path="' + c0 + '" pathLength="1" style="opacity:0;stroke-dasharray:0 2;stroke-dashoffset:0"/>' +
    '</g>';
  return '<svg class="mt-wordmark" viewBox="' + RK_WM_VIEWBOX + '" fill="none" role="img" aria-label="RenKeu">' + defs + body + strokes + '</svg>';
}

function mobOsNotifHtml() {
  return (
    '<div class="phone-os-notif" id="m-os-notif" role="alert" aria-live="polite">' +
    '<div class="pon-top"><span class="pon-app"><span class="pon-ico rk-brand-tile" aria-hidden="true"><svg viewBox="0 0 64 64"><use href="#rk-brand-symbol"/></svg></span>Rencana Keuangan</span>' +
    '<div style="display:flex;align-items:center;gap:6px"><span class="pon-time">Baru saja</span>' +
    '<button type="button" id="m-pon-close" style="color:#94A3B8;font-size:0.78rem;padding:0 3px" aria-label="Tutup notifikasi">✕</button></div></div>' +
    '<div class="pon-title" id="m-pon-title">Pengingat Tagihan Jatuh Tempo</div>' +
    '<div class="pon-body" id="m-pon-body"></div>' +
    '<div class="pon-actions">' +
    '<button type="button" class="pon-btn primary" id="m-pon-paid">✓ Tandai Lunas</button>' +
    '<button type="button" class="pon-btn" id="m-pon-set">Atur Notif</button>' +
    '</div></div>'
  );
}

function mobShellTemplate() {
  var isNatMob = typeof isNativeShellEnv === 'function' && isNativeShellEnv();
  return (
    '<div class="phone-preview-bar" id="m-phone-preview-bar" role="toolbar" aria-label="Ukuran Pratinjau HP">' +
    '<span class="pp-lbl">📱 Aplikasi HP</span>' +
    '<button type="button" class="pp-btn" data-mpframe="360">Ringkas 360px</button>' +
    '<button type="button" class="pp-btn" data-mpframe="390">Standar 390px</button>' +
    '<button type="button" class="pp-btn" data-mpframe="full">Layar Penuh</button>' +
    '<span class="pp-div"></span>' +
    '<button type="button" class="pp-btn" id="m-bar-notif-btn">🔔 Notif HP</button>' +
    '<button type="button" class="pp-btn" id="m-bar-theme-btn">🌙 Tema</button>' +
    '<button type="button" class="pp-btn" data-shell-switch="browser">🌐 Browser</button>' +
    '</div>' +
    '<div class="m-ext-web-bar" id="m-ext-web-bar"' + (isNatMob ? ' hidden' : '') + '><button type="button" class="m-ext-web-pill" id="m-btn-ext-desktop" data-shell-switch="browser" aria-label="Buka Versi Web Desktop">🌐 Versi Web Desktop</button></div>' +
    '<div class="phone-stage"><div class="phone-device-frame">' +
    '<div class="phone-hw-btn vol-up" aria-hidden="true"></div>' +
    '<div class="phone-hw-btn vol-dn" aria-hidden="true"></div>' +
    '<div class="phone-hw-btn pwr" aria-hidden="true"></div>' +
    '<div class="mob-shell" data-mtab-active="' + esc(MOB_STATE.tab || 'rincian') + '">' +
    mobOsNotifHtml() +
    '<div class="apk-header-block">' +
    (typeof rkRenderHeaderMotifSvg === 'function' ? rkRenderHeaderMotifSvg((MOB_STATE.tab || 'rincian') === 'rincian') : '') +
    '<div class="hdr-inner">' +
    '<div class="phone-status-bar" aria-hidden="true"><span>09:41</span><div class="phone-island"><span class="phone-island-cam"></span></div><div class="phone-sys-icons"><span>5G</span><span>94%</span></div></div>' +
    '<header class="mob-topbar">' +
    mobWordmarkSvgHtml() +
    '<div class="mt-actions">' +
    '<button type="button" class="av-btn" id="m-acct-btn" aria-label="Akun, Tahun &amp; Pengaturan" aria-expanded="false" aria-haspopup="true" title="Akun, Tahun &amp; Pengaturan">' +
    '<div class="av-circle anon"><span id="m-acct-ini"></span><span class="av-dot" aria-hidden="true"></span></div>' +
    '</button>' +
    '<button type="button" class="ico-btn" id="m-btn-privacy" aria-label="Mode Privasi" aria-pressed="false" title="Kaburkan Nominal"><span class="rk-morph-icon" id="m-priv-morph" aria-hidden="true"><svg class="rk-ico-a" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="rk-ico-b" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></span></button>' +
    '<button type="button" class="ico-btn" id="m-btn-notif" aria-label="Notifikasi" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg><span class="notif-dot" id="m-notif-dot" style="display:none"></span></button>' +
    '</div></header>' +
    '<p class="hdr-greet" id="m-user-name">Halo, <b>XXX</b></p>' +
    '<span class="m-yr-ctx-pill" id="m-yr-ctx-pill" hidden></span>' +
    '</div>' +
    '<div class="apk-hero-well">' +
    '<div class="wallet-hero"><div class="rk-sync-hint"><span class="rk-sync-hint-dot" aria-hidden="true"></span>Menyinkronkan data cloud…</div><div class="wallet-top"><div><div class="wallet-kicker">Saldo Realtime &middot; <span id="m-hero-lbl">2026</span></div>' +
    '<div class="rk-skel-wrap"><div class="wallet-bal pv" id="m-rincian-saldo">Rp 0</div></div></div></div>' +
    '<div class="wallet-io-grid">' +
    '<div class="wallet-io-box"><div class="wallet-io-hd"><span class="wallet-io-ico in" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></span><span class="wallet-io-lbl">Pemasukan</span></div><div class="rk-skel-wrap"><div class="wallet-io-val mono pv" id="m-hero-inc">Rp 0</div></div><div class="wallet-io-sub" id="m-hero-inc-sub">Total setahun</div></div>' +
    '<div class="wallet-io-box"><div class="wallet-io-hd"><span class="wallet-io-ico out" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg></span><span class="wallet-io-lbl">Pengeluaran</span></div><div class="rk-skel-wrap"><div class="wallet-io-val mono pv" id="m-hero-out">Rp 0</div></div><div class="wallet-io-sub" id="m-hero-out-sub">Total setahun</div></div>' +
    '</div></div></div>' +
    '</div>' +
    '<div class="acct-popover" id="m-acct-popover" role="dialog" aria-label="Menu Akun &amp; Pengaturan">' +
    '<button type="button" class="ap-head" id="m-menu-acct">' +
    '<div class="av-circle ap-av anon"><span id="m-pop-acct-ini"></span></div>' +
    '<div class="ap-meta"><div class="ap-name" id="m-pop-user-name">Halo, XXX</div><div class="ap-sync" id="m-sync-lbl">● Mode Lokal</div></div>' +
    '<span class="ap-chev" aria-hidden="true">&rsaquo;</span>' +
    '</button>' +
    '<div class="ap-sec">' +
    '<div class="ap-hd-row"><div class="ap-lbl">Tahun Aktif</div><button type="button" class="ap-more-yr" id="m-top-yr-pill" title="Ubah Tahun &amp; Saldo Awal"><span id="m-top-yr-txt">2026</span><span aria-hidden="true">&#9662;</span></button></div>' +
    '<div class="ap-years" id="m-acct-yr-pills"></div>' +
    '</div>' +
    '<button type="button" class="ap-item" id="m-acct-go-settings" data-mgo="settings">' +
    '<span class="ap-item-lbl"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>Pengaturan &amp; Alat</span>' +
    '<span class="ap-chev" aria-hidden="true">&rsaquo;</span>' +
    '</button>' +
    '</div>' +
    '<div class="m-ptr-ind" id="m-ptr-ind" aria-hidden="true">' +
    '<svg class="m-ptr-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12l7 7 7-7"/></svg>' +
    '</div>' +
    '<span class="sr-only" id="m-refresh-status" role="status" aria-live="polite"></span>' +
    '<div class="m-sync-banner" id="m-sync-banner" role="alert" hidden></div>' +
    '<main class="mob-main" id="m-main">' +
    // TAB 1: RINCIAN
    '<section class="tab-panel active" id="m-tab-rincian"><div class="stack">' +
    '<div class="card"><div class="card-hd" style="margin-bottom:8px"><h2 class="card-title">Proyeksi Arus Kas</h2>' +
    '<button type="button" class="btn btn-secondary btn-sm m-cf-expand-btn" id="m-btn-expand-cf" aria-label="Perlebar grafik proyeksi arus kas"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>Perlebar</span></button></div>' +
    '<div class="seg cf-range-seg" role="group" aria-label="Rentang Grafik">' +
    '<button type="button" class="seg-btn" data-mrange="w">Minggu</button>' +
    '<button type="button" class="seg-btn active" data-mrange="m">Bulan</button>' +
    '<button type="button" class="seg-btn" data-mrange="y">Tahun</button>' +
    '</div>' +
    '<div class="chart-stage" id="m-cf-wrap"><svg id="m-svg-cashflow" viewBox="0 0 340 210" style="width:100%;height:auto;display:block;touch-action:none"></svg><div class="hud-tooltip" id="m-cf-tooltip"></div></div></div>' +
    '<div><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding:0 2px"><span style="font-size:0.74rem;font-weight:800;color:var(--text-secondary)">Ringkasan Cepat</span><span style="font-size:0.68rem;font-weight:700;color:var(--accent-ink)">Geser &harr;</span></div>' +
    '<div class="card-slider" id="m-kpi-slider">' +
    '<div class="m-tile"><div class="m-tile-k" id="m-metric-end-lbl">Sisa saldo akhir Des (inc jadwal tagihan)</div><div class="rk-skel-wrap"><div class="m-tile-v pv" id="m-metric-end">Rp 0</div></div><div class="m-tile-s" id="m-metric-end-sub">-</div></div>' +
    '<div class="m-tile"><div class="m-tile-k" id="m-metric-jatah-lbl">Jatah jajan harian (s/d 31 Des)</div><div class="rk-skel-wrap"><div class="m-tile-v pv" id="m-metric-jatah">-</div></div><div class="m-tile-s" id="m-metric-jatah-sub">-</div></div>' +
    '<div class="m-tile"><div class="m-tile-k">Beban / Bulan</div><div class="rk-skel-wrap"><div class="m-tile-v pv" id="m-metric-avg">Rp 0</div></div><div class="m-tile-s" id="m-metric-tot">Total Rp 0</div></div>' +
    '<div class="m-tile"><div class="m-tile-k">Pelunasan</div><div class="rk-skel-wrap"><div class="m-tile-v pv" id="m-metric-paid">0 / 0</div></div><div class="m-tile-s" id="m-metric-paid-sub">Rp 0</div></div>' +
    '</div><div class="slider-dots" id="m-rincian-kpi-dots"><span class="slider-dot active"></span><span class="slider-dot"></span><span class="slider-dot"></span></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Tagihan Terdekat</h2><button type="button" class="btn btn-secondary btn-sm" data-mnav="jadwal">Semua &rarr;</button></div>' +
    '<div class="stack" style="gap:7px" id="m-upcoming-bills"></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Ke Mana Uangnya Pergi</h2>' +
    '<div class="seg"><button type="button" class="seg-btn active" data-mwstyle="jar">Jar 3D</button><button type="button" class="seg-btn" data-mwstyle="bar">Bar</button></div></div>' +
    '<div class="where-filter-row">' +
    '<div class="seg"><button type="button" class="seg-btn" data-mwperiod="w">Minggu</button><button type="button" class="seg-btn" data-mwperiod="m">Bulan</button><button type="button" class="seg-btn active" data-mwperiod="y">Tahun</button></div>' +
    '<div class="seg"><button type="button" class="seg-btn active" data-mwdir="-">Keluar</button><button type="button" class="seg-btn" data-mwdir="+">Masuk</button></div></div>' +
    '<select class="input" id="m-where-month-select" style="display:none;margin:0 0 8px" aria-label="Pilih Bulan"></select>' +
    '<div id="m-where-period-sub" style="font-size:0.72rem;font-weight:600;color:var(--text-muted);margin:0 0 8px">—</div>' +
    '<div class="jar-showcase-grid"><div id="m-jar-stage"></div></div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span style="font-size:0.75rem;font-weight:800;color:var(--text-secondary)">Kategori</span>' +
    '<button type="button" class="btn btn-secondary btn-sm" id="m-btn-reset-where" style="display:none">Reset</button></div>' +
    '<div class="bento-2" id="m-where-cats" style="margin-bottom:10px"></div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span style="font-size:0.75rem;font-weight:800;color:var(--text-secondary)">Rincian Item</span><span class="badge b-nt mono pv" id="m-where-tot">Rp 0</span></div>' +
    '<div class="stack" style="gap:5px" id="m-where-items"></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Pemasukan vs Pengeluaran</h2>' +
    '<div class="seg"><button type="button" class="seg-btn active" data-mbsp="y">Jan&ndash;Des</button><button type="button" class="seg-btn" data-mbsp="m">Aktif</button></div></div>' +
    '<div class="chart-stage" id="m-bar-wrap"><svg id="m-svg-bar" viewBox="0 0 340 190" style="width:100%;height:auto;display:block"></svg><div class="hud-tooltip" id="m-bar-tooltip"></div></div>' +
    '<div id="m-bar-detail" style="font-size:0.72rem;color:var(--text-secondary);margin-top:6px"></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Transaksi Terakhir</h2>' +
    '<div class="seg"><button type="button" class="seg-btn active" data-mtxf="all">Semua</button><button type="button" class="seg-btn" data-mtxf="-">Keluar</button><button type="button" class="seg-btn" data-mtxf="+">Masuk</button></div></div>' +
    '<div class="stack" style="gap:7px" id="m-recent-tx"></div></div>' +
    '</div></section>' +
    // TAB 2: KAS
    '<section class="tab-panel" id="m-tab-kas"><div class="stack">' +
    '<div class="m-apk-subtabs" id="m-kas-top-subtabs" role="tablist" aria-label="Menu Kartu dan Statistik"><button type="button" class="m-apk-subtab is-active" role="tab" aria-selected="true" data-kview="cards"><svg class="m-apk-subtab-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/></svg><span>Kartu</span><span class="m-apk-subtab-cnt" id="m-kas-card-cnt">0</span></button><button type="button" class="m-apk-subtab" role="tab" aria-selected="false" data-kview="stats"><svg class="m-apk-subtab-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg><span>Statistik</span></button></div>' +
    '<div id="m-kas-pane-cards" class="m-kas-pane"><div class="m-kas-wallet-hero" id="m-kas-wallet-hero"><div class="m-kas-hero-acts"><button type="button" class="m-kas-hero-ico" id="m-kas-btn-privacy" aria-label="Sembunyikan saldo kartu" aria-pressed="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg></button><button type="button" class="m-kas-hero-ico" id="m-kas-btn-transfer" aria-label="Pindah Saldo Antar Kartu" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h14"/><path d="m15 5 4 4-4 4"/><path d="M19 15H5"/><path d="m9 11-4 4 4 4"/></svg></button><button type="button" class="m-kas-hero-ico" id="m-kas-btn-all-hist" aria-label="Semua Riwayat" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg></button><button type="button" class="m-kas-hero-ico" id="m-kas-btn-debt" aria-label="Utang dan Piutang" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span class="m-kas-qbadge" id="m-kas-debt-badge" hidden>0</span></button></div></div><div class="card stack" id="m-kas-cards-empty" hidden><p class="m-kas-card-empty">Belum ada kartu debit tersimpan.</p><button type="button" class="btn btn-primary" id="m-kas-manage-cards">Tambah Kartu Pertama</button></div><div id="m-kas-cards-ready" hidden><div class="m-kas-wallet-stack" id="m-kas-wallet-stack" role="list" aria-label="Tumpukan kartu debit"></div></div></div>' +
    '<div id="m-kas-pane-stats" class="m-kas-pane" hidden></div>' +
    '<div id="m-kas-pane-form" class="m-kas-pane" hidden>' +
    '<div id="m-kas-card-form">' +
    '<form id="m-kas-form" aria-label="Tambah Transaksi" novalidate>' +
    '<div class="m-fsc-legacy-hidden" hidden>' +
      '<div class="kas-modes" role="group" aria-label="Jenis transaksi"><button type="button" class="active" data-mktype="-">Keluar</button><button type="button" class="" data-mktype="+">Masuk</button><button type="button" class="" data-mktype="debt">Utang/Piutang</button></div>' +
      '<div id="m-kas-cat-field"><div class="kas-category-head"><h2>Kategori</h2><button type="button" data-entry-open="category" aria-label="Semua kategori" aria-haspopup="dialog">Semua</button></div><div id="m-kas-cat-pills" role="group" aria-label="Kategori"></div></div>' +
      '<select id="m-kas-debt-kind" hidden></select>' +
    '</div>' +
    '<div class="m-fsc-scroll">' +
    '<div class="m-fsc-hero">' +
      '<button type="button" class="m-fsc-type-dd" id="m-fsc-type-dd" aria-haspopup="dialog" aria-label="Pilih jenis transaksi"><span id="m-fsc-type-dd-lbl">Keluar</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<label class="kas-amount is-empty" for="m-kas-amt"><span class="m-fsc-rp">Rp</span><span class="m-fsc-amt-disp" id="m-kas-amt-disp" aria-hidden="true">0</span><input id="m-kas-amt" type="text" inputmode="none" readonly autocomplete="off" aria-label="Nominal Rupiah" aria-describedby="m-kas-limit" data-num-fmt="rp" data-slider-sync="m-kas-slider" placeholder="0" required></label>' +
      '<p role="status" id="m-kas-limit" hidden>Nominal melebihi batas aman. Masukkan maksimal Rp 9.007.199.254.740.991.</p>' +
    '</div>' +
    '<div class="m-fsc-lower">' +
      '<div id="m-fsc-ai-banner" role="status" hidden><span id="m-fsc-ai-banner-txt"></span><button type="button" id="m-fsc-ai-banner-close" aria-label="Tutup info">✕</button></div>' +
      '<div class="m-fsc-detail-card">' +
        '<button type="button" id="m-kas-card-open" data-entry-open="card" aria-haspopup="dialog" class="m-fsc-drow"><span class="m-fsc-row-ico is-card" id="m-fsc-card-ico" aria-hidden="true"></span><span class="m-fsc-row-meta"><span class="m-fsc-row-k" id="m-kas-card-label">Sumber Dana</span><span class="m-fsc-row-v entry-value"></span></span><svg class="m-fsc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
        '<p role="status" id="m-kas-warning" hidden>Saldo kartu kurang dari nominal transaksi.</p>' +
        '<button type="button" id="m-kas-cat-open" data-entry-open="category" aria-haspopup="dialog" class="m-fsc-drow"><span class="m-fsc-row-ico is-cat" id="m-fsc-cat-ico" aria-hidden="true"></span><span class="m-fsc-row-meta"><span class="m-fsc-row-k">Kategori</span><span class="m-fsc-row-v"><span id="m-fsc-cat-val">Makanan</span><span class="m-fsc-brand-inline" id="m-kas-brand-strip" hidden></span></span></span><svg class="m-fsc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
        '<button type="button" id="m-kas-kind-open" data-entry-open="kind" aria-haspopup="dialog" class="m-fsc-drow" hidden><span class="m-fsc-row-ico is-debt" aria-hidden="true">⇄</span><span class="m-fsc-row-meta"><span class="m-fsc-row-k">Jenis Utang/Piutang</span><span class="m-fsc-row-v entry-value" id="m-kas-kind-val">Terima Utang</span></span><svg class="m-fsc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
        '<button type="button" id="m-kas-debt-active-wrap" data-entry-open="debt" aria-haspopup="dialog" class="m-fsc-drow" style="display:none"><span class="m-fsc-row-ico is-debt" aria-hidden="true">👤</span><span class="m-fsc-row-meta"><span class="m-fsc-row-k">Pilih Daftar Aktif</span><span class="m-fsc-row-v entry-value"><span class="m-fsc-card-txt">Pilih dari daftar aktif</span></span></span><svg class="m-fsc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
        '<div id="m-kas-remainder" class="m-fsc-drow is-static" hidden><span class="m-fsc-row-meta"><span class="m-fsc-row-k">Sisa</span><span class="m-fsc-row-v pv"></span></span></div>' +
      '</div>' +
      '<div class="m-fsc-split-row">' +
        '<label id="m-kas-note-wrap" class="m-fsc-note-box" for="m-kas-note"><span class="m-fsc-note-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span><input id="m-kas-note" type="text" maxlength="40" spellcheck="false" placeholder="Nama transaksi (opsional)"><span class="m-fsc-cnt-slot" id="m-fsc-note-cnt"></span></label>' +
        '<label id="m-kas-debt-name-wrap" class="m-fsc-note-box" for="m-kas-debt-name" style="display:none"><span class="m-fsc-note-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span><input id="m-kas-debt-name" type="text" maxlength="40" spellcheck="false" placeholder="Nama orang (mis. Raka / Dina)"><span class="m-fsc-cnt-slot" id="m-fsc-dname-cnt"></span></label>' +
        '<div class="m-fsc-date-box m-fsc-drow-date">' + mobDateFieldHtml('m-kas-date', '', false).replace(/<svg[\s\S]*?<\/svg><\/button>/, '</button>').replace('<span id="m-kas-date-lbl">', '<svg class="m-fsc-cal-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span id="m-kas-date-lbl">') + '</div>' +
      '</div>' +
    '</div>' +
    '</div>' +
    '<div class="m-fsc-dock">' +
      '<div class="m-fsc-kp-wrap" id="m-fsc-kp-wrap">' +
        '<button type="button" id="m-fsc-kp-restore" hidden>Mode ketik teks aktif · Tampilkan keypad angka</button>' +
        '<div class="m-fsp-ikp" id="m-fsc-inline-kp" role="group" aria-label="Keypad nominal transaksi"></div>' +
      '</div>' +
      '<div class="m-fsc-foot">' +
        '<button type="button" id="m-fsc-need-amt">Masukkan nominal</button>' +
        '<button type="submit" id="m-fsc-submit" class="btn btn-primary" hidden><span>Simpan</span></button>' +
        '<button type="button" class="m-fsc-cta-ico" id="m-fsc-btn-scan" aria-label="Scan Struk" aria-haspopup="dialog"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg></button>' +
        '<button type="button" class="m-fsc-cta-ico is-voice" id="m-fsc-btn-voice" aria-label="Tambah Cepat (Ketik atau Suara)" aria-haspopup="dialog"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/></svg><span class="sr-only" id="m-fsc-voice-lbl">Tambah Cepat</span></button>' +
      '</div>' +
    '</div>' +
    '<div class="entry-overlay" hidden><div class="entry-sheet" role="dialog" aria-modal="true" aria-labelledby="m-kas-sheet-title"><header><h3 id="m-kas-sheet-title"></h3><button type="button" aria-label="Tutup" data-entry-close><svg class="kas-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>' +
    '<div class="entry-content"><div id="m-kas-extra" data-entry-panel="amount">' +
    '<div class="slider-wrap"><div class="slider-hd"><span style="font-weight:700">Nominal</span><span class="slider-val-pill pv" id="m-kas-amt-readout">Rp 0</span></div>' +
    '<input type="range" class="modern-slider" id="m-kas-slider" aria-label="Atur nominal" min="0" max="5000000" step="25000" value="0" data-num-target="m-kas-amt" data-haptic="slider" /></div>' +
    '<div class="kas-quick"><button type="button" class="p-chip m-qamt" data-amt="25000">+25rb</button><button type="button" class="p-chip m-qamt" data-amt="50000">+50rb</button><button type="button" class="p-chip m-qamt" data-amt="100000">+100rb</button><button type="button" class="p-chip m-qamt" data-amt="500000">+500rb</button><button type="button" class="p-chip m-qamt" data-amt="1000000">+1jt</button></div><button type="button" class="entry-done" data-entry-close>Selesai</button></div>' +
    '<div id="m-kas-all-categories" data-entry-panel="category" hidden></div>' +
    '<div id="m-kas-source-card" data-entry-panel="card" role="radiogroup" aria-labelledby="m-kas-sheet-title"></div>' +
    '<div data-entry-panel="kind"></div><div id="m-kas-debt-active-list" data-entry-panel="debt"></div></div></div></div></form></div>' +
    '</div>' +
    '<div class="card" id="m-kas-card-debt" hidden><div class="card-hd"><h2 class="card-title">Utang &amp; Piutang</h2><button type="button" class="btn btn-primary btn-sm" id="m-btn-debt-new">+ Tambah</button></div><div class="stack" style="gap:8px" id="m-debt-list"></div></div>' +
    '<div id="m-kas-card-hist" hidden>' +
    '<select class="input" id="m-kas-flt-cat" hidden><option value="all">Semua Kategori</option></select>' +
    '<input id="m-kas-search" class="input" type="search" aria-label="Cari transaksi" placeholder="Cari transaksi...">' +
    '<div id="m-kas-hist-list"></div>' +
    '</div></div></section>' +
    // TAB 3: JADWAL & KELOLA ITEM TERPADU
    '<section class="tab-panel" id="m-tab-jadwal"><div class="stack">' +
    '<div class="m-apk-subtabs m-jad-subtabs" id="m-jadwal-subnav" role="tablist" aria-label="Menu Tagihan">' +
    '<button type="button" class="m-apk-subtab active" data-mjsub="list"><svg class="m-apk-subtab-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>Jadwal Tagihan</span></button>' +
    '<button type="button" class="m-apk-subtab" data-mjsub="manage"><svg class="m-apk-subtab-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg><span>Daftar Tagihan</span><span class="m-apk-subtab-cnt" id="m-item-cnt">0</span></button></div>' +
    '<div id="m-jad-pane-list" class="stack"><div id="m-jad-v2" class="m-jad-v2"></div></div>' +
    '<div id="m-jad-pane-add" class="stack sec-hidden">' +
    '<div class="card" style="background:linear-gradient(135deg, var(--accent-soft), var(--emerald-soft))"><div class="card-hd"><h2 class="card-title">⚡ Tambah Cepat</h2></div>' +
    '<div class="pill-slider" style="margin-bottom:8px"><button type="button" class="p-chip m-qp-ex" data-qp="Netflix 186k tiap tgl 15">Netflix 186k tgl 15</button><button type="button" class="p-chip m-qp-ex" data-qp="Listrik 450k tiap tgl 20">Listrik 450k tgl 20</button><button type="button" class="p-chip m-qp-ex" data-qp="Gym 300k tiap 2 minggu">Gym 300k/2mg</button></div>' +
    '<div style="display:flex;gap:6px"><input class="input" id="m-qp-input" placeholder="Netflix 186k tiap tgl 15" style="flex:1" /><button type="button" class="btn btn-primary" id="m-qp-submit">＋</button></div>' +
    '<div id="m-qp-prev" style="font-size:0.72rem;margin-top:7px;color:var(--text-secondary)"></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title" id="m-item-form-title">Tambah Tagihan Berulang</h2>' +
    '<button type="button" class="btn btn-secondary btn-sm" id="m-item-cancel" hidden>Batal</button></div>' +
    '<form id="m-item-form" class="stack" style="gap:10px" novalidate>' +
    '<div class="bento-2"><div class="field"><label class="field-label" for="m-item-name">Nama Tagihan</label><input class="input" id="m-item-name" placeholder="Nama Tagihan" spellcheck="false" /></div>' +
    '<div class="field"><label class="field-label" for="m-item-price">Nominal (Rp)</label><input class="input mono" id="m-item-price" type="text" inputmode="numeric" data-num-fmt="rp" data-slider-sync="m-item-price-slider" placeholder="375.000" /></div></div>' +
    '<div class="slider-wrap"><div class="slider-hd"><span style="font-weight:700">Atur Cepat Harga</span><span class="slider-val-pill pv" id="m-item-price-ro">Rp 0</span></div>' +
    '<input type="range" class="modern-slider" id="m-item-price-slider" min="25000" max="5000000" step="25000" value="375000" data-num-target="m-item-price" data-haptic="slider" /></div>' +
    '<div class="bento-2"><div class="field"><label class="field-label" for="m-item-unit">Siklus</label><select class="input" id="m-item-unit"><option value="bulan">Tiap 1 bulan</option><option value="28hari">Tiap 28 hari</option><option value="minggu">Tiap minggu</option><option value="hari">Tiap hari</option><option value="tahun">Tiap 1 tahun</option><option value="sekali">Sekali saja</option><option value="custom">Custom</option></select></div>' +
    '<div class="field"><span class="field-label">Tanggal</span>' + mobDateFieldHtml('m-item-start', '', true) + '</div></div>' +
    '<div class="field custom-cycle-box" id="m-item-cycle-custom-row" hidden><label class="field-label" for="m-item-cycle-custom-n">Interval Siklus Custom</label>' +
    '<div class="custom-cycle-row"><span class="custom-cycle-prefix" aria-hidden="true">Tiap</span>' +
    '<input class="input mono custom-cycle-num" id="m-item-cycle-custom-n" type="number" inputmode="numeric" enterkeyhint="done" min="1" max="1000" step="1" placeholder="5" value="2" aria-label="Jumlah interval siklus" />' +
    '<select class="input custom-cycle-unit" id="m-item-cycle-custom-unit" aria-label="Satuan siklus"><option value="hari">Hari</option><option value="minggu">Minggu</option><option value="bulan" selected>Bulan</option><option value="tahun">Tahun</option></select></div></div>' +
    '<div class="bento-2" id="m-item-cat-pills"></div>' +
    '<div class="item-edit-lock-note" id="m-item-edit-lock-note" hidden>Nominal, siklus pembayaran, dan tanggal terkunci saat ubah tagihan. Silahkan ganti lewat tab <strong>Jadwal Tagihan</strong>, klik tanggal tertentu -&gt; lalu pilih <strong>&quot;Ubah harga&quot;</strong>.</div>' +
    '<div id="m-item-form-err" style="color:var(--crimson);font-size:0.74rem;font-weight:600"></div>' +
    '<button type="submit" class="btn btn-primary" id="m-item-save-btn">Simpan Tagihan</button></form></div>' +
    '</div>' +
    '<div id="m-jad-pane-manage" class="stack sec-hidden">' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Daftar Tagihan Aktif</h2></div><div class="stack" style="gap:7px" id="m-manage-items"></div></div>' +
    '</div>' +
    '</div></section>' +
    // TAB 5: SIMULASI
    '<section class="tab-panel" id="m-tab-sim"><div class="stack" style="padding-bottom:28px">' +
    '<div class="bento-3"><div class="m-tile"><div class="m-tile-k">Asli Des</div><div class="m-tile-v pv" id="m-sim-base">Rp 0</div></div>' +
    '<div class="m-tile" style="background:var(--emerald-soft);border-color:var(--emerald-border)"><div class="m-tile-k" style="color:var(--emerald)">Simulasi</div><div class="m-tile-v pv" id="m-sim-end">Rp 0</div></div>' +
    '<div class="m-tile"><div class="m-tile-k">Selisih</div><div class="m-tile-v pv" id="m-sim-delta" style="color:var(--accent-ink)">Rp 0</div></div></div>' +
    '<div id="m-sim-status-hint" style="font-size:0.74rem;font-weight:700;padding:8px 12px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-subtle);color:var(--emerald)">Aman · Saldo tetap positif</div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Kurva Simulasi</h2><div style="display:flex;gap:5px"><button type="button" class="btn btn-secondary btn-sm" id="m-btn-clear-sim">Reset</button><button type="button" class="btn btn-emerald btn-sm" id="m-btn-apply-sim">Terapkan</button></div></div>' +
    '<div style="display:flex;gap:12px;font-size:0.69rem;color:var(--text-muted);margin-bottom:6px"><span style="display:inline-flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:50%;background:var(--crimson)"></span>Asli</span><span style="display:inline-flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:50%;background:var(--emerald)"></span>Simulasi</span></div>' +
    '<div class="chart-stage"><svg id="m-svg-sim-chart" viewBox="0 0 340 190" style="width:100%;height:auto;display:block"></svg></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Skenario Aktif</h2></div><div class="stack" style="gap:7px" id="m-sim-list"></div></div>' +
    '<div class="card"><div class="card-hd"><h2 class="card-title">Tambah Skenario</h2></div>' +
    '<form id="m-sim-form" class="stack" style="gap:10px" novalidate>' +
    '<div class="field"><label class="field-label" for="m-sim-mode">Jenis Skenario</label>' +
    '<select class="input m-sim-sel-native" id="m-sim-mode"><option value="cashflow">Arus Kas (+ / −)</option><option value="stop">Hentikan Tagihan</option><option value="price">Ubah Harga Tagihan</option><option value="shift">Geser Tanggal Tagihan</option><option value="saldo">Ubah Saldo Awal</option></select>' +
    '<button type="button" class="m-sim-pick-btn" data-msim-pick="m-sim-mode" aria-haspopup="dialog" aria-controls="m-sheet-sim-picker"><span class="m-sim-pick-val">Arus Kas (+ / −)</span><span class="m-sim-pick-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></button></div>' +
    '<div class="field" id="m-sim-kind-wrap"><label class="field-label" for="m-sim-kind">Dampak ke Saldo</label>' +
    '<select class="input m-sim-sel-native" id="m-sim-kind"><option value="out">− Pengeluaran / Cicilan Baru</option><option value="in">+ Pemasukan / Hemat</option></select>' +
    '<button type="button" class="m-sim-pick-btn" data-msim-pick="m-sim-kind" aria-haspopup="dialog" aria-controls="m-sheet-sim-picker"><span class="m-sim-pick-val">− Pengeluaran / Cicilan Baru</span><span class="m-sim-pick-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></button></div>' +
    '<input class="input" id="m-sim-title" maxlength="30" placeholder="mis. Cicilan motor / Bonus" required />' +
    '<div class="field" id="m-sim-item-wrap" hidden><label class="field-label" for="m-sim-item">Pilih Tagihan</label>' +
    '<select class="input m-sim-sel-native" id="m-sim-item"></select>' +
    '<button type="button" class="m-sim-pick-btn" data-msim-pick="m-sim-item" aria-haspopup="dialog" aria-controls="m-sheet-sim-picker"><span class="m-sim-pick-val">Pilih Tagihan</span><span class="m-sim-pick-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></button></div>' +
    '<div class="field" id="m-sim-amt-wrap"><label class="field-label" for="m-sim-price" id="m-sim-price-lbl">Nominal per Bulan (Rp)</label><input class="input mono" id="m-sim-price" type="text" inputmode="numeric" data-num-fmt="rp" data-slider-sync="m-sim-slider" placeholder="500.000" required /></div>' +
    '<div class="slider-wrap" id="m-sim-slider-wrap"><div class="slider-hd"><span style="font-weight:700">Geser Nominal</span><span class="slider-val-pill pv" id="m-sim-readout">Rp 500.000</span></div>' +
    '<input type="range" class="modern-slider" id="m-sim-slider" min="50000" max="10000000" step="50000" value="500000" data-num-target="m-sim-price" /></div>' +
    '<div class="bento-2" id="m-sim-freq-wrap" style="gap:8px">' +
    '<div class="field"><label class="field-label" for="m-sim-month">Mulai Bulan</label>' +
    '<select class="input m-sim-sel-native" id="m-sim-month"></select>' +
    '<button type="button" class="m-sim-pick-btn" data-msim-pick="m-sim-month" aria-haspopup="dialog" aria-controls="m-sheet-sim-picker"><span class="m-sim-pick-val">Jan</span><span class="m-sim-pick-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></button></div>' +
    '<div class="field" id="m-sim-rep-wrap"><label class="field-label" for="m-sim-rep">Frekuensi</label>' +
    '<select class="input m-sim-sel-native" id="m-sim-rep"><option value="bulan">Tiap bulan</option><option value="sekali">Sekali saja</option><option value="n">Sekian kali</option></select>' +
    '<button type="button" class="m-sim-pick-btn" data-msim-pick="m-sim-rep" aria-haspopup="dialog" aria-controls="m-sheet-sim-picker"><span class="m-sim-pick-val">Tiap bulan</span><span class="m-sim-pick-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></button></div>' +
    '</div>' +
    '<div class="field" id="m-sim-cnt-wrap" hidden><label class="field-label" for="m-sim-cnt">Jumlah Bulan</label><input class="input mono" id="m-sim-cnt" type="number" min="1" max="12" value="3" /></div>' +
    '<div class="bento-2" id="m-sim-shift-wrap" style="gap:8px" hidden>' +
    '<div class="field"><label class="field-label" for="m-sim-shift-from">Dari Tanggal</label>' +
    '<select class="input m-sim-sel-native" id="m-sim-shift-from"></select>' +
    '<button type="button" class="m-sim-pick-btn" data-msim-pick="m-sim-shift-from" aria-haspopup="dialog" aria-controls="m-sheet-sim-picker"><span class="m-sim-pick-val">Pilih Tanggal</span><span class="m-sim-pick-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></button></div>' +
    '<div class="field"><label class="field-label" for="m-sim-shift-to">Ke Tanggal</label><input class="input" id="m-sim-shift-to" type="text" placeholder="YYYY-MM-DD" /></div>' +
    '</div>' +
    '<div class="err" id="m-sim-err" style="min-height:1em;font-size:0.74rem;color:var(--crimson)"></div>' +
    '<button type="submit" class="btn btn-primary">Tambahkan ke Simulasi</button></form></div>' +
    '</div></section>' +
    '<div class="modal-backdrop" id="m-sheet-sim-picker" role="dialog" aria-modal="true" aria-labelledby="m-sim-picker-title">' +
    '<div class="modal-sheet"><div class="ms-handle"></div><div class="ms-head"><div class="ms-title" id="m-sim-picker-title">Pilih Opsi</div><button type="button" class="icon-btn" id="m-sim-picker-close" aria-label="Tutup">✕</button></div>' +
    '<div class="ms-body"><div class="m-sim-sheet-list" id="m-sim-picker-list" role="listbox"></div></div></div></div>' +
    // TAB 6: PERJALANAN
    '<section class="tab-panel" id="m-tab-trip"><div class="stack" id="m-trip-root"></div></section>' +
    // TAB 7: PENGATURAN
    '<section class="tab-panel" id="m-tab-settings"><div class="stack">' +
    '<div class="card" id="m-card-settings-acct"><div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Akun &amp; Sinkron Cloud</h2><div style="font-size:0.71rem;color:var(--text-muted)" id="m-set-acct-status">● Mode Lokal</div></div><button type="button" class="btn btn-primary btn-sm" id="m-set-open-acct">Kelola</button></div></div>' +
    '<div class="card m-set-seasonal-card" id="m-card-settings-seasonal"><div class="card-hd m-set-seasonal-hd"><div class="m-set-seasonal-copy"><h2 class="card-title">Animasi Hari Raya</h2><div class="m-set-seasonal-sub" id="m-set-seasonal-sub">Ornamen &amp; partikel aktif otomatis saat hari raya</div></div><button type="button" class="m-set-switch" id="m-set-seasonal-toggle" role="switch" aria-checked="true" aria-label="Toggle Animasi Hari Raya"><span class="m-set-switch-thumb" aria-hidden="true"></span></button></div></div>' +
    '<div class="card" id="m-card-settings-notif"><div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Pengaturan Notifikasi</h2><div style="font-size:0.71rem;color:var(--text-muted)">Pengingat otomatis tagihan jatuh tempo</div></div><span class="badge b-em" id="m-notif-perm-badge">Aktif</span></div>' +
    '<div class="stack" style="gap:8px">' +
    '<button type="button" class="btn m-notif-activate-btn" id="m-btn-notif-activate">🔔 Pencet, untuk aktifkan notifikasi</button>' +
    '<div id="m-notif-ios-hint" style="display:none;font-size:0.71rem;line-height:1.38;color:var(--text-secondary);padding:7px 9px;border-radius:9px;background:var(--bg-subtle)"></div>' +
    '<label class="switch-row"><span><strong>Pengingat Bar HP</strong></span><input type="checkbox" id="m-set-notif-enabled" checked /></label>' +
    '<div class="field"><label class="field-label" for="m-set-rmh">Tampilkan yang jatuh tempo dalam</label><select class="input" id="m-set-rmh"><option value="3">3 hari ke depan (H-3)</option><option value="7" selected>7 hari ke depan (H-7)</option><option value="14">14 hari ke depan</option><option value="30">30 hari ke depan</option></select></div>' +
    '<label class="switch-row"><span>Saat tepat jatuh tempo (Hari-H)</span><input type="checkbox" id="m-set-notif-today" checked /></label>' +
    '<label class="switch-row"><span>Mendekati jatuh tempo (sesuai horizon)</span><input type="checkbox" id="m-set-notif-soon" checked /></label>' +
    '<label class="switch-row"><span>Tagihan terlewat belum dibayar</span><input type="checkbox" id="m-set-notif-late" checked /></label>' +
    '<label class="switch-row"><span><strong>Getaran sentuh</strong><div style="font-size:0.71rem;color:var(--text-muted);font-weight:400">Umpan balik getar saat tarik, ketuk tab, grafik, dan slider</div></span><input type="checkbox" id="m-set-haptic-enabled"' + (rkIsHapticsEnabled() ? ' checked' : '') + ' /></label>' +
    '<button type="button" class="btn btn-primary" id="m-btn-test-notif">🔔 Tes Notif Bar HP &amp; Izin Browser</button></div></div>' +
    '<div class="card" id="m-card-settings-backup"><div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Cadangan &amp; Ekspor Data</h2><div style="font-size:0.71rem;color:var(--text-muted)">Simpan salinan data ke perangkat</div></div></div>' +
    '<div class="bento-2" style="gap:8px">' +
    '<button type="button" class="list-row" style="justify-content:space-between;padding:9px 10px" data-mexp="json"><span>Cadangan</span><span class="badge b-ac">.JSON</span></button>' +
    '<button type="button" class="list-row" style="justify-content:space-between;padding:9px 10px" data-mexp="items"><span>Item Aktif</span><span class="badge b-em">.CSV</span></button>' +
    '<button type="button" class="list-row" style="justify-content:space-between;padding:9px 10px" data-mexp="bulan"><span>Bulanan</span><span class="badge b-em">.CSV</span></button>' +
    '<button type="button" class="list-row" style="justify-content:space-between;padding:9px 10px" data-mexp="ics"><span>Kalender</span><span class="badge b-nt">.ICS</span></button>' +
    '</div></div>' +
    '<div class="card" id="m-card-report"><div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Laporan Keuangan (PDF)</h2><div style="font-size:0.71rem;color:var(--text-muted)" id="m-rep-sub">Ringkasan kas &amp; tagihan</div></div>' +
    '<button type="button" class="btn btn-primary btn-sm" id="m-btn-dl-report">⬇ PDF</button></div>' +
    '<div class="pill-slider" id="m-rep-period-slider" style="margin-bottom:10px">' +
    '<button type="button" class="p-chip" data-mrep="d">Hari ini</button><button type="button" class="p-chip" data-mrep="w">Minggu ini</button><button type="button" class="p-chip active" data-mrep="m">Bulan ini</button><button type="button" class="p-chip" data-mrep="y">Tahun ini</button></div>' +
    '<div id="m-report-preview" class="stack" style="gap:10px"></div></div>' +
    '<div class="card" id="m-card-settings-update"><div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Pembaruan Aplikasi</h2><div style="font-size:0.71rem;color:var(--text-muted)">Rilis APK Android via GitHub Releases</div></div></div><div class="m-upd-status">Pembaruan hanya tersedia di aplikasi Android</div></div>' +
    '<div class="card" id="m-card-settings-desktop"' + (isNatMob ? ' hidden' : '') + '><div class="card-hd" style="margin-bottom:0"><div><h2 class="card-title">Versi Web Desktop</h2><div style="font-size:0.71rem;color:var(--text-muted)">Kembali ke tampilan web layar lebar di browser</div></div><button type="button" class="btn btn-secondary btn-sm" id="m-btn-settings-desktop" data-shell-switch="browser">Buka Versi Web Desktop</button></div></div>' +
    '<div class="m-set-build-ver" id="m-set-build-ver">Versi build: ' + esc((typeof window !== 'undefined' && window.RK_BUILD && window.RK_BUILD.id) ? window.RK_BUILD.id : 'dev') + '</div>' +
    '</div></section>' +
    '</main>' +
    '<button type="button" class="rk-btt-btn" id="m-btt-btn" aria-label="Kembali ke atas" title="Kembali ke atas">↑ Atas</button>' +
    // 5-SLOT FLOATING BOTTOM NAV WITH CURVED NOTCH & CENTER "+" FAB
    '<nav class="mob-bottom-nav" aria-label="Navigasi Aplikasi">' +
    '<div class="bn-bg" aria-hidden="true"><svg class="bn-bg-svg" id="m-bn-bg-svg" viewBox="0 0 362 62" fill="none" focusable="false"><path class="bn-bg-path" id="m-bn-bg-path" d="' + rkBuildNavNotchPath(362, 62) + '"/></svg></div>' +
    '<span class="bn-active-dot is-instant" id="m-bn-dot" data-active-slot="0" aria-hidden="true"></span>' +
    '<button type="button" class="bn-btn active" data-mtab="rincian" aria-label="Rincian" aria-current="page"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg></button>' +
    '<button type="button" class="bn-btn" data-mtab="kas" aria-label="Transaksi"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/></svg></button>' +
    '<div class="bn-center-slot"><button type="button" class="bn-plus-fab" id="m-yr-btn-center" aria-label="Tahun, bulan saldo, dan saldo awal" title="Tahun, bulan saldo, dan saldo awal"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>' +
    '<button type="button" class="bn-btn" data-mtab="jadwal" aria-label="Jadwal"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button>' +
    '<button type="button" class="bn-btn" id="m-btn-more" aria-label="Lainnya"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg><span class="m-upd-dot" id="m-more-upd-dot" style="display:none" aria-hidden="true"></span></button>' +
    '</nav>' +
    '<div class="phone-home-indicator" aria-hidden="true"></div>' +
    // SHEETS & POPOVERS (tidak memakai kelas .modal agar tidak bercampur dengan modal Browser Mode)
    '<div class="modal-backdrop" id="m-sheet-more"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><strong style="font-size:0.92rem">Menu &amp; Fitur Lain</strong><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-more">Tutup</button></div>' +
    '<div class="ms-body">' +
    '<button type="button" class="list-row" data-mgo="settings"><span><span class="m-upd-dot" id="m-upd-dot" style="display:none" aria-hidden="true"></span><strong>Pengaturan</strong> &middot; Notifikasi, akun, cadangan</span><span class="badge b-am" id="m-menu-cnt-rem">0 tempo</span></button>' +
    '<button type="button" class="list-row" data-mgo="sim"><span><strong>Simulasi</strong> &middot; Uji skenario saldo</span><span class="badge b-em" id="m-menu-cnt-sim">0 aktif</span></button>' +
    '<button type="button" class="list-row" data-mgo="trip"><span><strong>Perjalanan</strong> &middot; <span id="m-menu-trip-lbl">Kelola trip</span></span><span class="badge b-nt" id="m-menu-cnt-trip">0 trip</span></button>' +
    '<button type="button" class="list-row" id="m-menu-theme"><span><strong>Tema Tampilan</strong></span><span class="badge b-nt" id="m-menu-thm-lbl">Terang</span></button>' +
    '</div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-cf-zoom"><div class="modal-sheet cf-zoom-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><div><strong class="card-title">Kondisi Kas Realtime</strong><div style="font-size:0.72rem;color:var(--text-muted)" class="mono pv" id="m-cf-zoom-sub">Geser grafik ke kanan/kiri · ketuk titik untuk pin</div></div>' +
    '<div style="display:flex;gap:5px;flex-shrink:0"><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-cf-zoom">✕ Tutup</button></div></div>' +
    '<div class="ms-body" style="gap:8px;padding:12px 12px 16px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">' +
    '<div class="seg" role="group" aria-label="Rentang Grafik Zoom">' +
    '<button type="button" class="seg-btn" data-mzoom-range="w">Minggu</button>' +
    '<button type="button" class="seg-btn active" data-mzoom-range="m">Bulan</button>' +
    '<button type="button" class="seg-btn" data-mzoom-range="y">Tahun</button></div>' +
    '<div class="seg" id="m-cf-zoom-touch-seg" style="display:inline-flex" role="group" aria-label="Mode Sentuh">' +
    '<button type="button" class="seg-btn active" data-mzmode="scrub">Garis</button>' +
    '<button type="button" class="seg-btn" data-mzmode="pan">Geser</button></div>' +
    '<div class="cf-legend-bar" style="margin-bottom:0">' +
    '<span class="cf-legend-item"><span class="cf-legend-dot" style="background:var(--accent)"></span>Saldo Hari Ini</span>' +
    '<span class="cf-legend-item"><span class="cf-legend-dot" style="background:var(--emerald)"></span>Masa Depan</span>' +
    '<span class="cf-legend-item"><span class="cf-legend-dot" style="background:var(--crimson)"></span>&lt; Rp 0</span></div></div>' +
    '<div class="cf-zoom-stage" id="m-cf-zoom-stage"><div class="cf-zoom-scroll" id="m-cf-zoom-wrap"><svg id="m-svg-cf-zoom" class="is-zoom-wide" viewBox="0 0 920 340"></svg></div><div class="hud-tooltip" id="m-cf-zoom-tip"></div></div>' +
    '<div class="slider-wrap" style="margin-top:2px"><div class="slider-hd"><span style="font-size:0.71rem;color:var(--text-muted);font-weight:700">Geser garis grafik</span><span style="font-size:0.69rem;color:var(--accent-ink);font-weight:700" id="m-cf-zoom-scrub-lbl">Sentuh grafik atau geser &harr;</span></div>' +
    '<input type="range" class="modern-slider" id="m-cf-zoom-scrub" min="0" max="100" step="1" value="50" data-haptic="slider" /></div>' +
    '<div id="m-cf-zoom-insp" style="display:none;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:var(--bg-subtle);font-size:0.74rem"></div>' +
    '</div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-periode"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><div><strong class="card-title">Tahun, bulan saldo, saldo awal</strong><div style="font-size:0.72rem;color:var(--text-muted)" class="mono pv" id="m-cfg-sum">-</div></div>' +
    '<button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-periode">✕</button></div>' +
    '<div class="ms-body"><div class="field"><span class="field-label">Pilih / Kelola Tahun</span><div style="display:flex;gap:6px;flex-wrap:wrap" id="m-yr-pills"></div></div>' +
    '<div class="bento-2"><div class="field"><label class="field-label" for="m-cfg-year">Tahun</label><input class="input mono" id="m-cfg-year" type="number" min="1900" max="2200" /></div>' +
    '<div class="field"><label class="field-label" for="m-cfg-sm">Bulan saldo</label><select class="input" id="m-cfg-sm"></select></div></div>' +
    '<div class="field"><label class="field-label" for="m-cfg-saldo">Saldo awal (Rp)</label><input class="input mono" id="m-cfg-saldo" type="text" inputmode="numeric" data-num-fmt="rp" data-slider-sync="m-cfg-saldo-slider" placeholder="25.000.000" /></div>' +
    '<div class="slider-wrap"><div class="slider-hd"><span style="font-weight:700">Atur Cepat Saldo</span><span class="slider-val-pill pv" id="m-cfg-saldo-ro">Rp 0</span></div>' +
    '<input type="range" class="modern-slider" id="m-cfg-saldo-slider" min="0" max="50000000" step="100000" value="0" data-num-target="m-cfg-saldo" /></div></div>' +
    '<div class="ms-foot"><button type="button" class="btn btn-crimson btn-sm" id="m-cfg-del" style="margin-right:auto">Hapus Tahun</button>' +
    '<button type="button" class="btn btn-secondary" data-mclose="m-sheet-periode">Tutup</button><button type="button" class="btn btn-primary" id="m-cfg-save">Simpan</button></div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-chip"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><div><strong id="m-cp-title">Tagihan</strong><div style="font-size:0.73rem;color:var(--text-muted)" id="m-cp-sub">Rp 0</div></div>' +
    '<button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-chip">✕</button></div>' +
    '<div class="ms-body"><button type="button" class="list-row" data-cp-act="paid" style="color:var(--emerald);font-weight:700">✓ Tandai sudah dibayar</button>' +
    '<button type="button" class="list-row" data-cp-act="unpaid">○ Tandai belum dibayar</button>' +
    '<button type="button" class="list-row" data-cp-act="skip" style="color:var(--text-muted)">⊘ Lewati tagihan ini</button>' +
    '<button type="button" class="list-row" data-cp-act="edit" style="color:var(--accent-ink);font-weight:700">✎ Ubah harga / geser jadwal...</button></div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-scenario"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><div><strong class="card-title" id="m-ms-title">Ubah Harga / Jadwal</strong><div style="font-size:0.70rem;color:var(--text-muted)">Pilih penyesuaian tanpa merusak catatan lama</div></div><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-scenario">✕</button></div>' +
    '<div class="ms-body" style="gap:11px"><div class="m-scen-grid" id="m-scen-tabs">' +
    '<button type="button" class="m-scen-card active" data-mscen="change_price"><strong>Harga berubah</strong><span>Mulai bulan tertentu</span></button>' +
    '<button type="button" class="m-scen-card" data-mscen="temp_price"><strong>Harga sementara</strong><span>Promo rentang bulan</span></button>' +
    '<button type="button" class="m-scen-card" data-mscen="cycle"><strong>Ganti siklus</strong><span>Bulanan / 28 hari / tahun</span></button>' +
    '<button type="button" class="m-scen-card" data-mscen="shift"><strong>Geser tanggal</strong><span>Undur / majukan tanggal</span></button>' +
    '</div>' +
    '<div id="m-scen-fields" class="stack m-scen-panel"></div>' +
    '<div class="scen-preview" id="m-scen-preview" aria-live="polite"></div>' +
    '<div id="m-ms-err" style="color:var(--crimson);font-size:0.74rem;font-weight:600"></div></div>' +
    '<div class="ms-foot"><button type="button" class="btn btn-secondary" data-mclose="m-sheet-scenario">Batal</button><button type="button" class="btn btn-primary" id="m-btn-save-scen">Simpan</button></div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-trip"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><strong class="card-title" id="m-kpt-title">Perjalanan Baru</strong><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-trip">✕</button></div>' +
    '<form id="m-trip-meta-form" style="display:flex;flex-direction:column;min-height:0;flex:1" novalidate><div class="ms-body">' +
    '<div class="field"><label class="field-label" for="m-kp-name">Nama perjalanan</label><input class="input" id="m-kp-name" maxlength="30" placeholder="mis. Tokyo - Osaka 9D8N" required /></div>' +
    '<div class="bento-2"><div class="field"><span class="field-label">Mulai</span>' + mobDateFieldHtml('m-kp-start', '', false) + '</div>' +
    '<div class="field"><span class="field-label">Selesai</span>' + mobDateFieldHtml('m-kp-end', '', true) + '</div></div>' +
    '<div class="bento-2"><div class="field"><label class="field-label" for="m-kp-use-budget">Anggaran</label><select class="input" id="m-kp-use-budget"><option value="0" selected>Belum ditentukan</option><option value="1">Tetapkan anggaran</option></select></div>' +
    '<div class="field" id="m-kp-budget-wrap"><label class="field-label" for="m-kp-budget">Anggaran (Rp)</label><input class="input mono" id="m-kp-budget" type="text" inputmode="numeric" data-num-fmt="rp" data-num-only="int" placeholder="mis. 10.000.000" /></div></div>' +
    '<div class="bento-2"><div class="field"><label class="field-label" for="m-kp-cur">Mata uang asing</label><input class="input" id="m-kp-cur" maxlength="3" placeholder="JPY" style="text-transform:uppercase" /></div>' +
    '<div class="field"><label class="field-label" for="m-kp-rate">Kurs (Rp / 1 unit)</label><input class="input mono" id="m-kp-rate" type="text" inputmode="decimal" data-num-only="dec" placeholder="108.5" /><div class="trip-rate-read pv" id="m-kp-rate-read" aria-live="polite" hidden></div></div></div>' +
    '<div class="trip-multi-cur-box">' +
    '<label class="trip-switch-row" for="m-kp-multi-cur"><input type="checkbox" id="m-kp-multi-cur" /><span>Gunakan beberapa mata uang</span></label>' +
    '<div id="m-kp-fxs-wrap" class="stack" style="display:none;gap:8px;margin-top:8px">' +
    '<div id="m-kp-fxs-list" class="stack" style="gap:6px"></div>' +
    '<div id="m-kp-fxs-err" role="alert" style="color:var(--crimson);font-size:0.74rem;font-weight:600"></div>' +
    '<div><button type="button" class="btn btn-secondary btn-sm" id="m-kp-fxs-add">+ Tambah mata uang</button></div>' +
    '</div></div></div>' +
    '<div class="ms-foot"><button type="button" class="btn btn-secondary" data-mclose="m-sheet-trip">Batal</button><button type="submit" class="btn btn-primary">Simpan</button></div></form></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-backup"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><strong class="card-title">Cadangan &amp; Ekspor</strong><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-backup">✕</button></div>' +
    '<div class="ms-body"><button type="button" class="list-row" data-mexp="json"><span>Cadangan Lengkap</span><span class="badge b-ac">.JSON</span></button>' +
    '<button type="button" class="list-row" data-mexp="items"><span>Item Tahun Ini</span><span class="badge b-em">.CSV</span></button>' +
    '<button type="button" class="list-row" data-mexp="bulan"><span>Rincian Bulanan</span><span class="badge b-em">.CSV</span></button>' +
    '<button type="button" class="list-row" data-mexp="ics"><span>Kalender Pengingat</span><span class="badge b-nt">.ICS</span></button></div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-acct"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><div style="display:flex;align-items:center;gap:10px"><span class="rk-brand-tile" style="width:32px;height:32px" aria-hidden="true"><svg viewBox="0 0 64 64"><use href="#rk-brand-symbol"/></svg></span><strong class="card-title">Akun &amp; Sinkron Cloud</strong></div><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-acct">✕</button></div>' +
    '<div class="ms-body" id="m-acct-body"></div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-trip-share"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><strong class="card-title">Bagikan Itinerary</strong><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-trip-share" aria-label="Tutup">✕</button></div>' +
    '<div class="ms-body">' +
    '<label class="m-sh-check"><input type="checkbox" id="m-sh-inc-cost" checked /><span>Sertakan rincian biaya</span></label>' +
    '<div class="stack" style="gap:8px">' +
    '<button type="button" class="btn btn-primary" data-msh="wa">Kirim teks (WhatsApp)</button>' +
    '<button type="button" class="btn btn-secondary" data-msh="copy">Salin teks</button>' +
    '<button type="button" class="btn btn-secondary" data-msh="pdf">Simpan / bagikan PDF</button></div>' +
    '<div class="m-sh-status" id="m-sh-status" role="status" aria-live="polite"></div></div>' +
    '<div class="ms-foot"><button type="button" class="btn btn-secondary" data-mclose="m-sheet-trip-share">Tutup</button></div></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-trip-xl"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><strong class="card-title">Impor dari Excel</strong><button type="button" class="btn btn-secondary btn-sm" data-mclose="m-sheet-trip-xl" aria-label="Tutup">✕</button></div>' +
    '<form id="m-trip-xl-form" style="display:flex;flex-direction:column;min-height:0;flex:1" novalidate><div class="ms-body">' +
    '<div class="m-xl-summary pv" id="m-xl-summary"></div>' +
    '<div class="field"><label class="field-label" for="m-xl-name">Nama perjalanan</label><input class="input" id="m-xl-name" maxlength="30" placeholder="mis. Tokyo - Osaka" required /></div>' +
    '<div class="bento-2"><div class="field"><label class="field-label" for="m-xl-cur">Mata uang</label><input class="input" id="m-xl-cur" maxlength="3" placeholder="JPY" style="text-transform:uppercase" /></div>' +
    '<div class="field"><label class="field-label" for="m-xl-rate">Kurs (Rp / 1 unit)</label><input class="input mono" id="m-xl-rate" type="text" inputmode="decimal" data-num-only="dec" placeholder="110" /><div class="trip-rate-read pv" id="m-xl-rate-read" aria-live="polite" hidden></div></div></div>' +
    '<div class="m-xl-err" id="m-xl-err" role="alert"></div></div>' +
    '<div class="ms-foot"><button type="button" class="btn btn-secondary" data-mclose="m-sheet-trip-xl">Batal</button><button type="submit" class="btn btn-primary" id="m-xl-submit">Impor</button></div></form></div></div>' +
    '<div class="modal-backdrop" id="m-sheet-actual" role="dialog" aria-modal="true" aria-labelledby="m-act-title"><div class="modal-sheet"><div class="ms-handle"></div>' +
    '<div class="ms-head"><div><strong class="card-title" id="m-act-title">Harga Sebenarnya di Lapangan</strong><div class="msc-sub" id="m-act-item"></div></div><button type="button" class="btn btn-secondary btn-sm" id="m-act-close" data-mclose="m-sheet-actual" aria-label="Tutup">✕</button></div>' +
    '<form id="m-trip-actual-form" style="display:flex;flex-direction:column;min-height:0;flex:1" novalidate><div class="ms-body">' +
    '<div class="trip-act-est-box pv" id="m-act-est">Estimasi: Rp 0</div>' +
    '<label class="trip-act-fx-tog" id="m-act-fx-toggle-wrap" hidden><input type="checkbox" id="m-act-use-fx" /><span>Gunakan mata uang asing</span></label>' +
    '<div class="trip-act-inputs" id="m-act-inputs">' +
    '<div class="field trip-act-col-ax"><label class="field-label" for="m-act-ax" id="m-act-ax-lbl">Harga di lapangan (Rp)</label><input class="input mono" id="m-act-ax" type="text" inputmode="numeric" data-num-only="int" placeholder="0" required /></div>' +
    '<div class="field trip-act-col-au" id="m-act-au-wrap" hidden><label class="field-label" for="m-act-au">Mata uang</label><select class="input" id="m-act-au" aria-label="Mata uang aktual"></select></div>' +
    '<div class="field trip-act-col-ak" id="m-act-ak-wrap" hidden><label class="field-label" for="m-act-ak" id="m-act-ak-lbl">Kurs</label><input class="input mono" id="m-act-ak" type="text" inputmode="decimal" data-num-only="dec" placeholder="Ikut kurs" /></div>' +
    '</div>' +
    '<div class="trip-field-err" id="m-act-ax-err" role="alert" hidden></div><div class="trip-field-err" id="m-act-ak-err" role="alert" hidden></div>' +
    '<div class="trip-rate-read pv" id="m-act-ak-read" aria-live="polite" hidden></div><div class="msc-sub trip-act-help" id="m-act-ak-help" hidden></div>' +
    '<div class="trip-act-prev pv" id="m-act-prev" aria-live="polite"></div><div class="trip-act-prev-det pv" id="m-act-prev-det"></div>' +
    '</div><div class="ms-foot"><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);margin-right:auto" id="m-act-del" hidden>Hapus harga aktual</button><button type="button" class="btn btn-secondary" id="m-act-cancel" data-mclose="m-sheet-actual">Batal</button><button type="submit" class="btn btn-primary" id="m-act-save">Simpan</button></div></form></div></div>' +
    '<div class="m-cal-sheet-backdrop" id="m-cal-sheet-backdrop" role="presentation" aria-hidden="true">' +
    '<div class="m-cal-sheet" id="m-cal-sheet" role="dialog" aria-modal="true" aria-labelledby="m-cal-sheet-title"><div class="ms-handle" aria-hidden="true"></div>' +
    '<div class="m-cal-sh-head"><strong class="card-title" id="m-cal-sheet-title">Pilih tanggal</strong><button type="button" class="btn btn-secondary btn-sm m-cal-sh-x" data-mcal-close="1" aria-label="Tutup kalender">✕</button></div>' +
    '<div class="m-cal-sh-body" id="m-cal-sheet-body"></div>' +
    '<div class="m-cal-sh-foot" id="m-cal-sheet-foot"></div></div></div>' +
    '<div class="m-fupd-backdrop" id="m-force-upd-backdrop" role="presentation" aria-hidden="true">' +
    '<div class="m-fupd-dialog" id="m-fupd-dialog" role="alertdialog" aria-modal="true" aria-labelledby="m-fupd-title" aria-describedby="m-fupd-desc">' +
    '<div class="m-fupd-ico" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 19h14"/></svg></div>' +
    '<h2 class="m-fupd-title" id="m-fupd-title">Pembaruan Wajib Tersedia</h2>' +
    '<p class="m-fupd-desc" id="m-fupd-desc">Versi baru RenKeu sudah siap. Perbarui aplikasi sekarang untuk melanjutkan.</p>' +
    '<div class="m-fupd-meta" id="m-fupd-meta"></div>' +
    '<div class="m-fupd-actions">' +
    '<button type="button" class="btn btn-secondary m-fupd-btn-no" id="m-fupd-no">Tidak</button>' +
    '<button type="button" class="btn btn-primary m-fupd-btn-yes" id="m-fupd-yes">Update</button>' +
    '</div></div></div>' +
    '<input type="file" id="m-xl-file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" hidden />' +
    '<div class="notif-popover" id="m-notif-popover"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-weight:800;font-size:0.82rem">Pengingat Jatuh Tempo</span>' +
    '<button type="button" class="btn btn-secondary btn-sm" id="m-pop-to-set">Atur Notif &rarr;</button></div><div id="m-pop-os-cta"></div><div class="stack" style="gap:7px" id="m-notif-pop-list"></div>' +
    '<button type="button" class="btn btn-primary btn-sm" style="width:100%;margin-top:8px" id="m-pop-preview">🔔 Preview Notif di Bar HP</button></div>' +
    '<div class="toast-box" id="m-toast-box" role="status" aria-live="polite"></div>' +
    '</div></div></div>'
  );
}

function rkSyncMobScrollUi() {
  var mm = $('m-main');
  var sy = (mm ? mm.scrollTop : 0) || (typeof window !== 'undefined' ? (window.scrollY || 0) : 0);
  var tb = document.querySelector('#mobile-app-shell .mob-topbar');
  if (tb) tb.classList.toggle('is-scrolled', sy > 8);
  var hb = document.querySelector('#mobile-app-shell .apk-header-block');
  if (hb) hb.classList.toggle('is-scrolled', sy > 8);
  var btt = $('m-btt-btn');
  if (btt) btt.classList.toggle('is-visible', sy > 280);
}

function rkInitCapacitorStatusBar() {
  if (typeof window === 'undefined' || !window.Capacitor) return;
  if (typeof window.Capacitor.isNativePlatform === 'function' && !window.Capacitor.isNativePlatform()) return;
  if (window._rkCapSbInit) return;
  window._rkCapSbInit = true;
  try {
    var sb = window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar;
    if (sb) {
      if (typeof sb.setOverlaysWebView === 'function') sb.setOverlaysWebView({ overlay: true }).catch(function () {});
      if (typeof sb.setStyle === 'function') sb.setStyle({ style: 'DARK' }).catch(function () {});
      if (typeof sb.setBackgroundColor === 'function') sb.setBackgroundColor({ color: '#00000000' }).catch(function () {});
    }
    if (typeof document !== 'undefined' && document.body && typeof getComputedStyle === 'function') {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top, 0px);pointer-events:none;visibility:hidden;';
      document.body.appendChild(probe);
      var sat = parseFloat(getComputedStyle(probe).height) || 0;
      probe.remove();
      if (sat <= 0) {
        if (sb && typeof sb.getInfo === 'function') {
          sb.getInfo().then(function (info) {
            var h = info && Number(info.height);
            document.documentElement.style.setProperty('--rk-safe-top', (h > 0 ? h : 28) + 'px');
            if (typeof rkSyncHeaderMotif === 'function') rkSyncHeaderMotif();
          }).catch(function () {
            document.documentElement.style.setProperty('--rk-safe-top', '28px');
          });
        } else {
          document.documentElement.style.setProperty('--rk-safe-top', '28px');
        }
      }
    }
  } catch (e) {}
}

var _rkLastBackAt = 0;

function rkIsCapacitorNative() {
  if (typeof window === 'undefined' || !window.Capacitor) return false;
  if (typeof window.Capacitor.isNativePlatform === 'function') {
    return !!window.Capacitor.isNativePlatform();
  }
  return true;
}

var RK_HAPTICS_LS = 'rk-haptics';
var RK_HAPTIC_TICK_MS = 40;
var _rkLastTickHapticAt = 0;

function rkIsHapticsEnabled() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(RK_HAPTICS_LS) === '0') return false;
  } catch (e) {}
  return true;
}

function rkSetHapticsEnabled(on) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RK_HAPTICS_LS, on ? '1' : '0');
  } catch (e) {}
}

// Satu pintu haptic Mode APK: Capacitor Haptics -> fallback navigator.vibrate -> no-op.
// Di Android, Haptics.vibrate({ duration: 12 }) dipilih untuk tick karena HapticsSelectionType
// pada @capacitor/haptics berdurasi 100ms dan mensyaratkan selectionStart().
function rkHaptic(kind) {
  if (kind !== 'arm' && kind !== 'refresh' && kind !== 'tick' && kind !== 'edge' && kind !== 'tap' && kind !== 'success' && kind !== 'error') return false;
  if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return false;
  if (!rkIsHapticsEnabled()) return false;
  if (kind === 'tick') {
    var now = Date.now();
    if (now - _rkLastTickHapticAt < RK_HAPTIC_TICK_MS) return false;
    _rkLastTickHapticAt = now;
  }
  var hp = typeof rkCapPlugin === 'function' ? rkCapPlugin('Haptics') : null;
  if (hp) {
    try {
      var res = null;
      var called = false;
      if (kind === 'arm' || kind === 'tap') {
        if (typeof hp.impact === 'function') { called = true; res = hp.impact({ style: 'LIGHT' }); }
        else if (kind === 'tap' && typeof hp.vibrate === 'function') { called = true; res = hp.vibrate({ duration: 12 }); }
      } else if (kind === 'refresh' || kind === 'edge') {
        if (typeof hp.impact === 'function') { called = true; res = hp.impact({ style: 'MEDIUM' }); }
      } else if (kind === 'success') {
        if (typeof hp.notification === 'function') { called = true; res = hp.notification({ type: 'SUCCESS' }); }
        else if (typeof hp.impact === 'function') { called = true; res = hp.impact({ style: 'MEDIUM' }); }
      } else if (kind === 'error') {
        if (typeof hp.notification === 'function') { called = true; res = hp.notification({ type: 'ERROR' }); }
        else if (typeof hp.vibrate === 'function') { called = true; res = hp.vibrate({ duration: 60 }); }
      } else if (kind === 'tick') {
        if (typeof hp.vibrate === 'function') { called = true; res = hp.vibrate({ duration: 12 }); }
        else if (typeof hp.impact === 'function') { called = true; res = hp.impact({ style: 'LIGHT' }); }
      }
      if (res && typeof res.catch === 'function') res.catch(function () {});
      return called;
    } catch (e) {
      return false;
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    var pattern = kind === 'success' ? 32 : kind === 'error' ? [45, 55, 70] : kind === 'tap' ? 10 : kind === 'arm' ? 14 : kind === 'refresh' ? 22 : kind === 'edge' ? 24 : 8;
    try {
      navigator.vibrate(pattern);
      return true;
    } catch (e) {
      return false;
    }
  }
  return false;
}

if (typeof window !== 'undefined') {
  window.rkHaptic = rkHaptic;
  window.rkIsHapticsEnabled = rkIsHapticsEnabled;
  window.rkSetHapticsEnabled = rkSetHapticsEnabled;
}

function rkHandleAndroidBack() {
  if (!rkIsCapacitorNative()) return false;
  if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return false;
  if (_rkForceUpdateActive) return 'force-update-blocked';
  if (_rkForceUpdateLocked) return 'force-update-locked';

  // 1. Tutup popover / dropdown yang terbuka (Akun, notifikasi, kalender/dropdown)
  var ap = $('m-acct-popover');
  if (ap && ap.classList.contains('open')) {
    ap.classList.remove('open');
    if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
    return 'popover-acct';
  }
  var np = $('m-notif-popover');
  if (np && np.classList.contains('open')) {
    np.classList.remove('open');
    if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
    return 'popover-notif';
  }
  var calSheet = $('m-cal-sheet-backdrop');
  if (calSheet && calSheet.classList.contains('open')) {
    mobCloseCalSheet(true);
    return 'cal-sheet';
  }
  var calPop = document.querySelector('#mobile-app-shell .picker-popover.open');
  if (calPop) {
    mobCloseCalPopover(calPop);
    return 'cal-popover';
  }
  var dd = document.querySelector('#mobile-app-shell .mcal-pop.open, #mobile-app-shell .open[id$="-cal"], #mobile-app-shell .cat-drop.open');
  if (dd) {
    dd.classList.remove('open');
    return 'dropdown';
  }

  // 2. Tutup dialog konfirmasi / modal yang terbuka
  var dlg = document.querySelector('#cf:not([hidden]), #lg:not([hidden]), .modal:not([hidden])');
  if (dlg) {
    var closeBtn = dlg.querySelector('#lgc, #yr-close, #qtx-close, #kpf-close, #rep-m-cl, [data-cf="later"], [data-close-modal]');
    if (closeBtn) closeBtn.click();
    if (!dlg.hidden) {
      if (typeof brCloseModal === 'function' && dlg.id) brCloseModal(dlg.id);
      else {
        dlg.classList.remove('open');
        dlg.hidden = true;
      }
    }
    return 'modal';
  }

  // 3. Tutup bottom sheet yang terbuka (pakai mobCloseSheet agar animasi Fase 2 & reduced-motion terjaga)
  var sheet = document.querySelector('#mobile-app-shell .modal-backdrop.open');
  if (sheet && sheet.id) {
    mobCloseSheet(sheet.id);
    return 'sheet';
  }

  // 4. Jika di tab selain Rincian: kembali ke tab Rincian
  if ((MOB_STATE.tab || 'rincian') !== 'rincian') {
    switchMobileTab('rincian');
    return 'tab-rincian';
  }

  // 5. Di Rincian tanpa overlay: tekan dua kali dalam 2 detik untuk keluar
  var now = Date.now();
  if (now - _rkLastBackAt < 2000) {
    _rkLastBackAt = 0;
    var appPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (appPlugin && typeof appPlugin.exitApp === 'function') appPlugin.exitApp();
    return 'exit';
  }
  _rkLastBackAt = now;
  showMobToast('Tekan lagi untuk keluar');
  return 'toast-exit';
}

function rkInitCapacitorBackButton() {
  if (!rkIsCapacitorNative()) return;
  if (window._rkCapBackBound) return;
  var appPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!appPlugin || typeof appPlugin.addListener !== 'function') return;
  window._rkCapBackBound = true;
  appPlugin.addListener('backButton', function () {
    if (typeof window.rkHandleAndroidBack === 'function') window.rkHandleAndroidBack();
    else rkHandleAndroidBack();
  });
}

if (typeof window !== 'undefined') {
  window.rkHandleAndroidBack = rkHandleAndroidBack;
  window.rkInitCapacitorBackButton = rkInitCapacitorBackButton;
  window.rkIsForceUpdateBlocking = function () {
    if (_rkForceUpdateActive) return 'force-update-blocked';
    if (_rkForceUpdateLocked) return 'force-update-locked';
    return '';
  };
}

function rkBuildNavNotchPath(w, h) {
  var W = Math.max(240, Math.round(Number(w) || 362));
  var H = Math.max(52, Math.round(Number(h) || 62));
  var R = Math.min(26, Math.floor((H - 4) / 2));
  var cx = W / 2;
  var cy = 2;
  var rN = 35;
  var rF = 12;
  var sumR = rN + rF;
  var dyC = rF - cy;
  var dx = Math.sqrt(sumR * sumR - dyC * dyC);
  var t = rN / sumR;
  var tx = dx * t;
  var ty = cy + dyC * t;
  return (
    'M ' + R + ' 0 ' +
    'L ' + (cx - dx).toFixed(2) + ' 0 ' +
    'A ' + rF + ' ' + rF + ' 0 0 1 ' + (cx - tx).toFixed(2) + ' ' + ty.toFixed(2) + ' ' +
    'A ' + rN + ' ' + rN + ' 0 0 0 ' + (cx + tx).toFixed(2) + ' ' + ty.toFixed(2) + ' ' +
    'A ' + rF + ' ' + rF + ' 0 0 1 ' + (cx + dx).toFixed(2) + ' 0 ' +
    'L ' + (W - R).toFixed(2) + ' 0 ' +
    'A ' + R + ' ' + R + ' 0 0 1 ' + W + ' ' + R + ' ' +
    'L ' + W + ' ' + (H - R) + ' ' +
    'A ' + R + ' ' + R + ' 0 0 1 ' + (W - R).toFixed(2) + ' ' + H + ' ' +
    'L ' + R + ' ' + H + ' ' +
    'A ' + R + ' ' + R + ' 0 0 1 0 ' + (H - R) + ' ' +
    'L 0 ' + R + ' ' +
    'A ' + R + ' ' + R + ' 0 0 1 ' + R + ' 0 Z'
  );
}

var _rkMobNavDotRaf = null;
function rkSyncMobNavLayout(skipDotAnim) {
  var nav = document.querySelector('#mobile-app-shell .mob-bottom-nav');
  if (!nav) return;
  var svg = nav.querySelector('.bn-bg-svg');
  var pathEl = nav.querySelector('.bn-bg-path');
  var navRect = typeof nav.getBoundingClientRect === 'function' ? nav.getBoundingClientRect() : null;
  var w = navRect && navRect.width > 0 ? Math.round(navRect.width) : 0;
  var h = navRect && navRect.height > 0 ? Math.round(navRect.height) : 62;
  if (w > 0 && svg && pathEl) {
    var key = w + 'x' + h;
    if (nav._rkNotchKey !== key) {
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      pathEl.setAttribute('d', rkBuildNavNotchPath(w, h));
      nav._rkNotchKey = key;
    }
  }
  var dot = $('m-bn-dot');
  if (!dot) return;
  var activeBtn = nav.querySelector('.bn-btn.active') || nav.querySelector('.bn-btn[data-mtab="rincian"]');
  var tabKey = activeBtn ? (activeBtn.getAttribute('data-mtab') || (activeBtn.id === 'm-btn-more' ? 'more' : 'rincian')) : 'rincian';
  var slotMap = { rincian: 0, kas: 1, jadwal: 3, more: 4 };
  var slotIdx = slotMap[tabKey] != null ? slotMap[tabKey] : 0;
  var btnRect = activeBtn && typeof activeBtn.getBoundingClientRect === 'function' ? activeBtn.getBoundingClientRect() : null;
  var dotX;
  if (navRect && navRect.width > 0 && btnRect && btnRect.width > 0) {
    dotX = (btnRect.left - navRect.left) + (btnRect.width / 2) - 2.5;
  } else {
    var baseW = 362;
    var centerCol = 84;
    var sideCol = (baseW - centerCol) / 4;
    var centers = {
      0: sideCol * 0.5,
      1: sideCol * 1.5,
      3: sideCol * 2 + centerCol + sideCol * 0.5,
      4: sideCol * 2 + centerCol + sideCol * 1.5,
    };
    dotX = (centers[slotIdx] != null ? centers[slotIdx] : centers[0]) - 2.5;
  }
  if (_rkMobNavDotRaf && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(_rkMobNavDotRaf);
    _rkMobNavDotRaf = null;
  }
  var instant = !!skipDotAnim || (typeof rkIsReducedMotion === 'function' && rkIsReducedMotion());
  if (instant) {
    dot.classList.add('is-instant');
  } else if (dot.classList.contains('is-instant')) {
    void dot.offsetWidth;
    dot.classList.remove('is-instant');
  }
  dot.setAttribute('data-active-slot', String(slotIdx));
  dot.style.setProperty('--bn-dot-x', dotX.toFixed(2) + 'px');
  if (instant && typeof requestAnimationFrame === 'function') {
    _rkMobNavDotRaf = requestAnimationFrame(function () {
      _rkMobNavDotRaf = null;
      dot.classList.remove('is-instant');
    });
  }
}

if (typeof window !== 'undefined') {
  window.rkBuildNavNotchPath = rkBuildNavNotchPath;
  window.rkSyncMobNavLayout = rkSyncMobNavLayout;
}

function ensureMobileShell() {
  var root = $('mobile-app-shell');
  if (!root) return null;
  if (!root.querySelector('.mob-shell')) {
    root.innerHTML = mobShellTemplate();
    setMobPhoneFrame(mobDefaultFrame());
    rkInitCapacitorStatusBar();
    rkInitCapacitorBackButton();
    bindMobileShellEvents(root);
    if (rkIsCapacitorNative() && !window._rkUpdAutoScheduled) {
      window._rkUpdAutoScheduled = true;
      setTimeout(function () {
        if (typeof rkCleanupApkCacheOnStart === 'function') rkCleanupApkCacheOnStart();
        if (typeof rkBindUpdAppStateResume === 'function') rkBindUpdAppStateResume();
        if (typeof rkCheckForceUpdateOnColdStart === 'function') rkCheckForceUpdateOnColdStart();
      }, 400);
    }
    var mm = $('m-main');
    if (mm && !mm._mobScrollBound) {
      mm._mobScrollBound = true;
      mm.addEventListener('scroll', rkSyncMobScrollUi, { passive: true });
    }
    rkSyncMobScrollUi();
    var bnavEl = root.querySelector('.mob-bottom-nav');
    if (bnavEl && typeof ResizeObserver === 'function' && !bnavEl._rkNavRo) {
      bnavEl._rkNavRo = new ResizeObserver(function () {
        rkSyncMobNavLayout(true);
      });
      bnavEl._rkNavRo.observe(bnavEl);
    }
    rkSyncMobNavLayout(true);
    if (typeof rkSyncUpdateDots === 'function') rkSyncUpdateDots();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () { rkSyncMobNavLayout(true); });
    }
    if (typeof window !== 'undefined' && !window._rkMobResizeMotifBound) {
      window._rkMobResizeMotifBound = true;
      window.addEventListener('resize', function () {
        if (typeof rkSyncHeaderMotif === 'function') rkSyncHeaderMotif();
        rkSyncMobNavLayout(true);
      }, { passive: true });
    }
  }
  var ms = root.querySelector('.mob-shell');
  if (ms) ms.setAttribute('data-mtab-active', MOB_STATE.tab || 'rincian');
  if (typeof rkSyncHeaderMotif === 'function') rkSyncHeaderMotif(MOB_STATE.tab || 'rincian');
  return root;
}

function switchMobileTab(tabId) {
  if (_rkForceUpdateLocked && tabId !== 'settings') return;
  if (tabId === 'item') {
    tabId = 'jadwal';
    MOB_STATE.jadwalSub = 'add';
  }
  mobCloseAllCalPopovers();
  var prevMobTab = MOB_STATE.tab;
  MOB_STATE.tab = tabId;
  if (tabId === 'trip' && prevMobTab !== 'trip') {
    MOB_STATE.tripView = 'list';
    MOB_STATE.tripEditIt = null;
    MOB_STATE.tripEditBk = null;
    MOB_STATE.tripGoalEdit = false;
  }
  var ms = document.querySelector('#mobile-app-shell .mob-shell');
  if (ms) {
    ms.setAttribute('data-mtab-active', tabId);
    if (tabId !== 'rincian') {
      ms.removeAttribute('data-ptr-pull');
      ms.classList.remove('is-ptr-snapping');
      ms.style.removeProperty('--ptr-hdr-y');
    }
  }
  if (typeof rkSyncHeaderMotif === 'function') rkSyncHeaderMotif(tabId);
  if ($('m-acct-popover') && $('m-acct-popover').classList.contains('open')) {
    $('m-acct-popover').classList.remove('open');
    if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
  }
  document.querySelectorAll('#mobile-app-shell .tab-panel').forEach(function (el) {
    el.classList.toggle('active', el.id === 'm-tab-' + tabId);
  });
  document.querySelectorAll('#mobile-app-shell .mob-bottom-nav [data-mtab]').forEach(function (b) {
    var on = b.getAttribute('data-mtab') === tabId;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  var mb = $('m-btn-more');
  if (mb) {
    var moreOn = ['sim', 'trip', 'settings'].indexOf(tabId) >= 0;
    mb.classList.toggle('active', moreOn);
    if (moreOn) mb.setAttribute('aria-current', 'page');
    else mb.removeAttribute('aria-current');
  }
  rkSyncMobNavLayout(false);
  var mm = $('m-main');
  if (mm) mm.scrollTop = 0;
  rkSyncMobScrollUi();
  renderMobileTab(tabId);
  initMobDragSliders();
  mobPaintAllSliders();
  if (typeof rkEnhanceCheckboxes === 'function') rkEnhanceCheckboxes($('mobile-app-shell'));
  if (typeof rkSyncSegPills === 'function') rkSyncSegPills($('mobile-app-shell'), false);
  if (prevMobTab !== tabId && typeof rkScheduleEntrance === 'function') rkScheduleEntrance('mobile-app', tabId);
}

function renderMobileTab(tabId) {
  if (tabId === 'rincian') renderMobRincian();
  else if (tabId === 'kas') renderMobKas();
  else if (tabId === 'jadwal') renderMobJadwal();
  else if (tabId === 'sim') renderMobSim();
  else if (tabId === 'trip') renderMobTrip();
  else if (tabId === 'settings') renderMobSettings();
}

function renderMobRincian() {
  var c = calc(),
    y = +S.year,
    R = c.rows,
    P = kasLinked(),
    KB = P ? kasBal(P) : { bal: S.saldo, A: { n: 0 } },
    rw = P ? kasRunway(P, KB.bal) : null,
    ys = typeof yearFlowSummary === 'function' ? yearFlowSummary() : { startM: smEff(), C: yearCash(), inc: 0, out: 0, months: Math.max(1, 12 - smEff()) },
    C = ys.C;

  if ($('m-hero-lbl')) $('m-hero-lbl').textContent = y + ' · ' + FULL_MON[smEff()];
  var apkYrCtx = $('m-yr-ctx-pill');
  if (apkYrCtx) {
    var curRealYr = typeof rkTodayYear === 'function' ? rkTodayYear() : new Date().getFullYear();
    var onRincianMob = (typeof MOB_STATE === 'undefined' || !MOB_STATE || !MOB_STATE.tab || MOB_STATE.tab === 'rincian');
    if (onRincianMob && y !== curRealYr) {
      apkYrCtx.textContent = 'Profil Tahun ' + y;
      apkYrCtx.hidden = false;
    } else {
      apkYrCtx.textContent = '';
      apkYrCtx.hidden = true;
    }
  }
  if ($('m-rincian-saldo')) {
    $('m-rincian-saldo').textContent = rp(KB.bal);
    $('m-rincian-saldo').style.color = KB.bal < 0 ? '#C93B3B' : '#0F172A';
  }
  var heroSpan = ys.startM < 11 ? ('Total ' + MON[ys.startM] + '\u2013Des ' + y) : ('Total Des ' + y);
  if ($('m-hero-inc')) $('m-hero-inc').textContent = rp(ys.inc);
  if ($('m-hero-out')) $('m-hero-out').textContent = rp(ys.out);
  if ($('m-hero-inc-sub')) $('m-hero-inc-sub').textContent = heroSpan;
  if ($('m-hero-out-sub')) $('m-hero-out-sub').textContent = heroSpan;

  // Ringkasan KPI Slider
  var endEl = $('m-metric-end'),
    nMon = ys.months || R.length || 1,
    endBal = typeof brProjectedYearEndBal === 'function' ? brProjectedYearEndBal(c) : c.end,
    negDate = P && typeof kasFirstNegative === 'function' ? kasFirstNegative(P) : null,
    da = typeof brCalcYearEndDailyAllowance === 'function'
      ? brCalcYearEndDailyAllowance(endBal, y)
      : {
          available: endBal > 0,
          daily: endBal > 0 ? Math.round(endBal / 31) : 0,
          monthly: endBal > 0 ? Math.round(endBal / 31) * 30 : 0,
          label: 'Jatah jajan harian (s/d 31 Des ' + y + ')',
          hint: endBal < 0 ? 'Saldo akhir tahun minus' : 'Saldo akhir tahun Rp 0',
        };
  if ($('m-metric-end-lbl')) $('m-metric-end-lbl').textContent = 'Sisa saldo akhir Des ' + y + ' (inc jadwal tagihan)';
  if (endEl) {
    endEl.textContent = rp(endBal);
    endEl.classList.toggle('is-end-danger', endBal <= 0);
    endEl.style.color = endBal <= 0 ? 'var(--crimson)' : '';
  }
  if ($('m-metric-end-sub')) {
    $('m-metric-end-sub').textContent = negDate ? 'Defisit mulai ' + fmtD(negDate.date) : (endBal < 0 ? 'Proyeksi saldo minus' : 'Akhir Des ' + y);
  }
  if ($('m-metric-jatah-lbl')) $('m-metric-jatah-lbl').textContent = da.label;
  if ($('m-metric-jatah')) {
    $('m-metric-jatah').textContent = da.available ? (mobFmtShort(da.daily) + '/hr') : 'Tidak ada';
    $('m-metric-jatah').style.color = da.available ? 'var(--emerald)' : 'var(--crimson)';
  }
  if ($('m-metric-jatah-sub')) {
    $('m-metric-jatah-sub').textContent = da.available ? ('Atau ' + mobFmtShort(da.monthly) + '/bln') : da.hint;
  }
  if ($('m-metric-avg')) $('m-metric-avg').textContent = mobFmtShort(ys.out / nMon);
  if ($('m-metric-tot')) $('m-metric-tot').textContent = 'Total ' + mobFmtShort(ys.out);

  var paidCnt = 0,
    totCnt = 0,
    paidSum = 0;
  S.items.forEach(function (it) {
    (c.occs[it.id] || occ(it, y)).forEach(function (t) {
      var d = isoD(t),
        k = it.id + '|' + d;
      if (S.skip[k]) return;
      totCnt++;
      if (S.paid[k]) {
        paidCnt++;
        paidSum += priceAt(it, t);
      }
    });
  });
  if ($('m-metric-paid')) $('m-metric-paid').textContent = paidCnt + ' / ' + totCnt;
  if ($('m-metric-paid-sub')) $('m-metric-paid-sub').textContent = rp(paidSum);

  renderMobCashflowSvg(P, KB.bal);
  renderMobUpcoming();
  renderMobWhere(C);
  renderMobBarSvg(C);
  renderMobRecentTx(P);
}

function mobPosTip(wrap, tip, targetX, targetY, off) {
  if (!wrap || !tip) return;
  tip.classList.add('visible');
  var wW = wrap.clientWidth || 320,
    tipW = tip.offsetWidth || 180,
    tipH = tip.offsetHeight || 72,
    left = Math.max(4, Math.min(Math.max(4, wW - tipW - 4), targetX - tipW / 2)),
    top = targetY - tipH - (off || 12);
  if (top < 4) top = targetY + (off || 12);
  tip.style.left = left.toFixed(1) + 'px';
  tip.style.top = top.toFixed(1) + 'px';
}

function renderMobCashflowSvg(P, curBal) {
  var svg = $('m-svg-cashflow'),
    wrap = $('m-cf-wrap'),
    tip = $('m-cf-tooltip');
  if (!svg) return;
  if (typeof brSanitizeItems === 'function') brSanitizeItems();
  var pts = typeof brBuildCashflowPoints === 'function'
    ? brBuildCashflowPoints(MOB_STATE.cashRange)
    : [{ d: S.year + '-01-01', lbl: 'Awal', val: S.saldo, delta: 0, bill: 'Saldo awal', actual: true }, { d: S.year + '-12-31', lbl: '31 Des', val: calc().end, delta: 0, bill: 'Akhir tahun', actual: false }];

  var W = 340,
    H = 210,
    pL = 40,
    pR = 0,
    pT = 14,
    pB = 26;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.style.touchAction = 'none';
  var vals = pts.map(function (p) { return p.val; }).concat([0]),
    rawMin = Math.min.apply(null, vals),
    rawMax = Math.max.apply(null, vals),
    span = Math.max(400000, (rawMax - rawMin) * 0.16),
    minV = rawMin - span,
    maxV = rawMax + span;
  if (maxV === minV) maxV = minV + 100000;
  var yPos = function (v) { return pT + ((maxV - v) / (maxV - minV)) * (H - pT - pB); },
    xStep = (W - pL - pR) / Math.max(1, pts.length - 1),
    coords = pts.map(function (p, i) { return Object.assign({}, p, { idx: i, x: pL + i * xStep, y: yPos(p.val) }); }),
    samples = [];
  if (typeof brEvalCubicSeg === 'function') {
    for (var i = 0; i < coords.length - 1; i++) {
      for (var s = 0; s <= 20; s++) {
        samples.push(Object.assign(brEvalCubicSeg(coords[i], coords[i + 1], s / 20), { t: s / 20, p0: coords[i], p1: coords[i + 1] }));
      }
    }
  }
  var pathFn = typeof brCubicPath === 'function' ? brCubicPath : function (cs) { return cs.map(function (c, ix) { return (ix ? ' L ' : 'M ') + c.x.toFixed(1) + ' ' + c.y.toFixed(1); }).join(''); };
  var zY = yPos(0),
    grid = '';
  for (var gi = 0; gi <= 4; gi++) {
    var gv = minV + ((maxV - minV) * gi) / 4, gy = yPos(gv);
    grid += '<line x1="' + pL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - pR) + '" y2="' + gy.toFixed(1) + '" stroke="var(--border-subtle)" stroke-dasharray="3 3"/>' +
      '<text x="' + (pL - 5) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end" fill="var(--text-muted)" font-size="9" font-family="var(--font-mono)">' + mobFmtShort(Math.round(gv)) + '</text>';
  }
  if (minV < 0 && maxV > 0) {
    grid += '<rect x="' + pL + '" y="' + zY.toFixed(1) + '" width="' + (W - pL - pR) + '" height="' + Math.max(0, H - pB - zY).toFixed(1) + '" fill="var(--crimson)" opacity="0.10"/>' +
      '<line x1="' + pL + '" y1="' + zY.toFixed(1) + '" x2="' + (W - pR) + '" y2="' + zY.toFixed(1) + '" stroke="var(--crimson)" stroke-width="1.3" stroke-dasharray="4 3"/>';
  }
  var actualC = coords.filter(function (c) { return c.actual; }),
    futC = coords.filter(function (c) { return !c.actual; }),
    projC = (actualC.length ? [actualC[actualC.length - 1]] : []).concat(futC);
  var zeroPct = Math.max(0, Math.min(100, ((zY - pT) / Math.max(1, H - pT - pB)) * 100));
  var lblPosMob = function (x) { return Math.max(pL, Math.min(W - 22, x)); };
  var xShow = {}, xUsed = [];
  function markXLbl(idx) {
    if (idx < 0 || idx >= coords.length || xShow[idx]) return;
    var cx = lblPosMob(coords[idx].x);
    if (xUsed.some(function (ux) { return Math.abs(ux - cx) < 48; })) return;
    xShow[idx] = true;
    xUsed.push(cx);
  }
  coords.forEach(function (c, ix) { if (c.today) { xShow[ix] = true; xUsed.push(lblPosMob(c.x)); } });
  markXLbl(0);
  markXLbl(coords.length - 1);
  markXLbl(Math.floor((coords.length - 1) / 2));
  var mHitX = Math.max(0, pL - 8),
    mHitW = Math.min(W - mHitX, W - pL - pR + 16),
    mTodayCoord = coords.filter(function (c) { return c.today; })[0] || null,
    mTodayLine = mTodayCoord
      ? '<line class="cf-today-line rk-anim-today-line" x1="' + mTodayCoord.x.toFixed(1) + '" y1="' + pT + '" x2="' + mTodayCoord.x.toFixed(1) + '" y2="' + (H - pB) + '" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.5" pointer-events="none"/>'
      : '';
  svg.innerHTML =
    '<defs><linearGradient id="mDual" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28"/><stop offset="' + zeroPct.toFixed(1) + '%" stop-color="var(--crimson)" stop-opacity="0.22"/></linearGradient></defs>' +
    grid +
    '<path class="rk-anim-fill-right" d="' + pathFn(coords) + ' L ' + coords[coords.length - 1].x.toFixed(1) + ' ' + Math.min(zY, H - pB).toFixed(1) + ' L ' + coords[0].x.toFixed(1) + ' ' + Math.min(zY, H - pB).toFixed(1) + ' Z" fill="url(#mDual)"/>' +
    mTodayLine +
    '<path id="m-cf-seg-glow" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" opacity="0.34" style="display:none;pointer-events:none"/>' +
    (actualC.length >= 2 ? '<path class="rk-anim-line" d="' + pathFn(actualC) + '" fill="none" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round"/>' : '') +
    (projC.length >= 2 ? '<path d="' + pathFn(projC) + '" fill="none" stroke="var(--emerald)" stroke-width="2.8" stroke-dasharray="5 4" stroke-linecap="round"/>' : '') +
    '<g id="m-cf-ch" style="display:none;pointer-events:none"><line id="m-cf-cx" y1="' + pT + '" y2="' + (H - pB) + '" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="3 3"/><circle id="m-cf-cd" r="5" fill="var(--accent)" stroke="#fff" stroke-width="2"/></g>' +
    coords.map(function (c, ix) {
      var showLbl = !!xShow[ix];
      var nodeX = c.today ? c.x : Math.min(W - 5.5, c.x);
      var lx = lblPosMob(c.x);
      var fillC = c.val < 0 ? 'var(--crimson)' : c.actual ? 'var(--accent)' : 'var(--emerald)';
      return '<circle class="cf-node' + (c.today ? ' is-today' : '') + '" cx="' + nodeX.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="' + (c.val < 0 || c.today ? 4.8 : 3.5) + '" fill="' + fillC + '" stroke="var(--bg-surface)" stroke-width="1.6"/>' +
        (showLbl ? '<text x="' + lx.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" fill="' + (c.today ? 'var(--accent-ink)' : 'var(--text-muted)') + '" font-size="8.8" font-weight="700" font-family="var(--font-mono)">' + esc(c.lbl) + '</text>' : '');
    }).join('') +
    '<rect id="m-cf-hit" x="' + mHitX + '" y="0" width="' + mHitW + '" height="' + H + '" fill="transparent" style="touch-action:none;cursor:ew-resize"/>';

  var hit = svg.querySelector('#m-cf-hit'),
    ch = svg.querySelector('#m-cf-ch'),
    cxEl = svg.querySelector('#m-cf-cx'),
    cdEl = svg.querySelector('#m-cf-cd'),
    glow = svg.querySelector('#m-cf-seg-glow');
  var mTState = { near: false, locked: null, sx: 0, sy: 0, lastIdx: -1 };

  function inspectX(clientX, allowHaptic) {
    if (!hit || !coords.length) return;
    var sR = svg.getBoundingClientRect(),
      wR = wrap ? wrap.getBoundingClientRect() : sR,
      sW = sR.width || 320,
      svgX = Math.max(coords[0].x, Math.min(coords[coords.length - 1].x, ((clientX - sR.left) / sW) * W)),
      nearIdx = 0;
    for (var ci = 1; ci < coords.length; ci++) {
      if (Math.abs(coords[ci].x - svgX) < Math.abs(coords[nearIdx].x - svgX)) nearIdx = ci;
    }
    var nearN = coords[nearIdx],
      isPt = Math.abs(nearN.x - svgX) <= 12 || !samples.length,
      tPt = isPt ? nearN : samples.reduce(function (b, s) { return Math.abs(s.x - svgX) < Math.abs(b.x - svgX) ? s : b; }, samples[0]);
    if (allowHaptic && nearIdx !== mTState.lastIdx) {
      mTState.lastIdx = nearIdx;
      rkHaptic('tick');
    }
    if (ch) ch.style.display = 'block';
    if (cxEl) { cxEl.setAttribute('x1', tPt.x); cxEl.setAttribute('x2', tPt.x); }
    if (cdEl) { cdEl.setAttribute('cx', tPt.x); cdEl.setAttribute('cy', tPt.y); }
    if (glow) {
      glow.style.display = isPt ? 'none' : 'block';
      if (!isPt) glow.setAttribute('d', pathFn([tPt.p0, tPt.p1]));
    }
    var dispVal = Math.round(isPt ? nearN.val : tPt.val);
    if (tip && wrap) {
      tip.innerHTML = isPt
        ? '<strong>' + esc(nearN.lbl) + ' &middot; ' + esc(fmtD(nearN.d)) + '</strong><div class="mono pv" style="font-size:0.86rem;font-weight:800;color:' + (nearN.val < 0 ? 'var(--crimson)' : 'var(--text-primary)') + '">' + rp(nearN.val) + '</div><div style="color:var(--text-muted);font-size:0.68rem">' + esc(nearN.bill) + '</div>'
        : '<strong>' + esc(tPt.p0.lbl) + ' &rarr; ' + esc(tPt.p1.lbl) + '</strong><div class="mono pv" style="font-size:0.86rem;font-weight:800">' + rp(dispVal) + '</div><div style="color:var(--text-muted);font-size:0.68rem">Menuju ' + esc(tPt.p1.bill) + '</div>';
      mobPosTip(wrap, tip, (tPt.x / W) * sW + (sR.left - wR.left), (tPt.y / H) * (sR.height || H) + (sR.top - wR.top), 12);
    }
  }
  function hideMobCfHUD() {
    mTState.lastIdx = -1;
    if (ch) ch.style.display = 'none';
    if (glow) glow.style.display = 'none';
    if (tip) tip.classList.remove('visible');
  }
  if (hit) {
    svg.style.touchAction = 'pan-y';
    hit.style.touchAction = 'pan-y';
    var isMobNearLine = function (cx, cy) {
      if (!coords.length) return false;
      var sR = svg.getBoundingClientRect(),
        sW = sR.width || W,
        sH = sR.height || H,
        svgX = Math.max(coords[0].x, Math.min(coords[coords.length - 1].x, ((cx - sR.left) / sW) * W)),
        svgY = ((cy - sR.top) / sH) * H,
        nearN = coords.reduce(function (b, c) { return Math.abs(c.x - svgX) < Math.abs(b.x - svgX) ? c : b; }, coords[0]),
        tPt = Math.abs(nearN.x - svgX) <= 12 || !samples.length
          ? nearN
          : samples.reduce(function (b, s) { return Math.abs(s.x - svgX) < Math.abs(b.x - svgX) ? s : b; }, samples[0]);
      return Math.abs(svgY - tPt.y) * (sH / H) <= 24;
    };
    hit.addEventListener('mousemove', function (e) { inspectX(e.clientX, false); });
    hit.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { mTState.lastIdx = -1; inspectX(e.clientX, true); } });
    hit.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && e.buttons) inspectX(e.clientX, true); });
    hit.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches[0]) return;
      var t0 = e.touches[0];
      mTState.sx = t0.clientX;
      mTState.sy = t0.clientY;
      mTState.locked = null;
      mTState.lastIdx = -1;
      mTState.near = isMobNearLine(t0.clientX, t0.clientY);
      if (mTState.near) inspectX(t0.clientX, true);
    }, { passive: true });
    hit.addEventListener('touchmove', function (e) {
      if (!e.touches || !e.touches[0]) return;
      var t0 = e.touches[0];
      if (typeof t0.clientY !== 'number') {
        if (e.cancelable) e.preventDefault();
        inspectX(t0.clientX, true);
        return;
      }
      if (!mTState.near) return;
      var dx = Math.abs(t0.clientX - mTState.sx),
        dy = Math.abs(t0.clientY - mTState.sy);
      if (mTState.locked === null) {
        if (dx < 8 && dy < 8) return;
        if (dy > dx) { mTState.locked = 'v'; mTState.near = false; hideMobCfHUD(); return; }
        mTState.locked = 'h';
      }
      if (mTState.locked === 'h') {
        if (e.cancelable) e.preventDefault();
        inspectX(t0.clientX, true);
      }
    }, { passive: false });
    hit.addEventListener('touchend', function () { mTState.near = false; mTState.locked = null; hideMobCfHUD(); });
    hit.addEventListener('touchcancel', function () { mTState.near = false; mTState.locked = null; hideMobCfHUD(); });
    hit.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') hideMobCfHUD(); });
    hit.addEventListener('mouseleave', hideMobCfHUD);
  }
}

function renderMobZoomInspector(pt) {
  var box = $('m-cf-zoom-insp');
  if (!box) return;
  if (!pt) { box.style.display = 'none'; box.innerHTML = ''; return; }
  box.style.display = 'flex';
  box.innerHTML =
    '<div><strong>' + esc(fmtD(pt.d)) + '</strong> &middot; <strong class="mono pv" style="color:' + (pt.val < 0 ? 'var(--crimson)' : 'var(--emerald)') + '">' + rp(pt.val) + '</strong> &middot; <span style="color:var(--text-secondary)">' + esc(pt.bill) + '</span></div>' +
    '<div style="display:flex;gap:6px">' +
    (pt.val < 0 ? '<button type="button" class="btn btn-primary btn-sm" id="m-cf-zoom-go-sim">Uji Simulasi</button>' : '') +
    '<button type="button" class="btn btn-secondary btn-sm" id="m-cf-zoom-unpin">Lepas Pin</button></div>';
}

function renderMobCashflowZoom() {
  var svg = $('m-svg-cf-zoom'),
    stage = $('m-cf-zoom-stage') || $('m-cf-zoom-wrap'),
    tip = $('m-cf-zoom-tip');
  if (!svg || !stage) return;
  var P = kasLinked(),
    bal = P ? kasBal(P).bal : (+S.saldo || 0),
    allowPan = MOB_STATE.zoomTouch === 'pan',
    zoomHapticIdx = -1;
  MOB_STATE.zoomWide = true;
  if ($('m-cf-zoom-sub')) $('m-cf-zoom-sub').textContent = 'Tahun ' + S.year + ' · Saldo saat ini ' + rp(bal);
  svg.classList.add('is-zoom-wide');
  if ($('m-cf-zoom-touch-seg')) $('m-cf-zoom-touch-seg').style.display = 'inline-flex';
  document.querySelectorAll('#m-cf-zoom-touch-seg [data-mzmode]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-mzmode') === MOB_STATE.zoomTouch);
  });
  document.querySelectorAll('#m-sheet-cf-zoom [data-mzoom-range]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-mzoom-range') === MOB_STATE.zoomRange);
  });
  if ($('m-cf-zoom-scrub')) mobPaintSlider($('m-cf-zoom-scrub'));
  if (typeof brRenderCashflowInto === 'function') {
    brRenderCashflowInto(svg, stage, tip, MOB_STATE.zoomRange, {
      prefix: 'mz-',
      allowScroll: allowPan,
      svgW: 920,
      svgH: 340,
      padL: 68,
      padR: 0,
      fontSize: 13,
      dotR: 5.5,
      skipInspector: true,
      getPin: function () { return MOB_STATE.zoomPin; },
      setPin: function (idx, pt) {
        MOB_STATE.zoomPin = idx;
        rkHaptic('tick');
        renderMobZoomInspector(pt);
      },
      onScrubStart: function () { zoomHapticIdx = -1; },
      onScrubEnd: function () { zoomHapticIdx = -1; },
      onScrub: function (ratio, pt, meta) {
        if (meta && meta.allowHaptic && typeof meta.nearIdx === 'number' && meta.nearIdx !== zoomHapticIdx) {
          zoomHapticIdx = meta.nearIdx;
          rkHaptic('tick');
        }
        var sc = $('m-cf-zoom-scrub');
        if (sc) {
          sc.value = String(Math.round(Math.max(0, Math.min(1, ratio)) * 100));
          mobPaintSlider(sc);
        }
        if ($('m-cf-zoom-scrub-lbl') && pt) {
          var lbl = pt.d ? fmtD(pt.d) : (pt.p0 ? pt.p0.lbl + ' → ' + pt.p1.lbl : '');
          $('m-cf-zoom-scrub-lbl').textContent = lbl + ' · ' + rp(Math.round(pt.val || 0));
        }
      },
    });
    if (MOB_STATE.zoomPin === null) renderMobZoomInspector(null);
  }
}

function renderMobUpcoming() {
  var box = $('m-upcoming-bills');
  if (!box) return;
  var curY = +S.year || 2026,
    c = typeof calc === 'function' ? calc() : { occs: {} },
    fromMs = Date.UTC(curY, typeof smEff === 'function' ? smEff() : 0, 1),
    list = [];
  (S.items || []).forEach(function (it) {
    ((c && c.occs && c.occs[it.id]) || occ(it, curY)).forEach(function (t) {
      if (t < fromMs) return;
      var iso = isoD(t);
      if (!iso || +iso.slice(0, 4) !== curY) return;
      var k = it.id + '|' + iso;
      if (S.paid[k] || S.skip[k]) return;
      list.push({ year: curY, it: it, t: t, iso: iso, key: k, price: priceAt(it, t) });
    });
  });
  list.sort(function (a, b) { return a.t - b.t; });
  list = list.slice(0, 4);
  if (!list.length) {
    box.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:8px">Semua tagihan terdekat lunas ✓</div>';
    return;
  }
  box.innerHTML = list.map(function (x) {
    var iso = isoD(x.t);
    return (
      '<div class="list-row"><div style="display:flex;align-items:center;gap:9px;min-width:0">' +
      mobCatLogo(x.it.cat || 'Tagihan', 28) +
      '<div style="min-width:0"><div style="font-size:0.82rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.it.name) + '</div>' +
      '<div style="font-size:0.69rem;color:var(--text-muted)">' + fmtD(iso) + '</div></div></div>' +
      '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0"><strong class="mono pv" style="font-size:0.79rem">' + mobFmtShort(x.price) + '</strong>' +
      '<button type="button" class="btn btn-emerald btn-sm" data-mquickpaid="' + esc(x.it.id) + '|' + iso + '">Lunas</button></div></div>'
    );
  }).join('');
}

function renderMobWhere(C) {
  var startM = typeof whereStartMonth === 'function' ? whereStartMonth() : smEff();
  if (!C || startM !== smEff()) {
    C = typeof yearCash === 'function' ? yearCash(startM) : (C || { entries: [] });
  }
  var per = MOB_STATE.wherePeriod || 'y',
    income = MOB_STATE.whereDir === '+',
    tSign = income ? '+' : '-',
    sel = $('m-where-month-select'),
    monthIdx = MOB_STATE.whereMonth != null ? +MOB_STATE.whereMonth : +todayISO().slice(5, 7) - 1;
  if (monthIdx < startM) monthIdx = startM;
  if (monthIdx > 11) monthIdx = 11;
  if (sel) {
    var ms = '';
    for (var m = startM; m < 12; m++) ms += '<option value="' + m + '"' + (m === monthIdx ? ' selected' : '') + '>' + FULL_MON[m] + ' ' + S.year + '</option>';
    if (sel.innerHTML !== ms) sel.innerHTML = ms;
    sel.value = String(monthIdx);
    sel.style.display = per === 'm' ? '' : 'none';
  }
  var from, to;
  if (per === 'm') {
    var dimM = new Date(Date.UTC(+S.year, monthIdx + 1, 0)).getUTCDate();
    from = S.year + '-' + pad2(monthIdx + 1) + '-01';
    to = S.year + '-' + pad2(monthIdx + 1) + '-' + pad2(dimM);
  } else if (per === 'w') {
    var cp = typeof cashPeriod === 'function' ? cashPeriod(C, 'w') : { from: S.year + '-01-01', to: S.year + '-12-31' };
    from = cp.from;
    to = cp.to;
  } else {
    from = S.year + '-' + pad2(startM + 1) + '-01';
    to = S.year + '-12-31';
  }
  var periodLabel = typeof fmtWhereRangeLabel === 'function'
    ? fmtWhereRangeLabel(per, from, to, S.year, monthIdx)
    : (per === 'm' ? FULL_MON[monthIdx] + ' ' + S.year : per === 'w' ? '7 Hari Terakhir' : 'Sepanjang ' + S.year);
  if ($('m-where-period-sub')) $('m-where-period-sub').textContent = periodLabel;

  var filtEntries = (C.entries || []).filter(function (e) {
    return e.t === tSign && !/Penyesuaian/i.test(e.cat) && e.d >= from && e.d <= to;
  });
  var src = {}, total = 0;
  filtEntries.forEach(function (e) {
    var cName = e.cat || 'Tanpa kategori';
    src[cName] = (src[cName] || 0) + (e.amt || 0);
    total += e.amt || 0;
  });
  var cats = Object.keys(src).map(function (k) { return { name: k || 'Tanpa kategori', v: src[k] }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }),
    grand = total || cats.reduce(function (s, x) { return s + x.v; }, 0);

  if ($('m-where-tot')) $('m-where-tot').textContent = rp(grand);

  var stage = $('m-jar-stage'),
    catsEl = $('m-where-cats'),
    itemsEl = $('m-where-items');
  if (stage) {
    var isBar = MOB_STATE.whereStyle === 'bar' || MOB_STATE.whereStyle === 'ring';
    stage.classList.toggle('is-segbar', isBar);
    if (isBar) {
      var segs = cats.map(function (c, idx) {
        var frac = grand ? (c.v / grand) * 100 : 0, col = mobGetCatMeta(c.name).hex;
        var act = !MOB_STATE.whereLock || MOB_STATE.whereLock === c.name;
        return '<button type="button" class="jar-band m-segbar-item ' + (MOB_STATE.whereLock ? (act ? 'lit' : 'dim') : '') + '" data-mkcat="' + esc(c.name) + '" data-pct="' + frac.toFixed(1) + '" aria-label="' + esc(c.name + ' ' + Math.round(frac) + '%') + '" style="flex:' + Math.max(0.5, frac).toFixed(3) + ' 1 0%;min-width:6px;background:' + col + ';--rk-seg-idx:' + idx + '"></button>';
      }).join('');
      stage.innerHTML = '<div class="m-where-segbar-wrap" id="m-where-segbar"><div class="m-where-segbar-meta"><span class="mono">' + (cats.length ? '100%' : '0%') + ' &middot; ' + cats.length + ' kat</span></div><div class="m-where-segbar">' + (segs || '<div class="m-segbar-empty"></div>') + '</div></div>';
    } else {
      var jarBands = cats.map(function (c) {
        var pct = grand ? (c.v / grand) * 100 : 0;
        var act = !MOB_STATE.whereLock || MOB_STATE.whereLock === c.name;
        return {
          mkcat: c.name,
          cat: c.name,
          pct: pct,
          total: c.v,
          color: mobGetCatMeta(c.name).hex,
          cls: MOB_STATE.whereLock ? (act ? 'lit' : 'dim') : '',
        };
      });
      stage.innerHTML = typeof rkBuildWaterJarSvg === 'function'
        ? rkBuildWaterJarSvg({
            svgId: 'm-svg-jar',
            clipId: 'clip-m-jar',
            gradPrefix: 'm',
            style: 'width:100%;height:auto;display:block',
            bands: jarBands,
            showHud: false,
          })
        : '';
    }
  }
  if ($('m-btn-reset-where')) $('m-btn-reset-where').style.display = MOB_STATE.whereLock ? 'inline-flex' : 'none';
  if (catsEl) {
    var justW = MOB_STATE._justCatId === 'm-where-cats' ? MOB_STATE._justCatVal : null;
    if (MOB_STATE._justCatId === 'm-where-cats') { MOB_STATE._justCatId = null; MOB_STATE._justCatVal = null; }
    catsEl.innerHTML = cats.slice(0, 6).map(function (c) {
      var pct = grand ? Math.round((c.v / grand) * 100) : 0;
      var isAct = MOB_STATE.whereLock === c.name;
      var justCls = isAct && justW === c.name ? ' just-selected' : '';
      return '<button type="button" class="cat-bento-card' + (isAct ? ' active' : '') + justCls + '" data-mkcat="' + esc(c.name) + '"><span class="cat-bento-pct">' + pct + '%</span>' + mobCatLogo(c.name, 22) + '<div style="font-size:0.73rem;font-weight:700;margin-top:2px">' + esc(c.name) + '</div><div class="mono pv" style="font-size:0.76rem;font-weight:800">' + rp(c.v) + '</div></button>';
    }).join('');
  }
  if (itemsEl) {
    var itemEntries = filtEntries.filter(function (e) {
      return !MOB_STATE.whereLock || (e.cat || 'Tanpa kategori') === MOB_STATE.whereLock;
    });
    var topRows = groupExpenseItems(itemEntries).rows.slice(0, 5);
    itemsEl.innerHTML = topRows.length
      ? topRows.map(function (r) {
          var rCat = r.cat || 'Tanpa kategori';
          var isAct = MOB_STATE.whereLock === rCat;
          return '<button type="button" class="list-row' + (isAct ? ' active' : '') + '" data-mkcat="' + esc(rCat) + '" style="width:100%;text-align:left"><span style="display:flex;align-items:center;gap:8px;min-width:0">' + mobCatLogo(rCat, 20) + '<span style="font-size:0.78rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.name) + '</span></span><strong class="mono pv" style="font-size:0.78rem">' + rp(r.v) + '</strong></button>';
        }).join('')
      : '<div style="font-size:0.75rem;color:var(--text-muted)">Belum ada rincian.</div>';
  }
}

function renderMobBarSvg(C) {
  var svg = $('m-svg-bar'),
    wrap = $('m-bar-wrap'),
    tip = $('m-bar-tooltip'),
    det = $('m-bar-detail');
  if (!svg) return;
  var y = +S.year,
    M = MON.map(function (m) { return { m: m, inc: 0, out: 0 }; });
  C.entries.forEach(function (e) {
    if (+e.d.slice(0, 4) !== y || /Penyesuaian/.test(e.cat)) return;
    M[+e.d.slice(5, 7) - 1][e.t === '+' ? 'inc' : 'out'] += e.amt;
  });
  var bars = MOB_STATE.bsPeriod === 'y' ? M : M.filter(function (r) { return r.inc || r.out; });
  if (!bars.length) bars = M.slice(0, 6);
  var W = 340, H = 185, pL = 34, pR = 6, pT = 12, pB = 22, pH = H - pT - pB;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  var maxV = Math.max(1000000, Math.max.apply(null, bars.map(function (b) { return Math.max(b.inc, b.out); }))),
    bandW = (W - pL - pR) / bars.length,
    bw = Math.min(16, bandW * 0.36);
  var netPtsM = bars.map(function (b, i) {
    var cx = pL + bandW * (i + 0.5), net = b.inc - b.out;
    return { x: cx, y: pT + pH * (1 - Math.max(0, net) / maxV), net: net };
  });
  var netPathM = netPtsM.length > 1
    ? (typeof brCubicPath === 'function' ? brCubicPath(netPtsM) : 'M ' + netPtsM.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' L '))
    : '';
  svg.innerHTML = bars.map(function (b, i) {
    var cx = pL + bandW * (i + 0.5),
      ih = b.inc ? Math.max(3, (b.inc / maxV) * pH) : 2,
      eh = b.out ? Math.max(3, (b.out / maxV) * pH) : 2;
    return '<g class="bar-col" data-mbidx="' + i + '" style="cursor:pointer;--rk-bar-idx:' + i + '">' +
      '<rect class="bar-month-bg" x="' + (pL + bandW * i + 2).toFixed(1) + '" y="' + pT + '" width="' + Math.max(4, bandW - 4).toFixed(1) + '" height="' + (pH + 2) + '" rx="6"/>' +
      '<rect class="rk-bar-rect" x="' + (cx - bw - 1).toFixed(1) + '" y="' + (pT + pH - ih).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + ih.toFixed(1) + '" rx="3" fill="var(--emerald)"/>' +
      '<rect class="rk-bar-rect" x="' + (cx + 1).toFixed(1) + '" y="' + (pT + pH - eh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + eh.toFixed(1) + '" rx="3" fill="var(--accent)"/>' +
      '<text class="bar-month-lbl" x="' + cx.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" fill="var(--text-muted)" font-size="8.5" font-weight="700">' + b.m[0] + '</text></g>';
  }).join('') +
  (netPathM ? '<path class="rk-anim-line rk-bar-net-line" d="' + netPathM + '" fill="none" stroke="var(--amber)" stroke-width="1.9" stroke-dasharray="3 2.5"/>' : '') +
  netPtsM.map(function (x) { return '<circle class="rk-bar-net-dot" cx="' + x.x.toFixed(1) + '" cy="' + x.y.toFixed(1) + '" r="2.6" fill="var(--amber)" stroke="var(--bg-surface)" stroke-width="1.2"/>'; }).join('');
  svg.querySelectorAll('.bar-col').forEach(function (g) {
    var ix = +g.getAttribute('data-mbidx'), d = bars[ix];
    function showBar() {
      svg.querySelectorAll('.bar-col').forEach(function (x) { x.classList.toggle('is-hovered', x === g); });
      if (tip && wrap && d) {
        var net = d.inc - d.out;
        tip.innerHTML = '<strong>' + esc(d.m) + ' ' + y + '</strong><div>Masuk: <span class="mono pv" style="color:var(--emerald)">' + mobFmtShort(d.inc) + '</span></div><div>Keluar: <span class="mono pv" style="color:var(--accent-ink)">' + mobFmtShort(d.out) + '</span></div><div style="font-size:0.7rem;color:' + (net >= 0 ? 'var(--emerald)' : 'var(--crimson)') + '">Selisih: ' + (net >= 0 ? '+' : '') + mobFmtShort(net) + '</div>';
        var bx = (pL + bandW * (ix + 0.5)) / W * (wrap.clientWidth || 320);
        mobPosTip(wrap, tip, bx, pT + 20, 8);
      }
    }
    g.addEventListener('mouseenter', showBar);
    g.addEventListener('click', showBar);
  });
  svg.onmouseleave = function () {
    svg.querySelectorAll('.bar-col').forEach(function (x) { x.classList.remove('is-hovered'); });
    if (tip) tip.classList.remove('visible');
  };
  var barTotInc = M.reduce(function (s, r) { return s + r.inc; }, 0),
    barTotOut = M.reduce(function (s, r) { return s + r.out; }, 0);
  if (det) det.innerHTML = 'Masuk <strong class="mono pv" style="color:var(--emerald)">' + rp(barTotInc) + '</strong> &middot; Keluar <strong class="mono pv">' + rp(barTotOut) + '</strong>';
}

function renderMobRecentTx(P) {
  var box = $('m-recent-tx');
  if (!box) return;
  if (!P) { box.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted)">Belum ada profil kas.</div>'; return; }
  var list = kasRows(P).slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).filter(function (x) {
    return MOB_STATE.txDir === 'all' || x.t === MOB_STATE.txDir;
  }).slice(0, 5);
  box.innerHTML = list.length
    ? list.map(function (x) {
        var rkLogoCat = typeof brDebtLogoKey === 'function' ? brDebtLogoKey(x) : (x.cat || 'Lainnya');
        return '<div class="list-row"><div style="display:flex;align-items:center;gap:8px;min-width:0">' + mobCatLogo(rkLogoCat, 24) + '<div style="min-width:0"><div style="font-size:0.80rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.note || x.cat || 'Transaksi') + '</div><div style="font-size:0.68rem;color:var(--text-muted)">' + fmtD(x.d) + '</div></div></div>' +
          '<span class="mono pv" style="font-size:0.80rem;font-weight:800;color:' + (x.t === '+' ? 'var(--emerald)' : 'var(--text-primary)') + '">' + (x.t === '+' ? '+' : '-') + mobFmtShort(x.amt) + '</span></div>';
      }).join('')
    : '<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:8px">Belum ada transaksi kas.</div>';
}

function mobCatFilterIconHtml(cat) {
  if (!cat || cat === 'all') {
    return '<span class="cat-logo" style="width:18px;height:18px;border-radius:5px;background:var(--bg-subtle);color:var(--text-secondary);box-shadow:none"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>';
  }
  return mobCatLogo(cat, 18);
}

function mobSyncCatSelect() {
  var sel = $('m-kas-flt-cat'),
    valBox = $('m-kas-cat-val'),
    menu = $('m-kas-cat-menu');
  if (!sel || !valBox || !menu) return;
  var curV = sel.value || 'all',
    opts = Array.from(sel.options || []),
    curOpt = opts.find(function (o) { return o.value === curV; }) || opts[0];
  valBox.innerHTML = mobCatFilterIconHtml(curV) + '<span>' + esc(curOpt ? curOpt.textContent : 'Semua Kategori') + '</span>';
  menu.innerHTML = opts.map(function (o) {
    var active = o.value === curV;
    return (
      '<button type="button" class="mselect-opt' + (active ? ' active' : '') + '" role="option" aria-selected="' + active + '" data-mcatval="' + esc(o.value) + '">' +
      '<span class="mselect-opt-main">' + mobCatFilterIconHtml(o.value) + '<span>' + esc(o.textContent) + '</span></span>' +
      '<svg class="mselect-opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg></button>'
    );
  }).join('');
}

function mobKasPillCats(type) {
  if (type === '+') return typeof KAS_IN !== 'undefined' && Array.isArray(KAS_IN) ? KAS_IN.slice() : ['Gaji', 'Bonus', 'Freelance', 'Usaha', 'Investasi', 'Hadiah', 'Refund', 'Transfer', 'Lainnya'];
  var list = allCategories().concat(['Makanan', 'Belanja', 'Penginapan']);
  var seen = {}, out = [], hasOther = false;
  list.forEach(function (c) { if (!c) return; if (c === 'Lainnya') { hasOther = true; return; } if (!seen[c]) { seen[c] = 1; out.push(c); } });
  if (hasOther) out.push('Lainnya');
  return out;
}

function renderMobKas() {
  var P = kasLinked();
  if (!P) return;
  var KB = kasBal(P);
  if ($('m-kas-saldo')) $('m-kas-saldo').textContent = rp(KB.bal);
  if ($('m-kas-in')) $('m-kas-in').textContent = '+' + mobFmtShort(KB.A.i);
  if ($('m-kas-out')) $('m-kas-out').textContent = '-' + mobFmtShort(KB.A.o);
  var ayKas = (typeof S !== 'undefined' && S && S.year) ? String(+S.year) : todayISO().slice(0, 4);
  if ($('m-kas-date') && (!$('m-kas-date').value || $('m-kas-date').value.slice(0, 4) !== ayKas)) {
    var defKasM = (typeof p12ActiveYearDefaultDate === 'function') ? p12ActiveYearDefaultDate() : (todayISO().slice(0, 4) === ayKas ? todayISO() : (ayKas + '-01-01'));
    mobSetDateVal('m-kas-date', defKasM);
  }

  var cats = allCategories();
  var isDebtModeM = MOB_STATE.kasType === 'debt';
  if ($('m-kas-cat-field')) $('m-kas-cat-field').style.display = isDebtModeM ? 'none' : '';
  if ($('m-kas-note-wrap')) $('m-kas-note-wrap').style.display = isDebtModeM ? 'none' : '';
  if ($('m-kas-debt-top')) $('m-kas-debt-top').style.display = isDebtModeM ? 'flex' : 'none';
  if ($('m-kas-debt-name-wrap')) $('m-kas-debt-name-wrap').style.display = isDebtModeM ? '' : 'none';

  var pillCats = mobKasPillCats(isDebtModeM ? '-' : MOB_STATE.kasType);
  if (pillCats.length && pillCats.indexOf(MOB_STATE.kasCat) < 0) MOB_STATE.kasCat = pillCats[0];
  if ($('m-kas-cat-pills')) {
    var justK = MOB_STATE._justCatId === 'm-kas-cat-pills' ? MOB_STATE._justCatVal : null;
    if (MOB_STATE._justCatId === 'm-kas-cat-pills') { MOB_STATE._justCatId = null; MOB_STATE._justCatVal = null; }
    var categoryButton = function (c, sz) {
      var selected = MOB_STATE.kasCat === c;
      return '<button type="button" data-mkcatpick="' + esc(c) + '" class="' + (selected ? 'active' : '') +
        (selected && justK === c ? ' just-selected' : '') + '" aria-pressed="' + selected + '">' + mobCatLogo(c, sz || 34) + '<span>' + esc(c) + '</span></button>';
    };
    var quickCats = pillCats.slice(0, 6);
    if (pillCats.indexOf(MOB_STATE.kasCat) >= 6) quickCats[5] = MOB_STATE.kasCat;
    $('m-kas-cat-pills').innerHTML = quickCats.map(function (c) { return categoryButton(c, 22); }).join('');
    $('m-kas-all-categories').innerHTML = pillCats.map(function (c) { return categoryButton(c, 34); }).join('');

  }
  var fltCat = $('m-kas-flt-cat');
  if (fltCat) {
    var prevV = fltCat.value || 'all';
    var fltCats = cats.slice();
    if (typeof KAS_IN !== 'undefined' && Array.isArray(KAS_IN)) {
      KAS_IN.forEach(function (c) { if (fltCats.indexOf(c) < 0) fltCats.push(c); });
    }
    fltCat.innerHTML = '<option value="all">Semua Kategori</option>' + fltCats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
    fltCat.value = Array.from(fltCat.options).some(function (o) { return o.value === prevV; }) ? prevV : 'all';
    mobSyncCatSelect();
  }

  var dMap = typeof debtStatusMap === 'function' ? debtStatusMap(P) : {},
    D = Object.keys(dMap).map(function (k) { return dMap[k]; }).filter(function (x) { return x.sisaU > 0 || x.sisaP > 0; }),
    mDebtSel = $('m-kas-debt-kind'),
    curMobDK = MOB_STATE.kasDebtKind || 'utang',
    kOptsM = typeof BR_DEBT_KIND_OPTS !== 'undefined' ? BR_DEBT_KIND_OPTS : [
      ['utang', 'Saya berhutang ke orang lain'],
      ['piutang', 'Orang lain berhutang ke saya'],
      ['bayar-utang', 'Saya membayar hutang ke orang lain'],
      ['bayar-piutang', 'Orang lain membayar hutang ke saya'],
    ],
    mDebtMeta = typeof brDebtKindMeta === 'function' ? brDebtKindMeta(curMobDK) : { isPay: curMobDK === 'bayar-utang' || curMobDK === 'bayar-piutang', listType: curMobDK.indexOf('piutang') >= 0 ? 'piutang' : 'utang' };
  if (mDebtSel) {
    var mOptsH = kOptsM.map(function (kv) { return '<option value="' + esc(kv[0]) + '">' + esc(kv[1]) + '</option>'; }).join('');
    if (mDebtSel.innerHTML !== mOptsH) mDebtSel.innerHTML = mOptsH;
    mDebtSel.value = curMobDK;
  }
  if ($('m-kas-debt-active-wrap')) {
    var showActM = isDebtModeM && mDebtMeta.isPay;
    $('m-kas-debt-active-wrap').style.display = showActM ? '' : 'none';
    var actListM = $('m-kas-debt-active-list');
    if (showActM && actListM) {
      var pickRowsM = D.filter(function (x) { return mDebtMeta.listType === 'utang' ? x.sisaU > 0 : x.sisaP > 0; });
      var curPickM = ($('m-kas-debt-name') && $('m-kas-debt-name').value || '').trim().toLowerCase();
      var logoKM = mDebtMeta.listType === 'utang' ? 'Utang' : 'Piutang';
      actListM.innerHTML = pickRowsM.length
        ? pickRowsM.map(function (x) {
            var sisa = mDebtMeta.listType === 'utang' ? x.sisaU : x.sisaP;
            var isSel = curPickM && curPickM === x.name.trim().toLowerCase();
            return '<button type="button" class="list-row' + (isSel ? ' active' : '') + '" style="padding:7px 9px;width:100%" data-mdebt-pick="' + esc(x.name) + '" data-mdebt-amt="' + sisa + '">' +
              '<span style="display:flex;align-items:center;gap:8px;min-width:0">' + mobCatLogo(logoKM, 22) + '<span style="font-size:0.78rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.name) + '</span></span>' +
              '<strong class="mono pv" style="font-size:0.76rem;flex-shrink:0">Sisa ' + mobFmtShort(sisa) + '</strong></button>';
          }).join('')
        : '<div style="font-size:0.75rem;color:var(--text-muted);padding:7px 9px;border:1px dashed var(--border-subtle);border-radius:10px">Belum ada daftar ' + esc(mDebtMeta.listType) + ' aktif. Isi nama orang di bawah.</div>';
    }
  }

  var debtEl = $('m-debt-list');
  if (debtEl) {
    debtEl.innerHTML = D.length
      ? D.map(function (x) {
          var out = '';
          if (x.sisaU > 0) {
            var subU = x.bayarU > 0 ? 'Sisa dari ' + rp(x.utang) : 'Saya berutang';
            out += '<div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0"><div style="display:flex;align-items:center;gap:8px;min-width:0">' + mobCatLogo('Utang', 28) + '<div style="min-width:0"><div style="font-size:0.80rem;font-weight:700;display:flex;align-items:center;gap:5px;flex-wrap:wrap">' + esc(x.name) + ' <span class="badge b-cr">utang</span></div><div style="font-size:0.68rem;color:var(--text-muted)">' + subU + '</div></div></div><strong class="mono pv" style="font-size:0.80rem;flex-shrink:0">' + mobFmtShort(x.sisaU) + '</strong></div>' +
              '<div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" data-mdebt-del="' + esc(x.name) + '" data-mdir="u" data-msisa="' + x.sisaU + '">Hapus</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-mdebt-add="' + esc(x.name) + '" data-mkind="utang">Tambah</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-mdebt-cicil="' + esc(x.name) + '" data-mkind="utang" data-mamt="' + x.sisaU + '">Cicil</button>' +
              '<button type="button" class="btn btn-emerald btn-sm" data-mdebt-pay="' + esc(x.name) + '" data-mkind="utang" data-mamt="' + x.sisaU + '">Lunas</button></div></div>';
          }
          if (x.sisaP > 0) {
            var subP = x.bayarP > 0 ? 'Sisa dari ' + rp(x.piutang) : 'Orang berutang';
            out += '<div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0"><div style="display:flex;align-items:center;gap:8px;min-width:0">' + mobCatLogo('Piutang', 28) + '<div style="min-width:0"><div style="font-size:0.80rem;font-weight:700;display:flex;align-items:center;gap:5px;flex-wrap:wrap">' + esc(x.name) + ' <span class="badge b-em">piutang</span></div><div style="font-size:0.68rem;color:var(--text-muted)">' + subP + '</div></div></div><strong class="mono pv" style="font-size:0.80rem;flex-shrink:0">' + mobFmtShort(x.sisaP) + '</strong></div>' +
              '<div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" data-mdebt-del="' + esc(x.name) + '" data-mdir="p" data-msisa="' + x.sisaP + '">Hapus</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-mdebt-add="' + esc(x.name) + '" data-mkind="piutang">Tambah</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-mdebt-cicil="' + esc(x.name) + '" data-mkind="piutang" data-mamt="' + x.sisaP + '">Cicil</button>' +
              '<button type="button" class="btn btn-emerald btn-sm" data-mdebt-pay="' + esc(x.name) + '" data-mkind="piutang" data-mamt="' + x.sisaP + '">Lunas</button></div></div>';
          }
          return out;
        }).join('')
      : '<div style="font-size:0.77rem;color:var(--text-muted);text-align:center;padding:6px">Tidak ada utang aktif</div>';
  }

  var histEl = $('m-kas-hist-list');
  if (histEl) {
    var q = ($('m-kas-search') && $('m-kas-search').value || '').toLowerCase(),
      cf = fltCat ? fltCat.value : 'all';
    var rows = protoKasHistory(P).filter(function (x) {
      if (MOB_STATE.kasFilterDir !== 'all' && x.t !== MOB_STATE.kasFilterDir) return false;
      if (cf !== 'all' && (x.cat || '') !== cf) return false;
      if (q && ((x.note || '') + ' ' + (x.cat || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).slice(0, 30);
    if (window.rkProtoApkKas) {
      window.rkProtoApkKas.renderHistory(histEl, rows, dMap, cf !== 'all' || MOB_STATE.kasFilterDir !== 'all', q);
    }
  }
}

function renderMobJadwal() {
  if (typeof brSanitizeItems === 'function') brSanitizeItems();
  var sub = MOB_STATE.jadwalSub || 'list';
  document.querySelectorAll('#m-jadwal-subnav [data-mjsub]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-mjsub') === sub);
  });
  if ($('m-jad-pane-list')) $('m-jad-pane-list').classList.toggle('sec-hidden', sub !== 'list');
  if ($('m-jad-pane-add')) $('m-jad-pane-add').classList.toggle('sec-hidden', sub !== 'add');
  if ($('m-jad-pane-manage')) $('m-jad-pane-manage').classList.toggle('sec-hidden', sub !== 'manage');
  renderMobItems();
  var c = calc(),
    y = +S.year,
    fromSm = Date.UTC(y, smEff(), 1),
    mTotals = Array(12).fill(0),
    paidAmt = 0, unpaidAmt = 0, paidCnt = 0, unpaidCnt = 0;

  var itemCardsData = S.items.map(function (it) {
    var pastOccs = occ(it, y).filter(function (t) {
      return t < fromSm && !!S.paid[it.id + '|' + isoD(t)];
    }).map(function (t) {
      var iso = isoD(t),
        m = +iso.slice(5, 7) - 1,
        amt = priceAt(it, t);
      return { iso: iso, m: m, day: +iso.slice(8, 10), amt: amt, paid: true, pastPaid: true, skip: false, chg: amt !== it.price };
    });
    var occs = (c.occs[it.id] || occ(it, y)).map(function (t) {
      var iso = isoD(t),
        k = it.id + '|' + iso,
        m = +iso.slice(5, 7) - 1,
        amt = priceAt(it, t),
        isPaid = !!S.paid[k],
        isSkip = !!S.skip[k];
      if (!isSkip) {
        mTotals[m] += amt;
        if (isPaid) { paidAmt += amt; paidCnt++; } else { unpaidAmt += amt; unpaidCnt++; }
      }
      return { iso: iso, m: m, day: +iso.slice(8, 10), amt: amt, paid: isPaid, pastPaid: false, skip: isSkip, chg: amt !== it.price };
    });
    var actBills = occs.filter(function (b) { return !b.skip; }),
      itPaid = actBills.filter(function (b) { return b.paid; }).length,
      itUnpaid = actBills.length - itPaid,
      allDisplay = pastOccs.concat(occs),
      hasAnyBill = actBills.length > 0 || pastOccs.length > 0;
    return { it: it, occs: allDisplay, total: actBills.reduce(function (s, b) { return s + b.amt; }, 0), paidCnt: itPaid, billCnt: actBills.length, pastPaidCnt: pastOccs.length, allPaid: hasAnyBill && itUnpaid === 0, hasUnpaid: itUnpaid > 0 };
  });

  if ($('m-jad-paid-amt')) $('m-jad-paid-amt').textContent = rp(paidAmt);
  if ($('m-jad-paid-cnt')) $('m-jad-paid-cnt').textContent = paidCnt + ' / ' + (paidCnt + unpaidCnt) + ' lunas';
  if ($('m-jad-unpaid-amt')) $('m-jad-unpaid-amt').textContent = rp(unpaidAmt);
  if ($('m-jad-unpaid-cnt')) $('m-jad-unpaid-cnt').textContent = unpaidCnt + ' tagihan sisa';
  if ($('m-jf-all')) $('m-jf-all').textContent = S.items.length;
  if ($('m-jf-unpaid')) $('m-jf-unpaid').textContent = itemCardsData.filter(function (x) { return x.hasUnpaid; }).length;
  if ($('m-jf-paid')) $('m-jf-paid').textContent = itemCardsData.filter(function (x) { return x.allPaid; }).length;

  var mSlider = $('m-jadwal-months');
  if (mSlider) {
    mSlider.innerHTML = '<button type="button" class="p-chip ' + (MOB_STATE.jadwalMonth === 'all' ? 'active' : '') + '" data-mjmonth="all">Semua</button>' +
      MON.map(function (mn, i) {
        var amt = mTotals[i];
        return '<button type="button" class="p-chip ' + (String(MOB_STATE.jadwalMonth) === String(i) ? 'active' : '') + '" data-mjmonth="' + i + '">' + mn + (amt ? ' · ' + mobFmtShort(amt) : '') + '</button>';
      }).join('');
  }

  var vis = itemCardsData.filter(function (d) {
    if (MOB_STATE.jadwalMonth !== 'all' && !d.occs.some(function (b) { return b.m === Number(MOB_STATE.jadwalMonth); })) return false;
    if (MOB_STATE.jadwalFilter === 'unpaid') return d.hasUnpaid;
    if (MOB_STATE.jadwalFilter === 'paid') return d.allPaid;
    return true;
  });

  var listEl = $('m-jadwal-list'),
    footEl = $('m-jadwal-tfoot');
  if (!listEl) return;
  if (!vis.length) {
    listEl.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-muted);font-size:0.82rem">Tidak ada tagihan pada filter ini.</div>';
    if (footEl) footEl.innerHTML = '';
    return;
  }
  var visGrand = 0;
  listEl.innerHTML = vis.map(function (d) {
    visGrand += d.total;
    var pills = d.occs.filter(function (b) { return MOB_STATE.jadwalMonth === 'all' || b.m === Number(MOB_STATE.jadwalMonth); }).map(function (b) {
      var cls = ['bill-pill-btn'];
      if (b.skip) cls.push('skipped');
      else if (b.paid) { cls.push('paid'); if (b.pastPaid) cls.push('past-paid'); }
      else if (b.chg) cls.push('changed');
      return '<button type="button" class="' + cls.join(' ') + '" data-mchip="' + esc(d.it.id) + '|' + b.iso + '"><span>' + MON[b.m] + ' ' + (b.paid ? '✓' : '') + b.day + '</span><span class="pv">' + mobFmtShort(b.amt) + '</span></button>';
    }).join('');
    var flashM = window._rkPaidFlashItem && String(window._rkPaidFlashItem) === String(d.it.id) ? ' is-paid-flash' : '';
    var mLunasLbl = d.billCnt ? (d.paidCnt + '/' + d.billCnt + ' lunas') : (d.pastPaidCnt ? (d.pastPaidCnt + ' lunas lalu') : '0/0 lunas');
    return (
      '<div class="mob-sched-card ' + (d.allPaid ? 'done' : '') + flashM + '" data-rit="' + esc(d.it.id) + '"><div class="msc-top"><div class="msc-left">' +
      mobCatLogo(d.it.cat || 'Tagihan', 30) +
      '<div><div class="msc-name">' + esc(d.it.name) + '</div><div class="msc-sub">' + esc(every(effectiveCycle(d.it))) + ' &middot; <span class="pv">' + mobFmtShort(d.it.price) + '</span></div></div></div>' +
      '<div class="msc-right"><div class="msc-total pv">' + rp(d.total) + '</div><div style="font-size:0.68rem;color:var(--text-muted)">' + mLunasLbl + '</div></div></div>' +
      '<div class="msc-chips">' + pills + '</div></div>'
    );
  }).join('');
  if (footEl) footEl.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.81rem"><strong>Total Ditampilkan</strong><strong class="mono pv" style="font-size:0.94rem">' + rp(visGrand) + '</strong></div>';
}

function mobDefaultItemStart() {
  var m = smEff(), dim = new Date(Date.UTC(+S.year, m + 1, 0)).getUTCDate();
  return +S.year + '-' + pad2(m + 1) + '-' + pad2(Math.min(dim, 20));
}

function mobSyncItemCycleCustomRow() {
  if (typeof brSyncCustomCycleVisibility === 'function') {
    brSyncCustomCycleVisibility({
      sel: $('m-item-unit'),
      row: $('m-item-cycle-custom-row'),
      nEl: $('m-item-cycle-custom-n'),
      errEl: $('m-item-form-err')
    });
  }
}

function mobSetItemEditLock(locked) {
  var on = !!locked;
  if ($('m-item-price')) $('m-item-price').disabled = on;
  if ($('m-item-price-slider')) {
    $('m-item-price-slider').disabled = on;
    var sw = $('m-item-price-slider').closest && $('m-item-price-slider').closest('.slider-wrap');
    if (sw) sw.classList.toggle('is-disabled', on);
  }
  if ($('m-item-unit')) $('m-item-unit').disabled = on;
  if ($('m-item-cycle-custom-n')) $('m-item-cycle-custom-n').disabled = on;
  if ($('m-item-cycle-custom-unit')) $('m-item-cycle-custom-unit').disabled = on;
  if ($('m-item-start-trig')) $('m-item-start-trig').disabled = on;
  if (on && $('m-item-start-cal')) $('m-item-start-cal').classList.remove('open');
  if ($('m-item-edit-lock-note')) $('m-item-edit-lock-note').hidden = !on;
}

function resetMobItemForm() {
  MOB_STATE.itemEditId = null;
  mobSetItemEditLock(false);
  if ($('m-item-form-title')) $('m-item-form-title').textContent = 'Tambah Tagihan Berulang';
  if ($('m-item-save-btn')) $('m-item-save-btn').textContent = 'Simpan Tagihan';
  if ($('m-item-cancel')) $('m-item-cancel').hidden = true;
  if ($('m-item-name')) $('m-item-name').value = '';
  if ($('m-item-price')) $('m-item-price').value = '';
  if ($('m-item-price-slider')) { $('m-item-price-slider').value = '375000'; mobPaintSlider($('m-item-price-slider')); }
  if ($('m-item-price-ro')) $('m-item-price-ro').textContent = 'Rp 0';
  if ($('m-item-unit')) $('m-item-unit').value = 'bulan';
  if ($('m-item-cycle-custom-n')) {
    $('m-item-cycle-custom-n').value = '2';
    $('m-item-cycle-custom-n').classList.remove('rk-input-error', 'rk-error-shake');
  }
  if ($('m-item-cycle-custom-unit')) $('m-item-cycle-custom-unit').value = 'bulan';
  mobSyncItemCycleCustomRow();
  mobSetDateVal('m-item-start', mobDefaultItemStart());
}

function renderMobItems() {
  if (typeof brSanitizeItems === 'function') brSanitizeItems();
  if ($('m-item-start') && !$('m-item-start').value) mobSetDateVal('m-item-start', mobDefaultItemStart());
  if ($('m-item-cnt')) $('m-item-cnt').textContent = S.items.length;
  if ($('m-item-cat-pills')) {
    var justI = MOB_STATE._justCatId === 'm-item-cat-pills' ? MOB_STATE._justCatVal : null;
    if (MOB_STATE._justCatId === 'm-item-cat-pills') { MOB_STATE._justCatId = null; MOB_STATE._justCatVal = null; }
    $('m-item-cat-pills').innerHTML = ['Tagihan rutin', 'Investasi', 'Hiburan', 'Kesehatan', 'Belanja', 'Lainnya'].map(function (c) {
      var isAct = MOB_STATE.itemCat === c;
      return '<button type="button" class="list-row ' + (isAct ? 'active' : '') + (isAct && justI === c ? ' just-selected' : '') + '" style="padding:7px 9px" data-mitcat="' + esc(c) + '"><span style="display:flex;align-items:center;gap:7px;font-size:0.74rem;font-weight:700;min-width:0">' + mobCatLogo(c, 20) + '<span>' + esc(c) + '</span></span><svg class="cat-check-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></button>';
    }).join('');
  }
  var list = $('m-manage-items');
  if (list) {
    list.innerHTML = S.items.length
      ? S.items.map(function (it) {
          return '<div class="list-row"><div style="display:flex;align-items:center;gap:9px;min-width:0">' + (typeof window.rkBrandIconHtml === 'function' ? window.rkBrandIconHtml(it, 28) : mobCatLogo(it.cat || 'Tagihan rutin', 26)) + '<div style="min-width:0"><div style="font-size:0.82rem;font-weight:700">' + esc(typeof window.rkCleanBrandDisplayName === 'function' ? window.rkCleanBrandDisplayName(it) : it.name) + '</div><div style="font-size:0.69rem;color:var(--text-muted)">' + esc(every(effectiveCycle(it))) + ' &middot; Mulai ' + fmtD(it.start) + '</div></div></div>' +
            '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0"><strong class="mono pv" style="font-size:0.78rem">' + mobFmtShort(it.price) + '</strong>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-medit-form-it="' + esc(it.id) + '">Ubah</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" data-mdel-it="' + esc(it.id) + '">Hapus</button></div></div>';
        }).join('')
      : '<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:8px">Belum ada tagihan di tahun ' + S.year + '.</div>';
  }
  mobPaintAllSliders();
}

function mobSyncSimPickerLabels() {
  ['m-sim-mode', 'm-sim-kind', 'm-sim-item', 'm-sim-month', 'm-sim-rep', 'm-sim-shift-from'].forEach(function (id) {
    var sel = $(id);
    var btn = document.querySelector('#mobile-app-shell .m-sim-pick-btn[data-msim-pick="' + id + '"]');
    if (!sel || !btn) return;
    var valEl = btn.querySelector('.m-sim-pick-val');
    var opt = sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : (sel.options ? sel.options[0] : null);
    if (valEl) valEl.textContent = opt ? opt.textContent : 'Pilih';
    btn.disabled = !!sel.disabled || !(sel.options && sel.options.length);
  });
}

function mobOpenSimPickerSheet(selectId) {
  var sel = $(selectId);
  var sh = $('m-sheet-sim-picker');
  var list = $('m-sim-picker-list');
  var titleEl = $('m-sim-picker-title');
  if (!sel || !sh || !list) return;
  var titles = {
    'm-sim-mode': 'Jenis Skenario',
    'm-sim-kind': 'Dampak ke Saldo',
    'm-sim-item': 'Pilih Tagihan',
    'm-sim-month': 'Mulai Bulan',
    'm-sim-rep': 'Frekuensi',
    'm-sim-shift-from': 'Dari Tanggal',
  };
  if (titleEl) titleEl.textContent = titles[selectId] || 'Pilih Opsi';
  var curVal = sel.value;
  var opts = [].slice.call(sel.options || []);
  list.innerHTML = opts.map(function (o) {
    var active = o.value === curVal;
    return '<button type="button" class="m-sim-sheet-opt' + (active ? ' is-active' : '') + '" role="option" aria-selected="' + active + '" data-val="' + esc(o.value) + '">' +
      '<span class="m-sim-sheet-lbl">' + esc(o.textContent) + '</span>' +
      (active ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' : '') +
      '</button>';
  }).join('');
  list.querySelectorAll('.m-sim-sheet-opt').forEach(function (btn) {
    btn.onclick = function () {
      sel.value = btn.getAttribute('data-val');
      sh.classList.remove('open');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      if (typeof mobSyncSimPickerLabels === 'function') mobSyncSimPickerLabels();
    };
  });
  sh.classList.add('open');
}

function mobSyncSimFormMode() {
  var modeEl = $('m-sim-mode');
  if (!modeEl) return;
  var m = modeEl.value || 'cashflow';
  var isCf = m === 'cashflow';
  var isItem = m === 'stop' || m === 'price' || m === 'shift';
  var isShift = m === 'shift';
  var isSaldo = m === 'saldo';
  if ($('m-sim-kind-wrap')) $('m-sim-kind-wrap').hidden = !isCf;
  if ($('m-sim-kind')) $('m-sim-kind').hidden = !isCf;
  if ($('m-sim-title')) $('m-sim-title').hidden = !isCf;
  if ($('m-sim-item-wrap')) $('m-sim-item-wrap').hidden = !isItem;
  var showAmt = !(m === 'stop' || isShift);
  if ($('m-sim-amt-wrap')) $('m-sim-amt-wrap').hidden = !showAmt;
  if ($('m-sim-slider-wrap')) $('m-sim-slider-wrap').hidden = !showAmt;
  if ($('m-sim-price-lbl')) {
    $('m-sim-price-lbl').textContent = isSaldo ? 'Saldo Awal Baru (Rp)' : m === 'price' ? 'Harga Baru (Rp)' : 'Nominal per Bulan (Rp)';
  }
  if ($('m-sim-freq-wrap')) $('m-sim-freq-wrap').hidden = (isShift || isSaldo);
  if ($('m-sim-rep-wrap')) $('m-sim-rep-wrap').hidden = !isCf;
  var repV = $('m-sim-rep') ? $('m-sim-rep').value : 'bulan';
  if ($('m-sim-cnt-wrap')) $('m-sim-cnt-wrap').hidden = !(isCf && repV === 'n');
  if ($('m-sim-shift-wrap')) $('m-sim-shift-wrap').hidden = !isShift;

  var y = +S.year || 2026, sm = smEff();
  var itSel = $('m-sim-item');
  if (itSel && typeof simOpenItems === 'function') {
    var prevIt = itSel.value;
    var openIts = simOpenItems();
    itSel.innerHTML = openIts.length
      ? openIts.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(it.name) + '</option>'; }).join('')
      : '<option value="">(tidak ada tagihan tersisa)</option>';
    if (prevIt && openIts.some(function (it) { return String(it.id) === String(prevIt); })) itSel.value = prevIt;
  }
  var monSel = $('m-sim-month');
  if (monSel) {
    var prevM = monSel.value;
    var months = [];
    if (isItem && itSel && itSel.value && typeof simOpenMonths === 'function') {
      months = simOpenMonths(itSel.value);
    } else {
      for (var mi = sm; mi < 12; mi++) months.push(mi);
    }
    monSel.innerHTML = months.length
      ? months.map(function (mm) { return '<option value="' + mm + '">' + MON[mm] + ' ' + y + '</option>'; }).join('')
      : '<option value="">(tidak ada bulan tersisa)</option>';
    if (prevM !== '' && months.indexOf(+prevM) >= 0) monSel.value = prevM;
  }
  if (isShift && itSel) {
    var fSel = $('m-sim-shift-from');
    var tIn = $('m-sim-shift-to');
    var openD = typeof simOpen === 'function' ? simOpen(item(itSel.value)) : [];
    if (fSel) {
      var prevF = fSel.value;
      fSel.innerHTML = openD.length
        ? openD.map(function (ds) { return '<option value="' + ds + '">' + fmtD(ds) + '</option>'; }).join('')
        : '<option value="">(tidak ada jadwal tersisa)</option>';
      if (prevF && openD.indexOf(prevF) >= 0) fSel.value = prevF;
    }
    if (tIn && (!tIn.value || tIn.value.slice(0, 4) !== String(y))) {
      tIn.value = (fSel && fSel.value) || (y + '-' + pad2(sm + 1) + '-01');
    }
  }
  if (typeof mobSyncSimPickerLabels === 'function') mobSyncSimPickerLabels();
}

function renderMobSim() {
  var A = calc(),
    activeSim = SIM.filter(function (x) { return x && !x.off; }),
    B = activeSim.length ? simCalc(activeSim) : A,
    d = B.end - A.end;
  var negMonths = B.rows.filter(function (r) { return r.ak < 0; }).map(function (r) { return MON[r.m]; });
  var hasDeficit = negMonths.length > 0;
  if ($('m-sim-base')) $('m-sim-base').textContent = mobFmtShort(A.end);
  if ($('m-sim-end')) {
    $('m-sim-end').textContent = mobFmtShort(B.end);
    $('m-sim-end').style.color = B.end < 0 ? 'var(--crimson)' : 'var(--emerald)';
  }
  if ($('m-sim-delta')) {
    $('m-sim-delta').textContent = (d >= 0 ? '+' : '') + mobFmtShort(d);
    $('m-sim-delta').style.color = d >= 0 ? 'var(--emerald)' : 'var(--crimson)';
  }
  if ($('m-sim-status-hint')) {
    $('m-sim-status-hint').textContent = hasDeficit
      ? ('Defisit di ' + negMonths.slice(0, 4).join(', ') + (negMonths.length > 4 ? ' +' + (negMonths.length - 4) : ''))
      : 'Aman · Saldo tetap positif sepanjang tahun';
    $('m-sim-status-hint').style.color = hasDeficit ? 'var(--crimson)' : 'var(--emerald)';
  }
  if ($('m-menu-cnt-sim')) $('m-menu-cnt-sim').textContent = activeSim.length + ' aktif';

  var list = $('m-sim-list');
  if (list) {
    list.innerHTML = SIM.length
      ? SIM.map(function (x, i) {
          return '<div class="list-row"><label style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;cursor:pointer"><input type="checkbox" ' + (!x.off ? 'checked' : '') + ' data-msimtog="' + i + '"/><span style="font-size:0.78rem;font-weight:600;' + (x.off ? 'opacity:0.5;text-decoration:line-through;' : '') + '">' + simDesc(x) + '</span></label><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" data-msimdel="' + i + '">✕</button></div>';
        }).join('')
      : '<div style="font-size:0.77rem;color:var(--text-muted);text-align:center;padding:8px">Belum ada skenario simulasi.</div>';
  }
  if (typeof mobSyncSimFormMode === 'function') mobSyncSimFormMode();

  var svg = $('m-svg-sim-chart');
  if (svg && A.rows.length) {
    var rowsA = A.rows.length === 1
      ? [{ ak: +A.open || 0, lbl: 'Awal' }, { ak: +A.rows[0].ak || 0, lbl: MON[A.rows[0].m] }]
      : A.rows.map(function (r) { return { ak: +r.ak || 0, lbl: MON[r.m] }; });
    var rowsB = B.rows.length === 1
      ? [{ ak: +B.open || 0, lbl: 'Awal' }, { ak: +B.rows[0].ak || 0, lbl: MON[B.rows[0].m] }]
      : B.rows.map(function (r) { return { ak: +r.ak || 0, lbl: MON[r.m] }; });
    var W = 340, H = 185, pL = 42, pR = 12, pT = 14, pB = 24, n = rowsA.length;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.style.touchAction = 'pan-y';
    var vals = rowsA.map(function (r) { return r.ak; }).concat(rowsB.map(function (r) { return r.ak; }), [0]);
    var minV = Math.min.apply(null, vals) - 200000, maxV = Math.max.apply(null, vals) + 200000;
    if (!isFinite(minV) || !isFinite(maxV) || maxV <= minV) { minV = -200000; maxV = 200000; }
    var xAt = function (i) { return pL + (i * (W - pL - pR)) / Math.max(1, n - 1); };
    var yAt = function (v) {
      var val = isFinite(+v) ? +v : 0;
      return pT + ((maxV - val) / (maxV - minV || 1)) * (H - pT - pB);
    };
    var ptsA = rowsA.map(function (r, i) { return { x: xAt(i), y: yAt(r.ak) }; }),
      ptsB = rowsB.map(function (r, i) { return { x: xAt(i), y: yAt(r.ak) }; }),
      pathFn = typeof brCubicPath === 'function' ? brCubicPath : function (cs) { return cs.map(function (c, ix) { return (ix ? ' L ' : 'M ') + c.x.toFixed(1) + ' ' + c.y.toFixed(1); }).join(''); };
    var pathA = pathFn(ptsA), pathB = pathFn(ptsB);
    var revA = ptsA.slice().reverse().map(function (c) { return ' L ' + c.x.toFixed(1) + ' ' + c.y.toFixed(1); }).join('');
    var zeroY = yAt(0);
    var polyClr = B.end >= A.end ? 'var(--emerald)' : 'var(--crimson)';
    var labelStep = n > 6 ? 2 : 1;
    svg.innerHTML =
      '<line x1="' + pL + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - pR) + '" y2="' + zeroY.toFixed(1) + '" stroke="var(--crimson)" stroke-dasharray="3 3"/>' +
      '<text x="' + (pL - 5) + '" y="' + (zeroY + 3).toFixed(1) + '" text-anchor="end" fill="var(--text-muted)" font-size="8.5" font-family="var(--font-mono)">Rp 0</text>' +
      '<path class="rk-anim-fill-right" d="' + pathB + revA + ' Z" fill="' + polyClr + '" opacity="0.16"/>' +
      '<path d="' + pathA + '" fill="none" stroke="var(--crimson)" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<path class="rk-anim-line" d="' + pathB + '" fill="none" stroke="var(--emerald)" stroke-width="2.8" stroke-linecap="round"/>' +
      rowsA.map(function (r, i) {
        if (i % labelStep !== 0 && i !== n - 1) return '';
        return '<text x="' + xAt(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" fill="var(--text-muted)" font-size="8.5" font-family="var(--font-mono)">' + r.lbl + '</text>';
      }).join('');
  }
  mobPaintAllSliders();
}

function mobTrips() {
  return Object.keys(ALL.kas.pr).map(function (k) { return ALL.kas.pr[k]; }).filter(function (P) { return !P.link; });
}

function mobActiveTrip() {
  var list = mobTrips();
  if (!list.length) return null;
  return list.find(function (p) { return p.id === MOB_STATE.tripId; }) || list[0];
}

function mobRenderTripFxsEditor() {
  if (typeof tripRenderFxsEditorUi === 'function') {
    tripRenderFxsEditorUi($('m-kp-multi-cur'), $('m-kp-fxs-wrap'), $('m-kp-fxs-list'), $('m-kp-fxs-add'), !!MOB_STATE.tripFxsEnabled, MOB_STATE.tripFxsDraft || []);
  }
}

function mobSyncTripEqPrev() {
  var tr = mobActiveTrip();
  var eItM = tr && MOB_STATE.tripEditIt ? (tr.it || []).find(function (x) { return x.id === MOB_STATE.tripEditIt; }) : null;
  if (typeof tripSyncItemRateField === 'function') {
    tripSyncItemRateField(tr, eItM, 'm-it-est', 'm-it-cur', 'm-it-est-eq', 'm-it-rt-wrap', 'm-it-rt', false);
  } else if (typeof tripSyncEqPairs === 'function') {
    tripSyncEqPairs(tr, [['m-it-est', 'm-it-cur', 'm-it-est-eq']]);
  }
  var eBkM = tr && MOB_STATE.tripEditBk ? (tr.bk || []).find(function (x) { return x.id === MOB_STATE.tripEditBk; }) : null;
  if (typeof tripSyncItemRateField === 'function') {
    tripSyncItemRateField(tr, eBkM, 'm-bk-amt', 'm-bk-cur', 'm-bk-amt-eq', 'm-bk-rt-wrap', 'm-bk-rt', true);
  } else if (typeof tripSyncEqPairs === 'function') {
    tripSyncEqPairs(tr, [['m-bk-amt', 'm-bk-cur', 'm-bk-amt-eq']]);
  }
}

function syncMobTripBudgetWrap() {
  var sel = $('m-kp-use-budget'), wrap = $('m-kp-budget-wrap');
  if (!sel || !wrap) return;
  var isUse = sel.value === '1';
  wrap.style.display = isUse ? 'flex' : 'none';
  var fld = sel.closest ? sel.closest('.field') : null;
  if (fld) fld.style.gridColumn = isUse ? '' : '1 / -1';
}

function renderMobTripListCard(t, activeId) {
  var pl = tripPlan(t),
    dCnt = t.start && t.end && t.end >= t.start ? daysBetweenISO(t.end, t.start) + 1 : 0,
    pct = t.budget ? Math.min(100, Math.round((pl.t / t.budget) * 100)) : 0,
    over = t.budget && pl.t > t.budget;
  return '<button type="button" class="mob-sched-card" style="text-align:left;width:100%" data-mtrip-sel="' + esc(t.id) + '">' +
    '<div class="msc-top"><div><div class="msc-name">' + esc(t.name) + '</div>' +
    '<div class="msc-sub">' + (t.start && t.end ? fmtD(t.start) + ' – ' + fmtD(t.end) + (dCnt ? ' &middot; ' + dCnt + ' hari' : '') : 'Tanggal belum diisi') + '</div></div>' +
    '<span class="badge ' + (t.id === activeId ? 'b-ac' : 'b-nt') + '">' + esc(t.cur || 'IDR') + '</span></div>' +
    (t.budget ? '<div class="rank-track"><div class="rank-fill" style="width:' + pct + '%;background:' + (over ? 'var(--crimson)' : 'var(--accent)') + '"></div></div>' : '') +
    '<div style="font-size:0.74rem;color:var(--text-secondary)">Rencana biaya <strong class="mono pv">' + rp(pl.t) + '</strong>' +
    (t.budget ? ' dari anggaran <strong class="mono pv">' + rp(t.budget) + '</strong>' : ' &middot; anggaran belum ditentukan') + '</div></button>';
}

function mobTripDelBtnHtml(attrName, id) {
  return '<button type="button" class="btn btn-secondary btn-sm trip-btn-del" style="color:var(--crimson)" ' +
    attrName + '="' + esc(id) + '" aria-label="Hapus" title="Hapus">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>' +
    '<span class="sr-only">Hapus</span></button>';
}

function renderMobTripItinCard(tr, x) {
  var timeHtml = x.time
    ? '<span class="mono" style="color:var(--accent-ink);margin-right:5px">' + esc(x.time.replace(':', '.')) + (x.time2 ? '–' + esc(x.time2.replace(':', '.')) : '') + '</span>'
    : '';
  var payTxt = x.pay ? ((typeof PAYL !== 'undefined' && PAYL[x.pay]) || x.pay) : '';
  var amtBlock = typeof tripItemAmtHtml === 'function'
    ? tripItemAmtHtml(tr, x, null, 'msc-right', 'font-size:0.84rem')
    : '<strong class="mono pv msc-right" style="font-size:0.84rem">' + (x.est ? (x.fx && tr.cur ? esc(tr.cur) + ' ' + Math.round(x.est).toLocaleString('id-ID') : rp(x.est)) : '') + '</strong>';
  var outItBadgeM = typeof tripIsItemOutOfRange === 'function' && tripIsItemOutOfRange(tr, x, false)
    ? '<span class="badge b-am trip-out-range-badge">Di luar rentang</span>'
    : '';
  var isExpItM = !!(MOB_STATE.tripExpandedItems && MOB_STATE.tripExpandedItems[x.id]);
  var itLinkChipM = typeof tripLinkChipHtml === 'function' ? tripLinkChipHtml(x.link, true) : '';
  var mTxtId = 'm-it-txt-' + esc(x.id);
  var actLineItM = typeof tripItemActualLineHtml === 'function' ? tripItemActualLineHtml(tr, x, false) : '';
  var actBtnItM = typeof tripItemActualBtnHtml === 'function' ? tripItemActualBtnHtml(x, 'data-mit-act', false) : '';
  return '<div class="mob-sched-card trip-item-card ' + (x.done ? 'done ' : '') + (isExpItM ? 'is-expanded' : '') + '" data-it-row="' + esc(x.id) + '" style="padding:10px">' +
    '<div class="msc-top"><div class="msc-left" style="flex:1">' + mobCatLogo(mobTripCatMapped(x.cat || 'Transport'), 30) +
    '<div class="trip-card-body" id="' + mTxtId + '" style="min-width:0;flex:1">' +
    '<div class="msc-name trip-it-place trip-trunc-target" style="font-weight:800;font-size:0.84rem;' + (x.done ? 'text-decoration:line-through;opacity:0.55;' : '') + '">' + timeHtml + esc(x.place) + '</div>' +
    '<div class="msc-badges" style="margin-top:4px"><span class="badge b-nt">' + esc(x.cat || 'Transport') + '</span>' +
    (payTxt ? '<span class="badge b-ac">' + esc(payTxt) + '</span>' : '') + outItBadgeM + '</div>' +
    (x.note ? '<div class="msc-sub trip-it-note trip-trunc-target" style="margin-top:4px">' + esc(x.note) + '</div>' : '') +
    itLinkChipM + actLineItM +
    '<div class="trip-more-wrap"><button type="button" class="trip-more-btn" data-mit-more="' + esc(x.id) + '" aria-expanded="' + (isExpItM ? 'true' : 'false') + '" aria-controls="' + mTxtId + '"' + (isExpItM ? '' : ' hidden') + '>' + (isExpItM ? 'Sembunyikan' : 'Tampilkan') + '</button></div>' +
    '</div></div>' + amtBlock + '</div>' +
    '<div class="trip-card-actions">' +
    '<button type="button" class="btn btn-secondary btn-sm trip-btn-done" data-mit-toggle="' + esc(x.id) + '">' + (x.done ? '✓ Selesai' : 'Tandai') + '</button>' +
    actBtnItM +
    '<button type="button" class="btn btn-secondary btn-sm" data-mit-edit="' + esc(x.id) + '">Ubah</button>' +
    mobTripDelBtnHtml('data-mit-del', x.id) +
    '</div></div>';
}

function renderMobTripItin(tr) {
  var days = tripDays(tr),
    EIt = MOB_STATE.tripEditIt ? (tr.it || []).find(function (x) { return x.id === MOB_STATE.tripEditIt; }) : null,
    defDay = (EIt && EIt.day) || tr.start || days[0] || todayISO(),
    defPay = EIt ? (EIt.pay || '') : 'cash',
    itRpFn = typeof tripItRp === 'function' ? tripItRp : function (P, x) {
      if (!x) return 0;
      return (+x.est || 0) * (typeof tripItemRate === 'function' ? tripItemRate(P, x) : (typeof val === 'function' ? (x.fx ? (x.rt > 0 ? x.rt : (+(P && P.rate) || 0)) : 1) : 1));
    },
    dayLblFn = typeof dayLabel === 'function' ? dayLabel : function (P, d) { return fmtD(d); };
  var formHtml =
    '<div class="card"><div class="card-hd"><h3 class="card-title">' + (EIt ? 'Ubah Kegiatan' : 'Tambah Kegiatan') + '</h3>' +
    (EIt ? '<button type="button" class="btn btn-secondary btn-sm" id="m-it-cancel">Batal</button>' : '') + '</div>' +
    '<form id="m-trip-itin-form" class="stack trip-form-layout" novalidate>' +
    '<div class="trip-form-row trip-row-date-time">' +
    '<div class="field trip-col-date-mob"><span class="field-label">Tanggal</span>' + mobDateFieldHtml('m-it-day', defDay, false) + '</div>' +
    '<div class="field trip-col-time"><label class="field-label" for="m-it-time">Mulai</label><input class="input mono" id="m-it-time" inputmode="numeric" maxlength="5" placeholder="14.00" value="' + esc(EIt && EIt.time ? EIt.time.replace(':', '.') : '') + '" /></div>' +
    '<div class="field trip-col-time"><label class="field-label" for="m-it-time2">Selesai</label><input class="input mono" id="m-it-time2" inputmode="numeric" maxlength="5" placeholder="16.30" value="' + esc(EIt && EIt.time2 ? EIt.time2.replace(':', '.') : '') + '" /></div></div>' +
    '<div class="trip-field-err" id="m-it-day-err" role="alert" hidden></div>' +
    '<div class="trip-form-row"><div class="field trip-col-full"><label class="field-label" for="m-it-place">Kegiatan</label><input class="input" id="m-it-place" maxlength="120" placeholder="mis. Senso-ji Temple" value="' + esc(EIt ? EIt.place : '') + '" required /></div></div>' +
    '<div class="trip-form-row trip-row-wrap"><div class="field trip-col-full"><label class="field-label" for="m-it-est">Biaya &amp; Mata Uang</label>' +
    '<div class="trip-amt-cur-pair"><input class="input mono" id="m-it-est" type="text" inputmode="numeric" data-num-fmt="rp" data-num-only="int" placeholder="0" value="' + (EIt && EIt.est ? (+EIt.est).toLocaleString('id-ID') : '') + '" style="flex:1;min-width:0" />' +
    '<select class="input trip-cur-box" id="m-it-cur" aria-label="Mata uang">' + (typeof tripCurSelectOptsHtml === 'function' ? tripCurSelectOptsHtml(tr, EIt) : ('<option value="idr"' + (!(EIt && EIt.fx) ? ' selected' : '') + '>Rp</option>' + (tr.cur ? '<option value="fx"' + (EIt && EIt.fx ? ' selected' : '') + '>' + esc(tr.cur) + '</option>' : ''))) +
    '</select></div><div class="trip-eq-hint mono" id="m-it-est-eq"></div></div>' +
    '<div class="field trip-col-full" id="m-it-rt-wrap" style="display:' + (EIt && EIt.fx && (typeof tripItemCur === 'function' ? tripItemCur(tr, EIt) : tr.cur) ? '' : 'none') + '"><label class="field-label" for="m-it-rt">Kurs (Rp per 1 ' + esc((EIt && typeof tripItemCur === 'function' ? tripItemCur(tr, EIt) : tr.cur) || 'asing') + ')</label><input class="input mono" id="m-it-rt" type="text" inputmode="decimal" data-num-only="dec" placeholder="' + (tr.rate > 0 ? 'Ikut kurs perjalanan: ' + esc(tr.rate.toLocaleString('id-ID')) : 'Kosong = ikut kurs perjalanan') + '" value="' + (EIt && typeof tripHasValidRt === 'function' && tripHasValidRt(EIt) ? esc(String(EIt.rt)) : '') + '" /><div class="trip-rate-read pv" id="m-it-rt-read" aria-live="polite" hidden></div><div class="msc-sub">Kosongkan untuk mengikuti kurs perjalanan saat ini.</div></div></div>' +
    '<div class="trip-form-row">' +
    '<div class="field trip-col-half"><label class="field-label" for="m-it-pay">Pembayaran</label><select class="input" id="m-it-pay">' +
    '<option value=""' + (defPay === '' ? ' selected' : '') + '>Belum ditentukan</option>' +
    '<option value="ic"' + (defPay === 'ic' ? ' selected' : '') + '>Kartu IC</option>' +
    '<option value="on"' + (defPay === 'on' ? ' selected' : '') + '>Online (Pemesanan)</option>' +
    '<option value="cash"' + (defPay === 'cash' ? ' selected' : '') + '>Cash</option>' +
    '</select></div>' +
    '<div class="field trip-col-half"><label class="field-label" for="m-it-cat">Kategori</label><select class="input" id="m-it-cat">' +
    ICAT.map(function (c) { return '<option value="' + esc(c) + '"' + ((EIt ? EIt.cat : 'Transport') === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
    '</select></div></div>' +
    '<div class="trip-form-row"><div class="field trip-col-full"><label class="field-label" for="m-it-link">Tautan Peta / Tiket (opsional)</label><input class="input" id="m-it-link" inputmode="url" placeholder="https://..." value="' + esc(EIt ? (EIt.link || '') : '') + '" /><div class="trip-field-err" id="m-it-link-err" role="alert" hidden></div></div></div>' +
    '<div class="trip-form-row"><div class="field trip-col-full"><div class="trip-note-hd"><label class="field-label" for="m-it-note">Catatan (opsional)</label><span class="trip-note-cnt mono" id="m-it-note-cnt">' + (EIt && EIt.note ? String(EIt.note).length : 0) + '/200</span></div><textarea class="input trip-note-area" id="m-it-note" rows="1" maxlength="200" placeholder="Catatan singkat">' + esc(EIt ? (EIt.note || '') : '') + '</textarea></div></div>' +
    '<div class="trip-form-actions"><button type="submit" class="btn btn-primary">' + (EIt ? 'Simpan Perubahan' : 'Tambah Kegiatan') + '</button></div></form></div>';
  var allOpenM = typeof tripAreAllDaysOpen === 'function' ? tripAreAllDaysOpen(MOB_STATE, tr.id, days) : false;
  var toolbarHtmlM = days.length
    ? '<div class="trip-it-toolbar"><span class="trip-it-count">' + days.length + ' hari</span>' +
      '<button type="button" class="btn btn-secondary btn-sm trip-fold-all-btn" id="m-it-fold-all">' + (allOpenM ? 'Tutup semua' : 'Buka semua') + '</button></div>'
    : '';
  var chevSvgM = '<svg class="trip-acc-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  var listHtml = days.length
    ? days.map(function (d) {
        var its = (tr.it || []).filter(function (x) { return x.day === d; }).sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
        var dTot = its.reduce(function (s, x) { return s + (x.pay === 'on' || !x.est ? 0 : itRpFn(tr, x)); }, 0);
        var dOpenM = typeof tripIsDayOpen === 'function' ? tripIsDayOpen(MOB_STATE, tr.id, d) : false;
        var dtTitleM = tr.dt && tr.dt[d] ? tr.dt[d] : '';
        return '<div class="card m-itin-day-card trip-day-card" data-mday="' + esc(d) + '">' +
          '<button type="button" class="trip-day-acc-btn" data-mit-day-tog="' + esc(d) + '" aria-expanded="' + (dOpenM ? 'true' : 'false') + '" aria-controls="m-it-day-panel-' + esc(d) + '">' +
          '<span class="trip-day-acc-main"><span class="trip-day-acc-title">' + esc(dayLblFn(tr, d)) + '</span>' +
          (dtTitleM ? '<span class="trip-day-acc-sub">' + esc(dtTitleM) + '</span>' : '') + '</span>' +
          '<span class="trip-day-acc-meta"><span class="badge b-nt">' + its.length + ' kegiatan</span>' +
          (dTot ? '<span class="badge b-ac mono pv">Estimasi: ' + rp(dTot) + '</span>' : '') + chevSvgM + '</span></button>' +
          '<div class="trip-day-panel stack" id="m-it-day-panel-' + esc(d) + '"' + (dOpenM ? '' : ' hidden') + '>' +
          '<input class="input" maxlength="60" placeholder="Judul hari, mis. Jakarta – Tokyo" value="' + esc(dtTitleM) + '" data-mdt-day="' + esc(d) + '" />' +
          '<div class="stack" style="gap:7px">' +
          (its.length ? its.map(function (x) { return renderMobTripItinCard(tr, x); }).join('') : '<div style="padding:8px 0;color:var(--text-muted);font-size:0.78rem">Belum ada kegiatan hari ini.</div>') +
          '</div></div></div>';
      }).join('')
    : '<div class="card" style="text-align:center;color:var(--text-muted);font-size:0.78rem;padding:18px">Atur tanggal mulai/selesai atau tambahkan kegiatan pertama.</div>';
  return formHtml + toolbarHtmlM + '<div class="stack" style="gap:9px">' + listHtml + '</div>';
}

function renderMobTrip() {
  var root = $('m-trip-root');
  if (!root) return;
  var list = mobTrips(),
    tr = mobActiveTrip();
  if (tr) MOB_STATE.tripId = tr.id;

  var oldSubNav = $('m-trip-subnav');
  var prevSubLeft = oldSubNav ? oldSubNav.scrollLeft : (MOB_STATE._tripSubScrollLeft || 0);
  if (!tr || MOB_STATE.tripView === 'list') {
    MOB_STATE._tripSubScrollLeft = 0;
    MOB_STATE._tripSubResetScroll = false;
    MOB_STATE._tripSubCenterSmooth = false;
    root.innerHTML =
      '<div class="card"><div class="m-trip-list-hd"><div><h2 class="card-title">Semua Perjalanan</h2><div style="font-size:0.71rem;color:var(--text-muted)">' + list.length + ' profil perjalanan</div></div>' +
      '<div class="m-trip-list-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="m-btn-trip-new">+ Perjalanan baru</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="m-btn-trip-xl"' + (MOB_XL_BUSY ? ' disabled' : '') + '>Impor Excel</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="m-btn-trip-tpl"' + (MOB_XL_BUSY ? ' disabled' : '') + '>Template Excel</button></div></div>' +
      '<div class="stack" style="gap:9px">' +
      (list.length
        ? list.map(function (t) { return renderMobTripListCard(t, tr ? tr.id : ''); }).join('')
        : '<div style="text-align:center;font-size:0.80rem;color:var(--text-muted);padding:16px">Belum ada rencana perjalanan. Klik + Perjalanan baru.</div>') +
      '</div></div>';
    return;
  }

  var pl = tripPlan(tr),
    subTabs = [['ring', 'Ringkasan'], ['itin', 'Itinerary'], ['book', 'Pemesanan'], ['cek', 'Checklist'], ['cat', 'Catatan'], ['sv', 'Tabungan']],
    body = '';

  var itRpFn = typeof tripItRp === 'function' ? tripItRp : function (P, x) {
      if (!x) return 0;
      return (+x.est || 0) * (typeof tripItemRate === 'function' ? tripItemRate(P, x) : (typeof val === 'function' ? (x.fx ? (x.rt > 0 ? x.rt : (+(P && P.rate) || 0)) : 1) : 1));
    },
    bkRpFn = typeof tripBkRp === 'function' ? tripBkRp : (typeof tripAmtRp === 'function' ? tripAmtRp : function (P, x) { return typeof val === 'function' ? val(P, x.amt, x.fx) : (+x.amt || 0); }),
    dayLblFn = typeof dayLabel === 'function' ? dayLabel : function (P, d) { return fmtD(d); };
  if (MOB_STATE.tripSub === 'ring') {
    var N = tr.start && tr.end && tr.end >= tr.start ? dayNo(tr.end, tr.start) + 1 : 0,
      leftB = tr.budget ? tr.budget - pl.t : 0,
      pctB = tr.budget ? Math.min(100, Math.round((pl.t / tr.budget) * 100)) : 0,
      byDay = {}, bcat = {};
    (tr.bk || []).forEach(function (x) {
      var c = x.cat || 'Lainnya';
      bcat[c] = (bcat[c] || 0) + bkRpFn(tr, x);
    });
    (tr.it || []).forEach(function (x) {
      if (x.pay === 'on' || !x.est) return;
      var v = itRpFn(tr, x);
      byDay[x.day] = (byDay[x.day] || 0) + v;
      bcat[x.cat || 'Lainnya'] = (bcat[x.cat || 'Lainnya'] || 0) + v;
    });
    var dk = Object.keys(byDay).sort(),
      dmax = dk.reduce(function (m, d) { return Math.max(m, byDay[d]); }, 0) || 1,
      cl = Object.keys(bcat).sort(function (a, b) { return bcat[b] - bcat[a]; }),
      ck = Object.keys(pl.cash).sort(),
      spM = typeof tripFxSplit === 'function' ? tripFxSplit(tr) : { hasFx: false };
    body =
      '<div class="bento-2 m-trip-kpis">' +
      '<div class="m-tile"><div class="m-tile-k">Total Rencana Biaya</div><div class="m-tile-v pv">' + rp(pl.t) + '</div><div class="m-tile-s' + (spM.hasFx ? ' has-fx-split' : ' pv') + '">' + (typeof tripTotalHintHtml === 'function' ? tripTotalHintHtml(tr, pl, MOB_STATE, true) : ('Pemesanan ' + rp(pl.b) + ' + Harian ' + rp(pl.d))) + '</div></div>' +
      '<div class="m-tile"><div class="m-tile-k">' + (tr.budget ? (leftB >= 0 ? 'Sisa Anggaran' : 'Melebihi Anggaran') : 'Anggaran') + '</div><div class="m-tile-v pv" style="color:' + (tr.budget ? (leftB >= 0 ? 'var(--emerald)' : 'var(--crimson)') : 'var(--text-primary)') + '">' + (tr.budget ? rp(Math.abs(leftB)) : 'Belum diatur') + '</div><div class="m-tile-s pv">' + (tr.budget ? pctB + '% dari ' + rp(tr.budget) : 'Atur lewat tombol Ubah') + '</div></div>' +
      '<div class="m-tile"><div class="m-tile-k">Sudah Dibayar</div><div class="m-tile-v pv" style="color:var(--emerald)">' + rp(pl.paid) + '</div><div class="m-tile-s pv">Belum dibayar: ' + rp(pl.b - pl.paid) + '</div></div>' +
      '<div class="m-tile"><div class="m-tile-k">Rencana per Hari</div><div class="m-tile-v pv">' + (N ? rp(Math.round(pl.t / N)) : '—') + '</div><div class="m-tile-s">' + (N ? N + ' hari' : 'Tanggal belum diisi') + (tr.cur && tr.rate ? ' · 1 ' + esc(tr.cur) + ' = Rp ' + tr.rate.toLocaleString('id-ID') : '') + '</div></div></div>' +
      (typeof tripRenderVsPlanCardHtml === 'function' ? tripRenderVsPlanCardHtml(tr, true, MOB_STATE) : '') +
      '<div class="card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Siapkan Tunai / Kartu</h3><p class="msc-sub">Akumulasi kebutuhan bayar di tempat</p></div></div><div class="stack" style="gap:6px">' +
      (ck.length ? ck.map(function (c) {
        var cx = pl.cash[c];
        if (typeof tripCashRowHtml === 'function') return tripCashRowHtml(tr, c, cx, true);
        var eqRp = Math.round(cx.idr + (cx.fxRp != null ? cx.fxRp : (cx.fx && tr.rate ? cx.fx * tr.rate : 0)));
        return '<div class="simple-row m-ring-row"><span class="simple-row-name">' + esc(c) + '</span><span class="mono pv m-ring-fx">' + (cx.fx && tr.cur ? esc(tr.cur) + ' ' + Math.round(cx.fx).toLocaleString('id-ID') : rp(cx.fx || cx.idr)) + '</span><span class="simple-row-amt pv">' + (cx.fx ? (cx.fxRp > 0 ? '≈ ' + rp(eqRp) : (cx.idr ? rp(cx.idr) : '—')) : rp(eqRp)) + '</span></div>';
      }).join('') : '<div style="padding:10px 4px;color:var(--text-muted);font-size:0.78rem">Belum ada pengeluaran tunai/kartu harian di Itinerary.</div>') +
      '</div></div>' +
      (typeof tripFxDetailCardHtml === 'function' ? tripFxDetailCardHtml(tr, true) : '') +
      '<div class="card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Estimasi per Hari</h3><p class="msc-sub">Pengeluaran non-online dihitung dari jadwal kegiatan</p></div></div><div class="stack" style="gap:6px">' +
      (dk.length ? dk.map(function (d) {
        return '<div class="simple-row m-ring-row"><span class="simple-row-name">' + esc(dayLblFn(tr, d)) + '</span><span class="simple-row-bar"><i style="width:' + ((byDay[d] / dmax) * 100).toFixed(1) + '%;background:var(--accent)"></i></span><span class="simple-row-amt pv">' + rp(byDay[d]) + '</span></div>';
      }).join('') : '<div style="padding:10px 4px;color:var(--text-muted);font-size:0.78rem">Belum ada estimasi harian.</div>') +
      '</div></div>' +
      '<div class="card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Rencana Biaya per Kategori</h3><p class="msc-sub">Gabungan pemesanan + pengeluaran harian</p></div><span class="badge b-nt mono pv">' + rp(pl.t) + '</span></div><div class="stack" style="gap:6px">' +
      (cl.length ? cl.map(function (k) {
        var pct = pl.t ? (bcat[k] / pl.t) * 100 : 0, mCat = mobTripCatMapped(k), hex = mobGetCatMeta(mCat).hex;
        return '<div class="simple-row m-ring-row">' + mobCatLogo(mCat, 24) + '<span class="simple-row-name">' + esc(k) + '</span><span class="simple-row-bar"><i style="width:' + pct.toFixed(1) + '%;background:' + hex + '"></i></span><span class="simple-row-pct">' + pct.toFixed(1) + '%</span><span class="simple-row-amt pv">' + rp(bcat[k]) + '</span></div>';
      }).join('') : '<div style="padding:10px 4px;color:var(--text-muted);font-size:0.78rem">Belum ada data biaya.</div>') +
      '</div></div>';
  } else if (MOB_STATE.tripSub === 'itin') {
    body = renderMobTripItin(tr);
  } else if (MOB_STATE.tripSub === 'book') {
    var EBk = MOB_STATE.tripEditBk ? (tr.bk || []).find(function (x) { return x.id === MOB_STATE.tripEditBk; }) : null,
      defBkStart = EBk ? (EBk.a || tr.start || todayISO()) : (tr.start || todayISO()),
      defBkEnd = EBk ? (EBk.b || tr.end || todayISO()) : (tr.end || todayISO());
    body =
      '<div class="bento-3">' +
      '<div class="m-tile"><div class="m-tile-k">Total Pemesanan</div><div class="m-tile-v pv">' + rp(pl.b) + '</div></div>' +
      '<div class="m-tile"><div class="m-tile-k">Sudah Dibayar</div><div class="m-tile-v pv" style="color:var(--emerald)">' + rp(pl.paid) + '</div></div>' +
      '<div class="m-tile"><div class="m-tile-k">Belum Dibayar</div><div class="m-tile-v pv" style="color:var(--amber)">' + rp(pl.b - pl.paid) + '</div></div></div>' +
      '<div class="card"><div class="card-hd"><div><h3 class="card-title">' + (EBk ? 'Ubah Pemesanan' : 'Tambah Pemesanan') + '</h3><p class="msc-sub">Tiket pesawat, hotel, kereta, dan tur prabayar</p></div></div>' +
      '<form id="m-trip-book-form" class="stack trip-form-layout" novalidate>' +
      '<div class="trip-form-row"><div class="field trip-col-full"><label class="field-label" for="m-bk-title">Nama</label><input class="input" id="m-bk-title" maxlength="120" placeholder="mis. Tiket Pesawat ANA PP" value="' + esc(EBk ? EBk.title : '') + '" required /></div></div>' +
      '<div class="trip-form-row trip-row-wrap"><div class="field trip-col-full"><label class="field-label" for="m-bk-amt">Jumlah</label><div class="trip-amt-cur-pair"><input class="input mono" id="m-bk-amt" type="text" inputmode="numeric" data-num-fmt="rp" data-num-only="int" placeholder="0" value="' + (EBk && EBk.amt ? (+EBk.amt).toLocaleString('id-ID') : '') + '" style="flex:1;min-width:0" required />' +
      '<select class="input trip-cur-box" id="m-bk-cur" aria-label="Mata uang">' + (typeof tripCurSelectOptsHtml === 'function' ? tripCurSelectOptsHtml(tr, EBk) : ('<option value="idr"' + (!(EBk && EBk.fx) ? ' selected' : '') + '>Rp</option>' + (tr.cur ? '<option value="fx"' + (EBk && EBk.fx ? ' selected' : '') + '>' + esc(tr.cur) + '</option>' : ''))) +
      '</select></div><div class="trip-eq-hint mono" id="m-bk-amt-eq"></div></div>' +
      '<div class="field trip-col-full" id="m-bk-rt-wrap" style="display:' + (EBk && EBk.fx && (typeof tripItemCur === 'function' ? tripItemCur(tr, EBk) : tr.cur) ? '' : 'none') + '"><label class="field-label" for="m-bk-rt">Kurs' + (EBk && EBk.paid ? ' saat dibayar' : '') + ' (Rp per 1 ' + esc((EBk && typeof tripItemCur === 'function' ? tripItemCur(tr, EBk) : tr.cur) || 'asing') + ')</label><input class="input mono" id="m-bk-rt" type="text" inputmode="decimal" data-num-only="dec" placeholder="' + (tr.rate > 0 ? 'Ikut kurs perjalanan: ' + esc(tr.rate.toLocaleString('id-ID')) : 'Kosong = ikut kurs perjalanan') + '" value="' + (EBk && typeof tripHasValidRt === 'function' && tripHasValidRt(EBk) ? esc(String(EBk.rt)) : '') + '" /><div class="trip-rate-read pv" id="m-bk-rt-read" aria-live="polite" hidden></div><div class="msc-sub">Kosongkan untuk mengikuti kurs perjalanan saat ini.</div></div></div>' +
      '<div class="trip-form-row">' +
      '<div class="field trip-col-half"><span class="field-label">Mulai / Check-in</span>' + mobDateFieldHtml('m-bk-start', defBkStart, false) + '</div>' +
      '<div class="field trip-col-half"><span class="field-label">Selesai / Check-out</span>' + mobDateFieldHtml('m-bk-end', defBkEnd, true) + '</div></div>' +
      '<div class="trip-field-err" id="m-bk-date-err" role="alert" hidden></div>' +
      '<div class="trip-form-row"><div class="field trip-col-full"><label class="field-label" for="m-bk-cat">Kategori</label><select class="input" id="m-bk-cat">' + BCAT.map(function (c) { return '<option value="' + esc(c) + '"' + ((EBk ? EBk.cat : 'Transport') === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="trip-form-row"><div class="field trip-col-full"><label class="field-label" for="m-bk-link">Tautan (opsional)</label><input class="input" id="m-bk-link" inputmode="url" placeholder="https://..." value="' + esc(EBk ? (EBk.link || '') : '') + '" /><div class="trip-field-err" id="m-bk-link-err" role="alert" hidden></div></div></div>' +
      '<div class="trip-form-actions">' + (EBk ? '<button type="button" class="btn btn-secondary" id="m-bk-cancel">Batal</button>' : '') + '<button type="submit" class="btn btn-primary">' + (EBk ? 'Simpan Perubahan' : 'Tambah Pemesanan') + '</button></div></form></div>' +
      '<div class="stack" style="gap:7px">' +
      ((tr.bk || []).map(function (x) {
        var bkAmtHtml = typeof tripItemAmtHtml === 'function'
          ? tripItemAmtHtml(tr, x, null, 'msc-right', 'font-size:0.84rem')
          : '<strong class="mono pv msc-right" style="font-size:0.84rem">' + rp(bkRpFn(tr, x)) + '</strong>';
        var outBkBadgeM = typeof tripIsItemOutOfRange === 'function' && tripIsItemOutOfRange(tr, x, true)
          ? '<span class="badge b-am trip-out-range-badge">Di luar rentang</span>'
          : '';
        var isExpBkM = !!(MOB_STATE.tripExpandedItems && MOB_STATE.tripExpandedItems[x.id]);
        var bkLinkChipM = typeof tripLinkChipHtml === 'function' ? tripLinkChipHtml(x.link, true) : '';
        var mBkTxtId = 'm-bk-txt-' + esc(x.id);
        var actLineBkM = typeof tripItemActualLineHtml === 'function' ? tripItemActualLineHtml(tr, x, true) : '';
        var actBtnBkM = typeof tripItemActualBtnHtml === 'function' ? tripItemActualBtnHtml(x, 'data-mbk-act', true) : '';
        return '<div class="mob-sched-card trip-item-card ' + (x.paid ? 'done ' : '') + (isExpBkM ? 'is-expanded' : '') + '" data-bk-row="' + esc(x.id) + '" style="padding:10px"><div class="msc-top"><div class="msc-left" style="flex:1">' + mobCatLogo(mobTripCatMapped(x.cat || 'Transport'), 30) +
          '<div class="trip-card-body" id="' + mBkTxtId + '" style="min-width:0;flex:1"><div class="msc-name trip-bk-title trip-trunc-target" style="font-weight:800;font-size:0.84rem">' + esc(x.title) + '</div><div class="msc-badges" style="margin-top:4px"><span class="badge b-nt">' + esc(x.cat || 'Transport') + '</span>' +
          (x.a ? '<span class="badge b-nt">' + esc(mobFmtShortCal(x.a) + (x.b ? ' – ' + mobFmtShortCal(x.b) : '')) + '</span>' : '') + outBkBadgeM +
          '</div>' + bkLinkChipM + actLineBkM +
          '<div class="trip-more-wrap"><button type="button" class="trip-more-btn" data-mbk-more="' + esc(x.id) + '" aria-expanded="' + (isExpBkM ? 'true' : 'false') + '" aria-controls="' + mBkTxtId + '"' + (isExpBkM ? '' : ' hidden') + '>' + (isExpBkM ? 'Sembunyikan' : 'Tampilkan') + '</button></div>' +
          '</div></div>' + bkAmtHtml + '</div>' +
          '<div class="trip-card-actions"><button type="button" class="btn ' + (x.paid ? 'btn-emerald' : 'btn-secondary') + ' btn-sm trip-btn-done" data-mbk-pay="' + esc(x.id) + '">' + (x.paid ? '✓ Lunas' : 'Tandai lunas') + '</button>' +
          actBtnBkM +
          '<button type="button" class="btn btn-secondary btn-sm" data-mbk-edit="' + esc(x.id) + '">Ubah</button>' +
          mobTripDelBtnHtml('data-mbk-del', x.id) + '</div></div>';
      }).join('') || '<div class="card" style="text-align:center;color:var(--text-muted);font-size:0.78rem;padding:16px">Belum ada pemesanan.</div>') + '</div>';
  } else if (MOB_STATE.tripSub === 'cek') {
    var ck = tr.ck || [], doneCnt = ck.filter(function (c) { return c.done; }).length, pctCk = ck.length ? Math.round((doneCnt / ck.length) * 100) : 0;
    body =
      '<div class="card"><div class="card-hd"><div><h3 class="card-title">Checklist Barang Bawaan</h3><p class="msc-sub">' + doneCnt + ' dari ' + ck.length + ' siap (' + pctCk + '%)</p></div>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="m-trip-ck-std">Isi Daftar Standar</button></div>' +
      '<div class="rank-track" style="margin-bottom:12px"><div class="rank-fill" style="width:' + pctCk + '%;background:var(--emerald)"></div></div>' +
      '<form id="m-trip-ck-form" style="display:flex;gap:6px;margin-bottom:10px" novalidate><input class="input" id="m-ck-inp" maxlength="60" placeholder="mis. Adaptor Universal" style="flex:1;min-width:0" required /><button type="submit" class="btn btn-primary">Tambah</button></form>' +
      '<div class="stack" style="gap:7px">' +
      (ck.length ? ck.map(function (c) {
        return '<div class="list-row"><label class="m-ck-label"><input type="checkbox" data-mck-tog="' + esc(c.id) + '"' + (c.done ? ' checked' : '') + '><span style="' + (c.done ? 'text-decoration:line-through;color:var(--text-muted)' : 'font-weight:700') + '">' + esc(c.text || c.t || '') + '</span></label>' +
          '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" data-mck-del="' + esc(c.id) + '">Hapus</button></div>';
      }).join('') : '<div style="padding:14px 4px;text-align:center;color:var(--text-muted);font-size:0.78rem">Belum ada barang. Klik "Isi Daftar Standar" atau tambah manual.</div>') + '</div></div>';
  } else if (MOB_STATE.tripSub === 'cat') {
    var lk = tr.lk || [];
    body =
      '<div class="card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Tautan Berguna</h3><p class="msc-sub">Video panduan, situs tiket, peta</p></div></div>' +
      '<form id="m-trip-lk-form" class="stack" style="gap:8px;margin-bottom:10px" novalidate>' +
      '<input class="input" id="m-lk-title" maxlength="80" placeholder="Judul tautan" required />' +
      '<div style="display:flex;gap:6px"><input class="input" id="m-lk-url" inputmode="url" maxlength="400" placeholder="https://..." style="flex:1;min-width:0" required /><button type="submit" class="btn btn-primary">Tambah</button></div></form>' +
      '<div class="stack" style="gap:7px">' +
      (lk.length ? lk.map(function (x) {
        var safeU = x.url && (typeof safeHref === 'function' ? safeHref(x.url) : '');
        var linkEl = safeU
          ? '<a href="' + esc(safeU) + '" target="_blank" rel="noopener noreferrer" data-m-ext-url="' + esc(safeU) + '" class="m-ext-link">' + esc(x.title || x.url) + ' ↗</a>'
          : '<span class="m-ext-link m-ext-link-invalid">' + esc(x.title || 'Tautan tidak valid') + '</span>';
        return '<div class="list-row">' + linkEl +
          '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);flex-shrink:0" data-mlk-del="' + esc(x.id) + '">Hapus</button></div>';
      }).join('') : '<div style="padding:10px 4px;color:var(--text-muted);font-size:0.78rem">Belum ada tautan.</div>') +
      '</div></div>' +
      '<div class="card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Catatan Penting</h3><p class="msc-sub">Kode booking hotel, alamat, kontak darurat (tersimpan otomatis)</p></div><span class="badge b-em">Tersimpan</span></div>' +
      '<textarea class="input" id="m-trip-note" rows="5" placeholder="mis. Hotel: ...">' + esc(tr.note || '') + '</textarea></div>';
  } else {
    var g = tr.goal, defT = g ? g.t : Math.max(1000000, Math.ceil(pl.t / 1000) * 1000), curM = todayISO().slice(0, 7), toM = tr.start && tr.start.slice(0, 7) >= curM ? tr.start.slice(0, 7) : (S.year + '-12');
    if (g && !MOB_STATE.tripGoalEdit) {
      var perG = typeof goalPlan === 'function' ? goalPlan(g).per : (g.per || 0),
        gsG = typeof goalSavedNow === 'function'
          ? goalSavedNow({ t: g.t, s0: g.s0, from: g.from, to: g.to, per: perG }, todayISO())
          : { got: Math.min(g.t, (g.s0 || 0) + perG), pct: g.t ? Math.min(100, Math.round((Math.min(g.t, (g.s0 || 0) + perG) / g.t) * 100)) : 0 },
        gotG = gsG.got, pctG = gsG.pct;
      body =
        '<div class="card" id="m-tg-card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Target Tabungan</h3><p class="msc-sub">Sisihan dana bulanan sebelum berangkat</p></div>' +
        '<span class="badge ' + (g.link ? 'b-em' : 'b-nt') + '">' + (g.link ? 'Tersambung ke Rincian' : 'Hanya Pencatat') + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px;font-size:0.82rem"><span>Terkumpul <strong class="mono pv">' + rp(gotG) + '</strong> dari <strong class="mono pv">' + rp(g.t) + '</strong></span><strong class="mono" style="color:var(--emerald)">' + pctG + '%</strong></div>' +
        '<div class="rank-track" style="height:8px;margin-bottom:10px"><div class="rank-fill" style="width:' + pctG + '%;background:var(--emerald)"></div></div>' +
        '<p style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:10px">Sisihkan <strong class="mono pv">' + rp(perG) + '</strong> per bulan &middot; <span style="white-space:nowrap">' + esc(g.from) + ' – ' + esc(g.to) + '</span></p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-secondary btn-sm" id="m-tg-edit">Ubah Target</button><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" id="m-tg-del">Hapus Target</button></div></div>';
    } else {
      body =
        '<div class="card"><div class="card-hd" style="margin-bottom:8px"><div><h3 class="card-title">Target Tabungan</h3><p class="msc-sub">Hitung dana bulanan sebelum berangkat</p></div></div>' +
        '<form id="m-trip-goal-form" class="stack" style="gap:9px" novalidate>' +
        '<div class="field"><label class="field-label" for="m-tg-t">Target Total (Rp)</label><input class="input mono" id="m-tg-t" type="text" inputmode="numeric" data-num-fmt="rp" value="' + (defT || 0).toLocaleString('id-ID') + '" required /></div>' +
        '<div class="bento-2">' +
        '<div class="field"><label class="field-label" for="m-tg-s0">Sudah Terkumpul (Rp)</label><input class="input mono" id="m-tg-s0" type="text" inputmode="numeric" data-num-fmt="rp" value="' + (g ? (g.s0 || 0) : 0).toLocaleString('id-ID') + '" /></div>' +
        '<div class="field"><label class="field-label" for="m-tg-link">Hubungkan ke Rincian?</label><select class="input" id="m-tg-link"><option value="1"' + (!g || g.link ? ' selected' : '') + '>Ya, hitung di Rincian</option><option value="0"' + (g && !g.link ? ' selected' : '') + '>Tidak, hanya pencatat</option></select></div></div>' +
        '<div class="bento-2"><div class="field"><label class="field-label" for="m-tg-from">Mulai Bulan</label><input class="input mono" id="m-tg-from" type="month" value="' + esc(g ? g.from : curM) + '" /></div>' +
        '<div class="field"><label class="field-label" for="m-tg-to">Target Bulan</label><input class="input mono" id="m-tg-to" type="month" value="' + esc(g ? g.to : toM) + '" /></div></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px">' + (g ? '<button type="button" class="btn btn-secondary" id="m-tg-cancel">Batal</button>' : '') + '<button type="submit" class="btn btn-primary">Simpan Target</button></div></form></div>';
    }
  }

  root.innerHTML =
    '<div class="card"><div class="pill-slider" id="m-trip-prof-strip" style="margin-bottom:10px">' +
    '<button type="button" class="p-chip" data-mtrip-list="1">&larr; Semua (' + list.length + ')</button>' +
    list.map(function (t) { return '<button type="button" class="p-chip ' + (t.id === tr.id ? 'active' : '') + '" data-mtrip-sel="' + esc(t.id) + '">' + esc(t.name) + '</button>'; }).join('') +
    '<button type="button" class="p-chip" id="m-btn-trip-new-pill" style="border-style:dashed;color:var(--accent-ink)">＋ Perjalanan Baru</button></div>' +
    '<div class="m-trip-det-hd"><div class="m-trip-title-wrap"><strong style="font-size:0.96rem">' + esc(tr.name) + '</strong>' +
    '<div style="font-size:0.71rem;color:var(--text-muted)">' + (tr.start && tr.end ? fmtD(tr.start) + ' – ' + fmtD(tr.end) : 'Tanggal belum diisi') +
    (tr.cur && tr.rate ? ' &middot; Kurs 1 ' + esc(tr.cur) + ' = <span class="mono pv">Rp ' + (+tr.rate).toLocaleString('id-ID') + '</span>' : '') + '</div></div>' +
    '<div class="m-trip-hd-actions"><button type="button" class="btn btn-secondary btn-sm" id="m-btn-trip-share">Bagikan</button><button type="button" class="btn btn-secondary btn-sm" id="m-btn-trip-edit">Ubah</button><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson)" data-mtrip-del="' + esc(tr.id) + '">Hapus</button></div></div>' +
    '<div class="pill-slider" id="m-trip-subnav" role="tablist" aria-label="Bagian perjalanan">' +
    subTabs.map(function (st) {
      var isActSub = MOB_STATE.tripSub === st[0];
      return '<button type="button" class="p-chip' + (isActSub ? ' active' : '') + '" data-mtripsub="' + st[0] + '" role="tab" aria-selected="' + (isActSub ? 'true' : 'false') + '"' + (isActSub ? ' aria-current="page"' : '') + '>' + st[1] + '</button>';
    }).join('') +
    '</div></div>' + body;
  var newSubNav = $('m-trip-subnav');
  if (newSubNav) {
    if (MOB_STATE._tripSubResetScroll) {
      newSubNav.scrollLeft = 0;
      MOB_STATE._tripSubScrollLeft = 0;
      MOB_STATE._tripSubResetScroll = false;
      MOB_STATE._tripSubCenterSmooth = false;
    } else {
      newSubNav.scrollLeft = prevSubLeft;
      MOB_STATE._tripSubScrollLeft = newSubNav.scrollLeft;
      var wantSmoothSub = !!MOB_STATE._tripSubCenterSmooth;
      MOB_STATE._tripSubCenterSmooth = false;
      mobEnsureActiveTripChipVisible(wantSmoothSub);
    }
    if (newSubNav.dataset.subScrollBound !== '1') {
      newSubNav.dataset.subScrollBound = '1';
      newSubNav.addEventListener('scroll', function () {
        MOB_STATE._tripSubScrollLeft = newSubNav.scrollLeft;
      }, { passive: true });
    }
  }
  initMobDragSliders(root);
  mobSyncTripEqPrev();
  if (typeof tripBindNoteAutoGrow === 'function' && $('m-it-note')) {
    tripBindNoteAutoGrow($('m-it-note'), $('m-it-note-cnt'));
  }
  if (typeof tripScheduleTruncationRefresh === 'function') {
    tripScheduleTruncationRefresh(root, function () { return MOB_STATE.tripExpandedItems; });
  }
}

function getMobDueList() {
  var hz = MOB_STATE.notifHorizon != null ? MOB_STATE.notifHorizon : (typeof remHz !== 'undefined' ? remHz : 7),
    r = reminders(hz),
    today = todayISO(),
    out = [];
  if (MOB_STATE.notifLate) r.late.forEach(function (x) { out.push(Object.assign({ kind: 'late', diff: daysBetweenISO(isoD(x.t), today) }, x)); });
  if (MOB_STATE.notifToday || MOB_STATE.notifSoon) {
    r.soon.forEach(function (x) {
      var df = daysBetweenISO(isoD(x.t), today);
      if ((df === 0 && MOB_STATE.notifToday) || (df > 0 && MOB_STATE.notifSoon)) out.push(Object.assign({ kind: df === 0 ? 'today' : 'soon', diff: df }, x));
    });
  }
  return out;
}

function mobGetDismissedNotifs() {
  var td = todayISO();
  if (!MOB_STATE.dismissedNotifs || MOB_STATE.dismissedNotifs.date !== td) {
    var saved = null;
    try {
      if (typeof localStorage !== 'undefined') saved = JSON.parse(localStorage.getItem('rk-mob-dismissed-notifs') || 'null');
    } catch (e) {}
    MOB_STATE.dismissedNotifs = saved && saved.date === td && Array.isArray(saved.keys) ? saved : { date: td, keys: [] };
  }
  return MOB_STATE.dismissedNotifs.keys;
}

function mobDismissNotifKey(key) {
  if (!key) return;
  var keys = mobGetDismissedNotifs();
  if (keys.indexOf(key) < 0) keys.push(key);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('rk-mob-dismissed-notifs', JSON.stringify(MOB_STATE.dismissedNotifs));
  } catch (e) {}
  syncMobNotifDot();
}

function getMobVisibleDueList() {
  var dis = mobGetDismissedNotifs();
  return getMobDueList().filter(function (x) { return dis.indexOf(x.key) < 0; });
}

function syncMobNotifDot() {
  var vis = getMobVisibleDueList(),
    dot = $('m-notif-dot'),
    cnt = vis.length;
  if (dot) {
    dot.style.display = cnt ? 'block' : 'none';
    if (cnt > 0 && MOB_STATE._prevNotifCnt !== cnt && typeof rkTriggerBadgePop === 'function') {
      rkTriggerBadgePop(dot);
    }
    MOB_STATE._prevNotifCnt = cnt;
  }
}

function isMobNotifOsActive() {
  if (typeof rkCanOsNotif === 'function') return rkCanOsNotif();
  var isReset = typeof rkIsNotifReset === 'function' && rkIsNotifReset();
  return !isReset && typeof Notification !== 'undefined' && 'Notification' in window && !!Notification && Notification.permission === 'granted';
}

function renderMobNotifPopover() {
  var cta = $('m-pop-os-cta'),
    pl = $('m-notif-pop-list');
  if (cta) {
    cta.innerHTML = !isMobNotifOsActive()
      ? '<button type="button" class="btn m-notif-enable-btn" id="m-pop-enable-os">🔔 Pencet, untuk aktifkan notifikasi</button>'
      : '';
  }
  if (pl) {
    var due = getMobVisibleDueList().slice(0, 6);
    pl.innerHTML = due.length
      ? '<div style="font-size:0.66rem;color:var(--text-muted);text-align:right;margin-bottom:2px">Geser kanan untuk hapus &rarr;</div>' +
        due.map(function (x) {
          var iso = isoD(x.t);
          return '<div class="m-notif-swipe-row" data-mnotif-key="' + esc(x.key) + '"><div><strong>' + esc(x.it.name) + '</strong> &middot; ' + fmtD(iso) + '</div></div>';
        }).join('')
      : '<div style="font-size:0.75rem;color:var(--text-muted)">Tidak ada tagihan jatuh tempo.</div>';
  }
  syncMobNotifDot();
}

function ensureMobOsNotifEl() {
  var bn = $('m-os-notif');
  if (bn) return bn;
  var shell = document.querySelector('#mobile-app-shell .mob-shell');
  if (!shell || typeof document === 'undefined') return null;
  var wrap = document.createElement('div');
  wrap.innerHTML = mobOsNotifHtml();
  bn = wrap.firstElementChild;
  if (!bn) return null;
  shell.insertBefore(bn, shell.firstChild);
  if (bn.offsetWidth > 0) void bn.offsetWidth;
  return bn;
}

function dismissMobOsNotif(swipeDir) {
  clearTimeout(mobNotifTimer);
  mobNotifTimer = null;
  var bn = $('m-os-notif');
  if (!bn) return;
  clearTimeout(bn._ponDismissT);
  if (!swipeDir) {
    bn.classList.remove('show', 'is-swiping', 'is-snapping', 'is-dismissing');
    bn.style.removeProperty('--pon-dx');
    bn.style.opacity = '';
    return;
  }
  var reduced = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
  if (reduced) {
    if (bn.parentNode) bn.parentNode.removeChild(bn);
    return;
  }
  var w = bn.offsetWidth || 320;
  bn.classList.remove('is-swiping', 'is-snapping');
  bn.classList.add('is-dismissing');
  bn.style.setProperty('--pon-dx', ((swipeDir > 0 ? 1 : -1) * (w + 48)) + 'px');
  bn.style.opacity = '0';
  var removed = false;
  var finishRemove = function () {
    if (removed) return;
    removed = true;
    clearTimeout(bn._ponDismissT);
    if (bn.parentNode) bn.parentNode.removeChild(bn);
  };
  bn.addEventListener('transitionend', finishRemove, { once: true });
  bn._ponDismissT = setTimeout(finishRemove, 220);
}

function triggerMobPhoneBarNotif(force) {
  if ((!MOB_STATE.notifEnabled || (typeof rkIsNotifReset === 'function' && rkIsNotifReset())) && !force) return;
  var due = getMobVisibleDueList(),
    bn = ensureMobOsNotifEl();
  if (!bn) return;
  if (!due.length) {
    if (!force) return;
    if ($('m-pon-title')) $('m-pon-title').textContent = 'Pengingat Tagihan Aktif';
    if ($('m-pon-body')) $('m-pon-body').textContent = 'Tidak ada tagihan jatuh tempo dalam ' + (MOB_STATE.notifHorizon || 7) + ' hari ke depan.';
    MOB_BANNER_DUE = null;
  } else {
    if ($('m-pon-title')) $('m-pon-title').textContent = 'Pengingat Tagihan Jatuh Tempo (' + due.length + ')';
    var lines = due.slice(0, 3).map(function (x) {
      var tm = x.diff < 0 ? 'TERLEWAT (' + Math.abs(x.diff) + ' hr)' : x.diff === 0 ? 'HARI INI' : x.diff + ' hari lagi';
      return x.it.name + ' (' + rp(x.price) + ' · ' + tm + ')';
    });
    if ($('m-pon-body')) $('m-pon-body').textContent = lines.join('\n');
    MOB_BANNER_DUE = due[0];
  }
  clearTimeout(bn._ponDismissT);
  bn.classList.remove('is-swiping', 'is-snapping', 'is-dismissing');
  bn.style.removeProperty('--pon-dx');
  bn.style.opacity = '';
  bn.classList.add('show');
  clearTimeout(mobNotifTimer);
  mobNotifTimer = setTimeout(function () {
    if ($('m-os-notif')) $('m-os-notif').classList.remove('show');
    mobNotifTimer = null;
  }, 7500);
  if (force && due.length && typeof triggerSystemNotification === 'function' && isMobNotifOsActive()) {
    var osTtl = $('m-pon-title') ? $('m-pon-title').textContent : 'Pengingat Tagihan Jatuh Tempo';
    var osBody = $('m-pon-body') ? $('m-pon-body').textContent : '';
    triggerSystemNotification(osTtl, osBody, 'bill-due-' + todayISO());
  }
}

function rkParseReleaseNotes(body) {
  var lines = String(body || '').split(/\r?\n/), out = {};
  for (var i = 0; i < lines.length; i++) {
    var ln = lines[i].trim();
    if (!ln) continue;
    var eq = ln.indexOf('=');
    if (eq <= 0) continue;
    var k = ln.slice(0, eq).trim();
    var v = ln.slice(eq + 1).trim();
    out[k] = v;
  }
  var runNum = parseInt(out.run, 10);
  if (!Number.isFinite(runNum) || runNum <= 0) return null;
  var vcNum = parseInt(out.versionCode, 10);
  return {
    run: runNum,
    sha: out.sha || '',
    versionCode: Number.isFinite(vcNum) && vcNum > 0 ? vcNum : runNum,
    builtAt: out.builtAt || '',
    sha256: out.sha256 || '',
    msg: out.msg || '',
  };
}

function rkFormatApkTime(val) {
  if (!val || val === 'dev') return '';
  try {
    var d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return String(val);
  }
}

function rkInstalledBuildMeta() {
  var b = (typeof window !== 'undefined' && window.RK_BUILD) ? window.RK_BUILD : null;
  var id = (b && b.id) ? String(b.id) : 'dev';
  var runNum = (b && b.run) ? parseInt(b.run, 10) : NaN;
  if (!Number.isFinite(runNum) || runNum <= 0) runNum = 0;
  var time = (b && b.time && b.time !== 'dev') ? String(b.time) : '';
  return { id: id, run: runNum, sha: (b && b.sha) ? String(b.sha) : '', time: time, isDev: !id || id === 'dev' || !runNum };
}

function rkSyncUpdateDots() {
  var show = MOB_UPDATE_STATE.status === 'available' && rkIsCapacitorNative();
  if ($('m-upd-dot')) $('m-upd-dot').style.display = show ? 'inline-block' : 'none';
  if ($('m-more-upd-dot')) $('m-more-upd-dot').style.display = show ? 'inline-block' : 'none';
  var moreBtn = $('m-btn-more');
  if (moreBtn) moreBtn.setAttribute('aria-label', show ? 'Lainnya, ada pembaruan aplikasi' : 'Lainnya');
}
if (typeof window !== 'undefined') {
  window.rkSyncUpdateDots = rkSyncUpdateDots;
}

function rkCapPlugin(name) {
  if (!rkIsCapacitorNative()) return null;
  var cap = typeof window !== 'undefined' ? window.Capacitor : null;
  if (!cap || !cap.Plugins || !cap.Plugins[name]) return null;
  if (typeof cap.isPluginAvailable === 'function' && !cap.isPluginAvailable(name)) return null;
  return cap.Plugins[name];
}

function rkHasInAppApkPlugins() {
  var fsP = rkCapPlugin('Filesystem');
  var apkP = rkCapPlugin('ApkInstaller');
  return !!(
    fsP && typeof fsP.downloadFile === 'function' && typeof fsP.mkdir === 'function' &&
    apkP && typeof apkP.canInstall === 'function' && typeof apkP.install === 'function' && typeof apkP.openInstallSettings === 'function'
  );
}

function rkFmtMb(bytes) {
  var mb = (Number(bytes) || 0) / 1048576;
  return mb.toFixed(1).replace('.', ',') + ' MB';
}

function rkFormatProgText() {
  var ph = MOB_UPDATE_STATE.phase;
  if (ph === 'verifying') return 'Memverifikasi integritas SHA-256...';
  if (ph === 'stalled') return 'Unduhan tersendat (tidak ada progres)';
  var b = Number(MOB_UPDATE_STATE.progressBytes) || 0;
  var tot = Number(MOB_UPDATE_STATE.progressTotal) || 0;
  if (MOB_UPDATE_STATE.indeterminate || !(tot > 0)) {
    return b > 0 ? 'Mengunduh · ' + rkFmtMb(b) : 'Menghubungkan & mengunduh...';
  }
  var pct = Math.max(0, Math.min(100, Math.round((b / tot) * 100)));
  return pct + '% · ' + rkFmtMb(b) + ' / ' + rkFmtMb(tot);
}

function rkUpdateProgressDom(force) {
  var now = Date.now();
  if (!force && now - _rkUpdLastPaintAt < 100) return;
  _rkUpdLastPaintAt = now;
  var track = $('m-upd-prog-track'), fill = $('m-upd-prog-fill'), txt = $('m-upd-prog-text');
  if (!track || !fill || !txt) return;
  var b = Number(MOB_UPDATE_STATE.progressBytes) || 0;
  var tot = Number(MOB_UPDATE_STATE.progressTotal) || 0;
  if (MOB_UPDATE_STATE.indeterminate || !(tot > 0)) {
    track.classList.add('is-indeterminate');
    track.removeAttribute('aria-valuenow');
    fill.style.removeProperty('--p');
  } else {
    var pct = Math.max(0, Math.min(100, Math.round((b / tot) * 100)));
    MOB_UPDATE_STATE.progressPct = pct;
    track.classList.remove('is-indeterminate');
    track.setAttribute('aria-valuenow', String(pct));
    fill.style.setProperty('--p', (pct / 100).toFixed(4));
  }
  txt.textContent = rkFormatProgText();
}

function rkBase64ToBytes(b64) {
  var clean = String(b64 || '').replace(/\s+/g, '');
  if (!clean) return new Uint8Array(0);
  var outChunks = [], totalLen = 0, CHUNK = 65536; // kelipatan 4 karakter base64
  for (var i = 0; i < clean.length; i += CHUNK) {
    var bin = atob(clean.slice(i, i + CHUNK));
    var buf = new Uint8Array(bin.length);
    for (var j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
    outChunks.push(buf);
    totalLen += buf.length;
  }
  var merged = new Uint8Array(totalLen), off = 0;
  for (var k = 0; k < outChunks.length; k++) {
    merged.set(outChunks[k], off);
    off += outChunks[k].length;
  }
  return merged;
}

function rkVerifyApkSha256(fsPlugin, relPath, expectedHex, knownBytes) {
  var exp = String(expectedHex || '').trim().toLowerCase();
  if (!exp) {
    return Promise.resolve({ ok: true, verified: false, note: 'Integritas berkas tidak diverifikasi (SHA-256 tidak tersedia).' });
  }
  var cObj = typeof crypto !== 'undefined' ? crypto : (typeof window !== 'undefined' ? window.crypto : null);
  if (!cObj || !cObj.subtle || typeof cObj.subtle.digest !== 'function') {
    return Promise.resolve({ ok: true, verified: false, note: 'Integritas berkas tidak diverifikasi (WebCrypto tidak tersedia).' });
  }
  if (Number(knownBytes) > RK_UPDATE_HASH_MAX_BYTES) {
    return Promise.resolve({ ok: true, verified: false, note: 'Integritas berkas tidak diverifikasi (ukuran melebihi batas verifikasi).' });
  }
  if (!fsPlugin || typeof fsPlugin.readFile !== 'function') {
    return Promise.resolve({ ok: true, verified: false, note: 'Integritas berkas tidak diverifikasi.' });
  }
  return Promise.resolve(fsPlugin.readFile({ path: relPath, directory: 'CACHE' })).then(function (res) {
    var bytes = rkBase64ToBytes(res && res.data);
    return Promise.resolve(cObj.subtle.digest('SHA-256', bytes)).then(function (ab) {
      var u8 = new Uint8Array(ab), hex = '';
      for (var i = 0; i < u8.length; i++) hex += (u8[i] < 16 ? '0' : '') + u8[i].toString(16);
      if (hex !== exp) {
        if (typeof fsPlugin.deleteFile === 'function') {
          Promise.resolve(fsPlugin.deleteFile({ path: relPath, directory: 'CACHE' })).catch(function () {});
        }
        return { ok: false, mismatch: true };
      }
      return { ok: true, verified: true, note: '' };
    });
  }).catch(function () {
    return { ok: true, verified: false, note: 'Integritas berkas tidak diverifikasi.' };
  });
}

function rkCleanupApkCache(fsPlugin) {
  if (!fsPlugin) return Promise.resolve();
  var cleanOld = typeof fsPlugin.readdir === 'function' && typeof fsPlugin.deleteFile === 'function'
    ? Promise.resolve(fsPlugin.readdir({ path: RK_UPDATE_DIR, directory: 'CACHE' })).then(function (res) {
        var files = res && Array.isArray(res.files) ? res.files : [];
        return Promise.all(files.map(function (entry) {
          var nm = entry && typeof entry === 'object' ? (entry.name || '') : String(entry || '');
          if (!nm) return Promise.resolve();
          return Promise.resolve(fsPlugin.deleteFile({ path: RK_UPDATE_DIR + '/' + nm, directory: 'CACHE' })).catch(function () {});
        }));
      }).catch(function () {})
    : Promise.resolve();
  return cleanOld.then(function () {
    return Promise.resolve(fsPlugin.mkdir({ path: RK_UPDATE_DIR, directory: 'CACHE', recursive: true })).catch(function () {});
  });
}

function rkCleanupApkCacheOnStart() {
  if (!rkIsCapacitorNative()) return Promise.resolve(false);
  var isBusyOrReady = function () {
    var ph = MOB_UPDATE_STATE.phase;
    return ph === 'downloading' || ph === 'verifying' || ph === 'installing' ||
      ph === 'ready' || ph === 'need-permission' || !!MOB_UPDATE_STATE.downloadedPath;
  };
  if (isBusyOrReady()) return Promise.resolve(false);
  var fsP = rkCapPlugin('Filesystem');
  if (!fsP || typeof fsP.readdir !== 'function' || typeof fsP.deleteFile !== 'function') {
    return Promise.resolve(false);
  }
  try {
    return Promise.resolve(fsP.readdir({ path: RK_UPDATE_DIR, directory: 'CACHE' })).then(function (res) {
      if (isBusyOrReady()) return false;
      var files = res && Array.isArray(res.files) ? res.files : [];
      return Promise.all(files.map(function (entry) {
        var nm = entry && typeof entry === 'object' ? (entry.name || '') : String(entry || '');
        if (!nm || !/\.apk$/i.test(nm)) return Promise.resolve();
        return Promise.resolve(fsP.deleteFile({ path: RK_UPDATE_DIR + '/' + nm, directory: 'CACHE' })).catch(function () {});
      })).then(function () {
        return true;
      });
    }).catch(function () {
      return false;
    });
  } catch (e) {
    return Promise.resolve(false);
  }
}

function rkBindUpdAppStateResume() {
  if (typeof window !== 'undefined' && !window._rkUpdOnlineBound && typeof window.addEventListener === 'function') {
    window._rkUpdOnlineBound = true;
    window.addEventListener('online', function () {
      if (typeof rkAutoCheckApkUpdate === 'function') rkAutoCheckApkUpdate(false, { fromResume: true });
    });
  }
  if (typeof window !== 'undefined' && window._rkUpdAppStateBound) return;
  var appP = rkCapPlugin('App');
  if (!appP || typeof appP.addListener !== 'function') return;
  if (typeof window !== 'undefined') window._rkUpdAppStateBound = true;
  Promise.resolve(appP.addListener('appStateChange', function (state) {
    if (!(state && state.isActive)) return;
    if (MOB_UPDATE_STATE.phase === 'need-permission' && MOB_UPDATE_STATE.downloadedPath) {
      var apkP = rkCapPlugin('ApkInstaller');
      if (apkP && typeof apkP.canInstall === 'function') {
        Promise.resolve(apkP.canInstall()).then(function (res) {
          if (res && res.allowed) {
            MOB_UPDATE_STATE.phase = 'ready';
            MOB_UPDATE_STATE.message = 'Izin pemasangan aktif. Ketuk Pasang untuk membuka pemasang Android.';
            renderMobUpdateCard();
          }
        }).catch(function () { /* Ignore plugin check errors during resume. */ });
      }
      return;
    }
    if (typeof rkAutoCheckApkUpdate === 'function') rkAutoCheckApkUpdate(false, { fromResume: true });
  })).catch(function () { /* Ignore unavailable appStateChange listener. */ });
}

function renderMobUpdateCard() {
  var card = $('m-card-settings-update');
  if (!card) return;
  var isNat = rkIsCapacitorNative();
  var meta = rkInstalledBuildMeta();
  var verText = meta.isDev
    ? 'Build lokal (tidak ada nomor versi)'
    : meta.id + (meta.time ? ' (' + rkFormatApkTime(meta.time) + ')' : '');
  var lastText = MOB_UPDATE_STATE.checkedAt > 0
    ? rkFormatApkTime(new Date(MOB_UPDATE_STATE.checkedAt).toISOString())
    : '';

  if (!isNat) {
    card.innerHTML =
      '<div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Pembaruan Aplikasi</h2><div style="font-size:0.71rem;color:var(--text-muted)">Rilis APK Android via GitHub Releases</div></div></div>' +
      '<div class="m-upd-meta"><div>Versi terpasang: <strong class="mono">' + esc(verText) + '</strong></div></div>' +
      '<div class="m-upd-status" style="margin-top:8px">Pembaruan hanya tersedia di aplikasi Android</div>';
    rkSyncUpdateDots();
    return;
  }

  var st = MOB_UPDATE_STATE.status;
  var ph = MOB_UPDATE_STATE.phase || 'idle';
  var info = MOB_UPDATE_STATE.info;
  var busy = !!(MOB_UPDATE_STATE.checking || ph === 'downloading' || ph === 'verifying' || ph === 'installing');
  var statusHtml = '';
  if (MOB_UPDATE_STATE.checking) {
    statusHtml = '<div class="m-upd-status">Memeriksa pembaruan terbaru...</div>';
  } else if (ph === 'downloading') {
    statusHtml = '<div class="m-upd-status is-avail">Mengunduh berkas APK di dalam aplikasi...</div>';
  } else if (ph === 'verifying') {
    statusHtml = '<div class="m-upd-status is-avail">Memverifikasi integritas berkas APK...</div>';
  } else if (ph === 'installing') {
    statusHtml = '<div class="m-upd-status is-avail">Membuka pemasang sistem Android...</div>';
  } else if (ph === 'stalled' || ph === 'error' || ph === 'need-permission') {
    statusHtml = '<div class="m-upd-status is-err">' + esc(MOB_UPDATE_STATE.message || 'Terjadi gangguan pembaruan.') + '</div>';
  } else if (ph === 'ready') {
    statusHtml = '<div class="m-upd-status is-avail">' + esc(MOB_UPDATE_STATE.message || 'Pemasang Android dibuka. Ketuk Pasang.') + '</div>';
  } else if (st === 'latest') {
    statusHtml = '<div class="m-upd-status">Sudah versi terbaru.</div>';
  } else if (st === 'available' && info) {
    var dtPart = info.builtAt ? rkFormatApkTime(info.builtAt) : '';
    var detailParts = ['build ' + info.run + (info.sha ? ' (' + info.sha + ')' : '')];
    if (dtPart) detailParts.push(dtPart);
    if (info.msg) detailParts.push(info.msg);
    statusHtml = '<div class="m-upd-status is-avail">Pembaruan tersedia: ' + esc(detailParts.join(' · ')) + '</div>';
  } else if (st === 'error' && MOB_UPDATE_STATE.message) {
    statusHtml = '<div class="m-upd-status is-err">' + esc(MOB_UPDATE_STATE.message) + '</div>';
  }

  var showProg = ph === 'downloading' || ph === 'verifying' || ph === 'stalled';
  var isIndet = ph === 'downloading' && (MOB_UPDATE_STATE.indeterminate || !(MOB_UPDATE_STATE.progressTotal > 0));
  var pctVal = Math.max(0, Math.min(100, Number(MOB_UPDATE_STATE.progressPct) || 0));
  var progHtml = showProg
    ? '<div class="m-upd-prog-wrap" id="m-upd-prog-wrap">' +
      '<div class="m-upd-prog-track' + (isIndet ? ' is-indeterminate' : '') + '" id="m-upd-prog-track" role="progressbar" aria-valuemin="0" aria-valuemax="100"' +
      (isIndet ? '' : ' aria-valuenow="' + pctVal + '"') + '>' +
      '<div class="m-upd-prog-fill" id="m-upd-prog-fill" style="--p:' + (isIndet ? 0 : (pctVal / 100).toFixed(4)) + '"></div></div>' +
      '<div class="m-upd-prog-text" id="m-upd-prog-text">' + esc(rkFormatProgText()) + '</div>' +
      '</div>'
    : '';

  var stepsHtml = MOB_UPDATE_STATE.showSteps
    ? '<ol class="m-upd-steps">' +
      '<li>Ketuk berkas APK yang terunduh di notifikasi atau folder Unduhan.</li>' +
      '<li>Izinkan "pasang dari sumber ini" satu kali bila diminta Android.</li>' +
      '<li>Ketuk Pasang untuk memperbarui aplikasi.</li>' +
      '</ol>'
    : '';

  var hasValidUrl = !!(info && info.url && String(info.url).indexOf(RK_UPDATE_DL_PREFIX) === 0);
  var canInstallIdle = st === 'available' && ph === 'idle' && info && info.url;
  var btnsHtml = '<button type="button" class="btn btn-primary btn-sm m-upd-btn" id="m-btn-check-update"' + (busy ? ' disabled' : '') + '>' +
    (MOB_UPDATE_STATE.checking ? 'Memeriksa...' : 'Cek pembaruan') + '</button>';

  if (ph === 'need-permission') {
    btnsHtml += '<button type="button" class="btn btn-primary btn-sm m-upd-btn" id="m-btn-perm-update">Buka pengaturan izin</button>';
    btnsHtml += '<button type="button" class="btn btn-emerald btn-sm m-upd-btn" id="m-btn-retry-install-update">Pasang</button>';
    if (hasValidUrl) {
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-open-browser-update">Buka lewat browser</button>';
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-copy-update-url">Salin tautan</button>';
    }
  } else if (ph === 'ready') {
    if (MOB_UPDATE_STATE.downloadedPath) {
      btnsHtml += '<button type="button" class="btn btn-emerald btn-sm m-upd-btn" id="m-btn-retry-install-update">Pasang</button>';
    }
    if (hasValidUrl) {
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-copy-update-url">Salin tautan</button>';
    }
  } else if (ph === 'error' && MOB_UPDATE_STATE.downloadedPath) {
    btnsHtml += '<button type="button" class="btn btn-emerald btn-sm m-upd-btn" id="m-btn-retry-install-update">Coba pasang lagi</button>';
    if (info && info.url) {
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-install-update" data-force-dl="1">Unduh ulang</button>';
      if (hasValidUrl) {
        btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-open-browser-update">Buka lewat browser</button>';
        btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-copy-update-url">Salin tautan</button>';
      }
    }
  } else if ((ph === 'stalled' || ph === 'error') && info && info.url) {
    btnsHtml += '<button type="button" class="btn btn-emerald btn-sm m-upd-btn" id="m-btn-install-update">Coba unduh lagi</button>';
    if (hasValidUrl) {
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-open-browser-update">Buka lewat browser</button>';
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-copy-update-url">Salin tautan</button>';
    }
  } else if (canInstallIdle) {
    btnsHtml += '<button type="button" class="btn btn-emerald btn-sm m-upd-btn" id="m-btn-install-update">Unduh &amp; pasang</button>';
    if (hasValidUrl) {
      btnsHtml += '<button type="button" class="btn btn-secondary btn-sm m-upd-btn" id="m-btn-copy-update-url">Salin tautan</button>';
    }
  }

  var lockNoteHtml = _rkForceUpdateLocked
    ? '<div class="m-fupd-lock-banner" role="alert">Pembaruan wajib aktif. Selesaikan unduh dan pasang versi terbaru untuk kembali memakai aplikasi.</div>'
    : '';
  card.innerHTML =
    '<div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Pembaruan Aplikasi</h2><div style="font-size:0.71rem;color:var(--text-muted)">Rilis APK Android via GitHub Releases</div></div>' +
    (st === 'available' ? '<span class="badge b-am">' + (_rkForceUpdateLocked ? 'Wajib' : 'Tersedia') + '</span>' : (st === 'latest' ? '<span class="badge b-em">Terbaru</span>' : '')) + '</div>' +
    '<div class="stack" style="gap:8px">' +
    lockNoteHtml +
    '<div class="m-upd-meta">' +
    '<div>Versi terpasang: <strong class="mono">' + esc(verText) + '</strong></div>' +
    (lastText ? '<div>Terakhir dicek: <strong>' + esc(lastText) + '</strong></div>' : '') +
    '</div>' +
    statusHtml +
    progHtml +
    '<div class="m-upd-actions">' + btnsHtml + '</div>' +
    stepsHtml +
    '</div>';
  rkSyncUpdateDots();
}

function rkResetApkDownloadState() {
  MOB_UPDATE_STATE.phase = 'idle';
  MOB_UPDATE_STATE.downloadedPath = '';
  MOB_UPDATE_STATE.downloadedRun = 0;
  MOB_UPDATE_STATE.unverifiedNote = '';
  MOB_UPDATE_STATE.showSteps = false;
  MOB_UPDATE_STATE.progressBytes = 0;
  MOB_UPDATE_STATE.progressTotal = 0;
  MOB_UPDATE_STATE.progressPct = 0;
  MOB_UPDATE_STATE.indeterminate = false;
}

function rkGetApkUpdateWorkerUrl() {
  var base = (typeof window !== 'undefined' && typeof window.RK_RECEIPT_API_URL === 'string')
    ? window.RK_RECEIPT_API_URL.trim()
    : '';
  if (/\/api\/scan-receipt\/?$/.test(base)) {
    return base.replace(/\/api\/scan-receipt\/?$/, '/api/apk-latest');
  }
  return RK_UPDATE_WORKER_FALLBACK;
}

function rkParseApkReleasePayload(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'invalid_payload' };
  var src = (raw.ok === true && raw.data && typeof raw.data === 'object') ? raw.data : raw;
  if (src && typeof src.body === 'string' && Array.isArray(src.assets)) {
    var parsedLegacy = rkParseReleaseNotes(src.body);
    var apkAsset = src.assets.filter(function (a) { return a && /\.apk$/i.test(String(a.name || '')); })[0] || null;
    if (!parsedLegacy || !apkAsset || !apkAsset.browser_download_url) return { error: 'invalid_payload' };
    var legacyUrl = String(apkAsset.browser_download_url);
    if (legacyUrl.indexOf(RK_UPDATE_DL_PREFIX) !== 0) return { error: 'invalid_url' };
    return { info: Object.assign({ url: legacyUrl, assetName: String(apkAsset.name) }, parsedLegacy) };
  }
  var runNum = Number(src.run);
  var assetName = String(src.assetName || '').trim();
  var dlUrl = String(src.url || '').trim();
  if (!Number.isInteger(runNum) || runNum <= 0 || !/\.apk$/i.test(assetName) || !dlUrl) {
    return { error: 'invalid_payload' };
  }
  if (dlUrl.indexOf(RK_UPDATE_DL_PREFIX) !== 0) return { error: 'invalid_url' };
  return {
    info: {
      run: runNum,
      sha: String(src.sha || '').trim(),
      versionCode: Number(src.versionCode) > 0 ? Number(src.versionCode) : runNum,
      builtAt: String(src.builtAt || '').trim(),
      sha256: String(src.sha256 || '').trim(),
      msg: String(src.msg || '').trim(),
      assetName: assetName,
      url: dlUrl,
    },
  };
}

function rkFetchApkMetaNative() {
  var apkP = rkCapPlugin('ApkInstaller');
  if (!apkP || typeof apkP.fetchReleaseMeta !== 'function') return Promise.reject(new Error('native_unavailable'));
  return Promise.resolve(apkP.fetchReleaseMeta({ url: RK_UPDATE_META_URL })).then(function (res) {
    var status = res && Number(res.status);
    if (!res || status !== 200 || !res.body) {
      var ne = new Error('http-' + (status || 'native'));
      if (status) ne.rkCode = status;
      throw ne;
    }
    return JSON.parse(String(res.body));
  });
}

function rkFetchApkMetaWorker() {
  if (typeof fetch !== 'function') return Promise.reject(new Error('no_fetch'));
  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) { /* Abort settled. */ } }, RK_UPDATE_TIMEOUT_MS) : null;
  var fetchOpts = { method: 'GET', cache: 'no-store' };
  if (ctrl && ctrl.signal) fetchOpts.signal = ctrl.signal;
  return Promise.resolve(fetch(rkGetApkUpdateWorkerUrl(), fetchOpts)).then(function (resp) {
    if (tid) clearTimeout(tid);
    if (!resp) throw new Error('network');
    if (resp.status === 404) {
      var nf = new Error('not-found');
      nf.rkCode = 404;
      throw nf;
    }
    if (!resp.ok) {
      var he = new Error('http-' + resp.status);
      he.rkCode = resp.status;
      throw he;
    }
    return resp.json();
  }, function (err) {
    if (tid) clearTimeout(tid);
    throw err;
  });
}

function rkFormatApkUpdateError(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Perangkat sedang offline. Periksa koneksi internet.';
  }
  if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
    return 'Waktu koneksi habis (timeout). Periksa internet lalu coba lagi.';
  }
  if (err && err.rkCode === 404) {
    return 'Data rilis belum tersedia (404). Tunggu build selesai lalu coba lagi.';
  }
  if (err && err.rkCode) {
    return 'Gangguan server pembaruan (kode ' + err.rkCode + '). Coba lagi nanti.';
  }
  return 'Gagal memeriksa pembaruan: gangguan jaringan atau respons tidak terbaca.';
}

function rkRecordUpdateCheckSuccess() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RK_UPDATE_CHECK_LS, String(Date.now()));
  } catch (_) { /* Ignore restricted storage in private mode. */ }
}

function rkApplyApkUpdateResult(raw, silent, fromColdStart, fromResume) {
  MOB_UPDATE_STATE.checking = false;
  var activePh = MOB_UPDATE_STATE.phase;
  if (activePh === 'downloading' || activePh === 'verifying' || activePh === 'installing') return null;
  var parsedRes = rkParseApkReleasePayload(raw);
  if (!parsedRes.info) {
    rkResetApkDownloadState();
    MOB_UPDATE_STATE.status = 'error';
    MOB_UPDATE_STATE.info = null;
    MOB_UPDATE_STATE.message = parsedRes.error === 'invalid_url'
      ? 'Sumber tautan unduhan tidak valid / ditolak.'
      : 'Data pembaruan tidak dapat dibaca atau tidak lengkap.';
    renderMobUpdateCard();
    return null;
  }
  MOB_UPDATE_STATE.checkedAt = Date.now();
  rkRecordUpdateCheckSuccess();
  var info = parsedRes.info;
  var meta = rkInstalledBuildMeta();
  var hasUpdate = !meta.run || info.run > meta.run;
  MOB_UPDATE_STATE.info = info;
  if (!hasUpdate) {
    MOB_UPDATE_STATE.status = 'latest';
    rkResetApkDownloadState();
    MOB_UPDATE_STATE.message = '';
    renderMobUpdateCard();
    return info;
  }
  var keepDownloaded = !!(MOB_UPDATE_STATE.downloadedPath && MOB_UPDATE_STATE.downloadedRun === info.run);
  MOB_UPDATE_STATE.status = 'available';
  if (!keepDownloaded) {
    rkResetApkDownloadState();
    MOB_UPDATE_STATE.message = '';
  }
  renderMobUpdateCard();
  if ((fromColdStart || fromResume) && !meta.isDev && info.run > meta.run && !_rkForceUpdateActive && !_rkForceUpdateLocked) {
    rkShowForceUpdatePopup(info);
  } else if (silent && !keepDownloaded && typeof showMobToast === 'function') {
    showMobToast('Pembaruan APK tersedia: build ' + info.run);
  }
  return info;
}

function rkCheckApkUpdate(opts) {
  var silent = !!(opts && opts.silent);
  var fromColdStart = !!(opts && opts.fromColdStart);
  var fromResume = !!(opts && opts.fromResume);
  var curPhase = MOB_UPDATE_STATE.phase;
  if (!rkIsCapacitorNative() || MOB_UPDATE_STATE.checking ||
      curPhase === 'downloading' || curPhase === 'verifying' || curPhase === 'installing') {
    return Promise.resolve(null);
  }
  MOB_UPDATE_STATE.checking = true;
  if (!silent) renderMobUpdateCard();

  return rkFetchApkMetaNative().catch(function () {
    return rkFetchApkMetaWorker();
  }).then(function (raw) {
    return rkApplyApkUpdateResult(raw, silent, fromColdStart, fromResume);
  }).catch(function (err) {
    MOB_UPDATE_STATE.checking = false;
    var errPh = MOB_UPDATE_STATE.phase;
    if (errPh === 'downloading' || errPh === 'verifying' || errPh === 'installing') return null;
    if (!silent) {
      if (!MOB_UPDATE_STATE.downloadedPath) rkResetApkDownloadState();
      MOB_UPDATE_STATE.status = 'error';
      MOB_UPDATE_STATE.info = null;
      MOB_UPDATE_STATE.message = rkFormatApkUpdateError(err);
      renderMobUpdateCard();
    } else {
      rkSyncUpdateDots();
    }
    return null;
  });
}

function rkAutoCheckApkUpdate(forceBypassIdle, extraOpts) {
  if (!rkIsCapacitorNative()) return Promise.resolve(null);
  if (!forceBypassIdle && typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(null);
  var last = 0;
  try {
    if (typeof localStorage !== 'undefined') last = parseInt(localStorage.getItem(RK_UPDATE_CHECK_LS) || '0', 10) || 0;
  } catch (_) { last = 0; }
  if (last > 0 && (Date.now() - last) < RK_UPDATE_INTERVAL_MS) return Promise.resolve(null);
  return rkCheckApkUpdate({ silent: true, fromResume: !!(extraOpts && extraOpts.fromResume) });
}

function rkShowForceUpdatePopup(info) {
  var bd = $('m-force-upd-backdrop');
  if (!bd || !info) return false;
  var meta = rkInstalledBuildMeta();
  var metaBox = $('m-fupd-meta');
  if (metaBox) {
    var curTxt = 'build ' + (meta.run || '-') + (meta.sha ? ' (' + meta.sha + ')' : '');
    var newTxt = 'build ' + info.run + (info.sha ? ' (' + info.sha + ')' : '');
    var dtTxt = info.builtAt ? rkFormatApkTime(info.builtAt) : '';
    metaBox.innerHTML =
      '<div class="m-fupd-row"><span>Terpasang</span><strong class="mono">' + esc(curTxt) + '</strong></div>' +
      '<div class="m-fupd-row"><span>Terbaru</span><strong class="mono m-fupd-new">' + esc(newTxt) + '</strong></div>' +
      (dtTxt ? '<div class="m-fupd-row"><span>Dirilis</span><span>' + esc(dtTxt) + '</span></div>' : '') +
      (info.msg ? '<div class="m-fupd-note">' + esc(info.msg) + '</div>' : '');
  }
  mobCloseAllCalPopovers();
  mobCloseCalSheet(false);
  if (typeof dismissMobOsNotif === 'function') dismissMobOsNotif(0);
  _rkForceUpdateActive = true;
  bd.setAttribute('aria-hidden', 'false');
  bd.classList.add('open');
  if (document.body) document.body.setAttribute('data-force-update-popup', '1');
  return true;
}

function rkForceCloseApk() {
  var appPlugin = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (appPlugin && typeof appPlugin.exitApp === 'function') {
    appPlugin.exitApp();
    return true;
  }
  return false;
}

function rkEnterForceUpdateLock() {
  var bd = $('m-force-upd-backdrop');
  if (bd) {
    bd.classList.remove('open');
    bd.setAttribute('aria-hidden', 'true');
  }
  _rkForceUpdateActive = false;
  _rkForceUpdateLocked = true;
  if (document.body) {
    document.body.removeAttribute('data-force-update-popup');
    document.body.setAttribute('data-force-update-lock', '1');
  }
  mobCloseAllCalPopovers();
  mobCloseCalSheet(false);
  if (typeof dismissMobOsNotif === 'function') dismissMobOsNotif(0);
  document.querySelectorAll('#mobile-app-shell .modal-backdrop.open').forEach(function (el) {
    if (el.id) mobCloseSheet(el.id);
  });
  switchMobileTab('settings');
  renderMobUpdateCard();
  var mm = $('m-main');
  if (mm) mm.scrollTop = 0;
  var card = $('m-card-settings-update');
  if (card && typeof card.scrollIntoView === 'function') {
    try { card.scrollIntoView({ block: 'start', behavior: 'auto' }); } catch (e) {}
  }
  if (typeof rkInstallApkInApp === 'function' && MOB_UPDATE_STATE.info && MOB_UPDATE_STATE.info.url) {
    rkInstallApkInApp();
  }
  return true;
}

function rkCheckForceUpdateOnColdStart() {
  if (!rkIsCapacitorNative()) return Promise.resolve(null);
  if (_rkColdStartUpdateChecked) return Promise.resolve(null);
  _rkColdStartUpdateChecked = true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(null);
  var meta = rkInstalledBuildMeta();
  if (meta.isDev) return Promise.resolve(null);
  return rkCheckApkUpdate({ silent: true, fromColdStart: true });
}

function rkResetForceUpdateForTest() {
  _rkColdStartUpdateChecked = false;
  _rkForceUpdateActive = false;
  _rkForceUpdateLocked = false;
  var bd = $('m-force-upd-backdrop');
  if (bd) {
    bd.classList.remove('open');
    bd.setAttribute('aria-hidden', 'true');
  }
  if (document.body) {
    document.body.removeAttribute('data-force-update-popup');
    document.body.removeAttribute('data-force-update-lock');
  }
  rkResetApkDownloadState();
  MOB_UPDATE_STATE.checking = false;
  MOB_UPDATE_STATE.status = 'idle';
  MOB_UPDATE_STATE.message = '';
  renderMobUpdateCard();
}

if (typeof window !== 'undefined') {
  window.rkCheckForceUpdateOnColdStart = rkCheckForceUpdateOnColdStart;
  window.rkShowForceUpdatePopup = rkShowForceUpdatePopup;
  window.rkEnterForceUpdateLock = rkEnterForceUpdateLock;
  window.rkForceCloseApk = rkForceCloseApk;
  window._rkForceUpdateReset = rkResetForceUpdateForTest;
}

function rkOpenApkDownload() {
  var info = MOB_UPDATE_STATE.info;
  var url = info && info.url ? String(info.url) : '';
  if (!url || url.indexOf(RK_UPDATE_DL_PREFIX) !== 0) {
    MOB_UPDATE_STATE.status = 'error';
    MOB_UPDATE_STATE.phase = 'error';
    MOB_UPDATE_STATE.message = 'Sumber tautan unduhan tidak valid / ditolak.';
    renderMobUpdateCard();
    return false;
  }
  MOB_UPDATE_STATE.showSteps = true;
  renderMobUpdateCard();
  mobOpenExternalUrl(url);
  return true;
}

function rkCopyApkUpdateUrl() {
  var info = MOB_UPDATE_STATE.info;
  var url = info && info.url ? String(info.url) : '';
  if (!url || url.indexOf(RK_UPDATE_DL_PREFIX) !== 0) {
    MOB_UPDATE_STATE.status = 'error';
    MOB_UPDATE_STATE.phase = 'error';
    MOB_UPDATE_STATE.message = 'Sumber tautan unduhan tidak valid / ditolak.';
    renderMobUpdateCard();
    return Promise.resolve(false);
  }
  if (typeof copyText === 'function') {
    return Promise.resolve(copyText(url)).then(function () {
      if (typeof showMobToast === 'function') showMobToast('Tautan disalin. Tempel di Chrome/Brave.');
      return true;
    }).catch(function () {
      if (typeof showMobToast === 'function') showMobToast('Gagal menyalin tautan. Coba lagi atau buka langsung lewat browser.');
      return false;
    });
  }
  return Promise.resolve(false);
}

function rkLaunchApkInstall() {
  if (MOB_UPDATE_STATE.phase === 'installing' || !MOB_UPDATE_STATE.downloadedPath) return Promise.resolve(false);
  var apkP = rkCapPlugin('ApkInstaller');
  if (!apkP || typeof apkP.canInstall !== 'function' || typeof apkP.install !== 'function') {
    return Promise.resolve(rkOpenApkDownload());
  }
  return Promise.resolve(apkP.canInstall()).then(function (res) {
    if (!(res && res.allowed)) {
      MOB_UPDATE_STATE.phase = 'need-permission';
      MOB_UPDATE_STATE.message = 'Perlu izin "Pasang aplikasi tidak dikenal" untuk RenKeu. Buka pengaturan izin, aktifkan, lalu kembali dan ketuk Pasang.';
      rkBindUpdAppStateResume();
      renderMobUpdateCard();
      return false;
    }
    MOB_UPDATE_STATE.phase = 'installing';
    renderMobUpdateCard();
    return Promise.resolve(apkP.install({ path: MOB_UPDATE_STATE.downloadedPath })).then(function () {
      MOB_UPDATE_STATE.phase = 'ready';
      MOB_UPDATE_STATE.message = 'Pemasang Android dibuka. Ketuk Pasang.' + (MOB_UPDATE_STATE.unverifiedNote ? ' ' + MOB_UPDATE_STATE.unverifiedNote : '');
      renderMobUpdateCard();
      return true;
    });
  }).catch(function (err) {
    var errMsg = (err && err.message) ? String(err.message) : '';
    var isMissing = /berkas\s+apk\s+tidak\s+ditemukan|tidak\s+ditemukan|not\s+found|enoent/i.test(errMsg);
    if (isMissing) {
      MOB_UPDATE_STATE.downloadedPath = '';
      MOB_UPDATE_STATE.downloadedRun = 0;
    }
    MOB_UPDATE_STATE.phase = 'error';
    MOB_UPDATE_STATE.message = isMissing
      ? 'Berkas APK tidak ditemukan di cache. Ketuk Coba unduh lagi, buka lewat browser, atau salin tautan.'
      : ('Gagal membuka pemasang Android' + (errMsg ? ' (' + errMsg + ')' : '') + '. Coba pasang lagi, unduh ulang, buka lewat browser, atau salin tautan.');
    renderMobUpdateCard();
    return false;
  });
}

function rkInstallApkInApp(opts) {
  var force = !!(opts && opts.force);
  var ph = MOB_UPDATE_STATE.phase;
  if (ph === 'downloading' || ph === 'verifying' || ph === 'installing') return Promise.resolve(false);
  var info = MOB_UPDATE_STATE.info;
  var url = info && info.url ? String(info.url) : '';
  if (!url || url.indexOf(RK_UPDATE_DL_PREFIX) !== 0) {
    MOB_UPDATE_STATE.status = 'error';
    MOB_UPDATE_STATE.phase = 'error';
    MOB_UPDATE_STATE.message = 'Sumber tautan unduhan tidak valid / ditolak.';
    renderMobUpdateCard();
    return Promise.resolve(false);
  }
  if (!rkHasInAppApkPlugins()) {
    return Promise.resolve(rkOpenApkDownload());
  }
  if (!force && MOB_UPDATE_STATE.downloadedPath && MOB_UPDATE_STATE.downloadedRun === info.run &&
      (ph === 'need-permission' || ph === 'ready' || ph === 'error')) {
    return rkLaunchApkInstall();
  }

  var fsP = rkCapPlugin('Filesystem');
  var runNum = parseInt(info.run, 10) || Date.now();
  var seq = ++_rkUpdRunSeq;
  var useSeqSuffix = Object.keys(_rkUpdInFlightPaths).length > 0 || ph === 'stalled';
  var relPath = useSeqSuffix
    ? (RK_UPDATE_DIR + '/renkeu-' + runNum + '-' + seq + '.apk')
    : (RK_UPDATE_DIR + '/renkeu-' + runNum + '.apk');
  _rkUpdInFlightPaths[relPath] = (_rkUpdInFlightPaths[relPath] || 0) + 1;
  var pathReleased = false;
  var releaseInFlightPath = function () {
    if (pathReleased) return;
    pathReleased = true;
    if (_rkUpdInFlightPaths[relPath] > 1) _rkUpdInFlightPaths[relPath] -= 1;
    else delete _rkUpdInFlightPaths[relPath];
  };
  var progHandle = null;
  var stallMs = (typeof window !== 'undefined' && typeof window.RK_UPDATE_STALL_MS === 'number' && window.RK_UPDATE_STALL_MS > 0)
    ? window.RK_UPDATE_STALL_MS
    : RK_UPDATE_STALL_MS;

  var clearWatchdog = function () {
    clearTimeout(_rkUpdStallTimer);
    _rkUpdStallTimer = null;
  };
  var removeProgListener = function () {
    if (!progHandle) return;
    var h = progHandle;
    progHandle = null;
    try { if (typeof h.remove === 'function') h.remove(); } catch (e) {}
  };
  var armWatchdog = function () {
    clearWatchdog();
    _rkUpdStallTimer = setTimeout(function () {
      if (seq !== _rkUpdRunSeq || MOB_UPDATE_STATE.phase !== 'downloading') return;
      _rkUpdRunSeq += 1;
      removeProgListener();
      MOB_UPDATE_STATE.phase = 'stalled';
      MOB_UPDATE_STATE.message = 'Unduhan tersendat (tidak ada progres). Gunakan "Buka lewat browser" atau "Salin tautan", lalu tempel di Brave/Chrome.';
      renderMobUpdateCard();
    }, stallMs);
  };

  _rkUpdLastPaintAt = 0;
  MOB_UPDATE_STATE.phase = 'downloading';
  MOB_UPDATE_STATE.progressBytes = 0;
  MOB_UPDATE_STATE.progressTotal = 0;
  MOB_UPDATE_STATE.progressPct = 0;
  MOB_UPDATE_STATE.indeterminate = true;
  MOB_UPDATE_STATE.message = '';
  MOB_UPDATE_STATE.unverifiedNote = '';
  MOB_UPDATE_STATE.showSteps = false;
  MOB_UPDATE_STATE.downloadedPath = '';
  MOB_UPDATE_STATE.downloadedRun = 0;
  renderMobUpdateCard();
  armWatchdog();

  var attachProg = typeof fsP.addListener === 'function'
    ? Promise.resolve(fsP.addListener('progress', function (ev) {
        if (seq !== _rkUpdRunSeq || MOB_UPDATE_STATE.phase !== 'downloading') return;
        if (ev && ev.url && ev.url !== url) return;
        armWatchdog();
        var b = Number(ev && ev.bytes) || 0;
        var tot = Number(ev && ev.contentLength) || 0;
        MOB_UPDATE_STATE.progressBytes = b;
        MOB_UPDATE_STATE.progressTotal = tot;
        MOB_UPDATE_STATE.indeterminate = !(tot > 0);
        rkUpdateProgressDom(false);
      })).then(function (h) {
        if (seq !== _rkUpdRunSeq) {
          try { if (h && typeof h.remove === 'function') h.remove(); } catch (e) {}
        } else {
          progHandle = h;
        }
      }).catch(function () {})
    : Promise.resolve();

  return attachProg.then(function () {
    return rkCleanupApkCache(fsP).then(function () {
      return fsP.downloadFile({
        url: url,
        path: relPath,
        directory: 'CACHE',
        progress: true,
        connectTimeout: 15000,
        readTimeout: 30000,
      });
    });
  }).then(function () {
    releaseInFlightPath();
    clearWatchdog();
    removeProgListener();
    if (seq !== _rkUpdRunSeq) return false;
    MOB_UPDATE_STATE.indeterminate = false;
    if (MOB_UPDATE_STATE.progressTotal > 0) {
      MOB_UPDATE_STATE.progressBytes = MOB_UPDATE_STATE.progressTotal;
      MOB_UPDATE_STATE.progressPct = 100;
    }
    rkUpdateProgressDom(true);
    MOB_UPDATE_STATE.phase = 'verifying';
    MOB_UPDATE_STATE.message = 'Memverifikasi integritas berkas APK...';
    renderMobUpdateCard();
    return rkVerifyApkSha256(fsP, relPath, info.sha256, MOB_UPDATE_STATE.progressBytes).then(function (vRes) {
      if (seq !== _rkUpdRunSeq) return false;
      if (!vRes || !vRes.ok) {
        MOB_UPDATE_STATE.phase = 'error';
        MOB_UPDATE_STATE.downloadedPath = '';
        MOB_UPDATE_STATE.message = 'Verifikasi SHA-256 berkas gagal (unduhan rusak atau terpotong). Coba unduh lagi, buka lewat browser, atau salin tautan.';
        renderMobUpdateCard();
        return false;
      }
      MOB_UPDATE_STATE.downloadedPath = relPath;
      MOB_UPDATE_STATE.downloadedRun = info.run;
      MOB_UPDATE_STATE.unverifiedNote = vRes.verified ? '' : (vRes.note || 'Integritas berkas tidak diverifikasi.');
      return rkLaunchApkInstall();
    });
  }).catch(function (err) {
    releaseInFlightPath();
    clearWatchdog();
    removeProgListener();
    if (seq !== _rkUpdRunSeq) return false;
    MOB_UPDATE_STATE.phase = 'error';
    MOB_UPDATE_STATE.downloadedPath = '';
    MOB_UPDATE_STATE.message = 'Unduhan gagal' + ((err && err.message) ? ' (' + err.message + ')' : '') + '. Coba unduh lagi, buka lewat browser, atau salin tautan.';
    renderMobUpdateCard();
    return false;
  });
}

if (typeof window !== 'undefined') {
  window.rkAutoCheckApkUpdate = rkAutoCheckApkUpdate;
  window.rkCheckApkUpdate = rkCheckApkUpdate;
  window.rkParseReleaseNotes = rkParseReleaseNotes;
  window.rkInstallApkInApp = rkInstallApkInApp;
  window.rkLaunchApkInstall = rkLaunchApkInstall;
  window.rkCopyApkUpdateUrl = rkCopyApkUpdateUrl;
  window.rkVerifyApkSha256 = rkVerifyApkSha256;
  window.rkCleanupApkCacheOnStart = rkCleanupApkCacheOnStart;
}

function renderMobSettings() {
  if (typeof rkIsNotifReset === 'function' && rkIsNotifReset()) MOB_STATE.notifEnabled = false;
  var due = getMobDueList(),
    osActive = isMobNotifOsActive(),
    osPerm = (typeof rkNotify !== 'undefined' && rkNotify.getPermission) ? rkNotify.getPermission() : (typeof Notification !== 'undefined' && 'Notification' in window && Notification ? Notification.permission : 'unsupported'),
    needsA2HS = typeof rkIsIosNeedsA2HS === 'function' && rkIsIosNeedsA2HS();
  if (typeof rkNotify !== 'undefined' && rkNotify.isNative()) {
    rkNotify.syncBillSchedules(due, !!MOB_STATE.notifEnabled && osActive);
  }
  syncMobNotifDot();
  if ($('m-set-notif-enabled')) $('m-set-notif-enabled').checked = !!MOB_STATE.notifEnabled;
  if ($('m-set-haptic-enabled')) $('m-set-haptic-enabled').checked = rkIsHapticsEnabled();
  if ($('m-rem-cnt-badge')) $('m-rem-cnt-badge').textContent = due.length + ' item';
  if ($('m-menu-cnt-rem')) $('m-menu-cnt-rem').textContent = due.length + ' tempo';
  var actBtn = $('m-btn-notif-activate');
  if (actBtn) {
    actBtn.classList.toggle('is-active', osActive);
    actBtn.textContent = osActive
      ? '✅ Notifikasi, sudah aktif. klik untuk reset notif'
      : '🔔 Pencet, untuk aktifkan notifikasi';
  }
  var iosHint = $('m-notif-ios-hint');
  if (iosHint) {
    if (needsA2HS) {
      iosHint.style.display = 'block';
      iosHint.textContent = 'iOS / iPhone (16.4+): ketuk Bagikan (ikon kotak panah atas) → pilih "Tambah ke Layar Utama", buka dari ikon aplikasi, lalu pencet tombol di atas agar notifikasi OS & Lock Screen aktif.';
    } else if (osPerm === 'denied') {
      iosHint.style.display = 'block';
      iosHint.textContent = (typeof rkIsIosDevice === 'function' && rkIsIosDevice())
        ? 'Izin notifikasi iOS diblokir. Buka Pengaturan iOS → Pemberitahuan → pilih Rencana Keuangan → nyalakan Izinkan Pemberitahuan.'
        : 'Izin notifikasi diblokir di browser. Buka Setelan Situs / Info Aplikasi lalu pilih Izinkan Notifikasi.';
    } else {
      iosHint.style.display = 'none';
      iosHint.textContent = '';
    }
  }
  var permB = $('m-notif-perm-badge');
  if (permB) {
    if (!MOB_STATE.notifEnabled && !osActive) { permB.textContent = 'Nonaktif'; permB.className = 'badge b-nt'; }
    else if (osActive) { permB.textContent = 'OS & Bar Aktif'; permB.className = 'badge b-em'; }
    else if (osPerm === 'denied') { permB.textContent = 'OS Diblokir'; permB.className = 'badge b-cr'; }
    else { permB.textContent = 'Bar HP Aktif'; permB.className = 'badge b-am'; }
  }
  if ($('m-set-rmh')) $('m-set-rmh').value = String(MOB_STATE.notifHorizon != null ? MOB_STATE.notifHorizon : (typeof remHz !== 'undefined' ? remHz : 7));
  var remBox = $('m-settings-rem-list');
  if (remBox) {
    remBox.innerHTML = due.length
      ? due.slice(0, 12).map(function (x) {
          var iso = isoD(x.t), tag = x.diff < 0 ? '<span class="badge b-cr">Terlewat ' + Math.abs(x.diff) + ' hr</span>' : x.diff === 0 ? '<span class="badge b-am">Hari Ini</span>' : '<span class="badge b-ac">' + x.diff + ' hari lagi</span>';
          return '<div class="list-row"><div style="min-width:0"><div style="font-size:0.80rem;font-weight:700">' + esc(x.it.name) + '</div><div style="font-size:0.69rem;color:var(--text-muted)">' + fmtD(iso) + ' &middot; <strong class="pv">' + rp(x.price) + '</strong></div><div style="margin-top:3px">' + tag + '</div></div>' +
            '<div style="display:flex;gap:5px"><button type="button" class="btn btn-emerald btn-sm" data-mquickpaid="' + esc(x.it.id) + '|' + iso + '">✓ Lunas</button></div></div>';
        }).join('')
      : '<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:8px">Semua tagihan terdekat aman</div>';
  }
  if ($('m-btn-mark-late')) $('m-btn-mark-late').style.display = due.some(function (x) { return x.diff < 0; }) ? 'block' : 'none';
  if ($('m-set-build-ver')) $('m-set-build-ver').textContent = 'Versi build: ' + ((typeof window !== 'undefined' && window.RK_BUILD && window.RK_BUILD.id) ? window.RK_BUILD.id : 'dev');
  syncMobDesktopSwitchVisibility();
  renderMobUpdateCard();
  renderMobReportPreview(MOB_STATE.repKind);
}

function mobRepHeadLabel(h) {
  if (h === 'TRANSAKSI KAS') return 'Transaksi Kas';
  if (h === 'TAGIHAN') return 'Tagihan & Cicilan';
  if (h === 'PER BULAN') return 'Ringkasan per Bulan';
  return h;
}

function mobRepColLabel(t) {
  return String(t || '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
}

function renderMobReportPreview(kind) {
  MOB_STATE.repKind = kind || MOB_STATE.repKind || 'm';
  var D = repData(MOB_STATE.repKind),
    box = $('m-report-preview'),
    sub = $('m-rep-sub');
  if (sub) sub.textContent = D.title + ' · ' + D.subtitle;
  document.querySelectorAll('#m-rep-period-slider [data-mrep]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-mrep') === MOB_STATE.repKind);
  });
  if (!box) return;
  box.innerHTML =
    '<div class="bento-2">' + D.summary.map(function (r) {
      return '<div class="m-tile"><div class="m-tile-k">' + esc(r[0]) + '</div><div class="m-tile-v pv" style="font-size:0.86rem">' + esc(r[1]) + '</div></div>';
    }).join('') + '</div>' +
    D.tables.slice(0, 2).map(function (tbl) {
      var expKey = MOB_STATE.repKind + ':' + tbl.head;
      var expanded = !!(MOB_STATE.repExpanded && MOB_STATE.repExpanded[expKey]);
      var visRows = tbl.rows.length > 5 && !expanded ? tbl.rows.slice(0, 5) : tbl.rows;
      var togBtn = tbl.rows.length > 5
        ? '<button type="button" class="btn btn-secondary btn-sm" style="width:100%;margin-top:6px" data-mrep-tog="' + esc(expKey) + '">' +
          (expanded ? 'Ringkas (tampilkan 5)' : 'Tampilkan semua (' + tbl.rows.length + ')') + '</button>'
        : '';
      return '<div><div style="font-size:0.75rem;font-weight:800;color:var(--text-primary);margin-bottom:5px;display:flex;justify-content:space-between;align-items:center"><span>' + esc(mobRepHeadLabel(tbl.head)) + '</span>' +
        (tbl.total ? '<span class="mono pv" style="font-size:0.73rem;color:var(--accent-ink)">' + esc(tbl.total[1]) + '</span>' : '') + '</div>' +
        '<table class="rep-table"><thead><tr>' + tbl.cols.map(function (c) { return '<th' + (c.align === 'r' ? ' class="r"' : '') + '>' + esc(mobRepColLabel(c.t)) + '</th>'; }).join('') + '</tr></thead>' +
        '<tbody>' + visRows.map(function (row) {
          return '<tr>' + tbl.cols.map(function (c, i) { return '<td' + (c.align === 'r' ? ' class="r pv"' : '') + '>' + esc(row[i]) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>' + togBtn + '</div>';
    }).join('');
}

function renderMobMetaMenus() {
  if ($('m-top-yr-txt')) $('m-top-yr-txt').textContent = S.year;
  var aYr = $('m-acct-yr-pills');
  if (aYr && typeof ALL === 'object' && ALL && ALL.data) {
    var yrs = Object.keys(ALL.data).map(Number).filter(Boolean).sort(function (a, b) { return a - b; });
    aYr.innerHTML = yrs.map(function (y) {
      return '<button type="button" class="ap-yr-btn' + (y === +S.year ? ' active' : '') + '" data-myrpick="' + y + '">' + y + '</button>';
    }).join('');
  }
  if ($('m-menu-cnt-item')) $('m-menu-cnt-item').textContent = S.items.length + ' item';
  if ($('m-menu-cnt-sim')) $('m-menu-cnt-sim').textContent = (typeof SIM !== 'undefined' ? SIM.filter(function (x) { return x && !x.off; }).length : 0) + ' aktif';
  var trs = mobTrips();
  if ($('m-menu-cnt-trip')) $('m-menu-cnt-trip').textContent = trs.length + ' trip';
  if ($('m-menu-trip-lbl')) $('m-menu-trip-lbl').textContent = trs[0] ? trs[0].name : 'Buat perjalanan';
  if ($('m-menu-thm-lbl') && typeof THEME_NAME === 'object' && typeof themeCur === 'function') {
    $('m-menu-thm-lbl').textContent = THEME_NAME[themeCur()] || 'Terang';
  }
}

function rkScrollMobMainTo(targetEl, instant) {
  var ms = document.querySelector('#mobile-app-shell .mob-shell');
  if (ms) { ms.scrollTop = 0; ms.scrollLeft = 0; }
  if (document.documentElement) document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
  var mainEl = document.getElementById('m-main');
  if (!mainEl || !targetEl || !mainEl.contains(targetEl)) return;
  var mainRect = mainEl.getBoundingClientRect();
  var elRect = targetEl.getBoundingClientRect();
  var top = Math.max(0, mainEl.scrollTop + (elRect.top - mainRect.top) - 12);
  if (typeof mainEl.scrollTo === 'function') {
    mainEl.scrollTo({ top: top, behavior: instant ? 'auto' : 'smooth' });
  } else {
    mainEl.scrollTop = top;
  }
}
window.rkScrollMobMainTo = rkScrollMobMainTo;

function renderMobileApp() {
  if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return;
  if (!ensureMobileShell()) return;
  if (typeof brSanitizeItems === 'function') brSanitizeItems();
  syncMobDesktopSwitchVisibility();
  syncMobileCloudUI();
  renderMobMetaMenus();
  renderMobSettings();
  renderMobileTab(MOB_STATE.tab);
  initMobDragSliders();
  mobPaintAllSliders();
  if (typeof rkEnhanceCheckboxes === 'function') rkEnhanceCheckboxes($('mobile-app-shell'));
  if (typeof rkSyncSegPills === 'function') rkSyncSegPills($('mobile-app-shell'), false);
}

function mobMonthOptsHtml(selMonth) {
  var html = '';
  for (var m = 0; m < 12; m++) {
    html += '<option value="' + m + '"' + (m === selMonth ? ' selected' : '') + '>' + FULL_MON[m] + ' ' + S.year + '</option>';
  }
  return html;
}

function mobUpdateScenarioPreview(it) {
  var prevEl = $('m-scen-preview');
  if (!prevEl || !it) return;
  if (typeof rkScenarioPreviewHtml !== 'function') { prevEl.innerHTML = ''; return; }
  var scen = MOB_STATE.scenMode || 'change_price';
  if ((scen === 'cycle' || scen === 'shift') && $('m-ms-err')) $('m-ms-err').textContent = '';
  var mEl = $('m-sc-month'), mEndEl = $('m-sc-month-end'), pEl = $('m-sc-price'), cyEl = $('m-sc-cycle'), cnEl = $('m-sc-cycle-custom-n'), cuEl = $('m-sc-cycle-custom-unit'), sdEl = $('m-sc-shift-day'), soEl = $('m-sc-shift-orig'), scEl = $('m-sc-shift-cascade');
  if (scen === 'shift') {
    [soEl, sdEl, mEl].forEach(function (el) { if (el) el.classList.remove('rk-input-error', 'rk-error-shake'); });
  }
  prevEl.innerHTML = rkScenarioPreviewHtml(it, scen, {
    y: +S.year,
    m: mEl && mEl.value !== '' ? +mEl.value : smEff(),
    mEnd: mEndEl && mEndEl.value !== '' ? +mEndEl.value : (mEl && mEl.value !== '' ? +mEl.value : smEff()),
    np: pEl ? getRpVal(pEl) : 0,
    cycleVal: cyEl ? cyEl.value : 'tiap bulan',
    customN: cnEl ? cnEl.value : '',
    customUnit: cuEl ? cuEl.value : 'bulan',
    shiftOrig: soEl ? soEl.value : '',
    shiftDay: sdEl ? sdEl.value : 15,
    shiftCascade: !!(scEl && scEl.checked),
  });
}

function renderMobScenFields(scen, it) {
  if (!it) it = item(MOB_STATE.scenItemId);
  var box = $('m-scen-fields');
  if (!box || !it) return;
  if ($('m-ms-err')) $('m-ms-err').textContent = '';
  MOB_STATE.scenMode = (!scen || scen === 'stop') ? 'change_price' : scen;
  var rules = typeof rkScenarioRules === 'function' ? rkScenarioRules(it, +S.year) : {};
  var rule = rules[MOB_STATE.scenMode] || { allowed: true, reason: '' };
  var eligibleMonths = typeof rkEligibleBillMonths === 'function' ? rkEligibleBillMonths(it, +S.year) : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  document.querySelectorAll('#m-scen-tabs [data-mscen]').forEach(function (x) {
    x.classList.toggle('active', x.getAttribute('data-mscen') === MOB_STATE.scenMode);
  });
  var mReq = MOB_STATE.scenMonth != null ? MOB_STATE.scenMonth : Math.max(smEff(), Math.min(11, +todayISO().slice(5, 7) - 1));
  var mDef = eligibleMonths.indexOf(mReq) >= 0 ? mReq : (eligibleMonths.length ? eligibleMonths[0] : mReq);
  var mEndDef = eligibleMonths.length ? eligibleMonths[eligibleMonths.length - 1] : mDef;
  var mOptsHtml = typeof brMonthOptsFromList === 'function' ? brMonthOptsFromList(eligibleMonths, mDef) : mobMonthOptsHtml(mDef);
  var mEndOptsHtml = typeof brMonthOptsFromList === 'function' ? brMonthOptsFromList(eligibleMonths, mEndDef) : mobMonthOptsHtml(mEndDef);

  if (!rule.allowed) {
    box.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted)">' + esc(rule.reason || 'Mode ini tidak tersedia untuk item ini.') + '</div>';
  } else if (MOB_STATE.scenMode === 'change_price') {
    box.innerHTML =
      '<div class="bento-2"><div class="field"><label class="field-label" for="m-sc-price">Harga Baru (Rp)</label><input class="input mono" id="m-sc-price" type="text" inputmode="numeric" data-num-fmt="rp" /></div>' +
      '<div class="field"><label class="field-label" for="m-sc-month">Pada Bulan</label><select class="input" id="m-sc-month">' + mOptsHtml + '</select></div></div>';
    setRpVal('m-sc-price', priceAt(it, typeof rkFirstOccInMonth === 'function' ? rkFirstOccInMonth(it, +S.year, mDef) : Date.UTC(+S.year, mDef, 15)));
  } else if (MOB_STATE.scenMode === 'temp_price') {
    box.innerHTML =
      '<div class="field"><label class="field-label" for="m-sc-price">Harga Promo (Rp)</label><input class="input mono" id="m-sc-price" type="text" inputmode="numeric" data-num-fmt="rp" /></div>' +
      '<div class="bento-2"><div class="field"><label class="field-label" for="m-sc-month">Dari Bulan</label><select class="input" id="m-sc-month">' + mOptsHtml + '</select></div>' +
      '<div class="field"><label class="field-label" for="m-sc-month-end">Sampai Bulan</label><select class="input" id="m-sc-month-end">' + mEndOptsHtml + '</select></div></div>';
    setRpVal('m-sc-price', priceAt(it, typeof rkFirstOccInMonth === 'function' ? rkFirstOccInMonth(it, +S.year, mDef) : Date.UTC(+S.year, mDef, 15)));
  } else if (MOB_STATE.scenMode === 'cycle') {
    var effM = effectiveCycle(it);
    var curCyc = typeof brCoreToCycle === 'function' ? brCoreToCycle(effM) : 'tiap bulan';
    var mDef = typeof brCustomCycleDefaults === 'function' ? brCustomCycleDefaults(effM, curCyc !== 'custom') : { n: 2, unit: 'bulan' };
    var uOptsHtml = typeof brCustomUnitOptionsHtml === 'function'
      ? brCustomUnitOptionsHtml(mDef.unit)
      : '<option value="hari">Hari</option><option value="minggu">Minggu</option><option value="bulan" selected>Bulan</option><option value="tahun">Tahun</option>';
    box.innerHTML =
      '<div class="field"><label class="field-label" for="m-sc-cycle">Siklus Baru</label><select class="input" id="m-sc-cycle">' +
      '<option value="tiap bulan"' + (curCyc === 'tiap bulan' ? ' selected' : '') + '>Tiap 1 bulan</option>' +
      '<option value="tiap 28 hari"' + (curCyc === 'tiap 28 hari' ? ' selected' : '') + '>Tiap 28 hari</option>' +
      '<option value="sekali saja"' + (curCyc === 'sekali saja' ? ' selected' : '') + '>Sekali saja</option>' +
      '<option value="tiap tahun"' + (curCyc === 'tiap tahun' ? ' selected' : '') + '>Tiap 1 tahun</option>' +
      '<option value="custom"' + (curCyc === 'custom' ? ' selected' : '') + '>Custom</option></select></div>' +
      '<div class="field custom-cycle-box" id="m-sc-cycle-custom-row"' + (curCyc === 'custom' ? '' : ' hidden') + '>' +
      '<label class="field-label" for="m-sc-cycle-custom-n">Interval Siklus Custom</label>' +
      '<div class="custom-cycle-row"><span class="custom-cycle-prefix" aria-hidden="true">Tiap</span>' +
      '<input class="input mono custom-cycle-num" id="m-sc-cycle-custom-n" type="number" inputmode="numeric" enterkeyhint="done" min="1" max="1000" step="1" placeholder="5" value="' + esc(mDef.n) + '" aria-label="Jumlah interval siklus" />' +
      '<select class="input custom-cycle-unit" id="m-sc-cycle-custom-unit" aria-label="Satuan siklus">' + uOptsHtml + '</select></div></div>';
  } else if (MOB_STATE.scenMode === 'shift') {
    var shDefM = typeof brShiftFormDefaults === 'function' ? brShiftFormDefaults(it, MOB_STATE.scenIso, mDef) : { dates: [], origDef: '', targetMonths: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], targetMDef: mDef, defD: 15, showCascade: it.unit !== 'sekali' };
    var mOrigOptsHtml = typeof brShiftOrigOptsHtml === 'function' ? brShiftOrigOptsHtml(shDefM.dates, shDefM.origDef) : '';
    var mTargetOptsHtml = typeof brMonthOptsFromList === 'function' ? brMonthOptsFromList(shDefM.targetMonths, shDefM.targetMDef) : mobMonthOptsHtml(shDefM.targetMDef);
    box.innerHTML =
      '<div class="field"><label class="field-label" for="m-sc-shift-orig">Tagihan yang digeser</label>' +
      '<select class="input m-shift-select" id="m-sc-shift-orig">' + mOrigOptsHtml + '</select></div>' +
      '<div class="bento-2 m-shift-dest-grid"><div class="field"><label class="field-label" for="m-sc-shift-day">Geser ke Tanggal (1–31)</label>' +
      '<input class="input mono m-shift-input" id="m-sc-shift-day" type="number" inputmode="numeric" enterkeyhint="done" min="1" max="31" value="' + shDefM.defD + '" /></div>' +
      '<div class="field"><label class="field-label" for="m-sc-month">Ke Bulan</label><select class="input m-shift-select" id="m-sc-month">' + mTargetOptsHtml + '</select></div></div>' +
      (shDefM.showCascade
        ? '<label class="switch-row m-shift-cascade-row" for="m-sc-shift-cascade">' +
          '<span class="m-shift-cascade-txt"><strong>Ikut geser jadwal seterusnya</strong><small>Tanggal tujuan jadi acuan siklus berikutnya</small></span>' +
          '<input type="checkbox" id="m-sc-shift-cascade" class="m-shift-cascade-cb" /></label>'
        : '');
  } else {
    box.innerHTML = '<div class="field"><label class="field-label" for="m-sc-month">Berhenti bayar mulai</label><select class="input" id="m-sc-month">' + mOptsHtml + '</select></div>';
  }
  var mSaveBtn = $('m-btn-save-scen');
  if (mSaveBtn) {
    var needM = MOB_STATE.scenMode === 'change_price' || MOB_STATE.scenMode === 'temp_price' || MOB_STATE.scenMode === 'shift' || MOB_STATE.scenMode === 'stop';
    mSaveBtn.disabled = !rule.allowed || (needM && !eligibleMonths.length);
  }
  if (rule.allowed && (MOB_STATE.scenMode === 'change_price' || MOB_STATE.scenMode === 'temp_price')) {
    var mpInp = $('m-sc-price'), mmSel = $('m-sc-month');
    if (mpInp && mmSel) {
      mpInp.addEventListener('input', function () { mpInp.dataset.userEdited = '1'; });
      mmSel.addEventListener('change', function () {
        if (mpInp.dataset.userEdited) return;
        var mv = +mmSel.value;
        if (!isNaN(mv)) setRpVal(mpInp, priceAt(it, typeof rkFirstOccInMonth === 'function' ? rkFirstOccInMonth(it, +S.year, mv) : Date.UTC(+S.year, mv, 15)));
      });
    }
  }
  if (rule.allowed && MOB_STATE.scenMode === 'shift') {
    if (typeof brWireShiftSync === 'function') {
      brWireShiftSync({ origSel: $('m-sc-shift-orig'), dayInp: $('m-sc-shift-day'), monthSel: $('m-sc-month'), syncMs: false });
    }
  }
  if (rule.allowed && MOB_STATE.scenMode === 'cycle') {
    var mScSel = $('m-sc-cycle');
    if (mScSel && typeof brSyncCustomCycleVisibility === 'function') {
      mScSel.addEventListener('change', function () {
        brSyncCustomCycleVisibility({
          sel: mScSel,
          row: $('m-sc-cycle-custom-row'),
          nEl: $('m-sc-cycle-custom-n'),
          errEl: $('m-ms-err')
        });
      });
    }
  }
  box.querySelectorAll('input, select').forEach(function (el) {
    el.addEventListener('input', function () { mobUpdateScenarioPreview(it); });
    el.addEventListener('change', function () { mobUpdateScenarioPreview(it); });
  });
  mobUpdateScenarioPreview(it);
}

function openMobScenarioSheet(it, iso) {
  if (!it) return;
  MOB_STATE.scenItemId = it.id;
  MOB_STATE.scenIso = iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : '';
  MOB_STATE.scenMonth = iso && iso.length >= 7 ? (+iso.slice(5, 7) - 1) : Math.max(smEff(), Math.min(11, +todayISO().slice(5, 7) - 1));
  if ($('m-ms-title')) $('m-ms-title').textContent = 'Ubah Harga / Jadwal — ' + it.name;
  var rules = typeof rkScenarioRules === 'function' ? rkScenarioRules(it, +S.year) : {};
  var order = ['change_price', 'temp_price', 'shift', 'cycle'];
  var firstAllowed = order.filter(function (k) { return !rules[k] || rules[k].allowed; })[0] || 'change_price';
  document.querySelectorAll('#m-scen-tabs [data-mscen]').forEach(function (x) {
    var sc = x.getAttribute('data-mscen');
    var r = rules[sc] || { allowed: true, reason: '' };
    var subEl = x.querySelector('span');
    if (subEl && !x.dataset.defSub) x.dataset.defSub = subEl.textContent;
    x.disabled = !r.allowed;
    x.classList.toggle('is-disabled', !r.allowed);
    x.setAttribute('aria-disabled', String(!r.allowed));
    if (subEl) subEl.textContent = !r.allowed && r.reason ? r.reason : (x.dataset.defSub || '');
  });
  renderMobScenFields(firstAllowed, it);
  mobOpenSheet('m-sheet-scenario');
}

function openMobPeriodeSheet() {
  var ks = Object.keys(ALL.data).map(Number).sort(function (a, b) { return a - b; });
  if ($('m-yr-pills')) {
    $('m-yr-pills').innerHTML = ks.map(function (y) {
      return '<button type="button" class="p-chip ' + (y === S.year ? 'active' : '') + '" data-myrpick="' + y + '">' + y + '</button>';
    }).join('');
  }
  if ($('m-cfg-year')) $('m-cfg-year').value = String(S.year);
  var smSel = $('m-cfg-sm');
  if (smSel) {
    var t = todayISO(), curY = +S.year === +t.slice(0, 4);
    smSel.innerHTML = MON.map(function (n, i) { return '<option value="' + i + '">' + n + '</option>'; }).join('') +
      '<option value="auto"' + (curY ? '' : ' disabled') + '>Otomatis (' + MON[+t.slice(5, 7) - 1] + ')</option>';
    smSel.value = curY && S.smManual !== true ? 'auto' : String(smEff());
  }
  if (typeof setRpVal === 'function') setRpVal('m-cfg-saldo', S.saldo);
  else if ($('m-cfg-saldo')) $('m-cfg-saldo').value = (+S.saldo || 0).toLocaleString('id-ID');
  if ($('m-cfg-saldo-slider')) { $('m-cfg-saldo-slider').value = String(Math.min(50000000, +S.saldo || 0)); mobPaintSlider($('m-cfg-saldo-slider')); }
  if ($('m-cfg-saldo-ro')) $('m-cfg-saldo-ro').textContent = rp(S.saldo);
  if ($('m-cfg-sum')) $('m-cfg-sum').textContent = S.year + ' · ' + MON[smEff()] + ' · ' + rp(S.saldo);
  mobOpenSheet('m-sheet-periode');
}

function mobGoogleBtnHtml(id) {
  return (
    '<button type="button" class="btn btn-secondary" id="' + id + '" style="width:100%;justify-content:center;gap:9px;font-weight:700">' +
    '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"/><path fill="#4285F4" d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.2 3.2l3.4 2.6c2-1.8 2.4-4.6 2.4-8.1z"/><path fill="#FBBC05" d="M6.3 14.3a5.8 5.8 0 0 1 0-4.6L3 7.1a9.5 9.5 0 0 0 0 9.8l3.3-2.6z"/><path fill="#34A853" d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3.4-2.6c-.9.6-2 .9-3 .9-2.3 0-4.3-1.5-5-3.6L3.6 16.4c1.6 3.1 4.8 5.1 8.4 5.1z"/></svg>' +
    '<span>Masuk dengan Google (Gmail)</span></button>'
  );
}

function openMobAcctSheet() {
  var body = $('m-acct-body');
  if (!body) return;
  if (typeof sb === 'undefined' || !sb) {
    body.innerHTML = mobGoogleBtnHtml('m-lg-google') + '<div class="sub" style="margin-top:4px">Sinkron Supabase belum aktif di js/config.js. Semua data tersimpan otomatis secara lokal.</div>';
  } else if (typeof sbUser !== 'undefined' && sbUser) {
    var du = typeof rkDisplayUser === 'function' ? rkDisplayUser(sbUser) : { name: 'Pengguna' };
    body.innerHTML =
      '<div class="m-tile"><div class="m-tile-k">Masuk Sebagai</div><div style="font-weight:700;font-size:0.88rem">' + esc(du.name) + '</div><div style="font-size:0.74rem;color:var(--text-muted)">' + esc(sbUser.email || '') + '</div></div>' +
      '<button type="button" class="btn btn-primary" id="m-acct-sync-now">⟳ Sinkronkan Sekarang</button>' +
      '<button type="button" class="btn btn-crimson" id="m-acct-logout">Keluar dari Akun</button>';
  } else {
    body.innerHTML =
      mobGoogleBtnHtml('m-lg-google') +
      '<div style="display:flex;align-items:center;gap:8px;font-size:0.71rem;color:var(--text-muted)"><span style="flex:1;height:1px;background:var(--border-subtle)"></span><span>atau email Supabase</span><span style="flex:1;height:1px;background:var(--border-subtle)"></span></div>' +
      '<div class="field"><label class="field-label" for="m-lg-email">Email</label><input class="input" id="m-lg-email" type="email" autocomplete="email" /></div>' +
      '<div class="field"><label class="field-label" for="m-lg-pass">Password</label><input class="input" id="m-lg-pass" type="password" autocomplete="current-password" /></div>' +
      '<div style="color:var(--crimson);font-size:0.76rem" id="m-lg-err"></div>' +
      '<button type="button" class="btn btn-primary" id="m-lg-in">Masuk untuk Sinkron</button>';
  }
  mobOpenSheet('m-sheet-acct');
}

function bindMobileShellEvents(root) {
  function dismissMobCfOverlay() {
    if ($('m-cf-tooltip')) $('m-cf-tooltip').classList.remove('visible');
    if ($('m-cf-ch')) $('m-cf-ch').style.display = 'none';
    if ($('m-cf-seg-glow')) $('m-cf-seg-glow').style.display = 'none';
  }
  var nList = $('m-notif-pop-list');
  if (nList && !nList.dataset.swipeBound) {
    nList.dataset.swipeBound = '1';
    var swRow = null, swX0 = 0, swDx = 0;
    var swStart = function (x, target) {
      if (!target || target.closest('[data-mquickpaid]')) { swRow = null; return; }
      swRow = target.closest('.m-notif-swipe-row');
      if (!swRow) return;
      swX0 = x; swDx = 0;
      swRow.classList.add('is-swiping');
    };
    var swMove = function (x) {
      if (!swRow) return;
      swDx = Math.max(0, x - swX0);
      swRow.style.transform = 'translateX(' + swDx + 'px)';
      swRow.style.opacity = String(Math.max(0.25, 1 - swDx / 120));
    };
    var swEnd = function () {
      if (!swRow) return;
      var row = swRow; swRow = null;
      row.classList.remove('is-swiping');
      if (swDx >= 65) {
        var nk = row.getAttribute('data-mnotif-key');
        row.style.transform = 'translateX(110%)';
        row.style.opacity = '0';
        mobDismissNotifKey(nk);
        renderMobNotifPopover();
      } else {
        row.style.transform = '';
        row.style.opacity = '';
      }
      swDx = 0;
    };
    nList.addEventListener('touchstart', function (e) { if (e.touches && e.touches[0]) swStart(e.touches[0].clientX, e.target); }, { passive: true });
    nList.addEventListener('touchmove', function (e) { if (e.touches && e.touches[0]) swMove(e.touches[0].clientX); }, { passive: true });
    nList.addEventListener('touchend', swEnd);
    nList.addEventListener('touchcancel', swEnd);
    nList.addEventListener('mousedown', function (e) { if (e.button === 0) swStart(e.clientX, e.target); });
    nList.addEventListener('mousemove', function (e) { if (swRow) swMove(e.clientX); });
    nList.addEventListener('mouseup', swEnd);
  }
  if (root._mobEventsBound) return;
  root._mobEventsBound = true;
  if (typeof window !== 'undefined' && !window._rkMobWinScrollBound) {
    window._rkMobWinScrollBound = true;
    window.addEventListener('scroll', rkSyncMobScrollUi, { passive: true });
  }

  /* Swipe-to-dismiss untuk #m-os-notif (delegated pada root agar aman saat DOM dibuat ulang) */
  (function bindMobOsNotifSwipe() {
    var swipe = null;
    var suppressClick = false;
    function getCard(target) {
      return target && target.closest ? target.closest('#m-os-notif') : null;
    }
    function startSwipe(card, x, y, target) {
      if (!card || !card.classList.contains('show')) return;
      swipe = {
        card: card,
        startX: x,
        startY: y,
        lastX: x,
        lastT: Date.now(),
        vx: 0,
        dx: 0,
        locked: null,
        width: card.offsetWidth || (typeof window !== 'undefined' && window.innerWidth ? Math.min(window.innerWidth - 20, 440) : 340),
        startedOnBtn: !!(target && target.closest && target.closest('button'))
      };
      card.classList.remove('is-snapping', 'is-dismissing');
    }
    function moveSwipe(x, y, ev) {
      if (!swipe) return;
      var dx = x - swipe.startX;
      var dy = y - swipe.startY;
      if (!swipe.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          swipe = null;
          return;
        }
        swipe.locked = 'x';
        swipe.card.classList.add('is-swiping');
      }
      if (swipe.locked !== 'x') return;
      if (ev && ev.cancelable) ev.preventDefault();
      var now = Date.now();
      var dt = Math.max(1, now - swipe.lastT);
      swipe.vx = (x - swipe.lastX) / dt;
      swipe.lastX = x;
      swipe.lastT = now;
      swipe.dx = dx;
      var ratio = Math.min(1, Math.abs(dx) / Math.max(1, swipe.width));
      swipe.card.style.setProperty('--pon-dx', dx.toFixed(1) + 'px');
      swipe.card.style.opacity = String(Math.max(0.15, 1 - ratio * 0.85));
    }
    function endSwipe(cancelled) {
      if (!swipe) return;
      var cur = swipe;
      swipe = null;
      var card = cur.card;
      card.classList.remove('is-swiping');
      if (cur.locked !== 'x') return;
      if (cur.startedOnBtn) {
        suppressClick = true;
        setTimeout(function() { suppressClick = false; }, 120);
      }
      var absDx = Math.abs(cur.dx);
      var stale = (Date.now() - cur.lastT) > 80;
      var absVx = stale ? 0 : Math.abs(cur.vx);
      if (!cancelled && (absDx > cur.width * 0.35 || (absDx > 16 && absVx > 0.5))) {
        dismissMobOsNotif(cur.dx >= 0 ? 1 : -1);
      } else {
        card.classList.add('is-snapping');
        card.style.setProperty('--pon-dx', '0px');
        card.style.opacity = '';
        setTimeout(function() {
          if (card && card.isConnected) card.classList.remove('is-snapping');
        }, 290);
      }
    }
    root.addEventListener('click', function(e) {
      if (!suppressClick) return;
      if (!e.target.closest('#m-os-notif')) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    root.addEventListener('touchstart', function(e) {
      if (!e.touches || e.touches.length !== 1) return;
      var card = getCard(e.target);
      if (!card) return;
      startSwipe(card, e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });
    root.addEventListener('touchmove', function(e) {
      if (!swipe || !e.touches || !e.touches.length) return;
      moveSwipe(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });
    root.addEventListener('touchend', function() { endSwipe(false); });
    root.addEventListener('touchcancel', function() { endSwipe(true); });
    root.addEventListener('mousedown', function(e) {
      if (e.button !== 0) return;
      var card = getCard(e.target);
      if (!card) return;
      startSwipe(card, e.clientX, e.clientY, e.target);
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', function(e) {
        if (!swipe) return;
        moveSwipe(e.clientX, e.clientY, e);
      });
      window.addEventListener('mouseup', function() {
        if (!swipe) return;
        endSwipe(false);
      });
    }
  })();
  (function bindMobPullToRefresh() {
    var PULL_MAX = 90;
    var PULL_TRIG = 52;
    var LOCK_PX = 8;
    var WM_DRAG_DEAD_PX = 4;
    var TOP_TOLERANCE_PX = 1;
    var RK_WM_SEG_CNT = RK_WM_SEGS.length;
    var RK_WM_FADE_IN_MS = 160;
    var RK_WM_PASS_MS = 1750;
    var RK_WM_LOOP_RESET_MS = 200;
    var RK_WM_FLASH_IN_MS = 120;
    var RK_WM_FLASH_OUT_MS = 380;
    var RK_WM_RETURN_MIN_MS = 80;
    var RK_WM_RETURN_MAX_MS = 260;
    var RK_WM_REDUCED_MIN_MS = 850;
    var RK_REFRESH_MAX_MS = 20000;
    // Lapisan ekor/halo aktif (halo lembut tak terklip di kepala + ekor/kepala terang terklip di dalam tubuh huruf)
    var RK_WM_TRAIL_SPECS = [
      { maxFrac: 0.24, arcUnits: 11, clip: false },
      { maxFrac: 0.14, arcUnits: 6.5, clip: false },
      { maxFrac: 0.42, arcUnits: 20, clip: true },
      { maxFrac: 0.24, arcUnits: 11, clip: true },
      { maxFrac: 0.12, arcUnits: 5.5, clip: true },
    ];
    var ptr = null;
    var refreshing = false;
    var queuedRetapRefresh = false;
    var refreshCounter = 0;
    var refreshActive = false;
    var refreshDoneOk = false;
    var refreshStartedAt = 0;
    var wmMode = 'idle';
    var wmProgress = 0;
    var wmInFinale = false;
    var wmFlashStage = '';
    var wmPhaseStart = 0;
    var wmResetDur = RK_WM_FADE_IN_MS;
    var wmReturnFrom = 0;
    var wmReturnDur = RK_WM_RETURN_MIN_MS;
    var wmRafId = null;
    var wmDrawnEls = null;
    var wmTrailEls = null;
    var wmClipPfx = '';
    var wmLastFracs = null;
    var wmLastActiveSeg = -1;
    var wmLastActiveLi = -1;
    var wmLastTrailVis = false;
    var wmFrameWrites = 0;
    var wmFrameTimeSum = 0;
    var wmStyleWritesSum = 0;
    var refreshMinTimer = null;
    var refreshMaxTimer = null;
    var refreshCycleId = 0;
    var cooldownUntil = 0;
    var exitTimer = null;
    var pendingScrollTimer = null;
    var pendingScrollListener = null;

    function rkWmNow() {
      if (typeof window !== 'undefined' && window._rkWmClock && typeof window._rkWmClock.now === 'function') {
        return window._rkWmClock.now();
      }
      if (typeof performance !== 'undefined' && typeof performance.now === 'function') return performance.now();
      return Date.now();
    }

    function rkWmSchedule(fn) {
      if (typeof window !== 'undefined' && window._rkWmClock && typeof window._rkWmClock.raf === 'function') {
        return window._rkWmClock.raf(fn);
      }
      if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(fn);
      return setTimeout(function () { fn(rkWmNow()); }, 16);
    }

    function rkWmCancel(id) {
      if (id == null) return;
      if (typeof window !== 'undefined' && window._rkWmClock && typeof window._rkWmClock.cancelRaf === 'function') {
        window._rkWmClock.cancelRaf(id);
        return;
      }
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
      else clearTimeout(id);
    }

    function rkWmSetTimeout(fn, ms) {
      if (typeof window !== 'undefined' && window._rkWmClock && typeof window._rkWmClock.setTimeout === 'function') {
        return window._rkWmClock.setTimeout(fn, ms);
      }
      return setTimeout(fn, ms);
    }

    function rkWmClearTimeout(id) {
      if (id == null) return;
      if (typeof window !== 'undefined' && window._rkWmClock && typeof window._rkWmClock.clearTimeout === 'function') {
        window._rkWmClock.clearTimeout(id);
        return;
      }
      clearTimeout(id);
    }

    function getWmStrokeNodes() {
      if (wmDrawnEls && wmDrawnEls.length === RK_WM_SEG_CNT && wmDrawnEls[0].isConnected && wmTrailEls && wmTrailEls.length === RK_WM_TRAIL_SPECS.length) {
        return true;
      }
      var shellEl = $('mobile-app-shell');
      if (!shellEl) return false;
      var grp = shellEl.querySelector('svg.mt-wordmark g.mt-wm-strokes');
      var drawn = shellEl.querySelectorAll('svg.mt-wordmark path.mt-wm-drawn');
      var trail = shellEl.querySelectorAll('svg.mt-wordmark path.mt-wm-trail');
      if (!grp || drawn.length !== RK_WM_SEG_CNT || trail.length !== RK_WM_TRAIL_SPECS.length) {
        wmDrawnEls = null;
        wmTrailEls = null;
        return false;
      }
      wmClipPfx = grp.getAttribute('data-wm-clip-pfx') || '';
      wmDrawnEls = drawn;
      wmTrailEls = trail;
      wmLastFracs = new Array(RK_WM_SEG_CNT);
      for (var i = 0; i < RK_WM_SEG_CNT; i++) wmLastFracs[i] = -1;
      wmLastActiveSeg = -1;
      wmLastActiveLi = -1;
      wmLastTrailVis = true;
      return true;
    }

    function applyWmProgress(p) {
      var clamped = p <= 0 ? 0 : (p >= 1 ? 1 : p);
      wmProgress = clamped;
      if (!getWmStrokeNodes()) return 0;
      var st = rkWmStrokeState(clamped, RK_WM_SEGS);
      var fracs = st.fracs;
      var writes = 0;
      for (var i = 0; i < RK_WM_SEG_CNT; i++) {
        var f = fracs[i];
        if (wmLastFracs[i] >= 0 && Math.abs(f - wmLastFracs[i]) <= 1e-5) continue;
        wmLastFracs[i] = f;
        var el = wmDrawnEls[i];
        if (f <= 0.0005) {
          el.style.opacity = '0';
          el.style.strokeDasharray = '0 2';
          el.style.strokeDashoffset = '1';
        } else {
          el.style.opacity = '1';
          el.style.strokeDasharray = '1 2';
          el.style.strokeDashoffset = f >= 0.9995 ? '0' : (1 - f).toFixed(4);
        }
        writes += 1;
      }
      var act = st.activeIdx;
      var sAct = act >= 0 ? fracs[act] : 0;
      if (act >= 0 && sAct > 0.0005) {
        var seg = RK_WM_SEGS[act];
        if (act !== wmLastActiveSeg) {
          for (var t0 = 0; t0 < wmTrailEls.length; t0++) {
            wmTrailEls[t0].setAttribute('d', seg.d);
          }
          wmLastActiveSeg = act;
        }
        if (seg.li !== wmLastActiveLi && wmClipPfx) {
          var clipUrl = 'url(#' + wmClipPfx + seg.li + ')';
          for (var c0 = 0; c0 < wmTrailEls.length; c0++) {
            if (RK_WM_TRAIL_SPECS[c0].clip) wmTrailEls[c0].setAttribute('clip-path', clipUrl);
          }
          wmLastActiveLi = seg.li;
        }
        for (var j = 0; j < wmTrailEls.length; j++) {
          var spec = RK_WM_TRAIL_SPECS[j];
          var rawL = Math.min(spec.maxFrac, spec.arcUnits / seg.len);
          var L = Math.min(sAct, rawL);
          var off = -(sAct - L);
          var tel = wmTrailEls[j];
          tel.style.opacity = '1';
          tel.style.strokeDasharray = L.toFixed(4) + ' 2';
          tel.style.strokeDashoffset = Math.abs(off) < 1e-5 ? '0' : off.toFixed(4);
          writes += 1;
        }
        wmLastTrailVis = true;
      } else if (wmLastTrailVis) {
        for (var h = 0; h < wmTrailEls.length; h++) {
          wmTrailEls[h].style.opacity = '0';
          wmTrailEls[h].style.strokeDasharray = '0 2';
          wmTrailEls[h].style.strokeDashoffset = '0';
          writes += 1;
        }
        wmLastTrailVis = false;
      }
      return writes;
    }

    function setWmMode(mode) {
      wmMode = mode || 'idle';
      var shellEl = $('mobile-app-shell');
      if (!shellEl) return;
      if (mode && mode !== 'idle') shellEl.setAttribute('data-wm-mode', mode);
      else shellEl.removeAttribute('data-wm-mode');
    }

    function wmStopLoop() {
      if (wmRafId != null) {
        rkWmCancel(wmRafId);
        wmRafId = null;
      }
    }

    function clearWmTimers() {
      wmStopLoop();
      rkWmClearTimeout(refreshMinTimer);
      refreshMinTimer = null;
      rkWmClearTimeout(refreshMaxTimer);
      refreshMaxTimer = null;
    }

    function wmStartLoop() {
      if (wmRafId != null) return;
      wmRafId = rkWmSchedule(wmTick);
    }

    function wmTick() {
      wmRafId = null;
      var t0 = rkWmNow();
      var now = t0;
      if (wmMode === 'return') {
        var rt = wmReturnDur > 0 ? Math.min(1, Math.max(0, (now - wmPhaseStart) / wmReturnDur)) : 1;
        var eased = 1 - Math.pow(1 - rt, 3);
        applyWmProgress(wmReturnFrom * (1 - eased));
        if (rt >= 1) {
          applyWmProgress(0);
          setWmMode('idle');
          return;
        }
        wmRafId = rkWmSchedule(wmTick);
        return;
      }
      if (wmMode === 'reset') {
        if (!refreshActive) {
          applyWmProgress(0);
          setWmMode('idle');
          return;
        }
        if (now - wmPhaseStart >= wmResetDur) {
          applyWmProgress(0);
          wmPhaseStart = now;
          wmFrameWrites = 0;
          wmFrameTimeSum = 0;
          wmStyleWritesSum = 0;
          setWmMode('run');
        }
        wmRafId = rkWmSchedule(wmTick);
        return;
      }
      if (wmMode === 'run') {
        if (!refreshActive) {
          applyWmProgress(0);
          setWmMode('idle');
          return;
        }
        var p = RK_WM_PASS_MS > 0 ? Math.min(1, Math.max(0, (now - wmPhaseStart) / RK_WM_PASS_MS)) : 1;
        wmStyleWritesSum += applyWmProgress(p);
        wmFrameWrites += 1;
        wmFrameTimeSum += Math.max(0, rkWmNow() - t0);
        if (p >= 1) {
          if (refreshCounter === 0 && !refreshing && !queuedRetapRefresh) {
            if (refreshDoneOk) {
              var shellEl = $('mobile-app-shell');
              wmInFinale = true;
              wmFlashStage = 'in';
              wmPhaseStart = now;
              setWmMode('finale');
              if (shellEl) {
                shellEl.setAttribute('data-wm-finale', '1');
                shellEl.setAttribute('data-wm-flash', 'in');
              }
              wmRafId = rkWmSchedule(wmTick);
            } else {
              rkSetRefreshIndicator(false);
            }
            return;
          }
          wmResetDur = RK_WM_LOOP_RESET_MS;
          wmPhaseStart = now;
          setWmMode('reset');
          wmRafId = rkWmSchedule(wmTick);
          return;
        }
        wmRafId = rkWmSchedule(wmTick);
        return;
      }
      if (wmMode === 'finale') {
        if (!refreshActive || !wmInFinale) {
          setWmMode('idle');
          return;
        }
        var el = now - wmPhaseStart;
        if (wmFlashStage === 'in' && el >= RK_WM_FLASH_IN_MS) {
          wmFlashStage = 'out';
          var sh = $('mobile-app-shell');
          if (sh) sh.setAttribute('data-wm-flash', 'out');
        }
        if (el >= RK_WM_FLASH_IN_MS + RK_WM_FLASH_OUT_MS) {
          rkSetRefreshIndicator(false);
          return;
        }
        wmRafId = rkWmSchedule(wmTick);
      }
    }

    function updateWmDrag(pullY) {
      if (refreshActive) return;
      if (wmMode !== 'drag' && pullY < WM_DRAG_DEAD_PX) return;
      wmStopLoop();
      if (wmMode !== 'drag') setWmMode('drag');
      var p = Math.min(1, Math.max(0, pullY / PULL_TRIG));
      applyWmProgress(p);
    }

    function startWmReturn(immediate) {
      if (refreshActive) return;
      if (wmMode !== 'drag' && wmMode !== 'return') return;
      var isReduced = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
      if (immediate || isReduced || wmProgress <= 0) {
        wmStopLoop();
        applyWmProgress(0);
        setWmMode('idle');
        return;
      }
      wmReturnFrom = wmProgress;
      wmReturnDur = Math.round(RK_WM_RETURN_MIN_MS + wmProgress * (RK_WM_RETURN_MAX_MS - RK_WM_RETURN_MIN_MS));
      wmPhaseStart = rkWmNow();
      setWmMode('return');
      wmStartLoop();
    }

    function forceStopRefreshIndicator() {
      refreshCycleId += 1;
      cancelPendingScrollRefresh();
      clearGesture();
      refreshing = false;
      queuedRetapRefresh = false;
      refreshCounter = 0;
      rkSetRefreshIndicator(false);
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[RenKeu] Refresh melebihi batas 20 dtk; indikator dihentikan.');
      }
    }

    function rkSetRefreshIndicator(on) {
      var shellEl = $('mobile-app-shell');
      var mainEl = $('m-main');
      var statusEl = $('m-refresh-status');
      var isReduced = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
      if (on) {
        if (refreshActive && wmInFinale) {
          wmStopLoop();
          wmInFinale = false;
          wmFlashStage = '';
          refreshDoneOk = false;
          refreshStartedAt = rkWmNow();
          if (shellEl) {
            shellEl.removeAttribute('data-wm-finale');
            shellEl.removeAttribute('data-wm-flash');
          }
          rkWmClearTimeout(refreshMaxTimer);
          refreshMaxTimer = rkWmSetTimeout(forceStopRefreshIndicator, RK_REFRESH_MAX_MS);
          applyWmProgress(0);
          if (!isReduced) {
            wmResetDur = RK_WM_FADE_IN_MS;
            wmPhaseStart = rkWmNow();
            setWmMode('reset');
            wmStartLoop();
          } else {
            setWmMode('idle');
          }
          return;
        }
        if (!refreshActive) {
          var fromDrag = wmMode === 'drag' && wmProgress > 0;
          wmStopLoop();
          refreshActive = true;
          refreshDoneOk = false;
          wmInFinale = false;
          wmFlashStage = '';
          refreshStartedAt = rkWmNow();
          if (shellEl) {
            shellEl.setAttribute('data-refreshing', '1');
            shellEl.removeAttribute('data-wm-finale');
            shellEl.removeAttribute('data-wm-flash');
          }
          if (mainEl) mainEl.setAttribute('aria-busy', 'true');
          if (statusEl) statusEl.textContent = 'Menyegarkan data';
          rkWmClearTimeout(refreshMaxTimer);
          refreshMaxTimer = rkWmSetTimeout(forceStopRefreshIndicator, RK_REFRESH_MAX_MS);
          if (!isReduced) {
            if (!fromDrag) applyWmProgress(0);
            wmResetDur = RK_WM_FADE_IN_MS;
            wmPhaseStart = rkWmNow();
            setWmMode('reset');
            wmStartLoop();
          } else {
            applyWmProgress(0);
            setWmMode('idle');
          }
        }
        return;
      }
      refreshActive = false;
      refreshDoneOk = false;
      wmInFinale = false;
      wmFlashStage = '';
      clearWmTimers();
      applyWmProgress(0);
      setWmMode('idle');
      if (shellEl) {
        shellEl.removeAttribute('data-refreshing');
        shellEl.removeAttribute('data-wm-finale');
        shellEl.removeAttribute('data-wm-flash');
      }
      if (mainEl) mainEl.removeAttribute('aria-busy');
      if (statusEl) statusEl.textContent = '';
    }
    if (typeof window !== 'undefined') {
      window.rkSetRefreshIndicator = rkSetRefreshIndicator;
      window.RK_WM_PASS_MS = RK_WM_PASS_MS;
      window._rkWmState = function () {
        return {
          mode: wmMode,
          p: wmProgress,
          active: refreshActive,
          finale: wmInFinale,
          raf: wmRafId != null,
          frameWrites: wmFrameWrites,
          avgFrameMs: wmFrameWrites > 0 ? Number((wmFrameTimeSum / wmFrameWrites).toFixed(4)) : 0,
          avgStyleWrites: wmFrameWrites > 0 ? Number((wmStyleWritesSum / wmFrameWrites).toFixed(2)) : 0,
        };
      };
    }

    function getScrollY() {
      var mm = $('m-main');
      var mTop = mm ? mm.scrollTop : 0;
      var wTop = (typeof window !== 'undefined' ? (window.scrollY || 0) : 0) ||
        (typeof document !== 'undefined' && document.documentElement ? document.documentElement.scrollTop : 0) ||
        (typeof document !== 'undefined' && document.body ? document.body.scrollTop : 0);
      return Math.max(mTop || 0, wTop || 0);
    }

    function hasOpenOverlay() {
      if (typeof _rkForceUpdateActive !== 'undefined' && (_rkForceUpdateActive || _rkForceUpdateLocked)) return true;
      if (root.querySelector('.mob-shell.m-fs-open, .mob-shell.m-fab-open')) return true;
      if (root.querySelector('.m-fs-view.open, .m-fs-view.is-open, #m-kas-spotlight.is-open, #m-sheet-nfc-emoney.open, #m-nfc-backdrop.open, #m-sheet-catat-scan.open, #m-sheet-catat-voice.open, #m-sheet-bf-quick.open, #m-sheet-bf-cats.open, #m-sheet-bf-cycle.open, #m-apk-wheel-cal.open, #m-apk-numpad.is-open, .entry-overlay:not([hidden])')) return true;
      var fsViews = root.querySelectorAll('.m-fs-view:not([hidden])');
      for (var fi = 0; fi < fsViews.length; fi++) {
        var fv = fsViews[fi];
        if (fv.classList.contains('open') || fv.classList.contains('is-open') || fv.offsetWidth > 0 || fv.offsetHeight > 0) return true;
      }
      return !!document.querySelector('#m-acct-popover.open, #m-notif-popover.open, #mobile-app-shell .modal-backdrop.open, #cf:not([hidden]), #lg:not([hidden]), .modal:not([hidden]), #mobile-app-shell .mcal-pop.open, #mobile-app-shell .picker-popover.open, #mobile-app-shell .mselect.open');
    }

    function isExcludedTarget(t) {
      if (!t || !t.closest) return true;
      if (!t.closest('.mob-shell')) return true;
      if (t.closest('.mob-bottom-nav, input, textarea, select, [contenteditable], .modal-backdrop.open, .modal:not([hidden]), .acct-popover.open, .notif-popover.open, .phone-os-notif.show, .mcal-pop.open, .picker-popover.open, .mselect.open .mselect-menu, .ms-body, .m-fs-view, .m-fsc-scroll, .m-bf-scroll, .m-fsp-body, .m-trf-scroll, .m-fsah-chips, #m-sheet-nfc-emoney, #m-nfc-backdrop, .m-nfc-sheet, #m-kas-spotlight, .entry-overlay, #m-apk-wheel-cal, #m-apk-numpad')) return true;
      var cur = t;
      var shellEl = root.querySelector('.mob-shell') || root;
      var mainEl = $('m-main');
      while (cur && cur !== shellEl && cur !== mainEl && cur !== document.body) {
        if (cur.scrollTop > TOP_TOLERANCE_PX && cur.scrollHeight > cur.clientHeight + 1) return true;
        cur = cur.parentElement;
      }
      return false;
    }

    var hdrSnapTimer = null;

    function isRincianPtrTab() {
      return (MOB_STATE.tab || 'rincian') === 'rincian';
    }

    function setRincianHdrPull(pullY, mode) {
      var ms = root.querySelector('.mob-shell');
      if (!ms) return;
      clearTimeout(hdrSnapTimer);
      hdrSnapTimer = null;
      if (!isRincianPtrTab() || mode === 'clear') {
        ms.removeAttribute('data-ptr-pull');
        ms.classList.remove('is-ptr-snapping');
        ms.style.removeProperty('--ptr-hdr-y');
        return;
      }
      var yPx = Math.min(64, Math.max(0, pullY * 0.72));
      if (mode === 'snap') {
        ms.removeAttribute('data-ptr-pull');
        var reduced = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
        if (reduced || parseFloat(ms.style.getPropertyValue('--ptr-hdr-y') || '0') <= 0) {
          ms.classList.remove('is-ptr-snapping');
          ms.style.removeProperty('--ptr-hdr-y');
          return;
        }
        ms.classList.add('is-ptr-snapping');
        ms.style.setProperty('--ptr-hdr-y', '0.0px');
        hdrSnapTimer = setTimeout(function () {
          hdrSnapTimer = null;
          if (!ms || !ms.isConnected) return;
          ms.classList.remove('is-ptr-snapping');
          ms.style.removeProperty('--ptr-hdr-y');
        }, 290);
        return;
      }
      ms.classList.remove('is-ptr-snapping');
      ms.setAttribute('data-ptr-pull', '1');
      ms.style.setProperty('--ptr-hdr-y', yPx.toFixed(1) + 'px');
    }

    function setPtrVars(ind, yPx, op, rotDeg, sc) {
      if (!ind) return;
      ind.style.setProperty('--ptr-y', yPx.toFixed(1) + 'px');
      ind.style.setProperty('--ptr-op', String(op));
      ind.style.setProperty('--ptr-rot', rotDeg.toFixed(0) + 'deg');
      ind.style.setProperty('--ptr-sc', String(sc));
    }

    function positionUnderHeader(ind) {
      var hdr = document.querySelector('#mobile-app-shell .apk-header-block');
      var topPx = hdr && hdr.offsetHeight ? hdr.offsetHeight : (MOB_STATE.tab === 'rincian' ? 276 : 54);
      if (ind) ind.style.setProperty('--ptr-top', topPx + 'px');
    }

    function resetVisual(cls) {
      if (isRincianPtrTab()) {
        setRincianHdrPull(0, cls ? 'snap' : 'clear');
      } else {
        setRincianHdrPull(0, 'clear');
      }
      var ind = $('m-ptr-ind');
      clearTimeout(exitTimer);
      if (!ind) return;
      ind.classList.remove('is-snapping', 'is-exiting');
      if (cls && !isRincianPtrTab()) ind.classList.add(cls);
      setPtrVars(ind, -48, 0, 0, 0.8);
      if (cls && !isRincianPtrTab()) {
        exitTimer = setTimeout(function () {
          if (ind && ind.isConnected) ind.classList.remove(cls);
        }, cls === 'is-exiting' ? 210 : 290);
      }
    }

    function cancelPendingScrollRefresh() {
      if (pendingScrollTimer) { clearTimeout(pendingScrollTimer); pendingScrollTimer = null; }
      if (pendingScrollListener) {
        var mm = $('m-main');
        if (mm) mm.removeEventListener('scroll', pendingScrollListener);
        if (typeof window !== 'undefined') window.removeEventListener('scroll', pendingScrollListener);
        pendingScrollListener = null;
      }
    }

    function canStartRefresh() {
      if (_rkForceUpdateActive || _rkForceUpdateLocked) return false;
      if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return false;
      if (refreshing || pendingScrollTimer || Date.now() < cooldownUntil) return false;
      if (hasOpenOverlay()) return false;
      return true;
    }

    function detachActiveMove() {
      root.removeEventListener('touchmove', onActiveMove, { passive: false });
      root.removeEventListener('touchend', onActiveEnd);
      root.removeEventListener('touchcancel', onActiveCancel);
    }

    function clearGesture() {
      ptr = null;
      detachActiveMove();
    }

    function finishRefresh(msg, fromRetap, cid, ok) {
      if (cid != null && cid !== refreshCycleId) return;
      cancelPendingScrollRefresh();
      clearGesture();
      if (ok === false) {
        refreshCounter = 0;
        refreshing = false;
        queuedRetapRefresh = false;
        cooldownUntil = fromRetap ? 0 : (Date.now() + 1000);
        if (msg) showMobToast(msg);
        rkSetRefreshIndicator(false);
        return;
      }
      refreshCounter = Math.max(0, refreshCounter - 1);
      refreshing = false;
      if (queuedRetapRefresh) {
        queuedRetapRefresh = false;
        if ((typeof getShellMode !== 'function' || getShellMode() === 'mobile-app') && !hasOpenOverlay()) {
          runRefresh(true);
          return;
        }
      }
      cooldownUntil = fromRetap ? 0 : (Date.now() + 1000);
      if (msg) showMobToast(msg);
      if (refreshCounter === 0 && refreshActive) {
        refreshDoneOk = true;
        var isReduced = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
        if (isReduced) {
          var elapsed = rkWmNow() - refreshStartedAt;
          var remain = RK_WM_REDUCED_MIN_MS - elapsed;
          if (remain > 0) {
            rkWmClearTimeout(refreshMinTimer);
            refreshMinTimer = rkWmSetTimeout(function () {
              refreshMinTimer = null;
              if (refreshCounter === 0 && !refreshing && !queuedRetapRefresh) {
                rkSetRefreshIndicator(false);
              }
            }, remain);
          } else {
            rkSetRefreshIndicator(false);
          }
        }
      }
    }

    function runRefresh(fromRetap) {
      refreshing = true;
      refreshCounter += 1;
      refreshDoneOk = false;
      var cid = refreshCycleId;
      rkWmClearTimeout(refreshMinTimer);
      refreshMinTimer = null;
      resetVisual('is-exiting');
      rkSetRefreshIndicator(true);
      function safeRefreshRender() {
        if (typeof renderMobileApp !== 'function') return;
        _rkInRefreshRender = true;
        try { renderMobileApp(); } finally { _rkInRefreshRender = false; }
      }
      var hasCloud = typeof sb !== 'undefined' && sb && typeof sbUser !== 'undefined' && sbUser && typeof pull === 'function';
      var isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (hasCloud && isOffline) {
        safeRefreshRender();
        finishRefresh('Offline. Menampilkan data lokal.', fromRetap, cid, true);
        return;
      }
      if (hasCloud) {
        var beforeSig = typeof dsig === 'function' ? dsig() : '';
        Promise.resolve(pull()).then(function () {
          if (cid !== refreshCycleId) return;
          if (typeof window !== 'undefined' && window._rkLastPullOk === false) {
            finishRefresh('Gagal sinkron: ' + (window._rkLastPullErr || 'koneksi'), fromRetap, cid, false);
            return;
          }
          safeRefreshRender();
          var afterSig = typeof dsig === 'function' ? dsig() : '';
          if (afterSig !== beforeSig && typeof renderMobCharts === 'function') renderMobCharts();
          finishRefresh('Data tersinkron', fromRetap, cid, true);
        }).catch(function () {
          finishRefresh('Gagal sinkron. Periksa koneksi internet.', fromRetap, cid, false);
        });
        return;
      }
      safeRefreshRender();
      finishRefresh('Data diperbarui', fromRetap, cid, true);
    }

    function onActiveMove(e) {
      if (!ptr || !e.touches || !e.touches.length) {
        clearGesture();
        startWmReturn(true);
        return;
      }
      if ((typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') || getScrollY() > TOP_TOLERANCE_PX) {
        if (ptr.locked) resetVisual('is-snapping');
        clearGesture();
        startWmReturn(true);
        return;
      }
      var dx = e.touches[0].clientX - ptr.startX;
      var dy = e.touches[0].clientY - ptr.startY;
      if (!ptr.locked) {
        if (Math.hypot(dx, dy) < LOCK_PX) return;
        if (dy <= 0 || Math.abs(dx) >= dy) {
          clearGesture();
          return;
        }
        ptr.locked = true;
        if (!isRincianPtrTab()) {
          var ind0 = $('m-ptr-ind');
          if (ind0) {
            positionUnderHeader(ind0);
            ind0.classList.remove('is-snapping', 'is-exiting');
          }
        }
      }
      // preventDefault hanya dipanggil saat gestur sudah terkunci sebagai tarikan bawah dari posisi scroll 0
      if (e.cancelable) e.preventDefault();
      var pullY = Math.min(PULL_MAX, Math.max(0, dy * 0.5));
      ptr.pullY = pullY;
      var nowArmed = pullY >= PULL_TRIG;
      if (nowArmed && !ptr.armed) {
        ptr.armed = true;
        rkHaptic('arm');
      } else if (!nowArmed && ptr.armed) {
        ptr.armed = false;
      }
      if (isRincianPtrTab()) {
        setRincianHdrPull(pullY, 'drag');
      } else {
        var ratio = Math.min(1, pullY / PULL_TRIG);
        setPtrVars($('m-ptr-ind'), pullY - 46, Math.min(1, ratio * 1.15), ratio * 180, 0.8 + ratio * 0.2);
      }
      updateWmDrag(pullY);
    }

    function endPtr(cancelled) {
      if (!ptr) {
        detachActiveMove();
        return;
      }
      var cur = ptr;
      clearGesture();
      if (!cur.locked) {
        if (!refreshActive && wmMode === 'drag') startWmReturn(true);
        return;
      }
      if (!cancelled && cur.pullY >= PULL_TRIG) {
        rkHaptic('refresh');
        runRefresh(false);
      } else {
        resetVisual('is-snapping');
        startWmReturn(cancelled);
      }
    }

    function onActiveEnd() { endPtr(false); }
    function onActiveCancel() { endPtr(true); }

    window.rkMobRefresh = function (opts) {
      if (_rkForceUpdateActive || _rkForceUpdateLocked) return false;
      var isRetap = !!(opts && opts.fromRetap);
      if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return false;
      if (hasOpenOverlay()) return false;
      if (isRetap) {
        if (pendingScrollTimer) return true;
        if (refreshing) {
          queuedRetapRefresh = true;
          return true;
        }
      } else {
        if (!canStartRefresh()) return false;
      }
      var sy = getScrollY();
      if (sy <= TOP_TOLERANCE_PX) {
        runRefresh(isRetap);
        return true;
      }
      var startTab = MOB_STATE.tab;
      var red = typeof rkIsReducedMotion === 'function' && rkIsReducedMotion();
      var mm = $('m-main');
      if (red) {
        if (mm) mm.scrollTop = 0;
        if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
        runRefresh(isRetap);
        return true;
      }
      refreshing = true;
      var started = false;
      var proceed = function () {
        if (started) return;
        started = true;
        cancelPendingScrollRefresh();
        if (MOB_STATE.tab !== startTab) { refreshing = false; queuedRetapRefresh = false; return; }
        runRefresh(isRetap);
      };
      if (mm && mm.scrollTop > TOP_TOLERANCE_PX) {
        if (typeof mm.scrollTo === 'function') mm.scrollTo({ top: 0, behavior: 'smooth' });
        else mm.scrollTop = 0;
      }
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      pendingScrollListener = function () {
        if (getScrollY() <= TOP_TOLERANCE_PX) proceed();
      };
      if (mm) mm.addEventListener('scroll', pendingScrollListener, { passive: true });
      if (typeof window !== 'undefined') window.addEventListener('scroll', pendingScrollListener, { passive: true });
      pendingScrollTimer = setTimeout(proceed, getScrollY() <= TOP_TOLERANCE_PX ? 60 : 340);
      return true;
    };

    window._rkPtrReset = function () {
      refreshCycleId += 1;
      cancelPendingScrollRefresh();
      clearGesture();
      refreshing = false;
      queuedRetapRefresh = false;
      refreshCounter = 0;
      cooldownUntil = 0;
      resetVisual('');
      rkSetRefreshIndicator(false);
    };

    root.addEventListener('touchstart', function (e) {
      clearGesture();
      if (!canStartRefresh()) return;
      if (!e.touches || e.touches.length !== 1) return;
      if (getScrollY() > TOP_TOLERANCE_PX) return;
      if (isExcludedTarget(e.target)) return;
      ptr = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        pullY: 0,
        locked: false,
        armed: false,
      };
      root.addEventListener('touchmove', onActiveMove, { passive: false });
      root.addEventListener('touchend', onActiveEnd, { passive: true });
      root.addEventListener('touchcancel', onActiveCancel, { passive: true });
    }, { passive: true });
  })();
  if (typeof document !== 'undefined' && !document._rkMobDocNotifBound) {
    document._rkMobDocNotifBound = true;
    document.addEventListener('click', function (e) {
      if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return;
      var mp = $('m-notif-popover');
      if (mp && mp.classList.contains('open') && !e.target.closest('#m-notif-popover') && !e.target.closest('#m-btn-notif')) {
        mp.classList.remove('open');
        if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      }
      var ap = $('m-acct-popover');
      if (ap && ap.classList.contains('open') && !e.target.closest('#m-acct-popover') && !e.target.closest('#m-acct-btn')) {
        ap.classList.remove('open');
        if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (typeof getShellMode === 'function' && getShellMode() !== 'mobile-app') return;
      if (_rkForceUpdateActive || _rkForceUpdateLocked) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      var calBdEsc = $('m-cal-sheet-backdrop');
      if (calBdEsc && calBdEsc.classList.contains('open')) {
        mobCloseCalSheet(true);
        return;
      }
      var openCalPop = document.querySelector('#mobile-app-shell .picker-popover.open');
      if (openCalPop) {
        mobCloseCalPopover(openCalPop);
        return;
      }
      var mp = $('m-notif-popover');
      if (mp && mp.classList.contains('open')) {
        mp.classList.remove('open');
        if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      }
      var ap = $('m-acct-popover');
      if (ap && ap.classList.contains('open')) {
        ap.classList.remove('open');
        if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
      }
      if ($('m-sheet-actual') && $('m-sheet-actual').classList.contains('open')) {
        mobCloseSheet('m-sheet-actual');
      }
    });
  }
  if (!root._rkForceUpdGuardBound) {
    root._rkForceUpdGuardBound = true;
    var guardForceUpdEv = function (e) {
      if (!_rkForceUpdateActive && !_rkForceUpdateLocked) return;
      var t = e.target;
      if (_rkForceUpdateActive) {
        if (t && t.closest && t.closest('#m-fupd-dialog')) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (_rkForceUpdateLocked) {
        if (e.type === 'wheel' || e.type === 'touchmove') {
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        if (t && t.closest && t.closest('#m-card-settings-update')) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    ['click', 'pointerdown', 'touchstart'].forEach(function (evName) {
      root.addEventListener(evName, guardForceUpdEv, true);
    });
    ['wheel', 'touchmove'].forEach(function (evName) {
      root.addEventListener(evName, guardForceUpdEv, { capture: true, passive: false });
    });
  }
  root.addEventListener('pointerdown', function (e) {
    if (typeof rkIsReducedMotion === 'function' && rkIsReducedMotion()) return;
    if (e.button && e.button !== 0) return;
    var host = e.target && e.target.closest ? e.target.closest('.btn, .list-row, .cat-bento-card, .p-chip, .m-scen-card') : null;
    if (!host || host.disabled || host.classList.contains('ico-btn') || host.classList.contains('av-btn') || host.classList.contains('seg-btn')) return;
    host.classList.add('rk-ripple-host');
    var rect = typeof host.getBoundingClientRect === 'function' ? host.getBoundingClientRect() : { left: 0, top: 0, width: 64, height: 44 };
    var w = rect.width || 64, h = rect.height || 44;
    var x = typeof e.clientX === 'number' && rect.width ? (e.clientX - rect.left) : w / 2;
    var y = typeof e.clientY === 'number' && rect.height ? (e.clientY - rect.top) : h / 2;
    var size = Math.max(w, h) * 2.2;
    var clip = document.createElement('span');
    clip.className = 'rk-ripple-clip';
    var wave = document.createElement('span');
    wave.className = 'rk-ripple';
    wave.style.width = size + 'px';
    wave.style.height = size + 'px';
    wave.style.left = x + 'px';
    wave.style.top = y + 'px';
    clip.appendChild(wave);
    host.appendChild(clip);
    var cleanRipple = function () { if (clip.parentNode) clip.parentNode.removeChild(clip); };
    wave.addEventListener('animationend', cleanRipple, { once: true });
    setTimeout(cleanRipple, 500);
  }, { passive: true });
  root.addEventListener('touchstart', function (e) {
    if (!e.target.closest('#m-cf-wrap')) dismissMobCfOverlay();
  }, { passive: true });
  // Bottom Sheet Drag-to-Dismiss (#6)
  if (!root._sheetDragBound) {
    root._sheetDragBound = true;
    var shDrag = null;
    function hasScrollableAncestor(target, sheet) {
      var el = target && target.nodeType === 1 ? target : (target && target.parentElement);
      while (el && el !== sheet) {
        var cs = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(el) : null;
        var oy = cs ? cs.overflowY : '';
        var isScrollable = oy === 'auto' || oy === 'scroll' || oy === 'overlay';
        if (isScrollable && el.scrollHeight > el.clientHeight + 2 && el.scrollTop > 2) return true;
        el = el.parentElement;
      }
      return false;
    }
    root.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      var sheet = e.target.closest('.modal-backdrop.open .modal-sheet');
      if (!sheet) return;
      var fromHandle = !!e.target.closest('.ms-handle, .ms-head, .m-bf-sh-handle, .m-bf-sh-hd, .m-bf-qsh-hd, .m-nfc-handle, .m-nfc-hd');
      if (e.target.closest('input, textarea, select, .chart-stage')) return;
      if (!fromHandle && e.target.closest('svg')) return;
      var bdEl = sheet.closest('.modal-backdrop');
      if (bdEl) clearTimeout(bdEl._mSnapT);
      var bodyEl = sheet.querySelector('.ms-body');
      if (!fromHandle && (hasScrollableAncestor(e.target, sheet) || (bodyEl && bodyEl.scrollTop > 2))) return;
      shDrag = {
        bd: bdEl,
        sheet: sheet,
        body: bodyEl,
        fromHandle: fromHandle,
        sx: e.touches[0].clientX,
        sy: e.touches[0].clientY,
        t0: Date.now(),
        dy: 0,
        locked: null,
      };
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!shDrag || !e.touches || !e.touches[0]) return;
      var t0 = e.touches[0],
        dx = t0.clientX - shDrag.sx,
        dy = t0.clientY - shDrag.sy;
      if (shDrag.locked === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy) || dy < 0 || (!shDrag.fromHandle && (hasScrollableAncestor(e.target, shDrag.sheet) || (shDrag.body && shDrag.body.scrollTop > 2)))) {
          shDrag = null;
          return;
        }
        shDrag.locked = 'v';
        shDrag.bd.classList.add('is-dragging');
      }
      if (shDrag.locked === 'v') {
        if (e.cancelable) e.preventDefault();
        shDrag.dy = Math.max(0, dy);
        var h = shDrag.sheet.offsetHeight || 400;
        shDrag.sheet.style.transform = 'translateY(' + shDrag.dy.toFixed(1) + 'px)';
        shDrag.bd.style.opacity = String(Math.max(0.15, 1 - shDrag.dy / (h * 1.15)));
      }
    }, { passive: false });
    var finishSheetDrag = function () {
      if (!shDrag) return;
      var st = shDrag;
      shDrag = null;
      if (st.locked !== 'v') return;
      st.bd.classList.remove('is-dragging');
      var h = st.sheet.offsetHeight || 400;
      var dt = Math.max(1, Date.now() - st.t0);
      var vy = st.dy / dt;
      if (st.dy > Math.min(130, h * 0.28) || (st.dy > 55 && vy > 0.6)) {
        mobCloseSheet(st.bd.id);
      } else {
        st.sheet.style.transition = 'transform var(--dur-sheet-snap) var(--ease-spring)';
        st.bd.style.transition = 'opacity var(--dur-sheet-snap) var(--ease-out)';
        st.sheet.style.transform = 'translateY(0)';
        st.bd.style.opacity = '';
        clearTimeout(st.bd._mSnapT);
        st.bd._mSnapT = setTimeout(function () {
          st.sheet.style.transform = '';
          st.sheet.style.transition = '';
          st.bd.style.transition = '';
        }, 310);
      }
    };
    root.addEventListener('touchend', finishSheetDrag);
    root.addEventListener('touchcancel', finishSheetDrag);
  }
  root.addEventListener('click', function (e) {
    if (!e.target.closest('#m-cf-wrap')) dismissMobCfOverlay();
    if (!e.target.closest('#m-notif-popover') && !e.target.closest('#m-btn-notif')) {
      if ($('m-notif-popover')) {
        $('m-notif-popover').classList.remove('open');
        if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      }
    }
    if (!e.target.closest('#m-acct-popover') && !e.target.closest('#m-acct-btn')) {
      if ($('m-acct-popover') && $('m-acct-popover').classList.contains('open')) {
        $('m-acct-popover').classList.remove('open');
        if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
      }
    }
    if (e.target.closest('#m-fupd-no')) {
      e.stopPropagation();
      rkForceCloseApk();
      return;
    }
    if (e.target.closest('#m-fupd-yes')) {
      e.stopPropagation();
      rkEnterForceUpdateLock();
      return;
    }
    if (!e.target.closest('.picker-wrap') && !e.target.closest('.picker-popover')) {
      mobCloseAllCalPopovers();
    }
    if (!e.target.closest('.mselect')) {
      root.querySelectorAll('.mselect.open').forEach(function (ms) {
        ms.classList.remove('open');
        var tr = ms.querySelector('.mselect-trigger');
        if (tr) tr.setAttribute('aria-expanded', 'false');
      });
    }
    var mcatTrig = e.target.closest('#m-kas-cat-trig');
    if (mcatTrig) {
      e.stopPropagation();
      var msWrap = $('m-kas-cat-ms');
      if (msWrap) {
        var willOpen = !msWrap.classList.contains('open');
        msWrap.classList.toggle('open', willOpen);
        mcatTrig.setAttribute('aria-expanded', String(willOpen));
      }
      return;
    }
    var mcatOpt = e.target.closest('[data-mcatval]');
    if (mcatOpt) {
      var fltSel = $('m-kas-flt-cat'), msWrap2 = $('m-kas-cat-ms'), tr2 = $('m-kas-cat-trig');
      if (fltSel) fltSel.value = mcatOpt.getAttribute('data-mcatval') || 'all';
      if (msWrap2) msWrap2.classList.remove('open');
      if (tr2) tr2.setAttribute('aria-expanded', 'false');
      renderMobKas();
      return;
    }
    if (e.target && (e.target.id === 'm-cal-sheet-backdrop' || e.target.closest('[data-mcal-close]'))) {
      e.stopPropagation();
      mobCloseCalSheet(true);
      return;
    }
    var mcalT = e.target.closest('[data-mcal-trig]');
    if (mcalT) {
      if (mcalT.disabled) return;
      e.stopPropagation();
      var cid = mcalT.getAttribute('data-mcal-trig'), inpC = $(cid);
      if (inpC && inpC.hasAttribute('data-pk-sheet')) {
        mobOpenCalSheet(cid, mcalT);
        return;
      }
      var popC = $(cid + '-cal');
      var wasOpen = !!(popC && popC.classList.contains('open'));
      mobCloseAllCalPopovers();
      if (popC && !wasOpen) {
        mobDrawCal(cid);
        mobPositionCalPopover(popC, mcalT);
        popC.classList.add('open');
      }
      return;
    }
    var mcalMv = e.target.closest('[data-mcal-mv]');
    if (mcalMv) {
      e.stopPropagation();
      if (mcalMv.disabled) return;
      var ps = mcalMv.getAttribute('data-mcal-mv').split('|'), idM = ps[0], cv = MOB_CAL_VIEW[idM];
      if (cv) {
        if (idM === 'm-kas-date' || idM === 'm-item-start') {
          var ayM = (typeof S !== 'undefined' && S && S.year) ? +S.year : cv.y;
          cv.y = ayM;
          cv.m = Math.max(0, Math.min(11, cv.m + (+ps[1])));
        } else {
          cv.m += +ps[1];
          if (cv.m < 0) { cv.m = 11; cv.y--; }
          if (cv.m > 11) { cv.m = 0; cv.y++; }
        }
        var calBdMv = $('m-cal-sheet-backdrop');
        if (calBdMv && calBdMv.classList.contains('open') && calBdMv.getAttribute('data-cal-for') === idM) {
          mobDrawCalSheet(idM);
        } else {
          mobDrawCal(idM);
          var popMv = $(idM + '-cal');
          if (popMv && popMv.classList.contains('is-cal-portal') && popMv._rkTrigEl) {
            mobPositionCalPopover(popMv, popMv._rkTrigEl);
          }
        }
      }
      return;
    }
    var mcalPk = e.target.closest('[data-mcal-pick]');
    if (mcalPk) {
      e.stopPropagation();
      if (mcalPk.disabled) return;
      var p2 = mcalPk.getAttribute('data-mcal-pick').split('|');
      mobSetDateVal(p2[0], p2[1]);
      var calBdPk = $('m-cal-sheet-backdrop');
      if (calBdPk && calBdPk.classList.contains('open') && calBdPk.getAttribute('data-cal-for') === p2[0]) {
        mobCloseCalSheet(true);
      } else if ($(p2[0] + '-cal')) {
        mobCloseCalPopover($(p2[0] + '-cal'));
      }
      if (p2[0] === 'm-it-day' && typeof tripSetFieldError === 'function') {
        tripSetFieldError('m-it-day-err', $('m-it-day-trig'), '', true);
      }
      if ((p2[0] === 'm-bk-start' || p2[0] === 'm-bk-end') && typeof tripSetFieldError === 'function') {
        tripSetFieldError('m-bk-date-err', [$('m-bk-start-trig'), $('m-bk-end-trig')], '', true);
      }
      return;
    }
    var bd = e.target.classList && e.target.classList.contains('modal-backdrop') ? e.target : null;
    if (bd) { e.stopPropagation(); mobCloseSheet(bd.id); return; }
    var cls = e.target.closest('[data-mclose]');
    if (cls) { mobCloseSheet(cls.getAttribute('data-mclose')); return; }

    var pf = e.target.closest('[data-mpframe]');
    if (pf) { setMobPhoneFrame(pf.getAttribute('data-mpframe')); return; }
    if (e.target.closest('#m-bar-theme-btn') || e.target.closest('#m-menu-theme')) {
      var fromMenuTheme = !!e.target.closest('#m-menu-theme');
      if (fromMenuTheme) mobCloseSheet('m-sheet-more');
      if ($('thm')) $('thm').click();
      renderMobMetaMenus();
      return;
    }
    if (e.target.closest('#m-btn-notif-activate')) {
      if (isMobNotifOsActive()) {
        if (typeof rkSetNotifReset === 'function') rkSetNotifReset(true);
        MOB_STATE.notifEnabled = false;
        if (typeof syncNotifBtn === 'function') syncNotifBtn();
        renderMobSettings();
        renderMobNotifPopover();
        showMobToast('Izin notifikasi direset.');
      } else {
        if (typeof rkSetNotifReset === 'function') rkSetNotifReset(false);
        MOB_STATE.notifEnabled = true;
        if (typeof requestNotifPermission === 'function') requestNotifPermission();
        else { renderMobSettings(); renderMobNotifPopover(); }
      }
      return;
    }
    if (e.target.closest('#m-bar-notif-btn') || e.target.closest('#m-btn-test-notif') || e.target.closest('#m-pop-preview')) {
      triggerMobPhoneBarNotif(true);
      if (e.target.closest('#m-btn-test-notif') && typeof requestNotifPermission === 'function') requestNotifPermission();
      return;
    }
    if (e.target.closest('#m-pon-close')) { dismissMobOsNotif(0); return; }
    if (e.target.closest('#m-pon-set') || e.target.closest('#m-pop-to-set') || e.target.closest('#m-pop-enable-os')) {
      var toNotifCard = !!e.target.closest('#m-pop-enable-os');
      dismissMobOsNotif(0);
      if ($('m-notif-popover')) {
        $('m-notif-popover').classList.remove('open');
        if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      }
      switchMobileTab('settings');
      var msReset = document.querySelector('#mobile-app-shell .mob-shell');
      if (msReset) { msReset.scrollTop = 0; msReset.scrollLeft = 0; }
      if (toNotifCard) {
        setTimeout(function () { rkScrollMobMainTo($('m-card-settings-notif')); }, 40);
      }
      return;
    }
    if (e.target.closest('#m-pon-paid')) {
      if (MOB_BANNER_DUE) {
        var yrKey = MOB_BANNER_DUE.year;
        if (ALL.data[yrKey]) {
          ALL.data[yrKey].paid[MOB_BANNER_DUE.key] = 1;
          delete ALL.data[yrKey].skip[MOB_BANNER_DUE.key];
          save();
          syncUI();
          showMobToast(MOB_BANNER_DUE.it.name + ' lunas');
        }
      }
      dismissMobOsNotif(0);
      return;
    }

    if (e.target.closest('#m-btn-privacy')) {
      var nextPriv = !(document.body && document.body.classList.contains('privacy-mode'));
      if (typeof rkApplyPrivacyMode === 'function') {
        rkApplyPrivacyMode(nextPriv);
      } else if (document.body) {
        document.body.classList.toggle('privacy-mode', nextPriv);
        document.body.classList.toggle('privacy-on', nextPriv);
        if (nextPriv && typeof rkCancelAllCountUps === 'function') rkCancelAllCountUps();
        try { localStorage.setItem('rk-privacy', nextPriv ? '1' : '0'); } catch (err) {}
        syncMobileCloudUI();
      }
      return;
    }
    if (e.target.closest('#m-btt-btn')) {
      var mmB = $('m-main'), beh = (typeof rkIsReducedMotion === 'function' && rkIsReducedMotion()) ? 'auto' : 'smooth';
      if (mmB && typeof mmB.scrollTo === 'function') mmB.scrollTo({ top: 0, behavior: beh });
      else if (mmB) mmB.scrollTop = 0;
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: beh });
      return;
    }
    if (e.target.closest('#m-btn-notif')) {
      if ($('m-acct-popover')) $('m-acct-popover').classList.remove('open');
      if (typeof rkTriggerBell === 'function') rkTriggerBell(e.target.closest('#m-btn-notif'));
      renderMobNotifPopover();
      var pop = $('m-notif-popover');
      if (pop) pop.classList.toggle('open');
      if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      return;
    }

    if (e.target.closest('#m-acct-btn')) {
      renderMobMetaMenus();
      if ($('m-notif-popover')) $('m-notif-popover').classList.remove('open');
      var aPop = $('m-acct-popover');
      if (aPop) aPop.classList.toggle('open');
      if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      return;
    }
    if (e.target.closest('#m-menu-acct') || e.target.closest('#m-set-open-acct')) {
      if ($('m-acct-popover')) {
        $('m-acct-popover').classList.remove('open');
        if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
      }
      mobCloseSheet('m-sheet-more');
      openMobAcctSheet();
      return;
    }
    if (e.target.closest('#m-lg-google')) { if (typeof authGoogle === 'function') authGoogle(); else showMobToast('Login Google belum tersedia saat mode lokal/offline.'); return; }
    if (e.target.closest('#m-acct-sync-now')) { if (typeof pull === 'function') pull(); mobCloseSheet('m-sheet-acct'); return; }
    if (e.target.closest('#m-acct-logout')) {
      var outBtn = e.target.closest('#m-acct-logout');
      if (outBtn) { outBtn.disabled = true; outBtn.textContent = 'Keluar...'; }
      var doOut = typeof rkSignOut === 'function'
        ? rkSignOut()
        : (typeof sb !== 'undefined' && sb && sb.auth ? Promise.resolve(sb.auth.signOut({ scope: 'local' })).catch(function () {}) : Promise.resolve());
      Promise.resolve(doOut).then(function () {
        mobCloseSheet('m-sheet-acct');
        showMobToast('Keluar dari akun.');
      });
      return;
    }
    if (e.target.closest('#m-lg-in')) {
      var em = ($('m-lg-email') && $('m-lg-email').value || '').trim(), pw = $('m-lg-pass') && $('m-lg-pass').value || '';
      if (!em || pw.length < 6) {
        if ($('m-lg-err')) $('m-lg-err').textContent = 'Isi email dan password (min 6 karakter).';
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid(!em ? $('m-lg-email') : $('m-lg-pass'));
        return;
      }
      sb.auth.signInWithPassword({ email: em, password: pw }).then(function (r) {
        if (r.error) { if ($('m-lg-err')) $('m-lg-err').textContent = r.error.message; return; }
        mobCloseSheet('m-sheet-acct');
      });
      return;
    }

    if (e.target.closest('#m-top-yr-pill') || e.target.closest('#m-yr-btn-center') || e.target.closest('#m-fab-add')) {
      if ($('m-acct-popover')) {
        $('m-acct-popover').classList.remove('open');
        if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
      }
      openMobPeriodeSheet();
      return;
    }
    if (e.target.closest('#m-btn-more')) { renderMobMetaMenus(); mobOpenSheet('m-sheet-more'); return; }
    if (e.target.closest('#m-menu-backup')) { mobCloseSheet('m-sheet-more'); mobOpenSheet('m-sheet-backup'); return; }
    var expBtn = e.target.closest('[data-mexp]');
    if (expBtn) { doExport(expBtn.getAttribute('data-mexp')); mobCloseSheet('m-sheet-backup'); return; }

    var mjs = e.target.closest('[data-mjsub]');
    if (mjs) {
      MOB_STATE.jadwalSub = mjs.getAttribute('data-mjsub') || 'list';
      renderMobJadwal();
      initMobDragSliders();
      mobPaintAllSliders();
      return;
    }
    var mrptog = e.target.closest('[data-mrep-tog]');
    if (mrptog) {
      var rk = mrptog.getAttribute('data-mrep-tog');
      MOB_STATE.repExpanded[rk] = !MOB_STATE.repExpanded[rk];
      renderMobReportPreview(MOB_STATE.repKind);
      return;
    }

    var navBtn = e.target.closest('[data-mtab], [data-mnav], [data-mgo]');
    if (navBtn) {
      var mtabId = navBtn.getAttribute('data-mtab');
      var tid = mtabId || navBtn.getAttribute('data-mnav') || navBtn.getAttribute('data-mgo');
      if (mtabId && MOB_STATE.tab === mtabId && (mtabId === 'rincian' || mtabId === 'kas' || mtabId === 'jadwal')) {
        if (typeof window.rkMobRefresh === 'function') {
          var didRetap = window.rkMobRefresh({ fromRetap: true });
          if (didRetap !== false) rkHaptic('refresh');
        }
        return;
      }
      mobCloseSheet('m-sheet-more');
      switchMobileTab(tid);
      return;
    }
    var orep = e.target.closest('[data-mopen-rep]');
    if (orep) {
      MOB_STATE.repKind = orep.getAttribute('data-mopen-rep');
      mobCloseSheet('m-sheet-more');
      switchMobileTab('settings');
      return;
    }
    var mrep = e.target.closest('[data-mrep]');
    if (mrep) { renderMobReportPreview(mrep.getAttribute('data-mrep')); return; }
    if (e.target.closest('#m-btn-dl-report')) { downloadRepPdf(MOB_STATE.repKind); return; }
    if (e.target.closest('#m-btn-check-update')) { rkCheckApkUpdate({ silent: false }); return; }
    var instUpdBtn = e.target.closest('#m-btn-install-update');
    if (instUpdBtn) {
      rkInstallApkInApp(instUpdBtn.getAttribute('data-force-dl') === '1' ? { force: true } : undefined);
      return;
    }
    if (e.target.closest('#m-btn-open-browser-update')) { rkOpenApkDownload(); return; }
    if (e.target.closest('#m-btn-copy-update-url')) { rkCopyApkUpdateUrl(); return; }
    if (e.target.closest('#m-btn-perm-update')) {
      var apkPerm = rkCapPlugin('ApkInstaller');
      if (apkPerm && typeof apkPerm.openInstallSettings === 'function') {
        rkBindUpdAppStateResume();
        Promise.resolve(apkPerm.openInstallSettings()).catch(function () {});
      }
      return;
    }
    if (e.target.closest('#m-btn-retry-install-update')) { rkLaunchApkInstall(); return; }

    var mrng = e.target.closest('[data-mrange]');
    if (mrng) {
      MOB_STATE.cashRange = mrng.getAttribute('data-mrange');
      root.querySelectorAll('[data-mrange]').forEach(function (x) { x.classList.toggle('active', x === mrng); });
      if (typeof rkSyncSegPills === 'function' && mrng.closest('.seg')) rkSyncSegPills(mrng.closest('.seg'), true);
      renderMobRincian();
      if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-cf-wrap'));
      return;
    }
    if (e.target.closest('#m-btn-expand-cf')) {
      MOB_STATE.zoomRange = MOB_STATE.cashRange || 'm';
      MOB_STATE.zoomPin = null;
      MOB_STATE.zoomWide = true;
      mobOpenSheet('m-sheet-cf-zoom');
      renderMobCashflowZoom();
      if (typeof rkSyncSegPills === 'function') rkSyncSegPills($('m-sheet-cf-zoom'), false);
      return;
    }
    var mzr = e.target.closest('[data-mzoom-range]');
    if (mzr) {
      MOB_STATE.zoomRange = mzr.getAttribute('data-mzoom-range');
      MOB_STATE.zoomPin = null;
      renderMobCashflowZoom();
      if (typeof rkSyncSegPills === 'function' && mzr.closest('.seg')) rkSyncSegPills(mzr.closest('.seg'), true);
      if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-cf-zoom-stage'));
      return;
    }
    var mzm = e.target.closest('[data-mzmode]');
    if (mzm) {
      MOB_STATE.zoomTouch = mzm.getAttribute('data-mzmode') === 'pan' ? 'pan' : 'scrub';
      renderMobCashflowZoom();
      if (typeof rkSyncSegPills === 'function' && mzm.closest('.seg')) rkSyncSegPills(mzm.closest('.seg'), true);
      return;
    }
    if (e.target.closest('#m-cf-zoom-unpin')) {
      MOB_STATE.zoomPin = null;
      renderMobCashflowZoom();
      return;
    }
    if (e.target.closest('#m-cf-zoom-go-sim')) {
      mobCloseSheet('m-sheet-cf-zoom');
      switchMobileTab('sim');
      return;
    }
    var mws = e.target.closest('[data-mwstyle]');
    if (mws) { MOB_STATE.whereStyle = mws.getAttribute('data-mwstyle'); root.querySelectorAll('[data-mwstyle]').forEach(function (x) { x.classList.toggle('active', x === mws); }); if (typeof rkSyncSegPills === 'function' && mws.closest('.seg')) rkSyncSegPills(mws.closest('.seg'), true); renderMobWhere(yearCash()); if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-jar-stage')); return; }
    var mwp = e.target.closest('[data-mwperiod]');
    if (mwp) { MOB_STATE.wherePeriod = mwp.getAttribute('data-mwperiod'); MOB_STATE.whereLock = null; root.querySelectorAll('[data-mwperiod]').forEach(function (x) { x.classList.toggle('active', x === mwp); }); if (typeof rkSyncSegPills === 'function' && mwp.closest('.seg')) rkSyncSegPills(mwp.closest('.seg'), true); renderMobWhere(yearCash()); if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-jar-stage')); return; }
    var mwd = e.target.closest('[data-mwdir]');
    if (mwd) { MOB_STATE.whereDir = mwd.getAttribute('data-mwdir'); MOB_STATE.whereLock = null; root.querySelectorAll('[data-mwdir]').forEach(function (x) { x.classList.toggle('active', x === mwd); }); if (typeof rkSyncSegPills === 'function' && mwd.closest('.seg')) rkSyncSegPills(mwd.closest('.seg'), true); renderMobWhere(yearCash()); if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-jar-stage')); return; }
    var mkc = e.target.closest('[data-mkcat]');
    if (mkc) {
      var k = mkc.getAttribute('data-mkcat');
      MOB_STATE.whereLock = MOB_STATE.whereLock === k ? null : k;
      if (MOB_STATE.whereLock) { MOB_STATE._justCatId = 'm-where-cats'; MOB_STATE._justCatVal = MOB_STATE.whereLock; }
      renderMobWhere(yearCash());
      return;
    }
    if (e.target.closest('#m-btn-reset-where')) { MOB_STATE.whereLock = null; renderMobWhere(yearCash()); return; }
    var mbsp = e.target.closest('[data-mbsp]');
    if (mbsp) { MOB_STATE.bsPeriod = mbsp.getAttribute('data-mbsp'); root.querySelectorAll('[data-mbsp]').forEach(function (x) { x.classList.toggle('active', x === mbsp); }); if (typeof rkSyncSegPills === 'function' && mbsp.closest('.seg')) rkSyncSegPills(mbsp.closest('.seg'), true); renderMobBarSvg(typeof yearFlowSummary === 'function' ? yearFlowSummary().C : yearCash()); if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-bar-wrap')); return; }
    var mtxf = e.target.closest('[data-mtxf]');
    if (mtxf) { MOB_STATE.txDir = mtxf.getAttribute('data-mtxf'); root.querySelectorAll('[data-mtxf]').forEach(function (x) { x.classList.toggle('active', x === mtxf); }); if (typeof rkSyncSegPills === 'function' && mtxf.closest('.seg')) rkSyncSegPills(mtxf.closest('.seg'), true); renderMobRecentTx(kasLinked()); return; }

    var qp = e.target.closest('[data-mquickpaid]');
    if (qp) {
      var parts = qp.getAttribute('data-mquickpaid').split('|'), ky = parts[0] + '|' + parts[1];
      S.paid[ky] = 1;
      delete S.skip[ky];
      if (typeof rkMarkPaidFlash === 'function') rkMarkPaidFlash(parts[0]);
      save();
      syncUI();
      showMobToast('Tagihan ditandai lunas');
      return;
    }

    // Period & Year sheet / account popover handlers
    var yp = e.target.closest('[data-myrpick]');
    if (yp) {
      var fromAcctPop = !!yp.closest('#m-acct-popover');
      switchYear(+yp.getAttribute('data-myrpick'));
      if (fromAcctPop) {
        if ($('m-acct-popover')) {
          $('m-acct-popover').classList.remove('open');
          if (typeof rkSyncAcctOpenUI === 'function') rkSyncAcctOpenUI();
        }
        showMobToast('Tahun diganti ke ' + S.year);
      } else {
        openMobPeriodeSheet();
      }
      if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-tab-rincian'));
      return;
    }
    if (e.target.closest('#m-cfg-save')) {
      var ny = parseInt($('m-cfg-year') ? $('m-cfg-year').value : S.year, 10);
      if (!(ny >= 1900 && ny <= 2200)) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-cfg-year'));
        showMobToast('Tahun harus antara 1900 dan 2200');
        return;
      }
      if (ny !== S.year) switchYear(ny);
      var nsm = $('m-cfg-sm') ? $('m-cfg-sm').value : 'auto';
      setStartMonth(nsm === 'auto' ? 'auto' : +nsm);
      S.saldo = getRpVal('m-cfg-saldo');
      save();
      syncUI();
      if (typeof rkAnimateChartOnly === 'function') rkAnimateChartOnly($('m-tab-rincian'));
      mobCloseSheet('m-sheet-periode');
      showMobToast('Pengaturan periode disimpan');
      return;
    }
    if (e.target.closest('#m-cfg-del')) {
      var yy = S.year;
      var delMsgM = typeof rkBuildDeleteYearConfirmHtml === 'function'
        ? rkBuildDeleteYearConfirmHtml(ALL, yy)
        : ('Hapus tahun <b>' + yy + '</b> beserta ' + (S.items || []).length + ' item dan status pembayarannya?');
      askConfirm(
        delMsgM,
        function () {
          mobCloseSheet('m-sheet-periode');
          delYear();
        },
        'Ya, hapus tahun'
      );
      return;
    }

    // Kas handlers
    var mkt = e.target.closest('[data-mktype]');
    if (mkt) {
      MOB_STATE.kasType = mkt.getAttribute('data-mktype');
      if (MOB_STATE.kasType !== 'debt') {
        var nextPillCats = mobKasPillCats(MOB_STATE.kasType);
        if (nextPillCats.length && nextPillCats.indexOf(MOB_STATE.kasCat) < 0) MOB_STATE.kasCat = nextPillCats[0];
      }
      root.querySelectorAll('[data-mktype]').forEach(function (x) { x.classList.toggle('active', x === mkt); });
      if (typeof rkSyncSegPills === 'function' && mkt.closest('.seg')) rkSyncSegPills(mkt.closest('.seg'), true);
      renderMobKas();
      return;
    }
    var mq = e.target.closest('.m-qamt');
    if (mq) { setRpVal('m-kas-amt', getRpVal('m-kas-amt') + Number(mq.getAttribute('data-amt'))); if ($('m-kas-amt-readout')) $('m-kas-amt-readout').textContent = rp(getRpVal('m-kas-amt')); return; }
    var mkcp = e.target.closest('[data-mkcatpick]');
    if (mkcp) { MOB_STATE.kasCat = mkcp.getAttribute('data-mkcatpick'); MOB_STATE._justCatId = 'm-kas-cat-pills'; MOB_STATE._justCatVal = MOB_STATE.kasCat; renderMobKas(); return; }
    var mkfd = e.target.closest('[data-mkfdir]');
    if (mkfd) { MOB_STATE.kasFilterDir = mkfd.getAttribute('data-mkfdir'); root.querySelectorAll('[data-mkfdir]').forEach(function (x) { x.classList.toggle('active', x === mkfd); }); if (typeof rkSyncSegPills === 'function' && mkfd.closest('.seg')) rkSyncSegPills(mkfd.closest('.seg'), true); renderMobKas(); return; }
    if (e.target.closest('#m-kas-flt-reset')) {
      MOB_STATE.kasFilterDir = 'all';
      if ($('m-kas-flt-cat')) $('m-kas-flt-cat').value = 'all';
      if ($('m-kas-search')) $('m-kas-search').value = '';
      root.querySelectorAll('[data-mkfdir]').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-mkfdir') === 'all'); });
      var mkAll = root.querySelector('[data-mkfdir="all"]');
      if (typeof rkSyncSegPills === 'function' && mkAll && mkAll.closest('.seg')) rkSyncSegPills(mkAll.closest('.seg'), true);
      renderMobKas();
      return;
    }
    var mdtx = e.target.closest('[data-mdeltx]');
    if (mdtx) { kasDelTx(mdtx.getAttribute('data-mdeltx')); return; }
    var mDebtPick = e.target.closest('[data-mdebt-pick]');
    if (mDebtPick) {
      var pickNmM = mDebtPick.getAttribute('data-mdebt-pick') || '', pickAmtM = +mDebtPick.getAttribute('data-mdebt-amt') || 0;
      if ($('m-kas-debt-name')) $('m-kas-debt-name').value = pickNmM;
      renderMobKas();
      if ($('m-kas-amt')) {
        $('m-kas-amt').placeholder = '0';
        $('m-kas-amt').focus();
      }
      return;
    }
    var mdd = e.target.closest('[data-mdebt-del]');
    if (mdd) {
      if (typeof window.rkOpenDebtDeleteModal === 'function') {
        window.rkOpenDebtDeleteModal({
          name: mdd.getAttribute('data-mdebt-del') || '',
          dir: mdd.getAttribute('data-mdir') || 'u',
          sisa: +mdd.getAttribute('data-msisa') || 0,
          shell: 'mobile-app'
        });
      }
      return;
    }
    var mDebtNew = e.target.closest('#m-btn-debt-new'),
      mda = e.target.closest('[data-mdebt-add]'),
      mdc = e.target.closest('[data-mdebt-cicil], [data-mdebt-pay]');
    if (mDebtNew || mda || mdc) {
      var kindM = mDebtNew ? 'utang' : (mda ? mda.getAttribute('data-mkind') : mdc.getAttribute('data-mkind'));
      var nmM = mDebtNew ? '' : (mda ? mda.getAttribute('data-mdebt-add') : (mdc.getAttribute('data-mdebt-cicil') || mdc.getAttribute('data-mdebt-pay')));
      var amtM = mdc ? (+mdc.getAttribute('data-mamt') || 0) : 0;
      var dkValM = (mDebtNew || mda) ? kindM : (kindM === 'utang' ? 'bayar-utang' : 'bayar-piutang');
      MOB_STATE.kasType = 'debt';
      MOB_STATE.kasDebtKind = dkValM;
      root.querySelectorAll('[data-mktype]').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-mktype') === 'debt'); });
      var mktAct = root.querySelector('[data-mktype].active');
      if (typeof rkSyncSegPills === 'function' && mktAct && mktAct.closest('.seg')) rkSyncSegPills(mktAct.closest('.seg'), true);
      if (window.rkProtoApkKas && window.rkProtoApkKas.openCatatFromDebt) window.rkProtoApkKas.openCatatFromDebt();
      if ($('m-kas-debt-name')) $('m-kas-debt-name').value = nmM;
      renderMobKas();
      var mFocusTarget = mDebtNew && $('m-kas-debt-name') ? $('m-kas-debt-name') : $('m-kas-amt');
      if ($('m-kas-amt')) {
        if (mdc && mdc.hasAttribute('data-mdebt-pay') && amtM > 0 && typeof setRpVal === 'function') setRpVal('m-kas-amt', amtM);
        else $('m-kas-amt').value = mdc && mdc.hasAttribute('data-mdebt-pay') ? String(amtM) : '';
        $('m-kas-amt').placeholder = '0';
        $('m-kas-amt').dispatchEvent(new Event('input', { bubbles: true }));
      }
      if ($('m-kas-card-form') && $('m-kas-card-form').scrollIntoView) $('m-kas-card-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (mFocusTarget) mFocusTarget.focus();
      return;
    }
    // Jadwal handlers
    var mjm = e.target.closest('[data-mjmonth]');
    if (mjm) { MOB_STATE.jadwalMonth = mjm.getAttribute('data-mjmonth'); renderMobJadwal(); return; }
    var mjf = e.target.closest('[data-mjfilter]');
    if (mjf) { MOB_STATE.jadwalFilter = mjf.getAttribute('data-mjfilter'); root.querySelectorAll('[data-mjfilter]').forEach(function (x) { x.classList.toggle('active', x === mjf); }); if (typeof rkSyncSegPills === 'function' && mjf.closest('.seg')) rkSyncSegPills(mjf.closest('.seg'), true); renderMobJadwal(); return; }
    var ch = e.target.closest('[data-mchip]');
    if (ch) {
      var ps = ch.getAttribute('data-mchip').split('|'), id = ps[0], iso = ps[1], it = S.items.find(function (x) { return String(x.id) === id; });
      if (!it) return;
      var ky = id + '|' + iso;
      MOB_STATE.chipCtx = { id: it.id, iso: iso };
      if ($('m-cp-title')) $('m-cp-title').textContent = it.name + ' · ' + fmtD(iso);
      if ($('m-cp-sub')) $('m-cp-sub').textContent = rp(priceAt(it, Date.parse(iso + 'T00:00:00Z'))) + ' · ' + (S.skip[ky] ? 'Dilewati' : S.paid[ky] ? 'Lunas' : 'Belum dibayar');
      mobOpenSheet('m-sheet-chip');
      return;
    }
    var cpAct = e.target.closest('[data-cp-act]');
    if (cpAct && MOB_STATE.chipCtx) {
      var act = cpAct.getAttribute('data-cp-act'), cx = MOB_STATE.chipCtx, ky2 = cx.id + '|' + cx.iso;
      mobCloseSheet('m-sheet-chip');
      if (act === 'edit') {
        openMobScenarioSheet(item(cx.id), cx.iso);
        return;
      }
      if (act === 'paid') { S.paid[ky2] = 1; delete S.skip[ky2]; if (typeof rkMarkPaidFlash === 'function') rkMarkPaidFlash(cx.id); }
      else if (act === 'unpaid') { delete S.paid[ky2]; delete S.skip[ky2]; }
      else if (act === 'skip') { S.skip[ky2] = 1; delete S.paid[ky2]; }
      save();
      syncUI();
      showMobToast('Status tagihan diperbarui');
      return;
    }
    var med = e.target.closest('[data-medit-it]');
    if (med) {
      var iid = med.getAttribute('data-medit-it'), itE = item(iid);
      if (!itE) return;
      MOB_STATE.chipCtx = { id: itE.id, iso: '' };
      openMobScenarioSheet(itE);
      return;
    }
    var mscTab = e.target.closest('[data-mscen]');
    if (mscTab) {
      if (mscTab.disabled || mscTab.classList.contains('is-disabled')) return;
      renderMobScenFields(mscTab.getAttribute('data-mscen'), item(MOB_STATE.scenItemId));
      return;
    }
    if (e.target.closest('#m-btn-save-scen')) {
      var itU = item(MOB_STATE.scenItemId);
      if (itU) {
        var scen = MOB_STATE.scenMode || 'change_price',
          rulesM = typeof rkScenarioRules === 'function' ? rkScenarioRules(itU, +S.year) : {},
          ruleM = rulesM[scen] || { allowed: true, reason: '' },
          mEl = $('m-sc-month'),
          m = mEl ? +mEl.value : smEff(),
          y = +S.year,
          setMErr = function (msg) { if ($('m-ms-err')) $('m-ms-err').textContent = msg; };
        setMErr('');
        if (!ruleM.allowed) { setMErr(ruleM.reason || 'Mode ini tidak tersedia untuk item ini.'); return; }
        itU.ch = itU.ch || [];
        if (scen === 'change_price' || scen === 'temp_price') {
          if (mEl && mEl.value === '') { setMErr('Tidak ada bulan tagihan aktif tersisa.'); return; }
          var np = getRpVal('m-sc-price');
          if (!(np > 0)) {
            setMErr('Isi nominal harga baru yang valid.');
            if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-sc-price'));
            return;
          }
          var fromIso = y + '-' + pad2(m + 1) + '-01', toIso = '';
          if (scen === 'temp_price') {
            var mEnd = $('m-sc-month-end') ? +$('m-sc-month-end').value : m;
            if (mEnd < m) {
              setMErr('Bulan akhir promo tidak boleh sebelum bulan mulai.');
              if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-sc-month-end'));
              return;
            }
            toIso = isoD(Date.UTC(y, mEnd + 1, 0));
          }
          applyPriceChange(itU, fromIso, toIso, np);
        } else if (scen === 'cycle') {
          var cycResM = typeof brResolveCycleEl === 'function'
            ? brResolveCycleEl('m-sc-cycle', 'm-sc-cycle-custom-n', 'm-sc-cycle-custom-unit', 'tiap bulan')
            : { n: 1, unit: 'bulan', error: '' };
          if (cycResM.error) {
            setMErr(cycResM.error);
            if (typeof rkShakeInvalid === 'function') rkShakeInvalid(cycResM.field === 'unit' ? cycResM.uEl : cycResM.nEl);
            return;
          }
          applyCycleChange(itU, cycResM.n, cycResM.unit);
        } else if (scen === 'shift') {
          if (mEl && mEl.value === '') { setMErr('Tidak ada bulan tagihan aktif tersisa.'); return; }
          var mOrigEl = $('m-sc-shift-orig'), mDayEl = $('m-sc-shift-day'), mCasEl = $('m-sc-shift-cascade');
          var shResM = applyScheduleShift(itU, {
            origIso: mOrigEl ? mOrigEl.value : '',
            targetMonth: m,
            targetDay: mDayEl ? mDayEl.value : '',
            year: y,
            cascade: !!(mCasEl && mCasEl.checked),
            paidMap: S.paid || {},
            skipMap: S.skip || {}
          });
          if (shResM.error) {
            setMErr(shResM.error);
            if (typeof rkShakeInvalid === 'function') {
              var mErrEl = shResM.field === 'month' ? mEl : shResM.field === 'orig' ? mOrigEl : mDayEl;
              rkShakeInvalid(mErrEl);
            }
            return;
          }
          if (!shResM.noop && typeof moveStatusExact === 'function') {
            moveStatusExact(itU.id, [[shResM.origIso, shResM.newIso]], [S.paid, S.skip], [S.real || {}]);
          }
        } else if (scen === 'stop') {
          if (mEl && mEl.value === '') { setMErr('Tidak ada bulan tagihan aktif tersisa.'); return; }
          itU.end = isoD(Date.UTC(y, m, 0));
          itU.cnt = 0;
        }
        save();
        syncUI();
        showMobToast('Jadwal ' + itU.name + ' diperbarui');
      }
      mobCloseSheet('m-sheet-scenario');
      return;
    }

    // Items handlers
    var qpx = e.target.closest('.m-qp-ex');
    if (qpx && $('m-qp-input')) { $('m-qp-input').value = qpx.getAttribute('data-qp'); $('m-qp-input').dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (e.target.closest('#m-qp-submit')) {
      var res = parseQuickItem($('m-qp-input') ? $('m-qp-input').value : '', S.year);
      if (!res || res.error) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-qp-input'));
        showMobToast(res && res.error ? res.error : 'Format belum sesuai');
        return;
      }
      S.items.push({ id: Date.now() + Math.floor(Math.random() * 1000), name: res.name, price: res.price, n: res.n || 1, unit: res.unit || 'bulan', start: res.start, end: '', cnt: 0, cat: MOB_STATE.itemCat || 'Tagihan rutin', ch: [] });
      if ($('m-qp-input')) $('m-qp-input').value = '';
      if ($('m-qp-prev')) $('m-qp-prev').innerHTML = '';
      save();
      syncUI();
      showMobToast(res.name + ' ditambahkan');
      return;
    }
    var mitc = e.target.closest('[data-mitcat]');
    if (mitc) { MOB_STATE.itemCat = mitc.getAttribute('data-mitcat'); MOB_STATE._justCatId = 'm-item-cat-pills'; MOB_STATE._justCatVal = MOB_STATE.itemCat; renderMobItems(); return; }
    if (e.target.closest('#m-item-cancel')) { resetMobItemForm(); return; }
    var mef = e.target.closest('[data-medit-form-it]');
    if (mef) {
      var itEdit0 = item(mef.getAttribute('data-medit-form-it'));
      if (itEdit0) {
        MOB_STATE.itemEditId = itEdit0.id;
        if ($('m-item-form-title')) $('m-item-form-title').textContent = 'Ubah: ' + itEdit0.name;
        if ($('m-item-save-btn')) $('m-item-save-btn').textContent = 'Simpan Perubahan';
        if ($('m-item-cancel')) $('m-item-cancel').hidden = false;
        if ($('m-item-name')) $('m-item-name').value = itEdit0.name;
        if (typeof setRpVal === 'function') setRpVal('m-item-price', itEdit0.price);
        else if ($('m-item-price')) $('m-item-price').value = (+itEdit0.price || 0).toLocaleString('id-ID');
        if ($('m-item-price-ro')) $('m-item-price-ro').textContent = rp(itEdit0.price);
        if ($('m-item-price-slider')) { $('m-item-price-slider').value = String(Math.min(5000000, +itEdit0.price || 0)); mobPaintSlider($('m-item-price-slider')); }
        var effMobEdit = effectiveCycle(itEdit0);
        var mCycKey = typeof brCoreToMobItemCycle === 'function' ? brCoreToMobItemCycle(effMobEdit) : (effMobEdit.unit === 'hari' && +effMobEdit.n === 28 ? '28hari' : (effMobEdit.unit || 'bulan'));
        var mCycDef = typeof brCustomCycleDefaults === 'function' ? brCustomCycleDefaults(effMobEdit, mCycKey !== 'custom') : { n: 2, unit: 'bulan' };
        if ($('m-item-unit')) $('m-item-unit').value = mCycKey;
        if ($('m-item-cycle-custom-n')) $('m-item-cycle-custom-n').value = String(mCycDef.n);
        if ($('m-item-cycle-custom-unit')) $('m-item-cycle-custom-unit').value = mCycDef.unit;
        mobSyncItemCycleCustomRow();
        mobSetDateVal('m-item-start', itEdit0.start || mobDefaultItemStart());
        MOB_STATE.itemCat = itEdit0.cat || 'Tagihan rutin';
        MOB_STATE.jadwalSub = 'add';
        renderMobJadwal();
        mobSetItemEditLock(true);
        initMobDragSliders();
        mobPaintAllSliders();
      }
      return;
    }
    var mdit = e.target.closest('[data-mdel-it]');
    if (mdit) {
      var did = mdit.getAttribute('data-mdel-it');
      var itDel = (S.items || []).find(function (x) { return x && String(x.id) === did; });
      askConfirm(
        'Hapus tagihan <b>' + esc(itDel ? itDel.name : 'ini') + '</b>?',
        function () {
          var rowEl = mdit.closest('.list-row, .upcoming-item');
          var doDelIt = function () {
            var sn = snap('Sebelum hapus tagihan');
            S.items = (S.items || []).filter(function (x) { return x && String(x.id) !== did; });
            save();
            syncUI();
            toast('Tagihan dihapus', function () { restoreSnap(sn.t); });
          };
          if (typeof rkAnimateRowExit === 'function') rkAnimateRowExit(rowEl, doDelIt);
          else doDelIt();
        },
        'Ya, hapus'
      );
      return;
    }

    // Sim handlers
    var msd = e.target.closest('[data-msimdel]');
    if (msd) { SIM.splice(+msd.getAttribute('data-msimdel'), 1); renderMobSim(); return; }
    if (e.target.closest('#m-btn-clear-sim')) { SIM = []; renderMobSim(); showMobToast('Simulasi direset'); return; }
    var simPickBtn = e.target.closest('.m-sim-pick-btn[data-msim-pick]');
    if (simPickBtn) { mobOpenSimPickerSheet(simPickBtn.getAttribute('data-msim-pick')); return; }
    if (e.target.closest('#m-sim-picker-close') || (e.target.id === 'm-sheet-sim-picker')) {
      if ($('m-sheet-sim-picker')) $('m-sheet-sim-picker').classList.remove('open');
      return;
    }
    if (e.target.closest('#m-btn-apply-sim')) {
      if (!SIM.some(function (x) { return x && !x.off; })) {
        showMobToast('Tidak ada skenario aktif untuk diterapkan');
        return;
      }
      simApply();
      return;
    }

    // Trip handlers
    if (e.target.closest('#m-btn-trip-new') || e.target.closest('#m-btn-trip-new-pill')) {
      MOB_STATE.tripModalMode = 'new';
      if ($('m-kpt-title')) $('m-kpt-title').textContent = 'Perjalanan Baru';
      if ($('m-kp-name')) $('m-kp-name').value = '';
      mobSetDateVal('m-kp-start', todayISO());
      mobSetDateVal('m-kp-end', addDaysISO(todayISO(), 4));
      if ($('m-kp-use-budget')) $('m-kp-use-budget').value = '0';
      setRpVal('m-kp-budget', '');
      if ($('m-kp-cur')) $('m-kp-cur').value = '';
      if ($('m-kp-rate')) $('m-kp-rate').value = '';
      MOB_STATE.tripFxsEnabled = false;
      MOB_STATE.tripFxsDraft = [];
      if ($('m-kp-fxs-err')) $('m-kp-fxs-err').textContent = '';
      mobRenderTripFxsEditor();
      syncMobTripBudgetWrap();
      mobSyncRateReadHints();
      mobOpenSheet('m-sheet-trip');
      return;
    }
    if (e.target.closest('#m-btn-trip-share')) {
      if ($('m-sh-inc-cost')) $('m-sh-inc-cost').checked = true;
      if ($('m-sh-status')) $('m-sh-status').textContent = '';
      mobOpenSheet('m-sheet-trip-share');
      return;
    }
    var mShAct = e.target.closest('#m-sheet-trip-share [data-msh]');
    if (mShAct) {
      var trSh = mobActiveTrip();
      if (!trSh) return;
      var incCostM = $('m-sh-inc-cost') ? !!$('m-sh-inc-cost').checked : true,
        sKindM = mShAct.getAttribute('data-msh'),
        setShSt = function (msg) { if ($('m-sh-status')) $('m-sh-status').textContent = msg; };
      if (sKindM === 'pdf') {
        if (typeof tripPdfData !== 'function' || typeof repPdf !== 'function' || typeof rkDownloadBlob !== 'function') {
          setShSt('Pembuat PDF tidak tersedia.');
          showMobToast('Pembuat PDF tidak tersedia.');
          return;
        }
        var repT = tripPdfData(trSh, incCostM),
          bytesT = repPdf(repT),
          dlResT = rkDownloadBlob(repT.filename, bytesT, 'application/pdf'),
          nonLatinT = mobTripHasNonWinAnsi(trSh),
          nonLatinNote = nonLatinT ? ' Catatan: karakter non-Latin tampil \'?\' di PDF; gunakan Kirim/Salin teks untuk teks lengkap.' : '';
        setShSt('Membuka dialog berbagi / menyimpan PDF (' + repT.filename + ')...');
        Promise.resolve((dlResT && dlResT.done) ? dlResT.done : dlResT).then(function (resD) {
          var okD = (!dlResT || dlResT.ok !== false) && (!resD || resD.ok !== false);
          var mD = (resD && resD.method) || (dlResT && dlResT.method) || '';
          if (okD) {
            setShSt('PDF siap dibagikan / disimpan (' + repT.filename + (mD ? ' · ' + mD : '') + ').' + nonLatinNote);
            showMobToast('PDF disimpan');
          } else if (resD && resD.cancelled) {
            setShSt('Pengiriman PDF dibatalkan.' + nonLatinNote);
            showMobToast('Pengiriman PDF dibatalkan.');
          } else {
            var errS = (resD && resD.error) ? ' (' + resD.error + ')' : '';
            setShSt('Gagal mengirim PDF' + errS + '. Gunakan "Salin teks" atau coba lagi.' + nonLatinNote);
            showMobToast('Gagal mengirim PDF');
          }
        });
        return;
      }
      var txtShM = typeof tripText === 'function' ? tripText(trSh, incCostM) : trSh.name;
      if (sKindM === 'wa') {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          Promise.resolve(navigator.share({ title: trSh.name, text: txtShM }))
            .then(function () { setShSt('Dialog berbagi dibuka.'); showMobToast('Membuka berbagi teks'); })
            .catch(function (err) {
              if (!err || err.name !== 'AbortError') { setShSt('Berbagi gagal. Gunakan "Salin teks" lalu tempel di WhatsApp.'); showMobToast('Gagal berbagi teks. Gunakan "Salin teks" sebagai alternatif.'); }
            });
          return;
        }
        var waUrl = 'https://wa.me/?text=' + encodeURIComponent(txtShM);
        if (waUrl.length > MOB_WA_URL_MAX) {
          setShSt('Teks terlalu panjang untuk tautan WhatsApp (' + waUrl.length + ' karakter). Gunakan "Salin teks" lalu tempel di WhatsApp.');
          showMobToast('Teks terlalu panjang untuk tautan WhatsApp');
          return;
        }
        mobOpenExternalUrl(waUrl);
        setShSt('Membuka WhatsApp...');
        showMobToast('Membuka berbagi teks');
      } else if (typeof copyText === 'function') {
        copyText(txtShM).then(function () {
          setShSt('Teks disalin. Tinggal tempel di WhatsApp atau catatan.');
          showMobToast('Teks disalin');
        });
      }
      return;
    }
    if (e.target.closest('#m-btn-trip-xl')) {
      if (!MOB_XL_BUSY && $('m-xl-file')) $('m-xl-file').click();
      return;
    }
    if (e.target.closest('#m-btn-trip-tpl')) {
      if (MOB_XL_BUSY || typeof loadXlsx !== 'function') return;
      mobSetXlBusy(true);
      mobLoadXlsxWithTimeout().then(function (X) {
        var wb = typeof xlBuildTemplateWb === 'function' ? xlBuildTemplateWb(X) : null;
        if (!wb || typeof X.write !== 'function') throw new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet.');
        var arr = X.write(wb, { bookType: 'xlsx', type: 'array' });
        var bytes = arr instanceof Uint8Array ? arr : new Uint8Array(arr);
        var dlTplRes = typeof rkDownloadBlob === 'function'
          ? rkDownloadBlob('template-itinerary.xlsx', bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
          : { ok: false, method: 'none' };
        mobSetXlBusy(false);
        return Promise.resolve((dlTplRes && dlTplRes.done) ? dlTplRes.done : dlTplRes).then(function (resT) {
          var okT = (!dlTplRes || dlTplRes.ok !== false) && (!resT || resT.ok !== false);
          if (!okT) {
            showMobToast(resT && resT.cancelled ? 'Pengiriman template dibatalkan.' : 'Gagal mengirim template Excel. Coba lagi.');
          } else {
            showMobToast('Template Excel siap dibagikan/disimpan (' + ((resT && resT.method) || (dlTplRes && dlTplRes.method) || 'blob') + ').');
          }
        });
      }).catch(function (err) {
        mobSetXlBusy(false);
        showMobToast((err && err.message) || 'Pustaka Excel gagal dimuat. Periksa koneksi internet.');
      });
      return;
    }
    if (e.target.closest('#m-btn-trip-edit')) {
      var trE = mobActiveTrip();
      if (!trE) return;
      MOB_STATE.tripModalMode = 'edit';
      if ($('m-kpt-title')) $('m-kpt-title').textContent = 'Ubah Perjalanan';
      if ($('m-kp-name')) $('m-kp-name').value = trE.name || '';
      mobSetDateVal('m-kp-start', trE.start || todayISO());
      mobSetDateVal('m-kp-end', trE.end || addDaysISO(todayISO(), 4));
      if ($('m-kp-use-budget')) $('m-kp-use-budget').value = trE.budget ? '1' : '0';
      setRpVal('m-kp-budget', trE.budget ? trE.budget : '');
      if ($('m-kp-cur')) $('m-kp-cur').value = trE.cur || '';
      if ($('m-kp-rate')) $('m-kp-rate').value = trE.rate || '';
      MOB_STATE.tripFxsEnabled = !!(typeof tripMultiCurOn === 'function' && tripMultiCurOn(trE));
      MOB_STATE.tripFxsDraft = Array.isArray(trE.fxs)
        ? trE.fxs.map(function (f) { return { c: f.c || '', r: f.r || 0, origC: f.c || '' }; })
        : [];
      if ($('m-kp-fxs-err')) $('m-kp-fxs-err').textContent = '';
      mobRenderTripFxsEditor();
      syncMobTripBudgetWrap();
      mobSyncRateReadHints();
      mobOpenSheet('m-sheet-trip');
      return;
    }
    if (e.target.closest('#m-kp-fxs-add') && typeof tripHandleFxsAddRow === 'function') {
      MOB_STATE.tripFxsDraft = MOB_STATE.tripFxsDraft || [];
      tripHandleFxsAddRow($('m-kp-multi-cur'), $('m-kp-fxs-wrap'), $('m-kp-fxs-list'), $('m-kp-fxs-add'), $('m-kp-fxs-err'), !!MOB_STATE.tripFxsEnabled, MOB_STATE.tripFxsDraft, showMobToast);
      return;
    }
    var mFxDel = e.target.closest('#m-kp-fxs-list [data-fx-del]');
    if (mFxDel && typeof tripHandleFxsDelRow === 'function') {
      var trEditDelM = MOB_STATE.tripModalMode === 'edit' ? mobActiveTrip() : null;
      tripHandleFxsDelRow($('m-kp-multi-cur'), $('m-kp-fxs-wrap'), $('m-kp-fxs-list'), $('m-kp-fxs-add'), $('m-kp-fxs-err'), !!MOB_STATE.tripFxsEnabled, MOB_STATE.tripFxsDraft || [], +mFxDel.getAttribute('data-fx-del'), trEditDelM, showMobToast);
      return;
    }
    if (e.target.closest('#m-it-fold-all')) {
      var trFoldM = mobActiveTrip();
      if (trFoldM) {
        var daysFoldM = tripDays(trFoldM);
        var openAllM = typeof tripToggleAllDays === 'function' ? tripToggleAllDays(MOB_STATE, trFoldM.id, daysFoldM) : false;
        var tripRootM = $('m-trip-root');
        if (tripRootM) {
          tripRootM.querySelectorAll('[data-mit-day-tog]').forEach(function (btnM) {
            var dkM = btnM.getAttribute('data-mit-day-tog');
            var pnlM = $('m-it-day-panel-' + dkM);
            btnM.setAttribute('aria-expanded', openAllM ? 'true' : 'false');
            if (pnlM) {
              pnlM.hidden = !openAllM;
              if (openAllM) {
                pnlM.classList.remove('is-opening');
                void pnlM.offsetWidth;
                pnlM.classList.add('is-opening');
                if (typeof tripRefreshTruncation === 'function') tripRefreshTruncation(pnlM, MOB_STATE.tripExpandedItems);
              }
            }
          });
          if ($('m-it-fold-all')) $('m-it-fold-all').textContent = openAllM ? 'Tutup semua' : 'Buka semua';
        }
      }
      return;
    }
    var mDayTog = e.target.closest('[data-mit-day-tog]');
    if (mDayTog) {
      var trDayM = mobActiveTrip();
      if (trDayM) {
        var dkTogM = mDayTog.getAttribute('data-mit-day-tog');
        var nextOpenM = !(typeof tripIsDayOpen === 'function' && tripIsDayOpen(MOB_STATE, trDayM.id, dkTogM));
        if (typeof tripSetDayOpen === 'function') tripSetDayOpen(MOB_STATE, trDayM.id, dkTogM, nextOpenM);
        mDayTog.setAttribute('aria-expanded', nextOpenM ? 'true' : 'false');
        var pnlTogM = $('m-it-day-panel-' + dkTogM);
        if (pnlTogM) {
          pnlTogM.hidden = !nextOpenM;
          if (nextOpenM) {
            pnlTogM.classList.remove('is-opening');
            void pnlTogM.offsetWidth;
            pnlTogM.classList.add('is-opening');
            if (typeof tripRefreshTruncation === 'function') tripRefreshTruncation(pnlTogM, MOB_STATE.tripExpandedItems);
          }
        }
        if ($('m-it-fold-all') && typeof tripAreAllDaysOpen === 'function') {
          $('m-it-fold-all').textContent = tripAreAllDaysOpen(MOB_STATE, trDayM.id, tripDays(trDayM)) ? 'Tutup semua' : 'Buka semua';
        }
      }
      return;
    }
    var mDiscBtn = e.target.closest('[data-trip-disc]');
    if (mDiscBtn && typeof tripHandleDisclosureToggle === 'function') {
      tripHandleDisclosureToggle(MOB_STATE, mDiscBtn, $('m-trip-root'));
      return;
    }
    var mMoreBtn = e.target.closest('[data-mit-more], [data-mbk-more]');
    if (mMoreBtn) {
      var mIdM = mMoreBtn.getAttribute('data-mit-more') || mMoreBtn.getAttribute('data-mbk-more');
      var mRowCard = mMoreBtn.closest('[data-it-row], [data-bk-row]');
      var nxtExpM = !(MOB_STATE.tripExpandedItems && MOB_STATE.tripExpandedItems[mIdM]);
      MOB_STATE.tripExpandedItems = MOB_STATE.tripExpandedItems || {};
      MOB_STATE.tripExpandedItems[mIdM] = nxtExpM;
      if (mRowCard) mRowCard.classList.toggle('is-expanded', nxtExpM);
      mMoreBtn.textContent = nxtExpM ? 'Sembunyikan' : 'Tampilkan';
      mMoreBtn.setAttribute('aria-expanded', nxtExpM ? 'true' : 'false');
      return;
    }
    var mitE = e.target.closest('[data-mit-edit]');
    if (mitE) {
      MOB_STATE.tripEditIt = mitE.getAttribute('data-mit-edit');
      var trMitE = mobActiveTrip();
      var itEditObjM = trMitE && (trMitE.it || []).find(function (x) { return x.id === MOB_STATE.tripEditIt; });
      if (trMitE && itEditObjM && itEditObjM.day && typeof tripSetDayOpen === 'function') {
        tripSetDayOpen(MOB_STATE, trMitE.id, itEditObjM.day, true);
      }
      renderMobTrip();
      if (typeof tripScrollToEditForm === 'function') tripScrollToEditForm($('m-trip-itin-form'), null, true);
      else if ($('m-trip-itin-form') && typeof $('m-trip-itin-form').scrollIntoView === 'function') {
        try { $('m-trip-itin-form').scrollIntoView({ block: 'center', behavior: (typeof rkIsReducedMotion === 'function' && rkIsReducedMotion()) ? 'auto' : 'smooth' }); } catch (err) {}
      }
      return;
    }
    if (e.target.closest('#m-it-cancel')) {
      var prevItM = MOB_STATE.tripEditIt;
      MOB_STATE.tripEditIt = null;
      renderMobTrip();
      if (prevItM && typeof tripScrollBackToEditedRow === 'function') tripScrollBackToEditedRow($('m-trip-root') && $('m-trip-root').querySelector('[data-it-row="' + prevItM + '"]'), true);
      return;
    }
    var mbkE = e.target.closest('[data-mbk-edit]');
    if (mbkE) {
      MOB_STATE.tripEditBk = mbkE.getAttribute('data-mbk-edit');
      renderMobTrip();
      if (typeof tripScrollToEditForm === 'function') tripScrollToEditForm($('m-trip-book-form'), null, true);
      return;
    }
    if (e.target.closest('#m-bk-cancel')) {
      var prevBkM = MOB_STATE.tripEditBk;
      MOB_STATE.tripEditBk = null;
      renderMobTrip();
      if (prevBkM && typeof tripScrollBackToEditedRow === 'function') tripScrollBackToEditedRow($('m-trip-root') && $('m-trip-root').querySelector('[data-bk-row="' + prevBkM + '"]'), true);
      return;
    }
    var tlist = e.target.closest('[data-mtrip-list]');
    if (tlist) { MOB_STATE.tripView = 'list'; MOB_STATE._tripSubResetScroll = true; MOB_STATE._tripSubScrollLeft = 0; renderMobTrip(); return; }
    var tsel = e.target.closest('[data-mtrip-sel]');
    if (tsel) { MOB_STATE.tripId = tsel.getAttribute('data-mtrip-sel'); MOB_STATE.tripView = 'detail'; MOB_STATE.tripSub = 'ring'; MOB_STATE._tripSubResetScroll = true; MOB_STATE._tripSubScrollLeft = 0; MOB_STATE.tripEditIt = null; MOB_STATE.tripEditBk = null; MOB_STATE.tripGoalEdit = false; renderMobTrip(); initMobDragSliders(); return; }
    var tsub = e.target.closest('[data-mtripsub]');
    if (tsub) {
      MOB_STATE.tripSub = tsub.getAttribute('data-mtripsub');
      MOB_STATE.tripEditIt = null;
      MOB_STATE.tripEditBk = null;
      MOB_STATE.tripGoalEdit = false;
      MOB_STATE._tripSubCenterSmooth = true;
      renderMobTrip();
      return;
    }
    var tdel = e.target.closest('[data-mtrip-del]');
    if (tdel) {
      var trId = tdel.getAttribute('data-mtrip-del');
      var trObj = ALL.kas && ALL.kas.pr ? ALL.kas.pr[trId] : null;
      askConfirm(
        'Hapus perjalanan <b>' + esc(trObj ? trObj.name : 'ini') + '</b>?',
        function () {
          var sn = snap('Sebelum hapus perjalanan');
          if (ALL.kas && ALL.kas.pr) delete ALL.kas.pr[trId];
          if (MOB_STATE.tripId === trId) MOB_STATE.tripId = '';
          MOB_STATE.tripView = 'list';
          save();
          syncUI();
          toast('Perjalanan dihapus', function () { restoreSnap(sn.t); });
        },
        'Ya, hapus'
      );
      return;
    }
    function mobTripConfirmDel(confirmMsg, snapLabel, fnMutate, toastMsg) {
      askConfirm(confirmMsg, function () {
        var sn = snap(snapLabel);
        fnMutate();
        save();
        mobPreserveScroll(function () { syncUI(); });
        toast(toastMsg, function () { mobPreserveScroll(function () { restoreSnap(sn.t); }); });
      }, 'Ya, hapus');
    }
    var itt = e.target.closest('[data-mit-toggle]');
    if (itt) { var t0 = mobActiveTrip(), it0 = t0 && t0.it.find(function (x) { return x.id === itt.getAttribute('data-mit-toggle'); }); if (it0) { it0.done = !it0.done; save(); mobPreserveScroll(function () { syncUI(); }); showMobToast(it0.done ? 'Kegiatan ditandai selesai' : 'Status selesai dibatalkan'); } return; }
    var mitActB = e.target.closest('[data-mit-act]');
    if (mitActB) { mobOpenActualSheet('it', mitActB.getAttribute('data-mit-act'), mitActB); return; }
    var mbkActB = e.target.closest('[data-mbk-act]');
    if (mbkActB) { mobOpenActualSheet('bk', mbkActB.getAttribute('data-mbk-act'), mbkActB); return; }
    if (e.target.closest('#m-act-del')) {
      var tgtDelM = MOB_STATE.tripActTarget, trDelM = typeof mobActiveTrip === 'function' ? mobActiveTrip() : null;
      if (!tgtDelM || !trDelM) return;
      var arrDelM = tgtDelM.kind === 'bk' ? (trDelM.bk || []) : (trDelM.it || []);
      var itemDelM = arrDelM.find(function (o) { return o && o.id === tgtDelM.id; });
      if (!itemDelM || !(itemDelM.ax > 0)) return;
      var retKindM = tgtDelM.kind, retIdM = tgtDelM.id;
      askConfirm(
        'Hapus harga aktual untuk <b>' + esc((retKindM === 'bk' ? itemDelM.title : itemDelM.place) || 'item ini') + '</b>?',
        function () {
          var sn = snap('Sebelum hapus harga aktual');
          delete itemDelM.ax;
          delete itemDelM.ak;
          delete itemDelM.au;
          save();
          MOB_STATE._tripActReturnFocus = null;
          mobCloseSheet('m-sheet-actual');
          mobPreserveScroll(function () { syncUI(); });
          var nextBtnM = $('m-trip-root') && $('m-trip-root').querySelector('[' + (retKindM === 'bk' ? 'data-mbk-act' : 'data-mit-act') + '="' + retIdM + '"]');
          if (nextBtnM && typeof nextBtnM.focus === 'function') {
            try { nextBtnM.focus({ preventScroll: true }); } catch (e2) {}
          }
          toast('Harga aktual dihapus', function () { mobPreserveScroll(function () { restoreSnap(sn.t); }); });
        },
        'Ya, hapus',
        'Hapus harga aktual'
      );
      return;
    }
    var itd = e.target.closest('[data-mit-del]');
    if (itd) {
      var t1 = mobActiveTrip(), idIt = itd.getAttribute('data-mit-del'), xIt = t1 && t1.it.find(function (x) { return x.id === idIt; });
      if (t1 && xIt) {
        mobTripConfirmDel(
          'Hapus kegiatan <b>' + esc(xIt.place || 'ini') + '</b>?',
          'Sebelum menghapus kegiatan perjalanan',
          function () {
            t1.it = t1.it.filter(function (x) { return x.id !== idIt; });
            if (MOB_STATE.tripEditIt === idIt) MOB_STATE.tripEditIt = null;
          },
          'Kegiatan dihapus.'
        );
      }
      return;
    }
    var bkp = e.target.closest('[data-mbk-pay]');
    if (bkp) { var t2 = mobActiveTrip(), bk0 = t2 && t2.bk.find(function (x) { return x.id === bkp.getAttribute('data-mbk-pay'); }); if (bk0) { var lockMsgM = typeof tripToggleBkPaid === 'function' ? tripToggleBkPaid(t2, bk0) : (bk0.paid = !bk0.paid, bk0.paid ? 'Ditandai lunas' : 'Lunas dibatalkan'); save(); mobPreserveScroll(function () { syncUI(); }); if (lockMsgM) showMobToast(lockMsgM); } return; }
    var bkd = e.target.closest('[data-mbk-del]');
    if (bkd) {
      var t3 = mobActiveTrip(), idBk = bkd.getAttribute('data-mbk-del'), xBk = t3 && t3.bk.find(function (x) { return x.id === idBk; });
      if (t3 && xBk) {
        mobTripConfirmDel(
          'Hapus pemesanan <b>' + esc(xBk.title || 'ini') + '</b>?',
          'Sebelum menghapus pemesanan perjalanan',
          function () {
            t3.bk = t3.bk.filter(function (x) { return x.id !== idBk; });
            if (MOB_STATE.tripEditBk === idBk) MOB_STATE.tripEditBk = null;
          },
          'Pemesanan dihapus.'
        );
      }
      return;
    }
    if (e.target.closest('#m-trip-ck-std')) {
      var trStd = mobActiveTrip();
      if (trStd && typeof CK_STD !== 'undefined') {
        CK_STD.forEach(function (txs) { if (!trStd.ck.some(function (x) { return (x.text || x.t) === txs; })) trStd.ck.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), text: txs, done: false }); });
        save(); syncUI(); showMobToast('Daftar standar ditambahkan');
      }
      return;
    }
    if (e.target.closest('#m-tg-edit')) { MOB_STATE.tripGoalEdit = true; renderMobTrip(); if (typeof tripScrollToEditForm === 'function') tripScrollToEditForm($('m-trip-goal-form'), null, true); return; }
    if (e.target.closest('#m-tg-cancel')) { MOB_STATE.tripGoalEdit = false; renderMobTrip(); if (typeof tripScrollBackToEditedRow === 'function') tripScrollBackToEditedRow($('m-tg-card'), true); return; }
    var extL = e.target.closest('[data-m-ext-url]');
    if (extL) {
      e.preventDefault();
      mobOpenExternalUrl(extL.getAttribute('data-m-ext-url'));
      return;
    }
    var lkd = e.target.closest('[data-mlk-del]');
    if (lkd) {
      var t5 = mobActiveTrip(), idLk = lkd.getAttribute('data-mlk-del'), xLk = t5 && (t5.lk || []).find(function (x) { return x.id === idLk; });
      if (t5 && xLk) {
        mobTripConfirmDel(
          'Hapus tautan <b>' + esc(xLk.title || xLk.url || 'ini') + '</b>?',
          'Sebelum menghapus tautan perjalanan',
          function () { t5.lk = (t5.lk || []).filter(function (x) { return x.id !== idLk; }); },
          'Tautan dihapus.'
        );
      }
      return;
    }
    if (e.target.closest('#m-tg-del')) {
      var tgT = mobActiveTrip();
      if (tgT && tgT.goal) {
        mobTripConfirmDel(
          'Hapus target tabungan perjalanan ini?',
          'Sebelum menghapus target tabungan',
          function () {
            tgT.goal = null;
            MOB_STATE.tripGoalEdit = false;
          },
          'Target tabungan dihapus.'
        );
      }
      return;
    }
    var ckd = e.target.closest('[data-mck-del]');
    if (ckd) {
      var t4 = mobActiveTrip(), idCk = ckd.getAttribute('data-mck-del'), xCk = t4 && t4.ck.find(function (x) { return x.id === idCk; });
      if (t4 && xCk) {
        mobTripConfirmDel(
          'Hapus <b>' + esc(xCk.text || xCk.t || 'barang ini') + '</b> dari checklist?',
          'Sebelum menghapus checklist perjalanan',
          function () {
            t4.ck = t4.ck.filter(function (x) { return x.id !== idCk; });
          },
          'Barang dihapus.'
        );
      }
      return;
    }
    if (e.target.closest('#m-btn-mark-late')) {
      reminders(MOB_STATE.notifHorizon || 7).late.forEach(function (x) {
        if (typeof setStatus === 'function') setStatus(x.year, x.key, 'paid');
        else { S.paid[x.key] = 1; delete S.skip[x.key]; }
      });
      save();
      syncUI();
      showMobToast('Tagihan terlambat ditandai lunas');
    }
  });

  if (!root._rkSliderHapticBound) {
    root._rkSliderHapticBound = true;
    var startSliderHaptic = function (e) {
      var sl = e.target && e.target.closest ? e.target.closest('[data-haptic="slider"]') : null;
      if (!sl) return;
      sl._rkHapticActive = true;
      sl._rkHapticLastVal = Number(sl.value);
    };
    var endSliderHaptic = function (e) {
      var sl = e.target && e.target.closest ? e.target.closest('[data-haptic="slider"]') : null;
      if (sl) sl._rkHapticActive = false;
    };
    root.addEventListener('pointerdown', startSliderHaptic, { passive: true });
    root.addEventListener('touchstart', startSliderHaptic, { passive: true });
    root.addEventListener('pointerup', endSliderHaptic, { passive: true });
    root.addEventListener('pointercancel', endSliderHaptic, { passive: true });
    root.addEventListener('touchend', endSliderHaptic, { passive: true });
    root.addEventListener('touchcancel', endSliderHaptic, { passive: true });
    root.addEventListener('focusout', endSliderHaptic, { passive: true });
  }

  root.addEventListener('input', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.classList && t.classList.contains('modern-slider')) mobPaintSlider(t);
    if (t.getAttribute && t.getAttribute('data-haptic') === 'slider' && t._rkHapticActive) {
      var curSv = Number(t.value);
      var prevSv = typeof t._rkHapticLastVal === 'number' ? t._rkHapticLastVal : curSv;
      if (curSv !== prevSv) {
        t._rkHapticLastVal = curSv;
        var minSv = Number(t.min || 0), maxSv = Number(t.max || 100);
        if (curSv <= minSv || curSv >= maxSv) rkHaptic('edge');
        else rkHaptic('tick');
      }
    }
    if (t.id === 'm-cf-zoom-scrub') {
      var zSvg = $('m-svg-cf-zoom'), zWrap = $('m-cf-zoom-wrap'), pct = (+t.value || 0) / 100;
      if (zSvg && typeof zSvg._rkInspectPct === 'function') zSvg._rkInspectPct(pct);
      if (zWrap && zWrap.scrollWidth > zWrap.clientWidth) {
        zWrap.scrollLeft = Math.round(pct * (zWrap.scrollWidth - zWrap.clientWidth));
      }
    } else if (t.id === 'm-cfg-saldo' || t.id === 'm-cfg-saldo-slider') {
      if ($('m-cfg-saldo-ro')) $('m-cfg-saldo-ro').textContent = rp(getRpVal('m-cfg-saldo'));
      if ($('m-cfg-saldo-slider')) mobPaintSlider($('m-cfg-saldo-slider'));
    } else if (t.id === 'm-kas-amt' || t.id === 'm-kas-slider') {
      if ($('m-kas-amt-readout')) $('m-kas-amt-readout').textContent = rp(getRpVal('m-kas-amt'));
      if ($('m-kas-slider')) {
        mobPaintSlider($('m-kas-slider'));
        if (t.id === 'm-kas-amt') $('m-kas-slider')._rkHapticLastVal = Number($('m-kas-slider').value);
      }
    } else if (t.id === 'm-item-price' || t.id === 'm-item-price-slider') {
      if ($('m-item-price-ro')) $('m-item-price-ro').textContent = rp(getRpVal('m-item-price'));
      if ($('m-item-price-slider')) {
        mobPaintSlider($('m-item-price-slider'));
        if (t.id === 'm-item-price') $('m-item-price-slider')._rkHapticLastVal = Number($('m-item-price-slider').value);
      }
    } else if (t.id === 'm-sim-price' || t.id === 'm-sim-slider') {
      if ($('m-sim-readout')) $('m-sim-readout').textContent = rp(getRpVal('m-sim-price'));
      if ($('m-sim-slider')) mobPaintSlider($('m-sim-slider'));
    } else if (t.id === 'm-kas-search') {
      renderMobKas();
    } else if (t.id === 'm-item-cycle-custom-n') {
      if ($('m-item-form-err')) $('m-item-form-err').textContent = '';
    } else if (t.id === 'm-qp-input') {
      var res = parseQuickItem(t.value, S.year);
      if ($('m-qp-prev')) {
        $('m-qp-prev').innerHTML = !t.value.trim() ? '' : (res && !res.error
          ? '<span class="badge b-ac">' + esc(res.name) + '</span> <span class="badge b-em mono">' + rp(res.price) + '</span> <span class="badge b-nt">' + esc(every({ n: res.n || 1, unit: res.unit || 'bulan' })) + '</span> <span class="badge b-nt mono">' + fmtD(res.start) + '</span>'
          : '<span class="badge b-am">' + esc((res && res.error) || 'Format belum dikenali') + '</span>');
      }
    } else if (t.id === 'm-kp-budget') {
      if (getRpVal('m-kp-budget') > 0 && $('m-kp-use-budget') && $('m-kp-use-budget').value === '0') {
        $('m-kp-use-budget').value = '1';
        syncMobTripBudgetWrap();
      }
    } else if (t.id === 'm-trip-note') {
      var tr = mobActiveTrip();
      if (tr) {
        tr.note = t.value;
        clearTimeout(window._mobNoteT);
        window._mobNoteT = setTimeout(function () { save(); showMobToast('Catatan disimpan'); }, 350);
      }
    } else if (t.dataset && t.dataset.mdtDay != null) {
      var trDtIn = mobActiveTrip(), dKeyIn = t.dataset.mdtDay;
      if (trDtIn && ISO_RE.test(dKeyIn)) {
        if (!trDtIn.dt || typeof trDtIn.dt !== 'object') trDtIn.dt = {};
        var dtValIn = String(t.value || '').trim().slice(0, 60);
        if (dtValIn) trDtIn.dt[dKeyIn] = dtValIn;
        else delete trDtIn.dt[dKeyIn];
        clearTimeout(window._mobDtT);
        window._mobDtT = setTimeout(function () { save(); showMobToast('Judul hari disimpan'); }, 350);
      }
    } else if (t.id === 'm-act-ax' || t.id === 'm-act-ak') {
      if (t.id === 'm-act-ax' && typeof tripSetFieldError === 'function') tripSetFieldError('m-act-ax-err', t, '', true);
      if (t.id === 'm-act-ak' && typeof tripSetFieldError === 'function') tripSetFieldError('m-act-ak-err', t, '', true);
      mobSyncActualPreview();
    } else if (t.id === 'm-it-est' || t.id === 'm-bk-amt') {
      mobSyncTripEqPrev();
    } else if (t.id === 'm-it-link' && typeof tripSetFieldError === 'function') {
      tripSetFieldError('m-it-link-err', t, '', true);
    } else if (t.id === 'm-bk-link' && typeof tripSetFieldError === 'function') {
      tripSetFieldError('m-bk-link-err', t, '', true);
    } else if (t.id === 'm-it-rt' || t.id === 'm-bk-rt') {
      if (t.dataset) t.dataset.userEdited = '1';
      mobSyncTripEqPrev();
    } else if (t.id === 'm-kp-rate' || t.id === 'm-kp-cur' || t.id === 'm-xl-rate' || t.id === 'm-xl-cur') {
      mobSyncRateReadHints();
    } else if (t.closest && t.closest('#m-kp-fxs-list') && MOB_STATE.tripFxsDraft) {
      var idxFxM = t.dataset.fxCode != null ? +t.dataset.fxCode : (t.dataset.fxRate != null ? +t.dataset.fxRate : -1);
      if (idxFxM >= 0 && MOB_STATE.tripFxsDraft[idxFxM]) {
        if (t.dataset.fxCode != null) MOB_STATE.tripFxsDraft[idxFxM].c = t.value.toUpperCase();
        if (t.dataset.fxRate != null) MOB_STATE.tripFxsDraft[idxFxM].rRaw = t.value;
        var fxReadElM = $('m-kp-fxs-list') && $('m-kp-fxs-list').querySelector('[data-fx-read="' + idxFxM + '"]');
        if (fxReadElM && typeof tripSyncRateReadEl === 'function') {
          var drM = MOB_STATE.tripFxsDraft[idxFxM];
          tripSyncRateReadEl(fxReadElM, drM.rRaw != null ? drM.rRaw : drM.r, drM.c || '');
        }
      }
    }
  });

  root.addEventListener('change', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'm-where-month-select') {
      MOB_STATE.whereMonth = +t.value;
      MOB_STATE.whereLock = null;
      renderMobWhere();
    } else if (t.id === 'm-kas-debt-kind') {
      MOB_STATE.kasDebtKind = t.value || 'utang';
      renderMobKas();
    } else if (t.id === 'm-item-unit') {
      mobSyncItemCycleCustomRow();
    } else if (t.id === 'm-item-cycle-custom-unit') {
      if ($('m-item-form-err')) $('m-item-form-err').textContent = '';
    } else if (t.id === 'm-kas-flt-cat') {
      renderMobKas();
    } else if (t.id === 'm-kp-multi-cur' && typeof tripHandleFxsToggleChange === 'function') {
      var trEditTogM = MOB_STATE.tripModalMode === 'edit' ? mobActiveTrip() : null;
      tripHandleFxsToggleChange($('m-kp-multi-cur'), $('m-kp-fxs-wrap'), $('m-kp-fxs-list'), $('m-kp-fxs-add'), $('m-kp-fxs-err'), trEditTogM, function () { return MOB_STATE.tripFxsDraft || []; }, function (v) { MOB_STATE.tripFxsEnabled = !!v; }, showMobToast);
    } else if (t.id === 'm-act-use-fx' || t.id === 'm-act-au') {
      if (typeof tripSetFieldError === 'function') tripSetFieldError('m-act-ak-err', $('m-act-ak'), '', true);
      mobSyncActualPreview();
    } else if (t.id === 'm-it-cur' || t.id === 'm-bk-cur') {
      var rtElCurM = $(t.id === 'm-it-cur' ? 'm-it-rt' : 'm-bk-rt');
      if (rtElCurM && !(rtElCurM.dataset && rtElCurM.dataset.userEdited === '1')) rtElCurM.value = '';
      mobSyncTripEqPrev();
    } else if (t.dataset && t.dataset.msimtog != null) {
      var ix = +t.dataset.msimtog;
      if (SIM[ix]) { SIM[ix].off = !t.checked; renderMobSim(); }
    } else if (t.id === 'm-sim-mode' || t.id === 'm-sim-rep' || t.id === 'm-sim-item') {
      if (typeof mobSyncSimFormMode === 'function') mobSyncSimFormMode();
    } else if (t.id === 'm-set-rmh') {
      MOB_STATE.notifHorizon = +t.value || 7;
      if (typeof remHz !== 'undefined') { remHz = MOB_STATE.notifHorizon; if (typeof saveRemPrefs === 'function') saveRemPrefs(); }
      renderMobSettings();
    } else if (t.id === 'm-set-haptic-enabled') {
      rkSetHapticsEnabled(!!t.checked);
    } else if (t.id === 'm-set-notif-enabled' || t.id === 'm-set-notif-today' || t.id === 'm-set-notif-soon' || t.id === 'm-set-notif-late') {
      MOB_STATE.notifEnabled = !$('m-set-notif-enabled') || $('m-set-notif-enabled').checked;
      MOB_STATE.notifToday = !$('m-set-notif-today') || $('m-set-notif-today').checked;
      MOB_STATE.notifSoon = !$('m-set-notif-soon') || $('m-set-notif-soon').checked;
      MOB_STATE.notifLate = !$('m-set-notif-late') || $('m-set-notif-late').checked;
      if (t.id === 'm-set-notif-enabled') {
        if (typeof rkSetNotifReset === 'function') rkSetNotifReset(!MOB_STATE.notifEnabled);
        var curPerm = (typeof rkNotify !== 'undefined' && rkNotify.getPermission) ? rkNotify.getPermission() : (typeof Notification !== 'undefined' && Notification ? Notification.permission : 'unsupported');
        if (MOB_STATE.notifEnabled && curPerm === 'default' && typeof requestNotifPermission === 'function') {
          requestNotifPermission();
        }
      }
      renderMobSettings();
      renderMobNotifPopover();
    } else if (t.hasAttribute && t.hasAttribute('data-mck-tog')) {
      var trc = mobActiveTrip(), c0 = trc && trc.ck.find(function (x) { return x.id === t.getAttribute('data-mck-tog'); });
      if (c0) { c0.done = t.checked; save(); mobPreserveScroll(function () { syncUI(); }); }
    } else if (t.id === 'm-xl-file') {
      var fXl = t.files && t.files[0];
      try { t.value = ''; } catch (err) {}
      if (!fXl || MOB_XL_BUSY || typeof loadXlsx !== 'function' || typeof xlParse !== 'function') return;
      mobSetXlBusy(true);
      mobLoadXlsxWithTimeout().then(function (X) {
        var fr = new FileReader();
        fr.onload = function () {
          mobSetXlBusy(false);
          try {
            var dXl = xlParse(X.read(fr.result, { type: 'array', cellDates: true }));
            if (dXl.error) {
              MOB_XL_DATA = null;
              showMobToast(dXl.error);
              return;
            }
            if (!dXl.it.length && !dXl.bk.length) {
              showMobToast('Format tidak dikenali. Unduh Template Excel lalu isi sesuai kolomnya.');
              return;
            }
            MOB_XL_DATA = dXl;
            if ($('m-xl-summary')) $('m-xl-summary').textContent = typeof xlSummaryText === 'function' ? xlSummaryText(dXl) : (dXl.it.length + ' kegiatan, ' + dXl.bk.length + ' pemesanan.');
            if ($('m-xl-name')) $('m-xl-name').value = (fXl.name || 'Perjalanan').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 30);
            if ($('m-xl-cur')) $('m-xl-cur').value = dXl.cur || (dXl.fx ? 'JPY' : '');
            if ($('m-xl-rate')) $('m-xl-rate').value = '';
            if ($('m-xl-err')) $('m-xl-err').textContent = '';
            mobSyncRateReadHints();
            mobOpenSheet('m-sheet-trip-xl');
          } catch (err) {
            MOB_XL_DATA = null;
            showMobToast('File tidak bisa dibaca. Coba simpan ulang sebagai .xlsx.');
          }
        };
        fr.onerror = function () {
          mobSetXlBusy(false);
          MOB_XL_DATA = null;
          showMobToast('File tidak dapat dibaca. Pastikan file valid dan tidak rusak.');
        };
        fr.readAsArrayBuffer(fXl);
      }).catch(function (err) {
        mobSetXlBusy(false);
        MOB_XL_DATA = null;
        showMobToast((err && err.message) || 'Pustaka Excel gagal dimuat. Periksa koneksi internet.');
      });
    } else if (t.id === 'm-kp-use-budget') {
      syncMobTripBudgetWrap();
    } else if (t.id === 'm-trip-note') {
      clearTimeout(window._mobNoteT);
      var trCh = mobActiveTrip();
      if (trCh) { trCh.note = t.value; save(); showMobToast('Catatan disimpan'); }
    } else if (t.dataset && t.dataset.mdtDay != null) {
      clearTimeout(window._mobDtT);
      var trDt = mobActiveTrip(), dKey = t.dataset.mdtDay;
      if (trDt && ISO_RE.test(dKey)) {
        if (!trDt.dt || typeof trDt.dt !== 'object') trDt.dt = {};
        var dtVal = String(t.value || '').trim().slice(0, 60);
        if (dtVal) trDt.dt[dKey] = dtVal;
        else delete trDt.dt[dKey];
        save();
        showMobToast('Judul hari disimpan');
      }
    }
  });

  root.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (!f) return;
    if (f.id === 'm-kas-form') {
      var P = kasLinked(),
        amt = getRpVal('m-kas-amt'),
        d = $('m-kas-date') && $('m-kas-date').value || todayISO(),
        note = $('m-kas-note') && $('m-kas-note').value.trim().slice(0, 40) || '',
        isDebtM = MOB_STATE.kasType === 'debt';
      if (!(amt > 0)) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-kas-amt'));
        showMobToast('Isi nominal yang valid');
        return;
      }
      var o;
      if (isDebtM) {
        var dkindM = $('m-kas-debt-kind') ? $('m-kas-debt-kind').value : (MOB_STATE.kasDebtKind || 'utang');
        var dNameM = ($('m-kas-debt-name') && $('m-kas-debt-name').value || '').trim().slice(0, 40);
        if (!dNameM) {
          if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-kas-debt-name'));
          showMobToast('Isi nama orang');
          return;
        }
        var dMetaM = typeof brDebtKindMeta === 'function' ? brDebtKindMeta(dkindM) : { dir: (dkindM === 'utang' || dkindM === 'bayar-piutang') ? '+' : '-', cat: 'Utang', verb: dkindM };
        o = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d: d, t: dMetaM.dir, amt: amt, cat: dMetaM.cat, note: dNameM + ' · ' + dMetaM.verb, debt: true, debtName: dNameM, debtKind: dkindM };
      } else {
        o = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d: d, t: MOB_STATE.kasType, amt: amt, cat: MOB_STATE.kasCat, note: note };
      }
      if (!window.rkProtoApkKas.assignCard(o)) return;
      P.tx.push(o);
      if (o.t === '-' && !o.debt && typeof autoMatchTx === 'function') autoMatchTx(o);
      f.reset();
      if ($('m-kas-debt-name')) $('m-kas-debt-name').value = '';
      mobSetDateVal('m-kas-date', window.rkProtoApkKas.defaultDate());
      if ($('m-kas-amt')) $('m-kas-amt').placeholder = '0';
      if ($('m-kas-amt-readout')) $('m-kas-amt-readout').textContent = 'Rp 0';
      save();
      syncUI();
      showMobToast('Transaksi disimpan');
      if (window.rkProtoApkKas && window.rkProtoApkKas.onTxSaved) window.rkProtoApkKas.onTxSaved();
    } else if (f.id === 'm-item-form') {
      if ($('m-item-form-err')) $('m-item-form-err').textContent = '';
      var nm = ($('m-item-name') && $('m-item-name').value || '').trim();
      if (MOB_STATE.itemEditId) {
        if (!nm) {
          if ($('m-item-form-err')) $('m-item-form-err').textContent = 'Nama tagihan belum diisi.';
          if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-item-name'));
          showMobToast('Lengkapi nama tagihan');
          return;
        }
        S.items = S.items.map(function (x) {
          if (x.id != MOB_STATE.itemEditId) return x;
          var bfBrE = window.__rkApkBfBrand || {}; var updItM = Object.assign({}, x, { name: nm, cat: MOB_STATE.itemCat || 'Tagihan rutin', brandMode: bfBrE.brandMode || 'auto', brandOnlineDomain: bfBrE.brandOnlineDomain || '' }); if (typeof window.rkSyncPaidTxsForBillItem === 'function') window.rkSyncPaidTxsForBillItem(updItM); return updItM;
        });
        resetMobItemForm();
        save();
        syncUI();
        showMobToast(nm + ' diperbarui');
        return;
      }
      var pr = getRpVal('m-item-price'),
        cycResM = typeof brResolveCycleEl === 'function'
          ? brResolveCycleEl('m-item-unit', 'm-item-cycle-custom-n', 'm-item-cycle-custom-unit', 'bulan')
          : { n: 1, unit: 'bulan', error: '' },
        st = $('m-item-start') && ISO_RE.test($('m-item-start').value) ? $('m-item-start').value : mobDefaultItemStart();
      if (!nm || !(pr > 0) || cycResM.error) {
        var mErr = !nm ? 'Nama tagihan belum diisi.' : !(pr > 0) ? 'Nominal harus lebih dari Rp 0.' : cycResM.error;
        var mTarget = !nm ? $('m-item-name') : !(pr > 0) ? $('m-item-price') : (cycResM.field === 'unit' ? cycResM.uEl : cycResM.nEl);
        if ($('m-item-form-err')) $('m-item-form-err').textContent = mErr;
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid(mTarget);
        showMobToast(cycResM.error && nm && pr > 0 ? cycResM.error : 'Lengkapi nama & nominal');
        return;
      }
      var bfBrA = window.__rkApkBfBrand || {}; S.items.push({ id: Date.now() + Math.floor(Math.random() * 1000), name: nm, price: pr, n: cycResM.n, unit: cycResM.unit, start: st, end: '', cnt: 0, cat: MOB_STATE.itemCat || 'Tagihan rutin', brandMode: bfBrA.brandMode || 'auto', brandOnlineDomain: bfBrA.brandOnlineDomain || '', ch: [] });
      resetMobItemForm();
      save();
      syncUI();
      showMobToast(nm + ' tersimpan');
    } else if (f.id === 'm-sim-form') {
      var mMode = $('m-sim-mode') ? $('m-sim-mode').value : 'cashflow';
      var setMErr = function (msg) { if ($('m-sim-err')) $('m-sim-err').textContent = msg; };
      setMErr('');
      var yM = +S.year || 2026;
      if (mMode === 'saldo') {
        if ($('m-sim-price') && $('m-sim-price').value.trim() === '') {
          setMErr('Isi saldo awal baru.');
          if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-sim-price'));
          return;
        }
        SIM.push({ k: 'saldo', name: 'Saldo Awal Baru', amt: Math.max(0, getRpVal('m-sim-price')), m: smEff() });
      } else if (mMode === 'stop' || mMode === 'price' || mMode === 'shift') {
        var mItId = $('m-sim-item') ? $('m-sim-item').value : '';
        if (!mItId) {
          setMErr('Pilih tagihan yang masih punya jadwal tersisa.');
          if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-sim-item'));
          return;
        }
        if (mMode === 'shift') {
          var mfD = $('m-sim-shift-from') ? $('m-sim-shift-from').value : '';
          var mtD = $('m-sim-shift-to') ? $('m-sim-shift-to').value.trim() : '';
          if (!mfD || !/^\d{4}-\d{2}-\d{2}$/.test(mtD) || mtD.slice(0, 4) !== String(yM) || mfD === mtD) {
            setMErr('Isi tanggal baru valid di tahun ' + yM + ' (format YYYY-MM-DD).');
            if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-sim-shift-to'));
            return;
          }
          SIM.push({ k: 'shift', id: mItId, m: +mfD.slice(5, 7) - 1, from: mfD, to: mtD });
        } else {
          var mMm = $('m-sim-month') && $('m-sim-month').value !== '' ? +$('m-sim-month').value : smEff();
          if (mMode === 'price') {
            var mp = getRpVal('m-sim-price');
            if (!(mp > 0)) {
              setMErr('Isi harga baru lebih dari 0.');
              if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-sim-price'));
              return;
            }
            SIM.push({ k: 'price', id: mItId, m: mMm, amt: mp });
          } else {
            SIM.push({ k: 'stop', id: mItId, m: mMm });
          }
        }
      } else {
        var sk = $('m-sim-kind').value, sn = $('m-sim-title').value.trim(), sa = getRpVal('m-sim-price');
        var mRep = $('m-sim-rep') ? $('m-sim-rep').value : 'bulan';
        var mMon = $('m-sim-month') && $('m-sim-month').value !== '' ? +$('m-sim-month').value : smEff();
        var mCnt = Math.max(1, Math.min(12, parseInt($('m-sim-cnt') ? $('m-sim-cnt').value : '3', 10) || 1));
        if (!sn || !(sa > 0)) {
          setMErr(!sn ? 'Isi nama skenario.' : 'Isi nominal lebih dari 0.');
          if (typeof rkShakeInvalid === 'function') rkShakeInvalid(!sn ? $('m-sim-title') : $('m-sim-price'));
          return;
        }
        SIM.push({ k: sk, name: sn.slice(0, 30), amt: sa, m: mMon, rep: mRep, n: mCnt });
      }
      f.reset();
      if ($('m-sim-mode')) $('m-sim-mode').value = mMode;
      if ($('m-sim-slider')) $('m-sim-slider').value = '500000';
      if ($('m-sim-readout')) $('m-sim-readout').textContent = 'Rp 0';
      renderMobSim();
      showMobToast('Skenario ditambahkan');
    } else if (f.id === 'm-trip-meta-form') {
      var tnm = $('m-kp-name').value.trim().slice(0, 30);
      if (!tnm) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-kp-name'));
        return;
      }
      var useB = $('m-kp-use-budget') && $('m-kp-use-budget').value === '1',
        cur = ($('m-kp-cur') && $('m-kp-cur').value.trim().toUpperCase()) || '',
        rtRaw = $('m-kp-rate') && $('m-kp-rate').value,
        rt = typeof tripParseRateLocale === 'function' ? tripParseRateLocale(rtRaw) : 0,
        stD = $('m-kp-start').value || '', enD = $('m-kp-end').value || '', budV = useB ? getRpVal('m-kp-budget') : 0;
      var metaErrM = typeof tripValidateMetaInput === 'function' ? tripValidateMetaInput(stD, enD, cur, rtRaw) : null;
      if (metaErrM) {
        if (typeof rkShakeInvalid === 'function') {
          var badM = metaErrM.field === 'end' ? ($('m-kp-end-trig') || $('m-kp-name')) : metaErrM.field === 'cur' ? $('m-kp-cur') : $('m-kp-rate');
          rkShakeInvalid(badM);
        }
        showMobToast(metaErrM.error);
        return;
      }
      var isEditMetaM = (MOB_STATE.tripModalMode === 'edit' && mobActiveTrip());
      var fxResM = { error: '', fxs: [], renames: [] };
      if (MOB_STATE.tripFxsEnabled && typeof tripValidateFxsRows === 'function') {
        fxResM = tripValidateFxsRows(cur, MOB_STATE.tripFxsDraft || []);
        if (fxResM.error) {
          if ($('m-kp-fxs-err')) $('m-kp-fxs-err').textContent = fxResM.error;
          showMobToast(fxResM.error);
          return;
        }
      } else if (isEditMetaM && typeof tripCountAllExtraCurUsage === 'function') {
        var uOffM = tripCountAllExtraCurUsage(mobActiveTrip());
        if (uOffM.total > 0) {
          var offMsgM = tripFormatCurUsageMsg(uOffM);
          if ($('m-kp-fxs-err')) $('m-kp-fxs-err').textContent = offMsgM;
          showMobToast(offMsgM);
          return;
        }
      }
      var commitMetaM = function () {
        if (isEditMetaM) {
          var trMetaM = mobActiveTrip();
          Object.assign(trMetaM, { name: tnm, start: stD, end: enD, budget: budV, cur: cur, rate: cur ? rt : 0 });
          if (MOB_STATE.tripFxsEnabled) {
            if (typeof tripApplyFxsRenames === 'function') tripApplyFxsRenames(trMetaM, fxResM.renames);
            trMetaM.fxs = fxResM.fxs;
          } else {
            delete trMetaM.fxs;
          }
        } else {
          var pid = 'p' + Date.now().toString(36);
          var newProfM = {
            id: pid, name: tnm, saldo: 0, link: false,
            start: stD, end: enD, budget: budV, cur: cur, rate: cur ? rt : 0,
            dt: {}, tx: [], it: [], bk: [], lk: [], ck: [], note: '', goal: null,
          };
          if (MOB_STATE.tripFxsEnabled) newProfM.fxs = fxResM.fxs;
          ALL.kas.pr[pid] = newProfM;
          MOB_STATE.tripId = pid;
          MOB_STATE.tripView = 'detail';
          MOB_STATE.tripSub = 'ring';
        }
        mobCloseSheet('m-sheet-trip');
        save();
        syncUI();
        showMobToast(isEditMetaM ? 'Perjalanan diperbarui' : 'Perjalanan dibuat');
      };
      if (isEditMetaM && typeof tripCountItemsOutsideRange === 'function') {
        var outMetaM = tripCountItemsOutsideRange(mobActiveTrip(), stD, enD);
        if (outMetaM > 0) {
          askConfirm(outMetaM + ' item berada di luar rentang baru. Tetap simpan?', commitMetaM, 'Tetap simpan', 'Konfirmasi rentang tanggal');
          return;
        }
      }
      commitMetaM();
    } else if (f.id === 'm-trip-itin-form') {
      var trI = mobActiveTrip(), pl = ($('m-it-place') && $('m-it-place').value || '').trim();
      if (!trI || !pl) { if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-it-place')); return; }
      var editItIdM = MOB_STATE.tripEditIt;
      var oldItM = editItIdM ? (trI.it || []).find(function (x) { return x.id === editItIdM; }) : null;
      var dayItM = ($('m-it-day') && $('m-it-day').value) || trI.start || todayISO();
      var itDtErrM = typeof tripValidateItinDate === 'function' ? tripValidateItinDate(trI, dayItM, oldItM) : null;
      if (itDtErrM) {
        if (typeof tripSetFieldError === 'function') tripSetFieldError('m-it-day-err', $('m-it-day-trig'), itDtErrM.error, true);
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-it-day-trig'));
        showMobToast(itDtErrM.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('m-it-day-err', $('m-it-day-trig'), '', true);
      var rawTm = ($('m-it-time') && $('m-it-time').value || '').trim(),
        rawTm2 = ($('m-it-time2') && $('m-it-time2').value || '').trim(),
        parsedTm = typeof tmParse === 'function' ? tmParse(rawTm) : rawTm.replace('.', ':'),
        parsedTm2 = typeof tmParse === 'function' ? tmParse(rawTm2) : rawTm2.replace('.', ':');
      if (parsedTm === null || parsedTm2 === null) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid(parsedTm === null ? $('m-it-time') : $('m-it-time2'));
        showMobToast('Jam memakai format 24 jam, mis. 14.00 atau 09.30.');
        return;
      }
      var itLinkResM = typeof tripValidateAndNormUrl === 'function'
        ? tripValidateAndNormUrl($('m-it-link') && $('m-it-link').value)
        : { ok: true, url: ($('m-it-link') && $('m-it-link').value || '').trim(), error: '' };
      if (!itLinkResM.ok) {
        if (typeof tripSetFieldError === 'function') tripSetFieldError('m-it-link-err', $('m-it-link'), itLinkResM.error, true);
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-it-link'));
        showMobToast(itLinkResM.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('m-it-link-err', $('m-it-link'), '', true);
      var rawPay = $('m-it-pay') ? $('m-it-pay').value : 'cash';
      var itCurSpecM = typeof tripParseCurSelectVal === 'function' ? tripParseCurSelectVal(trI, $('m-it-cur') && $('m-it-cur').value) : { fx: $('m-it-cur') && $('m-it-cur').value === 'fx', c: '' };
      var patchItM = {
        day: dayItM,
        time: parsedTm,
        time2: parsedTm2,
        place: pl.slice(0, 120),
        cat: $('m-it-cat') ? $('m-it-cat').value : 'Transport',
        est: getRpVal('m-it-est'),
        fx: !!(trI.cur && itCurSpecM.fx),
        pay: /^(ic|on|cash)$/.test(rawPay) ? rawPay : '',
        link: itLinkResM.url,
        note: ($('m-it-note') && $('m-it-note').value || '').trim().slice(0, 200),
      };
      if (patchItM.fx && itCurSpecM.c) patchItM.c = itCurSpecM.c;
      var commitItSubmitM = function (stripActualItM) {
        var newItIdM = '';
        if (editItIdM) {
          trI.it = trI.it.map(function (x) {
            if (x.id !== editItIdM) return x;
            var mergedItM = typeof tripMergeItemEdit === 'function' ? tripMergeItemEdit(x, patchItM, $('m-it-rt'), false) : Object.assign({}, x, patchItM);
            if (stripActualItM) {
              delete mergedItM.ax;
              delete mergedItM.ak;
              delete mergedItM.au;
            }
            return mergedItM;
          });
          MOB_STATE.tripEditIt = null;
        } else {
          newItIdM = typeof kid === 'function' ? kid('i') : ('i' + Date.now().toString(36));
          trI.it.push(Object.assign({
            id: newItIdM,
            done: false, rec: '',
          }, patchItM));
        }
        save();
        syncUI();
        if (editItIdM) {
          showMobToast('Kegiatan diperbarui');
          if (typeof tripScrollBackToEditedRow === 'function') {
            tripScrollBackToEditedRow($('m-trip-root') && $('m-trip-root').querySelector('[data-it-row="' + editItIdM + '"]'), true);
          }
        } else {
          var savedTrItIdM = trI.id;
          showMobToast('Kegiatan disimpan', null, {
            tone: 'success',
            duration: 7000,
            action: {
              label: 'Lihat',
              onClick: function () {
                if (typeof tripFocusItemFromToast === 'function') tripFocusItemFromToast(savedTrItIdM, 'itin', newItIdM, true);
              },
            },
          });
        }
      };
      if (editItIdM && oldItM && typeof tripConfirmCurrencyChangeIfActual === 'function') {
        tripConfirmCurrencyChangeIfActual(trI, oldItM, patchItM.fx, patchItM.c, commitItSubmitM);
      } else {
        commitItSubmitM(false);
      }
    } else if (f.id === 'm-trip-book-form') {
      var trB = mobActiveTrip(), bt = ($('m-bk-title') && $('m-bk-title').value || '').trim(), bAmt = getRpVal('m-bk-amt');
      if (!trB || !bt) { if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-bk-title')); return; }
      if (!(bAmt > 0)) { if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-bk-amt')); return; }
      var editBkIdM = MOB_STATE.tripEditBk;
      var oldBkM = editBkIdM ? (trB.bk || []).find(function (x) { return x.id === editBkIdM; }) : null;
      var bkCurSpecM = typeof tripParseCurSelectVal === 'function' ? tripParseCurSelectVal(trB, $('m-bk-cur') && $('m-bk-cur').value) : { fx: $('m-bk-cur') && $('m-bk-cur').value === 'fx', c: '' };
      var patchBkM = {
        title: bt.slice(0, 120),
        cat: $('m-bk-cat') ? $('m-bk-cat').value : 'Transport',
        amt: bAmt,
        fx: !!(trB.cur && bkCurSpecM.fx),
        a: ($('m-bk-start') && $('m-bk-start').value) || '',
        b: ($('m-bk-end') && $('m-bk-end').value) || '',
      };
      if (patchBkM.fx && bkCurSpecM.c) patchBkM.c = bkCurSpecM.c;
      var bkDtErrM = typeof tripValidateBookingDates === 'function'
        ? tripValidateBookingDates(trB, patchBkM.a, patchBkM.b, oldBkM)
        : (typeof tripValidateDates === 'function' ? tripValidateDates(patchBkM.a, patchBkM.b) : null);
      if (bkDtErrM) {
        var badTrigsM = bkDtErrM.field === 'end' && !bkDtErrM.badStart
          ? [$('m-bk-end-trig')]
          : (bkDtErrM.badStart && bkDtErrM.badEnd ? [$('m-bk-start-trig'), $('m-bk-end-trig')] : [$('m-bk-start-trig') || $('m-bk-end-trig')]);
        if (typeof tripSetFieldError === 'function') tripSetFieldError('m-bk-date-err', badTrigsM, bkDtErrM.error, true);
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid(badTrigsM[0] || $('m-bk-title'));
        showMobToast(bkDtErrM.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('m-bk-date-err', [$('m-bk-start-trig'), $('m-bk-end-trig')], '', true);
      var bkLinkResM = typeof tripValidateAndNormUrl === 'function'
        ? tripValidateAndNormUrl($('m-bk-link') && $('m-bk-link').value)
        : { ok: true, url: '', error: '' };
      if (!bkLinkResM.ok) {
        if (typeof tripSetFieldError === 'function') tripSetFieldError('m-bk-link-err', $('m-bk-link'), bkLinkResM.error, true);
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-bk-link'));
        showMobToast(bkLinkResM.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('m-bk-link-err', $('m-bk-link'), '', true);
      patchBkM.link = bkLinkResM.url;
      var commitBkSubmitM = function (stripActualBkM) {
        var newBkIdM = '';
        if (editBkIdM) {
          trB.bk = trB.bk.map(function (x) {
            if (x.id !== editBkIdM) return x;
            var mergedBkM = typeof tripMergeBkEdit === 'function' ? tripMergeBkEdit(x, patchBkM, $('m-bk-rt')) : Object.assign({}, x, patchBkM);
            if (stripActualBkM) {
              delete mergedBkM.ax;
              delete mergedBkM.ak;
              delete mergedBkM.au;
            }
            return mergedBkM;
          });
          MOB_STATE.tripEditBk = null;
        } else {
          newBkIdM = typeof kid === 'function' ? kid('b') : ('b' + Date.now().toString(36));
          trB.bk.push(Object.assign({
            id: newBkIdM,
            pay: 'on', paid: false, rec: '',
          }, patchBkM));
        }
        save();
        syncUI();
        if (editBkIdM) {
          showMobToast('Pemesanan diperbarui');
          if (typeof tripScrollBackToEditedRow === 'function') {
            tripScrollBackToEditedRow($('m-trip-root') && $('m-trip-root').querySelector('[data-bk-row="' + editBkIdM + '"]'), true);
          }
        } else {
          var savedTrBkIdM = trB.id;
          showMobToast('Pemesanan disimpan', null, {
            tone: 'success',
            duration: 7000,
            action: {
              label: 'Lihat',
              onClick: function () {
                if (typeof tripFocusItemFromToast === 'function') tripFocusItemFromToast(savedTrBkIdM, 'book', newBkIdM, true);
              },
            },
          });
        }
      };
      if (editBkIdM && oldBkM && typeof tripConfirmCurrencyChangeIfActual === 'function') {
        tripConfirmCurrencyChangeIfActual(trB, oldBkM, patchBkM.fx, patchBkM.c, commitBkSubmitM);
      } else {
        commitBkSubmitM(false);
      }
    } else if (f.id === 'm-trip-actual-form') {
      var tgtSaveM = MOB_STATE.tripActTarget, trActSaveM = typeof mobActiveTrip === 'function' ? mobActiveTrip() : null;
      if (!tgtSaveM || !trActSaveM) return;
      var isBkSaveM = tgtSaveM.kind === 'bk';
      var arrSaveM = isBkSaveM ? (trActSaveM.bk || []) : (trActSaveM.it || []);
      var itemSaveM = arrSaveM.find(function (o) { return o && o.id === tgtSaveM.id; });
      if (!itemSaveM) return;
      if (typeof tripApplyActualSubmit === 'function') {
        var resActM = tripApplyActualSubmit(trActSaveM, itemSaveM, 'm-act', true);
        if (!resActM || !resActM.ok) return;
      }
      var focusBackIdM = itemSaveM.id, focusBackAttrM = isBkSaveM ? 'data-mbk-act' : 'data-mit-act';
      save();
      MOB_STATE._tripActReturnFocus = null;
      mobCloseSheet('m-sheet-actual');
      mobPreserveScroll(function () { syncUI(); });
      var backBtnM = $('m-trip-root') && $('m-trip-root').querySelector('[' + focusBackAttrM + '="' + focusBackIdM + '"]');
      if (backBtnM && typeof backBtnM.focus === 'function') {
        try { backBtnM.focus({ preventScroll: true }); } catch (err) {}
      }
      showMobToast('Harga aktual disimpan');
    } else if (f.id === 'm-trip-ck-form') {
      var trC = mobActiveTrip(), txt = ($('m-ck-inp') && $('m-ck-inp').value || '').trim();
      if (!trC || !txt) { if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-ck-inp')); return; }
      trC.ck.push({ id: typeof kid === 'function' ? kid('c') : ('c' + Date.now().toString(36)), text: txt.slice(0, 60), done: false });
      f.reset();
      save();
      mobPreserveScroll(function () { syncUI(); });
      showMobToast('Checklist ditambahkan');
    } else if (f.id === 'm-trip-lk-form') {
      var trL = mobActiveTrip(),
        tl = ($('m-lk-title') && $('m-lk-title').value || '').trim(),
        ul = ($('m-lk-url') && $('m-lk-url').value || '').trim();
      if (!trL || !tl || !ul) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid(!tl ? $('m-lk-title') : $('m-lk-url'));
        return;
      }
      var normU = /^https?:\/\//i.test(ul) ? ul : 'https://' + ul;
      var validU = typeof okUrl === 'function' ? okUrl(normU) : /^https?:\/\/[^\s"'<>]+$/i.test(normU);
      if (!validU) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-lk-url'));
        showMobToast('Tautan tidak valid');
        return;
      }
      if (!Array.isArray(trL.lk)) trL.lk = [];
      trL.lk.push({ id: typeof kid === 'function' ? kid('l') : ('l' + Date.now().toString(36)), title: tl.slice(0, 80), url: normU.slice(0, 400) });
      f.reset();
      save();
      syncUI();
      showMobToast('Tautan ditambahkan');
    } else if (f.id === 'm-trip-goal-form') {
      var trG = mobActiveTrip();
      if (!trG) return;
      var tv = getRpVal('m-tg-t'),
        s0Val = getRpVal('m-tg-s0'),
        linkVal = !$('m-tg-link') || $('m-tg-link').value !== '0',
        fromVal = ($('m-tg-from') && $('m-tg-from').value) || todayISO().slice(0, 7),
        toVal = ($('m-tg-to') && $('m-tg-to').value) || (S.year + '-12'),
        gc = typeof goalCompute === 'function'
          ? goalCompute(tv, s0Val, fromVal, toVal, linkVal)
          : (function () {
              var okM = /^\d{4}-\d{2}$/.test(fromVal) && /^\d{4}-\d{2}$/.test(toVal) && toVal >= fromVal;
              var nM = okM && typeof monthList === 'function' ? monthList(fromVal, toVal).length : 0;
              return { link: linkVal, t: tv, s0: s0Val, from: fromVal, to: toVal, n: nM, per: nM && tv > s0Val ? Math.ceil((tv - s0Val) / nM / 1000) * 1000 : 0 };
            })();
      if (!(gc.t > 0)) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-tg-t'));
        showMobToast('Isi target tabungan.');
        return;
      }
      if (!gc.n) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-tg-to'));
        showMobToast('Bulan terakhir tidak boleh sebelum bulan mulai.');
        return;
      }
      if (!gc.per) {
        if (typeof rkShakeInvalid === 'function') rkShakeInvalid($('m-tg-t'));
        showMobToast('Dana yang terkumpul sudah mencapai target.');
        return;
      }
      var wasGoalEditM = !!MOB_STATE.tripGoalEdit;
      trG.goal = { t: gc.t, s0: gc.s0, from: gc.from, to: gc.to, per: gc.per, link: gc.link };
      MOB_STATE.tripGoalEdit = false;
      save(); syncUI(); showMobToast('Target tabungan disimpan');
      if (wasGoalEditM && typeof tripScrollBackToEditedRow === 'function') {
        tripScrollBackToEditedRow($('m-tg-card'), true);
      }
    } else if (f.id === 'm-trip-xl-form') {
      if (!MOB_XL_DATA || typeof xlValidateMeta !== 'function' || typeof xlBuildProfile !== 'function') return;
      var valXl = xlValidateMeta(MOB_XL_DATA, $('m-xl-name') && $('m-xl-name').value, $('m-xl-cur') && $('m-xl-cur').value, $('m-xl-rate') && $('m-xl-rate').value);
      if (valXl.error) {
        if ($('m-xl-err')) $('m-xl-err').textContent = valXl.error;
        if (typeof rkShakeInvalid === 'function') {
          var badEl = !$('m-xl-name').value.trim() ? $('m-xl-name') : (/kurs/i.test(valXl.error) ? $('m-xl-rate') : $('m-xl-cur'));
          rkShakeInvalid(badEl);
        }
        return;
      }
      var dXlOk = MOB_XL_DATA,
        builtXl = xlBuildProfile(dXlOk, valXl.name, valXl.cur, valXl.rate);
      MOB_XL_DATA = null;
      ALL.kas.pr[builtXl.id] = builtXl.profile;
      mobCloseSheet('m-sheet-trip-xl');
      save();
      if (MOB_STATE.tab !== 'trip') switchMobileTab('trip');
      MOB_STATE.tripId = builtXl.id;
      MOB_STATE.tripView = 'detail';
      MOB_STATE.tripSub = 'ring';
      MOB_STATE.tripEditIt = null;
      MOB_STATE.tripEditBk = null;
      MOB_STATE.tripGoalEdit = false;
      syncUI();
      showMobToast('Perjalanan diimpor: ' + dXlOk.it.length + ' kegiatan, ' + dXlOk.bk.length + ' pemesanan.' + (typeof tripImportOfflineNote === 'function' ? tripImportOfflineNote() : ''));
    }
  });
}

