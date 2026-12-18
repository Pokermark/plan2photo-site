// Plan2Photo™ Designer & Luxury Collection: client-side filters and ZIP-to-region matching.
// Filters use buttons, not crawlable links, and never change the URL, so every page keeps its clean canonical.
(function () {
  var grid = document.getElementById('cat-grid');
  if (grid) {
    var cards = [].slice.call(grid.querySelectorAll('.cat-card'));
    var state = { tier: 'all', category: 'all', retailer: 'all' };
    var count = document.getElementById('cat-count');
    var none = document.getElementById('cat-none');
    function apply() {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (state.tier === 'all' || c.dataset.tier === state.tier) &&
                 (state.category === 'all' || c.dataset.category === state.category) &&
                 (state.retailer === 'all' || c.dataset.retailer === state.retailer);
        c.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = 'Showing ' + shown + ' of ' + cards.length + ' pieces.';
      if (none) none.hidden = shown !== 0;
    }
    function bind(groupSel, key) {
      var btns = [].slice.call(document.querySelectorAll(groupSel + ' button'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          state[key] = b.dataset[key];
          btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          apply();
        });
      });
      return btns;
    }
    var groups = [bind('.cat-tiers', 'tier'), bind('.cat-cats', 'category'), bind('.cat-rets', 'retailer')];
    var reset = document.getElementById('cat-reset');
    if (reset) reset.addEventListener('click', function () {
      state = { tier: 'all', category: 'all', retailer: 'all' };
      groups.forEach(function (btns) { btns.forEach(function (x, i) { x.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); }); });
      apply();
    });
    apply();
  }

  // Affiliate links: plain retailer links until a network is approved and enabled in /data/affiliate-config.json.
  // When enabled, each link can be wrapped by its network's link template. Until then nothing changes.
  fetch('/data/affiliate-config.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (cfg) {
    if (!cfg || !cfg.enabled) return;
    document.querySelectorAll('a.cat-link[data-network]').forEach(function (a) {
      var n = cfg.networks && cfg.networks[a.dataset.network];
      if (!n || !n.enabled || !n.trackingId || !n.linkTemplate) return;
      a.href = n.linkTemplate.replace('{trackingId}', encodeURIComponent(n.trackingId)).replace('{url}', encodeURIComponent(a.href));
      a.rel = 'noopener noreferrer sponsored';
    });
  }).catch(function () {});

  // ZIP-code to region matching (kept in the browser; not sent anywhere and not added to links).
  var form = document.getElementById('zip-form');
  if (form) {
    var input = document.getElementById('zip-input');
    var out = document.getElementById('zip-result');
    var clear = document.getElementById('zip-clear');
    var STATES = [
      [5,27,'New York','Northeast'],[28,29,'Rhode Island','Northeast'],[30,38,'New Hampshire','Northeast'],[39,49,'Maine','Northeast'],
      [50,54,'Vermont','Northeast'],[55,55,'Massachusetts','Northeast'],[56,59,'Vermont','Northeast'],[60,69,'Connecticut','Northeast'],
      [70,89,'New Jersey','Northeast'],[100,149,'New York','Northeast'],[150,196,'Pennsylvania','Northeast'],[197,199,'Delaware','South'],
      [200,200,'District of Columbia','South'],[201,201,'Virginia','South'],[202,205,'District of Columbia','South'],[206,219,'Maryland','South'],
      [220,246,'Virginia','South'],[247,268,'West Virginia','South'],[270,289,'North Carolina','South'],[290,299,'South Carolina','South'],
      [300,319,'Georgia','South'],[320,349,'Florida','South'],[350,369,'Alabama','South'],[370,385,'Tennessee','South'],[386,397,'Mississippi','South'],
      [398,399,'Georgia','South'],[400,427,'Kentucky','South'],[430,459,'Ohio','Midwest'],[460,479,'Indiana','Midwest'],[480,499,'Michigan','Midwest'],
      [500,528,'Iowa','Midwest'],[530,549,'Wisconsin','Midwest'],[550,567,'Minnesota','Midwest'],[570,577,'South Dakota','Midwest'],
      [580,588,'North Dakota','Midwest'],[590,599,'Montana','West'],[600,629,'Illinois','Midwest'],[630,658,'Missouri','Midwest'],
      [660,679,'Kansas','Midwest'],[680,693,'Nebraska','Midwest'],[700,714,'Louisiana','South'],[716,729,'Arkansas','South'],
      [730,749,'Oklahoma','South'],[750,799,'Texas','South'],[800,816,'Colorado','West'],[820,831,'Wyoming','West'],[832,838,'Idaho','West'],
      [840,847,'Utah','West'],[850,865,'Arizona','West'],[870,884,'New Mexico','West'],[889,898,'Nevada','West'],[900,961,'California','West'],
      [967,968,'Hawaii','West'],[970,979,'Oregon','West'],[980,994,'Washington','West'],[995,999,'Alaska','West']
    ];
    function lookup(zip) {
      var p = parseInt(zip.slice(0, 3), 10);
      if (p === 569) return ['District of Columbia', 'South'];
      if (p === 885) return ['Texas', 'South'];
      for (var i = 0; i < STATES.length; i++) if (p >= STATES[i][0] && p <= STATES[i][1]) return [STATES[i][2], STATES[i][3]];
      return null;
    }
    function gulf(zip) { var p = parseInt(zip.slice(0, 3), 10); return p >= 395 && p <= 395; }
    function show(zip) {
      if (!/^\d{5}$/.test(zip)) { out.textContent = 'Please enter a 5-digit ZIP code.'; return; }
      var r = lookup(zip);
      if (!r) { out.textContent = 'We could not match ' + zip + ' to a U.S. region. Showing pieces from every region.'; return; }
      var area = gulf(zip) ? 'Mississippi Gulf Coast, ' : '';
      out.textContent = 'ZIP code ' + zip + ' is in ' + area + r[0] + ' (' + r[1] + ' region). Showing all pieces; regional showroom and pickup listings are not connected yet.';
      try { localStorage.setItem('p2p_zip', zip); } catch (e) {}
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); show(input.value.trim()); });
    if (clear) clear.addEventListener('click', function () { input.value = ''; out.textContent = 'No ZIP code entered. Showing pieces from every region.'; try { localStorage.removeItem('p2p_zip'); } catch (e) {} });
    try { var saved = localStorage.getItem('p2p_zip'); if (saved) { input.value = saved; show(saved); } } catch (e) {}
  }
})();
