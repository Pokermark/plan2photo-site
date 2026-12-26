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
  var clearBtn = document.getElementById('p2p-assistant-clear');
  if (!launch || !panel || !form || !input || !log) return;
  if (window.P2PVoicePick) window.P2PVoicePick.bind(document.getElementById('p2p-assistant-voice'), document.getElementById('p2p-assistant-voice-preview'));

  // Keep the same conversation going as the visitor moves from page to page.
  // sessionStorage lasts for this browser tab only and is cleared when the tab closes.
  var STORE_KEY = 'p2p-assistant-thread-v1';
  var MAX_STORED = 40;
  var thread = [];

  function storage() {
    try {
      var s = window.sessionStorage;
      s.setItem(STORE_KEY + '-probe', '1');
      s.removeItem(STORE_KEY + '-probe');
      return s;
    } catch (e) {
      return null;
    }
  }

  function saveThread() {
    var s = storage();
    if (!s) return;
    try {
      if (!thread.length) s.removeItem(STORE_KEY);
      else s.setItem(STORE_KEY, JSON.stringify({ messages: thread.slice(-MAX_STORED), open: open }));
    } catch (e) {}
  }

  function loadThread() {
    var s = storage();
    if (!s) return null;
    try {
      var raw = s.getItem(STORE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.messages)) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function updateClear() {
    if (clearBtn) clearBtn.hidden = !thread.length;
  }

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
    saveThread();
    if (open) {
      lastFocus = document.activeElement;
      window.setTimeout(function () { input.focus(); }, 0);
    } else if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    } else {
      launch.focus();
    }
  }

  function addMessage(role, text, links, restoring) {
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
    if (restoring) return item;
    if (role === 'assistant') item.scrollIntoView({ block: 'start', inline: 'nearest' });
    else log.scrollTop = log.scrollHeight;
    return item;
  }

  function remember(role, text, links) {
    thread.push({ role: role, text: String(text || ''), links: Array.isArray(links) ? links : [] });
    if (thread.length > MAX_STORED) thread = thread.slice(-MAX_STORED);
    updateClear();
    saveThread();
  }

  function ask(question) {
    var q = String(question || '').trim();
    if (!q) return;
    addMessage('user', q);
    remember('user', q);
    if (statusEl) statusEl.textContent = 'Looking that up…';
    fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: q, history: thread.slice(-12) }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          var errText = (res.j && res.j.error) || 'I could not answer just now. Please try again.';
          addMessage('assistant', errText);
          remember('assistant', errText);
        } else {
          addMessage('assistant', res.j.answer, res.j.links);
          remember('assistant', res.j.answer, res.j.links);
        }
      })
      .catch(function () {
        var offline = 'I could not reach the Plan2Photo™ guide. Please check your connection and try again.';
        addMessage('assistant', offline);
        remember('assistant', offline);
      })
      .finally(function () {
        if (statusEl) statusEl.textContent = '';
      });
  }

  function safeHref(href) {
    href = String(href || '');
    return /^(\/(?!\/)|https?:\/\/|#)/i.test(href) ? href : '#';
  }

  (function restore() {
    var data = loadThread();
    if (!data) { updateClear(); return; }
    data.messages.slice(-MAX_STORED).forEach(function (m) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant')) return;
      var links = Array.isArray(m.links) ? m.links.filter(function (l) { return l && l.label; }).map(function (l) {
        return { href: safeHref(l.href), label: String(l.label) };
      }) : [];
      addMessage(m.role, String(m.text || ''), links, true);
      thread.push({ role: m.role, text: String(m.text || ''), links: links });
    });
    updateClear();
    if (thread.length && data.open) setOpen(true);
    if (thread.length) log.scrollTop = log.scrollHeight;
  })();

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      thread = [];
      while (log.firstChild) log.removeChild(log.firstChild);
      if (statusEl) statusEl.textContent = '';
      var s = storage();
      if (s) { try { s.removeItem(STORE_KEY); } catch (e) {} }
      updateClear();
      input.focus();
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
