// Gränssnittets grund: tryck, rullning och knappar. Allt ritas om varje bildruta; varje knapp anmäler sin yta
// med hit(), och ett tryck går till den yta som anmäldes sist (överst). block() spärrar allt under en ruta.
import { V, PAL, rect, rr, fillRR, vgrad, panel, ribbon } from './gfx.js';
import { icon } from './icons.js';
import { text, textW } from './font.js';
import { play } from './sound.js';

const P = { x: -1, y: -1, pressN: 0, down: false, sx: 0, sy: 0, moved: false, tap: null, scrollId: null, t0: 0 };
let hits = [], barrier = 0, only = null;
const scrolls = new Map();
// rutans kryss (för proven och granskningsfilmen: modals.js lägger det i G.rects.modal_x)
export let closeRect = null;

export function initInput(cv) {
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (V.W / r.width), y: (e.clientY - r.top) * (V.H / r.height) }; };
  cv.addEventListener('pointerdown', (e) => { const p = pos(e); Object.assign(P, { x: p.x, y: p.y, sx: p.x, sy: p.y, down: true, moved: false, scrollId: null, t0: performance.now(), pressN: (P.pressN | 0) + 1 });
    for (const [id, s] of scrolls) if (s.live && p.x >= s.x && p.x < s.x + s.w && p.y >= s.y && p.y < s.y + s.h) { P.scrollId = id; s.v = 0; }
    try { cv.setPointerCapture(e.pointerId); } catch { /* ok */ } e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => { if (!P.down) return; const p = pos(e), dy = p.y - P.y; P.x = p.x; P.y = p.y;
    if (Math.abs(p.x - P.sx) + Math.abs(p.y - P.sy) > 5) P.moved = true;
    const s = P.scrollId && scrolls.get(P.scrollId);
    if (s && P.moved) { s.off -= dy; s.v = -dy; } });
  const up = () => { if (!P.down) return; P.down = false; if (!P.moved) P.tap = { x: P.x, y: P.y }; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { P.down = false; });
}
export const pointer = P;
export function begin() { hits = []; barrier = 0; only = null; for (const s of scrolls.values()) s.live = false; }
// guiden (grundregel 1c): bara de här rutorna tar emot tryck den här bildrutan, resten av skärmen är nedtonad
export function focusOnly(rects) { only = rects; }
// anmäl en tryckyta. → true om fingret hålls nere på den just nu (för nedtryckt utseende)
export function hit(x, y, w, h, fn, o = {}) {
  hits.push({ x, y, w, h, fn, clip: clipStack[clipStack.length - 1] || null, quiet: o.quiet });
  return P.down && !P.moved && inside(P.x, P.y, x, y, w, h);
}
const inside = (px, py, x, y, w, h) => px >= x && px < x + w && py >= y && py < y + h;
export function block() { barrier = hits.length; }
export function end() {
  const tp = P.tap; P.tap = null;
  if (window.__prov && window.__tl) window.__tl.hits = hits.slice(barrier).map((h) => ({ x: h.x, y: h.y, w: h.w, h: h.h }));
  if (!tp) return;
  if (only && !only.some((r) => inside(tp.x, tp.y, r.x - 3, r.y - 3, r.w + 6, r.h + 6))) return;
  for (let i = hits.length - 1; i >= barrier; i--) {
    const h = hits[i];
    if (!inside(tp.x, tp.y, h.x, h.y, h.w, h.h)) continue;
    if (h.clip && !inside(tp.x, tp.y, h.clip.x, h.clip.y, h.clip.w, h.clip.h)) continue;
    if (!h.quiet) play('tap');
    h.fn?.(tp);
    return;
  }
}
// rullyta: → förskjutning i y. Anropa endScroll() efteråt.
const clipStack = [];
export function scroll(c, id, x, y, w, h, contentH) {
  let s = scrolls.get(id);
  if (!s) { s = { off: 0, v: 0 }; scrolls.set(id, s); }
  Object.assign(s, { x, y, w, h, live: true });
  const max = Math.max(0, contentH - h);
  if (!(P.down && P.scrollId === id)) { s.off += s.v; s.v *= 0.92; if (Math.abs(s.v) < 0.1) s.v = 0; }
  s.off = Math.max(0, Math.min(max, s.off));
  c.save(); c.beginPath(); c.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); c.clip();
  clipStack.push({ x, y, w, h });
  if (max > 0) { const bh = Math.max(8, Math.round(h * h / contentH)); fillRR(c, x + w - 2.4, y + (h - bh) * s.off / max, 2, bh, 1, 'rgba(60,40,90,0.55)'); }
  return Math.round(s.off);
}
export function endScroll(c) { clipStack.pop(); c.restore(); }
export function resetScroll(id) { scrolls.delete(id); }
export function scrollTo(id, off) { const s = scrolls.get(id) || { off: 0, v: 0 }; s.off = off; scrolls.set(id, s); }

// Knapparna är rundade plattor med en läpp (mörkare underkant) som försvinner när man trycker – Drömgården-stilen.
// kind: 'go' (glödorange huvudknapp), 'gold', 'teal', 'wood', 'pap' (pergament), 'red', 'dark' (låst)
// o: { kind, icon, disabled, dot, small }
const KINDS = {
  go: { top: PAL.glod0, mid: PAL.glod1, low: PAL.glod2, edge: PAL.glod3, ink: PAL.vit },
  gold: { top: PAL.gul0, mid: PAL.gul1, low: PAL.gul2, edge: PAL.gul3, ink: PAL.ink },
  teal: { top: PAL.kri0, mid: PAL.kri1, low: PAL.kri2, edge: PAL.kri3, ink: PAL.ink },
  wood: { top: PAL.tra0, mid: PAL.tra1, low: PAL.tra2, edge: PAL.tra4, ink: PAL.ink },
  pap: { top: PAL.vit, mid: PAL.pap0, low: PAL.pap2, edge: PAL.tra4, ink: PAL.ink },
  red: { top: PAL.rod0, mid: PAL.rod1, low: PAL.rod2, edge: PAL.rod3, ink: PAL.vit },
  dark: { top: PAL.plum2, mid: PAL.plum1, low: PAL.plum0, edge: PAL.kontur, ink: PAL.sten2 },
  night: { top: PAL.natt1, mid: PAL.natt2, low: PAL.natt3, edge: PAL.kontur, ink: PAL.vit },
  rose: { top: PAL.ros0, mid: PAL.ros1, low: PAL.ros2, edge: PAL.ros3, ink: PAL.ink },
  lila: { top: PAL.lila0, mid: PAL.lila1, low: PAL.lila2, edge: PAL.lila3, ink: PAL.vit },
};
const kindOf = (k) => KINDS[k] || KINDS.wood;
export function button(c, x, y, w, h, label, fn, o = {}) {
  const K = o.disabled ? KINDS.dark : kindOf(o.kind || 'wood');
  const down = hit(x, y - 2, w, h + 3, o.disabled ? o.onDisabled || null : fn, { quiet: o.quiet || (o.disabled && !o.onDisabled) }) && !o.disabled;
  const lip = h >= 16 ? 2 : 1.4, dy = down ? lip : 0, r = Math.min(6, h / 2.4);
  if (!down) { fillRR(c, x, y + 1.2, w, h, r, PAL.skugga); fillRR(c, x, y, w, h, r, K.edge); fillRR(c, x + 0.9, y + 0.9, w - 1.8, h - 1.8, r - 0.9, K.low); }
  else fillRR(c, x, y + dy, w, h - dy, r, K.edge);
  rr(c, x + 0.9, y + 0.9 + dy, w - 1.8, h - 1.8 - lip, r - 0.9); c.fillStyle = vgrad(c, y + dy, y + h - lip, [K.top, K.mid]); c.fill();
  c.save(); rr(c, x + 0.9, y + 0.9 + dy, w - 1.8, h - 1.8 - lip, r - 0.9); c.clip(); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(x, y + dy, w, Math.max(1.5, (h - lip) * 0.3)); c.restore();
  const big = h >= 22, sc = o.small ? 0.92 : big ? 1.12 : 1, isz = big ? 16 : 13;
  const tw = (label ? textW(label, sc, true) : 0) + (o.icon ? (label ? isz + 3 : isz) : 0), tx = x + (w - tw) / 2, ty = y + (h - lip - 9 * sc) / 2 + dy;
  if (o.icon) icon(c, o.icon, tx, y + (h - lip - isz) / 2 + dy, { size: isz, alpha: o.disabled ? 0.5 : 1 });
  if (label) text(c, label, tx + (o.icon ? isz + 3 : 0), ty, { color: o.disabled ? PAL.sten1 : K.ink, scale: sc, bold: true, shadow: K.ink === PAL.vit ? 'rgba(40,20,40,0.45)' : null });
  if (o.dot) dot(c, x + w - 5, y - 2);
}
export function dot(c, x, y) { c.beginPath(); c.arc(x + 3, y + 3, 3.4, 0, Math.PI * 2); c.fillStyle = PAL.kontur; c.fill(); c.beginPath(); c.arc(x + 3, y + 3, 2.5, 0, Math.PI * 2); c.fillStyle = PAL.rod1; c.fill(); c.beginPath(); c.arc(x + 2.3, y + 2.2, 0.9, 0, Math.PI * 2); c.fillStyle = PAL.rod0; c.fill(); }
// rund ikonknapp: en emaljerad bricka med guldkant
export function iconButton(c, x, y, name, fn, o = {}) {
  const s = o.size || 22, down = hit(x - 3, y - 3, s + 6, s + 6, fn), dy = down ? 1 : 0, r = s / 2;
  const K = o.on ? KINDS.go : kindOf(o.kind || 'night');
  if (!down) { c.beginPath(); c.arc(x + r, y + r + 1.2, r, 0, Math.PI * 2); c.fillStyle = PAL.skugga; c.fill(); }
  c.beginPath(); c.arc(x + r, y + r + dy, r, 0, Math.PI * 2); c.fillStyle = K.edge; c.fill();
  c.beginPath(); c.arc(x + r, y + r + dy, r - 1, 0, Math.PI * 2); c.fillStyle = vgrad(c, y, y + s, [K.top, K.low]); c.fill();
  c.beginPath(); c.arc(x + r, y + r + dy, r - 2.2, 0, Math.PI * 2); c.strokeStyle = PAL.gul2; c.lineWidth = 0.7; c.stroke();
  const is = Math.round(s * 0.62);
  icon(c, name, x + (s - is) / 2, y + (s - is) / 2 + dy, { size: is });
  if (o.dot) dot(c, x + s - 5, y - 2);
  if (o.badge != null) { const b = String(o.badge), tw = textW(b, 0.8, true); fillRR(c, x + s - tw - 4, y + s - 8, tw + 5, 9, 4, PAL.kontur); text(c, b, x + s - tw - 1.5, y + s - 7.4, { color: PAL.gul1, scale: 0.8, bold: true }); }
}
// mörk slöja + pergament i nattindigo ram med guldkant och rubrikband. → { x, y, w, h } för innehållet
export function modal(c, w, h, title, onClose, kind = 'pap') {
  closeRect = null;
  rect(c, 0, 0, V.W, V.H, 'rgba(16,10,34,0.72)');
  block();
  hit(0, 0, V.W, V.H, onClose || null, { quiet: true });
  w = Math.min(w, V.cw - 8); h = Math.min(h, V.H - V.top - V.bot - 20);
  const x = Math.round((V.W - w) / 2), y = Math.round(V.top + 6 + (V.H - V.top - V.bot - h) / 2);
  hit(x, y, w, h, null, { quiet: true });
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10 * V.S; c.shadowOffsetY = 3 * V.S; fillRR(c, x - 4, y - 4, w + 8, h + 8, 8, PAL.kontur); c.restore();
  rr(c, x - 3, y - 3, w + 6, h + 6, 7); c.fillStyle = vgrad(c, y, y + h, [PAL.natt1, PAL.natt3]); c.fill();
  rr(c, x - 1.6, y - 1.6, w + 3.2, h + 3.2, 6); c.strokeStyle = PAL.gul2; c.lineWidth = 1; c.stroke();
  for (const [cx, cy] of [[x - 2, y - 2], [x + w + 2, y - 2], [x - 2, y + h + 2], [x + w + 2, y + h + 2]]) { c.beginPath(); c.moveTo(cx, cy - 3.4); c.lineTo(cx + 3.4, cy); c.lineTo(cx, cy + 3.4); c.lineTo(cx - 3.4, cy); c.closePath(); c.fillStyle = PAL.gul1; c.fill(); c.strokeStyle = PAL.kontur; c.lineWidth = 0.7; c.stroke(); }
  panel(c, x, y, w, h, kind, 4);
  if (title) ribbon(c, V.W / 2, y - 9, title);
  // stängkrysset innanför skärmen: tryckytan (22 + 3 runtom ≈ 50 pt) slutar 1 enhet innanför rutans högra kant
  if (onClose) { iconButton(c, x + w - 24, y - 12, 'close', onClose, { size: 22, kind: 'night' }); closeRect = { x: x + w - 24, y: y - 12, w: 22, h: 22 }; }
  return { x: x + 8, y: y + 12, w: w - 16, h: h - 18 };
}
