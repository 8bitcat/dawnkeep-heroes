// Vektorverktyget för Dawnkeeps cel-shading: mjuka former genom punkter (Catmull-Rom), fylld bas, en skuggmåne
// nedåt höger och en ljusmåne uppåt vänster (ljuset kommer uppifrån vänster), och sist en mörk tuschkontur.
// Figurer ritas en gång per pose i skärmens upplösning och sparas som bild (sprite()).
import { V } from './gfx.js';

export const INK = '#2a1c2e';
const BIG = 1e4;

// bygg en bana: punkter [[x,y],…]. o.sharp = raka kanter, annars mjuk kurva genom punkterna
function trace(c, pts, sharp) {
  const n = pts.length;
  if (sharp || n < 3) { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); return; }
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  c.closePath();
}
// Stilen: 'cel' (den mjuka tecknade stilen, standard) eller 'poly' (fasetterad polygrafik, prov 17 dec): ?stil=poly i adressen.
export const STIL = { poly: /[?&]stil=poly/.test(typeof location === 'object' ? location.search : '') };
// en form = funktion som bygger banan (utan beginPath). f.pts = formens hörn för polystilen
const withPts = (f, pts) => { f.pts = pts; return f; };
// punkter längs den mjuka kurvan (Catmull-Rom), k per sträcka
function smoothPts(pts, k) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  return out;
}
const perim = (pts) => pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
export const poly = (pts, sharp = false) => {
  const P = sharp || pts.length < 3 ? pts : smoothPts(pts, perim(pts) / pts.length > 7 ? 2 : 1);
  return withPts((c) => (STIL.poly ? trace(c, P, true) : trace(c, pts, sharp)), P);
};
export const oval = (x, y, rx, ry, rot = 0) => {
  rx = Math.max(0.1, rx); ry = Math.max(0.1, ry);
  const n = Math.max(7, Math.min(16, Math.round(Math.PI * (rx + ry) / 3))), P = [];
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; P.push([x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot)]); }
  return withPts((c) => { if (STIL.poly) { trace(c, P, true); return; } c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.closePath(); }, P);
};
export const box = (x, y, w, h, r = 1) => {
  r = Math.min(r, w / 2, h / 2); const q = r * 0.7;
  const P = r > 0.3 ? [[x + q, y], [x + w - q, y], [x + w, y + q], [x + w, y + h - q], [x + w - q, y + h], [x + q, y + h], [x, y + h - q], [x, y + q]] : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return withPts((c) => { if (STIL.poly) { trace(c, P, true); return; } c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }, P);
};

// ---- polystilen: formen blir en låg kupol av trianglar (ytterring, innerring, topp) som skuggas efter sin lutning
const LJUS = (() => { const v = [-0.55, -0.62, 0.56], l = Math.hypot(...v); return v.map((a) => a / l); })();
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (a) => `rgb(${a.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')})`;
function facetColor(lt, base, sh, b) {
  // b = ljusstyrka −1…1: −1 skugga, 0 bas, 1 ljus. Lite extra mörkt längst ner för djup.
  return b >= 0 ? rgb(mix(base, lt, Math.min(1, b * 1.15))) : rgb(mix(base, sh, Math.min(1, -b * 1.25)));
}
function polyFill(c, P, lt, base, sh) {
  const n = P.length; if (n < 3) return false;
  let cx = 0, cy = 0; for (const p of P) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
  let r = 0; for (const p of P) r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cy));
  if (r < 0.6) return false;
  // toppen förskjuten mot ljuset, innerringen halvvägs: ger en fasetterad, ädelstensaktig kupol
  const tx = cx - r * 0.12, ty = cy - r * 0.14, H = r * 0.9;
  const inner = P.map((p) => [tx + (p[0] - tx) * 0.52, ty + (p[1] - ty) * 0.52, H * 0.62]);
  const outer = P.map((p) => [p[0], p[1], 0]), top = [tx, ty, H];
  const L = hex2(lt), B = hex2(base), S0 = hex2(sh);
  const tri = (a, b, d) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const ln = Math.hypot(nx, ny, nz) || 1, dot = (nx * LJUS[0] + ny * LJUS[1] + nz * LJUS[2]) / ln;
    // lite variation mellan fasetterna (fast per triangel) ger den kristallaktiga polykänslan
    const jit = (Math.sin((a[0] * 12.9898 + a[1] * 78.233 + d[0] * 3.7) * 43758.5453) % 1) * 0.16;
    const bright = (dot - 0.56) * 3.3 + jit;
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath();
    const col = facetColor(L, B, S0, bright); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 0.25; c.fill(); c.stroke();
  };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(outer[i], outer[j], inner[j]); tri(outer[i], inner[j], inner[i]); tri(inner[i], inner[j], top); }
  return true;
}

// fyll en form med cel-skuggning. col = [ljus, bas, skugga] eller en färg. o: { line, ink, sd (skuggans förskjutning), hl, noLine, alpha }
export function shape(c, build, col, o = {}) {
  const [lt, base, sh] = Array.isArray(col) ? (col.length >= 3 ? col : [col[0], col[0], col[1]]) : [null, col, null];
  if (o.alpha != null) { c.save(); c.globalAlpha = o.alpha; }
  c.beginPath(); build(c);
  c.fillStyle = base; c.fill();
  if (STIL.poly && build.pts && lt && sh) {
    c.save(); c.beginPath(); build(c); c.clip(); polyFill(c, build.pts, lt, base, sh); c.restore();
    // kontur i en mörk ton av formens egen skugga (inte svart tusch), tunnare: polygrafik utan serietidningslinje
    if (!o.noLine) { c.beginPath(); build(c); c.strokeStyle = o.ink || rgb(mix(hex2(sh), hex2(INK), 0.55)); c.lineWidth = (o.line ?? 1) * 0.7; c.lineJoin = 'miter'; c.miterLimit = 3; c.stroke(); c.lineJoin = 'round'; }
    if (o.alpha != null) c.restore();
    return;
  }
  const sd = o.sd ?? 1.6, hl = o.hl ?? 1.1;
  if (sh && sd) crescent(c, build, -sd, -sd * 0.9, sh);
  if (lt && hl) crescent(c, build, hl, hl, lt);
  if (!o.noLine) { c.beginPath(); build(c); c.strokeStyle = o.ink || INK; c.lineWidth = o.line ?? 1; c.lineJoin = 'round'; c.stroke(); }
  if (o.alpha != null) c.restore();
}
// den del av formen som INTE täcks av samma form förskjuten (dx, dy): en måne längs kanten
function crescent(c, build, dx, dy, color) {
  c.save();
  c.beginPath(); build(c); c.clip();
  c.beginPath(); c.rect(-BIG, -BIG, 2 * BIG, 2 * BIG);
  c.translate(dx, dy); build(c);
  c.fillStyle = color; c.fill('evenodd');
  c.restore();
}
// platt fyllning utan kontur (detaljer: ögon, mönster, ljuspunkter)
export function flat(c, build, color, alpha) {
  if (alpha != null) { c.save(); c.globalAlpha = alpha; }
  c.beginPath(); build(c); c.fillStyle = color; c.fill();
  if (alpha != null) c.restore();
}
// tjock linje med kontur (stavar, skaft, bågsträngar). w = bredd
export function stick(c, pts, col, w = 2, o = {}) {
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); };
  c.lineCap = o.cap || 'round'; c.lineJoin = 'round';
  if (!o.noLine) { path(); c.strokeStyle = o.ink || INK; c.lineWidth = w + 2 * (o.line ?? 1); c.stroke(); }
  const [lt, base] = Array.isArray(col) ? col : [null, col];
  path(); c.strokeStyle = base; c.lineWidth = w; c.stroke();
  if (lt && w >= 1.6) { c.save(); c.translate(-w * 0.18, -w * 0.18); path(); c.strokeStyle = lt; c.lineWidth = w * 0.35; c.stroke(); c.restore(); }
  c.lineCap = 'round';
}
// tunn linje utan kontur
export function line(c, pts, color, w = 0.8) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
// glans/ljuspunkt
export function glint(c, x, y, r = 0.8, color = '#fffaf0') { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill(); }
// stjärnglimt (fyra spetsar)
export function sparkle(c, x, y, r, color = '#fffaf0') { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fillStyle = color; c.fill(); }

// färgramper: hex → [ljus, bas, skugga, mörk]
export function tone(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (240 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k * 0.8; }
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export const ramp = (hex) => [tone(hex, 0.32), hex, tone(hex, -0.28), tone(hex, -0.5)];

// sprite: rita en gång i skärmens upplösning och spara. w×h logiska punkter, origo (ox, oy) inne i bilden.
const cache = new Map();
export function sprite(key, w, h, ox, oy, fn) {
  const k = key + '@' + V.S.toFixed(3);
  let s = cache.get(k);
  if (!s) {
    const cv = document.createElement('canvas'), S = V.S;
    cv.width = Math.ceil(w * S); cv.height = Math.ceil(h * S);
    const c = cv.getContext('2d');
    c.setTransform(S, 0, 0, S, ox * S, oy * S); c.lineJoin = 'round'; c.lineCap = 'round';
    fn(c);
    s = { cv, w, h, ox, oy };
    if (cache.size > 900) cache.clear();
    cache.set(k, s);
  }
  return s;
}
// rita en sprite med origo i (x, y). o: { flip, alpha, scale, flash (vit siluett) }
export function drawSprite(c, s, x, y, o = {}) {
  const sc = o.scale || 1;
  c.save();
  if (o.alpha != null) c.globalAlpha = o.alpha;
  c.translate(x, y);
  if (o.flip) c.scale(-1, 1);
  if (sc !== 1) c.scale(sc, sc);
  c.drawImage(o.flash ? flashOf(s) : s.cv, -s.ox, -s.oy, s.w, s.h);
  c.restore();
}
function flashOf(s) {
  if (!s.flash) { const f = document.createElement('canvas'); f.width = s.cv.width; f.height = s.cv.height; const g = f.getContext('2d'); g.drawImage(s.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, f.width, f.height); s.flash = f; }
  return s.flash;
}
