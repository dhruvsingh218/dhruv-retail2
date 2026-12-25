/* A made-up demo store. The till, stock table, alerts, supplier order and sales answers all read from this one set of numbers. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sizes = ['S', 'M', 'L', 'XL', 'XXL'], LOW = 3, FULL = 12;
const items = [['Cotton shirt', 899, 'Asha Textiles', [9, 14, 6, 4, 8], [4, 9, 12, 8, 3]], ['Slim jeans', 1299, 'Metro Knits', [7, 5, 12, 10, 6], [5, 9, 8, 4, 2]], ['Polo T-shirt', 699, 'Asha Textiles', [12, 8, 5, 9, 11], [6, 11, 13, 7, 3]], ['Kurta set', 1799, 'Shree Garments', [5, 9, 10, 7, 4], [2, 4, 6, 5, 3]], ['Hoodie', 1499, 'Metro Knits', [14, 16, 15, 13, 12], [1, 2, 2, 1, 0]], ['Formal trouser', 1199, 'Shree Garments', [8, 11, 9, 6, 7], [2, 5, 6, 4, 2]]].map(([name, price, supplier, start, week]) => ({ name, price, supplier, start, week: [...week], stock: [...start] }));
window.STORE = { items, sizes };
const rs = n => '₹' + Math.round(n).toLocaleString('en-IN'), sum = a => a.reduce((x, y) => x + y, 0), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
let total = 0, pieces = 0, order = new Map();

/* till + stock table */
const till = $('#till'), chips = [], cells = [];
$('#stock thead').innerHTML = '<tr><th>Item</th>' + sizes.map(s => `<th>${s}</th>`).join('') + '</tr>';
items.forEach((it, i) => { const row = el('div', 'sell'); row.append(el('p', '', it.name), el('span', '', rs(it.price))); const g = el('div', 'chips'); chips[i] = sizes.map((s, k) => { const b = el('button', '', s); b.setAttribute('aria-label', `Sell one ${it.name}, size ${s}`); b.onclick = () => { stopRush(); sell(i, k); }; g.append(b); return b; }); row.append(g); till.append(row);
  const tr = $('#stock tbody').insertRow(); tr.append(el('th', '', it.name)); cells[i] = sizes.map(() => tr.insertCell()); });
const paint = (i, k) => { const n = items[i].stock[k], c = cells[i][k]; c.textContent = n; c.className = n === 0 ? 'zero' : n <= LOW ? 'low' : ''; c.style.setProperty('--f', Math.min(1, n / 16)); chips[i][k].disabled = n === 0; };
items.forEach((_, i) => sizes.forEach((_, k) => paint(i, k)));
function fly(from, to, text, then) { const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (calm || a.top > innerHeight || a.bottom < 0) return then(); const c = el('span', 'fly', text); document.body.append(c); c.animate([{ transform: `translate(${a.left}px,${a.top}px)` }, { transform: `translate(${(a.left + b.left) / 2}px,${Math.min(a.top, b.top) - 40}px)`, offset: .5 }, { transform: `translate(${b.left + 6}px,${b.top + 8}px)` }], { duration: 520, easing: 'ease-in-out' }).onfinish = () => { c.remove(); then(); }; }
const pulse = e => calm || e.animate([{ outline: '3px solid #FFD65E', outlineOffset: '0px' }, { outline: '3px solid rgba(255,214,94,0)', outlineOffset: '8px' }], 700);
function sell(i, k) {
  const it = items[i]; if (!it.stock[k]) return; const n = --it.stock[k]; it.week[k]++; total += it.price; pieces++; $('#saleTotal').textContent = rs(total); $('#salePieces').textContent = pieces + (pieces === 1 ? ' piece sold' : ' pieces sold'); chips[i][k].disabled = n === 0; $('#saleNote').textContent = n ? `${it.name} ${sizes[k]}: ${n} left${n <= LOW ? ', added to the supplier order' : ''}` : `${it.name} ${sizes[k]} is sold out`; $('#saleNote').className = n <= LOW ? 'low' : '';
  fly(chips[i][k], cells[i][k], `${it.name} ${sizes[k]}`, () => { paint(i, k); pulse(cells[i][k]); if (n === LOW || n === 0) { alertFor(i, k, n); if (!order.has(i + '-' + k)) fly(cells[i][k], $('#order'), `Reorder ${sizes[k]}`, () => { order.set(i + '-' + k, [i, k]); drawOrder(); }); } if (asked) answer(asked, true); });
}
function alertFor(i, k, n) { const ul = $('#alerts'); ul.querySelector('.none')?.remove(); const li = el('li', n ? '' : 'out'); li.append(el('strong', '', `${items[i].name}, ${sizes[k]}`), document.createTextNode(n ? ` has ${n} left` : ' is out of stock')); ul.prepend(li); while (ul.children.length > 4) ul.lastChild.remove(); pulse(li); }
function drawOrder() { const ul = $('#order'), by = {}; ul.innerHTML = ''; [...order.values()].forEach(([i, k]) => (by[items[i].supplier] = by[items[i].supplier] || []).push([i, k])); for (const s in by) { const li = el('li'); li.append(el('strong', '', s)); by[s].forEach(([i, k]) => li.append(el('span', '', `${items[i].name} ${sizes[k]}: ${FULL - items[i].stock[k]} pieces`))); ul.append(li); } if (!order.size) ul.append(el('li', 'none', 'Low sizes will be added here on their own.')); $('#approve').disabled = !order.size; if (order.size) $('#orderStatus').textContent = ''; }
$('#approve').onclick = () => { stopRush(); const l = [...order.values()]; order.clear(); drawOrder(); $('#orderStatus').textContent = 'Approved. Stock received.'; l.forEach(([i, k], q) => { const add = () => { if (items[i].stock[k] < FULL) { items[i].stock[k]++; paint(i, k); calm ? add() : setTimeout(add, 70); } else pulse(cells[i][k]); }; setTimeout(add, calm ? 0 : q * 160); }); setTimeout(() => { $('#alerts').innerHTML = '<li class="none">All sizes are back in stock.</li>'; if (asked) answer(asked, true); }, calm ? 0 : 1300); };
let rush = 0, turn = 7; const seed = () => { turn = (turn * 16807) % 2147483647; return turn / 2147483647; };
function one() { const w = []; items.forEach((it, i) => it.week.forEach((n, k) => { if (it.stock[k]) for (let q = 0; q < n; q++) w.push([i, k]); })); if (w.length) sell(...w[Math.floor(seed() * w.length)]); }
function stopRush() { clearInterval(rush); rush = 0; $('#rush').textContent = 'Play a busy evening'; }
$('#rush').onclick = () => { if (rush) return stopRush(); $('#rush').textContent = 'Stop'; let n = 0; one(); rush = setInterval(() => { one(); if (++n > 34) stopRush(); }, 430); };
if (!calm) { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(() => { if (!pieces) sell(0, 3); }, 900); } }, { threshold: .5 }); o.observe($('.shop')); }

/* questions */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FULLD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], dw = [.6, .5, .6, .65, .85, 1.35, 1.5], hw = [.3, .45, .6, .5, .45, .7, 1, 1.3, 1.4, .9], hr = h => (h + 10) % 12 + 1 + (h < 1 ? ' am' : ' pm');
const all = () => items.flatMap((it, i) => sizes.map((s, k) => ({ n: `${it.name} ${s}`, days: it.week[k] ? it.stock[k] / it.week[k] * 7 : 999, it, k })));
const Q = {
  reorder() { const l = all().sort((a, b) => a.days - b.days).slice(0, 7), d = Math.round(l[0].days); return { big: l[0].it.stock[l[0].k] ? `${l[0].n} will finish in about ${d} ${d === 1 ? 'day' : 'days'}.` : `${l[0].n} is already out of stock.`, act: `Reorder ${l[0].n}, ${l[1].n} and ${l[2].n} first. The rest can wait.`, cap: 'Days of stock left at this week’s speed', rows: l.map((x, i) => [x.n, x.days, x.days < 1 ? 'under 1 day' : Math.round(x.days) + (Math.round(x.days) === 1 ? ' day' : ' days'), i < 3]) }; },
  size() { const t = sizes.map((s, k) => sum(items.map(i => i.week[k]))), a = sum(t), m = t.indexOf(Math.max(...t)), lo = t.indexOf(Math.min(...t)); return { big: `Size ${sizes[m]} is ${Math.round(t[m] / a * 100)}% of everything you sell.`, act: `Buy more ${sizes[m]} and less ${sizes[lo]} in the next order, instead of equal sets.`, cap: 'Pieces sold this week, by size', rows: sizes.map((s, k) => [s, t[k], String(t[k]), k === m]) }; },
  stuck() { const l = items.map(i => ({ i, v: sum(i.stock) * i.price, w: sum(i.stock) / Math.max(1, sum(i.week)) })).sort((a, b) => b.v - a.v), s = [...l].sort((a, b) => b.w - a.w)[0]; return { big: `${rs(s.v)} is sitting in ${s.i.name.toLowerCase()}s.`, act: `At this speed that stock will take ${Math.round(s.w)} weeks to sell. Stop buying it and put it on offer.`, cap: 'Value of stock lying in the store, at selling price', rows: l.map(x => [x.i.name, x.v, rs(x.v), x === s]) }; },
  busy() { let b = [0, 0]; dw.forEach((d, i) => hw.forEach((h, j) => { if (d * h > dw[b[0]] * hw[b[1]]) b = [i, j]; })); const q = dw.indexOf(Math.min(...dw)); return { big: `${FULLD[b[0]]}, around ${hr(b[1])}.`, act: `Keep the full team on the floor then. ${FULLD[q]} is the quietest, so give weekly offs that day.`, cap: 'Sales by day and hour. Brighter means busier.', heat: b }; },
  earn() { const l = items.map(i => ({ i, v: sum(i.week) * i.price })).sort((a, b) => b.v - a.v), a = sum(l.map(x => x.v)); return { big: `${l[0].i.name} and ${l[1].i.name.toLowerCase()} bring in ${Math.round((l[0].v + l[1].v) / a * 100)}% of sales.`, act: 'Never let these two run out, and keep them at the front of the store.', cap: 'Sales value this week, by item', rows: l.map((x, i) => [x.i.name, x.v, rs(x.v), i < 2]) }; }
};
let asked = ''; const chart = $('#aChart');
function answer(k, quiet) {
  const r = Q[k](), fresh = asked !== k; asked = k; $$('#asks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.askQ === k)); if ($('#aBig').textContent !== r.big) $('#aBig').textContent = r.big; if ($('#aDo').textContent !== r.act) $('#aDo').textContent = r.act; $('#aCap').textContent = r.cap; chart.innerHTML = '';
  if (r.heat) { const g = el('div', 'heat'); g.append(el('span')); hw.forEach((_, j) => g.append(el('span', 'hh', j % 2 ? '' : hr(j)))); dw.forEach((d, i) => { g.append(el('span', 'dd', DAYS[i])); hw.forEach((h, j) => { const c = el('i', i === r.heat[0] && j === r.heat[1] ? 'peak' : ''); c.style.setProperty('--f', d * h / 2.1); c.style.animationDelay = (i + j) * 28 + 'ms'; c.title = `${FULLD[i]} ${hr(j)}`; g.append(c); }); }); chart.append(g); return; }
  const max = Math.max(...r.rows.map(x => x[1]), .001); r.rows.forEach(([n, v, t, hot], i) => { const d = el('div', 'hbar' + (hot ? ' hot' : '')), b = el('i'), w = el('div', 'hb'); b.style.width = Math.max(1, v / max * 78) + '%'; if (!quiet || fresh) b.style.animationDelay = i * 60 + 'ms'; else b.style.animation = 'none'; w.append(b, el('span', '', t)); d.append(el('span', 'hn', n), w); chart.append(d); });
}
$$('#asks button').forEach(b => b.onclick = () => answer(b.dataset.askQ)); answer('reorder');

/* automation relay */
const sv = $$('.service'), relay = $('#relay'); function show(b, move) { sv.forEach(x => x.setAttribute('aria-pressed', x === b)); $('#rWhen').textContent = b.dataset.when; $('#rDoes').textContent = b.dataset.does; $('#rGet').textContent = b.dataset.get; relay.classList.remove('go'); void relay.offsetWidth; relay.classList.add('go'); if (move && relay.getBoundingClientRect().top < 60) relay.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); }
sv.forEach(b => b.onclick = () => show(b, true)); show(sv[0]);
$('#mini').innerHTML = items.map(t => t.start.map((n, k) => `<i style="--f:${n / 16}" class="${n / Math.max(.2, t.week[k]) * 7 < 5 ? 'low' : ''}"></i>`).join('')).join('');
})();
