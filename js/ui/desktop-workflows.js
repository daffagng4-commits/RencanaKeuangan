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
    host.innerHTML = cards.map(function (c) {
      var sel = c.id === p13SelectedCardId;
      var cash = typeof isCashCard === 'function' ? isCashCard(c) : c.bankId === 'tunai';
      var mini = typeof window.rkDeskMiniCard === 'function' ? window.rkDeskMiniCard(c, 'pill') : '';
      return '<button type="button" class="p13-cpill' + (sel ? ' is-selected' : '') + '" data-p13-kas-cid="' + escS(c.id) + '" aria-pressed="' + sel + '">' +
        mini +
        '<span class="p13-cpill-name">' + escS(c.alias || c.bank) + (cash ? '' : (' ••' + (c.last4 || ''))) + '</span>' +
        '<span class="p13-cpill-bal mono pv">' + fmtRp(cardBal(c)) + '</span></button>';
    }).join('');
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
    btn.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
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
          if (typeof window.renderP10Cards === 'function') window.renderP10Cards();
        }
        return r;
      };
      wk._rkDeskK = true;
      window.renderKas = wk;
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
        if (!isMobShell() && (typeof mode === 'undefined' || mode !== 'trip')) {
          var tNow = typeof curTab !== 'undefined' ? curTab : '';
          var h = document.getElementById('rk-head');
          if (h && (tNow === 'jadwal' || tNow === 'item')) {
            h.innerHTML = '<h1 class="rk-h1">Tagihan ' + curYear() + '</h1><p class="rk-sum">Kalender jatuh tempo, tabel matriks 12 bulan, dan pengelolaan item berulang</p>';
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
    wrapCoreDesktopFns();
    syncP6BarVisibility();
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
    syncP6BarVisibility();
  });
})();
