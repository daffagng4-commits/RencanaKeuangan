/**
 * Antarmuka terpadu Desktop & APK untuk:
 * - 2b-A & 2b-B: Rollover hari tahun baru (popup opsional & banner pindah 1-klik)
 * - 2c: Bawa & sinkron tagihan terjadwal lintas tahun (pill + empty CTA + modal/sheet diff)
 * - 2d: Hook restoreSnap agar tombol sinkron & kartu kembali selaras
 * - 2e: Editor saldo awal kartu bawaan lintas tahun (reusable di #yr-panel, #m-fs-periode, & popup 2b-A)
 */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var closedExistsBanners = {};
  var autoOpenedPopupYears = {};

  function escHtml(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtRp(n) {
    var v = Math.max(0, Math.round(+n || 0));
    if (typeof rp === 'function') return rp(v);
    return 'Rp ' + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function fmtTh(n) {
    var v = Math.max(0, Math.round(+n || 0));
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function parseTh(s) {
    var digits = String(s == null ? '' : s).replace(/\D+/g, '');
    return digits ? Math.max(0, parseInt(digits, 10) || 0) : 0;
  }

  function isMobileShell() {
    if (typeof getShellMode === 'function') return getShellMode() === 'mobile-app';
    return !!(document.body && document.body.getAttribute('data-shell') === 'mobile-app');
  }

  function isDismissedCreate(targetYear) {
    try {
      return localStorage.getItem('rk-rollover-dismissed-' + targetYear) === '1';
    } catch (_) {
      return false;
    }
  }

  function setDismissedCreate(targetYear) {
    try {
      localStorage.setItem('rk-rollover-dismissed-' + targetYear, '1');
    } catch (_) {}
  }

  function sumActiveDraftCards(cards) {
    return (Array.isArray(cards) ? cards : []).reduce(function (acc, c) {
      if (!c || c.active === false) return acc;
      return acc + Math.max(0, Math.round(+c.bal || 0));
    }, 0);
  }

  /**
   * Komponen 2e: Editor saldo awal per kartu saat membawa kartu ke tahun baru.
   * Mengupdate nilai input & total tanpa merusak fokus ketik.
   */
  function rkRenderCarryCardEditor(hostEl, cfg) {
    if (!hostEl || !cfg) return;
    var cards = Array.isArray(cfg.cards) ? cfg.cards : [];
    var prevYear = +cfg.prevYear || 2026;
    var targetYear = +cfg.targetYear || (prevYear + 1);
    var onChange = typeof cfg.onChange === 'function' ? cfg.onChange : function () {};

    if (!cards.length) {
      hostEl.innerHTML = '';
      hostEl.hidden = true;
      return;
    }

    var rowsHtml = cards.map(function (c, idx) {
      var isCash = !!(c.isCash || c.kind === 'cash' || String(c.bankId || '').toLowerCase() === 'tunai');
      var dotBg = isCash ? '#B45309' : (c.solid || '#1D4ED8');
      var subText = isCash
        ? 'Dompet Tunai'
        : ((c.bank || 'Debit') + (c.last4 ? (' · ' + c.last4) : ''));
      var defVal = c.defaultCarryBal != null ? Math.max(0, Math.round(+c.defaultCarryBal || 0)) : Math.max(0, Math.round(+c.bal || 0));
      var curVal = Math.max(0, Math.round(+c.bal || 0));
      return (
        '<div class="rk-ce-row" data-ce-idx="' + idx + '">' +
          '<div class="rk-ce-left">' +
            '<span class="rk-ce-chip" style="background:' + escHtml(dotBg) + '">' + (isCash ? 'TUNAI' : escHtml((c.bank || 'D').slice(0, 3).toUpperCase())) + '</span>' +
            '<div class="rk-ce-meta">' +
              '<div class="rk-ce-name">' + escHtml(c.alias || (isCash ? 'Dompet Tunai' : 'Kartu Debit')) + '</div>' +
              '<div class="rk-ce-sub">' + escHtml(subText) + ' · Saldo ' + prevYear + ': ' + fmtRp(defVal) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="rk-ce-right">' +
            '<div class="rk-ce-input-wrap">' +
              '<span class="rk-ce-rp">Rp</span>' +
              '<input type="text" inputmode="numeric" class="rk-ce-input mono" data-ce-in="' + idx + '" value="' + fmtTh(curVal) + '" aria-label="Saldo awal ' + escHtml(c.alias || 'kartu') + ' tahun ' + targetYear + '">' +
            '</div>' +
            '<button type="button" class="rk-ce-zero-btn" data-ce-zero="' + idx + '">Set Rp 0</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    hostEl.innerHTML =
      '<div class="rk-carry-editor">' +
        '<div class="rk-ce-hd">' +
          '<span class="rk-ce-title">Atur Saldo Awal Kartu ' + targetYear + '</span>' +
          '<div class="rk-ce-batch">' +
            '<button type="button" class="rk-ce-batch-btn" data-ce-act="zero-all">Mulai Semua dari Rp 0</button>' +
            '<button type="button" class="rk-ce-batch-btn" data-ce-act="restore-prev">Kembalikan Saldo ' + prevYear + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="rk-ce-list">' + rowsHtml + '</div>' +
        '<div class="rk-ce-foot">' +
          '<span>Total Saldo Awal ' + targetYear + '</span>' +
          '<strong class="mono pv" data-ce-total>' + fmtRp(sumActiveDraftCards(cards)) + '</strong>' +
        '</div>' +
      '</div>';

    var totEl = hostEl.querySelector('[data-ce-total]');
    function notify() {
      var tot = sumActiveDraftCards(cards);
      if (totEl) totEl.textContent = fmtRp(tot);
      onChange(cards, tot);
    }

    hostEl.querySelectorAll('[data-ce-in]').forEach(function (inp) {
      inp.oninput = function () {
        var idx = +inp.getAttribute('data-ce-in');
        var v = parseTh(inp.value);
        if (cards[idx]) cards[idx].bal = v;
        inp.value = fmtTh(v);
        notify();
      };
    });

    hostEl.querySelectorAll('[data-ce-zero]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = +btn.getAttribute('data-ce-zero');
        if (!cards[idx]) return;
        cards[idx].bal = 0;
        var inp = hostEl.querySelector('[data-ce-in="' + idx + '"]');
        if (inp) inp.value = '0';
        notify();
      };
    });

    var zeroAll = hostEl.querySelector('[data-ce-act="zero-all"]');
    if (zeroAll) {
      zeroAll.onclick = function () {
        cards.forEach(function (c, idx) {
          c.bal = 0;
          var inp = hostEl.querySelector('[data-ce-in="' + idx + '"]');
          if (inp) inp.value = '0';
        });
        notify();
      };
    }

    var restPrev = hostEl.querySelector('[data-ce-act="restore-prev"]');
    if (restPrev) {
      restPrev.onclick = function () {
        cards.forEach(function (c, idx) {
          var v = c.defaultCarryBal != null ? Math.max(0, Math.round(+c.defaultCarryBal || 0)) : 0;
          c.bal = v;
          var inp = hostEl.querySelector('[data-ce-in="' + idx + '"]');
          if (inp) inp.value = fmtTh(v);
        });
        notify();
      };
    }
  }
  window.rkRenderCarryCardEditor = rkRenderCarryCardEditor;

  /**
   * Sinkronkan state v2 setelah perubahan tahun (rollover / switch / undo).
   */
  function syncAfterYearChange(targetYear) {
    if (typeof window.rkSyncV2StoresFromState === 'function') {
      window.rkSyncV2StoresFromState('rollover');
    }
    if (typeof syncUI === 'function') syncUI();
    else if (typeof renderAll === 'function') renderAll();
    syncSyncBillButtonsAndEmptyCta();
    rkSyncRolloverUI();
  }

  /**
   * 2b-A Modal "Selamat Tahun Baru {targetYear}"
   */
  function ensureRolloverModal() {
    var m = document.getElementById('rk-rollover-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'rk-rollover-modal';
    m.className = 'rk-ro-overlay';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'rk-ro-title');
    m.innerHTML =
      '<div class="rk-ro-dialog">' +
        '<div class="rk-ro-hd">' +
          '<div>' +
            '<h2 class="rk-ro-title" id="rk-ro-title">Selamat Tahun Baru</h2>' +
            '<p class="rk-ro-sub" id="rk-ro-sub"></p>' +
          '</div>' +
          '<button type="button" class="rk-ro-close" id="rk-ro-close" aria-label="Tutup">✕</button>' +
        '</div>' +
        '<div class="rk-ro-body" id="rk-ro-body"></div>' +
        '<div class="rk-ro-foot">' +
          '<button type="button" class="rk-btn-secondary" id="rk-ro-later">Nanti saja</button>' +
          '<button type="button" class="rk-btn-primary" id="rk-ro-create">Buat Tahun Baru</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    return m;
  }

  var activeRolloverState = null;

  function closeRolloverModal(dismissYear) {
    var m = document.getElementById('rk-rollover-modal');
    if (m) m.hidden = true;
    if (dismissYear) {
      setDismissedCreate(dismissYear);
      rkSyncRolloverUI();
    }
  }

  function openRolloverCreateModal(info) {
    if (!info || info.kind !== 'create') return;
    var m = ensureRolloverModal();
    activeRolloverState = {
      prevYear: info.prevYear,
      targetYear: info.targetYear,
      carryCards: info.cards.length > 0,
      carryBills: info.recurringCount > 0,
      cardDrafts: info.cards.map(function (c) { return Object.assign({}, c); }),
    };

    var titleEl = m.querySelector('#rk-ro-title');
    var subEl = m.querySelector('#rk-ro-sub');
    var bodyEl = m.querySelector('#rk-ro-body');
    var createBtn = m.querySelector('#rk-ro-create');
    var laterBtn = m.querySelector('#rk-ro-later');
    var closeBtn = m.querySelector('#rk-ro-close');

    if (titleEl) titleEl.textContent = 'Selamat Tahun Baru ' + info.targetYear;
    if (subEl) subEl.textContent = 'Profil ' + info.prevYear + ' tetap utuh. Pilih data yang ingin dibawa ke tahun ' + info.targetYear + ' (semua opsional).';
    if (createBtn) createBtn.textContent = 'Buat Tahun ' + info.targetYear;

    bodyEl.innerHTML =
      '<label class="rk-ro-opt" for="rk-ro-carry-cards">' +
        '<input type="checkbox" id="rk-ro-carry-cards"' + (activeRolloverState.carryCards ? ' checked' : '') + '>' +
        '<span><strong>Bawa daftar kartu dari ' + info.prevYear + '</strong><small>' +
          (info.cards.length ? (info.cards.length + ' kartu · default saldo terkini ' + info.prevYear) : 'Belum ada kartu di ' + info.prevYear) +
        '</small></span>' +
      '</label>' +
      '<div id="rk-ro-carry-editor" class="rk-carry-editor-host"' + (activeRolloverState.carryCards && info.cards.length ? '' : ' hidden') + '></div>' +
      '<label class="rk-ro-opt" for="rk-ro-carry-bills">' +
        '<input type="checkbox" id="rk-ro-carry-bills"' + (activeRolloverState.carryBills ? ' checked' : '') + '>' +
        '<span><strong>Bawa tagihan terjadwal berulang dari ' + info.prevYear + '</strong><small>' +
          (info.recurringCount ? (info.recurringCount + ' tagihan berulang · ritme siklus asli berlanjut otomatis') : 'Tidak ada tagihan berulang aktif di ' + info.prevYear) +
        '</small></span>' +
      '</label>';

    var edHost = bodyEl.querySelector('#rk-ro-carry-editor');
    if (edHost && activeRolloverState.carryCards && info.cards.length) {
      rkRenderCarryCardEditor(edHost, {
        prevYear: info.prevYear,
        targetYear: info.targetYear,
        cards: activeRolloverState.cardDrafts,
        onChange: function (updated) {
          activeRolloverState.cardDrafts = updated;
        },
      });
    }

    var ccChk = bodyEl.querySelector('#rk-ro-carry-cards');
    if (ccChk) {
      ccChk.onchange = function () {
        activeRolloverState.carryCards = !!ccChk.checked;
        if (edHost) {
          edHost.hidden = !(activeRolloverState.carryCards && activeRolloverState.cardDrafts.length);
          if (!edHost.hidden) {
            rkRenderCarryCardEditor(edHost, {
              prevYear: info.prevYear,
              targetYear: info.targetYear,
              cards: activeRolloverState.cardDrafts,
              onChange: function (updated) {
                activeRolloverState.cardDrafts = updated;
              },
            });
          }
        }
      };
    }

    var cbChk = bodyEl.querySelector('#rk-ro-carry-bills');
    if (cbChk) {
      cbChk.onchange = function () {
        activeRolloverState.carryBills = !!cbChk.checked;
      };
    }

    var dismissFn = function () {
      closeRolloverModal(info.targetYear);
    };
    laterBtn.onclick = dismissFn;
    closeBtn.onclick = dismissFn;
    m.onclick = function (e) {
      if (e.target === m) dismissFn();
    };
    createBtn.onclick = function () {
      if (typeof rkCreateRolloverYear !== 'function') return;
      var yObj = rkCreateRolloverYear(ALL, {
        prevYear: activeRolloverState.prevYear,
        targetYear: activeRolloverState.targetYear,
        startMonth: 0,
        carryCards: activeRolloverState.carryCards,
        cardDrafts: activeRolloverState.cardDrafts,
        carryBills: activeRolloverState.carryBills,
      });
      if (typeof window.rkSyncV2StoresFromState === 'function') {
        window.rkSyncV2StoresFromState('rollover');
      }
      if (typeof window.switchYear === 'function') {
        window.switchYear(yObj.year);
      } else {
        S = yObj;
        ALL.year = yObj.year;
      }
      if (typeof save === 'function') save();
      closeRolloverModal(0);
      syncAfterYearChange(yObj.year);
      if (typeof toast === 'function') {
        toast('Profil tahun ' + yObj.year + ' dibuat (' + yObj.cards.length + ' kartu, ' + yObj.items.length + ' tagihan)');
      }
    };

    m.hidden = false;
  }

  function renderRolloverBannerIn(container, id, info) {
    if (!container) return;
    var el = document.getElementById(id);
    if (!info) {
      if (el) el.hidden = true;
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'rk-rollover-banner';
      el.setAttribute('role', 'status');
      container.insertBefore(el, container.firstChild);
    }
    if (info.kind === 'create') {
      el.innerHTML =
        '<span class="rk-ro-ban-txt">Tahun <strong>' + info.targetYear + '</strong> telah tiba</span>' +
        '<div class="rk-ro-ban-acts">' +
          '<button type="button" class="rk-ro-ban-cta" data-ro-act="open">Buat profil ' + info.targetYear + ' →</button>' +
        '</div>';
      el.hidden = false;
      var openBtn = el.querySelector('[data-ro-act="open"]');
      if (openBtn) {
        openBtn.onclick = function () {
          openRolloverCreateModal(info);
        };
      }
    } else if (info.kind === 'exists') {
      if (closedExistsBanners[info.targetYear]) {
        el.hidden = true;
        return;
      }
      el.innerHTML =
        '<span class="rk-ro-ban-txt">Tahun <strong>' + info.targetYear + '</strong> telah tiba · Profil ' + info.targetYear + ' sudah tersedia</span>' +
        '<div class="rk-ro-ban-acts">' +
          '<button type="button" class="rk-ro-ban-cta" data-ro-act="switch">Pindah ke ' + info.targetYear + ' →</button>' +
        '</div>' +
        '<button type="button" class="rk-ro-ban-x" data-ro-act="close" aria-label="Tutup banner">✕</button>';
      el.hidden = false;
      var swBtn = el.querySelector('[data-ro-act="switch"]');
      if (swBtn) {
        swBtn.onclick = function () {
          var prevY = +S.year;
          if (typeof window.switchYear === 'function') window.switchYear(info.targetYear);
          syncAfterYearChange(info.targetYear);
          if (typeof toast === 'function') {
            toast('Pindah ke profil ' + info.targetYear, function () {
              if (typeof window.switchYear === 'function') window.switchYear(prevY);
              syncAfterYearChange(prevY);
            });
          }
        };
      }
      var xBtn = el.querySelector('[data-ro-act="close"]');
      if (xBtn) {
        xBtn.onclick = function () {
          closedExistsBanners[info.targetYear] = true;
          el.hidden = true;
        };
      }
    }
  }

  function rkSyncRolloverUI() {
    if (typeof ALL === 'undefined' || !ALL || !ALL.data || typeof S === 'undefined' || !S) return;
    if (typeof rkRolloverCheck !== 'function' || typeof rkTodayYear !== 'function') return;

    var dHost = document.getElementById('tab-rincian');
    var aHost = document.querySelector('#mobile-app-shell #m-tab-rincian > .stack');

    // Jangan tampilkan popup/banner saat belum login, auth sedang divalidasi, atau onboarding akun baru
    var docCl = document.documentElement.classList;
    var isOnb = typeof window.rkNeedsOnboarding === 'function' && window.rkNeedsOnboarding();
    if (docCl.contains('p2-logged-out') || docCl.contains('rk-auth-pending') || isOnb) {
      renderRolloverBannerIn(dHost, 'rk-rollover-banner', null);
      renderRolloverBannerIn(aHost, 'm-rk-rollover-banner', null);
      return;
    }

    var info = rkRolloverCheck(ALL, S.year, rkTodayYear());
    if (!info) {
      renderRolloverBannerIn(dHost, 'rk-rollover-banner', null);
      renderRolloverBannerIn(aHost, 'm-rk-rollover-banner', null);
      var mOpen = document.getElementById('rk-rollover-modal');
      if (mOpen && !mOpen.hidden) mOpen.hidden = true;
      return;
    }

    if (info.kind === 'create') {
      var dismissed = isDismissedCreate(info.targetYear);
      var modal = document.getElementById('rk-rollover-modal');
      if (!dismissed && !autoOpenedPopupYears[info.targetYear] && (!modal || modal.hidden)) {
        autoOpenedPopupYears[info.targetYear] = true;
        openRolloverCreateModal(info);
      }
      renderRolloverBannerIn(dHost, 'rk-rollover-banner', dismissed ? info : null);
      renderRolloverBannerIn(aHost, 'm-rk-rollover-banner', dismissed ? info : null);
    } else if (info.kind === 'exists') {
      var modalE = document.getElementById('rk-rollover-modal');
      if (modalE && !modalE.hidden) modalE.hidden = true;
      renderRolloverBannerIn(dHost, 'rk-rollover-banner', info);
      renderRolloverBannerIn(aHost, 'm-rk-rollover-banner', info);
    }
  }
  window.rkSyncRolloverUI = rkSyncRolloverUI;
  window.rkOpenRolloverCreateModal = openRolloverCreateModal;

  /**
   * 2c: Modal/Sheet Sinkron Tagihan {prevYear} -> {curYear}
   */
  function ensureSyncBillsModal() {
    var m = document.getElementById('rk-sync-bills-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'rk-sync-bills-modal';
    m.className = 'rk-ro-overlay';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'rk-sb-title');
    m.innerHTML =
      '<div class="rk-ro-dialog">' +
        '<div class="rk-ro-hd">' +
          '<div>' +
            '<h2 class="rk-ro-title" id="rk-sb-title">Sinkron Tagihan</h2>' +
            '<p class="rk-ro-sub" id="rk-sb-sub"></p>' +
          '</div>' +
          '<button type="button" class="rk-ro-close" id="rk-sb-close" aria-label="Tutup">✕</button>' +
        '</div>' +
        '<div class="rk-ro-body" id="rk-sb-body"></div>' +
        '<div class="rk-ro-foot">' +
          '<button type="button" class="rk-btn-secondary" id="rk-sb-cancel">Batal</button>' +
          '<button type="button" class="rk-btn-primary" id="rk-sb-apply">Terapkan Sinkron</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    return m;
  }

  function rkOpenBillSyncModal(prevYear, curYear) {
    if (typeof ALL === 'undefined' || !ALL || !ALL.data) return;
    var py = +prevYear;
    var cy = +curYear;
    if (!ALL.data[py] || !ALL.data[cy]) return;
    var diff = rkDiffBillsAcrossYears(ALL.data[py].items, ALL.data[cy].items, cy);
    var m = ensureSyncBillsModal();
    var titleEl = m.querySelector('#rk-sb-title');
    var subEl = m.querySelector('#rk-sb-sub');
    var bodyEl = m.querySelector('#rk-sb-body');
    var applyBtn = m.querySelector('#rk-sb-apply');
    var cancelBtn = m.querySelector('#rk-sb-cancel');
    var closeBtn = m.querySelector('#rk-sb-close');

    if (titleEl) titleEl.textContent = 'Sinkron Tagihan ' + py + ' → ' + cy;
    if (subEl) subEl.textContent = 'Tagihan berulang ' + py + ' tetap melanjutkan ritme siklus asli. Editan manual di ' + cy + ' aman secara default.';

    if (!diff.added.length && !diff.changed.length) {
      bodyEl.innerHTML =
        '<div class="rk-sb-empty">Semua tagihan berulang dari <b>' + py + '</b> sudah selaras di <b>' + cy + '</b>.</div>';
      applyBtn.hidden = true;
    } else {
      applyBtn.hidden = false;
      var html = '';
      if (diff.added.length) {
        html +=
          '<div class="rk-sb-sec">' +
            '<div class="rk-sb-sec-title">Tagihan Baru di ' + py + ' (' + diff.added.length + ')</div>' +
            diff.added.map(function (entry) {
              var it = entry.src;
              var cyc = typeof every === 'function' ? every(it) : ('Tiap ' + it.n + ' ' + it.unit);
              return (
                '<label class="rk-sb-row">' +
                  '<input type="checkbox" class="rk-sb-add-chk" data-sb-add="' + escHtml(entry.srcId) + '" checked>' +
                  '<span class="rk-sb-meta">' +
                    '<strong>' + escHtml(it.name) + '</strong>' +
                    '<small>' + fmtRp(it.price) + ' · ' + escHtml(cyc) + '</small>' +
                  '</span>' +
                '</label>'
              );
            }).join('') +
          '</div>';
      }
      if (diff.changed.length) {
        html +=
          '<div class="rk-sb-sec">' +
            '<div class="rk-sb-sec-title">Berubah di ' + py + ' (' + diff.changed.length + ')</div>' +
            diff.changed.map(function (entry) {
              var nm = 'rk-sb-chg-' + escHtml(entry.srcId);
              var curCyc = typeof every === 'function' ? every(entry.cur) : ('Tiap ' + entry.cur.n + ' ' + entry.cur.unit);
              var srcCyc = typeof every === 'function' ? every(entry.src) : ('Tiap ' + entry.src.n + ' ' + entry.src.unit);
              return (
                '<div class="rk-sb-diff-card">' +
                  '<div class="rk-sb-diff-hd"><strong>' + escHtml(entry.cur.name) + '</strong><span>' + escHtml(entry.diffs.join(' · ')) + '</span></div>' +
                  '<div class="rk-sb-cmp">' +
                    '<label class="rk-sb-radio">' +
                      '<input type="radio" name="' + nm + '" value="keep_cur" data-sb-chg="' + escHtml(entry.srcId) + '" checked>' +
                      '<span><strong>Biarkan versi ' + cy + '</strong><small>' + fmtRp(entry.cur.price) + ' · ' + escHtml(curCyc) + '</small></span>' +
                    '</label>' +
                    '<label class="rk-sb-radio">' +
                      '<input type="radio" name="' + nm + '" value="use_prev" data-sb-chg="' + escHtml(entry.srcId) + '">' +
                      '<span><strong>Gunakan versi ' + py + '</strong><small>' + fmtRp(entry.src.price) + ' · ' + escHtml(srcCyc) + '</small></span>' +
                    '</label>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';
      }
      bodyEl.innerHTML = html;
    }

    var closeFn = function () { m.hidden = true; };
    cancelBtn.onclick = closeFn;
    closeBtn.onclick = closeFn;
    m.onclick = function (e) { if (e.target === m) closeFn(); };

    applyBtn.onclick = function () {
      var addIds = [];
      bodyEl.querySelectorAll('[data-sb-add]:checked').forEach(function (el) {
        addIds.push(el.getAttribute('data-sb-add'));
      });
      var updateMap = {};
      bodyEl.querySelectorAll('[data-sb-chg]:checked').forEach(function (el) {
        updateMap[el.getAttribute('data-sb-chg')] = el.value;
      });
      var sn = (typeof snap === 'function') ? snap('Sebelum sinkron tagihan lintas tahun') : null;
      var res = rkApplyBillSync(ALL, py, cy, { addIds: addIds, updateMap: updateMap });
      if (typeof save === 'function') save();
      closeFn();
      if (typeof syncUI === 'function') syncUI();
      else if (typeof renderAll === 'function') renderAll();
      syncSyncBillButtonsAndEmptyCta();
      if (typeof toast === 'function') {
        var msg = 'Sinkron selesai: +' + res.addedCount + ' baru, ' + res.updatedCount + ' diperbarui';
        toast(msg, sn ? function () { restoreSnap(sn.t); } : undefined);
      }
    };

    m.hidden = false;
  }
  window.rkOpenBillSyncModal = rkOpenBillSyncModal;

  /**
   * 2c: Tombol pill "↺ Sinkron dari {prevYear}" HANYA di:
   * - Desktop Kelola Item Tagihan (#tab-item card-header pada Daftar Item Aktif)
   * - APK Daftar Tagihan (#m-jad-pane-manage card-hd pada Daftar Tagihan Aktif)
   * Plus Empty State CTA saat S.items.length === 0 & ALL.data[curYear - 1] punya tagihan berulang.
   */
  function ensureSyncPillBtn(headerEl, id) {
    if (!headerEl) return null;
    var existing = document.getElementById(id);
    if (existing) return existing;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = id;
    btn.className = 'rk-sync-pill';
    btn.hidden = true;
    headerEl.appendChild(btn);
    btn.onclick = function () {
      var cy = +S.year;
      rkOpenBillSyncModal(cy - 1, cy);
    };
    return btn;
  }

  function renderEmptyCtaIn(container, cls, prevYear, eligCnt) {
    if (!container) return;
    var old = container.querySelector('.' + cls);
    if (!(eligCnt > 0 && (S.items || []).length === 0)) {
      if (old) old.remove();
      return;
    }
    var btn = old || document.createElement('button');
    btn.type = 'button';
    btn.className = cls + ' rk-empty-import-cta';
    btn.innerHTML = '<span>↺ Bawa ' + eligCnt + ' tagihan terjadwal dari ' + prevYear + '</span>';
    btn.onclick = function () {
      rkOpenBillSyncModal(prevYear, +S.year);
    };
    if (!old) container.appendChild(btn);
  }

  function syncSyncBillButtonsAndEmptyCta() {
    if (typeof ALL === 'undefined' || !ALL || !ALL.data || typeof S === 'undefined' || !S) return;
    if (typeof rkDiffBillsAcrossYears !== 'function') return;
    var cy = +S.year;
    var py = cy - 1;
    var hasPrev = !!ALL.data[py];
    var diff = hasPrev ? rkDiffBillsAcrossYears(ALL.data[py].items, S.items, cy) : { eligible: [], changeCount: 0 };
    var showBtn = hasPrev && diff.eligible.length > 0;

    var dList = document.getElementById('manage-items-list');
    var dCard = dList && dList.closest ? dList.closest('.card') : null;
    var dHd = dCard ? dCard.querySelector('.card-header') : null;
    var dBtn = ensureSyncPillBtn(dHd, 'btn-sync-prev-yr');
    if (dBtn) {
      dBtn.hidden = !showBtn;
      if (showBtn) {
        dBtn.innerHTML = '↺ Sinkron dari ' + py + (diff.changeCount > 0 ? (' <span class="rk-sync-badge">· ' + diff.changeCount + '</span>') : '');
      }
    }

    var aHd = document.querySelector('#mobile-app-shell #m-jad-pane-manage .card-hd');
    var aBtn = ensureSyncPillBtn(aHd, 'm-btn-sync-prev-yr');
    if (aBtn) {
      aBtn.hidden = !showBtn;
      if (showBtn) {
        aBtn.innerHTML = '↺ Sinkron dari ' + py + (diff.changeCount > 0 ? (' <span class="rk-sync-badge">· ' + diff.changeCount + '</span>') : '');
      }
    }

    // Empty State CTA saat tahun aktif 0 item & prevYear punya tagihan berulang
    renderEmptyCtaIn(document.getElementById('manage-items-list'), 'rk-desk-empty-cta', py, showBtn ? diff.eligible.length : 0);
    renderEmptyCtaIn(document.getElementById('m-manage-items'), 'rk-apk-empty-cta', py, showBtn ? diff.eligible.length : 0);
    renderEmptyCtaIn(document.querySelector('#mobile-app-shell .m-jad-empty'), 'rk-apk-jad-empty-cta', py, showBtn ? diff.eligible.length : 0);
  }
  window.rkSyncCrossYearBillButtons = syncSyncBillButtonsAndEmptyCta;

  function wrapFn(name, after) {
    if (typeof window[name] !== 'function') return;
    if (window[name]['__rkRoWrap_' + name]) return;
    var orig = window[name];
    var wrapped = function () {
      var res = orig.apply(this, arguments);
      try { after(arguments); } catch (_) {}
      return res;
    };
    wrapped['__rkRoWrap_' + name] = true;
    window[name] = wrapped;
  }

  wrapFn('renderAll', function () {
    syncSyncBillButtonsAndEmptyCta();
    rkSyncRolloverUI();
  });
  wrapFn('renderList', syncSyncBillButtonsAndEmptyCta);
  wrapFn('renderMobItems', syncSyncBillButtonsAndEmptyCta);
  wrapFn('renderMobJadwal', syncSyncBillButtonsAndEmptyCta);
  wrapFn('switchMobileTab', function () {
    var el = document.querySelector('#mobile-app-shell #m-yr-ctx-pill');
    if (!el || typeof S === 'undefined') return;
    var onR = (typeof MOB_STATE === 'undefined' || !MOB_STATE || !MOB_STATE.tab || MOB_STATE.tab === 'rincian');
    var realY = typeof rkTodayYear === 'function' ? rkTodayYear() : new Date().getFullYear();
    if (onR && +S.year !== realY) {
      el.textContent = 'Profil Tahun ' + S.year;
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  });
  wrapFn('switchYear', function () {
    syncSyncBillButtonsAndEmptyCta();
    rkSyncRolloverUI();
  });
  wrapFn('restoreSnap', function () {
    if (typeof window.rkSyncV2StoresFromState === 'function') {
      window.rkSyncV2StoresFromState('restoreSnap');
    }
    syncSyncBillButtonsAndEmptyCta();
    rkSyncRolloverUI();
  });
  wrapFn('acctUI', function () {
    rkSyncRolloverUI();
  });
  wrapFn('setShellMode', function () {
    syncSyncBillButtonsAndEmptyCta();
    rkSyncRolloverUI();
  });

  // Jalankan sekali saat siap
  syncSyncBillButtonsAndEmptyCta();
  rkSyncRolloverUI();
})();
