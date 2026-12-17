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
// en form = funktion som bygger banan (utan beginPath)
export const poly = (pts, sharp = false) => (c) => trace(c, pts, sharp);
export const oval = (x, y, rx, ry, rot = 0) => (c) => { c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); c.closePath(); };
export const box = (x, y, w, h, r = 1) => (c) => { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

// fyll en form med cel-skuggning. col = [ljus, bas, skugga] eller en färg. o: { line, ink, sd (skuggans förskjutning), hl, noLine, alpha }
export function shape(c, build, col, o = {}) {
  const [lt, base, sh] = Array.isArray(col) ? (col.length >= 3 ? col : [col[0], col[0], col[1]]) : [null, col, null];
  if (o.alpha != null) { c.save(); c.globalAlpha = o.alpha; }
  c.beginPath(); build(c);
  c.fillStyle = base; c.fill();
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
