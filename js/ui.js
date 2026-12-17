// Gränssnittets grund: tryck, rullning och knappar. Allt ritas om varje bildruta; varje knapp anmäler sin yta
// med hit(), och ett tryck går till den yta som anmäldes sist (överst). block() spärrar allt under en ruta.
import { V, PAL, rect, panel, ribbon } from './gfx.js';
import { icon } from './art.js';
import { text, textW } from './font.js';
import { play } from './sound.js';

const P = { x: -1, y: -1, pressN: 0, down: false, sx: 0, sy: 0, moved: false, tap: null, scrollId: null, t0: 0 };
let hits = [], barrier = 0, only = null;
const scrolls = new Map();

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
  if (max > 0) { const bh = Math.max(8, Math.round(h * h / contentH)); rect(c, x + w - 2, y + Math.round((h - bh) * s.off / max), 2, bh, 'rgba(86,50,30,0.7)'); }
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
const px1 = (c, x, y) => rect(c, x, y, 1, 1, PAL.gul0);
export function button(c, x, y, w, h, label, fn, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const K = o.disabled ? KINDS.dark : kindOf(o.kind || 'wood');
  const down = hit(x, y - 2, w, h + 2, o.disabled ? o.onDisabled || null : fn, { quiet: o.quiet || (o.disabled && !o.onDisabled) }) && !o.disabled;
  const lip = h >= 16 ? 2 : 1, dy = down ? lip : 0;
  rect(c, x + 1, y + h, w - 2, 1, PAL.skugga);
  rect(c, x + 1, y + dy, w - 2, h - dy, K.edge); rect(c, x, y + 1 + dy, w, h - 2 - dy, K.edge);
  rect(c, x + 1, y + 1 + dy, w - 2, h - 2 - dy, K.mid);
  if (!down) rect(c, x + 1, y + h - 1 - lip, w - 2, lip, K.low);
  rect(c, x + 2, y + 1 + dy, w - 4, 1, K.top); rect(c, x + 1, y + 2 + dy, 1, Math.max(1, h - 5 - lip), K.top);
  const tw = textW(label) + (o.icon ? (label ? 18 : 16) : 0), tx = x + Math.round((w - tw) / 2), ty = y + Math.round((h - lip - 9) / 2) + 1 + dy;
  if (o.icon) icon(c, o.icon, tx, y + Math.round((h - lip - 16) / 2) + dy, o.disabled ? { alpha: 0.5 } : {});
  if (label) text(c, label, tx + (o.icon ? 18 : 0), ty, { color: o.disabled ? PAL.sten2 : K.ink });
  if (o.dot) dot(c, x + w - 5, y - 2);
}
export function dot(c, x, y) { rect(c, x, y, 6, 6, PAL.kontur); rect(c, x + 1, y + 1, 4, 4, PAL.rod1); rect(c, x + 1, y + 1, 2, 1, PAL.rod0); }
// rund ikonknapp: en träbricka
export function iconButton(c, x, y, name, fn, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const s = o.size || 22, down = hit(x - 3, y - 3, s + 6, s + 6, fn), dy = down ? 1 : 0;
  const K = o.on ? KINDS.go : kindOf(o.kind || 'wood');
  rect(c, x + 2, y + dy, s - 4, s - 1, K.edge); rect(c, x, y + 2 + dy, s, s - 5, K.edge); rect(c, x + 1, y + 1 + dy, s - 2, s - 3, K.edge);
  rect(c, x + 2, y + 1 + dy, s - 4, s - 3, K.mid); rect(c, x + 1, y + 2 + dy, s - 2, s - 5, K.mid);
  if (!down) rect(c, x + 2, y + s - 3, s - 4, 1, K.low);
  rect(c, x + 2, y + 1 + dy, s - 4, 1, K.top);
  icon(c, name, x + ((s - 16) >> 1), y + ((s - 17) >> 1) + dy);
  if (o.dot) dot(c, x + s - 5, y - 2);
  if (o.badge != null) { const tw = textW(String(o.badge)); rect(c, x + s - tw - 3, y + s - 9, tw + 4, 9, PAL.kontur); text(c, String(o.badge), x + s - tw - 1, y + s - 8, { color: PAL.gul1 }); }
}
// mörk slöja + ett pergament i träram med rött rubrikband. → { x, y, w, h } för innehållet
export function modal(c, w, h, title, onClose, kind = 'pap') {
  rect(c, 0, 0, V.W, V.H, 'rgba(20,14,36,0.74)');
  block();
  hit(0, 0, V.W, V.H, onClose || null, { quiet: true });
  w = Math.min(w, V.cw - 8); h = Math.min(h, V.H - V.top - V.bot - 20);
  const x = Math.round((V.W - w) / 2), y = Math.round(V.top + 6 + (V.H - V.top - V.bot - h) / 2);
  hit(x, y, w, h, null, { quiet: true });
  // träram
  rect(c, x - 3, y - 3, w + 6, h + 6, PAL.kontur); rect(c, x - 2, y - 2, w + 4, h + 4, PAL.natt2); rect(c, x - 2, y - 2, w + 4, 1, PAL.natt1); rect(c, x - 2, y + h + 1, w + 4, 1, PAL.natt3);
  rect(c, x - 1, y - 1, w + 2, 1, PAL.gul2); rect(c, x - 1, y + h, w + 2, 1, PAL.gul3);
  for (const [cx, cy] of [[x - 3, y - 3], [x + w - 1, y - 3], [x - 3, y + h - 1], [x + w - 1, y + h - 1]]) { rect(c, cx, cy, 4, 4, PAL.gul2); rect(c, cx, cy, 3, 1, PAL.gul0); px1(c, cx + 1, cy + 1); }
  panel(c, x, y, w, h, kind);
  if (title) ribbon(c, V.W / 2, y - 8, title);
  if (onClose) iconButton(c, x + w - 15, y - 10, 'close', onClose, { size: 20, kind: 'pap' });
  return { x: x + 8, y: y + 12, w: w - 16, h: h - 18 };
}
