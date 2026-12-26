/* ============================================================
   FASE 5 — APK Scenario Sheet Enhancer (js/ui-mobile/apk-scenario.js)
   - Menghapus mode "Berhenti bayar" (stop) -> tepat 4 mode
   - Menghapus teks "Harga awal" dari sheet skenario APK
   - Mengikat #m-sc-price ke window.rkApkNumpad (readOnly + inputmode=none)
   - Memasang tombol kalender #m-sc-shift-cal-btn terkunci ke S.year
   - Panel #m-scen-active-rules untuk melihat & menghapus aturan it.ch[]
   ============================================================ */
(function () {
  'use strict';

  var resetConfirmOpen = false;

  function isMobShell() {
    if (typeof getShellMode === 'function') return getShellMode() === 'mobile-app';
    return document.body && document.body.getAttribute('data-shell') === 'mobile-app';
  }
  function escS(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtRpS(n) {
    var v = Math.round(Number(n) || 0);
    return typeof rp === 'function' ? rp(v) : ('Rp ' + v.toLocaleString('id-ID'));
  }
  function fmtShortDayMon(ds, withYear) {
    if (!ds || ds.length < 10) return String(ds || '');
    var mons = (typeof MON !== 'undefined' && Array.isArray(MON) && MON.length >= 12)
      ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var mIdx = Math.max(0, Math.min(11, parseInt(ds.slice(5, 7), 10) - 1));
    return parseInt(ds.slice(8, 10), 10) + ' ' + mons[mIdx] + (withYear ? (' ' + ds.slice(0, 4)) : '');
  }
  function fmtMonthYear(ds) {
    if (!ds || ds.length < 7) return String(ds || '');
    var mons = (typeof MON !== 'undefined' && Array.isArray(MON) && MON.length >= 12)
      ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var mIdx = Math.max(0, Math.min(11, parseInt(ds.slice(5, 7), 10) - 1));
    return mons[mIdx] + ' ' + ds.slice(0, 4);
  }
  function hasSchedFields(seg) {
    if (!seg) return false;
    return !!(seg.n || seg.unit || seg.anchor || seg.cut || (seg.mv && Object.keys(seg.mv).length));
  }
  function removeStopTab() {
    var tabs = document.querySelector('#mobile-app-shell #m-scen-tabs');
    if (!tabs) return;
    var stopBtn = tabs.querySelector('[data-mscen="stop"]');
    if (stopBtn) stopBtn.remove();
  }
  function stripHargaAwalText(sheet) {
    if (!sheet) return;
    var walker = document.createTreeWalker(sheet, 4 /* NodeFilter.SHOW_TEXT */);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (tn) {
      if (tn.nodeValue && /Harga awal/i.test(tn.nodeValue)) {
        tn.nodeValue = tn.nodeValue.replace(/\s*[·•\-–—]?\s*Harga awal[^·\n<)]*/gi, '').trim();
      }
    });
  }

  function getActiveRules(it) {
    var out = [];
    if (!it || !Array.isArray(it.ch)) return out;
    it.ch.forEach(function (c, idx) {
      if (!c) return;
      if (c.price != null) {
        var isTemp = !!c.to || (Array.isArray(c.dates) && c.dates.length > 0);
        if (isTemp) {
          var span = c.from && c.to ? (fmtShortDayMon(c.from, false) + ' – ' + fmtShortDayMon(c.to, true)) : '';
          out.push({
            id: 'p:' + idx,
            kind: 'temp_price',
            chIdx: idx,
            label: 'Harga sementara · ' + fmtRpS(c.price) + (span ? ' (' + span + ')' : '')
          });
        } else {
          out.push({
            id: 'p:' + idx,
            kind: 'change_price',
            chIdx: idx,
            label: 'Harga berubah · ' + fmtRpS(c.price) + ' mulai ' + fmtMonthYear(c.from || '')
          });
        }
      }
      if (c.mv && typeof c.mv === 'object') {
        Object.keys(c.mv).sort().forEach(function (mk) {
          var dst = c.mv[mk];
          if (!dst || dst === mk) return;
          out.push({
            id: 'mv:' + idx + ':' + mk,
            kind: 'mv',
            chIdx: idx,
            mvKey: mk,
            destIso: dst,
            label: 'Ganti tanggal · ' + fmtShortDayMon(mk, false) + ' → ' + fmtShortDayMon(dst, true)
          });
        });
      }
      if (c.anchor) {
        out.push({
          id: 'anc:' + idx,
          kind: 'anchor',
          chIdx: idx,
          label: 'Ganti tanggal (seterusnya) · mulai ' + fmtShortDayMon(c.anchor, true)
        });
      }
      if (c.n || c.unit) {
        var cycLbl = typeof every === 'function' ? every({ n: c.n || it.n || 1, unit: c.unit || it.unit || 'bulan' }) : ('Tiap ' + (c.n || 1) + ' ' + (c.unit || 'bulan'));
        out.push({
          id: 'sc:' + idx,
          kind: 'seg_cycle',
          chIdx: idx,
          label: 'Ganti siklus · ' + cycLbl + ' mulai ' + fmtMonthYear(c.from || '')
        });
      }
    });
    return out;
  }

  function renderActiveRules(it) {
    var sheet = document.querySelector('#mobile-app-shell #m-sheet-scenario');
    if (!sheet) return;
    var prevEl = sheet.querySelector('#m-scen-preview');
    var box = sheet.querySelector('#m-scen-active-rules');
    if (!box && prevEl && prevEl.parentNode) {
      box = document.createElement('div');
      box.id = 'm-scen-active-rules';
      box.hidden = true;
      prevEl.parentNode.insertBefore(box, prevEl);
    }
    if (!box) return;
    var rules = getActiveRules(it);
    if (!rules.length) {
      resetConfirmOpen = false;
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    box.innerHTML =
      '<div class="m-scen-ar-hd">' +
        '<span class="m-scen-ar-title">Aturan Aktif (' + rules.length + ')</span>' +
        '<button type="button" class="m-scen-ar-reset" id="m-scen-reset-btn">Reset Jadwal</button>' +
      '</div>' +
      '<div class="m-scen-ar-confirm" id="m-scen-reset-confirm"' + (resetConfirmOpen ? '' : ' hidden') + '>' +
        '<span>Hapus semua perubahan jadwal &amp; harga item ini?</span>' +
        '<div class="m-scen-ar-confirm-acts">' +
          '<button type="button" class="m-scen-ar-cbtn" id="m-scen-reset-cancel">Batal</button>' +
          '<button type="button" class="m-scen-ar-cbtn is-danger" id="m-scen-reset-yes">Ya, Reset</button>' +
        '</div>' +
      '</div>' +
      '<div class="m-scen-ar-list">' +
        rules.map(function (r) {
          return '<div class="m-scen-ar-row">' +
            '<span class="m-scen-ar-txt"><span class="m-scen-ar-dot is-' + escS(r.kind) + '" aria-hidden="true"></span><span>' + escS(r.label) + '</span></span>' +
            '<button type="button" class="m-scen-ar-del" data-del-rule="' + escS(r.id) + '" data-apk-scen-del="' + escS(r.id) + '" aria-label="Hapus aturan">✕</button>' +
          '</div>';
        }).join('') +
      '</div>';

    var resetBtn = box.querySelector('#m-scen-reset-btn');
    if (resetBtn) resetBtn.onclick = function () { resetConfirmOpen = !resetConfirmOpen; renderActiveRules(it); };
    var cancelBtn = box.querySelector('#m-scen-reset-cancel');
    if (cancelBtn) cancelBtn.onclick = function () { resetConfirmOpen = false; renderActiveRules(it); };
    var yesBtn = box.querySelector('#m-scen-reset-yes');
    if (yesBtn) {
      yesBtn.onclick = function () {
        if (typeof snap === 'function') snap('Sebelum reset jadwal ' + it.name);
        it.ch = [];
        resetConfirmOpen = false;
        if (typeof save === 'function') save();
        if (typeof calc === 'function') calc();
        if (typeof renderAll === 'function') renderAll();
        if (typeof renderMobScenFields === 'function') renderMobScenFields((typeof MOB_STATE !== 'undefined' && MOB_STATE.scenMode) || 'change_price', it);
        if (typeof showMobToast === 'function') showMobToast('Aturan direset');
      };
    }

    box.querySelectorAll('[data-del-rule]').forEach(function (delBtn) {
      delBtn.onclick = function () {
        var rid = delBtn.getAttribute('data-del-rule') || '';
        var r = rules.filter(function (x) { return x.id === rid; })[0];
        if (!r || !Array.isArray(it.ch)) return;
        if (typeof snap === 'function') snap('Sebelum hapus aturan ' + it.name);
        var seg = it.ch[r.chIdx];
        if (seg) {
          if (r.kind === 'temp_price' || r.kind === 'change_price') {
            delete seg.price; delete seg.to; delete seg.dates;
            if (!hasSchedFields(seg)) it.ch.splice(r.chIdx, 1);
          } else if (r.kind === 'mv') {
            if (seg.mv) delete seg.mv[r.mvKey];
            if (r.destIso && r.mvKey && typeof moveStatusExact === 'function' && typeof S !== 'undefined') {
              moveStatusExact(it.id, [[r.destIso, r.mvKey]], [S.paid, S.skip], [S.real || {}]);
            }
            if ((!seg.mv || !Object.keys(seg.mv).length) && seg.price == null && !seg.n && !seg.unit && !seg.anchor && !seg.cut) {
              it.ch.splice(r.chIdx, 1);
            } else if (!seg.mv || !Object.keys(seg.mv).length) {
              delete seg.mv;
            }
          } else if (r.kind === 'anchor') {
            delete seg.anchor;
            if (seg.price == null && !seg.n && !seg.unit && (!seg.mv || !Object.keys(seg.mv).length) && !seg.cut) {
              it.ch.splice(r.chIdx, 1);
            }
          } else if (r.kind === 'seg_cycle') {
            delete seg.n; delete seg.unit;
            if (seg.price == null && !seg.anchor && (!seg.mv || !Object.keys(seg.mv).length) && !seg.cut) {
              it.ch.splice(r.chIdx, 1);
            }
          }
        }
        if (typeof save === 'function') save();
        if (typeof calc === 'function') calc();
        if (typeof renderAll === 'function') renderAll();
        if (typeof renderMobScenFields === 'function') {
          var mNow = (typeof MOB_STATE !== 'undefined' && MOB_STATE.scenMode) || 'change_price';
          renderMobScenFields(mNow, it);
        } else {
          renderActiveRules(it);
        }
        if (typeof showMobToast === 'function') showMobToast('Aturan dihapus');
      };
    });
  }

  function enhanceShiftCalendar(it) {
    var box = document.querySelector('#mobile-app-shell #m-scen-fields');
    if (!box) return;
    var dayInp = box.querySelector('#m-sc-shift-day');
    var monSel = box.querySelector('#m-sc-month');
    if (!dayInp || !monSel) return;
    if (box.querySelector('#m-sc-shift-cal-btn')) return;

    var calBtn = document.createElement('button');
    calBtn.type = 'button';
    calBtn.id = 'm-sc-shift-cal-btn';
    calBtn.className = 'm-awc-field-trig';
    calBtn.style.marginTop = '8px';
    var yr = (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026;
    function syncLbl() {
      var m = parseInt(monSel.value, 10);
      var d = Math.max(1, Math.min(31, parseInt(dayInp.value, 10) || 15));
      var mons = (typeof MON !== 'undefined' && Array.isArray(MON) && MON.length >= 12)
        ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      calBtn.innerHTML = '<span>Pilih dari Kalender (' + d + ' ' + mons[Math.max(0, Math.min(11, isNaN(m) ? 0 : m))] + ' ' + yr + ')</span>';
    }
    syncLbl();
    dayInp.addEventListener('input', syncLbl);
    monSel.addEventListener('change', syncLbl);
    calBtn.onclick = function () {
      var m = Math.max(0, Math.min(11, parseInt(monSel.value, 10) || 0));
      var d = Math.max(1, Math.min(28, parseInt(dayInp.value, 10) || 15));
      var curIso = yr + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      if (typeof window.rkOpenApkWheelCal === 'function') {
        window.rkOpenApkWheelCal({
          value: curIso,
          lockedYear: yr,
          minDate: yr + '-01-01',
          maxDate: yr + '-12-31',
          triggerEl: calBtn,
          onConfirm: function (picked) {
            var pm = parseInt(picked.slice(5, 7), 10) - 1;
            var pd = parseInt(picked.slice(8, 10), 10);
            monSel.value = String(pm);
            dayInp.value = String(pd);
            monSel.dispatchEvent(new Event('change', { bubbles: true }));
            dayInp.dispatchEvent(new Event('input', { bubbles: true }));
            syncLbl();
          }
        });
      }
    };
    var grid = box.querySelector('.m-shift-dest-grid');
    if (grid && grid.parentNode) grid.parentNode.insertBefore(calBtn, grid.nextSibling);
    else box.appendChild(calBtn);
  }

  function enhanceScenarioSheet(it) {
    if (!isMobShell()) return;
    var sheet = document.querySelector('#mobile-app-shell #m-sheet-scenario');
    if (!sheet) return;
    removeStopTab();
    stripHargaAwalText(sheet);

    var pInp = sheet.querySelector('#m-sc-price');
    if (pInp && window.rkApkNumpad && typeof window.rkApkNumpad.bindInput === 'function') {
      window.rkApkNumpad.bindInput(pInp, {
        title: (typeof MOB_STATE !== 'undefined' && MOB_STATE.scenMode === 'temp_price') ? 'Harga Promo' : 'Harga Baru'
      });
    }

    var scenMode = typeof MOB_STATE !== 'undefined' ? MOB_STATE.scenMode : '';
    if (scenMode === 'shift') enhanceShiftCalendar(it);
    renderActiveRules(it);
  }

  function wrapHooks() {
    if (typeof window.renderMobScenFields === 'function' && !window.renderMobScenFields.__rkFase5Wrapped) {
      var origR = window.renderMobScenFields;
      var wR = function (scen, it) {
        if (isMobShell() && scen === 'stop') scen = 'change_price';
        var r = origR.call(this, scen, it);
        if (isMobShell()) {
          var targetIt = it || (typeof item === 'function' && typeof MOB_STATE !== 'undefined' ? item(MOB_STATE.scenItemId) : null);
          enhanceScenarioSheet(targetIt);
        }
        return r;
      };
      wR.__rkFase5Wrapped = true;
      window.renderMobScenFields = wR;
    }

    if (typeof window.openMobScenarioSheet === 'function' && !window.openMobScenarioSheet.__rkFase5Wrapped) {
      var origO = window.openMobScenarioSheet;
      var wO = function (it, iso) {
        if (isMobShell()) removeStopTab();
        var r = origO.apply(this, arguments);
        if (isMobShell()) enhanceScenarioSheet(it);
        return r;
      };
      wO.__rkFase5Wrapped = true;
      window.openMobScenarioSheet = wO;
    }
  }

  function init() {
    removeStopTab();
    wrapHooks();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', init);
})();
