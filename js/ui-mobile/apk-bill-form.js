/* ============================================================
   FASE 5 — Full-Screen Tambah / Ubah Tagihan APK (js/ui-mobile/apk-bill-form.js)
   - Membungkus #m-jad-pane-add / #m-item-form secara lazy ke #m-fs-bill-form
   - Tanpa teks terlihat "Nominal Tagihan" di hero (hanya aria-label)
   - Tanpa tombol "Pakai Kategori" saat logo brand terdeteksi
   - Grid kategori 2x3 dengan label "Kesehatan" utuh 1 baris
   - Validasi shake tegas + Auto Brand Logo via js/core/brands.js
   - Multi-item Tambah Cepat (#m-sheet-bf-quick) & Cycle Sheet (#m-sheet-bf-cycle)
   - Menjaga semua ID legacy (#m-item-*) hidup untuk uji custom_cycle.test.js
   ============================================================ */
(function () {
  'use strict';

  var J_BACK_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var J_CLOSE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  var J_CHEV_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  var J_BOLT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
  var J_LOCK_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  var J_MIC_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
  var J_KP_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1"/><circle cx="12" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="8" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="16" cy="12" r="1"/><circle cx="12" cy="16" r="1"/></svg>';

  var BF_PRIMARY_CATS = ['Tagihan rutin', 'Investasi', 'Hiburan', 'Kesehatan', 'Belanja', 'Lainnya'];
  var BF_ALL_CATS = ['Tagihan rutin', 'Langganan', 'Investasi', 'Hiburan', 'Kesehatan', 'Belanja', 'Transport', 'Makanan', 'Pendidikan', 'Lainnya'];

  var bfPriceDigits = '';
  var bfBrandState = { brandMode: 'auto', brandOnlineDomain: '' };
  var bfKpCtrl = null;
  var bfSpeechCtrl = null;
  var bfCustomUnit = 'bulan';
  var bfMultiItems = [];

  function escB(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtRpB(n) {
    var v = Math.round(Number(n) || 0);
    return typeof rp === 'function' ? rp(v) : ('Rp ' + v.toLocaleString('id-ID'));
  }
  function getYear() { return (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026; }
  function getMobShell() { return document.querySelector('#mobile-app-shell .mob-shell'); }
  function defaultStartDate() {
    var yr = String(getYear());
    var td = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    if (td.slice(0, 4) === yr) return td;
    var sm = typeof smEff === 'function' ? smEff() : 11;
    return yr + '-' + String(sm + 1).padStart(2, '0') + '-01';
  }
  function fmtDateLabel(iso) {
    if (!iso || iso.length < 10) return '—';
    var mons = (typeof MON !== 'undefined' && Array.isArray(MON) && MON.length >= 12)
      ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var mIdx = Math.max(0, Math.min(11, parseInt(iso.slice(5, 7), 10) - 1));
    return parseInt(iso.slice(8, 10), 10) + ' ' + mons[mIdx] + ' ' + iso.slice(0, 4);
  }
  function softCat(cat, sz) {
    if (typeof window.apkSoftCatLogo === 'function') return window.apkSoftCatLogo(cat, sz || 22);
    if (typeof window.mobCatLogo === 'function') return window.mobCatLogo(cat, sz || 22);
    return '';
  }
  function stripDomain(raw) {
    if (typeof window.rkStripBrandDomain === 'function') {
      var r = window.rkStripBrandDomain(raw);
      return { cleanName: String((r && r.cleanName) || '').trim(), domain: String((r && r.brandOnlineDomain) || '').trim() };
    }
    return { cleanName: String(raw || '').trim(), domain: '' };
  }
  function flashInvalid(el) {
    if (!el) return;
    el.classList.remove('is-bf-shaking', 'is-shaking');
    el.classList.add('is-bf-invalid');
    void el.offsetWidth;
    el.classList.add('is-bf-shaking');
    setTimeout(function () { el.classList.remove('is-bf-shaking'); }, 380);
  }
  function clearInvalids(host) {
    if (!host) return;
    host.querySelectorAll('.is-bf-invalid, .is-bf-shaking, .is-shaking').forEach(function (el) {
      el.classList.remove('is-bf-invalid', 'is-bf-shaking', 'is-shaking');
    });
  }
  function setKeypadVisible(vis) {
    var form = document.querySelector('#mobile-app-shell #m-fs-bill-form #m-item-form');
    if (!form) return;
    form.classList.toggle('is-kp-hidden', !vis);
    var rest = form.querySelector('#m-bf-kp-restore');
    if (rest) rest.hidden = !!vis;
  }

  function currentCycleLabel() {
    var uEl = document.getElementById('m-item-unit');
    var nEl = document.getElementById('m-item-cycle-custom-n');
    var cuEl = document.getElementById('m-item-cycle-custom-unit');
    var v = uEl ? uEl.value : 'tiap bulan';
    if (v === 'custom') {
      var n = Math.max(1, parseInt((nEl && nEl.value) || '2', 10) || 2);
      var cu = (cuEl && cuEl.value) || 'bulan';
      return 'Tiap ' + n + ' ' + cu;
    }
    if (v === 'tiap 28 hari' || v === '28hari') return 'Tiap 28 hari';
    if (v === 'sekali saja' || v === 'sekali') return 'Sekali saja';
    if (v === 'tiap tahun' || v === 'tahun') return 'Tiap 1 tahun';
    return 'Tiap 1 bulan';
  }

  function syncAmountAndCta() {
    var host = document.querySelector('#mobile-app-shell #m-fs-bill-form');
    if (!host) return;
    var val = parseInt(String(bfPriceDigits || '').replace(/\D+/g, ''), 10) || 0;
    var pInp = document.getElementById('m-item-price');
    if (pInp && !(document.activeElement === pInp)) {
      pInp.value = val > 0 ? val.toLocaleString('id-ID') : '';
    }
    var hero = host.querySelector('#m-bf-hero');
    var amt = host.querySelector('#m-bf-hero-amt');
    if (amt) amt.textContent = val > 0 ? val.toLocaleString('id-ID') : '0';
    if (hero) hero.classList.toggle('is-zero', !(val > 0));

    var isEdit = typeof MOB_STATE !== 'undefined' && !!MOB_STATE.itemEditId;
    var cta = host.querySelector('#m-bf-cta');
    if (cta) {
      if (isEdit) {
        cta.textContent = 'Simpan Perubahan';
        cta.classList.remove('is-empty');
      } else if (!(val > 0)) {
        cta.textContent = 'Masukkan Nominal';
        cta.classList.add('is-empty');
      } else {
        cta.textContent = 'Simpan Tagihan';
        cta.classList.remove('is-empty');
      }
    }
  }

  function refreshBrandAndCatLock() {
    var host = document.querySelector('#mobile-app-shell #m-fs-bill-form');
    if (!host) return;
    var nmInp = document.getElementById('m-item-name');
    var rawTxt = nmInp ? String(nmInp.value || '') : '';
    var ext = stripDomain(rawTxt);
    var cat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.itemCat) || 'Tagihan rutin';
    var dom = ext.domain || bfBrandState.brandOnlineDomain || '';
    var detected = (rawTxt.trim() && typeof window.rkResolveItemBrand === 'function')
      ? window.rkResolveItemBrand({ name: ext.cleanName || rawTxt, cat: cat, brandMode: 'auto', brandOnlineDomain: dom }, { ignoreOverride: true })
      : null;

    var strip = host.querySelector('#m-bf-brand-strip');
    if (strip) {
      var html = typeof window.rkBrandPreviewStripHtml === 'function'
        ? window.rkBrandPreviewStripHtml({ prefix: 'bf', text: rawTxt, cat: cat, brandMode: 'auto', brandOnlineDomain: dom, isDebt: false })
        : '';
      strip.innerHTML = html;
      strip.hidden = !html;
    }

    var catSec = host.querySelector('#m-bf-cat-sec');
    if (catSec) {
      var locked = !!detected;
      catSec.classList.toggle('is-brand-locked', locked);
      catSec.querySelectorAll('.m-bf-cat-btn').forEach(function (b) {
        if (locked) {
          b.classList.remove('active', 'is-active');
          b.setAttribute('aria-pressed', 'false');
        } else {
          var act = b.getAttribute('data-bf-cat') === cat;
          b.classList.toggle('active', act);
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
    }
  }

  function renderCatGrid() {
    var host = document.querySelector('#mobile-app-shell #m-fs-bill-form');
    if (!host) return;
    var grid = host.querySelector('#m-bf-cat-grid');
    if (!grid) return;
    var curCat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.itemCat) || 'Tagihan rutin';
    grid.innerHTML = BF_PRIMARY_CATS.map(function (c) {
      var act = c === curCat;
      return '<button type="button" class="m-bf-cat-tile m-bf-cat-btn' + (act ? ' is-active active' : '') + '" data-bf-cat="' + escB(c) + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
        '<span class="m-bf-cat-ico" aria-hidden="true">' + softCat(c, 22) + '</span><span class="m-bf-cat-lbl">' + escB(c) + '</span></button>';
    }).join('');
    grid.querySelectorAll('[data-bf-cat]').forEach(function (btn) {
      btn.onclick = function () {
        var sec = host.querySelector('#m-bf-cat-sec');
        if (sec && sec.classList.contains('is-brand-locked')) return;
        if (typeof MOB_STATE !== 'undefined') MOB_STATE.itemCat = btn.getAttribute('data-bf-cat');
        renderCatGrid();
        refreshBrandAndCatLock();
      };
    });
  }

  function syncFormMeta() {
    var host = document.querySelector('#mobile-app-shell #m-fs-bill-form');
    if (!host) return;
    var cycEl = host.querySelector('#m-bf-cyc-val');
    if (cycEl) cycEl.textContent = currentCycleLabel();
    var stEl = document.getElementById('m-item-start');
    var dtVal = host.querySelector('#m-bf-date-val');
    if (dtVal) dtVal.textContent = fmtDateLabel((stEl && stEl.value) || defaultStartDate());
    var nmInp = document.getElementById('m-item-name');
    var cntEl = host.querySelector('#m-item-name-count');
    if (nmInp && cntEl) cntEl.textContent = String(nmInp.value || '').length + '/40';
    var isEdit = typeof MOB_STATE !== 'undefined' && !!MOB_STATE.itemEditId;
    host.classList.toggle('is-edit-mode', isEdit);
    var ttl = host.querySelector('#m-fsbf-title');
    if (ttl) ttl.textContent = isEdit ? 'Ubah Tagihan' : 'Tambah Tagihan';
    var lockNote = host.querySelector('#m-bf-lock-note');
    if (lockNote) lockNote.hidden = !isEdit;
    syncAmountAndCta();
    renderCatGrid();
    refreshBrandAndCatLock();
  }

  /* ---------------- Sub-Sheets: Quick Multi-Item, All Cats, Cycle ---------------- */
  function parseBillQuickEntries(raw) {
    var txt = String(raw || '').trim();
    if (!txt) return [];
    var segs = typeof window.rkSplitQuickMultiEntries === 'function'
      ? window.rkSplitQuickMultiEntries(txt)
      : txt.split(/\s*(?:,|;|\n)+\s*/).filter(Boolean);
    return segs.map(function (seg) {
      if (typeof parseQuickItem === 'function') {
        var pq = parseQuickItem(seg);
        if (pq && pq.name) return { raw: seg, name: pq.name, price: Math.round(+pq.price || 0), n: pq.n || 1, unit: pq.unit || 'bulan', start: pq.start || defaultStartDate(), cat: pq.cat || 'Tagihan rutin' };
      }
      var mAmt = seg.match(/(\d+(?:[.,]\d+)?)\s*(k|rb|ribu|jt|juta)?\b/i);
      var amt = 0;
      if (mAmt) {
        var base = parseFloat(mAmt[1].replace(',', '.')) || 0;
        var suf = (mAmt[2] || '').toLowerCase();
        if (suf === 'jt' || suf === 'juta') amt = Math.round(base * 1000000);
        else if (suf === 'k' || suf === 'rb' || suf === 'ribu') amt = Math.round(base * 1000);
        else amt = Math.round(base);
      }
      var mDay = seg.match(/(?:tiap\s+)?(?:tgl|tanggal)\s*(\d{1,2})/i);
      var day = mDay ? Math.max(1, Math.min(28, parseInt(mDay[1], 10))) : 1;
      var yr = getYear();
      var sm = typeof smEff === 'function' ? smEff() : 11;
      var stIso = yr + '-' + String(sm + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      var nmClean = seg.replace(/(?:tiap\s+)?(?:tgl|tanggal)\s*\d{1,2}/ig, '')
        .replace(/\b\d+(?:[.,]\d+)?\s*(?:k|rb|ribu|jt|juta)?\b/ig, '')
        .replace(/\s+/g, ' ').trim();
      var ext = stripDomain(nmClean);
      return { raw: seg, name: (ext.cleanName || nmClean || 'Tagihan').slice(0, 40), price: amt, n: 1, unit: 'bulan', start: stIso, cat: 'Tagihan rutin', brandOnlineDomain: ext.domain };
    });
  }

  function closeSubSheet(id) {
    if (id === 'm-sheet-bf-quick' && bfSpeechCtrl) { try { bfSpeechCtrl.stop('manual'); } catch (_) {} }
    var sh = document.querySelector('#mobile-app-shell #' + id);
    if (sh) sh.classList.remove('open');
  }

  function renderBfQuickSheet(raw) {
    var sh = document.querySelector('#mobile-app-shell #m-sheet-bf-quick');
    if (!sh) return;
    var prev = sh.querySelector('#m-bfq-preview');
    var acts = sh.querySelector('#m-bfq-acts');
    var clr = sh.querySelector('#m-bfq-clear');
    if (clr) clr.hidden = !String(raw || '').length;
    bfMultiItems = parseBillQuickEntries(raw);
    if (!bfMultiItems.length) {
      prev.hidden = true; prev.innerHTML = '';
      acts.hidden = true;
      return;
    }
    prev.hidden = false;
    prev.innerHTML = bfMultiItems.map(function (it, idx) {
      return '<div class="m-bfq-row" data-bfq-row="' + idx + '">' +
        '<span class="m-bfq-row-ico">' + softCat(it.cat, 24) + '</span>' +
        '<span class="m-bfq-row-txt"><strong>' + escB(it.name) + '</strong><small>Tiap ' + escB(it.n + ' ' + it.unit) + '</small></span>' +
        '<span class="m-bfq-row-amt pv">' + (it.price > 0 ? escB(fmtRpB(it.price)) : '?') + '</span>' +
      '</div>';
    }).join('');
    acts.hidden = false;
    acts.innerHTML = bfMultiItems.length >= 2
      ? '<button type="button" class="m-bf-btn-pri" id="m-bfq-save-all" style="width:100%">Simpan Semua (' + bfMultiItems.length + ' Tagihan)</button>'
      : '<button type="button" class="m-bf-btn-pri" id="m-bfq-apply" style="width:100%">Isi ke Form</button>';
    var sa = acts.querySelector('#m-bfq-save-all');
    if (sa) {
      sa.onclick = function () {
        if (typeof S === 'undefined' || !Array.isArray(S.items)) return;
        bfMultiItems.forEach(function (it, i) {
          if (!(it.price > 0)) return;
          var o = {
            id: Date.now() + i + Math.floor(Math.random() * 1000),
            name: it.name.slice(0, 40),
            price: it.price, n: it.n || 1, unit: it.unit || 'bulan',
            start: it.start || defaultStartDate(), end: '', cnt: 0,
            cat: it.cat || 'Tagihan rutin', ch: []
          };
          if (it.brandOnlineDomain) o.brandOnlineDomain = it.brandOnlineDomain;
          S.items.push(o);
        });
        if (typeof save === 'function') save();
        closeSubSheet('m-sheet-bf-quick');
        closeBillFormOverlay();
        if (typeof renderAll === 'function') renderAll();
        if (typeof showMobToast === 'function') showMobToast(bfMultiItems.length + ' tagihan ditambahkan');
      };
    }
    var ap = acts.querySelector('#m-bfq-apply');
    if (ap) {
      ap.onclick = function () {
        var one = bfMultiItems[0];
        if (!one) return;
        bfPriceDigits = one.price > 0 ? String(one.price) : '';
        var nm = document.getElementById('m-item-name');
        if (nm) nm.value = one.name;
        var st = document.getElementById('m-item-start');
        if (st && one.start) st.value = one.start;
        bfBrandState.brandOnlineDomain = one.brandOnlineDomain || '';
        closeSubSheet('m-sheet-bf-quick');
        syncFormMeta();
      };
    }
  }

  function openBfQuickSheet() {
    var ms = getMobShell();
    if (!ms) return;
    var sh = ms.querySelector('#m-sheet-bf-quick');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-bf-quick';
      sh.className = 'modal-backdrop m-bf-sh-overlay';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.innerHTML =
        '<div class="modal-sheet m-bf-sh-card">' +
          '<div class="m-bf-sh-handle" aria-hidden="true"></div>' +
          '<div class="m-bf-sh-hd"><h3 class="m-bf-sh-title">Tambah Cepat</h3>' +
          '<button type="button" class="m-bf-sh-close" id="m-bfq-close" aria-label="Tutup">' + J_CLOSE_SVG + '</button></div>' +
          '<div class="m-bf-sh-body">' +
            '<div class="m-bf-qp-inp-wrap">' +
              '<input id="m-bfq-input" type="text" autocomplete="off" placeholder="mis. Netflix 186k tiap tgl 5, Listrik PLN 450k">' +
              '<button type="button" class="m-bf-qp-clear" id="m-bfq-clear" aria-label="Kosongkan" hidden>✕</button>' +
              '<button type="button" class="m-bf-qp-mic-btn" id="m-bfq-mic" aria-label="Input suara">' + J_MIC_SVG + '</button>' +
            '</div>' +
            '<p class="m-bf-qp-microhint">Ketik satu atau banyak tagihan dipisah koma.</p>' +
            '<div class="m-bf-qp-preview" id="m-bfq-preview" hidden></div>' +
          '</div>' +
          '<div class="m-bf-qp-acts" id="m-bfq-acts" hidden></div>' +
        '</div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh) closeSubSheet('m-sheet-bf-quick'); });
      sh.querySelector('#m-bfq-close').onclick = function () { closeSubSheet('m-sheet-bf-quick'); };
      var inp = sh.querySelector('#m-bfq-input');
      inp.addEventListener('input', function () { renderBfQuickSheet(inp.value); });
      sh.querySelector('#m-bfq-clear').onclick = function () { inp.value = ''; renderBfQuickSheet(''); inp.focus(); };
      if (typeof window.rkCreateApkVoiceController === 'function') {
        bfSpeechCtrl = window.rkCreateApkVoiceController({
          silenceMs: 10000,
          isSheetOpen: function () { return sh.classList.contains('open'); },
          onTranscript: function (t) { inp.value = t; renderBfQuickSheet(t); },
          onComplete: function (t) { if (t) { inp.value = t; renderBfQuickSheet(t); } }
        });
      }
      sh.querySelector('#m-bfq-mic').onclick = function () {
        if (!bfSpeechCtrl) return;
        if (bfSpeechCtrl.isListening()) bfSpeechCtrl.stop('manual');
        else bfSpeechCtrl.start();
      };
    }
    var inpEl = sh.querySelector('#m-bfq-input');
    if (inpEl) inpEl.value = '';
    renderBfQuickSheet('');
    sh.classList.add('open');
  }

  function openBfAllCatsSheet() {
    var ms = getMobShell();
    if (!ms) return;
    var sh = ms.querySelector('#m-sheet-bf-cats');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-bf-cats';
      sh.className = 'modal-backdrop m-bf-sh-overlay';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.innerHTML =
        '<div class="modal-sheet m-bf-sh-card">' +
          '<div class="m-bf-sh-handle" aria-hidden="true"></div>' +
          '<div class="m-bf-sh-hd"><h3 class="m-bf-sh-title">Pilih Kategori</h3>' +
          '<button type="button" class="m-bf-sh-close" id="m-bfc-close" aria-label="Tutup">' + J_CLOSE_SVG + '</button></div>' +
          '<div class="m-bf-sh-body"><div class="m-bf-cat-grid" id="m-bfc-grid"></div></div>' +
        '</div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh) closeSubSheet('m-sheet-bf-cats'); });
      sh.querySelector('#m-bfc-close').onclick = function () { closeSubSheet('m-sheet-bf-cats'); };
    }
    var curCat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.itemCat) || 'Tagihan rutin';
    var grid = sh.querySelector('#m-bfc-grid');
    grid.innerHTML = BF_ALL_CATS.map(function (c) {
      return '<button type="button" class="m-bf-cat-tile m-bf-cat-btn' + (c === curCat ? ' is-active active' : '') + '" data-bfac="' + escB(c) + '"><span class="m-bf-cat-ico">' + softCat(c, 22) + '</span><span class="m-bf-cat-lbl">' + escB(c) + '</span></button>';
    }).join('');
    grid.querySelectorAll('[data-bfac]').forEach(function (b) {
      b.onclick = function () {
        if (typeof MOB_STATE !== 'undefined') MOB_STATE.itemCat = b.getAttribute('data-bfac');
        closeSubSheet('m-sheet-bf-cats');
        syncFormMeta();
      };
    });
    sh.classList.add('open');
  }

  function openBfCycleSheet() {
    if (typeof MOB_STATE !== 'undefined' && MOB_STATE.itemEditId) return;
    var ms = getMobShell();
    if (!ms) return;
    var sh = ms.querySelector('#m-sheet-bf-cycle');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-bf-cycle';
      sh.className = 'modal-backdrop m-bf-sh-overlay';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.innerHTML =
        '<div class="modal-sheet m-bf-sh-card">' +
          '<div class="m-bf-sh-handle" aria-hidden="true"></div>' +
          '<div class="m-bf-sh-hd"><h3 class="m-bf-sh-title">Pilih Siklus</h3>' +
          '<button type="button" class="m-bf-sh-close" id="m-bf-cysh-close" aria-label="Tutup">' + J_CLOSE_SVG + '</button></div>' +
          '<div class="m-bf-sh-body" style="display:flex;flex-direction:column;gap:10px">' +
            '<div class="m-bf-cyc-presets">' +
              '<button type="button" class="m-bf-cyc-chip" data-bfc-p="tiap bulan">Tiap 1 bulan</button>' +
              '<button type="button" class="m-bf-cyc-chip" data-bfc-p="tiap 28 hari">Tiap 28 hari</button>' +
              '<button type="button" class="m-bf-cyc-chip" data-bfc-p="tiap tahun">Tiap 1 tahun</button>' +
              '<button type="button" class="m-bf-cyc-chip" data-bfc-p="sekali saja">Sekali saja</button>' +
            '</div>' +
            '<div class="m-bf-cyc-custom-box">' +
              '<div class="m-bf-dlbl">Siklus Custom</div>' +
              '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="m-bf-cyc-dec">-</button>' +
                '<input id="m-bf-cyc-n" type="number" class="input mono" min="1" max="1000" value="2" style="width:74px;text-align:center">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="m-bf-cyc-inc">+</button>' +
                '<select id="m-bf-cyc-u" class="input" style="flex:1"><option value="hari">Hari</option><option value="minggu">Minggu</option><option value="bulan" selected>Bulan</option><option value="tahun">Tahun</option></select>' +
              '</div>' +
              '<button type="button" class="m-bf-btn-pri" id="m-bf-cyc-apply" style="width:100%;margin-top:10px">Terapkan Custom</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh) closeSubSheet('m-sheet-bf-cycle'); });
      sh.querySelector('#m-bf-cysh-close').onclick = function () { closeSubSheet('m-sheet-bf-cycle'); };
      sh.querySelectorAll('[data-bfc-p]').forEach(function (b) {
        b.onclick = function () {
          var u = document.getElementById('m-item-unit');
          if (u) { u.value = b.getAttribute('data-bfc-p'); u.dispatchEvent(new Event('change', { bubbles: true })); }
          closeSubSheet('m-sheet-bf-cycle');
          syncFormMeta();
        };
      });
      var nEl = sh.querySelector('#m-bf-cyc-n');
      var uEl = sh.querySelector('#m-bf-cyc-u');
      uEl.onchange = function () { bfCustomUnit = uEl.value; };
      sh.querySelector('#m-bf-cyc-dec').onclick = function () { nEl.value = String(Math.max(1, (parseInt(nEl.value, 10) || 2) - 1)); };
      sh.querySelector('#m-bf-cyc-inc').onclick = function () { nEl.value = String(Math.min(1000, (parseInt(nEl.value, 10) || 1) + 1)); };
      sh.querySelector('#m-bf-cyc-apply').onclick = function () {
        var n = parseInt(nEl.value, 10);
        if (!n || n < 1 || n > 1000) { flashInvalid(nEl); return; }
        var uSel = document.getElementById('m-item-unit');
        var cn = document.getElementById('m-item-cycle-custom-n');
        var cu = document.getElementById('m-item-cycle-custom-unit');
        if (uSel) { uSel.value = 'custom'; uSel.dispatchEvent(new Event('change', { bubbles: true })); }
        if (cn) cn.value = String(n);
        if (cu) cu.value = bfCustomUnit || uEl.value || 'bulan';
        closeSubSheet('m-sheet-bf-cycle');
        syncFormMeta();
      };
    }
    sh.classList.add('open');
  }

  /* ---------------- Build #m-fs-bill-form Lazily ---------------- */
  function buildBillFormDom(host) {
    var body = host.querySelector('#m-fsbf-body');
    var paneAdd = document.querySelector('#mobile-app-shell #m-jad-pane-add');
    if (body && paneAdd && paneAdd.parentNode !== body) {
      paneAdd.classList.remove('sec-hidden');
      body.appendChild(paneAdd);
    } else if (paneAdd) {
      paneAdd.classList.remove('sec-hidden');
    }
    var itemForm = paneAdd ? paneAdd.querySelector('#m-item-form') : null;
    if (!itemForm || itemForm.dataset.rkBfBuilt === '1') return;
    itemForm.dataset.rkBfBuilt = '1';
    itemForm.classList.add('m-bf-form');

    var origName = itemForm.querySelector('#m-item-name');
    var origPrice = itemForm.querySelector('#m-item-price');
    var origStart = itemForm.querySelector('#m-item-start');
    var origSave = itemForm.querySelector('#m-item-save-btn');

    var legacyBox = document.createElement('div');
    legacyBox.className = 'm-bf-legacy-hidden';
    legacyBox.setAttribute('aria-hidden', 'true');
    ['#m-item-form-title', '#m-item-cancel', '#m-item-price', '#m-item-price-ro', '#m-item-price-slider', '#m-item-unit', '#m-item-cycle-custom-row', '#m-item-cat-pills', '#m-item-edit-lock-note', '#m-item-form-err', '#m-qp-prev'].forEach(function (sel) {
      var n = paneAdd.querySelector(sel);
      if (n) legacyBox.appendChild(n);
    });
    if (origStart) legacyBox.appendChild(origStart);
    if (origSave) legacyBox.appendChild(origSave);

    Array.prototype.slice.call(paneAdd.children).forEach(function (child) {
      if (child !== itemForm && !child.querySelector('#m-item-form')) {
        child.classList.add('m-bf-legacy-card');
      }
    });
    var oldCard = itemForm.parentNode;
    if (oldCard && oldCard !== paneAdd && oldCard.classList && oldCard.classList.contains('card')) {
      paneAdd.appendChild(itemForm);
      oldCard.classList.add('m-bf-legacy-card');
    }

    itemForm.innerHTML = '';
    itemForm.appendChild(legacyBox);

    var scroll = document.createElement('div');
    scroll.className = 'm-bf-scroll';
    scroll.innerHTML =
      '<div class="m-bf-hero is-zero is-kp-active" id="m-bf-hero" role="button" tabindex="0" aria-label="Nominal Tagihan">' +
        '<div class="m-bf-hero-val-row"><span class="m-bf-hero-cur">Rp</span><span class="m-bf-hero-amt" id="m-bf-hero-amt">0</span></div>' +
        '<div class="m-bf-lock-note" id="m-bf-lock-note" hidden>' + J_LOCK_SVG + '<span>Terkunci saat ubah · ubah harga lewat Jadwal Tagihan</span></div>' +
      '</div>' +
      '<div class="m-bf-lower">' +
        '<button type="button" class="m-bf-btn-quick" id="m-bf-quick-btn">' + J_BOLT_SVG + '<span>Tambah Cepat</span></button>' +
        '<div class="m-bf-cat-sec" id="m-bf-cat-sec">' +
          '<div class="m-bf-sec-hd"><span class="m-bf-sec-lbl">KATEGORI</span><button type="button" class="m-bf-sec-all" id="m-bf-cat-all">Semua ' + J_CHEV_SVG + '</button></div>' +
          '<div class="m-bf-cat-grid" id="m-bf-cat-grid"></div>' +
        '</div>' +
        '<div class="m-bf-detail-card">' +
          '<button type="button" class="m-bf-drow" id="m-bf-cyc-row">' +
            '<span class="m-bf-dlbl">Siklus</span>' +
            '<span class="m-bf-dval"><span class="m-bf-dval-txt" id="m-bf-cyc-val">Tiap 1 bulan</span><span class="m-bf-chev">' + J_CHEV_SVG + '</span></span>' +
          '</button>' +
          '<button type="button" class="m-bf-drow" id="m-bf-date-btn">' +
            '<span class="m-bf-dlbl">Tanggal Mulai</span>' +
            '<span class="m-bf-dval"><span class="m-bf-dval-txt" id="m-bf-date-val">—</span><span class="m-bf-chev">' + J_CHEV_SVG + '</span></span>' +
          '</button>' +
          '<label class="m-bf-drow" id="m-bf-name-row" for="m-item-name">' +
            '<span class="m-bf-dlbl">Nama Tagihan <span class="m-bf-cnt" id="m-item-name-count">0/40</span></span>' +
          '</label>' +
          '<div class="rk-brand-strip is-apk-row" id="m-bf-brand-strip" hidden></div>' +
        '</div>' +
      '</div>';
    itemForm.appendChild(scroll);

    if (origName) {
      origName.className = 'm-bf-name-inp';
      origName.setAttribute('maxlength', '40');
      origName.setAttribute('placeholder', 'mis. WiFi Biznet');
      origName.setAttribute('autocomplete', 'off');
      scroll.querySelector('#m-bf-name-row').appendChild(origName);
      origName.addEventListener('focus', function () { setKeypadVisible(false); });
      origName.addEventListener('input', function () {
        var ext = stripDomain(origName.value);
        bfBrandState.brandOnlineDomain = ext.domain;
        clearInvalids(host);
        syncFormMeta();
      });
    }
    if (origPrice) {
      origPrice.addEventListener('input', function () {
        bfPriceDigits = String(origPrice.value || '').replace(/\D+/g, '').slice(0, 12);
        syncAmountAndCta();
      });
    }

    var dock = document.createElement('div');
    dock.className = 'm-bf-dock';
    dock.innerHTML =
      '<button type="button" class="m-bf-kp-restore" id="m-bf-kp-restore" hidden>' + J_KP_SVG + '<span>Mode ketik nama aktif · Tampilkan keypad angka</span></button>' +
      '<div id="m-bf-inline-kp"></div>' +
      '<button type="button" class="m-bf-cta is-empty" id="m-bf-cta">Masukkan Nominal</button>';
    itemForm.appendChild(dock);

    if (typeof window.rkMountApkInlineKeypad === 'function') {
      bfKpCtrl = window.rkMountApkInlineKeypad(dock.querySelector('#m-bf-inline-kp'), {
        keyAttr: 'data-bf-kp',
        maxLen: 12,
        getDigits: function () { return bfPriceDigits; },
        applyDigits: function (d) {
          if (typeof MOB_STATE !== 'undefined' && MOB_STATE.itemEditId) return;
          bfPriceDigits = d;
          clearInvalids(host);
          syncAmountAndCta();
        }
      });
    }

    scroll.querySelector('#m-bf-hero').onclick = function () { setKeypadVisible(true); };
    dock.querySelector('#m-bf-kp-restore').onclick = function () { setKeypadVisible(true); };
    scroll.querySelector('#m-bf-quick-btn').onclick = openBfQuickSheet;
    scroll.querySelector('#m-bf-cat-all').onclick = openBfAllCatsSheet;
    scroll.querySelector('#m-bf-cyc-row').onclick = openBfCycleSheet;
    var bfStripEl = scroll.querySelector('#m-bf-brand-strip');
    if (bfStripEl) {
      bfStripEl.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-brand-action="bf-find-online"]') : null;
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        var raw = origName ? String(origName.value || '').trim() : '';
        if (!raw) return;
        var dom = stripDomain(raw).domain || (raw.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com');
        if (!dom) return;
        bfBrandState.brandOnlineDomain = dom;
        bfBrandState.brandMode = 'auto';
        if (typeof window.rkSaveBrandOnlineCache === 'function') window.rkSaveBrandOnlineCache(raw, dom);
        refreshBrandAndCatLock();
        if (typeof showMobToast === 'function') showMobToast('Mencari logo online: ' + dom);
      });
    }
    scroll.querySelector('#m-bf-date-btn').onclick = function () {
      if (typeof MOB_STATE !== 'undefined' && MOB_STATE.itemEditId) return;
      var stEl = document.getElementById('m-item-start');
      if (typeof window.rkOpenApkWheelCal === 'function') {
        window.rkOpenApkWheelCal({
          value: (stEl && stEl.value) || defaultStartDate(),
          lockedYear: getYear(),
          minDate: getYear() + '-01-01',
          maxDate: getYear() + '-12-31',
          triggerEl: scroll.querySelector('#m-bf-date-btn'),
          onConfirm: function (picked) {
            if (stEl) { stEl.value = picked; stEl.dispatchEvent(new Event('change', { bubbles: true })); }
            syncFormMeta();
          }
        });
      }
    };

    function handleBfCtaClick() {
      clearInvalids(host);
      var nmInp = document.getElementById('m-item-name');
      var rawNm = nmInp ? String(nmInp.value || '').trim() : '';
      var isEdit = typeof MOB_STATE !== 'undefined' && !!MOB_STATE.itemEditId;
      var priceVal = parseInt(String(bfPriceDigits || '').replace(/\D+/g, ''), 10) || 0;
      if (!isEdit && !(priceVal > 0)) {
        flashInvalid(scroll.querySelector('#m-bf-hero'));
        if (typeof showMobToast === 'function') showMobToast('Masukkan nominal tagihan terlebih dahulu');
        return;
      }
      if (!rawNm) {
        flashInvalid(scroll.querySelector('#m-bf-name-row'));
        if (typeof showMobToast === 'function') showMobToast('Isi nama tagihan');
        return;
      }
      var ext = stripDomain(rawNm);
      var cleanNm = (ext.cleanName || rawNm).slice(0, 40);
      var dom = ext.domain || bfBrandState.brandOnlineDomain || '';
      if (nmInp) nmInp.value = cleanNm;
      if (dom && typeof window.rkSaveBrandOnlineCache === 'function') window.rkSaveBrandOnlineCache(cleanNm, dom);
      var beforeLen = (typeof S !== 'undefined' && Array.isArray(S.items)) ? S.items.length : 0;
      var pInp = document.getElementById('m-item-price');
      if (pInp && !isEdit) pInp.value = priceVal.toLocaleString('id-ID');
      var stEl = document.getElementById('m-item-start');
      if (stEl && !stEl.value) stEl.value = defaultStartDate();

      if (origSave) origSave.click();
      else itemForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      var errEl = document.getElementById('m-item-form-err');
      if (errEl && errEl.textContent.trim()) {
        flashInvalid(scroll.querySelector('#m-bf-cyc-row'));
        return;
      }
      if (typeof S !== 'undefined' && Array.isArray(S.items)) {
        var tgt = isEdit
          ? S.items.find(function (x) { return String(x.id) === String(MOB_STATE.itemEditId); })
          : (S.items.length > beforeLen ? S.items[S.items.length - 1] : null);
        if (tgt && dom) { tgt.brandOnlineDomain = dom; if (typeof save === 'function') save(); }
      }
      closeBillFormOverlay();
      if (typeof renderAll === 'function') renderAll();
    }

    dock.querySelector('#m-bf-cta').onclick = handleBfCtaClick;
  }

  function ensureBillFormHost() {
    var ms = getMobShell();
    if (!ms) return null;
    var host = ms.querySelector('#m-fs-bill-form');
    if (!host) {
      host = document.createElement('div');
      host.id = 'm-fs-bill-form';
      host.className = 'm-fs-view';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-labelledby', 'm-fsbf-title');
      host.innerHTML =
        '<div class="m-fsn-shell">' +
          '<header class="m-fsn-hd">' +
            '<button type="button" class="m-fsn-back" id="m-fsbf-back" aria-label="Kembali">' + J_BACK_SVG + '</button>' +
            '<h2 class="m-fsn-title" id="m-fsbf-title">Tambah Tagihan</h2>' +
            '<span class="m-fsn-spacer" aria-hidden="true"></span>' +
          '</header>' +
          '<div class="m-fsbf-body" id="m-fsbf-body"></div>' +
        '</div>';
      ms.appendChild(host);
      host.querySelector('#m-fsbf-back').onclick = closeBillFormOverlay;
    }
    buildBillFormDom(host);
    return host;
  }

  function openBillFormOverlay() {
    var host = ensureBillFormHost();
    if (!host) return;
    var isEdit = typeof MOB_STATE !== 'undefined' && !!MOB_STATE.itemEditId;
    if (!isEdit) {
      bfPriceDigits = '';
      bfBrandState = { brandMode: 'auto', brandOnlineDomain: '' };
      var nm = document.getElementById('m-item-name');
      if (nm) nm.value = '';
      var st = document.getElementById('m-item-start');
      if (st && !st.value) st.value = defaultStartDate();
      if (typeof MOB_STATE !== 'undefined') MOB_STATE.itemCat = 'Tagihan rutin';
    } else {
      var pInp = document.getElementById('m-item-price');
      bfPriceDigits = pInp ? String(pInp.value || '').replace(/\D+/g, '') : '';
    }
    clearInvalids(host);
    setKeypadVisible(!isEdit);
    syncFormMeta();
    host.classList.add('is-open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }

  function closeBillFormOverlay() {
    closeSubSheet('m-sheet-bf-quick');
    closeSubSheet('m-sheet-bf-cats');
    closeSubSheet('m-sheet-bf-cycle');
    if (window.rkApkWheelCal && window.rkApkWheelCal.isOpen()) window.rkApkWheelCal.close(false);
    var host = document.querySelector('#mobile-app-shell #m-fs-bill-form');
    if (host) host.classList.remove('is-open');
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
    else if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(false);
  }

  window.rkOpenApkBillForm = openBillFormOverlay;
  window.rkCloseApkBillForm = closeBillFormOverlay;
  window.rkCloseApkBfSubSheets = function () {
    closeSubSheet('m-sheet-bf-quick');
    closeSubSheet('m-sheet-bf-cats');
    closeSubSheet('m-sheet-bf-cycle');
  };
  window.rkApkBillForm = {
    open: openBillFormOverlay,
    close: closeBillFormOverlay,
    isOpen: function () { return !!document.querySelector('#mobile-app-shell #m-fs-bill-form.is-open'); },
    _kp: function () { return bfKpCtrl; }
  };
})();
