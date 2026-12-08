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
      if (rawEnv.ASSETS) return rawEnv.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    } catch (err) {
      console.error(err && err.stack || err);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  }
};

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
  return `bwmc=${body}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
const CLEAR = 'bwmc=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
async function session(request, env) {
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)bwmc=([^;]+)/);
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
  const s = await session(request, env);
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

  if (path === '/api/logout' && method === 'POST') return json({ ok: true }, 200, { 'set-cookie': CLEAR });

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
