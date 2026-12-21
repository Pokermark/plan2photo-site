(function () {
  var root = document.getElementById('p2p-assistant');
  if (!root) return;

  var launch = document.getElementById('p2p-assistant-launch');
  var panel = document.getElementById('p2p-assistant-panel');
  var backdrop = document.getElementById('p2p-assistant-backdrop');
  var closeBtn = document.getElementById('p2p-assistant-close');
  var form = document.getElementById('p2p-assistant-form');
  var input = document.getElementById('p2p-assistant-input');
  var log = document.getElementById('p2p-assistant-log');
  var prompts = document.getElementById('p2p-assistant-prompts');
  var statusEl = document.getElementById('p2p-assistant-status');
  if (!launch || !panel || !form || !input || !log) return;

  var lastFocus = null;
  var open = false;
  document.body.classList.add('has-assistant');

  function focusables() {
    return [].slice.call(panel.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !el.hidden && !el.closest('[hidden]'); });
  }

  function setOpen(next) {
    open = !!next;
    launch.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
    if (backdrop) backdrop.hidden = !open;
    document.body.classList.toggle('p2p-assistant-open', open);
    if (open) {
      lastFocus = document.activeElement;
      window.setTimeout(function () { input.focus(); }, 0);
    } else if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    } else {
      launch.focus();
    }
  }

  function addMessage(role, text, links) {
    var item = document.createElement('div');
    item.className = 'p2p-assistant-msg ' + role;
    var p = document.createElement('p');
    p.textContent = text;
    item.appendChild(p);
    if (links && links.length) {
      var list = document.createElement('ul');
      list.className = 'p2p-assistant-links';
      links.forEach(function (link) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = link.href;
        a.textContent = link.label;
        if (/^https?:/i.test(link.href)) {
          a.rel = 'noopener noreferrer';
        }
        li.appendChild(a);
        list.appendChild(li);
      });
      item.appendChild(list);
    }
    log.appendChild(item);
    if (role === 'assistant') item.scrollIntoView({ block: 'start', inline: 'nearest' });
    else log.scrollTop = log.scrollHeight;
  }

  function ask(question) {
    var q = String(question || '').trim();
    if (!q) return;
    addMessage('user', q);
    if (statusEl) statusEl.textContent = 'Looking that up…';
    fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: q }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          addMessage('assistant', (res.j && res.j.error) || 'I could not answer just now. Please try again.');
        } else {
          addMessage('assistant', res.j.answer, res.j.links);
        }
      })
      .catch(function () {
        addMessage('assistant', 'I could not reach the Plan2Photo™ guide. Please check your connection and try again.');
      })
      .finally(function () {
        if (statusEl) statusEl.textContent = '';
      });
  }

  launch.addEventListener('click', function () { setOpen(!open); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
  if (backdrop) backdrop.addEventListener('click', function () { setOpen(false); });

  if (prompts) {
    prompts.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-prompt]');
      if (!btn) return;
      ask(btn.getAttribute('data-prompt'));
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = input.value;
    input.value = '';
    ask(q);
  });

  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key !== 'Tab') return;
    var items = focusables();
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
})();
