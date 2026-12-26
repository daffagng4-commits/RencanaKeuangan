/**
 * APK v2 Shell Module (Fase 4):
 * - Google-only Auth Gate (#p2-auth-apk) & Onboarding akun baru (#m-fs-periode)
 * - Toggle tema 1-klik di header (.mt-actions #m-btn-theme)
 * - Full-Screen Notifikasi (#m-fs-notif) 3-tingkat via rkBillDueStatus() tanpa Lunas instan
 * - Floating Capsule Dock (#m-dock-pill + #m-dock-slider) & Speed-Dial FAB 4-Opsi (#m-rk-fab)
 * - Bottom Sheet Cek e-Money NFC (#m-sheet-nfc-emoney) dengan guard non-native (0 simulasi proto)
 * - Gesture swipe-down terpusat & integrasi Escape / Android Back
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var READ_NOTIFS_KEY = 'rk-apk-read-notifs';
  var apkReadNotifsMem = [];
  var fabOpen = false;
  var suppressSamePointerClose = false;
  var nfcState = { open: false, hardwareSupported: true, enabled: true, status: 'ready', lastResult: null, errorMsg: '' };

  var BACK_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  var SUN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>';
  var MOON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var MORE_DOTS_SVG = '<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>';
  var FAB_PLUS_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var FAB_CLOSE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var FAB_TX_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var FAB_BILL_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="12" y1="14" x2="12" y2="18"/><line x1="10" y1="16" x2="14" y2="16"/></svg>';
  var FAB_CARD_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/></svg>';
  var FAB_NFC_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="14" height="14" rx="2.5"/><path d="M9.5 9.2a3.8 3.8 0 0 1 0 5.6"/><path d="M12.5 7.4a6.8 6.8 0 0 1 0 9.2"/><path d="M18.8 7.5a8.5 8.5 0 0 1 0 9"/></svg>';
  var BELL_MONO_17_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  var BELL_MONO_22_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  var CHEV_R_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  var TRASH_MONO_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
  var NFC_COPY_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="m-nfc-copy-ico" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  var NFC_OFF_SVG = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.8 6.8a7.4 7.4 0 0 1 10.4 0"/><path d="M9.6 9.6a3.4 3.4 0 0 1 4.8 0"/><path d="M2 2l20 20"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/></svg>';
  var NFC_WAVE_SVG = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="2.2"/><path d="M9.5 9.2a3.8 3.8 0 0 1 0 5.6"/><path d="M12.4 7.5a6.6 6.6 0 0 1 0 9"/><path d="M18.6 7.5a8.5 8.5 0 0 1 0 9"/></svg>';
  var GOOGLE_ICON_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"/>' +
    '<path fill="#4285F4" d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.2 3.2l3.4 2.6c2-1.8 2.4-4.6 2.4-8.1z"/>' +
    '<path fill="#FBBC05" d="M6.3 14.3a5.8 5.8 0 0 1 0-4.6L3 7.1a9.5 9.5 0 0 0 0 9.8l3.3-2.6z"/>' +
    '<path fill="#34A853" d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3.4-2.6c-.9.6-2 .9-3 .9-2.3 0-4.3-1.5-5-3.6L3.6 16.4c1.6 3.1 4.8 5.1 8.4 5.1z"/>' +
    '</svg>';

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return !!(document.body && document.body.getAttribute('data-shell') === 'mobile-app');
  }

  function isCloudEnabled() {
    try {
      if (typeof rkCloudActive === 'function') return !!rkCloudActive();
    } catch (_) {}
    return !!(typeof SB_URL !== 'undefined' && SB_URL && typeof SB_KEY !== 'undefined' && SB_KEY && window.supabase);
  }

  function escA(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtRpA(n) {
    if (typeof rp === 'function') return rp(n);
    var v = Math.round(+n || 0);
    return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
  }

  function fmtIndoShortDate(iso) {
    if (!iso || String(iso).length < 10) return iso || '-';
    var mon = (typeof MON !== 'undefined' && Array.isArray(MON)) ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var d = parseInt(String(iso).slice(8, 10), 10);
    var m = parseInt(String(iso).slice(5, 7), 10) - 1;
    return d + ' ' + (mon[m] || '');
  }

  function getMobShellEl() {
    return document.querySelector('#mobile-app-shell .mob-shell');
  }

  function syncMobFsOpenState() {
    var ms = getMobShellEl();
    if (!ms) return;
    var anyOpen = !!ms.querySelector('.m-fs-view.is-open, .m-fs-view.open');
    ms.classList.toggle('m-fs-open', anyOpen);
  }
  window.rkSyncMobFsOpenState = syncMobFsOpenState;

  function setMobFsOpen(open) {
    var ms = getMobShellEl();
    if (!ms) return;
    if (open) ms.classList.add('m-fs-open');
    else syncMobFsOpenState();
  }
  window.rkSetMobFsOpen = setMobFsOpen;

  function closeAllApkFs() {
    var ms = getMobShellEl();
    if (!ms) return;
    ms.querySelectorAll('.m-fs-view.is-open, .m-fs-view.open').forEach(function (el) {
      el.classList.remove('is-open', 'open');
    });
    var nb = document.querySelector('#mobile-app-shell #m-btn-notif');
    if (nb) nb.setAttribute('aria-expanded', 'false');
    syncMobFsOpenState();
  }
  window.rkCloseAllApkFs = closeAllApkFs;

  /* ---------------- 1. Auth Gate APK (#p2-auth-apk) & Onboarding ---------------- */
  function mountApkAuthScreen() {
    if (!isMobShell()) return null;
    var ms = getMobShellEl();
    if (!ms) return null;
    var el = ms.querySelector('#p2-auth-apk');
    if (!el) {
      el = document.createElement('section');
      el.id = 'p2-auth-apk';
      el.setAttribute('aria-label', 'Layar Masuk Aplikasi');
      el.hidden = true;
      el.innerHTML =
        '<div class="p2-apk-hero">' +
          '<div class="p2-orb-stage" aria-hidden="true">' +
            '<div class="p2-orb p2-orb-rp">Rp</div>' +
            '<div class="p2-orb p2-orb-cal"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></div>' +
            '<div class="p2-orb p2-orb-trend"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 17 9 11 13 14 21 6"/><polyline points="16 6 21 6 21 11"/></svg></div>' +
            '<div class="p2-squircle-lg"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#rk-brand-symbol"/></svg></div>' +
          '</div>' +
          '<h1 class="p2-apk-title">Selamat datang kembali</h1>' +
          '<p class="p2-apk-sub">Pantau saldo dan jadwal tagihanmu.</p>' +
        '</div>' +
        '<div class="p2-apk-bottom">' +
          '<button type="button" class="p2-google-btn" id="p2-btn-google-apk">' +
            GOOGLE_ICON_SVG + '<span>Lanjutkan dengan Google</span>' +
          '</button>' +
          '<div id="p2-apk-auth-err" role="alert" style="font-size:0.78rem;color:var(--crimson);text-align:center;min-height:1em;"></div>' +
          '<div class="p2-micro-trust">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' +
            '<span>Aman dengan akun Google</span>' +
          '</div>' +
        '</div>';
      ms.appendChild(el);
      var gBtn = el.querySelector('#p2-btn-google-apk');
      if (gBtn) {
        gBtn.addEventListener('click', function () {
          var errEl = el.querySelector('#p2-apk-auth-err');
          if (errEl) errEl.textContent = '';
          if (typeof window.authGoogle !== 'function') {
            if (errEl) errEl.textContent = 'Autentikasi Google belum tersedia di sesi ini.';
            return;
          }
          gBtn.setAttribute('aria-busy', 'true');
          gBtn.disabled = true;
          gBtn.innerHTML = '<span class="p2-spinner" aria-hidden="true"></span><span>Menghubungkan ke Google...</span>';
          function restoreBtn() {
            gBtn.removeAttribute('aria-busy');
            gBtn.disabled = false;
            gBtn.innerHTML = GOOGLE_ICON_SVG + '<span>Lanjutkan dengan Google</span>';
          }
          try {
            Promise.resolve(window.authGoogle()).then(function (res) {
              if (typeof document === 'undefined' || !document.getElementById) return;
              restoreBtn();
              if (res && res.error && errEl) errEl.textContent = res.error.message || String(res.error);
              syncApkAuthGate();
            }).catch(function (err) {
              if (typeof document === 'undefined' || !document.getElementById) return;
              restoreBtn();
              if (errEl) errEl.textContent = (err && err.message) || 'Gagal masuk dengan Google.';
            });
          } catch (err) {
            restoreBtn();
            if (errEl) errEl.textContent = (err && err.message) || 'Gagal masuk dengan Google.';
          }
        });
      }
    }
    return el;
  }

  function onbKey(u) {
    return u && u.id ? 'rk-onb-done:' + String(u.id) : '';
  }

  function isOnbDone(u) {
    var k = onbKey(u);
    if (!k) return true;
    try { return localStorage.getItem(k) === '1'; } catch (_) { return false; }
  }

  function markApkOnbDone(u) {
    var usr = u || (typeof sbUser !== 'undefined' ? sbUser : null);
    var k = onbKey(usr);
    if (!k) return;
    try { localStorage.setItem(k, '1'); } catch (_) {}
    window._rkApkOnbActive = false;
  }
  window.rkApkMarkOnbDone = markApkOnbDone;

  function apkNeedsOnboarding() {
    var st = typeof S !== 'undefined' ? S : null;
    if (!st) return false;
    var hasCards = Array.isArray(st.cards) && st.cards.length > 0;
    var hasSaldo = Number(st.saldo) > 0;
    var hasItems = Array.isArray(st.items) && st.items.length > 0;
    return !hasCards && !hasSaldo && !hasItems;
  }
  window.rkApkNeedsOnboarding = apkNeedsOnboarding;

  function maybeTriggerApkOnboarding(u) {
    if (!isMobShell() || !u || !u.id || isOnbDone(u)) return;
    if (!apkNeedsOnboarding()) {
      markApkOnbDone(u);
      return;
    }
    window._rkApkOnbActive = true;
    setTimeout(function () {
      if (typeof document === 'undefined' || !document.getElementById) return;
      if (!isMobShell() || !window._rkApkOnbActive) return;
      var curU = typeof sbUser !== 'undefined' ? sbUser : null;
      if (!curU || curU.id !== u.id || isOnbDone(curU)) return;
      markApkOnbDone(curU);
      if (typeof window.openMobPeriodeSheet === 'function') {
        window.openMobPeriodeSheet({ onboarding: true });
      }
    }, 60);
  }

  function syncApkAuthGate() {
    if (!isMobShell()) return false;
    var gate = mountApkAuthScreen();
    if (!gate) return false;
    var u = typeof sbUser !== 'undefined' ? sbUser : null;
    var needGate = isCloudEnabled() && !u;
    document.documentElement.classList.toggle('p2-logged-out', needGate);
    gate.hidden = !needGate;
    return needGate;
  }
  window.syncApkAuthGate = syncApkAuthGate;

  /* ---------------- 2. Header Theme Toggle 1-Klik (#m-btn-theme) ---------------- */
  function normApkTheme(val) {
    return (val === 'dark' || val === 'bwd') ? 'dark' : 'light';
  }

  function syncApkThemeBtn() {
    if (typeof document === 'undefined' || !document || !document.querySelector) return;
    var btn = document.querySelector('#mobile-app-shell #m-btn-theme');
    if (!btn) return;
    var raw = document.documentElement.getAttribute('data-theme') || (typeof themeCur === 'function' ? themeCur() : 'light');
    var isDark = normApkTheme(raw) === 'dark';
    var lbl = isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
    btn.classList.toggle('is-dark', isDark);
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', lbl);
    btn.title = lbl;
  }

  function ensureApkThemeBtn() {
    if (!isMobShell()) return;
    var shell = document.getElementById('mobile-app-shell');
    if (!shell) return;
    var actions = shell.querySelector('.mob-topbar .mt-actions');
    if (!actions) return;
    if (!shell.querySelector('#m-btn-theme')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'm-btn-theme';
      btn.className = 'ico-btn';
      btn.innerHTML =
        '<span class="m-thm-ico m-thm-sun" aria-hidden="true">' + SUN_SVG + '</span>' +
        '<span class="m-thm-ico m-thm-moon" aria-hidden="true">' + MOON_SVG + '</span>';
      var notifBtn = shell.querySelector('#m-btn-notif');
      if (notifBtn && notifBtn.parentNode === actions) actions.insertBefore(btn, notifBtn);
      else actions.appendChild(btn);
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var cur = normApkTheme(document.documentElement.getAttribute('data-theme'));
        var next = cur === 'dark' ? 'light' : 'dark';
        if (typeof setTheme === 'function') setTheme(next);
        else document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('rk-theme', next); } catch (_) {}
        syncApkThemeBtn();
      });
    }
    syncApkThemeBtn();
  }

  /* ---------------- 3. Full-Screen Notifikasi (#m-fs-notif) ---------------- */
  function getApkReadNotifs() {
    try {
      var raw = localStorage.getItem(READ_NOTIFS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) { apkReadNotifsMem = parsed; return apkReadNotifsMem; }
      }
    } catch (_) {}
    return apkReadNotifsMem;
  }

  function isApkNotifRead(key) {
    return !!key && getApkReadNotifs().indexOf(key) >= 0;
  }

  function markApkNotifRead(key) {
    if (!key) return;
    var arr = getApkReadNotifs().slice();
    if (arr.indexOf(key) >= 0) return;
    arr.push(key);
    apkReadNotifsMem = arr;
    try { localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(arr)); } catch (_) {}
  }

  function fsnCountText(due) {
    if (!due || !due.length) return '0 pengingat';
    var unread = due.filter(function (x) { return !isApkNotifRead(x.key); }).length;
    return unread > 0 ? (unread + ' belum dibaca') : (due.length + ' pengingat');
  }

  function fsnGoToNotifSettings(requestOs) {
    closeAllApkFs();
    if (typeof dismissMobOsNotif === 'function') dismissMobOsNotif(0);
    if (requestOs) {
      if (typeof rkSetNotifReset === 'function') rkSetNotifReset(false);
      if (typeof MOB_STATE !== 'undefined') MOB_STATE.notifEnabled = true;
    }
    if (typeof switchMobileTab === 'function') switchMobileTab('settings');
    setTimeout(function () {
      var c = document.getElementById('m-card-settings-notif');
      if (c && c.scrollIntoView) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    if (requestOs) {
      try { if (typeof requestNotifPermission === 'function') requestNotifPermission(); } catch (_) {}
    }
  }

  function renderApkNotifFs() {
    if (!isMobShell()) return;
    var ms = getMobShellEl();
    if (!ms) return;
    var host = ms.querySelector('#m-fs-notif');
    if (!host) {
      host = document.createElement('section');
      host.id = 'm-fs-notif';
      host.className = 'm-fs-view';
      host.setAttribute('aria-label', 'Notifikasi');
      ms.appendChild(host);
    }

    var due = (typeof getMobVisibleDueList === 'function') ? getMobVisibleDueList() : [];
    var dueByKey = Object.create(null);
    due.forEach(function (x) { dueByKey[x.key] = x; });
    var osActive = (typeof isMobNotifOsActive === 'function') ? isMobNotifOsActive() : false;
    var tdIso = typeof todayISO === 'function' ? todayISO() : '';

    var rowsHtml = !due.length
      ? '<div class="m-fsn-empty"><div class="m-fsn-empty-ico">' + BELL_MONO_22_SVG + '</div>' +
        '<div class="m-fsn-empty-ttl">Tidak ada pengingat jatuh tempo</div>' +
        '<div class="m-fsn-empty-sub">Semua tagihan terdekatmu sudah lunas atau belum memasuki masa pengingat.</div></div>'
      : due.map(function (x) {
          var iso = typeof isoD === 'function' ? isoD(x.t) : '';
          var isRead = isApkNotifRead(x.key);
          var dueSt = typeof rkBillDueStatus === 'function'
            ? rkBillDueStatus(iso || x.diff, tdIso)
            : { diff: +x.diff || 0, isOverdue: (+x.diff || 0) < 0, isToday: (+x.diff || 0) === 0 };
          var dDiff = dueSt.diff;
          var amtHtml = '<span class="pv">' + escA(fmtRpA(x.price)) + '</span>';
          var descHtml = dDiff < 0
            ? ('Tagihan ' + amtHtml + ' melewati jatuh tempo ' + Math.abs(dDiff) + ' hari. Ketuk untuk meninjau atau melunasi.')
            : (dDiff === 0
              ? ('Tagihan ' + amtHtml + ' jatuh tempo hari ini. Ketuk untuk meninjau atau melunasi.')
              : (dDiff === 1
                ? ('Tagihan ' + amtHtml + ' akan jatuh tempo besok.')
                : ('Tagihan ' + amtHtml + ' akan jatuh tempo dalam ' + dDiff + ' hari.')));
          var dotCls = 'm-fsn-dot' + (dueSt.isOverdue ? ' is-late' : (dueSt.isToday ? ' is-today' : '')) + (isRead ? ' is-read' : '');
          var nm = (x.it && typeof window.rkCleanBrandDisplayName === 'function')
            ? window.rkCleanBrandDisplayName(x.it)
            : ((x.it && x.it.name) || 'Tagihan');
          return '<div class="m-fsn-item-wrap" data-fsn-key="' + escA(x.key) + '">' +
            '<div class="m-fsn-del-bg" aria-hidden="true">' +
              '<span class="m-fsn-del-side">' + TRASH_MONO_SVG + '<span>Hapus</span></span>' +
              '<span class="m-fsn-del-side"><span>Hapus</span>' + TRASH_MONO_SVG + '</span>' +
            '</div>' +
            '<div class="m-fsn-row" role="button" tabindex="0">' +
              '<div class="m-fsn-dot-col"><span class="' + dotCls + '" aria-hidden="true"></span></div>' +
              '<div class="m-fsn-main">' +
                '<div class="m-fsn-top">' +
                  '<div class="m-fsn-name">' + escA(nm) + '</div>' +
                  '<div class="m-fsn-date">' + escA(fmtIndoShortDate(iso)) + '</div>' +
                '</div>' +
                '<div class="m-fsn-desc">' + descHtml + '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('');

    host.innerHTML =
      '<div class="m-fsn-shell">' +
        '<div class="m-fsn-hd">' +
          '<button type="button" class="m-fsn-back" id="m-fsn-back" aria-label="Kembali">' + BACK_SVG + '</button>' +
          '<h1 class="m-fsn-title">Notifikasi</h1>' +
          '<div class="m-fsn-spacer" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="m-fsn-body">' +
          (!osActive
            ? '<button type="button" class="m-fsn-os-bar" id="m-fsn-enable-os">' +
                '<span class="m-fsn-os-ico" aria-hidden="true">' + BELL_MONO_17_SVG + '</span>' +
                '<span class="m-fsn-os-txt">Pencet, untuk aktifkan notifikasi</span>' +
                '<span class="m-fsn-os-chev" aria-hidden="true">' + CHEV_R_SVG + '</span>' +
              '</button>'
            : '') +
          '<div class="m-fsn-subhead">' +
            '<span class="m-fsn-count" id="m-fsn-count">' + escA(fsnCountText(due)) + '</span>' +
            '<button type="button" class="m-fsn-set-btn" id="m-fsn-settings-btn">Atur Notif</button>' +
          '</div>' +
          '<div class="m-fsn-card">' + rowsHtml + '</div>' +
          (due.length ? '<div class="m-fsn-hint">Geser notifikasi ke samping untuk menghapus</div>' : '') +
        '</div>' +
      '</div>';

    var backBtn = host.querySelector('#m-fsn-back');
    if (backBtn) backBtn.onclick = closeAllApkFs;
    var osBtn = host.querySelector('#m-fsn-enable-os');
    if (osBtn) osBtn.onclick = function () { fsnGoToNotifSettings(true); };
    var setBtn = host.querySelector('#m-fsn-settings-btn');
    if (setBtn) setBtn.onclick = function () { fsnGoToNotifSettings(false); };

    host.querySelectorAll('.m-fsn-item-wrap').forEach(function (wrap) {
      var key = wrap.getAttribute('data-fsn-key');
      var item = dueByKey[key];
      var row = wrap.querySelector('.m-fsn-row');
      if (!row || !item) return;

      var suppressClickUntil = 0;
      function openRow() {
        markApkNotifRead(key);
        var dot = row.querySelector('.m-fsn-dot');
        if (dot) dot.classList.add('is-read');
        var cntEl = host.querySelector('#m-fsn-count');
        if (cntEl) cntEl.textContent = fsnCountText(due);
        var iso = typeof isoD === 'function' ? isoD(item.t) : '';
        if (typeof window.openApkBillDetail === 'function') {
          window.openApkBillDetail({
            id: item.it.id,
            iso: iso,
            name: item.it.name,
            cat: item.it.cat,
            price: item.price,
            fromNotif: true
          });
        }
      }

      row.addEventListener('pointerdown', function (e) {
        if (e.button && e.button !== 0) return;
        var sx = e.clientX, sy = e.clientY, dx = 0, locked = null;
        function detach() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onCancel);
        }
        function onMove(ev) {
          var cdx = ev.clientX - sx, cdy = ev.clientY - sy;
          if (!locked) {
            if (Math.abs(cdx) < 8 && Math.abs(cdy) < 8) return;
            if (Math.abs(cdy) >= Math.abs(cdx)) { detach(); return; }
            locked = 'h';
            row.style.transition = 'none';
          }
          dx = cdx;
          row.style.transform = 'translate3d(' + dx + 'px, 0, 0)';
        }
        function finish(cancelled) {
          detach();
          if (locked !== 'h') return;
          if (Math.abs(dx) > 6) suppressClickUntil = Date.now() + 260;
          if (!cancelled && Math.abs(dx) >= 84) {
            if (typeof mobDismissNotifKey === 'function') mobDismissNotifKey(key);
            renderApkNotifFs();
          } else {
            row.style.transition = 'transform 200ms ease';
            row.style.transform = 'translate3d(0, 0, 0)';
          }
        }
        function onUp() { finish(false); }
        function onCancel() { finish(true); }
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
      });

      row.addEventListener('click', function () {
        if (Date.now() < suppressClickUntil) return;
        openRow();
      });
      row.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openRow(); }
      });
    });
  }
  window.renderApkNotifFs = renderApkNotifFs;

  function openApkNotifFs() {
    renderApkNotifFs();
    var ms = getMobShellEl();
    var host = ms ? ms.querySelector('#m-fs-notif') : null;
    if (!host) return;
    host.classList.add('is-open');
    setMobFsOpen(true);
    var nb = document.querySelector('#mobile-app-shell #m-btn-notif');
    if (nb) nb.setAttribute('aria-expanded', 'true');
    var body = host.querySelector('.m-fsn-body');
    if (body) body.scrollTop = 0;
  }
  window.openApkNotifFs = openApkNotifFs;

  /* ---------------- 4. Floating Capsule Dock + Speed-Dial FAB 4-Opsi ---------------- */
  var TAB_META = [
    { sel: '[data-mtab="rincian"]', label: 'Home' },
    { sel: '[data-mtab="kas"]', label: 'Kartu' },
    { sel: '[data-mtab="jadwal"]', label: 'Tagihan' },
    { sel: '#m-btn-more', label: 'Lainnya', isMore: true }
  ];

  function getCurrentPanelKey() {
    var act = document.querySelector('#mobile-app-shell .tab-panel.active');
    return act && act.id ? act.id.replace(/^m-tab-/, '') : 'rincian';
  }

  function syncApkDockSlider(instant) {
    var pill = document.querySelector('#mobile-app-shell #m-dock-pill');
    var slider = document.querySelector('#mobile-app-shell #m-dock-slider');
    if (!pill || !slider) return;
    var act = pill.querySelector('.bn-btn.active') || pill.querySelector('.bn-btn');
    if (!act) return;
    function place() {
      slider.classList.toggle('is-instant', !!instant);
      var w = act.offsetWidth;
      var x = act.offsetLeft;
      if (w > 0) {
        slider.style.width = w + 'px';
        slider.style.transform = 'translateX(' + x + 'px)';
      }
      if (instant && typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () { slider.classList.remove('is-instant'); });
      }
    }
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
    else place();
  }

  function restoreDockActiveFromPanel() {
    var pill = document.querySelector('#mobile-app-shell #m-dock-pill');
    if (!pill) return;
    var key = getCurrentPanelKey();
    var moreOn = ['sim', 'trip', 'settings'].indexOf(key) >= 0;
    pill.querySelectorAll('.bn-btn').forEach(function (b) {
      var isMore = b.id === 'm-btn-more';
      var on = isMore ? moreOn : (b.getAttribute('data-mtab') === key);
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    syncApkDockSlider(false);
  }

  function setFabOpen(open, shouldBlur) {
    fabOpen = !!open;
    var ms = getMobShellEl();
    var wrap = document.querySelector('#mobile-app-shell #m-rk-fab');
    var trig = document.querySelector('#mobile-app-shell #m-yr-btn-center');
    if (ms) ms.classList.toggle('m-fab-open', fabOpen);
    if (wrap) wrap.classList.toggle('is-open', fabOpen);
    if (trig) trig.setAttribute('aria-expanded', fabOpen ? 'true' : 'false');
    if (!fabOpen && shouldBlur && wrap && document.activeElement && wrap.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (_) {}
    }
  }

  function openFab() { setFabOpen(true, false); }
  function closeFab() { suppressSamePointerClose = false; setFabOpen(false, true); }

  window.rkApkFab = {
    open: openFab,
    close: closeFab,
    isOpen: function () {
      var wrap = document.querySelector('#mobile-app-shell #m-rk-fab');
      return fabOpen || !!(wrap && wrap.classList.contains('is-open'));
    }
  };

  function buildCapsuleDock() {
    if (!isMobShell()) return;
    var nav = document.querySelector('#mobile-app-shell .mob-bottom-nav');
    if (!nav) return;
    if (nav.dataset.rkDockBuilt === '1') {
      syncApkDockSlider(true);
      return;
    }
    var oldFab = nav.querySelector('#m-yr-btn-center');
    var btns = TAB_META.map(function (m) {
      return { meta: m, el: nav.querySelector(m.sel) };
    }).filter(function (x) { return !!x.el; });
    if (btns.length < 4) return;
    nav.dataset.rkDockBuilt = '1';

    var ms = getMobShellEl();
    if (ms && !ms.querySelector('#m-fab-scrim')) {
      var scrim = document.createElement('div');
      scrim.id = 'm-fab-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      scrim.addEventListener('click', function (ev) { ev.stopPropagation(); closeFab(); });
      ms.appendChild(scrim);
    }

    var pill = document.createElement('div');
    pill.className = 'm-dock-pill';
    pill.id = 'm-dock-pill';
    var slider = document.createElement('span');
    slider.className = 'm-dock-slider is-instant';
    slider.id = 'm-dock-slider';
    slider.setAttribute('aria-hidden', 'true');
    pill.appendChild(slider);

    btns.forEach(function (item) {
      var b = item.el;
      if (item.meta.isMore) {
        var oldSvg = b.querySelector('svg');
        if (oldSvg) oldSvg.outerHTML = MORE_DOTS_SVG;
        b.setAttribute('aria-label', 'Lainnya');
      } else {
        b.setAttribute('aria-label', item.meta.label);
      }
      var existingLbl = b.querySelector('.m-dock-lbl');
      if (!existingLbl) {
        var sp = document.createElement('span');
        sp.className = 'm-dock-lbl';
        sp.textContent = item.meta.label;
        b.appendChild(sp);
      } else {
        existingLbl.textContent = item.meta.label;
      }
      pill.appendChild(b);
    });
    nav.appendChild(pill);

    if (oldFab) {
      var fabWrap = document.createElement('div');
      fabWrap.id = 'm-rk-fab';
      fabWrap.className = 'fab';

      var mainTrig = document.createElement('div');
      mainTrig.id = 'm-yr-btn-center';
      mainTrig.className = 'fab-main';
      mainTrig.setAttribute('tabindex', '0');
      mainTrig.setAttribute('role', 'button');
      mainTrig.setAttribute('aria-label', 'Aksi cepat');
      mainTrig.setAttribute('aria-expanded', 'false');
      mainTrig.setAttribute('aria-haspopup', 'menu');
      mainTrig.innerHTML = FAB_PLUS_SVG;

      var closeBtn = document.createElement('div');
      closeBtn.id = 'm-fab-close';
      closeBtn.className = 'fab-close';
      closeBtn.setAttribute('role', 'button');
      closeBtn.setAttribute('aria-label', 'Tutup aksi cepat');
      closeBtn.innerHTML = '<span class="fab-close-circle" aria-hidden="true">' + FAB_CLOSE_SVG + '</span>';

      var menuEl = document.createElement('div');
      menuEl.className = 'fab-menu';
      menuEl.setAttribute('role', 'menu');
      menuEl.innerHTML =
        '<button type="button" role="menuitem" class="fab-opt" id="m-fab-opt-nfc">' +
          '<span class="fab-lbl">Cek e-Money</span>' +
          '<span class="fab-opt-ico is-nfc" aria-hidden="true">' + FAB_NFC_SVG + '</span>' +
        '</button>' +
        '<button type="button" role="menuitem" class="fab-opt" id="m-fab-opt-card">' +
          '<span class="fab-lbl">Tambah Kartu</span>' +
          '<span class="fab-opt-ico is-card" aria-hidden="true">' + FAB_CARD_SVG + '</span>' +
        '</button>' +
        '<button type="button" role="menuitem" class="fab-opt" id="m-fab-opt-bill">' +
          '<span class="fab-lbl">Tambah Tagihan</span>' +
          '<span class="fab-opt-ico is-bill" aria-hidden="true">' + FAB_BILL_SVG + '</span>' +
        '</button>' +
        '<button type="button" role="menuitem" class="fab-opt" id="m-fab-opt-tx">' +
          '<span class="fab-lbl">Tambah Transaksi</span>' +
          '<span class="fab-opt-ico is-tx" aria-hidden="true">' + FAB_TX_SVG + '</span>' +
        '</button>';

      fabWrap.appendChild(menuEl);
      fabWrap.appendChild(mainTrig);
      fabWrap.appendChild(closeBtn);
      var oldSlot = oldFab.closest('.bn-center-slot');
      if (oldSlot && oldSlot.parentNode) oldSlot.remove();
      else if (oldFab.parentNode) oldFab.remove();
      nav.appendChild(fabWrap);

      fabWrap.addEventListener('click', function (ev) { ev.stopPropagation(); });
      mainTrig.addEventListener('pointerdown', function (ev) {
        if (!fabOpen) {
          suppressSamePointerClose = true;
          openFab();
          setTimeout(function () { suppressSamePointerClose = false; }, 120);
          ev.preventDefault();
        }
      });
      mainTrig.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (suppressSamePointerClose) { suppressSamePointerClose = false; return; }
        if (fabOpen) closeFab();
        else openFab();
      });
      mainTrig.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); openFab(); }
      });
      closeBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (suppressSamePointerClose) { suppressSamePointerClose = false; if (!fabOpen) openFab(); return; }
        closeFab();
      });

      menuEl.querySelector('#m-fab-opt-nfc').addEventListener('click', function (ev) {
        ev.stopPropagation();
        closeFab();
        if (window.rkApkNfc && typeof window.rkApkNfc.openSheet === 'function') window.rkApkNfc.openSheet();
      });
      menuEl.querySelector('#m-fab-opt-card').addEventListener('click', function (ev) {
        ev.stopPropagation();
        closeFab();
        if (typeof window.openMobPeriodeSheet === 'function') window.openMobPeriodeSheet();
      });
      menuEl.querySelector('#m-fab-opt-bill').addEventListener('click', function (ev) {
        ev.stopPropagation();
        closeFab();
        if (typeof window.rkOpenApkBillForm === 'function') {
          window.rkOpenApkBillForm();
        } else if (typeof switchMobileTab === 'function') {
          if (typeof MOB_STATE !== 'undefined') MOB_STATE.jadwalSub = 'add';
          switchMobileTab('jadwal');
        }
      });
      menuEl.querySelector('#m-fab-opt-tx').addEventListener('click', function (ev) {
        ev.stopPropagation();
        closeFab();
        if (typeof window.rkOpenApkKasForm === 'function') {
          window.rkOpenApkKasForm();
        } else if (typeof switchMobileTab === 'function') {
          if (typeof MOB_STATE !== 'undefined') MOB_STATE.kasSub = 'form';
          switchMobileTab('kas');
        }
      });
    }

    var moreBtn = pill.querySelector('#m-btn-more');
    if (moreBtn && !moreBtn.__rkMoreBound) {
      moreBtn.__rkMoreBound = true;
      moreBtn.addEventListener('click', function () {
        pill.querySelectorAll('.bn-btn').forEach(function (b) { b.classList.toggle('active', b === moreBtn); });
        syncApkDockSlider(false);
      });
    }

    if (typeof ResizeObserver === 'function' && !pill.__rkResizeObs) {
      pill.__rkResizeObs = new ResizeObserver(function () { syncApkDockSlider(true); });
      pill.__rkResizeObs.observe(pill);
    }
    syncApkDockSlider(true);
  }

  /* ---------------- 5. Bottom Sheet Cek e-Money NFC (Guard Non-Native, 0 Simulasi Proto) ---------------- */
  function getNativeNfcPlugin() {
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NfcEmoney) || null;
  }

  function renderNfcBrandSvg(id) {
    var k = String(id || '').toLowerCase();
    if (k === 'flazz') {
      return '<svg viewBox="0 0 112 36" role="img" aria-label="Flazz BCA"><text x="56" y="25" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="900" font-style="italic" fill="#0060AF">Flazz</text></svg>';
    }
    if (k === 'tapcash') {
      return '<svg viewBox="0 0 116 36" role="img" aria-label="TapCash BNI"><text x="10" y="24" font-family="Inter, Arial, sans-serif" font-size="18.5" font-weight="900" fill="#005E6A">Tap</text><text x="44" y="24" font-family="Inter, Arial, sans-serif" font-size="18.5" font-weight="900" fill="#F15A23">Cash</text></svg>';
    }
    if (k === 'brizzi') {
      return '<svg viewBox="0 0 112 36" role="img" aria-label="BRIZZI BRI"><text x="14" y="25" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="900" font-style="italic" fill="#00529C">BRI</text><text x="54" y="25" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="900" font-style="italic" fill="#F36F21">ZZI</text></svg>';
    }
    return '<svg viewBox="0 0 122 36" role="img" aria-label="e-money Mandiri"><text x="11" y="26" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800" fill="#0B3B6F">e-m</text><circle cx="57.5" cy="19.5" r="7.4" fill="#F37021"/><rect x="54.8" y="16.8" width="5.4" height="5.4" rx="1.2" fill="#FFFFFF"/><text x="67" y="26" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800" fill="#0B3B6F">ney</text></svg>';
  }

  function ensureNfcSheet() {
    var ms = getMobShellEl();
    if (!ms) return null;
    var bd = ms.querySelector('#m-sheet-nfc-emoney');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'm-sheet-nfc-emoney';
      bd.className = 'modal-backdrop';
      bd.setAttribute('role', 'dialog');
      bd.setAttribute('aria-modal', 'true');
      bd.setAttribute('aria-label', 'Cek e-Money (NFC)');
      bd.innerHTML = '<div class="modal-sheet m-nfc-sheet" id="m-nfc-sheet-box"></div>';
      ms.appendChild(bd);
      bd.addEventListener('click', function (ev) { if (ev.target === bd) closeNfcSheet(); });
    }
    return bd;
  }

  var nfcListenerHandles = [];
  var nfcScanGen = 0;

  function detachNfcListeners() {
    var handles = nfcListenerHandles;
    nfcListenerHandles = [];
    var jobs = [];
    for (var i = 0; i < handles.length; i++) {
      var h = handles[i];
      if (!h) continue;
      if (typeof h.remove === 'function') {
        try { jobs.push(Promise.resolve(h.remove()).catch(function () {})); } catch (_) {}
      } else if (typeof h.then === 'function') {
        jobs.push(h.then(function (resolved) {
          if (resolved && typeof resolved.remove === 'function') {
            try { return Promise.resolve(resolved.remove()).catch(function () {}); } catch (_) {}
          }
        }).catch(function () {}));
      }
    }
    return jobs.length ? Promise.all(jobs) : Promise.resolve();
  }

  function stopNativeNfcQuiet() {
    nfcScanGen++;
    detachNfcListeners();
    var pl = getNativeNfcPlugin();
    if (pl && typeof pl.stopScan === 'function') {
      try { Promise.resolve(pl.stopScan()).catch(function () {}); } catch (_) {}
    }
  }

  function handleNfcTagRead(tag) {
    if (!nfcState.open || !tag) return;
    var rawNum = String(tag.rawNumber || tag.cardNumber || '').replace(/\D+/g, '');
    var fmtNum = tag.cardNumber || rawNum.replace(/(\d{4})(?=\d)/g, '$1 - ');
    var now = new Date();
    var mon = (typeof MON !== 'undefined' && Array.isArray(MON)) ? MON : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    nfcState.status = 'result';
    nfcState.lastResult = {
      id: tag.id || 'emoney',
      brand: tag.brand || '',
      cardNumber: fmtNum,
      rawNumber: rawNum || fmtNum,
      balance: Math.max(0, Math.round(Number(tag.balance) || 0)),
      checkedAt: now.getDate() + ' ' + (mon[now.getMonth()] || 'Des') + ' ' + now.getFullYear() + ', ' +
        String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
    };
    nfcState.errorMsg = '';
    renderNfcSheet();
  }

  function handleNfcScanErr(err) {
    if (!nfcState.open) return;
    nfcState.status = 'error';
    nfcState.errorMsg = (err && err.message) ? String(err.message) : 'Gagal membaca kartu.';
    renderNfcSheet();
  }

  function renderNfcSheet() {
    var bd = ensureNfcSheet();
    if (!bd) return;
    var box = bd.querySelector('#m-nfc-sheet-box');
    if (!box) return;
    var pl = getNativeNfcPlugin();
    var hasNative = !!pl;
    var bodyHtml = '';
    var badgeHtml = '';

    if (!hasNative || !nfcState.hardwareSupported) {
      badgeHtml = '<span class="m-nfc-badge is-off"><span class="m-nfc-dot" aria-hidden="true"></span>Non-NFC</span>';
      bodyHtml =
        '<div class="m-nfc-nonnative">' +
          '<div class="m-nfc-nonnative-ico">' + NFC_OFF_SVG + '</div>' +
          '<h4 class="m-nfc-nonnative-ttl">NFC Tidak Tersedia</h4>' +
          '<p class="m-nfc-nonnative-desc">NFC hanya tersedia di perangkat Android dengan dukungan NFC</p>' +
          '<div class="m-nfc-pills" style="margin-top:6px">' +
            '<span class="m-nfc-pill">e-Money</span><span class="m-nfc-pill">Flazz</span>' +
            '<span class="m-nfc-pill">TapCash</span><span class="m-nfc-pill">Brizzi</span>' +
          '</div>' +
        '</div>';
    } else if (!nfcState.enabled) {
      badgeHtml = '<span class="m-nfc-badge is-off"><span class="m-nfc-dot" aria-hidden="true"></span>NFC Mati</span>';
      bodyHtml =
        '<div class="m-nfc-stage">' +
          '<div class="m-nfc-circle is-off">' + NFC_OFF_SVG + '</div>' +
          '<div class="m-nfc-stage-copy"><h4 class="m-nfc-stage-title">NFC Belum Aktif</h4>' +
          '<p class="m-nfc-stage-desc">Aktifkan NFC di pengaturan HP agar aplikasi bisa membaca saldo kartu e-Money secara instan.</p></div>' +
          '<div class="m-nfc-off-acts">' +
            '<button type="button" class="m-nfc-btn-pri" id="m-nfc-enable-btn">Buka Pengaturan NFC</button>' +
            '<button type="button" class="m-nfc-btn-sec" id="m-nfc-retry-btn">Coba Lagi</button>' +
          '</div>' +
        '</div>';
    } else if (nfcState.status === 'result' && nfcState.lastResult) {
      var res = nfcState.lastResult;
      badgeHtml = '<span class="m-nfc-badge is-on"><span class="m-nfc-dot" aria-hidden="true"></span>NFC Aktif</span>';
      bodyHtml =
        '<div class="m-nfc-res-wrap">' +
          '<div class="m-nfc-res-card">' +
            '<div class="m-nfc-res-top">' +
              '<div class="m-nfc-res-brand">' + renderNfcBrandSvg(res.id) + '</div>' +
              '<div class="m-nfc-res-numcol"><div class="m-nfc-res-lbl">Nomor Kartu</div>' +
                '<button type="button" class="m-nfc-copy-btn" id="m-nfc-copy-num"><span class="m-nfc-copy-num">' + escA(res.cardNumber) + '</span>' + NFC_COPY_SVG + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="m-nfc-res-bot"><div class="m-nfc-res-lbl">Saldo Kartu</div>' +
              '<div class="m-nfc-res-bal">' + escA(fmtRpA(res.balance)) + '</div>' +
              '<div class="m-nfc-res-ts">(' + escA(res.checkedAt || '') + ')</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="m-nfc-btn-sec" id="m-nfc-scan-again">Cek Kartu Lain</button>' +
        '</div>';
    } else {
      badgeHtml = '<span class="m-nfc-badge is-on"><span class="m-nfc-dot" aria-hidden="true"></span>NFC Aktif</span>';
      bodyHtml =
        '<div class="m-nfc-stage">' +
          '<div class="m-nfc-radar"><span class="m-nfc-ring" aria-hidden="true"></span><span class="m-nfc-ring is-delay" aria-hidden="true"></span>' +
            '<div class="m-nfc-circle">' + NFC_WAVE_SVG + '</div></div>' +
          '<div class="m-nfc-stage-copy"><h4 class="m-nfc-stage-title">' + (nfcState.status === 'error' ? 'Gagal Membaca Kartu' : 'Tempelkan Kartu e-Money') + '</h4>' +
            '<p class="m-nfc-stage-desc">' + escA(nfcState.errorMsg || 'Tempelkan kartu di bagian belakang HP dan tahan 1–2 detik.') + '</p></div>' +
          '<div class="m-nfc-pills"><span class="m-nfc-pill">e-Money</span><span class="m-nfc-pill">Flazz</span><span class="m-nfc-pill">TapCash</span><span class="m-nfc-pill">Brizzi</span></div>' +
        '</div>';
    }

    box.innerHTML =
      '<div class="ms-handle" aria-hidden="true"></div>' +
      '<div class="m-nfc-hd"><div class="m-nfc-hd-left"><h3 class="m-nfc-title">Cek e-Money</h3>' + badgeHtml + '</div>' +
        '<button type="button" class="m-nfc-close" id="m-nfc-close" aria-label="Tutup">✕</button></div>' +
      '<div class="m-nfc-body">' + bodyHtml + '</div>';

    var cl = box.querySelector('#m-nfc-close');
    if (cl) cl.onclick = closeNfcSheet;
    var enBtn = box.querySelector('#m-nfc-enable-btn');
    if (enBtn && pl && typeof pl.openNfcSettings === 'function') {
      enBtn.onclick = function () { try { Promise.resolve(pl.openNfcSettings()).catch(function () {}); } catch (_) {} };
    }
    var retryBtn = box.querySelector('#m-nfc-retry-btn');
    if (retryBtn) retryBtn.onclick = function () { openNfcSheet(); };
    var againBtn = box.querySelector('#m-nfc-scan-again');
    if (againBtn) {
      againBtn.onclick = function () { nfcState.status = 'ready'; nfcState.lastResult = null; nfcState.errorMsg = ''; renderNfcSheet(); startNativeScan(); };
    }
    var copyBtn = box.querySelector('#m-nfc-copy-num');
    if (copyBtn && nfcState.lastResult) {
      copyBtn.onclick = function () {
        var txt = String(nfcState.lastResult.rawNumber || nfcState.lastResult.cardNumber || '');
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { navigator.clipboard.writeText(txt).catch(function () {}); } catch (_) {}
        }
        if (typeof showMobToast === 'function') showMobToast('Nomor kartu disalin');
      };
    }
  }

  function startNativeScan() {
    var pl = getNativeNfcPlugin();
    if (!pl || typeof pl.startScan !== 'function' || !nfcState.enabled || !nfcState.open) return;
    var gen = ++nfcScanGen;
    try {
      if (typeof pl.addListener === 'function') {
        if (!nfcListenerHandles.length) {
          var hRead = pl.addListener('nfcCardRead', function (tag) { if (nfcState.open) handleNfcTagRead(tag); });
          var hErr = pl.addListener('nfcScanError', function (err) { if (nfcState.open) handleNfcScanErr(err); });
          nfcListenerHandles.push(hRead, hErr);
        }
        Promise.resolve(pl.startScan()).catch(function (err) {
          if (gen === nfcScanGen && nfcState.open) handleNfcScanErr(err);
        });
      } else {
        pl.startScan(handleNfcTagRead, handleNfcScanErr);
      }
    } catch (ex) {
      handleNfcScanErr(ex);
    }
  }

  function openNfcSheet() {
    var pl = getNativeNfcPlugin();
    detachNfcListeners();
    nfcState.open = true;
    nfcState.status = 'ready';
    nfcState.lastResult = null;
    nfcState.errorMsg = '';
    var bd = ensureNfcSheet();
    if (!bd) return;
    if (!pl) {
      nfcState.hardwareSupported = false;
      nfcState.enabled = false;
      renderNfcSheet();
      bd.classList.add('open');
      return;
    }
    var pSup = typeof pl.isSupported === 'function' ? Promise.resolve(pl.isSupported()) : Promise.resolve({ supported: true });
    pSup.then(function (rSup) {
      nfcState.hardwareSupported = typeof rSup === 'boolean' ? rSup : !(rSup && rSup.supported === false);
      if (!nfcState.hardwareSupported) {
        nfcState.enabled = false;
        renderNfcSheet();
        bd.classList.add('open');
        if (typeof showMobToast === 'function') showMobToast('NFC hanya tersedia di perangkat Android dengan dukungan NFC');
        return;
      }
      var pEn = typeof pl.isEnabled === 'function' ? Promise.resolve(pl.isEnabled()) : Promise.resolve({ enabled: true });
      return pEn.then(function (rEn) {
        nfcState.enabled = typeof rEn === 'boolean' ? rEn : !(rEn && rEn.enabled === false);
        renderNfcSheet();
        bd.classList.add('open');
        if (nfcState.enabled) startNativeScan();
      });
    }).catch(function () {
      nfcState.hardwareSupported = false;
      nfcState.enabled = false;
      renderNfcSheet();
      bd.classList.add('open');
    });
  }

  function closeNfcSheet() {
    stopNativeNfcQuiet();
    nfcState.open = false;
    var bd = document.querySelector('#mobile-app-shell #m-sheet-nfc-emoney');
    if (bd) bd.classList.remove('open');
  }

  window.rkApkNfc = {
    openSheet: openNfcSheet,
    closeSheet: closeNfcSheet,
    isOpen: function () { return !!nfcState.open; }
  };

  /* ---------------- 6. Event Binding & Shell Integration ---------------- */
  function bindShellDelegation() {
    var root = document.getElementById('mobile-app-shell');
    if (!root || root.__rkApkShellBound) return;
    root.__rkApkShellBound = true;

    root.addEventListener('click', function (ev) {
      var notifBtn = ev.target && ev.target.closest ? ev.target.closest('#m-btn-notif') : null;
      if (notifBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        var acctPop = document.getElementById('m-acct-popover');
        var notifPop = document.getElementById('m-notif-popover');
        if (acctPop) acctPop.classList.remove('open');
        if (notifPop) notifPop.classList.remove('open');
        if (typeof rkTriggerBell === 'function') rkTriggerBell(notifBtn);
        openApkNotifFs();
      }
    }, true);
  }

  function bindGlobalBackAndEsc() {
    if (window.__rkApkShellKeysBound) return;
    window.__rkApkShellKeysBound = true;
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || !isMobShell()) return;
      if (window.rkApkNumpad && window.rkApkNumpad.isOpen()) { window.rkApkNumpad.close(false); return; }
      if (window.rkApkWheelCal && window.rkApkWheelCal.isOpen()) { window.rkApkWheelCal.close(true); return; }
      if (window.rkApkNfc && window.rkApkNfc.isOpen()) { window.rkApkNfc.closeSheet(); return; }
      if (window.rkApkFab && window.rkApkFab.isOpen()) { window.rkApkFab.close(); return; }
      var ms = getMobShellEl();
      if (!ms) return;
      var scanSh = ms.querySelector('#m-sheet-catat-scan.open');
      if (scanSh && typeof window.rkCloseApkCatatSubSheets === 'function') { window.rkCloseApkCatatSubSheets(); return; }
      var voiceSh = ms.querySelector('#m-sheet-catat-voice.open');
      if (voiceSh && typeof window.rkCloseApkCatatSubSheets === 'function') { window.rkCloseApkCatatSubSheets(); return; }
      var bfSub = ms.querySelector('#m-sheet-bf-quick.open, #m-sheet-bf-cats.open, #m-sheet-bf-cycle.open');
      if (bfSub && typeof window.rkCloseApkBfSubSheets === 'function') { window.rkCloseApkBfSubSheets(); return; }
      var trfCards = ms.querySelector('#m-sheet-trf-cards.open');
      if (trfCards && typeof window.rkCloseApkTrfCards === 'function') { window.rkCloseApkTrfCards(); return; }
      var entryOv = ms.querySelector('.entry-overlay:not([hidden])');
      if (entryOv) { entryOv.hidden = true; return; }
      var catatFs = ms.querySelector('#m-fs-catat.is-open');
      if (catatFs && typeof window.rkCloseApkKasForm === 'function') { window.rkCloseApkKasForm(); return; }
      var bfFs = ms.querySelector('#m-fs-bill-form.is-open');
      if (bfFs && typeof window.rkCloseApkBillForm === 'function') { window.rkCloseApkBillForm(); return; }
      var trfFs = ms.querySelector('#m-fs-transfer.is-open');
      if (trfFs && typeof window.rkCloseApkTransfer === 'function') { window.rkCloseApkTransfer(); return; }
      var spot = ms.querySelector('#m-kas-spotlight.is-open');
      if (spot && window.rkApkKas && window.rkApkKas.closeSpotlight) { window.rkApkKas.closeSpotlight(); return; }
      var billCards = ms.querySelector('#m-sheet-bill-cards.open');
      if (billCards) { billCards.classList.remove('open'); return; }
      var bkConf = ms.querySelector('#m-sheet-bk-confirm.open');
      if (bkConf) { bkConf.classList.remove('open'); return; }
      var statsFlt = ms.querySelector('#m-sheet-stats-flt.open');
      if (statsFlt) { statsFlt.classList.remove('open'); return; }
      var statsDay = ms.querySelector('#m-sheet-stats-day.open');
      if (statsDay) { statsDay.classList.remove('open'); return; }
      var debtSh = ms.querySelector('#m-sheet-kas-debt.open');
      if (debtSh) { debtSh.classList.remove('open'); return; }
      var scenSh = ms.querySelector('#m-sheet-scenario.open');
      if (scenSh) {
        if (typeof window.mobCloseSheet === 'function') window.mobCloseSheet('m-sheet-scenario');
        else scenSh.classList.remove('open');
        return;
      }
      var moreSh = ms.querySelector('#m-sheet-more.open');
      if (moreSh) {
        if (typeof window.mobCloseSheet === 'function') window.mobCloseSheet('m-sheet-more');
        else moreSh.classList.remove('open');
        return;
      }
      var billFs = ms.querySelector('#m-fs-bill.is-open');
      if (billFs && typeof window.closeApkBillFs === 'function') { window.closeApkBillFs(); return; }
      var txFs = ms.querySelector('#m-fs-tx.is-open, #m-fs-tx.open');
      if (txFs && typeof window.closeApkTxFs === 'function') { window.closeApkTxFs(); return; }
      var allHist = ms.querySelector('#m-fs-all-hist.is-open');
      if (allHist && window.rkApkKas && window.rkApkKas.closeAllHistory) { window.rkApkKas.closeAllHistory(); return; }
      var fsp = ms.querySelector('#m-fs-periode.is-open');
      if (fsp && typeof window.closeApkFsPeriode === 'function') { window.closeApkFsPeriode(); return; }
      var notifFs = ms.querySelector('#m-fs-notif.is-open');
      if (notifFs) closeAllApkFs();
    });
  }

  function hydrateApkShell() {
    if (!isMobShell()) return;
    bindShellDelegation();
    ensureApkThemeBtn();
    buildCapsuleDock();
    mountApkAuthScreen();
    syncApkAuthGate();
  }

  function wrapHooks() {
    if (typeof window.mobCatLogo === 'function' && !window.mobCatLogo.__rkSoftWrapped) {
      var origMobCat = window.mobCatLogo;
      var softWrap = function (cat, size) {
        if (isMobShell() && typeof window.apkSoftCatLogo === 'function') {
          return window.apkSoftCatLogo(cat, size);
        }
        return origMobCat.apply(this, arguments);
      };
      softWrap.__rkSoftWrapped = true;
      window.mobCatLogo = softWrap;
    }

    if (typeof window.ensureMobileShell === 'function' && !window.ensureMobileShell.__rkApkShellWrapped) {
      var origEnsure = window.ensureMobileShell;
      var wrappedEnsure = function () {
        var r = origEnsure.apply(this, arguments);
        hydrateApkShell();
        return r;
      };
      wrappedEnsure.__rkApkShellWrapped = true;
      window.ensureMobileShell = wrappedEnsure;
    }

    if (typeof window.renderMobileApp === 'function' && !window.renderMobileApp.__rkApkShellWrapped) {
      var origRenderMob = window.renderMobileApp;
      var wrappedRenderMob = function () {
        var r = origRenderMob.apply(this, arguments);
        hydrateApkShell();
        return r;
      };
      wrappedRenderMob.__rkApkShellWrapped = true;
      window.renderMobileApp = wrappedRenderMob;
    }

    if (typeof window.rkSyncMobNavLayout === 'function' && !window.rkSyncMobNavLayout.__rkApkShellWrapped) {
      var origNav = window.rkSyncMobNavLayout;
      var wrappedNav = function (instant) {
        var r = origNav.apply(this, arguments);
        if (isMobShell()) { buildCapsuleDock(); syncApkDockSlider(!!instant); }
        return r;
      };
      wrappedNav.__rkApkShellWrapped = true;
      window.rkSyncMobNavLayout = wrappedNav;
    }

    if (typeof window.mobCloseSheet === 'function' && !window.mobCloseSheet.__rkApkShellWrapped) {
      var origClose = window.mobCloseSheet;
      var wrappedClose = function (id) {
        var r = origClose.apply(this, arguments);
        if (id === 'm-sheet-more' && isMobShell()) setTimeout(restoreDockActiveFromPanel, 25);
        return r;
      };
      wrappedClose.__rkApkShellWrapped = true;
      window.mobCloseSheet = wrappedClose;
    }

    if (typeof window.acctUI === 'function' && !window.acctUI.__rkApkShellWrapped) {
      var origAcct = window.acctUI;
      var wrappedAcct = function (u) {
        var r = origAcct.apply(this, arguments);
        if (isMobShell()) {
          syncApkAuthGate();
          if (u && u.id) maybeTriggerApkOnboarding(u);
        }
        return r;
      };
      wrappedAcct.__rkApkShellWrapped = true;
      window.acctUI = wrappedAcct;
    }

    if (typeof window.renderMobNotifPopover === 'function' && !window.renderMobNotifPopover.__rkApkShellWrapped) {
      var origPop = window.renderMobNotifPopover;
      var wrappedPop = function () {
        var r = origPop.apply(this, arguments);
        if (isMobShell() && document.querySelector('#mobile-app-shell #m-fs-notif.is-open')) {
          renderApkNotifFs();
        }
        return r;
      };
      wrappedPop.__rkApkShellWrapped = true;
      window.renderMobNotifPopover = wrappedPop;
    }

    if (typeof window.rkHandleAndroidBack === 'function' && !window.rkHandleAndroidBack.__rkApkShellWrapped) {
      var origBack = window.rkHandleAndroidBack;
      var wrappedBack = function () {
        if (isMobShell()) {
          if (window.rkApkNumpad && window.rkApkNumpad.isOpen()) { window.rkApkNumpad.close(false); return 'numpad'; }
          if (window.rkApkWheelCal && window.rkApkWheelCal.isOpen()) { window.rkApkWheelCal.close(true); return 'wheel-cal'; }
          if (window.rkApkNfc && window.rkApkNfc.isOpen()) { window.rkApkNfc.closeSheet(); return 'nfc'; }
          if (window.rkApkFab && window.rkApkFab.isOpen()) { window.rkApkFab.close(); return 'fab'; }
          var ms = getMobShellEl();
          if (ms) {
            if (ms.querySelector('#m-sheet-catat-scan.open, #m-sheet-catat-voice.open') && typeof window.rkCloseApkCatatSubSheets === 'function') { window.rkCloseApkCatatSubSheets(); return 'catat-sub'; }
            if (ms.querySelector('#m-sheet-bf-quick.open, #m-sheet-bf-cats.open, #m-sheet-bf-cycle.open') && typeof window.rkCloseApkBfSubSheets === 'function') { window.rkCloseApkBfSubSheets(); return 'bf-sub'; }
            if (ms.querySelector('#m-sheet-trf-cards.open') && typeof window.rkCloseApkTrfCards === 'function') { window.rkCloseApkTrfCards(); return 'trf-cards'; }
            var eOv = ms.querySelector('.entry-overlay:not([hidden])');
            if (eOv) { eOv.hidden = true; return 'entry-ov'; }
            if (ms.querySelector('#m-fs-catat.is-open') && typeof window.rkCloseApkKasForm === 'function') { window.rkCloseApkKasForm(); return 'catat'; }
            if (ms.querySelector('#m-fs-bill-form.is-open') && typeof window.rkCloseApkBillForm === 'function') { window.rkCloseApkBillForm(); return 'bill-form'; }
            if (ms.querySelector('#m-fs-transfer.is-open') && typeof window.rkCloseApkTransfer === 'function') { window.rkCloseApkTransfer(); return 'transfer'; }
            if (ms.querySelector('#m-kas-spotlight.is-open') && window.rkApkKas) { window.rkApkKas.closeSpotlight(); return 'spotlight'; }
            if (ms.querySelector('#m-fs-bill.is-open') && typeof window.closeApkBillFs === 'function') { window.closeApkBillFs(); return 'bill'; }
            if (ms.querySelector('#m-fs-tx.is-open') && typeof window.closeApkTxFs === 'function') { window.closeApkTxFs(); return 'tx'; }
            if (ms.querySelector('#m-fs-notif.is-open')) { closeAllApkFs(); return 'notif'; }
            if (ms.querySelector('#m-fs-periode.is-open') && typeof window.closeApkFsPeriode === 'function') { window.closeApkFsPeriode(); return 'periode'; }
            if (ms.querySelector('#m-fs-all-hist.is-open') && window.rkApkKas) { window.rkApkKas.closeAllHistory(); return 'all-hist'; }
          }
        }
        return origBack.apply(this, arguments);
      };
      wrappedBack.__rkApkShellWrapped = true;
      window.rkHandleAndroidBack = wrappedBack;
    }

    if (typeof window.setShellMode === 'function' && !window.setShellMode.__rkApkShellWrapped) {
      var origSetShell = window.setShellMode;
      var wrappedSetShell = function (mode) {
        var r = origSetShell.apply(this, arguments);
        if (mode === 'mobile-app') {
          hydrateApkShell();
        } else if (document.documentElement) {
          if (typeof window.syncDesktopAuthGate === 'function') window.syncDesktopAuthGate();
        }
        return r;
      };
      wrappedSetShell.__rkApkShellWrapped = true;
      window.setShellMode = wrappedSetShell;
    }
  }

  function init() {
    wrapHooks();
    bindGlobalBackAndEsc();
    if (isMobShell()) hydrateApkShell();
    if (typeof MutationObserver === 'function') {
      new MutationObserver(syncApkThemeBtn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    window.addEventListener('resize', function () {
      if (isMobShell()) syncApkDockSlider(true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { wrapHooks(); if (isMobShell()) hydrateApkShell(); });
})();
