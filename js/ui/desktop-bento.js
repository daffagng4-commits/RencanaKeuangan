/**
 * Desktop Bento 12-Kolom, Soft Pastel Icons, Theme Toggle & Notifikasi 3-Tingkat — Produksi Fase 3.
 * Terisolasi penuh ke #browser-shell (0 efek samping ke #mobile-app-shell).
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var p7Active = 0;
  var p7Flipped = {};
  var mioRange = 'quarter';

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

  /* ---------- Soft Pastel Squircle Category Icon (Browser Only, without mutating BR_CAT_META) ---------- */
  function wrapBrCatLogo() {
    if (typeof window.brCatLogo !== 'function' || window.brCatLogo._rkSoftWrapped) return;
    var origLogo = window.brCatLogo;
    var wrapped = function (cat, size) {
      if (!isMobShell() && typeof apkSoftCatLogo === 'function') {
        return apkSoftCatLogo(cat, size);
      }
      return origLogo.apply(this, arguments);
    };
    wrapped._rkSoftWrapped = true;
    window.brCatLogo = wrapped;
  }

  /* ---------- 1-Click Theme Toggle in #topbar-actions ---------- */
  function mountTopbarThemeBtn() {
    var actions = document.getElementById('topbar-actions');
    if (!actions || document.getElementById('p16-theme-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'p16-theme-btn';
    btn.className = 'topbar-btn p16-theme-btn';
    btn.setAttribute('aria-label', 'Ganti tema Terang / Gelap');
    btn.title = 'Ganti tema Terang / Gelap';
    btn.innerHTML =
      '<span class="rk-morph-icon" aria-hidden="true">' +
        '<svg class="rk-ico-a" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>' +
        '<svg class="rk-ico-b" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
      '</span>';
    btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var next = (cur === 'dark' || cur === 'bwd') ? 'light' : 'dark';
      if (typeof setTheme === 'function') {
        setTheme(next);
      } else {
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('rk-theme', next); } catch (_) {}
      }
      syncThemeBtnIcon();
    });
    var notifBtn = document.getElementById('btn-notif');
    if (notifBtn && notifBtn.parentNode === actions) actions.insertBefore(btn, notifBtn);
    else actions.appendChild(btn);
    syncThemeBtnIcon();
  }

  function syncThemeBtnIcon() {
    var btn = document.getElementById('p16-theme-btn');
    if (!btn) return;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark' || document.documentElement.getAttribute('data-theme') === 'bwd';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.classList.toggle('is-dark', dark);
  }

  /* ---------- Notifikasi 3-Tingkat (Tanpa Tombol Lunas Instan) ---------- */
  function renderDesktopNotifsV2() {
    if (isMobShell()) return;
    var sel = document.getElementById('desk-rmh');
    var hz = (sel ? +sel.value : (typeof remHz !== 'undefined' ? remHz : 7)) || 7;
    var r = typeof reminders === 'function' ? reminders(hz) : { late: [], soon: [], older: 0 };
    var today = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var all = (r.late || []).concat(r.soon || []);
    var dot = document.getElementById('notif-dot');
    if (dot) {
      dot.textContent = String(all.length);
      dot.style.display = all.length ? 'grid' : 'none';
    }
    var list = document.getElementById('desk-notif-list');
    if (list) {
      list.innerHTML = all.length ? all.map(function (row) {
        var dStr = typeof isoD === 'function' ? isoD(row.t) : String(row.t || '').slice(0, 10);
        var st = typeof rkBillDueStatus === 'function'
          ? rkBillDueStatus(dStr, today)
          : { diff: 0, isOverdue: false, isToday: true, relLabel: 'Hari ini' };
        var bg = st.isOverdue ? 'var(--crimson-soft)' : (st.isToday ? 'var(--amber-soft)' : 'var(--bg-subtle)');
        var tone = st.isOverdue ? 'var(--crimson)' : (st.isToday ? 'var(--amber)' : 'var(--text-secondary)');
        var nameTxt = (typeof rkCleanBrandDisplayName === 'function' && row.it) ? rkCleanBrandDisplayName(row.it) : (row.it ? row.it.name : 'Tagihan');
        var iconHtml = (typeof rkBrandIconHtml === 'function' && row.it) ? rkBrandIconHtml(row.it, 26) : '';
        return '<div class="d-notif-row" style="padding:9px 10px;border-radius:10px;background:' + bg + ';font-size:0.77rem;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">' +
            iconHtml +
            '<div style="min-width:0;"><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escS(nameTxt) + '</div>' +
            '<div style="font-size:0.72rem;color:' + tone + ';font-weight:600;">' + escS(st.relLabel) + ' · ' + escS(fmtRp(row.price)) + '</div></div>' +
          '</div>' +
          '<div style="display:flex;gap:4px;flex-shrink:0;">' +
            '<button type="button" class="btn btn-emerald btn-sm" data-dnotif-pay="' + escS(row.key) + '">Bayar</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-dnotif-act="skip" data-dy="' + escS(row.year) + '" data-dk="' + escS(row.key) + '">Lewati</button>' +
          '</div></div>';
      }).join('') : '<div style="font-size:0.78rem;color:var(--text-muted);padding:10px;">Tidak ada tagihan jatuh tempo dalam ' + hz + ' hari ke depan.</div>';
    }
    var lateBtn = document.getElementById('desk-mark-late-btn');
    if (lateBtn) lateBtn.style.display = 'none';
  }
  window.renderDesktopNotifs = renderDesktopNotifsV2;

  /* ---------- Bento 12-Kolom (#tab-rincian) ---------- */
  function mountRincianBento() {
    if (document.getElementById('p7-bento-top')) return;
    var rincianTab = document.getElementById('tab-rincian');
    var stackRoot = rincianTab ? rincianTab.querySelector('.stack') : null;
    if (!stackRoot) return;

    var saldoEl = document.getElementById('rincian-saldo-now');
    var heroCard = saldoEl ? saldoEl.closest('.card') : null;
    var barWrap = document.getElementById('bar-chart-wrap');
    var mioCard = barWrap ? barWrap.closest('.card') : null;
    var upList = document.getElementById('upcoming-bills-list');
    var upCard = upList ? upList.closest('.card') : null;
    var recentEl = document.getElementById('recent-tx-groups');
    var recentCard = recentEl ? recentEl.closest('.card') : null;
    var monthlyEl = document.getElementById('monthly-flow-tbody');
    var monthlyCard = monthlyEl ? monthlyEl.closest('.card') : null;
    var whereCard = document.getElementById('card-where-money');
    if (!heroCard || !mioCard || !upCard || !whereCard || !recentCard || !monthlyCard) return;

    heroCard.classList.add('p7-hero-card');
    mioCard.classList.add('p7-mio-card');
    upCard.classList.add('p7-up-card');
    recentCard.classList.add('p7-recent-card');
    monthlyCard.classList.add('p7-flow-card');

    var walletCard = document.createElement('section');
    walletCard.className = 'card p7-wallet-card';
    walletCard.id = 'p7-wallet-card';
    walletCard.setAttribute('tabindex', '0');
    walletCard.setAttribute('aria-label', 'Kartu Debit');
    walletCard.innerHTML =
      '<div class="p7-wh">' +
        '<div class="p7-wh-copy"><h2 class="p7-title">Kartu Debit</h2><p class="p7-sub">Klik panah untuk ganti kartu atau balik</p></div>' +
        '<button type="button" class="p7-all-link" id="p7-all-cards">Semua Kartu →</button>' +
      '</div>' +
      '<div class="p7-center-stage">' +
        '<div class="p7-stack-wrap"><div class="p7-stack" id="p7-stack"></div></div>' +
        '<div class="p7-ctrl-bar">' +
          '<button type="button" class="p7-cbtn" id="p7-btn-prev" aria-label="Kartu sebelumnya">‹</button>' +
          '<div class="p7-dots" id="p7-dots"></div>' +
          '<button type="button" class="p7-cbtn" id="p7-btn-next" aria-label="Kartu berikutnya">›</button>' +
          '<button type="button" class="p7-cbtn" id="p7-btn-flip" aria-label="Balik kartu">↻</button>' +
        '</div>' +
      '</div>' +
      '<div class="p7-meter">' +
        '<div class="p7-meter-hd"><span class="p7-meter-lbl" id="p7-meter-lbl">—</span><span class="p7-meter-val"><span id="p7-meter-spent" class="pv">Rp 0</span> dari <span id="p7-meter-limit" class="pv">Rp 0</span></span></div>' +
        '<div class="p7-bar-track"><div class="p7-bar-fill" id="p7-bar-fill" style="width:100%;"></div></div>' +
      '</div>';

    // Reorganize Hero Card into .p7-hero-top + .p7-hero-mid + #p9-cf-foot while keeping legacy IDs in DOM
    var legacyHidden = document.createElement('div');
    legacyHidden.id = 'p7-legacy-hidden';
    legacyHidden.hidden = true;

    var heroGrid4 = heroCard.querySelector('.grid-4');
    var heroRow = heroCard.querySelector('.hero-balance-row');
    var heroTiles = heroGrid4 ? Array.prototype.slice.call(heroGrid4.querySelectorAll('.metric-tile')) : [];
    var endTile = heroTiles[0] || (document.getElementById('metric-end-bal') && document.getElementById('metric-end-bal').closest('.metric-tile'));
    var dailyTile = heroTiles[1] || (document.getElementById('metric-daily-val') && document.getElementById('metric-daily-val').closest('.metric-tile'));
    var avgTile = heroTiles[2];
    var ratioTile = heroTiles[3];
    if (heroRow && endTile && dailyTile) {
      var hLeft = heroRow.children[0];
      var hSeg = heroRow.querySelector('.seg');
      var hSync = hLeft ? hLeft.querySelector('.rk-sync-hint') : null;
      var hAmtWrap = hLeft ? hLeft.querySelector('.rk-skel-wrap') : null;
      var heroTop = document.createElement('div');
      heroTop.className = 'p7-hero-top';
      var heroTitleBox = document.createElement('div');
      heroTitleBox.innerHTML = '<h2 class="p9-hero-title">Total Uang Realtime Semua Kartu</h2><p class="p9-hero-sub">Tahun <span class="lbl-year">' + curYear() + '</span></p>';
      if (hSync) heroTitleBox.appendChild(hSync);
      heroTop.appendChild(heroTitleBox);
      if (hSeg) heroTop.appendChild(hSeg);

      var heroMid = document.createElement('div');
      heroMid.className = 'p7-hero-mid';
      var balCol = document.createElement('div');
      balCol.className = 'p9-bal-col';
      if (hAmtWrap) balCol.appendChild(hAmtWrap);
      heroMid.appendChild(balCol);
      var heroKpis = document.createElement('div');
      heroKpis.className = 'p7-hero-kpis';
      heroKpis.appendChild(endTile);
      heroKpis.appendChild(dailyTile);
      heroMid.appendChild(heroKpis);

      heroCard.insertBefore(heroTop, heroRow);
      heroCard.insertBefore(heroMid, heroRow);
      heroRow.parentNode.removeChild(heroRow);
      if (avgTile) legacyHidden.appendChild(avgTile);
      if (ratioTile) legacyHidden.appendChild(ratioTile);
      if (heroGrid4 && heroGrid4.parentNode) heroGrid4.parentNode.removeChild(heroGrid4);
    }

    var cfWrapEl = document.getElementById('cashflow-chart-wrap');
    if (cfWrapEl) {
      var topLeg = cfWrapEl.querySelector('.chart-legend-bar');
      if (topLeg) topLeg.hidden = true;
      if (!document.getElementById('p9-cf-foot')) {
        var cfFoot = document.createElement('div');
        cfFoot.className = 'p9-cf-foot';
        cfFoot.id = 'p9-cf-foot';
        cfFoot.innerHTML =
          '<span class="p9-leg-item"><span class="p9-leg-line is-solid" aria-hidden="true"></span>Saldo</span>' +
          '<span class="p9-leg-item"><span class="p9-leg-line is-dashed" aria-hidden="true"></span>Ramalan</span>' +
          '<span class="p9-leg-item"><span class="p9-leg-dot is-actual" aria-hidden="true"></span>Aktual</span>' +
          '<span class="p9-leg-item"><span class="p9-leg-dot is-sched" aria-hidden="true"></span>Terjadwal</span>' +
          '<span class="p9-leg-item"><span class="p9-leg-dot is-neg" aria-hidden="true"></span>&lt; Rp 0</span>';
        cfWrapEl.insertAdjacentElement('afterend', cfFoot);
      }
    }

    var bentoTop = document.createElement('div');
    bentoTop.id = 'p7-bento-top';
    bentoTop.appendChild(walletCard);
    bentoTop.appendChild(heroCard);
    bentoTop.appendChild(mioCard);

    var trioRow = document.createElement('div');
    trioRow.className = 'p8-trio-row';
    trioRow.appendChild(whereCard);
    trioRow.appendChild(recentCard);
    trioRow.appendChild(upCard);

    stackRoot.insertBefore(bentoTop, stackRoot.firstChild);
    stackRoot.insertBefore(trioRow, bentoTop.nextSibling);
    legacyHidden.appendChild(monthlyCard);
    stackRoot.appendChild(legacyHidden);

    mountMioCardChrome();
    var allBtn = document.getElementById('p7-all-cards');
    if (allBtn) allBtn.addEventListener('click', function () {
      if (typeof window.tab === 'function') window.tab('kas');
      if (typeof window.setP10KasSubtab === 'function') window.setP10KasSubtab('cards');
    });
    document.getElementById('p7-btn-prev').addEventListener('click', function () {
      var list = activeCards();
      if (list.length > 1) { p7Active = (p7Active - 1 + list.length) % list.length; renderWalletDeck(); }
    });
    document.getElementById('p7-btn-next').addEventListener('click', function () {
      var list = activeCards();
      if (list.length > 1) { p7Active = (p7Active + 1) % list.length; renderWalletDeck(); }
    });
    document.getElementById('p7-btn-flip').addEventListener('click', function () {
      var list = activeCards();
      if (!list.length) return;
      var cur = list[p7Active % list.length];
      p7Flipped[cur.id] = !p7Flipped[cur.id];
      renderWalletDeck();
    });
    renderWalletDeck();
  }

  function renderWalletDeck() {
    var stack = document.getElementById('p7-stack');
    var dots = document.getElementById('p7-dots');
    var lbl = document.getElementById('p7-meter-lbl');
    var val = document.getElementById('p7-meter-spent');
    var lim = document.getElementById('p7-meter-limit');
    var fill = document.getElementById('p7-bar-fill');
    if (!stack) return;
    if (stack.clientWidth > 120) {
      var cwPx = Math.max(200, Math.min(425, Math.round(stack.clientWidth * 0.78)));
      stack.style.setProperty('--cw', cwPx + 'px');
      stack.style.height = Math.round(cwPx / 1.586 + 36) + 'px';
    }
    var list = activeCards();
    if (!list.length) {
      stack.innerHTML =
        '<div class="p7-empty-deck" style="display:grid;place-items:center;height:100%;padding:20px;border:1px dashed var(--border-strong);border-radius:18px;text-align:center;color:var(--text-muted);gap:8px;">' +
          '<div>Belum ada kartu aktif</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="p7-empty-add">+ Tambah Kartu</button>' +
        '</div>';
      var addB = document.getElementById('p7-empty-add');
      if (addB) addB.onclick = function () { if (typeof window.brOpenYrPanel === 'function') window.brOpenYrPanel(); };
      if (dots) dots.innerHTML = '';
      if (lbl) lbl.textContent = 'Total Saldo';
      if (val) val.textContent = fmtRp(typeof S !== 'undefined' ? (S.saldo || 0) : 0);
      if (lim) lim.textContent = fmtRp(typeof S !== 'undefined' ? (S.saldo || 0) : 0);
      if (fill) fill.style.width = '0%';
      return;
    }
    p7Active = ((p7Active % list.length) + list.length) % list.length;
    var cur = list[p7Active];
    var slotHtml = function (c, offset, xPct, sc, op, zIdx, isFlip) {
      var fHtml = typeof window.rkDeskCardFront === 'function' ? window.rkDeskCardFront(c, true) : '';
      var bRes = typeof window.rkDeskCardBack === 'function' ? window.rkDeskCardBack(c, true) : { vars: { attr: '' }, html: '' };
      return '<div class="p7-card-slot' + (offset === 0 ? ' is-center' : '') + (isFlip ? ' is-flipped' : '') + '" data-offset="' + offset + '" style="transform:translate3d(' + xPct + '%, 0, 0) scale(' + sc + ');opacity:' + op + ';z-index:' + zIdx + ';">' +
        '<div class="p7-card-tilt"><div class="p7-card-flip">' + fHtml +
        '<div class="p7-face p7-face-back" ' + bRes.vars.attr + '>' + bRes.html + '</div></div></div></div>';
    };
    var html = '';
    if (list.length >= 2) {
      var prev = list[(p7Active - 1 + list.length) % list.length];
      html += slotHtml(prev, -1, -24, 0.84, 0.68, 2, false);
    }
    if (list.length >= 3) {
      var next = list[(p7Active + 1) % list.length];
      html += slotHtml(next, 1, 24, 0.84, 0.68, 2, false);
    }
    html += slotHtml(cur, 0, 0, 1, 1, 5, !!p7Flipped[cur.id]);
    stack.innerHTML = html;

    if (dots) {
      dots.innerHTML = list.map(function (c, i) {
        return '<button type="button" class="p7-dot' + (i === p7Active ? ' is-active' : '') + '" data-p7-dot="' + i + '" aria-label="Kartu ' + escS(c.alias || c.bank) + '"></button>';
      }).join('');
      dots.querySelectorAll('[data-p7-dot]').forEach(function (d) {
        d.onclick = function () { p7Active = +d.getAttribute('data-p7-dot') || 0; renderWalletDeck(); };
      });
    }
    var curB = cardBal(cur);
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var sumB = list.reduce(function (s, c) { return s + Math.max(0, cardBal(c)); }, 0);
    var totB = (P && typeof kasBal === 'function') ? Math.max(0, kasBal(P).bal) : sumB;
    if (lbl) lbl.textContent = (cur.alias || cur.bank) + ' · saldo kartu';
    if (val) val.textContent = fmtRp(curB);
    if (lim) lim.textContent = fmtRp(totB);
    if (fill) fill.style.width = (totB > 0 ? Math.max(6, Math.min(100, Math.round((curB / totB) * 100))) : 0) + '%';
  }

  /* ---------- TAHAP 4: Verdelo Uang Masuk & Keluar (Paired Capsule-Track Bar) ---------- */
  function p4ShiftISO(iso, daysDelta) {
    var p = String(iso || '2026-12-19').split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + daysDelta));
    return dt.toISOString().slice(0, 10);
  }

  function p4NiceScaleMax(raw) {
    var targetStep = Math.max(50000, ((raw || 0) * 1.08) / 4);
    var exp = Math.pow(10, Math.floor(Math.log10(targetStep)));
    var norm = targetStep / exp;
    var niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 3 ? 3 : norm <= 4 ? 4 : norm <= 5 ? 5 : 10;
    return niceNorm * exp * 4;
  }

  function p4FmtYTick(v) {
    if (!v || Math.abs(v) < 1) return 'Rp 0';
    var abs = Math.abs(v);
    if (abs >= 1000000) {
      var jt = Math.round((abs / 1000000) * 10) / 10;
      return 'Rp ' + (jt % 1 === 0 ? String(jt) : String(jt).replace('.', ',')) + 'jt';
    }
    if (abs >= 1000) return 'Rp ' + Math.round(abs / 1000) + 'rb';
    return 'Rp ' + Math.round(abs);
  }

  function mioCanonicalYearTx(year) {
    var y = +year || curYear();
    var P = typeof kasLinked === 'function' ? kasLinked() : null;
    var rows = (P && typeof kasRows === 'function') ? kasRows(P) : [];
    return rows.filter(function (e) {
      if (!e || !e.d || e.cat === 'Penyesuaian saldo') return false;
      if (typeof isTransferTx === 'function' && isTransferTx(e)) return false;
      if (+String(e.d).slice(0, 4) !== y) return false;
      return (Number(e.amt) || 0) > 0;
    });
  }

  function buildMioBuckets(range) {
    var y = curYear();
    var entries = mioCanonicalYearTx(y);
    var tIso = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var tYear = +tIso.slice(0, 4);
    var tMon = +tIso.slice(5, 7) - 1;
    var anchorIso = (y === tYear) ? tIso : (y + '-12-31');
    var monAbbr = typeof MON !== 'undefined' ? MON : ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    var monFull = typeof FULL_MON !== 'undefined' ? FULL_MON : monAbbr;

    if (range === 'quarter') {
      var pA = anchorIso.split('-').map(Number);
      var dtA = new Date(Date.UTC(pA[0], pA[1] - 1, pA[2]));
      var dow = (dtA.getUTCDay() + 6) % 7;
      var curMonIso = p4ShiftISO(anchorIso, -dow);
      var wks = [];
      for (var w = 12; w >= 0; w--) {
        var ws = p4ShiftISO(curMonIso, -w * 7);
        var we = p4ShiftISO(ws, 6);
        var wp = ws.split('-').map(Number);
        var wep = we.split('-').map(Number);
        var lbl = wp[2] + ' ' + monAbbr[wp[1] - 1];
        var full = wp[2] + ' ' + monAbbr[wp[1] - 1] + ' \u2013 ' + wep[2] + ' ' + monAbbr[wep[1] - 1] + ' ' + y;
        var inc = 0, exp = 0;
        entries.forEach(function (e) {
          if (e.d >= ws && e.d <= we) {
            if (e.t === '+') inc += e.amt || 0;
            else exp += e.amt || 0;
          }
        });
        wks.push({ lbl: lbl, showX: (12 - w) % 2 === 0, full: full, inc: inc, exp: exp, isCurrent: (y === tYear && w === 0) });
      }
      return { sub: 'Minggu ke minggu, kuartal ini', bars: wks };
    }

    var allMonths = [];
    for (var m = 0; m < 12; m++) {
      allMonths.push({ lbl: monAbbr[m], showX: true, full: monFull[m] + ' ' + y, inc: 0, exp: 0, isCurrent: (y === tYear && m === tMon) });
    }
    entries.forEach(function (e) {
      var mIdx = +String(e.d || '').slice(5, 7) - 1;
      if (mIdx >= 0 && mIdx <= 11) {
        if (e.t === '+') allMonths[mIdx].inc += e.amt || 0;
        else allMonths[mIdx].exp += e.amt || 0;
      }
    });
    if (range === '6m') {
      var endMon = (y === tYear) ? Math.max(5, tMon) : 11;
      return { sub: 'Enam bulan terakhir', bars: allMonths.slice(endMon - 5, endMon + 1) };
    }
    return { sub: 'Dua belas bulan terakhir', bars: allMonths };
  }

  function positionMioPill() {
    var seg = document.getElementById('p4-mio-seg');
    var pill = document.getElementById('p4-mio-pill');
    if (!seg || !pill) return;
    var active = seg.querySelector('.p4-mio-sbtn.active');
    if (!active || !active.offsetWidth) return;
    pill.style.width = active.offsetWidth + 'px';
    pill.style.transform = 'translate3d(' + active.offsetLeft + 'px, 0, 0)';
  }

  function mountMioCardChrome() {
    var svg = document.getElementById('svg-bar-compare');
    if (!svg) return null;
    var card = svg.closest('.card');
    if (!card) return null;
    if (!card.classList.contains('p4-mio-card')) {
      card.classList.add('p4-mio-card');
      var hdr = card.querySelector('.card-header');
      if (hdr) {
        // Pertahankan toggle [data-bsperiod] tersembunyi di DOM agar tes jadwal lama tetap dapat memanggilnya
        var legacyBs = hdr.querySelector('.seg');
        var legacyHost = document.getElementById('p7-legacy-hidden');
        if (legacyBs && legacyHost && legacyBs.querySelector('[data-bsperiod]')) {
          legacyHost.appendChild(legacyBs);
        }
        hdr.innerHTML =
          '<div>' +
            '<h2 class="p4-mio-title">Uang Masuk &amp; Keluar</h2>' +
            '<p class="p4-mio-sub" id="p4-mio-sub">Minggu ke minggu, kuartal ini</p>' +
          '</div>' +
          '<div class="p4-mio-seg" id="p4-mio-seg" role="group" aria-label="Rentang Grafik">' +
            '<span class="seg-thumb" id="p4-mio-pill" aria-hidden="true"></span>' +
            '<button type="button" class="p4-mio-sbtn active" data-p4-range="quarter" aria-pressed="true">Kuartal</button>' +
            '<button type="button" class="p4-mio-sbtn" data-p4-range="6m" aria-pressed="false">6 Bulan</button>' +
            '<button type="button" class="p4-mio-sbtn" data-p4-range="year" aria-pressed="false">Tahun</button>' +
          '</div>';
        hdr.querySelectorAll('[data-p4-range]').forEach(function (btn) {
          btn.onclick = function () {
            var nextRange = btn.getAttribute('data-p4-range') || 'quarter';
            if (nextRange === mioRange) return;
            mioRange = nextRange;
            hdr.querySelectorAll('[data-p4-range]').forEach(function (b) {
              var on = b === btn;
              b.classList.toggle('active', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            positionMioPill();
            renderVerdeloMio();
          };
        });
      }
      var wrap = document.getElementById('bar-chart-wrap');
      if (wrap) {
        if (!document.getElementById('p4-mio-sum')) {
          var sumRow = document.createElement('div');
          sumRow.id = 'p4-mio-sum';
          sumRow.className = 'p4-mio-sum';
          sumRow.innerHTML =
            '<span class="p4-sum-item"><span class="p4-sum-sw is-in" aria-hidden="true"></span><span>Masuk</span><span class="p4-sum-val pv" id="p4-val-inc">Rp 0</span></span>' +
            '<span class="p4-sum-item"><span class="p4-sum-sw is-out" aria-hidden="true"></span><span>Keluar</span><span class="p4-sum-val pv" id="p4-val-exp">Rp 0</span></span>' +
            '<span class="p4-sum-item"><span id="p4-lbl-net">Tersimpan</span><span class="p4-sum-val is-net pv" id="p4-val-net">Rp 0</span></span>';
          wrap.parentNode.insertBefore(sumRow, wrap);
        }
        if (!document.getElementById('p4-mio-plot')) {
          var plotEl = document.createElement('div');
          plotEl.id = 'p4-mio-plot';
          plotEl.className = 'p4-mio-plot';
          wrap.appendChild(plotEl);
        }
      }
    }
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(positionMioPill);
    else positionMioPill();
    return card;
  }

  function renderVerdeloMio() {
    if (isMobShell()) return;
    mountMioCardChrome();
    var plot = document.getElementById('p4-mio-plot');
    if (!plot) return;
    var data = buildMioBuckets(mioRange);
    var subEl = document.getElementById('p4-mio-sub');
    if (subEl) subEl.textContent = data.sub;
    var bars = data.bars || [];
    var totInc = bars.reduce(function (s, b) { return s + b.inc; }, 0);
    var totExp = bars.reduce(function (s, b) { return s + b.exp; }, 0);
    var totNet = totInc - totExp;

    var incEl = document.getElementById('p4-val-inc');
    var expEl = document.getElementById('p4-val-exp');
    var netLbl = document.getElementById('p4-lbl-net');
    var netEl = document.getElementById('p4-val-net');
    if (incEl) incEl.textContent = fmtRp(totInc);
    if (expEl) expEl.textContent = fmtRp(totExp);
    if (netLbl) netLbl.textContent = totNet >= -0.5 ? 'Tersimpan' : 'Defisit';
    if (netEl) {
      netEl.textContent = fmtRp(Math.abs(totNet));
      netEl.classList.toggle('is-neg', totNet < -0.5);
    }

    var maxVal = 0;
    bars.forEach(function (b) {
      if (b.inc > maxVal) maxVal = b.inc;
      if (b.exp > maxVal) maxVal = b.exp;
    });
    var scaleMax = p4NiceScaleMax(maxVal);
    var gridHtml = '<div class="p4-mio-grid" aria-hidden="true">' + [4, 3, 2, 1, 0].map(function (lvl) {
      var topPct = (4 - lvl) * 25;
      var val = (scaleMax * lvl) / 4;
      return '<div class="p4-gline' + (lvl === 0 ? ' is-zero' : '') + '" style="top:' + topPct + '%">' +
        '<span class="p4-glbl">' + p4FmtYTick(val) + '</span>' +
        '<span class="p4-grule"></span>' +
      '</div>';
    }).join('') + '</div>';

    var colsHtml = '<div class="p4-mio-cols" id="p4-mio-cols" style="--p4-cols:' + bars.length + '">' +
      bars.map(function (b, idx) {
        var inRatio = b.inc > 0 ? Math.max(0.015, Math.min(1, b.inc / scaleMax)) : 0;
        var outRatio = b.exp > 0 ? Math.max(0.015, Math.min(1, b.exp / scaleMax)) : 0;
        var tipBot = Math.min(164, Math.max(8, Math.round(inRatio * 210 + 8)));
        var lblCls = 'p4-col-lbl' + (b.showX ? '' : ' is-hidden');
        return '<div class="p4-mio-col" data-bidx="' + idx + '" tabindex="0" role="button" aria-label="' + escS(b.full) + ': Masuk ' + fmtRp(b.inc) + ', Keluar ' + fmtRp(b.exp) + '">' +
          '<div class="p4-col-bars">' +
            '<div class="p4-track"><div class="p4-fill is-in" style="--sy:' + inRatio.toFixed(4) + ';--stagger:' + (idx * 18) + 'ms"></div></div>' +
            '<div class="p4-track"><div class="p4-fill is-out" style="--sy:' + outRatio.toFixed(4) + ';--stagger:' + (idx * 18 + 30) + 'ms"></div></div>' +
            '<div class="p4-col-tip" style="--tip-bot:' + tipBot + 'px">' +
              '<b class="p4-ct-in pv">' + fmtRp(b.inc) + '</b>' +
              '<small class="p4-ct-out pv">keluar ' + fmtRp(b.exp) + '</small>' +
            '</div>' +
          '</div>' +
          '<span class="' + lblCls + '">' + escS(b.lbl) + '</span>' +
        '</div>';
      }).join('') +
    '</div>';
    plot.innerHTML = gridHtml + colsHtml;

    var colEls = plot.querySelectorAll('.p4-mio-col');
    colEls.forEach(function (el) {
      el.addEventListener('mouseenter', function () { colEls.forEach(function (c) { c.classList.toggle('is-hi', c === el); }); });
      el.addEventListener('mouseleave', function () { el.classList.remove('is-hi'); });
    });
    positionMioPill();
  }

  /* ---------- TAHAP 5: Obolo Jadwal Tagihan Terdekat ---------- */
  function renderOboloUpcomingBills() {
    if (isMobShell()) return;
    var listEl = document.getElementById('upcoming-bills-list');
    if (!listEl) return;
    var card = listEl.closest('.card');
    if (!card) return;
    card.classList.add('p5-up-card');
    var hdr = card.querySelector('.card-header');
    if (hdr && (!hdr.querySelector('.p5-up-link') || hdr.querySelector('.p5-up-sub'))) {
      hdr.innerHTML =
        '<div><h2 class="p5-up-title">Jadwal Tagihan Terdekat</h2></div>' +
        '<button type="button" class="p5-up-link" id="btn-open-jadwal">' +
          'Semua tagihan' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>' +
        '</button>';
      var openBtn = hdr.querySelector('#btn-open-jadwal');
      if (openBtn) openBtn.onclick = function () { if (typeof window.tab === 'function') window.tab('jadwal'); };
    }

    var y = curYear();
    var c = typeof calc === 'function' ? calc() : { occs: {} };
    var today = typeof todayISO === 'function' ? todayISO() : '2026-12-19';
    var monAbbr = typeof MON !== 'undefined' ? MON : ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    var upcoming = [];
    ((typeof S !== 'undefined' && S.items) || []).forEach(function (it) {
      var list = (c.occs && c.occs[it.id]) || (typeof occ === 'function' ? occ(it, y) : []);
      list.forEach(function (t) {
        var ds = typeof isoD === 'function' ? isoD(t) : String(t).slice(0, 10);
        var k = it.id + '|' + ds;
        if ((S.skip && S.skip[k]) || (S.paid && S.paid[k])) return;
        var pr = typeof priceAt === 'function' ? priceAt(it, t) : (+it.price || 0);
        var diff = typeof daysBetweenISO === 'function' ? daysBetweenISO(ds, today) : 0;
        upcoming.push({ item: it, ds: ds, price: pr, key: k, daysDiff: diff });
      });
    });
    upcoming.sort(function (a, b) { return a.ds < b.ds ? -1 : a.ds > b.ds ? 1 : 0; });

    var due7Sum = upcoming.reduce(function (sum, u) { return u.daysDiff <= 7 ? (sum + u.price) : sum; }, 0);
    if (!upcoming.length) {
      listEl.innerHTML = '<div class="p5-up-empty p8-trio-empty">Semua tagihan tahun ' + escS(String(y)) + ' sudah lunas</div>';
    } else {
      listEl.innerHTML = upcoming.slice(0, 7).map(function (u) {
        var dueSt = typeof rkBillDueStatus === 'function'
          ? rkBillDueStatus(u.ds, today)
          : { isOverdue: u.daysDiff < 0, isToday: u.daysDiff === 0, deskCls: u.daysDiff < 0 ? 'is-overdue' : (u.daysDiff === 0 ? 'is-today' : ''), relLabel: u.daysDiff < 0 ? ('Terlambat ' + Math.abs(u.daysDiff) + ' hr') : (u.daysDiff === 0 ? 'Hari ini' : (u.daysDiff + ' hr lagi')) };
        var dueCls = dueSt.deskCls ? (' ' + dueSt.deskCls) : '';
        var dayNum = String(+u.ds.slice(8, 10));
        var monTxt = (monAbbr[+u.ds.slice(5, 7) - 1] || '').toUpperCase();
        var catLogoHtml = typeof window.rkBrandIconHtml === 'function'
          ? window.rkBrandIconHtml(u.item, 22)
          : (typeof brCatLogo === 'function' ? brCatLogo(u.item.cat || 'Tagihan rutin', 22) : '');
        var cleanNm = typeof window.rkCleanBrandDisplayName === 'function' ? window.rkCleanBrandDisplayName(u.item) : u.item.name;
        return '<div class="p5-up-row">' +
          '<div class="p5-up-cal' + dueCls + '"><span class="p5-up-day">' + dayNum + '</span><span class="p5-up-mon">' + escS(monTxt) + '</span></div>' +
          '<div class="p5-up-info">' +
            '<div class="p5-up-name" title="' + escS(cleanNm) + '">' + escS(cleanNm) + '</div>' +
            '<div class="p5-up-subrow">' + catLogoHtml + '<span class="p5-up-status' + dueCls + '">' + escS(dueSt.relLabel) + '</span></div>' +
          '</div>' +
          '<div class="p5-up-amt pv">' + fmtRp(u.price) + '</div>' +
          '<button type="button" class="p5-up-pay' + ((dueSt.isOverdue || dueSt.isToday) ? ' is-priority' : '') + '" data-br-paid="' + escS(u.key) + '" data-p5-amt="' + u.price + '">Bayar</button>' +
        '</div>';
      }).join('');
    }
    var foot = document.getElementById('p5-up-foot');
    if (!foot) {
      foot = document.createElement('div');
      foot.id = 'p5-up-foot';
      foot.className = 'p5-up-foot';
      foot.innerHTML = '<span class="p5-up-foot-lbl">Jatuh tempo 7 hari ke depan</span><span class="p5-up-foot-val pv" id="p5-up-due7">' + fmtRp(due7Sum) + '</span>';
      card.appendChild(foot);
    }
    var dueEl = document.getElementById('p5-up-due7');
    if (dueEl) dueEl.textContent = fmtRp(due7Sum);
  }

  function refreshBento() {
    if (isMobShell()) return;
    var endLbl = document.getElementById('metric-end-lbl');
    var dayLbl = document.getElementById('metric-daily-lbl');
    if (endLbl) endLbl.textContent = 'Saldo akhir Des (inc tagihan)';
    if (dayLbl) dayLbl.textContent = 'Jatah harian';
    renderWalletDeck();
    renderVerdeloMio();
    renderOboloUpcomingBills();
    renderDesktopNotifsV2();
    syncThemeBtnIcon();
  }
  window.rkDeskRefreshBento = refreshBento;

  function wrapRenderHooks() {
    if (typeof window.renderBarCompareChart === 'function' && !window.renderBarCompareChart._rkMioWrapped) {
      var origBar = window.renderBarCompareChart;
      var wb = function () {
        var res = origBar.apply(this, arguments);
        if (!isMobShell()) renderVerdeloMio();
        return res;
      };
      wb._rkMioWrapped = true;
      window.renderBarCompareChart = wb;
    }
    if (typeof window.renderRincian === 'function' && !window.renderRincian._rkBentoWrapped) {
      var origR = window.renderRincian;
      var wr = function () {
        var res = origR.apply(this, arguments);
        refreshBento();
        return res;
      };
      wr._rkBentoWrapped = true;
      window.renderRincian = wr;
    }
    if (typeof window.renderReminders === 'function' && !window.renderReminders._rkNotifWrapped) {
      var origRem = window.renderReminders;
      var wrRem = function () {
        var res = origRem.apply(this, arguments);
        renderDesktopNotifsV2();
        return res;
      };
      wrRem._rkNotifWrapped = true;
      window.renderReminders = wrRem;
    }
  }

  /* ---------- TAHAP 17A: Tambatkan #notif-popover presisi ke #btn-notif ---------- */
  function p16PositionPopover(popEl, anchorBtn) {
    if (!popEl || !anchorBtn) return;
    var rect = anchorBtn.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    var popW = popEl.offsetWidth || 340;
    var vw = window.innerWidth || 1440;
    var vh = window.innerHeight || 900;
    var left = Math.max(12, Math.min(vw - popW - 12, rect.right - popW));
    var top = Math.min(vh - 80, rect.bottom + 8);
    popEl.style.left = Math.round(left) + 'px';
    popEl.style.right = 'auto';
    popEl.style.top = Math.round(top) + 'px';
  }

  function p16SyncOpenPopovers() {
    if (isMobShell()) return;
    var notifPop = document.getElementById('notif-popover');
    var bellBtn = document.getElementById('btn-notif');
    if (notifPop && bellBtn && notifPop.classList.contains('open')) {
      p16PositionPopover(notifPop, bellBtn);
    }
  }

  function bindNotifPopoverAnchor() {
    if (window._rkDeskNotifAnchorBound) return;
    window._rkDeskNotifAnchorBound = true;
    var bell = document.getElementById('btn-notif');
    var pop = document.getElementById('notif-popover');
    if (bell && pop) {
      bell.addEventListener('click', function () {
        if (isMobShell()) return;
        requestAnimationFrame(function () {
          p16PositionPopover(pop, bell);
        });
      });
    }
    window.addEventListener('resize', p16SyncOpenPopovers);
    var sbBtn = document.getElementById('sb-toggle');
    if (sbBtn) {
      sbBtn.addEventListener('click', function () {
        setTimeout(p16SyncOpenPopovers, 310);
      });
    }
    window.p16PositionPopover = p16PositionPopover;
  }

  function init() {
    if (isMobShell()) return;
    wrapBrCatLogo();
    mountTopbarThemeBtn();
    mountRincianBento();
    bindNotifPopoverAnchor();
    wrapRenderHooks();
    refreshBento();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () {
    if (isMobShell()) return;
    wrapBrCatLogo();
    bindNotifPopoverAnchor();
    wrapRenderHooks();
    refreshBento();
  });
})();
