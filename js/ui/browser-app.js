/**
 * Browser Mode Fiscal Atelier Controller (berbasis 100% struktur mockup-preview.html).
 * Menghubungkan seluruh antarmuka #browser-shell langsung ke state ALL/S,
 * kalkulasi js/core/*, modal inti (price-modal/skiprange/io/report), dan sinkronisasi Supabase.
 */
'use strict';

var BR_CAT_META = {
  Investasi: {
    hex: '#0D9488',
    grad: ['#10B981', '#0284C7'],
    svg: '<rect x="5" y="13" width="3" height="6" rx="1" fill="#FDE047"/><rect x="10.5" y="9" width="3" height="10" rx="1" fill="#FFFFFF"/><rect x="16" y="5" width="3" height="14" rx="1" fill="#A7F3D0"/><path d="M5 10l5-4 4 3 5-5" fill="none" stroke="#FDE047" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'Tagihan rutin': {
    hex: '#2563EB',
    grad: ['#3B82F6', '#4F46E5'],
    svg: '<path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" fill="#FDE047" stroke="#FFFFFF" stroke-width="1.3" stroke-linejoin="round"/>',
  },
  Kesehatan: {
    hex: '#059669',
    grad: ['#10B981', '#0D9488'],
    svg: '<path d="M12 3.5l7 3v5c0 4.6-3 8.1-7 9.5-4-1.4-7-4.9-7-9.5v-5l7-3z" fill="#FFFFFF" fill-opacity="0.94"/><path d="M12 8v7M8.5 11.5h7" stroke="#EF4444" stroke-width="2.4" stroke-linecap="round"/>',
  },
  Hiburan: {
    hex: '#9333EA',
    grad: ['#A855F7', '#EC4899'],
    svg: '<rect x="3.5" y="6" width="17" height="12" rx="3" fill="#FFFFFF" fill-opacity="0.92"/><polygon points="10,9.5 16,12.5 10,15.5" fill="#9333EA"/><circle cx="18" cy="7" r="2.3" fill="#FACC15"/>',
  },
  'Makan & Minum': {
    hex: '#EA580C',
    grad: ['#F97316', '#EAB308'],
    svg: '<path d="M4 12h16c0 4.5-3.4 7.5-8 7.5S4 16.5 4 12z" fill="#FFFFFF"/><path d="M8 8.5c0-1.3 1-1.8 1-3M12 8.5c0-1.3 1-1.8 1-3M16 8.5c0-1.3 1-1.8 1-3" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>',
  },
  Makanan: {
    hex: '#EA580C',
    grad: ['#F97316', '#EAB308'],
    svg: '<path d="M4 12h16c0 4.5-3.4 7.5-8 7.5S4 16.5 4 12z" fill="#FFFFFF"/><path d="M8 8.5c0-1.3 1-1.8 1-3M12 8.5c0-1.3 1-1.8 1-3M16 8.5c0-1.3 1-1.8 1-3" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>',
  },
  Transportasi: {
    hex: '#0284C7',
    grad: ['#0EA5E9', '#06B6D4'],
    svg: '<rect x="6" y="4" width="12" height="13" rx="3.5" fill="#FFFFFF"/><rect x="8.5" y="6.5" width="7" height="4.5" rx="1" fill="#0284C7"/><circle cx="9" cy="14" r="1.2" fill="#F59E0B"/><circle cx="15" cy="14" r="1.2" fill="#F59E0B"/><path d="M8 17l-2 3M16 17l2 3" stroke="#BAE6FD" stroke-width="2" stroke-linecap="round"/>',
  },
  Transport: {
    hex: '#0284C7',
    grad: ['#0EA5E9', '#06B6D4'],
    svg: '<rect x="6" y="4" width="12" height="13" rx="3.5" fill="#FFFFFF"/><rect x="8.5" y="6.5" width="7" height="4.5" rx="1" fill="#0284C7"/><circle cx="9" cy="14" r="1.2" fill="#F59E0B"/><circle cx="15" cy="14" r="1.2" fill="#F59E0B"/><path d="M8 17l-2 3M16 17l2 3" stroke="#BAE6FD" stroke-width="2" stroke-linecap="round"/>',
  },
  Belanja: {
    hex: '#D97706',
    grad: ['#F59E0B', '#EA580C'],
    svg: '<path d="M6 8h12l-1 12H7L6 8z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>',
  },
  Penginapan: {
    hex: '#4F46E5',
    grad: ['#6366F1', '#3B82F6'],
    svg: '<path d="M3 18v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 14h18" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>',
  },
  Gaji: {
    hex: '#16A34A',
    grad: ['#16A34A', '#65A30D'],
    svg: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.5" fill="#ECFDF5"/><circle cx="12" cy="12" r="2.8" fill="#16A34A"/><path d="M17 4.5l2.5-1.5M20 7.5l2 0" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>',
  },
  Bonus: {
    hex: '#D97706',
    grad: ['#F59E0B', '#E11D48'],
    svg: '<path d="M12 3.5l2.5 5.1 5.6.8-4.1 4 1 5.6L12 16.3 7 19l1-5.6-4.1-4 5.6-.8L12 3.5z" fill="#FFFFFF" fill-opacity="0.96"/><circle cx="18.5" cy="5.5" r="1.7" fill="#FDE047"/>',
  },
  Freelance: {
    hex: '#7C3AED',
    grad: ['#8B5CF6', '#4F46E5'],
    svg: '<rect x="4.5" y="5.5" width="15" height="10" rx="2" fill="#FFFFFF" fill-opacity="0.95"/><rect x="7" y="8" width="10" height="5" rx="1" fill="#7C3AED"/><path d="M9.5 10.5h5" stroke="#FDE047" stroke-width="1.8" stroke-linecap="round"/><path d="M2.5 18h19" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>',
  },
  Usaha: {
    hex: '#EA580C',
    grad: ['#F97316', '#DC2626'],
    svg: '<path d="M4 10.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-8.5" fill="#FFFFFF" fill-opacity="0.95"/><path d="M3 10.5l1.6-5h14.8l1.6 5a2.2 2.2 0 0 1-2.2 2.3H5.2A2.2 2.2 0 0 1 3 10.5z" fill="#FEF08A"/><rect x="9.5" y="14.5" width="5" height="6" rx="1" fill="#EA580C"/>',
  },
  Hadiah: {
    hex: '#DB2777',
    grad: ['#EC4899', '#F43F5E'],
    svg: '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2" fill="#FFFFFF" fill-opacity="0.95"/><rect x="3.5" y="7.5" width="17" height="3.5" rx="1.2" fill="#FFFFFF"/><path d="M12 7.5V20" stroke="#FDE047" stroke-width="2.4"/><path d="M12 7.5c-1.2-2.6-4.5-2.6-4.5-.6 0 1.4 2.2 1.6 4.5.6 2.3 1 4.5.8 4.5-.6 0-2-3.3-2-4.5.6z" fill="#FDE047"/>',
  },
  Refund: {
    hex: '#0284C7',
    grad: ['#06B6D4', '#2563EB'],
    svg: '<path d="M4.5 11.5a7.5 7.5 0 1 1 2.2 5.3" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M4.5 6.5v5h5" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.6" fill="#FDE047"/>',
  },
  'Gaji & Pemasukan': {
    hex: '#16A34A',
    grad: ['#16A34A', '#65A30D'],
    svg: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.5" fill="#ECFDF5"/><circle cx="12" cy="12" r="2.8" fill="#16A34A"/><path d="M17 4.5l2.5-1.5M20 7.5l2 0" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>',
  },
  Transfer: {
    hex: '#0D9488',
    grad: ['#14B8A6', '#0284C7'],
    svg: '<path d="M5 9h14M15 5l4 4-4 4M19 15H5M9 11l-4 4 4 4" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  Utang: {
    hex: '#DC2626',
    grad: ['#F43F5E', '#BE123C'],
    svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M15 16.5h3" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/>',
  },
  'Bayar Utang': {
    hex: '#DC2626',
    grad: ['#F43F5E', '#BE123C'],
    svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M15 16.5h3" stroke="#BE123C" stroke-width="2" stroke-linecap="round"/>',
  },
  Piutang: {
    hex: '#0D9488',
    grad: ['#0D9488', '#047857'],
    svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M16.5 15v3M15 16.5h3" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/>',
  },
  'Terima Piutang': {
    hex: '#0D9488',
    grad: ['#0D9488', '#047857'],
    svg: '<path d="M5.5 4h10l3 3v12.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19.5v-14A1.5 1.5 0 0 1 5.5 4z" fill="#FFFFFF" fill-opacity="0.95"/><path d="M8 10h6.5M8 13.5h4.5" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.6" fill="#FDE047"/><path d="M16.5 15v3M15 16.5h3" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/>',
  },
  Lainnya: {
    hex: '#64748B',
    grad: ['#64748B', '#475569'],
    svg: '<circle cx="8" cy="12" r="1.8" fill="#FFFFFF"/><circle cx="12" cy="12" r="1.8" fill="#FFFFFF"/><circle cx="16" cy="12" r="1.8" fill="#FFFFFF"/>',
  },
};

var BR_ITEM_SHADES = {
  Investasi: ['#10B981', '#0D9488', '#06B6D4'],
  'Tagihan rutin': ['#3B82F6', '#6366F1', '#0EA5E9', '#1D4ED8'],
  Hiburan: ['#A855F7', '#EC4899'],
  Kesehatan: ['#16A34A', '#22C55E'],
  Makanan: ['#F97316', '#EAB308'],
  'Makan & Minum': ['#F97316', '#EAB308'],
  Transport: ['#0EA5E9', '#2563EB'],
  Transportasi: ['#0EA5E9', '#2563EB'],
  Gaji: ['#16A34A', '#0D9488'],
};

var BR_STATE = {
  cashRange: 'm',
  pinnedCashIdx: null,
  pinnedBarIdx: null,
  bsPeriod: 'y',
  wherePeriod: 'y',
  whereMonth: null,
  whereDir: 'out',
  whereLock: null,
  whereHover: null,
  txFilter: 'all',
  kasType: '-',
  kasCat: 'Makanan',
  kasDebtKind: 'utang',
  kasDate: '',
  kasCalYear: 0,
  kasCalMonth: null,
  kasHistDir: 'all',
  kasDateFrom: '',
  kasDateTo: '',
  kasRangeViewYear: 0,
  kasRangeViewMonth: null,
  kasRangeDraftStart: null,
  kasEditId: null,
  jadwalFilter: 'all',
  pinnedJadwalIds: {},
  itemEditId: null,
  itemCat: 'Tagihan rutin',
  quickTxType: '-',
  tripView: 'list',
  tripSubTab: 'ring',
  tripEditItId: null,
  tripEditBkId: null,
  tripGoalEdit: false,
  tripOpenDays: {},
  tripExpandedItems: {},
  tripRingDisclosures: {},
  tripModalMode: 'new',
  tripEditId: null,
  inlineDates: { itDay: '', bkStart: '', bkEnd: '', kpStart: '', kpEnd: '', itemDate: '' },
  inlineCalView: {},
  chipCtx: null,
  scenItemId: null,
  scenIso: '',
  scenMonth: null,
  scenType: 'change_price',
};

function brGetCatMeta(cat) {
  if (BR_CAT_META[cat]) return BR_CAT_META[cat];
  var hex = typeof catColor === 'function' ? catColor(cat) : '#2563EB';
  return {
    hex: hex,
    grad: [hex, '#1E293B'],
    svg: '<circle cx="12" cy="12" r="5" fill="#FFFFFF" fill-opacity="0.92"/>',
  };
}

var BR_DEBT_KIND_OPTS = [
  ['utang', 'Saya berhutang ke orang lain'],
  ['piutang', 'Orang lain berhutang ke saya'],
  ['bayar-utang', 'Saya membayar hutang ke orang lain'],
  ['bayar-piutang', 'Orang lain membayar hutang ke saya'],
];

function brDebtKindMeta(kind) {
  if (kind === 'piutang') return { dir: '-', cat: 'Piutang', isPay: false, listType: 'piutang', verb: 'berhutang ke saya' };
  if (kind === 'bayar-utang') return { dir: '-', cat: 'Bayar Utang', isPay: true, listType: 'utang', verb: 'Bayar utang' };
  if (kind === 'bayar-piutang') return { dir: '+', cat: 'Terima Piutang', isPay: true, listType: 'piutang', verb: 'Terima bayar piutang' };
  return { dir: '+', cat: 'Utang', isPay: false, listType: 'utang', verb: 'Saya berhutang ke' };
}

function brDebtLogoKey(tx) {
  if (tx && tx.debt) {
    return (tx.debtKind === 'piutang' || tx.debtKind === 'bayar-piutang') ? 'Piutang' : 'Utang';
  }
  return (tx && tx.cat) || 'Lainnya';
}

function brCatLogo(cat, size) {
  var sz = size || 30,
    m = brGetCatMeta(cat || 'Tagihan rutin'),
    ic = Math.round(sz * 0.72);
  return (
    '<span class="cat-logo" style="width:' + sz + 'px;height:' + sz + 'px;background:linear-gradient(135deg,' +
    m.grad[0] + ',' + m.grad[1] + ');" title="' + esc(cat || 'Lainnya') + '">' +
    '<svg width="' + ic + '" height="' + ic + '" viewBox="0 0 24 24" aria-hidden="true">' + m.svg + '</svg></span>'
  );
}

function brFmtShort(v) {
  var n = Number(v) || 0,
    a = Math.abs(n),
    s = n < 0 ? '-' : '';
  if (a >= 1e9) return s + (a / 1e9).toFixed(a % 1e9 === 0 ? 0 : 1).replace('.', ',') + 'M';
  if (a >= 1e6) return s + (a / 1e6).toFixed(a % 1e6 === 0 ? 0 : 1).replace('.', ',') + 'jt';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'rb';
  return String(Math.round(n));
}

function brFmtShortIndo(ds) {
  if (!ds || ds.length < 10) return '—';
  return +ds.slice(8, 10) + ' ' + MON[+ds.slice(5, 7) - 1];
}

var _brDateLabelFmt = typeof Intl !== 'undefined' && Intl.DateTimeFormat
  ? new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
  : null;
var _brDateLabelCache = Object.create(null);

function brFmtDateLabel(ds) {
  if (!ds || ds.length < 10) return '—';
  if (_brDateLabelCache[ds]) return _brDateLabelCache[ds];
  var txt = _brDateLabelFmt
    ? _brDateLabelFmt.format(new Date(ds + 'T00:00:00Z'))
    : new Date(ds + 'T00:00:00Z').toLocaleDateString('id-ID', {
        timeZone: 'UTC',
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
  _brDateLabelCache[ds] = txt;
  return txt;
}

function rkIsReducedMotion() {
  try {
    return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { return false; }
}

var _rkSegPosCache = Object.create(null);

function rkSegCacheKey(seg) {
  if (!seg || !seg.getAttribute) return '';
  var shell = seg.closest && seg.closest('#mobile-app-shell') ? 'm:' : 'd:';
  var key = seg.getAttribute('data-seg-key') || seg.id || seg.getAttribute('aria-label');
  return key ? shell + key : '';
}

function rkSyncSegPills(root, animate) {
  var scope = root || (typeof document !== 'undefined' ? document : null);
  if (!scope) return;
  var list = [];
  if (scope.matches && scope.matches('.seg')) list.push(scope);
  if (scope.querySelectorAll) {
    scope.querySelectorAll('.seg').forEach(function (el) {
      if (list.indexOf(el) < 0) list.push(el);
    });
  }
  list.forEach(function (seg) {
    var active = seg.querySelector('.seg-btn.active, .seg-btn[aria-pressed="true"]');
    if (!active || active.offsetWidth <= 0 || active.offsetHeight <= 0) return;
    seg.classList.add('has-pill');
    var shad = seg.querySelector(':scope > .seg-pill-shadow');
    var pill = seg.querySelector(':scope > .seg-pill');
    if (!shad) {
      shad = document.createElement('span');
      shad.className = 'seg-pill-shadow';
      shad.setAttribute('aria-hidden', 'true');
      seg.insertBefore(shad, seg.firstChild);
    }
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'seg-pill';
      pill.setAttribute('aria-hidden', 'true');
      pill.innerHTML = '<span class="seg-pill-inner"></span>';
      seg.insertBefore(pill, shad.nextSibling);
    }
    var pillInner = pill.querySelector('.seg-pill-inner');
    var x = active.offsetLeft,
      y = active.offsetTop,
      w = active.offsetWidth,
      h = active.offsetHeight,
      cKey = rkSegCacheKey(seg),
      prev = seg._pillPos || (cKey ? _rkSegPosCache[cKey] : null),
      nextPos = { x: x, y: y, w: w, h: h },
      samePos = !!(prev && prev.x === x && prev.y === y && prev.w === w && prev.h === h),
      moved = !!(prev && (prev.x !== x || prev.y !== y));

    if (seg._pillPos && samePos) {
      // Pill sudah berada pada posisi & ukuran yang sesuai; jangan menghentikan transisi aktif.
      return;
    }

    seg._pillPos = nextPos;
    if (cKey) _rkSegPosCache[cKey] = nextPos;
    var endTf = 'translate3d(' + x + 'px, ' + y + 'px, 0) scale(1, 1)';

    function clearJelly() {
      clearTimeout(pill._jT);
      pill.classList.remove('is-jelly');
      if (pillInner && pill._animEndFn) {
        pillInner.removeEventListener('animationend', pill._animEndFn);
        pill._animEndFn = null;
      }
      if (pill._trEndFn) {
        pill.removeEventListener('transitionend', pill._trEndFn);
        pill._trEndFn = null;
      }
    }

    if (!animate || !prev || rkIsReducedMotion()) {
      clearJelly();
      pill.style.transition = 'none';
      shad.style.transition = 'none';
      pill.style.width = w + 'px';
      pill.style.height = h + 'px';
      pill.style.transform = endTf;
      shad.style.width = w + 'px';
      shad.style.height = h + 'px';
      shad.style.transform = endTf;
      void pill.offsetWidth;
      pill.style.transition = '';
      shad.style.transition = '';
      return;
    }

    // FLIP murni transform agar posisi dan lebar opsi berbeda (Minggu/Bulan/Tahun) bergeser mulus.
    var sw = w > 0 ? prev.w / w : 1,
      sh = h > 0 ? prev.h / h : 1,
      startTf = 'translate3d(' + prev.x + 'px, ' + prev.y + 'px, 0) scale(' + sw.toFixed(4) + ', ' + sh.toFixed(4) + ')';

    pill.style.transition = 'none';
    shad.style.transition = 'none';
    pill.style.width = w + 'px';
    pill.style.height = h + 'px';
    pill.style.transform = startTf;
    shad.style.width = w + 'px';
    shad.style.height = h + 'px';
    shad.style.transform = startTf;
    void pill.offsetWidth;

    pill.style.transition = '';
    shad.style.transition = '';
    pill.style.transform = endTf;
    shad.style.transform = endTf;

    if (moved || prev.w !== w) {
      clearJelly();
      void pill.offsetWidth;
      pill.classList.add('is-jelly');
      if (pillInner) {
        pill._animEndFn = function () { clearJelly(); };
        pillInner.addEventListener('animationend', pill._animEndFn, { once: true });
      }
      pill._trEndFn = function (ev) {
        if (ev && ev.target === pill && ev.propertyName === 'transform') clearJelly();
      };
      pill.addEventListener('transitionend', pill._trEndFn);
      pill._jT = setTimeout(clearJelly, 500);
    }
  });
}

function rkEnhanceCheckboxes(root) {
  var scope = root || (typeof document !== 'undefined' ? document : null);
  if (!scope || !scope.querySelectorAll) return;
  scope.querySelectorAll('#browser-shell input[type="checkbox"], #mobile-app-shell input[type="checkbox"]').forEach(function (inp) {
    if (inp.closest('.rk-check')) return;
    var wrap = document.createElement('span');
    wrap.className = 'rk-check';
    if (inp.parentNode) inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    var box = document.createElement('span');
    box.className = 'rk-check-box';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<svg class="rk-check-svg" viewBox="0 0 16 16"><path d="M3.5 8.5L6.5 11.5L12.5 4.5"/></svg>';
    wrap.appendChild(box);
  });
}

function rkMarkPaidFlash(itemId) {
  if (!itemId) return;
  window._rkPaidFlashItem = String(itemId);
  clearTimeout(window._rkPaidFlashClr);
  window._rkPaidFlashClr = setTimeout(function () { window._rkPaidFlashItem = null; }, 700);
}

/* ==========================================================================
   Fase 3 Motion Helpers (#2 Choreography, #2.1 Count-Up, #3 Line/Bar,
   #5 Exit Row, #7 Sync Shimmer, #8 Error Shake, #9 List Stagger)
   ========================================================================== */
var _rkActiveCountUps = [];
var _rkEntranceRunId = 0;

function rkIsPrivacyMode() {
  return !!(typeof document !== 'undefined' && document.body && (document.body.classList.contains('privacy-mode') || document.body.classList.contains('privacy-on')));
}

function rkCancelAllCountUps() {
  while (_rkActiveCountUps.length) {
    var rec = _rkActiveCountUps.pop();
    if (!rec) continue;
    if (rec.timer) clearTimeout(rec.timer);
    if (rec.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rec.raf);
    if (rec.el && rec.finalStr != null) {
      rec.el.textContent = rec.finalStr;
      rec.el.classList.remove('rk-sweep');
    }
  }
}

function rkTriggerSweep(el) {
  if (!el || rkIsReducedMotion() || rkIsPrivacyMode() || el.offsetWidth <= 0) return;
  el.classList.add('rk-sweep-host');
  el.classList.remove('rk-sweep');
  void el.offsetWidth;
  el.classList.add('rk-sweep');
  var clean = function () { el.classList.remove('rk-sweep'); };
  el.addEventListener('animationend', clean, { once: true });
  clearTimeout(el._rkSweepT);
  el._rkSweepT = setTimeout(clean, 860);
}

function rkParseCountSlots(str) {
  if (typeof str !== 'string' || !str) return null;
  var re = /((?:[-−]\s*Rp\s*|Rp\s*[-−]\s*|Rp\s+|[-−]\s*(?=\d))?)(\d[\d.]*)/g;
  var parts = [], slots = [], last = 0, m;
  while ((m = re.exec(str)) !== null) {
    parts.push(str.slice(last, m.index));
    var pre = m[1] || '', rawNum = m[2];
    var isRp = /Rp/i.test(pre);
    var isNeg = /[-−]/.test(pre);
    var abs = parseInt(rawNum.replace(/\./g, ''), 10) || 0;
    var val = isNeg ? -abs : abs;
    var rpNegAfter = isRp && /Rp\s*[-−]/i.test(pre);
    slots.push({ val: val, isRp: isRp, rpNegAfter: rpNegAfter });
    last = m.index + m[0].length;
  }
  if (!slots.length) return null;
  parts.push(str.slice(last));
  return { parts: parts, slots: slots };
}

function rkSnapshotCuPrev(el) {
  if (!el || typeof el.textContent !== 'string') return;
  var parsed = rkParseCountSlots(el.textContent);
  if (parsed) el._rkPrevParsed = parsed;
}

function rkFormatCountSlot(slot, curVal, fmtNum) {
  var v = Math.round(curVal);
  if (!slot.isRp) {
    return (v < 0 ? '-' : '') + fmtNum(Math.abs(v));
  }
  if (v < 0) {
    return (slot.rpNegAfter ? 'Rp -' : '-Rp ') + fmtNum(Math.abs(v));
  }
  return 'Rp ' + fmtNum(v);
}

var RK_RINCIAN_KPI_SPECS = [
  ['rincian-saldo-now', 1900, true],
  ['metric-end-bal', 1400, true],
  ['metric-daily-val', 1400, true],
  ['metric-daily-hint', 1400, false],
  ['metric-avg-bill', 1400, true],
  ['metric-total-year', 1400, false],
  ['rincian-bills-ratio', 1400, true],
  ['rincian-paid-sum', 1400, false],
  ['top5-total-badge', 1400, false],
];

function rkAnimateRincianKpis(fromPrev) {
  if (typeof document === 'undefined' || rkIsReducedMotion() || rkIsPrivacyMode()) return;
  if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return;
  var panel = $('tab-rincian');
  if (!panel || panel.offsetWidth <= 0) return;
  var cards = Array.prototype.slice.call(panel.querySelectorAll('.card, .summary-stat-card, .quick-parse-bar'));
  RK_RINCIAN_KPI_SPECS.forEach(function (sp) {
    var el = $(sp[0]);
    if (!el) return;
    var hostCard = el.closest('.card, .summary-stat-card, .quick-parse-bar');
    var idx = hostCard ? cards.indexOf(hostCard) : 0;
    var stIdx = idx >= 0 && idx < 8 ? idx : 0;
    rkCountUpEl(el, sp[1], stIdx * 70, { fromPrev: !!fromPrev, sweep: sp[2] });
  });
}

function rkCountUpEl(el, durMs, delayMs, opts) {
  if (!el || typeof el.textContent !== 'string') return;
  opts = opts || {};
  var finalStr = el.textContent;
  el.dataset.rkFinal = finalStr;
  var parsed = rkParseCountSlots(finalStr);
  var prevParsed = el._rkPrevParsed || null;
  if (!parsed) {
    el._rkPrevParsed = null;
    return;
  }
  if (rkIsReducedMotion() || rkIsPrivacyMode() || el.offsetWidth <= 0 || typeof requestAnimationFrame !== 'function') {
    el._rkPrevParsed = parsed;
    return;
  }
  var usePrev = !!opts.fromPrev && prevParsed && prevParsed.slots.length === parsed.slots.length;
  var starts = parsed.slots.map(function (s, idx) {
    return usePrev ? prevParsed.slots[idx].val : 0;
  });
  var hasAnim = parsed.slots.some(function (s, idx) {
    return s.val !== starts[idx];
  });
  el._rkPrevParsed = parsed;
  if (!hasAnim) return;

  if (el._rkCuRec) {
    if (el._rkCuRec.timer) clearTimeout(el._rkCuRec.timer);
    if (el._rkCuRec.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(el._rkCuRec.raf);
  }
  var useSweep = opts.sweep !== undefined ? !!opts.sweep : true;
  var nf = typeof Intl !== 'undefined' && Intl.NumberFormat ? new Intl.NumberFormat('id-ID') : null;
  var fmtNum = function (v) { return nf ? nf.format(v) : v.toLocaleString('id-ID'); };
  var rec = { el: el, finalStr: finalStr, timer: null, raf: null };
  el._rkCuRec = rec;
  _rkActiveCountUps.push(rec);

  function renderFrame(eased) {
    var out = parsed.parts[0];
    for (var i = 0; i < parsed.slots.length; i++) {
      var curV = starts[i] + (parsed.slots[i].val - starts[i]) * eased;
      out += rkFormatCountSlot(parsed.slots[i], curV, fmtNum) + parsed.parts[i + 1];
    }
    return out;
  }

  function startLoop() {
    if (rkIsPrivacyMode() || rkIsReducedMotion() || el.dataset.rkFinal !== finalStr) {
      el.textContent = finalStr;
      return;
    }
    var t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    function step(now) {
      if (rkIsPrivacyMode() || rkIsReducedMotion() || !el.isConnected || el.dataset.rkFinal !== finalStr) {
        el.textContent = finalStr;
        return;
      }
      var curT = typeof now === 'number' ? now : Date.now(),
        p = Math.min(1, Math.max(0, (curT - t0) / Math.max(1, durMs)));
      var eased = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
      if (p >= 1) {
        el.textContent = finalStr;
        if (useSweep) rkTriggerSweep(el);
        return;
      }
      el.textContent = renderFrame(eased);
      rec.raf = requestAnimationFrame(step);
    }
    el.textContent = renderFrame(0);
    rec.raf = requestAnimationFrame(step);
  }

  if (delayMs > 0) rec.timer = setTimeout(startLoop, delayMs);
  else startLoop();
}

function rkApplyListStagger(container, rowSel, isApk) {
  if (!container || !container.querySelectorAll) return;
  var rows = Array.prototype.slice.call(container.querySelectorAll(rowSel));
  rows.slice(0, 8).forEach(function (row, idx) {
    row.style.setProperty('--rk-idx', String(idx));
    row.classList.remove('rk-list-enter');
    void row.offsetWidth;
    row.classList.add('rk-list-enter');
    row.addEventListener('animationend', function () {
      row.classList.remove('rk-list-enter');
      row.style.removeProperty('--rk-idx');
    }, { once: true });
    setTimeout(function () {
      row.classList.remove('rk-list-enter');
      row.style.removeProperty('--rk-idx');
    }, isApk ? 800 : 950);
  });
}

function rkRunEntrance(shellMode, tabId) {
  if (typeof document === 'undefined' || rkIsReducedMotion()) return;
  if (document.body && document.body.classList.contains('rk-syncing')) return;
  var runId = ++_rkEntranceRunId;
  var isApk = (shellMode || (typeof getShellMode === 'function' ? getShellMode() : 'browser')) === 'mobile-app';
  var panel = null;
  if (isApk) {
    var actT = tabId || (typeof MOB_STATE !== 'undefined' ? MOB_STATE.tab : 'rincian');
    panel = $('m-tab-' + actT) || document.querySelector('#mobile-app-shell .tab-panel.active');
  } else {
    var dTab = tabId || (typeof mode !== 'undefined' && mode === 'trip' ? 'trip' : (typeof curTab !== 'undefined' ? curTab : 'rincian'));
    panel = $('tab-' + dTab) || document.querySelector('#browser-shell .tab-panel.active');
  }
  if (!panel || panel.offsetWidth <= 0) return;
  if (typeof window !== 'undefined') window._rkBootDataAnimated = true;

  // 1. Cards choreography (#2 desktop, #2.2 APK)
  var cardSel = isApk ? '.wallet-hero, .card' : '.card, .summary-stat-card, .quick-parse-bar';
  var cards = Array.prototype.slice.call(panel.querySelectorAll(cardSel));
  var cardIndexMap = new WeakMap();
  cards.forEach(function (c, i) {
    var stIdx = i < 8 ? i : 0;
    cardIndexMap.set(c, stIdx);
    c.style.setProperty('--rk-idx', String(stIdx));
    c.classList.remove('rk-card-enter');
    void c.offsetWidth;
    c.classList.add('rk-card-enter');
    var cleanCard = function () {
      c.classList.remove('rk-card-enter');
      c.style.removeProperty('--rk-idx');
    };
    c.addEventListener('animationend', cleanCard, { once: true });
    setTimeout(cleanCard, 2250);
  });

  // 2. Count-up (#2.1 desktop hero 1900ms / KPI 1400ms, #2.2 APK hero 1100ms, REVISI 2 semua KPI Rincian)
  rkCancelAllCountUps();
  var countSpecs = isApk
    ? (panel.id === 'm-tab-rincian' ? [['m-rincian-saldo', 1100, true], ['m-hero-inc', 1100, true], ['m-hero-out', 1100, true]] : [])
    : (panel.id === 'tab-rincian'
      ? RK_RINCIAN_KPI_SPECS
      : panel.id === 'tab-kas'
        ? [['kas-saldo-val', 1900, true], ['kas-in-val', 1400, true], ['kas-out-val', 1400, true]]
        : panel.id === 'tab-jadwal'
          ? [['jad-paid-amt', 1400, true], ['jad-paid-pct', 1400, true], ['jad-unpaid-amt', 1400, true]]
          : panel.id === 'tab-sim'
            ? [['sim-base-end', 1400, true], ['sim-end-bal', 1900, true], ['sim-delta-val', 1400, true]]
            : []);
  countSpecs.forEach(function (sp) {
    if (runId !== _rkEntranceRunId) return;
    var el = $(sp[0]);
    if (!el) return;
    var hostCard = el.closest(cardSel);
    var cIdx = hostCard && cardIndexMap.has(hostCard) ? cardIndexMap.get(hostCard) : 0;
    rkCountUpEl(el, sp[1], isApk ? 0 : cIdx * 70, { sweep: sp[2] !== false });
  });

  // 3. SVG Line Draw (#3 / #2 / #2.2), Chart Fill (#2), & Bar Grow + Label Fade (REVISI 1)
  panel.querySelectorAll('.rk-anim-line').forEach(function (pathEl) {
    var len = 1200;
    try { if (typeof pathEl.getTotalLength === 'function') len = Math.max(10, Math.ceil(pathEl.getTotalLength())); } catch (e) {}
    pathEl.style.setProperty('--rk-line-len', String(len));
    pathEl.style.setProperty('--rk-card-delay', '0ms');
    pathEl.classList.remove('rk-line-draw');
    void pathEl.offsetWidth;
    pathEl.classList.add('rk-line-draw');
    pathEl.addEventListener('animationend', function () { pathEl.classList.remove('rk-line-draw'); }, { once: true });
    setTimeout(function () { pathEl.classList.remove('rk-line-draw'); }, 2250);
  });
  panel.querySelectorAll('.rk-anim-fill-right, .rk-anim-fill-up').forEach(function (el) {
    var cls = el.classList.contains('rk-anim-fill-up') ? 'rk-chart-fill-up' : 'rk-chart-fill-right';
    el.style.setProperty('--rk-card-delay', '0ms');
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener('animationend', function () { el.classList.remove(cls); }, { once: true });
    setTimeout(function () { el.classList.remove(cls); }, 2250);
  });
  panel.querySelectorAll('.rk-anim-today-line').forEach(function (lnEl) {
    lnEl.style.setProperty('--rk-card-delay', '0ms');
    lnEl.classList.remove('rk-today-line-draw');
    void lnEl.offsetWidth;
    lnEl.classList.add('rk-today-line-draw');
    lnEl.addEventListener('animationend', function () { lnEl.classList.remove('rk-today-line-draw'); }, { once: true });
    setTimeout(function () { lnEl.classList.remove('rk-today-line-draw'); }, 1200);
  });
  panel.querySelectorAll('.m-where-segbar').forEach(function (sb) {
    clearTimeout(sb._rkSegAnimT);
    sb.querySelectorAll('.m-segbar-item').forEach(function (seg, idx) {
      seg.style.setProperty('--rk-seg-idx', String(idx));
    });
    sb.classList.remove('rk-segbar-anim');
    void sb.offsetWidth;
    sb.classList.add('rk-segbar-anim');
    sb._rkSegAnimT = setTimeout(function () { sb.classList.remove('rk-segbar-anim'); }, 1100);
  });
  panel.querySelectorAll('#svg-bar-compare, #m-svg-bar').forEach(function (barSvg) {
    clearTimeout(barSvg._rkBarAnimT);
    barSvg.querySelectorAll('.bar-col').forEach(function (col, idx) {
      col.style.setProperty('--rk-bar-idx', String(idx));
    });
    barSvg.classList.remove('rk-bar-anim');
    void barSvg.offsetWidth;
    barSvg.classList.add('rk-bar-anim');
    barSvg._rkBarAnimT = setTimeout(function () {
      barSvg.classList.remove('rk-bar-anim');
    }, 1850);
  });

  // 4. List Stagger Entrance (#9)
  var listDefs = isApk
    ? [
        ['#m-upcoming-bills', '.list-row'],
        ['#m-where-cats', '.cat-bento-card'],
        ['#m-where-items', '.list-row'],
        ['#m-recent-tx', '.list-row'],
        ['#m-debt-list', '.list-row'],
        ['#m-kas-hist-list', '.list-row'],
        ['#m-jadwal-list', '.mob-sched-card'],
        ['#m-manage-items', '.list-row'],
        ['#m-sim-list', '.list-row'],
        ['#m-trip-root', '.mob-sched-card, .list-row'],
      ]
    : [
        ['#upcoming-bills-list', '.upcoming-item'],
        ['#where-cat-list', '.simple-row'],
        ['#top5-items-list', '.simple-row'],
        ['#monthly-flow-tbody', 'tr.flow-row-clickable'],
        ['#recent-tx-groups', '.tx-day-group'],
        ['#debt-list', '.upcoming-item'],
        ['#kas-history-list', '.upcoming-item'],
        ['#jadwal-tbody', 'tr'],
        ['#manage-items-list', '.upcoming-item'],
        ['#sim-scenarios-list', '.scenario-chip-card'],
      ];
  listDefs.forEach(function (pair) {
    rkApplyListStagger(panel.querySelector(pair[0]), pair[1], isApk);
  });

  // 5. Scroll Reveal untuk card besar di bawah fold (#17)
  if (typeof rkObserveScrollReveal === 'function') {
    rkObserveScrollReveal(panel, isApk ? $('m-main') : null);
  }
}

function rkObserveScrollReveal(panel, scrollRoot) {
  if (typeof window === 'undefined' || !panel || rkIsReducedMotion()) return;
  if (window._rkScrollObs && typeof window._rkScrollObs.disconnect === 'function') {
    window._rkScrollObs.disconnect();
  }
  panel.querySelectorAll('.rk-scroll-pending').forEach(function (x) {
    x.classList.remove('rk-scroll-pending');
  });
  if (typeof IntersectionObserver !== 'function') return;
  var vpBottom = scrollRoot
    ? (scrollRoot.getBoundingClientRect().bottom || window.innerHeight || 0)
    : (window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0);
  if (!(vpBottom > 0)) return;
  var targets = [];
  panel.querySelectorAll('.card').forEach(function (card) {
    if (card.dataset.rkScrollDone === '1') return;
    var r = card.getBoundingClientRect();
    if (r.height > 80 && r.top > vpBottom + 12) {
      card.classList.remove('rk-card-enter');
      card.classList.add('rk-scroll-pending');
      targets.push(card);
    }
  });
  if (!targets.length) return;
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (ent) {
      if (!ent.isIntersecting) return;
      var el = ent.target;
      el.dataset.rkScrollDone = '1';
      el.classList.remove('rk-scroll-pending');
      void el.offsetWidth;
      el.classList.add('rk-scroll-reveal');
      clearTimeout(el._rkScrT);
      var clean = function () { el.classList.remove('rk-scroll-reveal'); };
      el.addEventListener('animationend', clean, { once: true });
      el._rkScrT = setTimeout(clean, 450);
      obs.unobserve(el);
    });
  }, { root: scrollRoot || null, threshold: 0.05 });
  targets.forEach(function (el) { obs.observe(el); });
  window._rkScrollObs = obs;
}

function rkScheduleEntrance(shellMode, tabId) {
  if (typeof window === 'undefined' || rkIsReducedMotion()) return;
  clearTimeout(window._rkEnterT);
  if (typeof requestAnimationFrame === 'function') {
    if (window._rkEnterRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(window._rkEnterRaf);
    window._rkEnterRaf = requestAnimationFrame(function () {
      window._rkEnterRaf = requestAnimationFrame(function () {
        window._rkEnterRaf = null;
        rkRunEntrance(shellMode, tabId);
      });
    });
  } else {
    rkRunEntrance(shellMode, tabId);
  }
}

function rkAnimateChartOnly(containerEl) {
  if (!containerEl || rkIsReducedMotion() || containerEl.offsetWidth <= 0) return;
  clearTimeout(containerEl._rkFilterAnimT);
  containerEl.classList.remove('is-filter-anim');
  void containerEl.offsetWidth;
  containerEl.classList.add('is-filter-anim');

  var cleanList = [], barSvgs = [];
  containerEl.querySelectorAll('.rk-anim-line').forEach(function (pathEl) {
    var len = 1200;
    try { if (typeof pathEl.getTotalLength === 'function') len = Math.max(10, Math.ceil(pathEl.getTotalLength())); } catch (e) {}
    pathEl.style.setProperty('--rk-line-len', String(len));
    pathEl.style.setProperty('--rk-card-delay', '0ms');
    pathEl.classList.remove('rk-line-draw');
    void pathEl.offsetWidth;
    pathEl.classList.add('rk-line-draw');
    cleanList.push([pathEl, 'rk-line-draw']);
  });
  containerEl.querySelectorAll('.rk-anim-fill-right, .rk-anim-fill-up').forEach(function (el) {
    var cls = el.classList.contains('rk-anim-fill-up') ? 'rk-chart-fill-up' : 'rk-chart-fill-right';
    el.style.setProperty('--rk-card-delay', '0ms');
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    cleanList.push([el, cls]);
  });
  containerEl.querySelectorAll('.rk-anim-today-line').forEach(function (lnEl) {
    lnEl.style.setProperty('--rk-card-delay', '0ms');
    lnEl.classList.remove('rk-today-line-draw');
    void lnEl.offsetWidth;
    lnEl.classList.add('rk-today-line-draw');
    cleanList.push([lnEl, 'rk-today-line-draw']);
  });
  containerEl.querySelectorAll('.m-where-segbar').forEach(function (sb) {
    clearTimeout(sb._rkSegAnimT);
    sb.querySelectorAll('.m-segbar-item').forEach(function (seg, idx) {
      seg.style.setProperty('--rk-seg-idx', String(idx));
    });
    sb.classList.remove('rk-segbar-anim');
    void sb.offsetWidth;
    sb.classList.add('rk-segbar-anim');
    cleanList.push([sb, 'rk-segbar-anim']);
  });
  if (containerEl.matches && containerEl.matches('#svg-bar-compare, #m-svg-bar')) barSvgs.push(containerEl);
  containerEl.querySelectorAll('#svg-bar-compare, #m-svg-bar').forEach(function (bs) {
    if (barSvgs.indexOf(bs) < 0) barSvgs.push(bs);
  });
  barSvgs.forEach(function (barSvg) {
    clearTimeout(barSvg._rkBarAnimT);
    barSvg.querySelectorAll('.bar-col').forEach(function (col, idx) {
      col.style.setProperty('--rk-bar-idx', String(idx));
    });
    barSvg.classList.remove('rk-bar-anim');
    void barSvg.offsetWidth;
    barSvg.classList.add('rk-bar-anim');
    cleanList.push([barSvg, 'rk-bar-anim']);
  });
  containerEl._rkFilterAnimT = setTimeout(function () {
    containerEl.classList.remove('is-filter-anim');
    cleanList.forEach(function (pair) { pair[0].classList.remove(pair[1]); });
  }, 1150);
}

function rkAnimateRowExit(rowEl, commitFn) {
  if (!rowEl || !rowEl.parentNode || rowEl.offsetWidth <= 0 || rkIsReducedMotion()) {
    if (typeof commitFn === 'function') commitFn();
    return;
  }
  if (rowEl._rkExiting) return;
  rowEl._rkExiting = true;
  rowEl.style.pointerEvents = 'none';
  var parent = rowEl.parentNode;
  var wrap = document.createElement('div');
  wrap.className = 'rk-row-collapse';
  var inner = document.createElement('div');
  inner.className = 'rk-row-collapse-inner';
  parent.insertBefore(wrap, rowEl);
  inner.appendChild(rowEl);
  wrap.appendChild(inner);
  rowEl.classList.add('rk-row-exit-target');
  void wrap.offsetWidth;
  rowEl.classList.add('is-exiting');
  wrap.classList.add('is-collapsing');
  setTimeout(function () {
    if (typeof commitFn === 'function') commitFn();
  }, 380);
}

function rkShakeInvalid(el) {
  if (!el) return;
  el.classList.add('rk-input-error');
  if (!el._rkErrInputBound) {
    el._rkErrInputBound = true;
    el.addEventListener('input', function () {
      el.classList.remove('rk-input-error', 'rk-error-shake');
    });
  }
  if (!rkIsReducedMotion()) {
    el.classList.remove('rk-error-shake');
    void el.offsetWidth;
    el.classList.add('rk-error-shake');
    clearTimeout(el._rkShakeT);
    el._rkShakeT = setTimeout(function () {
      el.classList.remove('rk-error-shake');
    }, 390);
  }
  if (typeof el.focus === 'function' && el.offsetWidth > 0) {
    try { el.focus(); } catch (e) {}
  }
}

function rkSetSyncLoading(active, shouldAnimate) {
  if (typeof document === 'undefined' || !document.body) return;
  ['rk-sync-skeleton', 'm-sync-skeleton'].forEach(function (oldId) {
    var oldEl = $(oldId);
    if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
  });
  clearTimeout(window._rkSyncFadeT);
  clearTimeout(window._rkSyncGuardT);
  var modeNow = typeof getShellMode === 'function' ? getShellMode() : 'browser';
  if (active) {
    document.body.classList.remove('rk-sync-reveal');
    document.body.classList.add('rk-syncing');
    window._rkSyncGuardT = setTimeout(function () { rkSetSyncLoading(false, true); }, 6500);
  } else {
    var wasSyncing = document.body.classList.contains('rk-syncing');
    document.body.classList.remove('rk-syncing');
    if (wasSyncing && !rkIsReducedMotion()) {
      document.body.classList.add('rk-sync-reveal');
      window._rkSyncFadeT = setTimeout(function () {
        document.body.classList.remove('rk-sync-reveal');
        if (shouldAnimate) rkRunEntrance(modeNow);
      }, 200);
    } else if (shouldAnimate) {
      rkScheduleEntrance(modeNow);
    }
  }
}

function brOpenModal(id) {
  var el = $(id);
  if (!el) return;
  clearTimeout(el._closeT);
  el.classList.remove('is-closing');
  el.hidden = false;
  if (el.offsetWidth > 0) void el.offsetWidth;
  el.classList.add('open');
  if (id === 'yr-panel' && $('yr-btn')) $('yr-btn').setAttribute('aria-expanded', 'true');
  rkSyncSegPills(el, false);
}

function brCloseModal(id) {
  var el = $(id);
  if (!el) return;
  if (typeof closeAllPickersAndMenus === 'function') closeAllPickersAndMenus(null);
  if (id === 'modal-trip-xl') BR_STATE.xlPending = null;
  var wasOpen = el.classList.contains('open') && el.offsetWidth > 0 && !rkIsReducedMotion();
  el.classList.remove('open');
  el.hidden = true;
  if (wasOpen) {
    el.classList.add('is-closing');
    clearTimeout(el._closeT);
    el._closeT = setTimeout(function () { el.classList.remove('is-closing'); }, 170);
  } else {
    el.classList.remove('is-closing');
  }
  if (id === 'yr-panel' && $('yr-btn')) $('yr-btn').setAttribute('aria-expanded', 'false');
  if (id === 'modal-trip-actual') {
    var retFocusD = BR_STATE._tripActReturnFocus;
    BR_STATE._tripActReturnFocus = null;
    BR_STATE.tripActTarget = null;
    if (retFocusD && retFocusD.isConnected && typeof retFocusD.focus === 'function') {
      try { retFocusD.focus({ preventScroll: true }); } catch (e) { try { retFocusD.focus(); } catch (e2) {} }
    }
  }
}

function brCubicPath(coords) {
  if (!coords || coords.length < 2) return '';
  var d = 'M ' + coords[0].x.toFixed(1) + ' ' + coords[0].y.toFixed(1);
  for (var i = 0; i < coords.length - 1; i++) {
    var p0 = coords[i],
      p1 = coords[i + 1],
      cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ' C ' + cx + ' ' + p0.y.toFixed(1) + ', ' + cx + ' ' + p1.y.toFixed(1) + ', ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1);
  }
  return d;
}

function brEvalCubicSeg(p0, p1, t) {
  var u = 1 - t,
    cx = (p0.x + p1.x) / 2,
    x = u * u * u * p0.x + 3 * u * u * t * cx + 3 * u * t * t * cx + t * t * t * p1.x,
    y = u * u * u * p0.y + 3 * u * u * t * p0.y + 3 * u * t * t * p1.y + t * t * t * p1.y,
    smooth = 3 * t * t - 2 * t * t * t,
    val = p0.val + (p1.val - p0.val) * smooth;
  return { x: x, y: y, val: val };
}

function brPositionTooltip(wrap, tip, targetX, targetY, offsetPx) {
  if (!wrap || !tip) return;
  tip.classList.add('tip-clamped', 'visible');
  var wW = wrap.clientWidth || 600,
    tipW = tip.offsetWidth || 220,
    tipH = tip.offsetHeight || 92,
    left = Math.max(8, Math.min(Math.max(8, wW - tipW - 8), targetX - tipW / 2)),
    top = targetY - tipH - (offsetPx || 14);
  if (top < 6) top = targetY + (offsetPx || 14);
  tip.style.left = left.toFixed(1) + 'px';
  tip.style.top = top.toFixed(1) + 'px';
}

/* ==========================================================================
   MODERN SELECTS (.mselect)
   ========================================================================== */
function brAllCatMosaic(size) {
  var sz = size || 20,
    ic = Math.round(sz * 0.68);
  return (
    '<span class="cat-logo" style="width:' + sz + 'px;height:' + sz +
    'px;border-radius:6px;background:linear-gradient(135deg,#3B82F6,#10B981);flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;">' +
    '<svg width="' + ic + '" height="' + ic + '" viewBox="0 0 24 24" fill="#fff">' +
    '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" opacity="0.9"/>' +
    '<rect x="3" y="13" width="8" height="8" rx="2" opacity="0.85"/><rect x="13" y="13" width="8" height="8" rx="2" opacity="0.7"/></svg></span>'
  );
}

function brSelectIconHtml(sel, val) {
  if (!sel || sel.dataset.catSelect !== 'true') return '';
  if (val === 'all') return brAllCatMosaic(20);
  return brCatLogo(val, 20);
}

function syncModernSelect(selOrId, forceDisplay) {
  var sel = typeof selOrId === 'string' ? $(selOrId) : selOrId;
  if (!sel || !sel._mselect) return;
  var wrap = sel._mselect;
  if (typeof forceDisplay === 'boolean') wrap.style.display = forceDisplay ? 'inline-flex' : 'none';
  var isDis = !!sel.disabled;
  wrap.classList.toggle('is-disabled', isDis);
  var trEl = wrap.querySelector('.mselect-trigger');
  if (trEl) {
    trEl.disabled = isDis;
    trEl.setAttribute('aria-disabled', String(isDis));
  }
  if (isDis) wrap.classList.remove('open');
  var menu = wrap.querySelector('.mselect-menu'),
    valBox = wrap.querySelector('.mselect-val'),
    opts = [].slice.call(sel.options || []),
    curVal = sel.value || (opts[0] ? opts[0].value : ''),
    curOpt = opts.filter(function (o) { return o.value === curVal; })[0] || opts[0];
  valBox.innerHTML = (curOpt ? brSelectIconHtml(sel, curOpt.value) : '') +
    '<span class="mselect-val-text">' + esc(curOpt ? curOpt.textContent : '') + '</span>';
  menu.innerHTML = opts.map(function (o) {
    var active = o.value === curVal;
    return (
      '<button type="button" class="mselect-opt' + (active ? ' active' : '') + '" role="option" aria-selected="' + active + '" data-val="' + esc(o.value) + '">' +
      '<span class="mselect-opt-main">' + brSelectIconHtml(sel, o.value) + '<span>' + esc(o.textContent) + '</span></span>' +
      '<svg class="mselect-opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg></button>'
    );
  }).join('');
  menu.querySelectorAll('.mselect-opt').forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      sel.value = btn.dataset.val;
      wrap.classList.remove('open');
      var trBtn = wrap.querySelector('.mselect-trigger');
      if (trBtn) trBtn.setAttribute('aria-expanded', 'false');
      menu.style.position = ''; menu.style.top = ''; menu.style.left = ''; menu.style.right = '';
      menu.style.width = ''; menu.style.minWidth = ''; menu.style.maxWidth = ''; menu.style.maxHeight = ''; menu.style.zIndex = '';
      syncModernSelect(sel);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      if (trBtn && typeof trBtn.focus === 'function') { try { trBtn.focus({ preventScroll: true }); } catch (err) {} }
    };
  });
}

function enhanceSelect(sel) {
  if (!sel || (sel.closest && !sel.closest('#browser-shell'))) return;
  if (sel.closest && sel.closest('.modal') && !sel.closest('.modal-backdrop')) return;
  if (sel._mselect) { syncModernSelect(sel); return; }
  var wrap = document.createElement('div');
  wrap.className = 'mselect';
  wrap.dataset.selectFor = sel.id || '';
  if (sel.id === 'kas-filter-cat') wrap.style.minWidth = '208px';
  else if (sel.id === 'where-month-select') wrap.style.minWidth = '122px';
  else if (sel.id === 'desk-rmh') wrap.style.minWidth = '96px';
  else wrap.style.width = '100%';
  wrap.innerHTML =
    '<button type="button" class="mselect-trigger" aria-haspopup="listbox" aria-expanded="false">' +
    '<span class="mselect-val"></span>' +
    '<svg class="mselect-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<div class="mselect-menu" role="listbox"></div>';
  sel.style.display = 'none';
  sel.parentNode.insertBefore(wrap, sel.nextSibling);
  sel._mselect = wrap;
  var trig = wrap.querySelector('.mselect-trigger'),
    menu = wrap.querySelector('.mselect-menu');
  function resetMselectMenuStyle(mn) {
    if (!mn) return;
    mn.style.position = '';
    mn.style.top = '';
    mn.style.left = '';
    mn.style.right = '';
    mn.style.width = '';
    mn.style.minWidth = '';
    mn.style.maxWidth = '';
    mn.style.maxHeight = '';
    mn.style.zIndex = '';
  }
  function setMsOpen(willOpen, restoreFocus) {
    closeAllPickersAndMenus(willOpen ? wrap : null);
    wrap.classList.toggle('open', !!willOpen);
    trig.setAttribute('aria-expanded', String(!!willOpen));
    if (!willOpen) {
      resetMselectMenuStyle(menu);
      if (restoreFocus && typeof trig.focus === 'function') {
        try { trig.focus({ preventScroll: true }); } catch (err) {}
      }
      return;
    }
    if (typeof window !== 'undefined') {
      var r = wrap.getBoundingClientRect();
      if (wrap.closest('.modal-body') && r.width) {
        var availDown = window.innerHeight - r.bottom - 14;
        var availUp = r.top - 14;
        var openUp = availDown < 170 && availUp > availDown;
        var maxFit = Math.max(140, (window.innerWidth || 360) - 24);
        var menuW = Math.min(maxFit, 260, Math.max(176, Math.round(r.width)));
        var maxH = Math.max(130, Math.min(280, openUp ? availUp : availDown));
        var leftPx = Math.max(12, Math.min(r.left, (window.innerWidth || 360) - menuW - 12));
        menu.style.position = 'fixed';
        menu.style.right = 'auto';
        menu.style.left = leftPx + 'px';
        menu.style.minWidth = '0';
        menu.style.maxWidth = menuW + 'px';
        menu.style.width = menuW + 'px';
        menu.style.maxHeight = maxH + 'px';
        menu.style.zIndex = '260';
        menu.style.top = openUp ? Math.max(12, r.top - maxH - 6) + 'px' : (r.bottom + 6) + 'px';
        menu.style.transformOrigin = openUp ? 'bottom left' : 'top left';
      } else {
        resetMselectMenuStyle(menu);
        menu.style.transformOrigin = '';
        menu.classList.toggle('align-right', r.left + 235 > window.innerWidth - 14);
      }
    }
  }
  trig.onclick = function (e) {
    e.stopPropagation();
    setMsOpen(!wrap.classList.contains('open'), false);
  };
  wrap.addEventListener('keydown', function (e) {
    var k = e.key, isOpen = wrap.classList.contains('open'),
      optBtns = [].slice.call(menu.querySelectorAll('.mselect-opt'));
    if (k === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setMsOpen(false, true);
      return;
    }
    if (k === 'Tab' && isOpen) {
      setMsOpen(false, false);
      return;
    }
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setMsOpen(true, false);
        var actBtn = menu.querySelector('.mselect-opt.active') || optBtns[0];
        if (actBtn && typeof actBtn.focus === 'function') { try { actBtn.focus({ preventScroll: true }); } catch (err) {} }
      } else if (optBtns.length) {
        var curIdx = optBtns.indexOf(document.activeElement);
        var nextIdx = curIdx < 0 ? 0 : (k === 'ArrowDown' ? (curIdx + 1) % optBtns.length : (curIdx - 1 + optBtns.length) % optBtns.length);
        try { optBtns[nextIdx].focus({ preventScroll: true }); } catch (err) {}
      }
      return;
    }
    if ((k === 'Enter' || k === ' ') && document.activeElement === trig) {
      e.preventDefault();
      setMsOpen(!isOpen, !isOpen ? false : true);
      return;
    }
    if ((k === 'Enter' || k === ' ') && document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('mselect-opt')) {
      e.preventDefault();
      e.stopPropagation();
      document.activeElement.click();
    }
  });
  sel.addEventListener('change', function () { syncModernSelect(sel); });
  syncModernSelect(sel);
}

function initModernSelects(root) {
  (root || $('browser-shell') || document).querySelectorAll('select').forEach(function (sel) {
    enhanceSelect(sel);
  });
}

function closeAllPickersAndMenus(exceptEl) {
  document.querySelectorAll('#browser-shell .mselect.open').forEach(function (ms) {
    if (ms !== exceptEl) {
      ms.classList.remove('open');
      var tr = ms.querySelector('.mselect-trigger');
      if (tr) tr.setAttribute('aria-expanded', 'false');
      var mn = ms.querySelector('.mselect-menu');
      if (mn) {
        mn.style.position = ''; mn.style.top = ''; mn.style.left = ''; mn.style.right = '';
        mn.style.width = ''; mn.style.minWidth = ''; mn.style.maxWidth = ''; mn.style.maxHeight = ''; mn.style.zIndex = '';
      }
    }
  });
  document.querySelectorAll('#browser-shell .picker-popover.open').forEach(function (pop) {
    if (pop !== exceptEl) {
      pop.classList.remove('open');
      pop.classList.remove('open-up');
      if (pop.id === 'kas-range-popover' && typeof BR_STATE !== 'undefined') {
        BR_STATE.kasRangeDraftStart = null;
        BR_STATE.kasRangeHoverDate = '';
      }
      var wrap = pop.closest('.custom-picker-wrap'),
        btn = wrap && wrap.querySelector('button');
      if (btn) btn.classList.remove('open');
    }
  });
}

/* ==========================================================================
   ACCOUNT / SIDEBAR BADGES / SHELL / NOTIFICATIONS
   ========================================================================== */
function brSyncAccountUI() {
  var u = typeof sbUser !== 'undefined' ? sbUser : null;
  var du = typeof rkDisplayUser === 'function'
    ? rkDisplayUser(u)
    : { loggedIn: !!u, name: u ? 'Pengguna' : 'XXX', initial: u ? 'P' : '' };
  if (typeof USER_NAME !== 'undefined') USER_NAME = du.name;
  if ($('sb-ini')) $('sb-ini').textContent = du.initial;
  if ($('sb-name')) $('sb-name').textContent = 'Halo, ' + du.name;
  var sub = $('sb-sub');
  if (sub) {
    if (u) sub.textContent = ($('tsync') && $('tsync').textContent) || '☁ Tersinkron · Cloud aktif';
    else sub.textContent = (typeof sb !== 'undefined' && sb) ? 'Klik untuk masuk Google / email' : 'Mode lokal · tersimpan';
  }
  var acctEl = $('acct'), av = acctEl && acctEl.querySelector('.av-circle');
  if (acctEl) {
    acctEl.classList.toggle('on', !!u);
    var tip = 'Halo, ' + du.name + (sub && sub.textContent ? ' · ' + sub.textContent : '');
    acctEl.title = tip;
    acctEl.setAttribute('aria-label', tip);
  }
  if (av) av.classList.toggle('anon', !u);
}

function renderShell(c, R) {
  if (typeof syncSidebarBadges === 'function') syncSidebarBadges(c);
  brSyncAccountUI();
  var h = $('rk-head');
  if (!h) return;
  if (typeof mode !== 'undefined' && mode === 'trip') {
    var curT = tp();
    var sub = curT && BR_STATE.tripView === 'detail'
      ? curT.name + (curT.start && curT.end ? ' · ' + brFmtShortIndo(curT.start) + ' s/d ' + brFmtShortIndo(curT.end) + ' ' + curT.end.slice(0, 4) : ' · tanggal belum diisi')
      : 'Kelola perjalanan, anggaran, itinerary harian, pemesanan, checklist, catatan, dan target tabungan';
    h.innerHTML = '<h1 class="rk-h1">Mode Perjalanan</h1><p class="rk-sum">' + esc(sub) + '</p>';
    return;
  }
  if (typeof curTab !== 'undefined' && curTab === 'kas') {
    h.innerHTML = '<h1 class="rk-h1">Transaksi &amp; Catatan Kas</h1><p class="rk-sum">Pencatatan uang masuk/keluar, utang piutang, dan pencocokan otomatis dengan jadwal tagihan</p>';
    return;
  }
  if (typeof curTab !== 'undefined' && curTab === 'jadwal') {
    h.innerHTML = '<h1 class="rk-h1">Jadwal Tagihan ' + S.year + '</h1><p class="rk-sum">Klik chip tanggal mana saja untuk menandai lunas, lewatkan, atau ubah nominal &amp; skenario</p>';
    return;
  }
  if (typeof curTab !== 'undefined' && curTab === 'item') {
    h.innerHTML = '<h1 class="rk-h1">Kelola Item Tagihan</h1><p class="rk-sum">Tambah cepat dengan bahasa alami atau atur siklus, kategori, dan batas akhir pembayaran</p>';
    return;
  }
  if (typeof curTab !== 'undefined' && curTab === 'sim') {
    h.innerHTML = '<h1 class="rk-h1">Simulasi &ldquo;Bagaimana Jika&rdquo;</h1><p class="rk-sum">Uji perubahan skenario keuangan tanpa mengubah data asli hingga Anda menekan Terapkan</p>';
    return;
  }
  if (!c) { c = calc(); R = c.rows; }
  var s = typeof ringkasLine === 'function' ? ringkasLine(c, R) : { html: '', title: '' },
    isCurYr = typeof rkTodayYear === 'function' ? (+S.year === rkTodayYear()) : (+S.year === new Date().getFullYear()),
    headDateHtml = isCurYr
      ? '<span class="rk-date">' + longDate() + '</span>'
      : '<span class="rk-year-ctx">Tahun ' + S.year + '</span>',
    sum = headDateHtml + (s.html ? '<span class="rk-dot"> · </span><span>' + s.html + '</span>' : '');
  h.innerHTML =
    '<h1 class="rk-h1">Selamat ' + greetWord() + ', ' + esc(USER_NAME) + '</h1>' +
    '<p class="rk-sum"' + (s.title ? ' title="' + esc(s.title) + '"' : '') + '>' + sum + '</p>';
}

function renderReminders() {
  var el = $('rem');
  if (el) el.hidden = true;
  renderDesktopNotifs();
}

function renderDesktopNotifs() {
  var sel = $('desk-rmh'),
    hz = (sel ? +sel.value : (typeof remHz !== 'undefined' ? remHz : 7)) || 7,
    r = typeof reminders === 'function' ? reminders(hz) : { late: [], soon: [], older: 0 },
    today = todayISO(),
    all = (r.late || []).concat(r.soon || []);
  var dot = $('notif-dot');
  if (dot) {
    dot.textContent = String(all.length);
    dot.style.display = all.length ? 'grid' : 'none';
    if (all.length > 0 && window._deskNotifPrevCnt !== all.length && typeof rkTriggerBadgePop === 'function') {
      rkTriggerBadgePop(dot);
    }
    window._deskNotifPrevCnt = all.length;
  }
  var list = $('desk-notif-list');
  if (list) {
    list.innerHTML = all.length ? all.map(function (row) {
      var dStr = isoD(row.t),
        diff = daysBetweenISO(dStr, today),
        dueSt = (typeof window.rkBillDueStatus === 'function')
          ? window.rkBillDueStatus(dStr, today)
          : { diff: diff, state: diff < 0 ? 'overdue' : (diff === 0 ? 'today' : 'upcoming'), relLabel: diff < 0 ? ('Terlambat ' + Math.abs(diff) + ' hari') : (diff === 0 ? 'Hari ini' : (diff === 1 ? 'Besok' : (diff + ' hari lagi'))) },
        lbl = dueSt.diff < 0
          ? ('<strong style="color:var(--crimson,#DC4C46)">' + dueSt.relLabel + '</strong>')
          : (dueSt.diff === 0
            ? ('<strong style="color:var(--amber,#D97706)">' + dueSt.relLabel + '</strong>')
            : ('<span style="color:var(--text-muted);font-weight:500">' + dueSt.relLabel + '</span>')),
        bg = dueSt.diff < 0 ? 'var(--crimson-soft)' : (dueSt.diff === 0 ? 'var(--amber-soft)' : 'var(--bg-subtle)');
      return (
        '<div style="padding:8px 10px;border-radius:10px;background:' + bg + ';font-size:0.77rem;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<div><strong>' + esc(row.it.name) + '</strong> · ' + lbl +
        '<div style="font-size:0.71rem;color:var(--text-muted);">' + fmtD(dStr) + ' · ' + rp(row.price) + '</div></div>' +
        '<div style="display:flex;gap:4px;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-dnotif-act="skip" data-dy="' + row.year + '" data-dk="' + esc(row.key) + '">Lewati</button>' +
        '</div></div>'
      );
    }).join('') : '<div style="font-size:0.78rem;color:var(--text-muted);padding:10px;">Tidak ada tagihan jatuh tempo dalam ' + hz + ' hari ke depan.</div>';
  }
  var lateBtn = $('desk-mark-late-btn');
  if (lateBtn) lateBtn.style.display = (r.late && r.late.length) || r.older ? 'inline-flex' : 'none';
}

/* ==========================================================================
   TAB 1: RINCIAN TRANSAKSI (REAL CASHFLOW, BAR COMPARE, 100% JAR, TABLE, TX)
   ========================================================================== */
function brSanitizeItems() {
  if (typeof S !== 'undefined' && S && Array.isArray(S.items)) {
    S.items = S.items.filter(function (x) { return x && typeof x === 'object' && x.name; });
  }
}

function brAddCashflowEntry(map, d, delta, label) {
  if (!map[d]) map[d] = { delta: 0, labels: [] };
  map[d].delta += delta;
  if (label && map[d].labels.indexOf(label) < 0) map[d].labels.push(label);
}

function brCollectCashflowSeries(P, y, sm, today) {
  var fromSm = Date.UTC(y, sm, 1), pastByDate = {}, futByDate = {}, overdueUnpaid = 0;
  var rows = typeof rkCardAttributedRows === 'function' ? rkCardAttributedRows(y, P) : kasRows(P);
  rows.forEach(function (x) {
    if (!x) return;
    var delta = x.t === '+' ? x.amt : -x.amt, label = x.note || x.cat || 'Transaksi';
    if (typeof rkIsTxRealized === 'function' ? rkIsTxRealized(x, today) : (x.d <= today)) {
      brAddCashflowEntry(pastByDate, x.d, delta, label);
    } else {
      brAddCashflowEntry(futByDate, x.d, delta, label);
    }
  });
  var Y = typeof ALL !== 'undefined' && ALL.data ? ALL.data[y] : null;
  if (Y && Array.isArray(Y.items)) {
    Y.items.filter(Boolean).forEach(function (it) {
      occ(it, y).forEach(function (t) {
        if (t < fromSm) return;
        var d = isoD(t), k = it.id + '|' + d;
        if (Y.paid && (Y.paid[k] || Y.skip[k])) return;
        var amt = priceAt(it, t);
        // Tagihan aktif belum lunas <= today (jatuh tempo hari ini/terlambat) belum mengurangi kasBal, jadi wajib kurangi proyeksi masa depan.
        if (d <= today) overdueUnpaid += amt;
        else brAddCashflowEntry(futByDate, d, -amt, it.name);
      });
    });
  }
  return { pastByDate: pastByDate, futByDate: futByDate, overdueUnpaid: overdueUnpaid };
}

function brFormatPointNames(labels, fallback) {
  if (!labels || !labels.length) return fallback;
  return labels.slice(0, 3).join(' + ') + (labels.length > 3 ? ' (+' + (labels.length - 3) + ')' : '');
}

function brBuildCashflowPoints(range) {
  brSanitizeItems();
  var P = kasLinked(),
    today = todayISO(),
    y = +S.year,
    sm = typeof smEff === 'function' ? smEff() : 0,
    balNow = P ? kasBal(P).bal : (+S.saldo || 0),
    baseBal = P ? kasBase(P) : (+S.saldo || 0);
  var fromD, toD, todayYr = +today.slice(0, 4);
  if (range === 'w') {
    if (y === todayYr) {
      fromD = addDaysISO(today, -3);
      toD = addDaysISO(today, 4);
    } else {
      fromD = y + '-' + pad2(sm + 1) + '-01';
      toD = addDaysISO(fromD, 7);
    }
  } else if (range === 'm') {
    var curM = y === todayYr ? +today.slice(5, 7) : (sm + 1);
    var dimM = new Date(Date.UTC(y, curM, 0)).getUTCDate();
    fromD = y + '-' + pad2(curM) + '-01';
    toD = y + '-' + pad2(curM) + '-' + pad2(dimM);
  } else {
    fromD = y + '-' + pad2(sm + 1) + '-01';
    toD = y + '-12-31';
  }
  if (fromD > toD) fromD = y + '-01-01';
  var hasTodayInRange = fromD <= today && today <= toD;
  var series = P ? brCollectCashflowSeries(P, y, sm, today) : null;
  var pastKeys = series ? Object.keys(series.pastByDate).filter(function (d) { return d < today; }) : [];
  var futKeys = series ? Object.keys(series.futByDate) : [];
  var hasEvents = series && (pastKeys.length || futKeys.length || series.overdueUnpaid > 0 || series.pastByDate[today]);
  if (!hasEvents) {
    var emptyPts = [{ d: fromD, lbl: brFmtShortIndo(fromD), val: balNow, delta: 0, bill: 'Saldo awal', actual: fromD <= today }];
    if (hasTodayInRange && fromD !== today && toD !== today) {
      emptyPts.push({ d: today, lbl: 'Hari ini', val: balNow, delta: 0, bill: 'Kondisi kas saat ini', actual: true, today: true });
    } else if (hasTodayInRange && fromD === today) {
      emptyPts[0].lbl = 'Hari ini';
      emptyPts[0].today = true;
    }
    emptyPts.push({ d: toD, lbl: toD === today ? 'Hari ini' : brFmtShortIndo(toD), val: balNow, delta: 0, bill: 'Proyeksi akhir', actual: toD <= today, today: hasTodayInRange && toD === today });
    return emptyPts;
  }

  var dateSet = {};
  pastKeys.forEach(function (d) { dateSet[d] = 1; });
  if (series.pastByDate[today]) dateSet[today] = 1;
  futKeys.forEach(function (d) { dateSet[d] = 1; });
  var allDates = Object.keys(dateSet).sort();

  var runningPast = baseBal,
    runningFut = balNow - series.overdueUnpaid,
    balBeforeFrom = fromD > today ? runningFut : baseBal,
    pts = [],
    addedToday = false;
  allDates.forEach(function (d) {
    var isToday = d === today, ptVal, delta = 0, labels = [];
    if (d < today) {
      var pDay = series.pastByDate[d];
      delta = pDay.delta;
      labels = pDay.labels;
      runningPast += delta;
      ptVal = runningPast;
    } else if (isToday) {
      var tDay = series.pastByDate[today];
      delta = tDay ? tDay.delta : 0;
      labels = tDay ? tDay.labels : [];
      ptVal = balNow;
    } else {
      var fDay = series.futByDate[d];
      delta = fDay.delta;
      labels = fDay.labels;
      runningFut += delta;
      ptVal = runningFut;
    }
    if (d < fromD) { balBeforeFrom = ptVal; return; }
    if (d > toD) return;
    if (isToday) addedToday = true;
    pts.push({
      d: d,
      lbl: isToday ? 'Hari ini' : brFmtShortIndo(d),
      val: ptVal,
      delta: delta,
      bill: isToday ? brFormatPointNames(labels, 'Saldo realtime hari ini') : brFormatPointNames(labels, 'Mutasi kas'),
      actual: d <= today,
      today: isToday,
    });
  });
  if (!addedToday && hasTodayInRange) {
    pts.push({ d: today, lbl: 'Hari ini', val: balNow, delta: 0, bill: 'Saldo realtime hari ini', actual: true, today: true });
    pts.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  if (!pts.length) {
    if (hasTodayInRange) {
      pts.push({ d: today, lbl: 'Hari ini', val: balNow, delta: 0, bill: 'Saldo realtime hari ini', actual: true, today: true });
    } else {
      pts.push({ d: fromD, lbl: brFmtShortIndo(fromD), val: balBeforeFrom, delta: 0, bill: 'Saldo awal', actual: fromD <= today });
    }
  }
  if (pts[0].d > fromD && fromD !== today) {
    pts.unshift({ d: fromD, lbl: brFmtShortIndo(fromD), val: balBeforeFrom, delta: 0, bill: range === 'w' ? 'Awal minggu' : range === 'm' ? 'Awal bulan' : 'Awal periode', actual: fromD <= today });
  }
  var lastPt = pts[pts.length - 1];
  if (lastPt && lastPt.d < toD && toD !== today) {
    var endCapVal = toD > today ? runningFut : lastPt.val;
    var endCapDelta = toD > today && endCapVal !== lastPt.val ? (endCapVal - lastPt.val) : 0;
    pts.push({ d: toD, lbl: brFmtShortIndo(toD), val: endCapVal, delta: endCapDelta, bill: endCapDelta < 0 ? 'Sisa tagihan belum lunas' : (range === 'w' ? 'Akhir minggu' : range === 'm' ? 'Proyeksi 30 hari' : 'Proyeksi akhir tahun'), actual: toD <= today });
  }
  if (pts.length === 1) {
    var endC = calc().end;
    pts.push({ d: y + '-12-31', lbl: '31 Des', val: endC, delta: endC - pts[0].val, bill: 'Proyeksi akhir tahun', actual: false });
  }
  if (pts.length > 14) {
    var sampled = [], step = Math.ceil(pts.length / 12);
    for (var i = 0; i < pts.length; i++) {
      if (i === 0 || i === pts.length - 1 || pts[i].today || pts[i].val < 0 || i % step === 0) sampled.push(pts[i]);
    }
    pts = sampled;
  }
  return pts;
}

function brProjectedYearEndBal(c) {
  return c && typeof c.end === 'number' ? c.end : (typeof calc === 'function' ? calc().end : 0);
}

function brCalcYearEndDailyAllowance(endBal, year) {
  var y = +year || +todayISO().slice(0, 4);
  var yrEnd = y + '-12-31';
  var today = todayISO();
  var sm = typeof smEff === 'function' ? smEff() : 0;
  var startRef = today < y + '-01-01' ? y + '-' + pad2(sm + 1) + '-01' : today;
  if (startRef > yrEnd) startRef = yrEnd;
  var dLeft = Math.max(1, daysBetweenISO(yrEnd, startRef) + 1);
  var label = 'Jatah jajan harian (s/d 31 Des ' + y + ')';
  if (!(endBal > 0)) {
    return {
      available: false,
      daily: 0,
      monthly: 0,
      days: dLeft,
      label: label,
      hint: endBal < 0 ? 'Saldo akhir tahun minus' : 'Saldo akhir tahun Rp 0',
    };
  }
  var daily = Math.round(endBal / dLeft);
  return {
    available: true,
    daily: daily,
    monthly: daily * 30,
    days: dLeft,
    label: label,
    hint: 'Atau ' + rp(daily * 30) + ' / bln',
  };
}

function brRenderCashflowInto(svg, wrap, tip, range, opts) {
  if (!svg || !wrap) return;
  opts = opts || {};
  var px = opts.prefix || 'cf-';
  var gradId = px + 'dual-grad',
    glowFiltId = px + 'glow-soft',
    hitId = px + 'hit',
    chId = px + 'crosshair',
    chXId = px + 'ch-x',
    chYId = px + 'ch-y',
    chRingId = px + 'ch-ring',
    chDotId = px + 'ch-dot',
    segGlowId = px + 'seg-glow';
  var pts = brBuildCashflowPoints(range || 'y');
  var W = opts.svgW || 1060,
    H = opts.svgH || 250,
    padL = opts.padL != null ? opts.padL : 68,
    padR = opts.padR != null ? opts.padR : 0,
    padT = 22,
    padB = opts.padB || 36,
    fs = opts.fontSize || 11.5,
    dotR = opts.dotR || 4.5;
  var vals = pts.map(function (d) { return d.val; }).concat([0]),
    rawMin = Math.min.apply(null, vals),
    rawMax = Math.max.apply(null, vals),
    span = Math.max(500000, (rawMax - rawMin) * 0.16),
    minV = rawMin - span,
    maxV = rawMax + span,
    xStep = (W - padL - padR) / Math.max(1, pts.length - 1),
    yPos = function (v) { return padT + ((maxV - v) / (maxV - minV || 1)) * (H - padT - padB); },
    zeroY = yPos(0);
  var coords = pts.map(function (d, i) {
    return Object.assign({}, d, { idx: i, x: padL + i * xStep, y: yPos(d.val) });
  });
  var zeroPct = Math.max(0, Math.min(100, ((zeroY - padT) / (H - padT - padB)) * 100));
  var samples = [];
  for (var i = 0; i < coords.length - 1; i++) {
    var p0 = coords[i], p1 = coords[i + 1];
    for (var st = 0; st <= 24; st++) {
      var pt = brEvalCubicSeg(p0, p1, st / 24);
      samples.push({ x: pt.x, y: pt.y, val: pt.val, t: st / 24, p0: p0, p1: p1 });
    }
  }
  var grid = '',
    yLblInside = padL < 28;
  for (var g = 0; g <= 4; g++) {
    var gv = minV + ((maxV - minV) * g) / 4, gy = yPos(gv);
    grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '" stroke="var(--border-subtle)" stroke-dasharray="4 4"/>';
    if (yLblInside) {
      var ly = g === 4 ? (gy + fs + 2) : (gy - 4);
      grid += '<text x="' + (padL + 8) + '" y="' + ly + '" text-anchor="start" fill="var(--text-muted)" font-size="' + fs + '" font-family="var(--font-mono)">' + brFmtShort(Math.round(gv)) + '</text>';
    } else {
      grid += '<text x="' + (padL - 10) + '" y="' + (gy + 4) + '" text-anchor="end" fill="var(--text-muted)" font-size="' + fs + '" font-family="var(--font-mono)">' + brFmtShort(Math.round(gv)) + '</text>';
    }
  }
  if (minV < 0 && maxV > 0) {
    grid += '<rect x="' + padL + '" y="' + zeroY + '" width="' + (W - padL - padR) + '" height="' + Math.max(0, H - padB - zeroY) + '" fill="var(--crimson)" opacity="0.08"/>';
    grid += '<line x1="' + padL + '" y1="' + zeroY + '" x2="' + (W - padR) + '" y2="' + zeroY + '" stroke="var(--crimson)" stroke-width="1.5" stroke-dasharray="6 4"/>';
  }
  var fullCurve = brCubicPath(coords),
    actualCoords = coords.filter(function (c) { return c.actual; }),
    projCoords = (actualCoords.length ? [actualCoords[actualCoords.length - 1]] : []).concat(coords.filter(function (c) { return !c.actual; })),
    baseLineY = Math.min(zeroY, H - padB),
    areaD = fullCurve + ' L ' + coords[coords.length - 1].x + ' ' + baseLineY + ' L ' + coords[0].x + ' ' + baseLineY + ' Z',
    todayCoord = coords.filter(function (c) { return c.today; })[0] || null,
    todayLineMarkup = todayCoord
      ? '<line class="cf-today-line rk-anim-today-line" x1="' + todayCoord.x.toFixed(1) + '" y1="' + padT + '" x2="' + todayCoord.x.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.5" pointer-events="none"/>'
      : '';
  var hitX = Math.max(0, padL - 8),
    hitW = Math.min(W - hitX, W - padL - padR + 16);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.innerHTML =
    '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="var(--accent)" stop-opacity="0.26"/>' +
    '<stop offset="' + zeroPct.toFixed(1) + '%" stop-color="var(--emerald)" stop-opacity="0.05"/>' +
    '<stop offset="' + zeroPct.toFixed(1) + '%" stop-color="var(--crimson)" stop-opacity="0.22"/>' +
    '<stop offset="100%" stop-color="var(--crimson)" stop-opacity="0.04"/></linearGradient>' +
    '<filter id="' + glowFiltId + '" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    grid +
    '<path class="rk-anim-fill-right" d="' + areaD + '" fill="url(#' + gradId + ')"/>' +
    todayLineMarkup +
    '<path id="' + segGlowId + '" fill="none" stroke="var(--accent)" stroke-width="6.5" stroke-linecap="round" opacity="0.34" style="display:none;pointer-events:none;"/>' +
    (actualCoords.length > 1 ? '<path class="rk-anim-line" d="' + brCubicPath(actualCoords) + '" fill="none" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round" filter="url(#' + glowFiltId + ')"/>' : '') +
    (projCoords.length > 1 ? '<path d="' + brCubicPath(projCoords) + '" fill="none" stroke="var(--emerald)" stroke-width="2.8" stroke-dasharray="7 5" stroke-linecap="round"/>' : '') +
    '<g id="' + chId + '" style="display:none;pointer-events:none;">' +
    '<line id="' + chXId + '" y1="' + padT + '" y2="' + (H - padB) + '" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="3 3"/>' +
    '<line id="' + chYId + '" x1="' + padL + '" x2="' + (W - padR) + '" stroke="var(--accent)" stroke-width="1" stroke-dasharray="3 3" opacity="0.55"/>' +
    '<circle id="' + chRingId + '" r="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>' +
    '<circle id="' + chDotId + '" r="4.5" fill="var(--accent)" stroke="var(--bg-surface)" stroke-width="2"/></g>' +
    (function () {
      var lblPos = function (x) { return Math.max(padL, Math.min(W - 26, x)); };
      var lblMap = (function () {
        var sh = {}, uX = [];
        function tk(idx) {
          if (idx < 0 || idx >= coords.length || sh[idx]) return;
          var cx = lblPos(coords[idx].x);
          if (uX.some(function (ux) { return Math.abs(ux - cx) < 72; })) return;
          sh[idx] = true; uX.push(cx);
        }
        coords.forEach(function (cc, idx) { if (cc.today) { sh[idx] = true; uX.push(lblPos(cc.x)); } });
        tk(0);
        tk(coords.length - 1);
        var st = coords.length <= 9 ? 1 : 2;
        for (var j = 1; j < coords.length - 1; j += st) tk(j);
        return sh;
      })();
      return coords.map(function (c, i) {
        var showLbl = !!lblMap[i],
          nodeX = c.today ? c.x : Math.min(W - (dotR + 3), c.x),
          lx = lblPos(c.x);
        return '<g>' + ((c.today || c.val < 0) ? '<circle class="pulse-ring" cx="' + nodeX.toFixed(1) + '" cy="' + c.y + '" r="' + (dotR + 3.5) + '" fill="' + (c.val < 0 ? 'var(--crimson)' : 'var(--accent)') + '"/>' : '') +
          '<circle class="cf-node' + (c.today ? ' is-today' : '') + '" data-nodeidx="' + c.idx + '" cx="' + nodeX.toFixed(1) + '" cy="' + c.y + '" r="' + (c.val < 0 ? dotR + 1 : dotR) + '" fill="' + (c.val < 0 ? 'var(--crimson)' : c.actual ? 'var(--accent)' : 'var(--emerald)') + '" stroke="var(--bg-surface)" stroke-width="2"/>' +
          (showLbl ? '<text x="' + lx + '" y="' + (H - 10) + '" text-anchor="middle" fill="' + (c.today ? 'var(--accent-ink)' : 'var(--text-muted)') + '" font-weight="' + (c.today ? '700' : '500') + '" font-size="' + fs + '" font-family="var(--font-mono)">' + esc(c.lbl) + '</text>' : '') +
          '</g>';
      }).join('');
    })() +
    '<rect id="' + hitId + '" x="' + hitX + '" y="0" width="' + hitW + '" height="' + H + '" fill="transparent"/>';

  var hit = svg.querySelector('#' + hitId),
    ch = svg.querySelector('#' + chId),
    chX = svg.querySelector('#' + chXId),
    chY = svg.querySelector('#' + chYId),
    chRing = svg.querySelector('#' + chRingId),
    chDot = svg.querySelector('#' + chDotId),
    segGlow = svg.querySelector('#' + segGlowId);

  function toWrapXY(svgX, svgY) {
    var sR = svg.getBoundingClientRect(), wR = wrap.getBoundingClientRect();
    return {
      px: sR.width ? (svgX / W) * sR.width + (sR.left - wR.left) : (svgX / W) * 600,
      py: sR.height ? (svgY / H) * sR.height + (sR.top - wR.top) : (svgY / H) * 240,
    };
  }
  function hideHUD() {
    if (segGlow) segGlow.style.display = 'none';
    if (ch) ch.style.display = 'none';
    if (tip) tip.classList.remove('visible');
  }
  function showPointHUD(c) {
    if (!c) return;
    segGlow.style.display = 'none';
    ch.style.display = 'block';
    var tone = c.val < 0 ? 'var(--crimson)' : c.actual ? 'var(--accent)' : 'var(--emerald)';
    chX.setAttribute('x1', c.x); chX.setAttribute('x2', c.x); chX.setAttribute('stroke', tone);
    chY.setAttribute('y1', c.y); chY.setAttribute('y2', c.y); chY.setAttribute('stroke', tone);
    chRing.setAttribute('cx', c.x); chRing.setAttribute('cy', c.y); chRing.setAttribute('stroke', tone);
    chDot.setAttribute('cx', c.x); chDot.setAttribute('cy', c.y); chDot.setAttribute('fill', tone);
    var statusCls = c.val < 0 ? 'badge-crimson' : c.actual ? 'badge-accent' : 'badge-emerald',
      statusLbl = c.val < 0 ? '< Rp 0' : c.actual ? 'Saldo Hari Ini' : 'Masa Depan';
    tip.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;"><strong>' + esc(fmtD(c.d)) + '</strong><span class="badge ' + statusCls + '">' + statusLbl + '</span></div>' +
      '<div class="mono pv" style="font-size:0.96rem;font-weight:800;color:' + (c.val < 0 ? 'var(--crimson)' : 'var(--text-primary)') + ';">' + rp(c.val) + '</div>' +
      '<div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">' + esc(c.bill) + '</div>' +
      (c.delta ? '<div class="mono pv" style="font-size:0.71rem;margin-top:2px;color:' + (c.delta >= 0 ? 'var(--emerald)' : 'var(--crimson)') + ';">Mutasi: ' + (c.delta >= 0 ? '+' : '-') + rp(Math.abs(c.delta)) + '</div>' : '');
    var xy = toWrapXY(c.x, c.y);
    brPositionTooltip(wrap, tip, xy.px, xy.py, 16);
  }
  function showLineHUD(s) {
    var isActualSeg = s.p0.actual && s.p1.actual,
      tone = s.val < 0 ? 'var(--crimson)' : isActualSeg ? 'var(--accent)' : 'var(--emerald)';
    segGlow.setAttribute('d', brCubicPath([s.p0, s.p1]));
    segGlow.setAttribute('stroke', tone);
    segGlow.style.display = 'block';
    ch.style.display = 'block';
    chX.setAttribute('x1', s.x); chX.setAttribute('x2', s.x); chX.setAttribute('stroke', tone);
    chY.setAttribute('y1', s.y); chY.setAttribute('y2', s.y); chY.setAttribute('stroke', tone);
    chRing.setAttribute('cx', s.x); chRing.setAttribute('cy', s.y); chRing.setAttribute('stroke', tone);
    chDot.setAttribute('cx', s.x); chDot.setAttribute('cy', s.y); chDot.setAttribute('fill', tone);
    var estVal = Math.round(s.val), segDelta = s.p1.val - s.p0.val;
    tip.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;"><strong>' + esc(s.p0.lbl) + ' → ' + esc(s.p1.lbl) + '</strong><span class="badge ' + (isActualSeg ? 'badge-accent' : 'badge-emerald') + '">Garis · ' + Math.round(s.t * 100) + '%</span></div>' +
      '<div class="mono pv" style="font-size:0.96rem;font-weight:800;color:' + (estVal < 0 ? 'var(--crimson)' : 'var(--text-primary)') + ';">' + rp(estVal) + '</div>' +
      '<div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">Menuju: ' + esc(s.p1.bill) + '</div>' +
      '<div class="mono pv" style="font-size:0.71rem;margin-top:2px;color:' + (segDelta >= 0 ? 'var(--emerald)' : 'var(--crimson)') + ';">Tren: ' + (segDelta >= 0 ? '+' : '-') + rp(Math.abs(segDelta)) + '</div>';
    var xy = toWrapXY(s.x, s.y);
    brPositionTooltip(wrap, tip, xy.px, xy.py, 16);
  }
  function inspectAtSvgX(svgX, allowHaptic) {
    svgX = Math.max(coords[0].x, Math.min(coords[coords.length - 1].x, svgX));
    var nearIdx = 0;
    for (var ci = 1; ci < coords.length; ci++) {
      if (Math.abs(coords[ci].x - svgX) < Math.abs(coords[nearIdx].x - svgX)) nearIdx = ci;
    }
    var near = coords[nearIdx];
    var meta = { nearIdx: nearIdx, allowHaptic: !!allowHaptic };
    if (Math.abs(near.x - svgX) <= 14 || !samples.length) {
      showPointHUD(near);
      if (typeof opts.onScrub === 'function') opts.onScrub(near.x / W, near, meta);
      return near;
    }
    var ns = samples.reduce(function (b, c) { return Math.abs(c.x - svgX) < Math.abs(b.x - svgX) ? c : b; }, samples[0]);
    showLineHUD(ns);
    if (typeof opts.onScrub === 'function') opts.onScrub(ns.x / W, ns, meta);
    return ns;
  }
  function inspectFromX(clientX, allowHaptic) {
    var r = svg.getBoundingClientRect(),
      w = r.width || 600;
    inspectAtSvgX(((clientX - r.left) / w) * W, allowHaptic);
  }
  svg._rkInspectPct = function (pct) {
    var p = Math.max(0, Math.min(1, Number(pct) || 0)),
      x0 = coords[0].x,
      x1 = coords[coords.length - 1].x;
    return inspectAtSvgX(x0 + p * (x1 - x0), false);
  };
  var getPin = opts.getPin || function () { return BR_STATE.pinnedCashIdx; };
  var setPin = opts.setPin || function (idx, pt) { BR_STATE.pinnedCashIdx = idx; renderCashInspector(pt); };
  if (hit) {
    if (opts.allowScroll) {
      svg.style.touchAction = 'pan-x pan-y';
      hit.style.touchAction = 'pan-x pan-y';
    } else {
      svg.style.touchAction = 'pan-y';
      hit.style.touchAction = 'pan-y';
      var tState = { near: false, locked: null, sx: 0, sy: 0 };
      var isNearLine = function (cx, cy) {
        if (!coords.length) return false;
        var sR = svg.getBoundingClientRect(),
          sW = sR.width || W,
          sH = sR.height || H,
          svgX = Math.max(coords[0].x, Math.min(coords[coords.length - 1].x, ((cx - sR.left) / sW) * W)),
          svgY = ((cy - sR.top) / sH) * H,
          nearNode = coords.reduce(function (b, c) { return Math.abs(c.x - svgX) < Math.abs(b.x - svgX) ? c : b; }, coords[0]),
          pt = Math.abs(nearNode.x - svgX) <= 12 || !samples.length
            ? nearNode
            : samples.reduce(function (b, s) { return Math.abs(s.x - svgX) < Math.abs(b.x - svgX) ? s : b; }, samples[0]);
        return Math.abs(svgY - pt.y) * (sH / H) <= 24;
      };
      hit.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') {
          if (typeof opts.onScrubStart === 'function') opts.onScrubStart();
          inspectFromX(e.clientX, true);
        }
      });
      hit.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse' && e.buttons) inspectFromX(e.clientX, true);
      });
      hit.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches[0]) return;
        var t0 = e.touches[0];
        tState.sx = t0.clientX;
        tState.sy = t0.clientY;
        tState.locked = null;
        if (typeof opts.onScrubStart === 'function') opts.onScrubStart();
        tState.near = isNearLine(t0.clientX, t0.clientY);
        if (tState.near) inspectFromX(t0.clientX, true);
      }, { passive: true });
      hit.addEventListener('touchmove', function (e) {
        if (!e.touches || !e.touches[0]) return;
        var t0 = e.touches[0];
        if (typeof t0.clientY !== 'number') {
          if (e.cancelable) e.preventDefault();
          inspectFromX(t0.clientX, true);
          return;
        }
        if (!tState.near) return;
        var dx = Math.abs(t0.clientX - tState.sx),
          dy = Math.abs(t0.clientY - tState.sy);
        if (tState.locked === null) {
          if (dx < 8 && dy < 8) return;
          if (dy > dx) {
            tState.locked = 'v';
            tState.near = false;
            if (typeof opts.onScrubEnd === 'function') opts.onScrubEnd();
            var piV = getPin();
            if (piV === null || !coords[piV]) hideHUD();
            else showPointHUD(coords[piV]);
            return;
          }
          tState.locked = 'h';
        }
        if (tState.locked === 'h') {
          if (e.cancelable) e.preventDefault();
          inspectFromX(t0.clientX, true);
        }
      }, { passive: false });
      hit.addEventListener('touchend', function () {
        tState.near = false;
        tState.locked = null;
        if (typeof opts.onScrubEnd === 'function') opts.onScrubEnd();
        var pi = getPin();
        if (pi === null || !coords[pi]) hideHUD();
        else showPointHUD(coords[pi]);
      });
      hit.addEventListener('touchcancel', function () {
        tState.near = false;
        tState.locked = null;
        if (typeof opts.onScrubEnd === 'function') opts.onScrubEnd();
        hideHUD();
      });
    }
    hit.onmousemove = function (e) { inspectFromX(e.clientX, false); };
    hit.onmouseleave = function () {
      if (typeof opts.onScrubEnd === 'function') opts.onScrubEnd();
      var pi = getPin();
      if (segGlow) segGlow.style.display = 'none';
      if (pi === null || !coords[pi]) { ch.style.display = 'none'; tip.classList.remove('visible'); }
      else showPointHUD(coords[pi]);
    };
    hit.onclick = function (e) {
      var r = svg.getBoundingClientRect(),
        svgX = ((e.clientX - r.left) / (r.width || 600)) * W,
        pt = coords.reduce(function (b, c) { return Math.abs(c.x - svgX) < Math.abs(b.x - svgX) ? c : b; }, coords[0]);
      var nextPin = getPin() === pt.idx ? null : pt.idx;
      setPin(nextPin, nextPin !== null ? coords[nextPin] : null);
      if (nextPin !== null) showPointHUD(pt);
      else hideHUD();
    };
  }
  var curPin = getPin();
  if (curPin !== null && coords[curPin]) {
    showPointHUD(coords[curPin]);
  } else if (!opts.skipInspector) {
    renderCashInspector(null);
  }
}

function renderCashflowChart() {
  brRenderCashflowInto($('svg-cashflow'), $('cashflow-chart-wrap'), $('cashflow-tooltip'), BR_STATE.cashRange, {
    prefix: 'cf-',
    getPin: function () { return BR_STATE.pinnedCashIdx; },
    setPin: function (idx, pt) { BR_STATE.pinnedCashIdx = idx; renderCashInspector(pt); },
  });
}

function renderCashInspector(pt) {
  var box = $('cashflow-inspector');
  if (!box) return;
  if (!pt) { box.classList.remove('open'); box.innerHTML = ''; return; }
  box.classList.add('open');
  box.innerHTML =
    '<div><strong>Inspeksi ' + esc(fmtD(pt.d)) + '</strong> · Saldo: <strong class="mono pv" style="color:' + (pt.val < 0 ? 'var(--crimson)' : 'var(--emerald)') + ';">' + rp(pt.val) + '</strong> · <span style="color:var(--text-secondary);">' + esc(pt.bill) + '</span></div>' +
    '<div style="display:flex;gap:8px;">' +
    (pt.val < 0 ? '<button type="button" class="btn btn-primary btn-sm" id="cf-go-sim">Uji Solusi di Simulasi →</button>' : '') +
    '<button type="button" class="btn btn-secondary btn-sm" id="cf-unpin">Lepas Pin</button></div>';
  var gs = $('cf-go-sim');
  if (gs) gs.onclick = function () { tab('sim'); };
  var un = $('cf-unpin');
  if (un) un.onclick = function () {
    BR_STATE.pinnedCashIdx = null;
    renderCashInspector(null);
    if ($('cashflow-tooltip')) $('cashflow-tooltip').classList.remove('visible');
    if ($('cf-crosshair')) $('cf-crosshair').style.display = 'none';
    if ($('cf-seg-glow')) $('cf-seg-glow').style.display = 'none';
  };
}

function renderBarCompareChart() {
  var svg = $('svg-bar-compare'),
    wrap = $('bar-chart-wrap'),
    tip = $('bar-tooltip'),
    detail = $('bar-month-detail');
  if (!svg || !wrap) return;
  var startM = typeof whereStartMonth === 'function' ? whereStartMonth() : smEff(),
    yc = typeof yearCash === 'function' ? yearCash(startM) : { entries: [] },
    c = calc(),
    sm = smEff(),
    incByM = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    outByM = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    allBars = [];
  ((yc && yc.entries) || []).forEach(function (e) {
    if (e.cat === 'Penyesuaian saldo') return;
    var mIdx = +String(e.d || '').slice(5, 7) - 1;
    if (mIdx < 0 || mIdx > 11) return;
    if (e.t === '+') incByM[mIdx] += e.amt || 0;
    else outByM[mIdx] += e.amt || 0;
  });
  for (var m = 0; m < 12; m++) {
    var row = c.rows.filter(function (r) { return r.m === m; })[0];
    allBars.push({
      m: MON[m],
      full: FULL_MON[m] + ' ' + S.year,
      inc: incByM[m] || 0,
      exp: outByM[m] || 0,
      mIdx: m,
      note: row ? 'Tagihan ' + rp(row.sp) + (outByM[m] > row.sp ? ' + Kas ' + rp(outByM[m] - row.sp) : '') : (outByM[m] ? 'Kas keluar ' + rp(outByM[m]) : 'Bulan sebelum periode aktif'),
    });
  }
  var bars = BR_STATE.bsPeriod === 'm' ? allBars.slice(startM) : allBars;
  if (!bars.length) bars = allBars;
  var W = 880, H = 250, padL = 56, padR = 20, padT = 26, padB = 34, plotH = H - padT - padB;
  var maxV = Math.max.apply(null, [1000000].concat(bars.map(function (b) { return Math.max(b.inc, b.exp); }))),
    bandW = (W - padL - padR) / bars.length,
    bw = Math.min(24, bandW * 0.34);
  var gridLines = [0, 0.25, 0.5, 0.75, 1].map(function (f) {
    var val = maxV * f, gy = padT + plotH * (1 - f);
    return '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '" stroke="var(--border-subtle)" stroke-dasharray="3 3"/>' +
      '<text x="' + (padL - 8) + '" y="' + (gy + 4) + '" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">' + brFmtShort(Math.round(val)) + '</text>';
  }).join('');
  var netPts = bars.map(function (b, i) {
    var cx = padL + bandW * (i + 0.5), net = b.inc - b.exp;
    return { x: cx, y: padT + plotH * (1 - Math.max(0, net) / maxV), net: net };
  });
  svg.innerHTML =
    '<defs><linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10B981"/><stop offset="100%" stop-color="#059669"/></linearGradient>' +
    '<linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#1D4ED8"/></linearGradient></defs>' +
    gridLines +
    '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="var(--border-strong)"/>' +
    bars.map(function (b, i) {
      var cx = padL + bandW * (i + 0.5),
        ih = b.inc ? Math.max(3, (b.inc / maxV) * plotH) : 0,
        eh = b.exp ? Math.max(3, (b.exp / maxV) * plotH) : 0,
        iy = padT + plotH - ih,
        ey = padT + plotH - eh,
        pinned = BR_STATE.pinnedBarIdx === i,
        net = b.inc - b.exp,
        topY = Math.min(ih ? iy : H - padB, eh ? ey : H - padB);
      return '<g class="bar-col' + (pinned ? ' is-pinned' : '') + '" data-bidx="' + i + '" style="cursor:pointer;--rk-bar-idx:' + i + ';" pointer-events="all">' +
        '<rect class="bar-month-bg" x="' + (cx - bandW * 0.45).toFixed(1) + '" y="6" width="' + (bandW * 0.9).toFixed(1) + '" height="' + (H - padB - 4) + '" rx="9"/>' +
        (ih ? '<rect class="rk-bar-rect" x="' + (cx - bw - 1.5).toFixed(1) + '" y="' + iy.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + ih.toFixed(1) + '" rx="5" fill="url(#gInc)"/>' : '') +
        (eh ? '<rect class="rk-bar-rect" x="' + (cx + 1.5).toFixed(1) + '" y="' + ey.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + eh.toFixed(1) + '" rx="5" fill="url(#gExp)"/>' : '') +
        ((ih || eh) ? '<text class="rk-bar-net-label" x="' + cx.toFixed(1) + '" y="' + Math.max(15, topY - 6).toFixed(1) + '" text-anchor="middle" fill="' + (net >= 0 ? 'var(--emerald)' : 'var(--crimson)') + '" font-size="9.5" font-family="var(--font-mono)" font-weight="700">' + (net >= 0 ? '+' : '-') + brFmtShort(Math.abs(net)) + '</text>' : '') +
        '<text class="bar-month-lbl" x="' + cx.toFixed(1) + '" y="' + (H - 11) + '" text-anchor="middle" fill="var(--text-secondary)" font-size="11" font-weight="700">' + b.m + '</text></g>';
    }).join('') +
    (netPts.length > 1 ? '<path class="rk-anim-line rk-bar-net-line" d="' + brCubicPath(netPts) + '" fill="none" stroke="var(--amber)" stroke-width="2.2" stroke-dasharray="4 3"/>' : '') +
    netPts.map(function (x) { return '<circle class="rk-bar-net-dot" cx="' + x.x.toFixed(1) + '" cy="' + x.y.toFixed(1) + '" r="3.6" fill="var(--amber)" stroke="var(--bg-surface)" stroke-width="1.6"/>'; }).join('');

  function defFoot() {
    var totInc = bars.reduce(function (s, r) { return s + r.inc; }, 0),
      totExp = bars.reduce(function (s, r) { return s + r.exp; }, 0),
      diff = totInc - totExp;
    return 'Total ' + bars[0].m + '–' + bars[bars.length - 1].m + ': Masuk <strong class="mono pv" style="color:var(--emerald);">' + rp(totInc) + '</strong> · Keluar <strong class="mono pv">' + rp(totExp) + '</strong> · Selisih bersih <strong class="mono pv" style="color:' + (diff >= 0 ? 'var(--emerald)' : 'var(--crimson)') + ';">' + (diff >= 0 ? '+' : '-') + rp(Math.abs(diff)) + '</strong>';
  }
  svg.querySelectorAll('.bar-col').forEach(function (g) {
    var idx = +g.dataset.bidx, b = bars[idx], net = b.inc - b.exp, rate = b.inc > 0 ? Math.round((net / b.inc) * 100) : 0;
    function show() {
      svg.querySelectorAll('.bar-col.is-hovered').forEach(function (x) { if (x !== g) x.classList.remove('is-hovered'); });
      g.classList.add('is-hovered');
      var cx = padL + bandW * (idx + 0.5), sR = svg.getBoundingClientRect(), wR = wrap.getBoundingClientRect();
      var px = sR.width ? (cx / W) * sR.width + (sR.left - wR.left) : 200,
        py = sR.height ? ((padT + 26) / H) * sR.height + (sR.top - wR.top) : 60;
      tip.innerHTML =
        '<div style="font-weight:700;margin-bottom:4px;">' + esc(b.full) + '</div>' +
        '<div class="mono pv" style="color:var(--emerald);">Masuk: ' + rp(b.inc) + '</div>' +
        '<div class="mono pv" style="color:var(--accent-ink);">Keluar: ' + rp(b.exp) + '</div>' +
        '<div class="mono pv" style="margin-top:3px;font-weight:700;color:' + (net >= 0 ? 'var(--emerald)' : 'var(--crimson)') + ';">Selisih: ' + (net >= 0 ? '+' : '-') + rp(Math.abs(net)) + (b.inc > 0 ? ' (' + rate + '% hemat)' : '') + '</div>';
      brPositionTooltip(wrap, tip, px, py, 10);
    }
    g.onmouseenter = show;
    g.ontouchstart = show;
    g.onmouseleave = function () { g.classList.remove('is-hovered'); tip.classList.remove('visible'); };
    g.onclick = function () {
      BR_STATE.pinnedBarIdx = BR_STATE.pinnedBarIdx === idx ? null : idx;
      renderBarCompareChart();
    };
  });
  if (detail) {
    if (BR_STATE.pinnedBarIdx !== null && bars[BR_STATE.pinnedBarIdx]) {
      var pb = bars[BR_STATE.pinnedBarIdx];
      detail.innerHTML = '<span class="badge badge-accent">' + esc(pb.full) + '</span> ' + esc(pb.note) + ' · Masuk <strong class="mono pv" style="color:var(--emerald);">' + rp(pb.inc) + '</strong> · Keluar <strong class="mono pv">' + rp(pb.exp) + '</strong>';
    } else {
      detail.innerHTML = defFoot();
    }
  }
}

/* ---------- 100% Full Liquid Jar Chart + "Ke Mana Uangnya Pergi" ---------- */
function brGetItemShade(cat, idx) {
  var arr = BR_ITEM_SHADES[cat] || BR_ITEM_SHADES['Tagihan rutin'];
  return arr[idx % arr.length];
}

function jarWaveTopCurve(xL, period, yTop, amps, phases) {
  var N = 24,
    dx = period / N,
    xStart = xL - period,
    totalSteps = 4 * N,
    pts = [];
  for (var i = 0; i <= totalSteps; i++) {
    var t = (i / N) * 2 * Math.PI;
    var y =
      yTop +
      (amps[0] || 0) * Math.sin(t + (phases[0] || 0)) +
      (amps[1] || 0) * Math.sin(2 * t + (phases[1] || 0)) +
      (amps[2] || 0) * Math.sin(3 * t + (phases[2] || 0));
    pts.push({ x: xStart + i * dx, y: y });
  }
  var d = 'M ' + pts[0].x.toFixed(2) + ' ' + pts[0].y.toFixed(2);
  for (var k = 0; k < totalSteps; k++) {
    var p0x = pts[k].x - dx,
      p0y = pts[k === 0 ? N - 1 : k - 1].y,
      p1 = pts[k],
      p2 = pts[k + 1],
      p3x = pts[k + 1].x + dx,
      p3y = pts[(k + 2) % totalSteps].y;
    var c1x = p1.x + (p2.x - p0x) / 6,
      c1y = p1.y + (p2.y - p0y) / 6,
      c2x = p2.x - (p3x - p1.x) / 6,
      c2y = p2.y - (p3y - p1.y) / 6;
    d += ' C ' + c1x.toFixed(2) + ' ' + c1y.toFixed(2) + ', ' + c2x.toFixed(2) + ' ' + c2y.toFixed(2) + ', ' + p2.x.toFixed(2) + ' ' + p2.y.toFixed(2);
  }
  return d;
}

function jarWaveLayerPath(xL, period, yTop, yBottom, amps, phases) {
  var xStart = xL - period;
  return jarWaveTopCurve(xL, period, yTop, amps, phases) + ' L ' + (xStart + 4 * period).toFixed(1) + ' ' + yBottom.toFixed(1) + ' L ' + xStart.toFixed(1) + ' ' + yBottom.toFixed(1) + ' Z';
}

/** Fungsi bersama pembentuk SVG Jar 3D (dipakai identik oleh Desktop & APK, REVISI 3.1). */
function rkBuildWaterJarSvg(opts) {
  opts = opts || {};
  var svgId = opts.svgId || 'svg-jar-main',
    clipId = opts.clipId || 'clip-shared-jar',
    px = opts.gradPrefix || 'rk',
    maxStyle = opts.style || 'width:100%;height:auto;display:block;',
    bandsIn = opts.bands || [];
  var W = 186, H = 228, xL = 16, xR = 136, yC = 38, cH = 172, yB = yC + cH - 4, chH = cH - 12, yT = yB - chH, cX = (xL + xR) / 2, jarW = xR - xL;
  var minBandH = bandsIn.length ? Math.min(8, chH / bandsIn.length) : 0;
  var rawHeights = bandsIn.map(function (b) { return Math.max(minBandH, ((b.pct || 0) / 100) * chH); });
  var rawSum = rawHeights.reduce(function (s, h) { return s + h; }, 0);
  if (rawSum > chH && bandsIn.length > 0) {
    var fixedTotal = minBandH * bandsIn.length;
    var availVar = Math.max(0, chH - fixedTotal);
    var varSum = rawHeights.reduce(function (s, h) { return s + Math.max(0, h - minBandH); }, 0) || 1;
    rawHeights = rawHeights.map(function (h) {
      return minBandH + (Math.max(0, h - minBandH) / varSum) * availVar;
    });
  }
  var curY = yT;
  var bandItems = bandsIn.map(function (b, i) {
    var h = i === bandsIn.length - 1 ? Math.max(minBandH, (yC + cH) - curY) : rawHeights[i], y = curY;
    curY += (i === bandsIn.length - 1 ? Math.max(minBandH, yB - y) : h);
    return Object.assign({}, b, { y: y, h: h, midY: Math.min(yB - 4, Math.max(yT + 4, y + h / 2)) });
  });
  var topBand = bandItems[0] || null;
  var topBotY = topBand ? (bandItems.length === 1 ? (yC + cH + 2) : (topBand.y + topBand.h + 1.2)) : yB;
  var buildAttr = function (b) {
    var attrs = '';
    if (b.id != null) attrs += ' data-item="' + esc(b.id) + '"';
    if (b.cat != null) attrs += ' data-cat="' + esc(b.cat) + '"';
    if (b.mkcat != null) attrs += ' data-mkcat="' + esc(b.mkcat) + '"';
    if (b.pct != null) attrs += ' data-pct="' + Number(b.pct).toFixed(1) + '"';
    if (b.total != null) attrs += ' data-amt="' + b.total + '"';
    if (b.name != null) attrs += ' data-name="' + esc(b.name) + '"';
    attrs += ' data-midy="' + b.midY.toFixed(1) + '"';
    return attrs;
  };
  var topCls = topBand && topBand.cls ? (' ' + topBand.cls) : '';
  var topWave = topBand
    ? '<g class="jar-wave-bob">' +
      '<path class="jar-wave-back' + topCls + '" d="' + jarWaveLayerPath(xL, jarW, yT - 0.5, topBotY, [1.5, 0.7, 0.3], [1.4, 2.8, 0.6]) + '" fill="' + topBand.color + '" opacity="0.5" style="pointer-events:none;"/>' +
      '<path class="jar-band jar-wave-anim' + topCls + '"' + buildAttr(topBand) + ' d="' + jarWaveLayerPath(xL, jarW, yT, topBotY, [1.8, 0.8, 0.35], [0, 1.1, 2.4]) + '" fill="' + topBand.color + '"/>' +
      '<path class="jar-wave-hl jar-layer-aux' + topCls + '" data-cat="' + esc(topBand.cat || topBand.mkcat || '') + '" d="' + jarWaveTopCurve(xL, jarW, yT, [1.8, 0.8, 0.35], [0, 1.1, 2.4]) + '" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1" style="pointer-events:none;"/>' +
      '</g>'
    : '';
  var gradZone = 6, menSag = 1.6, blendDefs = '';
  var lowerBands = bandItems.slice(1).map(function (b, i) {
    var bCls = b.cls ? (' ' + b.cls) : '';
    var prevB = bandItems[i];
    var catName = esc(b.cat || b.mkcat || '');
    var y0 = b.y, yEdge = y0 - menSag, yCtrl = y0 + menSag;
    var showGrad = prevB && prevB.h >= gradZone && b.h >= gradZone;
    var blendMarkup = '';
    if (showGrad) {
      var gId = px + 'JarBlend_' + (i + 1);
      blendDefs += '<linearGradient id="' + gId + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + b.color + '" stop-opacity="0"/>' +
        '<stop offset="49%" stop-color="' + b.color + '" stop-opacity="0.5"/>' +
        '<stop offset="51%" stop-color="' + prevB.color + '" stop-opacity="0.5"/>' +
        '<stop offset="100%" stop-color="' + prevB.color + '" stop-opacity="0"/></linearGradient>';
      var halfZ = gradZone / 2;
      blendMarkup = '<path class="jar-meniscus-blend jar-layer-aux' + bCls + '" data-cat="' + catName + '" d="M ' + xL + ' ' + (yEdge - halfZ).toFixed(1) + ' Q ' + cX + ' ' + (yCtrl - halfZ).toFixed(1) + ' ' + xR + ' ' + (yEdge - halfZ).toFixed(1) + ' L ' + xR + ' ' + (yEdge + halfZ).toFixed(1) + ' Q ' + cX + ' ' + (yCtrl + halfZ).toFixed(1) + ' ' + xL + ' ' + (yEdge + halfZ).toFixed(1) + ' Z" fill="url(#' + gId + ')" style="pointer-events:none;"/>';
    }
    var meniscusCap = '<path class="jar-meniscus-cap jar-layer-aux' + bCls + '" data-cat="' + catName + '" d="M ' + xL + ' ' + yEdge.toFixed(1) + ' Q ' + cX + ' ' + yCtrl.toFixed(1) + ' ' + xR + ' ' + yEdge.toFixed(1) + ' L ' + xR + ' ' + y0.toFixed(1) + ' L ' + xL + ' ' + y0.toFixed(1) + ' Z" fill="' + b.color + '" style="pointer-events:none;"/>';
    var meniscusHl = '<path class="jar-meniscus-hl jar-layer-aux' + bCls + '" data-cat="' + catName + '" d="M ' + xL + ' ' + yEdge.toFixed(1) + ' Q ' + cX + ' ' + yCtrl.toFixed(1) + ' ' + xR + ' ' + yEdge.toFixed(1) + '" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1" style="pointer-events:none;"/>';
    return '<rect class="jar-band' + bCls + '"' + buildAttr(b) + ' x="' + xL + '" y="' + y0.toFixed(1) + '" width="' + jarW + '" height="' + b.h.toFixed(1) + '" fill="' + b.color + '"/>' +
      meniscusCap + blendMarkup + meniscusHl;
  }).join('');
  var ticks = [100, 75, 50, 25, 0].map(function (tk) {
    return '<text x="' + (xR + 6) + '" y="' + (yB - (tk / 100) * chH + 3).toFixed(1) + '" fill="var(--text-muted)" font-size="8.5" font-weight="700" font-family="var(--font-mono)">' + tk + '%</text>';
  }).join('');
  var hudMarkup = opts.showHud
    ? '<polygon id="jar-ptr" points="' + (xL - 9) + ',-4 ' + (xL - 1) + ',0 ' + (xL - 9) + ',4" fill="var(--accent)" style="display:none;pointer-events:none;"/>'
    : '';
  return (
    '<svg id="' + svgId + '" viewBox="0 0 ' + W + ' ' + H + '" style="' + maxStyle + '" aria-label="Jar Chart Pengeluaran">' +
    '<defs><clipPath id="' + clipId + '"><rect x="' + (xL + 1) + '" y="' + (yC + 1) + '" width="' + (jarW - 2) + '" height="' + (cH - 2) + '" rx="21"/></clipPath>' +
    '<linearGradient id="' + px + 'JarCapGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9A7624"/><stop offset="38%" stop-color="#EED484"/><stop offset="72%" stop-color="#C89F3D"/><stop offset="100%" stop-color="#8B681D"/></linearGradient>' +
    '<linearGradient id="' + px + 'JarGlassShine" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.48"/><stop offset="22%" stop-color="#FFFFFF" stop-opacity="0.10"/><stop offset="82%" stop-color="#FFFFFF" stop-opacity="0.02"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.28"/></linearGradient>' +
    blendDefs + '</defs>' +
    '<ellipse cx="' + cX + '" cy="' + (yB + 10) + '" rx="52" ry="6" fill="rgba(15,23,42,0.14)"/>' +
    '<rect x="' + (cX - 42) + '" y="6" width="84" height="19" rx="6" fill="url(#' + px + 'JarCapGrad)" stroke="rgba(15,23,42,0.18)" stroke-width="1"/>' +
    '<rect x="' + (cX - 38) + '" y="11" width="76" height="3" rx="1.5" fill="rgba(255,255,255,0.36)"/>' +
    '<rect x="' + (cX - 34) + '" y="25" width="68" height="13" rx="4" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.4"/>' +
    '<rect x="' + xL + '" y="' + yC + '" width="' + jarW + '" height="' + cH + '" rx="22" fill="var(--bg-surface)"/>' +
    '<g clip-path="url(#' + clipId + ')">' +
    (bandItems.length === 0 ? '<rect x="' + xL + '" y="' + yT + '" width="' + jarW + '" height="' + chH + '" fill="var(--bg-subtle)" opacity="0.5"/>' : '') +
    '<g class="rk-anim-fill-up">' + topWave + lowerBands + '</g>' +
    (bandItems.length ? '<circle class="jar-bubble" cx="' + (xL + 30) + '" cy="' + (yB - 28) + '" r="3" fill="#fff"/><circle class="jar-bubble" style="animation-delay:1.2s" cx="' + (xR - 32) + '" cy="' + (yB - 54) + '" r="2.2" fill="#fff"/><circle class="jar-bubble" style="animation-delay:2.1s" cx="' + cX + '" cy="' + (yB - 18) + '" r="2.6" fill="#fff"/>' : '') +
    '<rect x="' + xL + '" y="' + yC + '" width="' + jarW + '" height="' + cH + '" fill="url(#' + px + 'JarGlassShine)" pointer-events="none"/>' +
    '<rect x="' + (xL + 8) + '" y="' + (yC + 14) + '" width="6" height="' + (cH - 34) + '" rx="3" fill="#FFFFFF" opacity="0.42" pointer-events="none"/>' +
    '</g>' +
    '<rect x="' + xL + '" y="' + yC + '" width="' + jarW + '" height="' + cH + '" rx="22" fill="none" stroke="var(--border-strong)" stroke-width="2" pointer-events="none"/>' +
    ticks + hudMarkup + '</svg>'
  );
}

function renderFullWaterJarSvg(rows, grand) {
  var catMap = {};
  (rows || []).forEach(function (r) {
    if (!r) return;
    var cat = String(r.cat || r.name || 'Lainnya').trim();
    if (!catMap[cat]) catMap[cat] = { cat: cat, total: 0 };
    catMap[cat].total += (r.total || 0);
  });
  var catsSorted = Object.keys(catMap).map(function (k) { return catMap[k]; }).sort(function (a, b) { return b.total - a.total; });
  var denom = grand > 0 ? grand : catsSorted.reduce(function (s, c) { return s + c.total; }, 0);
  var bands = catsSorted.map(function (c) {
    return {
      id: c.cat,
      cat: c.cat,
      mkcat: c.cat,
      name: c.cat,
      total: c.total,
      pct: denom > 0 ? (c.total / denom) * 100 : 0,
      color: brGetCatMeta(c.cat).hex,
    };
  });
  return rkBuildWaterJarSvg({
    svgId: 'svg-jar-main',
    clipId: 'clip_full_jar',
    gradPrefix: 'd',
    style: 'display:block;width:100%;max-width:300px;height:auto;margin:0 auto;',
    bands: bands,
    showHud: true,
  });
}

function brGetWhereDataset() {
  var startM = typeof whereStartMonth === 'function' ? whereStartMonth() : smEff(),
    C = typeof yearCash === 'function' ? yearCash(startM) : { entries: [] },
    entriesAll = (C && C.entries) || [],
    p = BR_STATE.wherePeriod,
    dir = BR_STATE.whereDir,
    sel = $('where-month-select'),
    monthIdx = BR_STATE.whereMonth != null ? +BR_STATE.whereMonth : +todayISO().slice(5, 7) - 1;
  if (monthIdx < startM) monthIdx = startM;
  if (monthIdx > 11) monthIdx = 11;
  if (sel) {
    var ms = '';
    for (var m = startM; m < 12; m++) ms += '<option value="' + m + '"' + (m === monthIdx ? ' selected' : '') + '>' + MON[m] + ' ' + S.year + '</option>';
    if (sel.innerHTML !== ms) sel.innerHTML = ms;
    sel.value = String(monthIdx);
    syncModernSelect(sel, p === 'm');
  }
  var from, to;
  if (p === 'm') {
    var dimM = new Date(Date.UTC(+S.year, monthIdx + 1, 0)).getUTCDate();
    from = S.year + '-' + pad2(monthIdx + 1) + '-01';
    to = S.year + '-' + pad2(monthIdx + 1) + '-' + pad2(dimM);
  } else if (p === 'w') {
    var cp = typeof cashPeriod === 'function' ? cashPeriod(C, 'w') : { from: S.year + '-01-01', to: S.year + '-12-31' };
    from = cp.from;
    to = cp.to;
  } else {
    from = S.year + '-' + pad2(startM + 1) + '-01';
    to = S.year + '-12-31';
  }
  var label = typeof fmtWhereRangeLabel === 'function'
    ? fmtWhereRangeLabel(p, from, to, S.year, monthIdx)
    : (p === 'm' ? FULL_MON[monthIdx] + ' ' + S.year : p === 'w' ? '7 Hari Terakhir' : 'Sepanjang ' + S.year);
  var tSign = dir === 'in' ? '+' : '-',
    filtered = entriesAll.filter(function (e) { return e.cat !== 'Penyesuaian saldo' && e.t === tSign && e.d >= from && e.d <= to; });
  var itemMap = {};
  filtered.forEach(function (e) {
    var baseRaw = (e.note || '').trim() || e.itemName || e.cat || 'Lainnya';
    var rawName = typeof normalisasiNamaItem === 'function' ? (normalisasiNamaItem(baseRaw, e.cat) || baseRaw) : baseRaw;
    var nm = String(rawName).trim(),
      cat = (e.cat || (e.it && e.it.cat) || 'Tagihan rutin').trim(),
      k = cat + '::' + nm.toLowerCase();
    if (!itemMap[k]) itemMap[k] = { id: k, name: nm, cat: cat, total: 0 };
    itemMap[k].total += e.amt || 0;
  });
  var rows = Object.keys(itemMap).map(function (k) { return itemMap[k]; }).sort(function (a, b) { return b.total - a.total; });
  return { rows: rows, label: label };
}

function brApplyWhereHighlight() {
  var target = BR_STATE.whereHover || BR_STATE.whereLock,
    resetBtn = $('btn-reset-where-cat');
  if (resetBtn) resetBtn.style.display = BR_STATE.whereLock ? 'inline-flex' : 'none';
  var bands = document.querySelectorAll('#svg-jar-main .jar-band'),
    waveBack = document.querySelector('#svg-jar-main .jar-wave-back'),
    auxLayers = document.querySelectorAll('#svg-jar-main .jar-layer-aux'),
    catRows = document.querySelectorAll('#where-cat-list .simple-row'),
    itemRows = document.querySelectorAll('#top5-items-list .simple-row'),
    ptr = $('jar-ptr'),
    ds = window._brWhereDs || { rows: [], cats: [], grand: 0 };
  if (!target) {
    bands.forEach(function (b) { b.classList.remove('lit', 'dim'); });
    auxLayers.forEach(function (a) { a.classList.remove('lit', 'dim'); });
    if (waveBack) waveBack.classList.remove('lit', 'dim');
    catRows.forEach(function (r) { r.classList.remove('active', 'dim'); });
    itemRows.forEach(function (r) { r.classList.remove('active', 'dim'); });
    if (ptr) ptr.style.display = 'none';
    return;
  }
  var itObj = target.type === 'item' ? ds.rows.filter(function (r) { return r.id === target.val; })[0] : null;
  var activeCat = target.type === 'cat' ? target.val : ((itObj && itObj.cat) || target.cat || '');
  var matchMid = null;
  bands.forEach(function (b, idx) {
    var m = b.dataset.cat === activeCat;
    b.classList.toggle('lit', m); b.classList.toggle('dim', !m);
    if (idx === 0 && waveBack) { waveBack.classList.toggle('lit', m); waveBack.classList.toggle('dim', !m); }
    if (m && matchMid === null) matchMid = +b.dataset.midy;
  });
  auxLayers.forEach(function (a) {
    var m = a.dataset.cat === activeCat;
    a.classList.toggle('lit', m); a.classList.toggle('dim', !m);
  });
  catRows.forEach(function (r) { var m = r.dataset.wcat === activeCat; r.classList.toggle('active', m); r.classList.toggle('dim', !m); });
  if (target.type === 'cat') {
    itemRows.forEach(function (r) { var m = r.dataset.wcat === activeCat; r.classList.toggle('active', m); r.classList.toggle('dim', !m); });
  } else {
    itemRows.forEach(function (r) { var m = r.dataset.witem === target.val; r.classList.toggle('active', m); r.classList.toggle('dim', !m); });
  }
  if (ptr) {
    if (matchMid !== null) {
      ptr.setAttribute('transform', 'translate(0,' + matchMid + ')');
      ptr.style.display = 'block';
    } else {
      ptr.style.display = 'none';
    }
  }
}

function renderWhereMoney() {
  var ds = brGetWhereDataset(),
    grand = ds.rows.reduce(function (s, r) { return s + r.total; }, 0),
    catMap = {};
  ds.rows.forEach(function (r) {
    if (!catMap[r.cat]) catMap[r.cat] = { cat: r.cat, total: 0 };
    catMap[r.cat].total += r.total;
  });
  var cats = Object.keys(catMap).map(function (k) { return catMap[k]; }).sort(function (a, b) { return b.total - a.total; });
  window._brWhereDs = { rows: ds.rows, cats: cats, grand: grand };
  if ($('where-period-sub')) $('where-period-sub').textContent = ds.label || '—';
  if ($('top5-total-badge')) $('top5-total-badge').textContent = rp(grand);
  var jarStage = $('jar-main-stage');
  if (jarStage) {
    jarStage.innerHTML = renderFullWaterJarSvg(cats, grand);
    jarStage.querySelectorAll('.jar-band').forEach(function (b) {
      b.onmouseenter = function () { BR_STATE.whereHover = { type: 'cat', val: b.dataset.cat }; brApplyWhereHighlight(); };
      b.onmouseleave = function () { BR_STATE.whereHover = null; brApplyWhereHighlight(); };
      b.onclick = function () {
        BR_STATE.whereLock = (BR_STATE.whereLock && BR_STATE.whereLock.type === 'cat' && BR_STATE.whereLock.val === b.dataset.cat) ? null : { type: 'cat', val: b.dataset.cat };
        brApplyWhereHighlight();
      };
    });
  }
  var catEl = $('where-cat-list');
  if (catEl) {
    catEl.innerHTML = cats.length ? cats.map(function (c) {
      var pct = grand > 0 ? (c.total / grand) * 100 : 0, hex = brGetCatMeta(c.cat).hex;
      return '<div class="simple-row" data-wcat="' + esc(c.cat) + '">' + brCatLogo(c.cat, 24) +
        '<span class="simple-row-name">' + esc(c.cat) + '</span>' +
        '<span class="simple-row-bar"><i style="width:' + pct.toFixed(1) + '%;background:' + hex + ';"></i></span>' +
        '<span class="simple-row-pct">' + pct.toFixed(1) + '%</span>' +
        '<span class="simple-row-amt pv">' + rp(c.total) + '</span></div>';
    }).join('') : '<div style="padding:14px;color:var(--text-muted);font-size:0.8rem;">Belum ada kategori pada periode ini.</div>';
    catEl.querySelectorAll('.simple-row').forEach(function (row) {
      row.onmouseenter = function () { BR_STATE.whereHover = { type: 'cat', val: row.dataset.wcat }; brApplyWhereHighlight(); };
      row.onmouseleave = function () { BR_STATE.whereHover = null; brApplyWhereHighlight(); };
      row.onclick = function () {
        BR_STATE.whereLock = (BR_STATE.whereLock && BR_STATE.whereLock.type === 'cat' && BR_STATE.whereLock.val === row.dataset.wcat) ? null : { type: 'cat', val: row.dataset.wcat };
        brApplyWhereHighlight();
      };
    });
  }
  var itemsEl = $('top5-items-list');
  if (itemsEl) {
    itemsEl.innerHTML = ds.rows.length ? ds.rows.slice(0, 8).map(function (r, idx) {
      var pct = grand > 0 ? (r.total / grand) * 100 : 0, hex = brGetCatMeta(r.cat).hex;
      return '<div class="simple-row" data-witem="' + esc(r.id) + '" data-wcat="' + esc(r.cat) + '">' +
        '<span class="simple-row-rank">' + (idx + 1) + '</span>' + brCatLogo(r.cat, 24) +
        '<span class="simple-row-name" title="' + esc(r.name) + '">' + esc(r.name) + '</span>' +
        '<span class="simple-row-bar"><i style="width:' + Math.max(3, pct).toFixed(1) + '%;background:' + hex + ';"></i></span>' +
        '<span class="simple-row-pct">' + pct.toFixed(1) + '%</span>' +
        '<span class="simple-row-amt pv">' + rp(r.total) + '</span></div>';
    }).join('') : '<div style="padding:20px;text-align:center;color:var(--text-muted);">Belum ada data pada periode ini.</div>';
    itemsEl.querySelectorAll('.simple-row').forEach(function (row) {
      row.onmouseenter = function () { BR_STATE.whereHover = { type: 'item', val: row.dataset.witem, cat: row.dataset.wcat }; brApplyWhereHighlight(); };
      row.onmouseleave = function () { BR_STATE.whereHover = null; brApplyWhereHighlight(); };
      row.onclick = function () {
        BR_STATE.whereLock = (BR_STATE.whereLock && BR_STATE.whereLock.type === 'item' && BR_STATE.whereLock.val === row.dataset.witem) ? null : { type: 'item', val: row.dataset.witem, cat: row.dataset.wcat };
        brApplyWhereHighlight();
      };
    });
  }
  brApplyWhereHighlight();
}

function renderRincianCharts() {
  renderCashflowChart();
  renderBarCompareChart();
  renderWhereMoney();
}

function renderRincian() {
  rkSnapshotCuPrev($('rincian-saldo-now'));
  rkSnapshotCuPrev($('metric-end-bal'));
  rkSnapshotCuPrev($('metric-daily-val'));
  rkSnapshotCuPrev($('metric-daily-hint'));
  rkSnapshotCuPrev($('metric-avg-bill'));
  rkSnapshotCuPrev($('metric-total-year'));
  rkSnapshotCuPrev($('rincian-bills-ratio'));
  rkSnapshotCuPrev($('rincian-paid-sum'));
  var c = calc(), P = kasLinked(), KB = P ? kasBal(P) : { bal: +S.saldo || 0 },
    today = todayISO(), balNow = P ? KB.bal : (+S.saldo || 0),
    negDate = P && typeof kasFirstNegative === 'function' ? kasFirstNegative(P) : null,
    endBal = brProjectedYearEndBal(c),
    da = brCalcYearEndDailyAllowance(endBal, S.year);
  document.querySelectorAll('#browser-shell .lbl-year').forEach(function (el) { el.textContent = S.year; });
  if ($('rincian-saldo-now')) $('rincian-saldo-now').textContent = rp(balNow);

  if ($('metric-end-lbl')) $('metric-end-lbl').textContent = 'Sisa saldo akhir Des ' + S.year + ' (inc jadwal tagihan)';
  if ($('metric-end-bal')) {
    $('metric-end-bal').textContent = rp(endBal);
    $('metric-end-bal').classList.toggle('is-end-danger', endBal <= 0);
    $('metric-end-bal').style.color = endBal <= 0 ? 'var(--crimson)' : '';
  }
  if ($('metric-end-hint')) {
    $('metric-end-hint').textContent = negDate ? 'Defisit mulai ' + fmtD(negDate.date) : (endBal < 0 ? 'Proyeksi saldo minus' : 'Aman hingga akhir tahun');
  }

  if ($('metric-daily-lbl')) $('metric-daily-lbl').textContent = da.label;
  if ($('metric-daily-val')) {
    $('metric-daily-val').textContent = da.available ? (rp(da.daily) + ' / hr') : 'Tidak ada';
    $('metric-daily-val').style.color = da.available ? 'var(--emerald)' : 'var(--crimson)';
  }
  if ($('metric-daily-hint')) $('metric-daily-hint').textContent = da.hint;

  var actM = Math.max(1, 12 - smEff());
  if ($('metric-avg-bill')) $('metric-avg-bill').textContent = rp(Math.round(c.total / actM)) + ' / bln';
  if ($('metric-total-year')) $('metric-total-year').textContent = rp(c.total);

  var paidCnt = 0, totalCnt = 0, paidAmt = 0, upcoming = [];
  S.items.forEach(function (it) {
    (c.occs[it.id] || occ(it, +S.year)).forEach(function (t) {
      var ds = isoD(t), k = it.id + '|' + ds;
      if (S.skip[k]) return;
      totalCnt++;
      var pr = priceAt(it, t);
      if (S.paid[k]) { paidCnt++; paidAmt += pr; }
      else {
        upcoming.push({ item: it, ds: ds, price: pr, key: k, daysDiff: daysBetweenISO(ds, today), risk: negDate && negDate.date === ds });
      }
    });
  });
  if ($('rincian-bills-ratio')) $('rincian-bills-ratio').textContent = paidCnt + ' / ' + totalCnt + ' tagihan';
  if ($('rincian-paid-sum')) $('rincian-paid-sum').textContent = rp(paidAmt);

  upcoming.sort(function (a, b) { return a.ds < b.ds ? -1 : a.ds > b.ds ? 1 : 0; });
  var upBox = $('upcoming-bills-list');
  if (upBox) {
    upBox.innerHTML = upcoming.length ? upcoming.slice(0, 5).map(function (u) {
      var uDueSt = (typeof window.rkBillDueStatus === 'function')
        ? window.rkBillDueStatus(u.ds, today)
        : { diff: u.daysDiff, relLabel: u.daysDiff < 0 ? 'Terlambat ' + Math.abs(u.daysDiff) + ' hari' : u.daysDiff === 0 ? 'Hari ini' : u.daysDiff === 1 ? 'Besok' : u.daysDiff + ' hari lagi' };
      var cntTxt = uDueSt.relLabel;
      return (
        '<div class="upcoming-item"><div class="upcoming-left">' + brCatLogo(u.item.cat || 'Tagihan rutin', 34) +
        '<div style="min-width:0;"><div class="upcoming-name">' + esc(u.item.name) + '</div>' +
        '<div class="upcoming-meta"><span>' + fmtD(u.ds) + '</span>' +
        (u.risk ? '<span class="badge badge-crimson">Membuat saldo minus</span>' : '<span class="badge ' + (uDueSt.diff < 0 ? 'badge-crimson' : (uDueSt.diff === 0 ? 'badge-amber' : 'badge-neutral')) + '">' + cntTxt + '</span>') +
        '</div></div></div><div class="upcoming-right"><span class="mono pv" style="font-weight:700;font-size:0.86rem;">' + rp(u.price) + '</span>' +
        '<button type="button" class="btn btn-emerald btn-sm" data-br-paid="' + esc(u.key) + '">Lunas</button></div></div>'
      );
    }).join('') : '<div style="padding:18px;text-align:center;color:var(--emerald);font-weight:600;">Semua tagihan sudah lunas</div>';
  }

  var flowTb = $('monthly-flow-tbody');
  if (flowTb) {
    flowTb.innerHTML = c.rows.map(function (r) {
      var bills = [];
      S.items.forEach(function (it) {
        (c.occs[it.id] || []).forEach(function (t) {
          var dt = new Date(t);
          if (dt.getUTCMonth() === r.m) {
            var ds = isoD(t), k = it.id + '|' + ds;
            bills.push({ day: dt.getUTCDate(), name: it.name, amt: priceAt(it, t), paid: !!S.paid[k], skip: !!S.skip[k], late: !S.paid[k] && !S.skip[k] && ds < today });
          }
        });
      });
      var mPaid = bills.reduce(function (s, b) { return s + (b.paid && !b.skip ? b.amt : 0); }, 0);
      return (
        '<tr class="flow-row-clickable" data-flow-m="' + r.m + '"><td><strong>' + MON[r.m] + ' ' + S.year + '</strong> ▾</td>' +
        '<td class="mono">' + bills.length + ' item</td>' +
        '<td class="mono pv" style="text-align:right;color:var(--emerald);">' + rp(mPaid) + '</td>' +
        '<td class="mono pv" style="text-align:right;font-weight:700;">' + rp(r.sp) + '</td></tr>' +
        '<tr class="flow-drawer" id="flow-drawer-' + r.m + '" style="display:none;"><td colspan="4" style="padding:10px 14px;"><div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        (bills.length ? bills.map(function (b) {
          var bCls = b.paid ? 'badge-emerald' : b.skip ? 'badge-neutral' : b.late ? 'badge-crimson' : 'badge-amber';
          return '<span class="badge ' + bCls + '">' + b.day + ' ' + MON[r.m] + ' · ' + esc(b.name) + ' (<span class="pv">' + rp(b.amt) + '</span>)</span>';
        }).join('') : '<span class="sub">Tidak ada tagihan</span>') + '</div></td></tr>'
      );
    }).join('');
  }

  var txGroupsEl = $('recent-tx-groups');
  if (txGroupsEl) {
    var rows = P ? kasRows(P).slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }) : [];
    if (BR_STATE.txFilter !== 'all') rows = rows.filter(function (x) { return x.t === BR_STATE.txFilter; });
    var grpMap = {}, grpOrder = [];
    rows.slice(0, 12).forEach(function (x) {
      if (!grpMap[x.d]) { grpMap[x.d] = []; grpOrder.push(x.d); }
      grpMap[x.d].push(x);
    });
    txGroupsEl.innerHTML = grpOrder.length ? grpOrder.slice(0, 4).map(function (d) {
      var list = grpMap[d], net = list.reduce(function (a, x) { return a + (x.t === '+' ? x.amt : -x.amt); }, 0);
      return '<div class="tx-day-group"><div class="tx-day-head"><span>' + brFmtDateLabel(d) + '</span><span class="mono pv" style="color:' + (net >= 0 ? 'var(--emerald)' : 'var(--crimson)') + ';">' + (net >= 0 ? '+' : '-') + rp(Math.abs(net)) + '</span></div>' +
        list.map(function (x) {
          return '<div class="tx-item"><div style="display:flex;align-items:center;gap:10px;">' + brCatLogo(brDebtLogoKey(x), 28) +
            '<div><div style="font-weight:600;font-size:0.84rem;">' + esc(x.note || x.cat || 'Transaksi') + '</div><div style="font-size:0.72rem;color:var(--text-muted);">' + esc(x.cat || 'Lainnya') + '</div></div></div>' +
            '<span class="mono pv" style="font-weight:700;color:' + (x.t === '+' ? 'var(--emerald)' : 'var(--text-primary)') + ';">' + (x.t === '+' ? '+' : '-') + rp(x.amt) + '</span></div>';
        }).join('') + '</div>';
    }).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);">Belum ada transaksi kas.</div>';
  }

  renderRincianCharts();
}

/* ==========================================================================
   TAB 2: TRANSAKSI / CATATAN KAS (REAL kasLinked() + autoMatchTx() + DEBT)
   ========================================================================== */
function brRenderCatPills(containerId, list, curCat, attr) {
  var el = $(containerId);
  if (!el) return;
  var justCat = BR_STATE._justCatId === containerId ? BR_STATE._justCatVal : null;
  if (BR_STATE._justCatId === containerId) { BR_STATE._justCatId = null; BR_STATE._justCatVal = null; }
  el.innerHTML = list.map(function (cat) {
    var isSel = curCat === cat;
    var justCls = isSel && justCat === cat ? ' just-selected' : '';
    return '<button type="button" class="cat-pill-opt' + (isSel ? ' selected' : '') + justCls + '" ' + attr + '="' + esc(cat) + '">' +
      brCatLogo(cat, 22) + '<span>' + esc(cat) + '</span>' +
      '<svg class="cat-check-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
      '</button>';
  }).join('');
}

function brActiveYear() {
  return (typeof S !== 'undefined' && S && S.year) ? +S.year : +todayISO().slice(0, 4);
}
function brDefaultDateInActiveYear() {
  var ay = brActiveYear(), td = todayISO();
  if (td.slice(0, 4) === String(ay)) return td;
  var sm = (typeof smEff === 'function') ? Math.max(0, Math.min(11, +smEff() || 0)) : 0;
  return ay + '-' + pad2(sm + 1) + '-01';
}

function brDrawKasCal() {
  var pop = $('kas-cal-popover');
  if (!pop) return;
  var today = todayISO(), yest = addDaysISO(today, -1), y = brActiveYear();
  var defD = brDefaultDateInActiveYear();
  if (BR_STATE.kasCalYear !== y) {
    BR_STATE.kasCalYear = y;
    var baseD = (BR_STATE.kasDate && BR_STATE.kasDate.slice(0, 4) === String(y)) ? BR_STATE.kasDate : defD;
    BR_STATE.kasCalMonth = +baseD.slice(5, 7) - 1;
  }
  var m = Math.max(0, Math.min(11, BR_STATE.kasCalMonth != null ? +BR_STATE.kasCalMonth : (+defD.slice(5, 7) - 1)));
  BR_STATE.kasCalMonth = m;
  var cur = (BR_STATE.kasDate && BR_STATE.kasDate.slice(0, 4) === String(y)) ? BR_STATE.kasDate : defD;
  var firstDay = new Date(Date.UTC(y, m, 1)).getUTCDay(), dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), cells = '';
  for (var i = 0; i < firstDay; i++) cells += '<span></span>';
  for (var d = 1; d <= dim; d++) {
    var ds = y + '-' + pad2(m + 1) + '-' + pad2(d);
    cells += '<button type="button" class="cal-day' + (ds === cur ? ' selected' : '') + (ds === today ? ' today' : '') + '" data-kcal-d="' + ds + '">' + d + '</button>';
  }
  var prevDis = m <= 0 ? ' disabled aria-disabled="true"' : '';
  var nextDis = m >= 11 ? ' disabled aria-disabled="true"' : '';
  var awalBulan = y + '-' + pad2(m + 1) + '-01';
  var presetsHtml =
    (today.slice(0, 4) === String(y) ? '<button type="button" class="cal-preset-pill" data-kcal-d="' + today + '">Hari Ini</button>' : '') +
    (yest.slice(0, 4) === String(y) ? '<button type="button" class="cal-preset-pill" data-kcal-d="' + yest + '">Kemarin</button>' : '') +
    '<button type="button" class="cal-preset-pill" data-kcal-d="' + awalBulan + '">Awal Bulan</button>';
  pop.innerHTML =
    '<div class="cal-head"><button type="button" class="btn btn-secondary btn-sm" data-kcal-mv="-1"' + prevDis + '>‹</button><strong style="font-size:0.84rem;">' + FULL_MON[m] + ' ' + y + '</strong><button type="button" class="btn btn-secondary btn-sm" data-kcal-mv="1"' + nextDis + '>›</button></div>' +
    '<div class="cal-grid"><span class="cal-dow">Min</span><span class="cal-dow">Sen</span><span class="cal-dow">Sel</span><span class="cal-dow">Rab</span><span class="cal-dow">Kam</span><span class="cal-dow">Jum</span><span class="cal-dow">Sab</span>' + cells + '</div>' +
    '<div class="cal-presets">' + presetsHtml + '</div>';
}

function brPaintKasRangePreview(pop) {
  if (!pop) return;
  var draft = BR_STATE.kasRangeDraftStart || '';
  var hover = BR_STATE.kasRangeHoverDate || '';
  var sStart = draft || BR_STATE.kasDateFrom || '';
  var sEnd = draft ? (hover || draft) : (BR_STATE.kasDateTo || '');
  var lo = sStart && sEnd ? (sStart <= sEnd ? sStart : sEnd) : '';
  var hi = sStart && sEnd ? (sStart <= sEnd ? sEnd : sStart) : '';
  var isPreview = !!(draft && hover && hover !== draft);
  pop.querySelectorAll('.rdp-day_button[data-krng-d]').forEach(function (btn) {
    var ds = btn.dataset.krngD;
    var isStart = !!(lo && ds === lo);
    var isEnd = !!(hi && ds === hi);
    var isSingle = isStart && isEnd;
    var isMid = !!(lo && hi && ds > lo && ds < hi);
    btn.classList.toggle('rdp-range_start', isStart);
    btn.classList.toggle('rdp-range_end', isEnd);
    btn.classList.toggle('rdp-range_single', isSingle);
    btn.classList.toggle('rdp-range_middle', isMid);
    btn.classList.toggle('range-edge', isStart || isEnd);
    btn.classList.toggle('in-range', isMid);
    btn.classList.toggle('rdp-range_preview', isPreview && isMid);
  });
}

function brDrawKasRangeCal() {
  var pop = $('kas-range-popover');
  if (!pop) return;
  var today = todayISO(), y = brActiveYear(), defD = brDefaultDateInActiveYear();
  if (BR_STATE.kasRangeViewYear !== y) {
    BR_STATE.kasRangeViewYear = y;
    var rBase = (BR_STATE.kasDateFrom && BR_STATE.kasDateFrom.slice(0, 4) === String(y)) ? BR_STATE.kasDateFrom : defD;
    BR_STATE.kasRangeViewMonth = +rBase.slice(5, 7) - 1;
  }
  var m = Math.max(0, Math.min(11, BR_STATE.kasRangeViewMonth != null ? +BR_STATE.kasRangeViewMonth : (+defD.slice(5, 7) - 1)));
  BR_STATE.kasRangeViewMonth = m;
  var firstDay = new Date(Date.UTC(y, m, 1)).getUTCDay(), dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  var prevDim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  var draft = BR_STATE.kasRangeDraftStart || '';
  var hover = BR_STATE.kasRangeHoverDate || '';
  var sStart = draft || BR_STATE.kasDateFrom || '';
  var sEnd = draft ? (hover || draft) : (BR_STATE.kasDateTo || '');
  var lo = sStart && sEnd ? (sStart <= sEnd ? sStart : sEnd) : '';
  var hi = sStart && sEnd ? (sStart <= sEnd ? sEnd : sStart) : '';
  var isPreview = !!(draft && hover && hover !== draft);
  var cells = '';
  for (var i = 0; i < firstDay; i++) {
    var outPrev = prevDim - firstDay + 1 + i;
    cells += '<span class="rdp-day rdp-outside" role="gridcell" aria-disabled="true">' + outPrev + '</span>';
  }
  for (var d = 1; d <= dim; d++) {
    var ds = y + '-' + pad2(m + 1) + '-' + pad2(d);
    var isStart = !!(lo && ds === lo);
    var isEnd = !!(hi && ds === hi);
    var isSingle = isStart && isEnd;
    var isMid = !!(lo && hi && ds > lo && ds < hi);
    var cls = 'cal-day rdp-day_button' +
      (ds === today ? ' today rdp-today' : '') +
      (isStart ? ' rdp-range_start' : '') +
      (isEnd ? ' rdp-range_end' : '') +
      (isSingle ? ' rdp-range_single' : '') +
      (isStart || isEnd ? ' range-edge' : '') +
      (isMid ? ' rdp-range_middle in-range' : '') +
      (isPreview && isMid ? ' rdp-range_preview' : '');
    cells += '<button type="button" class="' + cls + '" data-krng-d="' + ds + '">' + d + '</button>';
  }
  var totalSoFar = firstDay + dim;
  var trail = totalSoFar % 7 === 0 ? 0 : (7 - (totalSoFar % 7));
  for (var nx = 1; nx <= trail; nx++) {
    cells += '<span class="rdp-day rdp-outside" role="gridcell" aria-disabled="true">' + nx + '</span>';
  }
  var prevDis = m <= 0 ? ' disabled aria-disabled="true"' : '';
  var nextDis = m >= 11 ? ' disabled aria-disabled="true"' : '';
  var monthOpts = FULL_MON.map(function (mn, idx) {
    return '<option value="' + idx + '"' + (idx === m ? ' selected' : '') + '>' + mn + '</option>';
  }).join('');
  var footSummary = draft
    ? ('Mulai <strong>' + brFmtShortIndo(draft) + '</strong>')
    : (BR_STATE.kasDateFrom && BR_STATE.kasDateTo
        ? (BR_STATE.kasDateFrom === BR_STATE.kasDateTo
            ? (brFmtShortIndo(BR_STATE.kasDateFrom) + ' ' + y)
            : (brFmtShortIndo(BR_STATE.kasDateFrom) + ' – ' + brFmtShortIndo(BR_STATE.kasDateTo) + ' ' + y))
        : 'Semua tanggal');
  pop.innerHTML =
    '<div class="rdp-root">' +
      '<div class="rdp-month">' +
        '<div class="rdp-month_caption">' +
          '<div class="rdp-caption_label">' +
            '<span class="rdp-dropdown_root">' +
              '<select class="rdp-months_dropdown" data-krng-mon-sel="1" aria-label="Pilih bulan">' + monthOpts + '</select>' +
              '<svg class="rdp-chevron-sm" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>' +
            '</span>' +
            '<span class="rdp-year-lbl">' + y + '</span>' +
          '</div>' +
          '<nav class="rdp-nav" aria-label="Navigasi bulan">' +
            '<button type="button" class="rdp-nav-btn rdp-button_previous" data-krng-mv="-1" aria-label="Bulan sebelumnya"' + prevDis + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>' +
            '<button type="button" class="rdp-nav-btn rdp-button_next" data-krng-mv="1" aria-label="Bulan berikutnya"' + nextDis + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>' +
          '</nav>' +
        '</div>' +
        '<div class="rdp-month_grid" role="grid">' +
          '<div class="rdp-weekdays" role="row"><span class="rdp-weekday">Min</span><span class="rdp-weekday">Sen</span><span class="rdp-weekday">Sel</span><span class="rdp-weekday">Rab</span><span class="rdp-weekday">Kam</span><span class="rdp-weekday">Jum</span><span class="rdp-weekday">Sab</span></div>' +
          '<div class="rdp-days">' + cells + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="rdp-footer">' +
        '<span class="rdp-foot-sum">' + footSummary + '</span>' +
        '<div class="rdp-foot-acts">' +
          '<button type="button" class="rdp-reset-btn" data-krng-reset="1">Reset</button>' +
          '<button type="button" class="btn btn-primary btn-sm rdp-apply-btn" data-krng-done="1">Terapkan</button>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function renderKas() {
  var P = kasLinked();
  if (!P) return;
  var KB = kasBal(P), ayStr = String(brActiveYear());
  if (!BR_STATE.kasDate || BR_STATE.kasDate.slice(0, 4) !== ayStr) BR_STATE.kasDate = brDefaultDateInActiveYear();
  if ($('kas-saldo-val')) $('kas-saldo-val').textContent = rp(KB.bal);
  if ($('kas-in-val')) $('kas-in-val').textContent = '+' + rp(KB.A.i);
  if ($('kas-out-val')) $('kas-out-val').textContent = '-' + rp(KB.A.o);
  if ($('kas-date-display')) $('kas-date-display').textContent = fmtD(BR_STATE.kasDate);

  var isDebtMode = BR_STATE.kasType === 'debt';
  if ($('kas-cat-field')) $('kas-cat-field').hidden = isDebtMode;
  if ($('kas-note-wrap')) $('kas-note-wrap').hidden = isDebtMode;
  if ($('kas-debt-top')) $('kas-debt-top').hidden = !isDebtMode;

  var cats = BR_STATE.kasType === '+' ? KAS_IN : KAS_OUT;
  if (cats.indexOf(BR_STATE.kasCat) < 0) BR_STATE.kasCat = cats[0];
  brRenderCatPills('kas-cat-pills', cats, BR_STATE.kasCat, 'data-kcat-opt');

  var dMap = typeof debtStatusMap === 'function' ? debtStatusMap(P) : {},
    debts = Object.keys(dMap).map(function (k) { return dMap[k]; }).filter(function (x) { return x.sisaU > 0 || x.sisaP > 0; }),
    debtSel = $('kas-debt-kind'),
    curDebtKind = BR_STATE.kasDebtKind || 'utang',
    debtMeta = brDebtKindMeta(curDebtKind);
  if (debtSel) {
    var optsDebtH = BR_DEBT_KIND_OPTS.map(function (kv) { return '<option value="' + esc(kv[0]) + '">' + esc(kv[1]) + '</option>'; }).join('');
    if (debtSel.innerHTML !== optsDebtH) debtSel.innerHTML = optsDebtH;
    debtSel.value = curDebtKind;
    syncModernSelect(debtSel);
  }
  if ($('kas-debt-active-wrap')) {
    var showActivePick = isDebtMode && debtMeta.isPay;
    $('kas-debt-active-wrap').hidden = !showActivePick;
    var activeListEl = $('kas-debt-active-list');
    if (showActivePick && activeListEl) {
      var pickRows = debts.filter(function (x) { return debtMeta.listType === 'utang' ? x.sisaU > 0 : x.sisaP > 0; });
      var curPickName = ($('kas-debt-person') && $('kas-debt-person').value || '').trim().toLowerCase();
      var logoK = debtMeta.listType === 'utang' ? 'Utang' : 'Piutang';
      activeListEl.innerHTML = pickRows.length
        ? pickRows.map(function (x) {
            var sisa = debtMeta.listType === 'utang' ? x.sisaU : x.sisaP;
            var isSel = curPickName && curPickName === x.name.trim().toLowerCase();
            return '<button type="button" class="cat-pill-opt' + (isSel ? ' selected' : '') + '" data-kdebt-pick="' + esc(x.name) + '" data-kdebt-amt="' + sisa + '">' +
              brCatLogo(logoK, 22) +
              '<span style="min-width:0;display:flex;flex-direction:column;line-height:1.2;"><span>' + esc(x.name) + '</span><span class="mono pv" style="font-size:0.68rem;color:var(--text-muted);">Sisa ' + rp(sisa) + '</span></span>' +
              '<svg class="cat-check-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
              '</button>';
          }).join('')
        : '<div style="grid-column:1/-1;font-size:0.78rem;color:var(--text-muted);padding:8px 10px;border:1px dashed var(--border-subtle);border-radius:var(--radius-sm);">Belum ada daftar ' + esc(debtMeta.listType) + ' aktif. Isi nama orang di bawah.</div>';
    }
  }

  var debtListEl = $('debt-list');
  if (debtListEl) {
    debtListEl.innerHTML = debts.length ? debts.map(function (x) {
      var rows = '';
      if (x.sisaU > 0) {
        var subU = x.bayarU > 0 ? 'Sisa dari ' + rp(x.utang) + ' (tercicil ' + rp(x.bayarU) + ')' : 'Sisa tagihan personal';
        rows += '<div class="upcoming-item" style="flex-direction:column;align-items:stretch;gap:8px;"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;"><div style="display:flex;align-items:center;gap:10px;min-width:0;">' + brCatLogo('Utang', 30) + '<div style="min-width:0;"><div class="upcoming-name">' + esc(x.name) + ' · <span class="badge badge-crimson">Saya berutang</span></div><div class="upcoming-meta">' + subU + '</div></div></div><strong class="mono pv" style="flex-shrink:0;">' + rp(x.sisaU) + '</strong></div><div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-debt-del="' + esc(x.name) + '" data-ddir="u" data-dsisa="' + x.sisaU + '">Hapus</button><button type="button" class="btn btn-secondary btn-sm" data-debt-add="' + esc(x.name) + '" data-dk="utang">Tambah</button><button type="button" class="btn btn-secondary btn-sm" data-debt-cicil="' + esc(x.name) + '" data-dk="bayar-utang" data-damt="' + x.sisaU + '">Cicil</button><button type="button" class="btn btn-emerald btn-sm" data-debt-pay="' + esc(x.name) + '" data-dk="bayar-utang" data-damt="' + x.sisaU + '">Lunas</button></div></div>';
      }
      if (x.sisaP > 0) {
        var subP = x.bayarP > 0 ? 'Sisa dari ' + rp(x.piutang) + ' (tercicil ' + rp(x.bayarP) + ')' : 'Piutang aktif';
        rows += '<div class="upcoming-item" style="flex-direction:column;align-items:stretch;gap:8px;"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;"><div style="display:flex;align-items:center;gap:10px;min-width:0;">' + brCatLogo('Piutang', 30) + '<div style="min-width:0;"><div class="upcoming-name">' + esc(x.name) + ' · <span class="badge badge-emerald">Orang berutang</span></div><div class="upcoming-meta">' + subP + '</div></div></div><strong class="mono pv" style="flex-shrink:0;">' + rp(x.sisaP) + '</strong></div><div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-debt-del="' + esc(x.name) + '" data-ddir="p" data-dsisa="' + x.sisaP + '">Hapus</button><button type="button" class="btn btn-secondary btn-sm" data-debt-add="' + esc(x.name) + '" data-dk="piutang">Tambah</button><button type="button" class="btn btn-secondary btn-sm" data-debt-cicil="' + esc(x.name) + '" data-dk="bayar-piutang" data-damt="' + x.sisaP + '">Cicil</button><button type="button" class="btn btn-emerald btn-sm" data-debt-pay="' + esc(x.name) + '" data-dk="bayar-piutang" data-damt="' + x.sisaP + '">Lunas</button></div></div>';
      }
      return rows;
    }).join('') : '<div style="padding:16px;text-align:center;color:var(--text-muted);">Tidak ada utang/piutang aktif.</div>';
  }

  var fCatEl = $('kas-filter-cat'), allTx = protoKasHistory(P);
  if (fCatEl) {
    var catSet = {};
    KAS_OUT.concat(KAS_IN).concat(allTx.map(function (t) { return t.cat || 'Lainnya'; })).forEach(function (c) { catSet[c] = 1; });
    var curF = fCatEl.value || 'all', optsH = '<option value="all">Semua Kategori</option>' + Object.keys(catSet).map(function (c) { return '<option value="' + esc(c) + '"' + (curF === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
    if (fCatEl.innerHTML !== optsH) { fCatEl.innerHTML = optsH; fCatEl.value = curF; syncModernSelect(fCatEl); }
  }
  if ($('kas-range-display') && $('kas-range-days')) {
    if (BR_STATE.kasDateFrom && BR_STATE.kasDateTo) {
      $('kas-range-display').textContent = brFmtShortIndo(BR_STATE.kasDateFrom) + ' – ' + brFmtShortIndo(BR_STATE.kasDateTo) + ' ' + BR_STATE.kasDateTo.slice(0, 4);
      var dd = Math.max(1, daysBetweenISO(BR_STATE.kasDateTo, BR_STATE.kasDateFrom) + 1);
      $('kas-range-days').textContent = dd + ' hr';
    } else {
      $('kas-range-display').textContent = 'Semua tanggal';
      $('kas-range-days').textContent = 'Semua';
    }
  }
  var q = ($('kas-search') && $('kas-search').value || '').trim().toLowerCase(),
    cf = fCatEl ? fCatEl.value : 'all',
    filtered = allTx.filter(function (t) {
      if (BR_STATE.kasHistDir !== 'all' && t.t !== BR_STATE.kasHistDir) return false;
      if (cf !== 'all' && (t.cat || 'Lainnya') !== cf) return false;
      if (BR_STATE.kasDateFrom && t.d < BR_STATE.kasDateFrom) return false;
      if (BR_STATE.kasDateTo && t.d > BR_STATE.kasDateTo) return false;
      if (q && !(t.note || '').toLowerCase().includes(q) && !(t.cat || '').toLowerCase().includes(q)) return false;
      return true;
    });
  var sumF = kasSum(filtered);
  if ($('kas-hist-summary')) {
    $('kas-hist-summary').innerHTML = 'Menampilkan <strong class="mono">' + filtered.length + '</strong> dari ' + allTx.length + ' transaksi · Masuk <strong class="mono pv" style="color:var(--emerald);">+' + rp(sumF.i) + '</strong> · Keluar <strong class="mono pv" style="color:var(--crimson);">-' + rp(sumF.o) + '</strong>';
  }
  var histEl = $('kas-history-list');
  if (histEl && !(typeof window !== 'undefined' && window.__rkP25OwnsKasHistory)) {
    histEl.innerHTML = filtered.length ? filtered.map(function (t) {
      var chip = typeof lkChip === 'function' ? lkChip(t) : '';
      var dBadge = '';
      if (t.debt && !t.debtDone && t.debtKind) {
        var dn = typeof debtNameOf === 'function' ? debtNameOf(t) : (t.debtName || t.note || '');
        var ds = dMap[dn];
        if (ds) {
          var isU = t.debtKind === 'utang' || t.debtKind === 'bayar-utang';
          var sisa = isU ? ds.sisaU : ds.sisaP;
          var isPay = t.debtKind === 'bayar-utang' || t.debtKind === 'bayar-piutang';
          dBadge = sisa > 0
            ? ' <span class="badge ' + (isU ? 'badge-crimson' : 'badge-accent') + ' mono pv">' + (isPay ? 'Cicil · ' : '') + 'Sisa ' + rp(sisa) + '</span>'
            : ' <span class="badge badge-emerald">Lunas ✓</span>';
        }
      }
      return '<div class="upcoming-item"><div style="display:flex;align-items:center;gap:10px;min-width:0;">' + brCatLogo(brDebtLogoKey(t), 30) +
        '<div style="min-width:0;"><div class="upcoming-name">' + esc(t.note || t.cat || 'Transaksi') + '</div>' +
        '<div class="upcoming-meta">' + brFmtDateLabel(t.d) + ' · <span class="badge badge-neutral">' + esc(t.cat || 'Lainnya') + '</span>' + dBadge + chip + '</div></div></div>' +
        '<div class="upcoming-right"><span class="mono pv" style="font-weight:700;color:' + (t.t === '+' ? 'var(--emerald)' : 'var(--crimson)') + ';">' + (t.t === '+' ? '+' : '-') + rp(t.amt) + '</span>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-kedit="' + esc(t.id) + '">Ubah</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-kdel="' + esc(t.id) + '">Hapus</button></div></div>';
    }).join('') : '<div style="padding:24px;text-align:center;color:var(--text-muted);">Tidak ada transaksi pada filter ini.</div>';
  }
}

/* ==========================================================================
   TAB 3: JADWAL TAGIHAN (REAL calc(), occ(), priceAt(), openPm(), openRange())
   ========================================================================== */
function renderJadwal() {
  brSanitizeItems();
  var c = calc(), today = todayISO(), items = S.items,
    paidAmt = 0, unpaidAmt = 0, paidCnt = 0, unpaidCnt = 0, totalCnt = 0,
    cntUnpaidItems = 0, cntPaidItems = 0;

  var statsById = {},
    fromSm = Date.UTC(+S.year, smEff(), 1),
    pastPaidById = {};
  items.forEach(function (it) {
    var list = c.occs[it.id] || occ(it, +S.year),
      itPaid = 0, itUnpaid = 0, itTotal = 0, itCnt = 0,
      pastPaid = occ(it, +S.year).filter(function (t) {
        return t < fromSm && !!S.paid[it.id + '|' + isoD(t)];
      });
    pastPaidById[it.id] = pastPaid;
    list.forEach(function (t) {
      var ds = isoD(t), k = it.id + '|' + ds;
      if (S.skip[k]) return;
      var pr = priceAt(it, t);
      totalCnt++; itCnt++; itTotal += pr;
      if (S.paid[k]) { paidAmt += pr; paidCnt++; itPaid++; }
      else { unpaidAmt += pr; unpaidCnt++; itUnpaid++; }
    });
    var hasAnyBill = itCnt > 0 || pastPaid.length > 0;
    if (itUnpaid > 0) cntUnpaidItems++;
    if (hasAnyBill && itUnpaid === 0) cntPaidItems++;
    statsById[it.id] = { total: itTotal, paidCnt: itPaid, billCnt: itCnt, pastPaidCnt: pastPaid.length, allPaid: hasAnyBill && itUnpaid === 0, hasUnpaid: itUnpaid > 0 };
  });

  if ($('jad-paid-amt')) $('jad-paid-amt').textContent = rp(paidAmt);
  if ($('jad-paid-cnt')) $('jad-paid-cnt').textContent = paidCnt + ' dari ' + totalCnt + ' tagihan telah dilunasi';
  var grand = paidAmt + unpaidAmt;
  if ($('jad-paid-pct')) $('jad-paid-pct').textContent = (grand ? Math.round((paidAmt / grand) * 100) : 0) + '%';
  if ($('jad-unpaid-amt')) $('jad-unpaid-amt').textContent = rp(unpaidAmt);
  if ($('jad-unpaid-cnt')) $('jad-unpaid-cnt').textContent = unpaidCnt + ' tagihan belum lunas tersisa';
  if ($('jad-unpaid-badge')) $('jad-unpaid-badge').textContent = unpaidCnt + ' jatuh tempo';
  if ($('jf-cnt-all')) $('jf-cnt-all').textContent = String(items.length);
  if ($('jf-cnt-unpaid')) $('jf-cnt-unpaid').textContent = String(cntUnpaidItems);
  if ($('jf-cnt-paid')) $('jf-cnt-paid').textContent = String(cntPaidItems);

  var visible = items.filter(function (it) {
    if (BR_STATE.jadwalFilter === 'all' || BR_STATE.pinnedJadwalIds[it.id]) return true;
    var st = statsById[it.id];
    return BR_STATE.jadwalFilter === 'unpaid' ? st.hasUnpaid : st.allPaid;
  });
  var tbody = $('jadwal-tbody'), tfoot = $('jadwal-tfoot'), empty = $('jadwal-empty-msg');
  if (!tbody || !tfoot) return;
  if (!visible.length) {
    tbody.innerHTML = ''; tfoot.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  var P = kasLinked(), negDate = P && typeof kasFirstNegative === 'function' ? kasFirstNegative(P) : null,
    visM = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], visGrand = 0, doneIdx = 0;

  tbody.innerHTML = visible.map(function (it) {
    var st = statsById[it.id], list = c.occs[it.id] || [], pastPaid = pastPaidById[it.id] || [];
    visGrand += st.total;
    var byM = {}, isPastMap = {};
    pastPaid.forEach(function (t) {
      var m = new Date(t).getUTCMonth();
      isPastMap[t] = true;
      (byM[m] = byM[m] || []).push(t);
    });
    list.forEach(function (t) {
      var m = new Date(t).getUTCMonth();
      (byM[m] = byM[m] || []).push(t);
    });
    var hasAnomaly = list.some(function (t) {
      var pr = priceAt(it, t);
      return it.price > 0 && pr > it.price * 1.2;
    });
    var hasNeg = negDate && list.some(function (t) { return isoD(t) === negDate.date; });
    var badges = [];
    if (hasNeg) badges.push('<span class="badge badge-crimson">⚠ Membuat saldo minus</span>');
    if (hasAnomaly) badges.push('<span class="badge badge-amber">▲ Kenaikan harga</span>');
    if (st.allPaid) badges.push('<span class="badge badge-emerald doneTag">✓ Lunas semua</span>');

    var mc = '';
    for (var m = 0; m < 12; m++) {
      var mo = (byM[m] || []).slice().sort(function (a, b) { return a - b; });
      if (!mo.length) { mc += '<td><span class="muted-zero">0</span></td>'; continue; }
      mc += '<td><div style="display:inline-flex;flex-wrap:wrap;gap:4px;justify-content:center;">' + mo.map(function (t) {
        var ds = isoD(t), k = it.id + '|' + ds, pr = priceAt(it, t), dayNum = new Date(t).getUTCDate(),
          isPaid = !!S.paid[k], isPastPaid = !!isPastMap[t], isSkip = !!S.skip[k], changed = pr !== it.price, spike = it.price > 0 && pr > it.price * 1.2,
          lateDays = !isPaid && !isSkip && ds < today ? daysBetweenISO(today, ds) : 0,
          ttl = fmtD(ds) + ' · ' + rp(pr) + (isPaid ? ' (Lunas)' : isSkip ? ' (Dilewati)' : lateDays > 0 ? ' · terlewat ' + lateDays + ' hari' : '');
        if (!isSkip && !isPastPaid) visM[m] += pr;
        var cls = ['dt-chip'];
        if (isSkip) cls.push('skipped');
        else if (isPaid) { cls.push('paid'); if (isPastPaid) cls.push('past-paid'); if (st.allPaid) cls.push('done-row'); }
        else if (lateDays > 0) { cls.push('late'); if (lateDays > 45) cls.push('old'); }
        else if (spike) cls.push('spike');
        else if (changed) cls.push('changed');
        return '<button type="button" class="' + cls.join(' ') + '" title="' + esc(ttl) + '" data-chip-it="' + esc(it.id) + '" data-chip-iso="' + ds + '" data-chip-pr="' + pr + '"><span>' + (isPaid ? '✓ ' : '') + dayNum + (spike ? ' ↑' : '') + '</span>' + ((changed || spike) ? '<span class="dt-chip-amt pv">' + brFmtShort(pr) + '</span>' : '') + '</button>';
      }).join('') + '</div></td>';
    }
    var subText = every(effectiveCycle(it)) + (it.cat ? ' · ' + it.cat : '') + (it.ch && it.ch.length ? ' · ' + it.ch.length + ' perubahan' : '');
    var rowStyle = st.allPaid ? ' style="--i:' + (doneIdx++) + ';"' : '';
    var doneIcon = st.allPaid ? '<span class="st ok" aria-label="Lunas semua">✓</span> ' : '';
    var flashCls = window._rkPaidFlashItem && String(window._rkPaidFlashItem) === String(it.id) ? ' is-paid-flash' : '';
    var lunasSub = st.billCnt ? (st.paidCnt + '/' + st.billCnt + ' lunas') : (st.pastPaidCnt ? (st.pastPaidCnt + ' lunas lalu') : '0/0 lunas');
    return '<tr class="' + (st.allPaid ? 'done' : '') + flashCls + '" data-r="' + esc(it.id) + '"' + rowStyle + '><td>' +
      '<div class="item-cell-head">' + (typeof window.rkBrandIconHtml === 'function' ? window.rkBrandIconHtml(it, 26) : brCatLogo(it.cat || 'Tagihan rutin', 26)) + '<div><div class="item-cell-name">' + doneIcon + esc(typeof window.rkCleanBrandDisplayName === 'function' ? window.rkCleanBrandDisplayName(it) : it.name) + '</div>' +
      (badges.length ? '<div class="item-tags">' + badges.join('') + '</div>' : '') +
      '<div class="item-sub">' + esc(subText) + '</div></div></div></td>' +
      mc +
      '<td><div class="price-main pv">' + rp(st.total) + '</div><div class="price-sub mono">' + lunasSub + '</div></td></tr>';
  }).join('');

  var fLbl = BR_STATE.jadwalFilter === 'unpaid' ? ' (filter: Belum lunas)' : BR_STATE.jadwalFilter === 'paid' ? ' (filter: Lunas)' : '';
  tfoot.innerHTML = '<tr><td>Total per bulan<span style="font-weight:500;font-size:0.72rem;color:var(--text-muted);">' + fLbl + '</span></td>' +
    visM.map(function (v) { return '<td class="pv">' + (v ? brFmtShort(v) : '0') + '</td>'; }).join('') +
    '<td class="pv" style="text-align:right;padding-right:14px;">' + rp(visGrand) + '</td></tr>';
}

/* ==========================================================================
   TAB 4: KELOLA ITEM (REAL parseQuickItem() + S.items + carryFromYear())
   ========================================================================== */
var BR_ITEM_CATS = ['Tagihan rutin', 'Investasi', 'Kesehatan', 'Hiburan', 'Makanan', 'Transport', 'Lainnya'];

var BR_CUSTOM_CYCLE_UNITS = [
  { val: 'hari', label: 'Hari' },
  { val: 'minggu', label: 'Minggu' },
  { val: 'bulan', label: 'Bulan' },
  { val: 'tahun', label: 'Tahun' }
];
var BR_CYCLE_PRESETS = {
  'tiap bulan': { n: 1, unit: 'bulan' },
  'bulan': { n: 1, unit: 'bulan' },
  'tiap 28 hari': { n: 28, unit: 'hari' },
  '28hari': { n: 28, unit: 'hari' },
  'sekali saja': { n: 1, unit: 'sekali' },
  'sekali': { n: 1, unit: 'sekali' },
  'tiap tahun': { n: 1, unit: 'tahun' },
  'tahun': { n: 1, unit: 'tahun' },
  'minggu': { n: 1, unit: 'minggu' },
  'hari': { n: 1, unit: 'hari' }
};

function brIsCustomUnit(u) {
  return BR_CUSTOM_CYCLE_UNITS.some(function (x) { return x.val === u; });
}

function brParseCustomCycle(nRaw, unitRaw) {
  var s = String(nRaw == null ? '' : nRaw).trim();
  if (!s) return { error: 'Isi angka interval siklus (1–1000).', field: 'n' };
  if (!/^\d+$/.test(s)) return { error: 'Angka interval harus bilangan bulat 1–1000.', field: 'n' };
  var n = parseInt(s, 10);
  if (n < 1 || n > 1000) return { error: 'Angka interval harus antara 1 sampai 1000.', field: 'n' };
  var u = String(unitRaw || '').trim().toLowerCase();
  if (!brIsCustomUnit(u)) return { error: 'Pilih satuan siklus yang valid.', field: 'unit' };
  return { n: n, unit: u, error: '' };
}

function brResolveCycleInput(val, customN, customUnit) {
  if (val === 'custom') return brParseCustomCycle(customN, customUnit);
  var hit = BR_CYCLE_PRESETS[val] || { n: 1, unit: 'bulan' };
  return { n: hit.n, unit: hit.unit, error: '' };
}

function brCycleToCore(val, customN, customUnit) {
  var r = brResolveCycleInput(val, customN, customUnit);
  return r.error ? { n: 1, unit: 'bulan' } : { n: r.n, unit: r.unit };
}

function brCoreToCycle(it) {
  if (!it) return 'tiap bulan';
  var u = it.unit || 'bulan', n = parseInt(it.n, 10) || 1;
  if (u === 'sekali') return 'sekali saja';
  if (u === 'bulan' && n === 1) return 'tiap bulan';
  if (u === 'hari' && n === 28) return 'tiap 28 hari';
  if (u === 'tahun' && n === 1) return 'tiap tahun';
  return 'custom';
}

function brCoreToMobItemCycle(it) {
  if (!it) return 'bulan';
  var u = it.unit || 'bulan', n = parseInt(it.n, 10) || 1;
  if (u === 'sekali') return 'sekali';
  if (u === 'hari' && n === 28) return '28hari';
  if (n === 1 && brIsCustomUnit(u)) return u;
  return 'custom';
}

function brCustomCycleDefaults(it, presetMatched) {
  var hasU = it && brIsCustomUnit(it.unit);
  if (it && !presetMatched && hasU) {
    return { n: Math.min(1000, Math.max(1, parseInt(it.n, 10) || 1)), unit: it.unit };
  }
  return { n: 2, unit: hasU ? it.unit : 'bulan' };
}

function brCustomUnitOptionsHtml(selectedUnit) {
  var sel = brIsCustomUnit(selectedUnit) ? selectedUnit : 'bulan';
  return BR_CUSTOM_CYCLE_UNITS.map(function (u) {
    return '<option value="' + u.val + '"' + (u.val === sel ? ' selected' : '') + '>' + u.label + '</option>';
  }).join('');
}

function brCycleErrTarget(field, nEl, uEl) {
  if (field === 'unit' && uEl) return (uEl._mselect && uEl._mselect.querySelector('.mselect-trigger')) || uEl;
  return nEl;
}

function brSyncCustomCycleVisibility(cfg) {
  var isCust = !!(cfg.sel && cfg.sel.value === 'custom');
  if (cfg.row) cfg.row.hidden = !isCust;
  if (cfg.nEl) {
    cfg.nEl.classList.remove('rk-input-error', 'rk-error-shake');
    if (isCust && !cfg.nEl.value) cfg.nEl.value = '2';
  }
  if (cfg.syncMs && cfg.uEl) syncModernSelect(cfg.uEl);
  if (cfg.errEl) cfg.errEl.textContent = '';
}

function brResolveCycleEl(selId, nId, uId, fallbackPreset) {
  var selEl = $(selId), nEl = $(nId), uEl = $(uId);
  var res = brResolveCycleInput(
    selEl ? selEl.value : (fallbackPreset || 'tiap bulan'),
    nEl ? nEl.value : '',
    uEl ? uEl.value : 'bulan'
  );
  res.nEl = nEl;
  res.uEl = uEl;
  return res;
}

function renderList() {
  brSanitizeItems();
  var items = S.items || [];
  if ($('item-count-lbl')) $('item-count-lbl').textContent = String(items.length);
  brRenderCatPills('item-cat-pills', BR_ITEM_CATS, BR_STATE.itemCat, 'data-icat-opt');
  var listEl = $('manage-items-list');
  if (!listEl) return;
  listEl.innerHTML = items.length ? items.map(function (it) {
    var cat = it.cat || 'Tagihan rutin';
    return '<div class="upcoming-item"><div style="display:flex;align-items:center;gap:10px;min-width:0;">' + (typeof window.rkBrandIconHtml === 'function' ? window.rkBrandIconHtml(it, 30) : brCatLogo(cat, 30)) +
      '<div style="min-width:0;"><div class="upcoming-name">' + esc(typeof window.rkCleanBrandDisplayName === 'function' ? window.rkCleanBrandDisplayName(it) : it.name) + '</div><div class="upcoming-meta">' + esc(every(effectiveCycle(it))) + ' · Mulai ' + fmtD(it.start) + ' · <span class="badge badge-neutral">' + esc(cat) + '</span></div></div></div>' +
      '<div class="upcoming-right"><strong class="mono pv">' + rp(it.price) + '</strong>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-it-edit="' + esc(it.id) + '">Ubah</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-it-del="' + esc(it.id) + '">Hapus</button></div></div>';
  }).join('') : '<div style="padding:20px;text-align:center;color:var(--text-muted);">Belum ada item. Tambahkan melalui Tambah Cepat atau formulir di samping.</div>';
}

function brQuickBuildItem(r) {
  var qExtB = (window.rkBrandEngine && typeof window.rkBrandEngine.extractDomainAndCleanName === 'function') ? window.rkBrandEngine.extractDomainAndCleanName(r.name) : { domain: '', cleanName: r.name };
  var qCleanB = String(qExtB.cleanName || r.name || '').trim().slice(0, 40);
  if (qExtB.domain && window.rkBrandEngine && typeof window.rkBrandEngine.saveCache === 'function') window.rkBrandEngine.saveCache(qCleanB, qExtB.domain);
  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    name: qCleanB,
    price: r.price,
    n: r.n || 1,
    unit: r.unit || 'bulan',
    start: r.start,
    end: '',
    cnt: 0,
    cat: (function () { var c0 = BR_STATE.itemCat || 'Tagihan rutin'; if (typeof window.rkResolveItemBrand === 'function' && typeof window.rkMapBrandCatToAllowed === 'function' && typeof BR_ITEM_CATS !== 'undefined') { var qb = window.rkResolveItemBrand({ name: r.name, cat: c0, brandMode: 'auto', brandOnlineDomain: qExtB.domain || '' }, { ignoreOverride: true }); if (qb && qb.cat) { var qm = window.rkMapBrandCatToAllowed(qb.cat, BR_ITEM_CATS); if (qm) return qm; } } return c0; })(),
    brandMode: 'auto',
    brandOnlineDomain: qExtB.domain || '',
    ch: [],
  };
}

function brUpdateQuickParsePreview() {
  var inp = $('qp-input'), box = $('qp-preview-tokens'), errEl = $('qp-err');
  if (!inp || !box) return;
  if (errEl) errEl.textContent = '';
  var txt = (inp.value || '').trim();
  if (!txt) { box.innerHTML = ''; return; }
  var r = parseQuickItem(txt, S.year);
  if (!r || r.error) {
    box.innerHTML = '<span class="badge badge-amber">' + esc((r && r.error) || 'Format belum dikenali') + '</span>';
    return;
  }
  box.innerHTML =
    '<span class="badge badge-accent">Nama: ' + esc(r.name) + '</span>' +
    '<span class="badge badge-emerald mono">Biaya: ' + rp(r.price) + '</span>' +
    '<span class="badge badge-neutral">Siklus: ' + esc(every({ n: r.n || 1, unit: r.unit || 'bulan' })) + '</span>' +
    '<span class="badge badge-neutral mono">Mulai: ' + fmtD(r.start) + '</span>';
}

function brDefaultItemDate() {
  var m = smEff(), dim = new Date(Date.UTC(+S.year, m + 1, 0)).getUTCDate();
  return +S.year + '-' + pad2(m + 1) + '-' + pad2(Math.min(dim, 20));
}

function brSyncItemDateUI(ds) {
  var val = ISO_RE.test(ds) ? ds : brDefaultItemDate();
  BR_STATE.inlineDates.itemDate = val;
  if ($('item-date')) $('item-date').value = val;
  if ($('item-date-lbl')) $('item-date-lbl').textContent = brFmtShortIndo(val) + ' ' + val.slice(0, 4);
}

function brSyncItemCycleCustomRow() {
  brSyncCustomCycleVisibility({
    sel: $('item-cycle'),
    row: $('item-cycle-custom-row'),
    nEl: $('item-cycle-custom-n'),
    uEl: $('item-cycle-custom-unit'),
    errEl: $('item-form-err'),
    syncMs: true
  });
}

function brSetItemEditLock(locked) {
  var on = !!locked;
  if ($('item-price')) $('item-price').disabled = on;
  if ($('item-cycle')) {
    $('item-cycle').disabled = on;
    syncModernSelect('item-cycle');
  }
  if ($('item-cycle-custom-n')) $('item-cycle-custom-n').disabled = on;
  if ($('item-cycle-custom-unit')) {
    $('item-cycle-custom-unit').disabled = on;
    syncModernSelect('item-cycle-custom-unit');
  }
  if ($('item-date-trigger')) $('item-date-trigger').disabled = on;
  if (on && $('item-date-cal')) $('item-date-cal').classList.remove('open');
  if ($('item-edit-lock-note')) $('item-edit-lock-note').hidden = !on;
}

function resetForm() {
  BR_STATE.itemEditId = null;
  brSetItemEditLock(false);
  if ($('item-form-title')) $('item-form-title').textContent = 'Form Tambah Item Berulang';
  if ($('item-save-btn')) $('item-save-btn').textContent = 'Simpan Item Baru';
  if ($('item-cancel-btn')) $('item-cancel-btn').hidden = true;
  if ($('item-name')) $('item-name').value = '';
  if ($('item-price')) $('item-price').value = '';
  if ($('item-cycle')) { $('item-cycle').value = 'tiap bulan'; syncModernSelect('item-cycle'); }
  if ($('item-cycle-custom-n')) {
    $('item-cycle-custom-n').value = '2';
    $('item-cycle-custom-n').classList.remove('rk-input-error', 'rk-error-shake');
  }
  if ($('item-cycle-custom-unit')) {
    $('item-cycle-custom-unit').value = 'bulan';
    syncModernSelect('item-cycle-custom-unit');
  }
  brSyncItemCycleCustomRow();
  brSyncItemDateUI(brDefaultItemDate());
  if ($('item-form-err')) $('item-form-err').textContent = '';
}

/* ==========================================================================
   TAB 5: SIMULASI (REAL SIM, simCalc(), simApply())
   ========================================================================== */
function brSyncSimFormMode() {
  var modeEl = $('sim-new-mode');
  if (!modeEl) return;
  var m = modeEl.value || 'cashflow';
  var isCf = m === 'cashflow';
  var isItem = m === 'stop' || m === 'price' || m === 'shift';
  var isShift = m === 'shift';
  var isSaldo = m === 'saldo';
  if ($('sim-title-wrap')) $('sim-title-wrap').hidden = !isCf;
  if ($('sim-dir-wrap')) $('sim-dir-wrap').hidden = !isCf;
  if ($('sim-item-wrap')) $('sim-item-wrap').hidden = !isItem;
  if ($('sim-amt-wrap')) $('sim-amt-wrap').hidden = (m === 'stop' || isShift);
  if ($('sim-new-amt-lbl')) {
    $('sim-new-amt-lbl').textContent = isSaldo ? 'Saldo Awal Baru (Rp)' : m === 'price' ? 'Harga Baru (Rp)' : 'Nominal (Rp)';
  }
  if ($('sim-freq-wrap')) $('sim-freq-wrap').hidden = (isShift || isSaldo);
  if ($('sim-rep-wrap')) $('sim-rep-wrap').hidden = !isCf;
  var repVal = $('sim-new-rep') ? $('sim-new-rep').value : 'bulan';
  if ($('sim-cnt-wrap')) $('sim-cnt-wrap').hidden = !(isCf && repVal === 'n');
  if ($('sim-shift-wrap')) $('sim-shift-wrap').hidden = !isShift;

  var y = brActiveYear(), sm = smEff();
  var itSel = $('sim-new-item');
  if (itSel && typeof simOpenItems === 'function') {
    var prevIt = itSel.value;
    var openIts = simOpenItems();
    itSel.innerHTML = openIts.length
      ? openIts.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(it.name) + '</option>'; }).join('')
      : '<option value="">(tidak ada tagihan tersisa)</option>';
    if (prevIt && openIts.some(function (it) { return String(it.id) === String(prevIt); })) itSel.value = prevIt;
    else itSel.value = openIts.length ? String(openIts[0].id) : '';
  }

  var monSel = $('sim-new-month');
  if (monSel) {
    var prevM = monSel.value;
    var openItemId = isItem && itSel ? itSel.value : '';
    var months = [];
    if (isItem && openItemId && typeof simOpenMonths === 'function') {
      months = simOpenMonths(openItemId);
    } else {
      for (var mi = sm; mi < 12; mi++) months.push(mi);
    }
    monSel.innerHTML = months.length
      ? months.map(function (mm) { return '<option value="' + mm + '">' + MON[mm] + ' ' + y + '</option>'; }).join('')
      : '<option value="">(tidak ada bulan tersisa)</option>';
    if (prevM !== '' && months.indexOf(+prevM) >= 0) monSel.value = prevM;
    else monSel.value = months.length ? String(months[0]) : '';
  }

  if (isShift && itSel) {
    var fSel = $('sim-new-shift-from');
    var tIn = $('sim-new-shift-to');
    var openDates = typeof simOpen === 'function' ? simOpen(item(itSel.value)) : [];
    if (fSel) {
      var prevF = fSel.value;
      fSel.innerHTML = openDates.length
        ? openDates.map(function (ds) { return '<option value="' + ds + '">' + fmtD(ds) + '</option>'; }).join('')
        : '<option value="">(tidak ada jadwal tersisa)</option>';
      if (prevF && openDates.indexOf(prevF) >= 0) fSel.value = prevF;
      else fSel.value = openDates.length ? openDates[0] : '';
    }
    if (tIn) {
      tIn.min = y + '-01-01';
      tIn.max = y + '-12-31';
      if (!tIn.value || tIn.value.slice(0, 4) !== String(y)) {
        tIn.value = (fSel && fSel.value) || brDefaultDateInActiveYear();
      }
    }
  }

  if (typeof syncModernSelect === 'function') {
    ['sim-new-mode', 'sim-new-dir', 'sim-new-item', 'sim-new-rep', 'sim-new-month', 'sim-new-shift-from'].forEach(function (id) {
      syncModernSelect(id);
    });
  }
}

function renderSim() {
  var A = calc(), activeSim = SIM.filter(function (x) { return x && !x.off; }),
    B = activeSim.length ? simCalc(activeSim) : A, diff = B.end - A.end;
  var negMonths = B.rows.filter(function (r) { return r.ak < 0; }).map(function (r) { return MON[r.m]; });
  var hasDeficit = negMonths.length > 0;
  if ($('sim-base-end')) {
    $('sim-base-end').textContent = rp(A.end);
    $('sim-base-end').style.color = A.end < 0 ? 'var(--crimson)' : 'var(--text-primary)';
  }
  if ($('sim-end-bal')) {
    $('sim-end-bal').textContent = rp(B.end);
    $('sim-end-bal').style.color = B.end >= 0 ? 'var(--emerald)' : 'var(--crimson)';
  }
  if ($('sim-delta-val')) {
    $('sim-delta-val').textContent = (diff >= 0 ? '+' : '-') + rp(Math.abs(diff));
    $('sim-delta-val').style.color = diff >= 0 ? 'var(--emerald)' : 'var(--crimson)';
  }
  if ($('sim-active-cnt')) $('sim-active-cnt').textContent = activeSim.length + ' skenario aktif';
  if ($('sim-status-hint')) {
    $('sim-status-hint').textContent = hasDeficit
      ? ('Defisit di ' + negMonths.slice(0, 4).join(', ') + (negMonths.length > 4 ? ' +' + (negMonths.length - 4) : ''))
      : 'Aman · Saldo tetap positif sepanjang tahun';
    $('sim-status-hint').style.color = hasDeficit ? 'var(--crimson)' : 'var(--emerald)';
  }
  if ($('m-menu-cnt-sim')) $('m-menu-cnt-sim').textContent = activeSim.length + ' aktif';
  if ($('nav-badge-sim')) $('nav-badge-sim').textContent = activeSim.length + ' aktif';

  var listEl = $('sim-scenarios-list');
  if (listEl) {
    listEl.innerHTML = SIM.length ? SIM.map(function (x, i) {
      var on = !x.off;
      var plainTitle = typeof simTitleText === 'function' ? simTitleText(x) : (x.name || 'Skenario');
      return '<div class="scenario-chip-card' + (on ? ' active' : '') + '">' +
        '<label style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer;">' +
        '<input type="checkbox"' + (on ? ' checked' : '') + ' data-br-smtog="' + i + '"/>' +
        '<span><strong style="font-size:0.84rem;display:block;' + (!on ? 'opacity:0.55;text-decoration:line-through;' : '') + '">' + esc(plainTitle) + '</strong>' +
        '<span style="font-size:0.73rem;color:var(--text-muted);' + (!on ? 'opacity:0.65;' : '') + '">' + simDesc(x) + '</span></span></label>' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-br-smdel="' + i + '">Hapus</button></div>';
    }).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);">Belum ada skenario. Tambahkan di form samping untuk melihat kurva perbandingannya.</div>';
  }
  if (typeof brSyncSimFormMode === 'function') brSyncSimFormMode();

  // SVG Chart comparing A.rows vs B.rows (supports 1-row December-only year cleanly)
  var svg = $('svg-sim-chart'), wrap = $('sim-chart-wrap'), tip = $('sim-tooltip');
  if (!svg || !wrap || !A.rows.length) return;
  var rowsA = A.rows.length === 1
    ? [{ ak: +A.open || 0, lbl: 'Awal ' + MON[A.rows[0].m] }, { ak: +A.rows[0].ak || 0, lbl: 'Akhir ' + MON[A.rows[0].m] }]
    : A.rows.map(function (r) { return { ak: +r.ak || 0, lbl: MON[r.m] }; });
  var rowsB = B.rows.length === 1
    ? [{ ak: +B.open || 0, lbl: 'Awal ' + MON[B.rows[0].m] }, { ak: +B.rows[0].ak || 0, lbl: 'Akhir ' + MON[B.rows[0].m] }]
    : B.rows.map(function (r) { return { ak: +r.ak || 0, lbl: MON[r.m] }; });
  var W = 1060, H = 240, padL = 68, padR = 26, padT = 20, padB = 34,
    allV = rowsA.map(function (r) { return r.ak; }).concat(rowsB.map(function (r) { return r.ak; }), [0]),
    minV = Math.min.apply(null, allV) - 450000, maxV = Math.max.apply(null, allV) + 550000;
  if (!Number.isFinite(minV) || !Number.isFinite(maxV) || maxV <= minV) { minV = -500000; maxV = 500000; }
  var xAt = function (i) { return padL + (i * (W - padL - padR)) / Math.max(1, rowsA.length - 1); },
    yAt = function (v) { var vv = Number.isFinite(+v) ? +v : 0; return padT + ((maxV - vv) / (maxV - minV || 1)) * (H - padT - padB); },
    zeroY = yAt(0);
  var cOrig = rowsA.map(function (r, i) { return { x: xAt(i), y: yAt(r.ak), v: r.ak, lbl: r.lbl, idx: i }; }),
    cSim = rowsB.map(function (r, i) { return { x: xAt(i), y: yAt(r.ak), v: r.ak, lbl: r.lbl, idx: i }; }),
    polyColor = B.end >= A.end ? 'var(--emerald)' : 'var(--crimson)',
    savePoly = cSim.map(function (c) { return c.x.toFixed(1) + ',' + c.y.toFixed(1); }).concat(cOrig.slice().reverse().map(function (c) { return c.x.toFixed(1) + ',' + c.y.toFixed(1); })).join(' ');
  svg.innerHTML =
    '<line x1="' + padL + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + zeroY.toFixed(1) + '" stroke="var(--text-muted)" stroke-dasharray="5 4"/>' +
    '<text x="' + (padL - 10) + '" y="' + (zeroY + 4).toFixed(1) + '" text-anchor="end" fill="var(--text-muted)" font-size="11.5" font-family="var(--font-mono)">Rp 0</text>' +
    '<polygon class="rk-anim-fill-right" points="' + savePoly + '" fill="' + polyColor + '" opacity="0.14"/>' +
    '<path d="' + brCubicPath(cOrig) + '" fill="none" stroke="var(--crimson)" stroke-width="2.5" stroke-dasharray="6 4"/>' +
    '<path class="rk-anim-line" d="' + brCubicPath(cSim) + '" fill="none" stroke="var(--emerald)" stroke-width="3.2" stroke-linecap="round"/>' +
    '<line id="sim-ch" y1="' + padT + '" y2="' + (H - padB) + '" stroke="var(--emerald)" stroke-width="1.2" stroke-dasharray="3 3" style="display:none;"/>' +
    cSim.map(function (c, i) {
      return '<circle cx="' + c.x.toFixed(1) + '" cy="' + cOrig[i].y.toFixed(1) + '" r="3.8" fill="var(--crimson)" stroke="var(--bg-surface)" stroke-width="1.5"/>' +
        '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="5" fill="var(--emerald)" stroke="var(--bg-surface)" stroke-width="2"/>' +
        '<text x="' + c.x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" fill="var(--text-muted)" font-size="11.5" font-family="var(--font-mono)">' + c.lbl + '</text>';
    }).join('') +
    '<rect id="sim-hit" x="' + padL + '" y="0" width="' + (W - padL - padR) + '" height="' + H + '" fill="transparent"/>';

  var hit = svg.getElementById('sim-hit'), ch = svg.getElementById('sim-ch');
  if (hit && ch && tip) {
    hit.onmousemove = function (e) {
      var sR = svg.getBoundingClientRect(), wR = wrap.getBoundingClientRect(),
        svgX = ((e.clientX - sR.left) / (sR.width || 600)) * W,
        pt = cSim.reduce(function (b, c) { return Math.abs(c.x - svgX) < Math.abs(b.x - svgX) ? c : b; }, cSim[0]),
        ov = cOrig[pt.idx].v, df = pt.v - ov,
        px = sR.width ? (pt.x / W) * sR.width + (sR.left - wR.left) : 200,
        py = sR.height ? (pt.y / H) * sR.height + (sR.top - wR.top) : 80;
      ch.style.display = 'block'; ch.setAttribute('x1', pt.x); ch.setAttribute('x2', pt.x);
      tip.innerHTML = '<div style="font-weight:700;margin-bottom:4px;">' + pt.lbl + ' ' + S.year + '</div>' +
        '<div class="mono pv" style="color:var(--crimson);">Asli: ' + rp(ov) + '</div>' +
        '<div class="mono pv" style="color:var(--emerald);">Simulasi: ' + rp(pt.v) + '</div>' +
        '<div class="mono pv" style="margin-top:3px;font-weight:700;color:var(--accent-ink);">Selisih: ' + (df >= 0 ? '+' : '-') + rp(Math.abs(df)) + '</div>';
      brPositionTooltip(wrap, tip, px, py, 14);
    };
    hit.onmouseleave = function () { ch.style.display = 'none'; tip.classList.remove('visible'); };
  }
}

/* ==========================================================================
   TAB 6: MODE PERJALANAN (REAL ALL.kas.pr + tripPlan() + Excel/Share/Goals)
   ========================================================================== */
function brTripCatMapped(c) {
  var m = { Makanan: 'Makan & Minum', Makan: 'Makan & Minum', Transport: 'Transportasi', 'Tiket & Tour': 'Hiburan', Penginapan: 'Tagihan rutin', Belanja: 'Belanja', Persiapan: 'Kesehatan', Lainnya: 'Tagihan rutin' };
  return m[c] || 'Tagihan rutin';
}

function brDrawInlineCal(popId, stateKey, lblId) {
  var pop = $(popId);
  if (!pop) return;
  var tr = (typeof tp === 'function') ? tp() : null;
  var isTripRangeCal = (popId === 'it-day-cal' || popId === 'bk-start-cal' || popId === 'bk-end-cal');
  var hasRng = isTripRangeCal && tr && typeof tripHasFullRange === 'function' && tripHasFullRange(tr);
  var isItemStartCal = popId === 'item-start-cal';
  var ay = brActiveYear();
  var today = todayISO(), dsCur = BR_STATE.inlineDates[stateKey] || (hasRng ? tr.start : (isItemStartCal ? brDefaultDateInActiveYear() : today)),
    v = BR_STATE.inlineCalView[popId] || (hasRng && (dsCur < tr.start || dsCur > tr.end)
      ? { y: +tr.start.slice(0, 4), m: +tr.start.slice(5, 7) - 1 }
      : { y: isItemStartCal ? ay : +dsCur.slice(0, 4), m: +dsCur.slice(5, 7) - 1 });
  if (isItemStartCal) {
    v.y = ay;
    v.m = Math.max(0, Math.min(11, +v.m || 0));
  }
  BR_STATE.inlineCalView[popId] = v;
  var firstDay = new Date(Date.UTC(v.y, v.m, 1)).getUTCDay(), dim = new Date(Date.UTC(v.y, v.m + 1, 0)).getUTCDate(), cells = '';
  for (var i = 0; i < firstDay; i++) cells += '<span></span>';
  for (var d = 1; d <= dim; d++) {
    var ds = v.y + '-' + pad2(v.m + 1) + '-' + pad2(d);
    var outRng = hasRng && (ds < tr.start || ds > tr.end);
    var cls = 'cal-day' + (ds === dsCur ? ' selected' : '') + (ds === today ? ' today' : '') + (outRng ? ' is-disabled' : '');
    cells += '<button type="button" class="' + cls + '" data-ical-pick="' + popId + '|' + stateKey + '|' + lblId + '|' + ds + '"' + (outRng ? ' disabled aria-disabled="true"' : '') + '>' + d + '</button>';
  }
  var todayOut = (hasRng && (today < tr.start || today > tr.end)) || (isItemStartCal && today.slice(0, 4) !== String(ay));
  var iPrevDis = isItemStartCal && v.m <= 0 ? ' disabled aria-disabled="true"' : '';
  var iNextDis = isItemStartCal && v.m >= 11 ? ' disabled aria-disabled="true"' : '';
  pop.innerHTML =
    '<div class="cal-head"><button type="button" class="btn btn-secondary btn-sm" data-ical-mv="' + popId + '|' + stateKey + '|' + lblId + '|-1"' + iPrevDis + '>‹</button><strong style="font-size:0.84rem;">' + FULL_MON[v.m] + ' ' + v.y + '</strong><button type="button" class="btn btn-secondary btn-sm" data-ical-mv="' + popId + '|' + stateKey + '|' + lblId + '|1"' + iNextDis + '>›</button></div>' +
    '<div class="cal-grid"><span class="cal-dow">Min</span><span class="cal-dow">Sen</span><span class="cal-dow">Sel</span><span class="cal-dow">Rab</span><span class="cal-dow">Kam</span><span class="cal-dow">Jum</span><span class="cal-dow">Sab</span>' + cells + '</div>' +
    (todayOut ? '' : '<div class="cal-presets"><button type="button" class="badge badge-accent" style="cursor:pointer;" data-ical-pick="' + popId + '|' + stateKey + '|' + lblId + '|' + today + '">Hari Ini</button></div>');
}

function tripAmtRp(P, x) {
  return typeof tripBkRp === 'function' ? tripBkRp(P, x) : (typeof val === 'function' ? val(P, x.amt, x.fx) : (+x.amt || 0));
}
var tripItRp = typeof tripItRp === 'function' ? tripItRp : function tripItRp(P, x) {
  if (!x) return 0;
  return (+x.est || 0) * (typeof tripItemRate === 'function' ? tripItemRate(P, x) : (typeof val === 'function' ? (x.fx ? (x.rt > 0 ? x.rt : (+(P && P.rate) || 0)) : 1) : 1));
};
function tripDayLabel(P, d) {
  return typeof dayLabel === 'function' ? dayLabel(P, d) : fmtD(d);
}
function brSyncRateReadHints() {
  if (typeof tripSyncRateReadEl !== 'function') return;
  if ($('kp-rate-read')) tripSyncRateReadEl($('kp-rate-read'), $('kp-rate') && $('kp-rate').value, $('kp-cur') && $('kp-cur').value);
  if ($('br-xl-rate-read')) tripSyncRateReadEl($('br-xl-rate-read'), $('br-xl-rate') && $('br-xl-rate').value, $('br-xl-cur') && $('br-xl-cur').value);
}

function brSyncActualPreview() {
  var tgt = BR_STATE.tripActTarget, tr = tp();
  if (!tgt || !tr) return;
  var arr = tgt.kind === 'bk' ? (tr.bk || []) : (tr.it || []);
  var x = arr.filter(function (o) { return o && o.id === tgt.id; })[0];
  if (!x) return;
  if (typeof tripSyncActualDialogLive === 'function') {
    tripSyncActualDialogLive(tr, x, tgt.kind === 'bk', 'act-m');
  }
}

function brOpenActualModal(kind, itemId, triggerEl) {
  var tr = tp();
  if (!tr) return;
  var isBk = kind === 'bk';
  var arr = isBk ? (tr.bk || []) : (tr.it || []);
  var x = arr.filter(function (o) { return o && o.id === itemId; })[0];
  if (!x || (typeof tripItemHasActualBtn === 'function' ? !tripItemHasActualBtn(x, isBk) : (!isBk && x.pay === 'on'))) return;
  BR_STATE.tripActTarget = { kind: kind, id: itemId };
  BR_STATE._tripActReturnFocus = triggerEl || null;
  if (typeof tripSetupActualDialog === 'function') {
    tripSetupActualDialog(tr, x, isBk, 'act-m', false);
  }
  brOpenModal('modal-trip-actual');
  if ($('act-m-ax') && typeof $('act-m-ax').focus === 'function') {
    try { $('act-m-ax').focus({ preventScroll: true }); } catch (e) { try { $('act-m-ax').focus(); } catch (e2) {} }
  }
}

function brSyncTripEqPrev() {
  var tr = tp();
  var eIt = tr && BR_STATE.tripEditItId ? (tr.it || []).filter(function (x) { return x.id === BR_STATE.tripEditItId; })[0] : null;
  if (typeof tripSyncItemRateField === 'function') {
    tripSyncItemRateField(tr, eIt, 'it-est', 'it-cur', 'it-est-eq', 'it-rt-wrap', 'it-rt', false);
  } else if (typeof tripSyncEqPairs === 'function') {
    tripSyncEqPairs(tr, [['it-est', 'it-cur', 'it-est-eq']]);
  }
  var eBk = tr && BR_STATE.tripEditBkId ? (tr.bk || []).filter(function (x) { return x.id === BR_STATE.tripEditBkId; })[0] : null;
  if (typeof tripSyncItemRateField === 'function') {
    tripSyncItemRateField(tr, eBk, 'bk-amt', 'bk-cur', 'bk-amt-eq', 'bk-rt-wrap', 'bk-rt', true);
  } else if (typeof tripSyncEqPairs === 'function') {
    tripSyncEqPairs(tr, [['bk-amt', 'bk-cur', 'bk-amt-eq']]);
  }
}

function renderTrip() {
  var root = $('trip-root'), list = trips();
  if (!root) return;
  if ($('nav-badge-trip')) $('nav-badge-trip').textContent = list.length + ' trip';
  if ($('mob-trip-badge')) $('mob-trip-badge').textContent = list.length + ' trip';
  if (typeof mode !== 'undefined' && mode !== 'trip') return;

  var tr = tp() || list[0] || null;
  if (tr && !tp()) tripAct = tr.id;
  if (!tr || BR_STATE.tripView === 'list') {
    root.innerHTML =
      '<div class="card"><div class="card-header"><div><h2 class="card-title">Semua Perjalanan</h2>' +
      '<p class="card-sub">Lembar perencanaan perjalanan terpisah · anggaran, itinerary, pemesanan, checklist, dan target tabungan</p></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '<button type="button" class="btn btn-primary btn-sm" id="br-trip-new">+ Perjalanan baru</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="br-trip-xl">Impor Excel</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="br-trip-tpl">Template Excel</button></div></div>' +
      (list.length ? '<div class="grid-2 trip-cards-grid">' + list.map(function (t) {
        var pl = tripPlan(t), dCnt = t.start && t.end && t.end >= t.start ? daysBetweenISO(t.end, t.start) + 1 : 0,
          pct = t.budget ? Math.min(100, Math.round((pl.t / t.budget) * 100)) : 0, over = t.budget && pl.t > t.budget;
        return '<div class="metric-tile" style="cursor:pointer;gap:8px;" data-trip-open="' + esc(t.id) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;"><div>' +
          '<div style="font-weight:700;font-size:0.98rem;">' + esc(t.name) + '</div>' +
          '<div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;">' + (t.start && t.end ? fmtD(t.start) + ' – ' + fmtD(t.end) + ' · ' + dCnt + ' hari' : 'Tanggal belum diisi') + '</div></div>' +
          '<span class="badge ' + (t.id === tripAct ? 'badge-accent' : 'badge-neutral') + '">' + esc(t.cur || 'IDR') + '</span></div>' +
          (t.budget ? '<div class="rank-track"><div class="rank-fill" style="width:' + pct + '%;background:' + (over ? 'var(--crimson)' : 'var(--accent)') + ';"></div></div>' : '') +
          '<div style="font-size:0.78rem;color:var(--text-secondary);" class="pv">Rencana biaya <strong class="mono">' + rp(pl.t) + '</strong>' + (t.budget ? ' dari anggaran <strong class="mono">' + rp(t.budget) + '</strong>' : ' · anggaran belum ditentukan') + '</div></div>';
      }).join('') + '</div>' : '<div style="padding:28px;text-align:center;color:var(--text-muted);">Belum ada perjalanan. Klik "+ Perjalanan baru" untuk mulai merencanakan.</div>') +
      '</div>';
    return;
  }

  var pl = tripPlan(tr), sub = BR_STATE.tripSubTab,
    subTabs = [['ring', 'Ringkasan'], ['itin', 'Itinerary'], ['book', 'Pemesanan'], ['cek', 'Checklist'], ['cat', 'Catatan'], ['sv', 'Tabungan']];
  var bodyHtml = '';

  if (sub === 'ring') {
    var N = tr.start && tr.end && tr.end >= tr.start ? daysBetweenISO(tr.end, tr.start) + 1 : 0,
      left = tr.budget ? tr.budget - pl.t : 0, pctBud = tr.budget ? Math.min(100, Math.round((pl.t / tr.budget) * 100)) : 0,
      byDay = {}, bcat = {};
    (tr.bk || []).forEach(function (x) { var c = x.cat || 'Lainnya'; bcat[c] = (bcat[c] || 0) + tripAmtRp(tr, x); });
    (tr.it || []).forEach(function (x) {
      if (x.pay === 'on' || !x.est) return;
      var v = tripItRp(tr, x);
      byDay[x.day] = (byDay[x.day] || 0) + v;
      bcat[x.cat || 'Lainnya'] = (bcat[x.cat || 'Lainnya'] || 0) + v;
    });
    var dk = Object.keys(byDay).sort(), dmax = dk.reduce(function (m, d) { return Math.max(m, byDay[d]); }, 0) || 1,
      cl = Object.keys(bcat).sort(function (a, b) { return bcat[b] - bcat[a]; }), ck = Object.keys(pl.cash).sort(),
      spTr = typeof tripFxSplit === 'function' ? tripFxSplit(tr) : { hasFx: false };
    bodyHtml =
      '<div class="grid-4">' +
      '<div class="metric-tile"><div class="metric-tile-label">Total Rencana Biaya</div><div class="metric-tile-val pv">' + rp(pl.t) + '</div><div class="metric-tile-hint' + (spTr.hasFx ? ' has-fx-split' : ' pv') + '">' + (typeof tripTotalHintHtml === 'function' ? tripTotalHintHtml(tr, pl, BR_STATE, false) : ('Pemesanan ' + rp(pl.b) + ' + Harian ' + rp(pl.d))) + '</div></div>' +
      '<div class="metric-tile"><div class="metric-tile-label">' + (tr.budget ? (left >= 0 ? 'Sisa Anggaran' : 'Melebihi Anggaran') : 'Anggaran') + '</div><div class="metric-tile-val pv" style="color:' + (tr.budget ? (left >= 0 ? 'var(--emerald)' : 'var(--crimson)') : 'var(--text-primary)') + ';">' + (tr.budget ? rp(Math.abs(left)) : 'Belum diatur') + '</div><div class="metric-tile-hint pv">' + (tr.budget ? pctBud + '% dari ' + rp(tr.budget) : 'Atur lewat tombol Ubah') + '</div></div>' +
      '<div class="metric-tile"><div class="metric-tile-label">Sudah Dibayar</div><div class="metric-tile-val pv" style="color:var(--emerald);">' + rp(pl.paid) + '</div><div class="metric-tile-hint pv">Belum dibayar: ' + rp(pl.b - pl.paid) + '</div></div>' +
      '<div class="metric-tile"><div class="metric-tile-label">Rencana per Hari</div><div class="metric-tile-val pv">' + (N ? rp(Math.round(pl.t / N)) : '—') + '</div><div class="metric-tile-hint">' + (N ? N + ' hari' : 'Tanggal belum diisi') + (tr.cur && tr.rate ? ' · 1 ' + esc(tr.cur) + ' = Rp ' + tr.rate.toLocaleString('id-ID') : '') + '</div></div></div>' +
      (typeof tripRenderVsPlanCardHtml === 'function' ? tripRenderVsPlanCardHtml(tr, false, BR_STATE) : '') +
      '<div class="grid-2"><div class="stack"><div class="card"><div class="card-header"><div><h2 class="card-title">Siapkan Tunai / Kartu</h2><p class="card-sub">Akumulasi kebutuhan bayar di tempat</p></div></div><div class="simple-list">' +
      (ck.length ? ck.map(function (k) {
        var cx = pl.cash[k];
        if (typeof tripCashRowHtml === 'function') return tripCashRowHtml(tr, k, cx, false);
        var eqRp = Math.round(cx.idr + (cx.fxRp != null ? cx.fxRp : (cx.fx && tr.rate ? cx.fx * tr.rate : 0)));
        return '<div class="simple-row" style="cursor:default;"><span class="simple-row-name">' + esc(k) + '</span><span class="mono pv" style="font-size:0.8rem;font-weight:700;">' + (cx.fx ? esc(tr.cur) + ' ' + Math.round(cx.fx).toLocaleString('id-ID') : rp(cx.idr)) + '</span><span class="simple-row-amt pv">' + (cx.fx ? (cx.fxRp > 0 ? '≈ ' + rp(eqRp) : (cx.idr ? rp(cx.idr) : '—')) : rp(eqRp)) + '</span></div>';
      }).join('') : '<div style="padding:14px;color:var(--text-muted);font-size:0.82rem;">Belum ada pengeluaran tunai/kartu harian di Itinerary.</div>') +
      '</div></div>' + (typeof tripFxDetailCardHtml === 'function' ? tripFxDetailCardHtml(tr, false) : '') + '<div class="card"><div class="card-header"><div><h2 class="card-title">Estimasi per Hari</h2><p class="card-sub">Pengeluaran non-online dihitung dari jadwal kegiatan</p></div></div><div class="simple-list">' +
      (dk.length ? dk.map(function (d) { return '<div class="simple-row" style="cursor:default;"><span class="simple-row-name">' + esc(tripDayLabel(tr, d)) + '</span><span class="simple-row-bar"><i style="width:' + ((byDay[d] / dmax) * 100).toFixed(1) + '%;background:var(--accent);"></i></span><span class="simple-row-amt pv">' + rp(byDay[d]) + '</span></div>'; }).join('') : '<div style="padding:14px;color:var(--text-muted);font-size:0.82rem;">Belum ada estimasi harian.</div>') +
      '</div></div></div><div class="card"><div class="card-header"><div><h2 class="card-title">Rencana Biaya per Kategori</h2><p class="card-sub">Gabungan pemesanan + pengeluaran harian</p></div><span class="badge badge-neutral mono pv">' + rp(pl.t) + '</span></div><div class="simple-list">' +
      (cl.length ? cl.map(function (k) {
        var pct = pl.t ? (bcat[k] / pl.t) * 100 : 0, mCat = brTripCatMapped(k), hex = brGetCatMeta(mCat).hex;
        return '<div class="simple-row" style="cursor:default;">' + brCatLogo(mCat, 24) + '<span class="simple-row-name">' + esc(k) + '</span><span class="simple-row-bar"><i style="width:' + pct.toFixed(1) + '%;background:' + hex + ';"></i></span><span class="simple-row-pct">' + pct.toFixed(1) + '%</span><span class="simple-row-amt pv">' + rp(bcat[k]) + '</span></div>';
      }).join('') : '<div style="padding:14px;color:var(--text-muted);font-size:0.82rem;">Belum ada data biaya.</div>') +
      '</div></div></div>';
  } else if (sub === 'itin') {
    if (BR_STATE._tripRenderedId !== tr.id) {
      BR_STATE._tripRenderedId = tr.id;
      BR_STATE.inlineDates.itDay = '';
      BR_STATE.inlineDates.bkStart = '';
      BR_STATE.inlineDates.bkEnd = '';
      delete BR_STATE.inlineCalView['it-day-cal'];
      delete BR_STATE.inlineCalView['bk-start-cal'];
      delete BR_STATE.inlineCalView['bk-end-cal'];
    }
    var EIt = BR_STATE.tripEditItId ? (tr.it || []).filter(function (x) { return x.id === BR_STATE.tripEditItId; })[0] : null,
      days = tripDays(tr);
    BR_STATE.inlineDates.itDay = EIt ? EIt.day : (BR_STATE.inlineDates.itDay || tr.start || days[0] || todayISO());
    bodyHtml =
      '<div class="card"><div class="card-header"><div><h2 class="card-title">' + (EIt ? 'Ubah Kegiatan' : 'Tambah Kegiatan') + '</h2><p class="card-sub">Catat jadwal jam, lokasi, tautan peta, &amp; estimasi biaya</p></div></div>' +
      '<form id="trip-itin-form" class="stack trip-form-layout" novalidate>' +
      '<div class="trip-form-row">' +
      '<div class="field trip-col-date"><span class="field-label">Tanggal</span><div class="custom-picker-wrap"><button type="button" class="cal-trigger-btn" style="width:100%;justify-content:space-between;" data-ical-trig="it-day-cal|itDay|it-day-lbl"><span id="it-day-lbl">' + brFmtShortIndo(BR_STATE.inlineDates.itDay) + ' ' + BR_STATE.inlineDates.itDay.slice(0, 4) + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button><div class="picker-popover" id="it-day-cal"></div></div><div class="trip-field-err" id="it-day-err" role="alert" hidden></div></div>' +
      '<div class="field trip-col-time"><label class="field-label" for="it-t1">Mulai</label><input class="input mono" id="it-t1" placeholder="14.00" value="' + esc(EIt ? (EIt.time || '').replace(':', '.') : '') + '"/></div>' +
      '<div class="field trip-col-time"><label class="field-label" for="it-t2">Selesai</label><input class="input mono" id="it-t2" placeholder="16.30" value="' + esc(EIt ? (EIt.time2 || '').replace(':', '.') : '') + '"/></div>' +
      '<div class="field trip-col-grow"><label class="field-label" for="it-place">Kegiatan</label><input class="input" id="it-place" placeholder="mis. Senso-ji Temple" value="' + esc(EIt ? EIt.place : '') + '" required/></div></div>' +
      '<div class="trip-form-row"><div class="field trip-col-amt-cur"><label class="field-label" for="it-est">Biaya &amp; Mata Uang</label><div class="trip-amt-cur-pair"><input class="input mono" id="it-est" type="text" inputmode="numeric" data-num-fmt="rp" data-num-only="int" placeholder="0" value="' + (EIt && EIt.est ? fmtRpInputStr(String(EIt.est)) : '') + '" style="flex:1;min-width:0;"/><div class="trip-cur-box"><select class="input" id="it-cur">' + (typeof tripCurSelectOptsHtml === 'function' ? tripCurSelectOptsHtml(tr, EIt) : ('<option value="idr"' + (!(EIt && EIt.fx) ? ' selected' : '') + '>Rp</option>' + (tr.cur ? '<option value="fx"' + ((EIt && EIt.fx) ? ' selected' : '') + '>' + esc(tr.cur) + '</option>' : ''))) + '</select></div></div><div class="trip-eq-hint mono" id="it-est-eq"></div></div>' +
      '<div class="field trip-col-pay"><label class="field-label" for="it-pay">Pembayaran</label><select class="input" id="it-pay"><option value=""' + (EIt && !EIt.pay ? ' selected' : '') + '>Belum ditentukan</option><option value="ic"' + (EIt && EIt.pay === 'ic' ? ' selected' : '') + '>Kartu IC</option><option value="on"' + (EIt && EIt.pay === 'on' ? ' selected' : '') + '>Online (Pemesanan)</option><option value="cash"' + (!EIt || EIt.pay === 'cash' ? ' selected' : '') + '>Cash</option></select></div>' +
      '<div class="field trip-col-cat"><label class="field-label" for="it-cat">Kategori</label><select class="input" id="it-cat">' + ICAT.map(function (c) { return '<option value="' + esc(c) + '"' + ((EIt ? EIt.cat : 'Transport') === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="trip-form-row"><div class="field trip-col-rate" id="it-rt-wrap" style="display:' + (EIt && EIt.fx && (typeof tripItemCur === 'function' ? tripItemCur(tr, EIt) : tr.cur) ? '' : 'none') + ';"><label class="field-label" for="it-rt">Kurs (Rp per 1 ' + esc((EIt && typeof tripItemCur === 'function' ? tripItemCur(tr, EIt) : tr.cur) || 'asing') + ')</label><input class="input mono" id="it-rt" type="text" inputmode="decimal" data-num-only="dec" placeholder="' + (tr.rate > 0 ? 'Ikut kurs perjalanan: ' + esc(tr.rate.toLocaleString('id-ID')) : 'Kosong = ikut kurs perjalanan') + '" value="' + (EIt && typeof tripHasValidRt === 'function' && tripHasValidRt(EIt) ? esc(String(EIt.rt)) : '') + '"/><div class="trip-rate-read pv" id="it-rt-read" aria-live="polite" hidden></div><div class="card-sub">Kosongkan untuk mengikuti kurs perjalanan saat ini.</div></div>' +
      '<div class="field trip-col-grow"><label class="field-label" for="it-link">Tautan Peta / Tiket (opsional)</label><input class="input" id="it-link" inputmode="url" placeholder="https://..." value="' + esc(EIt ? (EIt.link || '') : '') + '"/><div class="trip-field-err" id="it-link-err" role="alert" hidden></div></div></div>' +
      '<div class="trip-form-row"><div class="field trip-col-full"><div class="trip-note-hd"><label class="field-label" for="it-note">Catatan (opsional)</label><span class="trip-note-cnt mono" id="it-note-cnt">' + (EIt && EIt.note ? String(EIt.note).length : 0) + '/200</span></div><textarea class="input trip-note-area" id="it-note" rows="1" maxlength="200" placeholder="Catatan singkat">' + esc(EIt ? (EIt.note || '') : '') + '</textarea></div></div>' +
      '<div class="trip-form-actions">' + (EIt ? '<button type="button" class="btn btn-secondary" data-it-cancel="1">Batal</button>' : '') + '<button type="submit" class="btn btn-primary">' + (EIt ? 'Simpan Perubahan' : 'Tambah Kegiatan') + '</button></div></form></div>' +
      (days.length ? (function () {
        var allOpenD = typeof tripAreAllDaysOpen === 'function' ? tripAreAllDaysOpen(BR_STATE, tr.id, days) : false;
        return '<div class="trip-it-toolbar"><span class="trip-it-count">' + days.length + ' hari</span>' +
          '<button type="button" class="btn btn-secondary btn-sm trip-fold-all-btn" id="br-it-fold-all">' + (allOpenD ? 'Tutup semua' : 'Buka semua') + '</button></div>';
      })() : '') +
      '<div class="stack">' + (days.length ? days.map(function (d) {
        var its = (tr.it || []).filter(function (x) { return x.day === d; }).sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
        var dTot = its.reduce(function (s, x) { return s + (x.pay === 'on' || !x.est ? 0 : tripItRp(tr, x)); }, 0);
        var dOpen = typeof tripIsDayOpen === 'function' ? tripIsDayOpen(BR_STATE, tr.id, d) : false;
        var dtTitle = tr.dt && tr.dt[d] ? tr.dt[d] : '';
        var chevSvg = '<svg class="trip-acc-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
        return '<div class="card trip-day-card" data-it-day-card="' + esc(d) + '">' +
          '<button type="button" class="trip-day-acc-btn" data-it-day-tog="' + esc(d) + '" aria-expanded="' + (dOpen ? 'true' : 'false') + '" aria-controls="it-day-panel-' + esc(d) + '">' +
          '<span class="trip-day-acc-main"><span class="trip-day-acc-title">' + esc(tripDayLabel(tr, d)) + '</span>' +
          (dtTitle ? '<span class="trip-day-acc-sub">' + esc(dtTitle) + '</span>' : '') + '</span>' +
          '<span class="trip-day-acc-meta"><span class="badge badge-neutral">' + its.length + ' kegiatan</span>' +
          (dTot ? '<span class="badge badge-accent mono pv">Estimasi: ' + rp(dTot) + '</span>' : '') + chevSvg + '</span></button>' +
          '<div class="trip-day-panel stack" id="it-day-panel-' + esc(d) + '"' + (dOpen ? '' : ' hidden') + '>' +
          '<input class="input" value="' + esc(dtTitle) + '" placeholder="Judul hari, mis. Jakarta – Tokyo" data-dt-day="' + esc(d) + '"/>' +
          '<div class="stack" style="gap:8px;">' + (its.length ? its.map(function (x) {
            var outItBadge = typeof tripIsItemOutOfRange === 'function' && tripIsItemOutOfRange(tr, x, false) ? '<span class="badge badge-amber trip-out-range-badge">Di luar rentang</span>' : '';
            var isExpD = !!(BR_STATE.tripExpandedItems && BR_STATE.tripExpandedItems[x.id]);
            var linkChipD = typeof tripLinkChipHtml === 'function' ? tripLinkChipHtml(x.link, false) : '';
            var txtIdD = 'it-txt-' + esc(x.id);
            var actLineItD = typeof tripItemActualLineHtml === 'function' ? tripItemActualLineHtml(tr, x, false) : '';
            var actBtnItD = typeof tripItemActualBtnHtml === 'function' ? tripItemActualBtnHtml(x, 'data-it-act', false) : '';
            return '<div class="upcoming-item trip-item-card' + (isExpD ? ' is-expanded' : '') + '" data-it-row="' + esc(x.id) + '">' +
              '<div class="trip-card-top"><div class="upcoming-left">' + brCatLogo(brTripCatMapped(x.cat), 30) +
              '<div class="trip-card-body" id="' + txtIdD + '"><div class="upcoming-name trip-it-place trip-trunc-target" style="' + (x.done ? 'text-decoration:line-through;opacity:0.55;' : '') + '">' + (x.time ? '<span class="mono" style="color:var(--accent-ink);margin-right:6px;">' + esc(x.time.replace(':', '.')) + (x.time2 ? '–' + esc(x.time2.replace(':', '.')) : '') + '</span>' : '') + esc(x.place) + '</div>' +
              '<div class="upcoming-meta"><span class="badge badge-neutral">' + esc(x.cat) + '</span>' + (x.pay ? '<span class="badge badge-accent">' + esc(PAYL[x.pay] || x.pay) + '</span>' : '') + outItBadge + '</div>' +
              (x.note ? '<div class="trip-it-note trip-trunc-target">' + esc(x.note) + '</div>' : '') +
              linkChipD + actLineItD +
              '<div class="trip-more-wrap"><button type="button" class="trip-more-btn" data-it-more="' + esc(x.id) + '" aria-expanded="' + (isExpD ? 'true' : 'false') + '" aria-controls="' + txtIdD + '"' + (isExpD ? '' : ' hidden') + '>' + (isExpD ? 'Sembunyikan' : 'Tampilkan') + '</button></div></div></div>' +
              '<div class="upcoming-right trip-card-amt">' + (typeof tripItemAmtHtml === 'function' ? tripItemAmtHtml(tr, x) : ('<strong class="mono pv">' + (x.est ? (x.fx && tr.cur ? esc(tr.cur) + ' ' + Math.round(x.est).toLocaleString('id-ID') : rp(x.est)) : '') + '</strong>')) + '</div></div>' +
              '<div class="trip-card-actions">' +
              '<button type="button" class="btn btn-secondary btn-sm trip-btn-done" data-it-done="' + esc(x.id) + '">' + (x.done ? '✓ Selesai' : 'Tandai') + '</button>' +
              actBtnItD +
              '<button type="button" class="btn btn-secondary btn-sm" data-trip-it-edit="' + esc(x.id) + '">Ubah</button>' +
              '<button type="button" class="btn btn-secondary btn-sm trip-btn-del" style="color:var(--crimson);" data-trip-it-del="' + esc(x.id) + '">Hapus</button></div></div>';
          }).join('') : '<div style="padding:10px;color:var(--text-muted);font-size:0.82rem;">Belum ada kegiatan hari ini.</div>') + '</div></div></div>';
      }).join('') : '<div class="card"><div style="text-align:center;padding:24px;color:var(--text-muted);">Atur tanggal mulai/selesai atau tambahkan kegiatan pertama.</div></div>') + '</div>';
  } else if (sub === 'book') {
    if (BR_STATE._tripRenderedId !== tr.id) {
      BR_STATE._tripRenderedId = tr.id;
      BR_STATE.inlineDates.itDay = '';
      BR_STATE.inlineDates.bkStart = '';
      BR_STATE.inlineDates.bkEnd = '';
      delete BR_STATE.inlineCalView['it-day-cal'];
      delete BR_STATE.inlineCalView['bk-start-cal'];
      delete BR_STATE.inlineCalView['bk-end-cal'];
    }
    var EBk = BR_STATE.tripEditBkId ? (tr.bk || []).filter(function (x) { return x.id === BR_STATE.tripEditBkId; })[0] : null;
    BR_STATE.inlineDates.bkStart = EBk ? (EBk.a || tr.start || todayISO()) : (BR_STATE.inlineDates.bkStart || tr.start || todayISO());
    BR_STATE.inlineDates.bkEnd = EBk ? (EBk.b || tr.end || todayISO()) : (BR_STATE.inlineDates.bkEnd || tr.end || todayISO());
    bodyHtml =
      '<div class="grid-3"><div class="metric-tile"><div class="metric-tile-label">Total Pemesanan</div><div class="metric-tile-val pv">' + rp(pl.b) + '</div></div><div class="metric-tile"><div class="metric-tile-label">Sudah Dibayar</div><div class="metric-tile-val pv" style="color:var(--emerald);">' + rp(pl.paid) + '</div></div><div class="metric-tile"><div class="metric-tile-label">Belum Dibayar</div><div class="metric-tile-val pv" style="color:var(--amber);">' + rp(pl.b - pl.paid) + '</div></div></div>' +
      '<div class="card"><div class="card-header"><div><h2 class="card-title">' + (EBk ? 'Ubah Pemesanan' : 'Tambah Pemesanan') + '</h2><p class="card-sub">Tiket pesawat, hotel, kereta, dan tur prabayar</p></div></div>' +
      '<form id="trip-book-form" class="stack trip-form-layout" novalidate>' +
      '<div class="trip-form-row"><div class="field trip-col-grow"><label class="field-label" for="bk-title">Nama</label><input class="input" id="bk-title" placeholder="mis. Tiket Pesawat ANA PP" value="' + esc(EBk ? EBk.title : '') + '" required/></div>' +
      '<div class="field trip-col-amt-cur"><label class="field-label" for="bk-amt">Jumlah</label><div class="trip-amt-cur-pair"><input class="input mono" id="bk-amt" type="text" inputmode="numeric" data-num-fmt="rp" data-num-only="int" placeholder="0" value="' + (EBk && EBk.amt ? fmtRpInputStr(String(EBk.amt)) : '') + '" style="flex:1;min-width:0;" required/><div class="trip-cur-box"><select class="input" id="bk-cur">' + (typeof tripCurSelectOptsHtml === 'function' ? tripCurSelectOptsHtml(tr, EBk) : ('<option value="idr"' + (!(EBk && EBk.fx) ? ' selected' : '') + '>Rp</option>' + (tr.cur ? '<option value="fx"' + ((EBk && EBk.fx) ? ' selected' : '') + '>' + esc(tr.cur) + '</option>' : ''))) + '</select></div></div><div class="trip-eq-hint mono" id="bk-amt-eq"></div></div>' +
      '<div class="field trip-col-rate" id="bk-rt-wrap" style="display:' + (EBk && EBk.fx && (typeof tripItemCur === 'function' ? tripItemCur(tr, EBk) : tr.cur) ? '' : 'none') + ';"><label class="field-label" for="bk-rt">Kurs' + (EBk && EBk.paid ? ' saat dibayar' : '') + ' (Rp per 1 ' + esc((EBk && typeof tripItemCur === 'function' ? tripItemCur(tr, EBk) : tr.cur) || 'asing') + ')</label><input class="input mono" id="bk-rt" type="text" inputmode="decimal" data-num-only="dec" placeholder="' + (tr.rate > 0 ? 'Ikut kurs perjalanan: ' + esc(tr.rate.toLocaleString('id-ID')) : 'Kosong = ikut kurs perjalanan') + '" value="' + (EBk && typeof tripHasValidRt === 'function' && tripHasValidRt(EBk) ? esc(String(EBk.rt)) : '') + '"/><div class="trip-rate-read pv" id="bk-rt-read" aria-live="polite" hidden></div><div class="card-sub">Kosongkan untuk mengikuti kurs perjalanan saat ini.</div></div></div>' +
      '<div class="trip-form-row"><div class="field trip-col-date"><span class="field-label">Mulai / Check-in</span><div class="custom-picker-wrap"><button type="button" class="cal-trigger-btn" style="width:100%;justify-content:space-between;" data-ical-trig="bk-start-cal|bkStart|bk-start-lbl"><span id="bk-start-lbl">' + brFmtShortIndo(BR_STATE.inlineDates.bkStart) + ' ' + BR_STATE.inlineDates.bkStart.slice(0, 4) + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button><div class="picker-popover" id="bk-start-cal"></div></div></div>' +
      '<div class="field trip-col-date"><span class="field-label">Selesai / Check-out</span><div class="custom-picker-wrap"><button type="button" class="cal-trigger-btn" style="width:100%;justify-content:space-between;" data-ical-trig="bk-end-cal|bkEnd|bk-end-lbl"><span id="bk-end-lbl">' + brFmtShortIndo(BR_STATE.inlineDates.bkEnd) + ' ' + BR_STATE.inlineDates.bkEnd.slice(0, 4) + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button><div class="picker-popover" id="bk-end-cal"></div></div></div>' +
      '<div class="field trip-col-cat"><label class="field-label" for="bk-cat">Kategori</label><select class="input" id="bk-cat">' + BCAT.map(function (c) { return '<option value="' + esc(c) + '"' + ((EBk ? EBk.cat : 'Transport') === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field trip-col-grow"><label class="field-label" for="bk-link">Tautan (opsional)</label><input class="input" id="bk-link" inputmode="url" placeholder="https://..." value="' + esc(EBk ? (EBk.link || '') : '') + '"/><div class="trip-field-err" id="bk-link-err" role="alert" hidden></div></div></div>' +
      '<div class="trip-field-err" id="bk-date-err" role="alert" hidden></div>' +
      '<div class="trip-form-actions">' + (EBk ? '<button type="button" class="btn btn-secondary" data-bk-cancel="1">Batal</button>' : '') + '<button type="submit" class="btn btn-primary">' + (EBk ? 'Simpan Perubahan' : 'Tambah Pemesanan') + '</button></div></form></div>' +
      '<div class="card"><div class="stack" style="gap:8px;">' + ((tr.bk || []).length ? tr.bk.map(function (x) {
        var outBkBadge = typeof tripIsItemOutOfRange === 'function' && tripIsItemOutOfRange(tr, x, true) ? '<span class="badge badge-amber trip-out-range-badge">Di luar rentang</span>' : '';
        var isExpBkD = !!(BR_STATE.tripExpandedItems && BR_STATE.tripExpandedItems[x.id]);
        var bkLinkChipD = typeof tripLinkChipHtml === 'function' ? tripLinkChipHtml(x.link, false) : '';
        var bkTxtIdD = 'bk-txt-' + esc(x.id);
        var actLineBkD = typeof tripItemActualLineHtml === 'function' ? tripItemActualLineHtml(tr, x, true) : '';
        var actBtnBkD = typeof tripItemActualBtnHtml === 'function' ? tripItemActualBtnHtml(x, 'data-bk-act', true) : '';
        return '<div class="upcoming-item trip-item-card' + (isExpBkD ? ' is-expanded' : '') + '" data-bk-row="' + esc(x.id) + '">' +
          '<div class="trip-card-top"><div class="upcoming-left">' + brCatLogo(brTripCatMapped(x.cat), 30) +
          '<div class="trip-card-body" id="' + bkTxtIdD + '"><div class="upcoming-name trip-bk-title trip-trunc-target">' + esc(x.title) + '</div><div class="upcoming-meta"><span class="badge badge-neutral">' + esc(x.cat) + '</span>' + (x.a ? '<span class="badge badge-neutral">' + brFmtShortIndo(x.a) + (x.b ? ' – ' + brFmtShortIndo(x.b) : '') + '</span>' : '') + outBkBadge + '</div>' + bkLinkChipD + actLineBkD +
          '<div class="trip-more-wrap"><button type="button" class="trip-more-btn" data-bk-more="' + esc(x.id) + '" aria-expanded="' + (isExpBkD ? 'true' : 'false') + '" aria-controls="' + bkTxtIdD + '"' + (isExpBkD ? '' : ' hidden') + '>' + (isExpBkD ? 'Sembunyikan' : 'Tampilkan') + '</button></div></div></div>' +
          '<div class="upcoming-right trip-card-amt">' + (typeof tripItemAmtHtml === 'function' ? tripItemAmtHtml(tr, x) : ('<strong class="mono pv">' + rp(tripAmtRp(tr, x)) + '</strong>')) + '</div></div>' +
          '<div class="trip-card-actions">' +
          '<button type="button" class="btn ' + (x.paid ? 'btn-emerald' : 'btn-secondary') + ' btn-sm trip-btn-done" data-bk-pay="' + esc(x.id) + '">' + (x.paid ? '✓ Lunas' : 'Tandai lunas') + '</button>' +
          actBtnBkD +
          '<button type="button" class="btn btn-secondary btn-sm" data-bk-edit="' + esc(x.id) + '">Ubah</button>' +
          '<button type="button" class="btn btn-secondary btn-sm trip-btn-del" style="color:var(--crimson);" data-bk-del="' + esc(x.id) + '">Hapus</button></div></div>';
      }).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);">Belum ada pemesanan.</div>') + '</div></div>';
  } else if (sub === 'cek') {
    var ck = tr.ck || [], doneCnt = ck.filter(function (c) { return c.done; }).length, pct = ck.length ? Math.round((doneCnt / ck.length) * 100) : 0;
    bodyHtml =
      '<div class="card"><div class="card-header"><div><h2 class="card-title">Checklist Barang Bawaan</h2><p class="card-sub">' + doneCnt + ' dari ' + ck.length + ' siap (' + pct + '%)</p></div>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="br-trip-ck-std">Isi Daftar Standar</button></div>' +
      '<div class="rank-track" style="margin-bottom:14px;"><div class="rank-fill" style="width:' + pct + '%;background:var(--emerald);"></div></div>' +
      '<form id="trip-ck-form" style="display:flex;gap:8px;margin-bottom:12px;" novalidate><input class="input" id="trip-ck-input" maxlength="60" placeholder="mis. Adaptor Universal" style="flex:1;" required/><button type="submit" class="btn btn-primary">Tambah</button></form>' +
      '<div class="stack" style="gap:8px;">' + (ck.length ? ck.map(function (c) {
        return '<div class="upcoming-item"><label style="display:flex;align-items:center;gap:10px;flex:1;cursor:pointer;"><input type="checkbox" ' + (c.done ? 'checked' : '') + ' data-ck-tog="' + esc(c.id) + '"/><span style="' + (c.done ? 'text-decoration:line-through;color:var(--text-muted);' : 'font-weight:600;') + '">' + esc(c.text) + '</span></label>' +
          '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-ck-del="' + esc(c.id) + '">Hapus</button></div>';
      }).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);">Belum ada barang. Klik "Isi Daftar Standar" atau tambah manual.</div>') + '</div></div>';
  } else if (sub === 'cat') {
    bodyHtml =
      '<div class="grid-2"><div class="card"><div class="card-header"><div><h2 class="card-title">Tautan Berguna</h2><p class="card-sub">Video panduan, situs tiket, peta</p></div></div>' +
      '<form id="trip-lk-form" class="stack" style="gap:8px;margin-bottom:12px;" novalidate><input class="input" id="trip-lk-title" placeholder="Judul tautan" required/><div style="display:flex;gap:8px;"><input class="input" id="trip-lk-url" placeholder="https://..." style="flex:1;" required/><button type="submit" class="btn btn-primary">Tambah</button></div></form>' +
      '<div class="stack" style="gap:8px;">' + ((tr.lk || []).length ? tr.lk.map(function (x) {
        var su = typeof safeHref === 'function' ? safeHref(x.url) : '';
        var elL = su
          ? '<a href="' + esc(su) + '" target="_blank" rel="noopener noreferrer" style="font-weight:600;color:var(--accent-ink);">' + esc(x.title) + ' ↗</a>'
          : '<span style="font-weight:600;color:var(--text-muted);text-decoration:line-through;" title="Tautan tidak valid">' + esc(x.title || 'Tautan tidak valid') + '</span>';
        return '<div class="upcoming-item">' + elL + '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" data-lk-del="' + esc(x.id) + '">Hapus</button></div>';
      }).join('') : '<div style="padding:14px;color:var(--text-muted);font-size:0.82rem;">Belum ada tautan.</div>') + '</div></div>' +
      '<div class="card"><div class="card-header"><div><h2 class="card-title">Catatan Penting</h2><p class="card-sub">Kode booking hotel, alamat, kontak darurat (tersimpan otomatis)</p></div></div>' +
      '<textarea class="input" id="trip-note-box" rows="7" style="resize:vertical;line-height:1.55;" placeholder="mis. Hotel: ...">' + esc(tr.note || '') + '</textarea></div></div>';
  } else {
    var g = tr.goal;
    if (g && !BR_STATE.tripGoalEdit) {
      var per = typeof goalPlan === 'function' ? goalPlan(g).per : (g.per || 0),
        gs = typeof goalSavedNow === 'function'
          ? goalSavedNow({ t: g.t, s0: g.s0, from: g.from, to: g.to, per: per }, todayISO())
          : { got: Math.min(g.t, (g.s0 || 0) + per), pct: g.t ? Math.min(100, Math.round((Math.min(g.t, (g.s0 || 0) + per) / g.t) * 100)) : 0 },
        got = gs.got, pctG = gs.pct;
      bodyHtml =
        '<div class="card" id="br-tg-card"><div class="card-header"><div><h2 class="card-title">Target Tabungan</h2><p class="card-sub">Sisihan dana bulanan sebelum berangkat</p></div>' +
        '<span class="badge ' + (g.link ? 'badge-emerald' : 'badge-neutral') + '">' + (g.link ? 'Tersambung ke Rincian' : 'Hanya Pencatat') + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;"><span>Terkumpul <strong class="mono pv">' + rp(got) + '</strong> dari <strong class="mono pv">' + rp(g.t) + '</strong></span><strong class="mono" style="color:var(--emerald);">' + pctG + '%</strong></div>' +
        '<div class="rank-track" style="height:9px;margin-bottom:12px;"><div class="rank-fill" style="width:' + pctG + '%;background:var(--emerald);"></div></div>' +
        '<p style="font-size:0.83rem;color:var(--text-secondary);margin-bottom:12px;">Sisihkan <strong class="mono pv">' + rp(per) + '</strong> per bulan · ' + esc(g.from) + ' – ' + esc(g.to) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" class="btn btn-secondary btn-sm" id="br-tg-edit">Ubah Target</button><button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" id="br-tg-del">Hapus Target</button></div></div>';
    } else {
      var defT = g ? g.t : Math.max(1000000, Math.ceil(pl.t / 1000) * 1000),
        curM = todayISO().slice(0, 7),
        toM = tr.start && tr.start.slice(0, 7) >= curM ? tr.start.slice(0, 7) : S.year + '-12';
      bodyHtml =
        '<div class="card"><div class="card-header"><div><h2 class="card-title">Target Tabungan</h2><p class="card-sub">Hitung dana bulanan sebelum berangkat</p></div></div>' +
        '<form id="trip-goal-form" class="stack" style="gap:12px;" novalidate><div class="grid-3">' +
        '<div class="field"><label class="field-label" for="tg-t">Target Total (Rp)</label><input class="input mono" id="tg-t" type="text" inputmode="numeric" data-num-fmt="rp" value="' + fmtRpInputStr(String(defT)) + '" required/></div>' +
        '<div class="field"><label class="field-label" for="tg-s0">Sudah Terkumpul (Rp)</label><input class="input mono" id="tg-s0" type="text" inputmode="numeric" data-num-fmt="rp" value="' + fmtRpInputStr(String(g ? g.s0 || 0 : 0)) + '"/></div>' +
        '<div class="field"><label class="field-label" for="tg-link">Hubungkan ke Rincian?</label><select class="input" id="tg-link"><option value="1"' + (!g || g.link ? ' selected' : '') + '>Ya, hitung di Rincian</option><option value="0"' + (g && !g.link ? ' selected' : '') + '>Tidak, hanya pencatat</option></select></div></div>' +
        '<div class="grid-2"><div class="field"><label class="field-label" for="tg-from">Mulai Bulan</label><input class="input mono" id="tg-from" type="month" value="' + esc(g ? g.from : curM) + '"/></div><div class="field"><label class="field-label" for="tg-to">Target Bulan</label><input class="input mono" id="tg-to" type="month" value="' + esc(g ? g.to : toM) + '"/></div></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;">' + (g ? '<button type="button" class="btn btn-secondary" id="br-tg-cancel">Batal</button>' : '') + '<button type="submit" class="btn btn-primary">Simpan Target</button></div></form></div>';
    }
  }

  root.innerHTML =
    '<div class="card trip-head-card"><div class="card-header" style="margin-bottom:12px;"><div>' +
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
    '<button type="button" class="btn btn-secondary btn-sm" id="br-trip-back-list">← Semua Perjalanan</button>' +
    '<div class="yb-group">' + list.map(function (t) { return '<button type="button" class="yp' + (t.id === tr.id ? ' on' : '') + '" data-trip-pick="' + esc(t.id) + '">' + esc(t.name) + '</button>'; }).join('') + '</div></div>' +
    '<h2 class="card-title">' + esc(tr.name) + '</h2>' +
    '<p class="card-sub">' + (tr.start && tr.end ? fmtD(tr.start) + ' – ' + fmtD(tr.end) : 'Tanggal belum diisi') + (tr.cur && tr.rate ? ' · Kurs 1 ' + esc(tr.cur) + ' = Rp ' + tr.rate.toLocaleString('id-ID') : '') + '</p></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
    '<button type="button" class="btn btn-secondary btn-sm" id="br-trip-share">Bagikan</button>' +
    '<button type="button" class="btn btn-secondary btn-sm" id="br-trip-edit">Ubah</button>' +
    '<button type="button" class="btn btn-secondary btn-sm" style="color:var(--crimson);" id="br-trip-del">Hapus</button></div></div>' +
    '<div class="seg trip-subtabs" role="group" aria-label="Subtab Perjalanan">' +
    subTabs.map(function (st) { return '<button type="button" class="seg-btn' + (sub === st[0] ? ' active' : '') + '" data-triptab="' + st[0] + '" aria-pressed="' + (sub === st[0]) + '">' + st[1] + '</button>'; }).join('') +
    '</div></div>' + bodyHtml;

  initModernSelects(root);
  brSyncTripEqPrev();
  if (typeof tripBindNoteAutoGrow === 'function' && $('it-note')) {
    tripBindNoteAutoGrow($('it-note'), $('it-note-cnt'));
  }
  rkSyncSegPills(root.querySelector('.trip-subtabs'), !!BR_STATE._tripSubAnimate);
  BR_STATE._tripSubAnimate = false;
  if (typeof tripScheduleTruncationRefresh === 'function') {
    tripScheduleTruncationRefresh(root, function () { return BR_STATE.tripExpandedItems; });
  }
}

/* ==========================================================================
   OVERRIDES & UNIFIED BINDING
   ========================================================================== */
function applyTripVis() {
  var btnTrip = $('nav-btn-trip');
  if (btnTrip) btnTrip.hidden = false;
}
function tripShow() { applyTripVis(); }
function renderNav() { if (typeof syncSidebarBadges === 'function') syncSidebarBadges(); }
function syncNav() { if (typeof syncSidebarBadges === 'function') syncSidebarBadges(); }
function bindNav() {}
function bindRincian() {}
function bindJadwal() {}
function bindItems() {}
function bindQuickItem() {}
function bindYears() {}
function bindHeader() {}
function bindPrice() {}
function bindIo() {
  try {
    if (typeof claude !== 'undefined' && claude && claude.use) {
      claude.use('downloads').then(function (d) { DL = d; }).catch(function () {});
    }
  } catch (e) {}
}
function bindBackup() {}
function bindDiag() {}
function bindReminders() {}
function bindSkipRange() {}
function bindKas() {}
function bindSim() {}
function bindTrip() {}
function bindXl() {}
function bindQuickKas() {}
function renderAdj() {}

function modeUi() {
  var isTrip = typeof mode !== 'undefined' && mode === 'trip';
  document.querySelectorAll('#browser-shell .tab-panel').forEach(function (el) {
    var active = isTrip ? el.id === 'tab-trip' : el.id === 'tab-' + curTab;
    el.classList.toggle('active', active);
    el.hidden = !active;
  });
  var sbTrip = $('nav-btn-trip');
  if (sbTrip) sbTrip.classList.toggle('active', isTrip);
  document.querySelectorAll('#browser-shell .nav-btn[data-tab]').forEach(function (b) {
    b.classList.toggle('active', !isTrip && b.dataset.tab === curTab);
  });
  var mbMore = $('btn-mobile-more');
  if (mbMore) mbMore.classList.toggle('active', isTrip || curTab === 'sim');
}

function setMode(m) {
  var prevMode = typeof mode !== 'undefined' ? mode : 'rencana';
  mode = m;
  if (typeof remember === 'function') remember('rk-mode', m);
  if (m === 'trip') {
    if (prevMode !== 'trip') {
      BR_STATE.tripView = 'list';
      BR_STATE.tripEditItId = null;
      BR_STATE.tripEditBkId = null;
      BR_STATE.tripGoalEdit = false;
    }
    if (typeof autoTrip === 'function') autoTrip();
  }
  renderAll();
}

function brPopulateYrControls() {
  var yl = $('yl');
  if (yl && !yl.children.length) {
    var htmlY = '';
    for (var y = 2025; y <= 2032; y++) htmlY += '<option value="' + y + '"></option>';
    yl.innerHTML = htmlY;
  }
  var smSel = $('sm');
  if (smSel && !smSel.querySelector('option[value="0"]')) {
    smSel.innerHTML = MON.map(function (mName, idx) {
      return '<option value="' + idx + '">' + mName + '</option>';
    }).join('') + '<option value="auto" id="sm-auto">Otomatis</option>';
  }
  if ($('yr-sum')) $('yr-sum').textContent = S.year + ' · ' + MON[smEff()] + ' · ' + rp(+S.saldo || 0);
  if ($('year')) $('year').value = S.year;
  if ($('saldo')) $('saldo').value = (+S.saldo || 0).toLocaleString('id-ID');
  if (typeof smSyncUI === 'function') smSyncUI();
  if ($('sm')) syncModernSelect($('sm'));
}

function brOpenYrPanel() {
  brPopulateYrControls();
  brOpenModal('yr-panel');
}

function brMonthOptsHtml(selMonth) {
  var html = '';
  for (var m = 0; m < 12; m++) {
    html += '<option value="' + m + '"' + (m === selMonth ? ' selected' : '') + '>' + FULL_MON[m] + ' ' + S.year + '</option>';
  }
  return html;
}

function brMonthOptsFromList(months, selMonth, emptyLabel) {
  if (!months || !months.length) {
    return '<option value="" disabled selected>' + esc(emptyLabel || 'Tidak ada bulan tagihan tersisa') + '</option>';
  }
  return months.map(function (m) {
    return '<option value="' + m + '"' + (m === selMonth ? ' selected' : '') + '>' + FULL_MON[m] + ' ' + S.year + '</option>';
  }).join('');
}

function brShiftTargetMonths() {
  var sm = typeof smEff === 'function' ? smEff() : 0;
  var out = [];
  for (var m = Math.max(0, Math.min(11, sm)); m <= 11; m++) out.push(m);
  return out;
}

function brShiftOrigOptsHtml(dates, selIso) {
  if (!dates || !dates.length) {
    return '<option value="" disabled selected>Tidak ada tagihan aktif tersisa</option>';
  }
  return dates.map(function (ds) {
    var m = +ds.slice(5, 7) - 1, d = +ds.slice(8, 10), y = ds.slice(0, 4);
    var lbl = FULL_MON[m] + ' ' + y + ' (' + d + ' ' + MON[m] + ')';
    return '<option value="' + esc(ds) + '"' + (ds === selIso ? ' selected' : '') + '>' + esc(lbl) + '</option>';
  }).join('');
}

function brDefaultShiftOrig(dates, prefIso, prefMonth) {
  if (!dates || !dates.length) return '';
  if (prefIso && dates.indexOf(prefIso) >= 0) return prefIso;
  if (prefMonth != null) {
    var hit = dates.filter(function (ds) { return (+ds.slice(5, 7) - 1) === +prefMonth; })[0];
    if (hit) return hit;
  }
  return dates[0];
}

function brShiftFormDefaults(it, prefIso, mDef) {
  var dates = typeof rkEligibleBillDates === 'function' ? rkEligibleBillDates(it, +S.year) : [];
  var origDef = brDefaultShiftOrig(dates, prefIso, mDef);
  var effU = typeof effectiveCycle === 'function' ? effectiveCycle(it).unit : (it && it.unit);
  return {
    dates: dates,
    origDef: origDef,
    targetMonths: brShiftTargetMonths(),
    targetMDef: origDef ? (+origDef.slice(5, 7) - 1) : mDef,
    defD: origDef ? (+origDef.slice(8, 10)) : Math.min(28, +String((it && it.start) || '').slice(8, 10) || 15),
    showCascade: !!(it && it.unit !== 'sekali' && effU !== 'sekali')
  };
}

function brFieldFocusTarget(el) {
  if (!el) return null;
  return (el._mselect && el._mselect.querySelector('.mselect-trigger')) || el;
}

function brWireShiftSync(cfg) {
  var origSel = cfg && cfg.origSel, dayInp = cfg && cfg.dayInp, monthSel = cfg && cfg.monthSel;
  if (dayInp) dayInp.addEventListener('input', function () { dayInp.dataset.userEdited = '1'; });
  if (monthSel) monthSel.addEventListener('change', function () { monthSel.dataset.userEdited = '1'; });
  if (origSel) {
    origSel.addEventListener('change', function () {
      var v = String(origSel.value || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      if (dayInp && !dayInp.dataset.userEdited) dayInp.value = String(+v.slice(8, 10));
      if (monthSel && !monthSel.dataset.userEdited) {
        monthSel.value = String(+v.slice(5, 7) - 1);
        if (cfg.syncMs && typeof syncModernSelect === 'function') syncModernSelect(monthSel);
      }
    });
  }
}

function rkScenarioPreviewHtml(it, scen, params) {
  if (!it) return '';
  var p = params || {},
    y = +(p.y || (S && S.year)) || 2026,
    sm = typeof smEff === 'function' ? smEff() : 0,
    fromSm = Date.UTC(y, sm, 1),
    paidMap = (S && S.paid) || {},
    skipMap = (S && S.skip) || {};

  var clone = JSON.parse(JSON.stringify(it));
  clone.ch = Array.isArray(clone.ch) ? clone.ch : [];

  var changes = [];
  var m = p.m != null && p.m !== '' ? +p.m : sm;

  if (scen === 'change_price' || scen === 'temp_price') {
    var np = +p.np || 0;
    var mEnd = scen === 'temp_price' ? (p.mEnd != null && p.mEnd !== '' ? +p.mEnd : m) : m;
    if (np > 0 && (!isNaN(m)) && (scen !== 'temp_price' || mEnd >= m)) {
      var fromIso = y + '-' + pad2(m + 1) + '-01';
      var toIso = scen === 'temp_price' ? isoD(Date.UTC(y, mEnd + 1, 0)) : '';
      applyPriceChange(clone, fromIso, toIso, np);
      var beforeOccP = occ(it, y).filter(function (t) { return t >= fromSm && !skipMap[it.id + '|' + isoD(t)] && !paidMap[it.id + '|' + isoD(t)]; });
      beforeOccP.forEach(function (t) {
        var oldP = priceAt(it, t), newP = priceAt(clone, t);
        if (oldP !== newP) {
          changes.push({ label: fmtD(isoD(t)), before: rp(oldP), after: rp(newP), warn: newP > oldP });
        }
      });
    }
  } else if (scen === 'cycle') {
    var cycRes = brResolveCycleInput(p.cycleVal || 'tiap bulan', p.customN, p.customUnit);
    if (cycRes.error) {
      return (
        '<div class="scen-prev-sec"><div class="scen-prev-title">Yang berubah</div><div class="scen-prev-empty" style="color:var(--crimson);font-weight:600">' + esc(cycRes.error) + '</div></div>' +
        '<div class="scen-prev-sec"><div class="scen-prev-title">Jadwal selanjutnya</div><div class="scen-prev-chips"><span class="scen-prev-empty">Menunggu angka interval yang valid (1–1000).</span></div></div>'
      );
    }
    var beforeDesc = every(effectiveCycle(it));
    applyCycleChange(clone, cycRes.n, cycRes.unit);
    var afterDesc = every(clone);
    if (beforeDesc !== afterDesc) {
      changes.push({ label: 'Siklus tagihan', before: beforeDesc, after: afterDesc });
    }
  } else if (scen === 'shift') {
    var origIso = p.shiftOrig;
    if (!origIso) {
      var occInM = occ(it, y).filter(function (t) { return t >= fromSm && new Date(t).getUTCMonth() === m && !paidMap[it.id + '|' + isoD(t)] && !skipMap[it.id + '|' + isoD(t)]; })[0];
      origIso = occInM ? isoD(occInM) : '';
    }
    if (origIso) {
      var shRes = applyScheduleShift(clone, {
        origIso: origIso,
        targetMonth: m,
        targetDay: p.shiftDay,
        year: y,
        cascade: !!p.shiftCascade,
        paidMap: paidMap,
        skipMap: skipMap
      });
      if (shRes.error) {
        return (
          '<div class="scen-prev-sec"><div class="scen-prev-title">Yang berubah</div><div class="scen-prev-empty" style="color:var(--crimson);font-weight:600">' + esc(shRes.error) + '</div></div>' +
          '<div class="scen-prev-sec"><div class="scen-prev-title">Jadwal selanjutnya</div><div class="scen-prev-chips"><span class="scen-prev-empty">Sesuaikan tanggal atau bulan tujuan.</span></div></div>'
        );
      }
      if (!shRes.noop) {
        changes.push({
          label: shRes.cascade ? 'Jadwal seterusnya' : 'Geser 1 tagihan',
          before: fmtD(shRes.origIso),
          after: fmtD(shRes.newIso) + (shRes.clamped ? ' (akhir bulan)' : '')
        });
        if (shRes.cascade) {
          var horizonMs = Date.UTC(y + 3, 11, 31);
          var nextOld = series(it, horizonMs).filter(function (t) { return isoD(t) > shRes.origIso; })[0];
          var nextNew = series(clone, horizonMs).filter(function (t) { return isoD(t) > shRes.newIso; })[0];
          if (nextOld && nextNew && isoD(nextOld) !== isoD(nextNew)) {
            changes.push({ label: 'Tagihan berikutnya', before: fmtD(isoD(nextOld)), after: fmtD(isoD(nextNew)) });
          }
        }
      }
    }
  } else if (scen === 'stop') {
    if (!isNaN(m)) {
      clone.end = isoD(Date.UTC(y, m, 0));
      clone.cnt = 0;
      var stopStartIso = y + '-' + pad2(m + 1) + '-01';
      occ(it, y).forEach(function (t) {
        var ds = isoD(t);
        if (ds >= stopStartIso && !skipMap[it.id + '|' + ds]) {
          changes.push({ label: fmtD(ds), before: rp(priceAt(it, t)), after: 'Dihapus', isStop: true });
        }
      });
    }
  } else {
    changes.push({ label: 'Pengaturan per tanggal', before: 'Klik chip tanggal', after: 'Lunas / Belum / Lewati' });
  }

  var futDates = series(clone, Date.UTC(y + 1, 11, 31)).filter(function (t) {
    if (t < fromSm) return false;
    var k = it.id + '|' + isoD(t);
    return !skipMap[k];
  });
  var unpaidFut = futDates.filter(function (t) { return !paidMap[it.id + '|' + isoD(t)]; });
  var nextList = (unpaidFut.length ? unpaidFut : futDates).slice(0, 4);

  var chHtml = changes.length
    ? changes.slice(0, 4).map(function (ch) {
        return '<div class="scen-prev-row"><span>' + esc(ch.label) + '</span><span class="scen-prev-diff"><span class="old">' + esc(ch.before) + '</span> → <strong class="' + (ch.isStop ? 'stop' : 'new') + '">' + esc(ch.after) + '</strong></span></div>';
      }).join('') + (changes.length > 4 ? '<div class="scen-prev-more">+' + (changes.length - 4) + ' jadwal lainnya</div>' : '')
    : '<div class="scen-prev-empty">Belum ada perbedaan dari jadwal saat ini.</div>';

  var nextHtml = nextList.length
    ? nextList.map(function (t) {
        var ds = isoD(t), k = it.id + '|' + ds, pr = priceAt(clone, t);
        var isP = !!paidMap[k];
        return '<span class="scen-prev-chip' + (isP ? ' is-paid' : '') + '">' + esc(fmtD(ds)) + ' · <strong>' + esc(rp(pr)) + '</strong>' + (isP ? ' ✓' : '') + '</span>';
      }).join('')
    : '<span class="scen-prev-empty">Tidak ada jadwal tersisa setelah ' + esc(fmtD(clone.end || (y + '-12-31'))) + '.</span>';

  return (
    '<div class="scen-prev-sec"><div class="scen-prev-title">Yang berubah</div>' + chHtml + '</div>' +
    '<div class="scen-prev-sec"><div class="scen-prev-title">Jadwal selanjutnya</div><div class="scen-prev-chips">' + nextHtml + '</div></div>'
  );
}

function brUpdateScenarioPreview(it) {
  var prevEl = $('scen-preview');
  if (!prevEl || !it) return;
  var scen = BR_STATE.scenType || 'change_price';
  if ((scen === 'cycle' || scen === 'shift') && $('ms-err')) $('ms-err').textContent = '';
  var mEl = $('scen-month'), mEndEl = $('scen-month-end'), pEl = $('scen-new-price'), cyEl = $('scen-cycle-val'), cnEl = $('scen-cycle-custom-n'), cuEl = $('scen-cycle-custom-unit'), sdEl = $('scen-shift-day'), soEl = $('scen-shift-orig'), scEl = $('scen-shift-cascade');
  if (scen === 'shift') {
    [soEl, sdEl, mEl].forEach(function (el) {
      if (el) el.classList.remove('rk-input-error', 'rk-error-shake');
      var tr = brFieldFocusTarget(el);
      if (tr) tr.classList.remove('rk-input-error', 'rk-error-shake');
    });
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

function brRenderScenarioFields(scen, it) {
  if (!it) it = item(BR_STATE.scenItemId) || (S.items && S.items[0]);
  if (scen === 'stop') scen = 'change_price';
  var box = $('scen-editor-fields');
  if (!box || !it) return;
  var rules = rkScenarioRules(it, +S.year);
  var rule = rules[scen] || { allowed: true, reason: '' };
  var eligibleMonths = rkEligibleBillMonths(it, +S.year);
  var mReq = BR_STATE.scenMonth != null ? BR_STATE.scenMonth : Math.max(smEff(), Math.min(11, +todayISO().slice(5, 7) - 1));
  var mDef = eligibleMonths.indexOf(mReq) >= 0 ? mReq : (eligibleMonths.length ? eligibleMonths[0] : mReq);
  var mEndDef = eligibleMonths.length ? eligibleMonths[eligibleMonths.length - 1] : mDef;
  var effPrice = priceAt(it, typeof rkFirstOccInMonth === 'function' ? rkFirstOccInMonth(it, +S.year, mDef) : Date.UTC(+S.year, mDef, 15));
  var mOptsHtml = brMonthOptsFromList(eligibleMonths, mDef);
  var mEndOptsHtml = brMonthOptsFromList(eligibleMonths, mEndDef);

  if (!rule.allowed) {
    box.innerHTML = '<div style="font-size:0.82rem; color:var(--text-muted);">' + esc(rule.reason || 'Mode ini tidak tersedia untuk item ini.') + '</div>';
  } else if (scen === 'change_price') {
    box.innerHTML =
      '<div class="grid-2"><div class="field"><label class="field-label" for="scen-new-price">Harga Baru (Rp)</label>' +
      '<input class="input mono" id="scen-new-price" type="text" inputmode="numeric" data-num-fmt="rp" value="' + fmtRpInputStr(String(effPrice || 0)) + '" /></div>' +
      '<div class="field"><label class="field-label" for="scen-month">Pada Bulan</label><select class="input" id="scen-month">' + mOptsHtml + '</select></div></div>';
  } else if (scen === 'temp_price') {
    box.innerHTML =
      '<div class="grid-3"><div class="field"><label class="field-label" for="scen-new-price">Harga Promo (Rp)</label>' +
      '<input class="input mono" id="scen-new-price" type="text" inputmode="numeric" data-num-fmt="rp" value="' + fmtRpInputStr(String(effPrice || 0)) + '" /></div>' +
      '<div class="field"><label class="field-label" for="scen-month">Dari Bulan</label><select class="input" id="scen-month">' + mOptsHtml + '</select></div>' +
      '<div class="field"><label class="field-label" for="scen-month-end">Sampai Bulan</label><select class="input" id="scen-month-end">' + mEndOptsHtml + '</select></div></div>';
  } else if (scen === 'cycle') {
    var effBr = effectiveCycle(it);
    var curCyc = brCoreToCycle(effBr);
    var cDef = brCustomCycleDefaults(effBr, curCyc !== 'custom');
    box.innerHTML =
      '<div class="field"><label class="field-label" for="scen-cycle-val">Siklus Baru</label><select class="input" id="scen-cycle-val">' +
      '<option value="tiap bulan"' + (curCyc === 'tiap bulan' ? ' selected' : '') + '>Tiap 1 bulan</option>' +
      '<option value="tiap 28 hari"' + (curCyc === 'tiap 28 hari' ? ' selected' : '') + '>Tiap 28 hari</option>' +
      '<option value="sekali saja"' + (curCyc === 'sekali saja' ? ' selected' : '') + '>Sekali saja</option>' +
      '<option value="tiap tahun"' + (curCyc === 'tiap tahun' ? ' selected' : '') + '>Tiap 1 tahun</option>' +
      '<option value="custom"' + (curCyc === 'custom' ? ' selected' : '') + '>Custom</option></select></div>' +
      '<div class="field custom-cycle-box" id="scen-cycle-custom-row"' + (curCyc === 'custom' ? '' : ' hidden') + '>' +
      '<label class="field-label" for="scen-cycle-custom-n">Interval Siklus Custom</label>' +
      '<div class="custom-cycle-row"><span class="custom-cycle-prefix" aria-hidden="true">Tiap</span>' +
      '<input class="input mono custom-cycle-num" id="scen-cycle-custom-n" type="number" inputmode="numeric" min="1" max="1000" step="1" placeholder="5" value="' + esc(cDef.n) + '" aria-label="Jumlah interval siklus" />' +
      '<select class="input custom-cycle-unit" id="scen-cycle-custom-unit" aria-label="Satuan siklus">' + brCustomUnitOptionsHtml(cDef.unit) + '</select>' +
      '</div></div>';
  } else if (scen === 'shift') {
    var shDef = brShiftFormDefaults(it, BR_STATE.scenIso, mDef);
    box.innerHTML =
      '<div class="field"><label class="field-label" for="scen-shift-orig">Tagihan yang digeser</label>' +
      '<select class="input" id="scen-shift-orig">' + brShiftOrigOptsHtml(shDef.dates, shDef.origDef) + '</select></div>' +
      '<div class="grid-2"><div class="field"><label class="field-label" for="scen-shift-day">Geser ke Tanggal (1–31)</label>' +
      '<input class="input mono" id="scen-shift-day" type="number" inputmode="numeric" min="1" max="31" value="' + shDef.defD + '" /></div>' +
      '<div class="field"><label class="field-label" for="scen-month">Ke Bulan</label><select class="input" id="scen-month">' + brMonthOptsFromList(shDef.targetMonths, shDef.targetMDef) + '</select></div></div>' +
      (shDef.showCascade
        ? '<label class="scen-shift-cascade-row" for="scen-shift-cascade"><input type="checkbox" id="scen-shift-cascade" />' +
          '<span class="scen-shift-cascade-txt"><strong>Ikut geser jadwal seterusnya</strong><small>Tanggal tujuan menjadi acuan siklus berikutnya</small></span></label>'
        : '');
  } else if (scen === 'stop') {
    box.innerHTML = '<div class="field"><label class="field-label" for="scen-month">Berhenti bayar mulai</label><select class="input" id="scen-month">' + mOptsHtml + '</select></div>';
  } else {
    box.innerHTML = '<div style="font-size:0.82rem; color:var(--text-secondary);">Klik chip tanggal di tabel Jadwal untuk menandai Lunas, Belum, atau Dilewati satu per satu.</div>';
  }
  BR_STATE.scenType = scen;
  box.dataset.activeScen = scen;
  if ($('ms-err')) $('ms-err').textContent = '';
  var saveBtn = $('btn-save-scenario');
  if (saveBtn) {
    var needMonth = scen === 'change_price' || scen === 'temp_price' || scen === 'shift' || scen === 'stop';
    saveBtn.disabled = !rule.allowed || (needMonth && !eligibleMonths.length);
  }
  initModernSelects(box);
  if (rule.allowed && scen === 'cycle') {
    var scCycSel = $('scen-cycle-val');
    if (scCycSel) {
      scCycSel.addEventListener('change', function () {
        brSyncCustomCycleVisibility({
          sel: scCycSel,
          row: $('scen-cycle-custom-row'),
          nEl: $('scen-cycle-custom-n'),
          uEl: $('scen-cycle-custom-unit'),
          errEl: $('ms-err'),
          syncMs: true
        });
      });
    }
  }
  if (rule.allowed && (scen === 'change_price' || scen === 'temp_price')) {
    var pInp = $('scen-new-price'), mSel = $('scen-month');
    if (pInp && mSel) {
      pInp.addEventListener('input', function () { pInp.dataset.userEdited = '1'; });
      mSel.addEventListener('change', function () {
        if (pInp.dataset.userEdited) return;
        var mv = +mSel.value;
        if (!isNaN(mv)) setRpVal(pInp, priceAt(it, typeof rkFirstOccInMonth === 'function' ? rkFirstOccInMonth(it, +S.year, mv) : Date.UTC(+S.year, mv, 15)));
      });
    }
  }
  if (rule.allowed && scen === 'shift') {
    brWireShiftSync({ origSel: $('scen-shift-orig'), dayInp: $('scen-shift-day'), monthSel: $('scen-month'), syncMs: true });
  }
  box.querySelectorAll('input, select').forEach(function (el) {
    el.addEventListener('input', function () { brUpdateScenarioPreview(it); });
    el.addEventListener('change', function () { brUpdateScenarioPreview(it); });
  });
  brUpdateScenarioPreview(it);
}

function brOpenScenarioModal(itemId, iso) {
  var it = item(itemId) || (S.items && S.items[0]);
  if (!it) return toast('Belum ada item.');
  BR_STATE.scenItemId = it.id;
  BR_STATE.scenIso = iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : '';
  BR_STATE.scenMonth = iso && iso.length >= 7 ? (+iso.slice(5, 7) - 1) : Math.max(smEff(), Math.min(11, +todayISO().slice(5, 7) - 1));
  if ($('ms-title')) $('ms-title').textContent = 'Ubah Harga / Jadwal — ' + it.name;
  var rules = rkScenarioRules(it, +S.year);
  var order = ['change_price', 'temp_price', 'shift', 'cycle', 'manual'];
  var firstAllowed = order.filter(function (k) { return rules[k] && rules[k].allowed; })[0] || 'manual';
  document.querySelectorAll('#scenario-cards-grid .scen-card').forEach(function (c) {
    var sc = c.dataset.scen;
    var r = rules[sc] || { allowed: true, reason: '' };
    var subEl = c.querySelector('.card-sub');
    if (subEl && !c.dataset.defSub) c.dataset.defSub = subEl.textContent;
    c.disabled = !r.allowed;
    c.classList.toggle('is-disabled', !r.allowed);
    c.setAttribute('aria-disabled', String(!r.allowed));
    if (subEl) subEl.textContent = !r.allowed && r.reason ? r.reason : (c.dataset.defSub || '');
    c.classList.toggle('active', sc === firstAllowed);
  });
  brRenderScenarioFields(firstAllowed, it);
  brOpenModal('modal-scenario');
}
function openPm(itemId, iso) { brOpenScenarioModal(itemId, iso); }

function brSaveScenario() {
  var it = item(BR_STATE.scenItemId);
  if (!it) return;
  var scen = (BR_STATE.scenType === 'stop' ? 'change_price' : BR_STATE.scenType) || 'change_price',
    rules = rkScenarioRules(it, +S.year),
    rule = rules[scen] || { allowed: true, reason: '' },
    mEl = $('scen-month'), m = mEl ? +mEl.value : smEff(),
    y = +S.year,
    setErr = function (msg) { if ($('ms-err')) $('ms-err').textContent = msg; };
  setErr('');
  if (scen === 'manual') { brCloseModal('modal-scenario'); return; }
  if (!rule.allowed) return setErr(rule.reason || 'Mode ini tidak tersedia untuk item ini.');
  it.ch = it.ch || [];
  if (scen === 'change_price' || scen === 'temp_price') {
    if (mEl && mEl.value === '') return setErr('Tidak ada bulan tagihan aktif tersisa.');
    var np = getRpVal('scen-new-price');
    if (!(np > 0)) { rkShakeInvalid($('scen-new-price')); return setErr('Isi nominal harga baru yang valid.'); }
    var fromIso = y + '-' + pad2(m + 1) + '-01';
    var toIso = '';
    if (scen === 'temp_price') {
      var mEnd = $('scen-month-end') ? +$('scen-month-end').value : m;
      if (mEnd < m) { rkShakeInvalid($('scen-month-end')); return setErr('Bulan akhir promo tidak boleh sebelum bulan mulai.'); }
      toIso = isoD(Date.UTC(y, mEnd + 1, 0));
    }
    applyPriceChange(it, fromIso, toIso, np);
  } else if (scen === 'cycle') {
    var cycRes = brResolveCycleEl('scen-cycle-val', 'scen-cycle-custom-n', 'scen-cycle-custom-unit', 'tiap bulan');
    if (cycRes.error) {
      rkShakeInvalid(brCycleErrTarget(cycRes.field, cycRes.nEl, cycRes.uEl));
      return setErr(cycRes.error);
    }
    applyCycleChange(it, cycRes.n, cycRes.unit);
  } else if (scen === 'shift') {
    if (mEl && mEl.value === '') return setErr('Tidak ada bulan tagihan aktif tersisa.');
    var shOrigEl = $('scen-shift-orig'), shDayEl = $('scen-shift-day'), shCasEl = $('scen-shift-cascade');
    var shRes = applyScheduleShift(it, {
      origIso: shOrigEl ? shOrigEl.value : '',
      targetMonth: m,
      targetDay: shDayEl ? shDayEl.value : '',
      year: y,
      cascade: !!(shCasEl && shCasEl.checked),
      paidMap: S.paid || {},
      skipMap: S.skip || {}
    });
    if (shRes.error) {
      var shErrTarget = shRes.field === 'month' ? mEl : shRes.field === 'orig' ? shOrigEl : shDayEl;
      rkShakeInvalid(brFieldFocusTarget(shErrTarget));
      return setErr(shRes.error);
    }
    if (!shRes.noop && typeof moveStatusExact === 'function') {
      moveStatusExact(it.id, [[shRes.origIso, shRes.newIso]], [S.paid, S.skip], [S.real || {}]);
    }
  } else if (scen === 'stop') {
    if (mEl && mEl.value === '') return setErr('Tidak ada bulan tagihan aktif tersisa.');
    it.end = isoD(Date.UTC(y, m, 0));
    it.cnt = 0;
  }
  save(); renderAll(); brCloseModal('modal-scenario'); toast('Jadwal ' + it.name + ' diperbarui');
}

function brRenderLgModal() {
  var u = typeof sbUser !== 'undefined' ? sbUser : null,
    loginPane = $('lg-login-pane'),
    acctPane = $('lg-account-pane');
  if (!loginPane || !acctPane) return;
  if ($('lm')) $('lm').textContent = '';
  if (u) {
    loginPane.hidden = true;
    acctPane.hidden = false;
    var du = typeof rkDisplayUser === 'function' ? rkDisplayUser(u) : { name: 'Pengguna', initial: 'P' };
    acctPane.innerHTML =
      '<div class="upcoming-item" style="background:var(--emerald-soft);border-color:var(--emerald-border);">' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
      '<div class="av-circle" style="background:linear-gradient(135deg,var(--accent),#0D7A52);color:#fff;border:none;width:42px;height:42px;">' + esc(du.initial || 'U') + '</div>' +
      '<div><div style="font-weight:700;font-size:0.95rem;">' + esc(du.name) + '</div>' +
      '<div style="font-size:0.78rem;color:var(--text-secondary);">' + esc(u.email || 'Tersinkron') + '</div></div></div>' +
      '<span class="badge badge-emerald">☁ Tersinkron</span></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">' +
      '<button type="button" class="btn btn-crimson btn-sm" id="br-btn-signout">Keluar dari Akun</button></div>';
  } else {
    acctPane.hidden = true;
    loginPane.hidden = false;
    if (typeof sb === 'undefined' || !sb) {
      if ($('lm')) $('lm').textContent = 'Mode lokal aktif. Isi SB_URL & SB_KEY di js/config.js untuk sinkronisasi cloud Supabase.';
    }
  }
}

function syncDeskTripBudgetWrap() {
  var sel = $('kp-use-budget'), wrap = $('kp-budget-wrap');
  if (!sel || !wrap) return;
  var isUse = sel.value === '1';
  wrap.style.display = isUse ? 'flex' : 'none';
  var fld = sel.closest ? sel.closest('.field') : null;
  if (fld) fld.style.gridColumn = isUse ? '' : '1 / -1';
}

function brRenderTripFxsEditor() {
  if (typeof tripRenderFxsEditorUi === 'function') {
    tripRenderFxsEditorUi($('kp-multi-cur'), $('kp-fxs-wrap'), $('kp-fxs-list'), $('kp-fxs-add'), !!BR_STATE.tripFxsEnabled, BR_STATE.tripFxsDraft || []);
  }
}

function brOpenTripMetaModal(isEdit) {
  var tr = isEdit ? tp() : null;
  BR_STATE.tripModalMode = tr ? 'edit' : 'new';
  BR_STATE.tripEditId = tr ? tr.id : null;
  if ($('kpt-title')) $('kpt-title').textContent = tr ? 'Ubah Perjalanan' : 'Perjalanan Baru';
  if ($('kp-name')) $('kp-name').value = tr ? tr.name : '';
  BR_STATE.inlineDates.kpStart = (tr && tr.start) || todayISO();
  BR_STATE.inlineDates.kpEnd = (tr && tr.end) || addDaysISO(todayISO(), 4);
  if ($('kp-start-lbl')) $('kp-start-lbl').textContent = brFmtShortIndo(BR_STATE.inlineDates.kpStart) + ' ' + BR_STATE.inlineDates.kpStart.slice(0, 4);
  if ($('kp-end-lbl')) $('kp-end-lbl').textContent = brFmtShortIndo(BR_STATE.inlineDates.kpEnd) + ' ' + BR_STATE.inlineDates.kpEnd.slice(0, 4);
  if ($('kp-use-budget')) { $('kp-use-budget').value = tr && tr.budget ? '1' : '0'; syncModernSelect('kp-use-budget'); }
  syncDeskTripBudgetWrap();
  if ($('kp-budget')) setRpVal('kp-budget', tr && tr.budget ? tr.budget : '');
  if ($('kp-cur')) $('kp-cur').value = tr ? (tr.cur || '') : '';
  if ($('kp-rate')) $('kp-rate').value = tr && tr.rate ? tr.rate : '';
  BR_STATE.tripFxsEnabled = !!(tr && typeof tripMultiCurOn === 'function' && tripMultiCurOn(tr));
  BR_STATE.tripFxsDraft = (tr && Array.isArray(tr.fxs))
    ? tr.fxs.map(function (f) { return { c: f.c || '', r: f.r || 0, origC: f.c || '' }; })
    : [];
  if ($('kp-fxs-err')) $('kp-fxs-err').textContent = '';
  brRenderTripFxsEditor();
  brSyncRateReadHints();
  brOpenModal('modal-trip-form');
}

function brOpenChipPopover(chipBtn) {
  var pop = $('chip-popover');
  if (!pop || !chipBtn) return;
  var itId = chipBtn.getAttribute('data-chip-it'),
    iso = chipBtn.getAttribute('data-chip-iso'),
    pr = +chipBtn.getAttribute('data-chip-pr') || 0,
    it = item(itId);
  if (!it) return;
  var k = it.id + '|' + iso;
  BR_STATE.chipCtx = { itemId: it.id, iso: iso, key: k };
  if ($('cp-title')) $('cp-title').textContent = it.name + ' · ' + fmtD(iso);
  if ($('cp-sub')) $('cp-sub').textContent = rp(pr) + ' · ' + (S.skip[k] ? 'Dilewati' : S.paid[k] ? 'Sudah dibayar' : 'Belum dibayar');
  var r = chipBtn.getBoundingClientRect();
  if (typeof window !== 'undefined') {
    var popW = 246, popH = 198,
      left = Math.min(Math.max(12, window.innerWidth - popW - 12), Math.max(12, r.left - 40)),
      top = r.bottom + 8 + popH > window.innerHeight ? Math.max(12, r.top - popH - 8) : Math.max(12, r.bottom + 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  pop.classList.add('open');
}

function brBindEvents() {
  brSanitizeItems();
  var sh = $('browser-shell');
  if (!sh || sh._brBound) return;
  sh._brBound = true;

  initModernSelects(sh);
  brUpdateQuickParsePreview();
  brRenderLgModal();

  // Populate quick-tx categories
  var qCat = $('qtx-cat');
  if (qCat) {
    qCat.innerHTML = KAS_OUT.concat(KAS_IN).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    syncModernSelect(qCat);
  }

  // Year pills (#yb) & Dialog "+" (#yr-panel)
  brPopulateYrControls();
  if ($('sm')) {
    $('sm').onchange = function () {
      setStartMonth(this.value === 'auto' ? 'auto' : +this.value);
      rkAnimateRincianKpis(true);
      rkAnimateChartOnly($('cashflow-chart-wrap'));
      rkAnimateChartOnly($('bar-chart-wrap'));
      rkAnimateChartOnly($('jar-main-stage'));
    };
  }
  if ($('saldo')) {
    $('saldo').onchange = function () {
      S.saldo = parseRp(this.value);
      this.value = S.saldo.toLocaleString('id-ID');
      save();
      renderAll();
      rkAnimateRincianKpis(true);
      rkAnimateChartOnly($('cashflow-chart-wrap'));
    };
  }
  if ($('yb')) {
    $('yb').onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.y) {
        switchYear(+b.dataset.y);
        rkAnimateRincianKpis(true);
        rkAnimateChartOnly($('cashflow-chart-wrap'));
        rkAnimateChartOnly($('bar-chart-wrap'));
        rkAnimateChartOnly($('jar-main-stage'));
        return;
      }
      if (b.dataset.dy) {
        var yy = S.year;
        var delMsg = typeof rkBuildDeleteYearConfirmHtml === 'function'
          ? rkBuildDeleteYearConfirmHtml(ALL, yy)
          : ('Hapus tahun <b>' + yy + '</b> beserta ' + S.items.length + ' item dan status pembayarannya?');
        askConfirm(delMsg, delYear, 'Ya, hapus tahun');
      }
    };
  }
  if ($('yr-btn')) {
    $('yr-btn').onclick = function (e) { e.stopPropagation(); brOpenYrPanel(); };
  }
  if ($('yr-close')) {
    $('yr-close').onclick = function () { brCloseModal('yr-panel'); };
  }
  if ($('yr-done')) {
    $('yr-done').onclick = function () {
      var v = parseInt($('year') ? $('year').value : S.year, 10);
      if (!(v >= 1900 && v <= 2200)) { rkShakeInvalid($('year')); return toast('Tahun harus antara 1900 dan 2200'); }
      var salVal = $('saldo') ? getRpVal('saldo') : (+S.saldo || 0);
      var smVal = $('sm') ? $('sm').value : String(smEff());
      if (v !== +S.year) switchYear(v);
      S.saldo = salVal;
      setStartMonth(smVal === 'auto' ? 'auto' : +smVal);
      rkAnimateRincianKpis(true);
      rkAnimateChartOnly($('cashflow-chart-wrap'));
      rkAnimateChartOnly($('bar-chart-wrap'));
      rkAnimateChartOnly($('jar-main-stage'));
      brCloseModal('yr-panel');
      toast('Profil tahun ' + S.year + ' disimpan');
    };
  }

  // Backup (#bk, #fi) & Excel Trip Import (#xlf)
  if ($('bk')) {
    $('bk').onclick = function () {
      if (alatMenu) alatMenu.classList.remove('open');
      if ($('xm')) $('xm').textContent = '';
      brOpenModal('modal-backup');
    };
  }
  if ($('fi')) {
    $('fi').onchange = function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { if (typeof doImport === 'function') doImport(rd.result); };
      rd.onerror = function () { toast('Gagal membaca file. Pastikan file valid dan tidak rusak.'); };
      rd.readAsText(f);
      this.value = '';
    };
  }
  if ($('xlf')) {
    $('xlf').onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f || typeof loadXlsx !== 'function' || typeof xlParse !== 'function') return;
      loadXlsx().then(function (X) {
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var d = xlParse(X.read(fr.result, { type: 'array', cellDates: true }));
            if (d.error) return toast(d.error);
            if (!d.it.length && !d.bk.length) return toast('Format Excel tidak dikenali. Unduh Template Excel terlebih dahulu.');
            var base = (f.name || 'Perjalanan').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 30) || 'Perjalanan Impor';
            if (d.fx || d.cur) {
              BR_STATE.xlPending = d;
              if ($('br-xl-summary')) $('br-xl-summary').textContent = typeof xlSummaryText === 'function' ? xlSummaryText(d) : (d.it.length + ' kegiatan, ' + d.bk.length + ' pemesanan.');
              if ($('br-xl-name')) $('br-xl-name').value = base;
              if ($('br-xl-cur')) $('br-xl-cur').value = d.cur || (d.fx ? 'JPY' : '');
              if ($('br-xl-rate')) $('br-xl-rate').value = '';
              if ($('br-xl-err')) $('br-xl-err').textContent = '';
              brSyncRateReadHints();
              brOpenModal('modal-trip-xl');
              if ($('br-xl-rate')) { try { $('br-xl-rate').focus(); } catch (err) {} }
              return;
            }
            var built = typeof xlBuildProfile === 'function'
              ? xlBuildProfile(d, base, '', 0)
              : (function () {
                  var nm = base, k = 2;
                  while (trips().some(function (x) { return x.name.toLowerCase() === nm.toLowerCase(); })) nm = base.slice(0, 26) + ' (' + k++ + ')';
                  var id0 = 'p' + Date.now().toString(36), re = function (a, p) { return a.map(function (x) { return Object.assign({}, x, { id: kid(p) }); }); };
                  return { id: id0, profile: { id: id0, name: nm, saldo: 0, link: false, start: d.start, end: d.end, budget: 0, cur: '', rate: 0, dt: d.dt, tx: [], it: re(d.it, 'i'), bk: re(d.bk, 'b'), lk: re(d.lk, 'l'), ck: [], note: '', goal: null } };
                })();
            var id = built.id, nm = built.profile.name;
            ALL.kas.pr[id] = built.profile;
            save(); setMode('trip'); setTrip(id); BR_STATE.tripView = 'detail'; BR_STATE.tripSubTab = 'ring'; renderAll();
            toast('Perjalanan "' + nm + '" diimpor (' + d.it.length + ' kegiatan, ' + d.bk.length + ' pemesanan)' + (typeof tripImportOfflineNote === 'function' ? tripImportOfflineNote() : ''));
          } catch (err) { toast('File Excel tidak dapat dibaca. Pastikan format sesuai template.'); }
        };
        fr.readAsArrayBuffer(f);
      }).catch(function (err) { toast((err && err.message) || 'Gagal memuat pembaca Excel.'); });
    };
  }

  // Scenario modal (#modal-scenario)
  document.querySelectorAll('#scenario-cards-grid .scen-card').forEach(function (c) {
    c.addEventListener('click', function () {
      if (c.disabled || c.classList.contains('is-disabled')) return;
      document.querySelectorAll('#scenario-cards-grid .scen-card').forEach(function (x) { x.classList.remove('active'); });
      c.classList.add('active');
      brRenderScenarioFields(c.dataset.scen);
    });
  });
  if ($('btn-save-scenario')) $('btn-save-scenario').onclick = brSaveScenario;

  // Sidebar collapse & Trip nav & Account shortcut
  if ($('sb-toggle')) {
    var sbInitCol = document.body.classList.contains('sidebar-collapsed');
    $('sb-toggle').setAttribute('aria-expanded', String(!sbInitCol));
    if (document.body.classList.contains('sb-init-no-anim')) {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            document.body.classList.remove('sb-init-no-anim');
          });
        });
      } else {
        document.body.classList.remove('sb-init-no-anim');
      }
    }
    $('sb-toggle').onclick = function () {
      var col = document.body.classList.toggle('sidebar-collapsed');
      $('sb-toggle').setAttribute('aria-expanded', String(!col));
      try { localStorage.setItem('rk-sb-collapsed', col ? '1' : '0'); } catch (e) {}
    };
  }
  if ($('sb-brand-btn')) {
    $('sb-brand-btn').onclick = function () {
      if (typeof navGo === 'function') navGo('rincian');
      else if (typeof tab === 'function') tab('rincian');
    };
  }
  if ($('nav-btn-trip')) {
    $('nav-btn-trip').onclick = function () { setMode(mode === 'trip' ? 'rencana' : 'trip'); };
  }

  // Dropdown hover sliding pill (#12) for desktop pointer devices
  if (!sh._ddHoverBound) {
    sh._ddHoverBound = true;
    var hoverSelector = '.mselect-opt, .alat-item, .chip-pop-btn';
    sh.addEventListener('pointerover', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var itemEl = e.target && e.target.closest ? e.target.closest(hoverSelector) : null;
      if (!itemEl) return;
      var menuEl = itemEl.closest('.mselect-menu, .alat-menu, .chip-popover');
      if (!menuEl || itemEl.offsetHeight <= 0) return;
      var pill = menuEl.querySelector(':scope > .dd-hover-pill');
      if (!pill) {
        pill = document.createElement('span');
        pill.className = 'dd-hover-pill';
        pill.setAttribute('aria-hidden', 'true');
        menuEl.insertBefore(pill, menuEl.firstChild);
      }
      pill.style.height = itemEl.offsetHeight + 'px';
      pill.style.transform = 'translate3d(0, ' + itemEl.offsetTop + 'px, 0)';
      pill.style.opacity = '1';
    });
    sh.addEventListener('pointerout', function (e) {
      var menuEl = e.target && e.target.closest ? e.target.closest('.mselect-menu, .alat-menu, .chip-popover') : null;
      if (!menuEl) return;
      if (e.relatedTarget && menuEl.contains(e.relatedTarget)) return;
      var pill = menuEl.querySelector(':scope > .dd-hover-pill');
      if (pill) pill.style.opacity = '0';
    });
    document.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp || inp.type !== 'checkbox') return;
      var wrap = inp.closest('.rk-check');
      if (wrap && !rkIsReducedMotion()) {
        wrap.classList.remove('is-popping');
        void wrap.offsetWidth;
        wrap.classList.add('is-popping');
        clearTimeout(wrap._popT);
        wrap._popT = setTimeout(function () { wrap.classList.remove('is-popping'); }, 260);
      }
      if (inp.checked && !rkIsReducedMotion()) {
        var row = inp.closest('.list-row, .upcoming-item, tr');
        if (row) {
          row.classList.remove('is-paid-flash');
          void row.offsetWidth;
          row.classList.add('is-paid-flash');
          clearTimeout(row._flT);
          row._flT = setTimeout(function () { row.classList.remove('is-paid-flash'); }, 620);
        }
      }
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', function () { rkSyncSegPills(document, false); }, { passive: true });
    }
  }

  // Alat menu popover
  var alatBtn = $('alat-btn'), alatMenu = $('alat-menu');
  if (alatBtn && alatMenu) {
    alatMenu.hidden = false;
    alatBtn.onclick = function (e) {
      e.stopPropagation();
      alatMenu.hidden = false;
      if ($('notif-popover')) {
        $('notif-popover').classList.remove('open');
        if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      }
      if ($('chip-popover')) $('chip-popover').classList.remove('open');
      var open = alatMenu.classList.toggle('open');
      alatBtn.setAttribute('aria-expanded', String(open));
      if (open && alatBtn.getBoundingClientRect) {
        var br = alatBtn.getBoundingClientRect();
        var vw = window.innerWidth || 1280;
        var vh = window.innerHeight || 800;
        var mw = alatMenu.offsetWidth || 248;
        var mh = alatMenu.offsetHeight || 340;
        var leftPos = br.right + 8 + mw <= vw - 12 ? br.right + 8 : Math.max(12, br.left);
        var topPos = Math.max(12, Math.min(br.top, vh - mh - 12));
        alatMenu.style.left = leftPos + 'px';
        alatMenu.style.top = topPos + 'px';
        alatMenu.style.bottom = 'auto';
      }
    };
  }
  if ($('btn-notif')) {
    $('btn-notif').onclick = function (e) {
      e.stopPropagation();
      if (typeof rkTriggerBell === 'function') rkTriggerBell(this);
      renderDesktopNotifs();
      if ($('notif-popover')) $('notif-popover').classList.toggle('open');
      if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
    };
  }
  if (!window._rkDeskScrollBound && typeof window !== 'undefined') {
    window._rkDeskScrollBound = true;
    var syncDeskScrollUi = function () {
      var sy = window.scrollY || (document.documentElement ? document.documentElement.scrollTop : 0) || 0;
      var tb = document.querySelector('#browser-shell .topbar');
      if (tb) tb.classList.toggle('is-scrolled', sy > 8);
      var btt = $('rk-btt-desk');
      if (btt) btt.classList.toggle('is-visible', sy > 360);
    };
    window.addEventListener('scroll', syncDeskScrollUi, { passive: true });
    if ($('rk-btt-desk')) {
      $('rk-btt-desk').onclick = function () {
        if (typeof window.scrollTo === 'function') {
          window.scrollTo({ top: 0, behavior: rkIsReducedMotion() ? 'auto' : 'smooth' });
        }
      };
    }
    syncDeskScrollUi();
  }
  if ($('desk-rmh')) {
    $('desk-rmh').onchange = function () {
      if (typeof remHz !== 'undefined') remHz = +this.value || 7;
      if (typeof saveRemPrefs === 'function') saveRemPrefs();
      renderDesktopNotifs();
    };
  }
  if ($('desk-push-perm')) {
    $('desk-push-perm').onclick = function () {
      if (typeof requestNotifPermission === 'function') requestNotifPermission();
    };
  }
  if ($('desk-mark-late-btn')) {
    $('desk-mark-late-btn').onclick = function () {
      var r = reminders(typeof remHz !== 'undefined' ? remHz : 7);
      (r.late || []).forEach(function (x) {
        if (typeof setStatus === 'function') setStatus(x.year, x.key, 'paid');
        else { S.paid[x.key] = 1; delete S.skip[x.key]; }
      });
      save(); renderAll(); toast('Tagihan terlewat ditandai lunas');
    };
  }

  // Mobile sheet
  if ($('btn-mobile-more') && $('mobile-more-sheet')) {
    $('btn-mobile-more').onclick = function () { $('mobile-more-sheet').classList.add('open'); };
    $('mobile-more-sheet').onclick = function (e) { if (e.target.id === 'mobile-more-sheet') e.currentTarget.classList.remove('open'); };
  }
  if ($('btn-open-jadwal')) $('btn-open-jadwal').onclick = function () { tab('jadwal'); };

  // Report modal close sync + Alat triggers
  document.querySelectorAll('#alat-menu [data-rep], #mobile-more-sheet [data-mob-rep]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (alatMenu) alatMenu.classList.remove('open');
      if ($('mobile-more-sheet')) $('mobile-more-sheet').classList.remove('open');
      var k = b.dataset.rep || b.dataset.mobRep || 'm';
      if (typeof openRepModal === 'function') openRepModal(k);
    });
  });

  // Delegated click handler inside #browser-shell
  sh.addEventListener('click', function (e) {
    var t = e.target;

    // 1. Segmented buttons in Rincian
    var rng = t.closest('[data-range]');
    if (rng) {
      BR_STATE.cashRange = rng.dataset.range; BR_STATE.pinnedCashIdx = null;
      sh.querySelectorAll('[data-range]').forEach(function (x) { x.classList.toggle('active', x === rng); x.setAttribute('aria-pressed', String(x === rng)); });
      rkSyncSegPills(rng.closest('.seg'), true);
      renderCashflowChart();
      rkAnimateChartOnly($('cashflow-chart-wrap'));
      return;
    }
    var bsp = t.closest('[data-bsperiod]');
    if (bsp) {
      BR_STATE.bsPeriod = bsp.dataset.bsperiod; BR_STATE.pinnedBarIdx = null;
      sh.querySelectorAll('[data-bsperiod]').forEach(function (x) { x.classList.toggle('active', x === bsp); x.setAttribute('aria-pressed', String(x === bsp)); });
      rkSyncSegPills(bsp.closest('.seg'), true);
      renderBarCompareChart();
      rkAnimateChartOnly($('bar-chart-wrap'));
      return;
    }
    var wp = t.closest('[data-where-period]');
    if (wp) {
      BR_STATE.wherePeriod = wp.dataset.wherePeriod; BR_STATE.whereLock = null; BR_STATE.whereHover = null;
      sh.querySelectorAll('[data-where-period]').forEach(function (x) { x.classList.toggle('active', x === wp); x.setAttribute('aria-pressed', String(x === wp)); });
      rkSyncSegPills(wp.closest('.seg'), true);
      renderWhereMoney();
      rkAnimateChartOnly($('jar-main-stage'));
      return;
    }
    var wd = t.closest('[data-where-dir]');
    if (wd) {
      BR_STATE.whereDir = wd.dataset.whereDir; BR_STATE.whereLock = null; BR_STATE.whereHover = null;
      sh.querySelectorAll('[data-where-dir]').forEach(function (x) { x.classList.toggle('active', x === wd); x.setAttribute('aria-pressed', String(x === wd)); });
      rkSyncSegPills(wd.closest('.seg'), true);
      renderWhereMoney();
      rkAnimateChartOnly($('jar-main-stage'));
      return;
    }
    if (t.closest('#btn-reset-where-cat')) {
      BR_STATE.whereLock = null; BR_STATE.whereHover = null; brApplyWhereHighlight(); return;
    }
    var txf = t.closest('[data-txf]');
    if (txf) {
      var v = txf.dataset.txf; BR_STATE.txFilter = v === 'out' ? '-' : v === 'in' ? '+' : 'all';
      sh.querySelectorAll('[data-txf]').forEach(function (x) { x.classList.toggle('active', x === txf); x.setAttribute('aria-pressed', String(x === txf)); });
      rkSyncSegPills(txf.closest('.seg'), true);
      renderRincian(); return;
    }
    var brPaid = t.closest('[data-br-paid]');
    if (brPaid) {
      var pk = brPaid.dataset.brPaid;
      S.paid[pk] = 1; delete S.skip[pk];
      rkMarkPaidFlash(pk.split('|')[0]);
      save(); renderAll(); toast('Tagihan ditandai lunas'); return;
    }
    var flowRow = t.closest('[data-flow-m]');
    if (flowRow) {
      var dr = $('flow-drawer-' + flowRow.dataset.flowM);
      if (dr) dr.style.display = dr.style.display === 'none' ? 'table-row' : 'none';
      return;
    }

    // 2. Notif actions
    var dn = t.closest('[data-dnotif-act="skip"]');
    if (dn) {
      var yrKey = dn.dataset.dy, ky = dn.dataset.dk, Y = ALL.data[yrKey] || S;
      Y.skip[ky] = 1; delete Y.paid[ky];
      save(); renderAll(); toast('Status tagihan diperbarui'); return;
    }

    // 3. Jadwal filter & guide & chips
    if (t.closest('#btn-toggle-guide')) {
      var gBtn = t.closest('#btn-toggle-guide'), gd = $('jadwal-guide');
      if (gd) {
        clearTimeout(gd._rkGuideT);
        var isOpen = gd.classList.contains('open');
        if (isOpen) {
          gBtn.setAttribute('aria-expanded', 'false');
          if (!rkIsReducedMotion() && gd.offsetWidth > 0) {
            gd.classList.add('is-closing');
            gd.classList.remove('open');
            gd._rkGuideT = setTimeout(function () { gd.classList.remove('is-closing'); }, 170);
          } else {
            gd.classList.remove('open', 'is-closing');
          }
        } else {
          gd.classList.remove('is-closing');
          gd.classList.add('open');
          gBtn.setAttribute('aria-expanded', 'true');
        }
        gBtn.classList.remove('is-spinning');
        void gBtn.offsetWidth;
        gBtn.classList.add('is-spinning');
        clearTimeout(gBtn._rkSpinT);
        gBtn._rkSpinT = setTimeout(function () { gBtn.classList.remove('is-spinning'); }, 320);
      }
      return;
    }
    var jf = t.closest('[data-jfilter]');
    if (jf) {
      BR_STATE.jadwalFilter = jf.dataset.jfilter; BR_STATE.pinnedJadwalIds = {};
      sh.querySelectorAll('[data-jfilter]').forEach(function (x) { x.classList.toggle('active', x === jf); x.setAttribute('aria-pressed', String(x === jf)); });
      rkSyncSegPills(jf.closest('.seg'), true);
      renderJadwal(); return;
    }
    var chipBtn = t.closest('[data-chip-it]');
    if (chipBtn) { e.stopPropagation(); brOpenChipPopover(chipBtn); return; }
    var cpAct = t.closest('[data-cp-act]');
    if (cpAct && BR_STATE.chipCtx) {
      var ctx = BR_STATE.chipCtx, act = cpAct.dataset.cpAct;
      $('chip-popover').classList.remove('open');
      if (act === 'edit') { brOpenScenarioModal(ctx.itemId, ctx.iso); return; }
      var snChip = act === 'skip' ? snap('Sebelum lewati tagihan') : null;
      if (act === 'paid') {
        S.paid[ctx.key] = 1; delete S.skip[ctx.key];
        if (BR_STATE.jadwalFilter === 'unpaid') BR_STATE.pinnedJadwalIds[ctx.itemId] = 1;
        rkMarkPaidFlash(ctx.itemId);
      }
      else if (act === 'unpaid') { delete S.paid[ctx.key]; delete S.skip[ctx.key]; if (BR_STATE.jadwalFilter === 'paid') BR_STATE.pinnedJadwalIds[ctx.itemId] = 1; }
      else if (act === 'skip') {
        S.skip[ctx.key] = 1; delete S.paid[ctx.key];
        if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate([25, 35, 25]); } catch (x) {} }
      }
      save(); renderAll();
      if (act === 'skip' && snChip) {
        var itS = item(ctx.itemId);
        toast('Dilewati: ' + (itS ? itS.name : 'tagihan') + ' · ' + fmtD(ctx.iso), function () { restoreSnap(snChip.t); });
      } else {
        toast('Status jadwal diperbarui');
      }
      return;
    }
    var pmBtn = t.closest('[data-pm-item]');
    if (pmBtn) { brOpenScenarioModal(pmBtn.dataset.pmItem); return; }

    // 4. Kas interactions
    var kt = t.closest('[data-kas-type]');
    if (kt) {
      var ktVal = kt.dataset.kasType;
      BR_STATE.kasType = ktVal === 'in' ? '+' : (ktVal === 'debt' ? 'debt' : '-');
      sh.querySelectorAll('[data-kas-type]').forEach(function (x) { x.classList.toggle('active', x === kt); x.setAttribute('aria-pressed', String(x === kt)); });
      rkSyncSegPills(kt.closest('.seg'), true);
      renderKas(); return;
    }
    var qa = t.closest('.quick-amt');
    if (qa) { setRpVal('kas-amount', getRpVal('kas-amount') + (+qa.dataset.amt || 0)); return; }
    var kc = t.closest('[data-kcat-opt]');
    if (kc) {
      BR_STATE.kasCat = kc.dataset.kcatOpt;
      BR_STATE._justCatId = 'kas-cat-pills';
      BR_STATE._justCatVal = BR_STATE.kasCat;
      renderKas(); return;
    }
    if (t.closest('#kas-date-trigger')) {
      e.stopPropagation(); closeAllPickersAndMenus($('kas-cal-popover')); brDrawKasCal(); $('kas-cal-popover').classList.toggle('open'); return;
    }
    var kcalMv = t.closest('[data-kcal-mv]');
    if (kcalMv) {
      e.stopPropagation();
      if (kcalMv.disabled) return;
      var ayK = brActiveYear();
      BR_STATE.kasCalYear = ayK;
      var mCurK = BR_STATE.kasCalMonth != null ? +BR_STATE.kasCalMonth : (+brDefaultDateInActiveYear().slice(5, 7) - 1);
      BR_STATE.kasCalMonth = Math.max(0, Math.min(11, mCurK + (+kcalMv.dataset.kcalMv)));
      brDrawKasCal(); return;
    }
    var kcalD = t.closest('[data-kcal-d]');
    if (kcalD) {
      var ds = kcalD.dataset.kcalD;
      if (!ds || ds.slice(0, 4) !== String(brActiveYear())) return;
      BR_STATE.kasDate = ds; BR_STATE.kasCalYear = +ds.slice(0, 4); BR_STATE.kasCalMonth = +ds.slice(5, 7) - 1;
      $('kas-cal-popover').classList.remove('open'); renderKas(); return;
    }
    if (t.closest('#kas-range-trigger')) {
      e.stopPropagation(); closeAllPickersAndMenus($('kas-range-popover'));
      var ayR0 = brActiveYear();
      if (BR_STATE.kasRangeViewYear !== ayR0) {
        BR_STATE.kasRangeViewYear = ayR0;
        BR_STATE.kasRangeViewMonth = +brDefaultDateInActiveYear().slice(5, 7) - 1;
      }
      brDrawKasRangeCal();
      var popR = $('kas-range-popover');
      var openR = popR.classList.toggle('open');
      t.closest('#kas-range-trigger').classList.toggle('open', openR);
      if (openR) {
        var rTrig = $('kas-range-trigger').getBoundingClientRect();
        popR.classList.toggle('open-up', (window.innerHeight - rTrig.bottom) < 395 && rTrig.top > 360);
      } else {
        popR.classList.remove('open-up');
      }
      return;
    }
    var krMv = t.closest('[data-krng-mv]');
    if (krMv) {
      e.stopPropagation();
      if (krMv.disabled) return;
      var ayR = brActiveYear();
      BR_STATE.kasRangeViewYear = ayR;
      var mCurR = BR_STATE.kasRangeViewMonth != null ? +BR_STATE.kasRangeViewMonth : (+brDefaultDateInActiveYear().slice(5, 7) - 1);
      BR_STATE.kasRangeViewMonth = Math.max(0, Math.min(11, mCurR + (+krMv.dataset.krngMv)));
      brDrawKasRangeCal(); return;
    }
    if (t.closest('#kas-range-popover') && t.closest('[data-krng-mon-sel]')) {
      e.stopPropagation();
      return;
    }
    var krD = t.closest('[data-krng-d]');
    if (krD) {
      e.stopPropagation();
      var d2 = krD.dataset.krngD;
      if (!d2 || d2.slice(0, 4) !== String(brActiveYear())) return;
      if (!BR_STATE.kasRangeDraftStart) {
        BR_STATE.kasRangeDraftStart = d2;
        BR_STATE.kasRangeHoverDate = '';
        BR_STATE.kasDateFrom = d2;
        BR_STATE.kasDateTo = d2;
        renderKas(); brDrawKasRangeCal(); return;
      }
      var a0 = BR_STATE.kasRangeDraftStart;
      BR_STATE.kasDateFrom = a0 <= d2 ? a0 : d2;
      BR_STATE.kasDateTo = a0 <= d2 ? d2 : a0;
      BR_STATE.kasRangeDraftStart = null;
      BR_STATE.kasRangeHoverDate = '';
      renderKas(); brDrawKasRangeCal(); return;
    }
    if (t.closest('[data-krng-reset]')) {
      e.stopPropagation();
      BR_STATE.kasDateFrom = '';
      BR_STATE.kasDateTo = '';
      BR_STATE.kasRangeDraftStart = null;
      BR_STATE.kasRangeHoverDate = '';
      sh.querySelectorAll('.kas-range-preset').forEach(function (x) {
        x.classList.toggle('badge-accent', x.dataset.preset === 'all');
        x.classList.toggle('badge-neutral', x.dataset.preset !== 'all');
      });
      renderKas(); brDrawKasRangeCal(); return;
    }
    if (t.closest('[data-krng-done]')) {
      e.stopPropagation();
      BR_STATE.kasRangeDraftStart = null;
      BR_STATE.kasRangeHoverDate = '';
      $('kas-range-popover').classList.remove('open');
      $('kas-range-popover').classList.remove('open-up');
      if ($('kas-range-trigger')) $('kas-range-trigger').classList.remove('open');
      renderKas(); return;
    }
    var prBtn = t.closest('[data-preset], [data-preset-pop]');
    if (prBtn) {
      var pr = prBtn.dataset.preset || prBtn.dataset.presetPop, td = todayISO(), ayP = brActiveYear();
      if (pr === 'all') { BR_STATE.kasDateFrom = ''; BR_STATE.kasDateTo = ''; }
      else if (pr === 'month') {
        if (td.slice(0, 4) === String(ayP)) {
          BR_STATE.kasDateFrom = td.slice(0, 8) + '01'; BR_STATE.kasDateTo = td;
        } else {
          var pm = Math.max(0, Math.min(11, BR_STATE.kasRangeViewMonth != null ? +BR_STATE.kasRangeViewMonth : (+brDefaultDateInActiveYear().slice(5, 7) - 1)));
          var lastD = new Date(Date.UTC(ayP, pm + 1, 0)).getUTCDate();
          BR_STATE.kasDateFrom = ayP + '-' + pad2(pm + 1) + '-01';
          BR_STATE.kasDateTo = ayP + '-' + pad2(pm + 1) + '-' + pad2(lastD);
        }
      } else if (pr === '7d' && td.slice(0, 4) === String(ayP)) {
        var s7 = addDaysISO(td, -6);
        BR_STATE.kasDateFrom = s7.slice(0, 4) === String(ayP) ? s7 : (ayP + '-01-01');
        BR_STATE.kasDateTo = td;
      }
      BR_STATE.kasRangeDraftStart = null;
      sh.querySelectorAll('.kas-range-preset').forEach(function (x) {
        x.classList.toggle('badge-accent', x.dataset.preset === pr);
        x.classList.toggle('badge-neutral', x.dataset.preset !== pr);
      });
      renderKas(); if ($('kas-range-popover').classList.contains('open')) brDrawKasRangeCal(); return;
    }
    var kdBtn = t.closest('[data-kdir]');
    if (kdBtn) {
      var dk = kdBtn.dataset.kdir; BR_STATE.kasHistDir = dk === 'in' ? '+' : dk === 'out' ? '-' : 'all';
      sh.querySelectorAll('[data-kdir]').forEach(function (x) { x.classList.toggle('active', x === kdBtn); x.setAttribute('aria-pressed', String(x === kdBtn)); });
      rkSyncSegPills(kdBtn.closest('.seg'), true);
      renderKas(); return;
    }
    if (t.closest('#kas-filter-reset')) {
      BR_STATE.kasDateFrom = ''; BR_STATE.kasDateTo = ''; BR_STATE.kasHistDir = 'all'; BR_STATE.kasRangeDraftStart = null;
      if ($('kas-filter-cat')) { $('kas-filter-cat').value = 'all'; syncModernSelect('kas-filter-cat'); }
      if ($('kas-search')) $('kas-search').value = '';
      sh.querySelectorAll('[data-kdir]').forEach(function (x) { x.classList.toggle('active', x.dataset.kdir === 'all'); x.setAttribute('aria-pressed', String(x.dataset.kdir === 'all')); });
      var kdAll = sh.querySelector('[data-kdir="all"]');
      if (kdAll && kdAll.closest('.seg')) rkSyncSegPills(kdAll.closest('.seg'), true);
      sh.querySelectorAll('.kas-range-preset').forEach(function (x) { x.classList.toggle('badge-accent', x.dataset.preset === 'all'); x.classList.toggle('badge-neutral', x.dataset.preset !== 'all'); });
      renderKas(); return;
    }
    var dPickBtn = t.closest('[data-kdebt-pick]');
    if (dPickBtn) {
      var pickNm = dPickBtn.dataset.kdebtPick || '', pickAmt = +dPickBtn.dataset.kdebtAmt || 0;
      if ($('kas-debt-person')) $('kas-debt-person').value = pickNm;
      renderKas();
      if ($('kas-amount')) {
        $('kas-amount').placeholder = pickAmt > 0 ? ('Sisa ' + rp(pickAmt)) : '50.000';
        $('kas-amount').focus();
      }
      return;
    }
    var dNewBtn = t.closest('#btn-debt-new'),
      daBtn = t.closest('[data-debt-add]'),
      dcBtn = t.closest('[data-debt-cicil]');
    if (dNewBtn || daBtn || dcBtn) {
      var dkind = dNewBtn ? 'utang' : (daBtn ? daBtn.dataset.dk : dcBtn.dataset.dk);
      var nmD = dNewBtn ? '' : (daBtn ? daBtn.dataset.debtAdd : dcBtn.dataset.debtCicil);
      var damtD = dcBtn ? (+dcBtn.dataset.damt || 0) : 0;
      BR_STATE.kasEditId = null;
      BR_STATE.kasType = 'debt';
      BR_STATE.kasDebtKind = dkind;
      BR_STATE.kasDate = todayISO();
      sh.querySelectorAll('[data-kas-type]').forEach(function (x) {
        var on = x.dataset.kasType === 'debt';
        x.classList.toggle('active', on);
        x.setAttribute('aria-pressed', String(on));
      });
      var kTypeSeg = sh.querySelector('[data-kas-type]') && sh.querySelector('[data-kas-type]').closest('.seg');
      if (kTypeSeg) rkSyncSegPills(kTypeSeg, true);
      if ($('kas-debt-person')) $('kas-debt-person').value = nmD;
      renderKas();
      setRpVal('kas-amount', '');
      var focusTarget = dNewBtn && $('kas-debt-person') ? $('kas-debt-person') : $('kas-amount');
      if ($('kas-amount')) {
        $('kas-amount').placeholder = dcBtn && damtD > 0 ? ('Sisa ' + rp(damtD)) : (daBtn ? 'Tambah nominal' : '50.000');
      }
      if (focusTarget) {
        if (focusTarget.scrollIntoView) focusTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
        focusTarget.focus();
      }
      return;
    }
    var ddBtn = t.closest('[data-debt-del]');
    if (ddBtn) {
      if (typeof window.rkOpenDebtDeleteModal === 'function') {
        window.rkOpenDebtDeleteModal({
          name: ddBtn.getAttribute('data-debt-del') || '',
          dir: ddBtn.getAttribute('data-ddir') || 'u',
          sisa: +ddBtn.getAttribute('data-dsisa') || 0,
          shell: 'browser'
        });
      }
      return;
    }
    var dpBtn = t.closest('[data-debt-pay]');
    if (dpBtn) {
      var P0 = kasLinked(), nm = dpBtn.dataset.debtPay, dkind = dpBtn.dataset.dk, damt = +dpBtn.dataset.damt || 0;
      if (P0 && damt > 0) {
        var dmPay = brDebtKindMeta(dkind);
        P0.tx.push({ id: kid('k'), d: todayISO(), apkRecordedAt: Date.now(), t: dmPay.dir, amt: damt, cat: dmPay.cat, note: 'Pelunasan ' + nm, pay: '', debt: true, debtKind: dkind, debtName: nm });
        save(); renderAll(); toast('Utang/piutang ' + nm + ' dilunasi');
      }
      return;
    }
    var kEdit = t.closest('[data-kedit]');
    if (kEdit) {
      var P1 = kasLinked(), tx0 = P1 && P1.tx.filter(function (x) { return x.id === kEdit.dataset.kedit; })[0];
      if (tx0) {
        BR_STATE.kasEditId = tx0.id;
        BR_STATE.kasType = tx0.debt ? 'debt' : tx0.t;
        BR_STATE.kasCat = tx0.cat || 'Lainnya';
        BR_STATE.kasDebtKind = tx0.debtKind || 'utang';
        BR_STATE.kasDate = tx0.d;
        sh.querySelectorAll('[data-kas-type]').forEach(function (x) {
          var expectedT = BR_STATE.kasType === '+' ? 'in' : (BR_STATE.kasType === 'debt' ? 'debt' : 'out');
          var on = x.dataset.kasType === expectedT;
          x.classList.toggle('active', on);
          x.setAttribute('aria-pressed', String(on));
        });
        var kSegEd = sh.querySelector('[data-kas-type]') && sh.querySelector('[data-kas-type]').closest('.seg');
        if (kSegEd) rkSyncSegPills(kSegEd, true);
        setRpVal('kas-amount', tx0.amt);
        if ($('kas-note')) $('kas-note').value = tx0.note || '';
        if ($('kas-debt-person')) $('kas-debt-person').value = tx0.debtName || '';
        if ($('kas-form-title')) $('kas-form-title').textContent = 'Ubah Transaksi';
        if ($('kas-save-btn')) $('kas-save-btn').textContent = 'Simpan Perubahan';
        if ($('kas-cancel-edit')) $('kas-cancel-edit').hidden = false;
        renderKas(); $('kas-amount').focus();
      }
      return;
    }
    if (t.closest('#kas-cancel-edit')) {
      BR_STATE.kasEditId = null; $('kas-form').reset();
      if ($('kas-form-title')) $('kas-form-title').textContent = 'Catat Transaksi Baru';
      if ($('kas-save-btn')) $('kas-save-btn').textContent = 'Simpan ke Catatan Kas';
      $('kas-cancel-edit').hidden = true; return;
    }
    var kDel = t.closest('[data-kdel]');
    if (kDel) {
      var P2 = kasLinked(), tid = kDel.dataset.kdel, kRow = kDel.closest('.upcoming-item, .list-row');
      askConfirm('Hapus transaksi ini?', function () {
        rkAnimateRowExit(kRow, function () {
          var sn = snap('Sebelum hapus transaksi');
          if (P2) P2.tx = P2.tx.filter(function (x) { return x.id !== tid; });
          save(); renderAll(); toast('Transaksi dihapus', function () { restoreSnap(sn.t); });
        });
      }, 'Ya, hapus');
      return;
    }

    // 5. Quick tx modal
    if (t.closest('#btn-open-quick-tx')) { brOpenModal('modal-quick-tx'); return; }
    if (t.closest('#qtx-close') || t.closest('#qtx-cancel')) { brCloseModal('modal-quick-tx'); return; }
    var qtBtn = t.closest('[data-qtype]');
    if (qtBtn) {
      BR_STATE.quickTxType = qtBtn.dataset.qtype === 'in' ? '+' : '-';
      sh.querySelectorAll('[data-qtype]').forEach(function (x) { x.classList.toggle('active', x === qtBtn); });
      rkSyncSegPills(qtBtn.closest('.seg'), true);
      return;
    }

    var closeM = t.closest('[data-close-modal]');
    if (closeM) { brCloseModal(closeM.dataset.closeModal); return; }
    if (t.closest('#act-m-del')) {
      var tgtDel = BR_STATE.tripActTarget, trDelA = tp();
      if (!tgtDel || !trDelA) return;
      var arrDelA = tgtDel.kind === 'bk' ? (trDelA.bk || []) : (trDelA.it || []);
      var itemDelA = arrDelA.filter(function (o) { return o && o.id === tgtDel.id; })[0];
      if (!itemDelA || !(itemDelA.ax > 0)) return;
      var savedScrollDel = typeof window !== 'undefined' ? window.scrollY : 0;
      var retKindD = tgtDel.kind, retIdD = tgtDel.id;
      askConfirm(
        'Hapus harga aktual untuk <b>' + esc((retKindD === 'bk' ? itemDelA.title : itemDelA.place) || 'item ini') + '</b>?',
        function () {
          var sn = snap('Sebelum hapus harga aktual');
          delete itemDelA.ax;
          delete itemDelA.ak;
          delete itemDelA.au;
          save();
          BR_STATE._tripActReturnFocus = null;
          brCloseModal('modal-trip-actual');
          renderTrip();
          if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
            try { window.scrollTo(0, savedScrollDel); } catch (e) {}
          }
          var nextBtnD = $('trip-root') && $('trip-root').querySelector('[' + (retKindD === 'bk' ? 'data-bk-act' : 'data-it-act') + '="' + retIdD + '"]');
          if (nextBtnD && typeof nextBtnD.focus === 'function') {
            try { nextBtnD.focus({ preventScroll: true }); } catch (e) {}
          }
          toast('Harga aktual dihapus', function () { restoreSnap(sn.t); });
        },
        'Ya, hapus',
        'Hapus harga aktual'
      );
      return;
    }
    var bkEx = t.closest('#modal-backup [data-ex], [data-bk-ex]');
    if (bkEx && typeof doExport === 'function') { doExport(bkEx.dataset.ex || bkEx.dataset.bkEx); return; }
    if (t.closest('#btn-bk-imp') && $('fi')) { $('fi').click(); return; }
    var tripSh = t.closest('#modal-trip-share [data-sh]');
    if (tripSh) {
      var Psh = tp();
      if (!Psh) return;
      var incCost = $('sh-inc-cost') ? $('sh-inc-cost').checked : true, sKind = tripSh.dataset.sh;
      if (sKind === 'pdf') {
        try {
          if (typeof tripPdfData !== 'function' || typeof repPdf !== 'function' || typeof rkDownloadBlob !== 'function') {
            throw new Error('Pembuat PDF tidak tersedia.');
          }
          var repDesk = tripPdfData(Psh, incCost),
            bytesDesk = repPdf(repDesk),
            dlDesk = rkDownloadBlob(repDesk.filename, bytesDesk, 'application/pdf'),
            nonLatinDesk = typeof tripPdfHasNonWinAnsi === 'function' && tripPdfHasNonWinAnsi(Psh),
            nonLatinNoteDesk = nonLatinDesk ? ' Catatan: karakter non-Latin tampil \'?\' di PDF.' : '';
          Promise.resolve((dlDesk && dlDesk.done) ? dlDesk.done : dlDesk).then(function (resD) {
            if (resD && resD.ok !== false) {
              if ($('sh-status')) $('sh-status').textContent = 'PDF disimpan: ' + repDesk.filename + '.' + nonLatinNoteDesk;
              toast('PDF disimpan');
            } else {
              if ($('sh-status')) $('sh-status').textContent = 'Gagal menyimpan PDF. Gunakan "Salin teks" atau coba lagi.';
              toast('Gagal menyimpan PDF');
            }
          });
        } catch (pdfErr) {
          brCloseModal('modal-trip-share');
          if (typeof printHtml === 'function') { printHtml(tripPrintHtml(Psh, incCost)); toast('PDF disimpan'); }
          else toast('Gagal menyimpan PDF');
        }
        return;
      }
      var txtSh = typeof tripText === 'function' ? tripText(Psh, incCost) : Psh.name;
      if (sKind === 'wa') {
        if (navigator.share) navigator.share({ title: Psh.name, text: txtSh }).catch(function () {});
        else window.open('https://wa.me/?text=' + encodeURIComponent(txtSh), '_blank', 'noopener');
        brCloseModal('modal-trip-share');
        toast('Membuka berbagi teks');
      } else if (typeof copyText === 'function') {
        copyText(txtSh).then(function () {
          if ($('sh-status')) $('sh-status').textContent = 'Teks disalin. Tinggal tempel di WhatsApp atau catatan.';
          toast('Teks disalin');
        });
      }
      return;
    }

    // 6. Items tab
    var qpEx = t.closest('.qp-example');
    if (qpEx && $('qp-input')) { $('qp-input').value = qpEx.dataset.qp; brUpdateQuickParsePreview(); return; }
    if (t.closest('#qp-submit')) {
      var rQp = parseQuickItem($('qp-input') ? $('qp-input').value : '', S.year);
      if (!rQp || rQp.error) {
        if ($('qp-err')) $('qp-err').textContent = (rQp && rQp.error) || 'Format item cepat belum sesuai.';
        rkShakeInvalid($('qp-input'));
        return;
      }
      var newQp = brQuickBuildItem(rQp);
      S.items.push(newQp); save(); $('qp-input').value = ''; brUpdateQuickParsePreview(); renderAll(); toast('"' + newQp.name + '" ditambahkan'); return;
    }
    var icOpt = t.closest('[data-icat-opt]');
    if (icOpt) {
      BR_STATE.itemCat = icOpt.dataset.icatOpt;
      BR_STATE._justCatId = 'item-cat-pills';
      BR_STATE._justCatVal = BR_STATE.itemCat;
      brRenderCatPills('item-cat-pills', BR_ITEM_CATS, BR_STATE.itemCat, 'data-icat-opt');
      return;
    }
    if (t.closest('#item-cancel-btn')) { resetForm(); return; }
    var itEditBtn = t.closest('#tab-item [data-it-edit]');
    if (itEditBtn) {
      var it0 = item(itEditBtn.dataset.itEdit);
      if (it0) {
        BR_STATE.itemEditId = it0.id;
        if ($('item-form-title')) $('item-form-title').textContent = 'Ubah Item: ' + it0.name;
        if ($('item-save-btn')) $('item-save-btn').textContent = 'Simpan Perubahan';
        if ($('item-cancel-btn')) $('item-cancel-btn').hidden = false;
        if ($('item-name')) $('item-name').value = it0.name;
        setRpVal('item-price', it0.price);
        var effDeskEdit = effectiveCycle(it0);
        var cycKey = brCoreToCycle(effDeskEdit);
        var cycDef = brCustomCycleDefaults(effDeskEdit, cycKey !== 'custom');
        if ($('item-cycle')) { $('item-cycle').value = cycKey; syncModernSelect('item-cycle'); }
        if ($('item-cycle-custom-n')) $('item-cycle-custom-n').value = String(cycDef.n);
        if ($('item-cycle-custom-unit')) {
          $('item-cycle-custom-unit').value = cycDef.unit;
          syncModernSelect('item-cycle-custom-unit');
        }
        brSyncItemCycleCustomRow();
        BR_STATE.inlineCalView['item-date-cal'] = null;
        brSyncItemDateUI(it0.start || brDefaultItemDate());
        if (BR_ITEM_CATS.indexOf(it0.cat) >= 0) BR_STATE.itemCat = it0.cat;
        else BR_STATE.itemCat = 'Lainnya';
        brRenderCatPills('item-cat-pills', BR_ITEM_CATS, BR_STATE.itemCat, 'data-icat-opt');
        brSetItemEditLock(true);
      }
      return;
    }
    var itDelBtn = t.closest('#tab-item [data-it-del]');
    if (itDelBtn) {
      var idDel = itDelBtn.dataset.itDel, itD = item(idDel), itRow = itDelBtn.closest('.upcoming-item, .list-row');
      askConfirm('Hapus item <b>' + esc(itD ? itD.name : '') + '</b>?', function () {
        rkAnimateRowExit(itRow, function () {
          var sn = snap('Sebelum hapus item');
          S.items = S.items.filter(function (x) { return x.id != idDel; });
          save(); renderAll(); toast('Item dihapus', function () { restoreSnap(sn.t); });
        });
      }, 'Ya, hapus');
      return;
    }

    // 7. Simulasi tab
    var smDel = t.closest('[data-br-smdel]');
    if (smDel) { SIM.splice(+smDel.dataset.brSmdel, 1); renderSim(); return; }
    if (t.closest('#btn-clear-sim')) { SIM = []; renderSim(); toast('Simulasi direset'); return; }
    if (t.closest('#btn-apply-sim')) {
      simApply(); return;
    }

    // 8. Trip tab & modals
    if (t.closest('#br-trip-back-list')) { BR_STATE.tripView = 'list'; renderHeaderSummaryIfNeeded(); renderTrip(); return; }
    var tOpen = t.closest('[data-trip-open], [data-trip-pick]');
    if (tOpen) { setTrip(tOpen.dataset.tripOpen || tOpen.dataset.tripPick); BR_STATE.tripView = 'detail'; BR_STATE.tripSubTab = 'ring'; renderAll(); return; }
    var tSub = t.closest('[data-triptab]');
    if (tSub) { BR_STATE.tripSubTab = tSub.dataset.triptab; BR_STATE.tripEditItId = null; BR_STATE.tripEditBkId = null; BR_STATE._tripSubAnimate = true; renderTrip(); return; }
    if (t.closest('#br-trip-new')) { brOpenTripMetaModal(false); return; }
    if (t.closest('#br-trip-edit')) { brOpenTripMetaModal(true); return; }
    if (t.closest('#br-trip-xl') && $('xlf')) { $('xlf').click(); return; }
    if (t.closest('#br-trip-tpl') && typeof xlTemplate === 'function') { xlTemplate(); return; }
    if (t.closest('#br-trip-share')) { if ($('sh-status')) $('sh-status').textContent = ''; brOpenModal('modal-trip-share'); return; }
    if (t.closest('#br-trip-del')) {
      var curTr = tp();
      if (curTr) askConfirm('Hapus perjalanan <b>' + esc(curTr.name) + '</b>?', function () {
        var sn = snap('Sebelum hapus perjalanan');
        delete ALL.kas.pr[curTr.id]; tripAct = ''; BR_STATE.tripView = 'list';
        save(); renderAll(); toast('Perjalanan dihapus', function () { restoreSnap(sn.t); });
      }, 'Ya, hapus');
      return;
    }
    if (t.closest('#kpf-close') || t.closest('#kpf-cancel')) { brCloseModal('modal-trip-form'); return; }
    if (t.closest('#kp-fxs-add') && typeof tripHandleFxsAddRow === 'function') {
      BR_STATE.tripFxsDraft = BR_STATE.tripFxsDraft || [];
      tripHandleFxsAddRow($('kp-multi-cur'), $('kp-fxs-wrap'), $('kp-fxs-list'), $('kp-fxs-add'), $('kp-fxs-err'), !!BR_STATE.tripFxsEnabled, BR_STATE.tripFxsDraft, toast);
      return;
    }
    var fxDelD = t.closest('#kp-fxs-list [data-fx-del]');
    if (fxDelD && typeof tripHandleFxsDelRow === 'function') {
      var trEditDelD = BR_STATE.tripModalMode === 'edit' && BR_STATE.tripEditId ? ALL.kas.pr[BR_STATE.tripEditId] : null;
      tripHandleFxsDelRow($('kp-multi-cur'), $('kp-fxs-wrap'), $('kp-fxs-list'), $('kp-fxs-add'), $('kp-fxs-err'), !!BR_STATE.tripFxsEnabled, BR_STATE.tripFxsDraft || [], +fxDelD.dataset.fxDel, trEditDelD, toast);
      return;
    }
    var icalTrig = t.closest('[data-ical-trig], #kp-start-btn, #kp-end-btn');
    if (icalTrig) {
      if (icalTrig.disabled) return;
      e.stopPropagation();
      var spec = icalTrig.id === 'kp-start-btn' ? 'kp-start-cal|kpStart|kp-start-lbl' : icalTrig.id === 'kp-end-btn' ? 'kp-end-cal|kpEnd|kp-end-lbl' : icalTrig.dataset.icalTrig,
        parts = spec.split('|'), popI = $(parts[0]);
      if (popI) {
        var trCalD = tp();
        if ((parts[0] === 'it-day-cal' || parts[0] === 'bk-start-cal' || parts[0] === 'bk-end-cal') && trCalD && typeof tripHasFullRange === 'function' && tripHasFullRange(trCalD)) {
          var curCalValD = BR_STATE.inlineDates[parts[1]] || '';
          if (!curCalValD || curCalValD < trCalD.start || curCalValD > trCalD.end) {
            BR_STATE.inlineCalView[parts[0]] = { y: +trCalD.start.slice(0, 4), m: +trCalD.start.slice(5, 7) - 1 };
          }
        }
        closeAllPickersAndMenus(popI);
        brDrawInlineCal(parts[0], parts[1], parts[2]);
        popI.classList.toggle('open');
      }
      return;
    }
    var icalMv = t.closest('[data-ical-mv]');
    if (icalMv) {
      e.stopPropagation();
      if (icalMv.disabled) return;
      var p2 = icalMv.dataset.icalMv.split('|'), v2 = BR_STATE.inlineCalView[p2[0]];
      if (v2) {
        if (p2[0] === 'item-start-cal') {
          v2.y = brActiveYear();
          v2.m = Math.max(0, Math.min(11, v2.m + (+p2[3])));
        } else {
          v2.m += (+p2[3]); if (v2.m < 0) { v2.m = 11; v2.y--; } if (v2.m > 11) { v2.m = 0; v2.y++; }
        }
        brDrawInlineCal(p2[0], p2[1], p2[2]);
      }
      return;
    }
    var icalPk = t.closest('[data-ical-pick]');
    if (icalPk) {
      e.stopPropagation();
      if (icalPk.disabled) return;
      var p3 = icalPk.dataset.icalPick.split('|');
      BR_STATE.inlineDates[p3[1]] = p3[3];
      BR_STATE.inlineCalView[p3[0]] = { y: +p3[3].slice(0, 4), m: +p3[3].slice(5, 7) - 1 };
      if (p3[1] === 'itemDate' && $('item-date')) $('item-date').value = p3[3];
      if ($(p3[2])) $(p3[2]).textContent = brFmtShortIndo(p3[3]) + ' ' + p3[3].slice(0, 4);
      if ($(p3[0])) $(p3[0]).classList.remove('open');
      if (p3[1] === 'itDay' && typeof tripSetFieldError === 'function') {
        tripSetFieldError('it-day-err', $('trip-itin-form') && $('trip-itin-form').querySelector('[data-ical-trig^="it-day-cal"]'), '', false);
      }
      if ((p3[1] === 'bkStart' || p3[1] === 'bkEnd') && typeof tripSetFieldError === 'function') {
        tripSetFieldError('bk-date-err', [
          $('trip-book-form') && $('trip-book-form').querySelector('[data-ical-trig^="bk-start-cal"]'),
          $('trip-book-form') && $('trip-book-form').querySelector('[data-ical-trig^="bk-end-cal"]'),
        ], '', false);
      }
      return;
    }
    var trAct = tp();
    if (trAct) {
      var brTripConfirmDel = function (confirmMsg, snapLabel, fnMutate, toastMsg, fullRender) {
        askConfirm(confirmMsg, function () {
          var sn = snap(snapLabel);
          fnMutate();
          save();
          if (fullRender) renderAll();
          else renderTrip();
          toast(toastMsg, function () { restoreSnap(sn.t); });
        }, 'Ya, hapus');
      };
      if (t.closest('#br-it-fold-all')) {
        var daysFoldD = tripDays(trAct);
        var openAllD = typeof tripToggleAllDays === 'function' ? tripToggleAllDays(BR_STATE, trAct.id, daysFoldD) : false;
        var tripRootD = $('trip-root');
        if (tripRootD) {
          tripRootD.querySelectorAll('[data-it-day-tog]').forEach(function (btnD) {
            var dkD = btnD.dataset.itDayTog;
            var pnlD = document.getElementById('it-day-panel-' + dkD);
            btnD.setAttribute('aria-expanded', openAllD ? 'true' : 'false');
            if (pnlD) {
              pnlD.hidden = !openAllD;
              if (openAllD) {
                pnlD.classList.remove('is-opening');
                void pnlD.offsetWidth;
                pnlD.classList.add('is-opening');
                if (typeof tripRefreshTruncation === 'function') tripRefreshTruncation(pnlD, BR_STATE.tripExpandedItems);
              }
            }
          });
          var foldBtnEl = $('br-it-fold-all');
          if (foldBtnEl) foldBtnEl.textContent = openAllD ? 'Tutup semua' : 'Buka semua';
        }
        return;
      }
      var itDayTogBtn = t.closest('[data-it-day-tog]');
      if (itDayTogBtn) {
        var dkTogD = itDayTogBtn.dataset.itDayTog;
        var nextOpenD = !(typeof tripIsDayOpen === 'function' && tripIsDayOpen(BR_STATE, trAct.id, dkTogD));
        if (typeof tripSetDayOpen === 'function') tripSetDayOpen(BR_STATE, trAct.id, dkTogD, nextOpenD);
        itDayTogBtn.setAttribute('aria-expanded', nextOpenD ? 'true' : 'false');
        var pnlTogD = document.getElementById('it-day-panel-' + dkTogD);
        if (pnlTogD) {
          pnlTogD.hidden = !nextOpenD;
          if (nextOpenD) {
            pnlTogD.classList.remove('is-opening');
            void pnlTogD.offsetWidth;
            pnlTogD.classList.add('is-opening');
            if (typeof tripRefreshTruncation === 'function') tripRefreshTruncation(pnlTogD, BR_STATE.tripExpandedItems);
          }
        }
        var foldBtnD2 = $('br-it-fold-all');
        if (foldBtnD2 && typeof tripAreAllDaysOpen === 'function') {
          foldBtnD2.textContent = tripAreAllDaysOpen(BR_STATE, trAct.id, tripDays(trAct)) ? 'Tutup semua' : 'Buka semua';
        }
        return;
      }
      var discBtnD = t.closest('[data-trip-disc]');
      if (discBtnD && typeof tripHandleDisclosureToggle === 'function') {
        tripHandleDisclosureToggle(BR_STATE, discBtnD, $('trip-root'));
        return;
      }
      var moreItemBtnD = t.closest('[data-it-more], [data-bk-more]');
      if (moreItemBtnD) {
        var mIdD = moreItemBtnD.dataset.itMore || moreItemBtnD.dataset.bkMore;
        var rowCardD = moreItemBtnD.closest('[data-it-row], [data-bk-row]');
        var nxtExpD = !(BR_STATE.tripExpandedItems && BR_STATE.tripExpandedItems[mIdD]);
        BR_STATE.tripExpandedItems = BR_STATE.tripExpandedItems || {};
        BR_STATE.tripExpandedItems[mIdD] = nxtExpD;
        if (rowCardD) rowCardD.classList.toggle('is-expanded', nxtExpD);
        moreItemBtnD.textContent = nxtExpD ? 'Sembunyikan' : 'Tampilkan';
        moreItemBtnD.setAttribute('aria-expanded', nxtExpD ? 'true' : 'false');
        return;
      }
      if (t.closest('[data-it-done]')) { var id1 = t.closest('[data-it-done]').dataset.itDone, x1 = trAct.it.filter(function (x) { return x.id === id1; })[0]; if (x1) { x1.done = !x1.done; save(); renderTrip(); toast(x1.done ? 'Kegiatan ditandai selesai' : 'Status selesai dibatalkan'); } return; }
      if (t.closest('[data-trip-it-edit]')) {
        BR_STATE.tripEditItId = t.closest('[data-trip-it-edit]').dataset.tripItEdit;
        var itEditObjD = (trAct.it || []).filter(function (x) { return x.id === BR_STATE.tripEditItId; })[0];
        if (itEditObjD && itEditObjD.day && typeof tripSetDayOpen === 'function') {
          tripSetDayOpen(BR_STATE, trAct.id, itEditObjD.day, true);
        }
        renderTrip();
        if (typeof tripScrollToEditForm === 'function') tripScrollToEditForm($('trip-itin-form'), 'it-place', false);
        else if ($('trip-itin-form') && $('trip-itin-form').scrollIntoView) { try { $('trip-itin-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
        return;
      }
      if (t.closest('[data-it-cancel]')) {
        var prevItId = BR_STATE.tripEditItId;
        BR_STATE.tripEditItId = null;
        renderTrip();
        if (prevItId && typeof tripScrollBackToEditedRow === 'function') tripScrollBackToEditedRow($('trip-root') && $('trip-root').querySelector('[data-it-row="' + prevItId + '"]'), false);
        return;
      }
      if (t.closest('[data-trip-it-del]')) {
        var id2 = t.closest('[data-trip-it-del]').dataset.tripItDel,
          x2 = (trAct.it || []).filter(function (x) { return x.id === id2; })[0];
        if (x2) brTripConfirmDel(
          'Hapus kegiatan <b>' + esc(x2.place || 'ini') + '</b>?',
          'Sebelum menghapus kegiatan',
          function () {
            trAct.it = trAct.it.filter(function (x) { return x.id !== id2; });
            if (BR_STATE.tripEditItId === id2) BR_STATE.tripEditItId = null;
          },
          'Kegiatan dihapus.',
          false
        );
        return;
      }
      if (t.closest('[data-it-act]')) {
        var actBtnItD = t.closest('[data-it-act]');
        brOpenActualModal('it', actBtnItD.dataset.itAct, actBtnItD);
        return;
      }
      if (t.closest('[data-bk-act]')) {
        var actBtnBkD = t.closest('[data-bk-act]');
        brOpenActualModal('bk', actBtnBkD.dataset.bkAct, actBtnBkD);
        return;
      }
      if (t.closest('[data-bk-pay]')) { var id3 = t.closest('[data-bk-pay]').dataset.bkPay, x3 = trAct.bk.filter(function (x) { return x.id === id3; })[0]; if (x3) { var lockMsg = typeof tripToggleBkPaid === 'function' ? tripToggleBkPaid(trAct, x3) : (x3.paid = !x3.paid, x3.paid ? 'Ditandai lunas' : 'Lunas dibatalkan'); save(); renderTrip(); if (lockMsg) toast(lockMsg); } return; }
      if (t.closest('[data-bk-edit]')) {
        BR_STATE.tripEditBkId = t.closest('[data-bk-edit]').dataset.bkEdit;
        renderTrip();
        if (typeof tripScrollToEditForm === 'function') tripScrollToEditForm($('trip-book-form'), 'bk-title', false);
        return;
      }
      if (t.closest('[data-bk-cancel]')) {
        var prevBkId = BR_STATE.tripEditBkId;
        BR_STATE.tripEditBkId = null;
        renderTrip();
        if (prevBkId && typeof tripScrollBackToEditedRow === 'function') tripScrollBackToEditedRow($('trip-root') && $('trip-root').querySelector('[data-bk-row="' + prevBkId + '"]'), false);
        return;
      }
      if (t.closest('[data-bk-del]')) {
        var id4 = t.closest('[data-bk-del]').dataset.bkDel,
          x4 = (trAct.bk || []).filter(function (x) { return x.id === id4; })[0];
        if (x4) brTripConfirmDel(
          'Hapus pemesanan <b>' + esc(x4.title || 'ini') + '</b>?',
          'Sebelum menghapus pemesanan',
          function () {
            trAct.bk = trAct.bk.filter(function (x) { return x.id !== id4; });
            if (BR_STATE.tripEditBkId === id4) BR_STATE.tripEditBkId = null;
          },
          'Pemesanan dihapus.',
          false
        );
        return;
      }
      if (t.closest('#br-trip-ck-std')) { CK_STD.forEach(function (txt) { if (!trAct.ck.some(function (x) { return x.text === txt; })) trAct.ck.push({ id: kid('c'), text: txt, done: false }); }); save(); renderTrip(); toast('Daftar standar ditambahkan'); return; }
      if (t.closest('[data-ck-del]')) {
        var id5 = t.closest('[data-ck-del]').dataset.ckDel,
          x5 = (trAct.ck || []).filter(function (x) { return x.id === id5; })[0];
        if (x5) brTripConfirmDel(
          'Hapus <b>' + esc(x5.text || 'barang ini') + '</b> dari checklist?',
          'Sebelum menghapus checklist',
          function () { trAct.ck = trAct.ck.filter(function (x) { return x.id !== id5; }); },
          'Barang dihapus.',
          false
        );
        return;
      }
      if (t.closest('[data-lk-del]')) {
        var id6 = t.closest('[data-lk-del]').dataset.lkDel,
          x6 = (trAct.lk || []).filter(function (x) { return x.id === id6; })[0];
        if (x6) brTripConfirmDel(
          'Hapus tautan <b>' + esc(x6.title || x6.url || 'ini') + '</b>?',
          'Sebelum menghapus tautan',
          function () { trAct.lk = trAct.lk.filter(function (x) { return x.id !== id6; }); },
          'Tautan dihapus.',
          false
        );
        return;
      }
      if (t.closest('#br-tg-edit')) {
        BR_STATE.tripGoalEdit = true;
        renderTrip();
        if (typeof tripScrollToEditForm === 'function') tripScrollToEditForm($('trip-goal-form'), 'tg-t', false);
        return;
      }
      if (t.closest('#br-tg-cancel')) {
        BR_STATE.tripGoalEdit = false;
        renderTrip();
        if (typeof tripScrollBackToEditedRow === 'function') tripScrollBackToEditedRow($('br-tg-card'), false);
        return;
      }
      if (t.closest('#br-tg-del')) {
        if (trAct.goal) brTripConfirmDel(
          'Hapus target tabungan perjalanan ini?',
          'Sebelum menghapus target tabungan',
          function () { trAct.goal = null; BR_STATE.tripGoalEdit = false; },
          'Target tabungan dihapus.',
          true
        );
        return;
      }
    }

    // 9. Alat & Mobile Sheet Navigation & External Tools
    var goSettings = t.closest('#alat-menu [data-go="settings"], [data-mob-go="settings"]');
    if (goSettings) {
      if (alatMenu) alatMenu.classList.remove('open');
      if ($('mobile-more-sheet')) $('mobile-more-sheet').classList.remove('open');
      brOpenYrPanel();
      return;
    }
    var goTrip = t.closest('#alat-menu [data-go="trip"], [data-mob-go="trip"]');
    if (goTrip) {
      if (alatMenu) alatMenu.classList.remove('open');
      if ($('mobile-more-sheet')) $('mobile-more-sheet').classList.remove('open');
      setMode('trip'); return;
    }
    var mobSim = t.closest('[data-mob-go="sim"]');
    if (mobSim) { if ($('mobile-more-sheet')) $('mobile-more-sheet').classList.remove('open'); setMode('rencana'); tab('sim'); return; }
    var mobBk = t.closest('[data-mob-go="backup"]');
    if (mobBk) { if ($('mobile-more-sheet')) $('mobile-more-sheet').classList.remove('open'); if ($('bk')) $('bk').click(); return; }
    var mobThm = t.closest('[data-mob-thm]');
    if (mobThm && $('thm')) { $('thm').click(); return; }
    if (t.closest('#br-btn-signout') && typeof sb !== 'undefined' && sb && sbUser) {
      var doOut = typeof rkSignOut === 'function' ? rkSignOut() : sb.auth.signOut({ scope: 'local' });
      Promise.resolve(doOut).then(function () { brCloseModal('lg'); toast('Keluar dari akun.'); });
      return;
    }
  });

  // Form submissions & live inputs
  sh.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'where-month-select') { BR_STATE.whereMonth = +t.value; BR_STATE.whereLock = null; renderWhereMoney(); rkAnimateChartOnly($('jar-main-stage')); }
    else if (t.id === 'kas-debt-kind') { BR_STATE.kasDebtKind = t.value || 'utang'; renderKas(); }
    else if (t.id === 'kas-filter-cat') renderKas();
    else if (t.id === 'item-cycle') { brSyncItemCycleCustomRow(); }
    else if (t.id === 'item-cycle-custom-unit') { if ($('item-form-err')) $('item-form-err').textContent = ''; }
    else if (t.id === 'item-date' && ISO_RE.test(t.value)) { brSyncItemDateUI(t.value); }
    else if (t.dataset && t.dataset.brSmtog != null) {
      var sIdx = +t.dataset.brSmtog;
      if (SIM[sIdx]) { SIM[sIdx].off = !t.checked; renderSim(); }
    }
    else if (t.id === 'sim-new-mode' || t.id === 'sim-new-rep' || t.id === 'sim-new-item') {
      if (typeof brSyncSimFormMode === 'function') brSyncSimFormMode();
    }
    else if (t.dataset && t.dataset.krngMonSel) {
      BR_STATE.kasRangeViewMonth = Math.max(0, Math.min(11, +t.value || 0));
      brDrawKasRangeCal();
    }
    else if (t.id === 'kp-use-budget') syncDeskTripBudgetWrap();
    else if (t.id === 'kp-multi-cur' && typeof tripHandleFxsToggleChange === 'function') {
      var trEditTogD = BR_STATE.tripModalMode === 'edit' && BR_STATE.tripEditId ? ALL.kas.pr[BR_STATE.tripEditId] : null;
      tripHandleFxsToggleChange($('kp-multi-cur'), $('kp-fxs-wrap'), $('kp-fxs-list'), $('kp-fxs-add'), $('kp-fxs-err'), trEditTogD, function () { return BR_STATE.tripFxsDraft || []; }, function (v) { BR_STATE.tripFxsEnabled = !!v; }, toast);
    }
    else if (t.id === 'trip-note-box' && tp()) { clearTimeout(window._brNoteT); tp().note = t.value; save(); toast('Catatan disimpan'); }
    else if (t.dataset && t.dataset.dtDay && tp()) { clearTimeout(window._brDtT); tp().dt[t.dataset.dtDay] = t.value; save(); toast('Judul hari disimpan'); }
    else if (t.id === 'act-m-use-fx' || t.id === 'act-m-au') {
      if (typeof tripSetFieldError === 'function') tripSetFieldError('act-m-ak-err', $('act-m-ak'), '', false);
      brSyncActualPreview();
    }
    else if (t.id === 'it-cur' || t.id === 'bk-cur') {
      var rtElCurD = $(t.id === 'it-cur' ? 'it-rt' : 'bk-rt');
      if (rtElCurD && !(rtElCurD.dataset && rtElCurD.dataset.userEdited === '1')) rtElCurD.value = '';
      brSyncTripEqPrev();
    }
    else if (t.dataset && t.dataset.ckTog) {
      var trC = tp(), c0 = trC && trC.ck.filter(function (x) { return x.id === t.dataset.ckTog; })[0];
      if (c0) { c0.done = t.checked; save(); renderTrip(); }
    }
  });

  sh.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'kas-search') renderKas();
    else if (t.id === 'qp-input') brUpdateQuickParsePreview();
    else if (t.id === 'item-cycle-custom-n') { if ($('item-form-err')) $('item-form-err').textContent = ''; }
    else if (t.id === 'act-m-ax' || t.id === 'act-m-ak') {
      if (t.id === 'act-m-ax' && typeof tripSetFieldError === 'function') tripSetFieldError('act-m-ax-err', t, '', false);
      if (t.id === 'act-m-ak' && typeof tripSetFieldError === 'function') tripSetFieldError('act-m-ak-err', t, '', false);
      brSyncActualPreview();
    }
    else if (t.id === 'it-est' || t.id === 'bk-amt') brSyncTripEqPrev();
    else if (t.id === 'it-link' && typeof tripSetFieldError === 'function') tripSetFieldError('it-link-err', t, '', false);
    else if (t.id === 'bk-link' && typeof tripSetFieldError === 'function') tripSetFieldError('bk-link-err', t, '', false);
    else if (t.id === 'it-rt' || t.id === 'bk-rt') { if (t.dataset) t.dataset.userEdited = '1'; brSyncTripEqPrev(); }
    else if (t.id === 'kp-rate' || t.id === 'kp-cur' || t.id === 'br-xl-rate' || t.id === 'br-xl-cur') { brSyncRateReadHints(); }
    else if (t.closest && t.closest('#kp-fxs-list') && BR_STATE.tripFxsDraft) {
      var idxFxD = t.dataset.fxCode != null ? +t.dataset.fxCode : (t.dataset.fxRate != null ? +t.dataset.fxRate : -1);
      if (idxFxD >= 0 && BR_STATE.tripFxsDraft[idxFxD]) {
        if (t.dataset.fxCode != null) BR_STATE.tripFxsDraft[idxFxD].c = t.value.toUpperCase();
        if (t.dataset.fxRate != null) BR_STATE.tripFxsDraft[idxFxD].rRaw = t.value;
        var fxRowD = $('kp-fxs-list') && $('kp-fxs-list').querySelector('[data-fx-read="' + idxFxD + '"]');
        if (fxRowD && typeof tripSyncRateReadEl === 'function') {
          var drD = BR_STATE.tripFxsDraft[idxFxD];
          tripSyncRateReadEl(fxRowD, drD.rRaw != null ? drD.rRaw : drD.r, drD.c || '');
        }
      }
    }
    else if (t.id === 'trip-note-box' && tp()) {
      tp().note = t.value; clearTimeout(window._brNoteT); window._brNoteT = setTimeout(function () { save(); toast('Catatan disimpan'); }, 350);
    } else if (t.dataset && t.dataset.dtDay && tp()) {
      tp().dt[t.dataset.dtDay] = t.value; clearTimeout(window._brDtT); window._brDtT = setTimeout(function () { save(); toast('Judul hari disimpan'); }, 350);
    }
  });

  sh.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id === 'kas-form') {
      e.preventDefault();
      var P = kasLinked(), amt = getRpVal('kas-amount'), note = ($('kas-note') && $('kas-note').value || '').trim(),
        isDebt = BR_STATE.kasType === 'debt', dDate = BR_STATE.kasDate || todayISO();
      if (!P || !(amt > 0)) { rkShakeInvalid($('kas-amount')); toast('Isi nominal yang valid.'); return; }
      var entry;
      if (isDebt) {
        var dkind = $('kas-debt-kind') ? $('kas-debt-kind').value : (BR_STATE.kasDebtKind || 'utang');
        var person = ($('kas-debt-person') && $('kas-debt-person').value || '').trim().slice(0, 40);
        if (!person) { rkShakeInvalid($('kas-debt-person')); toast('Isi nama orang.'); return; }
        var dMeta = brDebtKindMeta(dkind);
        entry = {
          id: BR_STATE.kasEditId || kid('k'),
          d: dDate,
          t: dMeta.dir,
          amt: amt,
          cat: dMeta.cat,
          note: person + ' · ' + dMeta.verb,
          pay: '',
          debt: true,
          debtKind: dkind,
          debtName: person,
        };
      } else {
        note = note.slice(0, 40);
        if (!note) { rkShakeInvalid($('kas-note')); toast('Isi nama transaksi.'); return; }
        entry = {
          id: BR_STATE.kasEditId || kid('k'),
          d: dDate,
          t: BR_STATE.kasType,
          amt: amt,
          cat: BR_STATE.kasCat,
          note: note,
          brandMode: (window.__rkDeskKasBrand && window.__rkDeskKasBrand.brandMode) || 'auto',
          brandOnlineDomain: (window.__rkDeskKasBrand && window.__rkDeskKasBrand.brandOnlineDomain) || '',
          pay: '',
        };
      }
      var linkedMatch = null;
      if (BR_STATE.kasEditId) {
        P.tx = P.tx.map(function (x) { return x.id === BR_STATE.kasEditId ? entry : x; });
        BR_STATE.kasEditId = null;
        if ($('kas-cancel-edit')) $('kas-cancel-edit').hidden = true;
      } else {
        entry.apkRecordedAt = Date.now();
        P.tx.push(entry);
        linkedMatch = entry.t === '-' && !entry.debt && typeof autoMatchTx === 'function' ? autoMatchTx(entry) : null;
      }
      f.reset();
      if ($('kas-debt-person')) $('kas-debt-person').value = '';
      setRpVal('kas-amount', '');
      if ($('kas-amount')) $('kas-amount').placeholder = '125.000';
      BR_STATE.kasDate = todayISO();
      save(); renderAll();
      if (linkedMatch && typeof toastLinked === 'function') toastLinked(linkedMatch);
      else toast('Transaksi kas tersimpan');
    } else if (f.id === 'quick-tx-form') {
      e.preventDefault();
      var Pq = kasLinked(), amtQ = getRpVal('qtx-amt'), catQ = $('qtx-cat') ? $('qtx-cat').value : 'Lainnya',
        noteQ = ($('qtx-note') && $('qtx-note').value || '').trim(), dQ = todayISO();
      if (!Pq || !(amtQ > 0)) { rkShakeInvalid($('qtx-amt')); return; }
      noteQ = noteQ.slice(0, 40);
      if (!noteQ) { rkShakeInvalid($('qtx-note')); toast('Isi nama transaksi.'); return; }
      Pq.tx.push({ id: kid('q'), apkRecordedAt: Date.now(), d: dQ, t: BR_STATE.quickTxType, amt: amtQ, cat: catQ, note: noteQ, brandMode: 'auto', brandOnlineDomain: window.__rkDeskQtxDom || '', pay: '' }); window.__rkDeskQtxDom = '';
      f.reset(); brCloseModal('modal-quick-tx'); save(); renderAll(); toast('Transaksi kilat tersimpan');
    } else if (f.id === 'item-form') {
      e.preventDefault();
      if ($('item-form-err')) $('item-form-err').textContent = '';
      var nameI = ($('item-name') && $('item-name').value || '').trim();
      var catI = BR_STATE.itemCat || 'Tagihan rutin';
      if (BR_STATE.itemEditId) {
        if (!nameI) {
          if ($('item-form-err')) $('item-form-err').textContent = 'Nama item belum diisi.';
          rkShakeInvalid($('item-name'));
          return;
        }
        S.items = S.items.map(function (x) {
          if (x.id != BR_STATE.itemEditId) return x;
          var dItE = window.__rkDeskItemBrand || {}; var updItD = Object.assign({}, x, { name: nameI, cat: catI, brandMode: dItE.brandMode || 'auto', brandOnlineDomain: dItE.brandOnlineDomain || '' }); if (typeof window.rkSyncPaidTxsForBillItem === 'function') window.rkSyncPaidTxsForBillItem(updItD); return updItD;
        });
        save(); resetForm(); renderAll(); toast('Item "' + nameI + '" diperbarui');
        return;
      }
      var priceI = getRpVal('item-price'),
        cycResI = brResolveCycleEl('item-cycle', 'item-cycle-custom-n', 'item-cycle-custom-unit', 'tiap bulan'),
        dateRaw = $('item-date') ? $('item-date').value : '',
        startI = ISO_RE.test(dateRaw) ? dateRaw : (ISO_RE.test(BR_STATE.inlineDates.itemDate) ? BR_STATE.inlineDates.itemDate : brDefaultItemDate());
      if (!nameI || !(priceI > 0) || cycResI.error || !ISO_RE.test(startI)) {
        var errMsg = !nameI ? 'Nama item belum diisi.' : !(priceI > 0) ? 'Nominal harus lebih dari Rp 0.' : cycResI.error ? cycResI.error : 'Tanggal jatuh tempo tidak valid.';
        var errTarget = !nameI ? $('item-name') : !(priceI > 0) ? $('item-price') : cycResI.error ? brCycleErrTarget(cycResI.field, cycResI.nEl, cycResI.uEl) : $('item-date-trigger');
        if ($('item-form-err')) $('item-form-err').textContent = errMsg;
        rkShakeInvalid(errTarget);
        return;
      }
      var dItA = window.__rkDeskItemBrand || {}; var objI = { id: Date.now() + Math.floor(Math.random() * 1000), name: nameI, price: priceI, n: cycResI.n, unit: cycResI.unit, start: startI, end: '', cnt: 0, cat: catI, brandMode: dItA.brandMode || 'auto', brandOnlineDomain: dItA.brandOnlineDomain || '', ch: [] };
      S.items.push(objI);
      save(); resetForm(); renderAll(); toast('Item "' + objI.name + '" disimpan');
    } else if (f.id === 'sim-add-form') {
      e.preventDefault();
      var setSimErr = function (msg) { if ($('sim-err')) $('sim-err').textContent = msg; };
      setSimErr('');
      var modeS = $('sim-new-mode') ? $('sim-new-mode').value : 'cashflow';
      var yS = brActiveYear();
      if (modeS === 'saldo') {
        var newSalS = getRpVal('sim-new-amt');
        if ($('sim-new-amt') && $('sim-new-amt').value.trim() === '') { setSimErr('Isi saldo awal baru.'); rkShakeInvalid($('sim-new-amt')); return; }
        SIM.push({ k: 'saldo', name: 'Saldo Awal Baru', amt: Math.max(0, newSalS), m: smEff() });
      } else if (modeS === 'stop' || modeS === 'price' || modeS === 'shift') {
        var itIdS = $('sim-new-item') ? $('sim-new-item').value : '';
        if (!itIdS) { setSimErr('Pilih tagihan yang masih punya jadwal tersisa.'); rkShakeInvalid($('sim-new-item')); return; }
        if (modeS === 'shift') {
          var fromS = $('sim-new-shift-from') ? $('sim-new-shift-from').value : '';
          var toS = $('sim-new-shift-to') ? $('sim-new-shift-to').value : '';
          if (!fromS || !toS || toS.slice(0, 4) !== String(yS)) { setSimErr('Pilih tanggal geser yang valid di tahun ' + yS + '.'); rkShakeInvalid($('sim-new-shift-to')); return; }
          if (fromS === toS) { setSimErr('Tanggal baru harus berbeda dari tanggal asal.'); rkShakeInvalid($('sim-new-shift-to')); return; }
          SIM.push({ k: 'shift', id: itIdS, m: +fromS.slice(5, 7) - 1, from: fromS, to: toS });
        } else {
          var mmS = $('sim-new-month') && $('sim-new-month').value !== '' ? +$('sim-new-month').value : smEff();
          if (modeS === 'price') {
            var pS = getRpVal('sim-new-amt');
            if (!(pS > 0)) { setSimErr('Isi harga baru yang valid.'); rkShakeInvalid($('sim-new-amt')); return; }
            SIM.push({ k: 'price', id: itIdS, m: mmS, amt: pS });
          } else {
            SIM.push({ k: 'stop', id: itIdS, m: mmS });
          }
        }
      } else {
        var dirS = $('sim-new-dir') ? $('sim-new-dir').value : '1',
          titleS = ($('sim-new-title') && $('sim-new-title').value || '').trim().slice(0, 30),
          amtS = getRpVal('sim-new-amt'),
          repS = $('sim-new-rep') ? $('sim-new-rep').value : 'bulan',
          mmCf = $('sim-new-month') && $('sim-new-month').value !== '' ? +$('sim-new-month').value : smEff(),
          cntS = Math.max(1, Math.min(12, parseInt($('sim-new-cnt') ? $('sim-new-cnt').value : '3', 10) || 1));
        if (!titleS) { setSimErr('Isi nama skenario.'); rkShakeInvalid($('sim-new-title')); return; }
        if (!(amtS > 0)) { setSimErr('Isi nominal yang valid.'); rkShakeInvalid($('sim-new-amt')); return; }
        SIM.push({ k: dirS === '-1' ? 'out' : 'in', name: titleS, amt: amtS, m: mmCf, rep: repS, n: cntS });
      }
      f.reset();
      if ($('sim-new-mode')) $('sim-new-mode').value = modeS;
      renderSim(); toast('Skenario ditambahkan');
    } else if (f.id === 'trip-meta-form') {
      e.preventDefault();
      var nmT = ($('kp-name') && $('kp-name').value || '').trim();
      if (!nmT) { rkShakeInvalid($('kp-name')); return; }
      var budT = ($('kp-use-budget') && $('kp-use-budget').value === '1') ? getRpVal('kp-budget') : 0,
        curT = ($('kp-cur') && $('kp-cur').value || '').trim().toUpperCase(),
        rateRawT = $('kp-rate') && $('kp-rate').value,
        rateT = typeof tripParseRateLocale === 'function' ? tripParseRateLocale(rateRawT) : 0,
        stT = BR_STATE.inlineDates.kpStart || '', enT = BR_STATE.inlineDates.kpEnd || '';
      var metaErrT = typeof tripValidateMetaInput === 'function' ? tripValidateMetaInput(stT, enT, curT, rateRawT) : null;
      if (metaErrT) {
        var shakeT = metaErrT.field === 'end' ? ($('kp-end-btn') || $('kp-name')) : metaErrT.field === 'cur' ? $('kp-cur') : $('kp-rate');
        rkShakeInvalid(shakeT);
        toast(metaErrT.error);
        return;
      }
      var isEditMetaD = (BR_STATE.tripModalMode === 'edit' && tp());
      var fxResD = { error: '', fxs: [], renames: [] };
      if (BR_STATE.tripFxsEnabled && typeof tripValidateFxsRows === 'function') {
        fxResD = tripValidateFxsRows(curT, BR_STATE.tripFxsDraft || []);
        if (fxResD.error) {
          if ($('kp-fxs-err')) $('kp-fxs-err').textContent = fxResD.error;
          toast(fxResD.error);
          return;
        }
      } else if (isEditMetaD && typeof tripCountAllExtraCurUsage === 'function') {
        var uOffD = tripCountAllExtraCurUsage(tp());
        if (uOffD.total > 0) {
          var offMsgD = tripFormatCurUsageMsg(uOffD);
          if ($('kp-fxs-err')) $('kp-fxs-err').textContent = offMsgD;
          toast(offMsgD);
          return;
        }
      }
      var commitMetaD = function () {
        if (isEditMetaD) {
          var trMetaD = tp();
          Object.assign(trMetaD, { name: nmT, start: stT, end: enT, budget: budT, cur: curT, rate: curT ? rateT : 0 });
          if (BR_STATE.tripFxsEnabled) {
            if (typeof tripApplyFxsRenames === 'function') tripApplyFxsRenames(trMetaD, fxResD.renames);
            trMetaD.fxs = fxResD.fxs;
          } else {
            delete trMetaD.fxs;
          }
        } else {
          var idNew = kid('p');
          var newProfD = { id: idNew, name: nmT, link: false, saldo: 0, tx: [], start: stT, end: enT, budget: budT, cur: curT, rate: curT ? rateT : 0, dt: {}, it: [], bk: [], lk: [], ck: [], note: '', goal: null };
          if (BR_STATE.tripFxsEnabled) newProfD.fxs = fxResD.fxs;
          ALL.kas.pr[idNew] = newProfD;
          tripAct = idNew; BR_STATE.tripView = 'detail'; BR_STATE.tripSubTab = 'ring';
        }
        brCloseModal('modal-trip-form'); save(); renderAll(); toast(isEditMetaD ? 'Perjalanan diperbarui' : 'Perjalanan dibuat');
      };
      if (isEditMetaD && typeof tripCountItemsOutsideRange === 'function') {
        var outMetaD = tripCountItemsOutsideRange(tp(), stT, enT);
        if (outMetaD > 0) {
          askConfirm(outMetaD + ' item berada di luar rentang baru. Tetap simpan?', commitMetaD, 'Tetap simpan', 'Konfirmasi rentang tanggal');
          return;
        }
      }
      commitMetaD();
    } else if (f.id === 'trip-xl-form') {
      e.preventDefault();
      var dXlB = BR_STATE.xlPending;
      if (!dXlB || typeof xlValidateMeta !== 'function' || typeof xlBuildProfile !== 'function') return;
      var vXlB = xlValidateMeta(dXlB, $('br-xl-name') && $('br-xl-name').value, $('br-xl-cur') && $('br-xl-cur').value, $('br-xl-rate') && $('br-xl-rate').value);
      if (vXlB.error) {
        if ($('br-xl-err')) $('br-xl-err').textContent = vXlB.error;
        var badXlB = !$('br-xl-name').value.trim() ? $('br-xl-name') : (/kurs/i.test(vXlB.error) ? $('br-xl-rate') : $('br-xl-cur'));
        rkShakeInvalid(badXlB);
        return;
      }
      var builtXlB = xlBuildProfile(dXlB, vXlB.name, vXlB.cur, vXlB.rate);
      BR_STATE.xlPending = null;
      ALL.kas.pr[builtXlB.id] = builtXlB.profile;
      brCloseModal('modal-trip-xl');
      save(); setMode('trip'); setTrip(builtXlB.id); BR_STATE.tripView = 'detail'; BR_STATE.tripSubTab = 'ring'; renderAll();
      toast('Perjalanan diimpor: ' + dXlB.it.length + ' kegiatan, ' + dXlB.bk.length + ' pemesanan.' + (typeof tripImportOfflineNote === 'function' ? tripImportOfflineNote() : ''));
    } else if (f.id === 'trip-itin-form' && tp()) {
      e.preventDefault();
      var trI = tp();
      var editItIdD = BR_STATE.tripEditItId;
      var oldItD = editItIdD ? (trI.it || []).filter(function (x) { return x.id === editItIdD; })[0] : null;
      var dayItD = BR_STATE.inlineDates.itDay || trI.start || todayISO();
      var itDayTrigD = $('trip-itin-form') && $('trip-itin-form').querySelector('[data-ical-trig^="it-day-cal"]');
      var itDtErrD = typeof tripValidateItinDate === 'function' ? tripValidateItinDate(trI, dayItD, oldItD) : null;
      if (itDtErrD) {
        if (typeof tripSetFieldError === 'function') tripSetFieldError('it-day-err', itDayTrigD, itDtErrD.error, false);
        toast(itDtErrD.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('it-day-err', itDayTrigD, '', false);
      var itLinkResD = typeof tripValidateAndNormUrl === 'function'
        ? tripValidateAndNormUrl($('it-link') && $('it-link').value)
        : { ok: true, url: ($('it-link') && $('it-link').value || '').trim(), error: '' };
      if (!itLinkResD.ok) {
        if (typeof tripSetFieldError === 'function') tripSetFieldError('it-link-err', $('it-link'), itLinkResD.error, false);
        rkShakeInvalid($('it-link'));
        toast(itLinkResD.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('it-link-err', $('it-link'), '', false);
      var itCurSpecD = typeof tripParseCurSelectVal === 'function' ? tripParseCurSelectVal(trI, $('it-cur') && $('it-cur').value) : { fx: $('it-cur') && $('it-cur').value === 'fx', c: '' };
      var objIt = {
        id: editItIdD || kid('it'),
        day: dayItD,
        time: ($('it-t1') && $('it-t1').value || '').replace('.', ':'),
        time2: ($('it-t2') && $('it-t2').value || '').replace('.', ':'),
        place: ($('it-place') && $('it-place').value || '').trim(),
        est: getRpVal('it-est'),
        fx: !!(trI.cur && itCurSpecD.fx),
        pay: $('it-pay') ? $('it-pay').value : 'cash',
        cat: $('it-cat') ? $('it-cat').value : 'Lainnya',
        link: itLinkResD.url,
        note: ($('it-note') && $('it-note').value || '').trim(),
        done: false,
      };
      if (objIt.fx && itCurSpecD.c) objIt.c = itCurSpecD.c;
      if (!objIt.place) { rkShakeInvalid($('it-place')); return; }
      var commitItSubmitD = function (stripActual) {
        if (editItIdD) {
          trI.it = trI.it.map(function (x) {
            if (x.id !== editItIdD) return x;
            var patchItD = Object.assign({}, objIt, { done: x.done });
            var mergedItD = typeof tripMergeItemEdit === 'function' ? tripMergeItemEdit(x, patchItD, $('it-rt'), false) : Object.assign({}, x, patchItD);
            if (stripActual) {
              delete mergedItD.ax;
              delete mergedItD.ak;
              delete mergedItD.au;
            }
            return mergedItD;
          });
          BR_STATE.tripEditItId = null;
        } else trI.it.push(objIt);
        save(); renderTrip();
        if (editItIdD) {
          toast('Kegiatan diperbarui');
          if (typeof tripScrollBackToEditedRow === 'function') {
            tripScrollBackToEditedRow($('trip-root') && $('trip-root').querySelector('[data-it-row="' + editItIdD + '"]'), false);
          }
        } else {
          var savedItIdD = objIt.id, savedTrItIdD = trI.id;
          toast('Kegiatan disimpan', null, {
            tone: 'success',
            duration: 7000,
            action: {
              label: 'Lihat',
              onClick: function () {
                if (typeof tripFocusItemFromToast === 'function') tripFocusItemFromToast(savedTrItIdD, 'itin', savedItIdD, false);
              },
            },
          });
        }
      };
      if (editItIdD && oldItD && typeof tripConfirmCurrencyChangeIfActual === 'function') {
        tripConfirmCurrencyChangeIfActual(trI, oldItD, objIt.fx, objIt.c, commitItSubmitD);
      } else {
        commitItSubmitD(false);
      }
    } else if (f.id === 'trip-book-form' && tp()) {
      e.preventDefault();
      var trB = tp();
      var editBkIdD = BR_STATE.tripEditBkId;
      var oldBkD = editBkIdD ? (trB.bk || []).filter(function (x) { return x.id === editBkIdD; })[0] : null;
      var bkCurSpecD = typeof tripParseCurSelectVal === 'function' ? tripParseCurSelectVal(trB, $('bk-cur') && $('bk-cur').value) : { fx: $('bk-cur') && $('bk-cur').value === 'fx', c: '' };
      var bkStTrigD = $('trip-book-form') && $('trip-book-form').querySelector('[data-ical-trig^="bk-start-cal"]');
      var bkEndTrigD = $('trip-book-form') && $('trip-book-form').querySelector('[data-ical-trig^="bk-end-cal"]');
      var patchBk = {
        title: ($('bk-title') && $('bk-title').value || '').trim(),
        amt: getRpVal('bk-amt'),
        fx: !!(trB.cur && bkCurSpecD.fx),
        a: BR_STATE.inlineDates.bkStart || '',
        b: BR_STATE.inlineDates.bkEnd || '',
        cat: $('bk-cat') ? $('bk-cat').value : 'Transport',
      };
      if (patchBk.fx && bkCurSpecD.c) patchBk.c = bkCurSpecD.c;
      if (!patchBk.title) { rkShakeInvalid($('bk-title')); return; }
      if (!(patchBk.amt > 0)) { rkShakeInvalid($('bk-amt')); return; }
      var bkDtErr = typeof tripValidateBookingDates === 'function'
        ? tripValidateBookingDates(trB, patchBk.a, patchBk.b, oldBkD)
        : (typeof tripValidateDates === 'function' ? tripValidateDates(patchBk.a, patchBk.b) : null);
      if (bkDtErr) {
        var badTrigsD = bkDtErr.field === 'end' && !bkDtErr.badStart
          ? [bkEndTrigD]
          : (bkDtErr.badStart && bkDtErr.badEnd ? [bkStTrigD, bkEndTrigD] : [bkStTrigD || bkEndTrigD]);
        if (typeof tripSetFieldError === 'function') tripSetFieldError('bk-date-err', badTrigsD, bkDtErr.error, false);
        toast(bkDtErr.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('bk-date-err', [bkStTrigD, bkEndTrigD], '', false);
      var bkLinkResD = typeof tripValidateAndNormUrl === 'function'
        ? tripValidateAndNormUrl($('bk-link') && $('bk-link').value)
        : { ok: true, url: '', error: '' };
      if (!bkLinkResD.ok) {
        if (typeof tripSetFieldError === 'function') tripSetFieldError('bk-link-err', $('bk-link'), bkLinkResD.error, false);
        rkShakeInvalid($('bk-link'));
        toast(bkLinkResD.error);
        return;
      }
      if (typeof tripSetFieldError === 'function') tripSetFieldError('bk-link-err', $('bk-link'), '', false);
      patchBk.link = bkLinkResD.url;
      var commitBkSubmitD = function (stripActualBk) {
        var newBkIdD = '';
        if (editBkIdD) {
          trB.bk = trB.bk.map(function (x) {
            if (x.id !== editBkIdD) return x;
            var mergedBkD = typeof tripMergeBkEdit === 'function' ? tripMergeBkEdit(x, patchBk, $('bk-rt')) : Object.assign({}, x, patchBk);
            if (stripActualBk) {
              delete mergedBkD.ax;
              delete mergedBkD.ak;
              delete mergedBkD.au;
            }
            return mergedBkD;
          });
          BR_STATE.tripEditBkId = null;
        } else {
          newBkIdD = kid('bk');
          trB.bk.push(Object.assign({ id: newBkIdD, pay: 'on', paid: false, rec: '' }, patchBk));
        }
        save(); renderTrip();
        if (editBkIdD) {
          toast('Pemesanan diperbarui');
          if (typeof tripScrollBackToEditedRow === 'function') {
            tripScrollBackToEditedRow($('trip-root') && $('trip-root').querySelector('[data-bk-row="' + editBkIdD + '"]'), false);
          }
        } else {
          var savedTrBkIdD = trB.id;
          toast('Pemesanan disimpan', null, {
            tone: 'success',
            duration: 7000,
            action: {
              label: 'Lihat',
              onClick: function () {
                if (typeof tripFocusItemFromToast === 'function') tripFocusItemFromToast(savedTrBkIdD, 'book', newBkIdD, false);
              },
            },
          });
        }
      };
      if (editBkIdD && oldBkD && typeof tripConfirmCurrencyChangeIfActual === 'function') {
        tripConfirmCurrencyChangeIfActual(trB, oldBkD, patchBk.fx, patchBk.c, commitBkSubmitD);
      } else {
        commitBkSubmitD(false);
      }
    } else if (f.id === 'trip-actual-form' && tp()) {
      e.preventDefault();
      var tgtSaveD = BR_STATE.tripActTarget, trActSaveD = tp();
      if (!tgtSaveD || !trActSaveD) return;
      var isBkSaveD = tgtSaveD.kind === 'bk';
      var arrSaveD = isBkSaveD ? (trActSaveD.bk || []) : (trActSaveD.it || []);
      var itemSaveD = arrSaveD.filter(function (o) { return o && o.id === tgtSaveD.id; })[0];
      if (!itemSaveD) return;
      if (typeof tripApplyActualSubmit === 'function') {
        var resActD = tripApplyActualSubmit(trActSaveD, itemSaveD, 'act-m', false);
        if (!resActD || !resActD.ok) return;
      }
      var savedScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
      var focusBackIdD = itemSaveD.id, focusBackAttrD = isBkSaveD ? 'data-bk-act' : 'data-it-act';
      save();
      BR_STATE._tripActReturnFocus = null;
      brCloseModal('modal-trip-actual');
      renderTrip();
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        try { window.scrollTo(0, savedScrollY); } catch (err) {}
      }
      var backBtnD = $('trip-root') && $('trip-root').querySelector('[' + focusBackAttrD + '="' + focusBackIdD + '"]');
      if (backBtnD && typeof backBtnD.focus === 'function') {
        try { backBtnD.focus({ preventScroll: true }); } catch (err) {}
      }
      toast('Harga aktual disimpan');
    } else if (f.id === 'trip-ck-form' && tp()) {
      e.preventDefault();
      var txtC = ($('trip-ck-input') && $('trip-ck-input').value || '').trim();
      if (!txtC) { rkShakeInvalid($('trip-ck-input')); return; }
      tp().ck.push({ id: kid('c'), text: txtC, done: false }); save(); renderTrip(); toast('Checklist ditambahkan');
    } else if (f.id === 'trip-lk-form' && tp()) {
      e.preventDefault();
      var tl = ($('trip-lk-title') && $('trip-lk-title').value || '').trim(), ul = ($('trip-lk-url') && $('trip-lk-url').value || '').trim();
      if (!tl || !ul) { rkShakeInvalid(!tl ? $('trip-lk-title') : $('trip-lk-url')); return; }
      var normLkD = /^https?:\/\//i.test(ul) ? ul : (/^[a-z]+:/i.test(ul) ? ul : 'https://' + ul);
      var validLkD = typeof okUrl === 'function' ? okUrl(normLkD) : /^https?:\/\/[^\s"'<>]+$/i.test(normLkD);
      if (!validLkD) { rkShakeInvalid($('trip-lk-url')); toast('Tautan tidak valid'); return; }
      tp().lk.push({ id: kid('l'), title: tl, url: normLkD }); save(); renderTrip(); toast('Tautan ditambahkan');
    } else if (f.id === 'trip-goal-form' && tp()) {
      e.preventDefault();
      var tVal = getRpVal('tg-t'), s0Val = getRpVal('tg-s0'), linkG = !$('tg-link') || $('tg-link').value !== '0',
        fromG = ($('tg-from') && $('tg-from').value) || todayISO().slice(0, 7), toG = ($('tg-to') && $('tg-to').value) || (S.year + '-12'),
        gc = typeof goalCompute === 'function'
          ? goalCompute(tVal, s0Val, fromG, toG, linkG)
          : (function () {
              var okM = /^\d{4}-\d{2}$/.test(fromG) && /^\d{4}-\d{2}$/.test(toG) && toG >= fromG;
              var nM = okM && typeof monthList === 'function' ? monthList(fromG, toG).length : 0;
              return { link: linkG, t: tVal, s0: s0Val, from: fromG, to: toG, n: nM, per: nM && tVal > s0Val ? Math.ceil((tVal - s0Val) / nM / 1000) * 1000 : 0 };
            })();
      if (!(gc.t > 0)) { rkShakeInvalid($('tg-t')); toast('Isi target tabungan.'); return; }
      if (!gc.n) { rkShakeInvalid($('tg-to')); toast('Bulan terakhir tidak boleh sebelum bulan mulai.'); return; }
      if (!gc.per) { rkShakeInvalid($('tg-t')); toast('Dana yang terkumpul sudah mencapai target.'); return; }
      var wasGoalEditD = !!BR_STATE.tripGoalEdit;
      tp().goal = { t: gc.t, s0: gc.s0, from: gc.from, to: gc.to, per: gc.per, link: gc.link };
      BR_STATE.tripGoalEdit = false; save(); renderAll(); toast('Target tabungan disimpan');
      if (wasGoalEditD && typeof tripScrollBackToEditedRow === 'function') {
        tripScrollBackToEditedRow($('br-tg-card'), false);
      }
    }
  });

  if ($('kas-range-popover') && !$('kas-range-popover').__rkHoverBound) {
    $('kas-range-popover').__rkHoverBound = true;
    $('kas-range-popover').addEventListener('mouseover', function (e) {
      if (!BR_STATE.kasRangeDraftStart) return;
      var dayBtn = e.target.closest('[data-krng-d]');
      if (!dayBtn) return;
      var ds = dayBtn.dataset.krngD || '';
      if (BR_STATE.kasRangeHoverDate !== ds) {
        BR_STATE.kasRangeHoverDate = ds;
        brPaintKasRangePreview($('kas-range-popover'));
      }
    });
    $('kas-range-popover').addEventListener('mouseleave', function () {
      if (!BR_STATE.kasRangeDraftStart || !BR_STATE.kasRangeHoverDate) return;
      BR_STATE.kasRangeHoverDate = '';
      brPaintKasRangePreview($('kas-range-popover'));
    });
  }

  // Global close popovers & N shortcut
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#notif-popover, #btn-notif') && $('notif-popover')) {
      $('notif-popover').classList.remove('open');
      if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
    }
    if (!e.target.closest('#alat-menu, #alat-btn') && alatMenu) { alatMenu.classList.remove('open'); if (alatBtn) alatBtn.setAttribute('aria-expanded', 'false'); }
    if (!e.target.closest('#chip-popover, [data-chip-it]') && $('chip-popover')) $('chip-popover').classList.remove('open');
    if (!e.target.closest('#browser-shell .custom-picker-wrap') && !e.target.closest('#browser-shell .mselect')) closeAllPickersAndMenus(null);
  });

  document.addEventListener('keydown', function (e) {
    if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return;
    var tag = ((e.target && e.target.tagName) || '').toLowerCase();
    if (e.key === 'Escape') {
      var openMs = document.querySelector('#browser-shell .mselect.open'),
        openPop = document.querySelector('#browser-shell .picker-popover.open');
      if (openMs || openPop) {
        var restoreBtn = openMs ? openMs.querySelector('.mselect-trigger') : null;
        closeAllPickersAndMenus(null);
        if (restoreBtn && typeof restoreBtn.focus === 'function') { try { restoreBtn.focus({ preventScroll: true }); } catch (err) {} }
        return;
      }
      if ($('chip-popover')) $('chip-popover').classList.remove('open');
      if ($('notif-popover')) {
        $('notif-popover').classList.remove('open');
        if (typeof rkSyncNotifOpenUI === 'function') rkSyncNotifOpenUI();
      }
      if (alatMenu) alatMenu.classList.remove('open');
      if ($('mobile-more-sheet')) $('mobile-more-sheet').classList.remove('open');
      closeAllPickersAndMenus(null);
      ['yr-panel', 'modal-scenario', 'modal-quick-tx', 'modal-backup', 'modal-trip-form', 'modal-trip-share', 'modal-trip-xl', 'modal-trip-actual', 'modal-report', 'lg', 'cf'].forEach(brCloseModal);
    } else if (e.key.toLowerCase() === 'n' && !['input', 'textarea', 'select'].includes(tag) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      brOpenModal('modal-quick-tx');
    }
  });
}

function renderHeaderSummaryIfNeeded() {
  if (typeof renderShell === 'function') renderShell();
}

function renderBrowserApp() {
  brBindEvents();
  brPopulateYrControls();
  brSyncAccountUI();
  brRenderLgModal();
  renderDesktopNotifs();
}

