/* Plan2Photo™ PPD-88: 6-item luxury header dropdowns (B34), off-photo photo controls (B31/B32),
   and the login-free Room Bag / Spec List drawer (B33). No UI control is ever placed on top of a photograph. */
(function () {
  'use strict';
  var KEY = 'p2p-room-bag';
  var SOON = 'Verified partner pricing — coming soon';
  var d = document;

  /* ---------- B34 header dropdowns ---------- */
  var menu = d.getElementById('menu');
  var menuBtn = d.querySelector('.menu-btn');
  var dds = [].slice.call(d.querySelectorAll('.nav-dd'));
  function closeAll(except) {
    dds.forEach(function (li) {
      if (li === except) return;
      li.classList.remove('open');
      var b = li.querySelector('.nav-dd-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  dds.forEach(function (li) {
    var b = li.querySelector('.nav-dd-btn');
    if (!b) return;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !li.classList.contains('open');
      closeAll(li);
      li.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    li.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && e.target === b) {
        e.preventDefault();
        closeAll(li); li.classList.add('open'); b.setAttribute('aria-expanded', 'true');
        var first = li.querySelector('.nav-dd-panel a');
        if (first) first.focus();
      }
    });
  });
  d.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.nav-dd')) closeAll(null);
    if (menu && menuBtn && menu.classList.contains('open') && !e.target.closest('header.site') ) { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openLi = d.querySelector('.nav-dd.open');
    if (openLi) {
      closeAll(null);
      var b = openLi.querySelector('.nav-dd-btn');
      if (b) b.focus();
      return;
    }
    if (drawer && drawer.classList.contains('open')) closeDrawer();
  });
  if (menu) menu.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (a && menuBtn && menu.classList.contains('open')) { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); closeAll(null); }
  });

  /* ---------- B31 / B32 off-photo controls ---------- */
  d.addEventListener('click', function (e) {
    var full = e.target.closest && e.target.closest('[data-shop-full-room]');
    if (full) {
      var t = d.getElementById(full.getAttribute('aria-controls'));
      if (t) {
        t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var f = t.querySelector('button, a') || t;
        if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (x) {} }
      }
    }
  });

  /* ---------- B33 Room Bag ---------- */
  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return x && x.id && x.name; }) : []; } catch (e) { return []; }
  }
  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    updateCounts(items);
  }
  function updateCounts(items) {
    items = items || read();
    [].slice.call(d.querySelectorAll('[data-room-bag-count]')).forEach(function (c) {
      c.textContent = String(items.length);
      c.hidden = items.length === 0;
    });
    [].slice.call(d.querySelectorAll('.nav-bag')).forEach(function (b) {
      b.setAttribute('aria-label', 'Room Bag, ' + items.length + (items.length === 1 ? ' saved item' : ' saved items'));
    });
  }
  function pageName() {
    var h = d.querySelector('main h1') || d.querySelector('h1');
    return (h ? h.textContent : d.title).replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function pagePath() { return location.pathname.replace(/\/$/, '') || '/'; }
  function pageThumb() {
    var img = d.querySelector('.wic-stage img, #shoppable .shop-room img, main img');
    if (!img) return '';
    var src = img.getAttribute('src') || '';
    return src.charAt(0) === '/' ? src : '';
  }
  function clean(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 160); }

  function itemFromWic(id) {
    var name = '', group = '';
    var data = d.querySelector('#lv-pin-data [data-pin="' + id + '"]');
    if (data) {
      var n = data.querySelector('[data-part="name"]'), g = data.querySelector('[data-part="group"]');
      name = n ? n.textContent : ''; group = g ? g.textContent : '';
    }
    if (!name) {
      var lb = d.querySelector('.wic-list-btn[data-pin="' + id + '"]');
      if (lb) { name = lb.textContent.replace(/^\s*\d+\s*/, ''); }
    }
    if (!name) return null;
    return { id: pagePath() + '#' + id, name: clean(name), room: pageName(), roomUrl: pagePath(), thumb: pageThumb(), vendor: clean(group, 80), price: SOON, link: pagePath() };
  }
  function activeWicId() {
    var p = d.querySelector('.wic-list-btn[aria-pressed="true"]') || d.querySelector('.wic-pin[aria-expanded="true"]');
    return p ? p.getAttribute('data-pin') : null;
  }

  function save(item) {
    if (!item) return false;
    var items = read();
    if (!items.some(function (x) { return x.id === item.id; })) { items.push(item); write(items); }
    else updateCounts(items);
    return true;
  }
  function remove(id) { write(read().filter(function (x) { return x.id !== id; })); render(); }

  /* Drawer markup (built once, appended to body: never over a photograph) */
  var drawer, backdrop, lastFocus = null;
  function build() {
    if (drawer) return;
    backdrop = d.createElement('div');
    backdrop.className = 'rb-backdrop';
    backdrop.hidden = true;
    drawer = d.createElement('aside');
    drawer.id = 'room-bag';
    drawer.className = 'rb-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'rb-title');
    drawer.hidden = true;
    drawer.innerHTML =
      '<div class="rb-head"><h2 id="rb-title">Room Bag <span class="rb-sub">Spec List</span></h2><button type="button" class="rb-close" aria-label="Close Room Bag">&times;</button></div>' +
      '<p class="rb-note">Your Room Bag is a free saved spec list. No checkout, no payments, no inventory, and no shipping. It stays on this device, with no login needed.</p>' +
      '<p class="rb-shared" id="rb-shared" hidden>You opened a shared Room Bag. <button type="button" class="rb-link-btn" id="rb-keep-shared">Save these items to my Room Bag</button></p>' +
      '<ul class="rb-list" id="rb-list" aria-live="polite"></ul>' +
      '<div class="rb-actions"><button type="button" class="rb-btn" id="rb-clear">Clear Room Bag</button></div>' +
      '<section class="rb-email" aria-labelledby="rb-email-title"><h3 id="rb-email-title">Email My List</h3>' +
      '<form id="rb-email-form" novalidate>' +
      '<label for="rb-to">Send to (your email, or a spouse, contractor, or designer)</label><input id="rb-to" name="to" type="email" autocomplete="email" required maxlength="200">' +
      '<label for="rb-note">Short note (optional)</label><textarea id="rb-note" name="note" rows="2" maxlength="500"></textarea>' +
      '<input type="text" name="website" class="rb-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit" class="rb-btn rb-primary" id="rb-email-send">Email My List</button>' +
      '<p class="rb-status" id="rb-email-status" role="status" aria-live="polite"></p></form></section>' +
      '<section class="rb-share" aria-labelledby="rb-share-title"><h3 id="rb-share-title">Text / Share Link</h3>' +
      '<button type="button" class="rb-btn rb-primary" id="rb-share">Text / Share Link</button>' +
      '<label for="rb-link">Shareable link</label><input id="rb-link" type="text" readonly>' +
      '<button type="button" class="rb-btn" id="rb-copy-link">Copy Link</button>' +
      '<label for="rb-text">Plain-English summary</label><textarea id="rb-text" rows="5" readonly></textarea>' +
      '<button type="button" class="rb-btn" id="rb-copy-text">Copy Summary</button>' +
      '<p class="rb-status" id="rb-share-status" role="status" aria-live="polite"></p></section>';
    d.body.appendChild(backdrop);
    d.body.appendChild(drawer);
    drawer.querySelector('.rb-close').addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);
    drawer.querySelector('#rb-clear').addEventListener('click', function () { write([]); shared = null; render(); });
    drawer.querySelector('#rb-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-rb-remove]');
      if (b) remove(b.getAttribute('data-rb-remove'));
    });
    drawer.querySelector('#rb-email-form').addEventListener('submit', sendEmail);
    drawer.querySelector('#rb-share').addEventListener('click', shareNative);
    drawer.querySelector('#rb-copy-link').addEventListener('click', function () { copy(drawer.querySelector('#rb-link'), 'Link copied.'); });
    drawer.querySelector('#rb-copy-text').addEventListener('click', function () { copy(drawer.querySelector('#rb-text'), 'Summary copied.'); });
    drawer.querySelector('#rb-keep-shared').addEventListener('click', function () {
      if (shared) { shared.forEach(save); shared = null; render(); }
    });
    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        var f = [].slice.call(drawer.querySelectorAll('button, input:not(.rb-hp), textarea, a')).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  var shared = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function absUrl(u) { if (!u) return ''; if (/^https?:\/\//i.test(u)) return u; return 'https://plan2photo.com' + (u.charAt(0) === '/' ? u : '/' + u); }
  function currentItems() { return shared || read(); }

  function b64e(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    var bin = atob(str), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function shareUrl(items) {
    var compact = items.map(function (x) { return [x.name, x.room || '', x.roomUrl || x.link || '', x.vendor || '', x.thumb || '']; });
    return 'https://plan2photo.com/?bag=' + b64e(JSON.stringify(compact));
  }
  function tr(s) { try { return window.P2PI18N && window.P2PI18N.tr ? window.P2PI18N.tr(s) : s; } catch (e) { return s; } }
  function summary(items) {
    var lines = [tr('My Plan2Photo™ Room Bag (Spec List):')];
    items.forEach(function (x, i) {
      lines.push((i + 1) + '. ' + tr(x.name) + (x.room ? ' — ' + tr(x.room) : '') + ' — ' + tr(x.price && /^\$/.test(x.price) ? SOON : (x.price || SOON)) + ' — ' + absUrl(x.link || x.roomUrl));
    });
    if (!items.length) lines.push(tr('(No items saved yet.)'));
    lines.push(tr('Shared from Plan2Photo™. A free saved spec list: no checkout, no payments.'));
    return lines.join('\n');
  }
  function render() {
    if (!drawer) return;
    var items = currentItems();
    var list = drawer.querySelector('#rb-list');
    drawer.querySelector('#rb-shared').hidden = !shared;
    if (!items.length) {
      list.innerHTML = '<li class="rb-empty">Your Room Bag is empty. Use “Save to Room Bag” beside any piece on a shoppable room page.</li>';
    } else {
      list.innerHTML = items.map(function (x) {
        var thumb = x.thumb ? '<img class="rb-thumb" src="' + esc(x.thumb) + '" alt="" width="64" height="44" loading="lazy" decoding="async">' : '<span class="rb-thumb rb-thumb-empty" aria-hidden="true"></span>';
        return '<li class="rb-item">' + thumb + '<div class="rb-info"><a class="rb-name" href="' + esc(x.link || x.roomUrl || '/') + '">' + esc(x.name) + '</a>' +
          '<span class="rb-meta">' + (x.room ? '<span class="rb-room">' + esc(x.room) + '</span>' : '') + (x.vendor ? (x.room ? ' · ' : '') + '<span class="rb-vendor">' + esc(x.vendor) + '</span>' : '') + '</span>' +
          '<span class="rb-price">' + esc(x.price && /^\$/.test(x.price) ? SOON : (x.price || SOON)) + '</span></div>' +
          (shared ? '' : '<button type="button" class="rb-remove" data-rb-remove="' + esc(x.id) + '" aria-label="Remove ' + esc(x.name) + '">Remove</button>') + '</li>';
      }).join('');
    }
    drawer.querySelector('#rb-link').value = items.length ? shareUrl(items) : '';
    drawer.querySelector('#rb-text').value = summary(items);
    drawer.querySelector('#rb-clear').hidden = !!shared;
  }
  function openDrawer() {
    build();
    lastFocus = d.activeElement;
    render();
    backdrop.hidden = false;
    drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('open'); backdrop.classList.add('open'); });
    d.body.classList.add('rb-locked');
    drawer.querySelector('.rb-close').focus();
  }
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('open'); backdrop.classList.remove('open');
    drawer.hidden = true; backdrop.hidden = true;
    d.body.classList.remove('rb-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function copy(el, msg) {
    var st = drawer.querySelector('#rb-share-status');
    function done() { st.textContent = msg; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, function () { el.select(); try { d.execCommand('copy'); } catch (e) {} done(); });
    else { el.select(); try { d.execCommand('copy'); } catch (e) {} done(); }
  }
  function shareNative() {
    var items = currentItems();
    var st = drawer.querySelector('#rb-share-status');
    if (!items.length) { st.textContent = 'Save at least one item to your Room Bag first.'; return; }
    var url = shareUrl(items);
    if (navigator.share) {
      navigator.share({ title: 'My Plan2Photo™ Room Bag', text: summary(items), url: url }).then(function () { st.textContent = 'Shared.'; }, function () { st.textContent = 'You can copy the link or summary below instead.'; });
    } else {
      drawer.querySelector('#rb-link').focus(); drawer.querySelector('#rb-link').select();
      st.textContent = 'Copy the link or the summary below to text or share your list.';
    }
  }
  function sendEmail(e) {
    e.preventDefault();
    var f = e.target, st = drawer.querySelector('#rb-email-status'), btn = drawer.querySelector('#rb-email-send');
    var items = currentItems();
    var to = f.to.value.trim();
    if (!items.length) { st.textContent = 'Save at least one item to your Room Bag first.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) { st.textContent = 'Please enter a valid email address.'; f.to.focus(); return; }
    btn.disabled = true; st.textContent = 'Sending…';
    fetch('/api/room-bag/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      to: to, note: f.note.value.trim().slice(0, 500), website: f.website.value,
      items: items.map(function (x) { return { name: x.name, room: x.room || '', vendor: x.vendor || '', link: absUrl(x.link || x.roomUrl) }; })
    }) }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j.ok) { st.textContent = 'Your Room Bag list was emailed to ' + to + '.'; return; }
        if (res.j && res.j.fallback) {
          st.textContent = res.j.message || 'Email sending is not available right now. Use Text / Share Link or Copy Summary instead.';
          return;
        }
        st.textContent = (res.j && res.j.error) || 'Could not send. Please try again.';
      })
      .catch(function () { st.textContent = 'Could not send. Please check your connection and try again.'; })
      .finally(function () { btn.disabled = false; });
  }

  /* Save buttons and openers */
  function flash(btn, text) {
    var orig = btn.getAttribute('data-orig') || btn.textContent;
    btn.setAttribute('data-orig', orig);
    btn.textContent = text;
    setTimeout(function () { btn.textContent = orig; }, 1800);
  }
  d.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var opener = e.target.closest('[data-room-bag-open]');
    if (opener) { e.preventDefault(); shared = null; openDrawer(); return; }
    var sb = e.target.closest('[data-rb-save]');
    if (sb) { if (save(itemFromWic(sb.getAttribute('data-rb-save')))) flash(sb, 'Saved to Room Bag ✓'); return; }
    var sa = e.target.closest('[data-rb-save-active]');
    if (sa) { var id = activeWicId(); if (id && save(itemFromWic(id))) flash(sa, 'Saved to Room Bag ✓'); return; }
    var sc = e.target.closest('[data-rb-save-card]');
    if (sc) {
      var card = d.querySelector('#shoppable .shop-card[data-item="' + sc.getAttribute('data-rb-save-card') + '"]');
      if (card && save({ id: '/#shoppable-' + card.getAttribute('data-item'), name: clean(card.getAttribute('data-name')), room: 'Sample Shoppable Kitchen', roomUrl: '/#shoppable', thumb: '/img/int-kitchen.jpg?v=20261216', vendor: clean(card.getAttribute('data-partner'), 80), price: SOON, link: '/#shoppable' })) flash(sc, 'Saved to Room Bag ✓');
    }
  });
  /* Show the callout Save button once a piece is chosen; add Save buttons to homepage shop cards. */
  var calloutSave = d.getElementById('wic-callout-save');
  if (calloutSave) {
    var sync = function () { calloutSave.hidden = !activeWicId(); };
    d.addEventListener('click', function () { setTimeout(sync, 0); });
    sync();
  }
  [].slice.call(d.querySelectorAll('#shoppable .shop-card[data-item]')).forEach(function (card) {
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'rb-save shop-card-save';
    b.setAttribute('data-rb-save-card', card.getAttribute('data-item'));
    b.textContent = 'Save to Room Bag';
    var cell = d.createElement('div');
    cell.className = 'shop-card-cell';
    card.parentNode.insertBefore(cell, card);
    cell.appendChild(card);
    cell.appendChild(b);
  });

  /* Shared link ?bag= */
  function loadShared() {
    var q;
    try { q = new URLSearchParams(location.search).get('bag'); } catch (e) { q = null; }
    if (!q) return;
    try {
      var arr = JSON.parse(b64d(q));
      if (!Array.isArray(arr)) return;
      shared = arr.slice(0, 60).filter(function (a) { return Array.isArray(a) && a[0]; }).map(function (a, i) {
        var roomUrl = clean(a[2], 200);
        if (roomUrl && roomUrl.charAt(0) !== '/' ) roomUrl = '/';
        var thumb = clean(a[4], 200); if (thumb && thumb.charAt(0) !== '/') thumb = '';
        return { id: 'shared-' + i, name: clean(a[0]), room: clean(a[1], 80), roomUrl: roomUrl, link: roomUrl, vendor: clean(a[3], 80), thumb: thumb, price: SOON };
      });
      if (shared.length) openDrawer(); else shared = null;
    } catch (e) { shared = null; }
  }
  updateCounts();
  loadShared();
  window.addEventListener('storage', function (e) { if (e.key === KEY) { updateCounts(); render(); } });
  window.addEventListener('p2p:lang', function () { render(); }); // PPD-132: refresh the plain-text summary in the chosen language
  window.P2PRoomBag = { read: read, save: save, shareUrl: shareUrl, summary: summary, open: openDrawer };
})();
