/**
 * Desktop Workflows — Produksi Fase 3:
 * - #kas-form & #quick-tx-form (counter 0/40, wajib Nama Transaksi, Auto Brand Logo strip, pilih kartu & cek saldo)
 * - Tagihan 3 sub-tab (#p6-tagihan-bar: cal / table / kelola) + Kalender Myrtel
 * - #modal-scenario (tanpa stop & tanpa "Harga awal", tampilkan aturan aktif)
 * - #modal-backup (6 baris seragam via js/core/backup-v2.js)
 * - Perjalanan hints & scroll-to-top #rk-btt-desk
 * Terisolasi penuh ke #browser-shell (0 efek samping ke #mobile-app-shell).
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var p6Sub = 'cal';
  var p6CalYear = 2026;
  var p6CalMonth = 11;
  var p6CalSel = '';
  var p13SelectedCardId = '';
  var kasBrandMode = 'auto';
  var kasBrandDomain = '';
  var itemBrandMode = 'auto';
  var itemBrandDomain = '';
  var kasFilterCardId = 'all';

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return typeof document !== 'undefined' && document && document.body && document.body.getAttribute('data-shell') === 'mobile-app';
  }

  function escS(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtRp(v) {
    return typeof rp === 'function' ? rp(v) : ('Rp ' + Math.round(+v || 0).toLocaleString('id-ID'));
  }

  function curYear() {
    return (typeof S !== 'undefined' && S && S.year) ? +S.year : 2026;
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

  function activeCards() {
    var list = typeof rkGetYearCards === 'function' ? rkGetYearCards(curYear()) : ((typeof S !== 'undefined' && Array.isArray(S.cards)) ? S.cards : []);
    return list.filter(function (c) {
      return typeof isCardActive === 'function' ? isCardActive(c) : !!(c && c.active !== false);
    });
  }

  function cardBal(c) {
    if (!c) return 0;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    return typeof cardCurrentBal === 'function' ? cardCurrentBal(c, curYear(), P) : Math.max(0, Math.round(+c.bal || 0));
  }

  function parseAmt(v) {
    if (typeof parseRp === 'function') return Math.max(0, Math.round(parseRp(String(v || '0')) || 0));
    var n = parseInt(String(v || '0').replace(/\D+/g, ''), 10);
    return isNaN(n) ? 0 : Math.max(0, n);
  }

  /* ---------- 1. #kas-form: Counter 0/40, Card Picker, Auto Brand Logo Strip, Cek Saldo ---------- */
  function updateCounter(inpId, cntId, max) {
    var inp = document.getElementById(inpId);
    var cnt = document.getElementById(cntId);
    if (!inp || !cnt) return;
    var len = String(inp.value || '').length;
    cnt.textContent = len + '/' + (max || 40);
    cnt.classList.toggle('is-full', len >= (max || 40));
  }

  function mountKasCardPicker() {
    var form = document.getElementById('kas-form');
    if (!form || document.getElementById('p13-kas-card-picker')) return;
    var noteWrap = document.getElementById('kas-note-wrap');
    var field = document.createElement('div');
    field.className = 'field';
    field.id = 'p13-kas-card-wrap';
    field.innerHTML =
      '<span class="field-label">Kartu / Sumber Dana</span>' +
      '<div class="p13-card-picker" id="p13-kas-card-picker"></div>';
    if (noteWrap && noteWrap.nextSibling) form.insertBefore(field, noteWrap.nextSibling);
    else form.appendChild(field);

    document.getElementById('p13-kas-card-picker').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-p13-kas-cid]');
      if (!btn) return;
      p13SelectedCardId = btn.getAttribute('data-p13-kas-cid') || '';
      renderKasCardPicker();
    });
  }

  function renderKasCardPicker() {
    var host = document.getElementById('p13-kas-card-picker');
    var wrap = document.getElementById('p13-kas-card-wrap');
    if (!host) return;
    var cards = activeCards();
    if (wrap) wrap.hidden = cards.length === 0;
    if (!cards.length) { p13SelectedCardId = ''; host.innerHTML = ''; return; }
    if (!p13SelectedCardId || !cards.some(function (c) { return c.id === p13SelectedCardId; })) {
      p13SelectedCardId = cards[0].id;
    }
    var isOut = typeof BR_STATE !== 'undefined' && BR_STATE.kasType !== '+';
    host.className = 'p13-picker ' + (isOut ? 'is-out' : 'is-in');
    var amtEl = document.getElementById('kas-amount');
    var curAmt = amtEl ? (Number(String(amtEl.value || '').replace(/\D+/g, '')) || 0) : 0;
    var pillsHtml = cards.map(function (c) {
      var sel = c.id === p13SelectedCardId;
      var cash = typeof isCashCard === 'function' ? isCashCard(c) : c.bankId === 'tunai';
      var mini = typeof window.rkDeskMiniCard === 'function' ? window.rkDeskMiniCard(c, 'pill') : '';
      var bal = cardBal(c);
      var isLow = isOut && curAmt > 0 && bal < curAmt;
      return '<button type="button" class="p13-card-pill' + (sel ? ' is-selected' : '') + '" role="radio" aria-checked="' + sel + '" data-p13-kas-cid="' + escS(c.id) + '">' +
        mini +
        '<span class="p13-pill-info">' +
          '<span class="p13-pill-top"><span class="p13-pill-name">' + escS(c.alias || c.bank) + '</span></span>' +
          '<span class="p13-pill-meta">' +
            '<span class="p13-pill-last4">' + escS(cash ? 'Tunai' : ('•••• ' + (c.last4 || ''))) + '</span>' +
            '<span class="p13-pill-bal pv' + (isLow ? ' is-low' : '') + '">' + fmtRp(bal) + '</span>' +
          '</span>' +
        '</span></button>';
    }).join('');
    host.innerHTML =
      '<div class="p13-picker-hd">' +
        '<span class="p13-picker-lbl" id="p13-picker-lbl"><span class="p13-dir-dot" aria-hidden="true"></span>' + (isOut ? 'Sumber Dana' : 'Masuk ke Kartu') + '</span>' +
        '<span class="p13-picker-hint">Pilih kartu aktif</span>' +
      '</div>' +
      '<div class="p13-picker-grid" role="radiogroup" aria-labelledby="p13-picker-lbl">' + pillsHtml + '</div>';
  }
  window.rkDeskRenderKasPicker = renderKasCardPicker;

  function renderBrandStrip(stripId, inputId, catVal, prefix, isDebt, mode, dom) {
    var strip = document.getElementById(stripId);
    var inp = document.getElementById(inputId);
    if (!strip || !inp) return;
    if (isDebt || typeof rkBrandPreviewStripHtml !== 'function') {
      strip.hidden = true;
      strip.innerHTML = '';
      return;
    }
    var txt = String(inp.value || '').trim();
    if (!txt) {
      strip.hidden = true;
      strip.innerHTML = '';
      return;
    }
    var html = rkBrandPreviewStripHtml({
      text: txt,
      cat: catVal || 'Lainnya',
      prefix: prefix,
      isDebt: !!isDebt,
      brandMode: mode || 'auto',
      brandOnlineDomain: dom || ''
    });
    if (html) {
      strip.innerHTML = html;
      strip.hidden = false;
    } else {
      strip.hidden = true;
      strip.innerHTML = '';
    }
  }

  function bindKasFormEnhancements() {
    mountKasCardPicker();
    var noteEl = document.getElementById('kas-note');
    var debtNoteEl = document.getElementById('kas-debt-note');
    var qtxNoteEl = document.getElementById('qtx-note');
    var itemNameEl = document.getElementById('item-name');

    if (noteEl) {
      noteEl.addEventListener('input', function () {
        updateCounter('kas-note', 'kas-note-cnt', 40);
        var isDebt = typeof BR_STATE !== 'undefined' && BR_STATE.kasType === 'debt';
        var cat = (typeof BR_STATE !== 'undefined' && BR_STATE.kasCat) || 'Lainnya';
        renderBrandStrip('dt-kas-brand-strip', 'kas-note', cat, 'dkas', isDebt, kasBrandMode, kasBrandDomain);
      });
    }
    if (debtNoteEl) debtNoteEl.addEventListener('input', function () { updateCounter('kas-debt-note', 'kas-debt-note-cnt', 40); });
    if (qtxNoteEl) {
      qtxNoteEl.addEventListener('input', function () {
        updateCounter('qtx-note', 'qtx-note-cnt', 40);
        var qCat = (document.getElementById('qtx-cat') && document.getElementById('qtx-cat').value) || 'Lainnya';
        renderBrandStrip('dt-qtx-brand-strip', 'qtx-note', qCat, 'dqtx', false, 'auto', '');
      });
    }
    if (itemNameEl) {
      itemNameEl.addEventListener('input', function () {
        var iCat = (typeof BR_STATE !== 'undefined' && BR_STATE.itemCat) || 'Tagihan rutin';
        renderBrandStrip('dt-item-brand-strip', 'item-name', iCat, 'ditem', false, itemBrandMode, itemBrandDomain);
      });
    }

    document.addEventListener('click', function (e) {
      if (isMobShell()) return;
      var ba = e.target.closest && e.target.closest('[data-brand-action]');
      if (!ba) return;
      var act = ba.getAttribute('data-brand-action');
      if (act === 'dkas-use-brand') {
        kasBrandMode = 'auto';
        renderBrandStrip('dt-kas-brand-strip', 'kas-note', (typeof BR_STATE !== 'undefined' && BR_STATE.kasCat) || 'Lainnya', 'dkas', false, kasBrandMode, kasBrandDomain);
      } else if (act === 'ditem-use-brand') {
        itemBrandMode = 'auto';
        renderBrandStrip('dt-item-brand-strip', 'item-name', (typeof BR_STATE !== 'undefined' && BR_STATE.itemCat) || 'Tagihan rutin', 'ditem', false, itemBrandMode, itemBrandDomain);
      } else if (act === 'dkas-find-online' || act === 'ditem-find-online') {
        var isItem = act === 'ditem-find-online';
        var raw = String((document.getElementById(isItem ? 'item-name' : 'kas-note') || {}).value || '').trim();
        var dom = '';
        if (typeof rkStripBrandDomain === 'function') {
          var parsed = rkStripBrandDomain(raw);
          if (parsed && parsed.domain) dom = parsed.domain;
        }
        if (!dom && raw) dom = raw.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com';
        if (dom && typeof rkSaveBrandOnlineCache === 'function') {
          rkSaveBrandOnlineCache(raw, dom);
        }
        if (isItem) {
          itemBrandDomain = dom;
          renderBrandStrip('dt-item-brand-strip', 'item-name', (typeof BR_STATE !== 'undefined' && BR_STATE.itemCat) || 'Tagihan rutin', 'ditem', false, itemBrandMode, itemBrandDomain);
        } else {
          kasBrandDomain = dom;
          renderBrandStrip('dt-kas-brand-strip', 'kas-note', (typeof BR_STATE !== 'undefined' && BR_STATE.kasCat) || 'Lainnya', 'dkas', false, kasBrandMode, kasBrandDomain);
        }
      }
    });

    // Capture submit on #kas-form to enforce required Nama Transaksi, card balance check, & brand metadata
    document.addEventListener('submit', function (e) {
      if (isMobShell()) return;
      var f = e.target;
      if (!f || f.id !== 'kas-form') return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      var amtEl = document.getElementById('kas-amount');
      var noteEl2 = document.getElementById('kas-note');
      var amt = amtEl ? parseAmt(amtEl.value) : 0;
      if (!(amt > 0)) {
        shakeEl(amtEl);
        if (typeof toast === 'function') toast('Masukkan nominal transaksi.');
        return;
      }
      var kType = (typeof BR_STATE !== 'undefined' && BR_STATE.kasType) || '-';
      var isDebt = kType === 'debt';
      var dKind = isDebt && document.getElementById('kas-debt-kind') ? document.getElementById('kas-debt-kind').value : 'utang';
      var dMeta = isDebt
        ? (typeof brDebtKindMeta === 'function' ? brDebtKindMeta(dKind) : { dir: '+', cat: 'Utang', verb: 'Saya berhutang ke' })
        : null;
      var isOut = isDebt ? (dMeta.dir === '-') : (kType === '-' || kType === 'out');
      var P = typeof kasLinked === 'function' ? kasLinked() : null;
      if (!P) return;
      if (!Array.isArray(P.tx)) P.tx = [];

      var rawNote = noteEl2 ? String(noteEl2.value || '').trim() : '';
      var person = document.getElementById('kas-debt-person') ? String(document.getElementById('kas-debt-person').value || '').trim().slice(0, 40) : '';
      var dNote = document.getElementById('kas-debt-note') ? String(document.getElementById('kas-debt-note').value || '').trim().slice(0, 40) : '';
      if (!isDebt && !rawNote) {
        shakeEl(noteEl2);
        if (typeof toast === 'function') toast('Nama transaksi wajib diisi.');
        return;
      }
      if (isDebt && !person) {
        shakeEl(document.getElementById('kas-debt-person'));
        if (typeof toast === 'function') toast('Nama orang / utang wajib diisi.');
        return;
      }

      var cards = activeCards();
      var chosenCard = null;
      if (cards.length > 0) {
        chosenCard = cards.filter(function (c) { return c.id === p13SelectedCardId; })[0] || cards[0];
        if (isOut && amt > cardBal(chosenCard)) {
          shakeEl(document.getElementById('p13-kas-card-picker'));
          shakeEl(amtEl);
          if (typeof toast === 'function') toast('Saldo ' + (chosenCard.alias || chosenCard.bank) + ' tidak cukup.');
          return;
        }
      }

      var cleanNote = rawNote;
      var brandDom = kasBrandDomain || '';
      if (!isDebt) {
        if (typeof rkResolveItemBrand === 'function') {
          var bInfo = rkResolveItemBrand({ name: rawNote, cat: (typeof BR_STATE !== 'undefined' && BR_STATE.kasCat) || 'Lainnya', brandMode: kasBrandMode, brandOnlineDomain: brandDom });
          if (bInfo && bInfo.domain && !brandDom) brandDom = bInfo.domain;
        }
        if (typeof rkStripBrandDomain === 'function') {
          var stp = rkStripBrandDomain(rawNote);
          if (stp && stp.cleanName) cleanNote = stp.cleanName;
          else if (typeof stp === 'string' && stp.trim()) cleanNote = stp.trim();
          if (stp && stp.domain && !brandDom) brandDom = stp.domain;
        } else if (/\.(com|id|co\.id|net|org|io|app)$/i.test(rawNote)) {
          var base = rawNote.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '').split('.')[0];
          cleanNote = base ? (base.charAt(0).toUpperCase() + base.slice(1)) : rawNote;
          if (!brandDom) brandDom = rawNote.toLowerCase().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '');
        }
        if (/\.com$/i.test(cleanNote)) {
          var b2 = cleanNote.replace(/\.com$/i, '');
          cleanNote = b2.charAt(0).toUpperCase() + b2.slice(1);
        }
      }

      var dIso = (typeof BR_STATE !== 'undefined' && BR_STATE.kasDate) || (typeof todayISO === 'function' ? todayISO() : '2026-12-19');
      var editId = (typeof BR_STATE !== 'undefined' && BR_STATE.kasEditId) ? BR_STATE.kasEditId : null;
      var txObj;
      if (isDebt) {
        txObj = {
          id: editId || (typeof kid === 'function' ? kid('k') : ('k-' + Date.now().toString(36))),
          d: dIso,
          t: dMeta.dir,
          amt: amt,
          cat: dMeta.cat,
          note: dNote ? (person + ' · ' + dNote) : (person + ' · ' + dMeta.verb),
          pay: '',
          debt: true,
          debtKind: dKind || 'utang',
          debtName: person,
          cardId: chosenCard ? chosenCard.id : '',
          apkRecordedAt: Date.now()
        };
      } else {
        txObj = {
          id: editId || (typeof kid === 'function' ? kid('tx') : ('tx-' + Date.now().toString(36))),
          d: dIso,
          t: isOut ? '-' : '+',
          amt: amt,
          cat: (typeof BR_STATE !== 'undefined' && BR_STATE.kasCat) || 'Lainnya',
          note: cleanNote,
          pay: '',
          cardId: chosenCard ? chosenCard.id : '',
          brandMode: kasBrandMode || 'auto',
          brandOnlineDomain: brandDom,
          apkRecordedAt: Date.now()
        };
      }

      var linkedMatch = null;
      if (editId) {
        P.tx = P.tx.map(function (x) { return x && x.id === editId ? Object.assign({}, x, txObj, { id: editId }) : x; });
        BR_STATE.kasEditId = null;
        var cancelBtn = document.getElementById('kas-cancel-edit');
        if (cancelBtn) cancelBtn.hidden = true;
      } else {
        P.tx.push(txObj);
        if (!isDebt && txObj.t === '-' && typeof autoMatchTx === 'function') {
          linkedMatch = autoMatchTx(txObj);
        }
      }

      if (typeof rkSyncYearSaldoFromCards === 'function' && Array.isArray(S.cards) && S.cards.length > 0) {
        rkSyncYearSaldoFromCards(curYear());
      }
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      kasBrandMode = 'auto';
      kasBrandDomain = '';
      f.reset();
      if (typeof setRpVal === 'function') setRpVal('kas-amount', '');
      var dpEl = document.getElementById('kas-debt-person');
      if (dpEl) dpEl.value = '';
      if (typeof BR_STATE !== 'undefined' && typeof todayISO === 'function') BR_STATE.kasDate = todayISO();
      updateCounter('kas-note', 'kas-note-cnt', 40);
      updateCounter('kas-debt-note', 'kas-debt-note-cnt', 40);
      var strip = document.getElementById('dt-kas-brand-strip');
      if (strip) { strip.hidden = true; strip.innerHTML = ''; }
      renderKasCardPicker();
      if (linkedMatch && typeof toastLinked === 'function') toastLinked(linkedMatch);
      else if (typeof toast === 'function') toast('Transaksi kas tersimpan');
    }, true);

    // Capture submit on #item-form to persist brand metadata & sync paid linked tx on edit
    document.addEventListener('submit', function (e) {
      if (isMobShell()) return;
      var f = e.target;
      if (!f || f.id !== 'item-form') return;
      var nameEl = document.getElementById('item-name');
      var rawNm = nameEl ? String(nameEl.value || '').trim() : '';
      var editId = (typeof BR_STATE !== 'undefined' && BR_STATE.itemEditId) ? BR_STATE.itemEditId : null;
      var dom = itemBrandDomain || '';
      var cleanNm = rawNm;
      if (rawNm && typeof rkStripBrandDomain === 'function') {
        var stp = rkStripBrandDomain(rawNm);
        if (stp && stp.cleanName) cleanNm = stp.cleanName;
        if (stp && stp.domain && !dom) dom = stp.domain;
      }
      if (nameEl && cleanNm && cleanNm !== rawNm) nameEl.value = cleanNm;
      var savedMode = itemBrandMode || 'auto';
      var savedDom = dom;
      setTimeout(function () {
        if (typeof S === 'undefined' || !Array.isArray(S.items)) return;
        var tgt = editId
          ? S.items.filter(function (x) { return x && x.id == editId; })[0]
          : S.items.filter(function (x) { return x && x.name === cleanNm; }).slice(-1)[0];
        if (!tgt) return;
        var changed = false;
        if (savedMode && tgt.brandMode !== savedMode) { tgt.brandMode = savedMode; changed = true; }
        if (savedDom && tgt.brandOnlineDomain !== savedDom) { tgt.brandOnlineDomain = savedDom; changed = true; }
        if (editId && typeof rkSyncPaidTxsForBillItem === 'function') {
          rkSyncPaidTxsForBillItem(tgt);
          changed = true;
        }
        if (changed && typeof save === 'function') save();
        itemBrandMode = 'auto';
        itemBrandDomain = '';
        var iStrip = document.getElementById('dt-item-brand-strip');
        if (iStrip) { iStrip.hidden = true; iStrip.innerHTML = ''; }
      }, 0);
    }, true);
  }

  /* ---------- 2. Tagihan 3 Sub-Tab Fusion (#p6-tagihan-bar: cal / table / kelola) ---------- */
  function positionP6TabInd() {
    var bar = document.getElementById('p6-tagihan-bar');
    var ind = document.getElementById('p6-tab-ind');
    if (!bar || !ind || bar.hidden) return;
    var active = bar.querySelector('.p6-sub-btn.active');
    if (!active || !active.offsetWidth) return;
    ind.style.width = active.offsetWidth + 'px';
    ind.style.transform = 'translate3d(' + active.offsetLeft + 'px, 0, 0)';
  }

  function mountTagihanBar() {
    if (document.getElementById('p6-tagihan-bar')) return;
    var tabJad = document.getElementById('tab-jadwal');
    if (!tabJad) return;
    var bar = document.createElement('div');
    bar.id = 'p6-tagihan-bar';
    bar.hidden = true;
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', 'Tampilan Tagihan');
    bar.innerHTML =
      '<button type="button" class="p6-sub-btn active" role="tab" data-p6-sub="cal" aria-selected="true">Kalender</button>' +
      '<button type="button" class="p6-sub-btn" role="tab" data-p6-sub="table" aria-selected="false">Tabel</button>' +
      '<button type="button" class="p6-sub-btn" role="tab" data-p6-sub="kelola" aria-selected="false">Kelola Item Tagihan</button>' +
      '<span id="p6-tab-ind" aria-hidden="true"></span>';
    tabJad.parentNode.insertBefore(bar, tabJad);

    if (!document.getElementById('p6-tbl-pane')) {
      var tblPane = document.createElement('div');
      tblPane.id = 'p6-tbl-pane';
      Array.prototype.slice.call(tabJad.children).forEach(function (ch) { tblPane.appendChild(ch); });
      var calPane = document.createElement('div');
      calPane.id = 'p6-cal-pane';
      tabJad.appendChild(calPane);
      tabJad.appendChild(tblPane);
    }

    var lockNote = document.getElementById('item-edit-lock-note');
    if (lockNote) {
      lockNote.innerHTML = 'Nominal, siklus pembayaran, dan tanggal terkunci saat ubah item. Silakan ganti lewat sub-tab <strong>Kalender</strong> (klik tanggal -&gt; pilih <strong>Ubah</strong>) atau sub-tab <strong>Tabel</strong> (klik angka tanggal -&gt; pilih <strong>&quot;Ubah harga&quot;</strong>).';
    }

    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-p6-sub]');
      if (!btn) return;
      setP6Sub(btn.getAttribute('data-p6-sub'));
    });
  }

  function syncP6BarVisibility() {
    var bar = document.getElementById('p6-tagihan-bar');
    if (!bar) return;
    var activeTab = typeof curTab !== 'undefined' ? curTab : '';
    var isTrip = typeof mode !== 'undefined' && mode === 'trip';
    var show = !isTrip && (activeTab === 'jadwal' || activeTab === 'item');
    bar.hidden = !show;
    bar.querySelectorAll('.p6-sub-btn').forEach(function (b) {
      var s = b.getAttribute('data-p6-sub');
      var on = (activeTab === 'item' && s === 'kelola') || (activeTab === 'jadwal' && s === p6Sub);
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var jadNav = document.querySelector('#rk-nav .nav-btn[data-tab="jadwal"]');
    if (jadNav && show) {
      jadNav.classList.add('active');
      jadNav.setAttribute('aria-selected', 'true');
    }
    var calPane = document.getElementById('p6-cal-pane');
    var tblPane = document.getElementById('p6-tbl-pane');
    if (calPane && tblPane && activeTab === 'jadwal') {
      calPane.hidden = p6Sub !== 'cal';
      tblPane.hidden = p6Sub !== 'table';
    }
    if (show) {
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(positionP6TabInd);
      else positionP6TabInd();
    }
  }

  function setP6Sub(sub) {
    p6Sub = (sub === 'table' || sub === 'kelola') ? sub : 'cal';
    if (p6Sub === 'kelola') {
      if (typeof window.tab === 'function') window.tab('item');
    } else {
      if (typeof window.tab === 'function') window.tab('jadwal');
      if (p6Sub === 'cal') renderP6Cal();
    }
    syncP6BarVisibility();
  }

  function renderP6Cal() {
    var pane = document.getElementById('p6-cal-pane');
    if (!pane || typeof S === 'undefined') return;
    var y = curYear();
    var today = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var tY = +today.slice(0, 4);
    var tM = +today.slice(5, 7) - 1;
    if (p6CalYear !== y) {
      p6CalYear = y;
      p6CalMonth = (y === tY) ? tM : 0;
      p6CalSel = (y === tY) ? today : (y + '-01-01');
    }
    var monPrefix = y + '-' + String(p6CalMonth + 1).padStart(2, '0') + '-';
    var byDate = {};
    var allDates = [];
    var totalCount = 0;
    (S.items || []).forEach(function (it) {
      var list = typeof occ === 'function' ? occ(it, y) : [];
      list.forEach(function (t) {
        var ds = typeof isoD === 'function' ? isoD(t) : String(t).slice(0, 10);
        if (ds.slice(0, 8) !== monPrefix) return;
        var k = it.id + '|' + ds;
        var st = (S.paid && S.paid[k]) ? 'paid' : ((S.skip && S.skip[k]) ? 'skip' : ((typeof rkBillDueStatus === 'function' && rkBillDueStatus(ds, today).isOverdue) ? 'overdue' : 'unpaid'));
        var pr = typeof priceAt === 'function' ? priceAt(it, t) : (+it.price || 0);
        if (!byDate[ds]) { byDate[ds] = []; allDates.push(ds); }
        byDate[ds].push({ it: it, ds: ds, key: k, status: st, price: pr });
        totalCount++;
      });
    });
    allDates.sort();
    if (!p6CalSel || p6CalSel.slice(0, 8) !== monPrefix) {
      p6CalSel = (y === tY && p6CalMonth === tM) ? today : (allDates[0] || (monPrefix + '01'));
    }

    var monFull = typeof FULL_MON !== 'undefined' ? FULL_MON : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var firstDow = (new Date(Date.UTC(y, p6CalMonth, 1)).getUTCDay() + 6) % 7;
    var dim = new Date(Date.UTC(y, p6CalMonth + 1, 0)).getUTCDate();
    var cells = '';
    for (var e = 0; e < firstDow; e++) cells += '<div class="p6-cal-empty-cell" aria-hidden="true"></div>';
    for (var d = 1; d <= dim; d++) {
      var ds2 = monPrefix + String(d).padStart(2, '0');
      var occs = byDate[ds2] || [];
      var dots = occs.slice(0, 4).map(function (o) { return '<span class="p6-cal-dot is-' + o.status + '"></span>'; }).join('');
      var visLabels = occs.slice(0, 2).map(function (o) {
        var oNm = typeof rkCleanBrandDisplayName === 'function' ? rkCleanBrandDisplayName(o.it) : o.it.name;
        return '<div class="p6-cal-preview">' + escS(oNm) + '</div>';
      }).join('');
      var moreHtml = occs.length > 2 ? '<div class="p6-cal-more">+' + (occs.length - 2) + ' lainnya</div>' : '';
      cells += '<button type="button" class="p6-cal-day' + (ds2 === today ? ' is-today' : '') + '" data-p6-day="' + ds2 + '" aria-selected="' + (ds2 === p6CalSel) + '">' +
        '<span class="p6-cal-num">' + d + '</span>' + (dots ? '<div class="p6-cal-dots">' + dots + '</div>' : '') +
        (occs.length ? '<div class="p6-cal-labels">' + visLabels + moreHtml + '</div>' : '') + '</button>';
    }
    var selFullDate;
    try {
      selFullDate = new Date(p6CalSel + 'T00:00:00Z').toLocaleDateString('id-ID', {
        timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (_) { selFullDate = p6CalSel; }
    var selOccs = byDate[p6CalSel] || [];
    var detHtml = selOccs.length ? '<div class="p6-det-list">' + selOccs.map(function (o) {
      var oDueSt = typeof rkBillDueStatus === 'function' ? rkBillDueStatus(o.ds, today) : { isOverdue: false, isToday: false, relLabel: '' };
      var stTxt = o.status === 'paid'
        ? '<span class="is-paid">Lunas</span>'
        : o.status === 'skip'
          ? '<span>Dilewati</span>'
          : o.status === 'overdue'
            ? '<span class="is-overdue">' + escS(oDueSt.relLabel || 'Terlambat') + '</span>'
            : (oDueSt.isToday ? '<span class="is-today">Hari ini</span>' : '<span class="is-unpaid">Belum lunas</span>');
      var cycTxt = typeof every === 'function' ? every(o.it) : '';
      var isPaid = o.status === 'paid';
      var icon = typeof rkBrandIconHtml === 'function' ? rkBrandIconHtml(o.it, 28) : '';
      var nmClean = typeof rkCleanBrandDisplayName === 'function' ? rkCleanBrandDisplayName(o.it) : o.it.name;
      return '<div class="p6-det-item"><div class="p6-det-top"><div class="p6-det-left">' + icon +
        '<div class="p6-det-meta"><div class="p6-det-name">' + escS(nmClean) + '</div><div class="p6-det-sub">' + stTxt + (cycTxt ? ' · ' + escS(cycTxt) : '') + '</div></div></div>' +
        '<div class="p6-det-amt pv">' + fmtRp(o.price) + '</div></div>' +
        '<div class="p6-det-acts">' +
          '<button type="button" class="p6-det-btn' + (isPaid ? '' : ' is-primary') + '" data-p6-pay="' + escS(o.key) + '" data-p6-st="' + o.status + '">' + (isPaid ? 'Batal Lunas' : 'Bayar') + '</button>' +
          '<button type="button" class="p6-det-btn" data-p6-edit="' + escS(o.it.id) + '" data-p6-iso="' + escS(o.ds) + '">Ubah</button>' +
        '</div></div>';
    }).join('') + '</div>' : '<div class="p6-det-empty">' +
      '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
      '<div>Tidak ada tagihan di tanggal ini</div>' +
      '<button type="button" class="p6-det-empty-btn" data-p6-add-day>+ Tambah Tagihan</button>' +
    '</div>';

    pane.innerHTML =
      '<div class="p6-cal-layout">' +
        '<div class="p6-cal-card">' +
          '<div class="p6-cal-hdr">' +
            '<button type="button" class="p6-cal-nav" id="p6-cal-prev"' + (p6CalMonth <= 0 ? ' disabled' : '') + ' aria-label="Bulan sebelumnya">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>' +
            '</button>' +
            '<div class="p6-cal-mid">' +
              '<div class="p6-cal-mon-title" id="p6-cal-mon-title">' + escS(monFull[p6CalMonth] + ' ' + y) + '</div>' +
              '<div class="p6-cal-mon-cnt" id="p6-cal-mon-cnt">' + totalCount + ' tagihan</div>' +
            '</div>' +
            '<button type="button" class="p6-cal-nav" id="p6-cal-next"' + (p6CalMonth >= 11 ? ' disabled' : '') + ' aria-label="Bulan berikutnya">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>' +
            '</button>' +
          '</div>' +
          '<div class="p6-cal-wk"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div>' +
          '<div class="p6-cal-grid">' + cells + '</div>' +
        '</div>' +
        '<aside class="p6-det-card" aria-label="Detail Tagihan Tanggal">' +
          '<div class="p6-det-hdr">' +
            '<div class="p6-det-date">' + escS(selFullDate) + (p6CalSel === today ? '<span class="p6-today-pill">Hari ini</span>' : '') + '</div>' +
            '<button type="button" class="p6-det-add" data-p6-add-day title="Tambah item tagihan untuk tanggal ini" aria-label="Tambah item tagihan untuk tanggal ini"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>' +
          '</div>' +
          detHtml +
          '<div class="p6-det-legend">' +
            '<span class="p6-det-leg-item"><span class="p6-cal-dot is-paid"></span>Lunas</span>' +
            '<span class="p6-det-leg-item"><span class="p6-cal-dot is-unpaid"></span>Belum lunas</span>' +
            '<span class="p6-det-leg-item"><span class="p6-cal-dot is-overdue"></span>Terlambat</span>' +
            '<span class="p6-det-leg-item"><span class="p6-cal-dot is-skip"></span>Dilewati</span>' +
          '</div>' +
        '</aside>' +
      '</div>';

    var prevB = document.getElementById('p6-cal-prev');
    var nextB = document.getElementById('p6-cal-next');
    if (prevB) prevB.onclick = function () { if (p6CalMonth > 0) { p6CalMonth--; renderP6Cal(); } };
    if (nextB) nextB.onclick = function () { if (p6CalMonth < 11) { p6CalMonth++; renderP6Cal(); } };
    pane.querySelectorAll('[data-p6-day]').forEach(function (b) {
      b.onclick = function () { p6CalSel = b.getAttribute('data-p6-day'); renderP6Cal(); };
    });
    pane.querySelectorAll('[data-p6-add-day]').forEach(function (b) {
      b.onclick = function () {
        var targetDate = p6CalSel;
        if (typeof BR_STATE !== 'undefined' && BR_STATE.itemEditId && typeof resetForm === 'function') resetForm();
        setP6Sub('kelola');
        if (typeof brSyncItemDateUI === 'function') brSyncItemDateUI(targetDate);
        var dtInp = document.getElementById('item-date');
        if (dtInp) dtInp.value = targetDate;
        var nm = document.getElementById('item-name');
        if (nm) setTimeout(function () { try { nm.focus(); } catch (_) {} }, 40);
      };
    });
    pane.querySelectorAll('[data-p6-pay]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-p6-pay');
        if (b.getAttribute('data-p6-st') === 'paid') {
          if (typeof window.p12RevokeBillPaymentByKey === 'function') window.p12RevokeBillPaymentByKey(k);
          else delete S.paid[k];
          if (typeof window.p12SyncAllAfterBillChange === 'function') window.p12SyncAllAfterBillChange();
          renderP6Cal();
          if (typeof toast === 'function') toast('Pembayaran dibatalkan & saldo dikembalikan');
        } else if (typeof window.p12OpenPayModal === 'function') {
          window.p12OpenPayModal(k, b);
        }
      };
    });
    pane.querySelectorAll('[data-p6-edit]').forEach(function (b) {
      b.onclick = function () {
        if (typeof window.openPm === 'function') window.openPm(b.getAttribute('data-p6-edit'), b.getAttribute('data-p6-iso'));
      };
    });
  }

  /* ---------- 3. #modal-scenario & #manage-items-list (No stop, No "Harga awal") ---------- */
  function stripHargaAwalText(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (/harga\s*awal/i.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(/harga\s*awal\s*:?\s*/gi, 'Harga: ');
      }
    }
  }

  function stripDesktopManageItemPrices() {
    document.querySelectorAll('#browser-shell #manage-items-list > .upcoming-item > .upcoming-right > strong.mono').forEach(function (el) {
      el.remove();
    });
  }

  function renderScenarioActiveRules(it) {
    var host = document.getElementById('scen-active-rules');
    if (!host) return;
    if (!it || !Array.isArray(it.ch) || !it.ch.length) {
      host.innerHTML = '';
      return;
    }
    var fD = function (iso) {
      if (!iso) return '';
      if (typeof fmtD === 'function') return fmtD(iso);
      return String(iso);
    };
    host.innerHTML = it.ch.map(function (r, idx) {
      if (!r || typeof r !== 'object') return '';
      var parts = [];
      if (r.mv && typeof r.mv === 'object') {
        var mvPairs = Object.keys(r.mv).map(function (origIso) {
          return 'Geser ' + fD(origIso) + ' \u2192 ' + fD(r.mv[origIso]);
        });
        if (mvPairs.length) parts.push(mvPairs.join(', '));
      } else if (Array.isArray(r.dates) && r.dates.length && r.price != null) {
        parts.push('Harga sementara ' + fmtRp(r.price) + ' (' + r.dates.map(fD).join(', ') + ')');
      } else if (r.price != null && r.to) {
        parts.push('Harga sementara ' + fmtRp(r.price) + (r.from ? (' (' + fD(r.from) + ' \u2013 ' + fD(r.to) + ')') : (' s/d ' + fD(r.to))));
      } else if (r.price != null && !r.to && !r.dates && !r.n && !r.unit && !r.anchor) {
        parts.push('Harga baru ' + fmtRp(r.price) + (r.from ? (' mulai ' + fD(r.from)) : ''));
      }
      if (r.n || r.unit || r.anchor) {
        var cycObj = { n: r.n || it.n || 1, unit: r.unit || it.unit || 'bulan' };
        var cycTxt = typeof every === 'function' ? every(cycObj) : ('tiap ' + (cycObj.n > 1 ? cycObj.n + ' ' : '') + cycObj.unit);
        parts.push('Siklus ' + cycTxt + ((r.anchor || r.from) ? (' mulai ' + fD(r.anchor || r.from)) : '') + (r.price != null ? (' \u00B7 ' + fmtRp(r.price)) : ''));
      }
      if (r.cut && r.from) {
        parts.push('Hentikan jadwal lama mulai ' + fD(r.from));
      }
      var lbl = parts.join(' \u00B7 ') || ('Perubahan ' + fD(r.from || ''));
      return '<div class="scen-rule-pill"><span>' + escS(lbl) + '</span><button type="button" class="btn btn-ghost btn-sm" data-scen-del-rule="' + idx + '">Hapus</button></div>';
    }).join('');
    host.querySelectorAll('[data-scen-del-rule]').forEach(function (b) {
      b.onclick = function () {
        var i = +b.getAttribute('data-scen-del-rule');
        it.ch.splice(i, 1);
        if (typeof save === 'function') save();
        if (typeof calc === 'function') calc();
        if (typeof renderAll === 'function') renderAll();
        renderScenarioActiveRules(it);
        if (typeof brUpdateScenarioPreview === 'function') brUpdateScenarioPreview(it);
      };
    });
  }

  /* ---------- 4. #modal-backup (6 Uniform Rows via backup-v2.js) ---------- */
  function mountBackupV2() {
    var mb = document.getElementById('modal-backup');
    if (!mb || mb._rkBkV2) return;
    mb._rkBkV2 = true;
    var body = mb.querySelector('.modal-body');
    if (!body) return;
    var fiEl = document.getElementById('fi');
    var xlfEl = document.getElementById('xlf');
    var xmEl = document.getElementById('xm');
    if (fiEl && fiEl.parentNode) fiEl.parentNode.removeChild(fiEl);
    if (xlfEl && xlfEl.parentNode) xlfEl.parentNode.removeChild(xlfEl);
    if (xmEl && xmEl.parentNode) xmEl.parentNode.removeChild(xmEl);
    body.innerHTML =
      '<button type="button" class="upcoming-item" data-ex="json" style="text-align:left;"><div><div class="upcoming-name">Unduh Cadangan Lengkap (.JSON)</div><div class="upcoming-meta">Semua tahun, kartu, transaksi &amp; perjalanan</div></div><span class="badge badge-accent">JSON</span></button>' +
      '<button type="button" class="upcoming-item" data-ex="tx" style="text-align:left;"><div><div class="upcoming-name">Ekspor Transaksi Kas (.CSV)</div><div class="upcoming-meta">Termasuk kartu &amp; pindah saldo</div></div><span class="badge badge-emerald">CSV</span></button>' +
      '<button type="button" class="upcoming-item" data-ex="items" style="text-align:left;"><div><div class="upcoming-name">Ekspor Daftar Tagihan (.CSV)</div><div class="upcoming-meta">Item berulang, siklus &amp; kategori</div></div><span class="badge badge-emerald">CSV</span></button>' +
      '<button type="button" class="upcoming-item" data-ex="bulan" style="text-align:left;"><div><div class="upcoming-name">Ekspor Ringkasan 12 Bulan (.CSV)</div><div class="upcoming-meta">Matriks Jan–Des kompatibel Excel</div></div><span class="badge badge-emerald">CSV</span></button>' +
      '<button type="button" class="upcoming-item" data-ex="ics" style="text-align:left;"><div><div class="upcoming-name">Pengingat Kalender (.ICS)</div><div class="upcoming-meta">Alarm H-1 dan Hari-H pukul 09.00</div></div><span class="badge badge-neutral">ICS</span></button>' +
      '<button type="button" class="upcoming-item" id="btn-bk-imp" style="text-align:left;"><div><div class="upcoming-name">Impor / Pulihkan Data (.JSON / .CSV)</div><div class="upcoming-meta">Pratinjau &amp; konfirmasi gabung / ganti</div></div><span class="badge badge-neutral">IMPOR</span></button>';
    if (fiEl) body.appendChild(fiEl);
    else body.insertAdjacentHTML('beforeend', '<input type="file" id="fi" accept=".json,.csv,text/csv,application/json" hidden />');
    if (xlfEl) body.appendChild(xlfEl);
    else body.insertAdjacentHTML('beforeend', '<input type="file" id="xlf" accept=".xlsx,.xls,.csv" hidden />');
    if (xmEl) body.appendChild(xmEl);
    else body.insertAdjacentHTML('beforeend', '<div class="err" id="xm"></div>');

    body.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ex]');
      if (!btn) return;
      var ex = btn.getAttribute('data-ex');
      var y = curYear();
      var dl = function (fn, content, mime) {
        if (typeof window.exportFile === 'function') return window.exportFile(fn, content, mime);
        if (typeof rkDownloadBlob === 'function') return rkDownloadBlob(fn, content, mime);
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([content], { type: mime }));
        a.download = fn;
        document.body.appendChild(a);
        a.click();
        a.remove();
      };
      if (ex === 'json' && typeof rkBuildBackupPayloadV2 === 'function') {
        dl('renkeu-backup-' + y + '.json', JSON.stringify(rkBuildBackupPayloadV2(), null, 2), 'application/json');
      } else if ((ex === 'tx' || ex === 'items' || ex === 'bulan') && typeof rkBuildExportCsv === 'function') {
        var csvRes = rkBuildExportCsv(ex, y);
        var csvText = csvRes && typeof csvRes === 'object' ? (csvRes.csv || '') : String(csvRes || '');
        var csvName = (csvRes && csvRes.filename) || ('renkeu-' + ex + '-' + y + '.csv');
        dl(csvName, csvText, 'text/csv;charset=utf-8');
      } else if (ex === 'ics' && typeof rkBuildExportIcs === 'function') {
        var icsRes = rkBuildExportIcs(y);
        var icsText = icsRes && typeof icsRes === 'object' ? (icsRes.ics || '') : String(icsRes || '');
        var icsName = (icsRes && icsRes.filename) || ('renkeu-tagihan-' + y + '.ics');
        dl(icsName, icsText, 'text/calendar;charset=utf-8');
      } else {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (typeof toast === 'function') toast('File ' + ex.toUpperCase() + ' siap diunduh');
    }, true);
  }

  /* ---------- 5. Back-to-top #rk-btt-desk ---------- */
  function bindBackToTop() {
    var btn = document.getElementById('rk-btt-desk');
    if (!btn || btn._rkBound) return;
    btn._rkBound = true;
    var syncBtt = function () {
      if (isMobShell()) return;
      var sy = window.scrollY || (document.documentElement ? document.documentElement.scrollTop : 0) || 0;
      btn.classList.toggle('is-visible', sy > 320);
    };
    window.addEventListener('scroll', syncBtt, { passive: true });
    btn.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
    });
    syncBtt();
  }

  /* ---------- 5B. TAHAP 18A: Portal .mselect-menu di dalam .modal-box ---------- */
  function p18InitModalMselectPortal() {
    if (window._rkDeskP18PortalBound) return;
    var shell = document.getElementById('browser-shell');
    if (!shell) return;
    window._rkDeskP18PortalBound = true;
    var activePortal = null;

    function restorePortal() {
      if (!activePortal) return;
      var p = activePortal;
      activePortal = null;
      p.menu.classList.remove('p18-ms-portal', 'open');
      p.menu.style.position = '';
      p.menu.style.top = '';
      p.menu.style.left = '';
      p.menu.style.right = '';
      p.menu.style.width = '';
      p.menu.style.minWidth = '';
      p.menu.style.maxWidth = '';
      p.menu.style.maxHeight = '';
      p.menu.style.zIndex = '';
      p.menu.style.transformOrigin = '';
      if (p.wrap && p.menu.parentNode !== p.wrap) p.wrap.appendChild(p.menu);
    }

    function positionPortal(p) {
      if (!p || !p.trig || !p.menu) return;
      var r = p.trig.getBoundingClientRect();
      if (!r.width && !r.height) { restorePortal(); return; }
      var vw = window.innerWidth || 1440;
      var vh = window.innerHeight || 900;
      var menuW = Math.min(Math.max(176, Math.round(r.width)), Math.min(280, vw - 24));
      var availDown = vh - r.bottom - 14;
      var availUp = r.top - 14;
      var openUp = availDown < 150 && availUp > availDown;
      var maxH = Math.max(120, Math.min(280, openUp ? availUp : availDown));
      var leftPx = Math.max(12, Math.min(r.left, vw - menuW - 12));
      p.menu.style.position = 'fixed';
      p.menu.style.left = Math.round(leftPx) + 'px';
      p.menu.style.right = 'auto';
      p.menu.style.width = menuW + 'px';
      p.menu.style.minWidth = menuW + 'px';
      p.menu.style.maxWidth = menuW + 'px';
      p.menu.style.maxHeight = Math.round(maxH) + 'px';
      p.menu.style.zIndex = '380';
      if (openUp) {
        var estH = Math.min(maxH, p.menu.scrollHeight || 110);
        p.menu.style.top = Math.max(12, Math.round(r.top - estH - 6)) + 'px';
        p.menu.style.transformOrigin = 'bottom left';
      } else {
        p.menu.style.top = Math.round(r.bottom + 6) + 'px';
        p.menu.style.transformOrigin = 'top left';
      }
    }

    function openPortalForWrap(wrap) {
      if (isMobShell() || !wrap || !wrap.closest('.modal-box')) return;
      var trig = wrap.querySelector('.mselect-trigger');
      var menu = (activePortal && activePortal.wrap === wrap) ? activePortal.menu : wrap.querySelector('.mselect-menu');
      if (!trig || !menu) return;
      if (activePortal && activePortal.wrap !== wrap) restorePortal();
      if (menu.parentNode !== shell) shell.appendChild(menu);
      menu.classList.add('p18-ms-portal', 'open');
      activePortal = { wrap: wrap, menu: menu, trig: trig };
      positionPortal(activePortal);
    }

    document.addEventListener('click', function (e) {
      if (!activePortal) return;
      var opt = e.target && e.target.closest ? e.target.closest('.mselect-menu.p18-ms-portal .mselect-opt') : null;
      if (opt && activePortal.menu.contains(opt)) { restorePortal(); return; }
      var inTrig = e.target && e.target.closest ? e.target.closest('.mselect-trigger') : null;
      if (inTrig && inTrig === activePortal.trig) { restorePortal(); return; }
      if (!e.target || !e.target.closest || !e.target.closest('.mselect-menu.p18-ms-portal')) {
        var w = activePortal.wrap;
        restorePortal();
        if (w) {
          w.classList.remove('open');
          var t = w.querySelector('.mselect-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      }
    }, true);

    document.addEventListener('click', function (e) {
      if (isMobShell()) return;
      var trig = e.target && e.target.closest ? e.target.closest('#browser-shell .modal-box .mselect-trigger') : null;
      if (!trig) return;
      var wrap = trig.closest('.mselect');
      if (!wrap) return;
      setTimeout(function () {
        if (wrap.classList.contains('open')) openPortalForWrap(wrap);
        else if (activePortal && activePortal.wrap === wrap) restorePortal();
      }, 0);
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && activePortal) {
        var w = activePortal.wrap;
        restorePortal();
        if (w) {
          w.classList.remove('open');
          var t = w.querySelector('.mselect-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      }
    });
    window.addEventListener('resize', function () { if (activePortal) positionPortal(activePortal); });
    document.addEventListener('scroll', function () { if (activePortal) positionPortal(activePortal); }, true);
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function (muts) {
        if (typeof document === 'undefined' || !document || !document.body || isMobShell()) return;
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (t && t.classList && t.classList.contains('mselect') && t.closest('.modal-box')) {
            if (t.classList.contains('open')) {
              if (!activePortal || activePortal.wrap !== t) openPortalForWrap(t);
            } else if (activePortal && activePortal.wrap === t) restorePortal();
          }
        }
      }).observe(shell, { attributes: true, attributeFilter: ['class'], subtree: true });
    }
  }

  /* ---------- 5C. TAHAP 20: Preset Tanggal + Menu Kebab (...) + Modal Hapus Glass ---------- */
  var p20MenuEl = null;
  var p20ActiveTxId = null;
  var p20ActiveTrigger = null;
  var p20DelModalEl = null;
  var p20PendingDelTxId = null;
  var p20OpenedAt = 0;

  function p20DetectKasDatePreset() {
    if (typeof BR_STATE === 'undefined') return 'all';
    var f = BR_STATE.kasDateFrom || '';
    var t = BR_STATE.kasDateTo || '';
    if (!f && !t) return 'all';
    var today = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var y = +today.slice(0, 4);
    var m = +today.slice(5, 7);
    var lastD = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var monStart = y + '-' + p2(m) + '-01';
    var monEnd = y + '-' + p2(m) + '-' + p2(lastD);
    if (f === monStart && (t === monEnd || t === today)) return 'month';
    var d7 = typeof addDaysISO === 'function' ? addDaysISO(today, -6) : '';
    if (d7 && f === d7 && t === today) return '7d';
    return 'custom';
  }

  function p20SyncKasRangeUI() {
    if (isMobShell()) return;
    var preset = p20DetectKasDatePreset();
    var disp = document.getElementById('kas-range-display');
    if (disp) {
      if (preset === 'all') disp.textContent = 'Semua tanggal';
      else if (preset === 'month') disp.textContent = 'Bulan ini';
      else if (preset === '7d') disp.textContent = '7 Hari terakhir';
    }
    var pop = document.getElementById('kas-range-popover');
    if (pop) {
      pop.querySelectorAll('.cal-preset-pill[data-preset-pop]').forEach(function (btn) {
        var on = btn.getAttribute('data-preset-pop') === preset;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
  }

  function p20EnsureTxMenu() {
    if (p20MenuEl && p20MenuEl.isConnected) return p20MenuEl;
    var shell = document.getElementById('browser-shell');
    if (!shell) return null;
    var m = document.getElementById('p20-tx-menu');
    if (!m) {
      m = document.createElement('div');
      m.id = 'p20-tx-menu';
      m.className = 'p20-tx-menu';
      m.setAttribute('role', 'menu');
      m.setAttribute('aria-label', 'Aksi transaksi');
      m.innerHTML =
        '<button type="button" class="p20-tx-menu-item" role="menuitem" data-p20-act="edit">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' +
          '<span>Ubah transaksi</span>' +
        '</button>' +
        '<button type="button" class="p20-tx-menu-item is-danger" role="menuitem" data-p20-act="delete">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>' +
          '<span>Hapus transaksi</span>' +
        '</button>';
      shell.appendChild(m);
      m.querySelector('[data-p20-act="edit"]').onclick = function (e) {
        e.stopPropagation();
        var tid = p20ActiveTxId;
        p20CloseTxMenu();
        if (!tid) return;
        var P = typeof kasLinked === 'function' ? kasLinked() : null;
        var txObj = (P && Array.isArray(P.tx)) ? P.tx.filter(function (x) { return x && String(x.id) === String(tid); })[0] : null;
        var trfInfo = (txObj && typeof window.rkResolveTransferInfo === 'function') ? window.rkResolveTransferInfo(txObj, curYear()) : { isTrf: false };
        if ((trfInfo.isTrf || trfInfo.isFee) && trfInfo.groupId && typeof window.p10OpenTransferDetailModal === 'function') {
          window.p10OpenTransferDetailModal(tid);
        } else {
          p20TriggerEditTx(tid);
        }
      };
      m.querySelector('[data-p20-act="delete"]').onclick = function (e) {
        e.stopPropagation();
        var tid = p20ActiveTxId;
        p20CloseTxMenu();
        if (tid) p20OpenDeleteModal(tid);
      };
    }
    p20MenuEl = m;
    return m;
  }

  function p20CloseTxMenu() {
    if (p20MenuEl) p20MenuEl.classList.remove('open');
    if (p20ActiveTrigger) p20ActiveTrigger.setAttribute('aria-expanded', 'false');
    p20ActiveTxId = null;
    p20ActiveTrigger = null;
  }

  function p20OpenTxMenu(txId, triggerBtn) {
    var m = p20EnsureTxMenu();
    if (!m || !triggerBtn) return;
    if (p20ActiveTrigger === triggerBtn && m.classList.contains('open')) { p20CloseTxMenu(); return; }
    p20CloseTxMenu();
    p20ActiveTxId = txId;
    p20ActiveTrigger = triggerBtn;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var txObj = (P && Array.isArray(P.tx)) ? P.tx.filter(function (x) { return x && String(x.id) === String(txId); })[0] : null;
    var trfInfo = (txObj && typeof window.rkResolveTransferInfo === 'function') ? window.rkResolveTransferInfo(txObj, curYear()) : { isTrf: false };
    var isTrfMenu = !!((trfInfo.isTrf || trfInfo.isFee) && trfInfo.groupId);
    var editLbl = m.querySelector('[data-p20-act="edit"] span');
    var delLbl = m.querySelector('[data-p20-act="delete"] span');
    if (editLbl) editLbl.textContent = isTrfMenu ? 'Detail pindah saldo' : 'Ubah transaksi';
    if (delLbl) delLbl.textContent = isTrfMenu ? 'Batalkan pindah saldo' : 'Hapus transaksi';
    triggerBtn.setAttribute('aria-expanded', 'true');
    var r = triggerBtn.getBoundingClientRect();
    var vw = window.innerWidth || 1440;
    var vh = window.innerHeight || 900;
    var menuW = 174, menuH = 88;
    var left = Math.max(12, Math.min(vw - menuW - 12, r.right - menuW));
    var openUp = (vh - r.bottom) < (menuH + 16) && r.top > (menuH + 16);
    var top = openUp ? (r.top - menuH - 6) : (r.bottom + 6);
    m.style.left = Math.round(left) + 'px';
    m.style.top = Math.round(top) + 'px';
    m.style.transformOrigin = openUp ? 'bottom right' : 'top right';
    p20OpenedAt = Date.now();
    m.classList.add('open');
  }

  function p20TriggerEditTx(txId) {
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var tx0 = (P && Array.isArray(P.tx)) ? P.tx.filter(function (x) { return x && String(x.id) === String(txId); })[0] : null;
    if (!tx0 || typeof BR_STATE === 'undefined') return;
    BR_STATE.kasEditId = tx0.id;
    BR_STATE.kasType = tx0.debt ? 'debt' : tx0.t;
    BR_STATE.kasCat = tx0.cat || 'Lainnya';
    BR_STATE.kasDebtKind = tx0.debtKind || 'utang';
    BR_STATE.kasDate = tx0.d;
    p13SelectedCardId = tx0.cardId || '';
    kasBrandMode = tx0.brandMode || 'auto';
    kasBrandDomain = tx0.brandOnlineDomain || '';
    var sh = document.getElementById('browser-shell');
    if (sh) {
      sh.querySelectorAll('[data-kas-type]').forEach(function (x) {
        var expectedT = BR_STATE.kasType === '+' ? 'in' : (BR_STATE.kasType === 'debt' ? 'debt' : 'out');
        var on = x.dataset.kasType === expectedT;
        x.classList.toggle('active', on);
        x.setAttribute('aria-pressed', String(on));
      });
      var kSegEd = sh.querySelector('[data-kas-type]') && sh.querySelector('[data-kas-type]').closest('.seg');
      if (kSegEd && typeof rkSyncSegPills === 'function') rkSyncSegPills(kSegEd, true);
    }
    if (typeof setRpVal === 'function') setRpVal('kas-amount', tx0.amt);
    var noteEl = document.getElementById('kas-note');
    if (noteEl) {
      noteEl.value = (!tx0.debt && typeof window.rkCleanBrandDisplayName === 'function')
        ? window.rkCleanBrandDisplayName(tx0)
        : (tx0.note || '');
      updateCounter('kas-note', 'kas-note-cnt', 40);
    }
    var debtEl = document.getElementById('kas-debt-person');
    if (debtEl) {
      debtEl.value = tx0.debtName || '';
      updateCounter('kas-debt-person', 'kas-debt-person-cnt', 40);
    }
    if (document.getElementById('kas-form-title')) document.getElementById('kas-form-title').textContent = 'Ubah Transaksi';
    if (document.getElementById('kas-save-btn')) document.getElementById('kas-save-btn').textContent = 'Simpan Perubahan';
    if (document.getElementById('kas-cancel-edit')) document.getElementById('kas-cancel-edit').hidden = false;
    if (typeof renderKas === 'function') renderKas();
    var formEl = document.getElementById('kas-form');
    if (formEl && typeof formEl.scrollIntoView === 'function') formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var amtEl = document.getElementById('kas-amount');
    if (amtEl) amtEl.focus();
  }

  function p20EnsureDeleteModal() {
    if (p20DelModalEl && p20DelModalEl.isConnected) return p20DelModalEl;
    var shell = document.getElementById('browser-shell');
    if (!shell) return null;
    var wrap = document.getElementById('p20-del-modal');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'p20-del-modal';
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-labelledby', 'p20-del-title');
      wrap.innerHTML =
        '<div class="p20-del-box">' +
          '<div class="p20-del-hd">' +
            '<h3 class="p20-del-title" id="p20-del-title">Hapus Transaksi?</h3>' +
            '<button type="button" class="topbar-btn" style="width:30px;height:30px;padding:0;" id="p20-del-x" aria-label="Tutup">✕</button>' +
          '</div>' +
          '<div class="p20-del-card">' +
            '<div class="p20-del-row">' +
              '<span class="p20-del-name" id="p20-del-name">-</span>' +
              '<span class="p20-del-amt pv" id="p20-del-amt">Rp 0</span>' +
            '</div>' +
            '<div class="p20-del-meta" id="p20-del-meta">-</div>' +
          '</div>' +
          '<p class="p20-del-note" id="p20-del-note">Transaksi ini akan dihapus permanen dan saldo kartu terkait akan otomatis dikembalikan.</p>' +
          '<div class="p20-del-foot">' +
            '<button type="button" class="btn btn-secondary" id="p20-del-cancel">Batal</button>' +
            '<button type="button" class="p20-btn-danger" id="p20-del-confirm">Ya, Hapus</button>' +
          '</div>' +
        '</div>';
      shell.appendChild(wrap);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) p20CloseDeleteModal(); });
      wrap.querySelector('#p20-del-x').onclick = p20CloseDeleteModal;
      wrap.querySelector('#p20-del-cancel').onclick = p20CloseDeleteModal;
      wrap.querySelector('#p20-del-confirm').onclick = p20ConfirmDeleteTx;
    }
    p20DelModalEl = wrap;
    return wrap;
  }

  function p20CloseDeleteModal() {
    if (p20DelModalEl) p20DelModalEl.classList.remove('open');
    p20PendingDelTxId = null;
  }

  function p20OpenDeleteModal(txId) {
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var tx0 = (P && Array.isArray(P.tx)) ? P.tx.filter(function (x) { return x && String(x.id) === String(txId); })[0] : null;
    if (!tx0) return;
    var modal = p20EnsureDeleteModal();
    if (!modal) return;
    p20PendingDelTxId = txId;
    var trfInfo = (typeof window.rkResolveTransferInfo === 'function') ? window.rkResolveTransferInfo(tx0, curYear()) : { isTrf: false, isFee: false };
    var isTrfGroup = !!((trfInfo.isTrf || trfInfo.isFee) && trfInfo.groupId);
    var titleEl = document.getElementById('p20-del-title');
    var nameEl = document.getElementById('p20-del-name');
    var amtEl = document.getElementById('p20-del-amt');
    var metaEl = document.getElementById('p20-del-meta');
    var noteEl = document.getElementById('p20-del-note');
    var confirmEl = document.getElementById('p20-del-confirm');
    var dLbl = typeof brFmtDateLabel === 'function' ? brFmtDateLabel(tx0.d) : tx0.d;
    if (isTrfGroup) {
      var mainLeg = (trfInfo.isFee
        ? P.tx.filter(function (x) { return x && x.transferGroupId === trfInfo.groupId && x.transferRole === 'out'; })[0]
        : tx0) || tx0;
      var feeAmt = trfInfo.isFee ? Math.abs(Math.round(+tx0.amt || 0)) : (trfInfo.adminFee || 0);
      if (titleEl) titleEl.textContent = 'Batalkan Pindah Saldo?';
      if (nameEl) nameEl.textContent = trfInfo.fromName + ' → ' + trfInfo.toName;
      if (amtEl) { amtEl.textContent = fmtRp(mainLeg.amt || 0); amtEl.style.color = 'var(--text-primary)'; }
      if (metaEl) metaEl.textContent = dLbl + ' · Pindah Saldo' + (feeAmt > 0 ? (' · Biaya Admin ' + fmtRp(feeAmt)) : '');
      if (noteEl) noteEl.textContent = 'Mutasi asal, mutasi tujuan' + (feeAmt > 0 ? ', serta biaya admin' : '') + ' akan dihapus permanen dan saldo semua kartu terkait dikembalikan.';
      if (confirmEl) confirmEl.textContent = 'Ya, Batalkan';
    } else {
      var cards = typeof rkGetYearCards === 'function' ? rkGetYearCards(curYear()) : ((typeof S !== 'undefined' && S && S.cards) || []);
      var cObj = tx0.cardId ? cards.filter(function (c) { return c && String(c.id) === String(tx0.cardId); })[0] : null;
      var cardMeta = cObj ? (cObj.alias || cObj.bank || '') : '';
      if (titleEl) titleEl.textContent = 'Hapus Transaksi?';
      if (nameEl) nameEl.textContent = tx0.note || tx0.cat || 'Transaksi';
      if (amtEl) {
        amtEl.textContent = (tx0.t === '+' ? '+' : '-') + fmtRp(tx0.amt || 0);
        amtEl.style.color = tx0.t === '+' ? 'var(--accent-ink)' : 'var(--crimson)';
      }
      if (metaEl) metaEl.textContent = dLbl + ' · ' + (tx0.cat || 'Lainnya') + (cardMeta ? (' · ' + cardMeta) : '');
      if (noteEl) noteEl.textContent = 'Transaksi ini akan dihapus permanen dan saldo kartu terkait akan otomatis dikembalikan.';
      if (confirmEl) confirmEl.textContent = 'Ya, Hapus';
    }
    modal.classList.add('open');
  }

  function p20ConfirmDeleteTx() {
    var tid = p20PendingDelTxId;
    p20CloseDeleteModal();
    if (!tid) return;
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    if (!P || !Array.isArray(P.tx)) return;
    var tx0 = P.tx.filter(function (x) { return x && String(x.id) === String(tid); })[0];
    if (!tx0) return;
    var trfGid = tx0.transferGroupId || '';
    if (trfGid && typeof window.rkCancelTransferGroup === 'function') {
      var resTrf = window.rkCancelTransferGroup(trfGid);
      if (typeof window.renderP10Cards === 'function') window.renderP10Cards();
      if (typeof renderAll === 'function') renderAll();
      if (resTrf && resTrf.ok && typeof toast === 'function') {
        toast('Pindah saldo dibatalkan · saldo semua kartu dipulihkan', resTrf.snapTs ? function () { if (typeof restoreSnap === 'function') restoreSnap(resTrf.snapTs); } : null);
      }
      return;
    }
    var sn = typeof snap === 'function' ? snap('Sebelum hapus transaksi') : null;
    if (tx0.scheduleKey && typeof window.p12RevokeBillPaymentByKey === 'function') {
      window.p12RevokeBillPaymentByKey(tx0.scheduleKey);
    } else if (tx0.scheduleKey && typeof S !== 'undefined') {
      if (S.paid) delete S.paid[tx0.scheduleKey];
      if (S.real) delete S.real[tx0.scheduleKey];
    }
    P.tx = P.tx.filter(function (x) { return x && String(x.id) !== String(tid); });
    if (typeof save === 'function') save();
    if (typeof window.renderP10Cards === 'function') window.renderP10Cards();
    if (typeof renderAll === 'function') renderAll();
    if (typeof toast === 'function') {
      toast('Transaksi dihapus · saldo kartu dikembalikan', sn ? function () { if (typeof restoreSnap === 'function') restoreSnap(sn.t); } : null);
    }
  }

  function p20SyncKasHistoryUI() {
    if (isMobShell()) return;
    p20SyncKasRangeUI();
    var listEl = document.getElementById('kas-history-list');
    if (!listEl) return;
    var dotsSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
    listEl.querySelectorAll('.upcoming-item').forEach(function (row) {
      var right = row.querySelector('.upcoming-right');
      if (!right) return;
      var editBtn = right.querySelector('[data-kedit]');
      var delBtn = right.querySelector('[data-kdel]');
      var txId = (editBtn && editBtn.getAttribute('data-kedit')) || (delBtn && delBtn.getAttribute('data-kdel')) || '';
      if (!txId) return;
      if (editBtn) editBtn.remove();
      if (delBtn) delBtn.remove();
      if (!right.querySelector('.p20-tx-more-btn')) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'p20-tx-more-btn';
        btn.setAttribute('data-p20-txid', txId);
        btn.setAttribute('aria-haspopup', 'menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Aksi transaksi');
        btn.title = 'Aksi transaksi';
        btn.innerHTML = dotsSvg;
        right.appendChild(btn);
      }
    });
  }

  function p20BindEvents() {
    if (window._rkDeskP20Bound) return;
    window._rkDeskP20Bound = true;
    document.addEventListener('click', function (e) {
      if (isMobShell()) return;
      var moreBtn = e.target && e.target.closest ? e.target.closest('#browser-shell #kas-history-list .p20-tx-more-btn') : null;
      if (moreBtn) {
        e.preventDefault();
        e.stopPropagation();
        p20OpenTxMenu(moreBtn.getAttribute('data-p20-txid'), moreBtn);
        return;
      }
      if (p20MenuEl && p20MenuEl.classList.contains('open')) {
        if (!e.target || !e.target.closest || !e.target.closest('#p20-tx-menu')) p20CloseTxMenu();
      }
      if (e.target && e.target.closest && (e.target.closest('[data-preset-pop]') || e.target.closest('#kas-filter-reset'))) {
        setTimeout(p20SyncKasRangeUI, 0);
      }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (isMobShell() || e.key !== 'Escape') return;
      if (p20DelModalEl && p20DelModalEl.classList.contains('open')) p20CloseDeleteModal();
      else if (p20MenuEl && p20MenuEl.classList.contains('open')) p20CloseTxMenu();
    });
    window.addEventListener('scroll', function () {
      if (Date.now() - p20OpenedAt < 180) return;
      p20CloseTxMenu();
    }, true);
    window.addEventListener('resize', p20CloseTxMenu);
  }

  /* ---------- 5D. TAHAP 22: Header Seragam & Anti-Duplikasi Tab Perjalanan ---------- */
  function p22EnsureTripHeader() {
    if (isMobShell() || typeof mode === 'undefined' || mode !== 'trip') return;
    var h = document.getElementById('rk-head');
    if (!h) return;
    h.hidden = false;
    h.style.display = 'flex';
    var curT = typeof tp === 'function' ? tp() : null;
    var fmtShort = typeof brFmtShortIndo === 'function' ? brFmtShortIndo : function (s) { return s; };
    var sub = curT && typeof BR_STATE !== 'undefined' && BR_STATE.tripView === 'detail'
      ? curT.name + (curT.start && curT.end ? ' · ' + fmtShort(curT.start) + ' s/d ' + fmtShort(curT.end) + ' ' + curT.end.slice(0, 4) : ' · tanggal belum diisi')
      : 'Kelola perjalanan, anggaran, itinerary harian, pemesanan, checklist, catatan, dan target tabungan';
    var h1 = h.querySelector('.rk-h1');
    var sum = h.querySelector('.rk-sum');
    if (!h1 || !sum || h1.textContent.trim() !== 'Mode Perjalanan') {
      h.innerHTML = '<h1 class="rk-h1">Mode Perjalanan</h1><p class="rk-sum">' + escS(sub) + '</p>';
    } else {
      sum.textContent = sub;
    }
  }

  function p22PolishTripUI() {
    if (isMobShell()) return;
    p22EnsureTripHeader();
    var root = document.getElementById('trip-root');
    if (!root) return;
    var itPay = document.getElementById('it-pay');
    if (itPay) {
      var labelMap = {
        cash: 'Bayar di tempat (Tunai / Kartu)',
        ic: 'Kartu IC / E-Money',
        on: 'Sudah dicatat di Pemesanan',
        '': 'Belum ditentukan'
      };
      Array.prototype.forEach.call(itPay.options || [], function (opt) {
        if (Object.prototype.hasOwnProperty.call(labelMap, opt.value)) opt.textContent = labelMap[opt.value];
      });
      if (typeof syncModernSelect === 'function') syncModernSelect(itPay);
      var payField = itPay.closest('.field');
      if (payField) {
        var hint = document.getElementById('p22-it-pay-hint');
        if (!hint) {
          hint = document.createElement('div');
          hint.id = 'p22-it-pay-hint';
          hint.className = 'p22-it-pay-hint';
          hint.textContent = 'Hanya pengingat jadwal — biaya dihitung dari tab Pemesanan agar tidak dobel.';
          payField.appendChild(hint);
        }
        var syncPayHint = function () { hint.hidden = (itPay.value !== 'on'); };
        syncPayHint();
        if (!itPay._p22HintBound) { itPay._p22HintBound = true; itPay.addEventListener('change', syncPayHint); }
      }
    }
    var curTr = typeof tp === 'function' ? tp() : null;
    var itById = {};
    if (curTr && Array.isArray(curTr.it)) {
      curTr.it.forEach(function (x) { if (x && x.id) itById[x.id] = x; });
    }
    root.querySelectorAll('[data-it-row]').forEach(function (row) {
      var itemObj = itById[row.getAttribute('data-it-row')];
      var doneBtn = row.querySelector('[data-it-done]');
      if (doneBtn) doneBtn.textContent = (itemObj && itemObj.done) ? '✓ Selesai' : 'Selesai';
      if (itemObj && itemObj.pay === 'on') {
        row.querySelectorAll('.upcoming-meta .badge-accent').forEach(function (b) {
          b.textContent = 'Dari Pemesanan';
          b.classList.add('p22-from-bk-badge');
        });
        var amtWrap = row.querySelector('.trip-card-amt');
        if (amtWrap && !amtWrap.querySelector('.p22-from-bk-amt-note')) {
          var noteSp = document.createElement('span');
          noteSp.className = 'p22-from-bk-amt-note';
          noteSp.textContent = 'Dihitung di Pemesanan';
          amtWrap.appendChild(noteSp);
        }
      }
    });
    root.querySelectorAll('[data-bk-pay]').forEach(function (btn) {
      if (/^tandai\s+lunas$/i.test(String(btn.textContent || '').trim())) btn.textContent = 'Tandai Lunas';
    });
  }

  /* ---------- 6. Wrap tab(), renderKas(), renderList(), brOpenScenarioModal() ---------- */
  function wrapCoreDesktopFns() {
    if (typeof window.tab === 'function' && !window.tab._rkDeskP6) {
      var origTab = window.tab;
      var wt = function (t) {
        var r = origTab.apply(this, arguments);
        if (!isMobShell()) {
          if (t === 'item') p6Sub = 'kelola';
          else if (t === 'jadwal' && p6Sub === 'kelola') p6Sub = 'cal';
          syncP6BarVisibility();
          if (t === 'jadwal' && p6Sub === 'cal') renderP6Cal();
          if (t === 'kas') renderKasCardPicker();
        }
        return r;
      };
      wt._rkDeskP6 = true;
      window.tab = wt;
    }
    if (typeof window.renderKas === 'function' && !window.renderKas._rkDeskK) {
      var origKas = window.renderKas;
      var wk = function () {
        var r = origKas.apply(this, arguments);
        if (!isMobShell()) {
          renderKasCardPicker();
          p20SyncKasHistoryUI();
          if (typeof window.renderP10Cards === 'function') window.renderP10Cards();
        }
        return r;
      };
      wk._rkDeskK = true;
      window.renderKas = wk;
    }
    if (typeof window.brDrawKasRangeCal === 'function' && !window.brDrawKasRangeCal._rkDeskP20) {
      var origDrawRng = window.brDrawKasRangeCal;
      var wdRng = function () {
        var r = origDrawRng.apply(this, arguments);
        if (!isMobShell()) p20SyncKasRangeUI();
        return r;
      };
      wdRng._rkDeskP20 = true;
      window.brDrawKasRangeCal = wdRng;
    }
    if (typeof window.renderTrip === 'function' && !window.renderTrip._rkDeskP22) {
      var origTr = window.renderTrip;
      var wtr = function () {
        var r = origTr.apply(this, arguments);
        if (!isMobShell()) p22PolishTripUI();
        return r;
      };
      wtr._rkDeskP22 = true;
      window.renderTrip = wtr;
    }
    if (typeof window.renderList === 'function' && !window.renderList._rkDeskL) {
      var origList = window.renderList;
      var wl = function () {
        var r = origList.apply(this, arguments);
        if (!isMobShell()) {
          stripHargaAwalText(document.getElementById('manage-items-list'));
          stripDesktopManageItemPrices();
        }
        return r;
      };
      wl._rkDeskL = true;
      window.renderList = wl;
    }
    if (typeof window.renderShell === 'function' && !window.renderShell._rkDeskSh) {
      var origSh = window.renderShell;
      var wsh = function () {
        var r = origSh.apply(this, arguments);
        if (!isMobShell()) {
          if (typeof mode !== 'undefined' && mode === 'trip') {
            p22EnsureTripHeader();
          } else {
            var tNow = typeof curTab !== 'undefined' ? curTab : '';
            var h = document.getElementById('rk-head');
            if (h && (tNow === 'jadwal' || tNow === 'item')) {
              h.innerHTML = '<h1 class="rk-h1">Tagihan ' + curYear() + '</h1><p class="rk-sum">Kalender jatuh tempo, tabel matriks 12 bulan, dan pengelolaan item berulang</p>';
            }
          }
        }
        return r;
      };
      wsh._rkDeskSh = true;
      window.renderShell = wsh;
    }
    if (typeof window.brOpenScenarioModal === 'function' && !window.brOpenScenarioModal._rkDeskS) {
      var origScen = window.brOpenScenarioModal;
      var ws = function (itemId, iso) {
        var r = origScen.apply(this, arguments);
        if (!isMobShell()) {
          var m = document.getElementById('modal-scenario');
          var stopBtn = m && m.querySelector('[data-scen="stop"]');
          if (stopBtn && stopBtn.parentNode) stopBtn.parentNode.removeChild(stopBtn);
          stripHargaAwalText(m);
          var it = (typeof item === 'function' ? item(itemId) : null) || (typeof S !== 'undefined' && S.items && S.items[0]);
          renderScenarioActiveRules(it);
        }
        return r;
      };
      ws._rkDeskS = true;
      window.brOpenScenarioModal = ws;
      window.openPm = ws;
    }
  }

  function init() {
    if (isMobShell()) return;
    bindKasFormEnhancements();
    mountTagihanBar();
    mountBackupV2();
    bindBackToTop();
    p18InitModalMselectPortal();
    p20BindEvents();
    wrapCoreDesktopFns();
    syncP6BarVisibility();
    p20SyncKasHistoryUI();
    p22PolishTripUI();
    stripHargaAwalText(document.getElementById('manage-items-list'));
    stripDesktopManageItemPrices();
    updateCounter('kas-note', 'kas-note-cnt', 40);
    updateCounter('kas-debt-note', 'kas-debt-note-cnt', 40);
    updateCounter('qtx-note', 'qtx-note-cnt', 40);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () {
    if (isMobShell()) return;
    wrapCoreDesktopFns();
    mountTagihanBar();
    mountBackupV2();
    p18InitModalMselectPortal();
    p20BindEvents();
    p20SyncKasHistoryUI();
    p22PolishTripUI();
    syncP6BarVisibility();
  });
})();
