// British Woodwind Music Competition: jury room and organiser panel.
// Cloudflare Worker with a D1 database.
// Bindings: DB (D1), ASSETS (the public website).
// The session key and the organiser password hash live in the D1 settings table
// ('session_secret', 'admin_hash'). ADMIN_PASSWORD / SESSION_SECRET secrets, if set, take priority.

const JURY_HTML = __JURY_HTML__;
const ADMIN_HTML = __ADMIN_HTML__;
const APPLY_HTML = __APPLY_HTML__;

const INSTRUMENTS = ['Saxophone', 'Flute', 'Clarinet'];
const GROUPS = { A: '12 and under', B: '13 to 15', C: '16 to 19', D: '20 and over' };
const CRIT = ['sound', 'technique', 'musicianship', 'artistry'];
const CRIT_NAMES = { sound: 'Sound and intonation', technique: 'Technique', musicianship: 'Musicianship and style', artistry: 'Artistry' };
const AWARDS = [[9, 'Laureate, First Prize'], [8, 'Laureate, Second Prize'], [7, 'Laureate, Third Prize'], [6, 'Diploma'], [0, 'Certificate of Participation']];
const SESSION_HOURS = 12;
const WAIVER_REASONS = { income: 'Low family income or financial hardship', country: 'Living in a lower-income country', care: 'Orphan, child in care or care leaver', other: 'Another similar reason' };
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const SEC = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
};

export default {
  async fetch(request, rawEnv) {
    const url = new URL(request.url);
    const local = rawEnv.LOCAL === '1' || url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (!local && (url.protocol === 'http:' || request.headers.get('x-forwarded-proto') === 'http')) {
      return Response.redirect('https://' + url.host + url.pathname + url.search, 301);
    }
    try {
      if (url.pathname === '/jury' || url.pathname === '/jury/') return page(JURY_HTML);
      if (url.pathname === '/admin' || url.pathname === '/admin/') return page(ADMIN_HTML);
      if (url.pathname === '/apply' || url.pathname === '/apply/') return page(APPLY_HTML);
      if (url.pathname.startsWith('/api/')) return await api(request, await withSecrets(rawEnv), url);
      if (url.pathname === '/admin/diploma' || url.pathname === '/admin/diplomas' || url.pathname === '/admin/report') return await documents(request, await withSecrets(rawEnv), url);
      if (rawEnv.ASSETS) return rawEnv.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    } catch (err) {
      console.error(err && err.stack || err);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  }
};

// ---------- diplomas and jury reports (organiser only) ----------
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOOK = {
  'Laureate, First Prize': ['Laureate', 'First Prize', '#f5a300', 104, 'This diploma is awarded to'],
  'Laureate, Second Prize': ['Laureate', 'Second Prize', '#c9cdd2', 104, 'This diploma is awarded to'],
  'Laureate, Third Prize': ['Laureate', 'Third Prize', '#d39a6a', 104, 'This diploma is awarded to'],
  'Diploma': ['Award of', 'Diploma', '#f2f2f2', 104, 'This diploma is awarded to'],
  'Certificate of Participation': ['Certificate of', 'Participation', '#d6d6d6', 84, 'This certificate is awarded to']
};
async function entryResult(env, entry) {
  const DB = env.DB;
  const app = await DB.prepare('SELECT name FROM applications WHERE entry_id = ?').bind(entry.id).first();
  const jurors = (await DB.prepare('SELECT id, name, label FROM jurors WHERE instrument = ? ORDER BY label').bind(entry.instrument).all()).results;
  const scores = (await DB.prepare('SELECT s.*, j.label, j.name AS juror_name FROM scores s JOIN jurors j ON j.id = s.juror_id WHERE s.entry_id = ? AND s.submitted = 1 ORDER BY j.label').bind(entry.id).all()).results;
  const recused = (await DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE entry_id = ? AND recused = 1').bind(entry.id).first()).n;
  const average = scores.length ? round2(scores.reduce((a, s) => a + mark(s), 0) / scores.length) : null;
  return { entry, name: app ? app.name : '', jurors, scores, recused, average, award: average === null ? '' : award(average), expected: jurors.length - recused };
}
function docShell(title, size, body, toolbar) {
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<style>
@page{size:${size};margin:0}
*{box-sizing:border-box}
body{margin:0;background:#2a2a2a;font-family:Inter,system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:12px 16px;background:#0e0e0e;border-bottom:1px solid #2b2b2b;color:#d6d6d6;font-size:14px}
.bar a,.bar button{display:inline-flex;align-items:center;min-height:36px;padding:0 16px;border-radius:999px;border:1px solid #2b2b2b;background:none;color:#d6d6d6;font:inherit;text-decoration:none;cursor:pointer}
.bar .main{background:#f5a300;border-color:#f5a300;color:#0e0e0e;font-weight:500}
.bar .warn{color:#f5a300}
.sheet{margin:24px auto;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.page-break{break-after:page}
@media print{body{background:none}.bar{display:none}.sheet{margin:0;box-shadow:none}}
</style></head><body>${toolbar}${body}</body></html>`;
}
function diplomaSheet(r) {
  const look = LOOK[r.award] || LOOK['Certificate of Participation'];
  const pic = { Saxophone: 'nom-saxophone', Flute: 'nom-flute', Clarinet: 'nom-clarinet' }[r.entry.instrument] || 'nom-saxophone';
  const signers = r.jurors.slice(0, 3).map(j => [j.name, 'Jury member']).concat([['Denis Patrickson', 'Competition chair']]);
  return `<div class="sheet" style="position:relative;width:1123px;height:794px;overflow:hidden;background:#0e0e0e;color:#d6d6d6;border-top:4px solid ${look[2]};border-bottom:4px solid ${look[2]}">
<img src="/img/${pic}.jpg" alt="" style="position:absolute;top:0;right:0;width:480px;height:100%;object-fit:cover;object-position:center 55%">
<div style="position:absolute;top:0;right:0;width:480px;height:100%;background:linear-gradient(90deg,#0e0e0e 0%,rgba(14,14,14,.55) 22%,rgba(14,14,14,0) 50%)"></div>
<div style="position:relative;height:100%;padding:46px 64px 42px;width:720px;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:24px">
<p style="margin:0;font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:24px;line-height:.92;color:#d6d6d6">British Woodwind<br><span style="color:#f5a300">Music Competition</span></p>
<p style="margin:0;font-size:13px;line-height:1.45;color:#8d8d8d;text-align:right">First edition<br>London, ${esc(r.year)}</p>
</div>
<div>
<p style="margin:0;font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:34px;line-height:.95;color:#d6d6d6">${look[0]}</p>
<h1 style="margin:2px 0 0;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:${look[3]}px;line-height:.88;color:${look[2]}">${look[1]}</h1>
<p style="margin:34px 0 6px;font-size:15px;color:#8d8d8d">${look[4]}</p>
<p style="margin:0;font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:${r.name.length > 24 ? 44 : 58}px;line-height:.95;color:#f2f2f2">${esc(r.name || '—')}</p>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:26px;border-top:1px solid #3a3a3a;padding-top:12px">
<div><p style="margin:0;font-size:12px;color:#8d8d8d">Nomination</p><p style="margin:2px 0 0;font-size:15px;font-weight:500;color:#f2f2f2">${esc(r.entry.instrument)}</p></div>
<div><p style="margin:0;font-size:12px;color:#8d8d8d">Age group</p><p style="margin:2px 0 0;font-size:15px;font-weight:500;color:#f2f2f2">${esc(r.entry.age_group + ', ' + GROUPS[r.entry.age_group])}</p></div>
<div><p style="margin:0;font-size:12px;color:#8d8d8d">Entry</p><p style="margin:2px 0 0;font-size:15px;font-weight:500;color:#f2f2f2">${esc(r.entry.code)}</p></div>
</div>
</div>
<div style="display:grid;grid-template-columns:repeat(${signers.length},minmax(0,1fr));gap:18px">
${signers.map(([n, role]) => `<div style="border-top:1px solid #6a6a6a;padding-top:8px"><p style="margin:0;font-size:13px;font-weight:500;color:#f2f2f2">${esc(n)}</p><p style="margin:0;font-size:12px;color:#8d8d8d">${role}</p></div>`).join('')}
</div>
</div>
<p style="position:absolute;right:36px;bottom:40px;margin:0;font-size:13px;color:#d6d6d6;text-align:right;line-height:1.45">Organised by the Classical Saxophone Association<br><span style="color:#f5a300;font-weight:500">britishwoodwind.com</span></p>
</div>`;
}
function reportSheet(r) {
  const f1 = n => n === null || n === undefined ? '–' : (n / 10).toFixed(1);
  const f2 = n => n === null ? '–' : n.toFixed(2);
  const th = 'text-align:right;font-weight:500;font-size:12px;color:#555;padding:8px 0;border-bottom:1px solid #0e0e0e';
  const rows = CRIT.map(k => {
    const avg = r.scores.length ? r.scores.reduce((a, s) => a + s[k] / 10, 0) / r.scores.length : null;
    return `<tr><td style="padding:9px 0;border-bottom:1px solid #c9c9c9">${CRIT_NAMES[k]} <span style="color:#555">/10</span></td>${r.scores.map(s => `<td style="text-align:right;border-bottom:1px solid #c9c9c9">${f1(s[k])}</td>`).join('')}<td style="text-align:right;font-weight:500;border-bottom:1px solid #c9c9c9">${f2(avg)}</td></tr>`;
  }).join('');
  const markRow = `<tr><td style="padding:10px 0;font-weight:500">Juror mark <span style="color:#555;font-weight:400">/10, average of four</span></td>${r.scores.map(s => `<td style="text-align:right;font-weight:500">${mark(s).toFixed(2)}</td>`).join('')}<td style="text-align:right;font-weight:500">${f2(r.average)}</td></tr>`;
  const programme = esc(r.entry.programme || '').split('\n').filter(Boolean).map((l, i) => (i + 1) + '. ' + l).join('<br>');
  return `<div class="sheet" style="width:794px;min-height:1123px;background:#fbfaf7;color:#0e0e0e;border-top:6px solid #f5a300;padding:48px 60px 44px;display:flex;flex-direction:column;gap:26px">
<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px;border-bottom:1px solid #0e0e0e;padding-bottom:18px">
<p style="margin:0;font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:22px;line-height:.92">British Woodwind<br><span style="color:#a86f00">Music Competition</span></p>
<div style="text-align:right"><h1 style="margin:0;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:40px;line-height:.9">Jury report</h1><p style="margin:6px 0 0;font-size:12px;color:#555">First edition, ${esc(r.year)}</p></div>
</div>
<div>
<div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:20px">
<div><p style="margin:0;font-size:12px;color:#555">Entrant</p><p style="margin:2px 0 0;font-size:16px;font-weight:500">${esc(r.name || '—')}</p></div>
<div><p style="margin:0;font-size:12px;color:#555">Entry</p><p style="margin:2px 0 0;font-size:16px;font-weight:500">${esc(r.entry.code)}</p></div>
<div><p style="margin:0;font-size:12px;color:#555">Nomination</p><p style="margin:2px 0 0;font-size:16px;font-weight:500">${esc(r.entry.instrument)}</p></div>
<div><p style="margin:0;font-size:12px;color:#555">Age group</p><p style="margin:2px 0 0;font-size:16px;font-weight:500">${esc(r.entry.age_group + ', ' + GROUPS[r.entry.age_group])}</p></div>
</div>
<p style="margin:16px 0 2px;font-size:12px;color:#555">Programme</p>
<p style="margin:0;font-size:14px;line-height:1.5">${programme || '–'}</p>
</div>
${r.scores.length ? `<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="${th};text-align:left">Criterion</th>${r.scores.map(s => `<th style="${th}">${esc(s.label)}</th>`).join('')}<th style="${th}">Average</th></tr></thead><tbody>${rows}${markRow}</tbody></table>
<div style="background:#f5a300;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:20px">
<div><p style="margin:0;font-size:12px">Result</p><p style="margin:2px 0 0;font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:30px;line-height:1">${esc(r.award)}</p></div>
<p style="margin:0;font-family:Anton,Impact,sans-serif;font-size:40px;line-height:1">${f2(r.average)}<span style="font-family:Inter,sans-serif;font-size:14px;margin-left:6px">/ 10</span></p>
</div>
<div style="display:flex;flex-direction:column;gap:14px">
<p style="margin:0;font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:22px;line-height:1">Jury comments</p>
${r.scores.map(s => `<div style="border-top:1px solid #c9c9c9;padding-top:10px"><p style="margin:0 0 4px;font-size:12px;color:#555">${esc(s.label)}</p><p style="margin:0;font-size:14px;line-height:1.5;white-space:pre-line">${esc(s.comment)}</p></div>`).join('')}
</div>` : `<p style="margin:0;font-size:16px">No marks have been submitted for this entry yet.</p>`}
<p style="margin:auto 0 0;font-size:12px;line-height:1.5;color:#555;border-top:1px solid #0e0e0e;padding-top:10px">Jurors mark alone and see only the entry number, never the entrant’s name. Each juror’s mark is the average of four criteria out of 10; the result is the average of the jurors’ marks. Organised by the Classical Saxophone Association, London. britishwoodwind.com</p>
</div>`;
}
async function documents(request, env, url) {
  if (!(await isAdmin(request, env))) return Response.redirect(url.origin + '/admin', 302);
  const DB = env.DB;
  const year = (await closingDate(env)).slice(0, 4);
  const docHeaders = { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', ...SEC };
  if (url.pathname === '/admin/diplomas') {
    const inst = INSTRUMENTS.find(i => i === url.searchParams.get('instrument'));
    const entries = (await DB.prepare('SELECT * FROM entries ORDER BY instrument, age_group, code').all()).results.filter(e => !inst || e.instrument === inst);
    const results = [];
    for (const e of entries) { const r = await entryResult(env, e); if (r.average !== null) results.push(Object.assign(r, { year })); }
    const bar = `<div class="bar"><button class="main" onclick="print()">Print or save as PDF</button><a href="/admin">Back to the organiser panel</a><span>${results.length} diploma${results.length === 1 ? '' : 's'}${inst ? ', ' + esc(inst) : ''}. In the print window choose “Save as PDF”.</span></div>`;
    const body = results.length ? results.map((r, i) => `<div class="${i < results.length - 1 ? 'page-break' : ''}">${diplomaSheet(r)}</div>`).join('') : '<p style="color:#d6d6d6;text-align:center;padding:60px">No entry has marks yet.</p>';
    return new Response(docShell('Diplomas · BWMC', 'A4 landscape', body, bar), { headers: docHeaders });
  }
  const entry = await DB.prepare('SELECT * FROM entries WHERE code = ?').bind(String(url.searchParams.get('code') || '').toUpperCase()).first();
  if (!entry) return new Response(docShell('Not found', 'A4', '<p style="color:#d6d6d6;text-align:center;padding:60px">Entry not found.</p>', ''), { status: 404, headers: docHeaders });
  const r = Object.assign(await entryResult(env, entry), { year });
  const q = '?code=' + encodeURIComponent(entry.code);
  const status = r.scores.length < r.expected ? `<span class="warn">Provisional: ${r.scores.length} of ${r.expected} jurors have submitted marks.</span>` : `<span>Every juror has submitted marks.</span>`;
  if (url.pathname === '/admin/report') {
    const bar = `<div class="bar"><button class="main" onclick="print()">Print or save as PDF</button><a href="/admin/diploma${q}">Diploma</a><a href="/admin">Back to the organiser panel</a>${status}</div>`;
    return new Response(docShell('Jury report ' + entry.code, 'A4 portrait', reportSheet(r), bar), { headers: docHeaders });
  }
  if (r.average === null) {
    const bar = `<div class="bar"><a href="/admin">Back to the organiser panel</a><span class="warn">No marks yet, so there is no diploma for ${esc(entry.code)}.</span></div>`;
    return new Response(docShell('Diploma ' + entry.code, 'A4 landscape', '', bar), { headers: docHeaders });
  }
  const bar = `<div class="bar"><button class="main" onclick="print()">Print or save as PDF</button><a href="/admin/report${q}">Jury report</a><a href="/admin">Back to the organiser panel</a>${status}</div>`;
  return new Response(docShell('Diploma ' + entry.code, 'A4 landscape', diplomaSheet(r), bar), { headers: docHeaders });
}

function page(html) {
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', ...SEC } });
}
function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...SEC, ...extra } });
}

// ---------- settings-based secrets ----------
let SESSION_KEY = null;
async function withSecrets(env) {
  const out = Object.assign({}, env);
  if (out.SESSION_SECRET || !out.DB) return out;
  if (!SESSION_KEY) {
    const fresh = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
    await out.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('session_secret', ?)").bind(fresh).run();
    const r = await out.DB.prepare("SELECT value FROM settings WHERE key = 'session_secret'").first();
    SESSION_KEY = r && r.value;
  }
  out.SESSION_SECRET = SESSION_KEY;
  return out;
}
async function adminHash(env) {
  if (env.ADMIN_PASSWORD) return sha256(env.ADMIN_PASSWORD);
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_hash'").first();
  return r && r.value ? r.value : null;
}

// ---------- crypto and sessions ----------
const enc = new TextEncoder();
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function b64u(bin) { return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return atob(s); }
async function hmac(env, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return b64u(String.fromCharCode(...sig));
}
function safeEq(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function cookieFor(env, payload) {
  const body = b64u(JSON.stringify({ ...payload, exp: Date.now() + SESSION_HOURS * 3600e3 }));
  const sig = await hmac(env, body);
  return `${payload.r === 'a' ? 'bwmca' : 'bwmc'}=${body}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
const CLEAR = 'bwmc=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
const CLEAR_ADMIN = 'bwmca=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
async function session(request, env, name = 'bwmc') {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  if (!m) return null;
  const [body, sig] = m[1].split('.');
  if (!body || !sig || !safeEq(sig, await hmac(env, body))) return null;
  try {
    const p = JSON.parse(unb64u(body));
    return p.exp && p.exp > Date.now() ? p : null;
  } catch { return null; }
}
function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const raw = [...bytes].map(b => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
  return raw.slice(0, 5) + '-' + raw.slice(5);
}
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ---------- login attempt limit ----------
async function blocked(env, ip) {
  const r = await env.DB.prepare('SELECT n, t FROM attempts WHERE ip = ?').bind(ip).first();
  return !!(r && r.n >= 10 && Date.now() - r.t < 15 * 60e3);
}
async function failed(env, ip) {
  const now = Date.now();
  await env.DB.prepare('INSERT INTO attempts (ip, n, t) VALUES (?, 1, ?) ON CONFLICT(ip) DO UPDATE SET n = CASE WHEN ? - t > 900000 THEN 1 ELSE n + 1 END, t = CASE WHEN ? - t > 900000 THEN ? ELSE t END')
    .bind(ip, now, now, now, now).run();
}
async function cleared(env, ip) { await env.DB.prepare('DELETE FROM attempts WHERE ip = ?').bind(ip).run(); }

// ---------- helpers ----------
async function getJuror(request, env) {
  const s = await session(request, env);
  if (!s || s.r !== 'j') return null;
  const j = await env.DB.prepare('SELECT id, name, label, instrument, code_hash FROM jurors WHERE id = ?').bind(s.id).first();
  return j && j.code_hash.slice(0, 12) === s.v ? j : null;
}
async function isAdmin(request, env) {
  const s = await session(request, env, 'bwmca');
  return !!(s && s.r === 'a');
}
async function isLocked(env) {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'locked'").first();
  return !!(r && r.value === '1');
}
async function getDeadline(env) {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'deadline'").first();
  return r && r.value ? r.value : '';
}
async function entriesOpen(env) {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'entries_open'").first();
  return !!(r && r.value === '1');
}
async function closingDate(env) {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'closing_date'").first();
  return r && r.value ? r.value : '2027-09-30';
}
function ageOn(dob, on) {
  const [y, m, d] = dob.split('-').map(Number);
  const [Y, M, D] = on.split('-').map(Number);
  if (!y || !m || !d || m > 12 || d > 31) return null;
  return Y - y - ((M < m || (M === m && D < d)) ? 1 : 0);
}
function toTenths(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v) * 10);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('range');
  return n;
}
const mark = s => (s.sound + s.technique + s.musicianship + s.artistry) / 40;
const award = avg => AWARDS.find(([min]) => avg >= min)[1];
const round2 = n => Math.round(n * 100) / 100;
function youtubeOk(u) {
  try { const x = new URL(u); return x.protocol === 'https:'; } catch { return false; }
}
function csv(rows) {
  const cell = v => {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n');
}

// ---------- API ----------
async function api(request, env, url) {
  if (!env.SESSION_SECRET || !env.DB) return json({ error: 'The site is not set up yet: the database or a secret is missing.' }, 500);
  const path = url.pathname;
  const method = request.method;
  if (method === 'POST') {
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json({ error: 'Request refused.' }, 403);
  }
  const body = method === 'POST' ? await request.json().catch(() => ({})) : {};
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const DB = env.DB;

  if (path === '/api/logout' && method === 'POST') return json({ ok: true }, 200, { 'set-cookie': body.role === 'admin' ? CLEAR_ADMIN : CLEAR });

  // ----- juror -----
  if (path === '/api/login' && method === 'POST') {
    if (await blocked(env, ip)) return json({ error: 'Too many attempts. Please wait 15 minutes.' }, 429);
    const code = normCode(body.code);
    const j = code.length === 10 ? await DB.prepare('SELECT id, code_hash FROM jurors WHERE code_hash = ?').bind(await sha256(code)).first() : null;
    if (!j) { await failed(env, ip); return json({ error: 'That code was not recognised. Check it and try again.' }, 401); }
    await cleared(env, ip);
    return json({ ok: true }, 200, { 'set-cookie': await cookieFor(env, { r: 'j', id: j.id, v: j.code_hash.slice(0, 12) }) });
  }

  if (path === '/api/jury/state' && method === 'GET') {
    const j = await getJuror(request, env);
    if (!j) return json({ error: 'Please log in.' }, 401);
    const { results } = await DB.prepare('SELECT e.id, e.code, e.age_group, e.programme, e.video_url, s.sound, s.technique, s.musicianship, s.artistry, s.comment, s.submitted, s.recused FROM entries e LEFT JOIN scores s ON s.entry_id = e.id AND s.juror_id = ? WHERE e.instrument = ? ORDER BY e.age_group, e.code').bind(j.id, j.instrument).all();
    return json({
      juror: { name: j.name, label: j.label, instrument: j.instrument },
      locked: await isLocked(env),
      deadline: await getDeadline(env),
      groups: GROUPS,
      criteria: CRIT.map(k => ({ key: k, name: CRIT_NAMES[k] })),
      entries: results.map(r => ({
        id: r.id, code: r.code, group: r.age_group, programme: r.programme, video: r.video_url,
        score: { sound: r.sound, technique: r.technique, musicianship: r.musicianship, artistry: r.artistry, comment: r.comment || '', submitted: !!r.submitted, recused: !!r.recused }
      }))
    });
  }

  if (path === '/api/jury/recuse' && method === 'POST') {
    const j = await getJuror(request, env);
    if (!j) return json({ error: 'Please log in again.' }, 401);
    if (await isLocked(env)) return json({ error: 'Judging is closed.' }, 423);
    const entry = await DB.prepare('SELECT id, instrument FROM entries WHERE id = ?').bind(Number(body.entry_id) || 0).first();
    if (!entry || entry.instrument !== j.instrument) return json({ error: 'This entry is not in your list.' }, 404);
    if (body.recused) {
      await DB.prepare("INSERT INTO scores (juror_id, entry_id, sound, technique, musicianship, artistry, comment, submitted, recused, updated_at) VALUES (?, ?, NULL, NULL, NULL, NULL, '', 0, 1, datetime('now')) ON CONFLICT(juror_id, entry_id) DO UPDATE SET sound = NULL, technique = NULL, musicianship = NULL, artistry = NULL, comment = '', submitted = 0, recused = 1, updated_at = excluded.updated_at").bind(j.id, entry.id).run();
    } else {
      await DB.prepare('DELETE FROM scores WHERE juror_id = ? AND entry_id = ? AND recused = 1').bind(j.id, entry.id).run();
    }
    return json({ ok: true, recused: !!body.recused });
  }

  if (path === '/api/jury/score' && method === 'POST') {
    const j = await getJuror(request, env);
    if (!j) return json({ error: 'Please log in again.' }, 401);
    if (await isLocked(env)) return json({ error: 'Judging is closed. Marks can no longer be changed.' }, 423);
    const entry = await DB.prepare('SELECT id, instrument FROM entries WHERE id = ?').bind(Number(body.entry_id) || 0).first();
    if (!entry || entry.instrument !== j.instrument) return json({ error: 'This entry is not in your list.' }, 404);
    let marks;
    try { marks = CRIT.map(k => toTenths(body[k])); } catch { return json({ error: 'Each mark must be between 0 and 10.' }, 400); }
    const comment = String(body.comment || '').trim().slice(0, 3000);
    const submit = !!body.submit;
    if (submit) {
      if (marks.some(m => m === null)) return json({ error: 'Please set all four marks before you submit.' }, 400);
      if (comment.length < 10) return json({ error: 'Please write a comment for the entrant before you submit.' }, 400);
    }
    await DB.prepare('INSERT INTO scores (juror_id, entry_id, sound, technique, musicianship, artistry, comment, submitted, recused, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, datetime(\'now\')) ON CONFLICT(juror_id, entry_id) DO UPDATE SET sound = excluded.sound, technique = excluded.technique, musicianship = excluded.musicianship, artistry = excluded.artistry, comment = excluded.comment, submitted = excluded.submitted, recused = 0, updated_at = excluded.updated_at')
      .bind(j.id, entry.id, ...marks, comment, submit ? 1 : 0).run();
    return json({ ok: true, submitted: submit });
  }

  // ----- entry form -----
  if (path === '/api/apply/info' && method === 'GET') {
    return json({ open: await entriesOpen(env), organiser: await isAdmin(request, env), closing: await closingDate(env), groups: GROUPS, instruments: INSTRUMENTS });
  }

  if (path === '/api/apply' && method === 'POST') {
    const organiser = await isAdmin(request, env);
    if (!(await entriesOpen(env)) && !organiser) return json({ error: 'Entries are not open yet.' }, 403);
    if (String(body.website || '')) return json({ error: 'Request refused.' }, 400);
    const key = 'apply:' + ip;
    if (!organiser && await blocked(env, key)) return json({ error: 'Too many entries from this connection. Please try again later.' }, 429);
    const t = (v, n) => String(v || '').trim().slice(0, n);
    const instrument = INSTRUMENTS.find(i => i.toLowerCase() === t(body.instrument, 20).toLowerCase());
    const name = t(body.name, 100), country = t(body.country, 60), email = t(body.email, 120);
    const dob = t(body.dob, 10), parent = t(body.parent, 100), teacher = t(body.teacher, 100);
    const programme = t(body.programme, 600), video = t(body.video, 400), note = t(body.waiver_note, 200);
    const fee = body.fee === 'waiver' ? 'waiver' : 'pay';
    if (!instrument) return json({ error: 'Choose saxophone, flute or clarinet.' }, 400);
    if (!name) return json({ error: 'Please give the entrant’s full name.' }, 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return json({ error: 'Please give the date of birth.' }, 400);
    const closing = await closingDate(env);
    const age = ageOn(dob, closing);
    if (age === null || age < 4 || age > 100) return json({ error: 'Please check the date of birth.' }, 400);
    if (!country) return json({ error: 'Please give the country.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Please give a working email address.' }, 400);
    if (age < 18 && (!parent || !body.consent)) return json({ error: 'For an entrant under 18, a parent or guardian gives their name and consent.' }, 400);
    if (!programme) return json({ error: 'Please list the programme.' }, 400);
    if (!youtubeOk(video)) return json({ error: 'Please give the video link, starting with https://.' }, 400);
    const reason = fee === 'waiver' ? String(body.waiver_reason || '') : '';
    if (fee === 'waiver' && !WAIVER_REASONS[reason]) return json({ error: 'Please choose the reason for the fee waiver.' }, 400);
    if (reason === 'other' && note.length < 3) return json({ error: 'Please tell us the reason for the fee waiver in one line.' }, 400);
    if (!body.agree) return json({ error: 'Please confirm that you agree to the rules.' }, 400);
    const group = age <= 12 ? 'A' : age <= 15 ? 'B' : age <= 19 ? 'C' : 'D';
    const prefix = { Saxophone: 'SAX', Flute: 'FL', Clarinet: 'CL' }[instrument] + '-' + group + '-';
    let code = null, entryId = null;
    for (let tries = 0; tries < 5 && !entryId; tries++) {
      const rows = (await DB.prepare('SELECT code FROM entries WHERE code LIKE ?').bind(prefix + '%').all()).results;
      const max = rows.reduce((m, r) => Math.max(m, parseInt(r.code.slice(prefix.length), 10) || 0), 0);
      code = prefix + String(max + 1 + tries).padStart(3, '0');
      const ins = await DB.prepare('INSERT OR IGNORE INTO entries (code, instrument, age_group, programme, video_url) VALUES (?, ?, ?, ?, ?)').bind(code, instrument, group, programme, video).run();
      if (ins.meta && ins.meta.changes) entryId = ins.meta.last_row_id;
    }
    if (!entryId) return json({ error: 'Something went wrong. Please try again.' }, 500);
    const test = (await entriesOpen(env)) ? 0 : 1;
    const stmts = [DB.prepare('INSERT INTO applications (entry_id, code, name, dob, country, email, parent_name, teacher, instrument, age_group, fee, waiver_reason, waiver_status, waiver_note, test) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(entryId, code, name, dob, country, email, age < 18 ? parent : '', teacher, instrument, group, fee, reason, fee === 'waiver' ? 'requested' : '', fee === 'waiver' ? note : '', test)];
    const norm = s => s.toLowerCase().replace(/[^a-zÀ-ɏ]+/g, ' ').trim();
    if (teacher) {
      const jurors = (await DB.prepare('SELECT id, name FROM jurors WHERE instrument = ?').bind(instrument).all()).results;
      for (const j of jurors) if (norm(j.name) && norm(j.name) === norm(teacher)) {
        stmts.push(DB.prepare("INSERT OR IGNORE INTO scores (juror_id, entry_id, comment, submitted, recused, updated_at) VALUES (?, ?, '', 0, 1, datetime('now'))").bind(j.id, entryId));
      }
    }
    await DB.batch(stmts);
    if (!organiser) await failed(env, key);
    return json({ ok: true, code, group, groupName: GROUPS[group], fee, test: !!test });
  }

  // ----- organiser -----
  if (path === '/api/admin/login' && method === 'POST') {
    const want = await adminHash(env);
    if (!want) return json({ error: 'The organiser password is not set yet.' }, 500);
    if (await blocked(env, ip)) return json({ error: 'Too many attempts. Please wait 15 minutes.' }, 429);
    if (!safeEq(await sha256(String(body.password || '')), want)) { await failed(env, ip); return json({ error: 'Wrong password.' }, 401); }
    await cleared(env, ip);
    return json({ ok: true }, 200, { 'set-cookie': await cookieFor(env, { r: 'a' }) });
  }

  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(request, env))) return json({ error: 'Please log in.' }, 401);

    if (path === '/api/admin/state' && method === 'GET') {
      const jurors = (await DB.prepare('SELECT j.id, j.name, j.label, j.instrument, (SELECT COUNT(*) FROM scores s WHERE s.juror_id = j.id AND (s.submitted = 1 OR s.recused = 1)) AS done, (SELECT COUNT(*) FROM scores s WHERE s.juror_id = j.id AND s.recused = 1) AS recused, (SELECT COUNT(*) FROM entries e WHERE e.instrument = j.instrument) AS total FROM jurors j ORDER BY j.instrument, j.label').all()).results;
      const entries = (await DB.prepare('SELECT e.id, e.code, e.instrument, e.age_group, e.programme, e.video_url, (SELECT COUNT(*) FROM scores s WHERE s.entry_id = e.id AND s.submitted = 1) AS done, (SELECT COUNT(*) FROM scores s WHERE s.entry_id = e.id AND s.recused = 1) AS recused, (SELECT COUNT(*) FROM jurors j WHERE j.instrument = e.instrument) AS jurors FROM entries e ORDER BY e.instrument, e.age_group, e.code').all()).results;
      return json({ locked: await isLocked(env), deadline: await getDeadline(env), open: await entriesOpen(env), closing: await closingDate(env), instruments: INSTRUMENTS, groups: GROUPS, jurors, entries });
    }

    if (path === '/api/admin/applications' && method === 'GET') {
      const apps = (await DB.prepare('SELECT a.id, a.code, a.name, a.dob, a.country, a.email, a.parent_name, a.teacher, a.instrument, a.age_group, a.fee, a.waiver_reason, a.waiver_status, a.waiver_note, a.paid, a.test, a.created_at, e.programme, e.video_url, e.id AS entry_id FROM applications a LEFT JOIN entries e ON e.id = a.entry_id ORDER BY a.id DESC').all()).results;
      return json({ applications: apps, reasons: WAIVER_REASONS });
    }

    if (path === '/api/admin/applications/paid' && method === 'POST') {
      await DB.prepare('UPDATE applications SET paid = ? WHERE id = ?').bind(body.paid ? 1 : 0, Number(body.id) || 0).run();
      return json({ ok: true });
    }

    if (path === '/api/admin/applications/waiver' && method === 'POST') {
      const status = ['approved', 'declined', 'requested'].includes(body.status) ? body.status : null;
      if (!status) return json({ error: 'Unknown decision.' }, 400);
      await DB.prepare("UPDATE applications SET waiver_status = ? WHERE id = ? AND fee = 'waiver'").bind(status, Number(body.id) || 0).run();
      return json({ ok: true });
    }

    if (path === '/api/admin/applications/delete' && method === 'POST') {
      const a = await DB.prepare('SELECT id, entry_id FROM applications WHERE id = ?').bind(Number(body.id) || 0).first();
      if (!a) return json({ error: 'Entry not found.' }, 404);
      await DB.batch([DB.prepare('DELETE FROM scores WHERE entry_id = ?').bind(a.entry_id), DB.prepare('DELETE FROM entries WHERE id = ?').bind(a.entry_id), DB.prepare('DELETE FROM applications WHERE id = ?').bind(a.id)]);
      return json({ ok: true });
    }

    if (path === '/api/admin/entries-open' && method === 'POST') {
      await DB.prepare("INSERT INTO settings (key, value) VALUES ('entries_open', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(body.open ? '1' : '0').run();
      return json({ ok: true, open: !!body.open });
    }

    if (path === '/api/admin/closing' && method === 'POST') {
      const d = String(body.closing || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: 'Give the closing date as a calendar date.' }, 400);
      await DB.prepare("INSERT INTO settings (key, value) VALUES ('closing_date', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(d).run();
      return json({ ok: true, closing: d });
    }

    if (path === '/api/admin/deadline' && method === 'POST') {
      const d = String(body.deadline || '').trim();
      if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: 'Give the date as a calendar date.' }, 400);
      await DB.prepare("INSERT INTO settings (key, value) VALUES ('deadline', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(d).run();
      return json({ ok: true, deadline: d });
    }

    if (path === '/api/admin/jurors' && method === 'POST') {
      const name = String(body.name || '').trim().slice(0, 80);
      const label = String(body.label || '').trim().slice(0, 40);
      const instrument = INSTRUMENTS.find(i => i.toLowerCase() === String(body.instrument || '').toLowerCase());
      if (!name || !label || !instrument) return json({ error: 'Give a name, a label such as Juror A, and an instrument.' }, 400);
      const code = newCode();
      await DB.prepare('INSERT INTO jurors (name, label, instrument, code_hash) VALUES (?, ?, ?, ?)').bind(name, label, instrument, await sha256(normCode(code))).run();
      return json({ ok: true, code, name });
    }

    if (path === '/api/admin/jurors/reset' && method === 'POST') {
      const j = await DB.prepare('SELECT id, name FROM jurors WHERE id = ?').bind(Number(body.id) || 0).first();
      if (!j) return json({ error: 'Juror not found.' }, 404);
      const code = newCode();
      await DB.prepare('UPDATE jurors SET code_hash = ? WHERE id = ?').bind(await sha256(normCode(code)), j.id).run();
      return json({ ok: true, code, name: j.name });
    }

    if (path === '/api/admin/jurors/delete' && method === 'POST') {
      const id = Number(body.id) || 0;
      await DB.batch([DB.prepare('DELETE FROM scores WHERE juror_id = ?').bind(id), DB.prepare('DELETE FROM jurors WHERE id = ?').bind(id)]);
      return json({ ok: true });
    }

    if (path === '/api/admin/entries' && method === 'POST') {
      const rows = Array.isArray(body.rows) ? body.rows.slice(0, 1000) : [];
      const errors = [];
      const stmts = [];
      rows.forEach((r, i) => {
        const code = String(r.code || '').trim().toUpperCase();
        const instrument = INSTRUMENTS.find(x => x.toLowerCase() === String(r.instrument || '').trim().toLowerCase());
        const group = String(r.group || '').trim().toUpperCase();
        const programme = String(r.programme || '').trim().slice(0, 600);
        const video = String(r.video || '').trim().slice(0, 400);
        if (!/^[A-Z0-9-]{3,24}$/.test(code)) return errors.push({ line: i + 1, error: 'Entry ID should be letters, numbers and dashes, like SAX-B-014.' });
        if (!instrument) return errors.push({ line: i + 1, error: 'Instrument should be Saxophone, Flute or Clarinet.' });
        if (!GROUPS[group]) return errors.push({ line: i + 1, error: 'Group should be A, B, C or D.' });
        if (video && !youtubeOk(video)) return errors.push({ line: i + 1, error: 'Video link should start with https://.' });
        stmts.push(DB.prepare('INSERT INTO entries (code, instrument, age_group, programme, video_url) VALUES (?, ?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET instrument = excluded.instrument, age_group = excluded.age_group, programme = excluded.programme, video_url = excluded.video_url').bind(code, instrument, group, programme, video));
      });
      if (stmts.length) await DB.batch(stmts);
      return json({ ok: true, saved: stmts.length, errors });
    }

    if (path === '/api/admin/entries/delete' && method === 'POST') {
      const id = Number(body.id) || 0;
      await DB.batch([DB.prepare('DELETE FROM scores WHERE entry_id = ?').bind(id), DB.prepare('DELETE FROM applications WHERE entry_id = ?').bind(id), DB.prepare('DELETE FROM entries WHERE id = ?').bind(id)]);
      return json({ ok: true });
    }

    if (path === '/api/admin/lock' && method === 'POST') {
      await DB.prepare("INSERT INTO settings (key, value) VALUES ('locked', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(body.locked ? '1' : '0').run();
      return json({ ok: true, locked: !!body.locked });
    }

    if (path === '/api/admin/export' && method === 'GET' && url.searchParams.get('type') === 'applications') {
      const apps = (await DB.prepare('SELECT a.*, e.programme, e.video_url FROM applications a LEFT JOIN entries e ON e.id = a.entry_id ORDER BY a.code').all()).results;
      const feeText = a => a.fee === 'waiver' && a.waiver_status !== 'declined' ? (a.waiver_status === 'approved' ? 'Waived' : 'Waiver requested') + ': ' + (WAIVER_REASONS[a.waiver_reason] || '') + (a.waiver_note ? ' (' + a.waiver_note + ')' : '') : a.paid ? 'Paid' : 'Unpaid';
      const rows = [['Entry ID', 'Name', 'Date of birth', 'Group', 'Instrument', 'Country', 'Email', 'Parent or guardian', 'Teacher', 'Fee', 'Programme', 'Video', 'Received', 'Test']]
        .concat(apps.map(a => [a.code, a.name, a.dob, a.age_group, a.instrument, a.country, a.email, a.parent_name, a.teacher, feeText(a), a.programme, a.video_url, a.created_at, a.test ? 'yes' : '']));
      return new Response(csv(rows), { headers: { 'content-type': 'text/csv;charset=utf-8', 'content-disposition': 'attachment; filename="bwmc-applications.csv"', 'cache-control': 'no-store', ...SEC } });
    }

    if ((path === '/api/admin/results' || path === '/api/admin/export') && method === 'GET') {
      const entries = (await DB.prepare('SELECT id, code, instrument, age_group FROM entries ORDER BY instrument, age_group, code').all()).results;
      const scores = (await DB.prepare('SELECT s.*, j.label, j.name AS juror_name FROM scores s JOIN jurors j ON j.id = s.juror_id WHERE s.submitted = 1 ORDER BY j.label').all()).results;
      const jurorCount = {};
      for (const r of (await DB.prepare('SELECT instrument, COUNT(*) AS n FROM jurors GROUP BY instrument').all()).results) jurorCount[r.instrument] = r.n;
      const recusedBy = {};
      for (const r of (await DB.prepare('SELECT entry_id, COUNT(*) AS n FROM scores WHERE recused = 1 GROUP BY entry_id').all()).results) recusedBy[r.entry_id] = r.n;
      const byEntry = {};
      for (const s of scores) (byEntry[s.entry_id] ||= []).push(s);
      const results = entries.map(e => {
        const list = byEntry[e.id] || [];
        const avgOf = f => list.length ? round2(list.reduce((a, s) => a + f(s), 0) / list.length) : null;
        const average = avgOf(mark);
        return {
          code: e.code, instrument: e.instrument, group: e.age_group, jurors: (jurorCount[e.instrument] || 0) - (recusedBy[e.id] || 0), recused: recusedBy[e.id] || 0, submitted: list.length,
          average, award: average === null ? '' : award(average),
          sound: avgOf(s => s.sound / 10), technique: avgOf(s => s.technique / 10), musicianship: avgOf(s => s.musicianship / 10), artistry: avgOf(s => s.artistry / 10)
        };
      });
      if (path === '/api/admin/results') return json({ results, locked: await isLocked(env) });
      const type = url.searchParams.get('type');
      let rows, name;
      if (type === 'scores') {
        const codeOf = Object.fromEntries(entries.map(e => [e.id, e.code]));
        rows = [['Entry ID', 'Juror', 'Sound and intonation /10', 'Technique /10', 'Musicianship and style /10', 'Artistry /10', 'Juror mark /10', 'Comment']]
          .concat(scores.map(s => [codeOf[s.entry_id], s.label, s.sound / 10, s.technique / 10, s.musicianship / 10, s.artistry / 10, round2(mark(s)), s.comment]));
        name = 'bwmc-scores.csv';
      } else {
        rows = [['Entry ID', 'Instrument', 'Group', 'Jurors submitted', 'Conflicts declared', 'Average /10', 'Award', 'Sound', 'Technique', 'Musicianship', 'Artistry']]
          .concat(results.map(r => [r.code, r.instrument, r.group, r.submitted + ' of ' + r.jurors, r.recused, r.average, r.award, r.sound, r.technique, r.musicianship, r.artistry]));
        name = 'bwmc-results.csv';
      }
      return new Response(csv(rows), { headers: { 'content-type': 'text/csv;charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store', ...SEC } });
    }
  }

  return json({ error: 'Not found.' }, 404);
}
