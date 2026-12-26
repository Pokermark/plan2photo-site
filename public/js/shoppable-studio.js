/* Plan2Photo™ Free Shoppable Studio (PPD-110, B40).
   Shoppable Mode (hotspot dots on) is free and unlimited. Clean Downloads (dots removed, "Save Photo") are free up to
   CLEAN_DOWNLOAD_FREE_LIMIT (10) per free account / browser session. The quota bar is inserted directly BELOW the photo
   controls bar, never on top of the photograph. Saved photos are the original clean photograph files (no dots). */
(function () {
  'use strict';
  var d = document;
  var KEY = 'p2p-fs-id';
  var bars = [].slice.call(d.querySelectorAll('.photo-bar, .cr-photo-bar'));
  var saves = [].slice.call(d.querySelectorAll('a[download], #cr-save-photo')).filter(function (a) {
    return /save photo|guardar foto/i.test(a.textContent || '') || a.id === 'cr-save-photo' || a.id === 'ks-save';
  });
  if (!bars.length && !saves.length) return;
  var state = null;

  function sid() { try { var v = localStorage.getItem(KEY); return /^[A-Za-z0-9_-]{16,64}$/.test(v || '') ? v : ''; } catch (e) { return ''; } }
  function remember(v) { try { if (v) localStorage.setItem(KEY, v); } catch (e) {} }
  function headers() { var h = { 'Accept': 'application/json' }; var s = sid(); if (s) h['X-P2P-Studio-Id'] = s; return h; }

  function fill(tpl, a, b) { return tpl.replace('{a}', a).replace('{b}', b); }
  function counterText(s) {
    if (!s) return 'Clean Downloads: checking your free clean downloads…';
    if (s.limitReached) return fill('0 of {b} free clean downloads left. ', s.cleanDownloadsRemaining, s.cleanDownloadFreeLimit) + (s.upgradeOffer || '') + '. Shoppable Mode stays free and unlimited.';
    return fill('Clean Downloads: {a} of {b} free remaining', s.cleanDownloadsRemaining, s.cleanDownloadFreeLimit);
  }

  var ui = [];
  function makeBar(after) {
    var box = d.createElement('div');
    box.className = 'fs-bar';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Free Shoppable Studio');
    box.innerHTML = '<p class="fs-mode"><span class="fs-mode-dot" aria-hidden="true"></span>Shoppable Mode: Free &amp; Unlimited</p>' +
      '<p class="fs-quota" role="status" aria-live="polite"></p>' +
      '<p class="fs-note">Shoppable Mode stays free. Point at a piece to see its marker. Save Photo saves the clean photograph.</p>';
    var up = d.createElement('a');
    up.className = 'fs-upgrade'; up.href = '/pricing#whole-home-pass'; up.hidden = true; up.textContent = 'See the Whole-Home Pass';
    box.insertBefore(up, box.lastChild);
    after.parentNode.insertBefore(box, after.nextSibling);
    ui.push(box);
    return box;
  }
  bars.forEach(function (b) { makeBar(b); });
  if (!bars.length) saves.forEach(function (a) { var host = a.parentNode; if (host) makeBar(a); });

  function paint() {
    ui.forEach(function (box) {
      box.querySelector('.fs-quota').textContent = counterText(state);
      box.classList.toggle('fs-limit', !!(state && state.limitReached));
      box.querySelector('.fs-upgrade').hidden = !(state && state.limitReached);
    });
    saves.forEach(function (a) {
      var done = !!(state && state.limitReached);
      a.classList.toggle('fs-save-limit', done);
      if (done) a.setAttribute('aria-disabled', 'true'); else a.removeAttribute('aria-disabled');
    });
  }

  function load() {
    return fetch('/api/shoppable-studio/quota', { headers: headers(), credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { state = j; remember(j.session); } paint(); })
      .catch(function () { paint(); });
  }

  function photoUrl(a) {
    if (a.id === 'cr-save-photo') return a.getAttribute('data-photo') || '';
    return a.getAttribute('href') || '';
  }
  function fileName(u) {
    var n = (u.split('?')[0].split('/').pop() || 'plan2photo-photo.jpg');
    return /\.(jpe?g|png|webp)$/i.test(n) ? n.replace(/\.(png|webp)$/i, '.jpg') : n + '.jpg';
  }
  function triggerDownload(u, name) {
    return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('photo'); return r.blob(); }).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = d.createElement('a');
      a.href = url; a.download = name;
      d.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    });
  }
  function note(msg) { ui.forEach(function (box) { box.querySelector('.fs-quota').textContent = msg; }); }

  var busy = false;
  function onSave(e) {
    var a = e.currentTarget;
    e.preventDefault();
    if (busy) return;
    if (state && state.limitReached) { paint(); return; }
    busy = true;
    var h = headers(); h['Content-Type'] = 'application/json';
    fetch('/api/shoppable-studio/clean-download', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ session: sid() }) })
      .then(function (r) { return r.json().then(function (j) { return { code: r.status, j: j }; }); })
      .then(function (res) {
        var j = res.j || {};
        if (j.session) remember(j.session);
        if (res.code === 429) { note('Too many requests. Please wait a moment and try again.'); return; }
        if (typeof j.cleanDownloadsRemaining === 'number') { state = j; paint(); }
        if (!j.allowed) return;
        var u = photoUrl(a);
        if (!u) return;
        return triggerDownload(u, a.id === 'cr-save-photo' ? (location.pathname.split('/').filter(Boolean).slice(-2).join('-') + '.jpg') : fileName(u));
      })
      .catch(function () { note('We could not save the photo right now. Please try again.'); })
      .then(function () { busy = false; });
  }
  saves.forEach(function (a) { a.addEventListener('click', onSave); });

  // Light Shoppable Mode ping: browsing shoppable rooms stays free and unlimited; the server only stops bot-like bursts.
  d.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('.pin, .wic-pin, [data-shop-full-room], .pin-toggle, .wic-toggle')) {
      fetch('/api/shoppable-studio/browse', { method: 'POST', headers: headers(), credentials: 'same-origin', body: '{}' }).catch(function () {});
    }
  }, true);

  paint();
  load();
  window.P2PShoppableStudio = { reload: load, state: function () { return state; } };
})();
