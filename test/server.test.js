'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'p2p-test-'));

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

function rawRequest(payload) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, '127.0.0.1', () => socket.write(payload));
    const chunks = [];
    socket.on('data', c => chunks.push(c));
    socket.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    socket.on('error', reject);
    socket.setTimeout(3000, () => { socket.destroy(); reject(new Error('timeout')); });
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

describe('normal routes', () => {
  const routes = ['/', '/gallery', '/pricing', '/about', '/shelters', '/designer-luxury-collection', '/homeowners-designers', '/healthz'];
  for (const route of routes) {
    it('GET ' + route + ' returns 200', async () => {
      const res = await request({ path: route });
      assert.equal(res.status, 200);
      if (route === '/healthz') assert.equal(res.body, 'ok');
      else assert.match(res.headers['content-type'] || '', /text\/html/);
    });
  }
});

describe('normal trailing-slash redirects', () => {
  const cases = [
    ['/gallery/', '/gallery'],
    ['/pricing/', '/pricing'],
    ['/about/', '/about'],
    ['/shelters/', '/shelters'],
    ['/designer-luxury-collection/', '/designer-luxury-collection'],
    ['/homeowners-designers/', '/homeowners-designers'],
    ['/gallery/?utm=1', '/gallery?utm=1'],
    ['/caf%C3%A9/', '/café'],
  ];
  for (const [from, to] of cases) {
    it(from + ' redirects to ' + to, async () => {
      const res = await request({ path: from });
      assert.equal(res.status, 301);
      assert.equal(res.headers.location, to);
    });
  }

  it('does not redirect the home page slash', async () => {
    const res = await request({ path: '/' });
    assert.equal(res.status, 200);
  });

  it('redirects /gallery.html to /gallery', async () => {
    const res = await request({ path: '/gallery.html' });
    assert.equal(res.status, 301);
    assert.equal(res.headers.location, '/gallery');
  });

  it('redirects legacy /homeowners to /homeowners-designers', async () => {
    const res = await request({ path: '/homeowners' });
    assert.equal(res.status, 301);
    assert.equal(res.headers.location, '/homeowners-designers');
  });

  it('redirects www to the canonical host', async () => {
    const res = await request({ path: '/gallery', headers: { Host: 'www.plan2photo.com' } });
    assert.equal(res.status, 301);
    assert.equal(res.headers.location, 'https://plan2photo.com/gallery');
  });
});

describe('malformed URL payloads', () => {
  const bad = [
    '/%E2%80%A8/',
    '/%E2%80%A8',
    '/gallery/%E2%80%A8/',
    '/%E2%80%A9/',
    '/%E0%A4%A',
    '/%E0%A4%A/',
    '/%zz/',
    '/foo%',
    '/foo%2',
    '/%/',
    '/%0d%0a/',
    '/%0a/',
    '/%0d/',
    '/%00/',
    '/%09/',
    '/foo%0d%0aLocation:%20https://evil.example/',
    '/%C4%80/',
  ];

  for (const reqPath of bad) {
    it('handles ' + reqPath + ' without crashing', async () => {
      const res = await request({ path: reqPath });
      assert.ok([301, 400, 404].includes(res.status), 'unexpected status ' + res.status + ' for ' + reqPath);
      if (res.status === 301) {
        const loc = res.headers.location || '';
        assert.ok(loc, 'redirect missing Location');
        assert.doesNotMatch(loc, /[\u0000-\u001f\u007f\u2028\u2029]/);
        assert.doesNotThrow(() => http.validateHeaderValue('Location', loc));
      }
      if (['/%E2%80%A8/', '/%E2%80%A8', '/gallery/%E2%80%A8/', '/%E2%80%A9/', '/%E0%A4%A', '/%E0%A4%A/', '/%zz/', '/foo%', '/foo%2', '/%/', '/%0d%0a/', '/%0a/', '/%0d/', '/%00/', '/%09/'].includes(reqPath)) {
        assert.equal(res.status, 400);
      }
    });
  }

  it('returns 400 for an invalid raw HTTP request and stays healthy', async () => {
    const raw = await rawRequest('NOT A VALID HTTP REQUEST\r\n\r\n');
    assert.match(raw, /^HTTP\/1\.[01] 400 /);
    const health = await request({ path: '/healthz' });
    assert.equal(health.status, 200);
    assert.equal(health.body, 'ok');
  });

  it('keeps /healthz healthy after malformed requests', async () => {
    for (const reqPath of ['/%E2%80%A8/', '/%E0%A4%A', '/%0d%0a/', '/%00/']) {
      const res = await request({ path: reqPath });
      assert.equal(res.status, 400);
    }
    const health = await request({ path: '/healthz' });
    assert.equal(health.status, 200);
    assert.equal(health.body, 'ok');
    assert.equal(child.exitCode, null);
  });
});

const OLD_FREE_TIER = [
  /watermarked, reduced-resolution images that cannot be saved/i,
  /cannot be saved/i,
  /deleted after 24 hours/i,
  /no download or save button/i,
];

describe('free everyday pricing copy', () => {
  const publicPages = [
    '/',
    '/pricing',
    '/about',
    '/gallery',
    '/homeowners-designers',
    '/showrooms-dealers',
    '/designer-luxury-collection',
    '/designer-luxury-collection/regions',
    '/shelters',
  ];

  it('serves Free Everyday Preview above paid upgrades on /pricing', async () => {
    const res = await request({ path: '/pricing' });
    assert.equal(res.status, 200);
    const html = res.body;
    const freeAt = html.indexOf('Free Everyday Preview');
    const upgradesAt = html.indexOf('High-Resolution &amp; Pro Upgrades');
    assert.ok(freeAt > -1, 'missing Free Everyday Preview');
    assert.ok(upgradesAt > -1, 'missing High-Resolution & Pro Upgrades');
    assert.ok(freeAt < upgradesAt, 'Free Everyday Preview should appear above paid upgrades');
    assert.match(html, /\$0/);
    assert.match(html, /no credit card/i);
    assert.match(html, /limited number of free, clean, unwatermarked standard-resolution/i);
    assert.match(html, /renders you can save/i);
    assert.match(html, /960&times;540/);
    assert.match(html, /Room set<\/h3><div class="amt">\$39/);
    assert.match(html, /Exterior set<\/h3><div class="amt">\$59/);
    assert.match(html, /Realtor pack<\/h3><div class="amt">\$99–149/);
    assert.match(html, /Trade<\/h3><div class="amt">\$89/);
    assert.match(html, /Team<\/h3><div class="amt">\$249/);
    assert.match(html, /Early pricing, subject to change/);
    assert.match(html, /id="waitlist-form"/);
    assert.match(html, /Join the waiting list/);
    assert.doesNotMatch(html, /Plan2Photo®/);
  });

  for (const route of publicPages) {
    it(route + ' has no leftover watermarked no-save free-tier copy', async () => {
      const res = await request({ path: route });
      assert.equal(res.status, 200);
      for (const pattern of OLD_FREE_TIER) {
        assert.doesNotMatch(res.body, pattern, route + ' still contains ' + pattern);
      }
      assert.match(res.body, /unwatermarked standard-resolution renders they can save|unwatermarked standard-resolution renders you can save/);
      assert.match(res.body, /Plan2Photo™|Plan2Photo<sup>™<\/sup>/);
      assert.doesNotMatch(res.body, /Plan2Photo®/);
    });
  }

  it('homepage and about summarize free everyday use plus optional upgrades', async () => {
    const home = await request({ path: '/' });
    const about = await request({ path: '/about' });
    assert.match(home.body, /Free for regular customers/);
    assert.match(home.body, /See pricing/);
    assert.match(about.body, /free for regular customers/i);
    assert.match(about.body, /\$39 for a room set/);
    assert.match(about.body, /Early pricing, subject to change/);
  });

  it('llms.txt describes the free saveable standard-resolution tier', async () => {
    const res = await request({ path: '/llms.txt' });
    assert.equal(res.status, 200);
    for (const pattern of OLD_FREE_TIER) {
      assert.doesNotMatch(res.body, pattern);
    }
    assert.match(res.body, /Free Everyday Preview/);
    assert.match(res.body, /renders they can save/);
    assert.match(res.body, /Room set \$39/);
  });

  it('waitlist form still accepts a valid signup', async () => {
    const res = await request({
      method: 'POST',
      path: '/api/waitlist',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Homeowner',
        email: 'homeowner@example.com',
        role: 'Homeowner',
        message: 'Need a kitchen render',
      }),
    });
    assert.equal(res.status, 200);
    const saved = fs.readFileSync(path.join(DATA_DIR, 'waitlist.jsonl'), 'utf8');
    assert.match(saved, /homeowner@example.com/);
  });
});
