/* ============================================================
   FASE 5 — Full-Screen Tambah Transaksi APK (js/ui-mobile/apk-catat.js)
   - Membungkus #m-kas-pane-form / #m-kas-form secara lazy ke #m-fs-catat
   - Layout 1-layar bersih tanpa teks bantuan "Ketuk angka, scan struk, atau ucapkan"
   - Validasi shake tegas (nama kosong, sumber dana kosong, saldo kartu kurang)
   - Auto Brand Logo via js/core/brands.js + lock/deselect grid kategori
   - Tambah Cepat multi-item (#m-sheet-catat-voice) via js/core/smart-input.js + 10s silence
   - Scan Struk (#m-sheet-catat-scan): 2 input file terpisah (kamera capture / galeri)
     + timeoutMs 15s + parser rkParseIndoReceiptText (TANPA UI Cloud AI)
   ============================================================ */
(function () {
  'use strict';

  var C_BACK_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var C_CLOSE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  var C_CHEV_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  var C_SCAN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>';
  var C_BOLT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
  var C_MIC_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
  var C_CAM_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  var C_GAL_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>';
  var C_KP_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1"/><circle cx="12" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="8" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="16" cy="12" r="1"/><circle cx="12" cy="16" r="1"/></svg>';

  window.RK_APK_SCAN_CFG = { timeoutMs: 15000, maxDim: 1600 };

  var brandState = { brandMode: 'auto', brandOnlineDomain: '', lastText: '' };
  var selectedCardId = '';
  var txDateIso = '';
  var txAmtDigits = '';
  var kpCtrl = null;
  var voiceCtrl = null;
  var voiceState = { text: '', listening: false, statusMsg: '', statusErr: false, multiItems: [], result: null, batchCardId: '' };
  var scanState = { phase: 'pick', fileName: '', thumbUrl: '', objUrl: '', rawText: '', errMsg: '', result: null, reqId: 0 };
  var scanTimer = 0;

  function escC(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtRpC(n) {
    var v = Math.round(Number(n) || 0);
    return typeof rp === 'function' ? rp(v) : ('Rp ' + v.toLocaleString('id-ID'));
  }
  function getYear() { return (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026; }
  function getMobShell() { return document.querySelector('#mobile-app-shell .mob-shell'); }
  function defaultDate() {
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
  function activeCards() {
    if (typeof rkGetYearCards !== 'function') return [];
    return rkGetYearCards(getYear()).filter(function (c) {
      return typeof isCardActive === 'function' ? isCardActive(c) : (c && c.active !== false);
    });
  }
  function getCardBal(card) {
    if (!card) return 0;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (typeof cardCurrentBal === 'function') return Math.round(cardCurrentBal(card, getYear(), P) || 0);
    return Math.round(Number(card.bal) || 0);
  }
  function stripDomain(raw) {
    if (typeof window.rkStripBrandDomain === 'function') {
      var res = window.rkStripBrandDomain(raw);
      return { cleanName: String((res && res.cleanName) || '').trim(), domain: String((res && res.brandOnlineDomain) || '').trim() };
    }
    return { cleanName: String(raw || '').trim(), domain: '' };
  }
  function softCat(cat, sz) {
    if (typeof window.apkSoftCatLogo === 'function') return window.apkSoftCatLogo(cat, sz || 28);
    if (typeof window.mobCatLogo === 'function') return window.mobCatLogo(cat, sz || 28);
    return '';
  }
  function cardThumb(card, isXs) {
    if (!card) return '';
    if (typeof window.rkApkCardThumbHtml === 'function') {
      return window.rkApkCardThumbHtml(card, 'span', 'm-fs-mini-thumb', !!isXs);
    }
    return '<span class="m-fs-mini-thumb" aria-hidden="true"></span>';
  }
  function flashInvalid(el) {
    if (!el) return;
    el.classList.remove('is-fsc-shaking', 'is-shaking');
    el.classList.add('is-fsc-invalid');
    void el.offsetWidth;
    el.classList.add('is-fsc-shaking');
    setTimeout(function () { el.classList.remove('is-fsc-shaking'); }, 380);
  }
  function clearInvalids(form) {
    if (!form) return;
    form.querySelectorAll('.is-fsc-invalid, .is-fsc-shaking, .is-shaking').forEach(function (el) {
      el.classList.remove('is-fsc-invalid', 'is-fsc-shaking', 'is-shaking');
    });
  }
  function setKeypadVisible(vis) {
    var form = document.querySelector('#mobile-app-shell #m-fs-catat #m-kas-form');
    if (!form) return;
    form.classList.toggle('is-kp-hidden', !vis);
    var rest = form.querySelector('#m-fsc-kp-restore');
    if (rest) rest.hidden = !!vis;
  }
  function getCurDir() {
    return (typeof MOB_STATE !== 'undefined' && MOB_STATE.kasType) ? MOB_STATE.kasType : '-';
  }
  function isOutflow(dir, debtKind) {
    if (dir === 'debt') return debtKind === 'piutang' || debtKind === 'bayar-utang';
    return dir !== '+';
  }
  function allowedCats(dir) {
    var d = dir === '+' ? '+' : '-';
    if (typeof mobKasPillCats === 'function') return mobKasPillCats(d);
    return d === '+' ? ['Gaji', 'Freelance', 'Bonus', 'Hadiah', 'Refund', 'Lainnya'] : ['Langganan', 'Tagihan rutin', 'Kesehatan', 'Investasi', 'Transport', 'Hiburan'];
  }
  function syncSourceCardUI(form) {
    if (!form) return;
    var cards = activeCards();
    if (!selectedCardId || !cards.some(function (c) { return String(c.id) === String(selectedCardId); })) {
      selectedCardId = cards.length ? String(cards[0].id) : '';
    }
    var cur = cards.find(function (c) { return String(c.id) === String(selectedCardId); }) || null;
    var valEl = form.querySelector('#m-fsc-card-val');
    if (valEl) {
      if (cur) {
        var isCash = typeof isCashCard === 'function' && isCashCard(cur);
        valEl.innerHTML =
          '<span class="m-fsc-card-inline">' + cardThumb(cur, true) +
          '<span class="m-fsc-card-txt">' + escC(cur.alias || cur.bank || 'Kartu') + '</span>' +
          (!isCash && cur.last4 ? '<span class="m-fsc-card-l4">•••• ' + escC(cur.last4) + '</span>' : '') +
          '</span><span class="m-fsc-chev" aria-hidden="true">' + C_CHEV_SVG + '</span>';
      } else {
        valEl.innerHTML = '<span class="m-fsc-card-txt" style="color:var(--crimson)">Pilih Kartu</span><span class="m-fsc-chev" aria-hidden="true">' + C_CHEV_SVG + '</span>';
      }
    }
    var srcList = form.querySelector('#m-kas-source-card');
    if (srcList) {
      srcList.innerHTML = cards.map(function (c) {
        var cid = String(c.id);
        var checked = cid === String(selectedCardId);
        return '<label>' + cardThumb(c, false) +
          '<span class="kas-alias">' + escC(c.alias || c.bank || 'Kartu') + (c.last4 ? '<small>•••• ' + escC(c.last4) + '</small>' : '') + '</span>' +
          '<strong class="pv">' + escC(fmtRpC(getCardBal(c))) + '</strong>' +
          '<input type="radio" name="kasCard" value="' + escC(cid) + '"' + (checked ? ' checked' : '') + '></label>';
      }).join('');
      srcList.querySelectorAll('input[name="kasCard"]').forEach(function (r) {
        r.onchange = function () {
          selectedCardId = r.value;
          syncSourceCardUI(form);
          updateAmountAndCta(form);
          var ov = form.querySelector('.entry-overlay');
          if (ov) ov.hidden = true;
        };
      });
    }
  }

  function refreshBrandAndCatLock(form) {
    if (!form) return;
    var dir = getCurDir();
    var isDebt = dir === 'debt';
    var noteEl = form.querySelector('#m-kas-note');
    var rawTxt = noteEl ? String(noteEl.value || '') : '';
    var ext = stripDomain(rawTxt);
    var cat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.kasCat) || 'Lainnya';
    var dom = ext.domain || brandState.brandOnlineDomain || '';
    var detected = (!isDebt && rawTxt.trim() && typeof window.rkResolveItemBrand === 'function')
      ? window.rkResolveItemBrand({ name: ext.cleanName || rawTxt, cat: cat, brandMode: 'auto', brandOnlineDomain: dom }, { ignoreOverride: true })
      : null;

    var strip = form.querySelector('#m-kas-brand-strip');
    if (strip) {
      var html = (!isDebt && typeof window.rkBrandPreviewStripHtml === 'function')
        ? window.rkBrandPreviewStripHtml({ prefix: 'tx', text: rawTxt, cat: cat, brandMode: 'auto', brandOnlineDomain: dom, isDebt: isDebt })
        : '';
      strip.innerHTML = html;
      strip.hidden = !html;
    }

    var catField = form.querySelector('#m-kas-cat-field');
    if (catField) {
      var lockCat = !isDebt && !!detected;
      catField.classList.toggle('is-brand-locked', lockCat);
      catField.querySelectorAll('[data-mkcatpick]').forEach(function (b) {
        if (lockCat) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        } else {
          var isAct = b.getAttribute('data-mkcatpick') === cat;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        }
      });
    }
  }

  function renderCategoryGrid(form) {
    if (!form) return;
    var dir = getCurDir();
    var isDebt = dir === 'debt';
    var catField = form.querySelector('#m-kas-cat-field');
    if (catField) catField.hidden = isDebt;
    if (isDebt) return;
    var pills = form.querySelector('#m-kas-cat-pills');
    if (!pills) return;
    var list = allowedCats(dir).slice(0, 6);
    var curCat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.kasCat) || list[0] || 'Lainnya';
    if (list.indexOf(curCat) < 0 && !pills.dataset.customKept) {
      curCat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.kasCat) || list[0];
    }
    pills.innerHTML = list.map(function (c) {
      var act = c === curCat;
      return '<button type="button" data-mkcatpick="' + escC(c) + '" class="' + (act ? 'active' : '') + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
        softCat(c, 24) + '<span>' + escC(c) + '</span></button>';
    }).join('');
    pills.querySelectorAll('[data-mkcatpick]').forEach(function (b) {
      b.onclick = function () {
        if (catField && catField.classList.contains('is-brand-locked')) return;
        var val = b.getAttribute('data-mkcatpick');
        if (typeof MOB_STATE !== 'undefined') MOB_STATE.kasCat = val;
        renderCategoryGrid(form);
        refreshBrandAndCatLock(form);
      };
    });
  }

  function updateModeRows(form) {
    if (!form) return;
    var dir = getCurDir();
    var isDebt = dir === 'debt';
    form.querySelectorAll('[data-mktype]').forEach(function (b) {
      var act = b.getAttribute('data-mktype') === dir;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    var sc = form.querySelector('.m-fsc-shortcuts');
    var scanBtn = form.querySelector('#m-fsc-scan-btn');
    if (sc) sc.classList.toggle('is-debt', isDebt);
    if (scanBtn) scanBtn.hidden = isDebt;

    var noteWrap = form.querySelector('#m-kas-note-wrap');
    var debtWrap = form.querySelector('#m-kas-debt-name-wrap');
    var kindOpen = form.querySelector('#m-kas-kind-open');
    if (noteWrap) noteWrap.hidden = isDebt;
    if (debtWrap) debtWrap.hidden = !isDebt;
    if (kindOpen) kindOpen.hidden = !isDebt;

    renderCategoryGrid(form);
    refreshBrandAndCatLock(form);
    updateAmountAndCta(form);
  }

  function updateAmountAndCta(form) {
    if (!form) return;
    var amtEl = form.querySelector('#m-kas-amt');
    var val = parseInt(String(txAmtDigits || '').replace(/\D+/g, ''), 10) || 0;
    if (amtEl) amtEl.value = val > 0 ? val.toLocaleString('id-ID') : '';
    var disp = form.querySelector('#m-kas-amt-disp');
    var wrap = form.querySelector('label.kas-amount');
    if (disp) disp.textContent = val > 0 ? val.toLocaleString('id-ID') : '0';
    if (wrap) {
      wrap.classList.toggle('is-empty', !(val > 0));
      wrap.classList.toggle('has-val', val > 0);
    }

    var warnEl = form.querySelector('#m-kas-warning');
    var dir = getCurDir();
    var dkSel = form.querySelector('#m-kas-debt-kind');
    var dk = dkSel ? dkSel.value : ((typeof MOB_STATE !== 'undefined' && MOB_STATE.kasDebtKind) || 'utang');
    var cards = activeCards();
    var curCard = cards.find(function (c) { return String(c.id) === String(selectedCardId); }) || null;
    var bal = getCardBal(curCard);
    var needBal = isOutflow(dir, dk);
    var insuff = val > 0 && curCard && needBal && val > bal;
    if (warnEl) {
      warnEl.hidden = !insuff;
      warnEl.textContent = insuff ? ('Saldo ' + (curCard.alias || curCard.bank || 'kartu') + ' tidak cukup (' + fmtRpC(bal) + ')') : '';
    }

    var cta = form.querySelector('#m-kas-submit');
    if (cta) {
      var noteEl = form.querySelector(dir === 'debt' ? '#m-kas-debt-name' : '#m-kas-note');
      var hasName = !!(noteEl && String(noteEl.value || '').trim().length > 0);
      if (!(val > 0)) {
        cta.textContent = 'Masukkan nominal';
        cta.classList.add('is-empty');
      } else if (!hasName) {
        cta.textContent = dir === 'debt' ? 'Isi nama orang' : 'Isi nama transaksi';
        cta.classList.remove('is-empty');
      } else {
        cta.textContent = 'Simpan Transaksi';
        cta.classList.remove('is-empty');
      }
    }
  }

  function closeEntrySubOverlay(form) {
    var ov = form && form.querySelector('.entry-overlay');
    if (ov) ov.hidden = true;
  }

  function openEntrySubOverlay(form, panelName, titleTxt) {
    if (!form) return;
    var ov = form.querySelector('.entry-overlay');
    if (!ov) return;
    var ttl = ov.querySelector('h3');
    if (ttl) ttl.textContent = titleTxt || '';
    ov.querySelectorAll('[data-entry-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-entry-panel') !== panelName;
    });
    if (panelName === 'category') {
      var catPanel = ov.querySelector('[data-entry-panel="category"]');
      var dir = getCurDir();
      var all = allowedCats(dir);
      var curCat = (typeof MOB_STATE !== 'undefined' && MOB_STATE.kasCat) || '';
      if (catPanel) {
        catPanel.innerHTML = all.map(function (c) {
          var act = c === curCat;
          return '<button type="button" data-mkcatpick="' + escC(c) + '" class="' + (act ? 'active' : '') + '">' + softCat(c, 28) + '<span>' + escC(c) + '</span></button>';
        }).join('');
        catPanel.querySelectorAll('[data-mkcatpick]').forEach(function (b) {
          b.onclick = function () {
            if (typeof MOB_STATE !== 'undefined') MOB_STATE.kasCat = b.getAttribute('data-mkcatpick');
            closeEntrySubOverlay(form);
            renderCategoryGrid(form);
            refreshBrandAndCatLock(form);
          };
        });
      }
    } else if (panelName === 'card') {
      syncSourceCardUI(form);
    } else if (panelName === 'kind') {
      var kp = ov.querySelector('[data-entry-panel="kind"]');
      var dkSel = form.querySelector('#m-kas-debt-kind');
      var curDk = (dkSel && dkSel.value) || 'utang';
      if (kp) {
        kp.querySelectorAll('[data-entry-kind]').forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-entry-kind') === curDk ? 'true' : 'false');
          b.onclick = function () {
            var v = b.getAttribute('data-entry-kind');
            if (dkSel) dkSel.value = v;
            if (typeof MOB_STATE !== 'undefined') MOB_STATE.kasDebtKind = v;
            var kLbl = form.querySelector('#m-fsc-kind-val');
            if (kLbl) kLbl.textContent = b.textContent.trim();
            closeEntrySubOverlay(form);
            updateAmountAndCta(form);
          };
        });
      }
    }
    ov.hidden = false;
  }

  /* ---------------- 2. Tambah Cepat Multi-Item (#m-sheet-catat-voice) ---------------- */
  function stopVoice() {
    if (voiceCtrl) { try { voiceCtrl.stop('manual'); } catch (_) {} }
    voiceState.listening = false;
  }

  function renderVoiceSheet() {
    var bd = document.querySelector('#mobile-app-shell #m-sheet-catat-voice');
    if (!bd) return;
    var inp = bd.querySelector('#m-cv-input');
    var clr = bd.querySelector('#m-scv-clear');
    var mic = bd.querySelector('#m-scv-mic');
    var stEl = bd.querySelector('#m-scv-status');
    var prev = bd.querySelector('#m-scv-preview');
    var acts = bd.querySelector('#m-scv-acts');
    var txt = String(voiceState.text || '');

    if (inp && inp.value !== txt) inp.value = txt;
    if (clr) clr.hidden = !txt.length;
    if (mic) {
      mic.classList.toggle('is-listening', !!voiceState.listening);
      mic.setAttribute('aria-pressed', voiceState.listening ? 'true' : 'false');
    }
    if (stEl) {
      stEl.hidden = !voiceState.statusMsg;
      stEl.textContent = voiceState.statusMsg || '';
      stEl.classList.toggle('is-err', !!voiceState.statusErr);
    }

    var multi = Array.isArray(voiceState.multiItems) ? voiceState.multiItems : [];
    if (multi.length >= 2 && txt.trim()) {
      var cards = activeCards();
      if (!voiceState.batchCardId || !cards.some(function (c) { return String(c.id) === String(voiceState.batchCardId); })) {
        voiceState.batchCardId = selectedCardId || (cards[0] ? String(cards[0].id) : '');
      }
      prev.hidden = false;
      prev.innerHTML =
        '<div class="m-bfq-multi-hd">' + multi.length + ' transaksi terdeteksi</div>' +
        '<div class="m-bfq-multi-list">' +
          multi.map(function (mi, idx) {
            var nm = mi.dir === 'debt' ? (mi.debtName || '(nama orang)') : (mi.note || mi.cat || '(transaksi)');
            return '<div class="m-bfq-row" data-cv-row="' + idx + '">' +
              '<span class="m-bfq-row-ico">' + softCat(mi.cat || 'Lainnya', 24) + '</span>' +
              '<span class="m-bfq-row-txt"><strong>' + escC(nm) + '</strong><small>' + escC(mi.cat || 'Lainnya') + '</small></span>' +
              '<span class="m-bfq-row-amt pv">' + (mi.amt > 0 ? escC(fmtRpC(mi.amt)) : '?') + '</span>' +
            '</div>';
          }).join('') +
        '</div>';
      if (acts) {
        acts.hidden = false;
        acts.innerHTML = '<button type="button" class="m-bf-btn-pri" id="m-scv-save-all" style="width:100%">Simpan Semua (' + multi.length + ' Item)</button>';
        acts.querySelector('#m-scv-save-all').onclick = function () {
          var P = typeof kasLinked === 'function' ? kasLinked() : null;
          if (!P || !Array.isArray(P.tx)) return;
          var cardsNow = activeCards();
          var cid = voiceState.batchCardId || (cardsNow[0] ? String(cardsNow[0].id) : '');
          var nowTs = Date.now();
          multi.forEach(function (mi, i) {
            if (!(mi.amt > 0)) return;
            var ext = stripDomain(mi.note || mi.cat || 'Transaksi');
            var tx = {
              id: 't' + (nowTs + i).toString(36) + Math.random().toString(36).slice(2, 5),
              d: txDateIso || defaultDate(),
              t: mi.dir === '+' ? '+' : '-',
              amt: Math.round(mi.amt),
              cat: mi.cat || 'Lainnya',
              note: (ext.cleanName || mi.note || 'Transaksi').slice(0, 40),
              cardId: cid || undefined
            };
            if (ext.domain) tx.brandOnlineDomain = ext.domain;
            P.tx.push(tx);
          });
          if (typeof save === 'function') save();
          closeSubSheet('m-sheet-catat-voice');
          closeCatatOverlay();
          if (typeof renderAll === 'function') renderAll();
          if (typeof showMobToast === 'function') showMobToast(multi.length + ' transaksi disimpan');
        };
      }
      return;
    }

    var vr = voiceState.result;
    if (!vr || !txt.trim()) {
      prev.hidden = true;
      prev.innerHTML = '';
      if (acts) acts.hidden = true;
      return;
    }
    var nmS = vr.dir === 'debt' ? (vr.debtName || '(nama orang)') : (vr.note || '(nama transaksi)');
    prev.hidden = false;
    prev.innerHTML =
      '<div class="m-bfq-row" data-cv-row="0">' +
        '<span class="m-bfq-row-ico">' + softCat(vr.cat || 'Lainnya', 24) + '</span>' +
        '<span class="m-bfq-row-txt"><strong>' + escC(nmS) + '</strong><small>' + escC(vr.cat || 'Lainnya') + '</small></span>' +
        '<span class="m-bfq-row-amt pv">' + (vr.amt > 0 ? escC(fmtRpC(vr.amt)) : '?') + '</span>' +
      '</div>';
    if (acts) {
      acts.hidden = false;
      acts.innerHTML = '<button type="button" class="m-bf-btn-pri" id="m-scv-apply" style="width:100%">Gunakan Hasil</button>';
      acts.querySelector('#m-scv-apply').onclick = function () {
        applyParsedTxToForm(vr);
        closeSubSheet('m-sheet-catat-voice');
      };
    }
  }

  function parseVoiceInput(raw) {
    var trimmed = String(raw || '').trim();
    voiceState.text = raw;
    if (!trimmed) { voiceState.multiItems = []; voiceState.result = null; renderVoiceSheet(); return; }
    if (typeof window.rkParseQuickTxMulti === 'function') {
      var list = window.rkParseQuickTxMulti(trimmed) || [];
      if (list.length >= 2) {
        voiceState.multiItems = list;
        voiceState.result = null;
        renderVoiceSheet();
        return;
      }
      voiceState.multiItems = [];
      voiceState.result = list[0] || (typeof window.rkParseQuickTxSingle === 'function' ? window.rkParseQuickTxSingle(trimmed) : null);
      renderVoiceSheet();
      return;
    }
    voiceState.multiItems = [];
    voiceState.result = typeof window.rkParseQuickTxSingle === 'function' ? window.rkParseQuickTxSingle(trimmed) : null;
    renderVoiceSheet();
  }

  function applyParsedTxToForm(payload) {
    var form = document.querySelector('#mobile-app-shell #m-fs-catat #m-kas-form');
    if (!form || !payload) return;
    var nextDir = payload.dir || '-';
    var ext = nextDir === 'debt' ? { cleanName: '', domain: '' } : stripDomain(payload.note || '');
    brandState.brandMode = 'auto';
    brandState.brandOnlineDomain = ext.domain;
    if (ext.domain && typeof window.rkSaveBrandOnlineCache === 'function') window.rkSaveBrandOnlineCache(ext.cleanName, ext.domain);
    if (typeof MOB_STATE !== 'undefined') {
      MOB_STATE.kasType = nextDir;
      if (nextDir === 'debt') MOB_STATE.kasDebtKind = payload.debtKind || 'utang';
      else if (payload.cat) MOB_STATE.kasCat = payload.cat;
    }
    if (payload.amt > 0) txAmtDigits = String(Math.round(payload.amt));
    if (nextDir === 'debt') {
      var dn = form.querySelector('#m-kas-debt-name');
      if (dn) dn.value = String(payload.debtName || '').slice(0, 40);
    } else {
      var nt = form.querySelector('#m-kas-note');
      if (nt) {
        nt.value = ext.cleanName.slice(0, 40);
        var cnt = form.querySelector('#m-fsc-note-cnt');
        if (cnt) cnt.textContent = nt.value.length + '/40';
      }
    }
    if (payload.date) {
      txDateIso = payload.date;
      var dVal = form.querySelector('#m-fsc-date-val');
      if (dVal) dVal.textContent = fmtDateLabel(txDateIso);
    }
    updateModeRows(form);
  }

  function openVoiceSheet() {
    var ms = getMobShell();
    if (!ms) return;
    var bd = ms.querySelector('#m-sheet-catat-voice');
    if (!bd) {
      bd = document.createElement('div');
      bd.className = 'modal-backdrop';
      bd.id = 'm-sheet-catat-voice';
      bd.setAttribute('role', 'dialog');
      bd.setAttribute('aria-modal', 'true');
      bd.setAttribute('aria-labelledby', 'm-scv-title');
      bd.innerHTML =
        '<div class="modal-sheet m-bf-sh-card">' +
          '<div class="m-bf-sh-handle" aria-hidden="true"></div>' +
          '<div class="m-bf-sh-hd">' +
            '<h3 class="m-bf-sh-title" id="m-scv-title">Tambah Cepat</h3>' +
            '<button type="button" class="m-bf-sh-close" id="m-cv-close" data-cv-close="1" aria-label="Tutup">' + C_CLOSE_SVG + '</button>' +
          '</div>' +
          '<div class="m-bf-sh-body">' +
            '<div class="m-bf-qp-inp-wrap" id="m-scv-inp-wrap">' +
              '<input id="m-cv-input" type="text" autocomplete="off" placeholder="mis. Kopi 50k, susu 100k">' +
              '<button type="button" class="m-bf-qp-clear" id="m-scv-clear" aria-label="Kosongkan" hidden>✕</button>' +
              '<button type="button" class="m-bf-qp-mic-btn" id="m-scv-mic" aria-label="Input suara Bahasa Indonesia" aria-pressed="false">' + C_MIC_SVG + '</button>' +
            '</div>' +
            '<div id="m-scv-status" class="m-bf-qp-vstatus" role="status" aria-live="polite" hidden></div>' +
            '<p class="m-bf-qp-microhint">Ketik atau ucapkan satu atau banyak transaksi dipisah koma.</p>' +
            '<div class="m-bf-qp-preview" id="m-scv-preview" hidden></div>' +
          '</div>' +
          '<div class="m-bf-qp-acts" id="m-scv-acts" hidden></div>' +
        '</div>';
      ms.appendChild(bd);
      bd.addEventListener('click', function (ev) { if (ev.target === bd) closeSubSheet('m-sheet-catat-voice'); });
      bd.querySelector('#m-cv-close').onclick = function () { closeSubSheet('m-sheet-catat-voice'); };
      var inp = bd.querySelector('#m-cv-input');
      inp.addEventListener('input', function () { parseVoiceInput(inp.value); });
      bd.querySelector('#m-scv-clear').onclick = function () { parseVoiceInput(''); inp.focus(); };
      if (typeof window.rkCreateApkVoiceController === 'function') {
        voiceCtrl = window.rkCreateApkVoiceController({
          silenceMs: 10000,
          isSheetOpen: function () { return !!document.querySelector('#mobile-app-shell #m-sheet-catat-voice.open'); },
          onStateChange: function (st) {
            voiceState.listening = st === 'listening';
            voiceState.statusMsg = st === 'listening' ? 'Mendengarkan... berhenti otomatis setelah 10 detik diam.' : '';
            voiceState.statusErr = false;
            renderVoiceSheet();
          },
          onTranscript: function (t) { parseVoiceInput(t); },
          onError: function (_c, msg, fatal) {
            if (fatal) { voiceState.statusMsg = msg; voiceState.statusErr = true; renderVoiceSheet(); }
          },
          onComplete: function (finalTxt) { if (finalTxt) parseVoiceInput(finalTxt); }
        });
      }
      bd.querySelector('#m-scv-mic').onclick = function () {
        if (!voiceCtrl) return;
        if (voiceCtrl.isListening()) voiceCtrl.stop('manual');
        else voiceCtrl.start();
      };
    }
    voiceState.text = '';
    voiceState.multiItems = [];
    voiceState.result = null;
    voiceState.statusMsg = '';
    voiceState.statusErr = false;
    renderVoiceSheet();
    bd.classList.add('open');
  }

  /* ---------------- 3. Local 1–2 Pass Tesseract.js OCR + Scan Struk (0 Cloud AI) ---------------- */
  var tesseractLoadPromise = null;
  var cachedOcrWorker = null;
  var cachedOcrWorkerPromise = null;
  var activeOcrLogger = null;

  function loadOcrScriptWithTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var done = false;
      var tmr = setTimeout(function () {
        if (done) return;
        done = true;
        try { s.remove(); } catch (_) {}
        reject(new Error('TIMEOUT'));
      }, ms || 12000);
      s.src = url;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = function () { if (done) return; done = true; clearTimeout(tmr); resolve(); };
      s.onerror = function () { if (done) return; done = true; clearTimeout(tmr); try { s.remove(); } catch (_) {} reject(new Error('SCRIPT_ERR')); };
      document.head.appendChild(s);
    });
  }

  function ensureTesseractLoaded() {
    if (window.Tesseract && typeof window.Tesseract.createWorker === 'function') {
      return Promise.resolve(window.Tesseract);
    }
    if (tesseractLoadPromise) return tesseractLoadPromise;
    var cdns = [
      'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
      'https://unpkg.com/tesseract.js@5/dist/tesseract.min.js'
    ];
    tesseractLoadPromise = loadOcrScriptWithTimeout(cdns[0], 12000)
      .catch(function () { return loadOcrScriptWithTimeout(cdns[1], 12000); })
      .then(function () {
        if (window.Tesseract && typeof window.Tesseract.createWorker === 'function') return window.Tesseract;
        throw new Error('OCR_UNAVAILABLE');
      })
      .catch(function (err) { tesseractLoadPromise = null; throw err; });
    return tesseractLoadPromise;
  }

  function terminateCachedOcrWorker() {
    activeOcrLogger = null;
    var w = cachedOcrWorker;
    cachedOcrWorker = null;
    cachedOcrWorkerPromise = null;
    if (w && typeof w.terminate === 'function') {
      try { w.terminate(); } catch (_) {}
    }
  }
  window.rkTerminateOcrWorker = terminateCachedOcrWorker;

  function getOrCreateCachedOcrWorker(loggerFn) {
    activeOcrLogger = typeof loggerFn === 'function' ? loggerFn : null;
    if (cachedOcrWorker) return Promise.resolve(cachedOcrWorker);
    if (cachedOcrWorkerPromise) return cachedOcrWorkerPromise;
    cachedOcrWorkerPromise = ensureTesseractLoaded().then(function (T) {
      return T.createWorker('eng', 1, {
        logger: function (m) { if (typeof activeOcrLogger === 'function') activeOcrLogger(m); }
      }).then(function (worker) {
        var prep = typeof worker.setParameters === 'function'
          ? worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }).catch(function () {})
          : Promise.resolve();
        return prep.then(function () { cachedOcrWorker = worker; return worker; });
      });
    }).catch(function (err) {
      cachedOcrWorker = null;
      cachedOcrWorkerPromise = null;
      throw err;
    });
    return cachedOcrWorkerPromise;
  }

  function decodeReceiptBaseCanvas(fileOrSrc) {
    var maxEdge = 1200;
    var pad = 16;
    var maxInner = maxEdge - pad * 2;
    function paint(srcObj, natW, natH, cleanup) {
      try {
        var sw = Math.max(1, natW || 800);
        var sh = Math.max(1, natH || 1000);
        var sc = Math.min(1, maxInner / Math.max(sw, sh));
        var inW = Math.max(1, Math.round(sw * sc));
        var inH = Math.max(1, Math.round(sh * sc));
        var w = inW + pad * 2;
        var h = inH + pad * 2;
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(srcObj, pad, pad, inW, inH);
        var thumbUrl = '';
        try {
          var ts = Math.min(1, 540 / Math.max(w, h));
          if (ts < 0.99) {
            var tc = document.createElement('canvas');
            tc.width = Math.max(1, Math.round(w * ts));
            tc.height = Math.max(1, Math.round(h * ts));
            var tctx = tc.getContext('2d');
            tctx.fillStyle = '#FFFFFF';
            tctx.fillRect(0, 0, tc.width, tc.height);
            tctx.drawImage(canvas, 0, 0, tc.width, tc.height);
            thumbUrl = tc.toDataURL('image/jpeg', 0.72);
          } else {
            thumbUrl = canvas.toDataURL('image/jpeg', 0.72);
          }
        } catch (_) {}
        if (typeof cleanup === 'function') cleanup();
        return { canvas: canvas, w: w, h: h, pad: pad, inW: inW, inH: inH, thumbUrl: thumbUrl };
      } catch (e) {
        if (typeof cleanup === 'function') cleanup();
        throw e;
      }
    }
    function viaImg() {
      return new Promise(function (resolve, reject) {
        var url = '';
        var usedObj = false;
        var img = new Image();
        function done() {
          if (usedObj && url && typeof URL !== 'undefined' && URL.revokeObjectURL) {
            try { URL.revokeObjectURL(url); } catch (_) {}
            url = '';
          }
        }
        img.onload = function () {
          try { resolve(paint(img, img.naturalWidth || img.width || 800, img.naturalHeight || img.height || 1000, done)); }
          catch (e) { reject(e); }
        };
        img.onerror = function () { done(); reject(new Error('IMG_DECODE_ERR')); };
        if (typeof fileOrSrc === 'string') { img.src = fileOrSrc; }
        else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') { usedObj = true; url = URL.createObjectURL(fileOrSrc); img.src = url; }
        else {
          var fr = new FileReader();
          fr.onload = function () { img.src = fr.result; };
          fr.onerror = function () { reject(new Error('FILE_READ_ERR')); };
          fr.readAsDataURL(fileOrSrc);
        }
      });
    }
    if (typeof fileOrSrc !== 'string' && typeof createImageBitmap === 'function') {
      return createImageBitmap(fileOrSrc, { imageOrientation: 'from-image' })
        .then(function (bmp) { return paint(bmp, bmp.width, bmp.height, function () { try { bmp.close(); } catch (_) {} }); })
        .catch(viaImg);
    }
    return viaImg();
  }

  function buildPass1NaturalGrayDataUrl(base) {
    var w = base.w, h = base.h, pad = base.pad;
    var data = base.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    var lum = new Uint8Array(w * h);
    var hist = new Uint32Array(256);
    var innerPx = 0, inY2 = h - pad, inX2 = w - pad;
    for (var y = 0; y < h; y++) {
      var rOff = y * w, inY = y >= pad && y < inY2;
      for (var x = 0; x < w; x++) {
        var q = rOff + x, p = q << 2;
        var g = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
        lum[q] = g;
        if (inY && x >= pad && x < inX2) { hist[g]++; innerPx++; }
      }
    }
    var eff = Math.max(1, innerPx), loCut = Math.floor(eff * 0.02), hiCut = Math.floor(eff * 0.96);
    var lo = 0, hi = 255, acc = 0;
    for (var v = 0; v < 256; v++) { acc += hist[v]; if (acc <= loCut) lo = v; if (acc <= hiCut) hi = v; }
    var span = Math.max(24, hi - lo);
    var outC = document.createElement('canvas');
    outC.width = w; outC.height = h;
    var outCtx = outC.getContext('2d', { willReadFrequently: true });
    var outImg = outCtx.createImageData(w, h);
    var outD = outImg.data;
    for (var py = 0; py < h; py++) {
      var ym = (py > 0 ? py - 1 : 0) * w, y0 = py * w, yp = (py + 1 < h ? py + 1 : h - 1) * w;
      var inPadY = py < pad || py >= inY2;
      for (var px = 0; px < w; px++) {
        var qq = y0 + px, pp = qq << 2;
        if (inPadY || px < pad || px >= inX2) { outD[pp] = outD[pp + 1] = outD[pp + 2] = 255; outD[pp + 3] = 255; continue; }
        var xm = px > 0 ? px - 1 : 0, xp = px + 1 < w ? px + 1 : w - 1;
        var b3 = (lum[ym + xm] + (lum[ym + px] << 1) + lum[ym + xp] + (lum[y0 + xm] << 1) + (lum[qq] << 2) + (lum[y0 + xp] << 1) + lum[yp + xm] + (lum[yp + px] << 1) + lum[yp + xp]) >> 4;
        var shp = lum[qq] + (lum[qq] - b3) * 0.30;
        var st = Math.max(0, Math.min(255, Math.round(((shp - lo) * 255) / span)));
        outD[pp] = outD[pp + 1] = outD[pp + 2] = st; outD[pp + 3] = 255;
      }
    }
    outCtx.putImageData(outImg, 0, 0);
    return { name: 'naturalGrayFast', dataUrl: outC.toDataURL('image/jpeg', 0.92) };
  }

  function buildPass2BottomCropDataUrl(base) {
    var bw = base.w, bh = base.h;
    var sy = bh >= 320 ? Math.floor(bh * 0.42) : 0;
    var sh = Math.max(1, bh - sy);
    var pad = 16, maxIn = 1200 - pad * 2;
    var sc = Math.min(1, maxIn / Math.max(bw, sh));
    var inW = Math.max(1, Math.round(bw * sc)), inH = Math.max(1, Math.round(sh * sc));
    var cw = inW + pad * 2, ch = inH + pad * 2;
    var c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    var cx = c.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, cw, ch);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.drawImage(base.canvas, 0, sy, bw, sh, pad, pad, inW, inH);
    var imgData = cx.getImageData(0, 0, cw, ch), data = imgData.data;
    var lum = new Uint8Array(cw * ch);
    for (var q = 0, p = 0; q < cw * ch; q++, p += 4) lum[q] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
    var satW = cw + 1, integ = new Float64Array(satW * (ch + 1));
    for (var iy = 1; iy <= ch; iy++) {
      var rSum = 0, sRow = (iy - 1) * cw, cRow = iy * satW, pRow = (iy - 1) * satW;
      for (var ix = 1; ix <= cw; ix++) { rSum += lum[sRow + ix - 1]; integ[cRow + ix] = integ[pRow + ix] + rSum; }
    }
    var rad = Math.max(18, Math.round(Math.min(cw, ch) * 0.04));
    var inY2 = ch - pad, inX2 = cw - pad;
    for (var py = 0; py < ch; py++) {
      var y1 = Math.max(0, py - rad), y2 = Math.min(ch - 1, py + rad);
      var r1 = y1 * satW, r2 = (y2 + 1) * satW, outY = py * cw, inPadY = py < pad || py >= inY2;
      for (var px = 0; px < cw; px++) {
        var qPx = outY + px, pOff = qPx << 2;
        if (inPadY || px < pad || px >= inX2) { data[pOff] = data[pOff + 1] = data[pOff + 2] = 255; data[pOff + 3] = 255; continue; }
        var x1 = Math.max(0, px - rad), x2 = Math.min(cw - 1, px + rad);
        var area = (x2 - x1 + 1) * (y2 - y1 + 1);
        var lm = (integ[r2 + x2 + 1] - integ[r1 + x2 + 1] - integ[r2 + x1] + integ[r1 + x1]) / area;
        var rl = lum[qPx], v;
        if (lm < 108 && rl > 135 && (rl - lm) > 52) v = Math.max(0, Math.round(255 - (rl - lm) * 2.15));
        else { var ratio = rl / Math.max(40, lm); v = ratio <= 0.70 ? 0 : (ratio >= 0.98 ? 255 : Math.round(((ratio - 0.70) / 0.28) * 255)); }
        data[pOff] = data[pOff + 1] = data[pOff + 2] = v; data[pOff + 3] = 255;
      }
    }
    cx.putImageData(imgData, 0, 0);
    return { name: 'bottomCropSoftSat', dataUrl: c.toDataURL('image/jpeg', 0.92) };
  }

  function scoreOcrCandidate(text, dateOpt) {
    var parsed = typeof window.rkParseIndoReceiptText === 'function'
      ? window.rkParseIndoReceiptText(text || '', dateOpt ? { today: dateOpt } : undefined)
      : { amt: 0, merchant: 'Struk Belanja', cat: 'Belanja', dir: '-', date: dateOpt || defaultDate() };
    var score = 0;
    if (parsed.amt > 0) score += parsed.isEstimate ? 45 : 100;
    if (parsed.arithVerified) score += 35;
    if (parsed.brandMatched) score += 40;
    score += Math.min(20, String(text || '').split('\n').filter(function (l) { return /[a-zA-Z]{3,}/.test(l); }).length);
    return { text: String(text || ''), parsed: parsed, score: score };
  }

  window.rkRunLocalReceiptOcr = function rkRunLocalReceiptOcr(fileOrSrc, opts) {
    opts = opts || {};
    var timeoutMs = Math.max(50, Number(opts.timeoutMs) || window.RK_APK_SCAN_CFG.timeoutMs || 15000);
    var onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
    var isCancelled = typeof opts.isCancelled === 'function' ? opts.isCancelled : function () { return false; };
    var finished = false;
    var maxPct = 6;
    var curRange = [6, 24];
    var timer = 0;

    function emit(rawPct, msg) {
      if (finished || isCancelled()) return;
      maxPct = Math.max(maxPct, Math.min(100, Math.round(rawPct || maxPct)));
      if (onProgress) onProgress({ pct: maxPct, message: msg || ('Memproses struk (' + maxPct + '%)...') });
    }
    function workerLogger(m) {
      if (!m || finished || isCancelled()) return;
      if (m.status === 'loading language traineddata' || m.status === 'initializing api' || m.status === 'loading tesseract core') {
        emit(10 + (typeof m.progress === 'number' ? m.progress * 14 : 6), 'Memuat mesin OCR...');
      } else if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        emit(curRange[0] + m.progress * (curRange[1] - curRange[0]), 'Membaca teks struk...');
      }
    }

    return new Promise(function (resolve, reject) {
      function ok(val) { if (finished) return; finished = true; clearTimeout(timer); activeOcrLogger = null; resolve(val); }
      function fail(err) { if (finished) return; finished = true; clearTimeout(timer); activeOcrLogger = null; reject(err); }
      timer = setTimeout(function () {
        if (typeof window.rkTerminateOcrWorker === 'function') window.rkTerminateOcrWorker();
        else terminateCachedOcrWorker();
        fail(new Error('OCR_TIMEOUT'));
      }, timeoutMs);
      emit(8, 'Mempersiapkan gambar struk...');
      decodeReceiptBaseCanvas(fileOrSrc)
        .then(function (base) {
          if (finished || isCancelled()) return null;
          var pass1 = buildPass1NaturalGrayDataUrl(base);
          emit(16, 'Memuat mesin OCR...');
          return getOrCreateCachedOcrWorker(workerLogger).then(function (worker) { return { base: base, pass1: pass1, worker: worker }; });
        })
        .then(function (ctx) {
          if (!ctx || finished || isCancelled()) return null;
          curRange = [24, 72];
          emit(24, 'Membaca teks struk...');
          return ctx.worker.recognize(ctx.pass1.dataUrl).then(function (res1) {
            if (finished || isCancelled()) return null;
            var txt1 = res1 && res1.data && res1.data.text ? String(res1.data.text) : '';
            var cand1 = scoreOcrCandidate(txt1, opts.today);
            cand1.passesRun = 1;
            cand1.thumbUrl = ctx.base.thumbUrl || '';
            if (cand1.parsed && cand1.parsed.amt > 0) { emit(100, 'Struk terbaca (100%)'); return cand1; }
            curRange = [72, 96];
            emit(72, 'Memfokuskan area total struk...');
            var pass2 = buildPass2BottomCropDataUrl(ctx.base);
            return ctx.worker.recognize(pass2.dataUrl).then(function (res2) {
              if (finished || isCancelled()) return null;
              var txt2 = res2 && res2.data && res2.data.text ? String(res2.data.text) : '';
              var cand2 = scoreOcrCandidate(txt2, opts.today);
              var candMix = scoreOcrCandidate((txt1 ? txt1 + '\n' : '') + txt2, opts.today);
              var best = cand1;
              if (cand2.score > best.score) best = cand2;
              if (candMix.score > best.score) best = candMix;
              best.passesRun = 2;
              best.thumbUrl = ctx.base.thumbUrl || '';
              emit(100, 'Struk terbaca (100%)');
              return best;
            });
          });
        })
        .then(function (res) {
          if (finished) return;
          if (!res && isCancelled()) { fail(new Error('OCR_CANCELLED')); return; }
          ok(res);
        })
        .catch(fail);
    });
  };

  function stopScanTimer() { if (scanTimer) { clearTimeout(scanTimer); scanTimer = 0; } }
  function revokeScanUrl() {
    if (scanState.objUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try { URL.revokeObjectURL(scanState.objUrl); } catch (_) {}
    }
    scanState.objUrl = '';
  }

  function renderScanSheet() {
    var bd = document.querySelector('#mobile-app-shell #m-sheet-catat-scan');
    if (!bd) return;
    var body = bd.querySelector('#m-scs-body');
    if (!body) return;

    function startScan(file) {
      if (!file) return;
      stopScanTimer();
      revokeScanUrl();
      var reqId = ++scanState.reqId;
      scanState.phase = 'scanning';
      scanState.fileName = file.name || 'Struk';
      scanState.thumbUrl = '';
      scanState.statusMsg = 'Mempersiapkan gambar struk (6%)...';
      scanState.errMsg = '';
      scanState.result = null;
      renderScanSheet();

      scanTimer = setTimeout(function () {
        if (scanState.reqId !== reqId) return;
        scanState.reqId++;
        terminateCachedOcrWorker();
        scanState.phase = 'result';
        scanState.errMsg = 'Pemindaian melebihi batas 15 detik. Ketik nominal manual atau tempel teks struk.';
        scanState.result = { amt: 0, merchant: 'Struk Belanja', cat: 'Belanja', dir: '-', date: txDateIso || defaultDate() };
        renderScanSheet();
      }, window.RK_APK_SCAN_CFG.timeoutMs);

      window.rkRunLocalReceiptOcr(file, {
        timeoutMs: window.RK_APK_SCAN_CFG.timeoutMs,
        today: txDateIso || defaultDate(),
        isCancelled: function () { return scanState.reqId !== reqId; },
        onProgress: function (p) {
          if (scanState.reqId !== reqId || !p) return;
          scanState.statusMsg = p.message + ' (' + p.pct + '%)';
          var stEl = bd.querySelector('#m-scs-status-txt');
          if (stEl) stEl.textContent = scanState.statusMsg;
        }
      }).then(function (best) {
        if (scanState.reqId !== reqId || !best) return;
        stopScanTimer();
        scanState.rawText = String(best.text || '');
        scanState.thumbUrl = best.thumbUrl || '';
        scanState.phase = 'result';
        scanState.result = best.parsed || (typeof window.rkParseIndoReceiptText === 'function'
          ? window.rkParseIndoReceiptText(scanState.rawText, { today: txDateIso || defaultDate() })
          : { amt: 0, merchant: 'Struk Belanja', cat: 'Belanja', dir: '-', date: txDateIso || defaultDate() });
        if (!(scanState.result.amt > 0)) {
          scanState.errMsg = 'Nominal belum terbaca otomatis. Periksa teks atau ketik manual.';
        }
        renderScanSheet();
      }).catch(function (err) {
        if (scanState.reqId !== reqId || (err && err.message === 'OCR_CANCELLED')) return;
        stopScanTimer();
        scanState.phase = 'result';
        scanState.rawText = '';
        var isTimeout = err && err.message === 'OCR_TIMEOUT';
        scanState.errMsg = isTimeout
          ? 'Pemindaian melebihi batas 15 detik. Ketik nominal manual.'
          : 'Mesin OCR gagal dimuat (butuh akses internet). Anda dapat mengetik nominal atau menempel teks struk di bawah.';
        scanState.result = { amt: 0, merchant: 'Struk Belanja', cat: 'Belanja', dir: '-', date: txDateIso || defaultDate() };
        renderScanSheet();
      });
    }

    if (scanState.phase === 'scanning') {
      body.innerHTML =
        '<div class="m-fsc-scanning-box">' +
          '<div class="m-fsc-scan-pulse" aria-hidden="true">' + C_SCAN_SVG + '</div>' +
          '<div class="m-fsc-scan-status" id="m-scs-status-txt">' + escC(scanState.statusMsg || 'Memproses gambar struk...') + '</div>' +
          '<div style="font-size:12px;color:var(--text-secondary)">' + escC(scanState.fileName) + '</div>' +
          '<button type="button" class="m-scs-cancel-btn" id="m-scs-cancel-scan">Batalkan</button>' +
        '</div>';
      body.querySelector('#m-scs-cancel-scan').onclick = function () {
        scanState.reqId++;
        stopScanTimer();
        terminateCachedOcrWorker();
        scanState.phase = 'pick';
        renderScanSheet();
      };
      return;
    }

    if (scanState.phase === 'result' && scanState.result) {
      var sr = scanState.result;
      var thumbHtml = scanState.thumbUrl
        ? '<img class="m-scs-thumb-img" src="' + escC(scanState.thumbUrl) + '" alt="Pratinjau struk" style="max-height:140px;width:auto;margin:0 auto;border-radius:10px;display:block">'
        : '';
      body.innerHTML =
        '<div class="m-fsc-review-card">' +
          '<div class="m-fsc-review-amt">' + escC(sr.amt > 0 ? fmtRpC(sr.amt) : 'Rp 0') + '</div>' +
          (scanState.errMsg ? '<div style="font-size:12px;color:var(--crimson);font-weight:600">' + escC(scanState.errMsg) + '</div>' : '') +
          thumbHtml +
          '<div class="field"><label class="field-label" for="m-scs-raw-ta">Teks Struk (koreksi bila perlu)</label>' +
          '<textarea id="m-scs-raw-ta" class="m-fsc-scan-raw-ta" rows="3">' + escC(scanState.rawText || '') + '</textarea></div>' +
          '<button type="button" class="m-bf-btn-sec" id="m-scs-reparse" style="width:100%">Baca Ulang Teks</button>' +
        '</div>' +
        '<div class="m-fsc-sub-acts">' +
          '<button type="button" class="m-bf-btn-sec" id="m-scs-retry">Scan Ulang</button>' +
          '<button type="button" class="m-bf-btn-pri" id="m-scs-apply">Gunakan Hasil</button>' +
        '</div>';
      body.querySelector('#m-scs-reparse').onclick = function () {
        var ta = body.querySelector('#m-scs-raw-ta');
        scanState.rawText = ta ? ta.value : '';
        if (typeof window.rkParseIndoReceiptText === 'function') {
          scanState.result = window.rkParseIndoReceiptText(scanState.rawText, { today: txDateIso || defaultDate() });
        }
        renderScanSheet();
      };
      body.querySelector('#m-scs-retry').onclick = function () { scanState.phase = 'pick'; renderScanSheet(); };
      body.querySelector('#m-scs-apply').onclick = function () {
        applyParsedTxToForm({
          dir: sr.dir || '-',
          amt: sr.amt || 0,
          cat: sr.cat || 'Belanja',
          note: sr.merchant || 'Struk Belanja',
          date: sr.date || defaultDate()
        });
        closeSubSheet('m-sheet-catat-scan');
      };
      return;
    }

    body.innerHTML =
      '<input id="m-scs-file-cam" type="file" accept="image/*" capture="environment" hidden>' +
      '<input id="m-scs-file-gal" type="file" accept="image/*" hidden>' +
      '<div class="m-fsc-scan-pick-grid" id="m-scs-pick-grid">' +
        '<button type="button" class="m-fsc-scan-cam is-split" id="m-scs-camera-btn">' +
          '<span class="m-fsc-cam-ico" aria-hidden="true">' + C_CAM_SVG + '</span>' +
          '<span class="m-fsc-cam-title">Ambil Foto</span>' +
          '<span class="m-fsc-cam-sub">Buka kamera</span>' +
        '</button>' +
        '<button type="button" class="m-fsc-scan-cam is-split" id="m-scs-gallery-btn">' +
          '<span class="m-fsc-cam-ico" aria-hidden="true">' + C_GAL_SVG + '</span>' +
          '<span class="m-fsc-cam-title">Pilih Galeri</span>' +
          '<span class="m-fsc-cam-sub">JPG / PNG</span>' +
        '</button>' +
      '</div>';

    var camInp = body.querySelector('#m-scs-file-cam');
    var galInp = body.querySelector('#m-scs-file-gal');
    body.querySelector('#m-scs-camera-btn').onclick = function () { camInp.click(); };
    body.querySelector('#m-scs-gallery-btn').onclick = function () { galInp.click(); };
    camInp.onchange = function () { var f = camInp.files && camInp.files[0]; camInp.value = ''; if (f) startScan(f); };
    galInp.onchange = function () { var f = galInp.files && galInp.files[0]; galInp.value = ''; if (f) startScan(f); };
  }

  function openScanSheet() {
    var ms = getMobShell();
    if (!ms) return;
    var bd = ms.querySelector('#m-sheet-catat-scan');
    if (!bd) {
      bd = document.createElement('div');
      bd.className = 'modal-backdrop';
      bd.id = 'm-sheet-catat-scan';
      bd.setAttribute('role', 'dialog');
      bd.setAttribute('aria-modal', 'true');
      bd.setAttribute('aria-labelledby', 'm-scs-title');
      bd.innerHTML =
        '<div class="modal-sheet">' +
          '<div class="ms-handle"></div>' +
          '<div class="ms-head"><div class="ms-title" id="m-scs-title">Scan Struk</div>' +
          '<button type="button" class="m-fsb-ico-sm" id="m-scs-close" aria-label="Tutup">' + C_CLOSE_SVG + '</button></div>' +
          '<div class="ms-body" id="m-scs-body"></div>' +
        '</div>';
      ms.appendChild(bd);
      bd.addEventListener('click', function (ev) { if (ev.target === bd) closeSubSheet('m-sheet-catat-scan'); });
      bd.querySelector('#m-scs-close').onclick = function () { closeSubSheet('m-sheet-catat-scan'); };
    }
    stopScanTimer();
    revokeScanUrl();
    scanState.phase = 'pick';
    scanState.errMsg = '';
    scanState.rawText = '';
    scanState.result = null;
    renderScanSheet();
    bd.classList.add('open');
  }

  function closeSubSheet(id) {
    if (id === 'm-sheet-catat-scan') { scanState.reqId++; stopScanTimer(); revokeScanUrl(); }
    if (id === 'm-sheet-catat-voice') stopVoice();
    var bd = document.querySelector('#mobile-app-shell #' + id);
    if (!bd) return false;
    var was = bd.classList.contains('open');
    bd.classList.remove('open');
    return was;
  }

  /* ---------------- 4. Build Full-Screen #m-fs-catat Lazily ---------------- */
  function buildCatatFormDom(form) {
    if (!form || form.dataset.rkFase5Built === '1') return;
    form.dataset.rkFase5Built = '1';

    var origAmt = form.querySelector('#m-kas-amt');
    var origNote = form.querySelector('#m-kas-note');
    var origDebtName = form.querySelector('#m-kas-debt-name');
    var origDebtKind = form.querySelector('#m-kas-debt-kind');
    var origDate = form.querySelector('#m-kas-date');

    var legacyBox = document.createElement('div');
    legacyBox.hidden = true;
    legacyBox.setAttribute('aria-hidden', 'true');
    if (origDate) legacyBox.appendChild(origDate);
    if (origDebtKind) legacyBox.appendChild(origDebtKind);

    form.innerHTML = '';
    form.appendChild(legacyBox);

    var scroll = document.createElement('div');
    scroll.className = 'm-fsc-scroll';
    scroll.innerHTML =
      '<div class="kas-modes" role="group" aria-label="Jenis transaksi">' +
        '<button type="button" data-mktype="-" class="active" aria-pressed="true">Keluar</button>' +
        '<button type="button" data-mktype="+" aria-pressed="false">Masuk</button>' +
        '<button type="button" data-mktype="debt" aria-pressed="false">Utang/Piutang</button>' +
      '</div>' +
      '<div class="m-fsc-hero">' +
        '<label class="kas-amount is-empty" for="m-kas-amt">' +
          '<span class="m-fsc-rp">Rp</span>' +
          '<span class="m-fsc-amt-disp" id="m-kas-amt-disp">0</span>' +
        '</label>' +
        '<div id="m-kas-limit" hidden>Batas nominal tercapai</div>' +
      '</div>' +
      '<div class="m-fsc-lower">' +
        '<div class="m-fsc-shortcuts">' +
          '<button type="button" class="m-fsc-sc-btn" id="m-fsc-scan-btn">' + C_SCAN_SVG + '<span>Scan Struk</span></button>' +
          '<button type="button" class="m-fsc-sc-btn" id="m-fsc-voice-btn">' + C_BOLT_SVG + '<span>Tambah Cepat</span></button>' +
        '</div>' +
        '<div id="m-kas-cat-field">' +
          '<div class="kas-category-head"><h2>KATEGORI</h2><button type="button" id="m-fsc-cat-all">Semua ' + C_CHEV_SVG + '</button></div>' +
          '<div id="m-kas-cat-pills"></div>' +
        '</div>' +
        '<div class="m-fsc-detail-card">' +
          '<div id="m-kas-warning" hidden role="alert"></div>' +
          '<button type="button" class="m-fsc-drow" id="m-kas-card-open">' +
            '<span class="m-fsc-row-lbl">Sumber Dana</span>' +
            '<span class="entry-value" id="m-fsc-card-val"></span>' +
          '</button>' +
          '<button type="button" class="m-fsc-drow" id="m-kas-kind-open" hidden>' +
            '<span class="m-fsc-row-lbl">Jenis</span>' +
            '<span class="m-fsc-row-val"><span id="m-fsc-kind-val">Utang</span><span class="m-fsc-chev">' + C_CHEV_SVG + '</span></span>' +
          '</button>' +
          '<button type="button" class="m-fsc-drow" id="m-fsc-date-btn">' +
            '<span class="m-fsc-row-lbl">Tanggal</span>' +
            '<span class="m-fsc-row-val"><span id="m-fsc-date-val">—</span><span class="m-fsc-chev">' + C_CHEV_SVG + '</span></span>' +
          '</button>' +
          '<label id="m-kas-note-wrap" for="m-kas-note">' +
            '<span class="m-fsc-row-lbl">Nama Transaksi <span class="rk-char-cnt" id="m-fsc-note-cnt">0/40</span></span>' +
            '<span class="m-fsc-note-right"></span>' +
          '</label>' +
          '<div class="rk-brand-strip is-apk-row" id="m-kas-brand-strip" hidden></div>' +
          '<label id="m-kas-debt-name-wrap" for="m-kas-debt-name" hidden>' +
            '<span class="m-fsc-row-lbl">Nama Orang <span class="rk-char-cnt" id="m-fsc-debt-cnt">0/40</span></span>' +
            '<span class="m-fsc-note-right"></span>' +
          '</label>' +
        '</div>' +
      '</div>';
    form.appendChild(scroll);

    var amtLbl = scroll.querySelector('label.kas-amount');
    if (origAmt) {
      origAmt.type = 'text';
      origAmt.setAttribute('inputmode', 'none');
      origAmt.readOnly = true;
      amtLbl.appendChild(origAmt);
    }
    var noteRight = scroll.querySelector('#m-kas-note-wrap .m-fsc-note-right');
    if (origNote) {
      origNote.setAttribute('maxlength', '40');
      origNote.setAttribute('placeholder', 'mis. Kopi Kenangan');
      noteRight.appendChild(origNote);
    }
    var debtRight = scroll.querySelector('#m-kas-debt-name-wrap .m-fsc-note-right');
    if (origDebtName) {
      origDebtName.setAttribute('maxlength', '40');
      origDebtName.setAttribute('placeholder', 'mis. Budi');
      debtRight.appendChild(origDebtName);
    }

    var dock = document.createElement('div');
    dock.className = 'm-fsc-dock';
    dock.innerHTML =
      '<div class="m-fsc-kp-wrap">' +
        '<button type="button" id="m-fsc-kp-restore" hidden>' + C_KP_SVG + '<span>Mode ketik aktif · Tampilkan keypad angka</span></button>' +
        '<div id="m-fsc-inline-kp"></div>' +
      '</div>' +
      '<div class="m-fsc-foot">' +
        '<button type="button" id="m-kas-submit" class="m-fsc-cta is-empty">Masukkan nominal</button>' +
      '</div>';
    form.appendChild(dock);

    var overlay = document.createElement('div');
    overlay.className = 'entry-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="entry-sheet">' +
        '<header><h3></h3><button type="button" data-entry-close="1" aria-label="Tutup">✕</button></header>' +
        '<div class="entry-content">' +
          '<div data-entry-panel="card" hidden><div id="m-kas-source-card"></div></div>' +
          '<div data-entry-panel="category" hidden></div>' +
          '<div data-entry-panel="kind" hidden>' +
            '<button type="button" data-entry-kind="utang">Utang (Pinjam uang)</button>' +
            '<button type="button" data-entry-kind="bayar-utang">Bayar Utang</button>' +
            '<button type="button" data-entry-kind="piutang">Piutang (Pinjamkan uang)</button>' +
            '<button type="button" data-entry-kind="bayar-piutang">Terima Bayar Piutang</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    form.appendChild(overlay);
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay || ev.target.closest('[data-entry-close]')) closeEntrySubOverlay(form);
    });

    if (typeof window.rkMountApkInlineKeypad === 'function') {
      kpCtrl = window.rkMountApkInlineKeypad(dock.querySelector('#m-fsc-inline-kp'), {
        keyAttr: 'data-fsc-kp',
        maxLen: 12,
        getDigits: function () { return txAmtDigits; },
        applyDigits: function (d) {
          txAmtDigits = d;
          clearInvalids(form);
          updateAmountAndCta(form);
        }
      });
    }

    scroll.querySelectorAll('[data-mktype]').forEach(function (btn) {
      btn.onclick = function () {
        var next = btn.getAttribute('data-mktype');
        if (typeof MOB_STATE !== 'undefined') {
          MOB_STATE.kasType = next;
          if (next !== 'debt') MOB_STATE.kasCat = allowedCats(next)[0] || 'Lainnya';
        }
        clearInvalids(form);
        updateModeRows(form);
      };
    });
    scroll.querySelector('label.kas-amount').onclick = function () { setKeypadVisible(true); };
    dock.querySelector('#m-fsc-kp-restore').onclick = function () { setKeypadVisible(true); };
    scroll.querySelector('#m-fsc-scan-btn').onclick = openScanSheet;
    scroll.querySelector('#m-fsc-voice-btn').onclick = openVoiceSheet;
    scroll.querySelector('#m-fsc-cat-all').onclick = function () {
      var cf = form.querySelector('#m-kas-cat-field');
      if (cf && cf.classList.contains('is-brand-locked')) return;
      openEntrySubOverlay(form, 'category', 'Semua Kategori');
    };
    scroll.querySelector('#m-kas-card-open').onclick = function () { openEntrySubOverlay(form, 'card', 'Sumber Dana'); };
    scroll.querySelector('#m-kas-kind-open').onclick = function () { openEntrySubOverlay(form, 'kind', 'Jenis Utang / Piutang'); };
    scroll.querySelector('#m-fsc-date-btn').onclick = function () {
      if (typeof window.rkOpenApkWheelCal === 'function') {
        window.rkOpenApkWheelCal({
          value: txDateIso || defaultDate(),
          lockedYear: getYear(),
          minDate: getYear() + '-01-01',
          maxDate: getYear() + '-12-31',
          triggerEl: scroll.querySelector('#m-fsc-date-btn'),
          onConfirm: function (picked) {
            txDateIso = picked;
            var dV = form.querySelector('#m-fsc-date-val');
            if (dV) dV.textContent = fmtDateLabel(txDateIso);
          }
        });
      }
    };

    var bindTxt = function (el, cntSel, isNote) {
      if (!el) return;
      el.addEventListener('focus', function () { setKeypadVisible(false); });
      el.addEventListener('input', function () {
        var val = String(el.value || '').slice(0, 40);
        if (el.value !== val) el.value = val;
        var cnt = form.querySelector(cntSel);
        if (cnt) cnt.textContent = val.length + '/40';
        clearInvalids(form);
        if (isNote) {
          var ext = stripDomain(val);
          brandState.brandOnlineDomain = ext.domain;
          refreshBrandAndCatLock(form);
        }
        updateAmountAndCta(form);
      });
    };
    bindTxt(origNote, '#m-fsc-note-cnt', true);
    bindTxt(origDebtName, '#m-fsc-debt-cnt', false);

    var brandStripEl = scroll.querySelector('#m-kas-brand-strip');
    if (brandStripEl) {
      brandStripEl.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-brand-action="tx-find-online"]') : null;
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        var raw = origNote ? String(origNote.value || '').trim() : '';
        if (!raw) return;
        var dom = stripDomain(raw).domain || (raw.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com');
        if (!dom) return;
        brandState.brandOnlineDomain = dom;
        brandState.brandMode = 'auto';
        if (typeof window.rkSaveBrandOnlineCache === 'function') window.rkSaveBrandOnlineCache(raw, dom);
        refreshBrandAndCatLock(form);
        if (typeof showMobToast === 'function') showMobToast('Mencari logo online: ' + dom);
      });
    }

    function handleSave() {
      clearInvalids(form);
      var amt = parseInt(String(txAmtDigits || '').replace(/\D+/g, ''), 10) || 0;
      if (!(amt > 0)) {
        flashInvalid(form.querySelector('label.kas-amount'));
        if (typeof showMobToast === 'function') showMobToast('Masukkan nominal terlebih dahulu');
        return;
      }
      var dir = getCurDir();
      var isDebt = dir === 'debt';
      var nameEl = form.querySelector(isDebt ? '#m-kas-debt-name' : '#m-kas-note');
      var rawName = nameEl ? String(nameEl.value || '').trim() : '';
      if (!rawName) {
        flashInvalid(form.querySelector(isDebt ? '#m-kas-debt-name-wrap' : '#m-kas-note-wrap'));
        if (typeof showMobToast === 'function') showMobToast(isDebt ? 'Isi nama orang' : 'Isi nama transaksi');
        return;
      }
      var cards = activeCards();
      var curCard = cards.find(function (c) { return String(c.id) === String(selectedCardId); }) || null;
      if (!curCard) {
        flashInvalid(form.querySelector('#m-kas-card-open'));
        if (typeof showMobToast === 'function') showMobToast('Pilih sumber dana kartu terlebih dahulu');
        return;
      }
      var dkSel = form.querySelector('#m-kas-debt-kind');
      var dk = dkSel ? dkSel.value : ((typeof MOB_STATE !== 'undefined' && MOB_STATE.kasDebtKind) || 'utang');
      var bal = getCardBal(curCard);
      if (isOutflow(dir, dk) && amt > bal) {
        flashInvalid(form.querySelector('label.kas-amount'));
        flashInvalid(form.querySelector('#m-kas-card-open'));
        if (typeof showMobToast === 'function') showMobToast('Saldo kartu tidak cukup (' + fmtRpC(bal) + ')');
        return;
      }
      var P = typeof kasLinked === 'function' ? kasLinked() : null;
      if (!P || !Array.isArray(P.tx)) return;
      var o;
      var dIso = txDateIso || defaultDate();
      if (isDebt) {
        var meta = typeof brDebtKindMeta === 'function'
          ? brDebtKindMeta(dk)
          : { dir: (dk === 'utang' || dk === 'bayar-piutang') ? '+' : '-', cat: 'Utang', verb: dk };
        o = {
          id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          d: dIso, t: meta.dir, amt: amt, cat: meta.cat,
          note: rawName.slice(0, 40) + ' · ' + meta.verb,
          debt: true, debtName: rawName.slice(0, 40), debtKind: dk,
          cardId: curCard.id
        };
      } else {
        var ext = stripDomain(rawName);
        var cleanNm = (ext.cleanName || rawName).slice(0, 40);
        var catNow = (typeof MOB_STATE !== 'undefined' && MOB_STATE.kasCat) || 'Lainnya';
        o = {
          id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          d: dIso, t: dir === '+' ? '+' : '-', amt: amt, cat: catNow,
          note: cleanNm, cardId: curCard.id, brandMode: 'auto'
        };
        if (ext.domain || brandState.brandOnlineDomain) {
          o.brandOnlineDomain = ext.domain || brandState.brandOnlineDomain;
          if (typeof window.rkSaveBrandOnlineCache === 'function') window.rkSaveBrandOnlineCache(cleanNm, o.brandOnlineDomain);
        }
      }
      P.tx.push(o);
      if (o.t === '-' && !o.debt && typeof autoMatchTx === 'function') autoMatchTx(o);
      if (typeof save === 'function') save();
      closeCatatOverlay();
      if (typeof renderAll === 'function') renderAll();
      if (typeof showMobToast === 'function') showMobToast('Transaksi disimpan');
    }

    dock.querySelector('#m-kas-submit').onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      handleSave();
    };
    form.addEventListener('submit', function (ev) {
      var host = document.querySelector('#mobile-app-shell #m-fs-catat');
      if (!host || !host.classList.contains('is-open')) return;
      ev.preventDefault();
      ev.stopPropagation();
      handleSave();
    }, true);
  }

  function ensureCatatHost() {
    var ms = getMobShell();
    if (!ms) return null;
    var host = ms.querySelector('#m-fs-catat');
    if (!host) {
      host = document.createElement('div');
      host.id = 'm-fs-catat';
      host.className = 'm-fs-view';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-labelledby', 'm-fsc-title');
      host.innerHTML =
        '<div class="m-fsn-shell">' +
          '<header class="m-fsn-hd">' +
            '<button type="button" class="m-fsn-back" id="m-fsc-back" aria-label="Kembali">' + C_BACK_SVG + '</button>' +
            '<h2 class="m-fsn-title" id="m-fsc-title">Tambah Transaksi</h2>' +
            '<span class="m-fsn-spacer" aria-hidden="true"></span>' +
          '</header>' +
          '<div class="m-fsc-body" id="m-fsc-body"></div>' +
        '</div>';
      ms.appendChild(host);
      host.querySelector('#m-fsc-back').onclick = closeCatatOverlay;
    }
    var body = host.querySelector('#m-fsc-body');
    var pane = document.querySelector('#mobile-app-shell #m-kas-pane-form');
    if (body && pane && pane.parentNode !== body) body.appendChild(pane);
    if (pane) pane.hidden = false;
    var form = pane ? pane.querySelector('#m-kas-form') : null;
    if (form) buildCatatFormDom(form);
    return host;
  }

  function openCatatOverlay() {
    closeSubSheet('m-sheet-catat-scan');
    closeSubSheet('m-sheet-catat-voice');
    var host = ensureCatatHost();
    if (!host) return;
    var form = host.querySelector('#m-kas-form');
    txAmtDigits = '';
    txDateIso = defaultDate();
    brandState = { brandMode: 'auto', brandOnlineDomain: '', lastText: '' };
    var cards = activeCards();
    selectedCardId = cards.length ? String(cards[0].id) : '';
    if (typeof MOB_STATE !== 'undefined') {
      MOB_STATE.kasType = '-';
      MOB_STATE.kasCat = allowedCats('-')[0] || 'Lainnya';
    }
    if (form) {
      var nt = form.querySelector('#m-kas-note');
      var dn = form.querySelector('#m-kas-debt-name');
      var nc = form.querySelector('#m-fsc-note-cnt');
      var dc = form.querySelector('#m-fsc-debt-cnt');
      var dV = form.querySelector('#m-fsc-date-val');
      if (nt) nt.value = '';
      if (dn) dn.value = '';
      if (nc) nc.textContent = '0/40';
      if (dc) dc.textContent = '0/40';
      if (dV) dV.textContent = fmtDateLabel(txDateIso);
      clearInvalids(form);
      setKeypadVisible(true);
      syncSourceCardUI(form);
      updateModeRows(form);
    }
    host.classList.add('is-open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }

  function closeCatatOverlay() {
    closeSubSheet('m-sheet-catat-scan');
    closeSubSheet('m-sheet-catat-voice');
    if (window.rkApkWheelCal && window.rkApkWheelCal.isOpen()) window.rkApkWheelCal.close(false);
    if (window.rkApkNumpad && window.rkApkNumpad.isOpen()) window.rkApkNumpad.close(false);
    var host = document.querySelector('#mobile-app-shell #m-fs-catat');
    if (host) {
      var form = host.querySelector('#m-kas-form');
      if (form) closeEntrySubOverlay(form);
      host.classList.remove('is-open');
    }
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
    else if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(false);
  }

  window.rkOpenApkKasForm = openCatatOverlay;
  window.rkCloseApkKasForm = closeCatatOverlay;
  window.rkCloseApkCatatSubSheets = function () {
    var a = closeSubSheet('m-sheet-catat-scan');
    var b = closeSubSheet('m-sheet-catat-voice');
    return a || b;
  };
  window.rkApkCatat = {
    open: openCatatOverlay,
    close: closeCatatOverlay,
    isOpen: function () { return !!document.querySelector('#mobile-app-shell #m-fs-catat.is-open'); },
    _kp: function () { return kpCtrl; }
  };
})();
