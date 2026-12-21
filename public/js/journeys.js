/* Guided Site Journeys: click a track to open its 3-step guide. */
(function () {
  'use strict';
  var roots = document.querySelectorAll('[data-journeys]');
  if (!roots.length) return;
  var desktop = window.matchMedia('(min-width: 1100px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  Array.prototype.forEach.call(roots, function (root) {
    var grid = root.querySelector('.journey-grid');
    var cards = Array.prototype.slice.call(root.querySelectorAll('.journey-card'));

    function panelOf(card) { return document.getElementById('journey-panel-' + card.getAttribute('data-track')); }
    function btnOf(card) { return card.querySelector('.journey-toggle'); }

    function place(card) {
      var panel = panelOf(card);
      if (desktop.matches) {
        if (panel.parentNode !== grid) grid.appendChild(panel);
      } else if (panel.parentNode !== card) {
        card.appendChild(panel);
      }
    }

    function closeAll(except) {
      cards.forEach(function (c) {
        if (c === except) return;
        panelOf(c).hidden = true;
        btnOf(c).setAttribute('aria-expanded', 'false');
        c.classList.remove('is-open');
      });
    }

    function open(card, scroll) {
      place(card);
      closeAll(card);
      panelOf(card).hidden = false;
      btnOf(card).setAttribute('aria-expanded', 'true');
      card.classList.add('is-open');
      if (scroll) {
        var target = desktop.matches ? panelOf(card) : card;
        try { target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); } catch (e) { target.scrollIntoView(); }
      }
    }

    function close(card) {
      panelOf(card).hidden = true;
      btnOf(card).setAttribute('aria-expanded', 'false');
      card.classList.remove('is-open');
    }

    cards.forEach(function (card) {
      place(card);
      btnOf(card).addEventListener('click', function () {
        if (btnOf(card).getAttribute('aria-expanded') === 'true') close(card);
        else open(card, true);
      });
    });

    function fromHash(scroll) {
      var h = (location.hash || '').replace(/^#/, '');
      if (!h) return;
      var card = null;
      cards.forEach(function (c) { if (c.id === h || c.getAttribute('data-track') === h) card = c; });
      if (card) open(card, scroll);
      else if (h === 'journeys' && scroll) { try { root.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' }); } catch (e) {} }
    }

    window.addEventListener('hashchange', function () { fromHash(true); });
    var onChange = function () {
      cards.forEach(function (c) {
        var wasOpen = btnOf(c).getAttribute('aria-expanded') === 'true';
        place(c);
        if (wasOpen) panelOf(c).hidden = false;
      });
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange); else if (desktop.addListener) desktop.addListener(onChange);
    fromHash(false);
  });
})();
