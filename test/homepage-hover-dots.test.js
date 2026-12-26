'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'p2p-dots-'));

let child;
let port;

function request(reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

describe('homepage shoppable dots stay hidden until a piece is pointed at', () => {
  before(async () => {
    child = spawn(process.execPath, ['server.js'], {
      cwd: ROOT,
      env: { ...process.env, PORT: '0', DATA_DIR, ADMIN_TOKEN: 'test-admin' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('server start timeout')), 8000);
      child.stdout.on('data', chunk => {
        const m = String(chunk).match(/listening on (\d+)/);
        if (m) {
          port = parseInt(m[1], 10);
          clearTimeout(timer);
          resolve();
        }
      });
      child.on('exit', code => {
        clearTimeout(timer);
        reject(new Error('server exited ' + code));
      });
    });
  });

  after(() => {
    if (child) child.kill('SIGTERM');
  });

  it('keeps the 12 labeled homepage pieces and category filters', async () => {
    const res = await request('/');
    assert.equal(res.status, 200);
    const html = res.body;
    const shop = html.slice(html.indexOf('id="shoppable"'), html.indexOf('id="shoppable"') + 20000);
    assert.match(html, /id="shop-count"/);
    assert.equal((shop.match(/class="shop-card"/g) || []).length, 12);
    assert.match(shop, /data-store="furniture"/);
    assert.match(shop, /data-store="kitchen"/);
    assert.match(shop, /data-store="lighting"/);
    assert.match(shop, /data-store="finishes"/);
    assert.match(shop, /class="pin"/);
    assert.match(shop, /Enlarge just this item|pin-tip/);
    assert.match(html, /styles\.css\?v=20261226dots/);
    assert.match(html, /site\.js\?v=20261226dots/);
  });

  it('hides homepage photo dots until hover, keyboard focus, or tap highlight', async () => {
    const css = await request('/css/styles.css');
    assert.equal(css.status, 200);
    assert.match(css.body, /#shoppable \.shop-pins \.pin-dot/);
    assert.match(css.body, /opacity:0/);
    assert.match(css.body, /#shoppable \.shop-pins \.pin:hover \.pin-dot/);
    assert.match(css.body, /#shoppable \.shop-pins \.pin:focus-visible \.pin-dot/);
    assert.match(css.body, /#shoppable \.shop-pins \.pin\.is-hot \.pin-dot/);
    assert.match(css.body, /\.story-room \.shop-pins \.pin:hover \.pin-dot/);
  });

  it('keeps pin buttons available for pointing, keyboard, and product details', async () => {
    const html = (await request('/')).body;
    const shop = html.slice(html.indexOf('id="shop-pins"'), html.indexOf('id="shop-pins"') + 6000);
    assert.match(shop, /<button type="button" class="pin"/);
    assert.match(shop, /aria-label="Brass and Glass Pendant Lights, Set of 2/);
    assert.doesNotMatch(shop, /<button type="button" class="pin"[^>]*hidden/);
    const js = await request('/js/site.js');
    assert.match(js.body, /coarsePointer/);
    assert.match(js.body, /p2pShowTip/);
    assert.match(js.body, /shop-stores/);
  });
});
