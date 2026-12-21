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
  const routes = ['/', '/gallery', '/pricing', '/about', '/guide', '/shelters', '/designer-luxury-collection', '/homeowners-designers', '/healthz'];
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
    ['/guide/', '/guide'],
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

  it('redirects /guide.html to /guide', async () => {
    const res = await request({ path: '/guide.html' });
    assert.equal(res.status, 301);
    assert.equal(res.headers.location, '/guide');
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
    '/guide',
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

describe('gallery kitchen cabinet comparison', () => {
  const assets = [
    'int-kitchen-painted-shaker.jpg',
    'int-kitchen-painted-shaker.webp',
    'int-kitchen-painted-shaker-800.webp',
    'int-kitchen-painted-raised-panel.jpg',
    'int-kitchen-painted-raised-panel.webp',
    'int-kitchen-painted-raised-panel-800.webp',
    'int-kitchen-wood-shaker.jpg',
    'int-kitchen-wood-shaker.webp',
    'int-kitchen-wood-shaker-800.webp',
    'int-kitchen-wood-raised-panel.jpg',
    'int-kitchen-wood-raised-panel.webp',
    'int-kitchen-wood-raised-panel-800.webp',
  ];

  it('shows the paired kitchen cabinet comparison on /gallery', async () => {
    const res = await request({ path: '/gallery' });
    assert.equal(res.status, 200);
    const html = res.body;
    assert.match(html, /Same Kitchen, Different Cabinet Door Styles &amp; Finishes/);
    assert.match(html, /Plan2Photo™ lets homeowners, designers, and builders compare cabinet door styles \(flat-panel Shaker vs\. raised panel\) and finishes \(painted vs\. stained wood\) inside the exact same kitchen before ordering cabinets/);
    assert.match(html, /Painted cream-white cabinets/);
    assert.match(html, /Stained wood cabinets/);
    const paintedShaker = html.indexOf('/img/int-kitchen-painted-shaker.jpg');
    const paintedRaised = html.indexOf('/img/int-kitchen-painted-raised-panel.jpg');
    const woodShaker = html.indexOf('/img/int-kitchen-wood-shaker.jpg');
    const woodRaised = html.indexOf('/img/int-kitchen-wood-raised-panel.jpg');
    assert.ok(paintedShaker > -1, 'missing painted Shaker image');
    assert.ok(paintedRaised > paintedShaker, 'painted raised-panel should follow painted Shaker');
    assert.ok(woodShaker > paintedRaised, 'stained wood Shaker should follow the painted row');
    assert.ok(woodRaised > woodShaker, 'stained wood raised-panel should follow stained wood Shaker');
    assert.match(html, /alt="Painted cream-white cabinets with flat-panel Shaker doors"/);
    assert.match(html, /alt="Painted cream-white cabinets with raised-panel doors"/);
    assert.match(html, /alt="Stained wood cabinets with flat-panel Shaker doors"/);
    assert.match(html, /alt="Stained wood cabinets with raised-panel doors"/);
    assert.match(html, /int-kitchen-painted-shaker-800\.webp/);
    assert.match(html, /int-kitchen-wood-raised-panel-800\.webp/);
    assert.doesNotMatch(html, /Plan2Photo®/);
    assert.doesNotMatch(html, /\$\d/);
  });

  it('uses the stained wood raised-panel kitchen in the homepage hero', async () => {
    const res = await request({ path: '/' });
    assert.equal(res.status, 200);
    const html = res.body;
    const hero = html.slice(html.indexOf('<section class="hero">'), html.indexOf('id="luxury-exteriors"'));
    assert.match(hero, /int-kitchen-wood-raised-panel\.jpg/);
    assert.match(hero, /int-kitchen-wood-raised-panel\.webp/);
    assert.match(hero, /int-kitchen-wood-raised-panel-800\.webp/);
    assert.match(hero, /Photorealistic Plan2Photo™ rendering of a kitchen with stained wood raised-panel cabinets/);
    assert.match(hero, /circles on the pendant light, bar stool, faucet, and range hood/);
    assert.match(hero, /data-name="Glass Dome Pendant Light"[^>]*left:39\.6%;top:28\.2%/);
    assert.match(hero, /data-name="Stained Wood Range Hood"[^>]*left:62%;top:31\.6%/);
    assert.match(hero, /data-name="Chrome Kitchen Faucet"[^>]*left:16\.8%;top:50\.1%/);
    assert.match(hero, /data-name="Wood Bar Stool"[^>]*left:37\.4%;top:86\.4%/);
    assert.doesNotMatch(hero, /\/img\/int-kitchen\.jpg/);
    assert.match(html, /Houses rendered before they are built/);
    assert.match(html, /ext-coastal-home\.jpg/);
    assert.match(html, /ext-limestone-timber\.jpg/);
    assert.match(html, /ext-lowcountry-estate\.jpg/);
    assert.match(html, /ext-contemporary-stucco\.jpg/);
    assert.match(html, /id="shoppable"/);
    assert.match(html, /Photorealistic Plan2Photo™ kitchen rendering used as a sample shoppable room/);
    assert.doesNotMatch(html, /Plan2Photo®/);
  });

  it('serves the kitchen comparison JPEG and WebP assets', async () => {
    for (const file of assets) {
      const res = await request({ path: '/img/' + file });
      assert.equal(res.status, 200, file + ' should be served');
      const type = res.headers['content-type'] || '';
      if (file.endsWith('.jpg')) assert.match(type, /image\/jpeg/);
      else assert.match(type, /image\/webp/);
    }
  });
});

describe('rendering guide page', () => {
  it('serves the guide at the clean /guide URL', async () => {
    const res = await request({ path: '/guide' });
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'] || '', /text\/html/);
    const html = res.body;
    const guideCopy = html.replace(/<div id="p2p-assistant"[\s\S]*$/, '');
    assert.match(html, /<h1>Want to make your renderings even better\? Read this\.<\/h1>/);
    assert.match(html, /Start with a clean input/);
    assert.match(html, /crisp floor plan or a well-lit room photo/);
    assert.match(html, /architectural style and finish palette/);
    assert.match(html, /real room dimensions intact/);
    assert.match(html, /exactly what to change, and what to leave untouched/);
    assert.match(html, /the window on the left wall/);
    assert.match(html, /the upper cabinets beside the doorway/);
    assert.match(html, /the island pendant lights/);
    assert.match(html, /Instead of saying/);
    assert.match(html, /Try saying/);
    assert.match(html, /Window placement or size/);
    assert.match(html, /Cabinets behind a door or odd trim/);
    assert.match(html, /Cabinet door style, paint, or stain/);
    assert.match(html, /Hardware, fixtures, and lighting/);
    assert.match(html, /Exteriors and landscaping/);
    assert.match(html, /Built-in quality check/);
    assert.match(html, /small visual glitches/);
    assert.match(html, /data-try/);
    assert.match(html, /aria-current="page">Guide/);
    assert.doesNotMatch(html, /Plan2Photo®/);
    assert.doesNotMatch(guideCopy, /\$\d/);
    assert.doesNotMatch(guideCopy, /\bAI\b/);
    assert.doesNotMatch(guideCopy, /prompt engineering/i);
    assert.match(html, /id="p2p-assistant-launch"/);
  });

  it('links to the guide from the homepage nav and footer', async () => {
    const res = await request({ path: '/' });
    assert.equal(res.status, 200);
    assert.match(res.body, /<a class="lnk" href="\/guide">Guide<\/a>/);
    assert.match(res.body, /<a href="\/guide">Want to make your renderings even better\? Read this\.<\/a>/);
  });

  it('lists the guide in the core sitemap and llms.txt', async () => {
    const sitemap = await request({ path: '/sitemaps/sitemap-core.xml' });
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.body, /https:\/\/plan2photo.com\/guide/);
    const llms = await request({ path: '/llms.txt' });
    assert.equal(llms.status, 200);
    assert.match(llms.body, /https:\/\/plan2photo.com\/guide/);
  });
});

describe('live-only pages synced from plan2photo.com', () => {
  it('serves Guided Site Journeys, Financing Options and Affiliate Disclosure with the assistant and Guide link', async () => {
    for (const route of ['/journeys', '/financing-options', '/affiliate-disclosure']) {
      const res = await request({ path: route });
      assert.equal(res.status, 200, route);
      assert.match(res.body, /id="p2p-assistant-launch"/, route);
      assert.match(res.body, /<a class="lnk" href="\/guide">Guide<\/a>/, route);
      assert.match(res.body, /\/img\/header-dark\.png/, route);
    }
    const home = await request({ path: '/' });
    assert.match(home.body, /Guided Site Journeys/);
    assert.match(home.body, /id="p2p-assistant-launch"/);
  });

  it('keeps the live redirects for Adopt-a-Dog, financing and affiliate', async () => {
    const adopt = await request({ path: '/adopt-a-dog?x=1' });
    assert.equal(adopt.status, 302);
    assert.equal(adopt.headers.location, 'https://plan2photo-shelter-tool-production.up.railway.app/?x=1');
    const fin = await request({ path: '/financing' });
    assert.equal(fin.status, 301);
    assert.equal(fin.headers.location, '/financing-options');
    const aff = await request({ path: '/affiliate' });
    assert.equal(aff.status, 301);
    assert.equal(aff.headers.location, '/affiliate-disclosure');
  });

  it('serves the synced journeys assets and current logo files', async () => {
    for (const asset of ['/css/journeys.css', '/js/journeys.js', '/img/header-dark.png', '/img/plan2photo-app-icon-192.png', '/img/adopt-a-dog-callout-willow.jpg']) {
      const res = await request({ path: asset });
      assert.equal(res.status, 200, asset);
    }
  });
});
