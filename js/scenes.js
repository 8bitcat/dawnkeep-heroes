// Bakgrunderna i Dawnkeep Heroes, i vektor: borggården i gryningsljus (första sidan) och en stridsmiljö per område
// (ängen, törnskogen, kryptan, glödtopparna, skymningstornet). Ritas en gång per storlek och sparas.
import { shape, flat, stick, line, glint, sparkle, poly, oval, box, tone, sprite, drawSprite, STIL } from './vec.js';
import { vgrad } from './gfx.js';

// himmel och mark: en mjuk övergång, eller i polystilen ett nät av oregelbundna trianglar i övergångens färger
const hexA = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function gradAt(stops, t) { const k = Math.max(0, Math.min(1, t)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(k)), f = k - i, a = hexA(stops[i]), b = hexA(stops[i + 1]); return a.map((v, j) => v + (b[j] - v) * f); }
function fillGrad(c, x, y, w, h, y0, y1, stops) {
  if (!STIL.poly) { c.fillStyle = vgrad(c, y0, y1, stops); c.fillRect(x, y, w, h); return; }
  const cs = 16, nx = Math.ceil(w / cs) + 1, ny = Math.ceil(h / cs) + 1, rnd = (i, j, k) => ((Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453) % 1 + 1) % 1;
  const P = (i, j) => [x + i * cs + (i > 0 && i < nx ? (rnd(i, j, 1) - 0.5) * cs * 0.7 : 0), y + j * cs + (j > 0 && j < ny ? (rnd(i, j, 2) - 0.5) * cs * 0.7 : 0)];
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const tri = (a, b, d, k) => { const cy = (a[1] + b[1] + d[1]) / 3, col = gradAt(stops, (cy - y0) / (y1 - y0)), j = 1 + (rnd(a[0], cy, k) - 0.5) * 0.09; const st = `rgb(${col.map((v) => Math.round(Math.min(255, v * j))).join(',')})`; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath(); c.fillStyle = st; c.strokeStyle = st; c.lineWidth = 0.4; c.fill(); c.stroke(); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); if ((i + j) % 2) { tri(a, b, e, 1); tri(a, e, d, 2); } else { tri(a, b, d, 1); tri(b, e, d, 2); } }
  c.restore();
}
const hills = (c, w, y, amp, col, seed, n = 5) => { const pts = [[-4, y + 40]]; for (let i = 0; i <= n; i++) pts.push([i * w / n, y - amp * (0.5 + 0.5 * Math.sin(seed + i * 1.7))]); pts.push([w + 4, y + 40]); shape(c, poly(pts), col, { line: 0.9, sd: 0, hl: 1.2 }); };
const cloud = (c, x, y, s, col = '#fff2ec', a = 0.85) => { c.save(); c.globalAlpha = a; for (const [dx, dy, r] of [[0, 0, 6], [7, -3, 7], [15, 0, 5.5], [8, 2, 6]]) flat(c, oval(x + dx * s, y + dy * s, r * s, r * s * 0.8), col); c.restore(); };
const tree = (c, x, y, s, L, B) => { stick(c, [[x, y], [x, y - 8 * s]], [B[0], B[1]], 2.2 * s); shape(c, oval(x, y - 13 * s, 7 * s, 8 * s), L, { line: 0.8, sd: 2 * s }); };
const pine = (c, x, y, s, L) => { for (let k = 0; k < 3; k++) shape(c, poly([[x - (8 - k * 2) * s, y - k * 7 * s], [x, y - (12 + k * 7) * s], [x + (8 - k * 2) * s, y - k * 7 * s]], true), L, { line: 0.8, sd: 1.2 * s }); };

// ---------------------------------------------------------------- stridsmiljöer
const BATTLE = {
  meadow(c, w, h) {
    fillGrad(c, 0, 0, w, h, 0, h * 0.62, ['#7fb4f0', '#c4dcf8', '#ffe6d0']);
    flat(c, oval(w * 0.78, h * 0.18, 14, 14), '#fff6c8', 0.9); flat(c, oval(w * 0.78, h * 0.18, 22, 22), '#fff6c8', 0.25);
    cloud(c, w * 0.1, h * 0.14, 1.2); cloud(c, w * 0.52, h * 0.24, 0.9);
    hills(c, w, h * 0.5, 16, ['#c8e8a8', '#9ccc80', '#78a864'], 1);
    hills(c, w, h * 0.58, 10, ['#b8e080', '#86c050', '#5e9a40'], 3.4, 4);
    for (const [x, s] of [[0.08, 1], [0.9, 1.2], [0.7, 0.7]]) tree(c, w * x, h * 0.58, s, ['#a8dc70', '#5ea43e', '#3a7a30'], ['#a87a4a', '#76502e']);
    fillGrad(c, 0, h * 0.6, w, h * 0.4, h * 0.6, h, ['#92cc5a', '#6aa844', '#4e8a38']);
    for (let i = 0; i < 26; i++) { const x = (i * 53) % w, y = h * 0.64 + ((i * 37) % 100) / 100 * h * 0.34; line(c, [[x, y], [x - 1, y - 3]], '#4e8a38', 0.8); line(c, [[x + 1.5, y], [x + 2.5, y - 2.6]], '#4e8a38', 0.8); if (i % 4 === 0) flat(c, oval(x + 4, y - 1, 1.2, 1.2), i % 8 ? '#fff6b0' : '#ffb4c0'); }
  },
  forest(c, w, h) {
    fillGrad(c, 0, 0, w, h, 0, h * 0.6, ['#4e7a6a', '#8ab49a', '#d8e8c0']);
    for (let i = 0; i < 9; i++) pine(c, (i + 0.3) * w / 8, h * 0.52, 1.3 + (i % 3) * 0.25, ['#6a9a6a', '#46704c', '#2e5038']);
    for (let i = 0; i < 6; i++) { const x = (i * 0.19 + 0.05) * w; stick(c, [[x, h * 0.66], [x, 0]], ['#8a6a4a', '#5a4030'], 8); }
    c.save(); c.globalAlpha = 0.25; c.fillStyle = '#fffbe0'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * (0.2 + i * 0.22), 0); c.lineTo(w * (0.3 + i * 0.22), 0); c.lineTo(w * (0.22 + i * 0.22) + 30, h * 0.7); c.lineTo(w * (0.12 + i * 0.22) + 30, h * 0.7); c.fill(); } c.restore();
    fillGrad(c, 0, h * 0.62, w, h * 0.38, h * 0.62, h, ['#6a9a4a', '#4e7a3a', '#365a2c']);
    for (let i = 0; i < 12; i++) { const x = (i * 71) % w, y = h * 0.68 + ((i * 29) % 100) / 100 * h * 0.28; shape(c, oval(x, y, 4, 2.4), ['#c4ec80', '#78b448', '#457a30'], { line: 0.6 }); if (i % 3 === 0) { stick(c, [[x + 6, y], [x + 6, y - 4]], ['#fffaf0', '#f0e2c8'], 1.4); shape(c, oval(x + 6, y - 5, 3, 2), ['#ffb4a0', '#ec5a4a', '#a8303a'], { line: 0.5 }); } }
  },
  crypt(c, w, h) {
    fillGrad(c, 0, 0, w, h, 0, h, ['#2a2848', '#3e3a5e', '#24203a']);
    for (let x = 0; x < w; x += 40) { shape(c, poly([[x + 4, h * 0.66], [x + 4, h * 0.2], [x + 20, h * 0.08], [x + 36, h * 0.2], [x + 36, h * 0.66]], true), ['#6a6688', '#4e4a6c', '#36324e'], { line: 0.9, sd: 3 }); flat(c, poly([[x + 10, h * 0.6], [x + 10, h * 0.26], [x + 20, h * 0.17], [x + 30, h * 0.26], [x + 30, h * 0.6]], true), '#1a1830'); }
    for (const x of [0.15, 0.55, 0.92]) { flat(c, oval(w * x, h * 0.36, 9, 11), '#ffd080', 0.18); stick(c, [[w * x, h * 0.42], [w * x, h * 0.38]], ['#c89a6a', '#76502e'], 1.6); shape(c, poly([[w * x - 2, h * 0.38], [w * x, h * 0.31], [w * x + 2, h * 0.38]]), ['#fff6b0', '#ffb040', '#e85a2c'], { line: 0.5 }); }
    fillGrad(c, 0, h * 0.64, w, h * 0.36, h * 0.64, h, ['#5a5674', '#433f5c', '#2e2a44']);
    for (let y = h * 0.68; y < h; y += 12) for (let x = ((y / 12) % 2) * 14; x < w; x += 28) { c.strokeStyle = '#2e2a44'; c.lineWidth = 0.8; c.strokeRect(x, y, 28, 12); }
    c.save(); c.globalAlpha = 0.18; flat(c, box(0, h * 0.8, w, h * 0.2, 0), '#a8d0f0'); c.restore();
  },
  volcano(c, w, h) {
    fillGrad(c, 0, 0, w, h, 0, h * 0.62, ['#4a2438', '#a04a40', '#f0a060']);
    shape(c, poly([[w * 0.2, h * 0.6], [w * 0.42, h * 0.16], [w * 0.52, h * 0.15], [w * 0.8, h * 0.6]]), ['#8a5a5a', '#5a3a40', '#3a2430'], { line: 1, hl: 2 });
    flat(c, poly([[w * 0.43, h * 0.16], [w * 0.47, h * 0.3], [w * 0.5, h * 0.2], [w * 0.52, h * 0.15]]), '#ffb040');
    for (let i = 0; i < 5; i++) flat(c, oval(w * (0.42 + i * 0.03), h * (0.1 - i * 0.02), 6 + i * 2, 4 + i), '#6a4a50', 0.5);
    hills(c, w, h * 0.6, 8, ['#7a5a58', '#56403e', '#3a2a2c'], 2, 4);
    fillGrad(c, 0, h * 0.62, w, h * 0.38, h * 0.62, h, ['#5e4440', '#46322e', '#2e2020']);
    for (const [x, y, l] of [[0.1, 0.8, 30], [0.6, 0.92, 44], [0.35, 0.72, 20]]) { line(c, [[w * x, h * y], [w * x + l * 0.5, h * y - 2], [w * x + l, h * y + 1]], '#e85a2c', 2.6); line(c, [[w * x, h * y], [w * x + l * 0.5, h * y - 2], [w * x + l, h * y + 1]], '#ffd060', 1); }
    for (let i = 0; i < 10; i++) flat(c, oval((i * 47) % w, h * 0.1 + ((i * 31) % 50) / 100 * h, 0.9, 0.9), '#ffc060', 0.8);
  },
  dusk(c, w, h) {
    fillGrad(c, 0, 0, w, h, 0, h * 0.62, ['#1e1838', '#4a3a7a', '#c86a8a']);
    for (let i = 0; i < 30; i++) flat(c, oval((i * 67) % w, ((i * 41) % 40) / 100 * h, 0.6, 0.6), '#fffaf0', 0.5 + (i % 3) * 0.15);
    flat(c, oval(w * 0.2, h * 0.16, 9, 9), '#f0e0ff', 0.9); flat(c, oval(w * 0.2 + 3, h * 0.16 - 2, 8, 8), '#4a3a7a');
    shape(c, poly([[w * 0.62, h * 0.62], [w * 0.64, h * 0.12], [w * 0.68, h * 0.04], [w * 0.72, h * 0.12], [w * 0.74, h * 0.62]], true), ['#5a4a8a', '#3a2e62', '#241c44'], { line: 1 });
    for (let k = 0; k < 4; k++) flat(c, box(w * 0.67, h * (0.18 + k * 0.1), 3, 4, 1), '#ffd080', 0.8);
    hills(c, w, h * 0.6, 10, ['#5a4a7a', '#3e3260', '#2a2044'], 5, 5);
    fillGrad(c, 0, h * 0.62, w, h * 0.38, h * 0.62, h, ['#4a3e6a', '#342a52', '#221a3a']);
    for (let y = h * 0.7; y < h; y += 14) for (let x = ((y / 14) % 2) * 18; x < w; x += 36) { c.strokeStyle = '#221a3a'; c.lineWidth = 0.8; c.strokeRect(x, y, 36, 14); }
  },
};
export function battleBg(c, kind, x, y, w, h) {
  const s = sprite(`bg:${kind}:${w}x${h}`, w, h, 0, 0, (g) => (BATTLE[kind] || BATTLE.meadow)(g, w, h));
  drawSprite(c, s, x, y);
}

// ---------------------------------------------------------------- borggården
// lägen för byggnaderna (andel av bredden, y i punkter från scenens överkant) – används också för tryckytor
export const KEEP_SPOTS = { treasury: [0.17, 96], forge: [0.84, 100], chapel: [0.36, 64], yard: [0.66, 66] };
export const KEEP_H = 150;
export function keepBg(c, x, y, w, h) {
  const s = sprite(`keep:${w}x${h}`, w, h, 0, 0, (g) => {
    fillGrad(g, 0, 0, w, h, 0, h * 0.7, ['#5a4a9a', '#c87aa0', '#ffc8a0', '#ffe8c8']);
    flat(g, oval(w * 0.5, h * 0.42, 34, 34), '#fff0c0', 0.25); flat(g, oval(w * 0.5, h * 0.42, 18, 18), '#fff6d8', 0.9);
    cloud(g, w * 0.08, h * 0.12, 1, '#ffe0e8'); cloud(g, w * 0.66, h * 0.2, 1.1, '#ffe0e8');
    // borgens bakre mur och torn
    const wallY = h * 0.38;
    shape(g, poly([[-4, h], [-4, wallY], [w + 4, wallY], [w + 4, h]], true), ['#e8dcd0', '#b8aca4', '#8a7e7a'], { line: 1, sd: 0, hl: 0 });
    for (let xx = 0; xx < w; xx += 14) shape(g, box(xx + 2, wallY - 6, 9, 7, 1), ['#f2e8de', '#c4b8b0', '#948884'], { line: 0.8 });
    for (const [tx, th] of [[0.06, 46], [0.5, 66], [0.94, 46]]) {
      const cx = w * tx;
      shape(g, poly([[cx - 12, wallY + 20], [cx - 11, wallY - th + 18], [cx + 11, wallY - th + 18], [cx + 12, wallY + 20]], true), ['#f2e8de', '#c8bcb4', '#948884'], { line: 1, sd: 3 });
      shape(g, poly([[cx - 14, wallY - th + 19], [cx, wallY - th - 4], [cx + 14, wallY - th + 19]], true), ['#a8b8ff', '#5e6ec8', '#3a4688'], { line: 1 });
      flat(g, box(cx - 2.5, wallY - th + 26, 5, 8, 2.5), '#ffd890');
      stick(g, [[cx, wallY - th - 4], [cx, wallY - th - 14]], ['#c89a6a', '#76502e'], 0.9);
      shape(g, poly([[cx, wallY - th - 14], [cx + 9, wallY - th - 11], [cx, wallY - th - 8]], true), ['#ffb4a0', '#ec5a4a', '#a8303a'], { line: 0.6 });
    }
    // porten
    shape(g, poly([[w * 0.5 - 13, wallY + 26], [w * 0.5 - 13, wallY + 8], [w * 0.5, wallY - 2], [w * 0.5 + 13, wallY + 8], [w * 0.5 + 13, wallY + 26]], true), ['#b07a46', '#86542e', '#5a3a20'], { line: 1 });
    for (let k = -1; k <= 1; k++) line(g, [[w * 0.5 + k * 6, wallY + 4], [w * 0.5 + k * 6, wallY + 26]], '#5a3a20', 0.8);
    // gården
    fillGrad(g, 0, h * 0.52, w, h * 0.48, h * 0.52, h, ['#d8c4a0', '#c4ac84', '#a8906c']);
    for (let i = 0; i < 40; i++) { const xx = (i * 37) % w, yy = h * 0.56 + ((i * 53) % 100) / 100 * h * 0.42; flat(g, oval(xx, yy, 3.2, 1.6), '#b8a07a', 0.6); }
    shape(g, oval(w * 0.5, h * 0.8, 18, 6), ['#9ad8f0', '#5aa8d8', '#3a7ab0'], { line: 1 });
    shape(g, box(w * 0.5 - 2, h * 0.8 - 14, 4, 12, 1), ['#f2e8de', '#c8bcb4', '#948884'], { line: 0.8 });
    flat(g, oval(w * 0.5, h * 0.8 - 16, 3, 2), '#bfe8ff');
    for (const xx of [0.02, 0.98]) tree(g, w * xx, h * 0.7, 1.3, ['#a8dc70', '#5ea43e', '#3a7a30'], ['#a87a4a', '#76502e']);
  });
  drawSprite(c, s, x, y);
}
// byggnaderna (lv 1–6 syns som fler detaljer och en flagga). Origo = mitt nertill.
export function building(c, kind, x, y, lv, glow = 0) {
  const s = sprite(`b:${kind}:${lv}`, 64, 60, 32, 56, (g) => {
    g.save();
    const stone = ['#f2e8de', '#c8bcb4', '#948884'], roof = { treasury: ['#fff2b0', '#e8b040', '#a87020'], forge: ['#c8a088', '#8a5a48', '#5a3428'], chapel: ['#ffb4a0', '#ec5a4a', '#a8303a'], yard: ['#c8f090', '#6ab448', '#3a7a30'] }[kind];
    const big = 1 + (lv - 1) * 0.06;
    g.scale(big, big);
    flat(g, oval(0, 0, 22, 4), 'rgba(40,20,40,0.25)');
    if (kind === 'yard') {
      shape(g, box(-20, -12, 40, 12, 2), ['#e8c890', '#c4a068', '#94744a'], { line: 0.9 });
      for (let k = -2; k <= 2; k++) stick(g, [[k * 9, -12], [k * 9, -18]], ['#d8a46a', '#8c5a32'], 1.4);
      line(g, [[-20, -16], [20, -16]], '#8c5a32', 1.2);
      stick(g, [[-8, -10], [-8, -30]], ['#d8a46a', '#8c5a32'], 2); stick(g, [[-14, -24], [-2, -24]], ['#d8a46a', '#8c5a32'], 1.6);
      shape(g, oval(-8, -32, 3.4, 3.4), ['#f2e2c0', '#d8bc88', '#a88a58'], { line: 0.7 }); shape(g, box(-12, -27, 8, 10, 2), ['#f2e2c0', '#d8bc88', '#a88a58'], { line: 0.7 });
      shape(g, poly([[6, -10], [14, -10], [16, -26], [4, -26]], true), roof, { line: 0.8 });
      for (let k = 0; k < Math.min(lv, 4); k++) stick(g, [[8 + k * 2, -26], [9 + k * 2, -34]], ['#ffffff', '#c8ccd8'], 0.8);
    } else {
      const wW = kind === 'chapel' ? 24 : 30, wH = kind === 'chapel' ? 26 : 20;
      shape(g, box(-wW / 2, -wH, wW, wH, 1.5), stone, { line: 1, sd: 2.4 });
      shape(g, poly([[-wW / 2 - 4, -wH + 1], [0, -wH - (kind === 'chapel' ? 18 : 13)], [wW / 2 + 4, -wH + 1]], true), roof, { line: 1, sd: 2 });
      shape(g, poly([[-4, 0], [-4, -9], [0, -12], [4, -9], [4, 0]], true), ['#c89a6a', '#86542e', '#5a3a20'], { line: 0.8 });
      if (kind === 'treasury') { shape(g, box(-12, -16, 6, 6, 1), ['#fff6c0', '#ffd860', '#c8a030'], { line: 0.6 }); shape(g, box(6, -16, 6, 6, 1), ['#fff6c0', '#ffd860', '#c8a030'], { line: 0.6 }); shape(g, oval(0, -26, 4, 4), ['#fff2b0', '#f8d25a', '#c88a20'], { line: 0.7 }); }
      if (kind === 'forge') { shape(g, box(8, -wH - 16, 6, 12, 1), stone, { line: 0.8 }); flat(g, oval(11, -wH - 20, 4, 3), '#9a8a8a', 0.6); flat(g, oval(-9, -7, 3.4, 3), '#ff9040'); shape(g, poly([[-16, -2], [-10, -2], [-9, -5], [-17, -5]], true), ['#c0c6d0', '#868e9c', '#565c6c'], { line: 0.6 }); }
      if (kind === 'chapel') { stick(g, [[0, -44], [0, -52]], ['#fff2b0', '#f8d25a'], 1.2); stick(g, [[-3, -49], [3, -49]], ['#fff2b0', '#f8d25a'], 1.2); shape(g, oval(0, -18, 3.4, 4.4), ['#d8f0ff', '#8ac8f8', '#4a8ac8'], { line: 0.7 }); }
    }
    // flaggor efter nivå
    for (let k = 0; k < Math.min(3, Math.floor((lv - 1) / 2)); k++) { const fx = -14 + k * 14; stick(g, [[fx, -34 - k * 2], [fx, -44 - k * 2]], ['#c89a6a', '#76502e'], 0.8); shape(g, poly([[fx, -44 - k * 2], [fx + 7, -42 - k * 2], [fx, -40 - k * 2]], true), ['#c0d0ff', '#6a7ad8', '#3a4688'], { line: 0.5 }); }
    g.restore();
  });
  drawSprite(c, s, x, y);
  if (glow) { c.save(); c.globalAlpha = 0.25 + 0.15 * Math.sin(glow * 5); c.fillStyle = '#fff2b0'; c.beginPath(); c.ellipse(x, y - 18, 24, 22, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
}
