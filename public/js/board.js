// Plan2Photo™ visual browse board. Photography stays quiet; a small circle pin
// shows the piece and price, and clicking that pin saves it to My Room Board.
(function () {
  var KEY = 'p2p_room_board_v1';
  var APP = (window.P2P_TRY_URL || 'https://app.plan2photo.com');
  var CATS = ['All', 'Living & Salon', 'Lighting & Chandeliers', "Chef's Kitchen", 'Primary Bath', 'Dining & Entertaining', 'Outdoor & Pool House', 'Wine Cellar & Home Bar'];
  var TIERS = [
    { id: 'all', label: 'All' },
    { id: 'signature', label: 'Signature under $10k' },
    { id: 'atelier', label: 'Atelier $10k–$25k' },
    { id: 'estate', label: 'Estate $25k–$95k' }
  ];
  var catalog = [];
  var ids = load();
  var modalItem = null;
  var drawerOpen = false;
  var lastFocus = null;

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : [];
    } catch (e) { return []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {} }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function tierOf(price) {
    if (price >= 25000) return 'estate';
    if (price >= 10000) return 'atelier';
    return 'signature';
  }
  function tierLabel(id) {
    for (var i = 0; i < TIERS.length; i++) if (TIERS[i].id === id) return TIERS[i].label;
    return id;
  }
  function byId(id) {
    for (var i = 0; i < catalog.length; i++) if (catalog[i].id === id) return catalog[i];
    return null;
  }
  function has(id) { return ids.indexOf(id) !== -1; }
  function imgUrl(photo, w) {
    if (photo.indexOf('https://') === 0) {
      return /[?&]w=\d+/.test(photo) ? photo.replace(/([?&]w=)\d+/, '$1' + w) : photo;
    }
    return 'https://images.unsplash.com/photo-' + photo + '?auto=format&fit=crop&w=' + w + '&q=80';
  }
  function pinLabel(item, on) {
    var price = money(item.price);
    return on
      ? item.name + ', ' + price + '. On your Shopping List. Activate to remove.'
      : item.name + ', ' + price + '. Activate to add to your Shopping List.';
  }

  var live = document.createElement('p');
  live.className = 'sr-only';
  live.setAttribute('role', 'status');
  document.body.appendChild(live);

  var backdrop = document.createElement('div');
  backdrop.className = 'board-backdrop';
  backdrop.hidden = true;
  document.body.appendChild(backdrop);

  var pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'board-pill';
  pill.setAttribute('aria-controls', 'board-drawer');
  pill.setAttribute('aria-expanded', 'false');
  pill.innerHTML = '<span class="board-pill-kicker">Shopping List</span> <span class="board-pill-count"></span>';
  document.body.appendChild(pill);

  var drawer = document.createElement('aside');
  drawer.className = 'board-drawer';
  drawer.id = 'board-drawer';
  drawer.hidden = true;
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'board-drawer-title');
  drawer.innerHTML =
    '<div class="board-drawer-head"><p class="eyebrow">My Room Board</p><h2 id="board-drawer-title">Shopping List</h2>' +
    '<button type="button" class="board-drawer-close" aria-label="Close Shopping List">Close</button></div>' +
    '<div class="board-drawer-body" id="board-drawer-body"></div>' +
    '<div class="board-drawer-foot"><p class="board-budget"><span>Combined budget estimate</span><strong id="board-budget"></strong></p>' +
    '<a class="btn primary" id="board-app" href="' + APP + '">Bring These Pieces Into Your Rendering</a>' +
    '<p class="caption">Estimates for planning a Plan2Photo™ rendering. Plan2Photo™ holds no inventory and does not sell these pieces. Representative luxury pricing — partner catalog onboarding in progress.</p></div>';
  document.body.appendChild(drawer);

  var dlg = document.createElement('dialog');
  dlg.className = 'piece';
  dlg.innerHTML =
    '<div class="piece-sheet"><button type="button" class="piece-close" aria-label="Close piece">Close</button>' +
    '<div class="piece-media"><img alt="" referrerpolicy="no-referrer"><div class="piece-pin-slot"></div></div>' +
    '<div class="piece-copy"><p class="eyebrow piece-cat"></p><h2 class="piece-name"></h2><p class="piece-price"></p>' +
    '<p class="piece-atelier"></p><p class="piece-notes"></p><p class="piece-dims"></p><p class="piece-tier"></p>' +
    '<button type="button" class="piece-add"></button><p class="caption">Planning estimate for a Plan2Photo™ rendering. Plan2Photo™ holds no inventory and does not sell this piece. Representative luxury pricing — partner catalog onboarding in progress.</p></div></div>';
  document.body.appendChild(dlg);

  function makePin(item, extra) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pin ' + extra;
    b.dataset.id = item.id;
    b.dataset.name = item.name;
    b.dataset.price = String(item.price);
    var dot = document.createElement('span');
    dot.className = 'pin-dot';
    dot.setAttribute('aria-hidden', 'true');
    b.appendChild(dot);
    return b;
  }

  function renderCard(item, eager) {
    var card = document.createElement('article');
    card.className = 'board-card';
    card.style.setProperty('--ratio', item.aspect || '3/4');
    card.dataset.id = item.id;
    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'board-open';
    open.dataset.id = item.id;
    open.setAttribute('aria-label', 'View ' + item.name);
    var img = document.createElement('img');
    img.src = imgUrl(item.photo, 1400);
    img.alt = item.alt || item.name;
    img.decoding = 'async';
    img.loading = eager ? 'eager' : 'lazy';
    img.referrerPolicy = 'no-referrer';
    var parts = String(item.aspect || '3/4').split('/');
    var rw = Number(parts[0]) || 3, rh = Number(parts[1]) || 4;
    img.width = 800;
    img.height = Math.round(800 * rh / rw);
    open.appendChild(img);
    card.appendChild(open);
    card.appendChild(makePin(item, 'board-pin'));
    return card;
  }

  function filtered(mount) {
    var cat = mount.dataset.cat || 'All';
    var tier = mount.dataset.tier || 'all';
    var q = (mount.dataset.q || '').trim().toLowerCase();
    return catalog.filter(function (item) {
      if (cat !== 'All' && item.category !== cat) return false;
      if (tier !== 'all' && tierOf(item.price) !== tier) return false;
      if (!q) return true;
      var hay = (item.name + ' ' + item.atelier + ' ' + item.materials + ' ' + item.dimensions + ' ' + item.category).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function paintMount(mount) {
    var grid = mount.querySelector('.board-grid');
    var none = mount.querySelector('.board-none');
    var count = mount.querySelector('.board-count');
    if (!grid) return;
    var mode = mount.getAttribute('data-board');
    var list = mode === 'preview'
      ? catalog.filter(function (item) { return item.featured; }).slice(0, Number(mount.getAttribute('data-limit')) || 8)
      : filtered(mount);
    grid.replaceChildren();
    list.forEach(function (item, i) { grid.appendChild(renderCard(item, i < 2)); });
    if (none) none.hidden = list.length !== 0;
    if (count) {
      var noun = list.length === 1 ? 'piece' : 'pieces';
      count.textContent = list.length + ' ' + noun;
    }
  }

  function paintAll() {
    document.querySelectorAll('[data-board]').forEach(paintMount);
    document.querySelectorAll('.pin.board-pin, .pin.piece-pin').forEach(function (pin) {
      var item = byId(pin.dataset.id);
      if (!item) return;
      var on = has(item.id);
      pin.setAttribute('aria-pressed', on ? 'true' : 'false');
      pin.setAttribute('aria-label', pinLabel(item, on));
    });
    var add = dlg.querySelector('.piece-add');
    if (modalItem && add) {
      var on = has(modalItem.id);
      add.textContent = on ? 'Added to Shopping List ✓' : 'Add to Shopping List';
      add.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var n = ids.length;
    pill.querySelector('.board-pill-count').textContent = n + (n === 1 ? ' item' : ' items');
    pill.setAttribute('aria-label', 'Shopping List, ' + n + (n === 1 ? ' item' : ' items'));
    var body = document.getElementById('board-drawer-body');
    var total = 0;
    if (!n) {
      body.innerHTML = '<p class="board-empty">Your Shopping List is empty. Hover a photograph to see the piece and price, click the circle to add it, or open the photo to view just that item.</p>';
    } else {
      var ul = document.createElement('ul');
      ul.className = 'board-lines';
      ids.forEach(function (id) {
        var item = byId(id);
        if (!item) return;
        total += item.price;
        var li = document.createElement('li');
        var img = document.createElement('img');
        img.src = imgUrl(item.photo, 240);
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        var meta = document.createElement('div');
        var name = document.createElement('p');
        name.className = 'board-line-name';
        name.textContent = item.name;
        var price = document.createElement('p');
        price.className = 'board-line-price';
        price.textContent = money(item.price);
        var rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'board-remove';
        rm.dataset.boardRemove = item.id;
        rm.textContent = 'Remove';
        meta.appendChild(name);
        meta.appendChild(price);
        meta.appendChild(rm);
        li.appendChild(img);
        li.appendChild(meta);
        ul.appendChild(li);
      });
      body.replaceChildren(ul);
    }
    document.getElementById('board-budget').textContent = money(total);
    document.body.classList.add('has-board-pill');
  }

  function toggle(id) {
    var item = byId(id);
    if (!item) return;
    var i = ids.indexOf(id);
    if (i === -1) { ids.push(id); live.textContent = 'Added ' + item.name + ' to your Shopping List.'; }
    else { ids.splice(i, 1); live.textContent = 'Removed ' + item.name + ' from your Shopping List.'; }
    save();
    paintAll();
    if (window.p2pRefreshTip) window.p2pRefreshTip();
  }

  function openPiece(id) {
    var item = byId(id);
    if (!item || !dlg) return;
    modalItem = item;
    lastFocus = document.activeElement;
    if (window.p2pHideTip) window.p2pHideTip();
    dlg.querySelector('img').src = imgUrl(item.photo, 1800);
    dlg.querySelector('img').alt = item.alt || item.name;
    dlg.querySelector('.piece-cat').textContent = item.category;
    dlg.querySelector('.piece-name').textContent = item.name;
    dlg.querySelector('.piece-price').textContent = money(item.price);
    dlg.querySelector('.piece-atelier').textContent = item.atelier;
    dlg.querySelector('.piece-notes').textContent = item.materials;
    dlg.querySelector('.piece-dims').textContent = item.dimensions;
    dlg.querySelector('.piece-tier').textContent = tierLabel(tierOf(item.price));
    var slot = dlg.querySelector('.piece-pin-slot');
    slot.replaceChildren(makePin(item, 'piece-pin'));
    paintAll();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    dlg.querySelector('.piece-close').focus();
  }

  function closePiece() {
    if (dlg.open) dlg.close();
    modalItem = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function openDrawer() {
    drawerOpen = true;
    drawer.hidden = false;
    backdrop.hidden = false;
    pill.setAttribute('aria-expanded', 'true');
    drawer.querySelector('.board-drawer-close').focus();
  }
  function closeDrawer() {
    drawerOpen = false;
    drawer.hidden = true;
    backdrop.hidden = true;
    pill.setAttribute('aria-expanded', 'false');
    pill.focus();
  }

  function buildFull(mount) {
    if (mount.dataset.ready) return;
    mount.dataset.ready = '1';
    var preset = mount.getAttribute('data-tier');
    if (preset && preset !== 'all') mount.dataset.tier = preset;
    else mount.dataset.tier = 'all';
    mount.dataset.cat = 'All';
    mount.dataset.q = '';
    var bar = document.createElement('div');
    bar.className = 'board-bar';
    var inner = document.createElement('div');
    inner.className = 'wrap board-bar-inner';

    function group(label, buttons, key) {
      var field = document.createElement('div');
      field.className = 'board-field';
      var span = document.createElement('span');
      span.className = 'board-field-label';
      span.id = 'board-label-' + key;
      span.textContent = label;
      var picks = document.createElement('div');
      picks.className = 'board-picks';
      picks.setAttribute('role', 'group');
      picks.setAttribute('aria-labelledby', span.id);
      buttons.forEach(function (b) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = b.label;
        btn.dataset.key = key;
        btn.dataset.val = b.val;
        var current = key === 'tier' ? mount.dataset.tier : mount.dataset.cat;
        btn.setAttribute('aria-pressed', current === b.val ? 'true' : 'false');
        btn.addEventListener('click', function () {
          if (key === 'tier') mount.dataset.tier = b.val;
          else mount.dataset.cat = b.val;
          picks.querySelectorAll('button').forEach(function (x) {
            x.setAttribute('aria-pressed', x === btn ? 'true' : 'false');
          });
          paintMount(mount);
        });
        picks.appendChild(btn);
      });
      field.appendChild(span);
      field.appendChild(picks);
      return field;
    }

    inner.appendChild(group('Room', CATS.map(function (c) { return { label: c, val: c }; }), 'cat'));
    inner.appendChild(group('Price', TIERS.map(function (t) { return { label: t.label, val: t.id }; }), 'tier'));
    var searchField = document.createElement('label');
    searchField.className = 'board-field board-search-field';
    searchField.innerHTML = '<span class="board-field-label">Search</span>';
    var input = document.createElement('input');
    input.type = 'search';
    input.className = 'board-search';
    input.placeholder = 'Sofa, marble, brass';
    input.setAttribute('aria-label', 'Search pieces');
    input.addEventListener('input', function () {
      mount.dataset.q = input.value;
      paintMount(mount);
    });
    searchField.appendChild(input);
    inner.appendChild(searchField);
    bar.appendChild(inner);

    var wrap = document.createElement('div');
    wrap.className = 'wrap board-stage';
    var count = document.createElement('p');
    count.className = 'board-count';
    var grid = document.createElement('div');
    grid.className = 'board-grid';
    var none = document.createElement('p');
    none.className = 'board-none';
    none.hidden = true;
    none.textContent = 'No pieces match this room, price, or search.';
    wrap.appendChild(count);
    wrap.appendChild(grid);
    wrap.appendChild(none);
    mount.replaceChildren(bar, wrap);
  }

  function buildPreview(mount) {
    if (mount.dataset.ready) return;
    mount.dataset.ready = '1';
    var grid = document.createElement('div');
    grid.className = 'board-grid';
    mount.replaceChildren(grid);
  }

  document.addEventListener('p2p-board-toggle', function (ev) {
    if (ev.detail && ev.detail.id) toggle(ev.detail.id);
  });
  document.addEventListener('p2p-zoom', function (ev) {
    var pin = ev.detail && ev.detail.pin;
    if (pin && (pin.classList.contains('board-pin') || pin.classList.contains('piece-pin'))) openPiece(pin.dataset.id);
  });
  document.addEventListener('click', function (e) {
    var pin = e.target.closest('.board-pin, .piece-pin');
    if (pin) {
      e.preventDefault();
      e.stopPropagation();
      if (window.matchMedia('(pointer: coarse)').matches && window.p2pTipArmed !== pin) {
        if (window.p2pShowTip) window.p2pShowTip(pin);
        return;
      }
      toggle(pin.dataset.id);
      return;
    }
    var open = e.target.closest('.board-open');
    if (open) { openPiece(open.dataset.id); return; }
    if (e.target.closest('.piece-add') && modalItem) { toggle(modalItem.id); return; }
    if (e.target.closest('.piece-close')) { closePiece(); return; }
    var rm = e.target.closest('[data-board-remove]');
    if (rm) { toggle(rm.getAttribute('data-board-remove')); return; }
    if (e.target === pill || e.target.closest('.board-pill') === pill) { drawerOpen ? closeDrawer() : openDrawer(); return; }
    if (e.target.closest('.board-drawer-close') || e.target === backdrop) { closeDrawer(); }
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closePiece(); });
  dlg.addEventListener('close', function () { modalItem = null; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawerOpen) { e.preventDefault(); closeDrawer(); }
  });

  document.querySelectorAll('[data-board="full"]').forEach(buildFull);
  document.querySelectorAll('[data-board="preview"]').forEach(buildPreview);
  paintAll();

  fetch('/data/lookbook.json', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('lookbook');
    return r.json();
  }).then(function (data) {
    catalog = (data && data.items) || [];
    ids = ids.filter(function (id) { return !!byId(id); });
    save();
    paintAll();
  }).catch(function () {
    document.querySelectorAll('[data-board]').forEach(function (mount) {
      mount.innerHTML = '<p class="board-none">The collection could not be loaded. Please refresh the page.</p>';
    });
  });
})();
