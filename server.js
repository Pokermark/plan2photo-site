// Plan2Photo marketing site: static files + waitlist API. No dependencies.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { answerQuestion } = require('./lib/assistant-guide');
const { ASSISTANT_SNIPPET, injectAssistant } = require('./lib/assistant-widget');

const PORT = parseInt(process.env.PORT || '8080', 10);
const PUBLIC = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, '.localdata'));
const DATA_FILE = path.join(DATA_DIR, 'waitlist.jsonl');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const CANONICAL_HOST = (process.env.CANONICAL_HOST || 'plan2photo.com').toLowerCase();
fs.mkdirSync(DATA_DIR, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8' };
const ROUTES = { '/': 'index.html', '/gallery': 'gallery.html', '/pricing': 'pricing.html', '/about': 'about.html', '/guide': 'guide.html' };
const ROLES = ['Homeowner', 'Contractor', 'Remodeler', 'Realtor', 'Landscaper', 'Paint store', 'Designer or architect', 'Other'];

function secHeaders(res) {
  // SEO: the Railway service hostname is a duplicate of plan2photo.com, so ask search engines not to index it.
  const reqHost = String((res.req && res.req.headers.host) || '').toLowerCase().split(':')[0];
  if (reqHost.endsWith('.up.railway.app')) res.setHeader('X-Robots-Tag', 'noindex, follow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}
function failSafe(res, code, body) {
  try {
    if (res.writableEnded || res.destroyed) return;
    if (res.headersSent) { res.end(); return; }
    res.writeHead(code || 400, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body || 'Bad request');
  } catch (e) { try { res.destroy(); } catch (e2) {} }
}
function isSafeHeaderValue(value) {
  const v = String(value == null ? '' : value);
  if (!v || /[\u0000-\u0008\u000a-\u001f\u007f]/.test(v)) return false;
  try { http.validateHeaderValue('Location', v); return true; } catch (e) { return false; }
}
function safeLocation(location) {
  const raw = String(location == null ? '' : location);
  if (isSafeHeaderValue(raw)) return raw;
  try {
    const encoded = encodeURI(raw);
    if (isSafeHeaderValue(encoded)) return encoded;
  } catch (e) {}
  return '';
}
function send(res, code, body, type, extra) {
  try {
    secHeaders(res);
    res.writeHead(code, Object.assign({ 'Content-Type': type || 'text/plain; charset=utf-8' }, extra || {}));
    res.end(body);
  } catch (e) { failSafe(res, 400, 'Bad request'); }
}
function json(res, code, obj) { send(res, code, JSON.stringify(obj), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store' }); }
function redirect(res, code, location, extra) {
  const loc = safeLocation(location);
  if (!loc) return send(res, 400, 'Bad request');
  try {
    secHeaders(res);
    res.writeHead(code, Object.assign({ Location: loc }, extra || {}));
    res.end();
  } catch (e) { failSafe(res, 400, 'Bad request'); }
}
function hasUnsafeUrlChars(s) {
  return /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(String(s || ''));
}

const ASSISTANT_ETAG = crypto.createHash('sha1').update(ASSISTANT_SNIPPET).digest('hex').slice(0, 8);

function sendHtml(req, res, code, html, extra) {
  try {
    const body = Buffer.from(injectAssistant(html), 'utf8');
    secHeaders(res);
    const headers = Object.assign({ 'Content-Type': 'text/html; charset=utf-8' }, extra || {});
    const ae = String(req.headers['accept-encoding'] || '');
    if (/\bgzip\b/.test(ae)) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      res.writeHead(code, headers);
      if (req.method === 'HEAD') return res.end();
      return res.end(zlib.gzipSync(body));
    }
    headers['Content-Length'] = body.length;
    res.writeHead(code, headers);
    if (req.method === 'HEAD') return res.end();
    res.end(body);
  } catch (e) { failSafe(res, code || 400, 'Bad request'); }
}

function serveFile(req, res, file, code) {
  fs.stat(file, (err, st) => {
    try {
      if (err || !st.isFile()) return notFound(req, res);
      const ext = path.extname(file).toLowerCase();
      const type = TYPES[ext] || 'application/octet-stream';
      const etag = '"' + st.size.toString(16) + '-' + Math.round(st.mtimeMs).toString(16) + (ext === '.html' ? '-' + ASSISTANT_ETAG : '') + '"';
      const cache = ext === '.html' ? 'no-cache' : (['.webp', '.jpg', '.png', '.svg', '.ico'].includes(ext) ? 'public, max-age=604800' : 'public, max-age=3600');
      secHeaders(res);
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': cache }); return res.end(); }
      if (ext === '.html') {
        return fs.readFile(file, (readErr, buf) => {
          if (readErr) return notFound(req, res);
          sendHtml(req, res, code || 200, buf, { 'Cache-Control': cache, ETag: etag });
        });
      }
      const headers = { 'Content-Type': type, 'Cache-Control': cache, ETag: etag };
      const compressible = ['.css', '.js', '.svg', '.txt', '.xml', '.json'].includes(ext);
      const ae = String(req.headers['accept-encoding'] || '');
      let stream = fs.createReadStream(file);
      stream.on('error', () => failSafe(res, 500, 'Server error'));
      if (compressible && /\bgzip\b/.test(ae)) { headers['Content-Encoding'] = 'gzip'; headers['Vary'] = 'Accept-Encoding'; res.writeHead(code || 200, headers); stream.pipe(zlib.createGzip()).pipe(res); }
      else { headers['Content-Length'] = st.size; res.writeHead(code || 200, headers); if (req.method === 'HEAD') return res.end(); stream.pipe(res); }
    } catch (e) { failSafe(res, 400, 'Bad request'); }
  });
}
function notFound(req, res) { serve404(req, res); }
function serve404(req, res) {
  fs.readFile(path.join(PUBLIC, '404.html'), (err, buf) => {
    try { sendHtml(req, res, 404, err ? 'Not found' : buf, { 'Cache-Control': 'no-cache' }); }
    catch (e) { failSafe(res, 404, 'Not found'); }
  });
}

// ---- waitlist storage (append-only JSON lines on the persistent volume) ----
function readEntries() {
  let txt = '';
  try { txt = fs.readFileSync(DATA_FILE, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const entries = []; const deleted = new Set();
  for (const line of txt.split('\n')) {
    if (!line.trim()) continue;
    try { const o = JSON.parse(line); if (o.deleted) deleted.add(o.deleted); else entries.push(o); } catch (e) {}
  }
  return entries.filter(e => !deleted.has(e.id));
}
function appendLine(obj) {
  const fd = fs.openSync(DATA_FILE, 'a');
  try { fs.writeSync(fd, JSON.stringify(obj) + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}

// simple per-IP rate limit: 8 submissions / 10 minutes
const hits = new Map();
function limited(ip) {
  const now = Date.now(); const arr = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (arr.length >= 8) { hits.set(ip, arr); return true; }
  arr.push(now); hits.set(ip, arr); return false;
}
function clientIp(req) { return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); }

const assistantHits = new Map();
function assistantLimited(ip) {
  const now = Date.now(); const arr = (assistantHits.get(ip) || []).filter(t => now - t < 600000);
  if (arr.length >= 40) { assistantHits.set(ip, arr); return true; }
  arr.push(now); assistantHits.set(ip, arr); return false;
}

async function handleAssistant(req, res) {
  if (assistantLimited(clientIp(req))) return json(res, 429, { error: 'Too many requests. Please try again in a few minutes.' });
  let raw; try { raw = await readBody(req, 8000); } catch (e) { return json(res, 413, { error: 'Request too large.' }); }
  let data = {};
  const ct = String(req.headers['content-type'] || '');
  try {
    if (ct.includes('application/json')) data = JSON.parse(raw || '{}');
    else { for (const [k, v] of new URLSearchParams(raw)) data[k] = v; }
  } catch (e) { return json(res, 400, { error: 'Invalid request.' }); }
  const clean = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  const question = clean(data.question).slice(0, 500);
  if (!question) return json(res, 400, { error: 'Please enter a question.' });
  const history = Array.isArray(data.history) ? data.history.slice(-12) : [];
  return json(res, 200, answerQuestion(question, data.lang, history));
}

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > max) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function handleWaitlist(req, res) {
  if (limited(clientIp(req))) return json(res, 429, { error: 'Too many requests. Please try again in a few minutes.' });
  let raw; try { raw = await readBody(req, 20000); } catch (e) { return json(res, 413, { error: 'Request too large.' }); }
  let data = {};
  const ct = String(req.headers['content-type'] || '');
  try {
    if (ct.includes('application/json')) data = JSON.parse(raw || '{}');
    else { for (const [k, v] of new URLSearchParams(raw)) data[k] = v; }
  } catch (e) { return json(res, 400, { error: 'Invalid request.' }); }
  const clean = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  if (clean(data.website)) return json(res, 200, { ok: true }); // honeypot: pretend success
  const name = clean(data.name).slice(0, 120), email = clean(data.email).toLowerCase().slice(0, 200);
  const role = clean(data.role), message = clean(data.message).slice(0, 2000);
  if (!name) return json(res, 400, { error: 'Please enter your name.' });
  if (!EMAIL_RE.test(email)) return json(res, 400, { error: 'Please enter a valid email address.' });
  if (!ROLES.includes(role)) return json(res, 400, { error: 'Please choose your role.' });
  const entry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), name, email, role, message };
  try { appendLine(entry); } catch (e) { console.error('waitlist write failed:', e.code); return json(res, 500, { error: 'Could not save your request. Please try again later.' }); }
  console.log('waitlist entry saved', entry.id);
  return json(res, 200, { ok: true });
}


// ---- shelter & rescue contact form (For Shelters & Rescues page) ----
const SHELTER_FILE = path.join(DATA_DIR, 'shelter-inquiries.jsonl');
const ORG_TYPES = ['Municipal or county shelter', 'Nonprofit rescue', 'Other (please describe)'];
const LISTED = ['Yes', 'No', 'Not sure'];
const HELP = ['We\u2019d like our dogs included', 'Please confirm our listing', 'We\u2019d prefer our dogs not be shown', 'We have a question'];
function readShelterEntries() {
  let txt = '';
  try { txt = fs.readFileSync(SHELTER_FILE, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const out = [];
  for (const line of txt.split('\n')) { if (!line.trim()) continue; try { out.push(JSON.parse(line)); } catch (e) {} }
  return out;
}
async function handleShelter(req, res) {
  if (limited(clientIp(req))) return json(res, 429, { error: 'Too many requests. Please try again in a few minutes.' });
  let raw; try { raw = await readBody(req, 20000); } catch (e) { return json(res, 413, { error: 'Request too large.' }); }
  let data = {};
  const ct = String(req.headers['content-type'] || '');
  try {
    if (ct.includes('application/json')) data = JSON.parse(raw || '{}');
    else { for (const [k, v] of new URLSearchParams(raw)) data[k] = v; }
  } catch (e) { return json(res, 400, { error: 'Invalid request.' }); }
  const clean = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  if (clean(data.website2)) return json(res, 200, { ok: true }); // honeypot
  const entry = {
    id: crypto.randomUUID(), createdAt: new Date().toISOString(),
    org: clean(data.org).slice(0, 160), orgType: clean(data.orgType), contactName: clean(data.contactName).slice(0, 120),
    email: clean(data.email).toLowerCase().slice(0, 200), phone: clean(data.phone).slice(0, 40), orgWebsite: clean(data.orgWebsite).slice(0, 300),
    location: clean(data.location).slice(0, 160), listed: clean(data.listed), help: clean(data.help), message: clean(data.message).slice(0, 2000),
    confirmedShelterOrRescue: data.confirm === true || data.confirm === 'true' || data.confirm === 'on',
  };
  if (!entry.org) return json(res, 400, { error: 'Please enter your organization name.' });
  if (!ORG_TYPES.includes(entry.orgType)) return json(res, 400, { error: 'Please choose your organization type.' });
  if (!entry.contactName) return json(res, 400, { error: 'Please enter your name and role.' });
  if (!EMAIL_RE.test(entry.email)) return json(res, 400, { error: 'Please enter a valid email address.' });
  if (!entry.location) return json(res, 400, { error: 'Please enter your city, state, and ZIP code.' });
  if (!LISTED.includes(entry.listed)) return json(res, 400, { error: 'Please tell us whether you use a public shelter listing service.' });
  if (!HELP.includes(entry.help)) return json(res, 400, { error: 'Please tell us how we can help.' });
  if (!entry.confirmedShelterOrRescue) return json(res, 400, { error: 'Please confirm your organization is an animal shelter or rescue, not a breeder, and does not sell dogs.' });
  entry.priority = entry.help === 'We\u2019d prefer our dogs not be shown' ? 'removal request' : 'normal';
  try {
    const fd = fs.openSync(SHELTER_FILE, 'a');
    try { fs.writeSync(fd, JSON.stringify(entry) + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  } catch (e) { console.error('shelter inquiry write failed:', e.code); return json(res, 500, { error: 'Could not send your note. Please try again later.' }); }
  console.log('shelter inquiry saved', entry.id, entry.priority);
  return json(res, 200, { ok: true });
}

// ---- admin ----
function safeEq(a, b) { const A = Buffer.from(String(a)), B = Buffer.from(String(b)); return A.length === B.length && crypto.timingSafeEqual(A, B); }
function parseCookies(req) {
  const o = {};
  String(req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) {
      const k = p.slice(0, i).trim();
      const v = p.slice(i + 1).trim();
      try { o[k] = decodeURIComponent(v); } catch (e) { o[k] = v; }
    }
  });
  return o;
}
function adminAuthed(req) {
  if (!ADMIN_TOKEN) return false;
  const h = String(req.headers.authorization || '');
  if (h.startsWith('Bearer ') && safeEq(h.slice(7), ADMIN_TOKEN)) return true;
  const c = parseCookies(req).p2p_admin;
  return !!c && safeEq(c, ADMIN_TOKEN);
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function ctTime(iso) { try { return new Date(iso).toLocaleString('en-US', { timeZone: 'America/Chicago' }) + ' CT'; } catch (e) { return iso; } }

async function handleAdmin(req, res, url) {
  const noStore = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  if (url.pathname === '/admin/login' && req.method === 'POST') {
    let raw = ''; try { raw = await readBody(req, 5000); } catch (e) {}
    const tok = new URLSearchParams(raw).get('token') || '';
    if (ADMIN_TOKEN && safeEq(tok, ADMIN_TOKEN)) {
      return redirect(res, 303, '/admin', Object.assign({ 'Set-Cookie': `p2p_admin=${encodeURIComponent(tok)}; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=43200` }, noStore));
    }
    return loginPage(res, 401, 'That token was not accepted.');
  }
  if (url.pathname === '/admin/logout') return redirect(res, 303, '/admin', Object.assign({ 'Set-Cookie': 'p2p_admin=; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=0' }, noStore));
  const qTok = url.searchParams.get('token');
  if (qTok && ADMIN_TOKEN && safeEq(qTok, ADMIN_TOKEN)) {
    return redirect(res, 303, url.pathname.startsWith('/admin/entries') ? url.pathname + '?dl=1' : '/admin', Object.assign({ 'Set-Cookie': `p2p_admin=${encodeURIComponent(qTok)}; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=43200` }, noStore));
  }
  if (!adminAuthed(req)) return loginPage(res, 401);
  if (url.pathname === '/admin/delete' && req.method === 'POST') {
    let raw = ''; try { raw = await readBody(req, 5000); } catch (e) {}
    const id = new URLSearchParams(raw).get('id') || '';
    if (/^[0-9a-f-]{36}$/.test(id)) { appendLine({ deleted: id, at: new Date().toISOString() }); console.log('waitlist entry deleted', id); }
    return redirect(res, 303, '/admin', noStore);
  }
  if (url.pathname === '/admin/shelters.json') { const se = readShelterEntries(); return json(res, 200, { count: se.length, entries: se }); }
  if (url.pathname === '/admin/shelters.csv') {
    const se = readShelterEntries().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const q = x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"';
    const cols = ['id', 'createdAt', 'priority', 'org', 'orgType', 'contactName', 'email', 'phone', 'orgWebsite', 'location', 'listed', 'help', 'message', 'confirmedShelterOrRescue'];
    const csv = [cols.join(',')].concat(se.map(e => cols.map(c => q(c === 'createdAt' ? ctTime(e.createdAt) : e[c])).join(','))).join('\n') + '\n';
    return send(res, 200, csv, 'text/csv; charset=utf-8', Object.assign({ 'Content-Disposition': 'attachment; filename="plan2photo-shelter-inquiries.csv"' }, noStore));
  }
  const entries = readEntries().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (url.pathname === '/admin/entries.json') return json(res, 200, { count: entries.length, entries });
  if (url.pathname === '/admin/entries.csv') {
    const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    const csv = ['id,created_at_utc,created_at_ct,name,email,role,message'].concat(entries.map(e => [e.id, e.createdAt, ctTime(e.createdAt), e.name, e.email, e.role, e.message].map(q).join(','))).join('\n') + '\n';
    return send(res, 200, csv, 'text/csv; charset=utf-8', Object.assign({ 'Content-Disposition': 'attachment; filename="plan2photo-waitlist.csv"' }, noStore));
  }
  const rows = entries.map(e => `<tr><td>${esc(ctTime(e.createdAt))}</td><td>${esc(e.name)}</td><td><a href="mailto:${esc(e.email)}">${esc(e.email)}</a></td><td>${esc(e.role)}</td><td>${esc(e.message)}</td><td><form method="post" action="/admin/delete" onsubmit="return confirm('Delete this entry?')"><input type="hidden" name="id" value="${esc(e.id)}"><button>Delete</button></form></td></tr>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Plan2Photo waitlist</title>
<style>body{font-family:system-ui,sans-serif;margin:0;padding:1.5rem;background:#16110E;color:#F4EDE3}h1{font-size:1.5rem}table{border-collapse:collapse;width:100%;background:#261E18}th,td{border:1px solid rgba(212,180,131,.28);padding:.5rem .6rem;text-align:left;vertical-align:top;font-size:.93rem;color:#F4EDE3}th{background:#1A140F;color:#D4B483}a{color:#E6C992}.bar{display:flex;gap:1rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem}a.btn,button{background:#D4B483;color:#1A140F;border:0;border-radius:8px;padding:.4rem .8rem;text-decoration:none;cursor:pointer;font:inherit}.wrap{overflow-x:auto}</style></head><body>
<h1>Plan2Photo waitlist</h1><div class="bar"><strong>${entries.length}</strong> entr${entries.length === 1 ? 'y' : 'ies'} <a class="btn" href="/admin/entries.csv">Download CSV</a> <a class="btn" href="/admin/entries.json">JSON</a> <a href="/admin/logout">Sign out</a></div>
<div class="wrap"><table><thead><tr><th>Received</th><th>Name</th><th>Email</th><th>Role</th><th>Message</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="6">No entries yet.</td></tr>'}</tbody></table></div></body></html>`;
  return send(res, 200, html, 'text/html; charset=utf-8', noStore);
}
function loginPage(res, code, err) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Admin sign in</title>
<style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;background:#16110E;color:#F4EDE3}form{background:#261E18;border:1px solid rgba(212,180,131,.35);border-radius:14px;padding:1.6rem;width:min(360px,90vw)}input{width:100%;padding:.7rem;margin:.5rem 0 1rem;box-sizing:border-box;border:1px solid rgba(212,180,131,.4);border-radius:8px;background:#1A140F;color:#F4EDE3}button{background:#D4B483;color:#1A140F;border:0;border-radius:8px;padding:.6rem 1rem;font:inherit;cursor:pointer}.err{color:#F0C2B8}</style></head><body>
<form method="post" action="/admin/login"><h1 style="font-size:1.2rem">Plan2Photo waitlist admin</h1>${err ? `<p class="err">${esc(err)}</p>` : ''}<label for="t">Admin token</label><input id="t" name="token" type="password" autocomplete="current-password" required><button>Sign in</button></form></body></html>`;
  return send(res, code, html, 'text/html; charset=utf-8', { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
}

function handleRequest(req, res) {
  if (hasUnsafeUrlChars(req.url)) return send(res, 400, 'Bad request');
  const host = String(req.headers.host || '').toLowerCase().split(':')[0];
  let url; try { url = new URL(req.url, 'http://' + (host || 'localhost')); } catch (e) { return send(res, 400, 'Bad request'); }
  if (hasUnsafeUrlChars(url.pathname) || hasUnsafeUrlChars(url.search)) return send(res, 400, 'Bad request');
  if (host === 'www.' + CANONICAL_HOST && (req.method === 'GET' || req.method === 'HEAD')) {
    return redirect(res, 301, 'https://' + CANONICAL_HOST + req.url);
  }
  if (url.pathname === '/healthz') return send(res, 200, 'ok');
  if (url.pathname === '/api/waitlist') {
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
    return handleWaitlist(req, res).catch(() => json(res, 500, { error: 'Server error' }));
  }
  if (url.pathname === '/api/shelter-inquiry') {
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
    return handleShelter(req, res).catch(() => json(res, 500, { error: 'Server error' }));
  }
  if (url.pathname === '/api/assistant') {
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
    return handleAssistant(req, res).catch(() => json(res, 500, { error: 'Server error' }));
  }
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
    if (!['GET', 'HEAD', 'POST'].includes(req.method)) return send(res, 405, 'Method not allowed');
    return handleAdmin(req, res, url).catch(() => send(res, 500, 'Server error'));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  let p; try { p = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, 'Bad request'); }
  if (hasUnsafeUrlChars(p)) return send(res, 400, 'Bad request');
  // SEO: trailing-slash URLs 301 to the clean no-slash form (except the home page).
  if (p.length > 1 && p.endsWith('/')) return redirect(res, 301, p.replace(/\/+$/, '') + url.search);
  const LEGACY = {
    '/homeowners': '/homeowners-designers',
    '/designer-luxury-collection/under-500': '/designer-luxury-collection',
    '/designer-luxury-collection/500-1000': '/designer-luxury-collection',
    '/designer-luxury-collection/1000-2000': '/designer-luxury-collection',
    '/designer-luxury-collection/2000-plus': '/designer-luxury-collection',
    '/designer-luxury-collection/luxury-5000-plus': '/designer-luxury-collection',
    '/designer-luxury-collection/estate-25000-plus': '/designer-luxury-collection'
  };
  if (LEGACY[p]) return redirect(res, 301, LEGACY[p] + url.search);
  // Live routes served outside GitHub before this sync: keep them working exactly as on plan2photo.com.
  if (p === '/adopt-a-dog') return redirect(res, 302, 'https://plan2photo-shelter-tool-production.up.railway.app/' + url.search);
  if (p === '/financing') return redirect(res, 301, '/financing-options' + url.search);
  if (p === '/affiliate') return redirect(res, 301, '/affiliate-disclosure' + url.search);
  if (ROUTES[p]) return serveFile(req, res, path.join(PUBLIC, ROUTES[p]));
  const htmlClean = p.replace(/\.html$/, '');
  let htmlCleanFile = '';
  try { htmlCleanFile = path.join(PUBLIC, htmlClean + '.html'); } catch (e) { return send(res, 400, 'Bad request'); }
  if (p.endsWith('.html') && p !== '/404.html' && fs.existsSync(htmlCleanFile) && path.normalize(path.join(PUBLIC, htmlClean)).startsWith(PUBLIC + path.sep)) { return redirect(res, 301, htmlClean === '/index' ? '/' : htmlClean); }
  if (/^\/(gallery|pricing|about|guide)\.html$/.test(p) || p === '/index.html') { return redirect(res, 301, p === '/index.html' ? '/' : p.replace('.html', '')); }
  let file;
  try { file = path.normalize(path.join(PUBLIC, p)); } catch (e) { return send(res, 400, 'Bad request'); }
  if (!file.startsWith(PUBLIC + path.sep)) return serve404(res);
  try {
    if (fs.existsSync(file + '.html') && !path.extname(p)) return serveFile(req, res, file + '.html');
  } catch (e) { return send(res, 400, 'Bad request'); }
  return serveFile(req, res, file);
}

const server = http.createServer((req, res) => {
  try { handleRequest(req, res); }
  catch (err) {
    console.error('request failed', err && err.code);
    failSafe(res, 400, 'Bad request');
  }
});
server.on('clientError', (err, socket) => {
  try {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    else socket.destroy();
  } catch (e) { try { socket.destroy(); } catch (e2) {} }
});
process.on('uncaughtException', err => { console.error('uncaughtException', err && err.code); });
process.on('unhandledRejection', err => { console.error('unhandledRejection', err && err.code); });
if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => console.log(`plan2photo-site listening on ${server.address().port}; data dir ${DATA_DIR}; admin ${ADMIN_TOKEN ? 'enabled' : 'DISABLED (ADMIN_TOKEN not set)'}`));
}
module.exports = { server };
