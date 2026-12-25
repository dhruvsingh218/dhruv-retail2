/* "The page scraped you back": measures this visit in memory only. Nothing is stored or sent. */
(() => {
'use strict';
const $ = s => document.querySelector(s), host = $('#you'); if (!host) return;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INFO = [['home', 'Intro', '#63DDF0'], ['ims', 'Stock system', '#FFD65E'], ['analysis', 'Sales answers', '#A9DB7C'], ['clean', 'Data cleaning', '#7FB0FF'], ['automate', 'Automation', '#FF9E5E'], ['scrape', 'Web scraping', '#C3AEFF'], ['projects', 'Projects', '#FF93B5'], ['experience', 'Experience', '#EAF6F6']];
const secs = INFO.map(([id, name, color]) => ({ id, name, color, el: document.getElementById(id), ms: 0 }));
const S = [], clicks = []; let px = innerWidth / 2, py = innerHeight / 2, dist = 0, moved = 0, lastY = scrollY, scrolled = 0, active = performance.now(), touch = false, last = performance.now(), dead = 0, total = 0;
const live = () => active = performance.now();
const at = y => { for (let i = 0; i < secs.length; i++) { const r = secs[i].el.getBoundingClientRect(); if (y >= r.top && y < r.bottom) return [i, (y - r.top) / r.height]; } return null; };
addEventListener('pointermove', e => { const d = Math.hypot(e.clientX - px, e.clientY - py); if (e.pointerType !== 'touch') { dist += d; moved += d; } px = e.clientX; py = e.clientY; live(); }, { passive: true });
addEventListener('scroll', () => { const d = Math.abs(scrollY - lastY); scrolled += d; moved += d * .6; lastY = scrollY; live(); }, { passive: true });
addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; px = e.clientX; py = e.clientY; live(); }, { passive: true });
addEventListener('keydown', live);
addEventListener('click', e => { const p = e.clientX || e.clientY ? at(e.clientY) : null; if (!p) return; const ok = !!e.target.closest('a,button,input,textarea,label,summary,tr.jump,#graph g') || document.documentElement.classList.contains('inspecting'); if (!ok) dead++; clicks.push({ i: S.length, s: p[0], x: e.clientX / innerWidth, y: p[1], ok }); }, true);
setInterval(() => {
  const now = performance.now(), dt = Math.min(250, now - last); last = now;
  if (document.hidden || now - active > 12000) { moved = 0; return; }        // idle time is not attention
  const mid = at(innerHeight * .5); if (!mid) { moved = 0; return; }
  secs[mid[0]].ms += dt; total += dt;
  const p = at(py) || mid; S.push({ v: mid[0], s: p[0], x: Math.min(1, Math.max(0, px / innerWidth)), y: p[1], m: moved }); moved = 0;
  if (S.length > 9000) { for (let i = 0; i < 4500; i++) { const b = S[i * 2 + 1]; b.m += S[i * 2].m; S[i] = b; } S.length = 4500; clicks.forEach(c => c.i >>= 1); }
}, 100);

/* ---- the print: one line spiralling outward, bent by movement, coloured by section ---- */
function print(x, cx, cy, R, upto = 1) {
  const n = S.length; if (n < 2) return;
  const turns = Math.min(30, 5 + n / 28), steps = Math.floor(turns * 110), gap = R / (turns + 1.5), pos = f => { const i = Math.min(n - 1, f * (n - 1)), a = Math.floor(i); return [S[a], S[Math.min(n - 1, a + 1)], i - a]; };
  const pt = f => { const [a, b, k] = pos(f), th = f * turns * 6.2832, m = Math.min(1, Math.sqrt((a.m + (b.m - a.m) * k) / 160)), y = a.x + (b.x - a.x) * k - .5;
    const r = gap * (1 + f * turns) + gap * (m * 1.25 * Math.sin(f * steps * .42) + y * 1.5) + gap * .8 * Math.sin(th * 2 + y * 3); return [cx + Math.cos(th - 1.57) * r * .82, cy + Math.sin(th - 1.57) * r, a.v, m]; };
  x.lineCap = x.lineJoin = 'round'; let p = pt(0);
  const end = Math.floor(steps * upto);
  for (let i = 1; i <= end; i++) { const q = pt(i / steps); x.strokeStyle = INFO[q[2]][2]; x.lineWidth = Math.max(.8, gap * (.17 + q[3] * .24)); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); p = q; }
  clicks.forEach(c => { const f = c.i / Math.max(1, n - 1); if (f > upto) return; const q = pt(Math.min(1, f)), r = Math.max(3, gap * .42); x.fillStyle = '#04222C'; x.beginPath(); x.arc(q[0], q[1], r + 2.5, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(q[0], q[1], r, 0, 7); x.fill(); });
}
const fit = c => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; };

/* ---- replay of the route over the page ---- */
function route(k) {
  const [x, w, h] = fit($('#youMap')); const hs = secs.map(s => s.el.offsetHeight), sum = hs.reduce((a, b) => a + b, 0), top = []; hs.reduce((a, b, i) => (top[i] = a / sum * h, a + b), 0);
  secs.forEach((s, i) => { const H = hs[i] / sum * h, share = total ? s.ms / total : 0; x.globalAlpha = .1 + Math.min(.55, share * 1.5); x.fillStyle = s.color; x.fillRect(0, top[i], w, H - 2); x.globalAlpha = 1; });
  const P = p => [p.x * w, top[p.s] + p.y * hs[p.s] / sum * h], end = Math.floor(S.length * k); if (!end) return;
  x.strokeStyle = '#fff'; x.lineWidth = 1.3; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < end; i++) x[i ? 'lineTo' : 'moveTo'](...P(S[i])); x.stroke();
  clicks.forEach(c => { if (c.i > end) return; const [a, b] = P(c); x.beginPath(); x.arc(a, b, 4, 0, 7); x.fillStyle = c.ok ? '#fff' : '#04222C'; x.fill(); x.strokeStyle = '#fff'; x.stroke(); });
  if (k < 1) { const [a, b] = P(S[end - 1]); x.fillStyle = '#FFD65E'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); }
}

/* ---- findings ---- */
const secsText = ms => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m} min ${s % 60} s` : `${s} s`; }, metres = p => { const m = p * .0002646; return m < 10 ? m.toFixed(1) : Math.round(m); }, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const bars = $('#youBars'); bars.innerHTML = secs.map(s => `<li><span>${s.name}</span><i style="background:${s.color}"></i><b></b></li>`).join('');
const best = () => secs.filter(s => s.id !== 'home').reduce((a, b) => b.ms > a.ms ? b : a);
function findings() {
  const max = Math.max(...secs.map(s => s.ms), 1); [...bars.children].forEach((li, i) => { li.children[1].style.transform = `scaleX(${secs[i].ms / max})`; li.children[2].textContent = secsText(secs[i].ms); });
  $('#youTime').textContent = secsText(total); const out = [];
  if (total < 8000) out.push('You have only just arrived, so this is too little data to say much. Look around and come back.');
  else { const t = secs.reduce((a, b) => b.ms > a.ms ? b : a), skip = secs.filter(s => s.ms < 1500).map(s => s.name);
    out.push(`${t.name} held you longest: ${secsText(t.ms)}, or ${Math.round(t.ms / total * 100)}% of your visit.`);
    out.push(touch || dist < 200 ? `You scrolled about ${metres(scrolled)} metres.` : `Your pointer travelled about ${metres(dist)} metres, and you scrolled ${metres(scrolled)}.`);
    if (clicks.length) out.push(dead ? `${dead} of your ${clicks.length} ${clicks.length > 1 ? 'clicks' : 'click'} landed on something that isn't clickable. On a client's site, I would look into that.` : `You clicked ${clicks.length} ${clicks.length > 1 ? 'times' : 'time'}, and every click did something.`);
    if (skip.length) out.push(`You barely stopped at ${list(skip)}.`); }
  const ul = $('#youFindings'); if (ul.dataset.t !== out.join()) { ul.dataset.t = out.join(); ul.innerHTML = ''; out.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.append(li); }); }
}

let vis = false, t0 = 0, tick = 0;
const DUR = 4500, ease = t => 1 - Math.pow(1 - t, 2);
function frame(now) {
  if (!vis) return; const k = calm ? 1 : Math.min(1, (now - t0) / DUR), c = $('#youPrint');
  if (k < 1 || now - tick > 500) { tick = now; const [x, w, h] = fit(c); print(x, w / 2, h / 2, Math.min(w / 1.72, h / 2) * .95, ease(k)); route(ease(k)); if (k === 1) findings(); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(e => { const on = e[0].isIntersecting; if (on && !vis) { vis = true; t0 = performance.now(); findings(); requestAnimationFrame(frame); } vis = on; }, { rootMargin: '0px 0px -25% 0px' }).observe(host);
$('#youReplay').onclick = () => t0 = performance.now();
$('#youErase').onclick = () => { S.length = clicks.length = 0; secs.forEach(s => s.ms = 0); total = dist = scrolled = dead = 0; tick = 0; findings(); $('#youStatus').textContent = 'Erased. Counting starts again from zero.'; };
$('#youUse').onclick = () => { const m = $('#contactForm textarea'), b = best(), line = b.ms > 1500 ? `Hi Dhruv, I was looking at the ${b.name} section of your portfolio and would like to talk about it.` : 'Hi Dhruv, I was looking at your portfolio and would like to talk.'; if (!m.value.includes(line)) m.value = line + (m.value ? '\n\n' + m.value : '\n'); $('#contact').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); setTimeout(() => m.focus({ preventScroll: true }), 700); };
$('#youSave').onclick = () => {
  if (S.length < 2) { $('#youStatus').textContent = 'Nothing to draw yet. Look around the page first.'; return; }
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), F = 'Recursive, sans-serif'; x.fillStyle = '#04222C'; x.fillRect(0, 0, 1080, 1350); print(x, 540, 560, 480);
  x.fillStyle = '#EAF6F6'; x.font = `850 54px ${F}`; x.fillText('A data analyst scraped my visit', 70, 1172); x.fillStyle = '#A6C6CE'; x.font = `400 29px ${F}`; x.fillText(`${secsText(total)} on Dhruv Singh's portfolio, drawn as one line.`, 70, 1222); x.fillStyle = '#63DDF0'; x.fillText('dhruvxportfolio.netlify.app', 70, 1284);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-visit-print.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); $('#youStatus').textContent = 'Saved as my-visit-print.png'; });
};
})();
