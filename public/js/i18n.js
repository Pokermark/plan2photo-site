/* Plan2Photo™ English | Español switch (site).
   - Language: ?lang=es|en (carried across plan2photo.com and the Plan2Photo app) > localStorage "p2p-lang" > English.
   - Spanish is applied on the page by a phrase dictionary (js/i18n-es.js); the original English is remembered so English restores instantly.
   - The floating AI Assistant reads window.P2PI18N.lang() and listens for the "p2p:lang" event. */
(function () {
  'use strict';
  var KEY = 'p2p-lang';
  var APP_HOST = 'plan2photo-app-production.up.railway.app';
  var DICT_URL = '/js/i18n-es.js?v=20261224b132';
  function valid(v) { return v === 'es' || v === 'en' ? v : null; }
  function fromQuery() { try { return valid(new URLSearchParams(location.search).get('lang')); } catch (e) { return null; } }
  function fromStore() { try { return valid(window.localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(l) { try { window.localStorage.setItem(KEY, l); } catch (e) {} }
  var lang = fromQuery() || fromStore() || 'en';
  save(lang);
  document.documentElement.setAttribute('lang', lang);

  var D = null, LOWER = null, PATS = null, loading = false, pending = [];
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var TX = new WeakMap(), AT = new WeakMap();
  var ATTRS = ['alt', 'placeholder', 'aria-label', 'title'];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, SVG: 1 };

  function prepare() {
    D = window.P2P_ES || {};
    LOWER = {};
    Object.keys(D).forEach(function (k) { LOWER[k.toLowerCase()] = D[k]; });
    PATS = [];
    (window.P2P_ES_PATTERNS || []).forEach(function (p) { try { PATS.push([new RegExp(p[0], p[1] || ''), p[2]]); } catch (e) {} });
  }
  function fill(tpl, m) {
    return tpl.replace(/\{([tl]?)(\d)\}/g, function (_, t, n) { var v = m[+n] == null ? '' : m[+n]; if (t === 'l') return v.split(/(, | \+ )/).map(function (x) { return /^(, | \+ )$/.test(x) ? x : tr(x); }).join(''); return t === 't' ? tr(v) : v; });
  }
  function lookup(k) {
    if (has(D, k)) return D[k];
    for (var i = 0; i < PATS.length; i++) { var m = PATS[i][0].exec(k); if (m) return fill(PATS[i][1], m); }
    var lk = k.toLowerCase();
    if (has(LOWER, lk)) { var lo = LOWER[lk]; return /^[a-z]/.test(k) && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(lo) ? lo.charAt(0).toLowerCase() + lo.slice(1) : lo; }
    return null;
  }
  /* English text (surrounding whitespace kept) -> Spanish, or the same text when nothing matches. */
  function tr(raw) {
    if (!D || typeof raw !== 'string' || !raw) return raw;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw), core = m[2].replace(/\s+/g, ' ');
    if (!core) return raw;
    /* Short examples such as "e.g. 39530" have no two letters in a row, but still translate when the dictionary lists them. */
    if (!/[A-Za-z]{2}/.test(core) && !(D && Object.prototype.hasOwnProperty.call(D, core))) return raw;
    var out = lookup(core);
    if (out === null) {
      var t = /^([\s\S]+?)([\s:.…!?]+)$/.exec(core);                 /* a trailing colon / period / ellipsis */
      if (t) { var o2 = lookup(t[1]); if (o2 !== null) out = o2 + t[2]; }
    }
    return out === null ? raw : m[1] + out + m[3];
  }

  function skipEl(el) {
    for (; el && el.nodeType === 1; el = el.parentNode) {
      if (SKIP[el.nodeName.toUpperCase()] || el.hasAttribute('data-no-i18n') || el.getAttribute('translate') === 'no') return true;
      if (el.classList && el.classList.contains('p2p-assistant-msg')) return true;
    }
    return false;
  }
  function doText(n) {
    var p = n.parentNode;
    if (!p || skipEl(p)) return;
    var v = n.nodeValue, rec = TX.get(n);
    if (rec && v === rec.es) return;
    var out = null, nav = window.P2P_ES_NAV;
    if (nav && p.closest && p.closest('header.site .nav')) { var m0 = /^(\s*)([\s\S]*?)(\s*)$/.exec(v), nk = m0[2].replace(/\s+/g, ' '); if (has(nav, nk)) out = m0[1] + nav[nk] + m0[3]; }   /* shorter labels for the top bar */
    if (out === null) out = tr(v);
    if (out !== v) { TX.set(n, { en: v, es: out }); n.nodeValue = out; } else if (rec) TX.delete(n);
  }
  function skipAttrEl(el) {                       /* a textarea's typed text is never touched, but its placeholder is translated */
    if (el.nodeName === 'TEXTAREA') return el.hasAttribute('data-no-i18n') || el.getAttribute('translate') === 'no' || skipEl(el.parentNode);
    return skipEl(el);
  }
  function doAttrs(el, only) {
    if (skipAttrEl(el)) return;
    var list = only ? [only] : ATTRS, rec = AT.get(el) || {};
    list.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = el.getAttribute(a), r = rec[a];
      if (r && v === r.es) return;
      var out = tr(v);
      if (out !== v) { rec[a] = { en: v, es: out }; el.setAttribute(a, out); } else if (r) delete rec[a];
    });
    if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/.test(el.type) && el.value) {
      var rv = rec.value, ov = el.value;
      if (!(rv && ov === rv.es)) { var o2 = tr(ov); if (o2 !== ov) { rec.value = { en: ov, es: o2 }; el.value = o2; } }
    }
    AT.set(el, rec);
  }
  function doMeta() {
    document.querySelectorAll('meta[name=description],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"]').forEach(function (m) {
      var rec = AT.get(m) || {}, v = m.getAttribute('content'), r = rec.content;
      if (!v || (r && v === r.es)) return;
      var out = tr(v);
      if (out !== v) { rec.content = { en: v, es: out }; m.setAttribute('content', out); AT.set(m, rec); }
    });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skipAttrEl(root)) return; if (!skipEl(root)) { /* descend */ } doAttrs(root); }
    var tw = document.createTreeWalker(root, 1 | 4, null), n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else if (!skipAttrEl(n)) doAttrs(n); }
  }
  function restore(root) {
    var tw = document.createTreeWalker(root, 1 | 4, null), n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) { var r = TX.get(n); if (r && n.nodeValue === r.es) n.nodeValue = r.en; TX.delete(n); }
      else {
        var ar = AT.get(n);
        if (ar) {
          Object.keys(ar).forEach(function (a) {
            if (a === 'value') { if (n.value === ar.value.es) n.value = ar.value.en; }
            else if (n.getAttribute(a) === ar[a].es) n.setAttribute(a, ar[a].en);
          });
          AT.delete(n);
        }
      }
    }
  }
  var obs = null, OPTS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  function onMut(recs) {
    if (lang !== 'es' || !D) return;
    obs.disconnect();
    try {
      recs.forEach(function (r) {
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') doAttrs(r.target, r.attributeName);
      });
    } finally { obs.observe(document.documentElement, OPTS); }
  }
  function startObserver() { if (!obs) obs = new MutationObserver(onMut); obs.disconnect(); obs.observe(document.documentElement, OPTS); }
  function applyAll() {
    if (obs) obs.disconnect();
    walk(document.documentElement); doMeta();
    startObserver();
  }

  /* ---- links between plan2photo.com and the Plan2Photo app carry the chosen language ---- */
  function decorate(a) {
    try {
      if (!a || !a.getAttribute) return;
      var href = a.getAttribute('href');
      if (!href || /^(#|mailto:|tel:|javascript:)/i.test(href)) return;
      var u = new URL(href, location.href);
      if (u.hostname !== APP_HOST) return;
      u.searchParams.set('lang', lang);
      a.setAttribute('href', u.toString());
    } catch (e) {}
  }
  function decorateAll() { document.querySelectorAll('a[href]').forEach(decorate); }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) decorate(a); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = e.target.closest && e.target.closest('a[href]'); if (a) decorate(a); } }, true);

  /* ---- the English | Español toggle ---- */
  function paint() {
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function syncUrl() {
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang); history.replaceState(null, '', u.toString()); }
    } catch (e) {}
  }
  function loadDict(cb) {
    if (window.P2P_ES) { if (!D) prepare(); return cb(); }
    pending.push(cb);
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = DICT_URL; s.async = true;
    s.onload = function () { prepare(); var q = pending.slice(); pending = []; q.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  function setLang(l, opts) {
    l = valid(l); if (!l) return;
    var changed = l !== lang;
    lang = l; save(l);
    document.documentElement.setAttribute('lang', l);
    syncUrl();
    var finish = function () {
      if (l === 'es') applyAll(); else { if (obs) obs.disconnect(); restore(document.documentElement); startObserver(); }
      paint(); decorateAll();
      if (changed || (opts && opts.force)) {
        try { window.dispatchEvent(new CustomEvent('p2p:lang', { detail: { lang: l } })); } catch (e) {}
      }
    };
    if (l === 'es') loadDict(finish); else finish();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lang]');
    if (b) { e.preventDefault(); setLang(b.getAttribute('data-lang')); }
  });

  window.P2PI18N = {
    lang: function () { return lang; },
    setLang: setLang,
    tr: function (s) { return lang === 'es' && D ? tr(s) : s; },
    locale: function () { return lang === 'es' ? 'es-US' : 'en-US'; }
  };

  function boot() {
    paint(); decorateAll();
    if (lang === 'es') { if (D) applyAll(); else loadDict(applyAll); }
    else startObserver();
    try { window.dispatchEvent(new CustomEvent('p2p:lang', { detail: { lang: lang, initial: true } })); } catch (e) {}
  }
  /* Spanish: load the dictionary while the page is parsed and translate as nodes arrive, so English never flashes. */
  window.P2PI18N._ready = function () { prepare(); applyAll(); };
  if (lang === 'es' && document.readyState === 'loading') {
    document.write('<script src="' + DICT_URL + '"><\/script><script>window.P2PI18N._ready()<\/script>');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
