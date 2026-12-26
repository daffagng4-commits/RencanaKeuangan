/* ============================================================
   FASE 5 — Shared APK Input Primitives (js/ui-mobile/apk-inputs.js)
   - window.rkApkNumpad      (#m-apk-numpad floating numeric sheet)
   - window.rkMountApkInlineKeypad (4x3 inline numeric keypad + SVG backspace)
   - window.rkApkWheelCal    (#m-apk-wheel-cal wheel + 7-col calendar, S.year lock)
   - window.rkOpenApkWheelCal (convenience wrapper)
   - window.rkCreateApkVoiceController (10s silence continuous Web Speech id-ID)
   ============================================================ */
(function () {
  'use strict';

  var KP_BKSP_SVG =
    '<svg class="m-kp-bs-svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 6H9l-6 6 6 6h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1z"/>' +
    '<path d="m13 10 4 4"/><path d="m17 10-4 4"/></svg>';

  var APK_MON_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var APK_DOW_MON = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

  function escI(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function p2(n) { return String(n).padStart(2, '0'); }
  function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isIso(s) { return typeof s === 'string' && ISO_DAY_RE.test(s); }
  function fmtIso(y, m, d) { return y + '-' + p2(m + 1) + '-' + p2(d); }
  function parseIso(s) {
    if (!isIso(s)) {
      var td = (typeof todayISO === 'function') ? todayISO() : '2026-12-19';
      s = isIso(td) ? td : '2026-12-19';
    }
    return { y: +s.slice(0, 4), m: +s.slice(5, 7) - 1, d: +s.slice(8, 10) };
  }
  function getTodayIso() {
    var t = (typeof todayISO === 'function') ? todayISO() : '';
    if (isIso(t)) return t;
    var now = new Date();
    return fmtIso(now.getFullYear(), now.getMonth(), now.getDate());
  }
  function getMobShell() {
    return document.querySelector('#mobile-app-shell .mob-shell');
  }
  function triggerHaptic(kind) {
    if (typeof rkHaptic === 'function') {
      try { rkHaptic(kind || 'tick'); } catch (_) {}
    }
  }
  function isReducedMotion() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------------- 1. Reusable Floating Numeric Keypad (#m-apk-numpad) ---------------- */
  window.rkApkNumpad = (function createApkNumericKeypad() {
    var rootEl = null;
    var state = {
      open: false,
      title: 'Nominal',
      mode: 'currency',
      maxLen: 15,
      digits: '',
      targetInput: null,
      onInput: null,
      onConfirm: null,
      onClose: null
    };
    var holdTimer = 0;
    var holdTriggered = false;
    var keyListenerBound = false;

    function parseCurrencySafe(digits) {
      var clean = String(digits || '').replace(/\D+/g, '').replace(/^0+(?=\d)/, '');
      if (!clean) return { digits: '', num: 0, formatted: '' };
      var num = Number(clean);
      while (clean.length > 1 && (!Number.isSafeInteger(num) || num > 9007199254740991)) {
        clean = clean.slice(0, -1);
        num = Number(clean);
      }
      if (!Number.isSafeInteger(num)) {
        clean = clean.slice(0, 15);
        num = Number(clean) || 0;
      }
      return { digits: clean, num: num, formatted: clean ? num.toLocaleString('id-ID') : '' };
    }

    function normalizeDigits(raw, mode, maxLen) {
      var d = String(raw || '').replace(/\D+/g, '');
      if (mode === 'digits') {
        var lim = maxLen || 4;
        d = d.slice(0, lim);
        return { digits: d, num: d ? parseInt(d, 10) : 0, formatted: d };
      }
      return parseCurrencySafe(d.slice(0, maxLen || 15));
    }

    function ensureDom() {
      if (rootEl && rootEl.isConnected) return rootEl;
      var ms = getMobShell();
      if (!ms) return null;
      var el = ms.querySelector('#m-apk-numpad');
      if (el) { rootEl = el; return el; }
      el = document.createElement('div');
      el.id = 'm-apk-numpad';
      el.className = 'm-np-backdrop';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Keypad angka');
      el.hidden = true;
      el.innerHTML =
        '<div class="m-np-sheet">' +
          '<div class="m-np-handle" aria-hidden="true"></div>' +
          '<div class="m-np-head">' +
            '<div class="m-np-info">' +
              '<div class="m-np-lbl" id="m-np-lbl">Nominal</div>' +
              '<div class="m-np-readout-wrap">' +
                '<span class="m-np-readout" id="m-np-readout">Rp 0</span>' +
                '<span class="m-np-caret" aria-hidden="true"></span>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="m-np-close" id="m-np-close" aria-label="Tutup keypad">✕</button>' +
          '</div>' +
          '<div class="m-np-chips" id="m-np-chips">' +
            '<button type="button" class="m-np-chip" data-np-add="50000">+50rb</button>' +
            '<button type="button" class="m-np-chip" data-np-add="100000">+100rb</button>' +
            '<button type="button" class="m-np-chip" data-np-add="250000">+250rb</button>' +
            '<button type="button" class="m-np-chip is-clear" id="m-np-clear">Hapus</button>' +
          '</div>' +
          '<div class="m-np-grid" role="group" aria-label="Tombol angka">' +
            ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(function (k) {
              return '<button type="button" class="m-np-key" data-np-key="' + k + '" data-np-k="' + k + '">' + k + '</button>';
            }).join('') +
            '<button type="button" class="m-np-key is-fn" data-np-key="000" data-np-k="000">000</button>' +
            '<button type="button" class="m-np-key" data-np-key="0" data-np-k="0">0</button>' +
            '<button type="button" class="m-np-key is-fn" data-np-key="back" data-np-k="back" aria-label="Hapus satu digit">' + KP_BKSP_SVG + '</button>' +
          '</div>' +
          '<button type="button" class="m-np-done-full" id="m-np-done" data-np-k="done">Selesai</button>' +
        '</div>';
      ms.appendChild(el);

      el.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (ev.target === el) confirm();
      });
      var sheet = el.querySelector('.m-np-sheet');
      if (sheet) sheet.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });

      el.querySelector('#m-np-close').onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); confirm(); };
      el.querySelector('#m-np-clear').onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); setDigits(''); };
      el.querySelector('#m-np-done').onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); confirm(); };
      el.querySelectorAll('[data-np-add]').forEach(function (chip) {
        chip.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          if (state.mode === 'digits') return;
          var addVal = Number(chip.getAttribute('data-np-add')) || 0;
          if (!addVal) return;
          triggerHaptic('tick');
          var sum = parseCurrencySafe(state.digits).num + addVal;
          if (!Number.isSafeInteger(sum) || sum > 9007199254740991) return;
          setDigits(String(sum));
        });
      });

      el.querySelectorAll('[data-np-key]').forEach(function (btn) {
        var key = btn.getAttribute('data-np-key');
        btn.addEventListener('pointerdown', function () {
          btn.classList.add('is-pressed');
          if (key === 'back') {
            holdTriggered = false;
            clearTimeout(holdTimer);
            holdTimer = setTimeout(function () {
              holdTriggered = true;
              setDigits('');
              triggerHaptic('edge');
            }, 450);
          }
        });
        function clearPress() {
          btn.classList.remove('is-pressed');
          if (key === 'back') { clearTimeout(holdTimer); holdTimer = 0; }
        }
        btn.addEventListener('pointerup', clearPress);
        btn.addEventListener('pointercancel', clearPress);
        btn.addEventListener('pointerleave', clearPress);
        btn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          if (key === 'back') {
            if (holdTriggered) { holdTriggered = false; return; }
            backspace();
            return;
          }
          appendKey(key);
        });
      });

      rootEl = el;
      return el;
    }

    function paintReadout() {
      if (!rootEl) return;
      var lblEl = rootEl.querySelector('#m-np-lbl');
      var roEl = rootEl.querySelector('#m-np-readout');
      var chipsEl = rootEl.querySelector('#m-np-chips');
      if (chipsEl) chipsEl.hidden = (state.mode === 'digits');
      if (lblEl) lblEl.textContent = state.title || 'Nominal';
      if (roEl) {
        if (state.mode === 'digits') {
          var d = state.digits || '';
          var padded = d + Array(Math.max(0, (state.maxLen || 4) - d.length) + 1).join('•');
          roEl.textContent = '•••• ' + padded;
        } else {
          var norm = parseCurrencySafe(state.digits);
          roEl.textContent = 'Rp ' + (norm.digits ? norm.num.toLocaleString('id-ID') : '0');
        }
      }
    }

    function commitToTarget(norm) {
      if (!state.targetInput) return;
      state.targetInput.value = state.mode === 'digits' ? norm.digits : norm.formatted;
      try {
        state.targetInput.dispatchEvent(new Event('input', { bubbles: true }));
        state.targetInput.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (_) {}
    }

    function setDigits(raw) {
      var norm = normalizeDigits(raw, state.mode, state.maxLen);
      state.digits = norm.digits;
      paintReadout();
      if (typeof state.onInput === 'function') state.onInput(norm.digits, norm.num, norm.formatted);
    }

    function appendKey(k) {
      triggerHaptic('tick');
      if (state.mode === 'digits') {
        var lim = state.maxLen || 4;
        var add = k === '000' ? '0' : String(k).replace(/\D+/g, '');
        if (!add) return;
        setDigits((state.digits + add).slice(0, lim));
        return;
      }
      var cur = state.digits || '';
      if (k === '000') {
        if (!cur || cur === '0') return;
        var cand = cur + '000';
        var parsed = parseCurrencySafe(cand);
        if (parsed.digits.length <= cur.length || cand.length > 15) return;
        setDigits(cand);
        return;
      }
      if (k === '0' && (!cur || cur === '0')) { setDigits(''); return; }
      var next = cur === '0' ? k : (cur + k);
      if (next.length > (state.maxLen || 15)) return;
      setDigits(parseCurrencySafe(next).digits);
    }

    function backspace() {
      triggerHaptic('tick');
      if (!state.digits) return;
      setDigits(state.digits.slice(0, -1));
    }

    function bindDesktopKeys() {
      if (keyListenerBound) return;
      keyListenerBound = true;
      document.addEventListener('keydown', function (ev) {
        if (!state.open || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (ev.key >= '0' && ev.key <= '9') {
          ev.preventDefault(); ev.stopPropagation(); appendKey(ev.key);
        } else if (ev.key === 'Backspace') {
          ev.preventDefault(); ev.stopPropagation(); backspace();
        } else if (ev.key === 'Delete' || ev.key === 'c' || ev.key === 'C') {
          ev.preventDefault(); ev.stopPropagation(); setDigits('');
        } else if (ev.key === 'Enter' || ev.key === 'Escape') {
          ev.preventDefault(); ev.stopPropagation();
          if (ev.key === 'Enter') confirm(); else close(false);
        }
      }, true);
    }

    function open(optsOrInput, extraOpts) {
      var opts = {};
      var targetEl = null;
      if (optsOrInput && optsOrInput.nodeType === 1) {
        targetEl = optsOrInput;
        opts = Object.assign({}, extraOpts || {});
        if (opts.value == null) opts.value = targetEl.value || '';
      } else {
        opts = Object.assign({}, optsOrInput || {});
        targetEl = opts.input || null;
      }
      var el = ensureDom();
      if (!el) return;
      if (state.open && typeof state.onClose === 'function') {
        try { state.onClose(false); } catch (_) {}
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        try { document.activeElement.blur(); } catch (_) {}
      }
      state.mode = opts.mode === 'digits' ? 'digits' : 'currency';
      state.maxLen = opts.maxLen || (state.mode === 'digits' ? 4 : 15);
      state.title = opts.title || (state.mode === 'digits' ? '4 Digit Terakhir' : 'Nominal');
      state.targetInput = targetEl;
      state.onInput = typeof opts.onInput === 'function' ? opts.onInput : null;
      state.onConfirm = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;
      state.onClose = typeof opts.onClose === 'function' ? opts.onClose : null;
      state.digits = normalizeDigits(opts.value, state.mode, state.maxLen).digits;
      state.open = true;

      paintReadout();
      bindDesktopKeys();
      el.hidden = false;
      void el.offsetWidth;
      el.classList.add('is-open');
    }

    function close(confirmed) {
      if (!state.open && (!rootEl || rootEl.hidden)) return;
      clearTimeout(holdTimer); holdTimer = 0; holdTriggered = false;
      state.open = false;
      var norm = normalizeDigits(state.digits, state.mode, state.maxLen);
      var onConf = state.onConfirm;
      var onCls = state.onClose;
      var tInp = state.targetInput;
      state.onInput = null; state.onConfirm = null; state.onClose = null; state.targetInput = null;
      if (confirmed) {
        if (tInp) {
          tInp.value = state.mode === 'digits' ? norm.digits : norm.formatted;
          try {
            tInp.dispatchEvent(new Event('input', { bubbles: true }));
            tInp.dispatchEvent(new Event('change', { bubbles: true }));
          } catch (_) {}
        }
        if (typeof onConf === 'function') onConf(norm.digits, norm.num, norm.formatted);
      }
      if (typeof onCls === 'function') onCls(!!confirmed);
      if (rootEl) {
        rootEl.classList.remove('is-open');
        var te = rootEl;
        setTimeout(function () { if (!state.open && te) te.hidden = true; }, 230);
      }
    }

    function confirm() { close(true); }

    function bindInput(el, opts) {
      if (!el) return el;
      opts = opts || {};
      el.readOnly = true;
      el.setAttribute('inputmode', 'none');
      el.setAttribute('autocomplete', 'off');
      if (!el.__rkNpBound) {
        el.__rkNpBound = true;
        var opener = function (ev) {
          if (ev) { ev.preventDefault(); ev.stopPropagation(); }
          if (el.disabled) return;
          open(el, opts);
        };
        el.addEventListener('click', opener);
        el.addEventListener('focus', function () {
          try { el.blur(); } catch (_) {}
        });
      }
      return el;
    }

    return {
      open: open,
      close: close,
      confirm: confirm,
      bindInput: bindInput,
      isOpen: function () { return !!state.open; },
      _commitToTarget: commitToTarget
    };
  })();

  /* ---------------- 2. Reusable 4x3 Inline Numeric Keypad ---------------- */
  window.rkMountApkInlineKeypad = function rkMountApkInlineKeypad(hostEl, opts) {
    if (!hostEl) return null;
    opts = opts || {};
    var keyAttr = opts.keyAttr || 'data-ikp';
    var maxLen = opts.maxLen || 15;
    var holdTimer = 0;
    var holdTriggered = false;

    hostEl.classList.add('m-fsp-ikp');
    hostEl.setAttribute('role', 'group');
    if (!hostEl.getAttribute('aria-label')) hostEl.setAttribute('aria-label', opts.ariaLabel || 'Keypad nominal');

    var rows = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    hostEl.innerHTML =
      rows.map(function (k) {
        return '<button type="button" class="m-fsp-ikp-key" ' + keyAttr + '="' + k + '">' + k + '</button>';
      }).join('') +
      '<button type="button" class="m-fsp-ikp-key is-fn" ' + keyAttr + '="000" aria-label="Tambah tiga nol">000</button>' +
      '<button type="button" class="m-fsp-ikp-key" ' + keyAttr + '="0">0</button>' +
      '<button type="button" class="m-fsp-ikp-key is-fn" ' + keyAttr + '="back" aria-label="Hapus digit">' + KP_BKSP_SVG + '</button>';

    function handleKey(k) {
      triggerHaptic('tick');
      if (typeof opts.onKey === 'function') {
        opts.onKey(k);
        return;
      }
      if (typeof opts.getDigits !== 'function' || typeof opts.applyDigits !== 'function') return;
      var cur = String(opts.getDigits() || '').replace(/\D+/g, '').replace(/^0+(?=\d)/, '');
      if (k === 'clear') { opts.applyDigits(''); return; }
      if (k === 'back') { opts.applyDigits(cur.slice(0, -1)); return; }
      if (k === '000') {
        if (!cur) return;
        var c3 = cur + '000';
        if (c3.length > maxLen) { if (typeof opts.onLimit === 'function') opts.onLimit(); return; }
        opts.applyDigits(c3);
        return;
      }
      if (k === '0' && !cur) return;
      var nx = cur + k;
      if (nx.length > maxLen) { if (typeof opts.onLimit === 'function') opts.onLimit(); return; }
      opts.applyDigits(nx);
    }

    hostEl.querySelectorAll('[' + keyAttr + ']').forEach(function (btn) {
      var k = btn.getAttribute(keyAttr);
      btn.addEventListener('pointerdown', function () {
        btn.classList.add('is-pressed');
        if (k === 'back') {
          holdTriggered = false;
          clearTimeout(holdTimer);
          holdTimer = setTimeout(function () {
            holdTriggered = true;
            triggerHaptic('edge');
            handleKey('clear');
          }, 460);
        }
      });
      function clearP() {
        btn.classList.remove('is-pressed');
        if (k === 'back') { clearTimeout(holdTimer); holdTimer = 0; }
      }
      btn.addEventListener('pointerup', clearP);
      btn.addEventListener('pointercancel', clearP);
      btn.addEventListener('pointerleave', clearP);
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (k === 'back' && holdTriggered) { holdTriggered = false; return; }
        handleKey(k);
      });
    });

    return {
      host: hostEl,
      applyKey: handleKey,
      setDisabled: function (dis) {
        hostEl.classList.toggle('is-disabled', !!dis);
        hostEl.querySelectorAll('button').forEach(function (b) { b.disabled = !!dis; });
      }
    };
  };

  /* ---------------- 3. Unified Wheel + Calendar Bottom Sheet (#m-apk-wheel-cal) ---------------- */
  window.rkApkWheelCal = (function createApkWheelCal() {
    var sheetBd = null;
    var els = null;
    var monthWheel = null;
    var yearWheel = null;
    var pulseTimer = 0;

    var state = {
      open: false,
      minDate: '',
      maxDate: '',
      lockedYear: 0,
      draftIso: '',
      viewY: 2026,
      viewM: 11,
      pair: null,
      triggerEl: null,
      onSelect: null
    };

    function daysIn(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
    function getYearBounds() {
      if (state.lockedYear >= 1900 && state.lockedYear <= 2200) {
        return { lo: state.lockedYear, hi: state.lockedYear };
      }
      var lo = state.minDate ? +state.minDate.slice(0, 4) : 1900;
      var hi = state.maxDate ? +state.maxDate.slice(0, 4) : 2200;
      return { lo: lo, hi: Math.max(lo, hi) };
    }
    function isYearAllowed(y) {
      var b = getYearBounds();
      return y >= b.lo && y <= b.hi;
    }
    function clampValidYear(y) {
      var b = getYearBounds();
      return clampNum(y, b.lo, b.hi);
    }
    function isMonthAllowed(y, m) {
      if (!isYearAllowed(y)) return false;
      var mStart = (state.minDate && y === +state.minDate.slice(0, 4)) ? (+state.minDate.slice(5, 7) - 1) : 0;
      var mEnd = (state.maxDate && y === +state.maxDate.slice(0, 4)) ? (+state.maxDate.slice(5, 7) - 1) : 11;
      return m >= mStart && m <= mEnd;
    }
    function clampValidMonth(y, m) {
      var mStart = (state.minDate && y === +state.minDate.slice(0, 4)) ? (+state.minDate.slice(5, 7) - 1) : 0;
      var mEnd = (state.maxDate && y === +state.maxDate.slice(0, 4)) ? (+state.maxDate.slice(5, 7) - 1) : 11;
      return clampNum(m, mStart, Math.max(mStart, mEnd));
    }
    function isIsoDisabled(ds) {
      if (state.lockedYear && +ds.slice(0, 4) !== state.lockedYear) return true;
      if (state.minDate && ds < state.minDate) return true;
      if (state.maxDate && ds > state.maxDate) return true;
      return false;
    }
    function clampIso(iso, minD, maxD, lockedY) {
      var base = isIso(iso) ? iso : getTodayIso();
      if (lockedY && +base.slice(0, 4) !== lockedY) {
        var bm = +base.slice(5, 7) - 1;
        var bd = Math.min(+base.slice(8, 10), daysIn(lockedY, bm));
        base = fmtIso(lockedY, bm, bd);
      }
      if (minD && base < minD) base = minD;
      if (maxD && base > maxD) base = maxD;
      return base;
    }
    function getAllMonthItems() {
      return APK_MON_FULL.map(function (lbl, i) { return { value: i, label: lbl }; });
    }
    function getYearCylinderList() {
      var b = getYearBounds();
      if (state.lockedYear) return [{ value: state.lockedYear, label: String(state.lockedYear) }];
      var cLo = Math.max(1900, b.lo);
      var cHi = Math.min(2200, b.hi);
      if (cLo === cHi) return [{ value: cLo, label: String(cLo) }];
      var out = [];
      var start = Math.max(1900, Math.min(state.viewY, cLo));
      var end = Math.min(2200, Math.max(state.viewY, cHi));
      for (var y = start; y <= end; y++) out.push({ value: y, label: String(y) });
      return out;
    }
    function buildTicksHtml(cls) {
      return '<div class="' + cls + '" aria-hidden="true">' +
        '<span class="m-awc-tick"></span><span class="m-awc-tick is-mid"></span><span class="m-awc-tick"></span>' +
      '</div>';
    }
    function fireDetentFeedback(drumEl, haptic) {
      if (haptic) triggerHaptic('tick');
      if (!drumEl) return;
      clearTimeout(pulseTimer);
      drumEl.classList.add('is-pulse');
      pulseTimer = setTimeout(function () { drumEl.classList.remove('is-pulse'); }, 150);
    }

    function createWheelController(colEl, cfg) {
      var items = [];
      var curVal = 0;
      var curPos = 0;
      var itemH = 28;
      var colH = 80;
      var circular = !!cfg.circular;
      var dragStartY = 0;
      var dragStartPos = 0;
      var dragging = false;

      function modIdx(i) {
        var n = items.length;
        if (!n) return 0;
        return ((i % n) + n) % n;
      }

      function renderSlots() {
        if (!colEl || !items.length) return;
        var n = items.length;
        var html = '';
        var startOff = -2;
        var endOff = 2;
        var centerIdx = Math.round(curPos);
        for (var off = startOff; off <= endOff; off++) {
          var rawIdx = centerIdx + off;
          if (!circular && (rawIdx < 0 || rawIdx >= n)) continue;
          var idx = circular ? modIdx(rawIdx) : rawIdx;
          var it = items[idx];
          var delta = rawIdx - curPos;
          var yPx = (colH - itemH) / 2 + delta * itemH;
          var absD = Math.abs(delta);
          var op = Math.max(0.18, 1 - absD * 0.36);
          var scl = Math.max(0.84, 1 - absD * 0.08);
          var isAct = absD < 0.45;
          var allowed = typeof cfg.isAllowed === 'function' ? cfg.isAllowed(it.value) : true;
          var dataAttr = colEl.id === 'm-awc-col-year' ? (' data-awc-year="' + it.value + '"')
            : (colEl.id === 'm-awc-col-month' ? (' data-awc-month="' + it.value + '"') : '');
          html += '<div class="m-awc-item' + (isAct ? ' is-active' : '') + (!allowed ? ' is-oob' : '') + '"' +
            ' role="option" aria-selected="' + (isAct ? 'true' : 'false') + '"' + dataAttr +
            ' data-awc-slot="' + rawIdx + '"' +
            ' style="transform:translateY(' + yPx.toFixed(1) + 'px) scale(' + scl.toFixed(3) + ');opacity:' + op.toFixed(2) + '">' +
            escI(it.label) + '</div>';
        }
        colEl.innerHTML = html;
      }

      function commitSlot(rawIdx, dir) {
        if (!items.length) return;
        var resolved = typeof cfg.resolveValidSlot === 'function' ? cfg.resolveValidSlot(rawIdx, items, modIdx) : rawIdx;
        if (!circular) resolved = clampNum(resolved, 0, items.length - 1);
        curPos = resolved;
        var idx = circular ? modIdx(resolved) : resolved;
        curVal = items[idx].value;
        renderSlots();
        if (typeof cfg.onStepCommit === 'function') cfg.onStepCommit(curVal, dir);
      }

      function setList(newItems, activeVal) {
        items = Array.isArray(newItems) ? newItems : [];
        var found = 0;
        for (var i = 0; i < items.length; i++) {
          if (items[i].value === activeVal) { found = i; break; }
        }
        curPos = found;
        curVal = items[found] ? items[found].value : activeVal;
        renderSlots();
      }

      colEl.addEventListener('click', function (ev) {
        var opt = ev.target && ev.target.closest ? ev.target.closest('[data-awc-slot]') : null;
        if (!opt) return;
        var rawIdx = parseInt(opt.getAttribute('data-awc-slot'), 10);
        if (isNaN(rawIdx)) return;
        var dir = rawIdx > Math.round(curPos) ? 1 : (rawIdx < Math.round(curPos) ? -1 : 0);
        commitSlot(rawIdx, dir);
      });
      colEl.addEventListener('pointerdown', function (ev) {
        dragging = true;
        dragStartY = ev.clientY;
        dragStartPos = curPos;
      });
      colEl.addEventListener('pointermove', function (ev) {
        if (!dragging) return;
        var deltaY = dragStartY - ev.clientY;
        var nextPos = dragStartPos + deltaY / itemH;
        if (!circular) nextPos = clampNum(nextPos, 0, Math.max(0, items.length - 1));
        curPos = nextPos;
        renderSlots();
      });
      function endDrag() {
        if (!dragging) return;
        dragging = false;
        var target = Math.round(curPos);
        var dir = target > Math.round(dragStartPos) ? 1 : (target < Math.round(dragStartPos) ? -1 : 0);
        commitSlot(target, dir);
      }
      colEl.addEventListener('pointerup', endDrag);
      colEl.addEventListener('pointercancel', endDrag);
      colEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') {
          ev.preventDefault(); commitSlot(Math.round(curPos) + 1, 1);
        } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') {
          ev.preventDefault(); commitSlot(Math.round(curPos) - 1, -1);
        }
      });

      return {
        setList: setList,
        refresh: renderSlots,
        animateToVal: function (val) {
          for (var i = 0; i < items.length; i++) {
            if (items[i].value === val) { curPos = i; curVal = val; renderSlots(); break; }
          }
        },
        cancel: function () { dragging = false; }
      };
    }

    function updateFooter() {
      if (!els || !els.confirmBtn) return;
      if (!isIso(state.draftIso)) {
        els.confirmBtn.disabled = true;
        els.confirmBtn.textContent = 'Pilih Tanggal';
        return;
      }
      var p = parseIso(state.draftIso);
      els.confirmBtn.disabled = false;
      els.confirmBtn.textContent = 'Pilih ' + p.d + ' ' + APK_MON_FULL[p.m].slice(0, 3) + ' ' + p.y;
    }

    function renderGrid(stepDir) {
      if (!els || !els.grid) return;
      var y = state.viewY;
      var m = state.viewM;
      var firstDow = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Mon=0..Sun=6
      var dim = daysIn(y, m);
      var prevM = m === 0 ? 11 : m - 1;
      var prevY = m === 0 ? y - 1 : y;
      var prevDim = daysIn(prevY, prevM);
      var tdIso = getTodayIso();
      var rngStart = state.pair && isIso(state.pair.start) ? state.pair.start : '';
      var rngEnd = state.pair && isIso(state.pair.end) ? state.pair.end : '';
      var html = '';

      for (var i = 0; i < 42; i++) {
        var cy = y, cm = m, cd = i - firstDow + 1, outside = false;
        if (cd < 1) { cy = prevY; cm = prevM; cd = prevDim + cd; outside = true; }
        else if (cd > dim) { cy = (m === 11 ? y + 1 : y); cm = (m === 11 ? 0 : m + 1); cd = cd - dim; outside = true; }
        var ds = fmtIso(cy, cm, cd);
        var isDisabled = isIsoDisabled(ds);
        var isSel = ds === state.draftIso;
        var isToday = ds === tdIso;
        var col = i % 7;
        var cls = 'm-awc-cell';
        if (outside) cls += ' is-outside';
        if (isDisabled) cls += ' is-disabled';
        if (isToday) cls += ' is-today';
        if (isSel) cls += ' is-selected';
        if (col === 0) cls += ' is-col-start';
        if (col === 6) cls += ' is-col-end';
        if (rngStart && rngEnd && rngStart < rngEnd) {
          if (ds === rngStart) cls += ' is-range-start';
          else if (ds === rngEnd) cls += ' is-range-end';
          else if (ds > rngStart && ds < rngEnd) cls += ' is-range-mid';
        }
        html +=
          '<button type="button" class="' + cls + '" data-awc-iso="' + ds + '" aria-label="' + escI(cd + ' ' + APK_MON_FULL[cm] + ' ' + cy) + '"' +
            (isDisabled ? ' disabled aria-disabled="true"' : '') +
            ' aria-pressed="' + (isSel ? 'true' : 'false') + '">' +
            '<span class="m-awc-day">' + cd + '</span>' +
          '</button>';
      }
      els.grid.classList.remove('is-step-next', 'is-step-prev');
      if (stepDir && !isReducedMotion()) {
        void els.grid.offsetWidth;
        els.grid.classList.add(stepDir > 0 ? 'is-step-next' : 'is-step-prev');
      }
      els.grid.innerHTML = html;
      updateFooter();
    }

    function syncWheelsToView() {
      state.viewY = clampValidYear(state.viewY);
      state.viewM = clampValidMonth(state.viewY, state.viewM);
      yearWheel.setList(getYearCylinderList(), state.viewY);
      monthWheel.setList(getAllMonthItems(), state.viewM);
    }

    function ensureSheetDom() {
      if (sheetBd && sheetBd.isConnected) return sheetBd;
      var ms = getMobShell();
      if (!ms) return null;
      sheetBd = document.createElement('div');
      sheetBd.id = 'm-apk-wheel-cal';
      sheetBd.className = 'modal-backdrop';
      sheetBd.setAttribute('role', 'presentation');
      sheetBd.setAttribute('aria-hidden', 'true');
      sheetBd.innerHTML =
        '<div class="modal-sheet m-awc-sheet" role="dialog" aria-modal="true" aria-label="Pilih Tanggal">' +
          '<div class="m-awc-head ms-head">' +
            '<div class="ms-handle m-awc-handle" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="m-awc-body ms-body">' +
            '<div class="m-awc-drum" id="m-awc-drum">' +
              buildTicksHtml('m-awc-ticks is-left') +
              buildTicksHtml('m-awc-drum-sep') +
              buildTicksHtml('m-awc-ticks is-right') +
              '<div class="m-awc-col m-awc-col-month" id="m-awc-col-month" role="listbox" tabindex="0" aria-label="Pilih Bulan"></div>' +
              '<div class="m-awc-col m-awc-col-year" id="m-awc-col-year" role="listbox" tabindex="0" aria-label="Pilih Tahun"></div>' +
            '</div>' +
            '<div class="m-awc-cal-wrap">' +
              '<div class="m-awc-dows" aria-hidden="true">' +
                APK_DOW_MON.map(function (d) { return '<span>' + d + '</span>'; }).join('') +
              '</div>' +
              '<div class="m-awc-grid" id="m-awc-grid" role="grid"></div>' +
            '</div>' +
          '</div>' +
          '<div class="m-awc-foot">' +
            '<button type="button" class="m-awc-confirm" id="m-awc-confirm" data-awc-act="confirm">Pilih Tanggal</button>' +
          '</div>' +
        '</div>';
      ms.appendChild(sheetBd);

      els = {
        sheet: sheetBd.querySelector('.m-awc-sheet'),
        drum: sheetBd.querySelector('#m-awc-drum'),
        monthCol: sheetBd.querySelector('#m-awc-col-month'),
        yearCol: sheetBd.querySelector('#m-awc-col-year'),
        grid: sheetBd.querySelector('#m-awc-grid'),
        confirmBtn: sheetBd.querySelector('#m-awc-confirm')
      };

      monthWheel = createWheelController(els.monthCol, {
        circular: true,
        isAllowed: function (m) { return isMonthAllowed(state.viewY, m); },
        resolveValidSlot: function (slotIdx, items, modFn) {
          if (isMonthAllowed(state.viewY, items[modFn(slotIdx)].value)) return slotIdx;
          for (var d = 1; d <= 6; d++) {
            if (isMonthAllowed(state.viewY, items[modFn(slotIdx + d)].value)) return slotIdx + d;
            if (isMonthAllowed(state.viewY, items[modFn(slotIdx - d)].value)) return slotIdx - d;
          }
          return slotIdx;
        },
        onStepCommit: function (newM, dir) {
          fireDetentFeedback(els.drum, true);
          if (isMonthAllowed(state.viewY, newM) && newM !== state.viewM) {
            state.viewM = newM;
            renderGrid(dir);
          }
        }
      });

      yearWheel = createWheelController(els.yearCol, {
        circular: false,
        isAllowed: isYearAllowed,
        resolveValidSlot: function (slotIdx, items) {
          var chosen = items[slotIdx] ? items[slotIdx].value : state.viewY;
          var validY = clampValidYear(chosen);
          for (var k = 0; k < items.length; k++) {
            if (items[k].value === validY) return k;
          }
          return slotIdx;
        },
        onStepCommit: function (newY, dir) {
          fireDetentFeedback(els.drum, true);
          if (isYearAllowed(newY) && newY !== state.viewY) {
            state.viewY = newY;
            var nextM = clampValidMonth(newY, state.viewM);
            if (nextM !== state.viewM) {
              state.viewM = nextM;
              monthWheel.setList(getAllMonthItems(), state.viewM);
            } else {
              monthWheel.refresh();
            }
            renderGrid(dir);
          }
        }
      });

      sheetBd.addEventListener('click', function (ev) { if (ev.target === sheetBd) closeSheet(true); });
      els.grid.addEventListener('click', function (ev) {
        var cell = ev.target && ev.target.closest ? ev.target.closest('[data-awc-iso]') : null;
        if (!cell || cell.disabled) return;
        var iso = cell.getAttribute('data-awc-iso');
        if (!isIso(iso) || isIsoDisabled(iso)) return;
        var p = parseIso(iso);
        var switchedY = p.y !== state.viewY;
        var switchedM = p.m !== state.viewM;
        var dir = switchedY ? (p.y > state.viewY ? 1 : -1) : (p.m > state.viewM ? 1 : -1);
        state.draftIso = iso;
        if (switchedY || switchedM) {
          state.viewY = p.y;
          state.viewM = p.m;
          if (switchedY) yearWheel.animateToVal(p.y);
          if (switchedM) monthWheel.animateToVal(p.m);
          monthWheel.refresh();
          fireDetentFeedback(els.drum, true);
          renderGrid(dir);
        } else {
          fireDetentFeedback(els.drum, false);
          renderGrid(0);
        }
      });
      els.confirmBtn.onclick = function () {
        if (!isIso(state.draftIso)) return;
        var chosen = state.draftIso;
        var cb = state.onSelect;
        closeSheet(true);
        if (typeof cb === 'function') cb(chosen);
      };

      return sheetBd;
    }

    function closeSheet(restoreFocus) {
      if (!sheetBd) return;
      var wasOpen = sheetBd.classList.contains('open');
      state.open = false;
      if (monthWheel) monthWheel.cancel();
      if (yearWheel) yearWheel.cancel();
      clearTimeout(pulseTimer);
      if (els && els.drum) els.drum.classList.remove('is-pulse');
      sheetBd.classList.remove('open');
      sheetBd.setAttribute('aria-hidden', 'true');
      if (document.body) document.body.removeAttribute('data-cal-sheet-open');
      var trig = state.triggerEl;
      state.triggerEl = null;
      if (wasOpen && restoreFocus && trig && trig.isConnected && typeof trig.focus === 'function') {
        try { trig.focus({ preventScroll: true }); } catch (_) {}
      }
    }

    function openSheet(cfg) {
      var opts = cfg || {};
      var bd = ensureSheetDom();
      if (!bd || !els) return;
      var activeYr = (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026;
      var lockedY = opts.lockedYear ? +opts.lockedYear : 0;
      var minD = isIso(opts.minDate) ? opts.minDate : '';
      var maxD = isIso(opts.maxDate) ? opts.maxDate : '';
      if (!lockedY && minD && maxD && minD.slice(0, 4) === maxD.slice(0, 4)) {
        lockedY = +minD.slice(0, 4);
      }
      if (!lockedY && opts.lockToActiveYear !== false && !minD && !maxD) {
        lockedY = activeYr;
      }
      if (lockedY) {
        var yrMin = lockedY + '-01-01';
        var yrMax = lockedY + '-12-31';
        if (!minD || minD < yrMin) minD = yrMin;
        if (!maxD || maxD > yrMax) maxD = yrMax;
      }
      if (minD && maxD && minD > maxD) maxD = lockedY ? (lockedY + '-12-31') : '';
      var initIso = clampIso(opts.value, minD, maxD, lockedY);
      var p = parseIso(initIso);

      state.open = true;
      state.lockedYear = lockedY;
      state.minDate = minD;
      state.maxDate = maxD;
      state.draftIso = initIso;
      state.viewY = p.y;
      state.viewM = p.m;
      state.pair = opts.pair || null;
      state.triggerEl = opts.triggerEl || null;
      state.onSelect = typeof opts.onConfirm === 'function' ? opts.onConfirm : (typeof opts.onSelect === 'function' ? opts.onSelect : null);

      syncWheelsToView();
      renderGrid(0);

      document.querySelectorAll('#mobile-app-shell .picker-popover.open').forEach(function (el) { el.classList.remove('open'); });
      var oldSheet = document.getElementById('m-cal-sheet-backdrop');
      if (oldSheet) oldSheet.classList.remove('open');

      bd.setAttribute('aria-hidden', 'false');
      bd.classList.add('open');
      if (document.body) document.body.setAttribute('data-cal-sheet-open', '1');
    }

    return {
      open: openSheet,
      close: closeSheet,
      isOpen: function () { return !!(sheetBd && sheetBd.classList.contains('open')); }
    };
  })();

  window.rkOpenApkWheelCal = function (opts) {
    if (window.rkApkWheelCal && typeof window.rkApkWheelCal.open === 'function') {
      window.rkApkWheelCal.open(opts);
    }
  };

  /* ---------------- 4. Continuous Indonesian Voice Controller (10s silence) ---------------- */
  window.RK_APK_VOICE_CFG = { lang: 'id-ID', silenceMs: 10000 };
  function rkMergeVoiceTranscript(base, incoming) {
    var a = String(base || '').replace(/\s+/g, ' ').trim();
    var b = String(incoming || '').replace(/\s+/g, ' ').trim();
    if (!a) return b;
    if (!b) return a;
    var al = a.toLowerCase();
    var bl = b.toLowerCase();
    if (al === bl || al.indexOf(bl) === 0 || (' ' + al + ' ').indexOf(' ' + bl + ' ') !== -1) return a;
    if (bl.indexOf(al) === 0) return b;
    var wa = a.split(' ');
    var wb = b.split(' ');
    var maxOv = Math.min(wa.length, wb.length);
    for (var k = maxOv; k >= 1; k--) {
      var match = true;
      for (var i = 0; i < k; i++) {
        if (wa[wa.length - k + i].toLowerCase() !== wb[i].toLowerCase()) { match = false; break; }
      }
      if (match) return wa.concat(wb.slice(k)).join(' ').trim();
    }
    return (a + ' ' + b).trim();
  }
  window.rkMergeVoiceTranscript = rkMergeVoiceTranscript;

  window.rkCreateApkVoiceController = function rkCreateApkVoiceController(cfg) {
    cfg = cfg || {};
    var silenceMs = cfg.silenceMs != null && Number(cfg.silenceMs) > 0
      ? Math.max(50, Number(cfg.silenceMs))
      : 10000;
    var rec = null;
    var active = false;
    var silenceTimer = 0;
    var sessionBaseText = '';
    var sessionFinals = '';
    var latestCombined = '';

    function clearSilence() {
      if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = 0; }
    }
    function armSilence() {
      clearSilence();
      silenceTimer = setTimeout(function () { stop('silence'); }, silenceMs);
    }
    function stop(reason) {
      clearSilence();
      var was = active;
      active = false;
      if (rec) {
        try { rec.onend = null; rec.onerror = null; rec.onresult = null; rec.abort(); } catch (_) {}
        rec = null;
      }
      if (typeof cfg.onStateChange === 'function') cfg.onStateChange('idle', { reason: reason || 'manual' });
      if (was && typeof cfg.onComplete === 'function') cfg.onComplete(latestCombined.trim(), reason || 'manual');
    }
    function start() {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        if (typeof cfg.onError === 'function') cfg.onError('not-supported', 'Speech Recognition belum didukung di browser ini.', true);
        return false;
      }
      stop('restart');
      sessionBaseText = '';
      sessionFinals = '';
      latestCombined = '';
      try {
        rec = new SR();
        rec.lang = 'id-ID';
        rec.continuous = true;
        rec.interimResults = true;
        active = true;
        armSilence();
        if (typeof cfg.onStateChange === 'function') cfg.onStateChange('listening', { resumed: false });
        rec.onresult = function (ev) {
          armSilence();
          var interim = '';
          var finals = '';
          for (var i = 0; i < ev.results.length; i++) {
            var res = ev.results[i];
            var txt = res && res[0] ? String(res[0].transcript || '') : '';
            if (res.isFinal) finals += (finals ? ' ' : '') + txt.trim();
            else interim += (interim ? ' ' : '') + txt.trim();
          }
          sessionFinals = finals;
          var mergedFinals = rkMergeVoiceTranscript(sessionBaseText, sessionFinals);
          latestCombined = rkMergeVoiceTranscript(mergedFinals, interim);
          if (typeof cfg.onTranscript === 'function') cfg.onTranscript(latestCombined);
        };
        rec.onerror = function (ev) {
          var code = ev && ev.error ? String(ev.error) : 'unknown';
          if (code === 'no-speech' || code === 'aborted') return;
          var fatal = code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture';
          if (fatal) {
            if (typeof cfg.onError === 'function') cfg.onError(code, 'Izin mikrofon ditolak atau tidak tersedia.', true);
            stop('error');
          }
        };
        rec.onend = function () {
          if (active && (!cfg.isSheetOpen || cfg.isSheetOpen())) {
            sessionBaseText = sessionFinals
              ? rkMergeVoiceTranscript(sessionBaseText, sessionFinals)
              : (sessionBaseText || latestCombined);
            sessionFinals = '';
            if (typeof cfg.onStateChange === 'function') cfg.onStateChange('listening', { resumed: true });
            try { rec.start(); return; } catch (_) {}
          }
          stop('ended');
        };
        rec.start();
        return true;
      } catch (_) {
        active = false;
        if (typeof cfg.onError === 'function') cfg.onError('start-failed', 'Gagal memulai mikrofon.', true);
        return false;
      }
    }

    return {
      silenceMs: silenceMs,
      start: start,
      stop: stop,
      isListening: function () { return active; }
    };
  };
})();
