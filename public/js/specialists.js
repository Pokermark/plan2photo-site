/* Plan2Photo™ Dedicated Specialist Expert Personas (PPD-110, B41).
   Six luxury-vertical specialists, completely separate from the general "Start Here" helper.
   The "Ask the <Specialist>" trigger bar is inserted BELOW the page photograph (after the photo controls / Free Shoppable
   Studio bar) or in the page section below the hero, never on top of a photograph. The drawer slides in from the right on
   desktop and opens as a full-width sheet on phones. Recommendations use only existing real-photo catalog slots on this site,
   with "Verified Partner Brand — Pending Feed", "Verified Partner Pricing — Coming Soon" and "Partner Link — Pending Feed". */
(function () {
  'use strict';
  var d = document;
  var path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  var BRAND = 'Verified Partner Brand — Pending Feed';
  var PRICE = 'Verified Partner Pricing — Coming Soon';
  var LINK = 'Partner Link — Pending Feed';

  var P = {
    sommelier: {
      name: 'Sommelier', ask: 'Ask the Sommelier', vertical: 'Wine Cellars', page: '/home-bars-wine-cellars',
      hero: '/img/int-wine-wall.jpg', heroAlt: 'Real photograph of a backlit wine wall',
      intro: 'Your Sommelier helps you plan a wine cellar or wine wall: how bottles are stored, lit, and kept at the right temperature, using the real photographed home bar and wine wall on this page.',
      tips: ['Give every bottle a home: custom wine racking and backlit display shelving turn storage into a glowing feature wall.', 'Plan cellar cooling early. A steady cool temperature and humidity keep bottles aging well.', 'Use bottle display niches for the special bottles you want to show one or two at a time.', 'Layer lighting: recessed ceiling lights above, warm shelf lighting behind the bottles.'],
      chips: [['How should I light a wine wall?', 1], ['Where does cellar cooling go?', 0], ['How do I show off special bottles?', 2]],
      answers: ['Backlit display shelving and custom wine racking light the bottles from behind, with recessed ceiling lighting for soft, even light from above.', 'Cellar cooling units sit with the cellar cabinetry and keep a steady cool temperature and humidity. The backlit stone feature panels show how the cellar walls can glow.', 'Bottle display niches show special bottles one or two at a time, and built-in wine fridges can keep bottles at serving temperature.'],
      recs: [
        { slot: 'bar-2', name: 'Backlit display shelving and custom wine racking', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-4', name: 'Bottle display niches', img: '/img/int-wine-wall.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-3', name: 'Backlit stone feature panels', img: '/img/int-wine-wall.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-10', name: 'Bottles on display', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' }]
    },
    spirits: {
      name: 'Whiskey & Spirits Specialist', ask: 'Ask the Whiskey & Spirits Specialist', vertical: 'Home Bars', page: '/home-bars-wine-cellars',
      hero: '/img/int-home-bar.jpg', heroAlt: 'Real photograph of a custom home bar',
      intro: 'Your Whiskey & Spirits Specialist helps you plan a home bar for entertaining: the counter, seating, glassware, cabinetry, and the prep side with ice, sink, and storage.',
      tips: ['Start with the bar counter. A long stone top is the centerpiece guests gather around.', 'Keep glassware and stemware on open display so they are easy to reach while serving.', 'Plan the working side of the bar for a nugget ice maker, sink, and prep space.', 'Choose comfortable barstools that tuck under the counter when not in use.'],
      chips: [['What goes on the prep side of a bar?', 2], ['How should I seat guests at the bar?', 1], ['Where do the glasses go?', 0]],
      answers: ['The bar prep area holds the nugget ice maker, sink, and prep space, so ice and garnishes are always close at hand.', 'Leather barstools with metal legs tuck under the curved bar counter with its polished stone top.', 'Rows of bar glassware and stemware line the counter on display, and custom bar cabinetry below can hold more glassware.'],
      recs: [
        { slot: 'bar-6', name: 'Bar counter with stone top', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-7', name: 'Leather barstools', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-5', name: 'Bar glassware and stemware', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-9', name: 'Bar prep area for nugget ice makers', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' },
        { slot: 'bar-8', name: 'Custom bar cabinetry', img: '/img/int-home-bar.jpg', room: 'Home Bars & Wine Cellars' }]
    },
    stylist: {
      name: 'Fine Jewelry & Wardrobe Stylist', ask: 'Ask the Fine Jewelry & Wardrobe Stylist', vertical: 'Walk-In Closets & Dressing Rooms', page: '/walk-in-closets',
      hero: '/img/int-walk-in-closet.jpg', heroAlt: 'Real photograph of a custom walk-in closet',
      intro: 'Your Fine Jewelry & Wardrobe Stylist helps you plan a walk-in closet or dressing room: cabinetry, island storage for jewelry, handbag cubbies, lighting, and how your wardrobe hangs. Browse the Rack below the closet photograph shows real garment photographs from this closet.',
      tips: ['Group the wardrobe by type: suits, dress shirts, sport coats, and jackets each on their own rods.', 'Use double hanging rods for shirts and trousers to free space for long dresses and coats.', 'Give handbags their own cubbies and jewelry a lined drawer in the center island.', 'Light every shelf: warm LED shelf lighting shows colors and fabrics truly.'],
      chips: [['How do I store jewelry in a closet?', 1], ['How should I organize hanging clothes?', 0], ['Where do handbags go?', 2]],
      answers: ['A center island with a stone top and island cabinetry gives jewelry lined drawers at a comfortable height, with warm light from the recessed ceiling lighting.', 'Use double hanging rods for shirts and trousers, long hanging rods for designer shirts, suits, and dresses, and the side rod for coats and jackets.', 'Handbag storage cubbies and open display shelving keep handbags visible and easy to reach.'],
      recs: [
        { slot: 'rack-tailored-suits', name: 'Browse the Rack: Tailored Suits', img: '/img/rack/1-tailored-suits.jpg', room: 'Walk-In Closet Design', link: '/walk-in-closets#browse-the-rack' },
        { slot: 'rack-dress-shirts', name: 'Browse the Rack: Dress Shirts', img: '/img/rack/2-dress-shirts.jpg', room: 'Walk-In Closet Design', link: '/walk-in-closets#browse-the-rack' },
        { slot: 'rack-blazers', name: 'Browse the Rack: Blazers & Jackets', img: '/img/rack/8-blazers.jpg', room: 'Walk-In Closet Design', link: '/walk-in-closets#browse-the-rack' },
        { slot: 'closet-4', name: 'Center island with stone top', img: '/img/int-walk-in-closet.jpg', room: 'Walk-In Closet Design' },
        { slot: 'closet-6', name: 'Handbag storage cubbies', img: '/img/int-walk-in-closet.jpg', room: 'Walk-In Closet Design' }]
    },
    furniture: {
      name: 'Furniture & Lighting Designer', ask: 'Ask the Furniture & Lighting Designer', vertical: 'Living, Dining & Bedrooms', page: '/#shoppable',
      hero: '/img/int-living-staged.jpg', heroAlt: 'Real photograph of a staged living room',
      intro: 'Your Furniture & Lighting Designer helps you furnish living rooms, dining rooms, and bedrooms: the right scale of furniture, layered lighting, and finishes that work together. Try the sample shoppable kitchen on the home page to click pieces into your list.',
      tips: ['Choose the largest piece first, such as the sofa or dining table, then size the rest around it.', 'Layer lighting: pendants or a chandelier, lamps, and recessed ceiling lights.', 'Repeat one metal finish, such as brass, across lighting and hardware.', 'Keep finishes calm and let texture in upholstery and rugs add warmth.'],
      chips: [['How do I choose lighting for a kitchen island?', 0], ['How do I pick seating for an island?', 1], ['Which finishes work together?', 2]],
      answers: ['Brass and glass pendant lights hung in a set over the island, with recessed ceiling lights for even light around the room.', 'Upholstered counter-height bar stools pulled up to the island add comfort and soften the stone.', 'Light stone countertops, a mosaic stone backsplash, and stone tile flooring keep the palette calm, with brass lighting as the warm accent.'],
      recs: [
        { slot: 'shop-stools', name: 'Upholstered Counter-Height Bar Stools', img: '/img/int-kitchen.jpg', room: 'Sample Shoppable Kitchen', link: '/#shoppable' },
        { slot: 'shop-pendants', name: 'Brass and Glass Pendant Lights, Set of 2', img: '/img/int-kitchen.jpg', room: 'Sample Shoppable Kitchen', link: '/#shoppable' },
        { slot: 'shop-art', name: 'Framed Gallery Wall Art', img: '/img/int-kitchen.jpg', room: 'Sample Shoppable Kitchen', link: '/#shoppable' },
        { slot: 'living-room', name: 'Staged Living Room: Furniture & Lighting', img: '/img/int-living-staged.jpg', room: 'Living Room', link: '/gallery' }]
    },
    pantry: {
      name: 'Gourmet Pantry Chef', ask: 'Ask the Gourmet Pantry Chef', vertical: "Walk-In & Butler's Pantries", page: '/walk-in-pantries',
      hero: '/img/int-walk-in-pantry.jpg', heroAlt: 'Real photograph of a walk-in pantry',
      intro: "Your Gourmet Pantry Chef helps you plan a walk-in pantry or butler's pantry: coffee and espresso stations, cookware storage, counters for prep and serving, and lighting that shows off glassware.",
      tips: ['Put the espresso and coffee station where mornings start, with cups stored right above it.', 'Store heavy cookware low and everyday dishes at eye level.', "A butler's pantry serving table makes plating and serving easy between kitchen and dining room.", 'Under-shelf LED lighting and a backlit stone feature wall make the pantry feel like a showpiece.'],
      chips: [['Where should the coffee station go?', 0], ['How do I store cookware?', 1], ["What makes a butler's pantry useful?", 2]],
      answers: ['The espresso and coffee station sits on the stone counter, with counter appliance storage nearby for the pieces you use every day.', 'Cookware storage keeps pots and pans together and low, while the hanging stemware rack keeps glassware up and on display.', "A butler's pantry serving table gives you a spot to plate, pour, and serve, with counter stools for a quick coffee."],
      recs: [
        { slot: 'pantry-3', name: 'Espresso and coffee station', img: '/img/int-walk-in-pantry.jpg', room: "Walk-In & Butler's Pantries" },
        { slot: 'pantry-10', name: 'Cookware storage', img: '/img/int-walk-in-pantry.jpg', room: "Walk-In & Butler's Pantries" },
        { slot: 'pantry-2', name: 'Hanging stemware rack', img: '/img/int-walk-in-pantry.jpg', room: "Walk-In & Butler's Pantries" },
        { slot: 'pantry-8', name: "Butler's pantry serving table", img: '/img/int-walk-in-pantry.jpg', room: "Walk-In & Butler's Pantries" },
        { slot: 'pantry-5', name: 'Counter stools', img: '/img/int-walk-in-pantry.jpg', room: "Walk-In & Butler's Pantries" }]
    },
    gardener: {
      name: 'Master Gardener', ask: 'Ask the Master Gardener', vertical: 'Pools & Landscaping', page: '/landscaping',
      hero: '/img/ext-pool-staged.jpg', heroAlt: 'Real photograph of a pool with landscaping',
      intro: 'Your Master Gardener helps you plan pools, patios, and landscaping: plants that fit your growing zone, a yard your dog can enjoy, and a planting plan with a year-round care calendar. The Landscaping page finds plants for your zone from real plant photographs.',
      tips: ['Start with your zone. The Landscaping page matches plants to your growing zone.', 'Check dog safety before planting: some popular plants are toxic to dogs.', 'Frame a pool with tidy evergreen structure, such as boxwood, and seasonal color.', 'Plan care month by month so the yard looks good all year.'],
      chips: [['Which plants fit my zone?', 0], ['Which plants are safe for my dog?', 1], ['How do I landscape around a pool?', 2]],
      answers: ['Enter your ZIP code on the Landscaping page and it finds plants that fit your growing zone.', 'The Landscaping page marks plants that are toxic to dogs, so you can choose dog-safe plants for your yard.', 'Use evergreen structure like boxwood around the pool deck, add flowering shrubs such as hydrangea or gardenia for color, and plan the care calendar for the year.'],
      recs: [
        { slot: 'plant-boxwood-green', name: 'Boxwood (green)', img: '/img/plants/boxwood-green.jpg', room: 'Landscaping', link: '/landscaping' },
        { slot: 'plant-hydrangea-blue', name: 'Bigleaf hydrangea (blue)', img: '/img/plants/hydrangea-blue.jpg', room: 'Landscaping', link: '/landscaping' },
        { slot: 'plant-gardenia-white', name: 'Gardenia (white)', img: '/img/plants/gardenia-white.jpg', room: 'Landscaping', link: '/landscaping' },
        { slot: 'yard-backyard-lawn', name: 'Backyard lawn: yard photo designer', img: '/img/yard/yard-backyard-lawn.jpg', room: 'Landscaping', link: '/landscaping#ls-yard' }]
    }
  };
  var ORDER = ['sommelier', 'spirits', 'stylist', 'furniture', 'pantry', 'gardener'];

  function detect() {
    if (path === '/walk-in-closets') return 'stylist';
    if (path === '/walk-in-pantries') return 'pantry';
    if (path === '/home-bars-wine-cellars') return /wine|cellar/i.test(location.hash) ? 'sommelier' : 'spirits';
    if (path === '/landscaping') return 'gardener';
    if (path === '/' || path === '/index' || path === '/designer-luxury-collection' || path === '/homeowners-designers') return 'furniture';
    return null;
  }
  var current = detect();
  if (!current) return;
  var pageDefault = current;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---- trigger bar, placed below the photograph ----
  var bar = d.createElement('div');
  bar.className = 'sp-bar';
  bar.id = 'specialist-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Specialist Experts');
  function triggers() {
    var ids = path === '/home-bars-wine-cellars' ? ['spirits', 'sommelier'] : [pageDefault];
    return '<span class="sp-bar-label">Specialist Experts</span>' + ids.map(function (id) {
      return '<button type="button" class="sp-ask" data-specialist-open="' + id + '" aria-haspopup="dialog" aria-controls="specialist-drawer">' + esc(P[id].ask) + '</button>';
    }).join('') + '<span class="sp-bar-note">Separate from Start Here. Switch between all 6 specialists inside.</span>';
  }
  bar.innerHTML = triggers();

  function place() {
    var anchor = null;
    if (path === '/') {
      var sb = d.querySelector('#shoppable .photo-bar');
      if (sb) anchor = sb.parentNode.querySelector('.fs-bar') || sb;
    } else if (path === '/walk-in-closets' || path === '/walk-in-pantries' || path === '/home-bars-wine-cellars') {
      var pb = d.querySelector('.wic-toolbar.photo-bar');
      if (pb) anchor = pb.parentNode.querySelector('.fs-bar') || pb;
    }
    if (anchor) { anchor.parentNode.insertBefore(bar, anchor.nextSibling); return; }
    var hero = d.querySelector('section.page-hero, section.ls-hero, section.hero');
    if (hero && hero.parentNode) { hero.parentNode.insertBefore(bar, hero.nextSibling); bar.classList.add('sp-bar-section'); }
    else d.body.appendChild(bar);
  }
  place();

  // ---- drawer ----
  var backdrop = d.createElement('div');
  backdrop.className = 'sp-backdrop';
  backdrop.hidden = true;
  var drawer = d.createElement('aside');
  drawer.className = 'sp-drawer';
  drawer.id = 'specialist-drawer';
  drawer.hidden = true;
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'sp-title');
  d.body.appendChild(backdrop);
  d.body.appendChild(drawer);
  var lastFocus = null;

  function bagIds() { try { var v = JSON.parse(localStorage.getItem('p2p-room-bag') || '[]'); return Array.isArray(v) ? v.map(function (x) { return x && x.id; }) : []; } catch (e) { return []; } }
  function recId(p, r) { return '/specialists/' + p + '/' + r.slot; }

  function render(id, answerIdx) {
    current = id;
    var p = P[id];
    var saved = bagIds();
    drawer.innerHTML =
      '<div class="sp-head"><div><p class="sp-kicker">Specialist Expert · ' + esc(p.vertical) + '</p><h2 id="sp-title">' + esc(p.name) + '</h2></div>' +
      '<button type="button" class="sp-close" aria-label="Close specialist drawer">Close</button></div>' +
      '<div class="sp-pills" role="group" aria-label="Switch specialist">' + ORDER.map(function (k) {
        return '<button type="button" class="sp-pill" data-specialist="' + k + '" aria-pressed="' + (k === id ? 'true' : 'false') + '">' + esc(P[k].name) + '</button>';
      }).join('') + '</div>' +
      '<div class="sp-body">' +
      '<figure class="sp-hero"><img src="' + esc(p.hero) + '" alt="' + esc(p.heroAlt) + '" width="640" height="360" loading="lazy" decoding="async"></figure>' +
      '<p class="sp-intro">' + esc(p.intro) + '</p>' +
      '<h3 class="sp-h">Design guidance</h3><ul class="sp-tips">' + p.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<h3 class="sp-h">Quick questions</h3><div class="sp-chips">' + p.chips.map(function (c, i) { return '<button type="button" class="sp-chip" data-chip="' + i + '">' + esc(c[0]) + '</button>'; }).join('') + '</div>' +
      '<p class="sp-answer" role="status" aria-live="polite">' + (answerIdx != null ? esc(p.answers[p.chips[answerIdx][1]] || '') : '') + '</p>' +
      '<h3 class="sp-h">Recommended from this room</h3><ul class="sp-recs">' + p.recs.map(function (r, i) {
        var inBag = saved.indexOf(recId(id, r)) !== -1;
        return '<li class="sp-rec"><img class="sp-rec-img" src="' + esc(r.img) + '" alt="Real photograph: ' + esc(r.name) + '" width="96" height="72" loading="lazy" decoding="async">' +
          '<div class="sp-rec-info"><span class="sp-rec-name">' + esc(r.name) + '</span><span class="sp-rec-meta">' + esc(r.room) + '</span>' +
          '<span class="sp-rec-slot">' + BRAND + '</span><span class="sp-rec-slot">' + PRICE + '</span>' +
          '<button type="button" class="sp-link" disabled aria-disabled="true">' + LINK + '</button>' +
          '<button type="button" class="sp-add" data-rec="' + i + '" aria-pressed="' + (inBag ? 'true' : 'false') + '">' + (inBag ? 'Saved in Room Bag ✓' : 'Add to Room Bag') + '</button></div></li>';
      }).join('') + '</ul>' +
      '<p class="sp-status" role="status" aria-live="polite"></p>' +
      '<p class="sp-foot">Recommendations use the real photographs already on Plan2Photo™. No stand-in products, brands, or prices are shown. <a href="' + esc(p.page) + '">Go to ' + esc(p.vertical) + '</a></p>' +
      '</div>';
  }

  function focusables() { return [].slice.call(drawer.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter(function (x) { return x.offsetParent !== null; }); }
  function open(id, from) {
    lastFocus = from || d.activeElement;
    render(id || pageDefault);
    backdrop.hidden = false; drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('open'); backdrop.classList.add('open'); });
    d.body.classList.add('sp-locked');
    drawer.querySelector('.sp-close').focus();
  }
  function close() {
    if (drawer.hidden) return;
    drawer.classList.remove('open'); backdrop.classList.remove('open');
    drawer.hidden = true; backdrop.hidden = true;
    d.body.classList.remove('sp-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-specialist-open]');
    if (t) { e.preventDefault(); open(t.getAttribute('data-specialist-open'), t); }
  });
  backdrop.addEventListener('click', close);
  drawer.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('.sp-close')) return close();
    var pill = t.closest('[data-specialist]');
    if (pill) { render(pill.getAttribute('data-specialist')); var np = drawer.querySelector('[data-specialist="' + current + '"]'); if (np) np.focus(); return; }
    var chip = t.closest('[data-chip]');
    if (chip) {
      var i = +chip.getAttribute('data-chip'), p = P[current];
      drawer.querySelector('.sp-answer').textContent = p.answers[p.chips[i][1]] || '';
      [].slice.call(drawer.querySelectorAll('.sp-chip')).forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      return;
    }
    var add = t.closest('[data-rec]');
    if (add) {
      var r = P[current].recs[+add.getAttribute('data-rec')];
      var item = { id: recId(current, r), name: r.name, room: r.room, roomUrl: r.link || P[current].page, thumb: r.img, vendor: BRAND, price: 'Verified partner pricing — coming soon', link: r.link || P[current].page };
      var ok = false;
      if (window.P2PRoomBag && typeof window.P2PRoomBag.save === 'function') ok = window.P2PRoomBag.save(item);
      else { try { var v = JSON.parse(localStorage.getItem('p2p-room-bag') || '[]'); if (!Array.isArray(v)) v = []; if (!v.some(function (x) { return x && x.id === item.id; })) v.push(item); localStorage.setItem('p2p-room-bag', JSON.stringify(v)); ok = true; } catch (er) {} }
      add.textContent = ok ? 'Saved in Room Bag ✓' : 'Add to Room Bag';
      add.setAttribute('aria-pressed', ok ? 'true' : 'false');
      drawer.querySelector('.sp-status').textContent = ok ? 'Added to your Room Bag. No checkout — your Room Bag is a free list you can share.' : 'Your browser blocked saving. Please allow site storage and try again.';
    }
  });
  d.addEventListener('keydown', function (e) {
    if (drawer.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      var f = focusables();
      if (!f.length) return;
      if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      else if (!drawer.contains(d.activeElement)) { e.preventDefault(); f[0].focus(); }
    }
  });
  window.addEventListener('hashchange', function () { if (path === '/home-bars-wine-cellars' && !drawer.hidden) render(detect()); });
  window.P2PSpecialists = { open: open, close: close, detect: detect, current: function () { return current; }, ids: ORDER.slice() };
})();
