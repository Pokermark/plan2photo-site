// Plan2Photo™ My Room Cart: a free planning cart for trying pieces from the Designer & Luxury Collection.
// Selections are saved in this browser (localStorage) so they carry across the collection and its price-tier pages.
// Plan2Photo™ takes no payment: each item links to the retailer's own product page and checkout.
(function () {
  var KEY = 'p2p_room_cart_v1';
  var cards = [].slice.call(document.querySelectorAll('.cat-card[data-id]'));
  if (!cards.length) return;

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return x && x.id; }) : []; }
    catch (e) { return []; }
  }
  function save(items) { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }
  var cart = load();

  function money(n) {
    var whole = Math.abs(n - Math.round(n)) < 0.005;
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inCart(id) { return cart.some(function (x) { return x.id === id; }); }

  // Card buttons
  cards.forEach(function (card) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cart-add';
    btn.dataset.id = card.dataset.id;
    card.appendChild(btn);
    btn.addEventListener('click', function () {
      var id = card.dataset.id;
      if (inCart(id)) cart = cart.filter(function (x) { return x.id !== id; });
      else {
        var link = card.querySelector('a.cat-link');
        cart.push({
          id: id,
          name: (card.querySelector('h3') || {}).textContent || 'Piece',
          price: parseFloat(card.dataset.price) || 0,
          url: link ? link.getAttribute('href') : '',
          network: link ? (link.dataset.network || '') : ''
        });
      }
      save(cart); render();
    });
  });

  // Sticky bar + drawer
  var bar = document.createElement('div');
  bar.className = 'room-cart-bar';
  bar.id = 'room-cart-bar';
  bar.hidden = true;
  bar.innerHTML = '<div class="wrap room-cart-bar-inner">' +
    '<button type="button" class="room-cart-open" id="room-cart-open" aria-expanded="false" aria-controls="room-cart-drawer">' +
    '<span class="room-cart-title">My Room Cart</span> <span class="room-cart-count" id="room-cart-count"></span></button>' +
    '<span class="room-cart-total"><span class="room-cart-total-label">Estimated Room Total</span> <strong id="room-cart-total"></strong></span>' +
    '<button type="button" class="btn light sm" id="room-cart-view" aria-controls="room-cart-drawer">View cart</button></div>';
  document.body.appendChild(bar);

  var drawer = document.createElement('aside');
  drawer.className = 'room-cart-drawer';
  drawer.id = 'room-cart-drawer';
  drawer.hidden = true;
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'false');
  drawer.setAttribute('aria-labelledby', 'room-cart-drawer-title');
  drawer.innerHTML = '<div class="room-cart-head"><h2 id="room-cart-drawer-title">My Room Cart</h2><button type="button" class="room-cart-close" id="room-cart-close" aria-label="Close My Room Cart">✕</button></div>' +
    '<p class="room-cart-note">Your combined Plan2Photo™ room planning cart — try pieces from any partner freely. When you\'re ready to buy, each item opens at the retailer\'s own checkout.</p>' +
    '<div class="room-cart-items" id="room-cart-items"></div>' +
    '<div class="room-cart-foot"><div class="room-cart-foot-total"><span>Estimated Room Total</span><strong id="room-cart-drawer-total"></strong></div>' +
    '<p class="caption">Estimate based on retailer prices checked December 18, 2026. Prices, sales tax, freight and delivery are set by each retailer and shown at its own checkout. Plan2Photo™ holds no inventory and takes no payment.</p>' +
    '<button type="button" class="shop-reset" id="room-cart-clear">Clear Cart</button></div>';
  document.body.appendChild(drawer);

  var live = document.createElement('p');
  live.className = 'sr-only'; live.id = 'room-cart-live'; live.setAttribute('role', 'status');
  document.body.appendChild(live);

  var affiliateCfg = null;
  function shopHref(item) {
    if (!affiliateCfg || !affiliateCfg.enabled) return item.url;
    var n = affiliateCfg.networks && affiliateCfg.networks[item.network];
    if (!n || !n.enabled || !n.trackingId || !n.linkTemplate) return item.url;
    return n.linkTemplate.replace('{trackingId}', encodeURIComponent(n.trackingId)).replace('{url}', encodeURIComponent(item.url));
  }

  function render() {
    var count = cart.length;
    var total = cart.reduce(function (s, x) { return s + (parseFloat(x.price) || 0); }, 0);
    bar.hidden = count === 0;
    document.body.classList.toggle('has-room-cart', count > 0);
    document.getElementById('room-cart-count').textContent = '(' + count + ' ' + (count === 1 ? 'item' : 'items') + ')';
    document.getElementById('room-cart-total').textContent = money(total);
    document.getElementById('room-cart-drawer-total').textContent = money(total);
    cards.forEach(function (card) {
      var btn = card.querySelector('.cart-add');
      var on = inCart(card.dataset.id);
      btn.textContent = on ? 'In My Room Cart ✓' : 'Add to My Room Cart';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', (on ? 'Remove from My Room Cart: ' : 'Add to My Room Cart: ') + ((card.querySelector('h3') || {}).textContent || ''));
      card.classList.toggle('in-cart', on);
    });
    var box = document.getElementById('room-cart-items');
    if (!count) {
      box.innerHTML = '<p class="caption">Your cart is empty. Use “Add to My Room Cart” on any piece.</p>';
      if (!drawer.hidden) closeDrawer();
    } else {
      box.innerHTML = '<ul class="room-cart-list">' + cart.map(function (x) {
        return '<li data-id="' + esc(x.id) + '"><div class="room-cart-line"><span class="room-cart-name">' + esc(x.name) + '</span><span class="room-cart-price">' + money(parseFloat(x.price) || 0) + '</span></div>' +
          '<div class="room-cart-actions">' + (x.url ? '<a class="room-cart-shop" href="' + esc(shopHref(x)) + '" target="_blank" rel="noopener noreferrer nofollow">Shop at retailer<span class="sr-only"> (opens the retailer&#39;s product page in a new tab)</span></a>' : '') +
          '<button type="button" class="shop-reset room-cart-remove" data-id="' + esc(x.id) + '">Remove</button></div></li>';
      }).join('') + '</ul>';
    }
    live.textContent = count ? 'My Room Cart: ' + count + ' ' + (count === 1 ? 'item' : 'items') + ', estimated room total ' + money(total) + '.' : 'My Room Cart is empty.';
  }

  function openDrawer() {
    drawer.hidden = false;
    document.getElementById('room-cart-open').setAttribute('aria-expanded', 'true');
    document.getElementById('room-cart-close').focus();
  }
  function closeDrawer() {
    drawer.hidden = true;
    document.getElementById('room-cart-open').setAttribute('aria-expanded', 'false');
  }
  document.getElementById('room-cart-open').addEventListener('click', function () { drawer.hidden ? openDrawer() : closeDrawer(); });
  document.getElementById('room-cart-view').addEventListener('click', function () { drawer.hidden ? openDrawer() : closeDrawer(); });
  document.getElementById('room-cart-close').addEventListener('click', function () { closeDrawer(); document.getElementById('room-cart-open').focus(); });
  drawer.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDrawer(); document.getElementById('room-cart-open').focus(); } });
  drawer.addEventListener('click', function (e) {
    var rm = e.target.closest('.room-cart-remove');
    if (rm) { cart = cart.filter(function (x) { return x.id !== rm.dataset.id; }); save(cart); render(); }
  });
  document.getElementById('room-cart-clear').addEventListener('click', function () { cart = []; save(cart); render(); });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { cart = load(); render(); } });

  fetch('/data/affiliate-config.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (cfg) { affiliateCfg = cfg; render(); }).catch(function () {});
  render();
})();
