// British Woodwind Music Competition: jury room and organiser panel.
// Cloudflare Worker with a D1 database.
// Bindings: DB (D1), ASSETS (the public website).
// The session key and the organiser password hash live in the D1 settings table
// ('session_secret', 'admin_hash'). ADMIN_PASSWORD / SESSION_SECRET secrets, if set, take priority.

const JURY_HTML = "<!doctype html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Jury room \u00b7 British Woodwind Music Competition</title>\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0e0e'/%3E%3Ctext x='32' y='48' font-family='Impact,sans-serif' font-size='42' text-anchor='middle' fill='%23f5a300'%3EB%3C/text%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:dark;--bg:#0e0e0e;--bg2:#161616;--bg3:#1e1e1e;--fg:#d6d6d6;--dim:#8d8d8d;--line:#2b2b2b;--hi:#f2f2f2;--acc:#f5a300;--ok:#6fcf8e;--bad:#ff8a7a}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;-webkit-font-smoothing:antialiased}\na{color:var(--acc)}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.pad{padding-left:max(clamp(16px,3vw,40px),env(safe-area-inset-left,0px));padding-right:max(clamp(16px,3vw,40px),env(safe-area-inset-right,0px))}\n.cond{font-family:Anton,Impact,\"Arial Narrow\",sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:.005em}\n.acc{color:var(--acc)}\n.small{font-size:13px;color:var(--dim)}\n.strip{border-top:3px solid var(--acc);background:var(--bg2);border-bottom:1px solid var(--line);font-size:13px;color:var(--dim);text-align:center;padding-block:9px}\n.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}\n.word{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:18px;line-height:.95;color:var(--fg);text-decoration:none}\n.word span{color:var(--acc)}\n.who{display:flex;align-items:center;gap:14px;font-size:14px;color:var(--dim)}\n.who b{color:var(--hi);font-weight:500}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--acc);background:var(--acc);color:#0e0e0e;font-weight:500;font-size:14px;cursor:pointer;text-decoration:none}\n.btn:hover{background:var(--hi);border-color:var(--hi)}\n.btn:disabled{opacity:.45;cursor:not-allowed}\n.btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}\n.btn.ghost:hover{border-color:var(--acc);color:var(--acc)}\n.btn.sm{min-height:34px;padding:0 14px;font-size:13px}\n.btn.danger{background:transparent;color:var(--bad);border-color:#5a2a25}\nlabel{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}\ninput[type=text],input[type=password],select,textarea{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi)}\ntextarea{min-height:140px;resize:vertical;line-height:1.5}\ninput:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n.msg{font-size:14px;margin:10px 0 0}\n.msg.err{color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.login{max-width:440px;margin:clamp(40px,10vh,110px) auto;padding:32px;border:1px solid var(--line);background:var(--bg2)}\n.login h1{margin:0 0 26px;font-size:64px;color:var(--fg)}\n.login form{display:grid;gap:14px}\n.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--dim);white-space:nowrap}\n.pill.done{border-color:#2f5a3d;color:var(--ok)}\n.pill.draft{border-color:#5a4a1f;color:var(--acc)}\n.label{font-size:13px;color:var(--dim);margin:0 0 6px}\n.label b{color:var(--acc);font-weight:500;margin-right:10px}\n[hidden]{display:none!important}\n\n.roomhead{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;padding-top:30px;padding-bottom:22px}\n.roomhead h1{margin:0;font-size:clamp(44px,6vw,76px);color:var(--fg)}\n.prog{min-width:240px;flex:0 1 340px}\n.prog p{margin:0 0 8px;font-size:14px;color:var(--fg)}\n.bar{height:6px;background:var(--line);border-radius:3px;overflow:hidden}\n.bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .3s}\n.locked{margin:0 0 18px;padding:12px 16px;border:1px solid #5a4a1f;background:#1d1708;color:var(--acc);font-size:14px}\n.tabs{display:flex;gap:8px;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid var(--line)}\n.tab{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:56px;padding:8px 16px;border:1px solid var(--line);background:var(--bg2);border-radius:10px;cursor:pointer;text-align:left}\n.tab b{font-family:Anton,Impact,sans-serif;font-weight:400;font-size:20px;text-transform:uppercase;line-height:1;color:var(--fg)}\n.tab span{font-size:12px;color:var(--dim)}\n.tab[aria-selected=true]{border-color:var(--acc);background:#1d1708}\n.tab[aria-selected=true] b{color:var(--acc)}\n.work{display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:28px;padding-top:22px;padding-bottom:60px;align-items:start}\n.list{list-style:none;margin:0;padding:0;display:grid;gap:8px;position:sticky;top:12px}\n.item{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;padding:10px 14px;border:1px solid var(--line);background:var(--bg2);border-radius:10px;cursor:pointer;text-align:left}\n.item b{font-weight:500;color:var(--hi);font-size:15px}\n.item[aria-current=true]{border-color:var(--acc)}\n.panel{border:1px solid var(--line);background:var(--bg2);border-radius:12px;padding:clamp(18px,2.5vw,30px)}\n.phead{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}\n.phead h2{margin:0;font-size:clamp(36px,4vw,52px);color:var(--hi)}\n.phead p{margin:6px 0 0;color:var(--dim);font-size:14px}\n.prgm{margin:14px 0 18px;color:var(--fg);font-size:15px;white-space:pre-line}\n.video{position:relative;aspect-ratio:16/9;background:#000;border:1px solid var(--line);border-radius:8px;overflow:hidden}\n.video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}\n.vlink{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;height:100%;color:var(--dim);font-size:14px;text-align:center;padding:20px}\n.crit{display:grid;gap:18px;margin-top:26px}\n.c{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;align-items:center}\n.c .n{font-size:15px;color:var(--hi)}\n.c .v{font-family:Anton,Impact,sans-serif;font-size:30px;line-height:1;color:var(--acc);min-width:62px;text-align:right}\n.c.unset .v{color:var(--dim)}\n.c .ctl{grid-column:1/-1;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:10px;align-items:center}\n.step{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--bg3);color:var(--hi);font-size:20px;cursor:pointer;line-height:1}\n.step:hover{border-color:var(--acc)}\ninput[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:44px;background:transparent;cursor:pointer}\ninput[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--acc) var(--p,50%),var(--line) var(--p,50%))}\ninput[type=range]::-moz-range-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--acc) var(--p,50%),var(--line) var(--p,50%))}\ninput[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-10px;border-radius:50%;background:var(--hi);border:3px solid var(--acc)}\ninput[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--hi);border:3px solid var(--acc)}\n.c.unset input[type=range]::-webkit-slider-runnable-track{background:var(--line)}\n.c.unset input[type=range]::-moz-range-track{background:var(--line)}\n.c.unset input[type=range]::-webkit-slider-thumb{border-color:var(--dim);background:var(--bg3)}\n.scale{grid-column:1/-1;display:flex;justify-content:space-between;font-size:12px;color:var(--dim);padding:0 54px}\n.total{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin-top:24px;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}\n.total span{font-size:14px;color:var(--dim)}\n.total b{font-family:Anton,Impact,sans-serif;font-weight:400;font-size:48px;line-height:1;color:var(--hi)}\n.total b small{font-family:Inter,sans-serif;font-size:15px;color:var(--dim);margin-left:6px}\n.comment{margin-top:22px}\n.count{text-align:right;font-size:12px;color:var(--dim);margin-top:4px}\n.actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:18px}\n.empty{padding:50px 20px;text-align:center;color:var(--dim)}\n.empty .btn{margin-top:14px}\n.pill.conflict{border-color:#3b3b5a;color:#aab4ff}\n.empty h2{margin:0 0 10px;font-size:40px;color:var(--fg)}\n@media(max-width:820px){.work{grid-template-columns:minmax(0,1fr)}.list{position:static;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.item b{white-space:nowrap}}\n</style>\n</head>\n<body>\n<div class=\"strip pad\">Jury room. Each juror marks alone and sees entry numbers only, never names.</div>\n<header class=\"top pad\">\n<a class=\"word\" href=\"/jury\">British Woodwind<br><span>Music Competition</span></a>\n<div class=\"who\"><span id=\"who\" hidden></span><button class=\"btn ghost sm\" id=\"logout\" type=\"button\" hidden>Log out</button></div>\n</header>\n\n<main>\n<section class=\"login\" id=\"login\" hidden>\n<h1 class=\"cond\">Jury<br><span class=\"acc\">room</span></h1>\n<form id=\"lf\" novalidate>\n<div><label for=\"code\">Your access code</label><input id=\"code\" type=\"text\" autocomplete=\"one-time-code\" autocapitalize=\"characters\" spellcheck=\"false\" placeholder=\"XXXXX-XXXXX\" required></div>\n<button class=\"btn\" type=\"submit\">Enter</button>\n<p class=\"msg err\" id=\"lerr\" role=\"alert\" hidden></p>\n</form>\n<p class=\"small\" style=\"margin:22px 0 0\">Lost your code? Write to info@classicalsaxophone.org.uk and we will send a new one.</p>\n</section>\n\n<section id=\"room\" hidden>\n<div class=\"roomhead pad\">\n<div><p class=\"label\"><b>Jury</b><span id=\"jlabel\"></span></p><h1 class=\"cond\" id=\"inst\"></h1></div>\n<div class=\"prog\"><p id=\"progtext\"></p><div class=\"bar\"><i id=\"progbar\"></i></div></div>\n</div>\n<div class=\"pad\">\n<p class=\"locked\" id=\"lockedmsg\" hidden>Judging is closed. You can read your marks but no longer change them.</p>\n<p class=\"locked\" id=\"deadlinemsg\" hidden></p>\n<nav class=\"tabs\" id=\"tabs\" role=\"tablist\" aria-label=\"Age groups\"></nav>\n<div class=\"work\">\n<ol class=\"list\" id=\"list\"></ol>\n<article class=\"panel\" id=\"panel\"></article>\n</div>\n</div>\n</section>\n</main>\n\n<script>\n{\nconst $ = id => document.getElementById(id);\nlet data = null;\nlet ui = { group: null, entryId: null, draft: null, dirty: false, busy: false };\n\nasync function call(path, body) {\n  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});\n  let j = {};\n  try { j = await r.json(); } catch {}\n  if (r.status === 401 && path !== '/api/login') { showLogin(); throw new Error(j.error || 'Please log in.'); }\n  if (!r.ok) throw new Error(j.error || 'Something went wrong.');\n  return j;\n}\n\nfunction showLogin() {\n  $('room').hidden = true; $('login').hidden = false; $('who').hidden = true; $('logout').hidden = true;\n  setTimeout(() => $('code').focus(), 0);\n}\n\n$('lf').addEventListener('submit', async e => {\n  e.preventDefault();\n  $('lerr').hidden = true;\n  try {\n    await call('/api/login', { code: $('code').value });\n    $('code').value = '';\n    await load();\n  } catch (err) { $('lerr').textContent = err.message; $('lerr').hidden = false; }\n});\n\n$('logout').addEventListener('click', async () => {\n  if (ui.dirty && !confirm('You have unsaved changes. Log out anyway?')) return;\n  await call('/api/logout', {}).catch(() => {});\n  data = null; ui.dirty = false; showLogin();\n});\n\nasync function load(keepEntry) {\n  data = await call('/api/jury/state');\n  $('login').hidden = true; $('room').hidden = false;\n  $('who').hidden = false; $('logout').hidden = false;\n  $('who').innerHTML = '';\n  const b = document.createElement('b'); b.textContent = data.juror.name;\n  $('who').append(b, document.createTextNode(' \u00b7 ' + data.juror.label));\n  $('jlabel').textContent = data.juror.label;\n  $('inst').textContent = data.juror.instrument;\n  $('lockedmsg').hidden = !data.locked;\n  if (data.deadline && !data.locked) {\n    const [y, m, d] = data.deadline.split('-').map(Number);\n    const due = new Date(y, m - 1, d);\n    const now = new Date(); now.setHours(0, 0, 0, 0);\n    const days = Math.round((due - now) / 864e5);\n    const when = due.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });\n    $('deadlinemsg').textContent = 'Please submit all marks by ' + when + (days > 1 ? ', ' + days + ' days from today.' : days === 1 ? ', tomorrow.' : days === 0 ? ', today.' : '. The date has passed: please finish as soon as you can.');\n    $('deadlinemsg').hidden = false;\n  } else $('deadlinemsg').hidden = true;\n  const groups = groupKeys();\n  if (!ui.group || !groups.includes(ui.group)) ui.group = groups.find(g => inGroup(g).some(x => !isDone(x))) || groups[0] || null;\n  if (!keepEntry) ui.entryId = firstOpen(ui.group);\n  render();\n}\n\nconst groupKeys = () => Object.keys(data.groups).filter(g => data.entries.some(e => e.group === g));\nconst inGroup = g => data.entries.filter(e => e.group === g);\nconst isDone = e => e.score.submitted || e.score.recused;\nconst status = e => e.score.recused ? 'conflict' : e.score.submitted ? 'done' : (e.score.sound !== null || e.score.technique !== null || e.score.musicianship !== null || e.score.artistry !== null || e.score.comment) ? 'draft' : 'open';\nfunction firstOpen(g) {\n  const list = inGroup(g);\n  const e = list.find(x => !isDone(x)) || list[0];\n  return e ? e.id : null;\n}\n\nfunction render() {\n  const done = data.entries.filter(isDone).length;\n  const total = data.entries.length;\n  $('progtext').textContent = done + ' of ' + total + ' done';\n  $('progbar').style.width = total ? (done / total * 100) + '%' : '0';\n\n  const tabs = $('tabs'); tabs.innerHTML = '';\n  for (const g of groupKeys()) {\n    const list = inGroup(g);\n    const t = document.createElement('button');\n    t.type = 'button'; t.className = 'tab'; t.setAttribute('role', 'tab');\n    t.setAttribute('aria-selected', g === ui.group ? 'true' : 'false');\n    const b = document.createElement('b'); b.textContent = 'Group ' + g;\n    const s = document.createElement('span'); s.textContent = data.groups[g] + ' \u00b7 ' + list.filter(isDone).length + '/' + list.length;\n    t.append(b, s);\n    t.addEventListener('click', () => { if (!leaveOk()) return; ui.group = g; ui.entryId = firstOpen(g); render(); });\n    tabs.append(t);\n  }\n\n  const ol = $('list'); ol.innerHTML = '';\n  for (const e of inGroup(ui.group)) {\n    const li = document.createElement('li');\n    const btn = document.createElement('button');\n    btn.type = 'button'; btn.className = 'item';\n    if (e.id === ui.entryId) btn.setAttribute('aria-current', 'true');\n    const b = document.createElement('b'); b.textContent = e.code;\n    const st = status(e);\n    const p = document.createElement('span'); p.className = 'pill ' + st; p.textContent = st === 'done' ? 'Submitted' : st === 'conflict' ? 'Conflict' : st === 'draft' ? 'Draft' : 'Not marked';\n    btn.append(b, p);\n    btn.addEventListener('click', () => { if (e.id === ui.entryId || !leaveOk()) return; ui.entryId = e.id; render(); });\n    li.append(btn); ol.append(li);\n  }\n  renderPanel();\n}\n\nfunction leaveOk() {\n  if (!ui.dirty) return true;\n  if (!confirm('You have unsaved changes on this entry. Leave without saving?')) return false;\n  ui.dirty = false; return true;\n}\n\nfunction embed(u) {\n  let m = String(u || '').match(/(?:youtube\\.com\\/(?:watch\\?(?:.*&)?v=|embed\\/|shorts\\/|live\\/)|youtu\\.be\\/)([A-Za-z0-9_-]{11})/);\n  if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0';\n  m = String(u || '').match(/vimeo\\.com\\/(?:video\\/)?(\\d+)/);\n  if (m) return 'https://player.vimeo.com/video/' + m[1];\n  return null;\n}\n\nfunction renderPanel() {\n  const panel = $('panel'); panel.innerHTML = '';\n  const e = data.entries.find(x => x.id === ui.entryId);\n  if (!data.entries.length) {\n    panel.innerHTML = '<div class=\"empty\"><h2 class=\"cond\">No entries yet</h2><p>The organiser has not added entries for your instrument yet. Please come back later.</p></div>';\n    return;\n  }\n  if (!e) { panel.innerHTML = '<div class=\"empty\"><p>Choose an entry from the list.</p></div>'; return; }\n  const sc = e.score;\n  ui.draft = { sound: sc.sound, technique: sc.technique, musicianship: sc.musicianship, artistry: sc.artistry, comment: sc.comment };\n  ui.dirty = false;\n  const ro = data.locked;\n\n  const head = document.createElement('div'); head.className = 'phead';\n  const hl = document.createElement('div');\n  const h2 = document.createElement('h2'); h2.className = 'cond'; h2.textContent = e.code;\n  const sub = document.createElement('p'); sub.textContent = data.juror.instrument + ' \u00b7 Group ' + e.group + ', ' + data.groups[e.group];\n  hl.append(h2, sub);\n  const st = status(e);\n  const pill = document.createElement('span'); pill.className = 'pill ' + st; pill.textContent = st === 'done' ? 'Submitted' : st === 'conflict' ? 'Conflict declared' : st === 'draft' ? 'Draft saved' : 'Not marked';\n  head.append(hl, pill);\n  panel.append(head);\n\n  if (sc.recused) {\n    const box = document.createElement('div'); box.className = 'empty';\n    box.innerHTML = '<p>You declared a conflict of interest for this entry, for example because the entrant is your pupil. You will not mark it: the other jurors will.</p>';\n    if (!ro) {\n      const u = document.createElement('button'); u.type = 'button'; u.className = 'btn ghost'; u.textContent = 'Undo and mark this entry';\n      u.addEventListener('click', () => recuse(e, false));\n      box.append(u);\n    }\n    panel.append(box);\n    return;\n  }\n\n  if (e.programme) { const p = document.createElement('p'); p.className = 'prgm'; p.textContent = e.programme; panel.append(p); }\n  else { const p = document.createElement('p'); p.className = 'prgm'; p.style.color = 'var(--dim)'; p.textContent = 'No programme given.'; panel.append(p); }\n\n  const v = document.createElement('div'); v.className = 'video';\n  const src = embed(e.video);\n  if (src) {\n    const f = document.createElement('iframe'); f.src = src; f.title = 'Video of entry ' + e.code;\n    f.allow = 'fullscreen; picture-in-picture'; f.setAttribute('allowfullscreen', ''); f.referrerPolicy = 'strict-origin-when-cross-origin';\n    v.append(f);\n  } else {\n    const d = document.createElement('div'); d.className = 'vlink';\n    if (e.video) { const a = document.createElement('a'); a.href = e.video; a.target = '_blank'; a.rel = 'noopener'; a.className = 'btn'; a.textContent = 'Open the video'; d.append('This video opens in a new tab.', a); }\n    else d.textContent = 'No video link yet.';\n    v.append(d);\n  }\n  panel.append(v);\n\n  const crit = document.createElement('div'); crit.className = 'crit';\n  const rows = {};\n  for (const c of data.criteria) {\n    const row = document.createElement('div'); row.className = 'c';\n    const id = 'r-' + c.key;\n    const n = document.createElement('label'); n.className = 'n'; n.htmlFor = id; n.textContent = c.name; n.style.margin = '0';\n    const val = document.createElement('span'); val.className = 'v';\n    const ctl = document.createElement('div'); ctl.className = 'ctl';\n    const minus = document.createElement('button'); minus.type = 'button'; minus.className = 'step'; minus.textContent = '\u2212'; minus.setAttribute('aria-label', 'Lower ' + c.name + ' by 0.1');\n    const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'step'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Raise ' + c.name + ' by 0.1');\n    const r = document.createElement('input'); r.type = 'range'; r.id = id; r.min = '0'; r.max = '10'; r.step = '0.1';\n    ctl.append(minus, r, plus);\n    const scale = document.createElement('div'); scale.className = 'scale'; scale.innerHTML = '<span>0</span><span>5</span><span>10</span>';\n    row.append(n, val, ctl, scale);\n    crit.append(row);\n    rows[c.key] = { row, val, r };\n    const setVal = tenths => {\n      ui.draft[c.key] = tenths;\n      ui.dirty = true;\n      paint();\n    };\n    r.addEventListener('input', () => setVal(Math.round(Number(r.value) * 10)));\n    minus.addEventListener('click', () => setVal(Math.max(0, (ui.draft[c.key] ?? 50) - 1)));\n    plus.addEventListener('click', () => setVal(Math.min(100, (ui.draft[c.key] ?? 50) + 1)));\n    if (ro) { r.disabled = true; minus.disabled = true; plus.disabled = true; }\n  }\n  panel.append(crit);\n\n  const total = document.createElement('div'); total.className = 'total';\n  const tl = document.createElement('span'); tl.textContent = 'Your mark for this entry, the average of the four';\n  const tv = document.createElement('b');\n  total.append(tl, tv);\n  panel.append(total);\n\n  const cw = document.createElement('div'); cw.className = 'comment';\n  const cl = document.createElement('label'); cl.htmlFor = 'cmt'; cl.textContent = 'Comment for the entrant';\n  const ta = document.createElement('textarea'); ta.id = 'cmt'; ta.maxLength = 3000; ta.value = ui.draft.comment || '';\n  ta.placeholder = 'What went well, and what to work on next. The entrant reads this.';\n  const cnt = document.createElement('div'); cnt.className = 'count';\n  ta.addEventListener('input', () => { ui.draft.comment = ta.value; ui.dirty = true; cnt.textContent = ta.value.length + ' / 3000'; });\n  cnt.textContent = ta.value.length + ' / 3000';\n  if (ro) ta.readOnly = true;\n  cw.append(cl, ta, cnt);\n  panel.append(cw);\n\n  const msg = document.createElement('p'); msg.className = 'msg'; msg.setAttribute('role', 'status'); msg.hidden = true;\n  const actions = document.createElement('div'); actions.className = 'actions';\n  if (!ro) {\n    if (!sc.submitted) {\n      const d = document.createElement('button'); d.type = 'button'; d.className = 'btn ghost'; d.textContent = 'Save draft';\n      d.addEventListener('click', () => save(false, msg));\n      actions.append(d);\n    }\n    const s = document.createElement('button'); s.type = 'button'; s.className = 'btn'; s.id = 'submitbtn';\n    s.textContent = sc.submitted ? 'Save changes' : 'Submit and next';\n    s.addEventListener('click', () => save(true, msg));\n    actions.append(s);\n  }\n  if (!ro) {\n    const cf = document.createElement('button'); cf.type = 'button'; cf.className = 'btn ghost'; cf.style.marginRight = 'auto';\n    cf.textContent = 'I know this entrant';\n    cf.title = 'Declare a conflict of interest, for example if the entrant is your pupil';\n    cf.addEventListener('click', () => recuse(e, true));\n    actions.prepend(cf);\n  }\n  panel.append(msg, actions);\n\n  function paint() {\n    let all = true, sum = 0;\n    for (const c of data.criteria) {\n      const t = ui.draft[c.key];\n      const { row, val, r } = rows[c.key];\n      if (t === null || t === undefined) { all = false; row.classList.add('unset'); val.textContent = '\u2013'; r.value = '5'; r.style.setProperty('--p', '50%'); }\n      else { row.classList.remove('unset'); val.textContent = (t / 10).toFixed(1); r.value = (t / 10).toFixed(1); r.style.setProperty('--p', t + '%'); sum += t; }\n    }\n    tv.innerHTML = '';\n    tv.append(document.createTextNode(all ? (sum / 40).toFixed(2) : '\u2013'));\n    const sm = document.createElement('small'); sm.textContent = '/ 10'; tv.append(sm);\n  }\n  paint();\n}\n\nasync function recuse(e, on) {\n  if (on && !confirm('Declare a conflict of interest for ' + e.code + '? Do this if the entrant is your pupil or you know who they are. You will not mark this entry; the other jurors will.')) return;\n  try {\n    await call('/api/jury/recuse', { entry_id: e.id, recused: on });\n    Object.assign(e.score, { recused: on, submitted: false, sound: null, technique: null, musicianship: null, artistry: null, comment: '' });\n    ui.dirty = false;\n    if (on) {\n      const next = inGroup(ui.group).find(x => !isDone(x));\n      if (next) ui.entryId = next.id;\n      else {\n        const g = groupKeys().find(k => inGroup(k).some(x => !isDone(x)));\n        if (g) { ui.group = g; ui.entryId = firstOpen(g); }\n      }\n    }\n    render();\n  } catch (err) { alert(err.message); }\n}\n\nasync function save(submit, msg) {\n  if (ui.busy) return;\n  const e = data.entries.find(x => x.id === ui.entryId);\n  if (!e) return;\n  const d = ui.draft;\n  msg.hidden = true; msg.className = 'msg';\n  if (submit) {\n    if (data.criteria.some(c => d[c.key] === null || d[c.key] === undefined)) { msg.textContent = 'Please set all four marks before you submit.'; msg.classList.add('err'); msg.hidden = false; return; }\n    if (String(d.comment || '').trim().length < 10) { msg.textContent = 'Please write a comment for the entrant before you submit.'; msg.classList.add('err'); msg.hidden = false; return; }\n  }\n  ui.busy = true;\n  try {\n    const body = { entry_id: e.id, comment: d.comment || '', submit };\n    for (const c of data.criteria) body[c.key] = d[c.key] === null || d[c.key] === undefined ? null : d[c.key] / 10;\n    await call('/api/jury/score', body);\n    Object.assign(e.score, { sound: d.sound, technique: d.technique, musicianship: d.musicianship, artistry: d.artistry, comment: (d.comment || '').trim(), submitted: submit });\n    ui.dirty = false;\n    if (submit) {\n      const list = inGroup(ui.group);\n      const idx = list.findIndex(x => x.id === e.id);\n      const next = list.slice(idx + 1).concat(list.slice(0, idx)).find(x => !isDone(x));\n      if (next) ui.entryId = next.id;\n      else {\n        const g = groupKeys().find(k => inGroup(k).some(x => !isDone(x)));\n        if (g) { ui.group = g; ui.entryId = firstOpen(g); }\n      }\n      render();\n      if (data.entries.every(isDone)) {\n        $('panel').innerHTML = '<div class=\"empty\"><h2 class=\"cond\">All submitted</h2><p>Thank you. Every entry in your list has your marks and comments. You can still open any entry and change it until judging closes.</p></div>';\n      }\n    } else {\n      render();\n      const m2 = document.querySelector('#panel .msg');\n      if (m2) { m2.textContent = 'Draft saved.'; m2.className = 'msg ok'; m2.hidden = false; }\n    }\n  } catch (err) {\n    msg.textContent = err.message; msg.classList.add('err'); msg.hidden = false;\n  } finally { ui.busy = false; }\n}\n\nwindow.addEventListener('beforeunload', ev => { if (ui.dirty) { ev.preventDefault(); ev.returnValue = ''; } });\nload().catch(() => showLogin());\n}\n</script>\n</body>\n</html>\n";
const ADMIN_HTML = "<!doctype html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Organiser \u00b7 British Woodwind Music Competition</title>\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0e0e'/%3E%3Ctext x='32' y='48' font-family='Impact,sans-serif' font-size='42' text-anchor='middle' fill='%23f5a300'%3EB%3C/text%3E%3C/svg%3E\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:dark;--bg:#0e0e0e;--bg2:#161616;--bg3:#1e1e1e;--fg:#d6d6d6;--dim:#8d8d8d;--line:#2b2b2b;--hi:#f2f2f2;--acc:#f5a300;--ok:#6fcf8e;--bad:#ff8a7a}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;-webkit-font-smoothing:antialiased}\na{color:var(--acc)}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.pad{padding-left:max(clamp(16px,3vw,40px),env(safe-area-inset-left,0px));padding-right:max(clamp(16px,3vw,40px),env(safe-area-inset-right,0px))}\n.cond{font-family:Anton,Impact,\"Arial Narrow\",sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:.005em}\n.acc{color:var(--acc)}\n.small{font-size:13px;color:var(--dim)}\n.strip{border-top:3px solid var(--acc);background:var(--bg2);border-bottom:1px solid var(--line);font-size:13px;color:var(--dim);text-align:center;padding-block:9px}\n.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:16px;padding-bottom:16px;border-bottom:1px solid var(--line)}\n.word{font-family:Anton,Impact,sans-serif;text-transform:uppercase;font-size:18px;line-height:.95;color:var(--fg);text-decoration:none}\n.word span{color:var(--acc)}\n.who{display:flex;align-items:center;gap:14px;font-size:14px;color:var(--dim)}\n.who b{color:var(--hi);font-weight:500}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--acc);background:var(--acc);color:#0e0e0e;font-weight:500;font-size:14px;cursor:pointer;text-decoration:none}\n.btn:hover{background:var(--hi);border-color:var(--hi)}\n.btn:disabled{opacity:.45;cursor:not-allowed}\n.btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}\n.btn.ghost:hover{border-color:var(--acc);color:var(--acc)}\n.btn.sm{min-height:34px;padding:0 14px;font-size:13px}\n.btn.danger{background:transparent;color:var(--bad);border-color:#5a2a25}\nlabel{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}\ninput[type=text],input[type=password],select,textarea{width:100%;min-height:46px;padding:10px 14px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;font-size:16px;color:var(--hi)}\ntextarea{min-height:140px;resize:vertical;line-height:1.5}\ninput:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n.msg{font-size:14px;margin:10px 0 0}\n.msg.err{color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.login{max-width:440px;margin:clamp(40px,10vh,110px) auto;padding:32px;border:1px solid var(--line);background:var(--bg2)}\n.login h1{margin:0 0 26px;font-size:64px;color:var(--fg)}\n.login form{display:grid;gap:14px}\n.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--dim);white-space:nowrap}\n.pill.done{border-color:#2f5a3d;color:var(--ok)}\n.pill.draft{border-color:#5a4a1f;color:var(--acc)}\n.label{font-size:13px;color:var(--dim);margin:0 0 6px}\n.label b{color:var(--acc);font-weight:500;margin-right:10px}\n[hidden]{display:none!important}\n\n.head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;padding-top:30px;padding-bottom:20px}\n.head h1{margin:0;font-size:clamp(44px,6vw,76px);color:var(--fg)}\n.lock{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:14px}\n.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);overflow-x:auto}\n.tabs button{background:none;border:0;border-bottom:3px solid transparent;padding:12px 16px;min-height:48px;cursor:pointer;color:var(--dim);font-size:15px;white-space:nowrap}\n.tabs button[aria-selected=true]{color:var(--hi);border-bottom-color:var(--acc)}\n.view{padding-top:26px;padding-bottom:60px}\n.grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:32px;align-items:start}\n.box{border:1px solid var(--line);background:var(--bg2);border-radius:12px;padding:22px}\n.box h2{margin:0 0 14px;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:26px;color:var(--hi)}\n.form{display:grid;gap:12px}\n.codebox{margin-top:16px;padding:16px;border:1px solid #5a4a1f;background:#1d1708;border-radius:10px}\n.codebox b{display:block;font-family:Anton,Impact,sans-serif;font-weight:400;font-size:40px;letter-spacing:.06em;color:var(--acc);margin:4px 0}\n.codebox p{margin:0;font-size:13px;color:var(--fg)}\n.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}\ntable{width:100%;border-collapse:collapse;font-size:14px}\nth{text-align:left;font-weight:500;color:var(--dim);font-size:12px;padding:12px 14px;border-bottom:1px solid var(--line);white-space:nowrap}\ntd{padding:10px 14px;border-bottom:1px solid var(--line);vertical-align:middle}\ntr:last-child td{border-bottom:0}\ntd.num,th.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}\ntd.act{white-space:nowrap;text-align:right}\ntd.act .btn{margin-left:6px}\n.award{font-weight:500;color:var(--hi)}\n.award.first{color:var(--acc)}\n.bar{height:6px;background:var(--line);border-radius:3px;overflow:hidden;min-width:80px}\n.bar i{display:block;height:100%;background:var(--acc)}\n.prog{display:flex;align-items:center;gap:10px;white-space:nowrap}\n.tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}\n.tools select{width:auto;min-width:160px}\n.hint{font-size:13px;color:var(--dim);margin:0 0 10px}\n.empty{padding:28px;color:var(--dim);text-align:center}\n@media(max-width:860px){.grid2{grid-template-columns:minmax(0,1fr)}}\n</style>\n</head>\n<body>\n<div class=\"strip pad\">Organiser panel. Entrants' names are never stored here: jurors see entry numbers only.</div>\n<header class=\"top pad\">\n<a class=\"word\" href=\"/admin\">British Woodwind<br><span>Music Competition</span></a>\n<div class=\"who\"><button class=\"btn ghost sm\" id=\"logout\" type=\"button\" hidden>Log out</button></div>\n</header>\n\n<main>\n<section class=\"login\" id=\"login\" hidden>\n<h1 class=\"cond\">Organiser<br><span class=\"acc\">panel</span></h1>\n<form id=\"lf\" novalidate>\n<div><label for=\"pw\">Password</label><input id=\"pw\" type=\"password\" autocomplete=\"current-password\" required></div>\n<button class=\"btn\" type=\"submit\">Log in</button>\n<p class=\"msg err\" id=\"lerr\" role=\"alert\" hidden></p>\n</form>\n</section>\n\n<section id=\"app\" hidden>\n<div class=\"head pad\">\n<div><p class=\"label\"><b>Organiser</b>First edition</p><h1 class=\"cond\">Judging</h1></div>\n<div class=\"lock\"><label for=\"deadline\" style=\"margin:0\">Jury deadline</label><input id=\"deadline\" type=\"date\" style=\"width:auto;min-height:38px;padding:4px 10px\"><button class=\"btn ghost sm\" id=\"deadlinebtn\" type=\"button\">Save date</button><span id=\"lockstate\"></span><button class=\"btn ghost sm\" id=\"lockbtn\" type=\"button\"></button></div>\n</div>\n<nav class=\"tabs pad\" role=\"tablist\">\n<button type=\"button\" role=\"tab\" data-tab=\"jurors\" aria-selected=\"true\">Jurors</button>\n<button type=\"button\" role=\"tab\" data-tab=\"entries\" aria-selected=\"false\">Entries</button>\n<button type=\"button\" role=\"tab\" data-tab=\"results\" aria-selected=\"false\">Results</button>\n</nav>\n\n<div class=\"view pad\" id=\"v-jurors\">\n<div class=\"grid2\">\n<div class=\"box\">\n<h2>Add a juror</h2>\n<form class=\"form\" id=\"jf\" novalidate>\n<div><label for=\"jname\">Name</label><input id=\"jname\" type=\"text\" maxlength=\"80\" placeholder=\"Full name\" required></div>\n<div><label for=\"jlabel\">Label shown on reports</label><input id=\"jlabel\" type=\"text\" maxlength=\"40\" value=\"Juror A\" required></div>\n<div><label for=\"jinst\">Instrument</label><select id=\"jinst\"></select></div>\n<button class=\"btn\" type=\"submit\">Add juror</button>\n<p class=\"msg\" id=\"jmsg\" role=\"status\" hidden></p>\n</form>\n<div class=\"codebox\" id=\"codebox\" hidden>\n<p id=\"codefor\"></p>\n<b id=\"codeval\"></b>\n<p>Send this code to the juror with the link to the jury room. It is shown only once. If it is lost, make a new one.</p>\n</div>\n</div>\n<div>\n<div class=\"scroll\"><table><thead><tr><th>Label</th><th>Name</th><th>Instrument</th><th>Marked</th><th></th></tr></thead><tbody id=\"jrows\"></tbody></table></div>\n</div>\n</div>\n</div>\n\n<div class=\"view pad\" id=\"v-entries\" hidden>\n<div class=\"grid2\">\n<div class=\"box\">\n<h2>Add entries</h2>\n<p class=\"hint\">Copy these columns from the Entries sheet and paste them here, one entry per line: Entry ID, Instrument, Group, Programme, Video link. Entrants' names stay in the sheet. An Entry ID that already exists is updated.</p>\n<form class=\"form\" id=\"ef\" novalidate>\n<div><label for=\"paste\">Rows to add</label><textarea id=\"paste\" spellcheck=\"false\" placeholder=\"SAX-B-014&#9;Saxophone&#9;B&#9;Glazunov, Concerto (opening section)&#9;https://youtu.be/...\"></textarea></div>\n<button class=\"btn\" type=\"submit\">Add entries</button>\n<p class=\"msg\" id=\"emsg\" role=\"status\" hidden></p>\n</form>\n</div>\n<div>\n<div class=\"tools\"><label for=\"efilter\" style=\"margin:0\">Show</label><select id=\"efilter\"></select><span class=\"small\" id=\"ecount\"></span></div>\n<div class=\"scroll\"><table><thead><tr><th>Entry ID</th><th>Instrument</th><th>Group</th><th>Video</th><th>Marked</th><th></th></tr></thead><tbody id=\"erows\"></tbody></table></div>\n</div>\n</div>\n</div>\n\n<div class=\"view pad\" id=\"v-results\" hidden>\n<div class=\"tools\">\n<label for=\"rfilter\" style=\"margin:0\">Show</label><select id=\"rfilter\"></select>\n<a class=\"btn ghost sm\" href=\"/api/admin/export?type=results\">Download results (CSV)</a>\n<a class=\"btn ghost sm\" href=\"/api/admin/export?type=scores\">Download all marks and comments (CSV)</a>\n</div>\n<p class=\"hint\">A juror who knows an entrant, for example their own pupil, declares a conflict and does not mark that entry; its average comes from the other jurors. Each juror's mark is the average of four criteria out of 10. The result is the average of the jurors' marks. Awards go by points: 9.0 and above First Prize, 8.0 Second, 7.0 Third, 6.0 Diploma, below 6.0 Certificate of Participation.</p>\n<div class=\"scroll\"><table><thead><tr><th>Entry ID</th><th>Instrument</th><th>Group</th><th class=\"num\">Jurors</th><th class=\"num\">Average /10</th><th>Award</th><th class=\"num\">Sound</th><th class=\"num\">Technique</th><th class=\"num\">Musicianship</th><th class=\"num\">Artistry</th></tr></thead><tbody id=\"rrows\"></tbody></table></div>\n</div>\n</section>\n</main>\n\n<script>\n{\nconst $ = id => document.getElementById(id);\nlet st = null;\nlet tab = 'jurors';\n\nasync function call(path, body) {\n  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});\n  let j = {};\n  try { j = await r.json(); } catch {}\n  if (r.status === 401 && path !== '/api/admin/login') { showLogin(); throw new Error(j.error || 'Please log in.'); }\n  if (!r.ok) throw new Error(j.error || 'Something went wrong.');\n  return j;\n}\nfunction showLogin() { $('app').hidden = true; $('login').hidden = false; $('logout').hidden = true; setTimeout(() => $('pw').focus(), 0); }\nfunction td(text, cls) { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; }\nfunction say(el, text, ok) { el.textContent = text; el.className = 'msg ' + (ok ? 'ok' : 'err'); el.hidden = false; }\n\n$('lf').addEventListener('submit', async e => {\n  e.preventDefault(); $('lerr').hidden = true;\n  try { await call('/api/admin/login', { password: $('pw').value }); $('pw').value = ''; await load(); }\n  catch (err) { $('lerr').textContent = err.message; $('lerr').hidden = false; }\n});\n$('logout').addEventListener('click', async () => { await call('/api/logout', {}).catch(() => {}); showLogin(); });\n\ndocument.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {\n  tab = b.dataset.tab;\n  document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));\n  for (const v of ['jurors', 'entries', 'results']) $('v-' + v).hidden = v !== tab;\n  if (tab === 'results') loadResults();\n}));\n\nasync function load() {\n  st = await call('/api/admin/state');\n  $('login').hidden = true; $('app').hidden = false; $('logout').hidden = false;\n  if (!$('jinst').options.length) {\n    for (const i of st.instruments) $('jinst').add(new Option(i, i));\n    for (const sel of ['efilter', 'rfilter']) { $(sel).add(new Option('All instruments', '')); for (const i of st.instruments) $(sel).add(new Option(i, i)); }\n  }\n  $('lockstate').textContent = st.locked ? 'Judging is closed: marks are frozen.' : 'Judging is open: jurors can mark and change marks.';\n  $('lockbtn').textContent = st.locked ? 'Reopen judging' : 'Close judging';\n  $('deadline').value = st.deadline || '';\n  renderJurors(); renderEntries();\n  if (tab === 'results') loadResults();\n}\n\n$('deadlinebtn').addEventListener('click', async () => {\n  try { await call('/api/admin/deadline', { deadline: $('deadline').value }); await load(); $('deadlinebtn').textContent = 'Saved'; setTimeout(() => $('deadlinebtn').textContent = 'Save date', 1500); }\n  catch (err) { alert(err.message); }\n});\n$('lockbtn').addEventListener('click', async () => {\n  if (!st.locked && !confirm('Close judging? Jurors will no longer be able to change their marks.')) return;\n  await call('/api/admin/lock', { locked: !st.locked }); await load();\n});\n\nfunction renderJurors() {\n  const tb = $('jrows'); tb.innerHTML = '';\n  if (!st.jurors.length) { const r = tb.insertRow(); const c = td('No jurors yet. Add the first one on the left.', 'empty'); c.colSpan = 5; r.append(c); return; }\n  for (const j of st.jurors) {\n    const r = document.createElement('tr');\n    r.append(td(j.label), td(j.name), td(j.instrument));\n    const p = document.createElement('td'); const w = document.createElement('div'); w.className = 'prog';\n    const bar = document.createElement('div'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = j.total ? (j.done / j.total * 100) + '%' : '0'; bar.append(i);\n    const t = document.createElement('span'); t.textContent = j.done + ' of ' + j.total + (j.recused ? ' (' + j.recused + ' conflict' + (j.recused > 1 ? 's' : '') + ')' : ''); w.append(bar, t); p.append(w); r.append(p);\n    const a = document.createElement('td'); a.className = 'act';\n    const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'btn ghost sm'; nb.textContent = 'New code';\n    nb.addEventListener('click', async () => {\n      if (!confirm('Make a new code for ' + j.name + '? The old code stops working.')) return;\n      const res = await call('/api/admin/jurors/reset', { id: j.id }); showCode(res.name, res.code);\n    });\n    const db = document.createElement('button'); db.type = 'button'; db.className = 'btn danger sm'; db.textContent = 'Remove';\n    db.addEventListener('click', async () => {\n      if (!confirm('Remove ' + j.name + ' and delete all their marks? This cannot be undone.')) return;\n      await call('/api/admin/jurors/delete', { id: j.id }); await load();\n    });\n    a.append(nb, db); r.append(a); tb.append(r);\n  }\n}\nfunction showCode(name, code) {\n  $('codefor').textContent = 'Access code for ' + name;\n  $('codeval').textContent = code;\n  $('codebox').hidden = false;\n  $('codebox').scrollIntoView({ block: 'nearest' });\n}\n$('jf').addEventListener('submit', async e => {\n  e.preventDefault(); $('jmsg').hidden = true;\n  try {\n    const res = await call('/api/admin/jurors', { name: $('jname').value, label: $('jlabel').value, instrument: $('jinst').value });\n    showCode(res.name, res.code);\n    $('jname').value = '';\n    const m = $('jlabel').value.match(/^(.*?)([A-Y])$/);\n    if (m) $('jlabel').value = m[1] + String.fromCharCode(m[2].charCodeAt(0) + 1);\n    await load();\n  } catch (err) { say($('jmsg'), err.message); }\n});\n\nfunction renderEntries() {\n  const f = $('efilter').value;\n  const list = st.entries.filter(e => !f || e.instrument === f);\n  $('ecount').textContent = list.length + (list.length === 1 ? ' entry' : ' entries');\n  const tb = $('erows'); tb.innerHTML = '';\n  if (!list.length) { const r = tb.insertRow(); const c = td('No entries yet.', 'empty'); c.colSpan = 6; r.append(c); return; }\n  for (const e of list) {\n    const r = document.createElement('tr');\n    r.append(td(e.code), td(e.instrument), td(e.age_group));\n    const v = document.createElement('td');\n    if (e.video_url) { const a = document.createElement('a'); a.href = e.video_url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open'; v.append(a); } else v.textContent = '\u2013';\n    r.append(v, td(e.done + ' of ' + (e.jurors - e.recused) + (e.recused ? ' \u00b7 ' + e.recused + ' conflict' : '')));\n    const a = document.createElement('td'); a.className = 'act';\n    const db = document.createElement('button'); db.type = 'button'; db.className = 'btn danger sm'; db.textContent = 'Remove';\n    db.addEventListener('click', async () => {\n      if (!confirm('Remove entry ' + e.code + ' and all its marks? This cannot be undone.')) return;\n      await call('/api/admin/entries/delete', { id: e.id }); await load();\n    });\n    a.append(db); r.append(a); tb.append(r);\n  }\n}\n$('efilter').addEventListener('change', renderEntries);\n\n$('ef').addEventListener('submit', async e => {\n  e.preventDefault(); $('emsg').hidden = true;\n  const lines = $('paste').value.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);\n  const rows = [];\n  for (const l of lines) {\n    const p = (l.includes('\\t') ? l.split('\\t') : l.split(/\\s*;\\s*/)).map(x => x.trim());\n    if (/^entry id$/i.test(p[0])) continue;\n    rows.push({ code: p[0], instrument: p[1], group: p[2], programme: p[3] || '', video: p[4] || '' });\n  }\n  if (!rows.length) return say($('emsg'), 'Paste at least one row first.');\n  try {\n    const res = await call('/api/admin/entries', { rows });\n    let text = res.saved + (res.saved === 1 ? ' entry saved.' : ' entries saved.');\n    if (res.errors.length) text += ' Not saved: ' + res.errors.map(x => 'line ' + x.line + ' (' + x.error + ')').join('; ');\n    say($('emsg'), text, !res.errors.length);\n    if (!res.errors.length) $('paste').value = '';\n    await load();\n  } catch (err) { say($('emsg'), err.message); }\n});\n\nasync function loadResults() {\n  const res = await call('/api/admin/results');\n  const f = $('rfilter').value;\n  const tb = $('rrows'); tb.innerHTML = '';\n  const list = res.results.filter(r => !f || r.instrument === f);\n  if (!list.length) { const r = tb.insertRow(); const c = td('No entries yet.', 'empty'); c.colSpan = 10; r.append(c); return; }\n  const fmt = n => n === null ? '\u2013' : n.toFixed(2);\n  for (const x of list) {\n    const r = document.createElement('tr');\n    r.append(td(x.code), td(x.instrument), td(x.group), td(x.submitted + ' of ' + x.jurors + (x.recused ? ' \u00b7 ' + x.recused + ' conflict' : ''), 'num'), td(fmt(x.average), 'num'));\n    const a = td(x.award || 'Awaiting marks', 'award' + (x.award === 'Laureate, First Prize' ? ' first' : ''));\n    r.append(a, td(fmt(x.sound), 'num'), td(fmt(x.technique), 'num'), td(fmt(x.musicianship), 'num'), td(fmt(x.artistry), 'num'));\n    tb.append(r);\n  }\n}\n$('rfilter').addEventListener('change', loadResults);\n\nload().catch(() => showLogin());\n}\n</script>\n</body>\n</html>\n";

const INSTRUMENTS = ['Saxophone', 'Flute', 'Clarinet'];
const GROUPS = { A: '12 and under', B: '13 to 15', C: '16 to 19', D: '20 and over' };
const CRIT = ['sound', 'technique', 'musicianship', 'artistry'];
const CRIT_NAMES = { sound: 'Sound and intonation', technique: 'Technique', musicianship: 'Musicianship and style', artistry: 'Artistry' };
const AWARDS = [[9, 'Laureate, First Prize'], [8, 'Laureate, Second Prize'], [7, 'Laureate, Third Prize'], [6, 'Diploma'], [0, 'Certificate of Participation']];
const SESSION_HOURS = 12;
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
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (!local && (url.protocol === 'http:' || request.headers.get('x-forwarded-proto') === 'http')) {
      return Response.redirect('https://' + url.host + url.pathname + url.search, 301);
    }
    try {
      if (url.pathname === '/jury' || url.pathname === '/jury/') return page(JURY_HTML);
      if (url.pathname === '/admin' || url.pathname === '/admin/') return page(ADMIN_HTML);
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
      return json({ locked: await isLocked(env), deadline: await getDeadline(env), instruments: INSTRUMENTS, groups: GROUPS, jurors, entries });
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
      await DB.batch([DB.prepare('DELETE FROM scores WHERE entry_id = ?').bind(id), DB.prepare('DELETE FROM entries WHERE id = ?').bind(id)]);
      return json({ ok: true });
    }

    if (path === '/api/admin/lock' && method === 'POST') {
      await DB.prepare("INSERT INTO settings (key, value) VALUES ('locked', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(body.locked ? '1' : '0').run();
      return json({ ok: true, locked: !!body.locked });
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
