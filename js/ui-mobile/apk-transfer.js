/* ============================================================
   FASE 5 — Full-Screen Pindah Saldo APK (js/ui-mobile/apk-transfer.js)
   - Mengganti sheet sementara #m-sheet-trf-quick menjadi #m-fs-transfer
   - Tanpa label "Nominal Pindah Saldo" di hero nominal
   - Validasi saldo kurang (nominal + adminFee > saldo kartu asal) -> shake tegas
   - Eksekusi atomik via rkCreateTransferPair() & sinkronisasi Dompet Tunai
   ============================================================ */
(function () {
  'use strict';

  var T_BACK_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var T_CLOSE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  var T_CHEV_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  var T_SWAP_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16"/><path d="m3 8 4-4 4 4"/><path d="M17 20V4"/><path d="m21 16-4 4-4-4"/></svg>';

  var trfState = {
    fromId: '',
    toId: '',
    amtDigits: '',
    feeDigits: '',
    feeOpen: false,
    focusField: 'amount',
    dateIso: '',
    note: '',
    errMsg: '',
    insuffFlash: false
  };
  var trfInsuffTimer = 0;
  var kpCtrl = null;

  function escT(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtRpT(n) {
    var v = Math.round(Number(n) || 0);
    return (typeof rp === 'function') ? rp(v) : ('Rp ' + v.toLocaleString('id-ID'));
  }
  function getYear() { return (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026; }
  function getMobShell() { return document.querySelector('#mobile-app-shell .mob-shell'); }
  function parseDigits(d) {
    var clean = String(d || '').replace(/\D+/g, '').replace(/^0+(?=\d)/, '').slice(0, 12);
    return { digits: clean, num: clean ? (parseInt(clean, 10) || 0) : 0 };
  }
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
  function cardBal(card) {
    if (!card) return 0;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (typeof cardCurrentBal === 'function') return Math.round(cardCurrentBal(card, getYear(), P) || 0);
    return Math.round(Number(card.bal) || 0);
  }
  function cardThumb(card) {
    if (!card) return '';
    if (typeof window.rkApkCardThumbHtml === 'function') {
      return window.rkApkCardThumbHtml(card, 'div', 'm-fs-card-thumb', false);
    }
    return '<div class="m-fs-card-thumb" aria-hidden="true"></div>';
  }
  function findCard(id) {
    return activeCards().find(function (c) { return String(c.id) === String(id); }) || null;
  }
  function cardDisplayName(card) {
    if (!card) return 'Pilih Kartu';
    var nm = card.alias || card.bank || 'Kartu';
    if (typeof isCashCard === 'function' && isCashCard(card)) return nm;
    return card.last4 ? (nm + ' · •••• ' + card.last4) : nm;
  }

  function shakeHero() {
    var host = document.querySelector('#mobile-app-shell #m-fs-transfer');
    if (!host) return;
    var hero = host.querySelector('#m-trf-hero');
    var cta = host.querySelector('#m-trf-cta');
    [hero, cta].forEach(function (el) {
      if (!el) return;
      el.classList.remove('is-shaking');
      void el.offsetWidth;
      el.classList.add('is-shaking');
      setTimeout(function () { el.classList.remove('is-shaking'); }, 380);
    });
  }

  function triggerInsufficient(fromBal, fee, doShake) {
    var avail = Math.max(0, fromBal - fee);
    trfState.errMsg = fromBal <= 0
      ? 'Saldo kartu asal Rp 0'
      : ('Saldo tidak cukup · maks ' + fmtRpT(avail) + (fee > 0 ? ' (termasuk admin)' : ''));
    trfState.insuffFlash = true;
    clearTimeout(trfInsuffTimer);
    trfInsuffTimer = setTimeout(function () {
      trfState.insuffFlash = false;
      renderScreen();
    }, 2400);
    renderScreen();
    if (doShake) {
      shakeHero();
      if (typeof rkHaptic === 'function') try { rkHaptic('edge'); } catch (_) {}
      if (typeof showMobToast === 'function') showMobToast(trfState.errMsg);
    }
  }

  function setKeypadVisible(vis) {
    var host = document.querySelector('#mobile-app-shell #m-fs-transfer');
    if (!host) return;
    host.classList.toggle('is-kp-hidden', !vis);
    var kp = host.querySelector('#m-trf-kp');
    var rest = host.querySelector('#m-trf-kp-restore');
    if (kp) kp.hidden = !vis;
    if (rest) rest.hidden = !!vis;
  }

  function applyDigitKey(k) {
    var field = trfState.focusField === 'fee' ? 'feeDigits' : 'amtDigits';
    var cur = parseDigits(trfState[field]).digits;
    if (k === 'clear') trfState[field] = '';
    else if (k === 'back') trfState[field] = cur.slice(0, -1);
    else if (k === '000') {
      if (!cur) return;
      var c3 = cur + '000';
      if (c3.length <= 12) trfState[field] = c3;
    } else if (k === '0' && !cur) return;
    else {
      var nx = cur + k;
      if (nx.length <= 12) trfState[field] = nx;
    }
    trfState.errMsg = '';
    trfState.insuffFlash = false;
    renderScreen();
  }

  function renderScreen() {
    var host = document.querySelector('#mobile-app-shell #m-fs-transfer');
    if (!host) return;
    var fromC = findCard(trfState.fromId);
    var toC = findCard(trfState.toId);
    var fromBal = cardBal(fromC);
    var toBal = cardBal(toC);
    var amt = parseDigits(trfState.amtDigits).num;
    var fee = parseDigits(trfState.feeDigits).num;
    var isInsuff = (amt > 0 && (amt + fee) > fromBal) || trfState.insuffFlash;

    var hero = host.querySelector('#m-trf-hero');
    var heroAmtWrap = host.querySelector('#m-trf-hero-amt');
    var amtVal = host.querySelector('#m-trf-amt-val');
    var errPill = host.querySelector('#m-trf-err-pill');
    if (amtVal) amtVal.textContent = amt > 0 ? amt.toLocaleString('id-ID') : '0';
    if (heroAmtWrap) heroAmtWrap.classList.toggle('is-empty', !(amt > 0));
    if (hero) {
      hero.classList.toggle('is-editing-amt', trfState.focusField === 'amount');
      hero.classList.toggle('is-error', isInsuff || !!trfState.errMsg);
    }
    if (errPill) {
      errPill.textContent = trfState.errMsg || '';
      errPill.hidden = !trfState.errMsg;
    }

    var fromBtn = host.querySelector('#m-trf-from-btn');
    var toBtn = host.querySelector('#m-trf-to-btn');
    if (fromBtn) {
      fromBtn.innerHTML =
        cardThumb(fromC) +
        '<span class="m-trf-card-copy">' +
          '<span class="m-trf-role">DARI KARTU</span>' +
          '<span class="m-trf-cname">' + escT(cardDisplayName(fromC)) + '</span>' +
          '<span class="m-trf-cbal pv">Saldo ' + escT(fmtRpT(fromBal)) + '</span>' +
        '</span>' +
        '<span class="m-trf-chev" aria-hidden="true">' + T_CHEV_SVG + '</span>';
    }
    if (toBtn) {
      toBtn.innerHTML =
        cardThumb(toC) +
        '<span class="m-trf-card-copy">' +
          '<span class="m-trf-role">KE KARTU</span>' +
          '<span class="m-trf-cname">' + escT(cardDisplayName(toC)) + '</span>' +
          '<span class="m-trf-cbal pv">Saldo ' + escT(fmtRpT(toBal)) + '</span>' +
        '</span>' +
        '<span class="m-trf-chev" aria-hidden="true">' + T_CHEV_SVG + '</span>';
    }

    var dVal = host.querySelector('#m-trf-date-val');
    if (dVal) dVal.textContent = fmtDateLabel(trfState.dateIso);

    var feeToggle = host.querySelector('#m-trf-fee-toggle');
    var feePanel = host.querySelector('#m-trf-fee-panel');
    var feeVal = host.querySelector('#m-trf-fee-val');
    if (feeVal) feeVal.textContent = fee > 0 ? fmtRpT(fee) : 'Gratis (Rp 0)';
    if (feeToggle) feeToggle.setAttribute('aria-expanded', trfState.feeOpen ? 'true' : 'false');
    if (feePanel) feePanel.hidden = !trfState.feeOpen;
    host.querySelectorAll('[data-trf-fee]').forEach(function (ch) {
      var fv = Number(ch.getAttribute('data-trf-fee')) || 0;
      ch.classList.toggle('is-active', fv === fee && trfState.focusField !== 'fee');
    });

    var cta = host.querySelector('#m-trf-cta');
    if (cta) {
      var empty = !(amt > 0);
      cta.classList.toggle('is-empty', empty);
      cta.classList.toggle('is-error', isInsuff && !empty);
      cta.setAttribute('aria-disabled', empty ? 'true' : 'false');
      cta.textContent = empty ? 'Masukkan Nominal' : ('Pindahkan ' + fmtRpT(amt + fee));
    }
  }

  function closeCardPicker() {
    var sh = document.querySelector('#mobile-app-shell #m-sheet-trf-cards');
    if (sh) sh.classList.remove('open');
  }

  function openCardPicker(side) {
    var sh = document.querySelector('#mobile-app-shell #m-sheet-trf-cards');
    if (!sh) return;
    var list = activeCards();
    var ttl = sh.querySelector('#m-trfc-title');
    var body = sh.querySelector('#m-trfc-body');
    if (ttl) ttl.textContent = side === 'from' ? 'Pilih Kartu Asal' : 'Pilih Kartu Tujuan';
    if (!body) return;
    body.innerHTML = list.map(function (c) {
      var isSel = String(c.id) === String(side === 'from' ? trfState.fromId : trfState.toId);
      return '<button type="button" class="m-trf-pick-row' + (isSel ? ' is-selected' : '') + '" data-trfpick="' + escT(c.id) + '">' +
        cardThumb(c) +
        '<span class="m-trf-card-copy"><span class="m-trf-cname">' + escT(cardDisplayName(c)) + '</span>' +
        '<span class="m-trf-cbal pv">Saldo ' + escT(fmtRpT(cardBal(c))) + '</span></span>' +
        (isSel ? '<span class="m-trf-check" aria-hidden="true">✓</span>' : '') +
      '</button>';
    }).join('');
    body.querySelectorAll('[data-trfpick]').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-trfpick');
        if (side === 'from') {
          if (String(cid) === String(trfState.toId)) trfState.toId = trfState.fromId;
          trfState.fromId = cid;
        } else {
          if (String(cid) === String(trfState.fromId)) trfState.fromId = trfState.toId;
          trfState.toId = cid;
        }
        trfState.errMsg = '';
        trfState.insuffFlash = false;
        closeCardPicker();
        renderScreen();
      };
    });
    sh.classList.add('open');
  }

  function ensureHosts() {
    var ms = getMobShell();
    if (!ms) return null;
    var sh = ms.querySelector('#m-sheet-trf-cards');
    if (!sh) {
      sh = document.createElement('div');
      sh.className = 'modal-backdrop';
      sh.id = 'm-sheet-trf-cards';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.innerHTML =
        '<div class="modal-sheet">' +
          '<div class="ms-handle"></div>' +
          '<div class="ms-head"><div class="ms-title" id="m-trfc-title">Pilih Kartu</div><button type="button" class="icon-btn" id="m-trfc-close" aria-label="Tutup">' + T_CLOSE_SVG + '</button></div>' +
          '<div class="ms-body" id="m-trfc-body"></div>' +
        '</div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh) closeCardPicker(); });
      sh.querySelector('#m-trfc-close').onclick = closeCardPicker;
    }

    var host = ms.querySelector('#m-fs-transfer');
    if (!host) {
      host = document.createElement('section');
      host.id = 'm-fs-transfer';
      host.className = 'm-fs-view';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-label', 'Pindah Saldo Antar Kartu');
      host.innerHTML =
        '<header class="m-fsn-hd">' +
          '<button type="button" class="m-fsn-back" id="m-trf-back" aria-label="Kembali">' + T_BACK_SVG + '</button>' +
          '<h2 class="m-fsn-title">Pindah Saldo</h2>' +
          '<span class="m-fsn-spacer" aria-hidden="true"></span>' +
        '</header>' +
        '<div class="m-trf-scroll">' +
          '<div class="m-trf-hero is-editing-amt" id="m-trf-hero" role="button" tabindex="0" aria-label="Nominal transfer">' +
            '<div class="m-trf-hero-amt is-empty pv" id="m-trf-hero-amt"><span class="m-trf-rp">Rp</span><span id="m-trf-amt-val">0</span></div>' +
            '<span class="m-trf-err-pill" id="m-trf-err-pill" hidden></span>' +
          '</div>' +
          '<div class="m-trf-route-card">' +
            '<button type="button" class="m-trf-card-btn" id="m-trf-from-btn" aria-haspopup="dialog"></button>' +
            '<button type="button" class="m-trf-card-btn" id="m-trf-to-btn" aria-haspopup="dialog"></button>' +
            '<button type="button" class="m-trf-swap-btn" id="m-trf-swap-btn" aria-label="Tukar kartu asal dan tujuan">' + T_SWAP_SVG + '</button>' +
          '</div>' +
          '<div class="m-trf-meta-card">' +
            '<button type="button" class="m-trf-mrow" id="m-trf-date-btn" aria-haspopup="dialog">' +
              '<span class="m-trf-mrow-k">Tanggal</span>' +
              '<span class="m-trf-mrow-v"><span id="m-trf-date-val">—</span><span class="m-trf-chev" aria-hidden="true">' + T_CHEV_SVG + '</span></span>' +
            '</button>' +
            '<label class="m-trf-mrow" for="m-trf-note">' +
              '<span class="m-trf-mrow-k" id="m-trf-note-lbl">Catatan <span class="rk-char-cnt" id="m-trf-note-cnt">0/40</span></span>' +
              '<input class="m-trf-note-in" id="m-trf-note" type="text" maxlength="40" autocomplete="off" placeholder="mis. Top up belanja">' +
            '</label>' +
            '<button type="button" class="m-trf-mrow m-trf-fee-btn" id="m-trf-fee-toggle" aria-expanded="false">' +
              '<span class="m-trf-mrow-k">Biaya Admin (Opsional)</span>' +
              '<span class="m-trf-mrow-v"><span id="m-trf-fee-val" class="pv">Gratis (Rp 0)</span><span class="m-trf-chev" aria-hidden="true">' + T_CHEV_SVG + '</span></span>' +
            '</button>' +
            '<div class="m-trf-fee-panel" id="m-trf-fee-panel" hidden>' +
              '<div class="m-trf-fee-chips">' +
                '<button type="button" class="m-trf-fee-chip is-active" data-trf-fee="0">Gratis</button>' +
                '<button type="button" class="m-trf-fee-chip" data-trf-fee="1000">Rp 1.000</button>' +
                '<button type="button" class="m-trf-fee-chip" data-trf-fee="2500">Rp 2.500</button>' +
                '<button type="button" class="m-trf-fee-chip" data-trf-fee="6500">Rp 6.500</button>' +
                '<button type="button" class="m-trf-fee-chip" id="m-trf-fee-custom">Ketik</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="m-trf-dock">' +
          '<button type="button" class="m-trf-kp-restore" id="m-trf-kp-restore" hidden>Mode ketik catatan aktif · Tampilkan keypad angka</button>' +
          '<div id="m-trf-kp"></div>' +
          '<button type="button" class="m-trf-cta is-empty" id="m-trf-cta" aria-disabled="true">Masukkan Nominal</button>' +
        '</div>';
      ms.appendChild(host);

      var noteIn = host.querySelector('#m-trf-note');
      var noteCnt = host.querySelector('#m-trf-note-cnt');
      var restoreKp = function () {
        if (noteIn && document.activeElement === noteIn) { try { noteIn.blur(); } catch (_) {} }
        setKeypadVisible(true);
      };

      var kpHost = host.querySelector('#m-trf-kp');
      if (typeof window.rkMountApkInlineKeypad === 'function') {
        kpCtrl = window.rkMountApkInlineKeypad(kpHost, {
          keyAttr: 'data-trf-kp',
          ariaLabel: 'Keypad pindah saldo',
          onKey: applyDigitKey
        });
      }

      host.querySelector('#m-trf-back').onclick = closeTransferOverlay;
      host.querySelector('#m-trf-hero').onclick = function () {
        restoreKp(); trfState.focusField = 'amount'; renderScreen();
      };
      host.querySelector('#m-trf-from-btn').onclick = function () { restoreKp(); openCardPicker('from'); };
      host.querySelector('#m-trf-to-btn').onclick = function () { restoreKp(); openCardPicker('to'); };
      host.querySelector('#m-trf-swap-btn').onclick = function () {
        restoreKp();
        var tmp = trfState.fromId;
        trfState.fromId = trfState.toId;
        trfState.toId = tmp;
        trfState.errMsg = '';
        trfState.insuffFlash = false;
        renderScreen();
      };
      host.querySelector('#m-trf-date-btn').onclick = function () {
        restoreKp();
        var yr = String(getYear());
        if (typeof window.rkOpenApkWheelCal === 'function') {
          window.rkOpenApkWheelCal({
            value: trfState.dateIso,
            lockedYear: getYear(),
            minDate: yr + '-01-01',
            maxDate: yr + '-12-31',
            triggerEl: host.querySelector('#m-trf-date-btn'),
            onConfirm: function (picked) {
              trfState.dateIso = picked;
              renderScreen();
            }
          });
        }
      };
      if (noteIn) {
        noteIn.addEventListener('focus', function () { setKeypadVisible(false); });
        noteIn.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); restoreKp(); }
        });
        noteIn.addEventListener('input', function () {
          trfState.note = String(noteIn.value || '').slice(0, 40);
          if (noteCnt) noteCnt.textContent = trfState.note.length + '/40';
        });
      }
      host.querySelector('#m-trf-kp-restore').onclick = restoreKp;
      host.querySelector('#m-trf-fee-toggle').onclick = function () {
        restoreKp();
        trfState.feeOpen = !trfState.feeOpen;
        trfState.focusField = trfState.feeOpen ? 'fee' : 'amount';
        renderScreen();
      };
      host.querySelectorAll('[data-trf-fee]').forEach(function (ch) {
        ch.onclick = function () {
          restoreKp();
          var fv = Number(ch.getAttribute('data-trf-fee')) || 0;
          trfState.feeDigits = fv > 0 ? String(fv) : '';
          trfState.focusField = 'amount';
          trfState.errMsg = '';
          trfState.insuffFlash = false;
          renderScreen();
        };
      });
      host.querySelector('#m-trf-fee-custom').onclick = function () {
        restoreKp(); trfState.focusField = 'fee'; renderScreen();
      };
      host.querySelector('#m-trf-cta').onclick = function () {
        var amt = parseDigits(trfState.amtDigits).num;
        var fee = parseDigits(trfState.feeDigits).num;
        var fromC = findCard(trfState.fromId);
        var fromBal = cardBal(fromC);
        if (amt <= 0) {
          if (fromBal <= 0) { triggerInsufficient(fromBal, fee, true); return; }
          trfState.errMsg = 'Masukkan nominal pindah saldo';
          renderScreen();
          shakeHero();
          if (typeof showMobToast === 'function') showMobToast(trfState.errMsg);
          return;
        }
        if (fromBal <= 0 || (amt + fee) > fromBal) {
          triggerInsufficient(fromBal, fee, true);
          return;
        }
        if (typeof rkCreateTransferPair !== 'function') {
          if (typeof showMobToast === 'function') showMobToast('Engine transfer belum tersedia');
          return;
        }
        var res = rkCreateTransferPair({
          fromCardId: trfState.fromId,
          toCardId: trfState.toId,
          amount: amt,
          adminFee: fee,
          date: trfState.dateIso,
          note: trfState.note,
          year: getYear()
        });
        if (!res || res.ok === false) {
          trfState.errMsg = (res && res.error) || 'Gagal memindahkan saldo';
          renderScreen();
          shakeHero();
          if (typeof showMobToast === 'function') showMobToast(trfState.errMsg);
          return;
        }
        if (typeof save === 'function') save();
        closeTransferOverlay();
        if (typeof renderAll === 'function') renderAll();
        if (typeof showMobToast === 'function') showMobToast('Saldo berhasil dipindahkan');
      };
    }
    return host;
  }

  function openTransferOverlay(prefFromId) {
    var list = activeCards();
    if (list.length < 2) {
      if (typeof showMobToast === 'function') showMobToast('Minimal butuh 2 kartu aktif untuk pindah saldo');
      return;
    }
    var host = ensureHosts();
    if (!host) return;
    clearTimeout(trfInsuffTimer);
    var fromObj = (prefFromId && list.find(function (c) { return String(c.id) === String(prefFromId); })) || list[0];
    var toObj = list.find(function (c) { return String(c.id) !== String(fromObj.id); }) || list[1];
    trfState = {
      fromId: fromObj.id,
      toId: toObj.id,
      amtDigits: '',
      feeDigits: '',
      feeOpen: false,
      focusField: 'amount',
      dateIso: defaultDate(),
      note: '',
      errMsg: '',
      insuffFlash: false
    };
    var noteIn = host.querySelector('#m-trf-note');
    var noteCnt = host.querySelector('#m-trf-note-cnt');
    if (noteIn) noteIn.value = '';
    if (noteCnt) noteCnt.textContent = '0/40';
    setKeypadVisible(true);
    renderScreen();
    host.classList.add('is-open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }

  function closeTransferOverlay() {
    closeCardPicker();
    clearTimeout(trfInsuffTimer);
    if (window.rkApkWheelCal && window.rkApkWheelCal.isOpen()) window.rkApkWheelCal.close(false);
    var host = document.querySelector('#mobile-app-shell #m-fs-transfer');
    if (host) {
      if (document.activeElement && host.contains(document.activeElement)) {
        try { document.activeElement.blur(); } catch (_) {}
      }
      host.classList.remove('is-open');
    }
    setKeypadVisible(true);
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
    else if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(false);
  }

  window.rkOpenApkTransfer = openTransferOverlay;
  window.rkCloseApkTransfer = closeTransferOverlay;
  window.rkCloseApkTrfCards = closeCardPicker;
  window.rkApkTransfer = {
    open: openTransferOverlay,
    close: closeTransferOverlay,
    isOpen: function () { return !!document.querySelector('#mobile-app-shell #m-fs-transfer.is-open'); },
    _kp: function () { return kpCtrl; }
  };
})();
