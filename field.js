/* One field of characters behind the whole page. Scroll drives it: portrait -> this page's DOM in 3D -> its text as rows -> work history -> a last word. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = $('#field'), P = window.PORTRAIT, gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });

if (!gl || !P) return;
root.classList.add('gl');
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, `
attribute vec4 p0,p1,c0,c1; attribute vec2 g0,g1; attribute float rn;
uniform vec4 cam; uniform vec3 off; uniform vec2 asp,mouse; uniform float t,time,open0,open1,psz,near,scan,fade; varying vec4 col; varying vec2 gs;
vec3 rot(vec3 p){ float a=cos(cam.x),b=sin(cam.x),c=cos(cam.y),d=sin(cam.y); p=vec3(p.x*a+p.z*b,p.y,p.z*a-p.x*b); return vec3(p.x,p.y*c-p.z*d,p.y*d+p.z*c); }
void main(){
  float k=clamp(t*1.6-rn*.6,0.,1.); k=k*k*(3.-2.*k); float arc=sin(k*3.14159);
  vec3 a=p0.xyz,b=p1.xyz; a.z*=open0; b.z*=open1;
  vec3 p=mix(a,b,k); float w=rn*44.+time*.5;
  p+=vec3(cos(w)*.5,sin(w*1.3)*.4,sin(w*.7)*.9)*arc*(.25+.5*fract(rn*13.));
  p+=.0025*vec3(sin(time+rn*70.),cos(time*.9+rn*91.),0.);
  vec3 q=rot(p)+off; float dz=cam.z-q.z; vec2 s=q.xy*cam.w/max(dz,.05);
  vec2 dm=(s-mouse)*vec2(asp.x/asp.y,1.); float l=length(dm), f=near*exp(-l*l*34.);
  q.z+=f*(.2+.75*rn); dz=cam.z-q.z; s=q.xy*cam.w/max(dz,.05);
  gl_Position=vec4(s.x*asp.y/asp.x,s.y,0.,1.); if(dz<.12) gl_Position=vec4(9.);
  float solid=mix(g0.y,g1.y,k)*(1.-smoothstep(.02,.3,f));
  gl_PointSize=max(1.,mix(p0.w,p1.w,k)*psz*cam.w/max(dz,.05)*(1.+f*1.2));
  col=mix(c0,c1,k); float sc=scan*exp(-pow((p.y-(1.25-mod(time*.55,3.)))*9.,2.)); col.rgb=mix(col.rgb,vec3(1.,.95,.7),sc*.85); col.a=min(1.,col.a+sc*.5*step(.02,col.a));
  col.a*=smoothstep(cam.z+3.4,cam.z-.6,dz)*smoothstep(.12,.7,dz); col.a*=fade; gs=vec2(k<.5?g0.x:g1.x,solid);
}`));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float; uniform sampler2D tex; varying vec4 col; varying vec2 gs;
void main(){ float i=floor(gs.x+.5); vec2 c=vec2(mod(i,16.),floor(i/16.)); float a=texture2D(tex,(c+gl_PointCoord)/vec2(16.,8.)).a; a=mix(a,1.,gs.y)*col.a; if(a<.02)discard; gl_FragColor=vec4(col.rgb,a); }`));
gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
const U = {}; ['cam', 'off', 'asp', 'mouse', 't', 'time', 'open0', 'open1', 'psz', 'near', 'scan', 'fade'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
const at = document.createElement('canvas'); at.width = 1024; at.height = 512; const tex = gl.createTexture();
const atlas = () => { const x = at.getContext('2d'); x.clearRect(0, 0, 1024, 512); x.font = '700 60px Recursive, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; for (let i = 33; i < 127; i++) x.fillText(String.fromCharCode(i), (i % 16) * 64 + 32, (i >> 4) * 64 + 34, 60); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, at); gl.generateMipmap(gl.TEXTURE_2D); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, ...a)); };
atlas();

const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, BL = [.39, .87, .94], GR = [.66, .86, .49], YE = [1, .84, .37], OR = [1, .62, .37], PA = [.78, .9, .92];
const cells = [], bin = atob(P.d); for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const i = (y * P.w + x) * 3, r = bin.charCodeAt(i), g = bin.charCodeAt(i + 1), b = bin.charCodeAt(i + 2); if (r + g + b) cells.push([x, y, r / 255, g / 255, b / 255]); }
for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd(i) * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
const N = cells.length, code = s => { const c = s.charCodeAt(0); return c > 32 && c < 127 ? c : 39; };
// each point: x y z size | r g b a | glyph solid
const make = f => { const a = new Float32Array(N * 10); for (let i = 0; i < N; i++) a.set(f(i), i * 10); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return b; };
const texts = () => $$('main h1,main h2,main h3,main p,main li,main summary,main .cert,main th,main label').filter(e => !e.closest('#tablebox,.you,#ims')).map(e => [e.tagName.toLowerCase(), e.textContent.replace(/\s+/g, ' ').trim()]).filter(t => t[1].length > 2);
const src = texts().map(t => `<${t[0]}>${t[1]}`).join(' ').replace(/ /g, '');
const S = {};
S.portrait = make(i => { const [x, y, r, g, b] = cells[i], s = 1.5 / P.w, X = (x + .5) * s - .75, Y = 1 - (y + .5) * s, l = .3 * r + .59 * g + .11 * b, up = Math.max(0, .2 - l);
  const head = Math.exp(-(((X + .02) / .3) ** 2) - (((Y - .33) / .42) ** 2)), body = .16 * Math.exp(-((X / .62) ** 2)) * Math.min(1, Math.max(0, (.05 - Y) / .5)); return [X, Y, head * .24 + body * .6 + l * .05, s * 1.62, r + up * .12, g + up * .55, b + up * .7, 1, code(src[i % src.length]), 1]; });
const SPAN = 1.95;
function buildOpen() { // measured from the live DOM
  const a = $('#scrape'), b = $('#clean'), W = a.offsetWidth, L = a.getBoundingClientRect().left, T = a.getBoundingClientRect().top + scrollY, T2 = b.getBoundingClientRect().top + scrollY, h1 = a.offsetHeight, one = W < 700, H = h1 + (one ? 0 : b.offsetHeight), k = Math.min(SPAN / W, 2.5 / H), boxes = [], leaf = [];
  const walk = (e, d) => { const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || e.closest('svg')) return; let y = r.top + scrollY - T; if (b.contains(e)) y -= T2 - T - h1; const B = { x: (r.left - L - W / 2) * k, y: (H / 2 - y) * k, w: r.width * k, h: r.height * k, d }; boxes.push(B); const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim(); if (t.length > 1) leaf.push({ ...B, t: t.replace(/\s+/g, '') }); [...e.children].forEach(c => walk(c, d + 1)); }; walk(a, 0); if (!one) walk(b, 0);
  const deep = Math.max(...boxes.map(x => x.d)), zz = d => (d / deep - .45) * 1.7, col = d => [BL, BL, GR, GR, YE, OR, OR, OR][Math.min(7, d)], per = boxes.reduce((s, x) => s + x.w + x.h, 0), n1 = Math.floor(N * .62), cum = []; let q = 0; boxes.forEach(x => cum.push(q += x.w + x.h));
  const chars = []; leaf.forEach(l => { const cw = .0165, lh = .03, cols = Math.max(1, Math.floor(l.w / cw)); [...l.t].slice(0, cols * Math.max(1, Math.floor(l.h / lh))).forEach((c, i) => chars.push([l.x + (i % cols + .5) * cw, l.y - (Math.floor(i / cols) + .55) * lh, zz(l.d) + .03, c, l.d])); });
  let bi = 0; return make(i => { if (i < n1) { const u = i / n1 * per; while (bi < boxes.length - 1 && cum[bi] < u) bi++; if (i === 0) bi = 0; const B = boxes[bi], f = (u - (cum[bi] - B.w - B.h)) * 2, x = f < B.w ? f : f < B.w + B.h ? B.w : f < 2 * B.w + B.h ? 2 * B.w + B.h - f : 0, y = f < B.w ? 0 : f < B.w + B.h ? f - B.w : f < 2 * B.w + B.h ? B.h : 2 * (B.w + B.h) - f; return [B.x + x, B.y - y, zz(B.d), .0125, ...col(B.d), .9, 45, 1]; }
    const c = chars[i - n1]; return c ? [c[0], c[1], c[2], .034, ...PA, 1, code(c[3]), 0] : (q => [q.x + rnd(i) * q.w, q.y - rnd(i + 3) * q.h, zz(q.d), .008, ...col(q.d), .5, 46, 1])(boxes[Math.floor(rnd(i + 7) * boxes.length)]); }); }
// the demo store as a landscape: items one way, sizes the other, height = pieces in stock
const IT = STORE.items, SZ = STORE.sizes, bx = i => (i - (SZ.length - 1) / 2) * .56, bz = i => (i - (IT.length - 1) / 2) * .33, blocks = [], BASE = -.6; IT.forEach((t, a) => SZ.forEach((_, b) => blocks.push({ x: bx(b) - .16, z: bz(a), h: t.start[b] * .055, low: t.start[b] / Math.max(.2, t.week[b]) * 7 < 5 })));
S.shelf = make(i => { const n1 = Math.floor(N * .88), w = .32, d = .15; if (i < n1) { const B = blocks[i % blocks.length], u = rnd(i + 1), v = rnd(i + 2), k = rnd(i + 3), top = k > .78, side = k > .34, c = B.low ? OR : BL; let x, y, z; if (top) { x = u * w; z = (v - .5) * d; y = B.h; } else if (side) { x = u * w; y = v * B.h; z = d / 2; } else { x = w; y = v * B.h; z = (u - .5) * d; } const m = top ? 1.15 : side ? .8 : .5; return [B.x + x, BASE + y, B.z + z, top ? .024 : .026, Math.min(1, c[0] * m), Math.min(1, c[1] * m), Math.min(1, c[2] * m), .95, code('0123456789'[i % 10]), top ? .8 : .1]; }
  const j = i - n1; return j % 2 ? [(rnd(i) - .5) * 3.1, BASE, bz(j % IT.length), .008, ...GR, .5, 45, 1] : [bx(j / 2 % SZ.length), BASE, (rnd(i + 4) - .5) * 2.1, .008, ...BL, .35, 46, 1]; });
function buildTalk() { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 420; c.height = 210; x.font = '900 104px Recursive, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('Let’s', 210, 92); x.fillText('talk', 210, 186); const d = x.getImageData(0, 0, 420, 210).data, p = []; for (let i = 0; i < 420 * 210; i++) if (d[i * 4 + 3] > 130) p.push([i % 420, Math.floor(i / 420)]); return make(i => { const q = p[Math.floor(rnd(i + 31) * p.length)], lay = i % 2 ? 0 : 1 + (i >> 1) % 4; return [(q[0] + rnd(i) - 210) * .0068, (105 - q[1] - rnd(i + 1)) * .0068, -lay * .06 + .1, lay ? .02 : .036, ...(lay ? [BL, GR, YE, OR][lay - 1] : [1, 1, 1]), lay ? .7 : 1, code(src[i % src.length]), lay ? 1 : .25]; }); }
S.open = buildOpen(); S.talk = buildTalk();
const rn = new Float32Array(N); for (let i = 0; i < N; i++) rn[i] = rnd(i + 3); const rb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, rn, gl.STATIC_DRAW);
const A = n => gl.getAttribLocation(pr, n), bind = (s, b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [['p', 4, 0], ['c', 4, 4], ['g', 2, 8]].forEach(([n, k, o]) => { const a = A(n + s); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 40, o * 4); }); }; { gl.bindBuffer(gl.ARRAY_BUFFER, rb); const a = A('rn'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 1, gl.FLOAT, false, 0, 0); }

/* ---- keyframes along the scroll: shape + camera [yaw, pitch, distance, x, y, opened] ---- */
let W, H, dpr, keys = []; const legs = Object.fromEntries($$('[data-leg]').map(e => [e.dataset.leg, e])), names = $('#laneNames'); const LO = []; IT.forEach((t, a) => SZ.forEach((z, b) => { if (t.start[b] / Math.max(.2, t.week[b]) * 7 < 5) LO.push([a, b, t]); })); names.innerHTML = LO.map(([a, b, t]) => `<span>${t.name} ${SZ[b]}</span>`).join('') + SZ.map(z => `<b>${z}</b>`).join(''); const me = $('#me');
function layout() {
  const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75); cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
  const tall = W / H < .95, far = tall ? Math.min(2.1, .95 * H / W) : 1, vh = H, top = e => e.getBoundingClientRect().top + scrollY, len = e => e.offsetHeight - vh, K = (y, s, ...c) => ({ y, s, c }), g = top(legs.shelf), o = top(legs.open), t = top(legs.talk), d = z => z * far;
  // the point portrait sits exactly on the photo
  const m = me.getBoundingClientRect(), D = 1.725 * H / m.width, u = D / 2.3 / (H / 2), px = (m.left - r.left + m.width / 2 - W / 2) * u, py = y => (H / 2 - (m.top + scrollY - r.top - y + m.height / 2)) * u + .004;
  keys = [K(0, 'portrait', 0, 0, D, px, py(0), 0), K(vh * .1, 'portrait', 0, 0, D, px, py(vh * .1), 0), K(g + vh * .12, 'shelf', .75, .5, d(tall ? 4.7 : 4.1), tall ? 0 : .5, tall ? .3 : .3, 1), K(g + len(legs.shelf) + vh * .5, 'shelf', .22, .4, d(tall ? 4.5 : 3.7), tall ? 0 : .5, tall ? .3 : .3, 1),
    K(o - vh * .75, 'shelf', -.4, .4, d(4), 0, 0, 1), K(o + vh * .05, 'open', 0, 0, tall ? 4.6 : 3.5, tall ? 0 : .85, tall ? .3 : 0, 0), K(o + len(legs.open) * .55, 'open', -.72, -.16, tall ? 5.4 : 3.9, tall ? 0 : .85, tall ? .4 : 0, 1), K(o + len(legs.open), 'open', -1.12, -.1, tall ? 5 : 3.5, tall ? .1 : .95, tall ? .4 : 0, 1.25),
    K(t - vh * .8, 'open', .5, .1, d(3.6), 0, 0, 1), K(t + vh * .08, 'talk', .35, -.05, d(3.3), 0, 0, 1), K(t + vh * .9, 'talk', -.4, .05, d(3), 0, 0, 1)];
}
let born = 0, intro = calm || scrollY > 20 ? 1 : 0; // on load the store data gathers into the portrait, then the real photo takes over
let sy = scrollY, mx = 9, my = 9, tx = 0, ty = 0, nearK = 0, wantN = 0, running = false;
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(); mx = ((e.clientX - r.left) / W * 2 - 1) * W / H; my = 1 - (e.clientY - r.top) / H * 2; wantN = 1; }, { passive: true });
document.addEventListener('pointerleave', () => wantN = 0);
const visible = () => { const y = scrollY, on = e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }; return y < innerHeight * 1.1 || Object.values(legs).some(on); };
function draw(now) {
  let i = 0; while (i < keys.length - 2 && sy >= keys[i + 1].y) i++; if (intro < 1) { born = born || now; intro = scrollY > 20 ? 1 : Math.min(1, (now - born) / 2000); } const a = intro < 1 ? { ...keys[0], s: 'shelf' } : keys[i], b = intro < 1 ? keys[0] : keys[i + 1], f = intro < 1 ? intro : Math.min(1, Math.max(0, (sy - a.y) / Math.max(1, b.y - a.y))), e = f * f * (3 - 2 * f), c = a.c.map((v, k) => v + (b.c[k] - v) * e), same = a.s === b.s;
  const p = a.s === 'portrait' ? 0 : .35; tx += ((Math.abs(mx) < 5 ? mx : 0) - tx) * .06; ty += ((Math.abs(my) < 5 ? my : 0) - ty) * .06; nearK += (wantN * p - nearK) * .1;
  const face = intro < 1 || a.s === 'portrait' && b.s === 'portrait' ? 1 : a.s === 'portrait' ? 1 - e : 0, yaw = c[0] + tx * .1 * (1 - face), pitch = c[1] - ty * .09 * (1 - face), rest = intro === 1 && face === 1, foc = 2.3; me.style.opacity = intro < 1 ? 0 : 1 - Math.min(1, Math.max(0, sy / H - .015) / .05); me.style.transition = sy < 2 ? 'opacity .5s' : 'none';
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); bind('0', S[a.s]); bind('1', S[b.s]);
  gl.uniform4f(U.cam, yaw, pitch, c[2], foc); gl.uniform3f(U.off, c[3], c[4], 0); gl.uniform2f(U.asp, W, H); gl.uniform2f(U.mouse, mx, my); gl.uniform1f(U.t, same ? 0 : f); gl.uniform1f(U.time, calm ? 0 : now / 1000); gl.uniform1f(U.fade, rest ? Math.min(1, sy / H / .015) : 1); gl.uniform1f(U.open0, intro < 1 ? 1 : same ? c[5] : a.c[5]); gl.uniform1f(U.open1, same ? c[5] : b.c[5]); gl.uniform1f(U.psz, H * dpr / 2); gl.uniform1f(U.near, calm ? 0 : nearK); gl.uniform1f(U.scan, a.s === 'open' && same && !calm ? 1 : 0); gl.drawArrays(gl.POINTS, 0, N);
  const show = intro === 1 && (a.s === 'shelf' && same || b.s === 'shelf' && !same && f > .8); names.style.opacity = show ? 1 : 0; names.classList.toggle('few', W < 700); if (show) { const C = Math.cos, Q = Math.sin, put = (el, x, y, z, al) => { const X = x * C(yaw) + z * Q(yaw), Z = z * C(yaw) - x * Q(yaw), Y = y * C(pitch) - Z * Q(pitch), z2 = y * Q(pitch) + Z * C(pitch), k = foc / (c[2] - z2); el.style.transform = `translate(${W / 2 + (X + c[3]) * k * H / 2}px,${H / 2 - (Y + c[4]) * k * H / 2}px) translate(${al},-50%)`; }; LO.forEach(([a, b, t], k) => put(names.children[k], bx(b), BASE + t.start[b] * .055 + .42 + (k % 2) * .2, bz(a), '-50%')); SZ.forEach((_, k) => put(names.children[LO.length + k], bx(k), BASE - .04, bz(IT.length - 1) + .24, '-50%')); }
}
function loop(now) { if (!visible()) { running = false; return; } sy += (scrollY - sy) * (calm ? 1 : .11); if (Math.abs(scrollY - sy) > H * 3) sy = scrollY; draw(now); requestAnimationFrame(loop); }
const wake = () => { if (!running && visible()) { running = true; requestAnimationFrame(loop); } };
let last = 0, rz; const re = () => { clearTimeout(rz); rz = setTimeout(() => { layout(); if (innerWidth !== last) { if (last) S.open = buildOpen(); last = innerWidth; } wake(); }, 90); };
last = innerWidth; layout(); wake(); addEventListener('scroll', wake, { passive: true }); addEventListener('resize', re); new ResizeObserver(re).observe($('#main')); document.fonts && document.fonts.ready.then(() => { atlas(); S.talk = buildTalk(); S.open = buildOpen(); layout(); });
})();
