(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clean = s => (s || '').replace(/\s+/g, ' ').trim();
const onView = (el, fn, margin = '0px') => { const o = new IntersectionObserver(e => e.forEach(x => fn(x.isIntersecting, o)), { rootMargin: margin }); o.observe(el); };

/* ---------- navigation ---------- */
const menu = $('#menu'), nav = $('#nav');
menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
nav.onclick = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); };
const navLinks = $$('#nav a');
$$('main section[id]:not(#you)').forEach(s => onView(s, on => { if (on && navLinks.some(a => a.hash === '#' + s.id)) { navLinks.forEach(a => a.classList.toggle('on', a.hash === '#' + s.id)); dispatchEvent(new CustomEvent('stop', { detail: s })); } }, '-45% 0px -50% 0px'));
if (!calm) $$('h2').forEach(h => { h.classList.add('raw'); onView(h, (on, o) => { if (on) { setTimeout(() => h.classList.remove('raw'), 250); o.disconnect(); } }, '0px 0px -15% 0px'); });

/* ---------- live scraper ---------- */
const KINDS = {
  '.job': { Company: e => $('.org', e).textContent, Role: e => $('.role', e).textContent, When: e => $('.when', e).textContent },
  '.cert': { Certificate: e => $('.name', e).textContent, Issuer: e => $('.by', e).textContent, Date: e => $('time', e).textContent },
  '.project': { Project: e => $('h3', e).textContent, About: e => $('p', e).textContent, Link: e => $('a', e).getAttribute('href') },
  '.service': { Service: e => $('strong', e).textContent, About: e => $('span', e).textContent, Result: e => e.dataset.get },
  '.tool': { Tool: e => e.textContent, Letters: e => String(e.textContent.length) }
};
const FREE = { Tag: e => e.tagName.toLowerCase(), Text: e => clean(e.textContent || e.alt).slice(0, 140), Link: e => e.getAttribute('href') || e.getAttribute('src') || '' };
const input = $('#selector'), status = $('#runStatus'), tbox = $('#tablebox'), map = $('#minimap');
let data = { cols: [], rows: [], els: [] }, runId = 0, picked = [];

const inPage = e => $('#main').contains(e) && !e.closest('#tablebox') && e.id !== 'swarm';
let blocks = [], pageH = 1;
function measure() {
  pageH = root.scrollHeight; const sy = scrollY, vw = root.clientWidth;
  const rect = e => { const r = e.getBoundingClientRect(); return { x: r.left / vw, y: (r.top + sy) / pageH, w: r.width / vw, h: r.height / pageH }; };
  blocks = [...$$('main section.light').map(e => ({ ...rect(e), c: 'rgba(99,221,240,.08)' })), ...$$('main h1,main h2,main h3,main p,main summary,main li,main img,main svg,main .cert,main form,main table').filter(inPage).map(e => ({ ...rect(e), c: 'rgba(140,190,200,.42)' }))];
  return rect;
}
function drawMap(hits = [], beam = -1) {
  const r = map.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height; if (!w) return;
  if (map.width !== Math.round(w * d) || map.height !== Math.round(h * d)) { map.width = Math.round(w * d); map.height = Math.round(h * d); }
  const x = map.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
  blocks.forEach(b => { x.fillStyle = b.c; x.fillRect(b.x * w, b.y * h, b.w * w, Math.max(1, b.h * h - .5)); });
  hits.forEach(b => { if (beam >= 0 && b.y > beam) return; x.fillStyle = '#FF7A2E'; x.fillRect(b.x * w - 1, b.y * h - 1, Math.max(5, b.w * w + 2), Math.max(3, b.h * h)); });
  if (beam >= 0) { const g = x.createLinearGradient(0, beam * h - 40, 0, beam * h); g.addColorStop(0, 'rgba(10,117,144,0)'); g.addColorStop(1, 'rgba(10,150,185,.6)'); x.fillStyle = g; x.fillRect(0, beam * h - 40, w, 40); x.fillStyle = '#FFD65E'; x.fillRect(0, beam * h - 1, w, 2.5); }
}
function tableFor(cols) { tbox.innerHTML = ''; const t = document.createElement('table'), hr = t.createTHead().insertRow(); cols.forEach(c => { const th = document.createElement('th'); th.textContent = c; hr.append(th); }); t.createTBody(); tbox.append(t); return t.tBodies[0]; }
function addRow(body, vals, el) { const tr = body.insertRow(); vals.forEach(v => tr.insertCell().textContent = v); if (el) { tr.className = 'jump'; tr.title = 'Show this on the page'; tr.tabIndex = 0; tr.onclick = () => reveal(el); tr.onkeydown = e => { if (e.key === 'Enter') reveal(el); }; } return tr; }
function reveal(el) { el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 2600); }
const count = n => { $('#rowCount').textContent = n + (n === 1 ? ' row' : ' rows'); $('#csvBtn').disabled = !n; };

function scrape(sel) {
  sel = sel.trim().replace(/^["']|["']$/g, ''); const id = ++runId; let els;
  $$('.targets button').forEach(b => b.classList.toggle('on', b.dataset.sel === sel));
  try { els = $$(sel).filter(inPage); } catch { status.textContent = "That isn't a valid CSS selector. Try h2 or .cert"; return; }
  if (!sel || !els.length) { status.textContent = 'Nothing on this page matches. Try h2, img or .cert'; return; }
  els = els.slice(0, 200); picked = [];
  const f = KINDS[sel] || FREE, cols = Object.keys(f), rows = els.map(e => cols.map(c => clean(f[c](e))));
  data = { cols, rows, els };
  const body = tableFor(cols), rect = measure(), hits = els.map(rect);
  const done = () => { status.textContent = `Found ${els.length}. Click a row to see it on the page.`; count(rows.length); drawMap(hits); tbox.scrollTop = 0; };
  if (calm) { rows.forEach((r, i) => addRow(body, r, els[i])); return done(); }
  status.textContent = 'Reading the page…'; count(0);
  const order = hits.map((h, i) => i).sort((a, b) => hits[a].y - hits[b].y); let n = 0; const t0 = performance.now(), dur = 1900;
  (function step(now) {
    if (id !== runId) return;
    const b = Math.min(1, Math.max(0, now - t0) / dur); drawMap(hits, b);
    while (n < order.length && hits[order[n]].y <= b) {
      const i = order[n], tr = addRow(body, rows[i], els[i]);
      if (n < 26) fly(rows[i][KINDS[sel] ? 0 : 1] || rows[i][0], hits[i], tr); n++;
      tbox.scrollTop = 1e6;
    }
    $('#rowCount').textContent = n + ' rows';
    if (b < 1) requestAnimationFrame(step); else done();
  })(t0);
}
function fly(text, h, tr) {
  const m = map.getBoundingClientRect(), r = tr.getBoundingClientRect(), b = tbox.getBoundingClientRect(), c = document.createElement('span');
  c.className = 'fly'; c.textContent = text; document.body.append(c);
  const x0 = m.left + h.x * m.width, y0 = m.top + h.y * m.height, x1 = r.left + 8, y1 = Math.min(r.top + 6, b.bottom - 30);
  tr.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], 620);
  c.animate([{ transform: `translate(${x0}px,${y0}px) scale(.3)`, opacity: .4 }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 46}px) scale(1.1)`, opacity: 1, offset: .5 }, { transform: `translate(${x1}px,${y1}px)`, opacity: 1 }], { duration: 600, easing: 'ease-in-out' }).onfinish = () => c.remove();
}
$('#scrapeForm').onsubmit = e => { e.preventDefault(); scrape(input.value); };
$$('.targets button').forEach(b => b.onclick = () => { input.value = b.dataset.sel; scrape(b.dataset.sel); });
$('#csvBtn').onclick = () => {
  const q = v => { v = /^[=+\-@]/.test(v) ? "'" + v : v; return `"${v.replace(/"/g, '""')}"`; };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [data.cols, ...data.rows].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = 'dhruv-singh-scraped.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
onView($('#scrape'), (on) => { if (on && !data.rows.length) { measure(); drawMap(); } });
onView($('.lab'), (on, o) => { if (on) { o.disconnect(); if (!data.rows.length) scrape('.job'); } }, '0px 0px -45% 0px');
addEventListener('resize', () => { if ($('#scrape').getBoundingClientRect().bottom > 0) { const r = measure(); drawMap(data.els.map(r)); } });

/* ---------- inspect mode ---------- */
const iBtn = $('#inspectBtn'), box = $('#box'), tray = $('#tray'), [bm, bp, bc, bl] = box.children;
let inspecting = false;
window.outlineNode = (e, v = true) => { if (v) outline(e); else if (!inspecting) box.hidden = true; };
function setInspect(v) { inspecting = v; root.classList.toggle('inspecting', v); iBtn.setAttribute('aria-pressed', v); iBtn.textContent = v ? 'Stop inspecting' : 'Inspect this page'; tray.hidden = !v; box.hidden = true; if (v) trayText(); }
const trayText = () => $('#trayText').textContent = picked.length ? `${picked.length} collected.` : 'Point at anything, click to collect it.';
iBtn.onclick = () => setInspect(!inspecting); $('#trayExit').onclick = () => setInspect(false);
$('#trayView').onclick = () => { setInspect(false); $('.lab').scrollIntoView({ block: 'center' }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && inspecting) setInspect(false); });
const nameOf = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].filter(c => !['hit', 'raw', 'on'].includes(c)).map(c => '.' + c).join('');
function outline(e) {
  const r = e.getBoundingClientRect(), s = getComputedStyle(e), n = k => parseFloat(s[k]) || 0, put = (el, l, t, w, h) => el.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`;
  put(bm, r.left - n('marginLeft'), r.top - n('marginTop'), r.width + n('marginLeft') + n('marginRight'), r.height + n('marginTop') + n('marginBottom'));
  put(bp, r.left, r.top, r.width, r.height);
  put(bc, r.left + n('paddingLeft'), r.top + n('paddingTop'), r.width - n('paddingLeft') - n('paddingRight'), r.height - n('paddingTop') - n('paddingBottom'));
  bl.textContent = `${nameOf(e)}  ${Math.round(r.width)} × ${Math.round(r.height)}`;
  const ly = r.top > 100 ? r.top - 32 : Math.min(r.bottom + 6, innerHeight - 40); bl.style.cssText = `left:${Math.max(6, Math.min(r.left, innerWidth - 240))}px;top:${ly}px`; box.hidden = false;
}
document.addEventListener('pointerover', e => { if (inspecting) { if ($('#main').contains(e.target)) outline(e.target); else box.hidden = true; } });
addEventListener('scroll', () => { if (inspecting) box.hidden = true; }, { passive: true });
document.addEventListener('click', e => {
  if (!inspecting || !$('#main').contains(e.target)) return;
  e.preventDefault(); e.stopPropagation(); const el = e.target; outline(el);
  if (!inPage(el) || picked.includes(el)) return;
  picked.push(el); runId++;
  data = { cols: ['Selector', 'Text', 'Link'], els: picked, rows: picked.map(p => [nameOf(p), FREE.Text(p), FREE.Link(p)]) };
  const body = tableFor(data.cols); data.rows.forEach((r, i) => addRow(body, r, picked[i])); count(picked.length); status.textContent = 'Collected by hand with the inspector.'; $$('.targets button').forEach(b => b.classList.remove('on')); trayText();
  const r = measure(); drawMap(picked.map(r));
  if (!calm) bc.animate([{ background: '#FFD65E' }, {}], 450);
}, true);

/* ---------- cleaning bench ---------- */
(function bench() {
  const RAW = [['  cotton shirt', 'asha textiles', '₹420 each'], ['Slim Jeans', 'Asha Textiles  ', '610'], ['COTTON SHIRT ', 'ASHA TEXTILES', '₹420 each'], ['polo t-shirt', 'Shree Garment', 'Rs. 310/-'], ['Kurta Set', 'shree garments', '780'], ['hoodie  ', ' Metro Knits', '₹640'], ['Track Pant', 'metro knits', 'approx 280'], ['FORMAL TROUSER', 'Shree Garments', '520']];
  const on = new Set(), body = $('#sheet tbody'), chart = $('#cityChart'), bars = new Map(), money = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const title = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  const cells = RAW.map(() => { const tr = body.insertRow(); return [0, 1, 2].map(() => tr.insertCell()); });
  function compute() {
    const seen = new Set();
    return RAW.map(r => { let [n, c, p] = r;
      if (on.has('trim')) { n = n.trim(); c = c.trim(); }
      if (on.has('case')) { n = title(n); c = title(c); }
      if (on.has('city') && /garment\s*$/i.test(c)) c = c.replace(/garment/i, '$&s');
      if (on.has('price')) p = p.replace(/[^\d.]/g, '').replace(/^\.|\.$/g, '');
      const k = n + '|' + c, gone = on.has('dupe') && seen.has(k); seen.add(k); return { v: [n, c, p], gone }; });
  }
  function show(td, s, col) { td.textContent = ''; const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); [m[1], m[2], m[3]].forEach((t, i) => { if (!t) return; if (i === 1) td.append(t); else { const e = document.createElement('span'); e.className = 'sp'; e.textContent = t; td.append(e); } }); td.classList.toggle('bad', col === 2 && !/^\d+$/.test(s)); }
  function morph(td, s, col) { if (td.dataset.v === s) return; const first = td.dataset.v === undefined; td.dataset.v = s; if (first || calm) return show(td, s, col);
    td.classList.add('flash'); let k = 0; clearInterval(td.t); td.t = setInterval(() => { k++; if (k > 9) { clearInterval(td.t); show(td, s, col); td.classList.remove('flash'); return; }
      td.textContent = [...s].map((c, i) => i < k / 9 * s.length ? c : '<>/=#&;'[Math.floor(Math.random() * 7)]).join(''); }, 38); }
  function draw() {
    const rows = compute(), g = new Map(); let bad = 0, kept = 0;
    rows.forEach((r, i) => { r.v.forEach((v, c) => morph(cells[i][c], v, c)); cells[i][0].parentNode.classList.toggle('gone', r.gone); if (r.gone) return; kept++;
      if (!/^\d+$/.test(r.v[2])) { bad++; return; } const a = g.get(r.v[1]) || []; a.push(+r.v[2]); g.set(r.v[1], a); });
    const list = [...g].map(([k, a]) => [k, a.reduce((x, y) => x + y, 0) / a.length]).sort((a, b) => b[1] - a[1]);
    bars.forEach((el, k) => { if (!g.has(k)) { el.style.opacity = 0; bars.delete(k); setTimeout(() => el.remove(), 400); } });
    list.forEach(([k, v], i) => { let el = bars.get(k); if (!el) { el = document.createElement('div'); el.className = 'city'; el.innerHTML = '<span class="nm"></span><span class="bar"><i></i><span></span></span>'; $('.nm', el).textContent = k; el.style.transform = `translateY(${i * 44}px)`; chart.append(el); bars.set(k, el); el.offsetWidth; }
      el.style.transform = `translateY(${i * 44}px)`; $('i', el).style.width = v / 800 * 72 + '%'; $('.bar span', el).textContent = money(v); });
    const v = $('#verdict'), places = new Set(list.map(l => l[0].trim().toLowerCase().replace(/garment$/, 'garments'))).size;
    if (bad) v.textContent = `${bad} of ${kept} rates can't be read yet, so they are missing from this chart.`;
    else if (list.length > places) v.textContent = `${list.length} bars for ${places} suppliers. The same supplier is being counted under different spellings.`;
    else if (rows.some((r, i) => !r.gone && rows.some((q, j) => j < i && !q.gone && q.v[0].trim().toLowerCase() === r.v[0].trim().toLowerCase()))) v.textContent = 'Close, but one bill line is entered twice and it is pulling Asha Textiles down.';
    else v.textContent = `Clean. ${kept} items, ${places} suppliers, and an average you can trust.`;
    $$('#fixes [data-fix]').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.fix)));
    $('#fixAll').textContent = on.size === 5 ? 'Make it messy again' : 'Run all five';
  }
  let q = []; const stop = () => { q.forEach(clearTimeout); q = []; };
  $$('#fixes [data-fix]').forEach(b => b.onclick = () => { stop(); on.has(b.dataset.fix) ? on.delete(b.dataset.fix) : on.add(b.dataset.fix); draw(); });
  $('#fixAll').onclick = () => { stop(); if (on.size === 5) { on.clear(); return draw(); } ['trim', 'case', 'city', 'price', 'dupe'].filter(f => !on.has(f)).forEach((f, i) => q.push(setTimeout(() => { on.add(f); draw(); }, calm ? 0 : i * 1000))); };
  draw();
})();

/* ---------- experience timeline ---------- */
(function gantt() {
  const a = +new Date('2023-05-01'), z = +new Date('2025-10-01'), pct = d => (new Date(d) - a) / (z - a) * 100, g = $('#gantt'), ax = $('.axis', g);
  ['2024-01-01', '2025-01-01'].forEach(d => { const s = document.createElement('span'); s.style.left = pct(d) + '%'; s.textContent = d.slice(0, 4); ax.append(s); });
  const s = document.createElement('span'); s.style.left = 0; s.textContent = '2023'; ax.append(s);
  g.style.setProperty('--mo', 100 / 29 + '%');
  $$('.job', g).forEach((j, i) => { const b = $('.track i', j), l = pct(j.dataset.from); b.style.left = l + '%'; b.style.width = pct(j.dataset.to) - l + '%'; b.style.transitionDelay = (6 - i) * .12 + 's'; });
  if (!calm) { g.classList.add('wait'); onView(g, (on, o) => { if (on) { g.classList.remove('wait'); o.disconnect(); } }, '0px 0px -25% 0px'); }
})();

/* ---------- tool network ---------- */
(function graph() {
  const svg = $('#graph'), NS = 'http://www.w3.org/2000/svg', links = { Ozibook: ['BeautifulSoup', 'Selenium', 'Apollo', 'SQL'], 'Edunet Foundation': ['Power BI'], Deloitte: ['Tableau'], 'YBI Foundation': ['Python', 'Machine learning'], 'Prodigy Infotech': ['HTML', 'CSS', 'JavaScript'] };
  const nodes = [], id = {}, add = (n, place) => id[n] || (nodes.push(id[n] = { n, place, x: 0, y: 0, vx: 0, vy: 0, r: place ? 19 : 12 }), id[n]);
  const edges = []; for (const p in links) links[p].forEach(t => edges.push([add(p, 1), add(t)]));
  edges.push([id.Python, id.BeautifulSoup], [id.Python, id.Selenium]);
  let W = 700, H = 620; const size = () => { W = svg.clientWidth || 700; H = svg.clientHeight || 600; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); }; size();
  nodes.forEach((n, i) => { n.x = W / 2 + Math.cos(i * 2.4) * (20 + i * 9); n.y = H / 2 + Math.sin(i * 2.4) * (20 + i * 11); });
  const L = edges.map(([a, b]) => { const l = document.createElementNS(NS, 'line'); svg.append(l); return l; });
  nodes.forEach(n => { const g = document.createElementNS(NS, 'g'), c = document.createElementNS(NS, 'circle'), h = document.createElementNS(NS, 'circle'), t = document.createElementNS(NS, 'text'); h.setAttribute('r', 26); h.setAttribute('fill', 'transparent'); c.setAttribute('r', n.r); c.setAttribute('fill', n.place ? '#FF9E5E' : '#63DDF0'); t.textContent = n.n; t.setAttribute('y', n.r + 18); g.append(h, c, t); svg.append(g); n.g = g;
    g.addEventListener('pointerenter', () => focus(n)); g.addEventListener('pointerleave', () => { if (!drag) focus(null); });
    g.style.touchAction = 'none'; g.addEventListener('pointerdown', e => { if (inspecting) return; drag = n; g.setPointerCapture(e.pointerId); heat = 1; wake(); focus(n); });
    g.addEventListener('pointermove', e => { if (drag !== n) return; const r = svg.getBoundingClientRect(); n.x = e.clientX - r.left; n.y = e.clientY - r.top; heat = Math.max(heat, .5); });
    g.addEventListener('pointerup', () => { drag = null; focus(null); }); g.addEventListener('pointercancel', () => { drag = null; focus(null); }); });
  let drag = null, heat = 1, live = false, vis = false;
  function focus(n) { const near = new Set([n]); edges.forEach(([a, b], i) => { const hit = n && (a === n || b === n); if (hit) near.add(a).add(b); L[i].classList.toggle('lit', !!hit); L[i].classList.toggle('dim', !!n && !hit); }); nodes.forEach(m => m.g.classList.toggle('dim', !!n && !near.has(m))); }
  function tick() {
    const k = Math.min(W, H) / 600;
    for (let i = 0; i < nodes.length; i++) { const a = nodes[i]; a.vx += (W / 2 - a.x) * .006 * heat * (H / W > 1 ? 1.6 : .8); a.vy += (H / 2 - a.y) * .008 * heat;
      for (let j = i + 1; j < nodes.length; j++) { const b = nodes[j]; let dx = a.x - b.x || .1, dy = (a.y - b.y) || .1; const d2 = dx * dx + dy * dy + 60, f = 5200 * k * heat / d2, d = Math.sqrt(d2); dx *= f / d; dy *= f / d; a.vx += dx; a.vy += dy; b.vx -= dx; b.vy -= dy; } }
    edges.forEach(([a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 105 * k) * .05 * heat; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; });
    nodes.forEach(n => { if (n === drag) { n.vx = n.vy = 0; } else { n.x += n.vx *= .8; n.y += n.vy *= .8; } const m = Math.max(24, n.n.length * 4.3 + 6); n.x = Math.max(m, Math.min(W - m, n.x)); n.y = Math.max(30, Math.min(H - 42, n.y)); });
    if (!drag) heat *= .991;
  }
  function paint() { nodes.forEach(n => n.g.setAttribute('transform', `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`)); edges.forEach(([a, b], i) => { L[i].setAttribute('x1', a.x); L[i].setAttribute('y1', a.y); L[i].setAttribute('x2', b.x); L[i].setAttribute('y2', b.y); }); }
  function loop() { tick(); paint(); if (vis && heat > .03) requestAnimationFrame(loop); else live = false; }
  function wake() { if (!live && vis) { live = true; requestAnimationFrame(loop); } }
  if (calm) { for (let i = 0; i < 400; i++) tick(); paint(); }
  onView(svg, on => { vis = on; if (!calm) wake(); }); new ResizeObserver(() => { size(); heat = Math.max(heat, .6); wake(); }).observe(svg);
})();

/* ---------- project illustrations ---------- */
$$('canvas[data-viz]').forEach((cv, ci) => {
  const x = cv.getContext('2d'), R = i => { const v = Math.sin((i + ci * 99) * 91.7) * 9973.13; return v - Math.floor(v); }; let W, H, vis = false;
  const BL = '#63DDF0', OR = '#FF9E5E', YE = '#FFD65E', dot = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const pts = Array.from({ length: 90 }, (_, i) => { const k = i % 2, a = R(i) * 6.28, r = Math.sqrt(R(i + 200)) * .26; return { x: (k ? .67 : .33) + Math.cos(a) * r, y: (k ? .36 : .64) + Math.sin(a) * r, k, w: R(i + 400) }; });
  const V = {
    cancer(t) { const s = t % 7 / 7, a = -1.9 + ease(Math.min(1, s * 1.7)) * 2.45, c = Math.cos(a), n = Math.sin(a), side = p => (p.x - .5) * -n + (p.y - .5) * c > 0;
      pts.forEach(p => { const px = p.x * W, py = p.y * H, got = side(p) ? 0 : 1; dot(px, py, 4.5, got ? OR : BL); if (got !== p.k) { x.strokeStyle = YE; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, 8, 0, 7); x.stroke(); } });
      x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(W / 2 - c * W, H / 2 - n * H); x.lineTo(W / 2 + c * W, H / 2 + n * H); x.stroke(); },
    zomato(t) { const n = 9, s = Math.floor(t / 2.4), f = ease(Math.min(1, t % 2.4 / 1.1)), v = (i, k) => .2 + .72 * R(i * 7 + k * 31), pw = W * .84 / n;
      for (let i = 0; i < n; i++) { const h = (v(i, s) + (v(i, s + 1) - v(i, s)) * f) * H * .78, top = h > H * .6; x.fillStyle = top ? YE : BL; x.fillRect(W * .08 + i * pw + 3, H * .92 - h, pw - 6, h); } },
    person(t) { const n = 5, cw = W / 6, ch = H / 5, hit = [7, 13, 1, 17][Math.floor(t / 3.6) % 4], s = t % 3.6, cur = s < 2.2 ? Math.floor(s / .11) % 20 : hit;
      for (let i = 0; i < 20; i++) { const cx = cw * (.95 + i % n * 1.03), cy = ch * (.72 + Math.floor(i / n) * 1.1), on = i === cur, c = on ? (s >= 2.2 ? YE : BL) : '#2C6070'; dot(cx, cy - ch * .16, ch * .17, c); x.fillStyle = c; x.beginPath(); x.arc(cx, cy + ch * .32, ch * .28, Math.PI, 0); x.fill();
        if (on) { const z = s >= 2.2 ? 1 + .25 * (1 - ease(Math.min(1, (s - 2.2) / .4))) : 1, q = ch * .5 * z; x.strokeStyle = c; x.lineWidth = 2; x.strokeRect(cx - q, cy - q + 1, q * 2, q * 2); } } }
  };
  function frame(now) { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); V[cv.dataset.viz](calm ? 5 : now / 1000); if (vis && !calm) requestAnimationFrame(frame); }
  onView(cv, on => { const w = vis; vis = on; if (on && !w) requestAnimationFrame(frame); });
});

/* ---------- certificates ---------- */
const viewer = $('#viewer'), openView = (src, alt) => { const i = $('img', viewer); i.src = src; i.alt = alt; viewer.showModal(); };
$$('.cert').forEach((c, i) => { const pick = () => { $$('.cert').forEach(o => o.classList.toggle('on', o === c)); $('#certPreview').src = c.getAttribute('href'); }; if (!i) c.classList.add('on'); c.addEventListener('pointerenter', pick); c.addEventListener('focus', pick); c.onclick = e => { e.preventDefault(); openView(c.getAttribute('href'), $('.name', c).textContent + ' certificate'); }; });
$('[data-view]').onclick = e => { e.preventDefault(); const a = e.currentTarget; openView(a.getAttribute('href'), a.dataset.view); };
$('#viewerClose').onclick = () => viewer.close(); viewer.onclick = e => { if (e.target === viewer) viewer.close(); };

/* ---------- contact ---------- */
$$('[data-ask]').forEach(a => a.addEventListener('click', () => $('#subject').value = 'About: ' + a.dataset.ask));
$('#contactForm').onsubmit = async e => {
  e.preventDefault(); const f = e.target, s = $('#formStatus'), b = $('button', f); b.disabled = true; s.textContent = 'Sending…';
  try { const r = await fetch(f.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(f) }), j = await r.json(); if (!r.ok || !j.success) throw 0; f.reset(); s.textContent = 'Message sent. I will call or message you.'; }
  catch { s.textContent = 'Message not sent. Check your connection and try again, or use WhatsApp.'; }
  b.disabled = false;
};

/* ---------- chat ---------- */
(function chat() {
  const c = $('#chat'), log = $('#chatLog'), tg = $('#chatToggle'), names = $$('.tool').map(e => e.textContent);
  const say = (t, me) => { const p = document.createElement('p'); if (me) p.className = 'me'; log.append(p); if (me || calm) p.textContent = t; else { let i = 0; const k = setInterval(() => { p.textContent = t.slice(0, i += 2); log.scrollTop = 1e6; if (i >= t.length) clearInterval(k); }, 18); } log.scrollTop = 1e6; };
  const A = [[/price|cost|charge|fee|kitna|paisa|rate/, 'It depends on what your store needs. Send a message on WhatsApp and Dhruv will talk it through with you.'], [/erp|software|monark|logic|tally|busy|marg/, 'Yes, his tools work alongside the ERP you already use, so you do not have to replace it.'], [/demo|meet|call/, 'The demo takes 10 minutes, in person or on a video call. Press Book a demo to fix a time on WhatsApp.'], [/stock|inventory|ims|reorder|alert|size/, 'The Automated IMS shows stock size by size, warns before a size runs out and prepares the supplier order. Try it in the Stock system section.'], [/staff|attendance|payroll|salary|kpi|kra|punch|checklist/, 'Yes. Attendance, monthly payroll, checklists and KPI scorecards can all be automated.'], [/return|debit|gr\b|fms|workflow/, 'Yes. Goods returns, debit notes and FMS workflows can be tracked, with delays marked.'], [/service|automat|offer/, 'Stock, sales reports, staff, returns, websites and custom automation. The Automation section shows how each one works.'], [/where|store|client|tested/, 'His solutions have been tested at Goel Garments, Kamla Nagar and Raj Boutique, Tri Nagar.'], [/resume|cv\b/, 'Use the Download CV link in the menu to open his latest CV.'], [/contact|hire|email|phone|whatsapp|reach/, 'Fill in the contact form at the bottom, or message him on LinkedIn or WhatsApp.'], [/project|portfolio|built/, 'Automated IMS for retail stores. Data: cancer prediction model, Zomato restaurant analysis, missing person identification. Web: Hungry Hound, Cricket Fever Club and an animated stopwatch.'], [/intern|experience|work|job|ozibook|deloitte/, 'His latest role was data analyst and automation developer at Ozibook, May to September 2025. Before that: Edunet Foundation, Deloitte job simulation, Prodigy Infotech and YBI Foundation.'], [/scrap|crawl/, 'Yes. At Ozibook he collected data with BeautifulSoup, Selenium and Apollo. Try the live scraper on this page.'], [/stud|college|degree|educat/, 'He is doing a B.Tech in Computer Science and Engineering at JB Institute of Technology, Dehradun.'], [/skill|tool|know|tech/, 'Python, BeautifulSoup, Selenium, SQL, Power BI, Tableau, Excel and machine learning, plus HTML, CSS and JavaScript.'], [/about|who|dhruv/, 'Dhruv is a data analyst and automation developer in Delhi. He builds stock, sales and staff systems for retail stores.']];
  const answer = q => { say(q, true); const l = q.toLowerCase(), t = names.find(n => new RegExp('(^|[^a-z])' + n.toLowerCase().replace(/[+.]/g, '\\$&') + '($|[^a-z])').test(l)), m = A.find(a => a[0].test(l)); setTimeout(() => say(t ? `Yes, ${t} is on his list of tools.` : m ? m[1] : "I don't have an answer for that. Ask about stock, staff, demo or skills, or send Dhruv a message."), 250); };
  const open = v => { c.hidden = !v; tg.hidden = v; tg.setAttribute('aria-expanded', v); if (v) { if (!log.children.length) say('Hi. Ask me how Dhruv can help your store.'); $('#chatInput').focus(); } else tg.focus(); };
  tg.onclick = () => open(true); $('#chatClose').onclick = () => open(false);
  $$('.chat-quick button').forEach(b => b.onclick = () => answer(b.textContent)); $('#chatForm').onsubmit = e => { e.preventDefault(); const i = $('#chatInput'), v = i.value.trim(); if (v) { answer(v); i.value = ''; } };
})();
})();
