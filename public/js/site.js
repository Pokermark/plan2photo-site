(function(){
  var mb=document.querySelector('.menu-btn'),menu=document.getElementById('menu');
  if(mb&&menu){mb.addEventListener('click',function(){var o=menu.classList.toggle('open');mb.setAttribute('aria-expanded',o?'true':'false');});}
  // before/after sliders
  document.querySelectorAll('.ba').forEach(function(ba){
    var r=ba.querySelector('input[type=range]'),bw=ba.querySelector('.before-wrap'),h=ba.querySelector('.handle'),bi=bw.querySelector('img');
    function size(){bi.style.width=ba.clientWidth+'px';}
    function upd(){bw.style.width=r.value+'%';h.style.left=r.value+'%';}
    r.addEventListener('input',upd);window.addEventListener('resize',size);size();upd();
    if('ResizeObserver' in window){new ResizeObserver(size).observe(ba);}
  });
  // gallery filter + lightbox
  var tabs=document.querySelectorAll('button[data-filter]');
  tabs.forEach(function(t){t.addEventListener('click',function(){
    tabs.forEach(function(x){x.setAttribute('aria-pressed',x===t?'true':'false');});
    var f=t.dataset.filter;
    document.querySelectorAll('.group').forEach(function(g){g.hidden=!(f==='all'||g.dataset.group===f);});
  });});
  var lb=document.getElementById('lb');
  if(lb){
    var tiles=[].slice.call(document.querySelectorAll('.tile')),idx=0,img=lb.querySelector('img'),cap=lb.querySelector('figcaption'),src=lb.querySelector('source'),last=null;
    function show(i){var vis=tiles.filter(function(t){return !t.closest('.group').hidden;});idx=(i+vis.length)%vis.length;var t=vis[idx];
      src.srcset=t.dataset.full.replace(/\.jpg$/,'.webp');img.src=t.dataset.full;img.alt=t.dataset.caption;cap.textContent=t.dataset.caption;lb._vis=vis;}
    tiles.forEach(function(t){t.addEventListener('click',function(){var vis=tiles.filter(function(x){return !x.closest('.group').hidden;});last=t;show(vis.indexOf(t));lb.showModal();});});
    lb.querySelector('.close').onclick=function(){lb.close();};
    lb.querySelector('.prev').onclick=function(){show(lb._vis.indexOf(lb._vis[idx])-1);};
    lb.querySelector('.next').onclick=function(){show(idx+1);};
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(idx-1);if(e.key==='ArrowRight')show(idx+1);});
    lb.addEventListener('click',function(e){if(e.target===lb)lb.close();});
    lb.addEventListener('close',function(){if(last)last.focus();});
  }
  // waitlist form
  var f=document.getElementById('waitlist-form');
  if(f){f.addEventListener('submit',function(e){e.preventDefault();var msg=document.getElementById('form-msg'),btn=f.querySelector('button[type=submit]');
    var data={name:f.name.value.trim(),email:f.email.value.trim(),role:f.role.value,message:f.message.value.trim(),website:f.website.value};
    msg.hidden=true;btn.disabled=true;btn.textContent='Sending…';
    fetch('/api/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};});})
      .then(function(res){msg.hidden=false;if(res.ok){msg.className='form-msg ok';msg.textContent='Thank you! You’re on the waiting list. We’ll let you know when full-resolution Plan2Photo™ renders are available to everyone.';f.reset();}
        else{msg.className='form-msg err';msg.textContent=res.j.error||'Something went wrong. Please try again.';}})
      .catch(function(){msg.hidden=false;msg.className='form-msg err';msg.textContent='Could not send. Please check your connection and try again.';})
      .finally(function(){btn.disabled=false;btn.textContent='Join the waiting list';});
  });}
})();
// "Try it free" buttons: destination comes from one config value (js/config.js)
(function(){
  var url = window.P2P_TRY_URL || 'https://app.plan2photo.com';
  document.querySelectorAll('[data-try]').forEach(function(a){ a.setAttribute('href', url); });
})();
// Sample shoppable room: store pills, price tiers, pins, and My Room Shopping List.
(function(){
  var root = document.getElementById('shoppable');
  if (!root) return;
  var listEl = document.getElementById('shop-list-body');
  var totalEl = document.getElementById('shop-room-total');
  var countEl = document.getElementById('shop-count');
  var noneEl = document.getElementById('shop-none');
  var statusEl = document.getElementById('shop-status');
  var store = 'all';
  var tiers = [];
  var hotspotsHidden = false;
  var pinToggle = document.getElementById('pin-toggle');
  var partnerOrder = ['Designer Furniture Partner', 'Kitchen & Bath Partner', 'Lighting Partner', 'Finishes Partner'];
  var partnerStore = {
    'Designer Furniture Partner': 'furniture',
    'Kitchen & Bath Partner': 'kitchen',
    'Lighting Partner': 'lighting',
    'Finishes Partner': 'finishes'
  };
  function cards() { return [].slice.call(root.querySelectorAll('.shop-card')); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function matches(el) {
    var okStore = store === 'all' || el.getAttribute('data-store') === store;
    var okTier = !tiers.length || tiers.indexOf(el.getAttribute('data-tier')) !== -1;
    return okStore && okTier;
  }
  // Keep each hotspot tooltip inside the rendering, above the dot, or below/beside when the dot is near an edge.
  function placePinTip(pin) {
    var room = pin.closest('.shop-room');
    var tip = pin.querySelector('.pin-tip');
    if (!room || !tip || pin.hidden) return;
    var pad = 8;
    var gap = 12;
    tip.style.maxWidth = '';
    tip.style.left = '50%';
    tip.style.right = 'auto';
    tip.style.transform = 'translateX(-50%)';
    tip.style.top = 'auto';
    tip.style.bottom = '';
    var roomRect = room.getBoundingClientRect();
    var pinRect = pin.getBoundingClientRect();
    if (roomRect.width < 2 || roomRect.height < 2) return;
    var maxW = Math.max(96, roomRect.width - pad * 2);
    if (tip.offsetWidth > maxW) tip.style.maxWidth = maxW + 'px';
    var tipW = tip.offsetWidth;
    var tipH = tip.offsetHeight;
    var arrow = 6;
    var need = tipH + gap + arrow;
    var spaceAbove = pinRect.top - roomRect.top;
    var spaceBelow = roomRect.bottom - pinRect.bottom;
    var below = spaceAbove < need && spaceBelow > spaceAbove;
    pin.classList.toggle('tip-below', below);
    var pinCenter = pinRect.left + pinRect.width / 2;
    var idealLeft = pinCenter - tipW / 2;
    var minLeft = roomRect.left + pad;
    var maxLeft = roomRect.right - pad - tipW;
    if (maxLeft < minLeft) maxLeft = minLeft;
    var clampedLeft = Math.min(Math.max(idealLeft, minLeft), maxLeft);
    tip.style.left = (clampedLeft - pinRect.left) + 'px';
    tip.style.transform = 'none';
    var arrowX = pinCenter - clampedLeft;
    arrowX = Math.max(14, Math.min(tipW - 14, arrowX));
    tip.style.setProperty('--tip-arrow', arrowX + 'px');
    if (below) {
      tip.style.top = (pinRect.height + gap) + 'px';
      tip.style.bottom = 'auto';
    } else {
      tip.style.top = 'auto';
      tip.style.bottom = (pinRect.height + gap) + 'px';
    }
    var tipRect = tip.getBoundingClientRect();
    var dx = 0;
    if (tipRect.left < roomRect.left + pad) dx = (roomRect.left + pad) - tipRect.left;
    else if (tipRect.right > roomRect.right - pad) dx = (roomRect.right - pad) - tipRect.right;
    if (dx) {
      clampedLeft += dx;
      tip.style.left = (clampedLeft - pinRect.left) + 'px';
      arrowX = Math.max(14, Math.min(tipW - 14, pinCenter - clampedLeft));
      tip.style.setProperty('--tip-arrow', arrowX + 'px');
    }
  }
  function placePinTips() {
    root.querySelectorAll('.pin').forEach(placePinTip);
  }
  function setPressed(id, on) {
    root.querySelectorAll('[data-item="' + id + '"]').forEach(function(el){
      if (!el.hasAttribute('aria-pressed')) return;
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      var toggle = el.querySelector('.shop-toggle');
      if (toggle) toggle.textContent = on ? 'Remove' : 'Add';
    });
  }
  function render() {
    var all = cards();
    var shown = 0;
    all.forEach(function(card){
      var on = matches(card);
      card.hidden = !on;
      if (on) shown++;
    });
    root.querySelectorAll('.pin').forEach(function(pin){ pin.hidden = hotspotsHidden || !matches(pin); });
    if (pinToggle) {
      pinToggle.setAttribute('aria-pressed', hotspotsHidden ? 'true' : 'false');
      pinToggle.textContent = hotspotsHidden ? 'Show hotspots' : 'Hide hotspots';
    }
    if (noneEl) noneEl.hidden = shown !== 0;
    var selected = all.filter(function(card){ return card.getAttribute('aria-pressed') === 'true'; });
    var visible = selected.filter(matches);
    var groups = {};
    visible.forEach(function(card){
      var partner = card.getAttribute('data-partner');
      (groups[partner] || (groups[partner] = [])).push(card);
    });
    var html = '';
    var total = 0;
    var any = false;
    partnerOrder.forEach(function(partner){
      var items = groups[partner];
      if (!items || !items.length) return;
      any = true;
      var sub = 0;
      var storeKey = partnerStore[partner] || 'furniture';
      html += '<div class="shop-group"><h4><span class="store-dot" data-store="' + storeKey + '" aria-hidden="true"></span><span>' + esc(partner) + '</span></h4><p class="shop-partner-note">Example partner</p><ul class="shop-lines">';
      items.forEach(function(card){
        var price = Number(card.getAttribute('data-price'));
        sub += price;
        html += '<li><div><span class="shop-line-name">' + esc(card.getAttribute('data-name')) + '</span><span class="shop-line-kind">' + esc(card.getAttribute('data-kind')) + ' · example</span></div><div class="shop-line-end"><span>' + money(price) + ' <small>example</small></span><div><button type="button" class="shop-remove" data-remove="' + esc(card.getAttribute('data-item')) + '">Remove</button></div></div></li>';
      });
      total += sub;
      html += '</ul><p class="shop-sub"><span>Example subtotal</span><span>' + money(sub) + '</span></p></div>';
    });
    if (!any) {
      html = selected.length
        ? '<p class="shop-empty">No selected sample items match this store and price filter. Your other picks stay saved. <button type="button" class="shop-reset">Show all sample items</button></p>'
        : '<p class="shop-empty">Your list is empty. Click a circle on the rendering, or a sample piece, to add it.</p>';
    } else {
      var hiddenCount = selected.length - visible.length;
      html += '<p class="shop-total"><span><strong>Estimated Room Total</strong> <small>example</small></span><span>' + money(total) + '</span></p>';
      html += '<p class="shop-disclaimer">Sample interactive preview. Example pieces and prices, so you can see how a Plan2Photo™ rendering is shopped. Not a live catalog.</p>';
      if (hiddenCount) html += '<p class="shop-disclaimer">' + hiddenCount + (hiddenCount === 1 ? ' other selected sample item is' : ' other selected sample items are') + ' hidden by this filter and ' + (hiddenCount === 1 ? 'stays' : 'stay') + ' on your list. <button type="button" class="shop-reset">Show all sample items</button></p>';
    }
    listEl.innerHTML = html;
    placePinTips();
    if (totalEl) {
      var totalNote = 'Example pricing';
      if (!selected.length) totalNote += ' · nothing selected';
      else if (!any) totalNote += ' · no selected items match this filter';
      totalEl.innerHTML = '<div><span class="shop-room-total-label">Estimated Room Total</span><span class="shop-room-total-note">' + totalNote + '</span></div><span class="shop-room-total-amt">' + money(any ? total : 0) + ' <small>example</small></span>';
    }
    var storeBtn = root.querySelector('.shop-stores button[aria-pressed="true"]');
    var storeNote = storeBtn ? storeBtn.textContent.replace(/\s+/g, ' ').trim() : 'All Stores';
    var tierNote = tiers.length ? 'Price filter on' : 'All example prices';
    if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + all.length + ' sample items. ' + storeNote + '. ' + tierNote + '. ' + visible.length + ' shown in My Room Shopping List.';
  }
  function toggle(id) {
    var card = root.querySelector('.shop-card[data-item="' + id + '"]');
    if (!card) return;
    var on = card.getAttribute('aria-pressed') !== 'true';
    setPressed(id, on);
    if (statusEl) statusEl.textContent = (on ? 'Added ' : 'Removed ') + card.getAttribute('data-name') + (on ? ' to ' : ' from ') + 'My Room Shopping List.';
    render();
  }
  function resetFilters() {
    store = 'all';
    tiers = [];
    root.querySelectorAll('.shop-stores button').forEach(function(b){
      b.setAttribute('aria-pressed', b.getAttribute('data-store') === 'all' ? 'true' : 'false');
    });
    root.querySelectorAll('.shop-tiers button').forEach(function(b){ b.setAttribute('aria-pressed', 'false'); });
    if (statusEl) statusEl.textContent = 'Showing all sample stores and example prices.';
    render();
  }
  root.addEventListener('click', function(e){
    if (e.target.closest('.shop-reset')) { resetFilters(); return; }
    var rm = e.target.closest('[data-remove]');
    if (rm) { toggle(rm.getAttribute('data-remove')); return; }
    var checkout = e.target.closest('[data-checkout]');
    if (checkout) {
      var note = checkout.nextElementSibling;
      if (!note) return;
      var open = note.hasAttribute('hidden');
      note.hidden = !open;
      checkout.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    if (e.target.closest('#pin-toggle')) {
      hotspotsHidden = !hotspotsHidden;
      if (statusEl) statusEl.textContent = hotspotsHidden ? 'Hotspots hidden on the rendering. The item list is unchanged.' : 'Hotspots shown on the rendering for the current store and price filters.';
      render();
      return;
    }
    var pin = e.target.closest('.pin');
    if (pin && root.contains(pin)) { toggle(pin.getAttribute('data-item')); return; }
    var card = e.target.closest('.shop-card');
    if (card) { toggle(card.getAttribute('data-item')); return; }
    var storeBtn = e.target.closest('.shop-stores button');
    if (storeBtn) {
      store = storeBtn.getAttribute('data-store');
      root.querySelectorAll('.shop-stores button').forEach(function(b){
        b.setAttribute('aria-pressed', b === storeBtn ? 'true' : 'false');
      });
      render();
      return;
    }
    var tierBtn = e.target.closest('.shop-tiers button');
    if (tierBtn) {
      var tier = tierBtn.getAttribute('data-tier');
      var idx = tiers.indexOf(tier);
      if (idx === -1) tiers.push(tier); else tiers.splice(idx, 1);
      tierBtn.setAttribute('aria-pressed', idx === -1 ? 'true' : 'false');
      render();
    }
  });
  root.addEventListener('mouseover', function(e) {
    var pin = e.target.closest('.pin');
    if (pin && root.contains(pin)) placePinTip(pin);
  });
  root.addEventListener('focusin', function(e) {
    var pin = e.target.closest('.pin');
    if (pin && root.contains(pin)) placePinTip(pin);
  });
  window.addEventListener('resize', placePinTips);
  window.addEventListener('load', placePinTips);
  var roomEl = root.querySelector('.shop-room');
  if (roomEl && 'ResizeObserver' in window) new ResizeObserver(placePinTips).observe(roomEl);
  render();
})();
// Circle hotspots: a fixed tooltip so the name and price are never clipped by the photo.
(function () {
  var tip = document.createElement('div');
  tip.id = 'p2p-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  var nameEl = document.createElement('strong');
  var priceEl = document.createElement('span');
  tip.appendChild(nameEl);
  tip.appendChild(priceEl);
  document.body.appendChild(tip);
  var current = null;
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function hide() { tip.hidden = true; current = null; }
  function pinOf(t) { return t && t.closest ? t.closest('.pin') : null; }
  function place(pin) {
    if (!pin || pin.hidden || !pin.isConnected) { hide(); return; }
    var name = pin.getAttribute('data-name') || '';
    var price = pin.getAttribute('data-price');
    if (!name) { hide(); return; }
    var host = pin.closest('dialog') || document.body;
    if (tip.parentNode !== host) host.appendChild(tip);
    nameEl.textContent = name;
    priceEl.textContent = price ? money(price) : '';
    tip.hidden = false;
    var anchor = pin.querySelector('.pin-dot') || pin;
    var r = anchor.getBoundingClientRect();
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = r.left + r.width / 2 - w / 2;
    var top = r.top - h - 10;
    if (top < 8) top = r.bottom + 10;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 10);
    if (left < 8) left = 8;
    if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - 8 - w);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    current = pin;
  }
  document.addEventListener('mouseover', function (e) {
    var pin = pinOf(e.target);
    if (pin) place(pin);
  });
  document.addEventListener('mouseout', function (e) {
    var pin = pinOf(e.target);
    if (!pin || pin !== current) return;
    if (e.relatedTarget && pin.contains(e.relatedTarget)) return;
    hide();
  });
  document.addEventListener('focusin', function (e) {
    var pin = pinOf(e.target);
    if (pin) place(pin);
  });
  document.addEventListener('focusout', function (e) {
    var pin = pinOf(e.target);
    if (pin && pin === current) hide();
  });
  window.addEventListener('scroll', function () { if (current) place(current); }, true);
  window.addEventListener('resize', function () { if (current) place(current); });
})();
