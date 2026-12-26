/* Plan2Photo™ PWA install helper.
   - Registers the service worker (installability on Android Chrome and Windows Chrome/Edge).
   - Captures beforeinstallprompt so the "Install Plan2Photo™ App" button can install in one tap.
   - Shows a small dismissible Install App link above the footer (never on /install, never when already installed). */
(function () {
  'use strict';
  var deferred = null;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var DISMISS = 'p2p-install-dismissed';

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {}); });
  }

  function dismissed() { try { return localStorage.getItem(DISMISS) === '1'; } catch (e) { return false; } }
  function langHref(a) { try { var l = window.P2PI18N && window.P2PI18N.lang ? window.P2PI18N.lang() : null; if (l === 'es') a.setAttribute('href', '/install?lang=es'); } catch (e) {} }

  function showBar() {
    var bar = document.getElementById('p2p-install-bar');
    if (!bar || standalone || dismissed() || /^\/install\/?$/.test(location.pathname)) return;
    var link = bar.querySelector('.p2p-install-link'); if (link) langHref(link);
    bar.hidden = false;
  }

  function setStatus(msg) { var s = document.getElementById('p2p-install-status'); if (s) s.textContent = msg; }
  function readyButtons() {
    var btns = document.querySelectorAll('[data-p2p-install]');
    for (var i = 0; i < btns.length; i++) btns[i].hidden = !(deferred && !standalone);
    if (standalone) setStatus('Plan2Photo™ is already installed on this device.');
    else if (deferred) setStatus('Tap Install Plan2Photo™ App to add it now, or follow the steps for your device below.');
    else if (isIOS) setStatus('On iPhone and iPad: tap Share, then Add to Home Screen. See step 2 below.');
  }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; readyButtons(); showBar(); });
  window.addEventListener('appinstalled', function () { deferred = null; readyButtons(); var bar = document.getElementById('p2p-install-bar'); if (bar) bar.hidden = true; setStatus('Plan2Photo™ is installed. Thank you!'); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-p2p-install]');
    if (t) {
      e.preventDefault();
      if (!deferred) { location.href = '/install'; return; }
      var p = deferred; deferred = null;
      p.prompt();
      Promise.resolve(p.userChoice).then(function () { readyButtons(); }).catch(function () { readyButtons(); });
      return;
    }
    var d = e.target.closest && e.target.closest('[data-p2p-install-dismiss]');
    if (d) { try { localStorage.setItem(DISMISS, '1'); } catch (x) {} var bar = document.getElementById('p2p-install-bar'); if (bar) bar.hidden = true; }
  });

  function init() {
    readyButtons();
    // Non-intrusive: show the small Install App link on phones/tablets and desktop browsers after the page settles.
    setTimeout(showBar, 1200);
    var card = { '/install': true }[location.pathname];
    if (card) {
      var h = (location.hash || '').replace('#', '');
      if (h && document.getElementById(h)) document.getElementById(h).classList.add('install-picked');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
