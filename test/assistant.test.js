'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { answerQuestion, PROMPTS } = require('../lib/assistant-guide');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'p2p-assistant-'));
const PUBLIC_PAGES = [
  '/',
  '/gallery',
  '/pricing',
  '/about',
  '/guide',
  '/shelters',
  '/designer-luxury-collection',
  '/designer-luxury-collection/regions',
  '/homeowners-designers',
  '/showrooms-dealers',
  '/this-page-does-not-exist',
];

let child;
let port;

function request(opts) {
  const { method = 'GET', path: reqPath = '/', headers = {}, body } = opts;
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port,
      method,
      path: reqPath,
      headers,
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function waitForListen(proc, timeoutMs) {
  const start = Date.now();
  let buf = '';
  return new Promise((resolve, reject) => {
    const onData = chunk => {
      buf += chunk.toString('utf8');
      const m = buf.match(/listening on (\d+)/);
      if (m) {
        proc.stdout.off('data', onData);
        resolve(parseInt(m[1], 10));
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', chunk => { buf += chunk.toString('utf8'); });
    proc.on('exit', code => reject(new Error('server exited before listen: ' + code + ' ' + buf)));
    const timer = setInterval(() => {
      if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error('server listen timeout: ' + buf));
      }
    }, 50);
  });
}

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/local/bin/google-chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p));
}

async function waitForChrome(debugPort, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch('http://127.0.0.1:' + debugPort + '/json/version');
      if (res.ok) return;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 50));
  }
  throw new Error('Chrome debug port did not open');
}

class CdpPage {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
        else resolve(msg.result);
      }
    });
  }
  send(method, params) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text || 'evaluate failed');
    }
    return result.result.value;
  }
}

async function withBrowser(run) {
  const bin = chromePath();
  assert.ok(bin, 'Chrome is required for AI Assistant interaction tests');
  const debugPort = 9200 + Math.floor(Math.random() * 500);
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'p2p-chrome-'));
  const chrome = spawn(bin, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--remote-allow-origins=*',
    '--remote-debugging-port=' + debugPort,
    '--user-data-dir=' + userData,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    await waitForChrome(debugPort, 8000);
    const created = await fetch('http://127.0.0.1:' + debugPort + '/json/new?about:blank', { method: 'PUT' });
    const target = await created.json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve);
      ws.addEventListener('error', reject);
    });
    const page = new CdpPage(ws);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await run(page);
    ws.close();
  } finally {
    chrome.kill('SIGTERM');
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch (e) {}
  }
}

async function openPage(page, route) {
  await page.send('Page.navigate', { url: 'http://127.0.0.1:' + port + route });
  const start = Date.now();
  while (Date.now() - start < 8000) {
    const ready = await page.evaluate('document.readyState === "complete" && !!document.getElementById("p2p-assistant-launch")');
    if (ready) return;
    await new Promise(r => setTimeout(r, 50));
  }
  throw new Error('page did not load assistant on ' + route);
}

before(async () => {
  child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: Object.assign({}, process.env, {
      PORT: '0',
      DATA_DIR,
      ADMIN_TOKEN: '',
      CANONICAL_HOST: 'plan2photo.com',
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  port = await waitForListen(child, 5000);
});

after(() => {
  if (child && !child.killed) child.kill('SIGTERM');
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch (e) {}
});

describe('AI Assistant presence', () => {
  for (const route of PUBLIC_PAGES) {
    it(route + ' includes the floating AI Assistant', async () => {
      const res = await request({ path: route });
      assert.ok([200, 404].includes(res.status), route + ' status ' + res.status);
      assert.match(res.body, /id="p2p-assistant-launch"/);
      assert.match(res.body, /AI Assistant/);
      assert.match(res.body, /aria-controls="p2p-assistant-panel"/);
      assert.match(res.body, /id="p2p-assistant-panel"/);
      assert.match(res.body, /role="dialog"/);
      assert.match(res.body, /How does Plan2Photo™ work\?/);
      assert.match(res.body, /Render my plans or photo/);
      assert.match(res.body, /Explore House &amp; Pool Plans/);
      assert.match(res.body, /Free Adopt-a-Dog Shelter Tool/);
      assert.match(res.body, /Verified Partner Catalog &amp; Pricing/);
      assert.match(res.body, /\/js\/assistant\.js/);
      assert.doesNotMatch(res.body, /Plan2Photo®/);
    });
  }

  it('does not inject the assistant into the admin sign-in page', async () => {
    const res = await request({ path: '/admin' });
    assert.equal(res.status, 401);
    assert.doesNotMatch(res.body, /p2p-assistant-launch/);
  });

  it('serves the assistant script and styles', async () => {
    const js = await request({ path: '/js/assistant.js' });
    const css = await request({ path: '/css/styles.css' });
    assert.equal(js.status, 200);
    assert.equal(css.status, 200);
    assert.match(js.body, /p2p-assistant-launch/);
    assert.match(js.body, /Escape/);
    assert.match(css.body, /\.p2p-assistant-launch/);
    assert.match(css.body, /safe-area-inset-bottom/);
  });
});

describe('AI Assistant guide answers', () => {
  it('answers the core quick-start prompts from current site facts', () => {
    const how = answerQuestion('How does Plan2Photo™ work?');
    assert.equal(how.topic, 'how');
    assert.match(how.answer, /architectural plans or an ordinary photo/i);
    assert.match(how.answer, /unwatermarked standard-resolution renders you can save/);

    const render = answerQuestion('Render my plans or photo');
    assert.equal(render.topic, 'render');
    assert.ok(render.links.some(l => l.href === 'https://plan2photo-app-production.up.railway.app/try'));

    const house = answerQuestion('Explore House & Pool Plans');
    assert.equal(house.topic, 'house-pool');
    assert.match(house.answer, /no separate house-plan store/i);
    assert.ok(house.links.some(l => l.href === '/gallery'));

    const shelters = answerQuestion('Free Adopt-a-Dog Shelter Tool');
    assert.equal(shelters.topic, 'shelters');
    assert.match(shelters.answer, /live adoption feed is not connected yet/i);
    assert.match(shelters.answer, /never breeders and never dogs for sale/i);

    const catalog = answerQuestion('Verified Partner Catalog & Pricing');
    assert.equal(catalog.topic, 'catalog');
    assert.match(catalog.answer, /unwatermarked standard-resolution renders you can save/);
    assert.match(catalog.answer, /preview only/i);
    assert.match(catalog.answer, /no live lender or affiliate shopping feeds/i);
    assert.match(catalog.answer, /Room set \$39/);
  });

  it('keeps fallback answers honest about coming-soon features', () => {
    const fallback = answerQuestion('Can you book a contractor in Ohio tomorrow?');
    assert.equal(fallback.topic, 'fallback');
    assert.match(fallback.answer, /free, unwatermarked standard-resolution renders they can save/);
    assert.match(fallback.answer, /Connected lenders, live partner prices, and the live adoption feed are not available yet/);
  });

  it('POST /api/assistant returns a helpful answer', async () => {
    const res = await request({
      method: 'POST',
      path: '/api/assistant',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Is Plan2Photo free?' }),
    });
    assert.equal(res.status, 200);
    const data = JSON.parse(res.body);
    assert.equal(data.ok, true);
    assert.match(data.answer, /no credit card/i);
    assert.match(data.answer, /unwatermarked standard-resolution renders you can save/);
    assert.equal(data.prompts.length, PROMPTS.length);
  });

  it('rejects an empty assistant question', async () => {
    const res = await request({
      method: 'POST',
      path: '/api/assistant',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '   ' }),
    });
    assert.equal(res.status, 400);
  });
});

describe('AI Assistant open, close, and interaction', () => {
  it('opens, answers a prompt and a typed question, then closes with Escape', async () => {
    await withBrowser(async page => {
      await openPage(page, '/');
      const closed = await page.evaluate(`({
        expanded: document.getElementById('p2p-assistant-launch').getAttribute('aria-expanded'),
        hidden: document.getElementById('p2p-assistant-panel').hidden,
        label: document.getElementById('p2p-assistant-launch').textContent.trim()
      })`);
      assert.equal(closed.expanded, 'false');
      assert.equal(closed.hidden, true);
      assert.match(closed.label, /AI Assistant/);

      await page.evaluate('document.getElementById("p2p-assistant-launch").click()');
      await page.evaluate('new Promise(r => setTimeout(r, 50))');
      const opened = await page.evaluate(`({
        expanded: document.getElementById('p2p-assistant-launch').getAttribute('aria-expanded'),
        hidden: document.getElementById('p2p-assistant-panel').hidden,
        active: document.activeElement && document.activeElement.id
      })`);
      assert.equal(opened.expanded, 'true');
      assert.equal(opened.hidden, false);
      assert.equal(opened.active, 'p2p-assistant-input');

      await page.evaluate('document.querySelector(\'[data-prompt="How does Plan2Photo™ work?"]\').click()');
      const promptAnswered = await page.evaluate(`new Promise(resolve => {
        const start = Date.now();
        const tick = () => {
          const text = document.getElementById('p2p-assistant-log').textContent;
          if (/unwatermarked standard-resolution renders you can save/.test(text) || Date.now() - start > 4000) resolve(text);
          else setTimeout(tick, 50);
        };
        tick();
      })`);
      assert.match(promptAnswered, /How does Plan2Photo™ work\?/);
      assert.match(promptAnswered, /unwatermarked standard-resolution renders you can save/);
      assert.match(promptAnswered, /Try it free|How it works/);

      await page.evaluate(`(() => {
        const input = document.getElementById('p2p-assistant-input');
        input.value = 'Is the Adopt-a-Dog feed live?';
        document.getElementById('p2p-assistant-form').requestSubmit();
      })()`);
      const typedAnswered = await page.evaluate(`new Promise(resolve => {
        const start = Date.now();
        const tick = () => {
          const text = document.getElementById('p2p-assistant-log').textContent;
          if (/live adoption feed is not connected yet/.test(text) || Date.now() - start > 4000) resolve(text);
          else setTimeout(tick, 50);
        };
        tick();
      })`);
      assert.match(typedAnswered, /live adoption feed is not connected yet/);
      assert.match(typedAnswered, /For Shelters/);

      await page.evaluate('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
      const afterEscape = await page.evaluate(`({
        expanded: document.getElementById('p2p-assistant-launch').getAttribute('aria-expanded'),
        hidden: document.getElementById('p2p-assistant-panel').hidden
      })`);
      assert.equal(afterEscape.expanded, 'false');
      assert.equal(afterEscape.hidden, true);
    });
  });

  it('shows the assistant on gallery and pricing after load', async () => {
    await withBrowser(async page => {
      for (const route of ['/gallery', '/pricing', '/shelters']) {
        await openPage(page, route);
        const present = await page.evaluate('!!document.getElementById("p2p-assistant-launch") && document.getElementById("p2p-assistant-launch").textContent.includes("AI Assistant")');
        assert.equal(present, true, route);
      }
    });
  });
});

describe('AI Assistant conversation persists across pages', () => {
  const logState = `(() => {
    const log = document.getElementById('p2p-assistant-log');
    const clear = document.getElementById('p2p-assistant-clear');
    return {
      text: log.textContent,
      count: log.querySelectorAll('.p2p-assistant-msg').length,
      links: log.querySelectorAll('.p2p-assistant-links a').length,
      open: document.getElementById('p2p-assistant-launch').getAttribute('aria-expanded'),
      clearHidden: clear ? clear.hidden : null,
      stored: sessionStorage.getItem('p2p-assistant-thread-v1')
    };
  })()`;
  const waitFor = (pattern) => `new Promise(resolve => {
    const start = Date.now();
    const tick = () => {
      const text = document.getElementById('p2p-assistant-log').textContent;
      if (${pattern}.test(text) || Date.now() - start > 4000) resolve(text);
      else setTimeout(tick, 50);
    };
    tick();
  })`;

  it('restores the Q&A thread and open drawer on the next page, and Clear empties it', async () => {
    await withBrowser(async page => {
      await openPage(page, '/');
      await page.evaluate('sessionStorage.clear()');
      await page.evaluate('document.getElementById("p2p-assistant-launch").click()');
      await page.evaluate(`(() => {
        const input = document.getElementById('p2p-assistant-input');
        input.value = 'How does Plan2Photo™ work?';
        document.getElementById('p2p-assistant-form').requestSubmit();
      })()`);
      await page.evaluate(waitFor('/unwatermarked standard-resolution renders you can save/'));
      await page.evaluate(`(() => {
        const input = document.getElementById('p2p-assistant-input');
        input.value = 'Is the Adopt-a-Dog feed live?';
        document.getElementById('p2p-assistant-form').requestSubmit();
      })()`);
      await page.evaluate(waitFor('/live adoption feed is not connected yet/'));
      const before = await page.evaluate(logState);
      assert.equal(before.count, 4);
      assert.ok(before.links > 0, 'answers include links');
      assert.equal(before.open, 'true');
      assert.equal(before.clearHidden, false);
      assert.ok(before.stored && before.stored.includes('Adopt-a-Dog'), 'thread saved in sessionStorage');

      for (const route of ['/journeys', '/financing-options', '/guide']) {
        await openPage(page, route);
        const after = await page.evaluate(logState);
        assert.equal(after.count, 4, 'same message count on ' + route);
        assert.equal(after.links, before.links, 'answer links restored on ' + route);
        assert.match(after.text, /How does Plan2Photo™ work\?/);
        assert.match(after.text, /unwatermarked standard-resolution renders you can save/);
        assert.match(after.text, /Is the Adopt-a-Dog feed live\?/);
        assert.match(after.text, /live adoption feed is not connected yet/);
        assert.equal(after.open, 'true', 'drawer stays open on ' + route);
        assert.equal(after.clearHidden, false);
      }

      await page.evaluate('document.getElementById("p2p-assistant-clear").click()');
      const cleared = await page.evaluate(logState);
      assert.equal(cleared.count, 0);
      assert.equal(cleared.clearHidden, true);
      assert.equal(cleared.stored, null);

      await openPage(page, '/pricing');
      const fresh = await page.evaluate(logState);
      assert.equal(fresh.count, 0, 'cleared thread does not come back');
      assert.equal(fresh.open, 'false');
    });
  });

  it('does not reopen the drawer on the next page if the visitor closed it', async () => {
    await withBrowser(async page => {
      await openPage(page, '/');
      await page.evaluate('sessionStorage.clear()');
      await page.evaluate('document.getElementById("p2p-assistant-launch").click()');
      await page.evaluate(`(() => {
        const input = document.getElementById('p2p-assistant-input');
        input.value = 'How does Plan2Photo™ work?';
        document.getElementById('p2p-assistant-form').requestSubmit();
      })()`);
      await page.evaluate(waitFor('/unwatermarked standard-resolution renders you can save/'));
      await page.evaluate('document.getElementById("p2p-assistant-close").click()');
      await openPage(page, '/journeys');
      const after = await page.evaluate(logState);
      assert.equal(after.count, 2);
      assert.equal(after.open, 'false');
      await page.evaluate('document.getElementById("p2p-assistant-launch").click()');
      const reopened = await page.evaluate(logState);
      assert.equal(reopened.open, 'true');
      assert.match(reopened.text, /unwatermarked standard-resolution renders you can save/);
    });
  });
});
