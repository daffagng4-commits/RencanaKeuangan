/**
 * Desktop Auth Gate & Onboarding (#p2-auth-desktop) — Produksi Fase 3.
 * Hanya aktif saat cloud Supabase dikonfigurasi (rkCloudActive() === true) dan user belum login.
 * Terisolasi penuh ke mode Browser; tidak pernah menyentuh #mobile-app-shell.
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return document.body && document.body.getAttribute('data-shell') === 'mobile-app';
  }

  function isCloudEnabled() {
    try {
      if (typeof rkCloudActive === 'function') return !!rkCloudActive();
    } catch (_) {}
    return !!(typeof SB_URL !== 'undefined' && SB_URL && typeof SB_KEY !== 'undefined' && SB_KEY && window.supabase);
  }

  function formatDeskAuthDate() {
    var el = document.getElementById('p2-desk-date');
    if (!el) return;
    try {
      el.textContent = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(new Date());
    } catch (_) {
      el.textContent = typeof todayISO === 'function' ? todayISO() : '';
    }
  }

  function fitDeskStage() {
    var wrap = document.getElementById('p2-wrap');
    var stage = document.getElementById('p2-stage');
    if (!wrap || !stage) return;
    var w = wrap.clientWidth || wrap.getBoundingClientRect().width;
    if (!w) return;
    var scale = Math.min(1, w / 760);
    stage.style.transform = 'scale(' + scale.toFixed(4) + ')';
    wrap.style.height = Math.round(430 * scale) + 'px';
  }

  function syncDesktopAuthGate() {
    var gate = document.getElementById('p2-auth-desktop');
    if (!gate) return false;
    var isMob = isMobShell();
    var u = typeof sbUser !== 'undefined' ? sbUser : null;
    var needGate = !isMob && isCloudEnabled() && !u;
    document.documentElement.classList.toggle('p2-logged-out', needGate);
    gate.hidden = !needGate;
    if (needGate) {
      formatDeskAuthDate();
      try { requestAnimationFrame(fitDeskStage); } catch (_) { fitDeskStage(); }
      var errEl = document.getElementById('p2-auth-err');
      if (errEl) errEl.textContent = '';
    }
    return needGate;
  }
  window.syncDesktopAuthGate = syncDesktopAuthGate;

  function onbKey(u) {
    return u && u.id ? 'rk-onb-done:' + String(u.id) : '';
  }

  function isOnbDone(u) {
    var k = onbKey(u);
    if (!k) return true;
    try { return localStorage.getItem(k) === '1'; } catch (_) { return false; }
  }

  function markOnbDone(u) {
    var k = onbKey(u);
    if (!k) return;
    try { localStorage.setItem(k, '1'); } catch (_) {}
    window._rkDeskOnbActive = false;
  }
  window.rkDeskMarkOnbDone = markOnbDone;

  function maybeTriggerOnboarding(u) {
    if (isMobShell() || !u || !u.id || isOnbDone(u)) return;
    var st = typeof S !== 'undefined' ? S : null;
    if (!st) return;
    var hasCards = Array.isArray(st.cards) && st.cards.length > 0;
    var hasSaldo = Number(st.saldo) > 0;
    var hasItems = Array.isArray(st.items) && st.items.length > 0;
    if (hasCards || hasSaldo || hasItems) {
      markOnbDone(u);
      return;
    }
    window._rkDeskOnbActive = true;
    setTimeout(function () {
      if (typeof document === 'undefined' || !document.getElementById) return;
      if (isMobShell() || !window._rkDeskOnbActive) return;
      var curU = typeof sbUser !== 'undefined' ? sbUser : null;
      if (!curU || curU.id !== u.id || isOnbDone(curU)) return;
      var yp = document.getElementById('yr-panel');
      if (yp && yp.hidden && typeof window.brOpenYrPanel === 'function') {
        window.brOpenYrPanel();
      }
    }, 60);
  }

  function setGoogleBtnBusy(busy) {
    var btn = document.getElementById('p2-btn-google-desk');
    var gt = document.getElementById('p2-gt');
    var gl = document.getElementById('p2-gl');
    if (!btn) return;
    btn.setAttribute('aria-busy', busy ? 'true' : 'false');
    btn.disabled = !!busy;
    if (gt) {
      if (!gt.dataset.origSvg) gt.dataset.origSvg = gt.innerHTML;
      gt.innerHTML = busy ? '<span class="p2-spinner" aria-hidden="true"></span>' : gt.dataset.origSvg;
    }
    if (gl) gl.textContent = busy ? 'Menghubungkan ke Google...' : 'Lanjutkan dengan Google';
  }

  function bindGoogleGateBtn() {
    var btn = document.getElementById('p2-btn-google-desk');
    if (!btn || btn._rkDeskBound) return;
    btn._rkDeskBound = true;
    btn.addEventListener('click', function () {
      var errEl = document.getElementById('p2-auth-err');
      if (errEl) errEl.textContent = '';
      if (typeof window.authGoogle !== 'function') {
        if (errEl) errEl.textContent = 'Autentikasi Google belum tersedia di sesi ini.';
        return;
      }
      setGoogleBtnBusy(true);
      try {
        Promise.resolve(window.authGoogle())
          .then(function (res) {
            if (typeof document === 'undefined' || !document.getElementById) return;
            setGoogleBtnBusy(false);
            if (res && res.error && errEl) {
              errEl.textContent = res.error.message || String(res.error);
            }
            syncDesktopAuthGate();
          })
          .catch(function (err) {
            if (typeof document === 'undefined' || !document.getElementById) return;
            setGoogleBtnBusy(false);
            if (errEl) errEl.textContent = (err && err.message) || 'Gagal masuk dengan Google.';
          });
      } catch (err) {
        setGoogleBtnBusy(false);
        if (errEl) errEl.textContent = (err && err.message) || 'Gagal masuk dengan Google.';
      }
    });
  }

  function hideLegacyEmailLoginInModal() {
    if (isMobShell()) return;
    var pane = document.getElementById('lg-login-pane');
    if (!pane) return;
    Array.prototype.slice.call(pane.children).forEach(function (ch) {
      if (ch.id === 'lin-google' || ch.id === 'lm') return;
      if (ch.querySelector && ch.querySelector('#le, #lp, #lin, #lup')) {
        ch.hidden = true;
      } else if (ch.textContent && /email\s+supabase/i.test(ch.textContent)) {
        ch.hidden = true;
      }
    });
  }

  function wrapAuthHooks() {
    if (typeof window.acctUI === 'function' && !window.acctUI._rkDeskWrapped) {
      var origAcct = window.acctUI;
      var wrappedAcct = function (u) {
        var r = origAcct.apply(this, arguments);
        syncDesktopAuthGate();
        if (u && u.id) maybeTriggerOnboarding(u);
        return r;
      };
      wrappedAcct._rkDeskWrapped = true;
      window.acctUI = wrappedAcct;
    }
    if (typeof window.brRenderLgModal === 'function' && !window.brRenderLgModal._rkDeskWrapped) {
      var origLg = window.brRenderLgModal;
      var wrappedLg = function () {
        var r = origLg.apply(this, arguments);
        hideLegacyEmailLoginInModal();
        return r;
      };
      wrappedLg._rkDeskWrapped = true;
      window.brRenderLgModal = wrappedLg;
    }
  }

  function init() {
    bindGoogleGateBtn();
    wrapAuthHooks();
    hideLegacyEmailLoginInModal();
    syncDesktopAuthGate();
    window.addEventListener('resize', fitDeskStage);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', function () {
    wrapAuthHooks();
    syncDesktopAuthGate();
  });
})();
