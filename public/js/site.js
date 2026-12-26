(function(){
  var mb=document.querySelector('.menu-btn'),menu=document.getElementById('menu');
  if(mb&&menu){mb.addEventListener('click',function(){var o=menu.classList.toggle('open');mb.setAttribute('aria-expanded',o?'true':'false');});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&menu.classList.contains('open')){menu.classList.remove('open');mb.setAttribute('aria-expanded','false');mb.focus();}});
  }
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
    function tileShown(t){var g=t.closest('.group');return !g||!g.hidden;}
    function show(i){var vis=tiles.filter(tileShown);idx=(i+vis.length)%vis.length;var t=vis[idx];
      src.srcset=t.dataset.full.replace(/\.jpe?g(?=\?|$)/i,'.webp');img.src=t.dataset.full;img.alt=t.dataset.caption;cap.textContent=t.dataset.caption;lb._vis=vis;}
    tiles.forEach(function(t){t.addEventListener('click',function(){var vis=tiles.filter(tileShown);last=t;show(vis.indexOf(t));lb.showModal();});});
    lb.querySelector('.close').onclick=function(){lb.close();};
    lb.querySelector('.prev').onclick=function(){show(lb._vis.indexOf(lb._vis[idx])-1);};
    lb.querySelector('.next').onclick=function(){show(idx+1);};
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(idx-1);if(e.key==='ArrowRight')show(idx+1);});
    lb.addEventListener('click',function(e){if(e.target===lb)lb.close();});
    lb.addEventListener('close',function(){if(last)last.focus();});
  }
  // waitlist form
  var f=document.getElementById('waitlist-form');
  // plan buttons on the pricing page: carry the chosen plan into the message box (never replaces what someone typed)
  if(f){var filled='';document.querySelectorAll('[data-plan]').forEach(function(a){a.addEventListener('click',function(){
    var tr=window.P2PI18N?window.P2PI18N.tr:function(s){return s;};
    if(f.message.value&&f.message.value!==filled)return;
    filled=tr('I am interested in:')+' '+a.getAttribute('data-plan');f.message.value=filled;});});}
  if(f){f.addEventListener('submit',function(e){e.preventDefault();var msg=document.getElementById('form-msg'),btn=f.querySelector('button[type=submit]');
    var data={name:f.name.value.trim(),email:f.email.value.trim(),role:f.role.value,message:f.message.value.trim(),website:f.website.value};
    // PPD-127: plain-English checks before anything is sent (the page's own Spanish dictionary translates these messages).
    [f.name,f.email,f.role].forEach(function(el){el.removeAttribute('aria-invalid');});
    var bad=!data.name?[f.name,'Please enter your name.']:!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)?[f.email,'Please enter a valid email address.']:!data.role?[f.role,'Please choose your role.']:null;
    if(bad){msg.hidden=false;msg.className='form-msg err';msg.textContent=bad[1];bad[0].setAttribute('aria-invalid','true');if(!bad[0].getAttribute('aria-describedby'))bad[0].setAttribute('aria-describedby','form-msg');try{bad[0].focus();}catch(x){}return;}
    if(/[?&]dry-run=1/.test(location.search))data.dryRun=true; // practice check: the server validates and saves nothing
    msg.hidden=true;btn.disabled=true;btn.textContent='Sending…';
    fetch('/api/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};});})
      .then(function(res){msg.hidden=false;if(res.ok){msg.className='form-msg ok';msg.textContent='Thank you! You’re on the waiting list. We’ll let you know when full-resolution Plan2Photo™ renders are available to everyone.';f.reset();}
        else{msg.className='form-msg err';msg.textContent=res.j.error||'Something went wrong. Please try again.';}})
      .catch(function(){msg.hidden=false;msg.className='form-msg err';msg.textContent='Could not send. Please check your connection and try again.';})
      .finally(function(){btn.disabled=false;btn.textContent='Join the waiting list';});
  });}
})();
// App buttons: destinations come from js/config.js. HTML hrefs match, so the
// links work before this script runs.
(function(){
  var tryUrl = window.P2P_TRY_URL || 'https://plan2photo-app-production.up.railway.app/try';
  var signInUrl = window.P2P_SIGNIN_URL || 'https://plan2photo-app-production.up.railway.app/signin';
  document.querySelectorAll('[data-try]').forEach(function(a){ a.setAttribute('href', tryUrl); });
  document.querySelectorAll('[data-signin]').forEach(function(a){ a.setAttribute('href', signInUrl); });
})();
(function(){
  var status = document.getElementById('copy-status');
  document.querySelectorAll('.copy-prompt').forEach(function(btn){
    btn.addEventListener('click', function(){
      var target = document.getElementById(btn.getAttribute('data-copy-target') || '');
      var text = target ? target.textContent.trim() : '';
      if (!text) return;
      function done(ok){
        btn.textContent = ok ? 'Copied' : 'Select and copy';
        if (status) status.textContent = ok ? 'Wording copied. You can paste it to the Plan2Photo™ Assistant.' : 'Could not copy. Please select the wording and copy it yourself.';
        window.setTimeout(function(){ btn.textContent = 'Copy this wording'; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function(){ done(true); }).catch(function(){ done(false); });
      } else {
        done(false);
      }
    });
  });
})();
// Sample shoppable room: category filters, pins, and My Room Shopping List. No product prices.
(function(){
  var root = document.getElementById('shoppable');
  if (!root) return;
  var listEl = document.getElementById('shop-list-body');
  var totalEl = document.getElementById('shop-room-total');
  var countEl = document.getElementById('shop-count');
  var noneEl = document.getElementById('shop-none');
  var statusEl = document.getElementById('shop-status');
  var store = 'all';
  var hotspotsHidden = false;
  var pinToggle = document.getElementById('pin-toggle');
  var COMING = 'Verified Partner Pricing — Coming Soon';
  var partnerOrder = ['Furniture', 'Kitchen & Bath', 'Lighting', 'Finishes'];
  var partnerStore = {
    'Furniture': 'furniture',
    'Kitchen & Bath': 'kitchen',
    'Lighting': 'lighting',
    'Finishes': 'finishes'
  };
  function cards() { return [].slice.call(root.querySelectorAll('.shop-card')); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function matches(el) {
    return store === 'all' || el.getAttribute('data-store') === store;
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
      pinToggle.textContent = 'Show / Hide Tags';
      pinToggle.setAttribute('aria-label', hotspotsHidden ? 'Show / Hide Tags: tags are hidden' : 'Show / Hide Tags: tags are shown');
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
    var any = false;
    partnerOrder.forEach(function(partner){
      var items = groups[partner];
      if (!items || !items.length) return;
      any = true;
      var storeKey = partnerStore[partner] || 'furniture';
      html += '<div class="shop-group"><h4><span class="store-dot" data-store="' + storeKey + '" aria-hidden="true"></span><span>' + esc(partner) + '</span></h4><ul class="shop-lines">';
      items.forEach(function(card){
        html += '<li><div><span class="shop-line-name">' + esc(card.getAttribute('data-name')) + '</span><span class="shop-line-kind">' + esc(card.getAttribute('data-kind')) + '</span></div><div class="shop-line-end"><span class="shop-line-soon">' + COMING + '</span><div><button type="button" class="shop-remove" data-remove="' + esc(card.getAttribute('data-item')) + '">Remove</button></div></div></li>';
      });
      html += '</ul></div>';
    });
    if (!any) {
      html = selected.length
        ? '<p class="shop-empty">No selected pieces match this category. Your other picks stay saved. <button type="button" class="shop-reset">Show every category</button></p>'
        : '<p class="shop-empty">Your Shopping List is empty. Point at a piece to see it, then click to add it.</p>';
    } else {
      var hiddenCount = selected.length - visible.length;
      html += '<p class="shop-disclaimer">Architectural labels on this photograph. ' + COMING + '. Not a live catalog, and not an offer of sale.</p>';
      if (hiddenCount) html += '<p class="shop-disclaimer">' + hiddenCount + (hiddenCount === 1 ? ' other selected piece is' : ' other selected pieces are') + ' hidden by this category and ' + (hiddenCount === 1 ? 'stays' : 'stay') + ' on your list. <button type="button" class="shop-reset">Show every category</button></p>';
    }
    listEl.innerHTML = html;
    placePinTips();
    if (totalEl) {
      var totalNote = selected.length ? (any ? 'Live prices arrive with partner feeds' : 'No selected pieces match this category') : 'Nothing selected yet';
      totalEl.innerHTML = '<div><span class="shop-room-total-label">Verified Partner Pricing</span><span class="shop-room-total-note">' + totalNote + '</span></div>';
    }
    if (window.p2pRefreshTip) window.p2pRefreshTip();
    syncRoomAdd();
    var storeBtn = root.querySelector('.shop-stores button[aria-pressed="true"]');
    var storeNote = storeBtn ? storeBtn.textContent.replace(/\s+/g, ' ').trim() : 'All categories';
    if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + all.length + ' labeled pieces. ' + storeNote + '. ' + visible.length + ' shown in the Shopping List. ' + COMING + '.';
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
    root.querySelectorAll('.shop-stores button').forEach(function(b){
      b.setAttribute('aria-pressed', b.getAttribute('data-store') === 'all' ? 'true' : 'false');
    });
    if (statusEl) statusEl.textContent = 'Showing every category. ' + COMING + '.';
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
    '<p class="caption">This close-up is the piece in the photograph. Verified Partner Pricing — Coming Soon. Plan2Photo™ holds no inventory.</p></div></div>';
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
    crop.setAttribute('aria-label', 'Close-up of the ' + name + ' in this photograph');
    if (window.p2pHideTip) window.p2pHideTip();
    roomDlg.dataset.item = id;
    roomDlg.querySelector('.piece-cat').textContent = card.getAttribute('data-kind') || 'Piece';
    roomDlg.querySelector('.piece-name').textContent = name;
    roomDlg.querySelector('.piece-price').textContent = COMING;
    roomDlg.querySelector('.piece-atelier').textContent = card.getAttribute('data-partner') || '';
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
      if (statusEl) statusEl.textContent = hotspotsHidden ? 'Hotspots hidden on the photograph. The item list is unchanged.' : 'Hotspots shown on the photograph for the current category.';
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
// Compact hover tag: architectural name, coming-soon pricing, and a close-up crop.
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
  var COMING = 'Verified Partner Pricing — Coming Soon';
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
    if (!name) {
      var id = pin.getAttribute('data-item');
      var card = id && document.querySelector('.shop-card[data-item="' + id + '"]');
      if (card) name = card.getAttribute('data-name') || '';
    }
    if (!name) {
      var inline = pin.querySelector('.pin-tip-name');
      if (inline) name = inline.textContent || '';
    }
    return { name: name };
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
    priceEl.textContent = COMING;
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
    // PPD-106 (staged): Clean Photo UX. On phones and touch screens the hotspot name card never sits on the photograph; it docks just below the photo (below the control bar when there is one).
    if (roomBox && (coarse() || window.innerWidth <= 720)) {
      var rb = roomBox.getBoundingClientRect();
      var wrap = roomBox.parentElement;
      var bar = wrap ? wrap.querySelector('.photo-bar') : null;
      var below = bar ? Math.max(rb.bottom, bar.getBoundingClientRect().bottom) : rb.bottom;
      chosen = { l: Math.min(Math.max(rb.left + (rb.width - w) / 2, 8), window.innerWidth - 8 - w), t: below + 8 };
    }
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

/* PPD-106 (staged): when hotspot tap areas overlap on small screens, a tap or click acts on the hotspot whose center is closest to the touch point, so every tap opens the item under the finger. Keyboard activation (no coordinates) is unchanged. */
(function () {
  'use strict';
  var SEL = '.wic-pin, .shop-pins .pin';
  document.addEventListener('click', function (e) {
    if (e.p2pNearest) return;
    if (!e.detail || (e.clientX === 0 && e.clientY === 0)) return;
    var t = e.target;
    var hit = t && t.closest ? t.closest(SEL) : null;
    if (!hit || hit.hidden) return;
    var layer = hit.parentElement;
    if (!layer) return;
    var pins = [].slice.call(layer.querySelectorAll(SEL)).filter(function (p) { return !p.hidden && p.getClientRects().length; });
    var best = hit, bestD = Infinity;
    pins.forEach(function (p) {
      var r = p.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var d = dx * dx + dy * dy;
      if (d < bestD - 0.5) { bestD = d; best = p; }
    });
    if (best !== hit) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      var ev = new MouseEvent('click', { bubbles: true, cancelable: true, view: window, detail: 1, clientX: e.clientX, clientY: e.clientY });
      ev.p2pNearest = true;
      best.dispatchEvent(ev);
    }
  }, true);
})();
