// Monstren i Dawnkeep Heroes, ritade i vektor med cel-shading (vec.js), högupplösta. De står till vänster och
// tittar åt höger. Varje art har en ruta (w×h), två lägen (f = 0/1: andetag, vingslag) och färgvarianter (pal).
// Origo = mitt under fötterna. Bossar är stora (90–120 punkter).
import { shape, flat, stick, line, glint, sparkle, poly, oval, box, tone, sprite, drawSprite } from './vec.js';

const R3 = (a, b, c) => [a, b, c];
const C = {
  slimeG: R3('#d4f8a0', '#8ed05a', '#4e9a38'), slimeM: R3('#c8d080', '#8a9a4c', '#566430'), slimeP: R3('#dcb8f8', '#9a6ad0', '#5e3c90'),
  gob: R3('#c8e888', '#8cc054', '#5a8c38'), leather: R3('#d8a878', '#a8784a', '#76502e'),
  wolfG: R3('#e8e4dc', '#b0aaa2', '#78726c'), wolfD: R3('#a898c8', '#6a5a90', '#40345e'), cream: R3('#fffaf0', '#f0e4cc', '#cbb898'),
  boar: R3('#c89068', '#946040', '#603a24'), snout: R3('#ffd0c0', '#e8a090', '#b87060'),
  cap: R3('#ffb4a0', '#ec5a4a', '#a8303a'), stem: R3('#fffaf0', '#f0e2c8', '#c8b090'),
  bat: R3('#b4a0d8', '#7a64a8', '#4a3a72'), wing: R3('#9a7ab8', '#5e4684', '#3a2a58'),
  bark: R3('#b88c60', '#86603c', '#563c24'), leaf: R3('#c4ec80', '#78b448', '#457a30'),
  bone: R3('#fffaf0', '#ece0c8', '#bcae94'), iron: R3('#c0c6d0', '#868e9c', '#565c6c'),
  ghostB: R3('#e8f8ff', '#a8d8f8', '#6ea0d8'), ghostD: R3('#b8a8e0', '#7a64b0', '#4a3a80'),
  sal: R3('#ffd090', '#f49040', '#c05a28'), lava: R3('#fff6b0', '#ffb040', '#e85a2c'),
  rock: R3('#a49c94', '#726a64', '#4a4440'), imp: R3('#ffa890', '#e8503c', '#a02c34'),
  wyv: R3('#ff9a78', '#d0503c', '#8c2a34'), belly: R3('#fff0c0', '#f4c47c', '#c88c50'),
  dusk: R3('#9a8ad0', '#5e4e94', '#362a60'), gold: R3('#fff2b0', '#f8d25a', '#c88a20'), purple: R3('#f0c8ff', '#b070f0', '#7038b0'),
};
const eye = (c, x, y, r, iris = '#2a1c2e', o = {}) => { flat(c, oval(x, y, r, r * (o.ry || 1.15)), o.white || '#fffaf0'); flat(c, oval(x + r * 0.25, y + r * 0.1, r * 0.62, r * 0.75), iris); if (iris !== '#2a1c2e') flat(c, oval(x + r * 0.3, y + r * 0.15, r * 0.3, r * 0.4), '#2a1c2e'); glint(c, x - r * 0.1, y - r * 0.35, r * 0.28); };
const glowEye = (c, x, y, r, col) => { flat(c, oval(x, y, r * 2.2, r * 2.2), col, 0.25); flat(c, oval(x, y, r, r * 0.8), col); glint(c, x - r * 0.2, y - r * 0.2, r * 0.35); };
const teeth = (c, pts, col = '#fffaf0') => { for (const [x, y, d] of pts) shape(c, poly([[x - 0.9, y], [x + 0.9, y], [x, y + (d || 2)]], true), col, { line: 0.5, sd: 0, hl: 0 }); };

const ART = {
  // ---------------------------------------------------------------- geléklump
  glob: { w: 46, h: 38, draw(c, pal, f) {
    const S = [C.slimeG, C.slimeM, C.slimeP][pal], sq = f ? 1.2 : 0;
    shape(c, poly([[-16 - sq, 0], [-15, -9 + sq], [-8, -17 + sq], [1, -19 + sq], [10, -15 + sq], [16 + sq, -6], [17 + sq, 0]]), S, { line: 1.1, sd: 3, hl: 1.6 });
    flat(c, oval(-6, -13 + sq, 3.2, 2), '#ffffff', 0.7); flat(c, oval(-9.5, -10 + sq, 1.2, 1), '#ffffff', 0.6);
    eye(c, 3, -9 + sq, 2.6); eye(c, 10, -9 + sq, 2.4);
    c.beginPath(); c.moveTo(4, -3.5 + sq); c.quadraticCurveTo(7.5, -1 + sq, 11, -3.5 + sq); c.strokeStyle = '#2a1c2e'; c.lineWidth = 0.9; c.stroke();
    if (pal === 1) { shape(c, poly([[-12, -13], [-7, -17], [-2, -14], [-5, -11]]), C.leaf, { line: 0.7 }); shape(c, oval(5, -18.5 + sq, 2.2, 1.6), C.cap, { line: 0.6 }); flat(c, oval(-10, -4, 2, 1.2), '#5e6a36', 0.6); flat(c, oval(8, -2, 1.6, 1), '#5e6a36', 0.6); }
    if (pal === 2) { for (const [x, y] of [[-10, -6], [-4, -3], [12, -4]]) flat(c, oval(x, y, 1.4, 1.4), '#3a2058', 0.6); line(c, [[2, -14 + sq], [6, -12.5 + sq], [11, -14 + sq]], '#3a2058', 0.8); }
  } },
  // ---------------------------------------------------------------- törnling
  goblin: { w: 48, h: 56, draw(c, pal, f) {
    const S = C.gob, b = f ? 0.8 : 0;
    for (const [x, col] of [[3, C.leather[2]], [-3, C.leather[1]]]) { stick(c, [[x * 0.6, -14], [x, -3]], [C.gob[1], C.gob[2]], 3.6); shape(c, poly([[x - 3, -3.6], [x + 3.6, -3.6], [x + 4.4, 0], [x - 3, 0]]), [tone(col, 0.3), col, tone(col, -0.3)], { line: 0.8 }); }
    shape(c, poly([[-7, -27 + b], [7, -27 + b], [8, -13], [-8, -13]]), C.leather, { line: 1, sd: 1.8 });
    line(c, [[-7.5, -16], [7.5, -16]], '#56321e', 1.4);
    // huvud med stora öron
    shape(c, poly([[-3, -37 + b], [-18, -44 + b], [-12, -36 + b], [-6, -32 + b]]), S, { line: 0.9 });
    shape(c, poly([[5, -37 + b], [19, -46 + b], [14, -37 + b], [8, -32 + b]]), S, { line: 0.9 });
    shape(c, poly([[-9, -33 + b], [-8, -42 + b], [0, -46 + b], [8, -43 + b], [10, -34 + b], [6, -27 + b], [-5, -26 + b]]), S, { line: 1.1, sd: 2 });
    eye(c, 1, -37 + b, 2.2, '#c89a20', { white: '#fff6b0' }); eye(c, 6.5, -37 + b, 2, '#c89a20', { white: '#fff6b0' });
    line(c, [[-1, -40.5 + b], [3, -39.8 + b]], '#2a1c2e', 0.9); line(c, [[5, -39.8 + b], [9, -40.8 + b]], '#2a1c2e', 0.9);
    c.beginPath(); c.moveTo(0, -31 + b); c.quadraticCurveTo(4.5, -28.5 + b, 9, -31.5 + b); c.strokeStyle = '#2a1c2e'; c.lineWidth = 1; c.stroke();
    teeth(c, [[2.5, -30.4 + b, 1.6], [7, -30.6 + b, 1.6]]);
    shape(c, poly([[-8, -42 + b], [-3, -49 + b], [5, -48 + b], [9, -43 + b], [0, -44.5 + b]]), C.leather, { line: 0.8 });
    shape(c, poly([[0, -48 + b], [3, -54 + b], [5, -48 + b]]), C.leaf, { line: 0.6 });
    // arm och törnklubba
    stick(c, [[6, -25 + b], [11, -19 + b]], [S[0], S[1]], 3.4);
    stick(c, [[11, -18 + b], [17, -40 + b]], ['#c89a6a', '#86542e'], 2.4);
    shape(c, oval(18, -42 + b, 4, 5.5, 0.25), C.bark, { line: 0.9 });
    for (const [x, y] of [[14, -45], [22, -44], [16, -37], [21, -39], [19, -47.5]]) shape(c, poly([[x, y + b], [x + (x > 18 ? 2.4 : -2.4), y - 1.4 + b], [x + (x > 18 ? 0.8 : -0.8), y + 1.4 + b]], true), C.stem, { line: 0.5 });
    shape(c, oval(11, -18 + b, 2.4, 2.4), S, { line: 0.7 });
  } },
  // ---------------------------------------------------------------- varg
  wolf: { w: 84, h: 46, draw(c, pal, f) {
    const S = [C.wolfG, C.wolfD][pal], b = f ? 0.8 : 0;
    shape(c, poly([[-18, -21 + b], [-28, -28 + b - f * 2], [-32, -22 + b], [-26, -17 + b], [-18, -15 + b]]), S, { line: 0.9 });
    for (const [x, d] of [[-14, S[2]], [8, S[2]]]) { stick(c, [[x, -12], [x - 1, -3]], [S[1], d], 3.6); shape(c, oval(x - 0.5, -1.6, 3, 1.8), S, { line: 0.7, sd: 0.4 }); }
    shape(c, poly([[-20, -22 + b], [-8, -28 + b], [10, -27 + b], [17, -20 + b], [14, -11], [-4, -10], [-18, -12]]), S, { line: 1.1, sd: 2.6 });
    for (let i = 0; i < 5; i++) shape(c, poly([[-14 + i * 5, -26 + b], [-11.5 + i * 5, -30.5 + b], [-9 + i * 5, -26.5 + b]], true), S[0], { line: 0.6, sd: 0, hl: 0 });
    for (const [x, d] of [[-9, S[1]], [12, S[1]]]) { stick(c, [[x, -12], [x + 1, -3]], [S[0], d], 3.8); shape(c, oval(x + 1.5, -1.6, 3.2, 1.9), S, { line: 0.7, sd: 0.4 }); }
    shape(c, poly([[10, -22 + b], [20, -29 + b], [30, -27 + b], [34, -22 + b], [27, -17 + b], [16, -16 + b]]), C.cream, { line: 0.9, sd: 1 });
    // huvud
    shape(c, poly([[12, -27 + b], [16, -36 + b], [24, -37 + b], [31, -32 + b], [40, -29 + b], [40, -25 + b], [32, -22 + b], [20, -20 + b]]), S, { line: 1.1, sd: 1.8 });
    shape(c, poly([[16, -34 + b], [16, -44 + b], [21, -37 + b]]), S, { line: 0.8 }); shape(c, poly([[21, -36 + b], [24, -45 + b], [27, -35 + b]]), S, { line: 0.8 });
    flat(c, poly([[22, -37 + b], [23.8, -42 + b], [25.5, -36 + b]]), '#f0a0a0');
    flat(c, oval(40, -27.5 + b, 1.8, 1.4), '#2a1c2e');
    line(c, [[31, -23.5 + b], [39, -24.5 + b]], '#2a1c2e', 0.9); teeth(c, [[33, -23.6 + b, 1.6], [36.5, -24 + b, 1.6]]);
    pal ? glowEye(c, 25.5, -31 + b, 1.6, '#ff5a6a') : eye(c, 25.5, -31 + b, 1.9, '#d8a020', { white: '#fff6b0' });
    line(c, [[22.5, -33.8 + b], [28, -33 + b]], '#2a1c2e', 0.9);
  } },
  // ---------------------------------------------------------------- Gamle Bete (boss)
  boar: { w: 118, h: 86, draw(c, pal, f) {
    const S = C.boar, b = f ? 1 : 0;
    shape(c, poly([[-44, -42 + b], [-50, -48 + b], [-48, -38 + b]]), S, { line: 0.9 });
    for (const x of [-34, 10]) { stick(c, [[x, -22], [x, -6]], [S[1], S[2]], 8); shape(c, poly([[x - 5, -6], [x + 5, -6], [x + 5, 0], [x - 5, 0]]), R3('#7a6a62', '#4e4440', '#2e2826'), { line: 0.9 }); }
    shape(c, poly([[-46, -40 + b], [-38, -58 + b], [-14, -66 + b], [14, -64 + b], [32, -54 + b], [36, -32 + b], [24, -18], [-8, -15], [-38, -20]]), S, { line: 1.4, sd: 5, hl: 2 });
    for (let i = 0; i < 11; i++) { const x = -38 + i * 6.5, y = -60 + b - Math.sin((i + 1) / 12 * Math.PI) * 8; shape(c, poly([[x, y + 4], [x + 2.5, y - 5], [x + 5, y + 4]], true), R3('#7a4c30', '#56321e', '#3a2014'), { line: 0.6, sd: 0, hl: 0 }); }
    line(c, [[-20, -48 + b], [-6, -44 + b]], '#d8b090', 1.2); line(c, [[-14, -38 + b], [-2, -36 + b]], '#d8b090', 1.2);
    for (const x of [-24, 22]) { stick(c, [[x, -22], [x + 1, -6]], [S[0], S[1]], 8.6); shape(c, poly([[x - 4.5, -6], [x + 6, -6], [x + 6, 0], [x - 4.5, 0]]), R3('#8a7a72', '#5e524c', '#3a3230'), { line: 0.9 }); line(c, [[x + 0.7, -5], [x + 0.7, 0]], '#2a1c2e', 0.8); }
    // huvud
    shape(c, poly([[22, -54 + b], [36, -60 + b], [50, -52 + b], [56, -38 + b], [52, -24 + b], [38, -20 + b], [26, -28 + b]]), S, { line: 1.3, sd: 3 });
    shape(c, poly([[30, -58 + b], [32, -72 + b], [40, -60 + b]]), S, { line: 1 });
    shape(c, box(48, -38 + b, 11, 12, 4), C.snout, { line: 1, sd: 1.4 });
    flat(c, oval(55, -33 + b, 1.2, 2), '#7a3a34'); flat(c, oval(51.5, -33 + b, 1.2, 2), '#7a3a34');
    for (const s of [1]) { c.beginPath(); c.moveTo(46, -25 + b); c.quadraticCurveTo(58, -26 + b, 60, -40 + b * s); c.lineTo(57, -38 + b); c.quadraticCurveTo(55, -29 + b, 45, -28.5 + b); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); c.strokeStyle = '#2a1c2e'; c.lineWidth = 1; c.stroke(); }
    glowEye(c, 42, -46 + b, 2.2, '#ff6a4a');
    line(c, [[37, -50 + b], [46, -48 + b]], '#2a1c2e', 1.4);
  } },
  // ---------------------------------------------------------------- sporhatt
  shroom: { w: 50, h: 52, draw(c, pal, f) {
    const b = f ? 1 : 0;
    for (const x of [-4, 4]) shape(c, oval(x, -2, 3.6, 2.4), C.stem, { line: 0.8 });
    shape(c, poly([[-8, -24 + b], [8, -24 + b], [9, -6], [5, -2], [-5, -2], [-9, -6]]), C.stem, { line: 1.1, sd: 2 });
    eye(c, -1, -16 + b, 2); eye(c, 5, -16 + b, 1.8);
    c.beginPath(); c.arc(2, -11 + b, 1.8, 0, Math.PI); c.fillStyle = '#7a3a34'; c.fill();
    stick(c, [[-8, -16 + b], [-14, -11 + b]], C.stem.slice(0, 2), 3); stick(c, [[8, -16 + b], [14, -12 + b]], C.stem.slice(0, 2), 3);
    shape(c, poly([[-22, -23 + b], [-18, -36 + b], [-6, -44 + b], [8, -44 + b], [19, -37 + b], [23, -24 + b], [12, -21 + b], [0, -20 + b], [-12, -21 + b]]), C.cap, { line: 1.2, sd: 3, hl: 1.4 });
    for (const [x, y, r] of [[-10, -34, 3.2], [3, -39, 2.6], [12, -31, 2.2], [-1, -28, 1.8], [-17, -27, 1.6]]) shape(c, oval(x, y + b, r, r * 0.85), C.stem, { line: 0.6, sd: 0.6, hl: 0 });
    if (f) for (const [x, y] of [[-24, -40], [24, -46], [18, -52], [-14, -50]]) flat(c, oval(x, y, 1.2, 1.2), '#fff6b0', 0.8);
  } },
  // ---------------------------------------------------------------- fladdermus
  bat: { w: 66, h: 48, draw(c, pal, f) {
    const y = f ? -20 : -26, wy = f ? 8 : -10;
    for (const s of [-1, 1]) shape(c, poly([[s * 4, y - 2], [s * 14, y - 6 + wy * 0.5], [s * 26, y - 4 + wy], [s * 30, y + 6 + wy], [s * 23, y + 3 + wy * 0.7], [s * 19, y + 9 + wy * 0.5], [s * 13, y + 5 + wy * 0.3], [s * 6, y + 6]]), C.wing, { line: 1, sd: 2 });
    shape(c, oval(0, y + 2, 7, 8), C.bat, { line: 1.1, sd: 2 });
    for (const s of [-1, 1]) shape(c, poly([[s * 2.5, y - 4], [s * 6, y - 13], [s * 7, y - 3]]), C.bat, { line: 0.8 });
    glowEye(c, -2.6, y, 1.4, '#ff6a5a'); glowEye(c, 2.8, y, 1.4, '#ff6a5a');
    teeth(c, [[-1.4, y + 4, 1.8], [1.6, y + 4, 1.8]]);
    for (const s of [-1, 1]) line(c, [[s * 2.5, y + 9], [s * 3, y + 12]], '#2a1c2e', 1);
  } },
  // ---------------------------------------------------------------- Äldste Törnrygg (boss)
  treant: { w: 116, h: 128, draw(c, pal, f) {
    const s = f ? 1.2 : 0, B = C.bark, Lf = C.leaf;
    for (const [x, d] of [[-24, -1], [-12, -1], [12, 1], [24, 1]]) shape(c, poly([[x - 4, -10], [x + 4, -10], [x + d * 10, 0], [x + d * 4, 1]]), B, { line: 0.9 });
    // grenarmar
    shape(c, poly([[-18, -62], [-34, -74 + s], [-46, -90 + s], [-42, -92 + s], [-30, -80 + s], [-16, -72]]), B, { line: 1 });
    shape(c, poly([[18, -64], [36, -76 - s], [46, -94 - s], [50, -92 - s], [40, -72 - s], [20, -56]]), B, { line: 1 });
    shape(c, poly([[-24, -6], [-22, -60], [-14, -72], [14, -72], [22, -60], [24, -6]]), B, { line: 1.4, sd: 6, hl: 2 });
    for (let y = -60; y < -12; y += 9) { line(c, [[-12, y], [-9, y + 6]], B[2], 1); line(c, [[10, y + 4], [8, y + 10]], B[2], 1); }
    // ansikte
    shape(c, oval(-8, -48, 5, 4), '#2a1c2e', { noLine: true }); shape(c, oval(9, -48, 5, 4), '#2a1c2e', { noLine: true });
    glowEye(c, -8, -48, 1.8, '#fff2a0'); glowEye(c, 9, -48, 1.8, '#fff2a0');
    line(c, [[-15, -55], [-3, -52]], B[2], 2); line(c, [[3, -52], [15, -55]], B[2], 2);
    shape(c, poly([[-10, -32], [10, -32], [8, -24], [-8, -24]]), '#2a1c2e', { noLine: true });
    for (let i = 0; i < 4; i++) { shape(c, poly([[-8 + i * 5, -32], [-5.5 + i * 5, -32], [-6.8 + i * 5, -29]], true), C.stem, { line: 0.4, sd: 0, hl: 0 }); }
    // krona
    for (const [x, y, rx, ry] of [[0, -90, 40, 22], [-26, -84, 18, 14], [26, -86, 18, 14], [-12, -104, 18, 13], [14, -106, 18, 13], [0, -114, 14, 9]]) shape(c, oval(x, y + s, rx, ry), Lf, { line: 1.1, sd: 3, hl: 1.6 });
    for (const [x, y] of [[-20, -96], [10, -112], [24, -92], [-6, -84], [-30, -82], [32, -100]]) shape(c, oval(x, y + s, 2.2, 2.2), C.cap, { line: 0.6 });
    for (const [x, y, d] of [[-24, -40, -1], [-24, -24, -1], [24, -46, 1], [24, -30, 1]]) shape(c, poly([[x, y - 2], [x + d * 5, y], [x, y + 2]], true), C.stem, { line: 0.6 });
  } },
  // ---------------------------------------------------------------- bengångare
  skeleton: { w: 60, h: 62, draw(c, pal, f) {
    const B = C.bone, b = f ? 0.8 : 0;
    for (const x of [-3, 3]) { stick(c, [[x, -17], [x, -3]], [B[0], B[1]], 2.2); shape(c, oval(x + 1, -1.5, 3, 1.6), B, { line: 0.7 }); }
    shape(c, poly([[-6, -20], [6, -20], [5, -16], [-5, -16]]), B, { line: 0.8 });
    stick(c, [[0, -20], [0, -34 + b]], [B[0], B[1]], 2);
    for (let i = 0; i < 4; i++) { const y = -32 + b + i * 3.2; c.beginPath(); c.moveTo(-6, y); c.quadraticCurveTo(0, y - 2.4, 6, y); c.strokeStyle = '#2a1c2e'; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = B[1]; c.lineWidth = 1.2; c.stroke(); }
    // sköld bak
    shape(c, poly([[-15, -34 + b], [-6, -34 + b], [-6, -22 + b], [-10.5, -18 + b], [-15, -22 + b]]), C.leather, { line: 1, sd: 1.2 });
    shape(c, oval(-10.5, -27 + b, 2, 2), C.iron, { line: 0.6 });
    // skalle
    shape(c, poly([[-8, -42 + b], [-6, -50 + b], [2, -53 + b], [9, -49 + b], [10, -41 + b], [7, -36 + b], [-5, -36 + b]]), B, { line: 1.1, sd: 1.8 });
    shape(c, poly([[-3, -36.5 + b], [7, -36.5 + b], [6, -33 + b], [-2, -33 + b]]), B, { line: 0.7, sd: 0.4 });
    for (let i = 0; i < 4; i++) line(c, [[-1 + i * 2.2, -36.5 + b], [-1 + i * 2.2, -33.4 + b]], '#2a1c2e', 0.6);
    flat(c, oval(0.5, -44 + b, 2.4, 2.6), '#2a1c2e'); flat(c, oval(6.5, -44 + b, 2.2, 2.6), '#2a1c2e');
    glowEye(c, 0.8, -43.6 + b, 0.9, '#9ad8ff'); glowEye(c, 6.7, -43.6 + b, 0.9, '#9ad8ff');
    shape(c, poly([[-9, -46 + b], [-7, -53 + b], [2, -56 + b], [10, -52 + b], [11, -47 + b], [1, -48.5 + b]]), C.iron, { line: 0.9 });
    // arm och svärd
    stick(c, [[5, -31 + b], [10, -24 + b]], [B[0], B[1]], 2);
    shape(c, poly([[10, -26 + b], [13, -27 + b], [26, -46 + b], [27, -50 + b], [24, -48 + b], [10.5, -23 + b]]), C.iron, { line: 0.8, sd: 0.8 });
    stick(c, [[7.5, -21 + b], [14, -28 + b]], ['#d8b080', '#7a5232'], 1.6);
  } },
  // ---------------------------------------------------------------- tomhetsande
  wraith: { w: 60, h: 64, draw(c, pal, f) {
    const S = [C.ghostB, C.ghostD][pal], y = f ? -3 : 0;
    shape(c, poly([[-4, -52 + y], [6, -52 + y], [13, -44 + y], [15, -28 + y], [18, -10 + y], [13, -6 + y], [10, -10 + y], [6, -4 + y], [2, -10 + y], [-3, -4 + y], [-7, -10 + y], [-12, -5 + y], [-14, -12 + y], [-13, -32 + y], [-11, -45 + y]]), S, { line: 1.1, sd: 2.6, hl: 1.4, alpha: 0.95 });
    flat(c, poly([[-6, -46 + y], [6, -47 + y], [9, -38 + y], [5, -30 + y], [-4, -30 + y], [-8, -38 + y]]), '#1a1028');
    glowEye(c, -1.5, -39 + y, 1.4, pal ? '#ff6a9a' : '#c0f4ff'); glowEye(c, 4.5, -39 + y, 1.4, pal ? '#ff6a9a' : '#c0f4ff');
    shape(c, poly([[10, -32 + y], [20, -28 + y], [26, -24 + y], [22, -22 + y], [16, -24 + y], [10, -24 + y]]), S, { line: 0.9 });
    for (let i = 0; i < 3; i++) line(c, [[24, -25 + y + i * 1.6], [28, -23 + y + i * 2]], '#2a1c2e', 0.8);
    if (pal) shape(c, poly([[-7, -50 + y], [-5, -57 + y], [-1, -52 + y], [2, -58 + y], [5, -52 + y], [8, -56 + y], [8, -49 + y]]), C.purple, { line: 0.7 });
  } },
  // ---------------------------------------------------------------- Benväktaren (boss)
  warden: { w: 120, h: 132, draw(c, pal, f) {
    const s = f ? 1 : 0, B = C.bone, I = C.iron;
    shape(c, poly([[-18, -62], [18, -62], [34, -4], [-34, -4]]), R3('#8a6a9a', '#5a3e6a', '#36243e'), { line: 1.2, sd: 4 });
    for (let i = 0; i < 6; i++) shape(c, poly([[-30 + i * 11, -6], [-24 + i * 11, -6], [-27 + i * 11, 0]], true), R3('#8a6a9a', '#5a3e6a', '#36243e'), { line: 0.6 });
    for (const x of [-10, 10]) shape(c, box(x - 5, -12, 10, 10, 2), I, { line: 1 });
    shape(c, poly([[-20, -86 + s], [20, -86 + s], [22, -56], [-22, -56]]), I, { line: 1.3, sd: 4 });
    for (let i = 0; i < 4; i++) { const y = -80 + s + i * 6; c.beginPath(); c.moveTo(-12, y); c.quadraticCurveTo(0, y - 4, 12, y); c.strokeStyle = '#2a1c2e'; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = B[1]; c.lineWidth = 2; c.stroke(); }
    for (const x of [-26, 26]) { shape(c, oval(x, -84 + s, 11, 7), I, { line: 1.1, sd: 2 }); for (let k = -1; k <= 1; k++) shape(c, poly([[x + k * 6 - 2, -89 + s], [x + k * 6, -100 + s + Math.abs(k) * 3], [x + k * 6 + 2, -89 + s]], true), B, { line: 0.7 }); }
    // skalle med krona
    shape(c, poly([[-12, -96 + s], [-10, -112 + s], [0, -117 + s], [10, -112 + s], [12, -96 + s], [8, -88 + s], [-8, -88 + s]]), B, { line: 1.3, sd: 2.4 });
    flat(c, oval(-5, -102 + s, 3.4, 3.8), '#2a1c2e'); flat(c, oval(5, -102 + s, 3.4, 3.8), '#2a1c2e');
    glowEye(c, -5, -101.5 + s, 1.4, '#9ad8ff'); glowEye(c, 5, -101.5 + s, 1.4, '#9ad8ff');
    for (let i = 0; i < 5; i++) line(c, [[-6 + i * 3, -91 + s], [-6 + i * 3, -87.5 + s]], '#2a1c2e', 0.8);
    shape(c, poly([[-13, -111 + s], [-12, -122 + s], [-6, -115 + s], [0, -126 + s], [6, -115 + s], [12, -122 + s], [13, -111 + s]]), C.gold, { line: 1 });
    shape(c, oval(0, -115 + s, 2, 2), R3('#d8f0ff', '#8ac8f8', '#4a8ac8'), { line: 0.6 });
    // yxa
    stick(c, [[30, -10], [38, -112 + s]], ['#c89a6a', '#7a5232'], 3);
    shape(c, poly([[36, -100 + s], [52, -112 + s], [58, -96 + s], [52, -80 + s], [36, -88 + s]]), I, { line: 1.2, sd: 2.4, hl: 1.2 });
    line(c, [[51, -108 + s], [55, -96 + s], [50, -84 + s]], I[0], 1);
    stick(c, [[22, -80 + s], [30, -64 + s], [34, -70 + s]], [B[0], B[1]], 4);
  } },
  // ---------------------------------------------------------------- glödödla
  salamander: { w: 82, h: 40, draw(c, pal, f) {
    const S = C.sal, b = f ? 0.8 : 0;
    c.beginPath(); c.moveTo(-14, -12); c.quadraticCurveTo(-30, -6 - f * 2, -34, -18); c.lineWidth = 6.6; c.strokeStyle = '#2a1c2e'; c.stroke(); c.lineWidth = 4.6; c.strokeStyle = S[1]; c.stroke();
    shape(c, poly([[-34, -18], [-38, -27 + f * 2], [-32, -24], [-33, -31 - f], [-28, -22]]), C.lava, { line: 0.8 });
    for (const [x, col] of [[-10, S[2]], [10, S[2]]]) shape(c, poly([[x - 2, -10], [x + 2, -10], [x + 4, 0], [x - 2, 0]]), [S[1], col, S[2]], { line: 0.8 });
    shape(c, poly([[-18, -12], [-8, -21 + b], [10, -21 + b], [20, -14], [14, -6], [-12, -6]]), S, { line: 1.1, sd: 2.4 });
    for (let i = 0; i < 5; i++) shape(c, poly([[-10 + i * 5, -20 + b], [-7.5 + i * 5, -26 + b], [-5 + i * 5, -20.5 + b]], true), C.lava, { line: 0.6, sd: 0 });
    for (const x of [-5, 15]) shape(c, poly([[x - 2, -9], [x + 2, -9], [x + 5, 0], [x - 1, 0]]), S, { line: 0.8 });
    shape(c, poly([[16, -16 + b], [24, -22 + b], [34, -20 + b], [37, -15 + b], [32, -11 + b], [20, -10 + b]]), S, { line: 1.1, sd: 1.4 });
    eye(c, 26, -17.5 + b, 1.8, '#c86a20', { white: '#fff6b0' });
    line(c, [[29, -12.6 + b], [36, -14 + b]], '#2a1c2e', 0.9);
    if (f) flat(c, oval(39, -14, 2, 1.2), '#ffb040', 0.9);
  } },
  // ---------------------------------------------------------------- basaltgolem
  golem: { w: 80, h: 76, draw(c, pal, f) {
    const S = C.rock, Lv = C.lava, s = f ? 1 : 0;
    for (const x of [-9, 9]) shape(c, poly([[x - 6, -18], [x + 6, -18], [x + 7, 0], [x - 7, 0]]), S, { line: 1, sd: 2 });
    shape(c, poly([[-26, -40 + s], [-8, -54 + s], [12, -54 + s], [24, -42 + s], [20, -20], [-20, -18]]), S, { line: 1.3, sd: 4, hl: 1.6 });
    for (const pts of [[[-8, -48], [-4, -38], [-7, -28]], [[10, -46], [6, -36], [10, -26]]]) { line(c, pts.map(([x, y]) => [x, y + s]), Lv[2], 2.4); line(c, pts.map(([x, y]) => [x, y + s]), f ? Lv[0] : Lv[1], 1.1); }
    shape(c, oval(1, -38 + s, 4, 4), Lv, { line: 0.8 }); glint(c, 0, -39.5 + s, 1.2, '#ffffff');
    shape(c, poly([[-8, -54 + s], [-6, -64 + s], [6, -66 + s], [10, -56 + s]]), S, { line: 1.1, sd: 1.6 });
    glowEye(c, -2, -59 + s, 1.4, '#ffb040'); glowEye(c, 5, -59 + s, 1.4, '#ffb040');
    shape(c, poly([[-26, -44 + s], [-36, -38 + s], [-38, -14 + s], [-28, -10 + s], [-24, -24 + s]]), S, { line: 1.1, sd: 2 });
    shape(c, poly([[22, -46 + s], [34, -40 + s], [36, -14 + s], [26, -10 + s], [22, -28 + s]]), S, { line: 1.1, sd: 2 });
    for (const [x, y] of [[-30, -16], [30, -18]]) line(c, [[x - 3, y + s], [x + 3, y + s]], Lv[2], 1.2);
    for (const [x, y] of [[-14, -48], [16, -24], [-32, -36]]) shape(c, oval(x, y + s, 2.4, 1.4), C.leaf, { line: 0.5 });
  } },
  // ---------------------------------------------------------------- glödimp
  imp: { w: 54, h: 58, draw(c, pal, f) {
    const S = C.imp, y = f ? -3 : 0;
    for (const s of [-1]) shape(c, poly([[s * 2, -32 + y], [s * 16, -44 + y - f * 3], [s * 18, -32 + y], [s * 14, -34 + y], [s * 13, -26 + y], [s * 8, -28 + y]]), R3('#c0506a', '#86304a', '#561c30'), { line: 0.9 });
    c.beginPath(); c.moveTo(-6, -14 + y); c.quadraticCurveTo(-16, -8 + y, -18, -16 + y); c.lineWidth = 3; c.strokeStyle = '#2a1c2e'; c.stroke(); c.lineWidth = 1.4; c.strokeStyle = S[1]; c.stroke();
    shape(c, poly([[-18, -16 + y], [-21, -20 + y], [-16, -19 + y]], true), S, { line: 0.6 });
    for (const x of [-3, 3]) stick(c, [[x, -14 + y], [x, -6 + y]], [S[0], S[1]], 3);
    shape(c, poly([[-7, -30 + y], [7, -30 + y], [8, -14 + y], [-8, -14 + y]]), S, { line: 1.1, sd: 1.8 });
    shape(c, poly([[-9, -32 + y], [-8, -42 + y], [0, -46 + y], [8, -42 + y], [9, -32 + y], [4, -28 + y], [-4, -28 + y]]), S, { line: 1.1, sd: 2 });
    for (const s of [-1, 1]) shape(c, poly([[s * 4, -43 + y], [s * 8, -52 + y], [s * 8, -41 + y]]), C.stem, { line: 0.7 });
    eye(c, 0, -37 + y, 1.8, '#d8a020', { white: '#fff6b0' }); eye(c, 5, -37 + y, 1.6, '#d8a020', { white: '#fff6b0' });
    c.beginPath(); c.moveTo(-1, -32.5 + y); c.quadraticCurveTo(3, -30 + y, 7, -33 + y); c.strokeStyle = '#2a1c2e'; c.lineWidth = 0.9; c.stroke();
    stick(c, [[6, -27 + y], [12, -30 + y]], [S[0], S[1]], 2.8);
    const r = f ? 5 : 4;
    flat(c, oval(16, -34 + y, r + 3, r + 3), '#ff9040', 0.3);
    shape(c, oval(16, -34 + y, r, r), C.lava, { line: 0.9 }); flat(c, oval(15, -35 + y, r * 0.5, r * 0.5), '#fff6b0');
  } },
  // ---------------------------------------------------------------- Glödwyvern (boss)
  wyvern: { w: 140, h: 116, draw(c, pal, f) {
    const S = C.wyv, Bl = C.belly, w = f ? 1 : 0;
    // bakre vinge
    shape(c, poly([[-6, -66], [-20, -98 + w * 30], [-2, -94 + w * 28], [8, -86 + w * 24], [16, -70]]), R3('#b8404a', '#86283a', '#5a1a28'), { line: 1 });
    // svans
    c.beginPath(); c.moveTo(-24, -34); c.quadraticCurveTo(-48, -20, -58, -42); c.lineWidth = 11; c.strokeStyle = '#2a1c2e'; c.stroke(); c.lineWidth = 8.6; c.strokeStyle = S[1]; c.stroke();
    shape(c, poly([[-58, -42], [-66, -52], [-54, -50], [-60, -58], [-50, -48]]), S, { line: 0.9 });
    for (const x of [-16, 14]) { shape(c, poly([[x - 6, -26], [x + 6, -26], [x + 8, -4], [x - 4, -4]]), S, { line: 1, sd: 2 }); for (let k = 0; k < 3; k++) shape(c, poly([[x - 3 + k * 4, -4], [x - 1 + k * 4, -4], [x + 1 + k * 4, 0]], true), C.stem, { line: 0.5 }); }
    shape(c, poly([[-28, -44], [-16, -62], [10, -66], [28, -54], [30, -32], [14, -20], [-18, -22]]), S, { line: 1.4, sd: 5, hl: 2 });
    shape(c, poly([[6, -58], [22, -52], [24, -32], [12, -24], [2, -36]]), Bl, { line: 0.9, sd: 2 });
    for (let i = 0; i < 4; i++) line(c, [[7 + i, -52 + i * 7], [21 - i * 0.5, -48 + i * 6]], Bl[2], 0.9);
    // hals och huvud
    shape(c, poly([[18, -58], [26, -78], [36, -92], [44, -88], [36, -72], [30, -50]]), S, { line: 1.2, sd: 2 });
    shape(c, poly([[32, -92], [42, -102], [56, -100], [66, -94], [66, -88], [54, -84], [40, -82]]), S, { line: 1.2, sd: 2.4 });
    shape(c, poly([[46, -86], [64, -88], [62, -82], [48, -80]]), S, { line: 0.9 });
    teeth(c, [[52, -86.5, 2], [56, -86.8, 2], [60, -87.2, 2]]);
    shape(c, poly([[36, -98], [30, -110], [42, -101]]), C.stem, { line: 0.8 }); shape(c, poly([[42, -101], [40, -112], [48, -101]]), C.stem, { line: 0.8 });
    eye(c, 48, -94, 2.2, '#e8a020', { white: '#fff6b0' }); line(c, [[44, -97.5], [52, -97]], '#2a1c2e', 1.2);
    flat(c, oval(64, -93, 1, 0.8), '#2a1c2e');
    if (f) { flat(c, oval(70, -86, 4, 3), '#ffb040', 0.7); flat(c, oval(68, -86.5, 2, 1.5), '#fff6b0'); }
    // främre vinge
    shape(c, poly([[4, -62], [-10, -108 + w * 42], [12, -104 + w * 40], [26, -112 + w * 46], [34, -96 + w * 40], [24, -70]]), R3('#e8705a', '#b8404a', '#86283a'), { line: 1.1, sd: 2 });
    for (const [x, y] of [[-10, -108], [12, -104], [26, -112]]) line(c, [[8, -64], [x, y + w * 42]], '#86283a', 0.9);
  } },
  // ---------------------------------------------------------------- skymningsriddare
  duskknight: { w: 58, h: 70, draw(c, pal, f) {
    const S = C.dusk, b = f ? 0.8 : 0;
    shape(c, poly([[-4, -40 + b], [-14, -34 + b], [-16, -6], [-6, -10]]), R3('#7a3a6a', '#4e2246', '#30142c'), { line: 0.9 });
    for (const x of [-4, 4]) { shape(c, poly([[x - 3, -20], [x + 3, -20], [x + 3.4, -4], [x - 3.4, -4]]), S, { line: 0.9, sd: 1 }); shape(c, poly([[x - 4, -4.5], [x + 5, -4.5], [x + 5, 0], [x - 4, 0]]), S, { line: 0.8 }); }
    shape(c, poly([[-10, -42 + b], [10, -42 + b], [10, -20], [-10, -20]]), S, { line: 1.2, sd: 2.4 });
    shape(c, oval(0, -33 + b, 3.4, 3.4), C.purple, { line: 0.8 }); glint(c, -1, -34.2 + b, 1);
    for (const x of [-10, 10]) shape(c, oval(x, -42 + b, 5.6, 4), S, { line: 1, sd: 1.2 });
    shape(c, poly([[-8, -44 + b], [-8, -54 + b], [0, -58 + b], [8, -54 + b], [8, -44 + b]]), S, { line: 1.1, sd: 2 });
    flat(c, box(-2, -52 + b, 10, 2.2, 0.6), '#1a1028'); glowEye(c, 1.5, -51 + b, 1, '#ff5a7a'); glowEye(c, 5.5, -51 + b, 1, '#ff5a7a');
    for (const s of [-1, 1]) shape(c, poly([[s * 6, -55 + b], [s * 12, -64 + b], [s * 8, -53 + b]]), S, { line: 0.8 });
    stick(c, [[9, -38 + b], [13, -30 + b]], [S[0], S[1]], 4);
    shape(c, poly([[13, -33 + b], [16, -34 + b], [22, -64 + b], [20, -68 + b], [18, -64 + b], [12, -31 + b]]), R3('#c8b8f0', '#8a74c8', '#5a4896'), { line: 0.9, sd: 0.8 });
    shape(c, box(9, -31 + b, 9, 2.4, 1), C.gold, { line: 0.6 });
  } },
  // ---------------------------------------------------------------- Skymningskungen (slutboss)
  dusking: { w: 124, h: 142, draw(c, pal, f) {
    const S = C.dusk, G = C.gold, s = f ? 1.2 : 0;
    for (const [x, y] of [[-48, -80], [48, -96], [-44, -36], [50, -40]]) { flat(c, oval(x, y + (f ? 3 : -3), 7, 7), '#8a5ad0', 0.25); shape(c, oval(x, y + (f ? 3 : -3), 4, 4), C.purple, { line: 0.8 }); }
    shape(c, poly([[-18, -96 + s], [18, -96 + s], [40, -4], [-40, -4]]), S, { line: 1.4, sd: 6, hl: 2 });
    for (let i = 0; i < 8; i++) shape(c, poly([[-36 + i * 9.5, -5], [-29 + i * 9.5, -5], [-32 + i * 9.5, 1]], true), S, { line: 0.6 });
    shape(c, poly([[-5, -92 + s], [5, -92 + s], [7, -10], [-7, -10]]), G, { line: 1, sd: 1.4 });
    shape(c, poly([[-10, -78 + s], [10, -78 + s], [10, -64 + s], [-10, -64 + s]]), R3('#3a2a58', '#1a1028', '#0e0818'), { line: 1 });
    shape(c, oval(0, -71 + s, 4, 4), C.purple, { line: 0.8 }); glint(c, -1.2, -72.4 + s, 1.2);
    for (const d of [-1, 1]) shape(c, poly([[d * 8, -96 + s], [d * 26, -110 + s], [d * 22, -88 + s], [d * 12, -86 + s]]), S, { line: 1 });
    shape(c, poly([[-14, -100 + s], [-12, -122 + s], [0, -128 + s], [12, -122 + s], [14, -100 + s], [0, -94 + s]]), R3('#6a5aa0', '#3e3070', '#241a48'), { line: 1.2 });
    flat(c, poly([[-10, -104 + s], [-8, -120 + s], [8, -120 + s], [10, -104 + s], [0, -99 + s]]), '#140a20');
    glowEye(c, -4, -112 + s, 1.8, '#fff2a0'); glowEye(c, 5, -112 + s, 1.8, '#fff2a0');
    shape(c, poly([[-14, -124 + s], [-13, -136 + s], [-7, -128 + s], [0, -140 + s], [7, -128 + s], [13, -136 + s], [14, -124 + s]]), G, { line: 1.1 });
    shape(c, oval(0, -128 + s, 2.4, 2.4), C.purple, { line: 0.6 });
    // spira och skuggflamma
    stick(c, [[34, -6], [34, -112 + s]], [G[0], G[2]], 2.6);
    shape(c, oval(34, -116 + s, 5, 5), G, { line: 1 }); shape(c, oval(34, -116 + s, 2.6, 2.6), C.purple, { line: 0.6 });
    stick(c, [[22, -76 + s], [30, -66 + s], [34, -70 + s]], [S[0], S[1]], 5);
    stick(c, [[-22, -78 + s], [-30, -68 + s]], [S[0], S[1]], 5);
    flat(c, oval(-32, -76 + s, 9, 11), '#8a5ad0', 0.3);
    shape(c, poly([[-38, -68 + s], [-36, -82 + s], [-32, -90 - s * 2], [-28, -80 + s], [-26, -68 + s]]), C.purple, { line: 0.9 });
  } },
};

export function monsterSize(art) { const a = ART[art] || ART.glob; return { w: a.w, h: a.h }; }
export function monsterSprite(art, pal = 0, f = 0) {
  const a = ART[art] || ART.glob;
  return sprite(`m:${art}:${pal}:${f}`, a.w, a.h + 4, a.w / 2, a.h, (c) => a.draw(c, pal, f));
}
// ritar monstret med fötterna mitt i (x, y). o: { flash, alpha, scale }
export function drawMonster(c, m, x, y, f = 0, o = {}) { drawSprite(c, monsterSprite(m.art, m.pal, f), x, y, o); }
