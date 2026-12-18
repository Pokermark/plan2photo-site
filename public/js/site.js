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
    document.querySelectorAll('.story-room [data-item="' + id + '"]').forEach(function(el){
      if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', on ? 'true' : 'false');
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
        : '<p class="shop-empty">Your Shopping List is empty. Hover a circle to see the piece and price, then click the circle to add it.</p>';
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
      totalEl.innerHTML = '<div><span class="shop-room-total-label">Shopping List total</span><span class="shop-room-total-note">' + totalNote + '</span></div><span class="shop-room-total-amt">' + money(any ? total : 0) + ' <small>example</small></span>';
    }
    if (window.p2pRefreshTip) window.p2pRefreshTip();
    syncRoomAdd();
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
    if (statusEl) statusEl.textContent = (on ? 'Added ' : 'Removed ') + card.getAttribute('data-name') + (on ? ' to ' : ' from ') + 'your Shopping List.';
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
  var roomDlg = document.createElement('dialog');
  roomDlg.className = 'piece';
  roomDlg.id = 'room-piece';
  roomDlg.innerHTML = '<div class="piece-sheet"><button type="button" class="piece-close">Close</button>' +
    '<div class="piece-media room-crop" role="img"></div>' +
    '<div class="piece-copy"><p class="eyebrow piece-cat"></p><h2 class="piece-name"></h2><p class="piece-price"></p>' +
    '<p class="piece-atelier"></p><p class="piece-notes"></p>' +
    '<button type="button" class="piece-add"></button>' +
    '<p class="caption">Sample preview. This close-up is the piece on the rendering. Example price, not a live offer. Plan2Photo™ holds no inventory.</p></div></div>';
  document.body.appendChild(roomDlg);
  function syncRoomAdd() {
    var id = roomDlg.dataset.item;
    var btn = roomDlg.querySelector('.piece-add');
    if (!id || !btn) return;
    var card = root.querySelector('.shop-card[data-item="' + id + '"]');
    var on = card && card.getAttribute('aria-pressed') === 'true';
    btn.textContent = on ? 'Added to Shopping List ✓' : 'Add to Shopping List';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function openRoom(pin) {
    var id = pin.getAttribute('data-item');
    var card = root.querySelector('.shop-card[data-item="' + id + '"]');
    if (!card) return;
    var room = pin.closest('.shop-room') || root.querySelector('.shop-room');
    var img = room && room.querySelector('img');
    var crop = roomDlg.querySelector('.room-crop');
    var src = img ? (img.currentSrc || img.src) : '';
    if (/-800\./.test(src) && img.src) src = img.src;
    crop.style.backgroundImage = src ? 'url("' + src.replace(/"/g, '') + '")' : '';
    crop.style.backgroundSize = '320%';
    crop.style.backgroundPosition = (pin.style.left || '50%') + ' ' + (pin.style.top || '50%');
    var name = card.getAttribute('data-name') || 'Piece';
    crop.setAttribute('aria-label', 'Close-up of the ' + name + ' in this rendering');
    if (window.p2pHideTip) window.p2pHideTip();
    roomDlg.dataset.item = id;
    roomDlg.querySelector('.piece-cat').textContent = card.getAttribute('data-kind') || 'Piece';
    roomDlg.querySelector('.piece-name').textContent = name;
    roomDlg.querySelector('.piece-price').textContent = money(card.getAttribute('data-price')) + ' example';
    roomDlg.querySelector('.piece-atelier').textContent = 'Sample · ' + (card.getAttribute('data-partner') || 'example');
    roomDlg.querySelector('.piece-notes').textContent = card.getAttribute('data-blurb') || '';
    syncRoomAdd();
    if (typeof roomDlg.showModal === 'function') roomDlg.showModal();
    roomDlg.querySelector('.piece-close').focus();
  }
  roomDlg.addEventListener('click', function(e) {
    if (e.target === roomDlg || e.target.closest('.piece-close')) { if (roomDlg.open) roomDlg.close(); return; }
    if (e.target.closest('.piece-add')) toggle(roomDlg.dataset.item);
  });
  document.addEventListener('p2p-shop-toggle', function(ev) {
    if (ev.detail && ev.detail.id) toggle(ev.detail.id);
  });
  document.addEventListener('p2p-zoom', function(ev) {
    var pin = ev.detail && ev.detail.pin;
    if (pin && pin.getAttribute('data-item') && (root.contains(pin) || pin.closest('.story-room'))) openRoom(pin);
  });
  document.addEventListener('click', function(e) {
    var pin = e.target.closest('.story-room .pin');
    if (!pin) return;
    if (coarsePointer() && window.p2pTipArmed !== pin) {
      if (window.p2pShowTip) window.p2pShowTip(pin);
      return;
    }
    toggle(pin.getAttribute('data-item'));
  });
  function coarsePointer() { return window.matchMedia('(pointer: coarse)').matches; }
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
    if (pin && root.contains(pin)) {
      if (coarsePointer() && window.p2pTipArmed !== pin) {
        if (window.p2pShowTip) window.p2pShowTip(pin);
        return;
      }
      toggle(pin.getAttribute('data-item'));
      return;
    }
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
// Compact hover tag: name, price, and a close-up crop on room hotspots.
(function () {
  var tip = document.createElement('div');
  tip.id = 'p2p-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  var thumb = document.createElement('span');
  thumb.className = 'p2p-tip-thumb';
  thumb.hidden = true;
  var copy = document.createElement('span');
  copy.className = 'p2p-tip-copy';
  var nameEl = document.createElement('strong');
  nameEl.className = 'p2p-tip-name';
  var priceEl = document.createElement('span');
  priceEl.className = 'p2p-tip-price';
  copy.appendChild(nameEl);
  copy.appendChild(priceEl);
  var cues = document.createElement('span');
  cues.className = 'p2p-tip-cues';
  var addCue = document.createElement('button');
  addCue.type = 'button';
  addCue.className = 'p2p-tip-cue';
  addCue.dataset.cue = 'add';
  addCue.textContent = '+';
  var zoomCue = document.createElement('button');
  zoomCue.type = 'button';
  zoomCue.className = 'p2p-tip-cue';
  zoomCue.dataset.cue = 'zoom';
  zoomCue.textContent = '⤢';
  zoomCue.setAttribute('aria-label', 'Enlarge just this item');
  cues.appendChild(addCue);
  cues.appendChild(zoomCue);
  tip.appendChild(thumb);
  tip.appendChild(copy);
  tip.appendChild(cues);
  document.body.appendChild(tip);
  var current = null;
  function money(n) {
    var num = Number(String(n).replace(/[^0-9.]/g, ''));
    if (!isFinite(num)) return '';
    return '$' + num.toLocaleString('en-US');
  }
  function coarse() { return window.matchMedia('(pointer: coarse)').matches; }
  function clearHot() {
    document.querySelectorAll('.pin.is-hot').forEach(function (p) { p.classList.remove('is-hot'); });
    document.querySelectorAll('.board-card.is-lit').forEach(function (c) { c.classList.remove('is-lit'); });
  }
  function hide() {
    tip.hidden = true;
    clearHot();
    current = null;
    window.p2pTipArmed = null;
  }
  function meta(pin) {
    var name = pin.getAttribute('data-name') || '';
    var price = pin.getAttribute('data-price') || '';
    if (!name) {
      var id = pin.getAttribute('data-item');
      var card = id && document.querySelector('.shop-card[data-item="' + id + '"]');
      if (card) {
        name = card.getAttribute('data-name') || '';
        price = card.getAttribute('data-price') || price;
      }
    }
    if (!name) {
      var inline = pin.querySelector('.pin-tip-name');
      if (inline) name = inline.textContent || '';
      var inlinePrice = pin.querySelector('.pin-tip-price');
      if (!price && inlinePrice) price = inlinePrice.textContent || '';
    }
    return { name: name, price: price };
  }
  function pinOf(node) {
    if (!node || !node.closest) return null;
    if (node.closest('#p2p-tip')) return current;
    var pin = node.closest('.pin');
    if (pin && !pin.hidden) return pin;
    var card = node.closest('.board-card');
    if (card) return card.querySelector('.pin');
    return null;
  }
  function place(pin) {
    if (!pin || pin.hidden || !pin.isConnected) { hide(); return; }
    var info = meta(pin);
    if (!info.name) { hide(); return; }
    var host = pin.closest('dialog') || document.body;
    if (tip.parentNode !== host) host.appendChild(tip);
    nameEl.textContent = info.name;
    priceEl.textContent = info.price ? money(info.price) : '';
    var on = pin.getAttribute('aria-pressed') === 'true';
    addCue.textContent = on ? '✓' : '+';
    addCue.setAttribute('aria-label', on ? 'Remove from Shopping List' : 'Add to Shopping List');
    var room = pin.closest('.shop-room');
    var img = room && room.querySelector('img');
    if (room && img) {
      thumb.hidden = false;
      var src = img.currentSrc || img.src;
      if (/-800\./.test(src) && img.src) src = img.src;
      thumb.style.backgroundImage = 'url("' + src.replace(/"/g, '') + '")';
      thumb.style.backgroundSize = '340%';
      thumb.style.backgroundPosition = (pin.style.left || '50%') + ' ' + (pin.style.top || '50%');
      thumb.setAttribute('aria-hidden', 'true');
    } else {
      thumb.hidden = true;
      thumb.style.backgroundImage = '';
    }
    clearHot();
    pin.classList.add('is-hot');
    var card = pin.closest('.board-card');
    if (card) card.classList.add('is-lit');
    tip.hidden = false;
    var anchor = pin.querySelector('.pin-dot') || pin;
    var a = anchor.getBoundingClientRect();
    var roomBox = pin.closest('.shop-room');
    var storyBox = pin.closest('.story-room');
    var cardBox = pin.closest('.board-card');
    var bounds = roomBox ? roomBox.getBoundingClientRect() : { left: 8, top: 8, right: window.innerWidth - 8, bottom: window.innerHeight - 8 };
    var w = tip.offsetWidth, h = tip.offsetHeight, gap = 8;
    var spots;
    if (storyBox) {
      var s = storyBox.getBoundingClientRect();
      spots = [{
        l: Math.min(Math.max(s.left + 8, a.left - 8), s.right - w - 8),
        t: s.bottom - h - 8
      }];
      bounds = { left: s.left, top: s.top, right: s.right, bottom: s.bottom + 4 };
    } else if (cardBox && !roomBox) {
      var c = cardBox.getBoundingClientRect();
      var alongBottom = {
        l: Math.min(Math.max(c.left + 8, a.left - w - 10), c.right - w - 8),
        t: c.bottom - h - 8
      };
      spots = [alongBottom];
      bounds = { left: 8, top: 8, right: window.innerWidth - 8, bottom: window.innerHeight - 8 };
    } else {
      var midX = bounds.left + (bounds.right - bounds.left) * 0.55;
      var midY = bounds.top + (bounds.bottom - bounds.top) * 0.6;
      var rightSpot = { l: a.right + gap, t: a.top + a.height / 2 - h / 2 };
      var leftSpot = { l: a.left - gap - w, t: a.top + a.height / 2 - h / 2 };
      var aboveSpot = { l: a.left + a.width / 2 - w / 2, t: a.top - gap - h };
      var belowSpot = { l: a.left + a.width / 2 - w / 2, t: a.bottom + gap };
      spots = a.left > midX ? [leftSpot, rightSpot] : [rightSpot, leftSpot];
      spots.push(a.top > midY ? aboveSpot : belowSpot);
      spots.push(a.top > midY ? belowSpot : aboveSpot);
    }
    function fits(c, box) {
      return c.l >= box.left + 4 && c.t >= box.top + 4 && c.l + w <= box.right - 4 && c.t + h <= box.bottom - 4;
    }
    var chosen = null;
    for (var i = 0; i < spots.length; i++) if (fits(spots[i], bounds)) { chosen = spots[i]; break; }
    if (!chosen) {
      var view = { left: 8, top: 8, right: window.innerWidth - 8, bottom: window.innerHeight - 8 };
      for (i = 0; i < spots.length; i++) if (fits(spots[i], view)) { chosen = spots[i]; break; }
    }
    if (!chosen) chosen = spots[0];
    chosen.l = Math.min(Math.max(chosen.l, 8), window.innerWidth - 8 - w);
    chosen.t = Math.min(Math.max(chosen.t, 8), window.innerHeight - 8 - h);
    tip.style.left = Math.round(chosen.l) + 'px';
    tip.style.top = Math.round(chosen.t) + 'px';
    current = pin;
    if (!coarse()) window.p2pTipArmed = pin;
  }
  window.p2pShowTip = function (pin) { place(pin); window.p2pTipArmed = pin; };
  window.p2pHideTip = hide;
  window.p2pRefreshTip = function () {
    if (!current) return;
    if (!current.isConnected) {
      var id = current.dataset.id || current.getAttribute('data-item');
      var next = null;
      if (current.classList.contains('board-pin') && id) next = document.querySelector('.pin.board-pin[data-id="' + id + '"]');
      else if (id) next = document.querySelector('#shoppable .pin[data-item="' + id + '"]');
      if (!next) { hide(); return; }
      current = next;
    }
    place(current);
  };
  document.addEventListener('mouseover', function (e) {
    var pin = pinOf(e.target);
    if (pin) place(pin);
  });
  document.addEventListener('mouseout', function (e) {
    if (!current) return;
    var next = e.relatedTarget;
    if (next && (pinOf(next) === current || tip.contains(next))) return;
    hide();
  });
  document.addEventListener('focusin', function (e) {
    var pin = pinOf(e.target);
    if (pin) place(pin);
  });
  document.addEventListener('focusout', function (e) {
    if (!current) return;
    var next = e.relatedTarget;
    if (next && (pinOf(next) === current || tip.contains(next))) return;
    hide();
  });
  tip.addEventListener('click', function (e) {
    var cue = e.target.closest('[data-cue]');
    if (!cue || !current) return;
    e.preventDefault();
    e.stopPropagation();
    if (cue.dataset.cue === 'zoom') {
      document.dispatchEvent(new CustomEvent('p2p-zoom', { detail: { pin: current } }));
    } else if (current.classList.contains('board-pin') || current.classList.contains('piece-pin')) {
      document.dispatchEvent(new CustomEvent('p2p-board-toggle', { detail: { id: current.dataset.id } }));
    } else {
      document.dispatchEvent(new CustomEvent('p2p-shop-toggle', { detail: { id: current.getAttribute('data-item') } }));
    }
  });
  window.addEventListener('scroll', function () { if (current) place(current); }, true);
  window.addEventListener('resize', function () { if (current) place(current); });
})();
