/**
 * Desktop Multi-Kartu, Dompet Tunai, Pindah Saldo & Sumber Dana Pembayaran — Produksi Fase 3.
 * Membaca/menulis langsung ke ALL.data[year].cards & P.tx[] (sv: 4) melalui engine Fase 2.
 * Terisolasi penuh ke #browser-shell (0 efek samping ke #mobile-app-shell).
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var p10SubTab = 'tx';
  var p10Filter = 'all';
  var p10AddFlipped = false;
  var p10DetCardId = '';
  var p10DetFlipped = false;
  var p10AddCustomArt = '';
  var p10ActiveDd = null;
  var yrDraftYear = 2026;
  var yrDraftCards = [];
  var yrEditCardId = '';
  var yrLast4ErrText = '';
  var p12State = { mode: 'bill', key: '', debtId: '', kind: '', cardId: '', amt: 0, date: '', name: '', triggerEl: null };
  var p10TrfDetId = '';

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return document.body && document.body.getAttribute('data-shell') === 'mobile-app';
  }

  function escS(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtRp(v) {
    return typeof rp === 'function' ? rp(v) : ('Rp ' + Math.round(+v || 0).toLocaleString('id-ID'));
  }

  function fmtTh(n) {
    return Math.max(0, Math.round(+n || 0)).toLocaleString('id-ID');
  }

  function parseAmt(v) {
    if (typeof parseRp === 'function') return Math.max(0, Math.round(parseRp(String(v || '0')) || 0));
    var n = parseInt(String(v || '0').replace(/\D+/g, ''), 10);
    return isNaN(n) ? 0 : Math.max(0, n);
  }

  function shakeEl(el) {
    if (!el) return;
    el.classList.remove('is-invalid-shake', 'shake');
    void el.offsetWidth;
    el.classList.add('is-invalid-shake', 'shake');
    if (typeof rkShakeInvalid === 'function') {
      try { rkShakeInvalid(el); } catch (_) {}
    }
    setTimeout(function () {
      if (el && el.classList) el.classList.remove('is-invalid-shake', 'shake');
    }, 520);
  }

  function safeImgSrc(src) {
    var s = String(src || '').trim();
    if (!s) return '';
    if (/^(?:\.\/)?assets\/cards\/[a-zA-Z0-9._-]+\.(?:webp|png|jpg|jpeg)$/i.test(s)) return s;
    if (/^data:image\/(?:webp|png|jpeg|jpg);base64,/i.test(s)) return s;
    if (/^https:\/\//i.test(s)) return s;
    return '';
  }

  function curYear() {
    return (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026;
  }

  function yearCards(y) {
    if (typeof rkGetYearCards === 'function') return rkGetYearCards(y || curYear());
    var d = (typeof ALL !== 'undefined' && ALL.data && ALL.data[y || curYear()]) || (typeof S !== 'undefined' ? S : null);
    return (d && Array.isArray(d.cards)) ? d.cards : [];
  }

  function cardActive(c) {
    return typeof isCardActive === 'function' ? isCardActive(c) : !!(c && c.active !== false);
  }

  function cardIsCash(c) {
    return typeof isCashCard === 'function' ? isCashCard(c) : !!(c && (c.isCash || c.bankId === 'tunai' || c.kind === 'cash'));
  }

  function cardCurBal(c, y, P) {
    if (!c) return 0;
    if (typeof cardCurrentBal === 'function') return cardCurrentBal(c, y || curYear(), P || (typeof kasLinked === 'function' ? kasLinked() : null));
    return Math.max(0, Math.round(+c.bal || 0));
  }

  function cloneCards(list) {
    return (Array.isArray(list) ? list : []).map(function (c) { return Object.assign({}, c); });
  }

  function periodLabel(y, m) {
    var mon = typeof MON !== 'undefined' ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var yy = y != null ? +y : curYear();
    var mm = m != null ? +m : (typeof smEff === 'function' ? smEff() : 0);
    if (isNaN(mm) || mm < 0 || mm > 11) mm = 0;
    return mon[mm] + ' ' + yy;
  }

  function fmtDateShort(iso, withYear) {
    if (!iso || iso.length < 10) return iso || '—';
    var mon = typeof MON !== 'undefined' ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var d = parseInt(iso.slice(8, 10), 10);
    var m = parseInt(iso.slice(5, 7), 10) - 1;
    var y = iso.slice(0, 4);
    return withYear ? (d + ' ' + (mon[m] || '') + ' ' + y) : (d + ' ' + (mon[m] || ''));
  }

  function attachRpFmt(inp) {
    if (!inp || inp._dcRpFmt) return;
    inp._dcRpFmt = true;
    inp.addEventListener('input', function () {
      var raw = String(inp.value || '');
      var digits = raw.replace(/\D+/g, '');
      var fmt = digits ? parseInt(digits, 10).toLocaleString('id-ID') : '';
      if (fmt !== raw) inp.value = fmt;
    });
  }

  function wrapRp(inp) {
    if (!inp) return;
    attachRpFmt(inp);
    if (inp.parentNode && inp.parentNode.classList && inp.parentNode.classList.contains('p11-rp-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'p11-rp-wrap';
    inp.parentNode.insertBefore(wrap, inp);
    var pre = document.createElement('span');
    pre.className = 'p11-rp-pre';
    pre.setAttribute('aria-hidden', 'true');
    pre.textContent = 'Rp';
    wrap.appendChild(pre);
    wrap.appendChild(inp);
  }

  function cardVars(card, isBack) {
    var bg = (isBack && card.backBg) ? card.backBg : (card.bg || 'linear-gradient(135deg,#0B3B8C,#071D46)');
    var ink = card.ink || (card.isLight ? '#0F172A' : '#FFFFFF');
    var muted = card.muted || (card.isLight ? 'rgba(15,23,42,0.68)' : 'rgba(255,255,255,0.74)');
    var light = card.isLight ? 1 : 0;
    return {
      isLight: !!card.isLight,
      attr: 'data-light="' + light + '" style="--p11-bg:' + escS(bg) + ';--p11-ink:' + escS(ink) + ';--p11-muted:' + escS(muted) + ';--p11-solid:' + escS(card.solid || '#0F52BA') + ';"'
    };
  }

  function bankMarkInner(card) {
    var txt = String(card.mark || card.bank || 'DB').slice(0, 4).toUpperCase();
    return '<span style="font-size:10px;font-weight:900;letter-spacing:0.04em;">' + escS(txt) + '</span>';
  }

  function chipSvg(isGold) {
    var c1 = isGold ? '#F6E2A2' : '#E2E8F0';
    var c2 = isGold ? '#B78828' : '#94A3B8';
    return '<svg class="p11-chip-svg" width="38" height="28" viewBox="0 0 38 28" aria-hidden="true">' +
      '<rect x="1" y="1" width="36" height="26" rx="5" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="1.2"/>' +
      '<path d="M12 1v26M26 1v26M1 10h11M1 18h11M26 10h11M26 18h11" stroke="' + c2 + '" stroke-width="1"/></svg>';
  }

  function nfcSvg() {
    return '<svg class="p11-nfc-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M8.5 16.5a6.5 6.5 0 0 1 0-9"/><path d="M12 19a10 10 0 0 1 0-14"/><path d="M15.5 21a13.5 13.5 0 0 1 0-18"/></svg>';
  }

  function tierShort(card) {
    var nm = String(card.tierName || 'Debit').trim();
    return nm.length > 18 ? nm.slice(0, 17) + '…' : nm;
  }

  function renderFrontInner(card, isDeck) {
    var vars = cardVars(card, false);
    var cash = cardIsCash(card);
    var realArt = safeImgSrc(card.customArt) || safeImgSrc(card.artImg);
    var isGold = /gold|prioritas|premier|private|solitaire|emerald/i.test(card.tierName || '');
    var expMeta = (card.exp && card.exp !== 'Khusus online') ? ('Exp ' + card.exp) : 'Virtual';
    var panLine = cash ? 'Kas Fisik · Tunai' : ('•••• ' + escS(card.last4 || '0000') + (realArt ? '' : (' · ' + escS(expMeta))));
    var inner;
    if (realArt) {
      inner = '<div class="p11-front-shell is-real-art' + (cash ? ' is-cash-card' : '') + '">' +
        '<img class="p11-real-art-bg" src="' + escS(realArt) + '" alt="" decoding="async" draggable="false">' +
        '<div class="p11-real-art-scrim" aria-hidden="true"></div>' +
        '<div class="p11-real-art-overlay">' +
          '<div class="p10-vc-alias" title="' + escS(card.alias) + '">' + escS(card.alias) + '</div>' +
          '<div class="p10-vc-pan">' + panLine + '</div>' +
        '</div></div>';
    } else if (cash) {
      inner = '<div class="p11-front-shell is-cash-card">' +
        '<div class="p11-fc-top">' +
          '<div class="p11-bank-lockup"><span class="p11-bank-mark">' + bankMarkInner(card) + '</span><span class="p11-bank-brand">Dompet Tunai</span></div>' +
          '<span class="p11-tier-tag p11-cash-badge">TUNAI</span>' +
        '</div>' +
        '<div class="p11-fc-mid"><div class="p11-chip-wrap"><span class="p11-cash-emblem">KAS FISIK</span></div></div>' +
        '<div class="p11-fc-bot">' +
          '<div class="p11-holder-overlay"><div class="p10-vc-alias" title="' + escS(card.alias) + '">' + escS(card.alias || 'Dompet Tunai') + '</div><div class="p10-vc-pan">Kas Fisik · Uang Tunai</div></div>' +
          '<span class="p11-net-emblem is-cash-net"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6.5" width="19" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 10v4M18 10v4"/></svg></span>' +
        '</div></div>';
    } else {
      inner = '<div class="p11-front-shell">' +
        '<div class="p11-fc-top">' +
          '<div class="p11-bank-lockup"><span class="p11-bank-mark">' + bankMarkInner(card) + '</span><span class="p11-bank-brand">' + escS(card.bank) + '</span></div>' +
          '<span class="p11-tier-tag">' + escS(tierShort(card)) + '</span>' +
        '</div>' +
        '<div class="p11-fc-mid"><div class="p11-chip-wrap">' + (card.virt ? '<span class="p11-virt-chip">VIRTUAL</span>' : chipSvg(isGold)) + nfcSvg() + '</div></div>' +
        '<div class="p11-fc-bot">' +
          '<div class="p11-holder-overlay"><div class="p10-vc-alias" title="' + escS(card.alias) + '">' + escS(card.alias) + '</div><div class="p10-vc-pan">' + panLine + '</div></div>' +
          '<span class="p11-net-emblem">' + escS(card.network || 'GPN') + '</span>' +
        '</div></div>';
    }
    if (isDeck) return '<div class="p7-face p7-face-front" ' + vars.attr + '>' + inner + '</div>';
    return { vars: vars, html: inner };
  }

  function renderBackInner(card, isDeck) {
    var vars = cardVars(card, true);
    var bodyCls = isDeck ? 'p7-back-body' : 'p11-prev-bbody';
    if (cardIsCash(card)) {
      return {
        vars: vars,
        isCash: true,
        html: '<div class="' + bodyCls + ' is-cash-back">' +
          '<div class="p11-cash-back-strip">Tanpa nomor kartu &amp; CVV · Kas fisik</div>' +
          '<div class="p7-back-grid">' +
            '<div><div class="p7-meta-k">Jenis</div><div class="p7-meta-v">Dompet Tunai</div></div>' +
            '<div><div class="p7-meta-k">Nama Dompet</div><div class="p7-meta-v">' + escS(card.alias || 'Dompet Tunai') + '</div></div>' +
            '<div><div class="p7-meta-k">Media</div><div class="p7-meta-v">Uang Fisik / Tunai</div></div>' +
            '<div><div class="p7-meta-k">Nomor Kartu</div><div class="p7-meta-v">Tidak ada</div></div>' +
          '</div>' +
          '<div class="p7-back-note"><span>Kas Fisik · Tunai</span><span>RenKeu Wallet</span></div></div>'
      };
    }
    var magCls = isDeck ? 'p7-mag' : 'p11-prev-mag';
    return {
      vars: vars,
      isCash: false,
      html: '<div class="' + magCls + '"></div>' +
        '<div class="' + bodyCls + '">' +
          '<div class="p11-sig-row"><div class="p11-sig-strip">Otorisasi Tanda Tangan</div><div class="p11-cvv-box">CVV •••</div></div>' +
          '<div class="p7-back-grid">' +
            '<div><div class="p7-meta-k">Jenis Kartu</div><div class="p7-meta-v">' + escS(card.tierName || 'Debit') + '</div></div>' +
            '<div><div class="p7-meta-k">Berlaku</div><div class="p7-meta-v">' + escS(card.exp || '—') + '</div></div>' +
            '<div><div class="p7-meta-k">Nomor Kartu</div><div class="p7-meta-v" style="font-family:var(--font-mono);">••••  ••••  ••••  ' + escS(card.last4 || '0000') + '</div></div>' +
            '<div><div class="p7-meta-k">Jaringan</div><div class="p7-meta-v">' + escS(card.network || 'GPN') + '</div></div>' +
          '</div>' +
          '<div class="p7-back-note"><span>' + escS(card.callCenter || card.bank) + '</span><span>Kartu Debit Indonesia</span></div></div>'
    };
  }

  function renderPreviewFlip(hostId, card, flipped, inactive) {
    var host = document.getElementById(hostId);
    if (!host) return;
    var fRes = renderFrontInner(card, false);
    var bRes = renderBackInner(card, false);
    host.innerHTML =
      '<div class="p11-prev-stage p10-vcard' + (inactive ? ' is-inactive' : '') + (cardIsCash(card) ? ' is-cash-stage' : '') + '">' +
        '<div class="p11-prev-flip' + (flipped ? ' is-flipped' : '') + '">' +
          '<div class="p11-prev-face p11-prev-front" ' + fRes.vars.attr + '>' + fRes.html + '</div>' +
          '<div class="p11-prev-face p11-prev-back' + (bRes.isCash ? ' is-cash-back' : '') + '" ' + bRes.vars.attr + '>' + bRes.html + '</div>' +
        '</div>' +
        '<div class="p10-vcard-overlay"><span class="p10-vcard-badge">Nonaktif</span></div>' +
      '</div>';
  }

  function vcardMarkup(c) {
    var fRes = renderFrontInner(c, false);
    return '<div class="p10-vcard' + (cardActive(c) ? '' : ' is-inactive') + '" ' + fRes.vars.attr + '>' +
      '<div class="p10-vcard-inner">' + fRes.html + '</div>' +
      '<div class="p10-vcard-overlay"><span class="p10-vcard-badge">Nonaktif</span></div></div>';
  }

  function miniCardMarkup(c, variant) {
    var fRes = renderFrontInner(c, false);
    var cls = 'p14-mini-card' + (variant === 'pill' ? ' is-pill' : '') + (cardActive(c) ? '' : ' is-inactive');
    return '<span class="' + cls + '" data-light="' + (fRes.vars.isLight ? '1' : '0') + '" aria-hidden="true">' +
      '<span class="p14-mini-stage" ' + fRes.vars.attr + '>' + fRes.html + '</span></span>';
  }

  window.rkDeskCardFront = renderFrontInner;
  window.rkDeskCardBack = renderBackInner;
  window.rkDeskMiniCard = miniCardMarkup;
  window.rkDeskVcard = vcardMarkup;

  function bankOptsHtml(selectedId) {
    var cat = typeof ID_DEBIT_CATALOG !== 'undefined' ? ID_DEBIT_CATALOG : [];
    var groups = [];
    var byGrp = {};
    cat.forEach(function (b) {
      if (!byGrp[b.group]) { byGrp[b.group] = []; groups.push(b.group); }
      byGrp[b.group].push(b);
    });
    return groups.map(function (g) {
      return '<optgroup label="' + escS(g) + '">' + byGrp[g].map(function (b) {
        return '<option value="' + escS(b.id) + '"' + (b.id === selectedId ? ' selected' : '') + '>' + escS(b.name) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }

  function tierOptsHtml(bankId, selectedTier) {
    var found = typeof rkFindCardDesign === 'function' ? rkFindCardDesign(bankId, '') : null;
    var tiers = (found && found.bank && found.bank.tiers) || [];
    return tiers.map(function (tr) {
      return '<option value="' + escS(tr.id) + '"' + (tr.id === selectedTier ? ' selected' : '') + '>' + escS(tr.name + ' (' + tr.net + ')') + '</option>';
    }).join('');
  }

  function closeAllDd(restoreFocus) {
    if (!p10ActiveDd) return;
    var dd = p10ActiveDd;
    p10ActiveDd = null;
    dd.trig.classList.remove('is-open');
    dd.trig.setAttribute('aria-expanded', 'false');
    dd.menu.classList.remove('is-open');
    if (dd.searchIn) dd.searchIn.value = '';
    if (restoreFocus && dd.trig) { try { dd.trig.focus(); } catch (_) {} }
  }

  function ddSwatch(selId, val) {
    if (!val) return '#64748B';
    if (selId.indexOf('trf') >= 0) {
      var cObj = yearCards().filter(function (c) { return c && c.id === val; })[0];
      if (cObj && cObj.solid) return cObj.solid;
    }
    if (typeof rkFindCardDesign === 'function') {
      var d = selId.indexOf('bank') >= 0 ? rkFindCardDesign(val, '') : rkFindCardDesign('', val);
      if (d && d.tier && d.tier.solid) return d.tier.solid;
    }
    return '#0F52BA';
  }

  function mountDropdown(selectEl, opts) {
    if (!selectEl || selectEl._p11Dd) return selectEl ? selectEl._p11Dd : null;
    opts = opts || {};
    var shell = document.getElementById('browser-shell') || document.body;
    var selId = selectEl.id || ('p11-dd-' + Math.random().toString(36).slice(2, 6));
    selectEl.classList.add('p11-sr-select');

    var wrap = document.createElement('div');
    wrap.className = 'p11-dd';
    wrap.setAttribute('data-p11-dd-for', selId);
    selectEl.parentNode.insertBefore(wrap, selectEl.nextSibling);

    var trig = document.createElement('button');
    trig.type = 'button';
    trig.className = 'p11-dd-trig';
    trig.id = selId + '-dd-trig';
    trig.setAttribute('aria-haspopup', 'listbox');
    trig.setAttribute('aria-expanded', 'false');
    trig.innerHTML = '<span class="p11-dd-trig-l"><span class="p11-dd-swatch"></span><span class="p11-dd-label">—</span></span>' +
      '<svg class="p11-dd-chev" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9l6 6 6-6"/></svg>';
    wrap.appendChild(trig);

    var menu = document.createElement('div');
    menu.className = 'p11-dd-menu';
    menu.id = selId + '-dd-menu';
    menu.setAttribute('role', 'listbox');
    var searchIn = null;
    if (opts.searchable) {
      var sw = document.createElement('div');
      sw.className = 'p11-dd-search-wrap';
      sw.innerHTML = '<svg class="p11-dd-search-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>' +
        '<input type="text" class="p11-dd-search" placeholder="' + escS(opts.searchPlaceholder || 'Cari...') + '" />';
      menu.appendChild(sw);
      searchIn = sw.querySelector('.p11-dd-search');
    }
    var listEl = document.createElement('div');
    listEl.className = 'p11-dd-list';
    menu.appendChild(listEl);
    shell.appendChild(menu);

    function sync() {
      var opt = selectEl.options && selectEl.selectedIndex >= 0 ? selectEl.options[selectEl.selectedIndex] : null;
      var lbl = trig.querySelector('.p11-dd-label');
      var swEl = trig.querySelector('.p11-dd-swatch');
      if (lbl) lbl.textContent = opt ? opt.textContent : 'Pilih...';
      if (swEl) swEl.style.background = ddSwatch(selId, opt ? opt.value : '');
    }

    function renderOpts(qRaw) {
      var q = String(qRaw || '').trim().toLowerCase();
      var cur = selectEl.value;
      var html = '';
      var cnt = 0;
      Array.prototype.slice.call(selectEl.children).forEach(function (ch) {
        if (ch.tagName === 'OPTGROUP') {
          var gOpts = Array.prototype.slice.call(ch.children).filter(function (o) {
            return !q || o.textContent.toLowerCase().indexOf(q) >= 0 || ch.label.toLowerCase().indexOf(q) >= 0 || o.value.toLowerCase().indexOf(q) >= 0;
          });
          if (gOpts.length) {
            html += '<div class="p11-dd-grp">' + escS(ch.label) + '</div>';
            gOpts.forEach(function (o) {
              cnt++;
              var sel = o.value === cur;
              html += '<button type="button" role="option" aria-selected="' + sel + '" class="p11-dd-opt' + (sel ? ' is-selected' : '') + '" data-p11-opt-val="' + escS(o.value) + '">' +
                '<span class="p11-dd-opt-l"><span class="p11-dd-swatch" style="background:' + escS(ddSwatch(selId, o.value)) + ';"></span><span class="p11-dd-opt-txt">' + escS(o.textContent) + '</span></span></button>';
            });
          }
        } else if (ch.tagName === 'OPTION') {
          if (!q || ch.textContent.toLowerCase().indexOf(q) >= 0 || ch.value.toLowerCase().indexOf(q) >= 0) {
            cnt++;
            var sel2 = ch.value === cur;
            html += '<button type="button" role="option" aria-selected="' + sel2 + '" class="p11-dd-opt' + (sel2 ? ' is-selected' : '') + '" data-p11-opt-val="' + escS(ch.value) + '">' +
              '<span class="p11-dd-opt-l"><span class="p11-dd-swatch" style="background:' + escS(ddSwatch(selId, ch.value)) + ';"></span><span class="p11-dd-opt-txt">' + escS(ch.textContent) + '</span></span></button>';
          }
        }
      });
      listEl.innerHTML = cnt ? html : '<div class="p11-dd-empty">Tidak ditemukan</div>';
    }

    var dd = { select: selectEl, trig: trig, menu: menu, searchIn: searchIn, sync: sync };
    selectEl._p11Dd = dd;

    trig.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (p10ActiveDd === dd) { closeAllDd(true); return; }
      closeAllDd(false);
      renderOpts('');
      var r = trig.getBoundingClientRect();
      var vw = window.innerWidth || 1280;
      menu.style.width = Math.max(220, Math.round(r.width || 240)) + 'px';
      menu.style.left = Math.round(Math.max(8, Math.min(vw - (r.width || 240) - 8, r.left))) + 'px';
      menu.style.top = Math.round((r.bottom || 120) + 6) + 'px';
      menu.style.bottom = 'auto';
      p10ActiveDd = dd;
      trig.classList.add('is-open');
      trig.setAttribute('aria-expanded', 'true');
      menu.classList.add('is-open');
      if (searchIn) setTimeout(function () { try { searchIn.focus(); } catch (_) {} }, 20);
    });
    if (searchIn) searchIn.addEventListener('input', function () { renderOpts(searchIn.value); });
    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-p11-opt-val]');
      if (!btn) return;
      e.stopPropagation();
      selectEl.value = btn.getAttribute('data-p11-opt-val');
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
      closeAllDd(true);
    });
    selectEl.addEventListener('change', sync);
    sync();
    return dd;
  }

  function syncDd(sel) { if (sel && sel._p11Dd) sel._p11Dd.sync(); }

  /* ---------- Commit Cards Directly to Canonical ALL.data[year].cards ---------- */
  function commitYearCards(y, nextList) {
    var yr = +y || curYear();
    var hydrated = (Array.isArray(nextList) ? nextList : []).map(function (c, i) {
      return typeof rkHydrateCard === 'function' ? rkHydrateCard(c, i) : Object.assign({}, c);
    });
    if (typeof ALL !== 'undefined' && ALL.data) {
      if (!ALL.data[yr]) {
        ALL.data[yr] = { year: yr, saldo: 0, startMonth: 0, smManual: false, items: [], paid: {}, skip: {}, real: {}, cards: [] };
      }
      ALL.data[yr].cards = hydrated;
    }
    if (yr === curYear() && typeof S !== 'undefined' && S) {
      S.cards = hydrated;
    }
    if (typeof rkSyncYearSaldoFromCards === 'function') {
      rkSyncYearSaldoFromCards(yr);
    }
    if (typeof save === 'function') save();
    if (yr === curYear() && typeof renderAll === 'function') renderAll();
    renderP10Cards();
    if (typeof window.rkDeskRefreshBento === 'function') window.rkDeskRefreshBento();
  }
  window.rkDeskCommitCards = commitYearCards;

  /* ---------- #yr-panel Multi-Card Manager ---------- */
  function buildYrPanelCardsUi() {
    var yp = document.getElementById('yr-panel');
    if (!yp || document.getElementById('p11-yr-section')) return;
    var body = yp.querySelector('.modal-body');
    if (!body) return;
    var oldSaldo = document.getElementById('saldo');
    if (oldSaldo && oldSaldo.closest('.field')) oldSaldo.closest('.field').hidden = true;
    var h2 = document.getElementById('yr-h2');
    if (h2) h2.textContent = 'Atur Tahun & Kartu Debit';

    var sec = document.createElement('div');
    sec.id = 'p11-yr-section';
    sec.className = 'p11-yr-sec';
    sec.innerHTML =
      '<div class="p11-yr-head"><span class="p11-yr-title">Daftar Kartu &amp; Dompet Tunai</span><span class="badge badge-neutral mono pv" id="p11-yr-total-badge">Rp 0</span></div>' +
      '<div class="p11-yr-list" id="p11-yr-list"></div>' +
      '<div class="p11-yr-form">' +
        '<div class="p11-yr-form-grid">' +
          '<div class="field"><label class="field-label" for="p11-yr-bank">Bank / Jenis</label><select class="input" id="p11-yr-bank"></select></div>' +
          '<div class="field"><label class="field-label" for="p11-yr-tier">Varian Kartu</label><select class="input" id="p11-yr-tier"></select></div>' +
          '<div class="field"><div class="kas-note-head"><label class="field-label" for="p11-yr-alias">Nama Kartu</label><span class="kas-note-cnt" id="p11-yr-alias-cnt">0/20</span></div><input class="input" id="p11-yr-alias" maxlength="20" placeholder="mis. Tabungan Utama" /></div>' +
          '<div class="field" id="p11-yr-last4-field"><label class="field-label" for="p11-yr-last4">4 Digit Terakhir</label><input class="input mono" id="p11-yr-last4" maxlength="4" inputmode="numeric" placeholder="9104" /><div class="p11-last4-err" id="p11-yr-last4-err" hidden></div></div>' +
          '<div class="field" id="p11-yr-bal-field"><label class="field-label" for="p11-yr-bal">Saldo (Rp)</label><input class="input mono" id="p11-yr-bal" type="text" inputmode="numeric" placeholder="2.000.000" /></div>' +
        '</div>' +
        '<div class="p23-cash-info" id="p11-yr-cash-info" hidden><span class="p23-cash-pill">TUNAI</span><span>Dompet uang fisik tidak memakai nomor kartu atau CVV.</span></div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="p11-yr-cancel-edit" hidden>Batal</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="p11-yr-add-btn">+ Tambah Kartu</button>' +
        '</div>' +
      '</div>';
    body.appendChild(sec);

    var bSel = document.getElementById('p11-yr-bank');
    var tSel = document.getElementById('p11-yr-tier');
    var alIn = document.getElementById('p11-yr-alias');
    var l4In = document.getElementById('p11-yr-last4');
    var balIn = document.getElementById('p11-yr-bal');
    bSel.innerHTML = bankOptsHtml('bca');
    tSel.innerHTML = tierOptsHtml('bca', '');
    wrapRp(balIn);
    mountDropdown(bSel, { searchable: true, searchPlaceholder: 'Cari bank atau Tunai...' });
    mountDropdown(tSel, { searchable: false });

    bSel.addEventListener('change', function () {
      tSel.innerHTML = tierOptsHtml(bSel.value, '');
      syncDd(tSel);
      syncYrFormMode();
    });
    alIn.addEventListener('input', function () {
      var cnt = document.getElementById('p11-yr-alias-cnt');
      if (cnt) {
        cnt.textContent = alIn.value.length + '/20';
        cnt.classList.toggle('is-full', alIn.value.length >= 20);
      }
    });
    l4In.addEventListener('input', function () {
      var d = String(l4In.value || '').replace(/\D+/g, '').slice(0, 4);
      if (l4In.value !== d) l4In.value = d;
      yrLast4ErrText = '';
      var er = document.getElementById('p11-yr-last4-err');
      if (er) { er.hidden = true; er.textContent = ''; }
    });
    document.getElementById('p11-yr-add-btn').addEventListener('click', handleYrCardSave);
    document.getElementById('p11-yr-cancel-edit').addEventListener('click', function () {
      yrEditCardId = '';
      resetYrCardForm();
    });
    document.getElementById('p11-yr-list').addEventListener('click', function (e) {
      var editBtn = e.target.closest('[data-p11-yr-edit]');
      if (editBtn) {
        var cid = editBtn.getAttribute('data-p11-yr-edit');
        var c = yrDraftCards.filter(function (x) { return x.id === cid; })[0];
        if (!c) return;
        yrEditCardId = c.id;
        bSel.value = c.bankId || 'bca';
        tSel.innerHTML = tierOptsHtml(bSel.value, c.tierId || '');
        tSel.value = c.tierId || '';
        syncDd(bSel);
        syncDd(tSel);
        alIn.value = c.alias || '';
        l4In.value = cardIsCash(c) ? '' : (c.last4 || '');
        balIn.value = fmtTh(c.bal || 0);
        syncYrFormMode();
        var cnt = document.getElementById('p11-yr-alias-cnt');
        if (cnt) cnt.textContent = alIn.value.length + '/20';
        return;
      }
      var togBtn = e.target.closest('[data-p11-yr-tog]');
      if (togBtn) {
        var tid = togBtn.getAttribute('data-p11-yr-tog');
        yrDraftCards = yrDraftCards.map(function (x) {
          return x.id === tid ? Object.assign({}, x, { active: !cardActive(x) }) : x;
        });
        renderYrDraftList();
        return;
      }
      var delBtn = e.target.closest('[data-p11-yr-del]');
      if (delBtn) {
        var did = delBtn.getAttribute('data-p11-yr-del');
        yrDraftCards = yrDraftCards.filter(function (x) { return x.id !== did; });
        if (yrEditCardId === did) { yrEditCardId = ''; resetYrCardForm(); }
        renderYrDraftList();
      }
    });
  }

  function syncYrFormMode() {
    var bSel = document.getElementById('p11-yr-bank');
    var l4Wrap = document.getElementById('p11-yr-last4-field');
    var l4In = document.getElementById('p11-yr-last4');
    var balWrap = document.getElementById('p11-yr-bal-field');
    var balIn = document.getElementById('p11-yr-bal');
    var cashInfo = document.getElementById('p11-yr-cash-info');
    var addBtn = document.getElementById('p11-yr-add-btn');
    var cancelBtn = document.getElementById('p11-yr-cancel-edit');
    if (!bSel) return;
    var isCash = String(bSel.value || '').toLowerCase() === 'tunai';
    var isEdit = !!yrEditCardId;
    if (l4Wrap) l4Wrap.hidden = isCash;
    if (l4In) l4In.disabled = isCash;
    if (cashInfo) cashInfo.hidden = !isCash;
    // Kunci & sembunyikan Saldo Awal saat edit kartu terdaftar
    if (balWrap) balWrap.hidden = isEdit;
    if (balIn) balIn.disabled = isEdit;
    if (addBtn) addBtn.textContent = isEdit ? 'Simpan Kartu' : '+ Tambah Kartu';
    if (cancelBtn) cancelBtn.hidden = !isEdit;
  }

  function resetYrCardForm() {
    var bSel = document.getElementById('p11-yr-bank');
    var tSel = document.getElementById('p11-yr-tier');
    var alIn = document.getElementById('p11-yr-alias');
    var l4In = document.getElementById('p11-yr-last4');
    var balIn = document.getElementById('p11-yr-bal');
    if (bSel) { bSel.value = 'bca'; syncDd(bSel); }
    if (tSel) { tSel.innerHTML = tierOptsHtml('bca', ''); syncDd(tSel); }
    if (alIn) alIn.value = '';
    if (l4In) l4In.value = '';
    if (balIn) balIn.value = '';
    var cnt = document.getElementById('p11-yr-alias-cnt');
    if (cnt) { cnt.textContent = '0/20'; cnt.classList.remove('is-full'); }
    var er = document.getElementById('p11-yr-last4-err');
    if (er) { er.hidden = true; er.textContent = ''; }
    yrEditCardId = '';
    syncYrFormMode();
  }

  function handleYrCardSave() {
    var bSel = document.getElementById('p11-yr-bank');
    var tSel = document.getElementById('p11-yr-tier');
    var alIn = document.getElementById('p11-yr-alias');
    var l4In = document.getElementById('p11-yr-last4');
    var balIn = document.getElementById('p11-yr-bal');
    var errEl = document.getElementById('p11-yr-last4-err');
    if (!bSel || !tSel) return;
    var isCash = String(bSel.value || '').toLowerCase() === 'tunai';
    var last4 = isCash ? '' : String((l4In && l4In.value) || '').replace(/\D+/g, '');
    if (!isCash && last4.length !== 4) {
      yrLast4ErrText = 'Isi tepat 4 digit terakhir kartu.';
      if (errEl) { errEl.textContent = yrLast4ErrText; errEl.hidden = false; }
      shakeEl(l4In);
      return;
    }
    var dup = isCash ? null : yrDraftCards.filter(function (c) {
      return c && !cardIsCash(c) && c.id !== yrEditCardId && String(c.last4 || '') === last4;
    })[0];
    if (dup) {
      yrLast4ErrText = '4 digit ini sudah dipakai oleh ' + (dup.alias || dup.bank || 'kartu lain');
      if (errEl) { errEl.textContent = yrLast4ErrText; errEl.hidden = false; }
      shakeEl(l4In);
      return;
    }
    var alias = String((alIn && alIn.value) || '').trim() || (isCash ? 'Dompet Tunai' : 'Kartu Debit');
    if (yrEditCardId) {
      yrDraftCards = yrDraftCards.map(function (c) {
        if (c.id !== yrEditCardId) return c;
        return typeof rkHydrateCard === 'function'
          ? rkHydrateCard(Object.assign({}, c, {
              bankId: bSel.value,
              tierId: tSel.value,
              alias: alias,
              last4: isCash ? '' : last4,
              bal: c.bal // saldo awal tetap terkunci
            }))
          : Object.assign({}, c, { bankId: bSel.value, tierId: tSel.value, alias: alias, last4: isCash ? '' : last4 });
      });
    } else {
      var balVal = parseAmt(balIn ? balIn.value : 0);
      var newId = (isCash ? 'tunai-' : (bSel.value + '-')) + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      var rawNew = { id: newId, bankId: bSel.value, tierId: tSel.value, alias: alias, last4: isCash ? '' : last4, active: true, bal: balVal };
      yrDraftCards.push(typeof rkHydrateCard === 'function' ? rkHydrateCard(rawNew, yrDraftCards.length) : rawNew);
    }
    resetYrCardForm();
    renderYrDraftList();
  }

  function renderYrDraftList() {
    var listEl = document.getElementById('p11-yr-list');
    var sumEl = document.getElementById('yr-sum');
    var totBadge = document.getElementById('p11-yr-total-badge');
    var doneBtn = document.getElementById('yr-done');
    if (!listEl) return;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var actTotal = yrDraftCards.reduce(function (s, c) {
      return cardActive(c) ? s + cardCurBal(c, yrDraftYear, P) : s;
    }, 0);
    var actCnt = yrDraftCards.filter(cardActive).length;
    var dispTotal = yrDraftCards.length > 0 ? actTotal : (typeof S !== 'undefined' && S ? (+S.saldo || 0) : 0);
    if (sumEl) sumEl.textContent = actCnt + ' kartu aktif · Total ' + fmtRp(dispTotal) + ' · ' + periodLabel(yrDraftYear);
    if (totBadge) totBadge.textContent = fmtRp(dispTotal);
    if (doneBtn) {
      var lockOnb = !!(window._rkDeskOnbActive && yrDraftCards.length === 0);
      doneBtn.disabled = lockOnb;
      doneBtn.title = lockOnb ? 'Tambahkan minimal 1 kartu atau dompet tunai untuk mulai' : '';
    }
    if (!yrDraftCards.length) {
      listEl.innerHTML = '<div style="padding:12px;border:1px dashed var(--border-strong);border-radius:12px;color:var(--text-muted);font-size:0.8rem;text-align:center;">Belum ada kartu terdaftar. Tambahkan kartu debit atau Dompet Tunai di bawah.</div>';
      return;
    }
    listEl.innerHTML = yrDraftCards.map(function (c) {
      var isAct = cardActive(c);
      var cash = cardIsCash(c);
      var curB = cardCurBal(c, yrDraftYear, P);
      return '<div class="p11-yr-row' + (isAct ? '' : ' is-inactive') + '">' +
        miniCardMarkup(c, 'row') +
        '<div class="p11-yr-meta">' +
          '<div class="p11-yr-name">' + escS(c.alias || c.bank) + (isAct ? '' : ' <span class="badge badge-neutral">Nonaktif</span>') + '</div>' +
          '<div class="p11-yr-sub">' + escS(cash ? 'Kas Fisik · Tunai' : (c.bank + ' · •••• ' + (c.last4 || '0000'))) + '</div>' +
        '</div>' +
        '<div class="p11-yr-bal mono pv">' + fmtRp(curB) + '</div>' +
        '<div class="p11-yr-acts">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-p11-yr-edit="' + escS(c.id) + '">Ubah</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-p11-yr-tog="' + escS(c.id) + '">' + (isAct ? 'Nonaktif' : 'Aktifkan') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" style="color:var(--crimson);" data-p11-yr-del="' + escS(c.id) + '">Hapus</button>' +
        '</div></div>';
    }).join('');
  }

  function openYrPanelV2() {
    buildYrPanelCardsUi();
    yrDraftYear = curYear();
    yrDraftCards = cloneCards(yearCards(yrDraftYear));
    resetYrCardForm();
    if (typeof brPopulateYrControls === 'function') brPopulateYrControls();
    renderYrDraftList();
    if (typeof brOpenModal === 'function') brOpenModal('yr-panel');
    else {
      var yp = document.getElementById('yr-panel');
      if (yp) yp.hidden = false;
    }
    var sumEl = document.getElementById('yr-sum');
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var actTotal = yrDraftCards.reduce(function (s, c) { return cardActive(c) ? s + cardCurBal(c, yrDraftYear, P) : s; }, 0);
    var dispTotal = yrDraftCards.length > 0 ? actTotal : (typeof S !== 'undefined' && S ? (+S.saldo || 0) : 0);
    if (sumEl) sumEl.textContent = yrDraftCards.filter(cardActive).length + ' kartu aktif · Total ' + fmtRp(dispTotal) + ' · ' + periodLabel(yrDraftYear);
  }
  window.brOpenYrPanel = openYrPanelV2;

  function saveYrPanelV2() {
    var yrEl = document.getElementById('year');
    var smEl = document.getElementById('sm');
    var targetY = yrEl ? Math.max(1900, Math.min(2200, Math.round(+yrEl.value || curYear()))) : curYear();
    if (window._rkDeskOnbActive && yrDraftCards.length === 0) {
      shakeEl(document.getElementById('p11-yr-add-btn'));
      return;
    }
    var isNewYear = typeof ALL !== 'undefined' && ALL.data && !ALL.data[targetY];
    var cardsToSave = cloneCards(yrDraftCards);
    if (isNewYear && targetY !== yrDraftYear && cardsToSave.length) {
      var P = typeof kasLinked === 'function' ? kasLinked() : null;
      cardsToSave = cardsToSave.map(function (c) {
        return Object.assign({}, c, { bal: Math.max(0, cardCurBal(c, yrDraftYear, P)) });
      });
    }
    if (typeof switchYear === 'function' && targetY !== curYear()) {
      switchYear(targetY);
    }
    if (smEl && typeof S !== 'undefined' && S) {
      var prevSm = typeof smEff === 'function' ? String(smEff()) : '';
      if (smEl.value !== prevSm) {
        if (typeof smEl.onchange === 'function') smEl.onchange.call(smEl);
        else smEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    if (cardsToSave.length > 0 || (typeof ALL !== 'undefined' && ALL.data && ALL.data[targetY] && Array.isArray(ALL.data[targetY].cards) && ALL.data[targetY].cards.length > 0)) {
      commitYearCards(targetY, cardsToSave);
    } else if (typeof save === 'function') {
      save();
      if (typeof renderAll === 'function') renderAll();
    }
    if (window._rkDeskOnbActive && cardsToSave.length > 0 && typeof window.rkDeskMarkOnbDone === 'function') {
      window.rkDeskMarkOnbDone(typeof sbUser !== 'undefined' ? sbUser : null);
    }
    if (typeof brCloseModal === 'function') brCloseModal('yr-panel');
    else { var yp = document.getElementById('yr-panel'); if (yp) yp.hidden = true; }
    if (typeof toast === 'function') toast('Pengaturan & kartu ' + targetY + ' disimpan');
  }

  /* ---------- Sub-Tab Transaksi / Kartu inside #tab-kas ---------- */
  function positionP10Ind(btnSel, indId) {
    var btn = document.querySelector(btnSel);
    var ind = document.getElementById(indId);
    if (!btn || !ind || !btn.offsetWidth) return;
    ind.style.width = btn.offsetWidth + 'px';
    ind.style.transform = 'translate3d(' + btn.offsetLeft + 'px, 0, 0)';
  }

  function cardMonthSpent(card, y, P) {
    if (!card || !P || !Array.isArray(P.tx)) return 0;
    var today = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var mk = (+today.slice(0, 4) === y ? today.slice(0, 7) : (y + '-12'));
    return P.tx.reduce(function (s, tx) {
      if (!tx || tx.cardId !== card.id || tx.t !== '-') return s;
      if (String(tx.d || '').slice(0, 7) !== mk) return s;
      if (typeof isTransferTx === 'function' && isTransferTx(tx)) return s;
      if (tx.isTransfer || tx.transferRole === 'out' || tx.transferRole === 'in') return s;
      return s + (Number(tx.amt) || 0);
    }, 0);
  }

  function mountP10KasShell() {
    var tabKas = document.getElementById('tab-kas');
    if (!tabKas || document.getElementById('p10-kas-bar')) return;
    var rootStack = tabKas.querySelector('.stack');
    if (!rootStack) return;

    var bar = document.createElement('div');
    bar.id = 'p10-kas-bar';
    bar.innerHTML =
      '<div class="p10-tabs-list" role="tablist" aria-label="Bagian Transaksi">' +
        '<button type="button" class="p10-tab-btn active" role="tab" data-p10-sub="tx" aria-selected="true">Transaksi</button>' +
        '<button type="button" class="p10-tab-btn" role="tab" data-p10-sub="cards" aria-selected="false">Kartu<span class="p10-tab-badge" id="p10-cards-badge">0</span></button>' +
        '<span id="p10-tab-ind" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="p10-bar-actions">' +
        '<button type="button" class="btn btn-secondary btn-sm p10-trf-btn" id="p10-btn-transfer">⇄ Pindah Saldo</button>' +
        '<button type="button" class="btn btn-primary btn-sm p10-add-btn" id="p10-btn-add-card" hidden>+ Tambah Kartu</button>' +
      '</div>';
    tabKas.insertBefore(bar, rootStack);

    var txPane = document.createElement('div');
    txPane.id = 'p10-kas-tx-pane';
    txPane.className = 'stack';
    tabKas.insertBefore(txPane, rootStack);
    txPane.appendChild(rootStack);

    var cardsPane = document.createElement('div');
    cardsPane.id = 'p10-kas-cards-pane';
    cardsPane.hidden = true;
    cardsPane.innerHTML =
      '<div class="card p10-summary">' +
        '<div class="p10-metric"><span class="p10-mlbl">Total saldo debit</span><span class="p10-mval pv" id="p10-sum-bal">Rp 0</span></div>' +
        '<div class="p10-metric"><span class="p10-mlbl">Terpakai bulan ini</span><span class="p10-mval pv" id="p10-sum-spent">Rp 0</span></div>' +
        '<div class="p10-metric"><span class="p10-mlbl">Kartu aktif</span><span class="p10-mval" id="p10-sum-active">0</span></div>' +
        '<div class="p10-metric"><span class="p10-mlbl">Nonaktif</span><span class="p10-mval" id="p10-sum-inactive">0</span></div>' +
        '<div class="p10-filter-seg" id="p10-filter-seg" role="group" aria-label="Filter status kartu">' +
          '<span class="p10-filter-pill" id="p10-filter-pill" aria-hidden="true"></span>' +
          '<button type="button" class="p10-fbtn active" data-p10-filter="all" aria-pressed="true">Semua</button>' +
          '<button type="button" class="p10-fbtn" data-p10-filter="active" aria-pressed="false">Aktif</button>' +
          '<button type="button" class="p10-fbtn" data-p10-filter="inactive" aria-pressed="false">Nonaktif</button>' +
        '</div>' +
      '</div>' +
      '<div class="p10-cards-grid" id="p10-cards-grid"></div>';
    tabKas.appendChild(cardsPane);

    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-p10-sub]');
      if (btn) { setP10SubTab(btn.getAttribute('data-p10-sub')); return; }
      if (e.target.closest('#p10-btn-transfer')) { openTransferModal(); return; }
      if (e.target.closest('#p10-btn-add-card, #p10-btn-add')) { openAddCardModal(); }
    });
    cardsPane.addEventListener('click', function (e) {
      var flt = e.target.closest('[data-p10-filter]');
      if (flt) {
        p10Filter = flt.getAttribute('data-p10-filter') || 'all';
        renderP10Cards();
        return;
      }
      var sw = e.target.closest('[data-p10-toggle]');
      if (sw) {
        e.stopPropagation();
        var cid = sw.getAttribute('data-p10-toggle');
        var next = cloneCards(yearCards()).map(function (c) {
          return c.id === cid ? Object.assign({}, c, { active: !cardActive(c) }) : c;
        });
        commitYearCards(curYear(), next);
        return;
      }
      if (e.target.closest('[data-p10-go-tx]')) { setP10SubTab('tx'); return; }
      var det = e.target.closest('[data-p10-detail]');
      if (det) { openDetailModal(det.getAttribute('data-p10-detail')); return; }
    });
  }

  function setP10SubTab(sub) {
    p10SubTab = sub === 'cards' ? 'cards' : 'tx';
    var bar = document.getElementById('p10-kas-bar');
    var txPane = document.getElementById('p10-kas-tx-pane');
    var cPane = document.getElementById('p10-kas-cards-pane');
    var addBtn = document.getElementById('p10-btn-add-card');
    if (bar) {
      bar.querySelectorAll('.p10-tab-btn').forEach(function (b) {
        var on = b.getAttribute('data-p10-sub') === p10SubTab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    if (txPane) txPane.hidden = p10SubTab !== 'tx';
    if (cPane) cPane.hidden = p10SubTab !== 'cards';
    if (addBtn) addBtn.hidden = p10SubTab !== 'cards';
    renderP10Cards();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        positionP10Ind('#p10-kas-bar .p10-tab-btn.active', 'p10-tab-ind');
        if (p10SubTab === 'cards') positionP10Ind('#p10-filter-seg .p10-fbtn.active', 'p10-filter-pill');
      });
    }
  }
  window.setP10KasSubtab = setP10SubTab;

  function renderP10Cards() {
    var list = yearCards();
    var y = curYear();
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var badge = document.getElementById('p10-cards-badge');
    if (badge) badge.textContent = String(list.length);
    var cardsTotal = typeof totalCardsCurrentBal === 'function'
      ? totalCardsCurrentBal(list, y, P, true)
      : list.reduce(function (s, c) { return cardActive(c) ? s + cardCurBal(c, y, P) : s; }, 0);
    var actTotal = (P && typeof kasBal === 'function') ? kasBal(P).bal : cardsTotal;
    var totSpent = list.reduce(function (s, c) { return s + cardMonthSpent(c, y, P); }, 0);
    var actCnt = list.filter(cardActive).length;
    var inactCnt = list.length - actCnt;

    var sumBal = document.getElementById('p10-sum-bal');
    var sumSp = document.getElementById('p10-sum-spent');
    var sumAct = document.getElementById('p10-sum-active');
    var sumIn = document.getElementById('p10-sum-inactive');
    if (sumBal) sumBal.textContent = fmtRp(actTotal);
    if (sumSp) sumSp.textContent = fmtRp(totSpent);
    if (sumAct) sumAct.textContent = String(actCnt);
    if (sumIn) sumIn.textContent = String(inactCnt);

    var seg = document.getElementById('p10-filter-seg');
    if (seg) {
      seg.querySelectorAll('.p10-fbtn').forEach(function (b) {
        var on = b.getAttribute('data-p10-filter') === p10Filter;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () { positionP10Ind('#p10-filter-seg .p10-fbtn.active', 'p10-filter-pill'); });
      }
    }

    var grid = document.getElementById('p10-cards-grid');
    if (!grid) return;
    var vis = list.filter(function (c) {
      if (p10Filter === 'active') return cardActive(c);
      if (p10Filter === 'inactive') return !cardActive(c);
      return true;
    });
    if (!vis.length) {
      grid.innerHTML = '<div class="card p10-grid-empty">' + (list.length ? 'Tidak ada kartu dengan status ini.' : 'Belum ada kartu debit di tahun ini.') + '</div>';
      return;
    }
    var chev = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
    var allRows = (P && typeof kasRows === 'function') ? kasRows(P) : [];
    grid.innerHTML = vis.map(function (c, idx) {
      var isAct = cardActive(c);
      var curB = cardCurBal(c, y, P);
      var sp = cardMonthSpent(c, y, P);
      var cardTxs = allRows.filter(function (x) {
        return x && x.cardId === c.id && +String(x.d || '').slice(0, 4) === y;
      }).sort(function (a, b) {
        return a.d < b.d ? 1 : (a.d > b.d ? -1 : ((+b.apkRecordedAt || 0) - (+a.apkRecordedAt || 0)));
      }).slice(0, 3);
      var txHtml = cardTxs.length ? cardTxs.map(function (tx) {
        var info = typeof rkResolveTransferInfo === 'function' ? rkResolveTransferInfo(tx, y) : { isTrf: false, isFee: false };
        var isFee = info.isFee || tx.isTransferFee || tx.cat === 'Biaya Admin';
        var nm = isFee
          ? (tx.note || 'Biaya Admin')
          : info.isTrf
            ? (tx.t === '+' ? ('Terima dari ' + info.fromName) : ('Pindah ke ' + info.toName))
            : tx.debt
              ? (tx.note || tx.cat || 'Utang/Piutang')
              : (typeof rkCleanBrandDisplayName === 'function' ? rkCleanBrandDisplayName(tx) : (tx.note || tx.cat || 'Transaksi'));
        var logo = isFee
          ? (typeof brCatLogo === 'function' ? brCatLogo('Biaya Admin', 26) : '')
          : (info.isTrf || tx.debt)
            ? (typeof brCatLogo === 'function' ? brCatLogo(info.isTrf ? 'Pindah Saldo' : (typeof brDebtLogoKey === 'function' ? brDebtLogoKey(tx) : tx.cat), 26) : '')
            : (typeof rkBrandIconHtml === 'function' ? rkBrandIconHtml(tx, 26) : (typeof brCatLogo === 'function' ? brCatLogo(tx.cat, 26) : ''));
        var amtCls = info.isTrf ? ' is-neutral' : (tx.t === '+' ? ' is-in' : '');
        var sgn = info.isTrf ? '' : (tx.t === '+' ? '+' : '-');
        return '<button type="button" class="p10-ctx-row" data-p10-go-tx="1">' +
          logo +
          '<span class="p10-ctx-l"><span class="p10-ctx-name">' + escS(nm) + '</span><span class="p10-ctx-date">' + escS(fmtDateShort(tx.d, false)) + ' · ' + escS(tx.cat || '') + '</span></span>' +
          '<span class="p10-ctx-amt pv' + amtCls + '">' + sgn + fmtRp(tx.amt) + '</span></button>';
      }).join('') : '<div class="p10-ctx-empty">Belum ada transaksi.</div>';

      return '<article class="card p10-card-tile" style="--card-i:' + idx + '" data-p10-idx="' + idx + '" data-p10-card="' + escS(c.id) + '">' +
        vcardMarkup(c) +
        '<div class="p10-usage-row">' +
          '<div class="p10-usage-info"><span class="p10-usage-lbl">Terpakai bulan ini</span><span class="p10-usage-amt pv">' + fmtRp(sp) + '</span></div>' +
          '<div class="p10-switch-col">' +
            '<button type="button" class="p10-switch" role="switch" aria-checked="' + isAct + '" aria-label="Status kartu ' + escS(c.alias) + '" data-p10-toggle="' + escS(c.id) + '"><span class="p10-switch-thumb"></span></button>' +
            '<span class="p10-switch-lbl">' + (isAct ? 'Aktif' : 'Nonaktif') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="p11-bal-row" data-p11-bal-row="' + escS(c.id) + '"><div class="p11-bal-left"><span class="p11-bal-k">Saldo</span><span class="p11-bal-v pv">' + fmtRp(curB) + '</span></div></div>' +
        '<div class="p10-card-txs">' + txHtml + '</div>' +
        '<div class="p10-card-foot"><button type="button" class="p10-detail-btn" data-p10-detail="' + escS(c.id) + '">Detail' + chev + '</button></div>' +
      '</article>';
    }).join('');
  }
  window.renderP10Cards = renderP10Cards;

  /* ---------- Mount Card Modals (#p10-add-modal, #p10-detail-modal, #p10-transfer-modal, #p10-trf-detail-modal, #p12-pay-modal) ---------- */
  function mountCardModals() {
    var shell = document.getElementById('browser-shell');
    if (!shell) return;

    if (!document.getElementById('p10-add-modal')) {
      var addM = document.createElement('div');
      addM.id = 'p10-add-modal';
      addM.className = 'modal-backdrop';
      addM.setAttribute('role', 'dialog');
      addM.setAttribute('aria-modal', 'true');
      addM.setAttribute('aria-labelledby', 'p10-add-title');
      addM.hidden = true;
      addM.innerHTML =
        '<div class="modal-box" style="max-width:560px;">' +
          '<div class="modal-head"><h3 class="card-title" id="p10-add-title">Tambah Kartu / Dompet</h3><button type="button" class="topbar-btn" style="width:32px;padding:0;" data-close-modal="p10-add-modal" aria-label="Tutup">✕</button></div>' +
          '<form id="p10-add-form" novalidate>' +
            '<div class="modal-body">' +
              '<div id="p10-add-prev"></div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;"><span id="p10-add-prev-cap" class="card-sub">—</span><button type="button" class="btn btn-secondary btn-sm" id="p10-add-flip-btn">Lihat Belakang</button></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label class="field-label" for="p10-in-bank-sel">Bank / Jenis</label><select class="input" id="p10-in-bank-sel"></select></div>' +
                '<div class="field"><label class="field-label" for="p10-in-tier-sel">Varian Kartu</label><select class="input" id="p10-in-tier-sel"></select></div>' +
              '</div>' +
              '<div class="grid-2">' +
                '<div class="field"><label class="field-label" for="p10-in-alias">Nama Kartu</label><input class="input" id="p10-in-alias" maxlength="20" placeholder="mis. Tabungan Utama" /></div>' +
                '<div class="field" id="p10-in-last4-wrap"><label class="field-label" for="p10-in-last4">4 Digit Terakhir</label><input class="input mono" id="p10-in-last4" maxlength="4" inputmode="numeric" placeholder="9104" /><div class="p11-last4-err" id="p10-last4-warn" hidden></div></div>' +
              '</div>' +
              '<div class="field"><label class="field-label" for="p10-in-bal">Saldo (Rp)</label><input class="input mono" id="p10-in-bal" type="text" inputmode="numeric" placeholder="0" /><span class="card-sub" id="p10-bal-ctx"></span></div>' +
              '<div class="err" id="p10-add-err"></div>' +
            '</div>' +
            '<div class="modal-foot"><button type="button" class="btn btn-secondary" data-close-modal="p10-add-modal">Batal</button><button type="submit" class="btn btn-primary">Simpan Kartu</button></div>' +
          '</form>' +
        '</div>';
      shell.appendChild(addM);
      var bS = document.getElementById('p10-in-bank-sel');
      var tS = document.getElementById('p10-in-tier-sel');
      bS.innerHTML = bankOptsHtml('bca');
      tS.innerHTML = tierOptsHtml('bca', '');
      wrapRp(document.getElementById('p10-in-bal'));
      mountDropdown(bS, { searchable: true, searchPlaceholder: 'Cari bank atau Tunai...' });
      mountDropdown(tS, { searchable: false });
      bS.addEventListener('change', function () {
        tS.innerHTML = tierOptsHtml(bS.value, '');
        syncDd(tS);
        syncAddModalPrev();
      });
      ['p10-in-tier-sel', 'p10-in-alias', 'p10-in-last4', 'p10-in-bal'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', syncAddModalPrev);
        if (el) el.addEventListener('change', syncAddModalPrev);
      });
      document.getElementById('p10-add-flip-btn').addEventListener('click', function () { p10AddFlipped = !p10AddFlipped; syncAddModalPrev(); });
      document.getElementById('p10-add-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var isCash = String(bS.value || '').toLowerCase() === 'tunai';
        var l4El = document.getElementById('p10-in-last4');
        var l4 = isCash ? '' : String(l4El.value || '').replace(/\D+/g, '');
        var errEl = document.getElementById('p10-add-err');
        if (!isCash && l4.length !== 4) {
          if (errEl) errEl.textContent = 'Isi tepat 4 digit terakhir kartu.';
          shakeEl(l4El);
          return;
        }
        var cards = cloneCards(yearCards());
        var dup = isCash ? null : cards.filter(function (c) { return !cardIsCash(c) && String(c.last4 || '') === l4; })[0];
        if (dup) {
          if (errEl) errEl.textContent = '4 digit ini sudah dipakai oleh ' + (dup.alias || dup.bank);
          shakeEl(l4El);
          return;
        }
        var newId = (isCash ? 'tunai-' : (bS.value + '-')) + Date.now().toString(36);
        cards.push(typeof rkHydrateCard === 'function' ? rkHydrateCard({
          id: newId,
          bankId: bS.value,
          tierId: tS.value,
          alias: (document.getElementById('p10-in-alias').value || '').trim() || (isCash ? 'Dompet Tunai' : 'Kartu Debit'),
          last4: isCash ? '' : l4,
          active: true,
          bal: parseAmt(document.getElementById('p10-in-bal').value),
          customArt: p10AddCustomArt
        }, cards.length) : {});
        commitYearCards(curYear(), cards);
        if (typeof brCloseModal === 'function') brCloseModal('p10-add-modal');
        else addM.hidden = true;
        if (typeof toast === 'function') toast('Kartu berhasil ditambahkan');
      });
    }

    if (!document.getElementById('p10-detail-modal')) {
      var detM = document.createElement('div');
      detM.id = 'p10-detail-modal';
      detM.className = 'modal-backdrop';
      detM.setAttribute('role', 'dialog');
      detM.setAttribute('aria-modal', 'true');
      detM.setAttribute('aria-labelledby', 'p10-det-title');
      detM.hidden = true;
      detM.innerHTML =
        '<div class="modal-box" style="max-width:560px;">' +
          '<div class="modal-head"><h3 class="card-title" id="p10-det-title">Detail Kartu</h3><button type="button" class="topbar-btn" style="width:32px;padding:0;" data-close-modal="p10-detail-modal" aria-label="Tutup">✕</button></div>' +
          '<div class="modal-body">' +
            '<div id="p10-det-prev"></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong class="mono pv" id="p10-det-bal" style="font-size:1.15rem;">Rp 0</strong>' +
              '<div style="display:flex;gap:6px;"><button type="button" class="btn btn-secondary btn-sm" id="p10-det-flip-btn">Lihat Belakang</button><button type="button" class="btn btn-secondary btn-sm" id="p10-det-tog-btn">Nonaktifkan</button></div></div>' +
            '<div><div class="card-sub" style="font-weight:700;margin-bottom:6px;">Riwayat Transaksi Kartu</div><div class="stack" style="gap:6px;max-height:220px;overflow-y:auto;" id="p10-det-hist"></div></div>' +
          '</div>' +
        '</div>';
      shell.appendChild(detM);
      document.getElementById('p10-det-flip-btn').addEventListener('click', function () { p10DetFlipped = !p10DetFlipped; openDetailModal(p10DetCardId); });
      document.getElementById('p10-det-tog-btn').addEventListener('click', function () {
        var next = cloneCards(yearCards()).map(function (c) {
          return c.id === p10DetCardId ? Object.assign({}, c, { active: !cardActive(c) }) : c;
        });
        commitYearCards(curYear(), next);
        openDetailModal(p10DetCardId);
      });
    }

    if (!document.getElementById('p10-transfer-modal')) {
      var trfM = document.createElement('div');
      trfM.id = 'p10-transfer-modal';
      trfM.hidden = true;
      trfM.innerHTML =
        '<div class="p10-trf-box" role="dialog" aria-modal="true" aria-labelledby="p10-trf-title">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
            '<h3 class="card-title" id="p10-trf-title">\u21C4 Pindah Saldo Antar Kartu</h3>' +
            '<button type="button" class="topbar-btn" style="width:32px;padding:0;" id="p10-trf-x" aria-label="Tutup">✕</button>' +
          '</div>' +
          '<form id="p10-trf-form" class="stack" style="gap:12px;" novalidate>' +
            '<div class="p10-trf-route">' +
              '<div class="field"><label class="field-label" for="p10-trf-from">Dari Kartu</label><select class="input" id="p10-trf-from"></select></div>' +
              '<button type="button" class="p10-trf-swap-desk" id="p10-trf-swap" title="Tukar kartu" aria-label="Tukar kartu">⇄</button>' +
              '<div class="field"><label class="field-label" for="p10-trf-to">Ke Kartu</label><select class="input" id="p10-trf-to"></select></div>' +
            '</div>' +
            '<div class="p10-trf-sim" id="p10-trf-sim"></div>' +
            '<div class="field"><label class="field-label" for="p10-trf-amt">Nominal (Rp)</label><input class="input mono" id="p10-trf-amt" type="text" inputmode="numeric" placeholder="500.000" /></div>' +
            '<div class="field">' +
              '<label class="field-label" for="p10-trf-date-trigger">Tanggal</label>' +
              '<div class="date-popover-anchor" id="p10-trf-date-anchor" style="position:relative;">' +
                '<input type="hidden" id="p10-trf-date" />' +
                '<button type="button" class="input date-trigger" id="p10-trf-date-trigger" aria-haspopup="dialog" aria-expanded="false" style="width:100%;display:flex;align-items:center;justify-content:space-between;text-align:left;cursor:pointer;">' +
                  '<span id="p10-trf-date-display">19 Des 2026</span>' +
                  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
                '</button>' +
                '<div class="cal-popover" id="p10-trf-cal-popover" role="dialog" aria-label="Pilih tanggal pindah saldo"></div>' +
              '</div>' +
            '</div>' +
            '<div class="field"><div style="display:flex;justify-content:space-between;align-items:center;"><label class="field-label" for="p10-trf-note" style="margin:0;">Catatan (Opsional)</label><span class="card-sub mono" id="p10-trf-note-cnt" style="font-size:0.72rem;">0/40</span></div><input class="input" id="p10-trf-note" maxlength="40" placeholder="mis. Pindah dana belanja" /></div>' +
            '<button type="button" class="p10-trf-fee-toggle" id="p10-trf-fee-btn">+ Tambah Biaya Admin (Opsional)</button>' +
            '<div class="p10-trf-fee-box" id="p10-trf-fee-box" hidden>' +
              '<div class="p10-trf-fee-chips">' +
                '<button type="button" class="p10-trf-fee-chip" data-p10-trf-chip="0">Gratis</button>' +
                '<button type="button" class="p10-trf-fee-chip" data-p10-trf-chip="2500">Rp 2.500</button>' +
                '<button type="button" class="p10-trf-fee-chip" data-p10-trf-chip="6500">Rp 6.500</button>' +
              '</div>' +
              '<input class="input mono" id="p10-trf-fee-in" type="text" inputmode="numeric" placeholder="0" value="0" />' +
            '</div>' +
            '<div class="p10-trf-err" id="p10-trf-err" hidden></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
              '<button type="button" class="btn btn-secondary" id="p10-trf-cancel">Batal</button>' +
              '<button type="submit" class="btn btn-primary" id="p10-trf-submit">Pindahkan Saldo</button>' +
            '</div>' +
          '</form>' +
        '</div>';
      shell.appendChild(trfM);
      wrapRp(document.getElementById('p10-trf-amt'));
      wrapRp(document.getElementById('p10-trf-fee-in'));
      var trfNoteEl = document.getElementById('p10-trf-note');
      if (trfNoteEl) {
        trfNoteEl.addEventListener('input', function () {
          var cntEl = document.getElementById('p10-trf-note-cnt');
          if (cntEl) cntEl.textContent = String(trfNoteEl.value || '').length + '/40';
        });
      }
      var trfDateIn = document.getElementById('p10-trf-date');
      var trfDateTrig = document.getElementById('p10-trf-date-trigger');
      var trfCalPop = document.getElementById('p10-trf-cal-popover');
      if (trfDateIn) {
        trfDateIn.addEventListener('input', function () { syncTrfDateUI(trfDateIn.value); });
        trfDateIn.addEventListener('change', function () { syncTrfDateUI(trfDateIn.value); });
      }
      if (trfDateTrig && trfCalPop) {
        trfDateTrig.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var openNow = !trfCalPop.classList.contains('open');
          if (openNow) {
            var curIso = (trfDateIn && trfDateIn.value) || clampTrfIso(typeof todayISO === 'function' ? todayISO() : (curYear() + '-12-19'));
            trfCalMonth = Math.max(0, Math.min(11, +String(curIso).slice(5, 7) - 1));
            drawTrfCalPopover();
          }
          trfCalPop.classList.toggle('open', openNow);
          trfDateTrig.setAttribute('aria-expanded', String(openNow));
        });
        trfCalPop.addEventListener('click', function (e) {
          var mv = e.target.closest('[data-trfcal-mv]');
          if (mv) {
            e.stopPropagation();
            var d = parseInt(mv.getAttribute('data-trfcal-mv'), 10) || 0;
            trfCalMonth = Math.max(0, Math.min(11, trfCalMonth + d));
            drawTrfCalPopover();
            return;
          }
          var day = e.target.closest('[data-trfcal-d]');
          if (day) {
            e.stopPropagation();
            syncTrfDateUI(day.getAttribute('data-trfcal-d'));
            trfCalPop.classList.remove('open');
            trfDateTrig.setAttribute('aria-expanded', 'false');
          }
        });
      }
      var fSel = document.getElementById('p10-trf-from');
      var tSel = document.getElementById('p10-trf-to');
      mountDropdown(fSel, { searchable: false });
      mountDropdown(tSel, { searchable: false });
      document.getElementById('p10-trf-x').addEventListener('click', closeTransferModal);
      document.getElementById('p10-trf-cancel').addEventListener('click', closeTransferModal);
      document.getElementById('p10-trf-swap').addEventListener('click', function () {
        var tmp = fSel.value; fSel.value = tSel.value; tSel.value = tmp;
        syncDd(fSel); syncDd(tSel); updateTrfSim();
      });
      fSel.addEventListener('change', function () {
        if (fSel.value === tSel.value) {
          var other = yearCards().filter(function (c) { return cardActive(c) && c.id !== fSel.value; })[0];
          if (other) { tSel.value = other.id; syncDd(tSel); }
        }
        updateTrfSim();
      });
      tSel.addEventListener('change', function () {
        if (tSel.value === fSel.value) {
          var other = yearCards().filter(function (c) { return cardActive(c) && c.id !== tSel.value; })[0];
          if (other) { fSel.value = other.id; syncDd(fSel); }
        }
        updateTrfSim();
      });
      document.getElementById('p10-trf-amt').addEventListener('input', updateTrfSim);
      document.getElementById('p10-trf-fee-in').addEventListener('input', updateTrfSim);
      document.getElementById('p10-trf-fee-btn').addEventListener('click', function () {
        var box = document.getElementById('p10-trf-fee-box');
        if (box) box.hidden = !box.hidden;
      });
      trfM.addEventListener('click', function (e) {
        var chip = e.target.closest('[data-p10-trf-chip]');
        if (chip) {
          var v = parseInt(chip.getAttribute('data-p10-trf-chip'), 10) || 0;
          document.getElementById('p10-trf-fee-in').value = v ? fmtTh(v) : '0';
          trfM.querySelectorAll('[data-p10-trf-chip]').forEach(function (b) { b.classList.toggle('is-active', b === chip); });
          updateTrfSim();
        }
        if (!e.target.closest('#p10-trf-date-anchor')) {
          var popOut = document.getElementById('p10-trf-cal-popover');
          var trigOut = document.getElementById('p10-trf-date-trigger');
          if (popOut) popOut.classList.remove('open');
          if (trigOut) trigOut.setAttribute('aria-expanded', 'false');
        }
        if (e.target === trfM) closeTransferModal();
      });
      document.getElementById('p10-trf-form').addEventListener('submit', submitTransferModal);
    }

    if (!document.getElementById('p10-trf-detail-modal')) {
      var tdM = document.createElement('div');
      tdM.id = 'p10-trf-detail-modal';
      tdM.hidden = true;
      tdM.innerHTML =
        '<div class="p10-trf-box" role="dialog" aria-modal="true" aria-labelledby="p10-trf-det-title">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<h3 class="card-title" id="p10-trf-det-title">Detail Pindah Saldo</h3>' +
            '<button type="button" class="topbar-btn" style="width:32px;padding:0;" id="p10-trf-det-x" aria-label="Tutup">✕</button>' +
          '</div>' +
          '<div class="p10-trf-det-list" id="p10-trf-det-body"></div>' +
          '<div style="display:flex;justify-content:space-between;gap:8px;">' +
            '<button type="button" class="btn btn-crimson btn-sm" id="p10-trf-det-rollback">Batalkan Pindah Saldo</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="p10-trf-det-close">Tutup</button>' +
          '</div>' +
        '</div>';
      shell.appendChild(tdM);
      document.getElementById('p10-trf-det-x').addEventListener('click', function () { tdM.hidden = true; });
      document.getElementById('p10-trf-det-close').addEventListener('click', function () { tdM.hidden = true; });
      document.getElementById('p10-trf-det-rollback').addEventListener('click', function () {
        if (!p10TrfDetId) return;
        var P = typeof kasLinked === 'function' ? kasLinked() : null;
        var tx = P && Array.isArray(P.tx) ? P.tx.filter(function (x) { return x && x.id === p10TrfDetId; })[0] : null;
        var gid = tx ? (tx.transferGroupId || '') : '';
        if (gid && typeof rkRollbackTransferGroup === 'function') {
          rkRollbackTransferGroup(gid);
        } else if (gid && P && Array.isArray(P.tx)) {
          P.tx = P.tx.filter(function (x) { return x && x.transferGroupId !== gid; });
        }
        if (typeof rkSyncYearSaldoFromCards === 'function') rkSyncYearSaldoFromCards(curYear());
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
        renderP10Cards();
        tdM.hidden = true;
        if (typeof toast === 'function') toast('Pindah saldo dibatalkan & saldo dikembalikan');
      });
    }

    if (!document.getElementById('p12-pay-modal')) {
      var pm = document.createElement('div');
      pm.id = 'p12-pay-modal';
      pm.className = 'modal-backdrop';
      pm.setAttribute('role', 'dialog');
      pm.setAttribute('aria-modal', 'true');
      pm.setAttribute('aria-labelledby', 'p12-pay-title');
      pm.hidden = true;
      pm.innerHTML =
        '<div class="modal-box" style="max-width:480px;">' +
          '<div class="modal-head">' +
            '<div><h3 class="card-title" id="p12-pay-title">Pilih Sumber Dana</h3><p class="card-sub" id="p12-pay-sub">—</p></div>' +
            '<button type="button" class="topbar-btn" style="width:32px;padding:0;" data-close-modal="p12-pay-modal" aria-label="Tutup">✕</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div class="grid-2">' +
              '<div class="field"><label class="field-label" for="p12-pay-amt">Nominal (Rp)</label><input class="input mono" id="p12-pay-amt" type="text" inputmode="numeric" /></div>' +
              '<div class="field"><label class="field-label" for="p12-pay-date">Tanggal Bayar</label><input class="input mono" id="p12-pay-date" type="text" inputmode="numeric" placeholder="2026-12-19" /></div>' +
            '</div>' +
            '<div class="field"><span class="field-label">Pilih Kartu / Dompet</span><div class="p12-card-list" id="p12-pay-card-list"></div></div>' +
            '<div class="err" id="p12-pay-err" hidden></div>' +
          '</div>' +
          '<div class="modal-foot">' +
            '<button type="button" class="btn btn-secondary" data-close-modal="p12-pay-modal">Batal</button>' +
            '<button type="button" class="btn btn-emerald" id="p12-pay-confirm">Konfirmasi Bayar</button>' +
          '</div>' +
        '</div>';
      shell.appendChild(pm);
      wrapRp(document.getElementById('p12-pay-amt'));
      document.getElementById('p12-pay-card-list').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-p12-cid]');
        if (!btn) return;
        p12State.cardId = btn.getAttribute('data-p12-cid');
        document.getElementById('p12-pay-card-list').querySelectorAll('[data-p12-cid]').forEach(function (b) {
          b.classList.toggle('is-selected', b === btn);
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        var err = document.getElementById('p12-pay-err');
        if (err) { err.hidden = true; err.textContent = ''; }
      });
      document.getElementById('p12-pay-confirm').addEventListener('click', confirmP12Pay);
    }
  }

  function syncAddModalPrev() {
    var bS = document.getElementById('p10-in-bank-sel');
    var tS = document.getElementById('p10-in-tier-sel');
    var l4Wrap = document.getElementById('p10-in-last4-wrap');
    var l4In = document.getElementById('p10-in-last4');
    var alIn = document.getElementById('p10-in-alias');
    var balIn = document.getElementById('p10-in-bal');
    if (!bS || !tS) return;
    var isCash = String(bS.value || '').toLowerCase() === 'tunai';
    if (l4Wrap) l4Wrap.hidden = isCash;
    var raw = isCash ? '' : String((l4In && l4In.value) || '').replace(/\D+/g, '').slice(0, 4);
    if (l4In && !isCash && l4In.value !== raw) l4In.value = raw;
    var card = typeof rkHydrateCard === 'function' ? rkHydrateCard({
      bankId: bS.value, tierId: tS.value,
      alias: (alIn && alIn.value.trim()) || (isCash ? 'Dompet Tunai' : 'Nama Kartu Debit'),
      last4: isCash ? '' : (raw || '0000'),
      bal: balIn ? parseAmt(balIn.value) : 0,
      customArt: p10AddCustomArt
    }) : {};
    renderPreviewFlip('p10-add-prev', card, p10AddFlipped, false);
    var cap = document.getElementById('p10-add-prev-cap');
    if (cap) cap.textContent = isCash ? (card.alias + ' · Dompet Tunai') : (card.alias + ' · ' + card.bank + ' · •••• ' + (raw || '0000'));
    var fb = document.getElementById('p10-add-flip-btn');
    if (fb) fb.textContent = p10AddFlipped ? 'Lihat Depan' : 'Lihat Belakang';
    var ctx = document.getElementById('p10-bal-ctx');
    if (ctx) ctx.textContent = 'Per awal ' + periodLabel();
  }

  function openAddCardModal() {
    mountCardModals();
    p10AddFlipped = false;
    p10AddCustomArt = '';
    var errEl = document.getElementById('p10-add-err');
    if (errEl) errEl.textContent = '';
    syncAddModalPrev();
    if (typeof brOpenModal === 'function') brOpenModal('p10-add-modal');
    else document.getElementById('p10-add-modal').hidden = false;
  }

  function openDetailModal(cid) {
    mountCardModals();
    var c = yearCards().filter(function (x) { return x && x.id === cid; })[0];
    if (!c) return;
    p10DetCardId = c.id;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var act = cardActive(c);
    document.getElementById('p10-det-title').textContent = c.alias || c.bank;
    document.getElementById('p10-det-bal').textContent = fmtRp(cardCurBal(c, curYear(), P));
    document.getElementById('p10-det-tog-btn').textContent = act ? 'Nonaktifkan' : 'Aktifkan';
    document.getElementById('p10-det-flip-btn').textContent = p10DetFlipped ? 'Lihat Depan' : 'Lihat Belakang';
    renderPreviewFlip('p10-det-prev', c, p10DetFlipped, !act);
    var rows = (P && typeof kasRows === 'function' ? kasRows(P) : []).filter(function (x) {
      return x && x.cardId === c.id && +String(x.d || '').slice(0, 4) === curYear();
    }).sort(function (a, b) {
      return a.d < b.d ? 1 : (a.d > b.d ? -1 : ((+b.apkRecordedAt || 0) - (+a.apkRecordedAt || 0)));
    });
    var histEl = document.getElementById('p10-det-hist');
    histEl.innerHTML = rows.length ? rows.map(function (tx) {
      var info = typeof rkResolveTransferInfo === 'function' ? rkResolveTransferInfo(tx, curYear()) : { isTrf: false, isFee: false };
      var isFee = info.isFee || tx.isTransferFee || tx.cat === 'Biaya Admin';
      var nm = isFee
        ? (tx.note || 'Biaya Admin')
        : info.isTrf
          ? (tx.t === '+' ? ('Terima dari ' + info.fromName) : ('Pindah ke ' + info.toName))
          : tx.debt
            ? (tx.note || tx.cat || 'Utang/Piutang')
            : (typeof rkCleanBrandDisplayName === 'function' ? rkCleanBrandDisplayName(tx) : (tx.note || tx.cat || 'Transaksi'));
      var logo = isFee
        ? (typeof brCatLogo === 'function' ? brCatLogo('Biaya Admin', 26) : '')
        : (info.isTrf || tx.debt)
          ? (typeof brCatLogo === 'function' ? brCatLogo(info.isTrf ? 'Pindah Saldo' : (typeof brDebtLogoKey === 'function' ? brDebtLogoKey(tx) : tx.cat), 26) : '')
          : (typeof rkBrandIconHtml === 'function' ? rkBrandIconHtml(tx, 26) : (typeof brCatLogo === 'function' ? brCatLogo(tx.cat, 26) : ''));
      var cls = info.isTrf ? 'p10-ctx-amt is-neutral' : (tx.t === '+' ? 'p10-ctx-amt is-in' : 'p10-ctx-amt is-out');
      var sgn = info.isTrf ? '' : (tx.t === '+' ? '+' : '−');
      return '<div class="upcoming-item" style="padding:8px 10px;"><div style="display:flex;align-items:center;gap:10px;min-width:0;">' + logo + '<div style="min-width:0;"><div class="upcoming-name" style="font-size:0.82rem;">' + escS(nm) + '</div><div class="upcoming-meta">' + escS(fmtDateShort(tx.d, true)) + ' · ' + escS(tx.cat || '') + '</div></div></div><strong class="mono pv ' + cls + '">' + sgn + fmtRp(tx.amt) + '</strong></div>';
    }).join('') : '<div class="card-sub">Belum ada transaksi di kartu ini pada tahun ' + curYear() + '.</div>';
    if (typeof brOpenModal === 'function') brOpenModal('p10-detail-modal');
    else document.getElementById('p10-detail-modal').hidden = false;
  }
  window.p10OpenDetailModal = openDetailModal;

  var trfCalMonth = 11;

  function clampTrfIso(iso) {
    var y = curYear();
    var s = String(iso || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(s) && +s.slice(0, 4) === y) return s;
    var td = typeof todayISO === 'function' ? todayISO() : '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(td) && +td.slice(0, 4) === y) return td;
    return y + '-01-01';
  }

  function syncTrfDateUI(iso) {
    var clean = clampTrfIso(iso);
    var hid = document.getElementById('p10-trf-date');
    var disp = document.getElementById('p10-trf-date-display');
    if (hid) hid.value = clean;
    if (disp) disp.textContent = fmtDateShort(clean, true);
    trfCalMonth = Math.max(0, Math.min(11, +clean.slice(5, 7) - 1));
  }

  function drawTrfCalPopover() {
    var pop = document.getElementById('p10-trf-cal-popover');
    if (!pop) return;
    var y = curYear();
    var m = Math.max(0, Math.min(11, trfCalMonth));
    var today = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var hid = document.getElementById('p10-trf-date');
    var cur = clampTrfIso(hid ? hid.value : today);
    var monFull = typeof FULL_MON !== 'undefined' ? FULL_MON : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var firstDay = new Date(Date.UTC(y, m, 1)).getUTCDay();
    var dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var cells = '';
    for (var i = 0; i < firstDay; i++) cells += '<span></span>';
    for (var d = 1; d <= dim; d++) {
      var ds = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      cells += '<button type="button" class="cal-day' + (ds === cur ? ' selected' : '') + (ds === today ? ' today' : '') + '" data-trfcal-d="' + ds + '">' + d + '</button>';
    }
    var presets = [];
    if (+today.slice(0, 4) === y) presets.push('<button type="button" class="cal-preset-pill" data-trfcal-d="' + today + '">Hari Ini</button>');
    var yest = typeof addDaysISO === 'function' ? addDaysISO(today, -1) : '';
    if (yest && +yest.slice(0, 4) === y) presets.push('<button type="button" class="cal-preset-pill" data-trfcal-d="' + yest + '">Kemarin</button>');
    presets.push('<button type="button" class="cal-preset-pill" data-trfcal-d="' + y + '-' + String(m + 1).padStart(2, '0') + '-01">Awal Bulan</button>');
    pop.innerHTML =
      '<div class="cal-head">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-trfcal-mv="-1"' + (m <= 0 ? ' disabled' : '') + '>‹</button>' +
        '<strong style="font-size:0.84rem;">' + escS(monFull[m] + ' ' + y) + '</strong>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-trfcal-mv="1"' + (m >= 11 ? ' disabled' : '') + '>›</button>' +
      '</div>' +
      '<div class="cal-grid"><span class="cal-dow">Min</span><span class="cal-dow">Sen</span><span class="cal-dow">Sel</span><span class="cal-dow">Rab</span><span class="cal-dow">Kam</span><span class="cal-dow">Jum</span><span class="cal-dow">Sab</span>' + cells + '</div>' +
      '<div class="cal-presets">' + presets.join('') + '</div>';
  }

  function openTransferModal() {
    mountCardModals();
    var actCards = yearCards().filter(cardActive);
    if (actCards.length < 2) {
      if (typeof toast === 'function') toast('Tambahkan minimal 2 kartu aktif untuk pindah saldo.');
      return;
    }
    var fSel = document.getElementById('p10-trf-from');
    var tSel = document.getElementById('p10-trf-to');
    var opts = actCards.map(function (c) {
      return '<option value="' + escS(c.id) + '">' + escS(c.alias || c.bank) + (cardIsCash(c) ? ' (Tunai)' : (' ••' + (c.last4 || ''))) + '</option>';
    }).join('');
    fSel.innerHTML = opts;
    tSel.innerHTML = opts;
    fSel.value = actCards[0].id;
    tSel.value = actCards[1].id;
    syncDd(fSel); syncDd(tSel);
    document.getElementById('p10-trf-amt').value = '';
    document.getElementById('p10-trf-note').value = '';
    var cntEl = document.getElementById('p10-trf-note-cnt');
    if (cntEl) cntEl.textContent = '0/40';
    syncTrfDateUI(typeof todayISO === 'function' ? todayISO() : '2026-12-19');
    var calPop = document.getElementById('p10-trf-cal-popover');
    var calTrig = document.getElementById('p10-trf-date-trigger');
    if (calPop) calPop.classList.remove('open');
    if (calTrig) calTrig.setAttribute('aria-expanded', 'false');
    document.getElementById('p10-trf-fee-in').value = '0';
    document.getElementById('p10-trf-fee-box').hidden = true;
    var err = document.getElementById('p10-trf-err');
    if (err) { err.hidden = true; err.textContent = ''; }
    updateTrfSim();
    document.getElementById('p10-transfer-modal').hidden = false;
  }
  window.p10OpenTransferModal = openTransferModal;

  function closeTransferModal() {
    var calPop = document.getElementById('p10-trf-cal-popover');
    var calTrig = document.getElementById('p10-trf-date-trigger');
    if (calPop) calPop.classList.remove('open');
    if (calTrig) calTrig.setAttribute('aria-expanded', 'false');
    var m = document.getElementById('p10-transfer-modal');
    if (m) m.hidden = true;
  }

  function updateTrfSim() {
    var sim = document.getElementById('p10-trf-sim');
    if (!sim) return;
    var fSel = document.getElementById('p10-trf-from');
    var tSel = document.getElementById('p10-trf-to');
    var list = yearCards();
    var fc = list.filter(function (c) { return c.id === fSel.value; })[0];
    var tc = list.filter(function (c) { return c.id === tSel.value; })[0];
    var amt = parseAmt(document.getElementById('p10-trf-amt').value);
    var fee = parseAmt(document.getElementById('p10-trf-fee-in').value);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var fAfter = cardCurBal(fc, curYear(), P) - amt - fee;
    var tAfter = cardCurBal(tc, curYear(), P) + amt;
    sim.innerHTML =
      '<div class="p10-trf-sim-col"><span class="p10-trf-sim-k">Estimasi Saldo Asal</span><span class="p10-trf-sim-v pv' + (fAfter < 0 ? ' is-low' : '') + '">' + fmtRp(fAfter) + '</span></div>' +
      '<div class="p10-trf-sim-col"><span class="p10-trf-sim-k">Estimasi Saldo Tujuan</span><span class="p10-trf-sim-v pv">' + fmtRp(tAfter) + '</span></div>';
  }

  function submitTransferModal(e) {
    e.preventDefault();
    var fSel = document.getElementById('p10-trf-from');
    var tSel = document.getElementById('p10-trf-to');
    var amtEl = document.getElementById('p10-trf-amt');
    var errEl = document.getElementById('p10-trf-err');
    var amt = parseAmt(amtEl.value);
    var fee = parseAmt(document.getElementById('p10-trf-fee-in').value);
    var dIso = document.getElementById('p10-trf-date').value || (typeof todayISO === 'function' ? todayISO() : '2026-12-19');
    var note = (document.getElementById('p10-trf-note').value || '').trim();
    var showErr = function (msg, target) {
      if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
      shakeEl(target || amtEl);
    };
    if (fSel.value === tSel.value) return showErr('Pilih dua kartu berbeda.', tSel);
    if (!(amt > 0)) return showErr('Masukkan nominal pindah saldo yang valid.', amtEl);
    var list = yearCards();
    var fc = list.filter(function (c) { return c.id === fSel.value; })[0];
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var avail = cardCurBal(fc, curYear(), P);
    if (amt + fee > avail) {
      return showErr('Saldo kartu asal tidak cukup (' + fmtRp(avail) + ' tersedia, butuh ' + fmtRp(amt + fee) + ').', amtEl);
    }
    if (typeof rkCreateTransferPair === 'function') {
      var res = rkCreateTransferPair({
        fromCardId: fSel.value,
        toCardId: tSel.value,
        amount: amt,
        adminFee: fee,
        date: dIso,
        note: note,
        year: curYear()
      });
      if (res && res.error) return showErr(res.error, amtEl);
    }
    if (typeof rkSyncYearSaldoFromCards === 'function') rkSyncYearSaldoFromCards(curYear());
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    renderP10Cards();
    closeTransferModal();
    if (typeof toast === 'function') toast('Pindah saldo berhasil: ' + fmtRp(amt));
  }

  function openTransferDetailModal(txId) {
    mountCardModals();
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var tx = P && Array.isArray(P.tx) ? P.tx.filter(function (x) { return x && x.id === txId; })[0] : null;
    if (!tx) return;
    p10TrfDetId = tx.id;
    var info = typeof rkResolveTransferInfo === 'function' ? rkResolveTransferInfo(tx, curYear()) : { isTrf: true, fromName: 'Asal', toName: 'Tujuan', adminFee: 0 };
    var body = document.getElementById('p10-trf-det-body');
    var grpFee = Number(info.adminFee) || 0;
    if (P && tx.transferGroupId) {
      P.tx.forEach(function (x) {
        if (x && x.transferGroupId === tx.transferGroupId && x.transferRole === 'fee') grpFee = Math.max(grpFee, Number(x.amt) || 0);
      });
    }
    body.innerHTML =
      '<div class="p10-trf-det-row"><span class="p10-trf-det-k">Tanggal</span><span class="p10-trf-det-v">' + escS(fmtDateShort(tx.d, true)) + '</span></div>' +
      '<div class="p10-trf-det-row"><span class="p10-trf-det-k">Dari Kartu</span><span class="p10-trf-det-v">' + escS(info.fromName || '—') + '</span></div>' +
      '<div class="p10-trf-det-row"><span class="p10-trf-det-k">Ke Kartu</span><span class="p10-trf-det-v">' + escS(info.toName || '—') + '</span></div>' +
      '<div class="p10-trf-det-row"><span class="p10-trf-det-k">Nominal</span><span class="p10-trf-det-v mono pv">' + fmtRp(tx.amt) + '</span></div>' +
      '<div class="p10-trf-det-row"><span class="p10-trf-det-k">Biaya Admin</span><span class="p10-trf-det-v mono pv">' + (grpFee > 0 ? fmtRp(grpFee) : 'Gratis') + '</span></div>';
    document.getElementById('p10-trf-detail-modal').hidden = false;
  }
  window.p10OpenTransferDetailModal = openTransferDetailModal;

  /* ---------- Modal Pilih Sumber Dana Tagihan (#p12-pay-modal) ---------- */
  function revokeBillPaymentByKey(key) {
    if (!key || typeof S === 'undefined' || !S) return false;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var realEntry = S.real && S.real[key];
    var txId = realEntry && realEntry.tx;
    var removed = false;
    if (P && Array.isArray(P.tx)) {
      var before = P.tx.length;
      P.tx = P.tx.filter(function (x) {
        if (!x) return false;
        if (txId && x.id === txId) return false;
        if (x.scheduleKey && x.scheduleKey === key) return false;
        var parts = String(key).split('|');
        if (parts.length === 2 && String(x.billItemId || '') === parts[0] && String(x.billDateKey || '') === parts[1]) return false;
        return true;
      });
      removed = P.tx.length < before;
    }
    if (S.real && S.real[key]) delete S.real[key];
    if (S.paid && S.paid[key]) delete S.paid[key];
    if (typeof rkSyncYearSaldoFromCards === 'function' && Array.isArray(S.cards) && S.cards.length > 0) {
      rkSyncYearSaldoFromCards(curYear());
    }
    return removed;
  }
  window.p12RevokeBillPaymentByKey = revokeBillPaymentByKey;

  function syncAfterBillChange() {
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    renderP10Cards();
    if (typeof window.rkDeskRefreshBento === 'function') window.rkDeskRefreshBento();
  }
  window.p12SyncAllAfterBillChange = syncAfterBillChange;

  function renderP12CardOptions() {
    var listEl = document.getElementById('p12-pay-card-list');
    if (!listEl) return;
    var cards = yearCards().filter(cardActive);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (!cards.length) {
      p12State.cardId = '';
      listEl.innerHTML = '<div class="card-sub">Belum ada kartu aktif. Pembayaran dicatat langsung pada jadwal tagihan.</div>';
      return;
    }
    if (!p12State.cardId || !cards.some(function (c) { return c.id === p12State.cardId; })) {
      p12State.cardId = cards[0].id;
    }
    listEl.innerHTML = cards.map(function (c) {
      var curB = cardCurBal(c, curYear(), P);
      var sel = c.id === p12State.cardId;
      return '<button type="button" class="p12-card-opt' + (sel ? ' is-selected' : '') + '" data-p12-cid="' + escS(c.id) + '" aria-pressed="' + sel + '">' +
        miniCardMarkup(c, 'row') +
        '<div style="flex:1;min-width:0;text-align:left;"><div style="font-weight:700;font-size:0.84rem;">' + escS(c.alias || c.bank) + '</div>' +
        '<div style="font-size:0.74rem;color:var(--text-muted);">' + escS(cardIsCash(c) ? 'Tunai' : (c.bank + ' ••' + (c.last4 || ''))) + '</div></div>' +
        '<strong class="mono pv" style="font-size:0.82rem;">' + fmtRp(curB) + '</strong></button>';
    }).join('');
  }

  function openPayModal(key, triggerEl) {
    mountCardModals();
    var parts = String(key || '').split('|');
    var it = (typeof item === 'function' ? item(parts[0]) : null) || (typeof S !== 'undefined' && S.items || []).filter(function (x) { return String(x.id) === parts[0]; })[0];
    if (!it) return;
    var ds = parts[1] || (typeof todayISO === 'function' ? todayISO() : '2026-12-19');
    var pr = typeof priceAt === 'function' ? priceAt(it, new Date(ds + 'T00:00:00Z')) : (+it.price || 0);
    p12State = { mode: 'bill', key: key, debtId: '', kind: '', cardId: '', amt: pr, date: ds, name: it.name, cat: it.cat || 'Tagihan rutin', item: it, triggerEl: triggerEl || null };
    document.getElementById('p12-pay-title').textContent = 'Bayar Tagihan';
    document.getElementById('p12-pay-sub').textContent = (typeof rkCleanBrandDisplayName === 'function' ? rkCleanBrandDisplayName(it) : it.name) + ' · ' + fmtDateShort(ds, true);
    document.getElementById('p12-pay-amt').value = fmtTh(pr);
    document.getElementById('p12-pay-date').value = typeof todayISO === 'function' ? todayISO() : ds;
    var err = document.getElementById('p12-pay-err');
    if (err) { err.hidden = true; err.textContent = ''; }
    renderP12CardOptions();
    if (typeof brOpenModal === 'function') brOpenModal('p12-pay-modal');
    else document.getElementById('p12-pay-modal').hidden = false;
  }
  window.p12OpenPayModal = openPayModal;

  function confirmP12Pay() {
    var amt = parseAmt(document.getElementById('p12-pay-amt').value);
    var dIso = document.getElementById('p12-pay-date').value || (typeof todayISO === 'function' ? todayISO() : '2026-12-19');
    var err = document.getElementById('p12-pay-err');
    var cards = yearCards().filter(cardActive);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (!(amt > 0)) {
      if (err) { err.textContent = 'Nominal pembayaran harus lebih dari Rp 0.'; err.hidden = false; }
      shakeEl(document.getElementById('p12-pay-amt'));
      return;
    }
    if (cards.length > 0) {
      var chosen = cards.filter(function (c) { return c.id === p12State.cardId; })[0] || cards[0];
      var avail = cardCurBal(chosen, curYear(), P);
      if (amt > avail) {
        if (err) { err.textContent = 'Saldo ' + (chosen.alias || chosen.bank) + ' tidak cukup (' + fmtRp(avail) + ' tersedia).'; err.hidden = false; }
        shakeEl(document.getElementById('p12-pay-card-list'));
        shakeEl(document.getElementById('p12-pay-confirm'));
        return;
      }
      p12State.cardId = chosen.id;
    }
    if (p12State.mode === 'bill' && p12State.key) {
      var key = p12State.key;
      var parts = key.split('|');
      var it = p12State.item;
      var cleanNm = it && typeof rkCleanBrandDisplayName === 'function' ? rkCleanBrandDisplayName(it) : p12State.name;
      if (P) {
        if (!Array.isArray(P.tx)) P.tx = [];
        // Replace any stale linked tx first
        P.tx = P.tx.filter(function (x) { return !(x && x.scheduleKey === key); });
        var txId = (typeof kid === 'function' ? kid('tx') : ('tx-' + Date.now().toString(36)));
        P.tx.push({
          id: txId,
          d: dIso,
          t: '-',
          amt: amt,
          cat: (it && it.cat) || 'Tagihan rutin',
          note: cleanNm,
          cardId: p12State.cardId || '',
          billItemId: parts[0],
          billDateKey: parts[1] || dIso,
          scheduleKey: key,
          brandMode: (it && it.brandMode) || 'auto',
          brandOnlineDomain: (it && it.brandOnlineDomain) || '',
          apkRecordedAt: Date.now()
        });
        S.real = S.real || {};
        S.real[key] = { tx: txId, amt: amt, d: dIso };
      }
      S.paid = S.paid || {};
      S.paid[key] = 1;
      if (S.skip && S.skip[key]) delete S.skip[key];
      if (typeof rkSyncYearSaldoFromCards === 'function' && Array.isArray(S.cards) && S.cards.length > 0) {
        rkSyncYearSaldoFromCards(curYear());
      }
    }
    if (typeof brCloseModal === 'function') brCloseModal('p12-pay-modal');
    else document.getElementById('p12-pay-modal').hidden = true;
    syncAfterBillChange();
    if (typeof toast === 'function') toast('Tagihan dibayar & dicatat ke kartu');
  }

  function bindGlobalListeners() {
    var yrDone = document.getElementById('yr-done');
    if (yrDone) yrDone.onclick = saveYrPanelV2;
    var yrBtn = document.getElementById('yr-btn');
    if (yrBtn) yrBtn.addEventListener('click', function (e) {
      if (isMobShell()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openYrPanelV2();
    }, true);

    document.addEventListener('mousedown', function (e) {
      if (!p10ActiveDd) return;
      if (p10ActiveDd.trig.contains(e.target) || p10ActiveDd.menu.contains(e.target)) return;
      closeAllDd(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (p10ActiveDd) {
        e.preventDefault();
        closeAllDd(true);
        return;
      }
      if (isMobShell()) return;
      var modalIds = ['p12-pay-modal', 'p10-transfer-modal', 'p10-detail-modal'];
      for (var i = 0; i < modalIds.length; i++) {
        var el = document.getElementById(modalIds[i]);
        if (el && !el.hidden) {
          e.preventDefault();
          if (typeof brCloseModal === 'function') brCloseModal(modalIds[i]);
          else el.hidden = true;
          return;
        }
      }
    }, true);

    // Intercept Desktop bill paid triggers so every bill goes through #p12-pay-modal
    document.addEventListener('click', function (e) {
      if (isMobShell()) return;
      var t = e.target;
      if (!t || !t.closest) return;
      var brPaid = t.closest('[data-br-paid]');
      if (brPaid) {
        var k = brPaid.getAttribute('data-br-paid');
        if (S && S.paid && S.paid[k]) {
          revokeBillPaymentByKey(k);
          syncAfterBillChange();
          if (typeof toast === 'function') toast('Pembayaran dibatalkan');
        } else {
          openPayModal(k, brPaid);
        }
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
      }
      var dnPay = t.closest('[data-dnotif-pay]');
      if (dnPay) {
        var np = document.getElementById('notif-popover');
        if (np) np.classList.remove('open');
        openPayModal(dnPay.getAttribute('data-dnotif-pay'), dnPay);
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
      }
      var cpAct = t.closest('[data-cp-act="paid"]');
      if (cpAct) {
        var keyCp = (typeof BR_STATE !== 'undefined' && BR_STATE.chipKey) ? BR_STATE.chipKey : '';
        if (keyCp) {
          var cp = document.getElementById('chip-popover');
          if (cp) cp.classList.remove('open');
          openPayModal(keyCp, cpAct);
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      }
    }, true);
  }

  var _rkInDeskCardSync = false;
  function wrapDeskSyncHooks() {
    ['renderAll', 'syncUI', 'switchYear'].forEach(function (fnName) {
      if (typeof window[fnName] === 'function' && !window[fnName]._rkDeskCardsWrapped) {
        var orig = window[fnName];
        var wrapped = function () {
          var res = orig.apply(this, arguments);
          if (!isMobShell() && !_rkInDeskCardSync) {
            _rkInDeskCardSync = true;
            try {
              renderP10Cards();
              var yp = document.getElementById('yr-panel');
              if (yp && yp.hidden === false && typeof buildYrPanelCardsUi === 'function') {
                yrDraftYear = curYear();
                yrDraftCards = yearCards(yrDraftYear).slice();
                buildYrPanelCardsUi();
              }
            } finally {
              _rkInDeskCardSync = false;
            }
          }
          return res;
        };
        wrapped._rkDeskCardsWrapped = true;
        window[fnName] = wrapped;
      }
    });
    if (!window._rkDeskCardsEvBound) {
      window._rkDeskCardsEvBound = true;
      window.addEventListener('rk:state-synced', function () {
        if (isMobShell() || _rkInDeskCardSync) return;
        _rkInDeskCardSync = true;
        try {
          mountP10KasShell();
          renderP10Cards();
        } finally {
          _rkInDeskCardSync = false;
        }
      });
    }
  }

  function init() {
    wrapDeskSyncHooks();
    if (isMobShell()) return;
    mountP10KasShell();
    mountCardModals();
    buildYrPanelCardsUi();
    bindGlobalListeners();
    renderP10Cards();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () {
    wrapDeskSyncHooks();
    if (isMobShell()) return;
    mountP10KasShell();
    mountCardModals();
    renderP10Cards();
  });
})();
