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
