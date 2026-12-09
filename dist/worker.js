// British Woodwind Music Competition: jury room and organiser panel.
// Cloudflare Worker with a D1 database.
// Bindings: DB (D1), ASSETS (the public website).
// The session key and the organiser password hash live in the D1 settings table
// ('session_secret', 'admin_hash'). ADMIN_PASSWORD / SESSION_SECRET secrets, if set, take priority.

const JURY_HTML = "<!doctype html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Jury room \u00b7 British Woodwind Music Competition</title>\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0e0e'/%3E%3Ctext x='32' y='48' font-family='Impact,sans-serif' font-size='42' text-anchor='middle' fill='%23f5a300'%3EB%3C/text%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:dark;--bg:#0e0e0e;--bg2:#161616;--bg3:#1e1e1e;--fg:#d6d6d6;--dim:#8d8d8d;--line:#2b2b2b;--hi:#f2f2f2;--acc:#f5a300;--ok:#6fcf8e;--bad:#ff8a7a}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;-webkit-font-smoothing:antialiased}\na{color:var(--acc)}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.pad{padding-left:max(clamp(16px,3vw,40px),env(safe-area-inset-left,0px));padding-right:max(clamp(16px,3vw,40px),env(safe-area-inset-right,0px))}\n.cond{font-family:Anton,Impact,\"Arial Narrow\",sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:.005em}\n.acc{color:var(--acc)}\n.small{font-size:13px;color:var(--dim)}\n.strip{border-top:3px solid var(--acc);background:var(--bg2);border-bottom:1px solid var(--line);font-size:13px;color:var(--dim);text-align:center;padding-block:9px}\n.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}\n.word{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:18px;line-height:.95;color:var(--fg);text-decoration:none}\n.word span{color:var(--acc)}\n.who{display:flex;align-items:center;gap:14px;font-size:14px;color:var(--dim)}\n.who b{color:var(--hi);font-weight:500}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--acc);background:var(--acc);color:#0e0e0e;font-weight:500;font-size:14px;cursor:pointer;text-decoration:none}\n.btn:hover{background:var(--hi);border-color:var(--hi)}\n.btn:disabled{opacity:.45;cursor:not-allowed}\n.btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}\n.btn.ghost:hover{border-color:var(--acc);color:var(--acc)}\n.btn.sm{min-height:34px;padding:0 14px;font-size:13px}\n.btn.danger{background:transparent;color:var(--bad);border-color:#5a2a25}\nlabel{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}\ninput[type=text],input[type=password],select,textarea{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi)}\ntextarea{min-height:140px;resize:vertical;line-height:1.5}\ninput:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n.msg{font-size:14px;margin:10px 0 0}\n.msg.err{color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.login{max-width:440px;margin:clamp(40px,10vh,110px) auto;padding:32px;border:1px solid var(--line);background:var(--bg2)}\n.login h1{margin:0 0 26px;font-size:64px;color:var(--fg)}\n.login form{display:grid;gap:14px}\n.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--dim);white-space:nowrap}\n.pill.done{border-color:#2f5a3d;color:var(--ok)}\n.pill.draft{border-color:#5a4a1f;color:var(--acc)}\n.label{font-size:13px;color:var(--dim);margin:0 0 6px}\n.label b{color:var(--acc);font-weight:500;margin-right:10px}\n[hidden]{display:none!important}\n\n.roomhead{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;padding-top:30px;padding-bottom:22px}\n.roomhead h1{margin:0;font-size:clamp(44px,6vw,76px);color:var(--fg)}\n.prog{min-width:240px;flex:0 1 340px}\n.prog p{margin:0 0 8px;font-size:14px;color:var(--fg)}\n.bar{height:6px;background:var(--line);border-radius:3px;overflow:hidden}\n.bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .3s}\n.locked{margin:0 0 18px;padding:12px 16px;border:1px solid #5a4a1f;background:#1d1708;color:var(--acc);font-size:14px}\n.tabs{display:flex;gap:8px;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid var(--line)}\n.tab{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:56px;padding:8px 16px;border:1px solid var(--line);background:var(--bg2);border-radius:10px;cursor:pointer;text-align:left}\n.tab b{font-family:Anton,Impact,sans-serif;font-weight:400;font-size:20px;text-transform:uppercase;line-height:1;color:var(--fg)}\n.tab span{font-size:12px;color:var(--dim)}\n.tab[aria-selected=true]{border-color:var(--acc);background:#1d1708}\n.tab[aria-selected=true] b{color:var(--acc)}\n.work{display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:28px;padding-top:22px;padding-bottom:60px;align-items:start}\n.list{list-style:none;margin:0;padding:0;display:grid;gap:8px;position:sticky;top:12px}\n.item{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;padding:10px 14px;border:1px solid var(--line);background:var(--bg2);border-radius:10px;cursor:pointer;text-align:left}\n.item b{font-weight:500;color:var(--hi);font-size:15px}\n.item[aria-current=true]{border-color:var(--acc)}\n.panel{border:1px solid var(--line);background:var(--bg2);border-radius:12px;padding:clamp(18px,2.5vw,30px)}\n.phead{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}\n.phead h2{margin:0;font-size:clamp(36px,4vw,52px);color:var(--hi)}\n.phead p{margin:6px 0 0;color:var(--dim);font-size:14px}\n.prgm{margin:14px 0 18px;color:var(--fg);font-size:15px;white-space:pre-line}\n.video{position:relative;aspect-ratio:16/9;background:#000;border:1px solid var(--line);border-radius:8px;overflow:hidden}\n.video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}\n.vlink{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;height:100%;color:var(--dim);font-size:14px;text-align:center;padding:20px}\n.crit{display:grid;gap:18px;margin-top:26px}\n.c{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;align-items:center}\n.c .n{font-size:15px;color:var(--hi)}\n.c .v{font-family:Anton,Impact,sans-serif;font-size:30px;line-height:1;color:var(--acc);min-width:62px;text-align:right}\n.c.unset .v{color:var(--dim)}\n.c .ctl{grid-column:1/-1;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:10px;align-items:center}\n.step{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--bg3);color:var(--hi);font-size:20px;cursor:pointer;line-height:1}\n.step:hover{border-color:var(--acc)}\n.step:disabled,input[type=range]:disabled{opacity:.35;cursor:not-allowed}\n.locked{font-weight:500}\ninput[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:44px;background:transparent;cursor:pointer}\ninput[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--acc) var(--p,50%),var(--line) var(--p,50%))}\ninput[type=range]::-moz-range-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--acc) var(--p,50%),var(--line) var(--p,50%))}\ninput[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-10px;border-radius:50%;background:var(--hi);border:3px solid var(--acc)}\ninput[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--hi);border:3px solid var(--acc)}\n.c.unset input[type=range]::-webkit-slider-runnable-track{background:var(--line)}\n.c.unset input[type=range]::-moz-range-track{background:var(--line)}\n.c.unset input[type=range]::-webkit-slider-thumb{border-color:var(--dim);background:var(--bg3)}\n.scale{grid-column:1/-1;display:flex;justify-content:space-between;font-size:12px;color:var(--dim);padding:0 54px}\n.total{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin-top:24px;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}\n.total span{font-size:14px;color:var(--dim)}\n.total b{font-family:Anton,Impact,sans-serif;font-weight:400;font-size:48px;line-height:1;color:var(--hi)}\n.total b small{font-family:Inter,sans-serif;font-size:15px;color:var(--dim);margin-left:6px}\n.comment{margin-top:22px}\n.count{text-align:right;font-size:12px;color:var(--dim);margin-top:4px}\n.actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:18px}\n.empty{padding:50px 20px;text-align:center;color:var(--dim)}\n.empty .btn{margin-top:14px}\n.pill.conflict{border-color:#3b3b5a;color:#aab4ff}\n.empty h2{margin:0 0 10px;font-size:40px;color:var(--fg)}\n@media(max-width:820px){.work{grid-template-columns:minmax(0,1fr)}.list{position:static;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.item b{white-space:nowrap}}\n</style>\n</head>\n<body>\n<div class=\"strip pad\">Jury room. Each juror marks alone and sees entry numbers only, never names.</div>\n<header class=\"top pad\">\n<a class=\"word\" href=\"/jury\">British Woodwind<br><span>Music Competition</span></a>\n<div class=\"who\"><span id=\"who\" hidden></span><button class=\"btn ghost sm\" id=\"logout\" type=\"button\" hidden>Log out</button></div>\n</header>\n\n<main>\n<section class=\"login\" id=\"login\" hidden>\n<h1 class=\"cond\">Jury<br><span class=\"acc\">room</span></h1>\n<form id=\"lf\" novalidate>\n<div><label for=\"code\">Your access code</label><input id=\"code\" type=\"text\" autocomplete=\"one-time-code\" autocapitalize=\"characters\" spellcheck=\"false\" placeholder=\"XXXXX-XXXXX\" required></div>\n<button class=\"btn\" type=\"submit\">Enter</button>\n<p class=\"msg err\" id=\"lerr\" role=\"alert\" hidden></p>\n</form>\n<p class=\"small\" style=\"margin:22px 0 0\">Lost your code? Write to info@britishwoodwind.com and we will send a new one.</p>\n</section>\n\n<section id=\"room\" hidden>\n<div class=\"roomhead pad\">\n<div><p class=\"label\"><b>Jury</b><span id=\"jlabel\"></span></p><h1 class=\"cond\" id=\"inst\"></h1></div>\n<div class=\"prog\"><p id=\"progtext\"></p><div class=\"bar\"><i id=\"progbar\"></i></div></div>\n</div>\n<div class=\"pad\">\n<p class=\"locked\" id=\"lockedmsg\" hidden>Judging is closed by the organiser, so marks cannot be changed. You can still read them.</p>\n<p class=\"locked\" id=\"deadlinemsg\" hidden></p>\n<nav class=\"tabs\" id=\"tabs\" role=\"tablist\" aria-label=\"Age groups\"></nav>\n<div class=\"work\">\n<ol class=\"list\" id=\"list\"></ol>\n<article class=\"panel\" id=\"panel\"></article>\n</div>\n</div>\n</section>\n</main>\n\n<script>\n{\nconst $ = id => document.getElementById(id);\nlet data = null;\nlet ui = { group: null, entryId: null, draft: null, dirty: false, busy: false };\n\nasync function call(path, body) {\n  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});\n  let j = {};\n  try { j = await r.json(); } catch {}\n  if (r.status === 401 && path !== '/api/login') { showLogin(); throw new Error(j.error || 'Please log in.'); }\n  if (!r.ok) throw new Error(j.error || 'Something went wrong.');\n  return j;\n}\n\nfunction showLogin() {\n  $('room').hidden = true; $('login').hidden = false; $('who').hidden = true; $('logout').hidden = true;\n  setTimeout(() => $('code').focus(), 0);\n}\n\n$('lf').addEventListener('submit', async e => {\n  e.preventDefault();\n  $('lerr').hidden = true;\n  try {\n    await call('/api/login', { code: $('code').value });\n    $('code').value = '';\n    await load();\n  } catch (err) { $('lerr').textContent = err.message; $('lerr').hidden = false; }\n});\n\n$('logout').addEventListener('click', async () => {\n  if (ui.dirty && !confirm('You have unsaved changes. Log out anyway?')) return;\n  await call('/api/logout', {}).catch(() => {});\n  data = null; ui.dirty = false; showLogin();\n});\n\nasync function load(keepEntry) {\n  data = await call('/api/jury/state');\n  $('login').hidden = true; $('room').hidden = false;\n  $('who').hidden = false; $('logout').hidden = false;\n  $('who').innerHTML = '';\n  const b = document.createElement('b'); b.textContent = data.juror.name;\n  $('who').append(b, document.createTextNode(' \u00b7 ' + data.juror.label));\n  $('jlabel').textContent = data.juror.label;\n  $('inst').textContent = data.juror.instrument;\n  $('lockedmsg').hidden = !data.locked;\n  if (data.deadline && !data.locked) {\n    const [y, m, d] = data.deadline.split('-').map(Number);\n    const due = new Date(y, m - 1, d);\n    const now = new Date(); now.setHours(0, 0, 0, 0);\n    const days = Math.round((due - now) / 864e5);\n    const when = due.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });\n    $('deadlinemsg').textContent = 'Please submit all marks by ' + when + (days > 1 ? ', ' + days + ' days from today.' : days === 1 ? ', tomorrow.' : days === 0 ? ', today.' : '. The date has passed: please finish as soon as you can.');\n    $('deadlinemsg').hidden = false;\n  } else $('deadlinemsg').hidden = true;\n  const groups = groupKeys();\n  if (!ui.group || !groups.includes(ui.group)) ui.group = groups.find(g => inGroup(g).some(x => !isDone(x))) || groups[0] || null;\n  if (!keepEntry) ui.entryId = firstOpen(ui.group);\n  render();\n}\n\nconst groupKeys = () => Object.keys(data.groups).filter(g => data.entries.some(e => e.group === g));\nconst inGroup = g => data.entries.filter(e => e.group === g);\nconst isDone = e => e.score.submitted || e.score.recused;\nconst status = e => e.score.recused ? 'conflict' : e.score.submitted ? 'done' : (e.score.sound !== null || e.score.technique !== null || e.score.musicianship !== null || e.score.artistry !== null || e.score.comment) ? 'draft' : 'open';\nfunction firstOpen(g) {\n  const list = inGroup(g);\n  const e = list.find(x => !isDone(x)) || list[0];\n  return e ? e.id : null;\n}\n\nfunction render() {\n  const done = data.entries.filter(isDone).length;\n  const total = data.entries.length;\n  $('progtext').textContent = done + ' of ' + total + ' done';\n  $('progbar').style.width = total ? (done / total * 100) + '%' : '0';\n\n  const tabs = $('tabs'); tabs.innerHTML = '';\n  for (const g of groupKeys()) {\n    const list = inGroup(g);\n    const t = document.createElement('button');\n    t.type = 'button'; t.className = 'tab'; t.setAttribute('role', 'tab');\n    t.setAttribute('aria-selected', g === ui.group ? 'true' : 'false');\n    const b = document.createElement('b'); b.textContent = 'Group ' + g;\n    const s = document.createElement('span'); s.textContent = data.groups[g] + ' \u00b7 ' + list.filter(isDone).length + '/' + list.length;\n    t.append(b, s);\n    t.addEventListener('click', () => { if (!leaveOk()) return; ui.group = g; ui.entryId = firstOpen(g); render(); });\n    tabs.append(t);\n  }\n\n  const ol = $('list'); ol.innerHTML = '';\n  for (const e of inGroup(ui.group)) {\n    const li = document.createElement('li');\n    const btn = document.createElement('button');\n    btn.type = 'button'; btn.className = 'item';\n    if (e.id === ui.entryId) btn.setAttribute('aria-current', 'true');\n    const b = document.createElement('b'); b.textContent = e.code;\n    const st = status(e);\n    const p = document.createElement('span'); p.className = 'pill ' + st; p.textContent = st === 'done' ? 'Submitted' : st === 'conflict' ? 'Conflict' : st === 'draft' ? 'Draft' : 'Not marked';\n    btn.append(b, p);\n    btn.addEventListener('click', () => { if (e.id === ui.entryId || !leaveOk()) return; ui.entryId = e.id; render(); });\n    li.append(btn); ol.append(li);\n  }\n  renderPanel();\n}\n\nfunction leaveOk() {\n  if (!ui.dirty) return true;\n  if (!confirm('You have unsaved changes on this entry. Leave without saving?')) return false;\n  ui.dirty = false; return true;\n}\n\nfunction embed(u) {\n  let m = String(u || '').match(/(?:youtube\\.com\\/(?:watch\\?(?:.*&)?v=|embed\\/|shorts\\/|live\\/)|youtu\\.be\\/)([A-Za-z0-9_-]{11})/);\n  if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0';\n  m = String(u || '').match(/vimeo\\.com\\/(?:video\\/)?(\\d+)/);\n  if (m) return 'https://player.vimeo.com/video/' + m[1];\n  return null;\n}\n\nfunction renderPanel() {\n  const panel = $('panel'); panel.innerHTML = '';\n  const e = data.entries.find(x => x.id === ui.entryId);\n  if (!data.entries.length) {\n    panel.innerHTML = '<div class=\"empty\"><h2 class=\"cond\">No entries yet</h2><p>The organiser has not added entries for your instrument yet. Please come back later.</p></div>';\n    return;\n  }\n  if (!e) { panel.innerHTML = '<div class=\"empty\"><p>Choose an entry from the list.</p></div>'; return; }\n  const sc = e.score;\n  ui.draft = { sound: sc.sound, technique: sc.technique, musicianship: sc.musicianship, artistry: sc.artistry, comment: sc.comment };\n  ui.dirty = false;\n  const ro = data.locked;\n\n  const head = document.createElement('div'); head.className = 'phead';\n  const hl = document.createElement('div');\n  const h2 = document.createElement('h2'); h2.className = 'cond'; h2.textContent = e.code;\n  const sub = document.createElement('p'); sub.textContent = data.juror.instrument + ' \u00b7 Group ' + e.group + ', ' + data.groups[e.group];\n  hl.append(h2, sub);\n  const st = status(e);\n  const pill = document.createElement('span'); pill.className = 'pill ' + st; pill.textContent = st === 'done' ? 'Submitted' : st === 'conflict' ? 'Conflict declared' : st === 'draft' ? 'Draft saved' : 'Not marked';\n  head.append(hl, pill);\n  panel.append(head);\n\n  if (sc.recused) {\n    const box = document.createElement('div'); box.className = 'empty';\n    box.innerHTML = '<p>You declared a conflict of interest for this entry, for example because the entrant is your pupil. You will not mark it: the other jurors will.</p>';\n    if (!ro) {\n      const u = document.createElement('button'); u.type = 'button'; u.className = 'btn ghost'; u.textContent = 'Undo and mark this entry';\n      u.addEventListener('click', () => recuse(e, false));\n      box.append(u);\n    }\n    panel.append(box);\n    return;\n  }\n\n  if (e.programme) { const p = document.createElement('p'); p.className = 'prgm'; p.textContent = e.programme; panel.append(p); }\n  else { const p = document.createElement('p'); p.className = 'prgm'; p.style.color = 'var(--dim)'; p.textContent = 'No programme given.'; panel.append(p); }\n\n  const v = document.createElement('div'); v.className = 'video';\n  const src = embed(e.video);\n  if (src) {\n    const f = document.createElement('iframe'); f.src = src; f.title = 'Video of entry ' + e.code;\n    f.allow = 'fullscreen; picture-in-picture'; f.setAttribute('allowfullscreen', ''); f.referrerPolicy = 'strict-origin-when-cross-origin';\n    v.append(f);\n  } else {\n    const d = document.createElement('div'); d.className = 'vlink';\n    if (e.video) { const a = document.createElement('a'); a.href = e.video; a.target = '_blank'; a.rel = 'noopener'; a.className = 'btn'; a.textContent = 'Open the video'; d.append('This video opens in a new tab.', a); }\n    else d.textContent = 'No video link yet.';\n    v.append(d);\n  }\n  panel.append(v);\n\n  const crit = document.createElement('div'); crit.className = 'crit';\n  const rows = {};\n  for (const c of data.criteria) {\n    const row = document.createElement('div'); row.className = 'c';\n    const id = 'r-' + c.key;\n    const n = document.createElement('label'); n.className = 'n'; n.htmlFor = id; n.textContent = c.name; n.style.margin = '0';\n    const val = document.createElement('span'); val.className = 'v';\n    const ctl = document.createElement('div'); ctl.className = 'ctl';\n    const minus = document.createElement('button'); minus.type = 'button'; minus.className = 'step'; minus.textContent = '\u2212'; minus.setAttribute('aria-label', 'Lower ' + c.name + ' by 0.1');\n    const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'step'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Raise ' + c.name + ' by 0.1');\n    const r = document.createElement('input'); r.type = 'range'; r.id = id; r.min = '0'; r.max = '10'; r.step = '0.1';\n    ctl.append(minus, r, plus);\n    const scale = document.createElement('div'); scale.className = 'scale'; scale.innerHTML = '<span>0</span><span>5</span><span>10</span>';\n    row.append(n, val, ctl, scale);\n    crit.append(row);\n    rows[c.key] = { row, val, r };\n    const setVal = tenths => {\n      ui.draft[c.key] = tenths;\n      ui.dirty = true;\n      paint();\n    };\n    r.addEventListener('input', () => setVal(Math.round(Number(r.value) * 10)));\n    minus.addEventListener('click', () => setVal(Math.max(0, (ui.draft[c.key] ?? 50) - 1)));\n    plus.addEventListener('click', () => setVal(Math.min(100, (ui.draft[c.key] ?? 50) + 1)));\n    if (ro) { r.disabled = true; minus.disabled = true; plus.disabled = true; }\n  }\n  panel.append(crit);\n\n  const total = document.createElement('div'); total.className = 'total';\n  const tl = document.createElement('span'); tl.textContent = 'Your mark for this entry, the average of the four';\n  const tv = document.createElement('b');\n  total.append(tl, tv);\n  panel.append(total);\n\n  const cw = document.createElement('div'); cw.className = 'comment';\n  const cl = document.createElement('label'); cl.htmlFor = 'cmt'; cl.textContent = 'Comment for the entrant';\n  const ta = document.createElement('textarea'); ta.id = 'cmt'; ta.maxLength = 3000; ta.value = ui.draft.comment || '';\n  ta.placeholder = 'What went well, and what to work on next. The entrant reads this.';\n  const cnt = document.createElement('div'); cnt.className = 'count';\n  ta.addEventListener('input', () => { ui.draft.comment = ta.value; ui.dirty = true; cnt.textContent = ta.value.length + ' / 3000'; });\n  cnt.textContent = ta.value.length + ' / 3000';\n  if (ro) ta.readOnly = true;\n  cw.append(cl, ta, cnt);\n  panel.append(cw);\n\n  const msg = document.createElement('p'); msg.className = 'msg'; msg.setAttribute('role', 'status'); msg.hidden = true;\n  const actions = document.createElement('div'); actions.className = 'actions';\n  if (!ro) {\n    if (!sc.submitted) {\n      const d = document.createElement('button'); d.type = 'button'; d.className = 'btn ghost'; d.textContent = 'Save draft';\n      d.addEventListener('click', () => save(false, msg));\n      actions.append(d);\n    }\n    const s = document.createElement('button'); s.type = 'button'; s.className = 'btn'; s.id = 'submitbtn';\n    s.textContent = sc.submitted ? 'Save changes' : 'Submit and next';\n    s.addEventListener('click', () => save(true, msg));\n    actions.append(s);\n  }\n  if (!ro) {\n    const cf = document.createElement('button'); cf.type = 'button'; cf.className = 'btn ghost'; cf.style.marginRight = 'auto';\n    cf.textContent = 'I know this entrant';\n    cf.title = 'Declare a conflict of interest, for example if the entrant is your pupil';\n    cf.addEventListener('click', () => recuse(e, true));\n    actions.prepend(cf);\n  }\n  panel.append(msg, actions);\n\n  function paint() {\n    let all = true, sum = 0;\n    for (const c of data.criteria) {\n      const t = ui.draft[c.key];\n      const { row, val, r } = rows[c.key];\n      if (t === null || t === undefined) { all = false; row.classList.add('unset'); val.textContent = '\u2013'; r.value = '5'; r.style.setProperty('--p', '50%'); }\n      else { row.classList.remove('unset'); val.textContent = (t / 10).toFixed(1); r.value = (t / 10).toFixed(1); r.style.setProperty('--p', t + '%'); sum += t; }\n    }\n    tv.innerHTML = '';\n    tv.append(document.createTextNode(all ? (sum / 40).toFixed(2) : '\u2013'));\n    const sm = document.createElement('small'); sm.textContent = '/ 10'; tv.append(sm);\n  }\n  paint();\n}\n\nasync function recuse(e, on) {\n  if (on && !confirm('Declare a conflict of interest for ' + e.code + '? Do this if the entrant is your pupil or you know who they are. You will not mark this entry; the other jurors will.')) return;\n  try {\n    await call('/api/jury/recuse', { entry_id: e.id, recused: on });\n    Object.assign(e.score, { recused: on, submitted: false, sound: null, technique: null, musicianship: null, artistry: null, comment: '' });\n    ui.dirty = false;\n    if (on) {\n      const next = inGroup(ui.group).find(x => !isDone(x));\n      if (next) ui.entryId = next.id;\n      else {\n        const g = groupKeys().find(k => inGroup(k).some(x => !isDone(x)));\n        if (g) { ui.group = g; ui.entryId = firstOpen(g); }\n      }\n    }\n    render();\n  } catch (err) { alert(err.message); }\n}\n\nasync function save(submit, msg) {\n  if (ui.busy) return;\n  const e = data.entries.find(x => x.id === ui.entryId);\n  if (!e) return;\n  const d = ui.draft;\n  msg.hidden = true; msg.className = 'msg';\n  if (submit) {\n    if (data.criteria.some(c => d[c.key] === null || d[c.key] === undefined)) { msg.textContent = 'Please set all four marks before you submit.'; msg.classList.add('err'); msg.hidden = false; return; }\n    if (String(d.comment || '').trim().length < 10) { msg.textContent = 'Please write a comment for the entrant before you submit.'; msg.classList.add('err'); msg.hidden = false; return; }\n  }\n  ui.busy = true;\n  try {\n    const body = { entry_id: e.id, comment: d.comment || '', submit };\n    for (const c of data.criteria) body[c.key] = d[c.key] === null || d[c.key] === undefined ? null : d[c.key] / 10;\n    await call('/api/jury/score', body);\n    Object.assign(e.score, { sound: d.sound, technique: d.technique, musicianship: d.musicianship, artistry: d.artistry, comment: (d.comment || '').trim(), submitted: submit });\n    ui.dirty = false;\n    if (submit) {\n      const list = inGroup(ui.group);\n      const idx = list.findIndex(x => x.id === e.id);\n      const next = list.slice(idx + 1).concat(list.slice(0, idx)).find(x => !isDone(x));\n      if (next) ui.entryId = next.id;\n      else {\n        const g = groupKeys().find(k => inGroup(k).some(x => !isDone(x)));\n        if (g) { ui.group = g; ui.entryId = firstOpen(g); }\n      }\n      render();\n      if (data.entries.every(isDone)) {\n        $('panel').innerHTML = '<div class=\"empty\"><h2 class=\"cond\">All submitted</h2><p>Thank you. Every entry in your list has your marks and comments. You can still open any entry and change it until judging closes.</p></div>';\n      }\n    } else {\n      render();\n      const m2 = document.querySelector('#panel .msg');\n      if (m2) { m2.textContent = 'Draft saved.'; m2.className = 'msg ok'; m2.hidden = false; }\n    }\n  } catch (err) {\n    msg.textContent = err.message; msg.classList.add('err'); msg.hidden = false;\n  } finally { ui.busy = false; }\n}\n\nwindow.addEventListener('beforeunload', ev => { if (ui.dirty) { ev.preventDefault(); ev.returnValue = ''; } });\nload().catch(() => showLogin());\n}\n</script>\n</body>\n</html>\n";
const ADMIN_HTML = "<!doctype html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Organiser \u00b7 British Woodwind Music Competition</title>\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0e0e'/%3E%3Ctext x='32' y='48' font-family='Impact,sans-serif' font-size='42' text-anchor='middle' fill='%23f5a300'%3EB%3C/text%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:dark;--bg:#0e0e0e;--bg2:#161616;--bg3:#1e1e1e;--fg:#d6d6d6;--dim:#8d8d8d;--line:#2b2b2b;--hi:#f2f2f2;--acc:#f5a300;--ok:#6fcf8e;--bad:#ff8a7a}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;-webkit-font-smoothing:antialiased}\na{color:var(--acc)}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.pad{padding-left:max(clamp(16px,3vw,40px),env(safe-area-inset-left,0px));padding-right:max(clamp(16px,3vw,40px),env(safe-area-inset-right,0px))}\n.cond{font-family:Anton,Impact,\"Arial Narrow\",sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:.005em}\n.acc{color:var(--acc)}\n.small{font-size:13px;color:var(--dim)}\n.strip{border-top:3px solid var(--acc);background:var(--bg2);border-bottom:1px solid var(--line);font-size:13px;color:var(--dim);text-align:center;padding-block:9px}\n.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}\n.word{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:18px;line-height:.95;color:var(--fg);text-decoration:none}\n.word span{color:var(--acc)}\n.who{display:flex;align-items:center;gap:14px;font-size:14px;color:var(--dim)}\n.who b{color:var(--hi);font-weight:500}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--acc);background:var(--acc);color:#0e0e0e;font-weight:500;font-size:14px;cursor:pointer;text-decoration:none}\n.btn:hover{background:var(--hi);border-color:var(--hi)}\n.btn:disabled{opacity:.45;cursor:not-allowed}\n.btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}\n.btn.ghost:hover{border-color:var(--acc);color:var(--acc)}\n.btn.sm{min-height:34px;padding:0 14px;font-size:13px}\n.btn.danger{background:transparent;color:var(--bad);border-color:#5a2a25}\nlabel{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}\ninput[type=text],input[type=password],select,textarea{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi)}\ntextarea{min-height:140px;resize:vertical;line-height:1.5}\ninput:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n.msg{font-size:14px;margin:10px 0 0}\n.msg.err{color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.login{max-width:440px;margin:clamp(40px,10vh,110px) auto;padding:32px;border:1px solid var(--line);background:var(--bg2)}\n.login h1{margin:0 0 26px;font-size:64px;color:var(--fg)}\n.login form{display:grid;gap:14px}\n.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--dim);white-space:nowrap}\n.pill.done{border-color:#2f5a3d;color:var(--ok)}\n.pill.draft{border-color:#5a4a1f;color:var(--acc)}\n.label{font-size:13px;color:var(--dim);margin:0 0 6px}\n.label b{color:var(--acc);font-weight:500;margin-right:10px}\n[hidden]{display:none!important}\n\n.head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;padding-top:30px;padding-bottom:20px}\n.head h1{margin:0;font-size:clamp(44px,6vw,76px);color:var(--fg)}\n.lock{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:14px}\n.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);overflow-x:auto}\n.tabs button{background:none;border:0;border-bottom:3px solid transparent;padding:12px 16px;min-height:48px;cursor:pointer;color:var(--dim);font-size:15px;white-space:nowrap}\n.tabs button[aria-selected=true]{color:var(--hi);border-bottom-color:var(--acc)}\n.view{padding-top:26px;padding-bottom:60px}\n.grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:32px;align-items:start}\n.box{border:1px solid var(--line);background:var(--bg2);border-radius:12px;padding:22px}\n.box h2{margin:0 0 14px;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:26px;color:var(--hi)}\n.form{display:grid;gap:12px}\n.codebox{margin-top:16px;padding:16px;border:1px solid #5a4a1f;background:#1d1708;border-radius:10px}\n.codebox b{display:block;font-family:Anton,Impact,sans-serif;font-weight:400;font-size:40px;letter-spacing:.06em;color:var(--acc);margin:4px 0}\n.codebox p{margin:0;font-size:13px;color:var(--fg)}\n.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}\ntable{width:100%;border-collapse:collapse;font-size:14px}\nth{text-align:left;font-weight:500;color:var(--dim);font-size:12px;padding:12px 14px;border-bottom:1px solid var(--line);white-space:nowrap}\ntd{padding:10px 14px;border-bottom:1px solid var(--line);vertical-align:middle}\ntr:last-child td{border-bottom:0}\ntd.num,th.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}\ntd.act{white-space:nowrap;text-align:right}\ntd.act .btn{margin-left:6px}\n#arows td:nth-child(1),#arows td:nth-child(10),#arows td:nth-child(8){white-space:nowrap}\n.award{font-weight:500;color:var(--hi)}\n.award.first{color:var(--acc)}\n.bar{height:6px;background:var(--line);border-radius:3px;overflow:hidden;min-width:80px}\n.bar i{display:block;height:100%;background:var(--acc)}\n.prog{display:flex;align-items:center;gap:10px;white-space:nowrap}\n.tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}\n.tools select{width:auto;min-width:160px}\n.hint{font-size:13px;color:var(--dim);margin:0 0 10px}\n.empty{padding:28px;color:var(--dim);text-align:center}\n@media(max-width:860px){.grid2{grid-template-columns:minmax(0,1fr)}}\n</style>\n</head>\n<body>\n<div class=\"strip pad\">Organiser panel. Names are visible only here: jurors see entry numbers only.</div>\n<header class=\"top pad\">\n<a class=\"word\" href=\"/admin\">British Woodwind<br><span>Music Competition</span></a>\n<div class=\"who\"><span class=\"small\" id=\"whoami\"></span><button class=\"btn ghost sm\" id=\"logout\" type=\"button\" hidden>Log out</button></div>\n</header>\n\n<main>\n<section class=\"login\" id=\"login\" hidden>\n<h1 class=\"cond\">Organiser<br><span class=\"acc\">panel</span></h1>\n<form id=\"lf\" novalidate>\n<div id=\"pwbox\"><div style=\"margin-bottom:14px\"><label for=\"aemail\">Email</label><input id=\"aemail\" type=\"text\" inputmode=\"email\" autocomplete=\"username\" required></div><label for=\"pw\">Password</label><input id=\"pw\" type=\"password\" autocomplete=\"current-password\" required></div>\n<div id=\"codebox2\" hidden><label for=\"otp\">Code from the email sent to <span id=\"otpto\"></span></label><input id=\"otp\" type=\"text\" inputmode=\"numeric\" autocomplete=\"one-time-code\" maxlength=\"6\" placeholder=\"6 digits\"></div>\n<button class=\"btn\" type=\"submit\" id=\"loginbtn\">Log in</button>\n<p class=\"msg err\" id=\"lerr\" role=\"alert\" hidden></p>\n</form>\n</section>\n\n<section id=\"app\" hidden>\n<div class=\"head pad\">\n<div><p class=\"label\"><b>Organiser</b>First edition</p><h1 class=\"cond\">Judging</h1></div>\n<div class=\"lock\"><label for=\"deadline\" style=\"margin:0\">Jury deadline</label><input id=\"deadline\" type=\"date\" style=\"width:auto;min-height:38px;padding:4px 10px\"><button class=\"btn ghost sm\" id=\"deadlinebtn\" type=\"button\">Save date</button><span id=\"lockstate\"></span><button class=\"btn ghost sm\" id=\"lockbtn\" type=\"button\"></button></div>\n</div>\n<nav class=\"tabs pad\" role=\"tablist\">\n<button type=\"button\" role=\"tab\" data-tab=\"applications\" aria-selected=\"true\">Applications</button>\n<button type=\"button\" role=\"tab\" data-tab=\"jurors\" aria-selected=\"false\">Jurors</button>\n<button type=\"button\" role=\"tab\" data-tab=\"entries\" aria-selected=\"false\">Entries</button>\n<button type=\"button\" role=\"tab\" data-tab=\"results\" aria-selected=\"false\">Results</button>\n<button type=\"button\" role=\"tab\" data-tab=\"settings\" aria-selected=\"false\">Settings and emails</button>\n</nav>\n\n<div class=\"view pad\" id=\"v-applications\">\n<div class=\"tools\">\n<span class=\"pill\" id=\"openstate\"></span>\n<button class=\"btn sm\" id=\"openbtn\" type=\"button\"></button>\n<label for=\"closing\" style=\"margin:0 0 0 8px\">Closing date</label><input id=\"closing\" type=\"date\" style=\"width:auto;min-height:38px;padding:4px 10px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--hi);color-scheme:dark\"><button class=\"btn ghost sm\" id=\"closingbtn\" type=\"button\">Save date</button>\n<a class=\"btn ghost sm\" href=\"/apply\" target=\"_blank\" rel=\"noopener\">Open the entry form</a>\n<a class=\"btn ghost sm\" href=\"/api/admin/export?type=applications\">Download (CSV)</a>\n</div>\n<p class=\"hint\" id=\"apphint\">Each entry from the form appears here with the entrant's details. Jurors get the same entry under its number only. While entries are closed, you can still send test entries from the form because you are logged in; they are marked Test. Age groups are worked out from the date of birth on the closing date.</p>\n<div class=\"scroll\"><table><thead><tr><th>Entry ID</th><th>Entrant</th><th>Group</th><th>Country</th><th>Email</th><th>Teacher</th><th>Fee</th><th>Age proof</th><th>Video</th><th>Received</th><th></th></tr></thead><tbody id=\"arows\"></tbody></table></div>\n</div>\n\n<div class=\"view pad\" id=\"v-jurors\" hidden>\n<div class=\"grid2\">\n<div class=\"box\">\n<h2>Add a juror</h2>\n<form class=\"form\" id=\"jf\" novalidate>\n<div><label for=\"jname\">Name</label><input id=\"jname\" type=\"text\" maxlength=\"80\" placeholder=\"Full name\" required></div>\n<div><label for=\"jlabel\">Label shown on reports</label><input id=\"jlabel\" type=\"text\" maxlength=\"40\" value=\"Juror A\" required></div>\n<div><label for=\"jinst\">Instrument</label><select id=\"jinst\"></select></div>\n<div><label for=\"jemail\">Email (to send the code and instructions)</label><input id=\"jemail\" type=\"text\" inputmode=\"email\" maxlength=\"120\" placeholder=\"name@example.com\"></div>\n<label class=\"hint\" style=\"display:flex;gap:8px;align-items:center;margin:0\"><input type=\"checkbox\" id=\"jsend\" checked style=\"width:auto;min-height:0\">Email the code and instructions now</label>\n<button class=\"btn\" type=\"submit\">Add juror</button>\n<p class=\"msg\" id=\"jmsg\" role=\"status\" hidden></p>\n</form>\n<div class=\"codebox\" id=\"codebox\" hidden>\n<p id=\"codefor\"></p>\n<b id=\"codeval\"></b>\n<p>Send this code to the juror with the link to the jury room. It is shown only once. If it is lost, make a new one.</p>\n</div>\n</div>\n<div>\n<div class=\"scroll\"><table><thead><tr><th>Label</th><th>Name</th><th>Instrument</th><th>Email</th><th>Marked</th><th></th></tr></thead><tbody id=\"jrows\"></tbody></table></div>\n</div>\n</div>\n</div>\n\n<div class=\"view pad\" id=\"v-entries\" hidden>\n<div class=\"grid2\">\n<div class=\"box\">\n<h2>Add entries</h2>\n<p class=\"hint\">Copy these columns from the Entries sheet and paste them here, one entry per line: Entry ID, Instrument, Group, Programme, Video link. Entrants' names stay in the sheet. An Entry ID that already exists is updated.</p>\n<form class=\"form\" id=\"ef\" novalidate>\n<div><label for=\"paste\">Rows to add</label><textarea id=\"paste\" spellcheck=\"false\" placeholder=\"SAX-B-014&#9;Saxophone&#9;B&#9;Glazunov, Concerto (opening section)&#9;https://youtu.be/...\"></textarea></div>\n<button class=\"btn\" type=\"submit\">Add entries</button>\n<p class=\"msg\" id=\"emsg\" role=\"status\" hidden></p>\n</form>\n</div>\n<div>\n<div class=\"tools\"><label for=\"efilter\" style=\"margin:0\">Show</label><select id=\"efilter\"></select><span class=\"small\" id=\"ecount\"></span></div>\n<div class=\"scroll\"><table><thead><tr><th>Entry ID</th><th>Instrument</th><th>Group</th><th>Video</th><th>Marked</th><th></th></tr></thead><tbody id=\"erows\"></tbody></table></div>\n</div>\n</div>\n</div>\n\n<div class=\"view pad\" id=\"v-results\" hidden>\n<div class=\"tools\">\n<label for=\"rfilter\" style=\"margin:0\">Show</label><select id=\"rfilter\"></select>\n<a class=\"btn ghost sm\" href=\"/api/admin/export?type=results\">Download results (CSV)</a>\n<a class=\"btn ghost sm\" href=\"/api/admin/export?type=scores\">Download all marks and comments (CSV)</a>\n<a class=\"btn ghost sm\" id=\"alldip\" href=\"/admin/diplomas\" target=\"_blank\" rel=\"noopener\">All diplomas (PDF)</a>\n<button class=\"btn sm\" id=\"sendres\" type=\"button\">Email results to entrants</button>\n<span class=\"msg\" id=\"resmsg\" hidden></span>\n</div>\n<p class=\"hint\">A juror who knows an entrant, for example their own pupil, declares a conflict and does not mark that entry; its average comes from the other jurors. Each juror's mark is the average of four criteria out of 10. The result is the average of the jurors' marks. Awards go by points: 9.0 and above First Prize, 8.0 Second, 7.0 Third, 6.0 Diploma, below 6.0 Certificate of Participation.</p>\n<div class=\"scroll\"><table><thead><tr><th>Entry ID</th><th>Instrument</th><th>Group</th><th class=\"num\">Jurors</th><th class=\"num\">Average /10</th><th>Award</th><th class=\"num\">Sound</th><th class=\"num\">Technique</th><th class=\"num\">Musicianship</th><th class=\"num\">Artistry</th><th>Documents</th></tr></thead><tbody id=\"rrows\"></tbody></table></div>\n</div>\n<div class=\"view pad\" id=\"v-settings\" hidden>\n<div class=\"grid2\">\n<div class=\"box\">\n<h2>Settings</h2>\n<form class=\"form\" id=\"sf\" novalidate>\n<div><label for=\"s_org\">Your email for login codes and new-entry notices</label><input id=\"s_org\" type=\"text\" inputmode=\"email\" maxlength=\"120\"></div>\n<div><label for=\"s_pay\">Stripe payment link for the \u00a340 fee</label><input id=\"s_pay\" type=\"text\" maxlength=\"300\" placeholder=\"https://buy.stripe.com/...\"><p class=\"hint\" style=\"margin-top:6px\">Create a \u00a340 Payment Link in Stripe and paste it here. Each entrant gets it with their entry number attached, so you can see who paid.</p></div>\n<label class=\"hint\" style=\"display:flex;gap:8px;align-items:center;margin:0\"><input type=\"checkbox\" id=\"s_pub\" style=\"width:auto;min-height:0\">Show the laureates page (britishwoodwind.com/laureates)</label>\n<label class=\"hint\" style=\"display:flex;gap:8px;align-items:center;margin:0\"><input type=\"checkbox\" id=\"s_2fa\" style=\"width:auto;min-height:0\">Ask for an emailed code at every organiser login (recommended)</label>\n<button class=\"btn\" type=\"submit\">Save settings</button>\n<p class=\"msg\" id=\"smsg\" role=\"status\" hidden></p>\n</form>\n<h2 style=\"margin-top:34px\">Admins</h2>\n<p class=\"hint\">Each admin logs in with their own email and password, and gets a code by email.</p>\n<ul id=\"adlist\" style=\"list-style:none;margin:0 0 14px;padding:0\"></ul>\n<form class=\"form\" id=\"adf\" novalidate>\n<div><label for=\"adname\">Name</label><input id=\"adname\" type=\"text\" maxlength=\"80\"></div>\n<div><label for=\"ademail\">Email</label><input id=\"ademail\" type=\"text\" inputmode=\"email\" maxlength=\"120\"></div>\n<button class=\"btn ghost\" type=\"submit\">Add admin</button>\n<p class=\"msg\" id=\"admsg\" role=\"status\" hidden></p>\n</form>\n<h2 style=\"margin-top:34px\">My password</h2>\n<form class=\"form\" id=\"pwf\" novalidate>\n<div><label for=\"pwcur\">Current password</label><input id=\"pwcur\" type=\"password\" autocomplete=\"current-password\"></div>\n<div><label for=\"pwnew\">New password, at least 10 characters</label><input id=\"pwnew\" type=\"password\" autocomplete=\"new-password\"></div>\n<button class=\"btn ghost\" type=\"submit\">Change password</button>\n<p class=\"msg\" id=\"pwmsg\" role=\"status\" hidden></p>\n</form>\n</div>\n<div>\n<div class=\"box\" style=\"margin-bottom:18px\">\n<h2>Notify list</h2>\n<p class=\"hint\" id=\"subcount\"></p>\n<a class=\"btn ghost sm\" href=\"/api/admin/export?type=subscribers\">Download (CSV)</a>\n</div>\n<h2 style=\"margin:0 0 10px;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:26px;color:var(--hi)\">Emails sent</h2>\n<div class=\"scroll\"><table><thead><tr><th>When</th><th>To</th><th>Subject</th><th>Status</th></tr></thead><tbody id=\"mrows\"></tbody></table></div>\n</div>\n</div>\n</div>\n</section>\n</main>\n\n<script>\n{\nconst $ = id => document.getElementById(id);\nlet st = null;\nlet tab = 'applications';\n\nasync function call(path, body) {\n  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});\n  let j = {};\n  try { j = await r.json(); } catch {}\n  if (r.status === 401 && path !== '/api/admin/login') { showLogin(); throw new Error(j.error || 'Please log in.'); }\n  if (!r.ok) throw new Error(j.error || 'Something went wrong.');\n  return j;\n}\nfunction showLogin() { $('app').hidden = true; $('login').hidden = false; $('logout').hidden = true; $('whoami').textContent = ''; setTimeout(() => ($('aemail').value ? $('pw') : $('aemail')).focus(), 0); }\nfunction td(text, cls) { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; }\nfunction say(el, text, ok) { el.textContent = text; el.className = 'msg ' + (ok ? 'ok' : 'err'); el.hidden = false; }\n\nlet otpStep = false;\n$('lf').addEventListener('submit', async e => {\n  e.preventDefault(); $('lerr').hidden = true;\n  try {\n    if (!otpStep) {\n      const res = await call('/api/admin/login', { email: $('aemail').value, password: $('pw').value });\n      $('pw').value = '';\n      if (res.step === 'code') {\n        otpStep = true; $('pwbox').hidden = true; $('codebox2').hidden = false; $('otpto').textContent = res.to; $('loginbtn').textContent = 'Confirm';\n        if (res.devCode) $('otp').value = res.devCode;\n        setTimeout(() => $('otp').focus(), 0); return;\n      }\n    } else {\n      await call('/api/admin/login/code', { email: $('aemail').value, code: $('otp').value });\n    }\n    otpStep = false; $('pwbox').hidden = false; $('codebox2').hidden = true; $('otp').value = ''; $('loginbtn').textContent = 'Log in';\n    await load();\n  } catch (err) {\n    $('lerr').textContent = err.message; $('lerr').hidden = false;\n    if (/expired|password again/i.test(err.message)) { otpStep = false; $('pwbox').hidden = false; $('codebox2').hidden = true; $('loginbtn').textContent = 'Log in'; }\n  }\n});\n$('logout').addEventListener('click', async () => { await call('/api/logout', { role: 'admin' }).catch(() => {}); showLogin(); });\n\ndocument.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {\n  tab = b.dataset.tab;\n  document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));\n  for (const v of ['applications', 'jurors', 'entries', 'results', 'settings']) $('v-' + v).hidden = v !== tab;\n  if (tab === 'settings') loadSettings();\n  if (tab === 'results') loadResults();\n  if (tab === 'applications') loadApps();\n}));\n\nasync function load() {\n  st = await call('/api/admin/state');\n  $('login').hidden = true; $('app').hidden = false; $('logout').hidden = false;\n  $('whoami').textContent = st.me ? st.me + ' ' : '';\n  if (!$('jinst').options.length) {\n    for (const i of st.instruments) $('jinst').add(new Option(i, i));\n    for (const sel of ['efilter', 'rfilter']) { $(sel).add(new Option('All instruments', '')); for (const i of st.instruments) $(sel).add(new Option(i, i)); }\n  }\n  $('lockstate').textContent = st.locked ? 'Judging is closed: marks are frozen.' : 'Judging is open: jurors can mark and change marks.';\n  $('lockbtn').textContent = st.locked ? 'Reopen judging' : 'Close judging';\n  $('deadline').value = st.deadline || '';\n  $('openstate').textContent = st.open ? 'Entries are open' : 'Entries are closed';\n  $('openstate').className = 'pill' + (st.open ? ' done' : '');\n  $('openbtn').textContent = st.open ? 'Close entries' : 'Open entries';\n  $('closing').value = st.closing || '';\n  renderJurors(); renderEntries();\n  if (tab === 'results') loadResults();\n  if (tab === 'applications') loadApps();\n}\n\n$('openbtn').addEventListener('click', async () => {\n  if (!confirm(st.open ? 'Close entries? The form will stop accepting new entries.' : 'Open entries? Anyone with the link can then send an entry.')) return;\n  await call('/api/admin/entries-open', { open: !st.open }); await load();\n});\n$('closingbtn').addEventListener('click', async () => {\n  try { await call('/api/admin/closing', { closing: $('closing').value }); await load(); $('closingbtn').textContent = 'Saved'; setTimeout(() => $('closingbtn').textContent = 'Save date', 1500); }\n  catch (err) { alert(err.message); }\n});\n\nasync function loadAdmins() {\n  const res = await call('/api/admin/admins');\n  const ul = $('adlist'); ul.innerHTML = '';\n  for (const a of res.admins) {\n    const li = document.createElement('li'); li.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)';\n    const t = document.createElement('span'); t.textContent = a.name + ' \u00b7 ' + a.email + (res.me && res.me.id === a.id ? ' (you)' : ''); li.append(t);\n    if (!res.me || res.me.id !== a.id) {\n      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn danger sm'; b.textContent = 'Remove';\n      b.addEventListener('click', async () => { if (!confirm('Remove ' + a.name + ' as admin? They will be logged out.')) return; try { await call('/api/admin/admins/remove', { id: a.id }); loadAdmins(); } catch (err) { alert(err.message); } });\n      li.append(b);\n    }\n    ul.append(li);\n  }\n}\n$('adf').addEventListener('submit', async e => {\n  e.preventDefault(); $('admsg').hidden = true;\n  try {\n    const res = await call('/api/admin/admins/add', { name: $('adname').value, email: $('ademail').value });\n    say($('admsg'), 'Added. Give ' + $('adname').value + ' this first password: ' + res.password + '  (shown once; they can change it under My password).', true);\n    $('adname').value = ''; $('ademail').value = ''; loadAdmins();\n  } catch (err) { say($('admsg'), err.message); }\n});\n$('pwf').addEventListener('submit', async e => {\n  e.preventDefault(); $('pwmsg').hidden = true;\n  try { await call('/api/admin/admins/password', { current: $('pwcur').value, password: $('pwnew').value }); $('pwcur').value = ''; $('pwnew').value = ''; say($('pwmsg'), 'Password changed.', true); }\n  catch (err) { say($('pwmsg'), err.message); }\n});\n\nasync function loadSettings() {\n  st = await call('/api/admin/state');\n  loadAdmins();\n  $('s_org').value = st.settings.organiser_email || '';\n  $('s_pay').value = st.settings.payment_link || '';\n  $('s_pub').checked = !!st.settings.results_public;\n  $('s_2fa').checked = !!st.settings.two_step;\n  $('subcount').textContent = st.subscribers + (st.subscribers === 1 ? ' person has' : ' people have') + ' asked to be told when entries open.';\n  const res = await call('/api/admin/emails');\n  const tb = $('mrows'); tb.innerHTML = '';\n  if (!res.emails.length) { const r = tb.insertRow(); const c = td('No emails yet.', 'empty'); c.colSpan = 4; r.append(c); return; }\n  for (const m of res.emails) {\n    const r = document.createElement('tr');\n    const stc = td(m.status === 'sent' || m.status === 'local' ? 'Sent' : 'Failed');\n    if (m.status === 'failed') { stc.style.color = 'var(--bad)'; stc.title = m.error; const d = document.createElement('div'); d.className = 'small'; d.textContent = m.error; stc.append(d); }\n    r.append(td(m.created_at.slice(0, 16)), td(m.to_addr), td(m.subject), stc); tb.append(r);\n  }\n}\n$('sf').addEventListener('submit', async e => {\n  e.preventDefault(); $('smsg').hidden = true;\n  try {\n    await call('/api/admin/settings', { organiser_email: $('s_org').value, payment_link: $('s_pay').value, results_public: $('s_pub').checked, two_step: $('s_2fa').checked });\n    await load(); say($('smsg'), 'Saved.', true);\n  } catch (err) { say($('smsg'), err.message); }\n});\n\nasync function loadApps() {\n  const res = await call('/api/admin/applications');\n  const tb = $('arows'); tb.innerHTML = '';\n  if (!res.applications.length) { const r = tb.insertRow(); const c = td('No entries yet. They appear here as soon as someone sends the entry form.', 'empty'); c.colSpan = 11; r.append(c); return; }\n  for (const a of res.applications) {\n    const r = document.createElement('tr');\n    const code = td(a.code); if (a.test) { const p = document.createElement('span'); p.className = 'pill draft'; p.style.marginLeft = '8px'; p.textContent = 'Test'; code.append(p); }\n    const who = document.createElement('td');\n    const nm = document.createElement('div'); nm.style.color = 'var(--hi)'; nm.textContent = a.name; who.append(nm);\n    const sub = document.createElement('div'); sub.className = 'small'; sub.textContent = a.instrument + ' \u00b7 born ' + a.dob + (a.parent_name ? ' \u00b7 parent: ' + a.parent_name : ''); who.append(sub);\n    const fee = document.createElement('td');\n    const wv = a.fee === 'waiver' && a.waiver_status !== 'declined';\n    const fp = document.createElement('span');\n    const ok = (wv && a.waiver_status === 'approved') || (!wv && a.paid);\n    fp.className = 'pill' + (ok ? ' done' : ' draft');\n    fp.textContent = wv ? (a.waiver_status === 'approved' ? 'Waived' : 'Waiver requested') : a.paid ? 'Paid' : (a.waiver_status === 'declined' ? 'Waiver declined, unpaid' : 'Unpaid');\n    fee.append(fp);\n    if (a.fee === 'waiver') { const n = document.createElement('div'); n.className = 'small'; n.style.marginTop = '4px'; n.textContent = (res.reasons[a.waiver_reason] || '') + (a.waiver_note ? ': ' + a.waiver_note : ''); fee.append(n); }\n    const v = document.createElement('td');\n    if (a.video_url) { const l = document.createElement('a'); l.href = a.video_url; l.target = '_blank'; l.rel = 'noopener'; l.textContent = 'Open'; v.append(l); } else v.textContent = '\u2013';\n    const age = document.createElement('td');\n    if (a.age_checked) { const p2 = document.createElement('span'); p2.className = 'pill done'; p2.textContent = 'Checked'; age.append(p2); }\n    else if (a.proof) {\n      const l = document.createElement('a'); l.href = '/admin/proof?id=' + a.id; l.target = '_blank'; l.rel = 'noopener'; l.textContent = 'View'; l.className = 'btn ghost sm';\n      const ck = document.createElement('button'); ck.type = 'button'; ck.className = 'btn sm'; ck.textContent = 'Checked'; ck.style.marginLeft = '6px';\n      ck.addEventListener('click', async () => { if (!confirm('Mark the age as checked? The file is then deleted.')) return; await call('/api/admin/applications/age', { id: a.id, checked: true }); loadApps(); });\n      age.append(l, ck);\n    } else { const p2 = document.createElement('span'); p2.className = 'pill draft'; p2.textContent = 'Not received'; age.append(p2); }\n    if (a.publish_ok) { const n = document.createElement('div'); n.className = 'small'; n.style.marginTop = '4px'; n.textContent = 'May publish name'; who.append(n); }\n    if (a.results_sent) { const n = document.createElement('div'); n.className = 'small'; n.style.marginTop = '4px'; n.textContent = 'Results emailed ' + a.results_sent.slice(0, 10); who.append(n); }\n    const page = document.createElement('a'); page.href = '/entry?t=' + a.token; page.target = '_blank'; page.rel = 'noopener'; page.textContent = 'Entrant\u2019s page'; page.className = 'small'; page.style.display = 'block'; page.style.marginTop = '4px'; who.append(page);\n    r.append(code, who, td(a.age_group), td(a.country), td(a.email), td(a.teacher || '\u2013'), fee, age, v, td((a.created_at || '').slice(0, 16)));\n    const act = document.createElement('td'); act.className = 'act';\n    if (a.fee === 'waiver' && a.waiver_status === 'requested') {\n      for (const [label, status, cls] of [['Approve waiver', 'approved', 'btn sm'], ['Decline', 'declined', 'btn ghost sm']]) {\n        const wb = document.createElement('button'); wb.type = 'button'; wb.className = cls; wb.textContent = label;\n        wb.addEventListener('click', async () => { await call('/api/admin/applications/waiver', { id: a.id, status }); loadApps(); });\n        act.append(wb);\n      }\n    }\n    if (!wv) {\n      const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'btn ghost sm'; pb.textContent = a.paid ? 'Mark unpaid' : 'Mark paid';\n      pb.addEventListener('click', async () => { await call('/api/admin/applications/paid', { id: a.id, paid: !a.paid }); loadApps(); });\n      act.append(pb);\n    }\n    const db = document.createElement('button'); db.type = 'button'; db.className = 'btn danger sm'; db.textContent = 'Remove';\n    db.addEventListener('click', async () => {\n      if (!confirm('Remove entry ' + a.code + ' (' + a.name + ') with all its marks? This cannot be undone.')) return;\n      await call('/api/admin/applications/delete', { id: a.id }); await load();\n    });\n    act.append(db); r.append(act); tb.append(r);\n  }\n}\n\n$('deadlinebtn').addEventListener('click', async () => {\n  try { await call('/api/admin/deadline', { deadline: $('deadline').value }); await load(); $('deadlinebtn').textContent = 'Saved'; setTimeout(() => $('deadlinebtn').textContent = 'Save date', 1500); }\n  catch (err) { alert(err.message); }\n});\n$('lockbtn').addEventListener('click', async () => {\n  if (!st.locked && !confirm('Close judging? Jurors will no longer be able to change their marks.')) return;\n  await call('/api/admin/lock', { locked: !st.locked }); await load();\n});\n\nfunction renderJurors() {\n  const tb = $('jrows'); tb.innerHTML = '';\n  if (!st.jurors.length) { const r = tb.insertRow(); const c = td('No jurors yet. Add the first one on the left.', 'empty'); c.colSpan = 6; r.append(c); return; }\n  for (const j of st.jurors) {\n    const r = document.createElement('tr');\n    r.append(td(j.label), td(j.name), td(j.instrument));\n    const em = document.createElement('td');\n    const eb = document.createElement('button'); eb.type = 'button'; eb.className = 'btn ghost sm'; eb.textContent = j.email || 'Add email';\n    eb.addEventListener('click', async () => {\n      const v = prompt('Email address for ' + j.name, j.email || '');\n      if (v === null) return;\n      try { await call('/api/admin/jurors/email', { id: j.id, email: v.trim() }); await load(); } catch (err) { alert(err.message); }\n    });\n    em.append(eb); r.append(em);\n    const p = document.createElement('td'); const w = document.createElement('div'); w.className = 'prog';\n    const bar = document.createElement('div'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = j.total ? (j.done / j.total * 100) + '%' : '0'; bar.append(i);\n    const t = document.createElement('span'); t.textContent = j.done + ' of ' + j.total + (j.recused ? ' (' + j.recused + ' conflict' + (j.recused > 1 ? 's' : '') + ')' : ''); w.append(bar, t); p.append(w); r.append(p);\n    const a = document.createElement('td'); a.className = 'act';\n    const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'btn sm'; sb.textContent = 'Email code';\n    sb.addEventListener('click', async () => {\n      if (!j.email) return alert('Add ' + j.name + '\u2019s email first.');\n      if (!confirm('Send ' + j.name + ' a new access code and the instructions by email? The old code stops working.')) return;\n      try { const res = await call('/api/admin/jurors/send', { id: j.id }); showCode(res.name, res.code); say($('jmsg'), res.emailed ? 'Emailed to ' + j.email + '.' : 'Not emailed: ' + res.error + ' Give the juror the code yourself.', res.emailed); }\n      catch (err) { alert(err.message); }\n    });\n    a.append(sb);\n    const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'btn ghost sm'; nb.textContent = 'New code';\n    nb.addEventListener('click', async () => {\n      if (!confirm('Make a new code for ' + j.name + '? The old code stops working.')) return;\n      const res = await call('/api/admin/jurors/reset', { id: j.id }); showCode(res.name, res.code);\n    });\n    const db = document.createElement('button'); db.type = 'button'; db.className = 'btn danger sm'; db.textContent = 'Remove';\n    db.addEventListener('click', async () => {\n      if (!confirm('Remove ' + j.name + ' and delete all their marks? This cannot be undone.')) return;\n      await call('/api/admin/jurors/delete', { id: j.id }); await load();\n    });\n    a.append(nb, db); r.append(a); tb.append(r);\n  }\n}\nfunction showCode(name, code) {\n  $('codefor').textContent = 'Access code for ' + name;\n  $('codeval').textContent = code;\n  $('codebox').hidden = false;\n  $('codebox').scrollIntoView({ block: 'nearest' });\n}\n$('jf').addEventListener('submit', async e => {\n  e.preventDefault(); $('jmsg').hidden = true;\n  try {\n    const res = await call('/api/admin/jurors', { name: $('jname').value, label: $('jlabel').value, instrument: $('jinst').value, email: $('jemail').value, send: $('jsend').checked });\n    showCode(res.name, res.code);\n    if (res.emailed === true) say($('jmsg'), 'The code and instructions were emailed to ' + $('jemail').value + '.', true);\n    else if (res.emailed === false) say($('jmsg'), 'Not emailed: ' + res.emailError + ' Give the juror the code yourself.');\n    $('jname').value = ''; $('jemail').value = '';\n    const m = $('jlabel').value.match(/^(.*?)([A-Y])$/);\n    if (m) $('jlabel').value = m[1] + String.fromCharCode(m[2].charCodeAt(0) + 1);\n    await load();\n  } catch (err) { say($('jmsg'), err.message); }\n});\n\nfunction renderEntries() {\n  const f = $('efilter').value;\n  const list = st.entries.filter(e => !f || e.instrument === f);\n  $('ecount').textContent = list.length + (list.length === 1 ? ' entry' : ' entries');\n  const tb = $('erows'); tb.innerHTML = '';\n  if (!list.length) { const r = tb.insertRow(); const c = td('No entries yet.', 'empty'); c.colSpan = 6; r.append(c); return; }\n  for (const e of list) {\n    const r = document.createElement('tr');\n    r.append(td(e.code), td(e.instrument), td(e.age_group));\n    const v = document.createElement('td');\n    if (e.video_url) { const a = document.createElement('a'); a.href = e.video_url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open'; v.append(a); } else v.textContent = '\u2013';\n    r.append(v, td(e.done + ' of ' + (e.jurors - e.recused) + (e.recused ? ' \u00b7 ' + e.recused + ' conflict' : '')));\n    const a = document.createElement('td'); a.className = 'act';\n    const db = document.createElement('button'); db.type = 'button'; db.className = 'btn danger sm'; db.textContent = 'Remove';\n    db.addEventListener('click', async () => {\n      if (!confirm('Remove entry ' + e.code + ' and all its marks? This cannot be undone.')) return;\n      await call('/api/admin/entries/delete', { id: e.id }); await load();\n    });\n    a.append(db); r.append(a); tb.append(r);\n  }\n}\n$('efilter').addEventListener('change', renderEntries);\n\n$('ef').addEventListener('submit', async e => {\n  e.preventDefault(); $('emsg').hidden = true;\n  const lines = $('paste').value.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);\n  const rows = [];\n  for (const l of lines) {\n    const p = (l.includes('\\t') ? l.split('\\t') : l.split(/\\s*;\\s*/)).map(x => x.trim());\n    if (/^entry id$/i.test(p[0])) continue;\n    rows.push({ code: p[0], instrument: p[1], group: p[2], programme: p[3] || '', video: p[4] || '' });\n  }\n  if (!rows.length) return say($('emsg'), 'Paste at least one row first.');\n  try {\n    const res = await call('/api/admin/entries', { rows });\n    let text = res.saved + (res.saved === 1 ? ' entry saved.' : ' entries saved.');\n    if (res.errors.length) text += ' Not saved: ' + res.errors.map(x => 'line ' + x.line + ' (' + x.error + ')').join('; ');\n    say($('emsg'), text, !res.errors.length);\n    if (!res.errors.length) $('paste').value = '';\n    await load();\n  } catch (err) { say($('emsg'), err.message); }\n});\n\nasync function loadResults() {\n  const res = await call('/api/admin/results');\n  const f = $('rfilter').value;\n  const tb = $('rrows'); tb.innerHTML = '';\n  const list = res.results.filter(r => !f || r.instrument === f);\n  if (!list.length) { const r = tb.insertRow(); const c = td('No entries yet.', 'empty'); c.colSpan = 11; r.append(c); return; }\n  const fmt = n => n === null ? '\u2013' : n.toFixed(2);\n  for (const x of list) {\n    const r = document.createElement('tr');\n    r.append(td(x.code), td(x.instrument), td(x.group), td(x.submitted + ' of ' + x.jurors + (x.recused ? ' \u00b7 ' + x.recused + ' conflict' : ''), 'num'), td(fmt(x.average), 'num'));\n    const a = td(x.award || 'Awaiting marks', 'award' + (x.award === 'Laureate, First Prize' ? ' first' : ''));\n    r.append(a, td(fmt(x.sound), 'num'), td(fmt(x.technique), 'num'), td(fmt(x.musicianship), 'num'), td(fmt(x.artistry), 'num'));\n    const d = document.createElement('td'); d.className = 'act';\n    if (x.submitted) {\n      for (const [label, path] of [['Diploma', '/admin/diploma'], ['Jury report', '/admin/report']]) {\n        const l = document.createElement('a'); l.className = 'btn ghost sm'; l.textContent = label; l.target = '_blank'; l.rel = 'noopener';\n        l.href = path + '?code=' + encodeURIComponent(x.code); d.append(l);\n      }\n    } else d.textContent = '\u2013';\n    r.append(d);\n    tb.append(r);\n  }\n}\n$('sendres').addEventListener('click', async () => {\n  if (!confirm('Email the results to every entrant whose entry has marks from all its jurors? Each email has a private link to the diploma and jury report. Entrants who already got their results are skipped.')) return;\n  $('sendres').disabled = true;\n  try {\n    const res = await call('/api/admin/results/send', {});\n    say($('resmsg'), res.sent + ' sent, ' + res.skipped + ' skipped (not fully marked, or already sent)' + (res.failed ? ', ' + res.failed + ' failed: ' + res.error : '.'), !res.failed);\n  } catch (err) { say($('resmsg'), err.message); }\n  finally { $('sendres').disabled = false; }\n});\n$('rfilter').addEventListener('change', () => { $('alldip').href = '/admin/diplomas' + ($('rfilter').value ? '?instrument=' + encodeURIComponent($('rfilter').value) : ''); loadResults(); });\n\nload().catch(() => showLogin());\n}\n</script>\n</body>\n</html>\n";
const APPLY_HTML = "<!doctype html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<title>Enter \u00b7 British Woodwind Music Competition</title>\n<meta name=\"description\" content=\"Entry form for the British Woodwind Music Competition: flute, clarinet and saxophone, judged online by video.\">\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0e0e'/%3E%3Ctext x='32' y='48' font-family='Impact,sans-serif' font-size='42' text-anchor='middle' fill='%23f5a300'%3EB%3C/text%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:dark;--bg:#0e0e0e;--bg2:#161616;--bg3:#1e1e1e;--fg:#d6d6d6;--dim:#8d8d8d;--line:#2b2b2b;--hi:#f2f2f2;--acc:#f5a300;--ok:#6fcf8e;--bad:#ff8a7a}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;-webkit-font-smoothing:antialiased}\na{color:var(--acc)}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.pad{padding-left:max(clamp(16px,3vw,40px),env(safe-area-inset-left,0px));padding-right:max(clamp(16px,3vw,40px),env(safe-area-inset-right,0px))}\n.cond{font-family:Anton,Impact,\"Arial Narrow\",sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:.005em}\n.acc{color:var(--acc)}\n.small{font-size:13px;color:var(--dim)}\n.strip{border-top:3px solid var(--acc);background:var(--bg2);border-bottom:1px solid var(--line);font-size:13px;color:var(--dim);text-align:center;padding-block:9px}\n.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}\n.word{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:18px;line-height:.95;color:var(--fg);text-decoration:none}\n.word span{color:var(--acc)}\n.who{display:flex;align-items:center;gap:14px;font-size:14px;color:var(--dim)}\n.who b{color:var(--hi);font-weight:500}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--acc);background:var(--acc);color:#0e0e0e;font-weight:500;font-size:14px;cursor:pointer;text-decoration:none}\n.btn:hover{background:var(--hi);border-color:var(--hi)}\n.btn:disabled{opacity:.45;cursor:not-allowed}\n.btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}\n.btn.ghost:hover{border-color:var(--acc);color:var(--acc)}\n.btn.sm{min-height:34px;padding:0 14px;font-size:13px}\n.btn.danger{background:transparent;color:var(--bad);border-color:#5a2a25}\nlabel{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}\ninput[type=text],input[type=password],select,textarea{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi)}\ntextarea{min-height:140px;resize:vertical;line-height:1.5}\ninput:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n.msg{font-size:14px;margin:10px 0 0}\n.msg.err{color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.login{max-width:440px;margin:clamp(40px,10vh,110px) auto;padding:32px;border:1px solid var(--line);background:var(--bg2)}\n.login h1{margin:0 0 26px;font-size:64px;color:var(--fg)}\n.login form{display:grid;gap:14px}\n.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--dim);white-space:nowrap}\n.pill.done{border-color:#2f5a3d;color:var(--ok)}\n.pill.draft{border-color:#5a4a1f;color:var(--acc)}\n.label{font-size:13px;color:var(--dim);margin:0 0 6px}\n.label b{color:var(--acc);font-weight:500;margin-right:10px}\n[hidden]{display:none!important}\n\ninput[type=file]{color:var(--fg);font-size:14px;max-width:100%}\ninput[type=date],input[type=email],input[type=url]{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi);color-scheme:dark}\n.wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:clamp(28px,5vw,72px);align-items:start;padding-top:clamp(28px,5vw,56px);padding-bottom:80px;max-width:1280px;margin:0 auto}\n.intro h1{margin:0 0 18px;font-size:clamp(56px,8vw,104px);color:var(--fg)}\n.intro p{margin:0 0 14px;color:var(--fg);max-width:46ch}\n.facts{margin:26px 0 0;padding:0;list-style:none;border-top:1px solid var(--line)}\n.facts li{display:grid;grid-template-columns:110px minmax(0,1fr);gap:12px;padding:12px 0;border-bottom:1px solid var(--line);font-size:14px}\n.facts b{font-weight:500;color:var(--dim)}\n.groups{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:6px}\n.groups div{border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:12px;color:var(--dim)}\n.groups strong{display:block;font-family:Anton,Impact,sans-serif;font-weight:400;font-size:24px;color:var(--acc);line-height:1}\n.card{border:1px solid var(--line);background:var(--bg2);border-radius:14px;padding:clamp(20px,3vw,34px)}\n.card h2{margin:0 0 6px;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:26px;color:var(--hi)}\n.step{margin:0 0 26px;padding-bottom:26px;border-bottom:1px solid var(--line)}\n.step:last-of-type{border-bottom:0;padding-bottom:0}\n.step .sub{margin:0 0 16px;font-size:14px;color:var(--dim)}\n.fields{display:grid;gap:14px}\n.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}\n.choice{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}\n.choice label,.fee>label{position:relative;display:flex;align-items:center;gap:10px;margin:0;min-height:54px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--hi);font-size:15px;cursor:pointer}\n.choice input,.fee>label input{accent-color:var(--acc);width:18px;height:18px;margin:0}\n.choice label:has(input:checked),.fee>label:has(input:checked){border-color:var(--acc);background:#1d1708}\n.fee{display:grid;gap:10px}\n.fee small{display:block;color:var(--dim);font-size:13px}\n.hintline{margin:6px 0 0;font-size:13px;color:var(--dim)}\n.hintline.on{color:var(--acc)}\n.check{display:flex;gap:12px;align-items:flex-start;margin:0;font-size:14px;color:var(--fg);cursor:pointer}\n.check input{accent-color:var(--acc);width:20px;height:20px;margin:1px 0 0;flex:none}\n.privacy{font-size:13px;color:var(--dim);margin:14px 0 0}\n.send{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:24px}\n.banner{margin:0 0 18px;padding:12px 16px;border:1px solid #5a4a1f;background:#1d1708;color:var(--acc);font-size:14px;border-radius:10px}\n.done h2{font-size:clamp(40px,6vw,64px);margin:0 0 10px;line-height:.95}\n.num{display:block;font-family:Anton,Impact,sans-serif;font-weight:400;font-size:clamp(48px,8vw,84px);letter-spacing:.03em;color:var(--acc);line-height:1;margin:14px 0 8px}\n.done ol{margin:18px 0 0;padding-left:20px;color:var(--fg)}\n.done li{margin:0 0 8px}\n.reasons{border:1px solid var(--line);border-radius:10px;padding:12px 16px 14px;margin:0;display:grid;gap:10px}\n.reasons legend{font-size:13px;color:var(--dim);padding:0 6px}\n.trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}\n@media(max-width:900px){.wrap{grid-template-columns:minmax(0,1fr)}.intro p{max-width:none}}\n@media(max-width:560px){.choice{grid-template-columns:minmax(0,1fr)}.two{grid-template-columns:minmax(0,1fr)}.groups{grid-template-columns:repeat(2,minmax(0,1fr))}}\n</style>\n</head>\n<body>\n<div class=\"strip pad\">British Woodwind Music Competition \u00b7 first edition \u00b7 judged online by video</div>\n<header class=\"top pad\">\n<a class=\"word\" href=\"/\">British Woodwind<br><span>Music Competition</span></a>\n<div class=\"who\"><a class=\"btn ghost sm\" href=\"/\">Back to the site</a></div>\n</header>\n\n<main class=\"wrap pad\">\n<aside class=\"intro\">\n<h1 class=\"cond\">Enter the<br><span class=\"acc\">competition</span></h1>\n<p>Fill in this form once for each instrument you enter. You get your entry number straight away. The jury sees only that number, never your name.</p>\n<ul class=\"facts\">\n<li><b>Instruments</b><span>Saxophone, flute or clarinet</span></li>\n<li><b>Fee</b><span>\u00a340 per entry. Waived for entrants in financial hardship, from lower-income countries, and for orphans and children in care.</span></li>\n<li><b>Video</b><span>One continuous take per piece, on YouTube as Unlisted, or on Vimeo</span></li>\n<li><b>Age group</b><span>Set by age on the closing date, <span id=\"closingtext\">30 September 2027</span>\n<div class=\"groups\"><div><strong>A</strong>12 and under</div><div><strong>B</strong>13 to 15</div><div><strong>C</strong>16 to 19</div><div><strong>D</strong>20 and over</div></div></span></li>\n<li><b>Questions</b><span>info@britishwoodwind.com</span></li>\n</ul>\n</aside>\n\n<section>\n<p class=\"banner\" id=\"testbanner\" hidden>Entries are closed to the public. You are logged in as the organiser, so anything you send here is saved as a test entry.</p>\n\n<div class=\"card\" id=\"closed\" hidden>\n<h2>Entries are not open yet</h2>\n<p style=\"margin:0 0 16px;color:var(--fg)\">Entries for the first edition open in September 2027. Leave your email on the main page and we will tell you the day they open.</p>\n<a class=\"btn\" href=\"/#notify\">Get notified</a>\n</div>\n\n<form class=\"card\" id=\"af\" novalidate hidden>\n<div class=\"step\">\n<h2>1. Instrument</h2>\n<p class=\"sub\">One entry per instrument. To enter two instruments, send this form twice.</p>\n<div class=\"choice\" role=\"radiogroup\" aria-label=\"Instrument\">\n<label><input type=\"radio\" name=\"instrument\" value=\"Saxophone\" checked>Saxophone</label>\n<label><input type=\"radio\" name=\"instrument\" value=\"Flute\">Flute</label>\n<label><input type=\"radio\" name=\"instrument\" value=\"Clarinet\">Clarinet</label>\n</div>\n</div>\n\n<div class=\"step\">\n<h2>2. Entrant</h2>\n<p class=\"sub\">Only the organiser sees these details.</p>\n<div class=\"fields\">\n<div><label for=\"name\">Entrant\u2019s full name</label><input id=\"name\" type=\"text\" autocomplete=\"name\" maxlength=\"100\" required></div>\n<div class=\"two\">\n<div><label for=\"dob\">Date of birth</label><input id=\"dob\" type=\"date\" min=\"1925-01-01\" required><p class=\"hintline\" id=\"grouphint\">Your age group appears here.</p></div>\n<div><label for=\"country\">Country</label><input id=\"country\" type=\"text\" autocomplete=\"country-name\" maxlength=\"60\" required></div>\n</div>\n<div><label for=\"email\">Email for all messages about this entry</label><input id=\"email\" type=\"email\" autocomplete=\"email\" maxlength=\"120\" required><p class=\"hintline\">For an entrant under 18, use the parent\u2019s or guardian\u2019s email.</p></div>\n<div id=\"parentbox\" hidden>\n<div class=\"fields\">\n<div><label for=\"parent\">Parent or guardian\u2019s full name</label><input id=\"parent\" type=\"text\" maxlength=\"100\"></div>\n<label class=\"check\"><input type=\"checkbox\" id=\"consent\">I am the entrant\u2019s parent or guardian. I agree to this entry and to the video being seen by the jury and the organiser only.</label>\n</div>\n</div>\n<div><label for=\"proof\">Proof of age: a photo or PDF of a passport, birth certificate or school letter</label><input id=\"proof\" type=\"file\" accept=\"image/jpeg,image/png,image/webp,application/pdf\"><p class=\"hintline\">Only the organiser sees it, and it is deleted once the age group is checked. You can also upload it later from your entry page.</p></div>\n<div><label for=\"teacher\">Teacher\u2019s name</label><input id=\"teacher\" type=\"text\" maxlength=\"100\" placeholder=\"Optional\"><p class=\"hintline\">So that no juror marks their own pupil. Leave empty if you have no regular teacher.</p></div>\n</div>\n</div>\n\n<div class=\"step\">\n<h2>3. Programme and video</h2>\n<p class=\"sub\">Do not show or say your name, school or teacher in the video or its title.</p>\n<div class=\"fields\">\n<div><label for=\"programme\">Programme, one piece per line</label><textarea id=\"programme\" maxlength=\"600\" placeholder=\"Alexander Glazunov, Concerto in E-flat, Op. 109 (opening section)&#10;Paul Bonneau, Caprice en forme de valse\" required></textarea></div>\n<div><label for=\"video\">Video link</label><input id=\"video\" type=\"url\" inputmode=\"url\" maxlength=\"400\" placeholder=\"https://youtu.be/...\" required></div>\n</div>\n</div>\n\n<div class=\"step\">\n<h2>4. Entry fee</h2>\n<p class=\"sub\">We waive the fee so that money never stops a good player from entering. No documents are needed, and the reason is seen only by the organiser.</p>\n<div class=\"fee\">\n<label><input type=\"radio\" name=\"fee\" value=\"pay\" checked><span>Pay the \u00a340 fee<small>We email you a payment link.</small></span></label>\n<label><input type=\"radio\" name=\"fee\" value=\"waiver\"><span>Ask for the fee to be waived<small>We reply by email. Your entry is judged on exactly the same terms.</small></span></label>\n<div id=\"waiverbox\" hidden>\n<fieldset class=\"reasons\"><legend>Reason</legend>\n<label class=\"check\"><input type=\"radio\" name=\"reason\" value=\"income\">Low family income or financial hardship</label>\n<label class=\"check\"><input type=\"radio\" name=\"reason\" value=\"country\">Living in a lower-income country</label>\n<label class=\"check\"><input type=\"radio\" name=\"reason\" value=\"care\">Orphan, child in care or care leaver</label>\n<label class=\"check\"><input type=\"radio\" name=\"reason\" value=\"other\">Another similar reason</label>\n</fieldset>\n<label for=\"note\" style=\"margin-top:12px\">In one line (needed for another reason, optional otherwise)</label><input id=\"note\" type=\"text\" maxlength=\"200\">\n</div>\n</div>\n</div>\n\n<div class=\"step\">\n<label class=\"check\" style=\"margin-bottom:12px\"><input type=\"checkbox\" id=\"publish\">If this entry wins a prize, the entrant\u2019s name, country and award may be shown on the laureates page of this website (optional).</label>\n<label class=\"check\"><input type=\"checkbox\" id=\"agree\">I agree to the <a href=\"/rules\" target=\"_blank\" rel=\"noopener\">competition rules</a> and the <a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">privacy notice</a>, and I confirm that each piece is one continuous take recorded in the last 12 months.</label>\n<p class=\"privacy\">Your details are used only to run the competition: to check the age group and conflicts of interest, and to send results. The jury never sees names. A reason for a fee waiver is seen only by the organiser and deleted with the entry. We keep entry details for 12 months after the results, and you can ask us to see, correct or delete them at info@britishwoodwind.com. The organiser is the Classical Saxophone Association, London.</p>\n<div class=\"trap\" aria-hidden=\"true\"><label for=\"website\">Website</label><input id=\"website\" type=\"text\" tabindex=\"-1\" autocomplete=\"off\"></div>\n<div class=\"send\"><button class=\"btn\" type=\"submit\" id=\"sendbtn\">Send entry</button><p class=\"msg err\" id=\"err\" role=\"alert\" hidden></p></div>\n</div>\n</form>\n\n<div class=\"card done\" id=\"done\" hidden>\n<p class=\"label\"><b>Entry received</b><span id=\"donewhen\"></span></p>\n<h2 class=\"cond\">Thank you</h2>\n<p style=\"margin:0;color:var(--fg)\">Your entry number:</p>\n<span class=\"num\" id=\"donenum\"></span>\n<p style=\"margin:0;color:var(--fg)\" id=\"donegroup\"></p>\n<ol>\n<li>Keep this number. The jury sees only this number, never your name.</li>\n<li id=\"donefee\"></li>\n<li id=\"doneage\">Upload proof of age (a passport, birth certificate or school letter) on your entry page.</li>\n<li id=\"donemail\">We have emailed you this number and a link to your private entry page.</li>\n<li>Keep the video link working until the results are published.</li>\n</ol>\n<div class=\"send\"><a class=\"btn\" id=\"paynow\" href=\"#\" hidden>Pay \u00a340 by card</a><a class=\"btn\" id=\"portal\" href=\"#\">Open my entry page</a><button class=\"btn ghost\" type=\"button\" id=\"again\">Enter another instrument</button><a class=\"btn ghost\" href=\"/\">Back to the site</a></div>\n</div>\n</section>\n</main>\n\n<script>\n{\nconst $ = id => document.getElementById(id);\nlet info = { open: false, organiser: false, closing: '2027-09-30' };\n\nconst longDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };\nfunction ageOn(dob, on) {\n  const [y, m, d] = dob.split('-').map(Number), [Y, M, D] = on.split('-').map(Number);\n  if (!y || !m || !d) return null;\n  return Y - y - ((M < m || (M === m && D < d)) ? 1 : 0);\n}\nconst groupOf = a => a <= 12 ? ['A', '12 and under'] : a <= 15 ? ['B', '13 to 15'] : a <= 19 ? ['C', '16 to 19'] : ['D', '20 and over'];\n\nfunction updateAge() {\n  const v = $('dob').value, h = $('grouphint');\n  const a = v ? ageOn(v, info.closing) : null;\n  if (a === null || a < 4 || a > 100) { h.textContent = v ? 'Please check the date of birth.' : 'Your age group appears here.'; h.className = 'hintline'; $('parentbox').hidden = true; return; }\n  const [g, n] = groupOf(a);\n  h.textContent = 'Group ' + g + ' (' + n + '): age ' + a + ' on the closing date.'; h.className = 'hintline on';\n  $('parentbox').hidden = a >= 18;\n}\n$('dob').addEventListener('input', updateAge);\ndocument.querySelectorAll('input[name=fee]').forEach(r => r.addEventListener('change', () => { $('waiverbox').hidden = document.querySelector('input[name=fee]:checked').value !== 'waiver'; }));\n\nasync function start() {\n  try { info = await fetch('/api/apply/info').then(r => r.json()); } catch (e) {}\n  $('closingtext').textContent = longDate(info.closing || '2027-09-30');\n  if (info.open || info.organiser) { $('af').hidden = false; $('testbanner').hidden = !!info.open; }\n  else $('closed').hidden = false;\n  updateAge();\n}\n\n$('af').addEventListener('submit', async e => {\n  e.preventDefault();\n  $('err').hidden = true;\n  const btn = $('sendbtn'); btn.disabled = true; btn.textContent = 'Sending\u2026';\n  const body = {\n    instrument: document.querySelector('input[name=instrument]:checked').value,\n    name: $('name').value, dob: $('dob').value, country: $('country').value, email: $('email').value,\n    parent: $('parent').value, consent: $('consent').checked, teacher: $('teacher').value,\n    programme: $('programme').value, video: $('video').value,\n    fee: document.querySelector('input[name=fee]:checked').value, waiver_note: $('note').value,\n    waiver_reason: (document.querySelector('input[name=reason]:checked') || {}).value || '',\n    agree: $('agree').checked, website: $('website').value\n  };\n  body.publish = $('publish').checked;\n  try {\n    const fd = new FormData();\n    fd.append('data', JSON.stringify(body));\n    const pf = $('proof').files[0];\n    if (pf) {\n      const small = await shrink(pf);\n      if (small.size > 1800000) throw new Error('The proof of age file is too large. Use a photo, or a PDF under 1.8 MB.');\n      fd.append('proof', small);\n    }\n    const r = await fetch('/api/apply', { method: 'POST', body: fd });\n    const j = await r.json().catch(() => ({}));\n    if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');\n    $('donenum').textContent = j.code;\n    $('donegroup').textContent = body.instrument + ', group ' + j.group + ' (' + j.groupName + ')' + (j.test ? '. Saved as a test entry.' : '.');\n    $('donefee').textContent = j.fee === 'waiver' ? 'We have your request to waive the fee and will reply by email. Nothing to pay for now.' : j.payLink ? 'Pay the \u00a340 entry fee by card with the button below.' : 'We will email you a link to pay the \u00a340 entry fee.';\n    $('paynow').hidden = !j.payLink; if (j.payLink) $('paynow').href = j.payLink;\n    $('portal').href = j.portal;\n    $('doneage').textContent = j.proof ? 'We have your proof of age. Thank you.' : 'Upload proof of age (a passport, birth certificate or school letter) on your entry page.';\n    $('donemail').textContent = j.emailed ? 'We have emailed you this number and a link to your private entry page.' : 'Keep your entry page link: open it with the button below and bookmark it.';\n    $('donewhen').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });\n    $('af').hidden = true; $('testbanner').hidden = true; $('done').hidden = false;\n    window.scrollTo({ top: 0, behavior: 'smooth' });\n  } catch (err) {\n    $('err').textContent = err.message; $('err').hidden = false;\n  } finally { btn.disabled = false; btn.textContent = 'Send entry'; }\n});\n\nasync function shrink(file) {\n  if (!/^image\\/(jpeg|png|webp)$/.test(file.type)) return file;\n  const img = await createImageBitmap(file).catch(() => null);\n  if (!img) return file;\n  const k = Math.min(1, 1800 / Math.max(img.width, img.height));\n  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);\n  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);\n  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));\n  return blob ? new File([blob], 'proof.jpg', { type: 'image/jpeg' }) : file;\n}\n\n$('again').addEventListener('click', () => {\n  for (const id of ['programme', 'video', 'note', 'proof']) $(id).value = '';\n  $('done').hidden = true; $('af').hidden = false; $('testbanner').hidden = !!info.open || !info.organiser;\n  window.scrollTo({ top: 0 });\n});\n\nstart();\n}\n</script>\n</body>\n</html>\n";
const ENTRY_HTML = "<!doctype html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex\">\n<title>My entry \u00b7 British Woodwind Music Competition</title>\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0e0e'/%3E%3Ctext x='32' y='48' font-family='Impact,sans-serif' font-size='42' text-anchor='middle' fill='%23f5a300'%3EB%3C/text%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:dark;--bg:#0e0e0e;--bg2:#161616;--bg3:#1e1e1e;--fg:#d6d6d6;--dim:#8d8d8d;--line:#2b2b2b;--hi:#f2f2f2;--acc:#f5a300;--ok:#6fcf8e;--bad:#ff8a7a}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;-webkit-font-smoothing:antialiased}\na{color:var(--acc)}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.pad{padding-left:max(clamp(16px,3vw,40px),env(safe-area-inset-left,0px));padding-right:max(clamp(16px,3vw,40px),env(safe-area-inset-right,0px))}\n.cond{font-family:Anton,Impact,\"Arial Narrow\",sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:.005em}\n.acc{color:var(--acc)}\n.small{font-size:13px;color:var(--dim)}\n.strip{border-top:3px solid var(--acc);background:var(--bg2);border-bottom:1px solid var(--line);font-size:13px;color:var(--dim);text-align:center;padding-block:9px}\n.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}\n.word{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:18px;line-height:.95;color:var(--fg);text-decoration:none}\n.word span{color:var(--acc)}\n.who{display:flex;align-items:center;gap:14px;font-size:14px;color:var(--dim)}\n.who b{color:var(--hi);font-weight:500}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--acc);background:var(--acc);color:#0e0e0e;font-weight:500;font-size:14px;cursor:pointer;text-decoration:none}\n.btn:hover{background:var(--hi);border-color:var(--hi)}\n.btn:disabled{opacity:.45;cursor:not-allowed}\n.btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}\n.btn.ghost:hover{border-color:var(--acc);color:var(--acc)}\n.btn.sm{min-height:34px;padding:0 14px;font-size:13px}\n.btn.danger{background:transparent;color:var(--bad);border-color:#5a2a25}\nlabel{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}\ninput[type=text],input[type=password],select,textarea{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi)}\ntextarea{min-height:140px;resize:vertical;line-height:1.5}\ninput:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n.msg{font-size:14px;margin:10px 0 0}\n.msg.err{color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.login{max-width:440px;margin:clamp(40px,10vh,110px) auto;padding:32px;border:1px solid var(--line);background:var(--bg2)}\n.login h1{margin:0 0 26px;font-size:64px;color:var(--fg)}\n.login form{display:grid;gap:14px}\n.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--dim);white-space:nowrap}\n.pill.done{border-color:#2f5a3d;color:var(--ok)}\n.pill.draft{border-color:#5a4a1f;color:var(--acc)}\n.label{font-size:13px;color:var(--dim);margin:0 0 6px}\n.label b{color:var(--acc);font-weight:500;margin-right:10px}\n[hidden]{display:none!important}\n\n.wrap{max-width:980px;margin:0 auto;padding-top:clamp(28px,5vw,56px);padding-bottom:80px}\n.head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;margin-bottom:28px}\n.head h1{margin:0;font-size:clamp(56px,9vw,104px);color:var(--acc)}\n.head p{margin:0;color:var(--fg)}\n.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}\n.card{border:1px solid var(--line);background:var(--bg2);border-radius:14px;padding:22px}\n.card h2{margin:0 0 10px;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:24px;color:var(--hi)}\n.card p{margin:0 0 10px;color:var(--fg);font-size:15px}\n.wide{grid-column:1/-1}\n.status{display:flex;align-items:center;gap:10px;margin:0 0 12px}\n.dot{width:12px;height:12px;border-radius:50%;background:var(--line);flex:none}\n.dot.ok{background:var(--ok)}.dot.wait{background:var(--acc)}\n.prgm{white-space:pre-line}\n.card .award{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:clamp(34px,6vw,56px);line-height:1;color:var(--acc);margin:6px 0 12px}\n.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}\ninput[type=file]{color:var(--fg);font-size:14px;max-width:100%}\n.err{color:var(--bad)}\n@media(max-width:700px){.grid{grid-template-columns:minmax(0,1fr)}}\n</style>\n</head>\n<body>\n<div class=\"strip pad\">Your private entry page. Do not share this link.</div>\n<header class=\"top pad\">\n<a class=\"word\" href=\"/\">British Woodwind<br><span>Music Competition</span></a>\n<div class=\"who\"><a class=\"btn ghost sm\" href=\"/\">Back to the site</a></div>\n</header>\n<main class=\"wrap pad\">\n<p class=\"msg err\" id=\"bad\" hidden></p>\n<div id=\"app\" hidden>\n<div class=\"head\">\n<div><p class=\"label\"><b>Entry</b><span id=\"when\"></span></p><h1 class=\"cond\" id=\"code\"></h1></div>\n<p id=\"who\"></p>\n</div>\n<div class=\"grid\">\n<section class=\"card wide\" id=\"results\" hidden>\n<h2>Results</h2>\n<p class=\"award\" id=\"award\"></p>\n<p>The diploma and the written jury report, with every juror\u2019s marks and comments, are ready. Open them and choose \u201cPrint or save as PDF\u201d.</p>\n<div class=\"row\"><a class=\"btn\" id=\"diploma\" href=\"#\">Diploma</a><a class=\"btn ghost\" id=\"report\" href=\"#\">Jury report</a></div>\n</section>\n<section class=\"card\">\n<h2>Entry fee</h2>\n<div class=\"status\"><span class=\"dot\" id=\"feedot\"></span><b id=\"feetext\"></b></div>\n<p id=\"feenote\"></p>\n<a class=\"btn\" id=\"paybtn\" href=\"#\" hidden>Pay \u00a340 by card</a>\n</section>\n<section class=\"card\">\n<h2>Proof of age</h2>\n<div class=\"status\"><span class=\"dot\" id=\"agedot\"></span><b id=\"agetext\"></b></div>\n<form id=\"pf\" hidden>\n<p>Upload a photo or PDF of a passport, birth certificate or school letter showing the date of birth. Only the organiser sees it, and it is deleted once checked.</p>\n<input type=\"file\" id=\"file\" accept=\"image/jpeg,image/png,image/webp,application/pdf\">\n<div class=\"row\" style=\"margin-top:12px\"><button class=\"btn\" type=\"submit\" id=\"upbtn\">Upload</button><span class=\"msg\" id=\"upmsg\" hidden></span></div>\n</form>\n</section>\n<section class=\"card wide\">\n<h2>Programme and video</h2>\n<p class=\"prgm\" id=\"prog\"></p>\n<p><a id=\"video\" href=\"#\" target=\"_blank\" rel=\"noopener\"></a></p>\n<p class=\"small\">Keep the video link working until the results are published. To change the programme or video, reply to your confirmation email before the closing date.</p>\n</section>\n</div>\n</div>\n</main>\n<script>\n{\nconst $ = id => document.getElementById(id);\nconst t = new URLSearchParams(location.search).get('t') || '';\nconst day = s => { const d = new Date(String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };\n\nasync function load() {\n  const r = await fetch('/api/entry?t=' + encodeURIComponent(t));\n  const d = await r.json().catch(() => ({}));\n  if (!r.ok) { $('bad').textContent = d.error || 'This link is not valid.'; $('bad').hidden = false; return; }\n  $('app').hidden = false;\n  $('code').textContent = d.code;\n  $('when').textContent = 'received ' + day(d.created);\n  $('who').textContent = d.name + ' \u00b7 ' + d.instrument + ', group ' + d.group + ' (' + d.groupName + ')';\n  const fees = { paid: ['ok', 'Paid', 'Thank you, the fee is paid.'], waived: ['ok', 'Waived', 'The fee is waived. There is nothing to pay.'], 'waiver-requested': ['wait', 'Waiver requested', 'We will reply by email. There is nothing to pay for now.'], unpaid: ['wait', 'Not paid yet', d.payLink ? 'Pay by card to complete your entry.' : 'We will email you a link to pay by card.'] };\n  const f = fees[d.fee] || fees.unpaid;\n  $('feedot').className = 'dot ' + f[0]; $('feetext').textContent = f[1]; $('feenote').textContent = f[2];\n  if (d.payLink) { $('paybtn').href = d.payLink; $('paybtn').hidden = false; }\n  if (d.ageChecked) { $('agedot').className = 'dot ok'; $('agetext').textContent = 'Checked'; $('pf').hidden = true; }\n  else if (d.proofReceived) { $('agedot').className = 'dot wait'; $('agetext').textContent = 'Received, waiting to be checked'; $('pf').hidden = true; }\n  else { $('agedot').className = 'dot wait'; $('agetext').textContent = 'Needed'; $('pf').hidden = false; }\n  $('prog').textContent = d.programme || '\u2013';\n  $('video').href = d.video; $('video').textContent = d.video;\n  if (d.released && d.result) {\n    $('results').hidden = false; $('award').textContent = d.result.award;\n    $('diploma').href = '/entry/diploma?t=' + encodeURIComponent(t);\n    $('diploma').textContent = d.result.award === 'Certificate of Participation' ? 'Certificate' : 'Diploma';\n    $('report').href = '/entry/report?t=' + encodeURIComponent(t);\n  }\n}\n\nasync function shrink(file) {\n  if (!/^image\\/(jpeg|png|webp)$/.test(file.type)) return file;\n  const img = await createImageBitmap(file).catch(() => null);\n  if (!img) return file;\n  const k = Math.min(1, 1800 / Math.max(img.width, img.height));\n  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);\n  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);\n  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));\n  return blob ? new File([blob], 'proof.jpg', { type: 'image/jpeg' }) : file;\n}\n\n$('pf').addEventListener('submit', async e => {\n  e.preventDefault();\n  const m = $('upmsg'); m.hidden = true; m.className = 'msg';\n  const f = $('file').files[0];\n  if (!f) { m.textContent = 'Choose a file first.'; m.className = 'msg err'; m.hidden = false; return; }\n  $('upbtn').disabled = true; $('upbtn').textContent = 'Uploading\u2026';\n  try {\n    const fd = new FormData(); fd.append('data', JSON.stringify({ t })); fd.append('proof', await shrink(f));\n    const r = await fetch('/api/entry/proof', { method: 'POST', body: fd });\n    const d = await r.json().catch(() => ({}));\n    if (!r.ok) throw new Error(d.error || 'The upload did not work. Please try again.');\n    await load();\n  } catch (err) { m.textContent = err.message; m.className = 'msg err'; m.hidden = false; }\n  finally { $('upbtn').disabled = false; $('upbtn').textContent = 'Upload'; }\n});\n\nload();\n}\n</script>\n</body>\n</html>\n";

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
      if (url.pathname === '/entry' || url.pathname === '/entry/') return page(ENTRY_HTML);
      if (url.pathname === '/admin/diploma' || url.pathname === '/admin/diplomas' || url.pathname === '/admin/report' || url.pathname === '/admin/proof') return await documents(request, await withSecrets(rawEnv), url);
      if (url.pathname === '/entry/diploma' || url.pathname === '/entry/report') return await entrantDocuments(await withSecrets(rawEnv), url);
      if (rawEnv.ASSETS) return rawEnv.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    } catch (err) {
      console.error(err && err.stack || err);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  }
};


// ---------- settings, email and entrant helpers ----------
const SITE_FROM = { email: 'noreply@britishwoodwind.com', name: 'British Woodwind Music Competition' };
const REPLY_TO = 'info@britishwoodwind.com';
function randomHex(n) { return [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function setting(env, key) { const r = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first(); return r ? r.value : null; }
async function setSetting(env, key, value) { await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, value).run(); }
async function organiserEmail(env) { const v = await setting(env, 'organiser_email'); return v === null ? 'denispatrickson@gmail.com' : v; }
async function paymentLink(env, app) {
  const base = await setting(env, 'payment_link');
  if (!base || !app) return '';
  const u = new URL(base);
  u.searchParams.set('client_reference_id', app.code);
  if (app.email) u.searchParams.set('prefilled_email', app.email);
  return u.toString();
}
async function appByToken(env, t) {
  t = String(t || '');
  if (!/^[0-9a-f]{32}$/.test(t)) return null;
  return env.DB.prepare('SELECT * FROM applications WHERE token = ?').bind(t).first();
}
const PROOF_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
async function saveProof(env, appId, file) {
  const type = String(file.type || '').toLowerCase();
  if (!PROOF_TYPES[type]) return { ok: false, error: 'Send a photo (JPEG or PNG) or a PDF.' };
  if (file.size > 1800000) return { ok: false, error: 'The file is too large. Send a photo or a PDF under 1.8 MB.' };
  const buf = await file.arrayBuffer();
  await env.DB.prepare('INSERT INTO proofs (application_id, mime, name, data) VALUES (?, ?, ?, ?) ON CONFLICT(application_id) DO UPDATE SET mime = excluded.mime, name = excluded.name, data = excluded.data, created_at = datetime(\'now\')')
    .bind(appId, type, String(file.name || '').slice(0, 120), buf).run();
  return { ok: true };
}
async function sendMail(env, m) {
  const log = (status, error) => env.DB.prepare('INSERT INTO email_log (to_addr, subject, kind, ref, status, error) VALUES (?, ?, ?, ?, ?, ?)').bind(String(m.to), m.kind === 'login' ? m.subject.replace(/\d{4,}/g, '••••••') : m.subject, m.kind || '', m.ref || '', status, error || '').run().catch(() => {});
  if (env.LOCAL === '1') { await log('local', ''); return { ok: true }; }
  if (!env.EMAIL) { await log('failed', 'Email sending is not set up'); return { ok: false, error: 'Email sending is not set up yet.' }; }
  try {
    await env.EMAIL.send({ from: SITE_FROM, to: m.to, replyTo: REPLY_TO, subject: m.subject, html: m.html, text: m.text });
    await log('sent', '');
    return { ok: true };
  } catch (e) {
    const msg = String(e && (e.code || e.message) || e);
    await log('failed', msg);
    const friendly = /RECIPIENT_NOT_ALLOWED|verified destination|not.*verified/i.test(msg)
      ? 'Cloudflare only lets this account email verified addresses. Upgrade to Workers Paid to email entrants and jurors.' : msg;
    return { ok: false, error: friendly };
  }
}
function mailBody(title, inner) {
  const html = `<!doctype html><html><body style="margin:0;background:#f4f2ee;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff">
<tr><td style="background:#0e0e0e;padding:22px 28px;border-top:4px solid #f5a300"><div style="font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:20px;line-height:1;letter-spacing:.5px;text-transform:uppercase;color:#d6d6d6">British Woodwind<br><span style="color:#f5a300">Music Competition</span></div></td></tr>
<tr><td style="padding:28px 28px 8px"><h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#0e0e0e">${esc(title)}</h1><div style="font-size:15px;line-height:1.6">${inner}</div></td></tr>
<tr><td style="padding:18px 28px 26px;font-size:12px;line-height:1.5;color:#666;border-top:1px solid #eee">Organised by the Classical Saxophone Association, London. Questions: reply to this email or write to info@britishwoodwind.com.<br>britishwoodwind.com</td></tr>
</table></td></tr></table></body></html>`;
  const text = title + '\n\n' + inner.replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|li|h\d|tr|div)>/g, '\n').replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, '$2: $1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim() + '\n\nBritish Woodwind Music Competition, organised by the Classical Saxophone Association, London. britishwoodwind.com';
  return { html, text };
}
const btnHtml = (href, label) => `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#f5a300;color:#0e0e0e;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">${esc(label)}</a></p>`;
function mailEntryReceived(a, programme, video, proof, payLink, origin) {
  const portal = origin + '/entry?t=' + a.token;
  const fee = a.fee === 'waiver'
    ? '<p><b>Entry fee:</b> we have your request to waive the fee and will reply by email. There is nothing to pay for now.</p>'
    : payLink ? '<p><b>Entry fee:</b> £40. Pay by card with the button below. Your entry is complete when the fee is paid.</p>' + btnHtml(payLink, 'Pay £40 by card')
    : '<p><b>Entry fee:</b> £40. We will email you a link to pay by card.</p>';
  const age = proof ? '<p><b>Proof of age:</b> received, thank you. We delete it once the age group is checked.</p>'
    : '<p><b>Proof of age:</b> please upload a photo of a passport, birth certificate or school letter showing the date of birth, on your entry page.</p>';
  return { subject: 'Entry received: ' + a.code, ...mailBody('Your entry number is ' + a.code, `<p>Dear ${esc(a.parent_name || a.name)},</p>
<p>Thank you for entering the British Woodwind Music Competition. We have received the entry for <b>${esc(a.name)}</b>: ${esc(a.instrument)}, group ${esc(a.age_group)} (${esc(GROUPS[a.age_group])}).</p>
<p>Your entry number is <b style="font-size:18px">${esc(a.code)}</b>. Keep it: the jury sees only this number, never the entrant’s name.</p>
<p><b>Programme:</b><br>${esc(programme).replace(/\n/g, '<br>')}</p>
<p><b>Video:</b> <a href="${esc(video)}">${esc(video)}</a><br>Keep the link working until the results are published.</p>
${fee}${age}
<p>Your private entry page shows the status of the entry and, later, the results, diploma and jury report:</p>${btnHtml(portal, 'Open my entry page')}
<p>Keep this email. The link above is personal: do not share it.</p>`) };
}
function mailOrganiserNewEntry(a, origin) {
  return { subject: 'New entry ' + a.code + ': ' + a.name + (a.test ? ' (test)' : ''), ...mailBody('New entry ' + a.code, `<p><b>${esc(a.name)}</b>, ${esc(a.country)}<br>${esc(a.instrument)}, group ${esc(a.age_group)}<br>Fee: ${a.fee === 'waiver' ? 'waiver requested (' + esc(WAIVER_REASONS[a.waiver_reason] || '') + ')' : '£40'}</p>${btnHtml(origin + '/admin', 'Open the organiser panel')}`) };
}
function mailWaiver(a, status, payLink, origin) {
  const portal = origin + '/entry?t=' + a.token;
  if (status === 'approved') return { subject: 'Entry fee waived: ' + a.code, ...mailBody('Your entry fee is waived', `<p>Dear ${esc(a.parent_name || a.name)},</p><p>We have waived the entry fee for <b>${esc(a.code)}</b>. There is nothing to pay. The entry is judged on exactly the same terms as every other entry.</p>${btnHtml(portal, 'Open my entry page')}`) };
  return { subject: 'Entry fee: ' + a.code, ...mailBody('About your entry fee', `<p>Dear ${esc(a.parent_name || a.name)},</p><p>We were not able to waive the entry fee for <b>${esc(a.code)}</b>. To keep the entry, please pay the £40 fee${payLink ? ' with the button below' : '; we will send you a payment link'}. If you would like to talk about it, reply to this email.</p>${payLink ? btnHtml(payLink, 'Pay £40 by card') : ''}${btnHtml(portal, 'Open my entry page')}`) };
}
function mailPaid(a, origin) {
  return { subject: 'Payment received: ' + a.code, ...mailBody('Payment received', `<p>Dear ${esc(a.parent_name || a.name)},</p><p>Thank you: we have received the £40 entry fee for <b>${esc(a.code)}</b>.</p>${btnHtml(origin + '/entry?t=' + a.token, 'Open my entry page')}`) };
}
function mailJuror(j, code, deadline, origin) {
  const when = deadline ? new Date(deadline + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'the date we agree with you';
  return { subject: 'Your jury room access: British Woodwind Music Competition', ...mailBody('Welcome to the jury', `<p>Dear ${esc(j.name)},</p>
<p>Thank you for joining the ${esc(j.instrument.toLowerCase())} jury of the British Woodwind Music Competition. Your private jury room is ready.</p>
<p><b>Jury room:</b> <a href="${origin}/jury">${origin.replace(/^https?:\/\//, '')}/jury</a><br><b>Your access code:</b> <span style="font-size:20px;font-weight:bold;letter-spacing:2px">${esc(code)}</span></p>
${btnHtml(origin + '/jury', 'Open the jury room')}
<p><b>How to mark</b></p>
<ul style="padding-left:20px;margin:0 0 12px"><li>You see each entry’s number, age group, programme and video, never the entrant’s name.</li><li>Give four marks out of 10, to one decimal: sound and intonation, technique, musicianship and style, artistry.</li><li>Write a short comment for every entry. The entrant reads it in their jury report.</li><li>Save a draft at any time; submit when you are happy. You can change marks until judging closes.</li></ul>
<p><b>Please submit all marks by ${esc(when)}.</b></p>
<p><b>Fairness:</b> mark alone and do not discuss marks with other jurors. If you recognise an entrant or have taught them, press “I know this entrant” and you will not mark that entry. Do not contact entrants; all contact goes through the organiser.</p>
<p>Keep this code private. If it is lost, reply to this email and we will send a new one.</p>`) };
}
function mailResults(a, r, origin) {
  const portal = origin + '/entry?t=' + a.token;
  return { subject: 'Results: ' + a.code + ', British Woodwind Music Competition', ...mailBody('Your results', `<p>Dear ${esc(a.parent_name || a.name)},</p>
<p>The jury has marked every entry, and the results for <b>${esc(a.name)}</b> (${esc(a.code)}) are ready.</p>
<p style="font-size:20px;margin:16px 0"><b>${esc(r.award)}</b></p>
<p>Your entry page has the ${r.award === 'Certificate of Participation' ? 'certificate' : 'diploma'} and the written jury report with every juror’s marks and comments. Both can be saved as PDF.</p>
${btnHtml(portal, 'See the diploma and jury report')}
${r.award === 'Laureate, First Prize' ? '<p>First Prize laureates are invited to perform at the Winners’ Gala Concert in London. We will write to you with the date and details.</p>' : ''}
<p>Thank you for taking part.</p>`) };
}
async function entrantDocuments(env, url) {
  const app = await appByToken(env, url.searchParams.get('t'));
  const headers = { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', ...SEC };
  if (!app || !app.results_sent) return new Response(docShell('Not available', 'A4', '<p style="color:#d6d6d6;text-align:center;padding:60px">The results are not available yet.</p>', ''), { status: 404, headers });
  const entry = await env.DB.prepare('SELECT * FROM entries WHERE id = ?').bind(app.entry_id).first();
  const r = Object.assign(await entryResult(env, entry), { year: (await closingDate(env)).slice(0, 4) });
  const t = '?t=' + app.token;
  if (url.pathname === '/entry/report') {
    const bar = `<div class="bar"><button class="main" onclick="print()">Print or save as PDF</button><a href="/entry/diploma${t}">Diploma</a><a href="/entry${t}">Back to my entry</a></div>`;
    return new Response(docShell('Jury report ' + entry.code, 'A4 portrait', reportSheet(r), bar), { headers });
  }
  const bar = `<div class="bar"><button class="main" onclick="print()">Print or save as PDF</button><a href="/entry/report${t}">Jury report</a><a href="/entry${t}">Back to my entry</a><span>In the print window choose “Save as PDF”.</span></div>`;
  return new Response(docShell('Diploma ' + entry.code, 'A4 landscape', diplomaSheet(r), bar), { headers });
}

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
  if (url.pathname === '/admin/proof') {
    const p = await DB.prepare('SELECT mime, name, data FROM proofs WHERE application_id = ?').bind(Number(url.searchParams.get('id')) || 0).first();
    if (!p) return new Response('No file. It may have been deleted after the age check.', { status: 404, headers: { 'content-type': 'text/plain;charset=utf-8' } });
    return new Response(p.data, { headers: { 'content-type': p.mime, 'content-disposition': 'inline; filename="proof-of-age.' + (PROOF_TYPES[p.mime] || 'bin') + '"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' } });
  }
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
async function currentAdmin(request, env) {
  const s = await session(request, env, 'bwmca');
  if (!s || s.r !== 'a' || !s.a) return null;
  const a = await env.DB.prepare('SELECT id, name, email, pass_hash FROM admins WHERE id = ?').bind(s.a).first();
  return a && a.pass_hash.slice(0, 12) === s.v ? a : null;
}
async function isAdmin(request, env) { return !!(await currentAdmin(request, env)); }
const adminPayload = a => ({ r: 'a', a: a.id, v: a.pass_hash.slice(0, 12) });
async function adminByEmail(env, email) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return null;
  return env.DB.prepare('SELECT id, name, email, pass_hash FROM admins WHERE lower(email) = ?').bind(email).first();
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
  let body = {};
  if (method === 'POST') {
    const ct = request.headers.get('content-type') || '';
    if (ct.includes('multipart/form-data')) {
      const fd = await request.formData().catch(() => null);
      try { body = fd ? JSON.parse(fd.get('data') || '{}') : {}; } catch { body = {}; }
      const f = fd && fd.get('proof');
      if (f && typeof f === 'object' && f.size) body._file = f;
    } else body = await request.json().catch(() => ({}));
  }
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
    const token = randomHex(16);
    const stmts = [DB.prepare('INSERT INTO applications (entry_id, code, name, dob, country, email, parent_name, teacher, instrument, age_group, fee, waiver_reason, waiver_status, waiver_note, test, token, publish_ok) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(entryId, code, name, dob, country, email, age < 18 ? parent : '', teacher, instrument, group, fee, reason, fee === 'waiver' ? 'requested' : '', fee === 'waiver' ? note : '', test, token, body.publish ? 1 : 0)];
    const norm = s => s.toLowerCase().replace(/[^a-zÀ-ɏ]+/g, ' ').trim();
    if (teacher) {
      const jurors = (await DB.prepare('SELECT id, name FROM jurors WHERE instrument = ?').bind(instrument).all()).results;
      for (const j of jurors) if (norm(j.name) && norm(j.name) === norm(teacher)) {
        stmts.push(DB.prepare("INSERT OR IGNORE INTO scores (juror_id, entry_id, comment, submitted, recused, updated_at) VALUES (?, ?, '', 0, 1, datetime('now'))").bind(j.id, entryId));
      }
    }
    await DB.batch(stmts);
    if (!organiser) await failed(env, key);
    const app = await DB.prepare('SELECT * FROM applications WHERE token = ?').bind(token).first();
    let proof = false;
    if (body._file) { const pr = await saveProof(env, app.id, body._file); proof = pr.ok; }
    const payLink = fee === 'pay' ? await paymentLink(env, app) : '';
    const mail = await sendMail(env, Object.assign(mailEntryReceived(app, programme, video, proof, payLink, url.origin), { to: email, kind: 'entry', ref: code }));
    const orgEmail = await organiserEmail(env);
    if (orgEmail) await sendMail(env, Object.assign(mailOrganiserNewEntry(app, url.origin), { to: orgEmail, kind: 'notice', ref: code }));
    return json({ ok: true, code, group, groupName: GROUPS[group], fee, test: !!test, token, portal: '/entry?t=' + token, payLink, proof, emailed: mail.ok });
  }

  // ----- entrant's own page (by private link) -----
  if (path === '/api/entry' && method === 'GET') {
    const app = await appByToken(env, url.searchParams.get('t'));
    if (!app) return json({ error: 'This link is not valid. Check the link in your email.' }, 404);
    const entry = await DB.prepare('SELECT * FROM entries WHERE id = ?').bind(app.entry_id).first();
    const hasProof = !!(await DB.prepare('SELECT 1 AS x FROM proofs WHERE application_id = ?').bind(app.id).first());
    const released = !!app.results_sent;
    let result = null;
    if (released && entry) { const r = await entryResult(env, entry); result = { award: r.award, average: r.average }; }
    return json({
      code: app.code, name: app.name, instrument: app.instrument, group: app.age_group, groupName: GROUPS[app.age_group],
      programme: entry ? entry.programme : '', video: entry ? entry.video_url : '', created: app.created_at,
      fee: app.fee === 'waiver' && app.waiver_status !== 'declined' ? (app.waiver_status === 'approved' ? 'waived' : 'waiver-requested') : app.paid ? 'paid' : 'unpaid',
      payLink: app.fee === 'waiver' && app.waiver_status !== 'declined' || app.paid ? '' : await paymentLink(env, app),
      ageChecked: !!app.age_checked, proofReceived: hasProof, released, result
    });
  }

  if (path === '/api/entry/proof' && method === 'POST') {
    const app = await appByToken(env, body.t);
    if (!app) return json({ error: 'This link is not valid.' }, 404);
    if (app.age_checked) return json({ error: 'Your age has already been checked. Nothing more is needed.' }, 400);
    if (!body._file) return json({ error: 'Choose a file first.' }, 400);
    const pr = await saveProof(env, app.id, body._file);
    if (!pr.ok) return json({ error: pr.error }, 400);
    const orgEmail = await organiserEmail(env);
    if (orgEmail) await sendMail(env, { to: orgEmail, kind: 'notice', ref: app.code, subject: 'Proof of age received: ' + app.code, ...mailBody('Proof of age received', `<p>${esc(app.name)} (${esc(app.code)}) has sent proof of age. Check it in the organiser panel, Applications tab.</p>`) });
    return json({ ok: true });
  }

  // ----- notify list and laureates (public) -----
  if (path === '/api/notify' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Please give a working email address.' }, 400);
    if (await blocked(env, 'notify:' + ip)) return json({ error: 'Too many requests. Please try again later.' }, 429);
    await failed(env, 'notify:' + ip);
    await DB.prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').bind(email).run();
    return json({ ok: true });
  }

  if (path === '/api/laureates' && method === 'GET') {
    if ((await setting(env, 'results_public')) !== '1') return json({ published: false });
    const apps = (await DB.prepare('SELECT a.name, a.country, a.publish_ok, e.* FROM applications a JOIN entries e ON e.id = a.entry_id WHERE a.test = 0').all()).results;
    const list = [];
    for (const row of apps) {
      const r = await entryResult(env, row);
      if (!r.award || !r.award.startsWith('Laureate')) continue;
      list.push({ instrument: row.instrument, group: row.age_group, groupName: GROUPS[row.age_group], award: r.award, name: row.publish_ok ? row.name : 'Name not published', country: row.publish_ok ? row.country : '', code: row.code });
    }
    const order = { 'Laureate, First Prize': 0, 'Laureate, Second Prize': 1, 'Laureate, Third Prize': 2 };
    list.sort((x, y) => INSTRUMENTS.indexOf(x.instrument) - INSTRUMENTS.indexOf(y.instrument) || x.group.localeCompare(y.group) || order[x.award] - order[y.award] || x.name.localeCompare(y.name));
    return json({ published: true, laureates: list });
  }

  // ----- organiser -----
  if (path === '/api/admin/login/code' && method === 'POST') {
    if (await blocked(env, ip)) return json({ error: 'Too many attempts. Please wait 15 minutes.' }, 429);
    const adm = await adminByEmail(env, body.email);
    if (!adm) return json({ error: 'The code has expired. Log in with your password again.' }, 401);
    const key = 'admin_otp:' + adm.id;
    let otp = null; try { otp = JSON.parse((await setting(env, key)) || 'null'); } catch {}
    if (!otp || Date.now() > otp.exp || otp.tries >= 5) return json({ error: 'The code has expired. Log in with your password again.' }, 401);
    if (!safeEq(await sha256(String(body.code || '').replace(/\D/g, '')), otp.hash)) {
      otp.tries++; await setSetting(env, key, JSON.stringify(otp)); await failed(env, ip);
      return json({ error: 'That code is not right. Check the latest email and try again.' }, 401);
    }
    await setSetting(env, key, '');
    await cleared(env, ip);
    return json({ ok: true }, 200, { 'set-cookie': await cookieFor(env, adminPayload(adm)) });
  }

  if (path === '/api/admin/login' && method === 'POST') {
    if (await blocked(env, ip)) return json({ error: 'Too many attempts. Please wait 15 minutes.' }, 429);
    const adm = await adminByEmail(env, body.email);
    const ok = adm && safeEq(await sha256(String(body.password || '')), adm.pass_hash);
    if (!ok) { await failed(env, ip); return json({ error: 'Wrong email or password.' }, 401); }
    if ((await setting(env, 'two_step')) !== '0') {
      const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      await setSetting(env, 'admin_otp:' + adm.id, JSON.stringify({ hash: await sha256(code), exp: Date.now() + 10 * 60e3, tries: 0 }));
      const sent = await sendMail(env, { to: adm.email, kind: 'login', ref: adm.name, subject: 'Your login code: ' + code, ...mailBody('Login code', `<p>Dear ${esc(adm.name)},</p><p>Your code for the organiser panel is:</p><p style="font-size:32px;font-weight:700;letter-spacing:4px;margin:8px 0">${code}</p><p>It works for 10 minutes. If you did not try to log in, tell the competition chair and change your password.</p>`) });
      if (!sent.ok) return json({ error: 'The login code could not be emailed: ' + sent.error }, 500);
      return json({ ok: true, step: 'code', to: adm.email.replace(/^(.).*(@.*)$/, '$1•••$2'), ...(env.LOCAL === '1' ? { devCode: code } : {}) });
    }
    await cleared(env, ip);
    return json({ ok: true }, 200, { 'set-cookie': await cookieFor(env, adminPayload(adm)) });
  }

  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(request, env))) return json({ error: 'Please log in.' }, 401);

    if (path === '/api/admin/state' && method === 'GET') {
      const jurors = (await DB.prepare('SELECT j.id, j.name, j.label, j.instrument, j.email, (SELECT COUNT(*) FROM scores s WHERE s.juror_id = j.id AND (s.submitted = 1 OR s.recused = 1)) AS done, (SELECT COUNT(*) FROM scores s WHERE s.juror_id = j.id AND s.recused = 1) AS recused, (SELECT COUNT(*) FROM entries e WHERE e.instrument = j.instrument) AS total FROM jurors j ORDER BY j.instrument, j.label').all()).results;
      const entries = (await DB.prepare('SELECT e.id, e.code, e.instrument, e.age_group, e.programme, e.video_url, (SELECT COUNT(*) FROM scores s WHERE s.entry_id = e.id AND s.submitted = 1) AS done, (SELECT COUNT(*) FROM scores s WHERE s.entry_id = e.id AND s.recused = 1) AS recused, (SELECT COUNT(*) FROM jurors j WHERE j.instrument = e.instrument) AS jurors FROM entries e ORDER BY e.instrument, e.age_group, e.code').all()).results;
      const subs = (await DB.prepare('SELECT COUNT(*) AS n FROM subscribers').first()).n;
      return json({ locked: await isLocked(env), deadline: await getDeadline(env), open: await entriesOpen(env), closing: await closingDate(env), instruments: INSTRUMENTS, groups: GROUPS, jurors, entries,
        settings: { organiser_email: await organiserEmail(env), payment_link: await setting(env, 'payment_link') || '', results_public: (await setting(env, 'results_public')) === '1', two_step: (await setting(env, 'two_step')) !== '0' },
        email: !!env.EMAIL || env.LOCAL === '1', subscribers: subs, me: ((await currentAdmin(request, env)) || {}).name || '' });
    }

    if (path === '/api/admin/applications' && method === 'GET') {
      const apps = (await DB.prepare('SELECT a.id, a.code, a.name, a.dob, a.country, a.email, a.parent_name, a.teacher, a.instrument, a.age_group, a.fee, a.waiver_reason, a.waiver_status, a.waiver_note, a.paid, a.test, a.created_at, a.token, a.publish_ok, a.age_checked, a.results_sent, (SELECT COUNT(*) FROM proofs p WHERE p.application_id = a.id) AS proof, e.programme, e.video_url, e.id AS entry_id FROM applications a LEFT JOIN entries e ON e.id = a.entry_id ORDER BY a.id DESC').all()).results;
      return json({ applications: apps, reasons: WAIVER_REASONS });
    }

    if (path === '/api/admin/applications/paid' && method === 'POST') {
      await DB.prepare('UPDATE applications SET paid = ? WHERE id = ?').bind(body.paid ? 1 : 0, Number(body.id) || 0).run();
      let emailed = null;
      if (body.paid) {
        const a = await DB.prepare('SELECT * FROM applications WHERE id = ?').bind(Number(body.id) || 0).first();
        if (a) emailed = (await sendMail(env, Object.assign(mailPaid(a, url.origin), { to: a.email, kind: 'paid', ref: a.code }))).ok;
      }
      return json({ ok: true, emailed });
    }

    if (path === '/api/admin/applications/waiver' && method === 'POST') {
      const status = ['approved', 'declined', 'requested'].includes(body.status) ? body.status : null;
      if (!status) return json({ error: 'Unknown decision.' }, 400);
      await DB.prepare("UPDATE applications SET waiver_status = ? WHERE id = ? AND fee = 'waiver'").bind(status, Number(body.id) || 0).run();
      let emailed = null;
      if (status !== 'requested') {
        const a = await DB.prepare('SELECT * FROM applications WHERE id = ?').bind(Number(body.id) || 0).first();
        if (a) emailed = (await sendMail(env, Object.assign(mailWaiver(a, status, await paymentLink(env, a), url.origin), { to: a.email, kind: 'waiver', ref: a.code }))).ok;
      }
      return json({ ok: true, emailed });
    }

    if (path === '/api/admin/applications/age' && method === 'POST') {
      const id = Number(body.id) || 0;
      await DB.batch([DB.prepare('UPDATE applications SET age_checked = ? WHERE id = ?').bind(body.checked ? 1 : 0, id), ...(body.checked ? [DB.prepare('DELETE FROM proofs WHERE application_id = ?').bind(id)] : [])]);
      return json({ ok: true });
    }

    if (path === '/api/admin/results/send' && method === 'POST') {
      const only = body.id ? Number(body.id) : null;
      const apps = (await DB.prepare('SELECT a.*, e.id AS eid FROM applications a JOIN entries e ON e.id = a.entry_id' + (only ? ' WHERE a.id = ?' : '')).bind(...(only ? [only] : [])).all()).results;
      let sent = 0, skipped = 0, failedN = 0, firstError = '';
      for (const a of apps) {
        if (!only && a.results_sent && !body.resend) { skipped++; continue; }
        const entry = await DB.prepare('SELECT * FROM entries WHERE id = ?').bind(a.eid).first();
        const r = await entryResult(env, entry);
        if (r.average === null || (r.scores.length < r.expected && !body.provisional)) { skipped++; continue; }
        const m = await sendMail(env, Object.assign(mailResults(a, r, url.origin), { to: a.email, kind: 'results', ref: a.code }));
        if (m.ok) { sent++; await DB.prepare("UPDATE applications SET results_sent = datetime('now') WHERE id = ?").bind(a.id).run(); }
        else { failedN++; firstError = firstError || m.error; }
      }
      return json({ ok: true, sent, skipped, failed: failedN, error: firstError });
    }

    if (path === '/api/admin/settings' && method === 'POST') {
      const v = body;
      if ('organiser_email' in v) {
        const e = String(v.organiser_email || '').trim();
        if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return json({ error: 'That email address does not look right.' }, 400);
        await setSetting(env, 'organiser_email', e);
      }
      if ('payment_link' in v) {
        const l = String(v.payment_link || '').trim();
        if (l && !/^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com|donate\.stripe\.com)\//.test(l)) return json({ error: 'Paste a Stripe payment link, starting with https://buy.stripe.com/' }, 400);
        await setSetting(env, 'payment_link', l);
      }
      if ('results_public' in v) await setSetting(env, 'results_public', v.results_public ? '1' : '0');
      if ('two_step' in v) await setSetting(env, 'two_step', v.two_step ? '1' : '0');
      return json({ ok: true });
    }

    if (path === '/api/admin/admins' && method === 'GET') {
      const me = await currentAdmin(request, env);
      const list = (await DB.prepare('SELECT id, name, email, created_at FROM admins ORDER BY id').all()).results;
      return json({ me: me ? { id: me.id, name: me.name, email: me.email } : null, admins: list });
    }

    if (path === '/api/admin/admins/add' && method === 'POST') {
      const name = String(body.name || '').trim().slice(0, 80);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
      if (!name) return json({ error: 'Give the admin’s name.' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Give a working email address: the login code goes there.' }, 400);
      if (await adminByEmail(env, email)) return json({ error: 'This email is already an admin.' }, 400);
      const temp = newCode().toLowerCase();
      await DB.prepare('INSERT INTO admins (name, email, pass_hash) VALUES (?, ?, ?)').bind(name, email, await sha256(temp)).run();
      return json({ ok: true, password: temp });
    }

    if (path === '/api/admin/admins/remove' && method === 'POST') {
      const me = await currentAdmin(request, env);
      const id = Number(body.id) || 0;
      if (me && me.id === id) return json({ error: 'You cannot remove yourself.' }, 400);
      if ((await DB.prepare('SELECT COUNT(*) AS n FROM admins').first()).n <= 1) return json({ error: 'There must be at least one admin.' }, 400);
      await DB.prepare('DELETE FROM admins WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    if (path === '/api/admin/admins/password' && method === 'POST') {
      const me = await currentAdmin(request, env);
      if (!me) return json({ error: 'Please log in.' }, 401);
      if (!safeEq(await sha256(String(body.current || '')), me.pass_hash)) return json({ error: 'The current password is not right.' }, 400);
      const nw = String(body.password || '');
      if (nw.length < 10) return json({ error: 'Use at least 10 characters for the new password.' }, 400);
      const h = await sha256(nw);
      await DB.prepare('UPDATE admins SET pass_hash = ? WHERE id = ?').bind(h, me.id).run();
      return json({ ok: true }, 200, { 'set-cookie': await cookieFor(env, adminPayload(Object.assign({}, me, { pass_hash: h }))) });
    }

    if (path === '/api/admin/subscribers' && method === 'GET') {
      return json({ subscribers: (await DB.prepare('SELECT email, created_at FROM subscribers ORDER BY created_at DESC').all()).results });
    }

    if (path === '/api/admin/emails' && method === 'GET') {
      return json({ emails: (await DB.prepare('SELECT to_addr, subject, kind, ref, status, error, created_at FROM email_log ORDER BY id DESC LIMIT 200').all()).results });
    }

    if (path === '/api/admin/applications/delete' && method === 'POST') {
      const a = await DB.prepare('SELECT id, entry_id FROM applications WHERE id = ?').bind(Number(body.id) || 0).first();
      if (!a) return json({ error: 'Entry not found.' }, 404);
      await DB.batch([DB.prepare('DELETE FROM scores WHERE entry_id = ?').bind(a.entry_id), DB.prepare('DELETE FROM entries WHERE id = ?').bind(a.entry_id), DB.prepare('DELETE FROM proofs WHERE application_id = ?').bind(a.id), DB.prepare('DELETE FROM applications WHERE id = ?').bind(a.id)]);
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
      const jemail = String(body.email || '').trim().slice(0, 120);
      if (jemail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(jemail)) return json({ error: 'That email address does not look right.' }, 400);
      const code = newCode();
      const ins = await DB.prepare('INSERT INTO jurors (name, label, instrument, code_hash, email) VALUES (?, ?, ?, ?, ?)').bind(name, label, instrument, await sha256(normCode(code)), jemail).run();
      let emailed = null;
      if (jemail && body.send) emailed = await sendMail(env, Object.assign(mailJuror({ name, instrument, email: jemail }, code, await getDeadline(env), url.origin), { to: jemail, kind: 'juror', ref: name }));
      return json({ ok: true, code, name, id: ins.meta && ins.meta.last_row_id, emailed: emailed ? emailed.ok : null, emailError: emailed && !emailed.ok ? emailed.error : '' });
    }

    if (path === '/api/admin/jurors/email' && method === 'POST') {
      const jemail = String(body.email || '').trim().slice(0, 120);
      if (jemail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(jemail)) return json({ error: 'That email address does not look right.' }, 400);
      await DB.prepare('UPDATE jurors SET email = ? WHERE id = ?').bind(jemail, Number(body.id) || 0).run();
      return json({ ok: true });
    }

    if (path === '/api/admin/jurors/send' && method === 'POST') {
      const j = await DB.prepare('SELECT id, name, instrument, email FROM jurors WHERE id = ?').bind(Number(body.id) || 0).first();
      if (!j) return json({ error: 'Juror not found.' }, 404);
      if (!j.email) return json({ error: 'Add the juror’s email address first.' }, 400);
      const code = newCode();
      await DB.prepare('UPDATE jurors SET code_hash = ? WHERE id = ?').bind(await sha256(normCode(code)), j.id).run();
      const sent = await sendMail(env, Object.assign(mailJuror(j, code, await getDeadline(env), url.origin), { to: j.email, kind: 'juror', ref: j.name }));
      return json({ ok: true, emailed: sent.ok, error: sent.ok ? '' : sent.error, code, name: j.name });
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

    if (path === '/api/admin/export' && method === 'GET' && url.searchParams.get('type') === 'subscribers') {
      const rows = [['Email', 'Signed up']].concat((await DB.prepare('SELECT email, created_at FROM subscribers ORDER BY created_at').all()).results.map(r => [r.email, r.created_at]));
      return new Response(csv(rows), { headers: { 'content-type': 'text/csv;charset=utf-8', 'content-disposition': 'attachment; filename="bwmc-notify-list.csv"', 'cache-control': 'no-store', ...SEC } });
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
