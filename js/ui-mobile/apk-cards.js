/**
 * APK v2 Tab Kartu, Statistik Heatmap & Full-Screen Saldo & Kartu (#m-fs-periode) (Fase 4).
 * 100% terisolasi ke #mobile-app-shell; memakai state kanonik sv: 4 ALL.data[year].cards & P.tx[].
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var BACK_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  var CLOSE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var CHEV_SVG = '<svg class="m-cselect-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  var FLIP_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
  var EDIT_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var TRASH_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
  var PREV_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  var NEXT_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  var FULL_MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var SHORT_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var DOW_MON = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var STAT_COLORS = ['#0F52BA', '#E11D48', '#F59E0B', '#0D9488', '#7C3AED', '#EA580C', '#0284C7', '#64748B'];

  var kartuView = 'cards';
  var cardPrivacy = false;
  var stackOrderIds = [];
  var stackOrderYear = null;
  var stackAnimTimer = 0;
  var stackSuppressClickUntil = 0;
  var spotState = { open: false, cardId: '', flipped: false };
  var statsState = { year: 2026, month: 11, dir: '-', cardId: 'all', selectedCat: null };
  var FILTER_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/></svg>';
  var statsYearSynced = null;
  var histState = { q: '', dir: 'all', cat: 'all', cardId: 'all', dateMode: 'all', dateYm: '', dateIso: '' };
  var histDraftFilter = { cardId: 'all', cat: 'all', dir: 'all' };
  var histAllBound = false;
  var histUnifiedRows = [];
  var CLOSE_SVG_K = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var CAL_BTN_SVG_K = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

  // State untuk #m-fs-periode
  var fsView = 'hub';
  var fsIsOnboarding = false;
  var fsYear = 2026;
  var fsSm = 11;
  var fsDraft = [];
  var fsEditId = null;
  var fsBankId = 'bca';
  var fsTierId = 'bca-gpn-platinum';
  var fsFlipped = false;
  var fsCustomArt = '';
  var fsBalDigits = '';
  var fsBalNum = 0;

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return !!(document.body && document.body.getAttribute('data-shell') === 'mobile-app');
  }

  function escC(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtRpC(n) {
    if (typeof rp === 'function') return rp(n);
    var v = Math.round(+n || 0);
    return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
  }

  function curYear() {
    return (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026;
  }

  function safeImgSrc(src) {
    var s = String(src || '').trim();
    if (!s) return '';
    if (/^(?:\.\/)?assets\/cards\/[a-zA-Z0-9._-]+\.(?:webp|png|jpg|jpeg)$/i.test(s)) return s;
    if (/^data:image\/(?:webp|png|jpeg|jpg);base64,/i.test(s)) return s;
    if (/^https:\/\//i.test(s)) return s;
    return '';
  }

  function hydrate(raw, idx) {
    raw = raw || {};
    if (typeof rkHydrateCard === 'function') return rkHydrateCard(raw, idx);
    return Object.assign({
      id: raw.id || ('card-' + (idx || 0)),
      bankId: raw.bankId || 'bca',
      bank: raw.bank || 'BCA',
      mark: raw.mark || 'BCA',
      alias: raw.alias || 'Kartu Debit',
      last4: raw.last4 || '0000',
      bal: Math.round(+raw.bal || 0),
      active: raw.active !== false,
      bg: 'linear-gradient(135deg,#0F52BA,#1E293B)',
      isLight: false
    }, raw);
  }

  function yearCards(y) {
    var yr = +(y != null ? y : curYear());
    if (typeof rkGetYearCards === 'function') return rkGetYearCards(yr);
    var Y = (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[yr]) || (typeof S !== 'undefined' ? S : null);
    return (Y && Array.isArray(Y.cards)) ? Y.cards.map(hydrate) : [];
  }

  function cloneCards(arr) {
    return (Array.isArray(arr) ? arr : []).map(function (c) { return Object.assign({}, c); });
  }

  function cardActive(c) {
    return typeof isCardActive === 'function' ? isCardActive(c) : !!(c && c.active !== false);
  }

  function cardCash(c) {
    return typeof isCashCard === 'function' ? isCashCard(c) : !!(c && (c.isCash || c.bankId === 'tunai' || c.kind === 'cash'));
  }

  function curBal(c, y, P) {
    if (!c) return 0;
    if (typeof cardCurrentBal === 'function') return cardCurrentBal(c, y || curYear(), P || (typeof kasLinked === 'function' ? kasLinked() : null));
    return Math.round(+c.bal || 0);
  }

  function softCat(cat, sz) {
    if (typeof window.apkSoftCatLogo === 'function') return window.apkSoftCatLogo(cat, sz || 34);
    if (typeof mobCatLogo === 'function') return mobCatLogo(cat, sz || 34);
    return '';
  }

  function getMobShell() {
    return document.querySelector('#mobile-app-shell .mob-shell');
  }

  function periodLabel(y, m) {
    var mm = (m != null && m >= 0 && m <= 11) ? m : 11;
    return SHORT_MON[mm] + ' ' + y;
  }

  function allYearsSorted() {
    if (typeof ALL === 'undefined' || !ALL || !ALL.data) return [curYear()];
    var ys = Object.keys(ALL.data).map(Number).filter(Boolean).sort(function (a, b) { return a - b; });
    return ys.length ? ys : [curYear()];
  }

  /* ---------------- 1. Renderer Kartu 3D (.webp + Tunai + Fallback) ---------------- */
  function shortNet(net) {
    var s = String(net || '').toUpperCase();
    if (s === 'MASTERCARD') return 'MC';
    return s.slice(0, 4);
  }

  function apkCardThumbHtml(rawCard, tagName, clsName, isXs) {
    var hc = hydrate(rawCard);
    var cash = cardCash(hc);
    var img = cash ? '' : (safeImgSrc(hc.customArt) || safeImgSrc(hc.artImg));
    var ink = hc.isLight ? '#0F172A' : '#FFFFFF';
    var fb;
    if (cash) {
      fb = isXs
        ? '<span class="m-apk-thumb-fb is-xs is-cash-thumb"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 11h5v4h-5a2 2 0 0 1 0-4z"/></svg></span>'
        : '<span class="m-apk-thumb-fb is-cash-thumb"><span class="m-apk-tfb-bank">Tunai</span><span class="m-apk-tfb-bot"><span class="m-apk-tfb-cash-ico">●</span><span class="m-apk-tfb-net">KAS</span></span></span>';
    } else if (isXs) {
      fb = '<span class="m-apk-thumb-fb is-xs">' + escC(String(hc.mark || hc.bank || 'DB').slice(0, 4)) + '</span>';
    } else {
      fb = '<span class="m-apk-thumb-fb"><span class="m-apk-tfb-bank">' + escC(hc.mark || hc.bank || 'Debit') + '</span>' +
        '<span class="m-apk-tfb-bot"><span class="m-apk-tfb-chip"></span><span class="m-apk-tfb-net">' + escC(shortNet(hc.network)) + '</span></span></span>';
    }
    return '<' + (tagName || 'div') + ' class="' + (clsName || 'm-sc-thumb') + (img ? '' : ' is-proc') + (cash ? ' is-cash-thumb' : '') +
      '" style="background:' + escC(hc.bg || 'linear-gradient(135deg,#0F52BA,#1E293B)') + ';color:' + ink + '">' +
      (img ? '<img class="m-apk-thumb-img p11-real-art-bg" src="' + escC(img) + '" alt="" decoding="async">' : '') + fb + '</' + (tagName || 'div') + '>';
  }
  window.rkApkCardThumbHtml = apkCardThumbHtml;

  function cardFrontInner(c) {
    var cash = cardCash(c);
    var img = cash ? '' : (safeImgSrc(c.customArt) || safeImgSrc(c.artImg));
    var light = c.isLight ? 1 : 0;
    var bgVal = escC(c.bg || (cash ? 'linear-gradient(135deg,#C47D2B 0%,#9A5A1A 52%,#6B3A0E 100%)' : 'linear-gradient(135deg,#0B3B8C,#071D46)'));
    var attr = 'data-light="' + light + '" style="background:' + bgVal + ';--p11-bg:' + bgVal +
      ';--p11-ink:' + (c.isLight ? '#0F172A' : '#FFFFFF') + ';--p11-muted:' + (c.isLight ? 'rgba(15,23,42,0.68)' : 'rgba(255,255,255,0.74)') + '"';
    var numTxt = cash ? 'Kas Fisik · Uang Tunai' : ('•••• ' + escC(c.last4 || '0000'));
    var aliasTxt = escC(c.alias || (cash ? 'Dompet Tunai' : 'Kartu Debit'));
    var inner;
    if (img) {
      inner = '<div class="p11-front-shell is-real-art' + (cash ? ' is-cash-card' : '') + '">' +
        '<img class="p11-real-art-bg" src="' + escC(img) + '" alt="" decoding="async">' +
        '<div class="m-kas-real-scrim" style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:14px 72px 14px 16px;background:linear-gradient(180deg,rgba(2,6,23,0) 34%,rgba(2,6,23,0.48) 68%,rgba(2,6,23,0.84) 100%);color:var(--on-dark-ink, rgba(255,255,255,0.98))">' +
          '<div style="font-size:0.86rem;font-weight:700;line-height:1.2;text-shadow:0 1px 3px rgba(0,0,0,0.45);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + aliasTxt + '</div>' +
          '<div style="font-size:0.74rem;opacity:0.92;font-variant-numeric:tabular-nums;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,0.5)">' + numTxt + '</div>' +
        '</div></div>';
    } else if (cash) {
      inner = '<div class="p11-front-shell is-cash-card" style="position:relative;padding:14px 16px;display:flex;flex-direction:column;justify-content:space-between;height:100%;box-sizing:border-box;color:rgba(255,255,255,0.98)">' +
        '<div style="display:flex;align-items:center;gap:8px;padding-right:112px;min-width:0">' +
          '<span class="p11-cash-badge" style="flex:0 0 auto">TUN</span>' +
          '<span style="font-size:0.82rem;font-weight:800;letter-spacing:0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0.96">Dompet Tunai</span>' +
        '</div>' +
        '<div><span class="p11-cash-badge">KAS FISIK</span></div>' +
        '<div style="padding-right:64px;min-width:0">' +
          '<div style="font-size:0.96rem;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + aliasTxt + '</div>' +
          '<div style="font-size:0.74rem;opacity:0.88;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + numTxt + '</div>' +
        '</div></div>';
    } else {
      inner = '<div class="p11-front-shell" style="padding:16px;display:flex;flex-direction:column;justify-content:space-between;height:100%;box-sizing:border-box">' +
        '<div style="font-size:0.84rem;font-weight:800;letter-spacing:0.04em">' + escC(c.mark || c.bank || 'DEBIT') + '</div>' +
        '<div><div style="font-size:0.92rem;font-weight:700">' + aliasTxt + '</div><div style="font-size:0.76rem;opacity:0.86;font-variant-numeric:tabular-nums;margin-top:2px">' + numTxt + '</div></div></div>';
    }
    return { attr: attr, html: inner };
  }

  function cardBackInner(c) {
    var cash = cardCash(c);
    var bBg = escC(c.backBg || c.bg || (cash ? 'linear-gradient(135deg,#C47D2B 0%,#9A5A1A 52%,#6B3A0E 100%)' : 'linear-gradient(135deg,#0B3B8C,#071D46)'));
    var attr = 'data-light="' + (c.isLight ? 1 : 0) + '" style="background:' + bBg + ';--p11-bg:' + bBg +
      ';--p11-ink:' + (c.isLight ? '#0F172A' : '#FFFFFF') + '"';
    var html = cash
      ? '<div class="p11-cash-back-strip">Tanpa nomor kartu &amp; CVV · Kas fisik</div>'
      : '<div class="m-per-mag"></div><div class="m-per-sig"><span>' + escC(c.bank || '') + '</span><span>•••• ' + escC(c.last4 || '0000') + '</span></div>';
    return { attr: attr, html: html, isCash: cash };
  }

  function apkCardPreviewMarkup(rawCard, flipped, stageCls) {
    var c = hydrate(rawCard);
    var f = cardFrontInner(c);
    var b = cardBackInner(c);
    return '<div class="' + (stageCls || 'm-kas-card-face') + (cardCash(c) ? ' is-cash-stage' : '') + '">' +
      '<div class="m-per-prev-flip' + (flipped ? ' is-flipped' : '') + '">' +
        '<div class="m-per-prev-face m-per-prev-front is-p11-face" ' + f.attr + '>' + f.html + '</div>' +
        '<div class="m-per-prev-face m-per-prev-back is-p11-face' + (b.isCash ? ' is-cash-back' : '') + '" ' + b.attr + '>' + b.html + '</div>' +
      '</div></div>';
  }

  function decorateCardFace(container, rawCard, opts) {
    opts = opts || {};
    var c = hydrate(rawCard);
    var inactive = !cardActive(c);
    var balStr = fmtRpC(curBal(c, curYear()));
    container.innerHTML = apkCardPreviewMarkup(c, !!opts.flipped, 'm-kas-card-face' + (opts.withSwitch ? ' has-switch' : ''));
    container.classList.toggle('is-inactive', inactive);
    container.querySelectorAll('.p11-front-shell, .m-per-prev-back').forEach(function (face) {
      if (!face.querySelector('.m-kas-card-tr-stack')) {
        var tr = document.createElement('div');
        tr.className = 'm-kas-card-tr-stack';
        tr.innerHTML = '<span class="m-kas-card-balance pv"></span><span class="m-kas-inactive-badge">Nonaktif</span>';
        face.appendChild(tr);
      }
      var bEl = face.querySelector('.m-kas-card-balance');
      var bgEl = face.querySelector('.m-kas-inactive-badge');
      if (bEl) { bEl.textContent = balStr; bEl.style.setProperty('--m-kas-balance-length', balStr.length); }
      if (bgEl) bgEl.hidden = !inactive;
    });
    if (opts.withSwitch) {
      var sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'm-kas-card-switch';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', inactive ? 'false' : 'true');
      sw.setAttribute('aria-label', 'Status ' + (c.alias || c.bank || 'kartu'));
      sw.innerHTML = '<span class="m-kas-card-switch-track" aria-hidden="true"></span>';
      container.appendChild(sw);
    }
  }

  function syncCardPrivacyUi() {
    var root = document.getElementById('mobile-app-shell');
    if (!root) return;
    var eyeBtn = root.querySelector('#m-kas-btn-privacy');
    if (eyeBtn) {
      eyeBtn.setAttribute('aria-pressed', cardPrivacy ? 'true' : 'false');
      eyeBtn.classList.toggle('is-active', cardPrivacy);
    }
    var pane = root.querySelector('#m-kas-pane-cards');
    if (pane) pane.classList.toggle('is-card-privacy', cardPrivacy);
    var spot = root.querySelector('#m-kas-spotlight');
    if (spot) spot.classList.toggle('is-card-privacy', cardPrivacy);
  }

  function saveCardsForYear(yr, cards) {
    if (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[yr]) {
      ALL.data[yr].cards = cloneCards(cards);
    }
    if (typeof S !== 'undefined' && S && +S.year === +yr) {
      S.cards = cloneCards(cards);
    }
    if (typeof rkSyncYearSaldoFromCards === 'function') rkSyncYearSaldoFromCards(yr);
    if (typeof save === 'function') save();
  }

  /* ---------------- 2. Spotlight 3D Flip ---------------- */
  function ensureSpotlightHost() {
    var ms = getMobShell();
    if (!ms) return null;
    var spot = ms.querySelector('#m-kas-spotlight');
    if (!spot) {
      spot = document.createElement('div');
      spot.id = 'm-kas-spotlight';
      spot.className = 'm-kas-spotlight';
      spot.setAttribute('role', 'dialog');
      spot.setAttribute('aria-modal', 'true');
      spot.setAttribute('aria-label', 'Detail visual kartu');
      spot.hidden = true;
      spot.innerHTML =
        '<div class="m-kas-spot-stage">' +
          '<div class="m-kas-spot-card-wrap" id="m-kas-spot-card"></div>' +
          '<div class="m-kas-spot-actions">' +
            '<button type="button" class="m-kas-spot-flip-btn" id="m-kas-spot-flip">' + FLIP_SVG + '<span>Balik Kartu</span></button>' +
            '<button type="button" class="m-kas-spot-close-btn" id="m-kas-spot-close" aria-label="Tutup">' + CLOSE_SVG + '</button>' +
          '</div>' +
        '</div>';
      ms.appendChild(spot);
      spot.addEventListener('click', function (ev) { if (ev.target === spot) closeSpotlight(); });
      spot.querySelector('#m-kas-spot-close').onclick = closeSpotlight;
      var doFlip = function () {
        var wrap = spot.querySelector('#m-kas-spot-card');
        var fl = wrap ? wrap.querySelector('.m-per-prev-flip') : null;
        if (!fl) return;
        spotState.flipped = !spotState.flipped;
        fl.classList.toggle('is-flipped', spotState.flipped);
        var lbl = spot.querySelector('#m-kas-spot-flip span');
        if (lbl) lbl.textContent = spotState.flipped ? 'Lihat Depan' : 'Balik Kartu';
      };
      spot.querySelector('#m-kas-spot-flip').onclick = doFlip;
      spot.querySelector('#m-kas-spot-card').addEventListener('click', function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('.m-kas-card-switch')) {
          ev.stopPropagation();
          toggleCardActive(spotState.cardId);
          var c = yearCards(curYear()).find(function (x) { return String(x.id) === String(spotState.cardId); });
          if (c) decorateCardFace(spot.querySelector('#m-kas-spot-card'), c, { withSwitch: true, flipped: spotState.flipped });
          return;
        }
        doFlip();
      });
    }
    return spot;
  }

  function closeSpotlight() {
    var spot = document.querySelector('#mobile-app-shell #m-kas-spotlight');
    if (!spot) return;
    spot.classList.remove('is-open');
    spot.hidden = true;
    spotState.open = false;
  }

  function openCardSpotlight(cardId) {
    var c = yearCards(curYear()).find(function (x) { return String(x.id) === String(cardId); });
    if (!c) return;
    var spot = ensureSpotlightHost();
    if (!spot) return;
    spotState = { open: true, cardId: c.id, flipped: false };
    decorateCardFace(spot.querySelector('#m-kas-spot-card'), c, { withSwitch: true, flipped: false });
    var lbl = spot.querySelector('#m-kas-spot-flip span');
    if (lbl) lbl.textContent = 'Balik Kartu';
    syncCardPrivacyUi();
    spot.hidden = false;
    void spot.offsetWidth;
    spot.classList.add('is-open');
  }

  function toggleCardActive(cardId) {
    var yr = curYear();
    var list = yearCards(yr);
    var c = list.find(function (x) { return String(x.id) === String(cardId); });
    if (!c) return;
    c.active = !cardActive(c);
    saveCardsForYear(yr, list);
    if (typeof renderAll === 'function') renderAll();
    else renderWalletStack();
  }

  /* ---------------- 3. Apple Wallet Stack & Swipe ---------------- */
  function renderWalletStack() {
    if (!isMobShell()) return;
    var pane = document.querySelector('#mobile-app-shell #m-kas-pane-cards');
    if (!pane) return;
    var yr = curYear();
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(yr);
    var inactive = cards.filter(function (c) { return !cardActive(c); });
    var active = cards.filter(cardActive);
    var defaultOrder = inactive.concat(active);

    var byId = {};
    cards.forEach(function (c) { byId[String(c.id)] = c; });
    if (stackOrderYear !== yr || !stackOrderIds.length) {
      stackOrderYear = yr;
      stackOrderIds = defaultOrder.map(function (c) { return String(c.id); });
    } else {
      var rec = stackOrderIds.filter(function (id) { return Object.prototype.hasOwnProperty.call(byId, id); });
      var seen = {};
      rec.forEach(function (id) { seen[id] = true; });
      defaultOrder.forEach(function (c) {
        var cid = String(c.id);
        if (!seen[cid]) { seen[cid] = true; if (cardActive(c)) rec.push(cid); else rec.unshift(cid); }
      });
      stackOrderIds = rec;
    }
    var ordered = stackOrderIds.map(function (id) { return byId[id]; }).filter(Boolean);

    var cntEl = document.querySelector('#mobile-app-shell #m-kas-card-cnt');
    var totEl = document.querySelector('#mobile-app-shell #m-kas-active-total');
    var cardsSum = active.reduce(function (sum, c) { return sum + curBal(c, yr, P); }, 0);
    var activeTotal = (P && typeof kasBal === 'function') ? kasBal(P).bal : cardsSum;
    if (cntEl) cntEl.textContent = String(cards.length);
    if (totEl) totEl.textContent = fmtRpC(activeTotal);

    // Sync debt badge
    var debtBadge = document.querySelector('#mobile-app-shell #m-kas-debt-badge');
    if (debtBadge && P && typeof debtStatusMap === 'function') {
      var dMap = debtStatusMap(P);
      var cnt = Object.keys(dMap).filter(function (k) { return dMap[k].sisaU > 0 || dMap[k].sisaP > 0; }).length;
      debtBadge.textContent = String(cnt);
      debtBadge.hidden = cnt <= 0;
    }

    var emptyBox = pane.querySelector('#m-kas-cards-empty');
    var readyBox = pane.querySelector('#m-kas-cards-ready');
    var stackEl = pane.querySelector('#m-kas-wallet-stack');
    if (emptyBox) emptyBox.hidden = ordered.length > 0;
    if (readyBox) readyBox.hidden = ordered.length === 0;
    if (!stackEl) return;

    var peek = ordered.length >= 5 ? 52 : (ordered.length === 4 ? 58 : 64);
    stackEl.style.setProperty('--stack-peek', peek + 'px');
    stackEl.innerHTML = '';
    ordered.forEach(function (item, idx) {
      var isFront = idx === ordered.length - 1;
      var el = document.createElement('div');
      el.className = 'm-kas-stack-item' + (isFront ? ' is-front' : '');
      el.setAttribute('role', 'listitem');
      el.setAttribute('tabindex', '0');
      el.dataset.cardId = item.id;
      el.style.setProperty('--stack-idx', String(idx + 1));
      el.style.setProperty('--stack-depth', String(ordered.length - 1 - idx));
      decorateCardFace(el, item, { withSwitch: isFront, flipped: false });
      stackEl.appendChild(el);
    });

    if (!stackEl.dataset.rkStackBound) {
      stackEl.dataset.rkStackBound = '1';
      var drag = null;
      function detach() {
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onEnd, true);
        window.removeEventListener('pointercancel', onEnd, true);
      }
      function onMove(ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        drag.dx = ev.clientX - drag.sx;
        drag.dy = ev.clientY - drag.sy;
        if (!drag.locked) {
          if (Math.abs(drag.dx) > 10 && Math.abs(drag.dx) > Math.abs(drag.dy) * 1.2) {
            drag.locked = 'x';
            stackEl.classList.add('is-swiping');
          } else if (Math.abs(drag.dy) > 12 && Math.abs(drag.dy) >= Math.abs(drag.dx)) {
            detach(); drag = null; return;
          }
        }
        if (drag && drag.locked === 'x' && drag.frontEl) {
          var clamped = Math.max(-185, Math.min(185, drag.dx));
          drag.frontEl.style.transform = 'translateX(' + clamped + 'px) rotate(' + (clamped * 0.025).toFixed(2) + 'deg)';
        }
      }
      function onEnd(ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        var cur = drag; drag = null; detach();
        stackEl.classList.remove('is-swiping');
        if (cur.locked !== 'x') { if (cur.frontEl) cur.frontEl.style.transform = ''; return; }
        stackSuppressClickUntil = Date.now() + 240;
        if (ev.type !== 'pointercancel' && cur.dx <= -44 && stackOrderIds.length > 1) {
          clearTimeout(stackAnimTimer);
          stackAnimTimer = setTimeout(function () {
            stackAnimTimer = 0;
            stackOrderIds.unshift(stackOrderIds.pop());
            renderWalletStack();
          }, 120);
          return;
        }
        if (ev.type !== 'pointercancel' && cur.dx >= 44 && stackOrderIds.length > 1) {
          stackOrderIds.push(stackOrderIds.shift());
          renderWalletStack();
          return;
        }
        if (cur.frontEl) cur.frontEl.style.transform = '';
      }
      stackEl.addEventListener('pointerdown', function (ev) {
        if (stackOrderIds.length <= 1) return;
        if (ev.target && ev.target.closest && ev.target.closest('.m-kas-card-switch')) return;
        var frontEl = stackEl.querySelector('.m-kas-stack-item.is-front');
        if (!frontEl) return;
        detach();
        drag = { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, dx: 0, dy: 0, locked: null, frontEl: frontEl };
        window.addEventListener('pointermove', onMove, true);
        window.addEventListener('pointerup', onEnd, true);
        window.addEventListener('pointercancel', onEnd, true);
      });
      stackEl.addEventListener('click', function (ev) {
        if (Date.now() < stackSuppressClickUntil) { ev.preventDefault(); ev.stopPropagation(); return; }
        var sw = ev.target && ev.target.closest ? ev.target.closest('.m-kas-card-switch') : null;
        var item = ev.target && ev.target.closest ? ev.target.closest('.m-kas-stack-item') : null;
        if (!item) return;
        if (sw) { ev.stopPropagation(); toggleCardActive(item.dataset.cardId); return; }
        openCardSpotlight(item.dataset.cardId);
      });
    }

    var addFirst = pane.querySelector('#m-kas-manage-cards');
    if (addFirst && !addFirst.dataset.rkBound) {
      addFirst.dataset.rkBound = '1';
      addFirst.addEventListener('click', function () { openApkFsSaldoKartu(); });
    }
    syncCardPrivacyUi();
  }

  /* ---------------- 4. Statistik Inline (Heatmap Merah / Biru, Tahun Terkunci) ---------------- */
  function syncStatsYear() {
    var yr = curYear();
    if (statsYearSynced !== yr) {
      statsYearSynced = yr;
      statsState.year = yr;
      var td = typeof todayISO === 'function' ? todayISO() : '';
      statsState.month = (td && +td.slice(0, 4) === yr) ? (+td.slice(5, 7) - 1) : (typeof smEff === 'function' ? smEff() : 11);
    }
  }

  function heatmapLevel(amt, maxAmt) {
    if (!(amt > 0) || !(maxAmt > 0)) return 0;
    var r = amt / maxAmt;
    if (r >= 0.75) return 4;
    if (r >= 0.45) return 3;
    if (r >= 0.2) return 2;
    return 1;
  }

  function ensureStatsSheets() {
    var ms = getMobShell();
    if (!ms) return;
    if (!ms.querySelector('#m-sheet-stats-flt')) {
      var flt = document.createElement('div');
      flt.id = 'm-sheet-stats-flt';
      flt.className = 'modal-backdrop';
      flt.setAttribute('role', 'dialog');
      flt.setAttribute('aria-modal', 'true');
      flt.innerHTML = '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><strong class="card-title">Filter Statistik</strong><button type="button" class="btn btn-secondary btn-sm" id="m-fss-flt-close">Tutup</button></div>' +
        '<div class="ms-body" id="m-fss-flt-body" style="gap:12px"></div>' +
        '<div class="ms-foot"><button type="button" class="btn btn-primary" id="m-fss-flt-apply" style="width:100%">Terapkan</button></div></div>';
      ms.appendChild(flt);
      flt.addEventListener('click', function (ev) { if (ev.target === flt || ev.target.closest('#m-fss-flt-close')) flt.classList.remove('open'); });
    }
    if (!ms.querySelector('#m-sheet-stats-day')) {
      var day = document.createElement('div');
      day.id = 'm-sheet-stats-day';
      day.className = 'modal-backdrop';
      day.setAttribute('role', 'dialog');
      day.setAttribute('aria-modal', 'true');
      day.innerHTML = '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><strong class="card-title" id="m-fss-day-title">Aktivitas Harian</strong><button type="button" class="btn btn-secondary btn-sm" id="m-fss-day-close">Tutup</button></div>' +
        '<div class="ms-body" id="m-fss-day-body" style="gap:8px"></div></div>';
      ms.appendChild(day);
      day.addEventListener('click', function (ev) { if (ev.target === day || ev.target.closest('#m-fss-day-close')) day.classList.remove('open'); });
    }
  }

  function openStatsFilterSheet() {
    ensureStatsSheets();
    var sh = document.querySelector('#mobile-app-shell #m-sheet-stats-flt');
    if (!sh) return;
    var body = sh.querySelector('#m-fss-flt-body');
    var cards = yearCards(statsState.year);
    var draftDir = statsState.dir;
    var draftCard = statsState.cardId;

    function paint() {
      body.innerHTML =
        '<div class="field"><span class="field-label">Jenis Transaksi</span>' +
          '<div class="seg" style="width:100%">' +
            '<button type="button" class="seg-btn' + (draftDir === '-' ? ' active' : '') + '" data-fss-dir="-" style="flex:1">Pengeluaran</button>' +
            '<button type="button" class="seg-btn' + (draftDir === '+' ? ' active' : '') + '" data-fss-dir="+" style="flex:1">Pemasukan</button>' +
          '</div></div>' +
        '<div class="field"><span class="field-label">Sumber Kartu</span>' +
          '<div class="stack" style="gap:6px">' +
            '<button type="button" class="list-row' + (draftCard === 'all' ? ' active' : '') + '" data-fss-card="all"><span>Semua Kartu</span></button>' +
            cards.map(function (c) {
              return '<button type="button" class="list-row' + (String(draftCard) === String(c.id) ? ' active' : '') + '" data-fss-card="' + escC(c.id) + '"><span>' + escC(c.alias || c.bank) + '</span></button>';
            }).join('') +
          '</div></div>';
      body.querySelectorAll('[data-fss-dir]').forEach(function (b) {
        b.onclick = function () { draftDir = b.getAttribute('data-fss-dir'); statsState.dir = draftDir; paint(); renderStatsPane(); };
      });
      body.querySelectorAll('[data-fss-card]').forEach(function (b) {
        b.onclick = function () { draftCard = b.getAttribute('data-fss-card'); statsState.cardId = draftCard; paint(); renderStatsPane(); };
      });
    }
    paint();
    sh.querySelector('#m-fss-flt-apply').onclick = function () {
      statsState.dir = draftDir;
      statsState.cardId = draftCard;
      sh.classList.remove('open');
      renderStatsPane();
    };
    sh.classList.add('open');
  }

  function renderStatsPane() {
    if (!isMobShell()) return;
    var pane = document.querySelector('#mobile-app-shell #m-kas-pane-stats');
    if (!pane) return;
    syncStatsYear();
    ensureStatsSheets();

    var y = statsState.year;
    var m = statsState.month;
    var ymPrefix = y + '-' + String(m + 1).padStart(2, '0');
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var isOut = statsState.dir === '-';
    var dirCls = isOut ? 'is-out' : 'is-in';
    var dirLbl = isOut ? 'Pengeluaran' : 'Pemasukan';
    var cards = yearCards(y);
    var cardObj = statsState.cardId === 'all' ? null : cards.find(function (c) { return String(c.id) === String(statsState.cardId); });
    var cardLbl = cardObj ? (cardObj.alias || cardObj.bank) : 'Semua Kartu';

    var dayTotals = {};
    var dayCounts = {};
    var dayTxs = {};
    var catTotals = {};
    var grandTotal = 0;
    var txCount = 0;
    var maxDayAmt = 0;

    var allCatTotals = {};
    var allGrandTotal = 0;
    var txCountAll = 0;
    var rawMonthTxs = [];

    if (P && Array.isArray(P.tx)) {
      P.tx.forEach(function (tx) {
        if (!tx || String(tx.d || '').slice(0, 7) !== ymPrefix) return;
        if (tx.cat === 'Penyesuaian saldo') return;
        if (typeof rkResolveTransferInfo === 'function' && rkResolveTransferInfo(tx, y).isTrf) return;
        if (tx.t !== statsState.dir) return;
        if (statsState.cardId !== 'all' && String(tx.cardId || '') !== String(statsState.cardId)) return;
        var amt = Math.max(0, Math.round(+tx.amt || 0));
        var cat = tx.cat || 'Lainnya';
        allGrandTotal += amt;
        txCountAll++;
        allCatTotals[cat] = (allCatTotals[cat] || 0) + amt;
        rawMonthTxs.push(tx);
      });
    }

    var catRows = Object.keys(allCatTotals).map(function (c) {
      return { cat: c, amt: allCatTotals[c], pct: allGrandTotal > 0 ? Math.round((allCatTotals[c] / allGrandTotal) * 100) : 0 };
    }).sort(function (a, b) { return b.amt - a.amt; });

    if (statsState.selectedCat && !allCatTotals[statsState.selectedCat]) statsState.selectedCat = null;
    var selCat = statsState.selectedCat;
    var activeTxs = selCat ? rawMonthTxs.filter(function (tx) { return (tx.cat || 'Lainnya') === selCat; }) : rawMonthTxs;
    var heroTotal = selCat ? (allCatTotals[selCat] || 0) : allGrandTotal;
    var heroCatCount = selCat ? 1 : catRows.length;

    activeTxs.forEach(function (tx) {
      var amt = Math.max(0, Math.round(+tx.amt || 0));
      var dKey = String(tx.d).slice(0, 10);
      dayTotals[dKey] = (dayTotals[dKey] || 0) + amt;
      dayCounts[dKey] = (dayCounts[dKey] || 0) + 1;
      dayTxs[dKey] = dayTxs[dKey] || [];
      dayTxs[dKey].push(tx);
      if (dayTotals[dKey] > maxDayAmt) maxDayAmt = dayTotals[dKey];
    });

    var isFiltered = !isOut || statsState.cardId !== 'all';
    var stackBarHtml = allGrandTotal > 0
      ? '<div class="m-fss-stack-bar" role="group" aria-label="Proporsi kategori">' +
          catRows.map(function (r, idx) {
            var col = STAT_COLORS[idx % STAT_COLORS.length];
            var muted = selCat && selCat !== r.cat ? ' is-muted' : '';
            return '<button type="button" data-stat-cat="' + escC(r.cat) + '" class="m-fss-seg' + muted + '" style="flex:' + Math.max(1, r.amt) + ' 1 0%;background:' + col + '" title="' + escC(r.cat + ': ' + fmtRpC(r.amt)) + '" aria-label="Sorot kategori ' + escC(r.cat) + '"></button>';
          }).join('') +
        '</div>'
      : '<div class="m-fss-stack-empty" aria-hidden="true"></div>';

    var firstDowMon0 = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
    var gridStartMs = Date.UTC(y, m, 1 - firstDowMon0);
    var cells = [];
    for (var ci = 0; ci < 42; ci++) {
      var dt = new Date(gridStartMs + ci * 86400000);
      var cy = dt.getUTCFullYear();
      var cm = dt.getUTCMonth();
      var cd = dt.getUTCDate();
      if (cy !== y || cm !== m) {
        cells.push('<div class="m-fss-hm-cell is-outside" aria-hidden="true">' + cd + '</div>');
      } else {
        var iso = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(cd).padStart(2, '0');
        var amtD = dayTotals[iso] || 0;
        var cntD = dayCounts[iso] || 0;
        if (cntD > 0) {
          var lvl = heatmapLevel(amtD, maxDayAmt);
          cells.push(
            '<button type="button" class="m-fss-hm-cell rk-hm-cell is-active-cell ' + dirCls + ' lvl-' + lvl + '" data-hm-day="' + iso + '" aria-label="Tanggal ' + cd + ': ' + cntD + ' transaksi, total ' + escC(fmtRpC(amtD)) + '">' +
              '<span>' + cd + '</span>' +
              '<span class="m-fss-hm-cnt">' + cntD + '</span>' +
            '</button>'
          );
        } else {
          cells.push('<div class="m-fss-hm-cell is-empty">' + cd + '</div>');
        }
      }
    }

    var catListHtml = catRows.length
      ? catRows.map(function (r, idx) {
          var col = STAT_COLORS[idx % STAT_COLORS.length];
          var pctRaw = allGrandTotal > 0 ? (r.amt / allGrandTotal) * 100 : 0;
          var pctTxt = pctRaw < 1 ? '&lt;1%' : Math.round(pctRaw) + '%';
          var isSel = !!(selCat && selCat === r.cat);
          var isDim = !!(selCat && !isSel);
          return '<button type="button" class="m-fss-cat-row' + (isDim ? ' is-dimmed' : '') + '" data-stat-cat="' + escC(r.cat) + '" aria-pressed="' + (isSel ? 'true' : 'false') + '">' +
            '<span class="m-fss-cat-left">' +
              '<span class="m-fss-cat-dot" aria-hidden="true" style="background:' + col + '"></span>' +
              '<span class="m-fss-cat-pct">' + pctTxt + '</span>' +
              '<span class="m-fss-cat-name">' + escC(r.cat) + '</span>' +
            '</span>' +
            '<span class="m-fss-cat-amt pv">' + escC(fmtRpC(r.amt)) + '</span>' +
          '</button>';
        }).join('')
      : '<p class="m-fss-cat-empty">Belum ada transaksi ' + escC(dirLbl.toLowerCase()) + ' di bulan ini.</p>';

    pane.innerHTML =
      '<div id="m-fs-stats" class="is-inline"><div class="m-fss-v2" id="m-fss-v2">' +
        '<div class="m-fss-top-ctrl">' +
          '<div></div>' +
          '<div class="m-fss-mnav" aria-label="Navigasi bulan statistik">' +
            '<button type="button" class="m-fss-mnav-btn" id="m-fss-prev-m" aria-label="Bulan sebelumnya"' + (m <= 0 ? ' disabled aria-disabled="true"' : '') + '>' + PREV_SVG + '</button>' +
            '<span class="m-fss-mnav-lbl" id="m-fss-period-lbl">' + escC(SHORT_MON[m].toUpperCase() + ' ' + y) + '</span>' +
            '<button type="button" class="m-fss-mnav-btn m-fss-next-m" id="m-fss-next-m" aria-label="Bulan berikutnya"' + (m >= 11 ? ' disabled aria-disabled="true"' : '') + '>' + NEXT_SVG + '</button>' +
          '</div>' +
          '<button type="button" id="m-fss-filter-btn" class="' + (isFiltered ? 'is-filtered' : '') + '" aria-haspopup="dialog" aria-expanded="false">' +
            FILTER_SVG + '<span>Filter</span>' +
            '<span class="m-fss-fdot" id="m-fss-filter-dot"' + (isFiltered ? '' : ' hidden') + ' aria-hidden="true"></span>' +
          '</button>' +
        '</div>' +
        '<div class="m-fss-hero">' +
          '<div class="m-fss-hero-top">' +
            '<div class="m-fss-hero-amt pv" id="m-fss-hero-amt">' + escC(fmtRpC(heroTotal)) + '</div>' +
            '<div class="m-fss-hero-meta">' +
              '<span><strong class="m-fss-dir-tag ' + dirCls + '">' + escC(dirLbl) + '</strong> · ' + escC(cardLbl) + ' · ' + (selCat ? activeTxs.length : txCountAll) + ' transaksi · ' + heroCatCount + ' kategori</span>' +
              (selCat ? '<button type="button" id="m-fss-clear-cat">Reset · ' + escC(selCat) + ' ✕</button>' : '') +
            '</div>' +
          '</div>' +
          stackBarHtml +
        '</div>' +
        '<section class="m-fss-hm-card" aria-label="Kalender Aktivitas">' +
          '<div class="m-fss-hm-head">' +
            '<span class="m-fss-hm-title">KALENDER AKTIVITAS</span>' +
            '<div class="m-fss-hm-leg" aria-hidden="true">' +
              '<span>Tipis</span>' +
              '<span class="m-fss-hm-sq is-zero"></span>' +
              '<span class="m-fss-hm-sq ' + dirCls + ' lvl-1"></span>' +
              '<span class="m-fss-hm-sq ' + dirCls + ' lvl-2"></span>' +
              '<span class="m-fss-hm-sq ' + dirCls + ' lvl-3"></span>' +
              '<span class="m-fss-hm-sq ' + dirCls + ' lvl-4"></span>' +
              '<span>Padat</span>' +
            '</div>' +
          '</div>' +
          '<div class="m-fss-hm-dow">' + DOW_MON.map(function (dw) { return '<div>' + dw + '</div>'; }).join('') + '</div>' +
          '<div class="m-fss-hm-grid rk-hm-grid" role="grid" aria-label="Kalender aktivitas bulanan">' + cells.join('') + '</div>' +
        '</section>' +
        '<section class="m-fss-cat-card" aria-label="Rincian Kategori">' + catListHtml + '</section>' +
      '</div></div>';

    var prevB = pane.querySelector('#m-fss-prev-m');
    var nextB = pane.querySelector('#m-fss-next-m');
    if (prevB) prevB.onclick = function () { if (statsState.month > 0) { statsState.month--; renderStatsPane(); } };
    if (nextB) nextB.onclick = function () { if (statsState.month < 11) { statsState.month++; renderStatsPane(); } };
    var fltB = pane.querySelector('#m-fss-filter-btn');
    if (fltB) fltB.onclick = openStatsFilterSheet;
    var clrB = pane.querySelector('#m-fss-clear-cat');
    if (clrB) clrB.onclick = function () { statsState.selectedCat = null; renderStatsPane(); };
    pane.querySelectorAll('[data-stat-cat]').forEach(function (btn) {
      btn.onclick = function () {
        var c = btn.getAttribute('data-stat-cat');
        statsState.selectedCat = (statsState.selectedCat === c) ? null : c;
        renderStatsPane();
      };
    });

    pane.querySelectorAll('[data-hm-day]').forEach(function (btn) {
      btn.onclick = function () {
        var iso = btn.getAttribute('data-hm-day');
        var list = dayTxs[iso] || [];
        var sh = document.querySelector('#mobile-app-shell #m-sheet-stats-day');
        if (!sh) return;
        sh.querySelector('#m-fss-day-title').textContent = parseInt(iso.slice(8, 10), 10) + ' ' + FULL_MON[m] + ' ' + y;
        sh.querySelector('#m-fss-day-body').innerHTML = list.length
          ? list.map(function (tx) {
              return '<div class="list-row" style="justify-content:space-between">' +
                '<span style="display:flex;align-items:center;gap:8px;min-width:0">' + softCat(tx.cat, 28) +
                '<span style="font-size:0.82rem;font-weight:700">' + escC(tx.note || tx.cat) + '</span></span>' +
                '<strong class="mono pv">' + escC(fmtRpC(tx.amt)) + '</strong></div>';
            }).join('')
          : '<div style="text-align:center;color:var(--text-muted);font-size:0.8rem;padding:10px">Tidak ada transaksi pada tanggal ini.</div>';
        sh.classList.add('open');
      };
    });
  }

  /* ---------------- 5. Pindah Saldo, Semua Riwayat & Utang Sheet ---------------- */
  function openTransferSheet() {
    if (typeof window.rkOpenApkTransfer === 'function') {
      window.rkOpenApkTransfer();
      return;
    }
    if (typeof showMobToast === 'function') showMobToast('Layar pindah saldo belum siap');
  }

  function histDateFilterShortLabel() {
    var m = histState.dateMode || 'all';
    if (m === 'today') return 'Hari ini';
    if (m === '7d') return '7 Hari Terakhir';
    if (m === 'this_month') return 'Bulan ini';
    if (m === 'month' && histState.dateYm) {
      var p = histState.dateYm.split('-');
      return (SHORT_MON[parseInt(p[1], 10) - 1] || '') + ' ' + p[0];
    }
    if (m === 'date' && histState.dateIso) {
      var dp = histState.dateIso.split('-');
      return parseInt(dp[2], 10) + ' ' + (SHORT_MON[parseInt(dp[1], 10) - 1] || '') + ' ' + dp[0];
    }
    return 'Semua Tanggal';
  }

  function histMatchesDateFilter(tx) {
    var m = histState.dateMode || 'all';
    if (m === 'all') return true;
    var d = String((tx && tx.d) || '').slice(0, 10);
    if (!d) return false;
    var td = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    if (m === 'today') return d === td;
    if (m === '7d') {
      var lo = typeof addDaysISO === 'function' ? addDaysISO(td, -6) : td;
      return d >= lo && d <= td;
    }
    if (m === 'this_month') return d.slice(0, 7) === td.slice(0, 7);
    if (m === 'month') return !histState.dateYm || d.slice(0, 7) === histState.dateYm;
    if (m === 'date') return !histState.dateIso || d === histState.dateIso;
    return true;
  }

  function histMatchesDirFilter(tx, dir) {
    if (!dir || dir === 'all') return true;
    var trf = typeof rkResolveTransferInfo === 'function' ? rkResolveTransferInfo(tx, curYear()) : { isTrf: false, isFee: false };
    if (dir === 'transfer') return !!(trf.isTrf || trf.isFee);
    if (dir === 'utang') return !!(tx.debt && (tx.debtKind === 'utang' || tx.debtKind === 'bayar-utang' || /utang/i.test(tx.cat || '')));
    if (dir === 'piutang') return !!(tx.debt && (tx.debtKind === 'piutang' || tx.debtKind === 'bayar-piutang' || /piutang/i.test(tx.cat || '')));
    if (trf.isTrf) return false;
    return tx.t === dir;
  }

  function gatherHistCats() {
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var set = {};
    var yrStr = String(curYear());
    if (P && Array.isArray(P.tx)) {
      P.tx.forEach(function (x) {
        if (x && String(x.d || '').slice(0, 4) === yrStr && x.cat) set[x.cat] = true;
      });
    }
    ['Makan & Minum', 'Belanja', 'Transportasi', 'Tagihan rutin', 'Hiburan', 'Kesehatan', 'Gaji', 'Investasi', 'Pindah Saldo', 'Lainnya'].forEach(function (c) { set[c] = true; });
    return Object.keys(set).sort();
  }

  function ensureAllHistoryHosts() {
    var ms = getMobShell();
    if (!ms) return null;
    var host = ms.querySelector('#m-fs-all-hist');
    if (!host) {
      host = document.createElement('div');
      host.id = 'm-fs-all-hist';
      host.className = 'm-fs-view';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-labelledby', 'm-fsah-title');
      host.innerHTML =
        '<div class="m-fsn-shell">' +
          '<header class="m-fsn-hd">' +
            '<button type="button" class="m-fsn-back" id="m-fsah-back" aria-label="Kembali">' + BACK_SVG + '</button>' +
            '<h2 class="m-fsn-title" id="m-fsah-title">Semua Riwayat</h2>' +
            '<span class="m-fsah-cnt pv" id="m-fsah-cnt">0</span>' +
          '</header>' +
          '<div class="m-fsah-top">' +
            '<div class="m-fsah-ctrl-row">' +
              '<div class="m-fsah-search-slot" id="m-fsah-search-slot">' +
                '<input class="input" id="m-ah-search" type="search" placeholder="Cari transaksi..." autocomplete="off">' +
              '</div>' +
              '<button type="button" class="m-fsah-date-btn" id="m-fsah-date-btn" aria-label="Filter tanggal" aria-haspopup="dialog">' +
                CAL_BTN_SVG_K +
                '<span class="m-fss-fdot" id="m-fsah-date-dot" hidden aria-hidden="true"></span>' +
              '</button>' +
              '<button type="button" class="m-fsah-flt-btn" id="m-fsah-flt-btn" aria-haspopup="dialog">' +
                FILTER_SVG +
                '<span>Filter</span>' +
                '<span class="m-fsah-flt-cnt" id="m-fsah-flt-cnt" hidden>0</span>' +
              '</button>' +
            '</div>' +
            '<div class="m-fsah-chips" id="m-fsah-chips" hidden></div>' +
          '</div>' +
          '<div class="m-fsah-body" id="m-fsah-body"><div id="m-ah-list"></div></div>' +
        '</div>';
      ms.appendChild(host);
    }

    var fltSheet = ms.querySelector('#m-sheet-hist-flt');
    if (!fltSheet) {
      fltSheet = document.createElement('div');
      fltSheet.className = 'modal-backdrop';
      fltSheet.id = 'm-sheet-hist-flt';
      fltSheet.setAttribute('role', 'dialog');
      fltSheet.setAttribute('aria-modal', 'true');
      fltSheet.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title">Filter Riwayat</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-hf-close" aria-label="Tutup">' + CLOSE_SVG_K + '</button></div>' +
        '<div class="ms-body m-ssf-body">' +
          '<div class="m-ssf-group"><div class="m-ssf-lbl">Kartu</div>' +
            '<button type="button" class="m-ssf-pick-btn" id="m-hf-pick-card" aria-haspopup="dialog">' +
              '<span class="m-ssf-pick-copy"><span class="m-ssf-pick-title" id="m-hf-card-val">Semua Kartu</span><span class="m-ssf-pick-sub" id="m-hf-card-sub">Gabungan seluruh kartu</span></span>' +
              '<span class="m-ssf-chev" aria-hidden="true">' + CHEV_SVG + '</span></button></div>' +
          '<div class="m-ssf-group"><div class="m-ssf-lbl">Kategori</div>' +
            '<button type="button" class="m-ssf-pick-btn" id="m-hf-pick-cat" aria-haspopup="dialog">' +
              '<span class="m-ssf-pick-copy"><span class="m-ssf-pick-title" id="m-hf-cat-val">Semua Kategori</span><span class="m-ssf-pick-sub" id="m-hf-cat-sub">Seluruh kategori transaksi</span></span>' +
              '<span class="m-ssf-chev" aria-hidden="true">' + CHEV_SVG + '</span></button></div>' +
          '<div class="m-ssf-group"><div class="m-ssf-lbl">Arah Transaksi</div>' +
            '<div class="m-hf-dir-grid" role="group" aria-label="Arah Transaksi">' +
              '<button type="button" class="m-hf-dir-btn" data-hfdir="all">Semua</button>' +
              '<button type="button" class="m-hf-dir-btn" data-hfdir="+">Masuk</button>' +
              '<button type="button" class="m-hf-dir-btn" data-hfdir="-">Keluar</button>' +
              '<button type="button" class="m-hf-dir-btn" data-hfdir="transfer">Pindah Saldo</button>' +
              '<button type="button" class="m-hf-dir-btn" data-hfdir="utang">Utang</button>' +
              '<button type="button" class="m-hf-dir-btn" data-hfdir="piutang">Piutang</button>' +
            '</div></div>' +
        '</div>' +
        '<div class="m-ssf-foot">' +
          '<button type="button" class="m-ssf-btn is-sec" id="m-hf-reset">Reset</button>' +
          '<button type="button" class="m-ssf-btn is-pri" id="m-hf-apply">Terapkan</button>' +
        '</div></div>';
      ms.appendChild(fltSheet);
    }

    var subSheet = ms.querySelector('#m-sheet-hist-sub');
    if (!subSheet) {
      subSheet = document.createElement('div');
      subSheet.className = 'modal-backdrop';
      subSheet.id = 'm-sheet-hist-sub';
      subSheet.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><button type="button" class="m-fsb-ico-sm" id="m-hs-back" aria-label="Kembali">' + BACK_SVG + '</button>' +
        '<div class="ms-title" id="m-hs-title">Pilih</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-hs-close" aria-label="Tutup">' + CLOSE_SVG_K + '</button></div>' +
        '<div class="ms-body m-sss-body"><div class="m-sss-list" id="m-hs-list"></div></div></div>';
      ms.appendChild(subSheet);
    }

    var dateSheet = ms.querySelector('#m-sheet-hist-date');
    if (!dateSheet) {
      dateSheet = document.createElement('div');
      dateSheet.className = 'modal-backdrop';
      dateSheet.id = 'm-sheet-hist-date';
      dateSheet.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title">Filter Tanggal</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-hd-close" aria-label="Tutup">' + CLOSE_SVG_K + '</button></div>' +
        '<div class="ms-body m-ssf-body">' +
          '<div class="m-ssf-group"><div class="m-ssf-lbl">Pintasan Cepat</div>' +
            '<div class="m-hd-quick-grid">' +
              '<button type="button" class="m-hd-qbtn" data-hdm="all">Semua Tanggal</button>' +
              '<button type="button" class="m-hd-qbtn" data-hdm="today">Hari ini</button>' +
              '<button type="button" class="m-hd-qbtn" data-hdm="7d">7 Hari Terakhir</button>' +
              '<button type="button" class="m-hd-qbtn" data-hdm="this_month">Bulan ini</button>' +
            '</div></div>' +
          '<div class="m-ssf-group"><div class="m-ssf-lbl">Rentang Khusus</div>' +
            '<button type="button" class="m-ssf-pick-btn" id="m-hd-pick-month">' +
              '<span class="m-ssf-pick-copy"><span class="m-ssf-pick-title" id="m-hd-month-val">Pilih Bulan Tertentu</span><span class="m-ssf-pick-sub" id="m-hd-month-sub">Bulan tahun berjalan</span></span>' +
              '<span class="m-ssf-chev">' + CHEV_SVG + '</span></button>' +
            '<button type="button" class="m-ssf-pick-btn" id="m-hd-pick-date">' +
              '<span class="m-ssf-pick-copy"><span class="m-ssf-pick-title" id="m-hd-date-val">Pilih Tanggal Spesifik</span><span class="m-ssf-pick-sub">Gunakan pemilih tanggal</span></span>' +
              '<span class="m-ssf-chev">' + CHEV_SVG + '</span></button></div>' +
          '<button type="button" class="m-hd-reset-btn" id="m-hd-reset" hidden>Reset ke Semua Tanggal</button>' +
        '</div></div>';
      ms.appendChild(dateSheet);
    }

    var dateSub = ms.querySelector('#m-sheet-hist-date-sub');
    if (!dateSub) {
      dateSub = document.createElement('div');
      dateSub.className = 'modal-backdrop';
      dateSub.id = 'm-sheet-hist-date-sub';
      dateSub.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><button type="button" class="m-fsb-ico-sm" id="m-hds-back" aria-label="Kembali">' + BACK_SVG + '</button>' +
        '<div class="ms-title" id="m-hds-title">Pilih Bulan</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-hds-close" aria-label="Tutup">' + CLOSE_SVG_K + '</button></div>' +
        '<div class="ms-body m-sss-body" id="m-hds-body"></div></div>';
      ms.appendChild(dateSub);
    }

    if (!histAllBound || !host.dataset.rkAhBound) {
      histAllBound = true;
      host.dataset.rkAhBound = '1';
      host.querySelector('#m-fsah-back').onclick = closeAllHistoryOverlay;
      host.querySelector('#m-fsah-flt-btn').onclick = function () {
        histDraftFilter = { cardId: histState.cardId, cat: histState.cat, dir: histState.dir };
        renderHistFilterSheet();
        fltSheet.classList.add('open');
      };
      host.querySelector('#m-fsah-date-btn').onclick = function () {
        renderHistDateSheet();
        dateSheet.classList.add('open');
      };
      var sInp = host.querySelector('#m-ah-search');
      if (sInp) {
        sInp.addEventListener('input', function () {
          histState.q = sInp.value || '';
          refreshAllHistoryList();
        });
      }
      var listWrap = host.querySelector('#m-ah-list');
      if (listWrap) {
        listWrap.addEventListener('click', function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest('[data-ah-idx]') : null;
          if (!btn) return;
          var tx = histUnifiedRows[+btn.getAttribute('data-ah-idx')];
          if (tx && typeof window.openApkTxDetail === 'function') window.openApkTxDetail(tx);
        });
      }

      fltSheet.addEventListener('click', function (ev) { if (ev.target === fltSheet) fltSheet.classList.remove('open'); });
      fltSheet.querySelector('#m-hf-close').onclick = function () { fltSheet.classList.remove('open'); };
      fltSheet.querySelector('#m-hf-pick-card').onclick = function () { openHistSubSheet('card'); };
      fltSheet.querySelector('#m-hf-pick-cat').onclick = function () { openHistSubSheet('cat'); };
      fltSheet.querySelectorAll('[data-hfdir]').forEach(function (b) {
        b.onclick = function () { histDraftFilter.dir = b.getAttribute('data-hfdir') || 'all'; renderHistFilterSheet(); };
      });
      fltSheet.querySelector('#m-hf-reset').onclick = function () {
        histDraftFilter = { cardId: 'all', cat: 'all', dir: 'all' };
        histState.cardId = 'all'; histState.cat = 'all'; histState.dir = 'all';
        renderHistFilterSheet();
        refreshAllHistoryList();
      };
      fltSheet.querySelector('#m-hf-apply').onclick = function () {
        histState.cardId = histDraftFilter.cardId;
        histState.cat = histDraftFilter.cat;
        histState.dir = histDraftFilter.dir;
        fltSheet.classList.remove('open');
        refreshAllHistoryList();
      };

      subSheet.addEventListener('click', function (ev) { if (ev.target === subSheet) subSheet.classList.remove('open'); });
      subSheet.querySelector('#m-hs-back').onclick = function () { subSheet.classList.remove('open'); };
      subSheet.querySelector('#m-hs-close').onclick = function () { subSheet.classList.remove('open'); };

      dateSheet.addEventListener('click', function (ev) { if (ev.target === dateSheet) dateSheet.classList.remove('open'); });
      dateSheet.querySelector('#m-hd-close').onclick = function () { dateSheet.classList.remove('open'); };
      dateSheet.querySelectorAll('[data-hdm]').forEach(function (b) {
        b.onclick = function () {
          histState.dateMode = b.getAttribute('data-hdm') || 'all';
          if (histState.dateMode !== 'month') histState.dateYm = '';
          if (histState.dateMode !== 'date') histState.dateIso = '';
          dateSheet.classList.remove('open');
          refreshAllHistoryList();
        };
      });
      dateSheet.querySelector('#m-hd-pick-month').onclick = function () {
        var yrStr = String(curYear());
        dateSub.querySelector('#m-hds-title').textContent = 'Pilih Bulan Tertentu';
        var bEl = dateSub.querySelector('#m-hds-body');
        var rows = [];
        for (var mo = 12; mo >= 1; mo--) {
          var ym = yrStr + '-' + String(mo).padStart(2, '0');
          var on = histState.dateMode === 'month' && histState.dateYm === ym;
          rows.push('<button type="button" class="m-sss-opt' + (on ? ' is-active' : '') + '" data-hds-ym="' + ym + '"><span class="m-sss-opt-copy"><span class="m-sss-opt-title">' + escC(FULL_MON[mo - 1] + ' ' + yrStr) + '</span></span>' + (on ? '<span class="m-sss-chk">✓</span>' : '') + '</button>');
        }
        bEl.innerHTML = '<div class="m-sss-list">' + rows.join('') + '</div>';
        bEl.querySelectorAll('[data-hds-ym]').forEach(function (mb) {
          mb.onclick = function () {
            histState.dateMode = 'month';
            histState.dateYm = mb.getAttribute('data-hds-ym') || '';
            histState.dateIso = '';
            dateSub.classList.remove('open');
            dateSheet.classList.remove('open');
            refreshAllHistoryList();
          };
        });
        dateSub.classList.add('open');
      };
      dateSheet.querySelector('#m-hd-pick-date').onclick = function () {
        if (window.rkApkWheelCal && typeof window.rkApkWheelCal.open === 'function') {
          var yrStr = String(curYear());
          var initIso = (histState.dateMode === 'date' && histState.dateIso) ? histState.dateIso : (typeof todayISO === 'function' && todayISO().slice(0, 4) === yrStr ? todayISO() : yrStr + '-12-19');
          window.rkApkWheelCal.open({
            title: 'Filter Tanggal',
            value: initIso,
            minDate: yrStr + '-01-01',
            maxDate: yrStr + '-12-31',
            onSelect: function (iso) {
              histState.dateMode = 'date';
              histState.dateIso = iso;
              histState.dateYm = '';
              dateSheet.classList.remove('open');
              refreshAllHistoryList();
            }
          });
        }
      };
      dateSheet.querySelector('#m-hd-reset').onclick = function () {
        histState.dateMode = 'all'; histState.dateYm = ''; histState.dateIso = '';
        dateSheet.classList.remove('open');
        refreshAllHistoryList();
      };
      dateSub.addEventListener('click', function (ev) { if (ev.target === dateSub) dateSub.classList.remove('open'); });
      dateSub.querySelector('#m-hds-back').onclick = function () { dateSub.classList.remove('open'); };
      dateSub.querySelector('#m-hds-close').onclick = function () { dateSub.classList.remove('open'); };
    }
    return host;
  }

  function renderHistFilterSheet() {
    var fltSheet = document.querySelector('#mobile-app-shell #m-sheet-hist-flt');
    if (!fltSheet) return;
    var cards = yearCards(curYear());
    var cObj = histDraftFilter.cardId === 'all' ? null : cards.find(function (c) { return String(c.id) === String(histDraftFilter.cardId); });
    fltSheet.querySelector('#m-hf-card-val').textContent = cObj ? (cObj.alias || cObj.bank || 'Kartu Debit') : 'Semua Kartu';
    fltSheet.querySelector('#m-hf-card-sub').textContent = cObj ? fmtCardSubline(cObj) : 'Gabungan seluruh kartu';
    fltSheet.querySelector('#m-hf-cat-val').textContent = histDraftFilter.cat === 'all' ? 'Semua Kategori' : histDraftFilter.cat;
    fltSheet.querySelector('#m-hf-cat-sub').textContent = histDraftFilter.cat === 'all' ? 'Seluruh kategori transaksi' : 'Hanya kategori terpilih';
    fltSheet.querySelectorAll('[data-hfdir]').forEach(function (b) {
      var on = b.getAttribute('data-hfdir') === histDraftFilter.dir;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderHistDateSheet() {
    var s = document.querySelector('#mobile-app-shell #m-sheet-hist-date');
    if (!s) return;
    var m = histState.dateMode || 'all';
    s.querySelectorAll('[data-hdm]').forEach(function (b) {
      var on = b.getAttribute('data-hdm') === m;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var mVal = s.querySelector('#m-hd-month-val');
    var dVal = s.querySelector('#m-hd-date-val');
    if (mVal) mVal.textContent = (m === 'month' && histState.dateYm) ? histDateFilterShortLabel() : 'Pilih Bulan Tertentu';
    if (dVal) dVal.textContent = (m === 'date' && histState.dateIso) ? histDateFilterShortLabel() : 'Pilih Tanggal Spesifik';
    var rst = s.querySelector('#m-hd-reset');
    if (rst) rst.hidden = m === 'all';
  }

  function openHistSubSheet(kind) {
    var sub = document.querySelector('#mobile-app-shell #m-sheet-hist-sub');
    if (!sub) return;
    var listEl = sub.querySelector('#m-hs-list');
    if (kind === 'card') {
      sub.querySelector('#m-hs-title').textContent = 'Pilih Kartu';
      var cards = yearCards(curYear());
      var allOn = histDraftFilter.cardId === 'all';
      listEl.innerHTML =
        '<button type="button" class="m-sss-opt' + (allOn ? ' is-active' : '') + '" data-hs-type="card" data-hs-val="all">' +
          '<span class="m-sss-opt-copy"><span class="m-sss-opt-title">Semua Kartu</span><span class="m-sss-opt-sub">Gabungan seluruh kartu</span></span>' +
          (allOn ? '<span class="m-sss-chk">✓</span>' : '') + '</button>' +
        cards.map(function (c) {
          var on = String(histDraftFilter.cardId) === String(c.id);
          return '<button type="button" class="m-sss-opt' + (on ? ' is-active' : '') + '" data-hs-type="card" data-hs-val="' + escC(c.id) + '">' +
            '<span class="m-sss-opt-copy"><span class="m-sss-opt-title">' + escC(c.alias || c.bank || 'Kartu') + '</span><span class="m-sss-opt-sub">' + escC(fmtCardSubline(c)) + '</span></span>' +
            (on ? '<span class="m-sss-chk">✓</span>' : '') + '</button>';
        }).join('');
    } else {
      sub.querySelector('#m-hs-title').textContent = 'Pilih Kategori';
      var cats = gatherHistCats();
      var allCatOn = histDraftFilter.cat === 'all';
      listEl.innerHTML =
        '<button type="button" class="m-sss-opt' + (allCatOn ? ' is-active' : '') + '" data-hs-type="cat" data-hs-val="all">' +
          '<span class="m-sss-opt-left">' + softCat('Semua Kategori', 28) + '<span class="m-sss-opt-copy"><span class="m-sss-opt-title">Semua Kategori</span></span></span>' +
          (allCatOn ? '<span class="m-sss-chk">✓</span>' : '') + '</button>' +
        cats.map(function (cat) {
          var on = histDraftFilter.cat === cat;
          return '<button type="button" class="m-sss-opt' + (on ? ' is-active' : '') + '" data-hs-type="cat" data-hs-val="' + escC(cat) + '">' +
            '<span class="m-sss-opt-left">' + softCat(cat, 28) + '<span class="m-sss-opt-copy"><span class="m-sss-opt-title">' + escC(cat) + '</span></span></span>' +
            (on ? '<span class="m-sss-chk">✓</span>' : '') + '</button>';
        }).join('');
    }
    listEl.querySelectorAll('.m-sss-opt').forEach(function (b) {
      b.onclick = function () {
        var tp = b.getAttribute('data-hs-type');
        var val = b.getAttribute('data-hs-val') || 'all';
        if (tp === 'card') histDraftFilter.cardId = val;
        else histDraftFilter.cat = val;
        sub.classList.remove('open');
        renderHistFilterSheet();
      };
    });
    sub.classList.add('open');
  }

  function refreshAllHistoryList() {
    var host = ensureAllHistoryHosts();
    if (!host) return;
    var yr = curYear();
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var cards = yearCards(yr);
    var raw = (P && Array.isArray(P.tx))
      ? P.tx.filter(function (x) { return x && String(x.d || '').slice(0, 4) === String(yr); })
          .slice().sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : ((+b.apkRecordedAt || 0) - (+a.apkRecordedAt || 0))); })
      : [];
    var q = String(histState.q || '').trim().toLowerCase();
    var filtered = raw.filter(function (x) {
      if (histState.cardId !== 'all' && String(x.cardId || '') !== String(histState.cardId)) return false;
      if (histState.cat !== 'all' && (x.cat || '') !== histState.cat) return false;
      if (!histMatchesDirFilter(x, histState.dir)) return false;
      if (!histMatchesDateFilter(x)) return false;
      if (q && ((x.note || '') + ' ' + (x.cat || '') + ' ' + (x.debtName || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    // Kolaps pasangan transfer bila melihat semua kartu & tidak memfilter biaya saja
    var seenGids = {};
    histUnifiedRows = filtered.filter(function (tx) {
      var trf = typeof rkResolveTransferInfo === 'function' ? rkResolveTransferInfo(tx, yr) : { isTrf: false, isFee: false };
      if (histState.cardId === 'all' && trf.isFee) return false;
      if (histState.cardId === 'all' && trf.isTrf) {
        if (trf.role === 'in') return false;
        if (trf.groupId) {
          if (seenGids[trf.groupId]) return false;
          seenGids[trf.groupId] = true;
        }
      }
      return true;
    });

    var cntEl = host.querySelector('#m-fsah-cnt');
    if (cntEl) cntEl.textContent = String(histUnifiedRows.length);
    var fltCount = (histState.cardId !== 'all' ? 1 : 0) + (histState.cat !== 'all' ? 1 : 0) + (histState.dir !== 'all' ? 1 : 0);
    var dateActive = (histState.dateMode || 'all') !== 'all';
    var fltBtn = host.querySelector('#m-fsah-flt-btn');
    var fltBadge = host.querySelector('#m-fsah-flt-cnt');
    var dateBtn = host.querySelector('#m-fsah-date-btn');
    var dateDot = host.querySelector('#m-fsah-date-dot');
    if (fltBtn) fltBtn.classList.toggle('is-active', fltCount > 0);
    if (fltBadge) { fltBadge.textContent = String(fltCount); fltBadge.hidden = fltCount <= 0; }
    if (dateBtn) dateBtn.classList.toggle('is-active', dateActive);
    if (dateDot) dateDot.hidden = !dateActive;

    var chipsEl = host.querySelector('#m-fsah-chips');
    if (chipsEl) {
      var chips = [];
      if (histState.cardId !== 'all') {
        var cObj = cards.find(function (c) { return String(c.id) === String(histState.cardId); });
        chips.push({ k: 'card', lbl: cObj ? (cObj.alias || cObj.bank || 'Kartu') : 'Kartu' });
      }
      if (histState.cat !== 'all') chips.push({ k: 'cat', lbl: histState.cat });
      if (histState.dir !== 'all') {
        var dMapL = { '+': 'Masuk', '-': 'Keluar', transfer: 'Pindah Saldo', utang: 'Utang', piutang: 'Piutang' };
        chips.push({ k: 'dir', lbl: dMapL[histState.dir] || histState.dir });
      }
      if (dateActive) chips.push({ k: 'date', lbl: histDateFilterShortLabel() });
      chipsEl.hidden = chips.length === 0;
      chipsEl.innerHTML = chips.map(function (ch) {
        return '<button type="button" class="m-fsah-chip" data-fchip="' + ch.k + '"><span>' + escC(ch.lbl) + '</span><span aria-hidden="true">✕</span></button>';
      }).join('') + (chips.length >= 2 ? '<button type="button" class="m-fsah-chip is-reset" data-fchip="reset">Reset semua</button>' : '');
      chipsEl.querySelectorAll('[data-fchip]').forEach(function (cb) {
        cb.onclick = function () {
          var ck = cb.getAttribute('data-fchip');
          if (ck === 'card') histState.cardId = 'all';
          else if (ck === 'cat') histState.cat = 'all';
          else if (ck === 'dir') histState.dir = 'all';
          else if (ck === 'date') { histState.dateMode = 'all'; histState.dateYm = ''; histState.dateIso = ''; }
          else if (ck === 'reset') { histState.cardId = 'all'; histState.cat = 'all'; histState.dir = 'all'; histState.dateMode = 'all'; histState.dateYm = ''; histState.dateIso = ''; }
          refreshAllHistoryList();
        };
      });
    }

    var listWrap = host.querySelector('#m-ah-list');
    if (!listWrap) return;
    if (!histUnifiedRows.length) {
      listWrap.innerHTML = '<div class="m-fsn-card"><p class="m-kas-card-empty" style="text-align:center;padding:18px;color:var(--text-muted);font-size:0.82rem">' + ((fltCount || dateActive || q) ? 'Tidak ada transaksi yang cocok.' : 'Belum ada transaksi.') + '</p></div>';
      return;
    }
    var groups = {};
    var order = [];
    histUnifiedRows.forEach(function (tx, i) {
      var d = String(tx.d || '').slice(0, 10) || 'Lainnya';
      if (!groups[d]) { groups[d] = []; order.push(d); }
      groups[d].push({ tx: tx, i: i });
    });
    listWrap.innerHTML = order.map(function (d) {
      var lbl = typeof dayGroupLabel === 'function' ? dayGroupLabel(d) : d;
      var itemsHtml = groups[d].map(function (entry) {
        var tx = entry.tx;
        var trf = typeof rkResolveTransferInfo === 'function' ? rkResolveTransferInfo(tx, yr) : { isTrf: false, isFee: false };
        var isIn = tx.t === '+';
        var ico = trf.isTrf
          ? softCat('Pindah Saldo', 34)
          : (!tx.debt && typeof window.rkBrandIconHtml === 'function' ? window.rkBrandIconHtml(tx, 34) : softCat(tx.cat, 34));
        var nm = trf.isTrf
          ? (trf.fromName + ' → ' + trf.toName)
          : (!tx.debt && typeof window.rkCleanBrandDisplayName === 'function' ? (window.rkCleanBrandDisplayName(tx) || tx.note || tx.cat) : (tx.note || tx.cat || 'Transaksi'));
        var cObj = tx.cardId ? cards.find(function (c) { return String(c.id) === String(tx.cardId); }) : null;
        var cardLbl = cObj ? (cObj.alias || cObj.bank || '') : '';
        var meta = trf.isTrf
          ? ('Pindah Saldo' + (trf.adminFee > 0 ? (' · Admin ' + fmtRpC(trf.adminFee)) : ''))
          : ((tx.cat || (isIn ? 'Pemasukan' : 'Pengeluaran')) + (cardLbl ? (' · ' + cardLbl) : ''));
        var amtCls = trf.isTrf ? ' is-transfer' : (isIn ? ' is-in' : '');
        var amtTxt = trf.isTrf ? fmtRpC(tx.amt) : ((isIn ? '+' : '-') + fmtRpC(tx.amt));
        return '<button type="button" class="m-cc-bill-row" data-ah-idx="' + entry.i + '" style="padding:10px 14px;width:100%;text-align:left">' +
          '<span class="m-cc-bill-ico">' + ico + '</span>' +
          '<span class="m-cc-tx-copy"><span class="m-cc-bill-name">' + escC(nm) + '</span>' +
          '<span class="m-cc-tx-meta">' + escC(meta) + '</span></span>' +
          '<span class="m-cc-bill-amt pv' + amtCls + '">' + escC(amtTxt) + '</span></button>';
      }).join('');
      return '<div style="margin-bottom:10px"><div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);padding:0 4px 6px">' + escC(lbl) + '</div><div class="m-fsn-card">' + itemsHtml + '</div></div>';
    }).join('');
  }

  function openAllHistoryOverlay() {
    var host = ensureAllHistoryHosts();
    if (!host) return;
    var sInp = host.querySelector('#m-ah-search');
    if (sInp && sInp.value !== histState.q) sInp.value = histState.q || '';
    refreshAllHistoryList();
    host.classList.add('is-open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }

  function closeAllHistoryOverlay() {
    var ms = getMobShell();
    if (ms) {
      ['#m-sheet-hist-flt', '#m-sheet-hist-sub', '#m-sheet-hist-date', '#m-sheet-hist-date-sub'].forEach(function (sel) {
        var s = ms.querySelector(sel);
        if (s) s.classList.remove('open');
      });
    }
    var host = document.querySelector('#mobile-app-shell #m-fs-all-hist');
    if (host) host.classList.remove('is-open');
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
  }

  function openDebtSheet() {
    var ms = getMobShell();
    if (!ms) return;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var sh = ms.querySelector('#m-sheet-kas-debt');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-kas-debt';
      sh.className = 'modal-backdrop';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.innerHTML =
        '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><div class="ms-title">Utang &amp; Piutang Aktif</div>' +
        '<button type="button" class="m-fsb-ico-sm" id="m-kd-close" aria-label="Tutup">' + CLOSE_SVG_K + '</button></div>' +
        '<div class="ms-body" id="m-kd-body" style="gap:10px"></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh || ev.target.closest('#m-kd-close')) sh.classList.remove('open'); });
    }
    var yr = curYear();
    var actCards = yearCards(yr).filter(cardActive);
    var dMap = (P && typeof debtStatusMap === 'function') ? debtStatusMap(P) : {};
    var list = Object.keys(dMap).map(function (k) { return dMap[k]; }).filter(function (x) { return x.sisaU > 0 || x.sisaP > 0; });
    var totU = list.reduce(function (s, x) { return s + (x.sisaU || 0); }, 0);
    var totP = list.reduce(function (s, x) { return s + (x.sisaP || 0); }, 0);
    var pickedCid = (actCards[0] && actCards[0].id) || '';

    function paintDebtBody() {
      var body = sh.querySelector('#m-kd-body');
      if (!body) return;
      var cardSelectHtml = actCards.length
        ? '<div class="m-ssf-group"><div class="m-ssf-lbl">Kartu Pembayaran / Penerimaan</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              actCards.map(function (c) {
                var on = String(pickedCid) === String(c.id);
                return '<button type="button" class="btn btn-sm ' + (on ? 'btn-primary' : 'btn-secondary') + '" data-kd-card="' + escC(c.id) + '">' +
                  escC(c.alias || c.bank) + ' (' + escC(fmtRpC(curBal(c, yr, P))) + ')</button>';
              }).join('') +
            '</div></div>'
        : '';
      var sumHtml =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="m-fsn-card" style="padding:10px 12px"><div style="font-size:0.7rem;color:var(--text-muted)">Saya Berutang</div><strong class="pv" style="font-size:0.95rem;color:var(--crimson)">' + escC(fmtRpC(totU)) + '</strong></div>' +
          '<div class="m-fsn-card" style="padding:10px 12px"><div style="font-size:0.7rem;color:var(--text-muted)">Orang Berutang</div><strong class="pv" style="font-size:0.95rem;color:var(--emerald)">' + escC(fmtRpC(totP)) + '</strong></div>' +
        '</div>';
      var rowsHtml = list.length
        ? list.map(function (x) {
            var r = '';
            if (x.sisaU > 0) {
              r += '<div class="m-fsn-card" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px">' +
                '<div style="min-width:0"><div style="font-size:0.86rem;font-weight:700">' + escC(x.name) + ' <span class="badge b-cr">Utang</span></div><div class="pv" style="font-size:0.8rem;color:var(--crimson);font-weight:700">' + escC(fmtRpC(x.sisaU)) + '</div></div>' +
                '<button type="button" class="btn btn-primary btn-sm" data-kd-settle="utang" data-kd-name="' + escC(x.name) + '" data-kd-amt="' + x.sisaU + '">Bayar</button></div>';
            }
            if (x.sisaP > 0) {
              r += '<div class="m-fsn-card" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px">' +
                '<div style="min-width:0"><div style="font-size:0.86rem;font-weight:700">' + escC(x.name) + ' <span class="badge b-em">Piutang</span></div><div class="pv" style="font-size:0.8rem;color:var(--emerald);font-weight:700">' + escC(fmtRpC(x.sisaP)) + '</div></div>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-kd-settle="piutang" data-kd-name="' + escC(x.name) + '" data-kd-amt="' + x.sisaP + '">Terima</button></div>';
            }
            return r;
          }).join('')
        : '<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:0.82rem">Tidak ada utang atau piutang aktif.</div>';

      body.innerHTML = sumHtml + (list.length ? cardSelectHtml : '') + rowsHtml +
        '<button type="button" class="btn btn-primary" id="m-kd-add-new" style="width:100%;min-height:46px;justify-content:center;margin-top:4px">+ Catat Utang / Piutang</button>';

      body.querySelectorAll('[data-kd-card]').forEach(function (cb) {
        cb.onclick = function () { pickedCid = cb.getAttribute('data-kd-card') || ''; paintDebtBody(); };
      });
      body.querySelectorAll('[data-kd-settle]').forEach(function (sb) {
        sb.onclick = function () {
          if (!P || !Array.isArray(P.tx)) return;
          var kind = sb.getAttribute('data-kd-settle');
          var nm = sb.getAttribute('data-kd-name') || '';
          var amt = Math.max(0, Math.round(+sb.getAttribute('data-kd-amt') || 0));
          var chosen = actCards.find(function (c) { return String(c.id) === String(pickedCid); }) || null;
          if (kind === 'utang' && chosen) {
            var bal = curBal(chosen, yr, P);
            if (bal < amt) {
              sb.classList.remove('is-shaking');
              void sb.offsetWidth;
              sb.classList.add('is-shaking');
              if (typeof rkHaptic === 'function') try { rkHaptic('edge'); } catch (_) {}
              if (typeof showMobToast === 'function') showMobToast('Saldo kartu ' + (chosen.alias || chosen.bank) + ' tidak cukup (' + fmtRpC(bal) + ')');
              return;
            }
          }
          var cid = chosen ? chosen.id : (typeof rkPrimaryActiveCardId === 'function' ? rkPrimaryActiveCardId(yearCards(yr)) : '');
          if (typeof snap === 'function') snap('Sebelum pelunasan ' + nm);
          var nowIso = typeof todayISO === 'function' && todayISO().slice(0, 4) === String(yr) ? todayISO() : (yr + '-12-19');
          P.tx.push({
            id: typeof kid === 'function' ? kid('d') : ('d_' + Date.now().toString(36)),
            d: nowIso,
            t: kind === 'utang' ? '-' : '+',
            amt: amt,
            cat: kind === 'utang' ? 'Bayar Utang' : 'Terima Piutang',
            note: 'Pelunasan ' + nm,
            cardId: cid,
            debt: true,
            debtName: nm,
            debtKind: kind === 'utang' ? 'bayar-utang' : 'bayar-piutang',
            apkRecordedAt: Date.now()
          });
          if (typeof save === 'function') save();
          if (typeof renderAll === 'function') renderAll();
          sh.classList.remove('open');
          if (typeof showMobToast === 'function') showMobToast((kind === 'utang' ? 'Utang ' : 'Piutang ') + nm + ' dilunasi');
        };
      });
      var addBtn = body.querySelector('#m-kd-add-new');
      if (addBtn) {
        addBtn.onclick = function () {
          sh.classList.remove('open');
          if (typeof MOB_STATE !== 'undefined') MOB_STATE.kasType = 'debt';
          if (typeof window.rkOpenApkKasForm === 'function') window.rkOpenApkKasForm();
        };
      }
    }

    paintDebtBody();
    sh.classList.add('open');
  }

  function setKartuView(view) {
    kartuView = (view === 'stats' || view === 'form') ? view : 'cards';
    var root = document.querySelector('#mobile-app-shell #m-tab-kas');
    if (!root) return;
    root.querySelectorAll('#m-kas-top-subtabs [data-kview]').forEach(function (b) {
      var on = b.getAttribute('data-kview') === kartuView;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var pCards = root.querySelector('#m-kas-pane-cards');
    var pStats = root.querySelector('#m-kas-pane-stats');
    var pForm = root.querySelector('#m-kas-pane-form');
    if (pCards) pCards.hidden = kartuView !== 'cards';
    if (pStats) pStats.hidden = kartuView !== 'stats';
    if (pForm) pForm.hidden = kartuView !== 'form';
    if (kartuView === 'cards') renderWalletStack();
    else if (kartuView === 'stats') renderStatsPane();
  }

  function bindTabKartuControls() {
    var tabRoot = document.querySelector('#mobile-app-shell #m-tab-kas');
    if (!tabRoot || tabRoot.dataset.rkKartuBound === '1') return;
    tabRoot.dataset.rkKartuBound = '1';
    tabRoot.querySelectorAll('#m-kas-top-subtabs [data-kview]').forEach(function (btn) {
      btn.addEventListener('click', function () { setKartuView(btn.getAttribute('data-kview')); });
    });
    var eye = tabRoot.querySelector('#m-kas-btn-privacy');
    if (eye) eye.addEventListener('click', function () { cardPrivacy = !cardPrivacy; syncCardPrivacyUi(); });
    var trf = tabRoot.querySelector('#m-kas-btn-transfer');
    if (trf) trf.addEventListener('click', openTransferSheet);
    var hist = tabRoot.querySelector('#m-kas-btn-all-hist');
    if (hist) hist.addEventListener('click', openAllHistoryOverlay);
    var debt = tabRoot.querySelector('#m-kas-btn-debt');
    if (debt) debt.addEventListener('click', openDebtSheet);
    var backBtn = tabRoot.querySelector('#m-kas-form-back');
    if (backBtn) backBtn.addEventListener('click', function () { setKartuView('cards'); });
  }

  /* ---------------- 6. Full-Screen Saldo & Kartu (#m-fs-periode) ---------------- */
  function findBank(id) {
    var cat = (typeof ID_DEBIT_CATALOG !== 'undefined' && Array.isArray(ID_DEBIT_CATALOG)) ? ID_DEBIT_CATALOG : [];
    return cat.find(function (b) { return b.id === id; }) || cat[0] || { id: 'bca', short: 'BCA', name: 'Bank Central Asia', tiers: [{ id: 'bca-gpn-platinum', name: 'Paspor BCA Platinum' }] };
  }

  function findTier(bankId, tierId) {
    var b = findBank(bankId);
    var tiers = (b && Array.isArray(b.tiers)) ? b.tiers : [];
    return tiers.find(function (t) { return t.id === tierId; }) || tiers[0] || { id: 'std', name: 'Standar' };
  }

  function shakeFsCell(cell) {
    if (!cell) return;
    cell.classList.remove('is-shaking');
    cell.classList.add('is-invalid');
    void cell.offsetWidth;
    cell.classList.add('is-shaking');
    setTimeout(function () { if (cell.classList) cell.classList.remove('is-shaking'); }, 380);
  }

  function clearFsStep1Errors(host) {
    host.querySelectorAll('#m-fsp-view-step1 .m-fsp-field-cell').forEach(function (c) { c.classList.remove('is-invalid', 'is-shaking'); });
    var w = host.querySelector('#m-fsp-last4-warn');
    if (w) { w.textContent = ''; w.hidden = true; }
  }

  function syncFsTriggers(host) {
    var b = findBank(fsBankId);
    var t = findTier(fsBankId, fsTierId);
    var isCash = String(fsBankId || '').toLowerCase() === 'tunai';
    var bBtn = host.querySelector('#m-fsp-bank-btn');
    var tBtn = host.querySelector('#m-fsp-tier-btn');
    if (bBtn) bBtn.innerHTML = '<span class="m-fsp-row-k">Bank / Dompet</span><span class="m-fsp-row-v"><strong>' + escC(b.short || b.name) + '</strong>' + CHEV_SVG + '</span>';
    if (tBtn) { tBtn.hidden = isCash; tBtn.innerHTML = '<span class="m-fsp-row-k">Varian Kartu</span><span class="m-fsp-row-v"><strong>' + escC(t.name) + '</strong>' + CHEV_SVG + '</span>'; }
    var l4Cell = host.querySelector('#m-fsp-last4') && host.querySelector('#m-fsp-last4').closest('.m-fsp-field-cell');
    if (l4Cell) l4Cell.hidden = isCash;
    var cashNote = host.querySelector('#m-fsp-cash-note');
    if (cashNote) cashNote.hidden = !isCash;
    var alLbl = host.querySelector('#m-fsp-alias-lbl .m-fsp-row-k-txt');
    if (alLbl) alLbl.textContent = isCash ? 'Nama Dompet' : 'Nama Kartu';
  }

  function renderFsPreview(host) {
    var isCash = String(fsBankId || '').toLowerCase() === 'tunai';
    var alIn = host.querySelector('#m-fsp-alias');
    var l4In = host.querySelector('#m-fsp-last4');
    var raw4 = l4In ? String(l4In.value || '').replace(/\D+/g, '').slice(0, 4) : '';
    if (l4In && l4In.value !== raw4) l4In.value = raw4;
    var previewCard = hydrate({
      bankId: isCash ? 'tunai' : fsBankId,
      tierId: isCash ? 'tunai-dompet' : fsTierId,
      isCash: isCash,
      kind: isCash ? 'cash' : 'debit',
      alias: (alIn && alIn.value.trim()) ? alIn.value.trim() : (isCash ? 'Dompet Tunai' : 'Nama Kartu Debit'),
      last4: isCash ? '' : (raw4 || '0000'),
      bal: fsBalNum,
      customArt: fsCustomArt
    });
    var p1 = host.querySelector('#m-fsp-prev');
    var p2 = host.querySelector('#m-fsp-prev-2');
    if (p1) p1.innerHTML = apkCardPreviewMarkup(previewCard, fsFlipped, 'm-per-prev-stage');
    if (p2) p2.innerHTML = apkCardPreviewMarkup(previewCard, false, 'm-per-prev-stage');
    var balVal = host.querySelector('#m-fsp-bal-val');
    if (balVal) balVal.textContent = fsBalDigits ? Number(fsBalDigits).toLocaleString('id-ID') : '0';
  }

  function renderFsList(host) {
    var listEl = host.querySelector('#m-fsp-list');
    var pLbl = periodLabel(fsYear, fsSm);
    var pt = host.querySelector('#m-fsp-period-pill-txt');
    if (pt) pt.textContent = pLbl;
    var sub = host.querySelector('#m-fsp-hub-sub-txt');
    if (sub) sub.textContent = fsDraft.length ? (fsDraft.length + ' kartu debit tersimpan') : 'Belum ada kartu tersimpan';
    var balSub = host.querySelector('#m-fsp-bal-sub');
    if (balSub) balSub.textContent = pLbl;
    if (!listEl) return;
    if (!fsDraft.length) {
      listEl.innerHTML = '<div class="m-fsp-empty"><div class="m-fsp-empty-title">Belum ada kartu debit tersimpan</div><div class="m-fsp-empty-sub">Tambahkan kartu debit atau dompet tunai untuk mulai mencatat.</div></div>';
      return;
    }
    listEl.innerHTML = fsDraft.map(function (c) {
      var subTxt = typeof fmtCardSubline === 'function' ? fmtCardSubline(c) : (c.bank || 'Kartu Debit');
      return '<button type="button" class="m-fsp-card-row" data-mfsp-card-id="' + escC(c.id) + '">' +
        apkCardThumbHtml(c, 'span', 'm-per-thumb', false) +
        '<div class="m-fsp-crow-meta"><div class="m-fsp-crow-name">' + escC(c.alias || c.bank || 'Kartu Debit') + '</div>' +
        '<div class="m-fsp-crow-sub">' + escC(subTxt) + '</div></div>' +
        '<div class="m-fsp-crow-right"><span class="m-fsp-crow-chev">' + CHEV_SVG + '</span></div></button>';
    }).join('');
    listEl.querySelectorAll('[data-mfsp-card-id]').forEach(function (row) {
      row.onclick = function () { openFsCardActionSheet(host, row.getAttribute('data-mfsp-card-id')); };
    });
  }

  function setFsView(host, view) {
    if (view === 'step2' && fsEditId) view = 'step1';
    fsView = view;
    var isEditStep1 = view === 'step1' && !!fsEditId;
    var titleEl = host.querySelector('#m-fsp-title');
    if (titleEl) titleEl.textContent = view === 'hub' ? 'Saldo & Kartu' : (view === 'step1' ? (fsEditId ? 'Edit Kartu' : 'Tambah Kartu') : 'Saldo Awal');
    var badge = host.querySelector('#m-fsp-step-badge');
    if (badge) { badge.hidden = view === 'hub' || isEditStep1; if (!badge.hidden) badge.textContent = view === 'step1' ? '1/2' : '2/2'; }
    var prog = host.querySelector('#m-fsp-progress');
    if (prog) prog.hidden = view === 'hub' || isEditStep1;
    var p1f = host.querySelector('#m-fsp-prog-1');
    var p2f = host.querySelector('#m-fsp-prog-2');
    if (p1f) p1f.classList.toggle('is-on', view === 'step1' || view === 'step2');
    if (p2f) p2f.classList.toggle('is-on', view === 'step2');

    host.querySelector('#m-fsp-hub-add').hidden = view !== 'hub';
    host.querySelector('#m-fsp-next').hidden = (view !== 'step1' || isEditStep1);
    host.querySelector('#m-fsp-cta').hidden = !(view === 'step2' || isEditStep1);
    host.querySelector('#m-fsp-cta').textContent = fsEditId ? 'Simpan Perubahan' : 'Simpan Kartu';

    host.querySelector('#m-fsp-view-hub').hidden = view !== 'hub';
    host.querySelector('#m-fsp-view-step1').hidden = view !== 'step1';
    host.querySelector('#m-fsp-view-step2').hidden = view !== 'step2';
    syncFsTriggers(host);
    if (view !== 'hub') renderFsPreview(host);
    else renderFsList(host);
  }

  function resetFsForm(host) {
    clearFsStep1Errors(host);
    fsEditId = null; fsFlipped = false; fsCustomArt = '';
    fsBankId = 'bca'; fsTierId = 'bca-gpn-platinum';
    fsBalDigits = ''; fsBalNum = 0;
    var al = host.querySelector('#m-fsp-alias');
    var l4 = host.querySelector('#m-fsp-last4');
    if (al) al.value = '';
    if (l4) l4.value = '';
    syncFsTriggers(host);
  }

  function validateFsStep1(host) {
    var isCash = String(fsBankId || '').toLowerCase() === 'tunai';
    var alEl = host.querySelector('#m-fsp-alias');
    var l4El = host.querySelector('#m-fsp-last4');
    var alCell = alEl && alEl.closest('.m-fsp-field-cell');
    var l4Cell = l4El && l4El.closest('.m-fsp-field-cell');
    var aliasVal = alEl ? String(alEl.value || '').trim() : '';
    var raw4 = l4El ? String(l4El.value || '').replace(/\D+/g, '').slice(0, 4) : '';
    if (l4El && l4El.value !== raw4) l4El.value = raw4;
    var badAlias = !aliasVal;
    var badLast4 = !isCash && !/^\d{4}$/.test(raw4);
    var dup = !isCash && !badLast4 && fsDraft.find(function (c) { return !cardCash(c) && c.id !== fsEditId && String(c.last4) === raw4; });
    if (badAlias || badLast4 || dup) {
      if (badAlias) shakeFsCell(alCell);
      if (badLast4 || dup) shakeFsCell(l4Cell);
      var w = host.querySelector('#m-fsp-last4-warn');
      if (w) {
        w.textContent = dup ? ('4 digit ini sudah dipakai kartu ' + (dup.alias || dup.bank)) : (badAlias ? 'Isi Nama Kartu terlebih dahulu.' : '4 Digit Terakhir wajib 4 angka.');
        w.hidden = false;
      }
      if (typeof rkHaptic === 'function') try { rkHaptic('edge'); } catch (_) {}
      return null;
    }
    clearFsStep1Errors(host);
    return { aliasVal: aliasVal.slice(0, 20), raw4: isCash ? '' : raw4, isCash: isCash };
  }

  function openFsCardActionSheet(host, cid) {
    var ms = getMobShell();
    var c = fsDraft.find(function (x) { return String(x.id) === String(cid); });
    if (!ms || !c) return;
    var sh = ms.querySelector('#m-sheet-fsp-card-act');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-fsp-card-act';
      sh.className = 'modal-backdrop';
      sh.innerHTML = '<div class="modal-sheet"><div class="ms-handle"></div><div class="ms-body" id="m-fsp-cact-body"></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh) sh.classList.remove('open'); });
    }
    var body = sh.querySelector('#m-fsp-cact-body');
    body.innerHTML =
      '<div class="m-fsp-cact-hd">' + apkCardThumbHtml(c, 'span', 'm-per-thumb', false) +
        '<div class="m-fsp-cact-meta"><div class="m-fsp-cact-name">' + escC(c.alias || c.bank) + '</div>' +
        '<div class="m-fsp-cact-sub">' + escC(typeof fmtCardSubline === 'function' ? fmtCardSubline(c) : c.bank) + '</div></div></div>' +
      '<div class="m-fsp-cact-list">' +
        '<button type="button" class="m-fsp-cact-row" id="m-fsp-cact-edit"><span class="m-fsp-cact-ico">' + EDIT_SVG + '</span><span class="m-fsp-cact-row-lbl">Edit Detail Kartu</span></button>' +
        '<button type="button" class="m-fsp-cact-row is-danger" id="m-fsp-cact-del"><span class="m-fsp-cact-ico">' + TRASH_SVG + '</span><span class="m-fsp-cact-row-lbl">Hapus Kartu</span></button>' +
      '</div>';
    body.querySelector('#m-fsp-cact-edit').onclick = function () {
      sh.classList.remove('open');
      clearFsStep1Errors(host);
      fsEditId = c.id; fsBankId = c.bankId || 'bca'; fsTierId = c.tierId || '';
      fsFlipped = false; fsCustomArt = c.customArt || ''; fsBalNum = Math.round(+c.bal) || 0; fsBalDigits = '';
      host.querySelector('#m-fsp-alias').value = c.alias || '';
      host.querySelector('#m-fsp-last4').value = c.last4 || '';
      setFsView(host, 'step1');
    };
    body.querySelector('#m-fsp-cact-del').onclick = function () {
      sh.classList.remove('open');
      fsDraft = fsDraft.filter(function (x) { return String(x.id) !== String(cid); });
      saveCardsForYear(fsYear, fsDraft);
      if (typeof renderAll === 'function') renderAll();
      renderFsList(host);
    };
    sh.classList.add('open');
  }

  function openFsPicker(host, mode) {
    var ms = getMobShell();
    if (!ms) return;
    var sh = ms.querySelector('#m-sheet-fsp-pick');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-fsp-pick';
      sh.className = 'modal-backdrop';
      sh.innerHTML = '<div class="modal-sheet"><div class="ms-handle"></div><div class="ms-head"><strong id="m-fsp-pick-ttl">Pilih</strong><button type="button" class="btn btn-secondary btn-sm" id="m-fsp-pick-cl">Tutup</button></div><div class="ms-body" id="m-fsp-pick-list" style="max-height:55vh;overflow-y:auto;gap:6px"></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh || ev.target.closest('#m-fsp-pick-cl')) sh.classList.remove('open'); });
    }
    var listEl = sh.querySelector('#m-fsp-pick-list');
    var ttl = sh.querySelector('#m-fsp-pick-ttl');
    if (mode === 'bank') {
      ttl.textContent = 'Pilih Bank / Dompet';
      var banks = (typeof ID_DEBIT_CATALOG !== 'undefined' && Array.isArray(ID_DEBIT_CATALOG)) ? ID_DEBIT_CATALOG : [];
      listEl.innerHTML = banks.map(function (b) {
        return '<button type="button" class="list-row' + (b.id === fsBankId ? ' active' : '') + '" data-pk-id="' + escC(b.id) + '"><span>' + escC(b.name || b.short) + '</span></button>';
      }).join('');
      listEl.querySelectorAll('[data-pk-id]').forEach(function (btn) {
        btn.onclick = function () {
          fsBankId = btn.getAttribute('data-pk-id');
          var b = findBank(fsBankId);
          fsTierId = (b.tiers && b.tiers[0] && b.tiers[0].id) || '';
          sh.classList.remove('open');
          syncFsTriggers(host);
          renderFsPreview(host);
        };
      });
    } else {
      ttl.textContent = 'Pilih Varian Kartu';
      var tiers = findBank(fsBankId).tiers || [];
      listEl.innerHTML = tiers.map(function (t) {
        return '<button type="button" class="list-row' + (t.id === fsTierId ? ' active' : '') + '" data-pk-id="' + escC(t.id) + '"><span>' + escC(t.name) + '</span></button>';
      }).join('');
      listEl.querySelectorAll('[data-pk-id]').forEach(function (btn) {
        btn.onclick = function () {
          fsTierId = btn.getAttribute('data-pk-id');
          sh.classList.remove('open');
          syncFsTriggers(host);
          renderFsPreview(host);
        };
      });
    }
    sh.classList.add('open');
  }

  function openFsPeriodSheet(host) {
    var ms = getMobShell();
    if (!ms) return;
    var tmpYears = allYearsSorted().slice();
    var tmpY = fsYear;
    var tmpSm = fsSm;
    var sh = ms.querySelector('#m-sheet-fsp-period');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-fsp-period';
      sh.className = 'modal-backdrop';
      sh.innerHTML = '<div class="modal-sheet"><div class="ms-handle"></div><div class="ms-head"><strong>Atur Periode</strong><button type="button" class="btn btn-secondary btn-sm" id="m-fsp-per-cl">Tutup</button></div><div class="ms-body" id="m-fsp-per-body" style="gap:10px"></div><div class="ms-foot"><button type="button" class="btn btn-primary" id="m-fsp-per-ok" style="width:100%">Terapkan</button></div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) { if (ev.target === sh || ev.target.closest('#m-fsp-per-cl')) sh.classList.remove('open'); });
    }
    function paint() {
      sh.querySelector('#m-fsp-per-body').innerHTML =
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          tmpYears.map(function (y) { return '<button type="button" class="p-chip' + (y === tmpY ? ' active' : '') + '" data-py="' + y + '">' + y + '</button>'; }).join('') +
          '<button type="button" class="p-chip" id="m-fsp-add-yr">+ Tahun</button>' +
        '</div>' +
        '<div class="field"><label class="field-label" for="m-fsp-sm-sel">Bulan Mulai Saldo</label>' +
          '<select class="input" id="m-fsp-sm-sel">' + FULL_MON.map(function (mn, idx) { return '<option value="' + idx + '"' + (idx === tmpSm ? ' selected' : '') + '>' + mn + '</option>'; }).join('') + '</select></div>';
      sh.querySelectorAll('[data-py]').forEach(function (b) { b.onclick = function () { tmpY = +b.getAttribute('data-py'); paint(); }; });
      sh.querySelector('#m-fsp-add-yr').onclick = function () {
        var ny = Math.min(2200, Math.max.apply(null, tmpYears) + 1);
        if (tmpYears.indexOf(ny) < 0) tmpYears.push(ny);
        tmpY = ny; paint();
      };
      sh.querySelector('#m-fsp-sm-sel').onchange = function (ev) { tmpSm = +ev.target.value; };
    }
    paint();
    sh.querySelector('#m-fsp-per-ok').onclick = function () {
      if (typeof ALL !== 'undefined' && ALL && ALL.data && !ALL.data[tmpY]) {
        ALL.data[tmpY] = { year: tmpY, saldo: 0, startMonth: tmpSm, smManual: true, cards: [], items: [], paid: {}, skip: {}, real: {}, adj: [] };
      }
      if (typeof switchYear === 'function') switchYear(tmpY);
      if (typeof $('sm') !== 'undefined' && $('sm')) { $('sm').value = String(tmpSm); if (typeof $('sm').onchange === 'function') $('sm').onchange.call($('sm')); }
      fsYear = tmpY; fsSm = tmpSm; fsDraft = cloneCards(yearCards(fsYear));
      sh.classList.remove('open');
      renderFsList(host);
    };
    sh.classList.add('open');
  }

  function closeApkFsPeriode() {
    var host = document.querySelector('#mobile-app-shell #m-fs-periode');
    if (host) host.classList.remove('is-open');
    if (typeof window.rkSyncMobFsOpenState === 'function') window.rkSyncMobFsOpenState();
  }
  window.closeApkFsPeriode = closeApkFsPeriode;

  function openApkFsSaldoKartu(opts) {
    var ms = getMobShell();
    if (!ms) return;
    var host = ms.querySelector('#m-fs-periode');
    if (!host) {
      host = document.createElement('section');
      host.id = 'm-fs-periode';
      host.className = 'm-fs-view';
      host.setAttribute('aria-label', 'Saldo & Kartu');
      host.innerHTML =
        '<div class="m-fsp-shell">' +
          '<div class="m-fsp-hd m-fs-anim" id="m-fsp-hd">' +
            '<button type="button" class="m-fsp-back" id="m-fsp-back" aria-label="Kembali">' + BACK_SVG + '</button>' +
            '<div class="m-fsp-title" id="m-fsp-title">Saldo &amp; Kartu</div>' +
            '<div class="m-fsp-hd-right"><span class="m-fsp-step-badge" id="m-fsp-step-badge" hidden>1/2</span></div>' +
          '</div>' +
          '<div class="m-fsp-progress" id="m-fsp-progress" hidden aria-hidden="true">' +
            '<span class="m-fsp-prog-seg"><span class="m-fsp-prog-fill" id="m-fsp-prog-1"></span></span>' +
            '<span class="m-fsp-prog-seg"><span class="m-fsp-prog-fill" id="m-fsp-prog-2"></span></span>' +
          '</div>' +
          '<div class="m-fsp-body" id="m-fsp-body">' +
            '<div id="m-fsp-view-hub" class="m-fsp-view-pane m-fs-anim">' +
              '<div class="m-fsp-hub-hero">' +
                '<div class="m-fsp-hub-hero-top">' +
                  '<span class="m-fsp-hub-hero-title">Periode &amp; Kartu</span>' +
                  '<button type="button" class="m-fsp-period-pill" id="m-fsp-period-pill"><span id="m-fsp-period-pill-txt">Des 2026</span> · Atur ▾</button>' +
                '</div>' +
                '<div class="m-fsp-hub-sub"><span id="m-fsp-hub-sub-txt">0 kartu debit tersimpan</span></div>' +
              '</div>' +
              '<div class="m-fsp-sec-hd"><span class="m-fsp-sec-title">Kartu Debit</span><span class="m-fsp-sec-hint">Ketuk kartu untuk atur</span></div>' +
              '<div class="m-fsp-hub-card"><div class="m-per-list" id="m-fsp-list"></div></div>' +
            '</div>' +
            '<div id="m-fsp-view-step1" class="m-fsp-view-pane m-fsp-form" hidden>' +
              '<div class="m-fsp-hero-wrap"><div id="m-fsp-prev" style="width:100%"></div><button type="button" class="m-fsp-flip-pill" id="m-fsp-flip">' + FLIP_SVG + '<span>Lihat Belakang</span></button></div>' +
              '<div class="m-fsp-group-card">' +
                '<button type="button" class="m-fsp-grp-row" id="m-fsp-bank-btn"></button>' +
                '<button type="button" class="m-fsp-grp-row" id="m-fsp-tier-btn"></button>' +
                '<div class="m-fsp-grp-row is-dual">' +
                  '<label class="m-fsp-field-cell" for="m-fsp-alias"><span class="m-fsp-row-k" id="m-fsp-alias-lbl"><span class="m-fsp-row-k-txt">Nama Kartu</span></span><input class="m-fsp-row-input" id="m-fsp-alias" type="text" maxlength="20" placeholder="mis. Gaji Utama"></label>' +
                  '<label class="m-fsp-field-cell" for="m-fsp-last4"><span class="m-fsp-row-k">4 Digit Terakhir</span><input class="m-fsp-row-input mono" id="m-fsp-last4" type="text" inputmode="numeric" maxlength="4" placeholder="mis. 4821"></label>' +
                '</div>' +
              '</div>' +
              '<div class="m-fsp-cash-note" id="m-fsp-cash-note" hidden>Dompet uang fisik tanpa 4 digit nomor kartu.</div>' +
              '<div class="m-per-warn" id="m-fsp-last4-warn" hidden></div>' +
            '</div>' +
            '<div id="m-fsp-view-step2" class="m-fsp-view-pane" hidden>' +
              '<div class="m-fsp-s2-stack">' +
                '<div class="m-fsp-s2-card-wrap"><div id="m-fsp-prev-2" style="width:100%"></div></div>' +
                '<div class="m-fsp-s2-hero"><span class="m-fsp-s2-lbl">Saldo Awal Kartu · <span id="m-fsp-bal-sub">Des 2026</span></span>' +
                  '<div class="m-fsp-s2-amt"><span class="m-fsp-s2-rp">Rp</span><span class="m-fsp-s2-val" id="m-fsp-bal-val">0</span></div></div>' +
                '<div class="m-fsp-s2-bottom">' +
                  '<div class="m-fsp-presets" id="m-fsp-presets">' +
                    ['500000:500rb', '1000000:1jt', '3000000:3jt', '5000000:5jt'].map(function (p) { var ps = p.split(':'); return '<button type="button" class="m-fsp-preset" data-preset-val="' + ps[0] + '">' + ps[1] + '</button>'; }).join('') +
                  '</div>' +
                  '<div class="m-fsp-ikp" id="m-fsp-inline-kp">' +
                    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back'].map(function (k) { return '<button type="button" class="m-fsp-ikp-key' + (k === '000' || k === 'back' ? ' is-fn' : '') + '" data-ikp="' + k + '">' + (k === 'back' ? '⌫' : k) + '</button>'; }).join('') +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="m-fsp-foot">' +
            '<button type="button" class="m-fsp-cta" id="m-fsp-hub-add">+ Tambah Kartu Debit</button>' +
            '<button type="button" class="m-fsp-cta" id="m-fsp-next" hidden>Lanjut</button>' +
            '<button type="button" class="m-fsp-cta" id="m-fsp-cta" hidden>Simpan Kartu</button>' +
          '</div>' +
        '</div>';
      ms.appendChild(host);

      host.querySelector('#m-fsp-back').onclick = function () {
        if (fsView === 'step2') setFsView(host, 'step1');
        else if (fsView === 'step1' && !fsIsOnboarding) { resetFsForm(host); setFsView(host, 'hub'); }
        else closeApkFsPeriode();
      };
      host.querySelector('#m-fsp-hub-add').onclick = function () { resetFsForm(host); setFsView(host, 'step1'); };
      host.querySelector('#m-fsp-next').onclick = function () { if (validateFsStep1(host)) setFsView(host, 'step2'); };
      host.querySelector('#m-fsp-period-pill').onclick = function () { openFsPeriodSheet(host); };
      host.querySelector('#m-fsp-bank-btn').onclick = function () { openFsPicker(host, 'bank'); };
      host.querySelector('#m-fsp-tier-btn').onclick = function () { openFsPicker(host, 'tier'); };
      host.querySelector('#m-fsp-flip').onclick = function () { fsFlipped = !fsFlipped; renderFsPreview(host); };
      host.querySelector('#m-fsp-alias').addEventListener('input', function () { renderFsPreview(host); });
      host.querySelector('#m-fsp-last4').addEventListener('input', function () { renderFsPreview(host); });
      host.querySelectorAll('[data-preset-val]').forEach(function (b) {
        b.onclick = function () { fsBalDigits = b.getAttribute('data-preset-val'); fsBalNum = Number(fsBalDigits) || 0; renderFsPreview(host); };
      });
      var kpHostEl = host.querySelector('#m-fsp-inline-kp');
      if (kpHostEl && typeof window.rkMountApkInlineKeypad === 'function') {
        window.rkMountApkInlineKeypad(kpHostEl, {
          keyAttr: 'data-ikp',
          maxLen: 15,
          getDigits: function () { return fsBalDigits; },
          applyDigits: function (d) { fsBalDigits = d; fsBalNum = d ? Number(d) : 0; renderFsPreview(host); }
        });
      } else {
        host.querySelectorAll('[data-ikp]').forEach(function (b) {
          b.onclick = function () {
            var k = b.getAttribute('data-ikp');
            if (k === 'back') fsBalDigits = fsBalDigits.slice(0, -1);
            else if (k === '000') { if (fsBalDigits) fsBalDigits = (fsBalDigits + '000').slice(0, 15); }
            else if (k !== '0' || fsBalDigits) fsBalDigits = (fsBalDigits + k).slice(0, 15);
            fsBalNum = fsBalDigits ? Number(fsBalDigits) : 0;
            renderFsPreview(host);
          };
        });
      }
      host.querySelector('#m-fsp-cta').onclick = function () {
        var valid = validateFsStep1(host);
        if (!valid) return;
        var existing = fsEditId ? fsDraft.find(function (c) { return String(c.id) === String(fsEditId); }) : null;
        var balKeep = existing ? Math.round(+existing.bal || 0) : Math.round(+fsBalNum || 0);
        var cardObj = hydrate({
          id: fsEditId || ('card-' + Date.now()),
          bankId: valid.isCash ? 'tunai' : fsBankId,
          tierId: valid.isCash ? 'tunai-dompet' : fsTierId,
          isCash: valid.isCash,
          kind: valid.isCash ? 'cash' : 'debit',
          alias: valid.aliasVal,
          last4: valid.raw4,
          bal: balKeep,
          customArt: fsCustomArt,
          active: existing ? cardActive(existing) : true
        });
        if (fsEditId) fsDraft = fsDraft.map(function (c) { return String(c.id) === String(fsEditId) ? Object.assign({}, c, cardObj) : c; });
        else fsDraft = fsDraft.concat([cardObj]);
        saveCardsForYear(fsYear, fsDraft);
        if (typeof renderAll === 'function') renderAll();
        if (typeof showMobToast === 'function') showMobToast(fsEditId ? 'Kartu diperbarui' : 'Kartu ditambahkan');
        if (fsIsOnboarding) closeApkFsPeriode();
        else { resetFsForm(host); setFsView(host, 'hub'); }
      };
    }

    fsIsOnboarding = !!(opts && opts.onboarding);
    fsYear = curYear();
    fsSm = typeof smEff === 'function' ? smEff() : 11;
    fsDraft = cloneCards(yearCards(fsYear));
    resetFsForm(host);
    setFsView(host, fsIsOnboarding ? 'step1' : 'hub');
    host.classList.add('is-open');
    if (typeof window.rkSetMobFsOpen === 'function') window.rkSetMobFsOpen(true);
  }

  window.rkOpenApkKasForm = function () {
    if (typeof switchMobileTab === 'function') switchMobileTab('kas');
    setKartuView('form');
  };

  window.rkApkKas = {
    openAllHistory: openAllHistoryOverlay,
    closeAllHistory: closeAllHistoryOverlay,
    openSpotlight: openCardSpotlight,
    closeSpotlight: closeSpotlight,
    openDebtSheet: openDebtSheet,
    openTransferSheet: openTransferSheet,
    setKartuView: setKartuView,
    refreshStats: renderStatsPane
  };

  var _mobRenderDepth = 0;
  var _mobRenderCardsDone = false;

  function refreshCardsAll() {
    if (!isMobShell()) return;
    if (_mobRenderDepth > 0) _mobRenderCardsDone = true;
    bindTabKartuControls();
    setKartuView(kartuView);
  }

  function wrapHooks() {
    if (typeof window.renderMobKas === 'function' && !window.renderMobKas.__rkApkKasWrapped) {
      var origKas = window.renderMobKas;
      var wKas = function () {
        var r = origKas.apply(this, arguments);
        refreshCardsAll();
        return r;
      };
      wKas.__rkApkKasWrapped = true;
      window.renderMobKas = wKas;
    }
    if (typeof window.openMobPeriodeSheet === 'function' && !window.openMobPeriodeSheet.__rkApkKasWrapped) {
      var origPer = window.openMobPeriodeSheet;
      var wPer = function (opts) {
        if (isMobShell()) { openApkFsSaldoKartu(opts); return; }
        return origPer.apply(this, arguments);
      };
      wPer.__rkApkKasWrapped = true;
      window.openMobPeriodeSheet = wPer;
    }
    if (typeof window.renderMobileApp === 'function' && !window.renderMobileApp.__rkApkKasWrapped) {
      var origMob = window.renderMobileApp;
      var wMob = function () {
        _mobRenderDepth++;
        if (_mobRenderDepth === 1) _mobRenderCardsDone = false;
        try {
          var r = origMob.apply(this, arguments);
          if (_mobRenderDepth === 1 && !_mobRenderCardsDone) refreshCardsAll();
          return r;
        } finally {
          _mobRenderDepth--;
        }
      };
      wMob.__rkApkKasWrapped = true;
      window.renderMobileApp = wMob;
    }
  }

  function init() {
    wrapHooks();
    if (!window._rkApkCardsSyncEvBound) {
      window._rkApkCardsSyncEvBound = true;
      window.addEventListener('rk:state-synced', function () {
        stackOrderYear = null;
        statsYearSynced = null;
        if (isMobShell()) refreshCardsAll();
      });
    }
    if (isMobShell()) refreshCardsAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { wrapHooks(); if (isMobShell()) refreshCardsAll(); });
})();
