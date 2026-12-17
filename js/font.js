// Texten i Dawnkeep Heroes: systemets mjuka typsnitt i full upplösning (inget pixeltypsnitt, BESLUT.md 2026-12-17).
// Brödtext i en rundad sans (Avenir Next på iPhone), rubriker i en serif (Palatino/Georgia). Alla 15 språk har sina
// tecken i systemets typsnitt. Storlek i logiska punkter: 8 som standard, o.scale multiplicerar. y = textens överkant.
export const LINE = 11;
const SANS = '"Avenir Next", "Avenir", "Segoe UI", "Helvetica Neue", system-ui, sans-serif';
const SERIF = '"Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif';
export const BASE = 8;
const fontOf = (scale = 1, bold = false, title = false) => `${title ? '700' : bold ? '700' : '600'} ${(BASE * scale).toFixed(2)}px ${title ? SERIF : SANS}`;
let mc = null;
const meas = () => mc || (mc = document.createElement('canvas').getContext('2d'));
const wcache = new Map();
// priser från App Store kan ha vilka tecken som helst – systemets typsnitt har dem
export const known = () => true;
export function textW(s, scale = 1, bold = false, title = false) {
  s = String(s);
  const k = s + '|' + scale + bold + title;
  let w = wcache.get(k);
  if (w == null) { const m = meas(); m.font = fontOf(scale, bold, title); w = m.measureText(s).width; if (wcache.size > 4000) wcache.clear(); wcache.set(k, w); }
  return w;
}
// o: { color, scale, align: 'l'|'c'|'r', shadow: färg, outline: färg, bold, title }
export function text(c, s, x, y, o = {}) {
  s = String(s);
  const scale = o.scale || 1;
  c.font = fontOf(scale, o.bold, o.title);
  c.textBaseline = 'top';
  c.textAlign = o.align === 'c' ? 'center' : o.align === 'r' ? 'right' : 'left';
  const yy = y + 0.6 * scale;
  if (o.outline) { c.lineWidth = 2.2 * scale; c.strokeStyle = o.outline; c.lineJoin = 'round'; c.strokeText(s, x, yy); }
  if (o.shadow) { c.fillStyle = o.shadow; c.fillText(s, x, yy + 0.8 * scale); }
  c.fillStyle = o.color || '#f2e8d4';
  c.fillText(s, x, yy);
  c.textAlign = 'left';
}
export function wrap(s, maxW, scale = 1, bold = false) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (textW(test, scale, bold) <= maxW || !line) line = test; else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}
// radbruten text; n = högst så många tecken (skrivmaskinseffekt). → antal rader
export function para(c, s, x, y, maxW, o = {}) {
  const lines = wrap(s, maxW, o.scale || 1, o.bold), lh = (o.lh || LINE) * (o.scale || 1);
  let left = o.n == null ? Infinity : o.n;
  lines.forEach((ln, i) => {
    if (left <= 0) return;
    const shown = left >= ln.length ? ln : ln.slice(0, left);
    left -= ln.length + 1;
    text(c, shown, o.align === 'c' ? x + maxW / 2 : x, y + i * lh, o);
  });
  return lines.length;
}
