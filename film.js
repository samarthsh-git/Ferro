/* Ferro, the title sequence.
   Everything on the canvas is a pure function of T, the playhead, which follows the scroll.
   1 unit of T is one "beat" (about 0.7 of a screen of scrolling). Nothing runs when nothing moves. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = {night:'#100e0e', white:'#f2f1ed', ox:'#5c1219', dot:'#ff4d12', grey:'#8b8782', paper:'#fbfaf8', tone:'#dcdad4', shade:'#c9c6c0', dark:'#3d0a10', black:'#050404'};
const SKIP = [5.9, 12.45], LEAP = SKIP[1] - SKIP[0], film = v => v <= SKIP[0] ? v : v + LEAP, play = t => t <= SKIP[0] ? t : t - LEAP;
let STAGE = '#100e0e', INKED = '#f2f1ed', FALL = '#3d0a10', LIGHT = false; // the colours that change with light and dark mode
const END = 16.6 - 6.55, TAU = Math.PI * 2;
const POSTERS = [0, 1.8, 3.1, 4.3, 5.65, play(13.12), play(14.08), play(15.3), END];
const JUMP = {top:0, talk:play(15.3), end:END};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- maths ---------- */
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const out = t => 1 - Math.pow(1 - t, 4);
const inn = t => t * t * t;
const back = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => { const y = hx(b); return `rgb(${hx(a).map((v, i) => Math.round(mix(v, y[i], t)))})`; };
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const mixP = (a, b, t) => a.map((p, i) => [mix(p[0], b[i][0], t), mix(p[1], b[i][1], t)]);

/* ---------- the cut-paper alphabet: 100 tall, straight scissor cuts only ---------- */
const RAW = {
A:'70|22,2 49,0 70,100 44,98 40,79 28,80 25,100 0,98|35,29 31,58 39,57',
B:'64|2,1 43,0 58,10 60,33 50,46 63,57 64,83 50,99 0,100|27,20 35,19 36,37 26,38|26,59 37,60 37,79 27,80',
C:'62|17,2 46,0 61,14 62,37 38,38 36,23 27,24 25,76 37,78 39,62 62,64 60,86 45,100 15,98 1,83 0,17',
D:'64|0,0 40,2 62,20 64,79 44,99 2,100|26,22 35,24 38,75 27,78',
E:'56|0,0 54,2 53,24 26,22 27,39 49,38 48,60 26,59 27,78 56,76 55,100 1,99',
F:'54|1,0 54,1 53,25 27,23 27,41 48,40 47,63 27,62 26,100 0,98',
G:'64|18,1 46,0 61,13 62,33 38,35 36,23 27,24 25,76 36,78 38,65 31,64 32,45 64,46 63,99 46,98 43,91 34,100 14,98 1,83 0,18',
H:'64|0,1 26,0 25,37 38,38 39,0 64,2 63,100 38,99 39,62 26,61 27,100 1,98',
I:'28|1,0 27,2 28,99 0,100',
J:'52|25,0 52,1 51,83 36,100 12,98 0,84 1,62 24,63 25,77 27,76',
K:'68|0,0 26,1 25,34 39,0 67,2 48,45 68,100 40,98 27,64 26,100 1,99',
L:'52|1,0 27,1 26,76 52,75 51,100 0,98',
M:'86|2,0 30,2 43,42 56,0 84,1 86,100 61,98 61,50 50,84 36,83 25,49 25,100 0,99',
N:'66|0,1 25,0 41,46 40,1 65,0 66,99 42,100 25,54 26,98 1,100',
O:'66|17,2 48,0 65,17 66,81 49,100 16,98 0,82 1,18|27,25 37,23 40,75 28,77',
P:'62|0,0 44,1 61,14 62,46 46,63 27,62 26,100 1,98|27,21 36,22 37,41 26,42',
Q:'68|17,2 48,0 65,17 66,78 60,88 68,104 45,107 40,100 16,98 0,82 1,18|27,25 37,23 40,75 28,77',
R:'66|0,1 44,0 61,13 62,43 51,56 66,98 38,100 28,66 27,99 1,100|27,21 36,22 37,40 26,41',
S:'60|16,1 46,0 59,14 60,32 36,33 34,22 26,23 27,34 50,42 60,56 59,84 45,100 14,98 1,85 0,66 24,65 26,78 35,77 34,66 10,56 0,42 1,15',
T:'58|0,1 58,0 57,24 42,23 43,100 16,98 17,25 1,24',
U:'64|0,0 26,1 25,75 38,77 39,0 64,2 63,83 47,100 16,98 1,84',
V:'66|0,1 27,0 34,58 41,1 66,0 46,100 20,98',
W:'92|0,0 25,1 30,55 38,12 54,11 62,56 68,0 92,2 76,100 54,98 46,56 37,100 15,98',
X:'68|0,2 28,0 35,28 42,1 67,0 49,48 68,98 40,100 33,70 26,99 0,98 19,49',
Y:'66|0,0 27,1 33,34 41,0 66,2 47,58 46,100 20,98 19,59',
Z:'58|2,0 57,2 56,24 28,77 58,76 57,100 0,98 1,76 29,23 1,24',
'’':'15|2,0 15,1 10,32 0,30', ',':'20|2,76 20,78 12,114 -1,110', '.':'24|1,76 24,78 22,100 0,99'
};
const poly = (c, pts) => { pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
const GL = {};
for (const ch in RAW) {
  const [w, ...ps] = RAW[ch].split('|'), rings = ps.map(s => s.trim().split(' ').map(q => q.split(',').map(Number)));
  // three slightly different cuts of every letter, so no two neighbours look typeset
  GL[ch] = {w:+w, v:[0, 1, 2].map(v => { const p = new Path2D(); rings.forEach((r, k) => poly(p, r.map((q, i) => { const n = ch.charCodeAt(0) * 9 + v * 77 + k * 31 + i, a = v ? 3.4 : 0; return [q[0] + (rnd(n) - .5) * a, q[1] + (rnd(n + .5) - .5) * a]; }))); return p; })};
}
const TRK = 7, SPC = 25, LEAD = 1.13;
// headlines are set in Archivo (80% wide, 800), letter by letter. 100 units = cap height. Cut paper is kept for three moments.
const TF = 'Archivo,"Arial Narrow",Arial,sans-serif', TTRK = -1.2, TLEAD = 1.26;
let FS = 139, TW = {}, STEM = [0, 24, 74];
const face = () => `800 ${FS.toFixed(2)}px ${TF}`;
function measure() {
  const c = document.createElement('canvas').getContext('2d'); c.font = `800 100px ${TF}`; FS = 10000 / (c.measureText('H').actualBoundingBoxAscent || 72); c.font = face(); TW = {};
  const i = c.measureText('i'); STEM = [-i.actualBoundingBoxLeft, i.actualBoundingBoxRight, c.measureText('x').actualBoundingBoxAscent];
  measure.c = c;
  // browsers round letter boxes, so read the i's stem from its own pixels, four times life size
  const k = document.createElement('canvas'); k.width = 260; k.height = 640; const x = k.getContext('2d', {willReadFrequently:true}); x.scale(4, 4); x.font = c.font; x.fillText('i', 10, 130);
  const px = x.getImageData(0, 0, 260, 640).data, ink = (u, v) => px[(v * 260 + u) * 4 + 3] > 200, row = 420; let l = 0, r = 259, top = row; while (l < 259 && !ink(l, row)) l++; while (r > l && !ink(r, row)) r--;
  const mid = (l + r) >> 1; while (top > 0 && ink(mid, top)) top--; if (r > l) STEM = [l / 4 - 10, (r + 1) / 4 - 10, 130 - (top + 1) / 4];
}
const tw = ch => TW[ch] ?? (TW[ch] = measure.c.measureText(ch).width);
measure();
const units = (s, cut) => { let w = 0; for (const ch of s) w += cut ? (ch === ' ' ? SPC : GL[ch].w + TRK) : tw(ch) + TTRK; return (w - (cut ? TRK : TTRK)) / 100; };
let H1GAP = .3; // the pause between the two sentences of the headline, in type sizes
function setLines(lines, x, y, size, cut, gap = 0) {
  const g = [], lead = cut ? LEAD : TLEAD; let n = 0;
  lines.forEach((ln, l) => { let px = x; for (const ch of ln) { if (ch === ' ') { px += (cut ? SPC : tw(' ') + TTRK) * size / 100; continue; } const w = (cut ? GL[ch].w : tw(ch)) * size / 100; g.push({ch, cut, x:px, y:y + l * size * lead + (l > 1 ? gap * size : 0), w, l, i:n, v:n % 3, r:cut ? (rnd(n + 3) - .5) * .045 : 0}); n++; px += w + (cut ? TRK : TTRK) * size / 100; } });
  g.size = size; return g;
}
function glyph(c, g, size, tx = 0, ty = 0, rot = 0, sx = 1, sy = 1) {
  if (!sx || !sy) return;
  const s = size / 100, hw = g.w / 2, hh = size / 2;
  c.save(); c.translate(g.x + hw + tx, g.y + hh + ty); c.rotate(g.r + rot); c.scale(s * sx, s * sy);
  if (g.cut) { c.translate(-GL[g.ch].w / 2, -50); c.fill(GL[g.ch].v[g.v], 'evenodd'); }
  else { c.font = face(); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillText(g.ch, -tw(g.ch) / 2, 50); }
  c.restore();
}
// the ways letters arrive and leave; p goes 0 to 1
const st = (p, i, n, spread = .55) => cl((p - (n > 1 ? i / (n - 1) : 0) * spread) / (1 - spread));
const KIN = {
  drop: (c, G, p, z) => G.forEach(g => { const e = out(st(p, g.i, G.length, .45)); if (e <= 0) return; c.save(); c.globalAlpha *= cl(e * 1.5); glyph(c, g, z, 0, (1 - e) * z * .28); c.restore(); }),
  fold: (c, G, p, z) => KIN.drop(c, G, p, z),
  slide: (c, G, p, z) => G.forEach(g => { const e = out(st(p, g.l, G[G.length - 1].l + 1, .35)); if (e > 0) glyph(c, g, z, (1 - e) * (g.l % 2 ? W : -W), 0); }),
  rise: (c, G, p, z, dir = 1) => { for (let l = 0; l <= G[G.length - 1].l; l++) { const L = G.filter(g => g.l === l), y = L[0].y; c.save(); c.beginPath(); c.rect(-W, y - z * .14, W * 3, z * 1.46); c.clip(); L.forEach((g, k) => { const e = out(st(p, k, L.length, .5)); if (e > 0) glyph(c, g, z, 0, (1 - e) * z * 1.5 * dir); }); c.restore(); } },
  // each letter of the last word is a little quieter than the one before
  quiet: (c, G, p, z) => { const n0 = G.length - 5; let x = G[n0].x; G.forEach((g, i) => { const e = out(st(p, i, G.length)); if (i < n0) return glyph(c, g, z, 0, (1 - e) * -z * .5, 0, e, e); const s = mix(1, 1 - (i - n0) * .185, e); glyph(c, g, z, x + g.w * s / 2 - g.x - g.w / 2, z * (1 - s) / 2, 0, s, s); x += g.w * s + z * .07 * s; }); }
};

/* ---------- stage ---------- */
const cv = $('#film'), cx0 = cv.getContext('2d'), root = document.documentElement, nav = $('#nav'), dotBtn = $('#dot');
let W = 0, H = 0, CH = 0, B = 500, P = false, DPR = 1, L = {}, heads = {}, timed = [], T = 0, goal = 0, opening = -1, thumb = false;
const roll = $('.roll'), secs = $$('.s'), sec = n => $('.s' + n);
// the film holds at GAP while the notes scroll past like any page, then carries on into the credits
const GAP = 15.5, aft = $('#after'); let X = 0;
const yOf = t => t * B + (t > GAP ? X : 0), tOf = y => y <= GAP * B ? y / B : y < GAP * B + X ? GAP : (y - X) / B;
const HEADS = {
  h1:['.s1 .cut', .43, .25], h2:['.s2 .cut', .243, .125], h3:['.s3 .cut', .35, .135], h4:['.s4 .cut', .11, .12], h5:['.s5 .cut', 0, 0],
  a6:['.s6 .a', .32, .09], b6:['.s6 .b', .32, .09], c1:['.c1 .cut', .1, .1], c2:['.c2 .cut', .26, .15], c3:['.c3 .cut', .28, .17], h9:['.s9 .cut', .6, .3]
};
const setV = (n, v) => root.style.setProperty(n, v.toFixed(1) + 'px');

function layout() {
  W = root.clientWidth; H = secs[0].clientHeight; CH = Math.max(H, cv.clientHeight); P = W / H < .85; DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * DPR); cv.height = Math.round(CH * DPR);
  B = cl(H * .8, 470, 800);
  X = 0; document.body.style.height = yOf(END) + H + 'px';
  const pad = L.pad = parseFloat(getComputedStyle(nav).paddingLeft), nh = nav.offsetHeight, tall = H > 540; // tall: not a phone held sideways
  // envelope
  const ew = P ? W * .9 : Math.min(W * .68, H * 1.12), eh = P ? ew * .72 : H * (tall ? .53 : .56);
  L.env = [W / 2 - ew / 2, P ? H * .24 : Math.max(H * .135, tall ? nh + 52 : 0), ew, eh];
  setV('--ex', L.env[0]); setV('--ey', L.env[1]); setV('--ew', ew); setV('--eh', eh);
  const spec = {};
  const gap0 = P || H < 540 ? .4 : .95; H1GAP = gap0 / 2; // the headline's two sentences sit half as far apart as before; type size and the circle stay where gap0 puts them
  for (const k in HEADS) {
    const [q, m, mp] = HEADS[k], el = $(q), lines = (P && el.dataset.plines || el.dataset.lines).split('|');
    const cut = k === 'h3' || k === 'c3', lead = cut ? LEAD : TLEAD, tail = cut ? 0 : .27; let mh = (P ? mp : !tall && k === 'h1' ? .49 : !tall && k === 'h2' ? .27 : m) * H * (cut ? 1 : 1.08); if (k === 'h1' && !P && H >= 540) mh *= (4.78 + gap0) / 5.08; if (k === 'h5') mh = eh * (P ? .56 : .62);
    const wide = Math.max(...lines.map(l => units(l, cut))), size = Math.min(el.clientWidth / wide, mh / (1 + (lines.length - 1) * lead + (k === 'h1' ? gap0 : 0)));
    const h = size * (1 + tail + (lines.length - 1) * lead + (k === 'h1' ? H1GAP : 0)); el.style.height = h + 'px'; spec[k] = [el, lines, size, cut, wide];
    if (/^[hab]/.test(k)) setV('--h' + k[1], h);
  }
  for (const k in spec) { const [el, lines, size, cut, wide] = spec[k], r = el.getBoundingClientRect(); heads[k] = setLines(lines, r.left, r.top, size, cut, k === 'h1' ? H1GAP : 0); heads[k].box = [r.left, r.top, wide * size, r.height]; }
  // 1: the giant full stop after EMAILS
  const b0 = heads.h1.box, b = [b0[0], b0[1], b0[2], b0[3] + (gap0 - H1GAP) * heads.h1.size], bottom = b[1] + b[3]; // measured as if the old gap were there, so the circle doesn't move
  if (P) { const top = $('.s1 .acts').getBoundingClientRect().top, r = Math.min(W / 2 - pad, (top - bottom - 48) / 2); L.disc = [W / 2, (bottom + top) / 2, r]; }
  else if (tall) { // sized against the taller headline there used to be, then taken down 8%
    const r = .92 * Math.min((W - pad - b[0] - b[2] - 40) / 2, H * .345, (b[1] + .49 * 1.08 * H - nh - 40) / 2); L.disc = [W - pad - r, Math.max(nh + 40 + r, b[1] + b[3] / 2), r]; }
  else { const r = Math.min((W - pad - b[0] - b[2] - 24) / 2, H * .345, (bottom - nh - 14) / 2); L.disc = [W - pad - r, bottom - r, r]; }
  setV('--dx', L.disc[0]); setV('--dy', L.disc[1]); setV('--dr', L.disc[2]);
  // 2 and 3: projector and phone share one set of points
  const m2 = P ? W * .5 / 100 : Math.min(W * .3, H * .42) / 100, m3 = P ? Math.min(W * .86, H * .46) / 100 : Math.min(W * .44, H * .72) / 100;
  L.proj = [P ? pad * .6 : pad, H - 96 * m2 - (P ? 30 : tall ? Math.max(58, H * .072) : H * .035), m2];
  L.phone = [P ? (W - 100 * m3) / 2 : W * .055, P ? H - 98 * m3 - 28 : H * .56 - 60 * m3, m3];
  const sy = Math.max(H * .36, $('.s2 .cut').getBoundingClientRect().bottom + 20); // the projected picture starts under the headline (the small line is gone)
  L.screen = P ? [W * .2, sy, W * .8 - pad, H * .62 - sy] : [W * .47, H * .15, tall ? W * .53 - pad : W * .48, H * .565];
  const ew2 = (W - 2 * pad) / 2.1; // phone: the eye and its shadow (a tenth further right) sit inside the margins
  L.eye = P ? [W / 2 - ew2 * .05, H * .37, ew2, ew2 * .535] : tall ? [W / 2, H * .475, Math.min(W * .27, H * .45), Math.min(H * .175, W * .13)] : [W / 2, H * .455, Math.min(W * .29, H * .48), Math.min(H * .19, W * .14)];
  // 6: measure both letters
  const box = q => { const r = $(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  L.la = box('#la'); L.lb = box('#lb'); L.k = P ? 1 : Math.min(1, H / 640); L.navh = nh; L.tall = tall; L.stamp = (P ? [40, 38, 18] : [70, 62, 33]).map(v => v * (L.k < .85 ? .46 : L.k));
  // 8
  L.nib = P ? [W * .1, H * .87, W * .56, W * .0036] : [-20, H * .84, W * .5, Math.min(H * .0042, W * .0026)];
  L.btn = P ? [W * .4, H * .665, W * .185] : [W * .62, H * .47, H * .155];
  // 10
  const lb = box('#biglogo'); L.logo = [lb[0], lb[1], lb[2] / 2095];
  L.roll = roll.offsetTop + roll.offsetHeight;
  const nl = $('.logo svg').getBoundingClientRect(); L.navlogo = [nl.left, nl.top, nl.width / 2095];
  const s0 = Math.min(W * .74, H * 1.1) / 2095; L.open = [W / 2 - 2095 * s0 / 2, H / 2 - 361 * s0, s0];
  timed = $$('[data-t]').map(el => ({el, t:el.dataset.t.split(',').map(Number), s:null}));
  panelEls.forEach(p => p.w = null);
}

/* ---------- logo pieces ---------- */
const LOGO = window.FERRO_LOGO.map(([tx, d]) => ({tx, d, p:new Path2D(d)}));
const LDOT = [2102.4, 687.5, 82.5];
const logoPt = (box) => [box[0] + (LDOT[0] - 55) * box[2], box[1] + (LDOT[1] - 50) * box[2], LDOT[2] * box[2]];
function drawLogo(c, box, col) { c.fillStyle = col; for (let i = 0; i < 5; i++) { c.save(); c.translate(box[0], box[1]); c.scale(box[2], box[2]); c.translate(LOGO[i].tx - 55, 710); c.scale(1, -1); c.fill(LOGO[i].p); c.restore(); } }
// sampled outlines for the opening, where five bars turn into five letters
const NS = 'http://www.w3.org/2000/svg';
const sampled = LOGO.slice(0, 5).map(l => l.d.split('Z').filter(Boolean).map(sub => {
  const e = document.createElementNS(NS, 'path'); e.setAttribute('d', sub + 'Z'); const len = e.getTotalLength(), pts = [];
  for (let i = 0; i < 120; i++) { const p = e.getPointAtLength(len * i / 120); pts.push([p.x + l.tx - 55, 710 - p.y]); } return pts;
}));
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const orient = pts => { let p = area(pts) < 0 ? [...pts].reverse() : pts; const x0 = Math.min(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])); let k = 0, best = 1e9; p.forEach((q, i) => { const d = (q[0] - x0) + (q[1] - y0); if (d < best) { best = d; k = i; } }); return [...p.slice(k), ...p.slice(0, k)]; };
sampled.forEach(s => s[0] = orient(s[0]));
const barPts = (x, y, w, h, n = 120) => { const per = 2 * (w + h), a = []; for (let i = 0; i < n; i++) { let d = per * i / n; if (d < w) a.push([x + d, y]); else if ((d -= w) < h) a.push([x + w, y + d]); else if ((d -= h) < w) a.push([x + w - d, y + h]); else a.push([x, y + h - (d - w)]); } [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(s => { let k = 0, b = 1e9; a.forEach((p, i) => { const q = Math.hypot(p[0] - s[0], p[1] - s[1]); if (q < b) { b = q; k = i; } }); a[k] = s; }); return a; };
const boxes = sampled.map(s => { const x = s[0].map(p => p[0]), y = s[0].map(p => p[1]), a = Math.min(...x), b = Math.min(...y); return [a, b, Math.max(...x) - a, Math.max(...y) - b]; });

/* ---------- small drawing helpers ---------- */
const fillAll = (c, col) => { c.fillStyle = col; c.fillRect(-2, -2, W + 4, CH + 4); };
const pg = (c, col, pts) => { c.fillStyle = col; c.beginPath(); poly(c, pts); c.fill(); };
const disc = (c, col, x, y, r) => { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const at = (c, x, y, s, r, f) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(); c.restore(); };
// a sheet of paper with a slanted edge, pulled in from one side
const sheet = (c, p, from = 1) => { const k = Math.min(W, CH) * .22, e = mix(from > 0 ? W + k : -k, from > 0 ? -k * 2 : W + k * 2, p); c.beginPath(); from > 0 ? poly(c, [[e + k, -4], [W + 9, -4], [W + 9, CH + 4], [e, CH + 4]]) : poly(c, [[-9, -4], [e, -4], [e - k, CH + 4], [-9, CH + 4]]); };

/* ---------- 2: projector, 3: phone ---------- */
const BODY = [[[8, 48], [78, 44], [80, 52], [80, 90], [10, 92], [7, 60]], [[30, 40], [70, 41], [77, 53], [97, 95], [3, 96], [24, 53]]];
const HOOD = [[[77, 56], [93, 53], [94, 79], [77, 77]], [[60, 60], [66, 60], [66, 76], [60, 76]]];
const REELS = [[[27, 23, 21], [66, 25, 16]], [[13, 40, 13.5], [87, 40, 13.5]]];
const LENS = [92, 66, 9.5], DIAL = [50, 71, 19.5];
const mach = t => { const q = io(seg(t, 2.08, 2.6)); return {q, x:mix(L.proj[0], L.phone[0], q), y:mix(L.proj[1], L.phone[1], q), m:mix(L.proj[2], L.phone[2], q)}; };
function machine(c, t, fg, bg) {
  const k = mach(t), q = k.q, pull = io(seg(t, 1.0, 1.35)); if (pull <= 0) return;
  c.save(); c.translate(k.x, k.y + (1 - pull) * 130 * k.m); c.scale(k.m, k.m);
  pg(c, fg, mixP(BODY[0], BODY[1], q)); pg(c, fg, mixP(HOOD[0], HOOD[1], q));
  if (q < 1) { pg(c, fg, [[14, 88], [24, 88], [20, 88 + 8 * (1 - q)], [12, 88 + 8 * (1 - q)]]); pg(c, fg, [[64, 88], [74, 88], [77, 88 + 8 * (1 - q)], [69, 88 + 8 * (1 - q)]]); }
  if (q > .2) { const s = seg(q, .2, 1); pg(c, fg, [[36, 41], [43, 41], [43, 41 - 12 * s], [36, 41 - 12 * s]]); pg(c, fg, [[57, 41], [64, 41], [64, 41 - 12 * s], [57, 41 - 12 * s]]); }
  handset(c, q, t, fg, bg); c.restore();
}
function handset(c, q, t, fg, bg) {
  const [a, b] = REELS[0].map((r, i) => r.map((v, j) => mix(v, REELS[1][i][j], q)));
  [a, b].forEach((r, i) => { disc(c, fg, ...r); const h = 1 - seg(q, 0, .6); if (h > 0) for (let n = 0; n < 5; n++) { const an = t * 7 * (i ? -1 : 1) + n * TAU / 5; disc(c, bg, r[0] + Math.cos(an) * r[2] * .58, r[1] + Math.sin(an) * r[2] * .58, r[2] * .2 * h); } });
  if (q > .3) { const e = io(seg(q, .3, 1)), th = 13 * e; pg(c, fg, [[a[0] - 11 * e, a[1] - 6 * e], [a[0], a[1] - 15 * e], [30, a[1] - 24 * e], [70, a[1] - 24.5 * e], [b[0], b[1] - 15 * e], [b[0] + 11 * e, b[1] - 6 * e], [70, a[1] - 24 * e + th], [30, a[1] - 24 * e + th]]); }
}
// three little films on the studio's screen
function reel(c, t, x, y, w, h) {
  const s = seg(t, 1.45, 2.1), n = s < .42 ? 0 : s < .74 ? 1 : 2, p = [s / .42, (s - .42) / .32, (s - .74) / .26][n];
  c.save(); c.beginPath(); poly(c, [[x + 6, y + 4], [x + w, y], [x + w - 5, y + h], [x, y + h - 5]]); c.clip(); c.translate(x, y); c.scale(w / 160, h / 100);
  if (n === 0) { c.fillStyle = C.ox; c.fillRect(0, 0, 160, 100); disc(c, C.white, mix(48, 62, p), mix(56, 30, p), 17); pg(c, C.night, [[0, 60], [34, 38], [60, 62], [96, 30], [132, 58], [160, 46], [160, 101], [0, 101]]); pg(c, C.black, [[0, 78], [160, 70], [160, 101], [0, 101]]);
    c.save(); c.translate(mix(-6, 96, p), mix(68, 63, p)); c.rotate(-.05); pg(c, C.white, [[0, 0], [24, 0], [24, 15], [0, 15]]); pg(c, C.white, [[25, 4], [33, 4], [37, 9], [37, 15], [25, 15]]); disc(c, C.grey, 6, 16, 3.6); disc(c, C.grey, 30, 16, 3.6); c.restore(); }
  else if (n === 1) { c.fillStyle = C.night; c.fillRect(0, 0, 160, 100); pg(c, C.ox, [[0, 82], [160, 78], [160, 101], [0, 101]]); pg(c, C.white, [[50, 46], [104, 46], [98, 84], [57, 85]]); c.strokeStyle = C.white; c.lineWidth = 6; c.beginPath(); c.arc(105, 60, 9, -1.4, 1.7); c.stroke(); pg(c, C.night, [[54, 49], [100, 49], [99, 55], [55, 55]]);
    c.strokeStyle = C.grey; c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); for (let k = 0; k <= 12; k++) { const yy = 41 - k * 2.6, xx = 64 + i * 13 + Math.sin(k * .8 + p * 6 + i) * 3; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } }
  else { c.fillStyle = C.tone; c.fillRect(0, 0, 160, 100); pg(c, C.night, [[0, 101], [0, 52], [18, 50], [18, 34], [38, 32], [38, 60], [54, 60], [54, 22], [76, 20], [76, 101]]); const j = mix(0, 9, p); pg(c, C.ox, [[112, 101], [116, 16], [122, 16], [126, 101]]); pg(c, C.ox, [[72, 22 - j * .2], [158, 14], [158, 20], [72, 27]]); pg(c, C.night, [[87, 26], [88.5, 26], [88.5, 48 + j], [87, 48 + j]]); pg(c, C.night, [[80, 48 + j], [96, 47 + j], [97, 58 + j], [80, 59 + j]]); }
  c.restore();
}

/* ---------- 4: eye, 5: envelope ---------- */
const N = 16;
const almond = (x, y, w, h) => { const a = []; for (let i = 0; i < N; i++) { const u = i / N; a.push([x - w + 2 * w * u, y - h * Math.sin(Math.PI * u) ** 1.02]); } for (let i = 0; i < N; i++) { const u = i / N; a.push([x + w - 2 * w * u, y + h * .72 * Math.sin(Math.PI * u) ** 1.02]); } return a; };
const rectP = (x, y, w, h) => { const a = [], per = w + h; for (let i = 0; i < N; i++) { const d = per * i / N; a.push(d < h / 2 ? [x, y + h / 2 - d] : d < h / 2 + w ? [x + d - h / 2, y] : [x + w, y + d - h / 2 - w]); } for (let i = 0; i < N; i++) { const d = per * i / N; a.push(d < h / 2 ? [x + w, y + h / 2 + d] : d < h / 2 + w ? [x + w - (d - h / 2), y + h] : [x, y + h - (d - h / 2 - w)]); } const snap = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; snap.forEach(s => { let k = 0, b = 1e9; a.forEach((p, i) => { const q = Math.hypot(p[0] - s[0], p[1] - s[1]); if (q < b) { b = q; k = i; } }); a[k] = s; }); return a; };
function eyeAt(t) { const [x, y, w, h] = L.eye, o = io(seg(t, 3.42, 3.95)), bl = 1 - .94 * Math.sin(Math.PI * seg(t, 4.52, 4.68)); return [x, y, mix(W * 1.7, w, o), mix(CH * 1.9, h, o) * bl]; }
const paper = t => { const q = io(seg(t, 5.9, 6.3)); return L.env.map((v, i) => mix(v, L.la[i], q)); };
const look = {x:0, y:0, tx:0, ty:0};

/* ---------- 7: split screen ---------- */
const PCOL = [C.white, C.ox, C.tone, C.night], PFG = [C.night, C.white, C.night, C.white], PSH = [C.tone, C.dark, C.shade, C.black], PTXT = [['THE', 'LIST'], ['THE', 'EMAILS'], ['THE', 'THREAD'], ['THE', 'CALLS']];
const panelEls = $$('.panel').map(el => ({el, w:null}));
function acts(t) { const a = seg(t, 9.15, 9.42), b = seg(t, 9.86, 10.12), d = seg(t, 10.52, 10.78), z = 1 - io(seg(t, 11.12, 11.4)), A = io(a), Bb = io(b), D = io(d); return [1 - A, A - Bb, Bb - D, D].map(v => v * z); }
function panelRects(t) {
  const a = acts(t), sum = a.reduce((x, y) => x + y, 0), eq = (1 - sum) / 4, r = []; let o = 0;
  for (let i = 0; i < 4; i++) { if (P) { const n = L.navh, h = (H - n) * (.165 + .34 * (a[i] + eq)) + (i ? 0 : n); r.push([0, o, W, h, a[i]]); o += h; } else { const w = W * (.18 + .28 * (a[i] + eq)); r.push([o, 0, w, H, a[i]]); o += w; } }
  r.forEach((q, i) => { // where the drawing and the title sit inside each panel
    const [x, y, w, h, k] = q, u = Math.max(...PTXT[i].map(l => units(l, true)));
    if (P) { const top = i ? 0 : L.navh, hh = h - top; q.m = Math.min(W * .33, hh * mix(.86, .52, k)) / 200; q.ix = W * mix(.79, .77, k); q.iy = y + top + mix(hh / 2, hh * .32, k); q.size = Math.min(W * mix(.42, .43, k) / u, (hh - 36) / 2.13); q.tx = x + L.pad; q.ty = y + top + mix((hh - q.size * 2.13) / 2, hh * .32 - q.size * 1.06, k); q.py = Math.max(q.ty + q.size * 2.13 + 20, y + top + hh * .32 + 100 * q.m + 6); q.pw = W - 2 * L.pad; }
    else { const pd = mix(26, L.pad * .8, k); q.m = Math.min(w * .84, H * .46) / 200; q.ix = x + w / 2; q.iy = H * .33; q.size = Math.min((w - 2 * pd) / u, H * .1); q.tx = x + pd; q.ty = H * .545; q.py = q.ty + q.size * 2.13 + (H < 540 ? 9 : 26); q.pw = W * .46 - 2 * L.pad * .8; }
  });
  return r;
}
const PIV = [[14, 20, 11], [0, -2, 13], [-6, -4, 50], [-64, 0, 17]];
const ILLO = [
  (c, t) => { c.save(); c.rotate(-.06); pg(c, C.tone, [[-72, -92], [62, -96], [68, 88], [-66, 94]]); [[-52, 60], [-52, 92], [-52, 78], [-52, 96], [-52, 52]].forEach(([x, w], i) => { if (i === 2) return; pg(c, C.night, [[x, -66 + i * 28], [x + w, -67 + i * 28], [x + w, -58 + i * 28], [x, -57 + i * 28]]); }); c.restore();
    const a = .2 + .24 * Math.abs(Math.sin(t * 8.5)); c.save(); c.translate(PIV[0][0], PIV[0][1]); c.rotate(-1.02); [1, -1].forEach(s => { c.save(); c.scale(s, 1); c.rotate(a); pg(c, C.night, [[-9, 12], [-10, -14], [-3, -112], [9, -8], [8, 14]]); pg(c, C.night, [[-8, 0], [8, 0], [4, 46], [-9, 46]]); c.strokeStyle = C.night; c.lineWidth = 11; c.beginPath(); c.ellipse(-5, 66, 15, 22, .12, 0, TAU); c.stroke(); c.restore(); }); c.restore(); },
  (c, t, k) => { const f = mix(.45, 1, k); [[-.5, C.shade], [.46, C.night], [-.24, C.tone], [.04, C.white]].forEach(([r, col], i) => { c.save(); c.translate(0, 130); c.rotate(r * f); c.translate(0, -132 - i * 2); pg(c, col, [[-66, -44], [65, -46], [67, 42], [-65, 44]]); c.strokeStyle = i === 1 ? C.white : C.night; c.lineWidth = 5; c.beginPath(); c.moveTo(-64, -42); c.lineTo(0, 6); c.lineTo(63, -44); c.stroke(); c.restore(); }); },
  (c, t) => { c.strokeStyle = C.night; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); const s = Math.sin(t * 5) * 9; c.moveTo(-6, -4); c.bezierCurveTo(-60, -90, 10 + s, -120, 40, -70); c.bezierCurveTo(66, -20, 100, -60, 74, 22 + s); c.stroke(); c.save(); c.translate(74, 22 + s); c.rotate(.42); pg(c, C.night, [[-4, -10], [4, -10], [5, 4], [1, 84], [-1, 84], [-5, 4]]); pg(c, C.white, [[-1.4, -5], [1.4, -5], [1.4, 5], [-1.4, 5]]); c.restore(); pg(c, C.ox, [[-88, 62], [-36, 58], [-34, 66], [-87, 70]]); pg(c, C.ox, [[-20, 62], [26, 58], [28, 66], [-19, 70]]); },
  (c, t, k) => { c.save(); c.rotate(-.14); pg(c, C.white, [[-46, -18], [-14, -20], [52, -66], [56, 70], [-14, 24], [-46, 20]]); pg(c, C.grey, [[52, -72], [66, -73], [70, 75], [56, 76]]); pg(c, C.grey, [[-34, 20], [-14, 23], [-4, 74], [-24, 76]]); const e = mix(.3, 1, k); [[-.42, 0], [0, 8], [.42, 0]].forEach(([r, d]) => { c.save(); c.translate(60, 0); c.rotate(r); pg(c, C.grey, [[24 + d, -5], [24 + d + 24 * e, -7], [24 + d + 24 * e, 7], [24 + d, 5]]); c.restore(); }); c.restore(); }
];
function buttonHoles(c, x, y, r, col) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => disc(c, col, x + a * r * .25, y + b * r * .25, r * .115)); c.strokeStyle = C.night; c.lineWidth = r * .07; c.beginPath(); c.moveTo(x - r * .25, y - r * .25); c.lineTo(x + r * .25, y + r * .25); c.moveTo(x + r * .25, y - r * .25); c.lineTo(x - r * .25, y + r * .25); c.stroke(); }
function panels(c, t, rects) {
  rects.forEach((q, i) => {
    const [x, y, w, h, k] = q, e = io(seg(t, 8.2 + i * .07, 8.52 + i * .07)); if (e <= 0) return;
    c.save(); const off = (1 - e) * 1.02; P ? c.translate((i % 2 ? 1 : -1) * W * off, 0) : c.translate(0, (i % 2 ? 1 : -1) * CH * off);
    const bot = i === 3 && P || !P ? CH - H : 0; c.beginPath(); c.rect(x - .5, y - .5, w + 1, h + 1 + bot); c.clip(); c.fillStyle = PCOL[i]; c.fillRect(x - 1, y - 1, w + 2, h + 2 + bot);
    at(c, q.ix, q.iy, q.m, 0, () => { pg(c, PSH[i], [[-62, 84], [66, -78], [330, 190], [200, 350]]); ILLO[i](c, t, k); }); c.fillStyle = PFG[i]; setLines(PTXT[i], q.tx, q.ty, q.size, true).forEach(g => glyph(c, g, q.size)); c.restore();
  });
}
/* zoom out: the four panels were frames on a strip of film */
const stripT = t => { const z = io(seg(t, 11.38, 11.88)), s = mix(1, P ? .44 : L.tall ? .297 : .33, z), sl = seg(t, 11.5, 12.8); return {z, s, r:z * (P ? .1 : .07), x:mix(W / 2, P ? W * .5 : W * .6, z), y:mix(H / 2, P ? H * .32 : H * (L.tall ? .405 : .39), z), d:-sl * .5}; };
const inStrip = (t, x, y) => { const q = stripT(t), a = (x - W / 2 + (P ? 0 : q.d * W)) * q.s, b = (y - H / 2 + (P ? q.d * H : 0)) * q.s, co = Math.cos(q.r), si = Math.sin(q.r); return [q.x + a * co - b * si, q.y + a * si + b * co, q.s]; };
function strip(c, t) {
  const q = stripT(t), r = panelRects(t), z = q.z; if (z <= 0) return panels(c, t, r);
  c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.scale(q.s, q.s); c.translate(-W / 2, -H / 2); const m = (P ? W : H) * .17, far = (P ? H : W) * 2.2, gap = (P ? H : W) * .016;
  c.fillStyle = C.night; P ? c.fillRect(-m, -far, W + 2 * m, far * 2 + H) : c.fillRect(-far, -m, far * 2 + W, H + 2 * m);
  c.translate(P ? 0 : q.d * W, P ? q.d * H : 0);
  const step = (P ? H : W) / 16; for (let i = -34; i < 52; i++) { const a = i * step + step * .26, l = step * .5, k = m * .42; [-m * .72, (P ? W : H) + m * .3].forEach(o => { c.fillStyle = C.white; P ? c.fillRect(o, a, k, l) : c.fillRect(a, o, l, k); }); }
  for (let n = -2; n <= 2; n++) { c.save(); c.translate(P ? 0 : n * W, P ? n * H : 0); if (n && CH > H) { c.beginPath(); c.rect(0, 0, W, H); c.clip(); } panels(c, t, r); c.fillStyle = C.night; r.forEach(f => P ? c.fillRect(0, f[1] - gap / 2 * z, W, gap * z) : c.fillRect(f[0] - gap / 2 * z, 0, gap * z, H)); c.restore(); }
  c.restore();
}

/* ---------- 8: nib and hand ---------- */
const inkPt = s => { const [x, y, w] = L.nib, k = Math.min(W, H) * .034, a = s * w / (k * .9); return [x + s * w + Math.sin(a) * k * .8, y - Math.cos(a) * k * (1.05 + .5 * Math.sin(a * .37)) - s * H * .03]; };
const nibS = t => mix(.3, 1, seg(t, 12.6, 13.75));
const nibRot = () => P ? -.86 : -.64;
const nibHole = t => { const [x, y] = inkPt(nibS(t)), m = L.nib[3], r = nibRot(); return [x + Math.sin(r) * 74 * m, y - Math.cos(r) * 74 * m, 11 * m]; };
function nib(c, t) {
  const S = nibS(t); c.strokeStyle = C.white; c.lineWidth = Math.max(4, H * .007); c.lineJoin = c.lineCap = 'round'; c.beginPath(); const n = Math.ceil(420 * S); for (let i = 0; i <= n; i++) { const p = inkPt(S * i / n); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke();
  const tip = inkPt(S), body = [[-33, -150], [33, -152], [40, -420], [44, -1100], [-46, -1100], [-41, -420]], steel = [[0, 0], [-9, -20], [-34, -86], [-36, -112], [-24, -156], [24, -157], [36, -112], [34, -86], [9, -20]];
  at(c, tip[0], tip[1], L.nib[3], nibRot(), () => { c.save(); c.translate(62, 30); pg(c, C.dark, body); pg(c, C.dark, steel); c.restore(); pg(c, C.night, body); pg(c, C.grey, [[-37, -196], [36, -198], [38, -226], [-38, -224]]); pg(c, C.white, steel); pg(c, C.ox, [[-1.5, -8], [1.5, -8], [1.8, -66], [-1.8, -66]]); });
}
// one smooth silhouette: a sleek hand, a white cuff, a dark sleeve
const HAND = new Path2D('M-9 9 C-9 -5 12 -5 12 9 L14 72 C34 62 66 70 72 92 C78 118 70 150 62 180 L4 182 C-6 154 -26 130 -42 114 C-52 101 -38 89 -25 98 L-10 109 Z');
function hand(c, t) {
  const [bx, by, br] = L.btn, come = out(seg(t, 13.62, 13.95)), pr = io(seg(t, 14.2, 14.32)), m = br / 56, off = (1 - come) * 420 + (1 - pr) * 34;
  at(c, bx + (P ? 4 : 0) + Math.sin(.62) * off * m, by + br * .12 + Math.cos(.62) * off * m, m, -.62, () => {
    const sleeve = [[-18, 214], [82, 208], [112, 900], [-50, 900]];
    c.save(); c.translate(30, 16); c.fillStyle = C.tone; c.fill(HAND); pg(c, C.tone, sleeve); c.restore();
    c.fillStyle = C.night; c.fill(HAND); pg(c, C.night, sleeve); pg(c, C.paper, [[-8, 179], [71, 175], [79, 216], [-16, 220]]); disc(c, C.night, 62, 198, 4);
  });
}

/* ---------- the full stop: one long shot ---------- */
const mapPose = (t, i) => { const q = panelRects(t)[i], v = PIV[i], c = Math.cos(-.14), s = Math.sin(-.14), rr = i === 3; return inStrip(t, q.ix + (rr ? v[0] * c - v[1] * s : v[0]) * q.m, q.iy + (rr ? v[0] * s + v[1] * c : v[1]) * q.m).map((n, k) => k === 2 ? v[2] * q.m * n : n); };
const KEYS = [
  [-1, .5, () => L.disc],
  [1.12, 2.1, t => { const k = mach(t); return [k.x + mix(LENS[0], DIAL[0], k.q) * k.m, k.y + mix(LENS[1], DIAL[1], k.q) * k.m, mix(LENS[2], DIAL[2], k.q) * k.m]; }],
  [2.1, 3.42, t => { const k = mach(t); return [k.x + mix(LENS[0], DIAL[0], k.q) * k.m, k.y + mix(LENS[1], DIAL[1], k.q) * k.m, mix(LENS[2], DIAL[2], k.q) * k.m]; }],
  [3.9, 4.78, () => [L.eye[0], L.eye[1], L.eye[3] * .74]],
  [5.2, 12.45, t => { t = Math.min(t, SKIP[0]); const r = paper(t), q = io(seg(t, 5.9, 6.3)), h = t > 6.9 ? mix(L.la[1], L.lb[1], io(seg(t, 6.95, 7.45))) : r[1], e = (P ? [54, 50, 27] : [92, 84, 44]).map(v => v * L.k); return [r[0] + r[2] - mix(e[0], L.stamp[0], q), h + mix(e[1], L.stamp[1], q), mix(e[2], L.stamp[2], q)]; }],
  [12.88, 13.42, nibHole],
  [13.82, 14.36, t => { const p = Math.sin(Math.PI * seg(t, 14.2, 14.4)); return [L.btn[0], L.btn[1], L.btn[2] * (1 - p * .1)]; }],
  [14.86, 15.7, () => [L.btn[0], L.btn[1], Math.hypot(W, CH)]],
  [16.32, 99, () => logoPt(L.logo)]
];
function dotAt(t) {
  for (let i = 0; i < KEYS.length; i++) {
    const [a, b, f] = KEYS[i]; if (t >= a && t <= b) return f(t);
    const n = KEYS[i + 1]; if (n && t > b && t < n[0]) { const p = f(t), q = n[2](t), u = (t - b) / (n[0] - b), e = io(u); if (p[2] > W || q[2] > W) { const g = p[2] > q[2] ? 1 - Math.pow(1 - u, 3) : inn(u); return [mix(p[0], q[0], e), mix(p[1], q[1], e), Math.exp(mix(Math.log(p[2]), Math.log(q[2]), g))]; } const hop = Math.hypot(p[0] - q[0], p[1] - q[1]) * .16 * Math.sin(Math.PI * e) * 0; return [mix(p[0], q[0], e), mix(p[1], q[1], e) - hop, mix(p[2], q[2], e)]; }
  }
  return KEYS[0][2](t);
}

/* ---------- one frame of the film ---------- */
function render(c, t, under) {
  if (t >= 12.4 && t < 12.9) render(c, SKIP[0] - .0001, true);
  const d = dotAt(t), [dx, dy, dr] = d; let drawn = false; const dot = () => { drawn = true; disc(c, C.dot, dx, dy, dr); };
  if (t < 1.15) { // 1: the poster, then the camera goes into the i of films
    fillAll(c, STAGE); const z = seg(t, .5, 1.12), g = heads.h1.find(q => q.ch === 'i'), hs = heads.h1.size, e = z * z * (3 - 2 * z);
    const sw = (STEM[1] - STEM[0]) * hs / 100, sh = STEM[2] * hs / 100, s = Math.exp(e * Math.log(Math.max(W * 1.5 / sw, CH * 1.6 / sh)));
    const fx = g.x + STEM[0] * hs / 100 + sw / 2, fy = g.y + hs - sh / 2, mx = mix(fx, W / 2, io(z)), my = mix(fy, CH / 2, io(z));
    // the disc's shadow, falling away down and to the right
    if (z < 1) { const [ox, oy, r] = L.disc, k = r * .707; c.globalAlpha = 1 - seg(z, 0, .4); pg(c, FALL, [[ox + k, oy - k], [ox - k, oy + k], [ox - k + CH, oy + k + CH], [ox + k + CH, oy - k + CH]]); c.globalAlpha = 1; }
    c.save(); c.translate(mx, my); c.scale(s, s); c.translate(-fx, -fy); const word = col => { c.fillStyle = col; heads.h1.forEach(q => glyph(c, q, hs)); c.fillRect(fx - sw / 2 + .2, fy - sh / 2, sw - .4, sh); };
    word(INKED); c.restore();
    const wp = io(seg(z, .3, .82)); if (wp > 0) { c.save(); sheet(c, wp); c.clip(); c.translate(mx, my); c.scale(s, s); c.translate(-fx, -fy); word(C.ox); c.restore(); }
    machineBehind(c, t);
  }
  if (t >= 1.12 && t < 3.96) { // 2, 3
    fillAll(c, C.ox); const gone = io(seg(t, 2.02, 2.38)); const open = io(seg(t, 1.14, 1.42)), fl = io(seg(t, 2.05, 2.5)), k = mach(t), lx = k.x + mix(90, 50, k.q) * k.m, ly = k.y + mix(66, 71, k.q) * k.m, lh = 8 * k.m, [x, y, w, h] = L.screen;
    if (t < 2.55) { c.fillStyle = C.white; KIN.drop(c, heads.h2, seg(t, 1.14, 1.5), heads.h2.size); }
    const m = W + CH, tgt = [[-m, CH / 2 - 9], [-m, -m], [W + m, -m], [W + m, CH + m], [-m, CH + m], [-m, CH / 2 + 9]], scr = P ? [[lx, ly - lh], [x, y + h * .5], [x, y], [x + w, y], [x + w, y + h], [lx, ly + lh]] : [[lx, ly - lh], [x, y], [x + w, y], [x + w, y + h], [x, y + h], [lx, ly + lh]];
    const beam = mixP(scr.map(p => [mix(lx, p[0], open), mix(ly, p[1], open)]), tgt, inn(seg(t, 2.05, 2.5)));
    if (t > 1.14) { const floor = k.y + 96 * k.m; if (gone < 1) pg(c, C.dark, [[k.x + 10 * k.m, floor - 2], [k.x + 95 * k.m, floor - 2], [k.x + 95 * k.m + CH * .6, CH + 9], [k.x + 40 * k.m + CH * .3, CH + 9]]); pg(c, blend(C.white, STAGE, gone), beam); if (fl < 1 && open > .3) { const f = 1 - io(seg(t, 2.05, 2.3)), e = io(seg(open, .3, 1)) * f, b = Math.min(w, h) * .055; if (e > .01) reel(c, t, x + w / 2 - (w / 2 - b) * e, y + h / 2 - (h / 2 - b) * e, (w - 2 * b) * e, (h - 2 * b) * e); } }
    machine(c, t, C.white, C.ox); c.save(); c.beginPath(); poly(c, beam); c.clip(); machine(c, t, blend(C.night, INKED, gone), blend(C.white, STAGE, gone)); c.restore();
    if (t > 2.45) pg(c, LIGHT ? C.tone : C.black, [[L.phone[0] + 14 * L.phone[2], L.phone[1] + 95 * L.phone[2]], [L.phone[0] + 96 * L.phone[2], L.phone[1] + 95 * L.phone[2]], [W * .5 + CH * .5, CH + 9], [L.phone[0] + CH * .25, CH + 9]]), machine(c, t, INKED, STAGE);
    if (t > 2.45) {
      c.fillStyle = INKED; KIN.quiet(c, heads.h3, seg(t, 2.48, 2.86), heads.h3.size);
      const s = io(seg(t, 2.7, 3.35)); if (s > 0) { const X = k.x + 21 * k.m, Y0 = k.y + 24 * k.m, Y = Y0 + mix(4, 44, s) * k.m, sw = Math.sin(t * 6) * .12; c.save(); c.translate(X, Y0); c.rotate(sw * .4); c.strokeStyle = INKED; c.lineWidth = Math.max(1.6, k.m * .5); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, Y - Y0); c.stroke(); c.translate(0, Y - Y0); c.scale(k.m, k.m); disc(c, INKED, 0, 3.4, 3.1); disc(c, INKED, 0, -.6, 1.9); c.lineWidth = .75; for (let i = 0; i < 4; i++) [-1, 1].forEach(o => { c.beginPath(); c.moveTo(0, 2); c.lineTo(o * (5 + i * .4), -2.5 + i * 2.6); c.lineTo(o * (7 - i * .2), 1.5 + i * 3.1); c.stroke(); }); c.restore(); }
    }
    if (t > 3.38) disc(c, C.white, dx, dy, inn(seg(t, 3.36, 3.72)) * Math.hypot(W, CH) + dr);
  }
  if (t >= 3.42 && t < 8.6) { // 4, 5, 6
    const e = eyeAt(t);
    if (t < 4.78) { // lids: the whole screen becomes the eye
      if (t >= 3.96) fillAll(c, C.white);
      c.fillStyle = C.ox; c.beginPath(); c.rect(-2, -2, W + 4, CH + 4); poly(c, almond(...e)); c.fill('evenodd');
      { const [x, y, w, h] = e; if (w < W) { c.save(); c.beginPath(); c.rect(-2, -2, W + 4, CH + 4); poly(c, almond(...e)); c.clip('evenodd'); pg(c, C.dark, almond(x + w * .1, y + h * .42, w, h)); c.restore(); } }
    } else {
      const day = io(seg(t, 4.78, 5.08)), q = io(seg(t, 4.78, 5.2)); fillAll(c, C.ox);
      if (day > 0) { c.save(); sheet(c, day); c.clip(); fillAll(c, C.white); c.restore(); } // the light comes on with a hard edge
      if (t < 6.92 || thumb) {
        const shape = t > 7 ? rectP(...L.lb) : mixP(almond(...eyeAt(4.78)), rectP(...paper(t)), q), off = Math.min(W, H) * (P ? .022 : .028);
        if (day >= 1) { pg(c, C.shade, shape.map(p => [p[0] + off, p[1] + off])); pg(c, C.ox, shape); }
        else { pg(c, C.white, shape); c.save(); sheet(c, day); c.clip(); pg(c, C.ox, shape); c.restore(); }
        // the letter slides up over the envelope
        const up = io(seg(t, 5.92, 6.2)); if (up > 0) { const ys = shape.map(p => p[1]), xs = shape.map(p => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs), e = mix(y1 + 40, y0 - 40, up); c.save(); c.beginPath(); poly(c, shape); c.clip(); pg(c, C.paper, [[x0 - 9, e + 34], [x1 + 9, e - 34], [x1 + 9, y1 + 60], [x0 - 9, y1 + 60]]); c.restore(); }
      }
      if (thumb && t > 6.3) { const b = t > 7 ? L.lb : L.la; for (let i = 0; i < 8; i++) { const y = b[1] + b[3] * (.13 + i * .1); pg(c, C.night, [[b[0] + b[2] * .08, y], [b[0] + b[2] * (.55 + rnd(i + t) * .34), y], [b[0] + b[2] * (.55 + rnd(i + t) * .34), y + b[3] * .025], [b[0] + b[2] * .08, y + b[3] * .025]]); } }
    }
    if (!thumb && t >= 7.56 && t < 8.13) { const off = Math.min(W, H) * (P ? .022 : .028), r = rectP(...L.lb); pg(c, C.shade, r.map(p => [p[0] + off, p[1] + off])); pg(c, C.paper, r); }
    if (t > 3.8 && t < 5.4) { c.fillStyle = C.white; const o = seg(t, 4.76, 5.02); if (o < 1) { if (o > 0) heads.h4.forEach(g => glyph(c, g, heads.h4.size, 0, -io(o) * heads.h4.size * .4)); else KIN.fold(c, heads.h4, seg(t, 3.86, 4.18), heads.h4.size); } }
    if (t > 3.44 && t < 5.1) { // the handset lifts off and plays the eyebrow
      const k = mach(3.4), q = io(seg(t, 3.5, 3.98)), a = inn(seg(t, 4.78, 5.05)), bs = L.eye[2] * 1.12 / 100, hop = Math.sin(Math.PI * seg(t, 4.52, 4.7)) * -10;
      c.save(); c.translate(mix(k.x + 50 * k.m, L.eye[0], q) + a * W * .3, mix(k.y + 30 * k.m, L.eye[1] - L.eye[3] * (P ? 1.62 : 1.5), q) - hop - a * H * .8); c.rotate(-.07 * q + a * .9); const s = mix(k.m, bs, q); c.scale(s, s * mix(1, .82, q)); c.translate(-50, -30); handset(c, 1, t, C.night, C.night); c.restore();
    }
    if (t > 5.05 && t < 6.3) { c.save(); const r = paper(t); c.beginPath(); c.rect(...r); c.clip(); const o = inn(seg(t, 5.9, 6.12)); c.fillStyle = C.white; c.translate(0, o * r[3]); KIN.slide(c, heads.h5, seg(t, 5.08, 5.42), heads.h5.size); c.restore(); }
    if (t > 6.05) { c.fillStyle = C.night; if (t < 7.12) { const o = seg(t, 6.88, 7.1); KIN.rise(c, heads.a6, o ? 1 - inn(o) : seg(t, 6.08, 6.4), heads.a6.size, o ? -1 : 1); } if (t > 7.05) KIN.rise(c, heads.b6, seg(t, 7.08, 7.42), heads.b6.size); }
  }
  if (t >= 8.2 && t < 12.4) { if (t > 11.36) fillAll(c, C.white); if (P && t > 11.6) { strip(c, t); const e = io(seg(t, 11.55, 11.95)), y = mix(CH + 60, heads.c1.box[1] - 112, e); pg(c, C.white, [[-9, y + 26], [W + 9, y - 12], [W + 9, CH + 90], [-9, CH + 90]]); pg(c, C.white, [[-9, -9], [W + 9, -9], [W + 9, (nav.offsetHeight + 24) * e - 9], [-9, (nav.offsetHeight + 16) * e - 9]]); } else strip(c, t);
    if (t > 11.6) { c.fillStyle = C.night; KIN.rise(c, heads.c1, seg(t, 11.78, 12.1), heads.c1.size); } }
  if (t > 12.45 && t < 13.86) { c.save(); sheet(c, io(seg(t, 12.45, 12.85))); c.clip(); fillAll(c, C.ox); c.fillStyle = C.white; KIN.slide(c, heads.c2, seg(t, 12.74, 13.04), heads.c2.size); nib(c, t); c.restore(); }
  if (t > 11.6 && t < 12.4) { // loupe
    const o = io(seg(t, 11.72, 12)) * (1 - io(seg(t, 12.45, 12.7))), a = .9; if (o > 0) { at(c, dx, dy, dr / 100, -a + .3, () => pg(c, C.night, [[-11, 90], [11, 90], [16, 90 + 150 * o], [-16, 90 + 150 * o]])); } dot();
    if (o > 0) { c.save(); c.beginPath(); c.arc(dx, dy, dr * .84 * o, 0, TAU); c.clip(); c.fillStyle = C.white; c.fillRect(dx - dr, dy - dr, dr * 2, dr * 2); c.translate(dx, dy); c.scale(1.7, 1.7); c.translate(-dx, -dy); strip(c, t); c.restore(); }
  }
  if (t > 13.42 && t < 14.9) { c.save(); sheet(c, io(seg(t, 13.42, 13.82)), -1); c.clip(); fillAll(c, C.white); pg(c, C.tone, [[L.btn[0] + L.btn[2], L.btn[1] - L.btn[2]], [L.btn[0] - L.btn[2], L.btn[1] + L.btn[2]], [L.btn[0] - L.btn[2] + CH, L.btn[1] + L.btn[2] + CH], [L.btn[0] + L.btn[2] + CH, L.btn[1] - L.btn[2] + CH]]); c.fillStyle = C.night; KIN.drop(c, heads.c3, seg(t, 13.66, 13.95), heads.c3.size); disc(c, C.shade, L.btn[0], L.btn[1], L.btn[2] * 1.42 * out(seg(t, 13.6, 13.95))); c.restore(); }
  if (t > 15.7) { fillAll(c, STAGE); drawLogo(c, [L.logo[0] + W * .008, L.logo[1] + W * .008, L.logo[2]], LIGHT ? C.tone : C.black); drawLogo(c, L.logo, INKED); }
  const lidded = t > 3.42 && t < 4.78; if (lidded) { c.save(); c.beginPath(); poly(c, almond(...eyeAt(t))); c.clip(); }
  if (!drawn && !under) dot();
  // things that sit on top of the full stop
  if (t > 1.2 && t < 3.72) { const q = mach(t).q; if (q < .5) disc(c, C.white, dx, dy, dr * .55 * (1 - q * 2) * seg(t, 1.2, 1.4)); if (q > .5) { const e = seg(q, .5, 1) * (1 - seg(t, 3.42, 3.66)); for (let i = 0; i < 9; i++) { const a = -1.2 - i * .56 + (t - 2.6) * 1.6; disc(c, C.white, dx + Math.cos(a) * dr * .68, dy + Math.sin(a) * dr * .68, dr * .145 * e); } disc(c, C.night, dx, dy, dr * .3 * e); } }
  if (t > 3.6 && t < 5.15) { const o = io(seg(t, 3.62, 3.9)) * (1 - io(seg(t, 4.8, 5.05))), lk = {x:cl(look.x + Math.sin((t - 4.3) * 7) * .4, -1, 1), y:look.y}; disc(c, C.night, dx + lk.x * dr * .3, dy + lk.y * dr * .22, dr * .54 * o); disc(c, C.white, dx + lk.x * dr * .36 - dr * .17, dy + lk.y * dr * .28 - dr * .2, dr * .13 * o); }
  if (lidded) c.restore();
  if (lidded && t > 3.8) { const [x, y, w, h] = eyeAt(t), la = io(seg(t, 3.8, 4.05)), a = []; for (let i = 0; i <= 24; i++) { const u = i / 24; a.push([x - w + 2 * w * u, y - h * Math.sin(Math.PI * u) ** 1.02 - 2]); } for (let i = 24; i >= 0; i--) { const u = i / 24; a.push([x - w + 2 * w * u, y - h * mix(1, .44, la) * Math.sin(Math.PI * u) ** .55]); } pg(c, C.night, a); }
  if (!under && t > 5.15 && (t <= 5.95 || thumb && t < 8.2)) { const o = out(seg(t, 5.2, 5.5)); if (o > 0) postmark(c, dx, dy, dr, o, t > 6.1 ? C.night : C.white); }
  if (t > 9.95 && t < 10.7) { const e = Math.min(seg(t, 10, 10.14), 1 - seg(t, 10.5, 10.62)); if (e > 0) { c.save(); c.globalAlpha = e; buttonHoles(c, dx, dy, dr, C.white); c.restore(); } }
  if (t > 13.42 && t < 14.9) hand(c, t);
  if (t > 14.36 && t < 16.4) { c.save(); c.beginPath(); c.arc(dx, dy, dr, 0, TAU); c.clip(); if (t < 14.9) disc(c, C.dot, dx, dy, dr); pg(c, '#e8440b', [[W * .72, -9], [W + 9, -9], [W + 9, CH + 9], [W * .42, CH + 9]]); c.fillStyle = C.night; KIN.drop(c, heads.h9, seg(t, 14.62, 15.1), heads.h9.size); c.restore(); }
}
function machineBehind(c, t) { if (t > 1) { c.save(); machine(c, t, C.white, C.ox); c.restore(); } }
function postmark(c, x, y, r, o, col) {
  c.save(); c.strokeStyle = col; c.lineWidth = Math.max(1.8, r * .07); c.beginPath(); c.arc(x, y, r * 1.36, -1.6, -1.6 + TAU * o); c.stroke();
  for (let i = 0; i < 4; i++) { c.beginPath(); const y0 = y + (i - 1.5) * r * .5, x1 = x - r * 1.55, len = r * 2.3 * o; for (let k = 0; k <= 24; k++) { const u = k / 24; c[k ? 'lineTo' : 'moveTo'](x1 - len * u, y0 + Math.sin(u * 11) * r * .09); } c.stroke(); } c.restore();
}

/* ---------- opening: the full stop writes "ferro", hot iron cooling to ink, then lands and leads us into the first poster ---------- */
const HOLD_AT = 2.15, HOLD = .7; let held = 0; // the finished logo rests here, in seconds
const OPEN_LEN = 3, BAR = null, HOT = [255, 77, 18], WARM = [255, 176, 128]; let INK = [242, 241, 237];
const PEN = (() => { // the middle line of every letter in writing order, in logo units
  const ox = LOGO[4].tx, st = x => `M${x + 107} 262 L${x + 107} 762`, ar = x => `M${x + 107} 560 C${x + 112} 400 ${x + 190} 322 ${x + 360} 322`, pts = [];
  [[0, 'M362 116 L305 116 C226 116 195 152 195 228 L195 762'], [0, 'M58 318 L370 318'], [1, 'M450 506 L798 506 A188 190 0 1 0 778 622'], [2, st(842)], [2, ar(842)], [3, st(1156)], [3, ar(1156)], [4, `M${ox + 285} 322 A190 190 0 1 0 ${ox + 286} 322`]].forEach(([k, d]) => {
    const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); const len = e.getTotalLength(), n = Math.round(len / 13), a = e.getPointAtLength(0), z = pts[pts.length - 1];
    if (z) for (let i = 1, m = Math.max(3, Math.round(Math.hypot(a.x - z.x, a.y - z.y) / 34)); i < m; i++) { const u = i / m, q = u * u * (3 - 2 * u); pts.push({x:mix(z.x, a.x, q), y:mix(z.y, a.y, q) - Math.sin(Math.PI * u) * 46, k:-1}); }
    for (let i = 0; i <= n; i++) { const p = e.getPointAtLength(len * i / n); pts.push({x:p.x, y:p.y, k}); }
  });
  const N = pts.length - 1, pace = u => mix(u, u * u * (3 - 2 * u), .55); let u = 0; pts.forEach((p, i) => { while (pace(u) < i / N && u < 1) u += .0015; p.s = mix(.5, 1.65, u); });
  const span = [0, 1, 2, 3, 4].map(k => { const ids = pts.map((p, i) => p.k === k ? i : -1).filter(i => i >= 0); return [ids[0], ids[ids.length - 1]]; });
  return {pts, N, pace, span};
})();
function penAt(s) { // the full stop in logo units: [x, y, r]
  const {pts, N, pace} = PEN, m = [1120, 430], R = LDOT[2], r = 50;
  if (s < .28) return [m[0], m[1], R * 1.15 * out(seg(s, .02, .28))];
  if (s < .5) { const e = io(seg(s, .28, .5)); return [mix(m[0], pts[0].x, e), mix(m[1], pts[0].y, e) - Math.sin(Math.PI * e) * 120, mix(R * 1.15, r, e)]; }
  if (s < 1.65) { const f = pace(seg(s, .5, 1.65)) * N, i = Math.min(N - 1, Math.floor(f)), a = pts[i], b = pts[i + 1]; return [mix(a.x, b.x, f - i), mix(a.y, b.y, f - i), r]; }
  if (s < 1.95) { const u = seg(s, 1.65, 1.95); return [mix(pts[N].x, LDOT[0], mix(u, u * u, .35)), mix(pts[N].y, LDOT[1], u * u) - Math.sin(Math.PI * u) * 210, mix(r, R, u)]; }
  return LDOT;
}
function forge(c, box, s) {
  const {pts, span} = PEN; c.save(); c.translate(box[0], box[1]); c.scale(box[2], box[2]); c.translate(-55, -50); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 205;
  for (let n = 0; n < 5; n++) {
    const [a, b] = span[n]; if (s < pts[a].s) continue; c.save(); c.translate(LOGO[n].tx, 760); c.scale(1, -1);
    if (s > pts[b].s + .52) { c.fillStyle = `rgb(${INK})`; c.fill(LOGO[n].p); c.restore(); continue; }
    c.clip(LOGO[n].p); c.scale(1, -1); c.translate(-LOGO[n].tx, -760);
    for (let i = a; i < b && pts[i].s <= s; i++) { if (pts[i].k !== n || pts[i + 1].k !== n) continue; let j = i; while (j < Math.min(b, i + 4) && pts[j + 1].k === n && pts[j].s <= s) j++;
      const h = cl((s - pts[i].s) / .52), A = h < .45 ? HOT : WARM, B2 = h < .45 ? WARM : INK, u = h < .45 ? h / .45 : (h - .45) / .55; c.strokeStyle = `rgb(${A.map((v, q) => Math.round(mix(v, B2[q], u)))})`;
      c.beginPath(); c.moveTo(pts[i].x, pts[i].y); for (let q = i + 1; q <= j; q++) c.lineTo(pts[q].x, pts[q].y); c.stroke(); i = j - 1; if (j === i) i++; }
    c.restore();
  }
  c.restore();
}
function renderOpening(c, s) {
  fillAll(c, STAGE); const lb = L.open, go = io(seg(s, 2.15, 2.55)), box = lb.map((v, i) => mix(v, L.navlogo[i], go)), {pts, span} = PEN, lx = x => lb[0] + (x - 55) * lb[2], wipe = mix(CH + 80, -160, io(seg(s, 2.15, 2.65)));
  // a sheet of paper drops in behind each letter as the full stop starts writing it
  if (BAR) { const cut = [0, 1, 2, 3].map(k => lx(LOGO[k + 1].tx + 12)), E = [-9, ...cut, W + 9]; for (let k = 0; k < 5; k++) { const e = out(seg(s, pts[span[k][0]].s - .16, pts[span[k][0]].s + .3)); if (e <= 0) continue; const w = E[k + 1] - E[k] + 1.5, y = k % 2 ? CH * (1 - e) : CH * (e - 1), sl = (1 - e) * 60; pg(c, BAR[k], [[E[k], y - 9 + sl], [E[k] + w, y - 9 - sl], [E[k] + w, y + CH + 9 + sl], [E[k], y + CH + 9 - sl]]); } }
  if (go > 0) { c.save(); c.beginPath(); poly(c, [[-9, -9], [W + 9, -9], [W + 9, wipe - 8], [-9, wipe + 72]]); c.clip(); }
  forge(c, box, s); if (go > 0) c.restore();
  if (go > 0) { c.save(); c.beginPath(); poly(c, [[-9, wipe + 70], [W + 9, wipe - 10], [W + 9, CH + 9], [-9, CH + 9]]); c.clip(); fillAll(c, STAGE); { const [ox, oy, r] = L.disc, k = r * .707; c.globalAlpha = seg(s, 2.75, 3); pg(c, FALL, [[ox + k, oy - k], [ox - k, oy + k], [ox - k + CH, oy + k + CH], [ox + k + CH, oy - k + CH]]); c.globalAlpha = 1; } c.fillStyle = INKED; KIN.drop(c, heads.h1, seg(s, 2.42, 3), heads.h1.size); drawLogo(c, box, INKED); c.restore(); }
  // the full stop: a short tail while it moves, a squash when it lands, then it grows into the first scene's disc
  const g = io(seg(s, 2.2, 2.85)), scr = q => [lb[0] + (q[0] - 55) * lb[2], lb[1] + (q[1] - 50) * lb[2], q[2] * lb[2]];
  if (s > .28 && s < 2.02) for (let i = 14; i > 0; i--) { const q = scr(penAt(s - i * .0075)); c.globalAlpha = .5 * (1 - i / 15); disc(c, C.dot, q[0], q[1], q[2] * (1 - i / 17)); } c.globalAlpha = 1;
  const p = scr(penAt(s)).map((v, i) => mix(v, L.disc[i], g)), b = scr(penAt(s - .011)), dx = p[0] - b[0], dy = p[1] - b[1], stz = s < 1.95 ? Math.min(.3, Math.hypot(dx, dy) / (260 * lb[2])) : 0, sq = .2 * Math.sin(Math.PI * seg(s, 1.95, 2.16));
  c.save(); c.translate(p[0], p[1] + p[2] * sq); if (stz) c.rotate(Math.atan2(dy, dx)); c.scale(1 + stz + sq, 1 - stz * .7 - sq); disc(c, C.dot, 0, 0, p[2]); c.restore();
}

/* ---------- the words and links on top ---------- */
let UI = []; const uiSet = () => { UI = [[-9, INKED], [1.02, C.white], [2.3, INKED], [3.52, C.night], [3.82, C.white], [4.92, C.night], [12.72, C.white], [13.6, C.night], [14.66, C.night, 1], [15.98, INKED]]; uiNow = -1; };
const strA = $$('#la .strip'), strB = $$('#lb .strip'); let uiNow = -1, pmOn = null; const pm = $('#pm'), pmR = $('#pm g');
function words(t) {
  timed.forEach(o => { const [a, b, c, d] = o.t, i = calm.matches ? +(t >= a) : seg(t, a, b), x = calm.matches ? +(t > c) : seg(t, c, d), v = opening >= 0 && opening < 2.75 && a < 0 ? 0 : i * (1 - x), s = v.toFixed(3); if (s === o.s) return; o.s = s; o.el.style.opacity = v ? 1 - x : 0; o.el.style.clipPath = i < 1 ? `inset(-10% ${(100 - i * 100).toFixed(1)}% -10% -2%)` : 'none'; o.el.classList.toggle('on', v > .5); });
  let u = 0; UI.forEach((e, i) => { if (t >= e[0]) u = i; }); if (opening >= 0 && opening < 2.55) u = 0; // the notes sheet, moved one to one with the scroll
  const ay = CH - (scrollY - GAP * B), seen = ay < CH && ay > -aft.offsetHeight; aft.style.transform = `translateY(${ay.toFixed(1)}px)`;
  const inked = seen && ay < 38 && ay + aft.offsetHeight > 38; nav.classList.toggle('inked', inked); nav.classList.toggle('solid', !inked && opening < 0 && t > 8.34 && t < 11.45);
  if (u !== uiNow) { uiNow = u; root.style.setProperty('--ui', UI[u][1]); nav.classList.toggle('on-orange', !!UI[u][2]); }
  nav.style.visibility = opening >= 0 && opening < 2.8 ? 'hidden' : '';
  // email strips: cut out, then replaced
  const mv = (els, f) => els.forEach((el, i) => { const [x, y, r, on] = f(i, els.length); el.style.opacity = on ? 1 : ''; if (on) el.style.transform = x || y || r ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(3)}deg)` : 'none'; });
  mv(strA, (i, n) => { const e = inn(st(seg(t, 6.92, 7.36), i, n, .5)), s = i % 2 ? 1 : -1; return [s * e * W * 1.1, 0, 0, t >= 6.3 && t < 7.4 && e < 1]; });
  mv(strB, (i, n) => { const e = out(st(seg(t, 7.1, 7.6), i, n, .5)), s = i % 2 ? -1 : 1; const u = inn(st(seg(t, 8.12, 8.5), i, n, .35)); return [s * (1 - e) * W * 1.1, -u * H * 1.3, 0, t > 7.1 && u < 1 && e > 0]; });
  // the postmark has to sit on top of the paper, so here it is an element
  pmR.style.stroke = t < 6.08 ? C.white : C.night;
  const po = t > 5.95 && t < 8.5 && opening < 0; if (po !== pmOn) { pmOn = po; pm.style.visibility = po ? 'visible' : 'hidden'; } if (po) { const d = dotAt(t), u = inn(st(seg(t, 8.12, 8.5), 0, 5, .35)); pm.style.transform = `translate(${d[0].toFixed(1)}px,${d[1].toFixed(1)}px) scale(${(d[2] / 50).toFixed(4)})`; pmR.style.transform = `translateY(${(-u * H * 1.3 * 50 / d[2]).toFixed(1)}px)`; }
  // split screen copy
  const on = t > 8.5 && t < 11.45, r = on && panelRects(t); panelEls.forEach((p, i) => { const k = on ? seg(r[i][4], .72, 1) * seg(t, 8.56, 8.76) : 0; p.el.style.opacity = k; p.el.classList.toggle('on', k > .5); if (k > 0) { if (p.w !== r[i].pw) { p.w = r[i].pw; p.el.style.width = p.w + 'px'; } p.el.style.transform = `translate(${r[i].tx.toFixed(1)}px,${r[i].py.toFixed(1)}px)`; } });
  const e = out(seg(t, 15.92, 16.5)); roll.style.opacity = e > 0 ? 1 : 0; roll.classList.toggle('on', e > .9); roll.style.transform = `translateY(${((1 - e) * H).toFixed(1)}px)`;
  roll.style.clipPath = e < 1 ? `inset(0 0 ${Math.max(0, L.roll + (1 - e) * H - L.logo[1] + 14).toFixed(0)}px 0)` : 'none';
}

/* ---------- the score: scrolling plays a walking bass, in either direction. Off until asked for. ---------- */
const TITLE = document.title, sndB = $('#sound'); let ac = null, bus, hiss, step = 0, lastNote = 0;
const WALK = [38, 41, 45, 48, 50, 48, 45, 41, 43, 46, 50, 53, 55, 53, 50, 46, 38, 41, 45, 48, 50, 53, 50, 45, 45, 49, 52, 55, 46, 45, 43, 40]; // D minor, G minor, home, A7
const env = (g, t, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); };
function pluck(n, v = .5, d = .5) {
  const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((n - 69) / 12); f.type = 'lowpass'; f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(260, t + .22);
  env(g, t, v, d); o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + d + .05);
}
function brush(v, d, hz) {
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 1.4; env(g, t, v, d); s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + d + .05);
}
function bass() {
  if (!ac || ac.state !== 'running') return;
  const n = Math.floor(T * 8), now = performance.now(); if (n === step || now - lastNote < 85) return; lastNote = now; step = n;
  const quiet = T > 2.75 && T < 3.4; pluck(WALK[((n % 32) + 32) % 32], quiet ? .14 : .5); if (quiet) return; // the band goes quiet too
  if (n % 2) brush(.13, .09, 2300); else brush(.05, .16, 6200);
  if (POSTERS.some(p => Math.floor(p * 8) === n)) [62, 65, 69, 72].forEach(k => pluck(k, .1, .7));
}
sndB.onclick = () => {
  const on = sndB.getAttribute('aria-pressed') !== 'true'; sndB.setAttribute('aria-pressed', on); sndB.lastElementChild.textContent = on ? 'Sound on' : 'Sound off';
  if (!on) return ac && ac.suspend();
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .55; bus.connect(ac.destination); hiss = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  ac.resume().then(() => pluck(38, .5, .9));
};

/* ---------- playhead ---------- */
let last = 0, raf = 0, auto = null, tween = null;
const kick = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
const still = t => { let b = 0; POSTERS.forEach((p, i) => { if (Math.abs(p - t) < Math.abs(POSTERS[b] - t)) b = i; }); return POSTERS[b]; };
const dwell = t => { const i = POSTERS.findIndex(p => p > t); if (i < 1) return t; const a = POSTERS[i - 1], b = POSTERS[i], u = (t - a) / (b - a); return a + (b - a) * mix(u, u * u * (3 - 2 * u), .6); };
function paint() {
  const t = film(calm.matches ? still(T) : dwell(T)); cx0.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (opening >= 0) renderOpening(cx0, opening); else render(cx0, t);
  words(t); const d = dotAt(t), big = d[2] > Math.max(W, H) * .5 || opening >= 0; dotBtn.style.visibility = big ? 'hidden' : ''; if (!big) dotBtn.style.transform = `translate(${d[0].toFixed(1)}px,${d[1].toFixed(1)}px) scale(${(Math.max(d[2], 22) / 50).toFixed(4)})`;
}
// the mouse pointer is a small viewfinder. Its crosshair is exactly where the mouse is; the corners lock onto whatever can be clicked. The loop stops once it settles
const cur = $('#cur'), aim = $('#aim'), fine = matchMedia('(hover:hover) and (pointer:fine)'), eye1 = document.createElement('canvas'); eye1.width = 5; eye1.height = 1;
const eyeX = eye1.getContext('2d', {willReadFrequently:true}), FREE = [-27, -21, 54, 42], bright = p => .3 * p[0] + .59 * p[1] + .11 * p[2] > 90; let mouse = null, was = null, over = null, box4 = null, vfRaf = 0, vfLast = 0, seen = 0;
function vf(now) {
  vfRaf = 0; if (!mouse) return; const [x, y] = mouse, dt = vfLast ? Math.min(40, now - vfLast) / 1000 : 1 / 60, k = 1 - Math.exp(-dt * 18); vfLast = now;
  let q = over && over.isConnected && over.getBoundingClientRect(); if (q && (!q.width || q.width > W * .6)) q = null; const p = over === dotBtn ? 14 : 9;
  if (!q && box4) { box4[0] += x - was[0]; box4[1] += y - was[1]; } was = mouse; // free: moves one to one with the hand
  const g = q ? [q.left - p, q.top - p, q.width + 2 * p, q.height + 2 * p] : [x + FREE[0], y + FREE[1], FREE[2], FREE[3]]; let far = 0;
  if (!box4) box4 = g; box4 = box4.map((v, i) => { const d = g[i] - v; far = Math.max(far, Math.abs(d)); return Math.abs(d) < .3 ? g[i] : v + d * k; });
  aim.style.transform = `translate(${x}px,${y}px)`; aim.classList.toggle('lock', !!q && over !== dotBtn); cur.style.transform = `translate(${box4[0].toFixed(1)}px,${box4[1].toFixed(1)}px)`; cur.style.width = box4[2].toFixed(1) + 'px'; cur.style.height = box4[3].toFixed(1) + 'px';
  if (now - seen > 90 || far <= .3) { // black on pale and orange, white on dark
    seen = now; const at4 = [0, 1, 2, 3].map(n => [box4[0] + (n % 2) * box4[2], box4[1] + (n >> 1) * box4[3]]); [...at4, mouse].forEach(([a, b], n) => eyeX.drawImage(cv, cl(a, 0, W - 1) * DPR, cl(b, 0, H - 1) * DPR, 1, 1, n, 0, 1, 1));
    const d = eyeX.getImageData(0, 0, 5, 1).data; let pale = 0; for (let n = 0; n < 4; n++) pale += bright(d.subarray(n * 4)); cur.classList.toggle('dark', pale > 2);
    const m = q && over.classList.contains('btn') && getComputedStyle(over).backgroundColor.match(/[\d.]+/g); aim.classList.toggle('dark', bright(m && m[3] !== '0' ? m.map(Number) : d.subarray(16)));
  }
  if (far > .3) vfRaf = requestAnimationFrame(vf); else vfLast = 0;
}
const pointer = () => { if (mouse && !vfRaf) vfRaf = requestAnimationFrame(vf); };
const vfOff = () => { mouse = was = box4 = null; root.classList.remove('aiming'); };
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !fine.matches || calm.matches) return vfOff(); mouse = [e.clientX, e.clientY]; was = was || mouse; over = e.target.closest ? e.target.closest('a,button') : null; root.classList.add('aiming'); pointer(); }, {passive:true});
root.addEventListener('mouseover', () => setTimeout(pointer, 200), {passive:true}); // a button may still be changing colour
root.addEventListener('mouseleave', vfOff);
function frame(now) {
  raf = 0; const dt = last ? Math.min(24, now - last) / 1000 : 1 / 60; last = now; let live = false;
  if (opening >= 0) { if (hurry) opening += dt * 5; else if (opening < HOLD_AT) opening = Math.min(HOLD_AT, opening + dt * .8); else if (held < HOLD) held += dt; else opening += dt; if (opening >= OPEN_LEN) { opening = -1; hurry = false; held = 0; setTimeout(offerNight, 500); } live = true; }
  if (tween) { tween.t = Math.min(1, tween.t + dt / tween.d); const e = tween.t < .5 ? 2 * tween.t * tween.t : 1 - (2 - 2 * tween.t) ** 2 / 2; scrollTo(0, mix(tween.a, tween.b, e)); if (tween.t >= 1) tween = null; live = true; }
  if (auto) { auto.y += dt * B * .34; scrollTo(0, auto.y); if (auto.y >= yOf(END)) stopPlay(); live = true; }
  goal = cl(tOf(scrollY), 0, END); const df = goal - T; if (Math.abs(df) > .0006) { T += df * (1 - Math.exp(-dt * 9.5)); live = true; } else T = goal;
  if (T > 3.4 && T < 5.2) { const lx = look.tx - look.x, ly = look.ty - look.y; if (Math.abs(lx) + Math.abs(ly) > .004) { look.x += lx * (1 - Math.exp(-dt * 11)); look.y += ly * (1 - Math.exp(-dt * 11)); live = true; } }
  bass(); paint(); pointer(); if (live && !document.hidden) raf = requestAnimationFrame(frame);
}
let hurry = false;
const hurryUp = () => { if (opening >= 0) hurry = true; };
const stopAll = () => { hurryUp(); tween = null; stopPlay(); };
addEventListener('scroll', () => { hurryUp(); kick(); }, {passive:true});
// grain: one small noise tile, drawn once, never moves
{ const k = document.createElement('canvas'); k.width = k.height = 160; const x = k.getContext('2d'), d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i * .37) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); $('#grain').style.backgroundImage = `url(${k.toDataURL()})`; }
// a touch on Pause is left to its click, or the click would start the film again
['wheel', 'touchstart'].forEach(e => addEventListener(e, ev => { if (e === 'wheel' || !playB.contains(ev.target)) stopAll(); }, {passive:true}));
addEventListener('pointerdown', hurryUp);
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || calm.matches || T < 3.3 || T > 5.3) return; const v = Math.hypot(W, H) * .35, x = e.clientX - L.eye[0], y = e.clientY - L.eye[1], d = Math.hypot(x, y) || 1, k = Math.min(1, d / v); look.tx = x / d * k; look.ty = y / d * k; kick(); }, {passive:true});
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'Then it goes quiet…' : TITLE; if (document.hidden) { stopPlay(); cancelAnimationFrame(raf); raf = 0; } else kick(); });

const go = (t, d) => { stopPlay(); if (calm.matches || !d) { tween = null; scrollTo(0, yOf(t)); T = goal = t; kick(); return; } tween = {a:scrollY, b:yOf(t), t:0, d}; kick(); };
function next(dir = 1) { const from = tween ? tOf(tween.b) : tOf(scrollY), i = dir > 0 ? POSTERS.findIndex(p => p > from + .12) : POSTERS.findLastIndex(p => p < from - .12); if (i < 0) return dir > 0 ? rewind() : null; const t = POSTERS[i]; go(t, cl(Math.abs(t - tOf(scrollY)) * 1.15, .7, 1.9)); }
const rewind = () => go(0, 3.4);
// a jump is a hard cut: the full stop closes over the picture and opens on the new scene
function cut(t) {
  if (calm.matches || Math.abs(t - T) < 1.4) return go(t, calm.matches ? 0 : 1.1);
  stopPlay(); tween = null; const el = document.createElement('div'), d = dotAt(T), from = d[2] > W ? [W / 2, H / 2] : d; Object.assign(el.style, {position:'fixed', inset:0, zIndex:9, background:C.dot, pointerEvents:'none'}); document.body.append(el);
  const R = Math.hypot(W, H), at0 = `at ${from[0]}px ${from[1]}px`; el.animate([{clipPath:`circle(0px ${at0})`}, {clipPath:`circle(${R}px ${at0})`}], {duration:380, easing:'cubic-bezier(.6,0,.8,.4)', fill:'forwards'}).onfinish = () => { go(t); const q = dotAt(t), to = q[2] > W ? [W / 2, H / 2] : q, at1 = `at ${to[0]}px ${to[1]}px`; el.animate([{clipPath:`circle(${R}px ${at1})`}, {clipPath:`circle(0px ${at1})`}], {duration:520, delay:60, easing:'cubic-bezier(.2,.7,.2,1)', fill:'both'}).onfinish = () => el.remove(); };
}
const playB = $('#play'); function stopPlay() { if (!auto) return; auto = null; playB.setAttribute('aria-pressed', 'false'); playB.setAttribute('aria-label', 'Play the film'); playB.lastElementChild.textContent = 'Play the film'; }
playB.onclick = () => { hurryUp(); if (auto) return stopPlay(); if (scrollY >= yOf(END) - 4) { scrollTo(0, 0); T = 0; } tween = null; auto = {y:scrollY}; playB.setAttribute('aria-pressed', 'true'); playB.setAttribute('aria-label', 'Pause the film'); playB.lastElementChild.textContent = 'Pause'; kick(); };
dotBtn.onclick = $('#more').onclick = () => next(); $('#rewind').onclick = rewind;
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const k = a.getAttribute('href').slice(1); if (k in JUMP) { e.preventDefault(); cut(JUMP[k]); if (a.classList.contains('skip')) document.getElementById(k).focus({preventScroll:true}); } });
addEventListener('keydown', e => { if (e.key !== 'Tab') hurryUp(); if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') next(1); else if (e.key === 'ArrowLeft') next(-1); else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && e.target.tagName !== 'BUTTON') { tween = null; stopPlay(); } });
// tabbing to a link brings its scene on
aft.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; stopPlay(); tween = null; root.scrollLeft = 0; scrollTo(0, GAP * B + CH + e.target.offsetTop - H / 2); });
document.addEventListener('focusin', e => { const s = e.target.closest('.s'); if (!s || e.target === s || !e.target.matches(':focus-visible')) return; const t = play(+s.dataset.poster); if (Math.abs(T - t) > .3) { root.scrollLeft = 0; go(t); } });

/* ---------- start ---------- */
let sizeW = 0, sizeH = 0;
function resize() { const w = root.clientWidth, h = secs[0].clientHeight; if (w === sizeW && h === sizeH) return; const keep = sizeW ? tOf(scrollY) : null; sizeW = w; sizeH = h; layout(); if (keep !== null) scrollTo(0, yOf(keep)); kick(); }
addEventListener('resize', resize); calm.addEventListener('change', kick);
if (document.fonts) { const again = () => { measure(); layout(); kick(); }; document.fonts.load('800 100px Archivo').then(again, () => {}); document.fonts.ready.then(again); }
const themeB = $('#theme'), PAPER = {dark:C.white, light:'#ece6d9'};
const TONE0 = C.tone, SHADE0 = C.shade;
function theme(t, save) {
  root.dataset.theme = t; LIGHT = t === 'light'; C.white = PAPER[t]; C.tone = LIGHT ? '#d8d0bf' : TONE0; C.shade = LIGHT ? '#c6bda9' : SHADE0; root.style.setProperty('--white', C.white); STAGE = LIGHT ? C.white : C.night; INKED = LIGHT ? C.night : C.white; FALL = LIGHT ? C.tone : C.dark; INK = LIGHT ? [16, 14, 14] : [242, 241, 237]; uiSet();
  themeB.textContent = LIGHT ? 'Night mode' : 'Day mode'; $('meta[name=theme-color]').content = STAGE;
  if (save) try { localStorage.setItem('theme', t); } catch (e) {}
}
// once the film is up, a viewfinder focuses on the night mode button and lets go. Not for people who have already used it
function offerNight() { let used = null; try { used = localStorage.getItem('theme'); } catch (e) {} if (!used) themeB.classList.add('lit'); }
themeB.addEventListener('animationend', () => { themeB.classList.remove('lit'); });
theme(root.dataset.theme || 'light');
// switching modes cuts like the film does: a hard slanted wipe (style.css, mode-wipe). The canvas is redrawn inside the swap so the wipe reveals the new mode's film. Instant where motion is off or the browser has no view transitions
const swapTheme = () => { theme(LIGHT ? 'dark' : 'light', true); paint(); kick(); };
themeB.onclick = () => { themeB.classList.remove('lit'); if (document.startViewTransition && !calm.matches) { root.classList.add('wiping'); document.startViewTransition(swapTheme).finished.finally(() => root.classList.remove('wiping')); } else swapTheme(); };
layout(); sizeW = W; sizeH = H;
const hash = location.hash.slice(1); if (hash in JUMP) { history.replaceState(null, '', location.pathname); requestAnimationFrame(() => go(JUMP[hash])); }
else if (scrollY < 40 && !calm.matches) opening = 0;
if (opening < 0) setTimeout(offerNight, 900);
window.__film = {go, set:(t, raw) => { if (!raw) t = play(t); opening = -1; tween = null; scrollTo(0, yOf(t)); T = goal = t; paint(); }, open:s => { opening = s; paint(); cancelAnimationFrame(raf); raf = 1; }};
kick();
})();
