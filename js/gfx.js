// Ritytan och grundgrafiken för Dawnkeep Heroes: högupplöst canvas (en logisk punkt = V.S skärmpixlar, utan
// pixelkänsla), mjuka former och gryningsstilens paneler – nattindigo med guldkant, pergament och rosa gryning.
// Logisk bredd 216–264, stående. Allt ritas i koden, inga bildfiler (BESLUT.md 2026-12-17: cel-shading, inte pixel).
import { text, textW } from './font.js';

export const PAL = {
  kontur: '#2a1c2e', ink: '#3a2638', ink2: '#5a4058', plum0: '#1e1838', plum1: '#2b2550', plum2: '#3d3570',
  tra0: '#e8b878', tra1: '#c98e52', tra2: '#a46a3a', tra3: '#7c4a2a', tra4: '#56321e',
  pap0: '#fff6e4', pap1: '#f6e6c6', pap2: '#e6cc9c', pap3: '#c8a468', pap4: '#9c7a48',
  sten0: '#e4dfd6', sten1: '#b8b0a6', sten2: '#8e8680', sten3: '#665f5c', sten4: '#45403f',
  gul0: '#fff2b0', gul1: '#f8d25a', gul2: '#dca234', gul3: '#a87020',
  rod0: '#ffa08c', rod1: '#ec6450', rod2: '#c43e40', rod3: '#8c2640',
  gras0: '#b4e070', gras1: '#86c450', gras2: '#5ea43e', gras3: '#40803a', gras4: '#2c5e30',
  vat0: '#b0e8f4', vat1: '#6cc4e4', vat2: '#3e9ad0', vat3: '#2a70b0', vat4: '#1e4c84',
  kri0: '#a4e0d4', kri1: '#6cc0b4', kri2: '#44a09c', kri3: '#2e7070',
  glod0: '#ffc080', glod1: '#f88c44', glod2: '#de5a30', glod3: '#9a3420',
  lila0: '#e8c4f8', lila1: '#b07cdc', lila2: '#8050b0', lila3: '#56307e',
  bla0: '#c0dcff', bla1: '#6098e4', bla2: '#3e6cc0', bla3: '#28488c',
  vit: '#fffaf0', vit1: '#f2e8d4', vit2: '#d8c8ac',
  natt0: '#9a8ad8', natt1: '#6656a8', natt2: '#433a7c', natt3: '#2e2858', natt4: '#1e1838',
  ros0: '#ffdcd0', ros1: '#f6a8a0', ros2: '#dc7280', ros3: '#a44a66',
  skugga: 'rgba(24,14,40,0.28)',
};

export const cv = document.getElementById('game');
export const ctx = cv.getContext('2d');
// V: logisk storlek, skala (skärmpixlar per logisk punkt, inte heltal), säkra marginaler och innehållskolumnen
export const V = { W: 216, H: 400, S: 5, top: 0, bot: 0, cx: 0, cw: 216 };

let probe = null;
function insets() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, bot: parseFloat(cs.paddingBottom) || 0 };
}
export function resize() {
  const dpr = window.devicePixelRatio || 1, iw = window.innerWidth, ih = window.innerHeight;
  const dw = Math.round(iw * dpr), dh = Math.round(ih * dpr);
  const S = Math.max(1, Math.min(dw / 216, dh / 400));
  V.S = S; V.W = Math.floor(dw / S); V.H = Math.floor(dh / S);
  cv.width = dw; cv.height = dh;
  cv.style.width = iw + 'px'; cv.style.height = ih + 'px';
  const ins = insets();
  let top = ins.top, bot = ins.bot;
  const native = !!window.Capacitor?.isNativePlatform?.();
  if (native && top === 0 && ih / iw > 2) { top = 50; bot = 30; }
  const q = new URLSearchParams(location.search);
  if (q.has('notch')) { top = 59; bot = 34; }
  V.top = Math.ceil(top * dpr / S); V.bot = Math.ceil(bot * dpr / S);
  V.cw = Math.min(V.W, 264); V.cx = Math.floor((V.W - V.cw) / 2);
}
// varje bildruta: logiska koordinater
export function frameSetup() { ctx.setTransform(V.S, 0, 0, V.S, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }

// ---------- små hjälpare ----------
export function rect(c, x, y, w, h, col) { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(x, y, w, h); }
export function px(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rnd = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
export function blit(c, img, x, y, w, h) { if (!img) return; if (w) c.drawImage(img, x, y, w, h); else c.drawImage(img, x, y); }
export function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function fillRR(c, x, y, w, h, r, col) { rr(c, x, y, w, h, r); c.fillStyle = col; c.fill(); }
export function vgrad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s)); return g; }
// mjuk markskugga
export function shadow(c, cx, cy, rx, ry = 2) {
  c.save(); c.fillStyle = PAL.skugga; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.restore();
}

// ---------- paneler ----------
// kind: 'pap' (pergament), 'note' (lapp), 'night' (nattindigo), 'dark' (låst), 'dawn' (rosa), 'gold', 'teal', 'wood'
const PANEL = {
  pap: { a: PAL.pap0, b: PAL.pap1, edge: PAL.natt3, trim: PAL.gul2 },
  note: { a: PAL.pap0, b: PAL.pap2, edge: PAL.tra4, trim: null },
  wood: { a: PAL.tra1, b: PAL.tra2, edge: PAL.tra4, trim: PAL.tra0 },
  night: { a: PAL.natt2, b: PAL.natt3, edge: PAL.kontur, trim: PAL.gul2 },
  dark: { a: PAL.natt3, b: PAL.natt4, edge: PAL.kontur, trim: PAL.natt1 },
  dawn: { a: PAL.ros0, b: PAL.ros1, edge: PAL.ros3, trim: PAL.gul1 },
  gold: { a: PAL.gul0, b: PAL.gul1, edge: PAL.gul3, trim: PAL.vit },
  teal: { a: PAL.kri0, b: PAL.kri1, edge: PAL.kri3, trim: PAL.vit },
};
export function panel(c, x, y, w, h, kind = 'pap', r = 5) {
  const K = PANEL[kind] || PANEL.pap;
  c.save();
  c.shadowColor = 'rgba(16,8,32,0.35)'; c.shadowBlur = 4 * V.S; c.shadowOffsetY = 1.5 * V.S;
  fillRR(c, x, y, w, h, r, K.edge);
  c.restore();
  rr(c, x + 1, y + 1, w - 2, h - 2, r - 1); c.fillStyle = vgrad(c, y, y + h, [K.a, K.b]); c.fill();
  if (K.trim && w > 20 && h > 14) { rr(c, x + 2.5, y + 2.5, w - 5, h - 5, r - 2); c.strokeStyle = K.trim; c.globalAlpha = 0.85; c.lineWidth = 0.8; c.stroke(); c.globalAlpha = 1; }
  c.save(); rr(c, x + 1, y + 1, w - 2, h - 2, r - 1); c.clip(); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x, y + 1, w, Math.min(6, h * 0.18)); c.restore();
}
// rubrik-/flikband: nattindigo med guldlinje
export function band(c, x, y, w, h) {
  c.fillStyle = vgrad(c, y, y + h, [PAL.natt2, PAL.natt3]); c.fillRect(x, y, w, h);
  c.fillStyle = PAL.gul2; c.fillRect(x, y + h - 1.2, w, 1.2);
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x, y, w, 1);
}
// rubrikband (modaler): nattband med guldkant och kluvna ändar
export function ribbon(c, cx, y, label) {
  const tw = textW(label, 1.1, true) + 22, x = cx - tw / 2, h = 15;
  c.beginPath(); c.moveTo(x - 6, y + 3); c.lineTo(x + 2, y + 3); c.lineTo(x + 2, y + h + 1); c.lineTo(x - 6, y + h + 1); c.lineTo(x - 2, y + h / 2 + 2); c.closePath();
  c.moveTo(x + tw + 6, y + 3); c.lineTo(x + tw - 2, y + 3); c.lineTo(x + tw - 2, y + h + 1); c.lineTo(x + tw + 6, y + h + 1); c.lineTo(x + tw + 2, y + h / 2 + 2); c.closePath();
  c.fillStyle = PAL.natt3; c.fill(); c.strokeStyle = PAL.kontur; c.lineWidth = 0.8; c.stroke();
  fillRR(c, x, y, tw, h, 3, PAL.kontur);
  rr(c, x + 0.8, y + 0.8, tw - 1.6, h - 1.6, 2.5); c.fillStyle = vgrad(c, y, y + h, [PAL.natt1, PAL.natt2]); c.fill();
  rr(c, x + 2, y + 2, tw - 4, h - 4, 2); c.strokeStyle = PAL.gul1; c.lineWidth = 0.7; c.stroke();
  text(c, label, cx, y + 3, { align: 'c', color: PAL.gul0, scale: 1.1, bold: true, title: true, shadow: PAL.kontur });
}
// mätare
const RAMP = { gul: [PAL.gul0, PAL.gul2], gras: [PAL.gras0, PAL.gras3], rod: [PAL.rod0, PAL.rod2], kri: [PAL.kri0, PAL.kri2], vat: [PAL.vat0, PAL.vat3], natt: [PAL.natt0, PAL.natt2], ros: [PAL.ros0, PAL.ros2], lila: [PAL.lila0, PAL.lila2], bla: [PAL.bla0, PAL.bla2], glod: [PAL.glod0, PAL.glod2] };
export function meter(c, x, y, w, h, f, col = 'gul') {
  const R = RAMP[col] || RAMP.gul, r = h / 2;
  fillRR(c, x, y, w, h, r, PAL.kontur);
  fillRR(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, r - 0.7, 'rgba(255,255,255,0.10)');
  const fw = (w - 1.4) * Math.max(0, Math.min(1, f));
  if (fw > 0.5) { rr(c, x + 0.7, y + 0.7, Math.max(h - 1.4, fw), h - 1.4, r - 0.7); c.fillStyle = vgrad(c, y, y + h, R); c.fill(); if (h > 3) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 1.5, y + 1.1, Math.max(0, fw - 2), Math.max(0.6, h * 0.18)); } }
}

export { text, textW };
