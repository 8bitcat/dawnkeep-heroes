// Monstren i Dawnkeep Heroes, ritade i kod med Drömgårdens kit. De står till vänster och tittar åt höger.
// Varje art har en storlek, två lägen (f = 0/1, andetag eller vingslag) och färgvarianter (pal).
// Bossar är stora (64–88 bildpunkter). Fötterna står på canvasens näst nedersta rad.
const A = window.ARK, C = A.PAL;
const K = C.kontur, VIT = C.vitt, GUL = C.gul, ROD = C.rod, STEN = C.sten, TRA = C.tra, JORD = C.jord, GRAS = C.gras, LILA = C.lila, BLA = C.bla;
const cache = new Map();

const EYE = (P, x, y, c = K, glint = true) => { P.rect(x, y, 2, 2, c); if (glint) P.px(x + 1, y, VIT[0]); };
// ramp: [ljus, bas, skugga, mörk]
const R = {
  slimeG: [0xc8f08a, 0x8ed05a, 0x5ea43e, 0x3c7a30], slimeM: [0xb8c46a, 0x88964a, 0x5e6a36, 0x404a26], slimeP: [0xc8a0e8, 0x9068c0, 0x684896, 0x46306c],
  gob: [0xb8d870, 0x8cb44e, 0x66903a, 0x46682c],
  wolfG: [0xd0ccc4, 0xa8a29a, 0x7e7872, 0x56504e], wolfD: [0x8a78a8, 0x645480, 0x463a5e, 0x2e2640],
  boar: [0xb07c58, 0x8a5a3c, 0x664028, 0x46281a],
  cap: [0xff9a84, 0xe8604c, 0xb83a36, 0x80262e], stem: [0xfff0dc, 0xead8bc, 0xc8b496, 0x9a8a70],
  bat: [0x9a86b8, 0x726094, 0x544470, 0x3a2e50],
  bark: [0xa47c54, 0x80603e, 0x5e442c, 0x3e2c1e], leaf: [0xa8d65a, 0x76b048, 0x548a38, 0x386428],
  bone: [0xfff8ec, 0xe8dcc4, 0xc0b498, 0x8e8270],
  ghostB: [0xd8f0ff, 0xa8d0f0, 0x78a4d0, 0x5078a8], ghostD: [0x9a84c8, 0x6c5a9c, 0x4c3e78, 0x302654],
  iron: [0x9aa0aa, 0x747a86, 0x545a66, 0x3a3e4a],
  sal: [0xffc070, 0xf09040, 0xc86428, 0x8a4020],
  rock: [0x8a8078, 0x6a625c, 0x4e4844, 0x36302e], lava: [0xfff0a0, 0xffb040, 0xf06a30, 0xb83a28],
  imp: [0xff8a70, 0xe0503c, 0xa8323a, 0x74202c],
  wyv: [0xf07a58, 0xc8503c, 0x963238, 0x66222c], belly: [0xffd8a0, 0xf0b070, 0xc88850, 0x96603a],
  dusk: [0x7a6aa8, 0x564884, 0x3c3062, 0x281e44], duskGold: [0xfff0a0, 0xf6d050, 0xd8a030, 0xa87020],
};
const glow = (P, x, y, c) => { P.px(x, y, c); P.px(x + 1, y, c); };

const ART = {
  // ---------------------------------------------------------------- klump (geléklump)
  glob: { w: 30, h: 26, draw(P, pal, f) {
    const S = [R.slimeG, R.slimeM, R.slimeP][pal], sq = f ? 1 : 0, by = 24;
    const w = 12 + sq, h = 9 - sq;
    P.ellips(15, by - 8 + sq, w, h + 1, S[1]); P.rect(15 - w, by - 7 + sq, w * 2 + 1, 6 - sq, S[1]); P.ellips(12, by - 11 + sq, w - 4, h - 4, S[0]);
    P.rect(4 - sq, by - 2, 22 + sq * 2, 2, S[2]); P.rect(5, by, 20, 1, S[3]);
    P.rect(9, by - 15 + sq, 6, 3, S[0]); P.rect(8, by - 13 + sq, 3, 4, S[0]); P.px(10, by - 16 + sq, VIT[0]); P.px(9, by - 14 + sq, VIT[0]);
    EYE(P, 16, by - 9 + sq); EYE(P, 21, by - 9 + sq);
    P.rect(18, by - 5 + sq, 3, 1, S[3]);
    if (pal === 1) { P.rect(6, by - 17 + sq, 5, 2, GRAS[2]); P.px(11, by - 16 + sq, GRAS[1]); P.rect(17, by - 18 + sq, 3, 3, GRAS[3]); P.px(18, by - 19 + sq, ROD[1]); }
    if (pal === 2) { P.px(12, by - 6, S[3]); P.px(23, by - 4, S[3]); P.px(7, by - 6, S[0]); P.rect(16, by - 10 + sq, 7, 1, S[3]); }
  } },
  // ---------------------------------------------------------------- törnling (goblin)
  goblin: { w: 34, h: 36, draw(P, pal, f) {
    const S = R.gob, b = f, top = 8 + b;
    P.rect(11, 26, 3, 8, TRA[3]); P.rect(17, 26, 3, 8, TRA[4]); P.rect(9, 32, 6, 2, TRA[4]); P.rect(17, 32, 6, 2, K);
    P.rect(10, top + 10, 12, 10, TRA[2]); P.rect(10, top + 10, 2, 10, TRA[1]); P.rect(19, top + 11, 3, 9, TRA[3]); P.rect(10, top + 17, 12, 2, TRA[4]); P.px(15, top + 17, GUL[1]);
    // huvud, stort med spetsiga öron
    P.rect(9, top, 14, 10, S[1]); P.rect(9, top, 3, 9, S[0]); P.rect(20, top + 1, 3, 9, S[2]);
    for (let i = 0; i < 5; i++) { P.px(8 - i, top + 2 + i % 2, S[1]); P.px(23 + i, top + 3 - Math.floor(i / 2), S[2]); }
    P.rect(4, top + 2, 2, 2, S[1]); P.rect(26, top, 2, 2, S[2]);
    EYE(P, 16, top + 3, 0xf6d050, false); P.px(17, top + 3, K); EYE(P, 20, top + 3, 0xf6d050, false); P.px(21, top + 3, K);
    P.rect(15, top + 7, 6, 1, K); P.px(16, top + 8, VIT[0]); P.px(19, top + 8, VIT[0]);
    P.rect(10, top - 2, 9, 3, TRA[3]); P.rect(12, top - 3, 5, 1, TRA[3]); P.px(13, top - 4, GRAS[2]); P.px(14, top - 5, GRAS[1]);    // mössa med blad
    // arm och klubba med törnen
    P.rect(21, top + 11, 3, 6, S[1]); P.rect(23, top + 14 - b, 3, 3, S[1]);
    for (let i = 0; i < 12; i++) { P.px(25 + Math.round(i * 0.35), top + 14 - b - i, TRA[2]); P.px(26 + Math.round(i * 0.35), top + 14 - b - i, TRA[3]); }
    P.ellips(29, top + 2 - b, 2, 3, TRA[2]); P.px(31, top - b, VIT[1]); P.px(27, top + 1 - b, VIT[1]); P.px(30, top + 4 - b, VIT[1]);
  } },
  // ---------------------------------------------------------------- varg
  wolf: { w: 48, h: 32, draw(P, pal, f) {
    const S = [R.wolfG, R.wolfD][pal], y0 = 10 + f;
    // svans
    for (let i = 0; i < 8; i++) P.rect(2 + i, y0 + 2 - Math.round(Math.sin(i / 3) * 3) + f, 3, 3, i < 5 ? S[2] : S[1]);
    P.px(2, y0 + 1, S[0]);
    // kropp
    P.rect(8, y0 + 3, 24, 10, S[1]); P.rect(8, y0 + 3, 24, 3, S[0]); P.rect(10, y0 + 11, 20, 2, S[2]);
    for (let i = 0; i < 6; i++) P.px(12 + i * 3, y0 + 2, S[0]);     // ragg
    // ben
    P.rect(10, y0 + 12, 3, 8 - f, S[2]); P.rect(15, y0 + 12, 3, 8, S[1]); P.rect(25, y0 + 12, 3, 8, S[2]); P.rect(29, y0 + 12, 3, 8 - f, S[1]);
    for (const x of [10, 15, 25, 29]) P.rect(x, 29, 4, 1, S[3]);
    // huvud
    P.rect(30, y0, 10, 9, S[1]); P.rect(30, y0, 10, 3, S[0]); P.rect(38, y0 + 4, 8, 5, S[1]); P.rect(38, y0 + 4, 8, 1, S[0]);
    P.px(46, y0 + 5, K); P.rect(45, y0 + 4, 2, 2, K);
    P.rect(38, y0 + 8, 8, 1, S[3]); P.px(40, y0 + 9, VIT[0]); P.px(43, y0 + 9, VIT[0]);
    P.rect(31, y0 - 4, 3, 4, S[1]); P.px(32, y0 - 5, S[1]); P.rect(35, y0 - 3, 3, 3, S[2]); P.px(32, y0 - 3, ROD[0]);
    EYE(P, 37, y0 + 2, pal ? 0xff5a4a : 0xf6d050, false); P.px(38, y0 + 2, K);
    P.rect(30, y0 + 8, 6, 5, S[0]);                                   // ljus bringa
  } },
  // ---------------------------------------------------------------- Gamle Bete (vildsvin, boss)
  boar: { w: 76, h: 54, draw(P, pal, f) {
    const S = R.boar, y0 = 12 + f;
    P.rect(4, y0 + 8, 5, 3, S[2]); P.px(3, y0 + 7, S[3]);                       // svans
    P.ellips(30, y0 + 18, 24, 15, S[1]); P.ellips(28, y0 + 13, 21, 9, S[0]); P.ellips(32, y0 + 26, 20, 6, S[2]);
    for (let i = 0; i < 12; i++) { P.rect(14 + i * 3, y0 + 1 - (i % 2) - Math.round(Math.sin(i / 3.5) * 3), 2, 5, S[3]); }   // borst längs ryggen
    // ben
    for (const [x, d] of [[12, 1], [20, 0], [40, 1], [48, 0]]) { P.rect(x, y0 + 28, 6, 12 - (d ? f : 0), d ? S[2] : S[1]); P.rect(x - 1, 51, 8, 2, S[3]); P.rect(x + 2, 51, 1, 2, K); }
    // huvud
    P.ellips(56, y0 + 20, 13, 12, S[1]); P.ellips(54, y0 + 15, 10, 6, S[0]);
    P.rect(64, y0 + 20, 9, 9, 0xd8907a); P.rect(64, y0 + 20, 9, 2, 0xf0b0a0); P.rect(68, y0 + 23, 2, 2, S[3]); P.rect(71, y0 + 23, 1, 2, S[3]);
    // betar
    for (let i = 0; i < 7; i++) { P.px(62 + i, y0 + 29 - Math.round(i * i / 4), VIT[0]); P.px(62 + i, y0 + 30 - Math.round(i * i / 4), VIT[2]); }
    P.rect(58, y0 + 30, 9, 1, S[3]);
    P.rect(58, y0 + 13, 4, 3, 0x2a1c1e); P.px(60, y0 + 13, 0xff6a4a); P.px(61, y0 + 14, 0xff6a4a);   // ilsket öga
    P.rect(55, y0 + 11, 7, 1, S[3]);
    P.rect(48, y0 + 4, 4, 6, S[1]); P.rect(49, y0 + 2, 3, 3, S[2]);             // öra
    P.rect(26, y0 + 10, 8, 1, 0xc8a080); P.rect(34, y0 + 14, 6, 1, 0xc8a080);   // ärr
  } },
  // ---------------------------------------------------------------- sporhatt
  shroom: { w: 32, h: 36, draw(P, pal, f) {
    const Cp = R.cap, St = R.stem, top = 4 + f;
    P.rect(11, top + 14, 10, 14, St[1]); P.rect(11, top + 14, 3, 14, St[0]); P.rect(18, top + 15, 3, 13, St[2]);
    P.rect(8, 32, 7, 2, St[2]); P.rect(17, 32, 7, 2, St[3]); P.rect(10, top + 26, 4, 6 - f, St[1]); P.rect(18, top + 26, 4, 6 - f, St[2]);
    EYE(P, 15, top + 17); EYE(P, 19, top + 17); P.rect(16, top + 22, 4, 2, St[3]); P.px(17, top + 22, K);
    P.ellips(16, top + 8, 14, 7, Cp[1]); P.ellips(14, top + 5, 10, 4, Cp[0]); P.rect(3, top + 12, 27, 3, Cp[2]); P.rect(5, top + 14, 23, 1, Cp[3]);
    for (const [x, y, r] of [[9, 6, 2], [18, 3, 2], [24, 8, 1], [13, 10, 1], [27, 11, 1]]) { P.ellips(x, top + y, r, r, VIT[0]); }
    P.rect(5, top + 19, 6, 2, St[1]); P.rect(21, top + 19, 6, 2, St[2]);       // armar
    if (f) { P.px(2, top + 2, GUL[0]); P.px(29, top, GUL[0]); P.px(26, top - 2, GUL[1]); }   // sporer
  } },
  // ---------------------------------------------------------------- fladdermus
  bat: { w: 40, h: 30, draw(P, pal, f) {
    const S = R.bat, cy = 12 + (f ? 3 : 0);
    // vingar: upp (f=0) eller ned (f=1)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        const x = 20 + s * (4 + i), yy = f ? cy + 2 + Math.round(i * 0.55) : cy - 2 - Math.round(i * 0.5);
        const len = 8 - Math.round(Math.abs(i - 6) * 0.6) - (i % 5 === 4 ? 3 : 0);
        P.rect(x, f ? yy - 2 : yy, 1, Math.max(2, len), i % 5 === 4 ? S[3] : S[2]);
        P.px(x, f ? yy - 2 : yy, S[0]);
      }
    }
    P.ellips(20, cy + 3, 5, 6, S[1]); P.ellips(19, cy + 1, 3, 3, S[0]);
    P.rect(16, cy - 6, 2, 4, S[1]); P.rect(22, cy - 6, 2, 4, S[1]); P.px(16, cy - 7, S[1]); P.px(23, cy - 7, S[1]);
    EYE(P, 17, cy - 1, 0xff6a4a, false); EYE(P, 21, cy - 1, 0xff6a4a, false);
    P.px(18, cy + 3, VIT[0]); P.px(21, cy + 3, VIT[0]);
    P.rect(18, cy + 9, 1, 2, S[3]); P.rect(21, cy + 9, 1, 2, S[3]);
  } },
  // ---------------------------------------------------------------- Äldste Törnrygg (träd, boss)
  treant: { w: 72, h: 88, draw(P, pal, f) {
    const B = R.bark, L = R.leaf, s = f;
    // rötter
    for (const [x, d] of [[10, -1], [20, -1], [44, 1], [54, 1]]) for (let i = 0; i < 9; i++) P.rect(x + d * Math.round(i * 0.8), 78 + Math.round(i * 0.9), 4, 2, i > 5 ? B[3] : B[2]);
    // stam
    P.rect(18, 36, 36, 46, B[1]); P.rect(18, 36, 8, 46, B[0]); P.rect(44, 38, 10, 44, B[2]);
    for (let y = 40; y < 80; y += 6) { P.rect(28 + (y % 12 ? 2 : 0), y, 1, 4, B[3]); P.rect(38, y + 2, 1, 3, B[3]); }
    // ansikte
    P.rect(26, 50, 8, 6, K); P.rect(40, 50, 8, 6, K); P.rect(28, 52, 3, 2, 0xfff0a0); P.rect(42, 52, 3, 2, 0xfff0a0);
    P.rect(25, 47, 10, 2, B[3]); P.rect(39, 47, 10, 2, B[3]);
    P.rect(28, 62, 18, 6, K); for (let i = 0; i < 4; i++) { P.px(30 + i * 4, 62, B[0]); P.px(31 + i * 4, 67, B[0]); }
    P.rect(34, 56, 5, 4, B[2]);
    // grenarmar
    for (let i = 0; i < 14; i++) { P.rect(17 - i, 44 - Math.round(i * 0.9) + s, 4, 4, B[i > 8 ? 2 : 1]); P.rect(54 + i, 46 - Math.round(i * 1.1) - s, 4, 4, B[i > 8 ? 2 : 1]); }
    for (const [x, y] of [[2, 30], [5, 27], [68, 28], [64, 26], [70, 32]]) P.rect(x, y + s, 2, 5, B[2]);
    // krona
    for (const [x, y, rx, ry, c] of [[36, 20, 30, 16, 2], [22, 18, 14, 11, 1], [50, 16, 14, 11, 1], [36, 10, 16, 10, 1], [28, 12, 8, 5, 0], [44, 8, 7, 4, 0], [14, 26, 7, 5, 3], [60, 26, 7, 5, 3]]) P.ellips(x, y + s, rx, ry, L[c]);
    for (const [x, y] of [[20, 14], [36, 4], [52, 12], [30, 24], [46, 24], [10, 22], [62, 20]]) { P.rect(x, y + s, 2, 2, ROD[1]); P.px(x, y + s, ROD[0]); }
    // törnen
    for (const [x, y] of [[17, 40], [17, 58], [17, 70], [54, 44], [54, 62], [54, 74]]) { P.px(x - 1, y, B[3]); P.px(x - 2, y - 1, B[0]); P.px(x + 3 + (x > 30 ? 1 : 0), y, B[3]); }
  } },
  // ---------------------------------------------------------------- bengångare (skelett)
  skeleton: { w: 36, h: 40, draw(P, pal, f) {
    const Bn = R.bone, top = 4 + f;
    P.rect(12, top + 24, 2, 10 - f, Bn[2]); P.rect(18, top + 24, 2, 10 - f, Bn[1]); P.rect(10, 36, 5, 2, Bn[2]); P.rect(17, 36, 5, 2, Bn[1]);
    P.rect(11, top + 21, 10, 3, Bn[1]); P.px(15, top + 22, K);
    P.rect(15, top + 10, 2, 11, Bn[1]);
    for (let i = 0; i < 4; i++) { P.rect(11, top + 11 + i * 3, 10, 1, Bn[i % 2 ? 2 : 1]); }
    // skalle
    P.rect(10, top, 12, 9, Bn[0]); P.rect(10, top + 7, 12, 2, Bn[1]); P.rect(12, top + 9, 8, 2, Bn[1]);
    P.rect(16, top + 3, 3, 3, K); P.rect(20, top + 3, 2, 3, K); P.px(17, top + 4, 0x9ad4ff); P.px(21, top + 4, 0x9ad4ff);
    for (let i = 0; i < 4; i++) P.px(13 + i * 2, top + 10, K);
    // rostig hjälm
    P.rect(9, top - 2, 14, 4, R.iron[1]); P.rect(9, top - 2, 14, 1, R.iron[0]); P.rect(11, top - 3, 10, 1, R.iron[1]); P.px(20, top - 1, ROD[2]);
    // sköld bak, svärd fram
    P.rect(5, top + 11, 7, 11, TRA[3]); P.rect(5, top + 11, 7, 2, R.iron[1]); P.rect(5, top + 20, 7, 2, R.iron[2]); P.px(8, top + 16, R.iron[0]);
    P.rect(21, top + 11, 2, 7, Bn[1]); P.rect(23, top + 16, 2, 2, Bn[1]);
    for (let i = 0; i < 12; i++) { P.px(25 + Math.round(i * 0.4), top + 16 - i, R.iron[0]); P.px(26 + Math.round(i * 0.4), top + 16 - i, R.iron[2]); }
    P.rect(22, top + 17, 6, 1, R.iron[3]);
  } },
  // ---------------------------------------------------------------- tomhetsande
  wraith: { w: 36, h: 42, draw(P, pal, f) {
    const S = [R.ghostB, R.ghostD][pal], top = 4 + f * 2;
    for (let y = 0; y < 30; y++) { const w = Math.min(10, 5 + Math.floor(y / 3)); P.rect(18 - w, top + y, w * 2, 1, S[1]); P.rect(18 - w, top + y, 2, 1, S[0]); P.rect(18 + w - 3, top + y, 3, 1, S[2]); }
    for (let i = 0; i < 5; i++) { const x = 8 + i * 4; P.rect(x, top + 30, 3, 3 + ((i + f) % 2) * 2, S[2]); }     // trasig fåll
    P.rect(11, top + 2, 12, 12, S[3]); P.rect(12, top + 4, 10, 9, 0x1e1626);
    glow(P, 14, top + 7, pal ? 0xff6a8a : 0xb8f0ff); glow(P, 19, top + 7, pal ? 0xff6a8a : 0xb8f0ff);
    P.rect(16, top + 10, 2, 1, S[3]);
    // klor
    for (let i = 0; i < 7; i++) P.rect(26 + i, top + 14 + Math.round(i * 0.5), 2, 2, S[1]);
    for (let i = 0; i < 3; i++) P.rect(33, top + 17 + i * 2, 2, 1, S[0]);
    if (pal) { P.rect(13, top - 1, 8, 1, LILA[1]); P.px(13, top - 2, LILA[1]); P.px(17, top - 3, LILA[0]); P.px(20, top - 2, LILA[1]); }
  } },
  // ---------------------------------------------------------------- Benväktaren (boss)
  warden: { w: 72, h: 88, draw(P, pal, f) {
    const Bn = R.bone, I = R.iron, s = f;
    // mantel
    for (let y = 0; y < 44; y++) { const w = 14 + Math.floor(y / 4); P.rect(36 - w, 36 + y, w * 2, 1, y < 4 ? 0x5a3a5a : 0x46304a); P.rect(36 - w, 36 + y, 3, 1, 0x6a4a6a); }
    P.rect(18, 80, 36, 2, 0x2e2034);
    // ben och fötter
    P.rect(26, 74, 6, 8, I[2]); P.rect(40, 74, 6, 8, I[1]); P.rect(23, 82, 10, 3, I[3]); P.rect(39, 82, 10, 3, I[2]);
    // bröst – rustning med revben genom hål
    P.rect(22, 30 + s, 28, 22, I[1]); P.rect(22, 30 + s, 4, 22, I[0]); P.rect(45, 31 + s, 5, 21, I[2]);
    for (let i = 0; i < 4; i++) P.rect(28, 34 + s + i * 4, 16, 2, Bn[i % 2 ? 2 : 1]);
    P.rect(34, 32 + s, 3, 18, Bn[1]);
    // axelplattor med taggar
    for (const [x, d] of [[14, -1], [48, 1]]) { P.ellips(x + 5, 31 + s, 8, 5, I[1]); P.ellips(x + 4, 29 + s, 6, 3, I[0]); for (let i = 0; i < 3; i++) { P.rect(x + 1 + i * 4, 22 + s - i, 2, 5 + i, Bn[1]); P.px(x + 1 + i * 4, 21 + s - i, Bn[0]); } }
    // skalle med krona
    P.rect(28, 10 + s, 16, 14, Bn[0]); P.rect(28, 20 + s, 16, 4, Bn[1]); P.rect(31, 24 + s, 10, 3, Bn[1]);
    P.rect(32, 14 + s, 4, 4, K); P.rect(38, 14 + s, 4, 4, K); glow(P, 33, 15 + s, 0x9ad4ff); glow(P, 39, 15 + s, 0x9ad4ff);
    for (let i = 0; i < 5; i++) P.px(32 + i * 2, 26 + s, K);
    P.rect(27, 7 + s, 18, 4, R.duskGold[2]); for (let i = 0; i < 4; i++) P.rect(27 + i * 5, 3 + s, 3, 4, R.duskGold[1]); P.rect(34, 8 + s, 3, 2, 0x9ad4ff);
    // stor yxa i höger hand
    P.rect(50, 34 + s, 6, 4, I[1]); P.rect(54, 38 + s, 5, 5, Bn[1]);
    for (let i = -18; i < 30; i++) { P.px(60, 40 + s + i, TRA[3]); P.px(61, 40 + s + i, TRA[4]); }
    for (let y = 0; y < 22; y++) { const w = 9 - Math.abs(y - 11) / 2.4; P.rect(62, 20 + s + y, Math.round(w), 1, y < 3 || y > 18 ? I[2] : I[0]); P.px(62 + Math.round(w) - 1, 20 + s + y, I[2]); }
    P.ellips(57, 22 + s, 3, 7, I[1]);
  } },
  // ---------------------------------------------------------------- glödödla
  salamander: { w: 50, h: 28, draw(P, pal, f) {
    const S = R.sal, y0 = 10 + f;
    for (let i = 0; i < 14; i++) P.rect(1 + i, y0 + 4 + Math.round(Math.sin(i / 3 + f) * 2) + Math.round(i * 0.1), 3, 3 - (i < 4 ? 1 : 0), S[i < 6 ? 2 : 1]);
    for (let i = 0; i < 4; i++) { P.px(1 + i, y0 + 1 - i % 2 + f, R.lava[i % 2 ? 0 : 1]); P.px(2 + i, y0 + 2 + f, R.lava[2]); }   // flamma på svansen
    P.ellips(24, y0 + 7, 11, 5, S[1]); P.ellips(23, y0 + 5, 9, 2, S[0]); P.rect(15, y0 + 10, 18, 2, S[2]);
    for (let i = 0; i < 6; i++) P.rect(17 + i * 3, y0 + 1 - (i % 2), 2, 2, R.lava[1 + (i % 2)]);   // glödande ryggkam
    for (const [x, d] of [[16, 0], [20, 1], [28, 0], [32, 1]]) { P.rect(x, y0 + 11, 3, 6 - (d ? f : 0), d ? S[2] : S[1]); P.rect(x - 1, 25, 5, 1, S[3]); }
    P.ellips(39, y0 + 6, 7, 4, S[1]); P.rect(42, y0 + 6, 7, 4, S[1]); P.rect(42, y0 + 9, 7, 1, S[3]);
    EYE(P, 39, y0 + 3, 0xfff0a0, false); P.px(40, y0 + 4, K);
    P.px(47, y0 + 7, K); P.rect(44, y0 + 11, 4, 1, R.lava[1]);
    for (let i = 0; i < 4; i++) P.px(26 + i * 4, y0 + 7 + (i % 2), S[3]);
  } },
  // ---------------------------------------------------------------- basaltgolem
  golem: { w: 48, h: 50, draw(P, pal, f) {
    const S = R.rock, L = R.lava, s = f;
    P.rect(12, 38, 9, 10, S[2]); P.rect(28, 38, 9, 10, S[1]); P.rect(10, 46, 12, 2, S[3]); P.rect(27, 46, 12, 2, S[2]);
    P.rect(10, 14 + s, 28, 26, S[1]); P.rect(10, 14 + s, 6, 26, S[0]); P.rect(32, 15 + s, 6, 25, S[2]); P.rect(8, 20 + s, 3, 14, S[1]);
    // lavasprickor
    for (const pts of [[[18, 18], [21, 24], [19, 30], [23, 36]], [[30, 20], [27, 26], [30, 32]]]) for (let k = 0; k < pts.length - 1; k++) P.linje(pts[k][0], pts[k][1] + s, pts[k + 1][0], pts[k + 1][1] + s, L[f ? 1 : 2]);
    P.rect(21, 24 + s, 4, 4, L[0]); P.rect(22, 25 + s, 2, 2, VIT[0]);
    // huvud, litet och inbäddat
    P.rect(17, 6 + s, 14, 10, S[1]); P.rect(17, 6 + s, 4, 10, S[0]); P.rect(28, 7 + s, 3, 9, S[2]);
    P.rect(21, 10 + s, 3, 2, L[0]); P.rect(26, 10 + s, 3, 2, L[0]); P.rect(20, 9 + s, 10, 1, S[3]);
    // armar som stenblock
    P.rect(0, 22 + s, 9, 18, S[2]); P.rect(0, 22 + s, 3, 18, S[1]); P.rect(0, 36 + s, 10, 6, S[1]);
    P.rect(38, 18 + s, 10, 14, S[1]); P.rect(38, 18 + s, 3, 14, S[0]); P.rect(37, 30 + s, 11, 10, S[2]); P.rect(40, 34 + s, 3, 2, L[2]);
    for (const [x, y] of [[13, 16], [33, 34], [4, 26]]) { P.px(x, y + s, GRAS[3]); P.px(x + 1, y + s, GRAS[2]); }
  } },
  // ---------------------------------------------------------------- glödimp
  imp: { w: 34, h: 38, draw(P, pal, f) {
    const S = R.imp, top = 4 + f * 2;
    // vingar
    for (let i = 0; i < 8; i++) { P.rect(4 + i, top + 6 + Math.round(i * 0.2), 1, 10 - i, i % 3 === 2 ? 0x5a2030 : 0x7a2c3a); }
    P.rect(12, top + 14, 10, 10, S[1]); P.rect(12, top + 14, 3, 10, S[0]); P.rect(19, top + 15, 3, 9, S[2]);
    P.rect(13, top + 24, 3, 5, S[2]); P.rect(18, top + 24, 3, 5, S[1]);
    for (let i = 0; i < 6; i++) P.px(10 - i, top + 22 + Math.round(i * 0.6), S[2]); P.rect(3, top + 25, 2, 2, S[3]);   // svans
    P.rect(11, top + 4, 13, 10, S[1]); P.rect(11, top + 4, 3, 9, S[0]); P.rect(21, top + 5, 3, 9, S[2]);
    P.rect(12, top + 1, 2, 3, VIT[1]); P.px(12, top, VIT[0]); P.rect(21, top + 1, 2, 3, VIT[1]); P.px(22, top, VIT[0]);   // horn
    EYE(P, 16, top + 7, 0xfff0a0, false); EYE(P, 20, top + 7, 0xfff0a0, false);
    P.rect(16, top + 11, 6, 1, K); P.px(17, top + 12, VIT[0]); P.px(20, top + 12, VIT[0]);
    // eldklot i handen
    P.rect(22, top + 15, 4, 3, S[1]);
    P.ellips(28, top + 13, 3 + f, 3 + f, R.lava[2]); P.ellips(28, top + 13, 2, 2, R.lava[1]); P.px(28, top + 12, R.lava[0]); P.px(27, top + 9 - f, R.lava[1]); P.px(30, top + 8, R.lava[2]);
  } },
  // ---------------------------------------------------------------- Glödwyvern (boss)
  wyvern: { w: 88, h: 76, draw(P, pal, f) {
    const S = R.wyv, Bl = R.belly, w = f;
    // bakre vinge
    for (let i = 0; i < 26; i++) { const x = 22 + i, y = w ? 22 + Math.round(i * 0.15) : 6 + Math.round(i * 0.5); P.rect(x, y, 1, 18 - Math.round(i * 0.4) - (i % 8 === 7 ? 6 : 0), S[3]); }
    // svans
    for (let i = 0; i < 22; i++) P.rect(2 + i, 52 + Math.round(Math.sin(i / 5) * 4) - Math.round(i * 0.2), 4 - (i < 6 ? 1 : 0), 4, S[i < 8 ? 2 : 1]);
    P.rect(0, 47, 4, 4, S[3]); P.px(0, 46, S[2]); P.px(2, 45, S[2]);
    // kropp
    P.ellips(38, 50, 17, 13, S[1]); P.ellips(36, 45, 14, 7, S[0]); P.ellips(44, 56, 10, 7, Bl[1]); for (let i = 0; i < 4; i++) P.rect(38, 52 + i * 3, 12, 1, Bl[2]);
    // ben
    P.rect(28, 58, 7, 12, S[2]); P.rect(42, 58, 8, 12, S[1]); P.rect(26, 70, 10, 3, S[3]); P.rect(41, 70, 11, 3, S[2]);
    for (const x of [26, 41]) for (let k = 0; k < 3; k++) P.px(x + 9 + (x > 30 ? 1 : 0), 71 + k, VIT[1]);
    // hals och huvud
    for (let i = 0; i < 14; i++) P.rect(48 + i, 42 - i * 2, 7, 6, i % 3 ? S[1] : S[0]);
    for (let i = 0; i < 6; i++) P.rect(52 + i * 2, 41 - i * 4, 3, 3, Bl[1]);
    P.rect(60, 10, 16, 11, S[1]); P.rect(60, 10, 16, 3, S[0]); P.rect(74, 14, 12, 7, S[1]); P.rect(74, 19, 12, 2, S[3]);
    P.rect(76, 21, 9, 3, S[2]); for (let i = 0; i < 4; i++) P.px(77 + i * 2, 21, VIT[0]);
    P.px(84, 15, K); P.rect(67, 13, 3, 2, 0xfff0a0); P.px(69, 13, K);
    for (let i = 0; i < 6; i++) { P.px(60 - i, 9 - Math.round(i * 0.6), VIT[1]); P.px(61 - i, 10 - Math.round(i * 0.6), VIT[2]); }   // horn
    for (let i = 0; i < 4; i++) P.px(64 + i * 3, 9, S[3]);
    // eld i gapet
    if (f) { P.rect(86, 22, 2, 2, R.lava[1]); P.px(87, 21, R.lava[0]); }
    // främre vinge
    for (let i = 0; i < 30; i++) { const x = 30 + i, y = w ? 34 + Math.round(i * 0.2) : 4 + Math.round(i * 0.75); const len = 22 - Math.round(i * 0.5) - (i % 10 === 9 ? 8 : 0); P.rect(x, y, 1, Math.max(3, len), i % 10 === 9 ? S[3] : S[2]); P.px(x, y, S[0]); }
    P.linje(30, w ? 34 : 4, 60, w ? 40 : 26, S[0]);
  } },
  // ---------------------------------------------------------------- skymningsriddare
  duskknight: { w: 40, h: 46, draw(P, pal, f) {
    const S = R.dusk, top = 4 + f;
    for (let y = 0; y < 18; y++) P.rect(8 - Math.floor(y / 5), top + 16 + y, 6, 1, 0x3a1e3a);       // mantel bak
    P.rect(13, top + 28, 4, 12, S[2]); P.rect(20, top + 28, 4, 12, S[1]); P.rect(11, 42, 7, 2, S[3]); P.rect(19, 42, 7, 2, S[2]);
    P.rect(11, top + 12, 15, 17, S[1]); P.rect(11, top + 12, 4, 17, S[0]); P.rect(22, top + 13, 4, 16, S[2]);
    P.rect(16, top + 15, 5, 5, 0xc06aff); P.rect(17, top + 16, 3, 3, 0xe8c0ff);                       // själsten
    P.rect(11, top + 26, 15, 2, S[3]);
    P.ellips(12, top + 12, 5, 3, S[0]); P.ellips(25, top + 12, 5, 3, S[1]);
    // hjälm med horn
    P.rect(13, top + 1, 11, 11, S[1]); P.rect(13, top + 1, 3, 11, S[0]); P.rect(21, top + 2, 3, 10, S[2]);
    P.rect(16, top + 5, 8, 2, K); glow(P, 18, top + 5, 0xff5a7a); glow(P, 21, top + 5, 0xff5a7a);
    for (let i = 0; i < 6; i++) { P.px(13 - Math.round(i * 0.5), top + 1 - i, S[0]); P.px(24 + Math.round(i * 0.5), top + 1 - i, S[1]); }
    // stort svärd
    P.rect(25, top + 15, 4, 8, S[1]); P.rect(28, top + 19, 3, 3, S[0]);
    for (let i = 0; i < 24; i++) { P.px(30 + Math.round(i * 0.15), top + 20 - i, 0x9a84c8); P.px(31 + Math.round(i * 0.15), top + 20 - i, 0x6c5a9c); P.px(32 + Math.round(i * 0.15), top + 20 - i, 0x4c3e78); }
    P.rect(27, top + 20, 8, 2, R.duskGold[2]);
  } },
  // ---------------------------------------------------------------- Skymningskungen (slutboss)
  dusking: { w: 80, h: 92, draw(P, pal, f) {
    const S = R.dusk, G = R.duskGold, s = f;
    // svävande skuggklot runt honom
    for (const [x, y] of [[8, 30], [70, 24], [6, 62], [74, 58]]) { P.ellips(x, y + (s ? 2 : -2), 3, 3, 0x46306c); P.ellips(x, y + (s ? 2 : -2), 2, 2, 0x8a5ad0); P.px(x - 1, y - 1 + (s ? 2 : -2), 0xe0c8ff); }
    // mantel som vidgar sig
    for (let y = 0; y < 54; y++) { const w = 12 + Math.floor(y / 2.4); P.rect(40 - w, 34 + y, w * 2, 1, S[2]); P.rect(40 - w, 34 + y, 4, 1, S[1]); P.rect(40 + w - 5, 34 + y, 5, 1, S[3]); }
    for (let i = 0; i < 9; i++) P.rect(12 + i * 6, 86 + (i % 2) * 2, 5, 3, S[3]);
    P.rect(26, 40 + s, 28, 26, S[1]); P.rect(36, 40 + s, 8, 30, G[2]); P.rect(38, 42 + s, 4, 26, G[1]);
    P.rect(34, 48 + s, 12, 8, 0x1e1626); P.ellips(40, 52 + s, 3, 3, 0xc06aff); P.px(39, 51 + s, 0xe8c0ff);
    // krage
    for (let i = 0; i < 7; i++) { P.rect(22 + i * 2, 30 + s - i, 3, 10, S[3]); P.rect(56 - i * 2, 30 + s - i, 3, 10, S[3]); }
    // ansikte i skugga
    P.rect(31, 16 + s, 18, 18, S[2]); P.rect(33, 19 + s, 14, 13, 0x1e1626);
    P.rect(35, 23 + s, 3, 2, 0xfff0a0); P.rect(42, 23 + s, 3, 2, 0xfff0a0); P.px(36, 22 + s, 0xffffff); P.px(43, 22 + s, 0xffffff);
    // krona
    P.rect(30, 12 + s, 20, 5, G[1]); P.rect(30, 12 + s, 20, 1, G[0]); P.rect(30, 16 + s, 20, 1, G[3]);
    for (let i = 0; i < 5; i++) { P.rect(30 + i * 4 + 1, 6 + s - (i === 2 ? 3 : 0), 2, 6 + (i === 2 ? 3 : 0), G[1]); P.px(31 + i * 4, 5 + s - (i === 2 ? 3 : 0), G[0]); }
    P.rect(38, 13 + s, 4, 3, 0xc06aff);
    // händer: spira i höger, skuggflamma i vänster
    P.rect(56, 44 + s, 5, 4, S[0]); for (let i = -26; i < 26; i++) { P.px(60, 46 + s + i, G[2]); P.px(61, 46 + s + i, G[3]); }
    P.ellips(60, 18 + s, 4, 4, G[1]); P.ellips(60, 18 + s, 2, 2, 0xc06aff); P.px(59, 17 + s, 0xe8c0ff);
    P.rect(19, 46 + s, 5, 4, S[0]); P.ellips(18, 40 + s, 4, 5 + s, 0x6a3aa8); P.ellips(18, 41 + s, 2, 3, 0xc06aff); P.px(18, 35 - s, 0x8a5ad0);
  } },
};

export function monsterSize(art) { const a = ART[art] || ART.glob; return { w: a.w, h: a.h }; }
export function monsterSprite(art, pal = 0, f = 0) {
  const key = `${art}:${pal}:${f}`;
  let c = cache.get(key);
  if (!c) {
    const a = ART[art] || ART.glob, P = A.Pix(a.w + 2, a.h + 2);
    a.draw({ ...P, px: (x, y, col, al) => P.px(x + 1, y + 1, col, al), rect: (x, y, w, h, col, al) => P.rect(x + 1, y + 1, w, h, col, al), ellips: (x, y, rx, ry, col, al) => P.ellips(x + 1, y + 1, rx, ry, col, al), linje: (a1, b1, a2, b2, col) => P.linje(a1 + 1, b1 + 1, a2 + 1, b2 + 1, col) }, pal, f);
    P.kontur();
    c = P.canvas(); cache.set(key, c);
  }
  return c;
}
export function monsterFlash(art, pal, f) {
  const key = `F:${art}:${pal}:${f}`;
  let c = cache.get(key);
  if (!c) { const src = monsterSprite(art, pal, f); c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff8ec'; g.fillRect(0, 0, c.width, c.height); cache.set(key, c); }
  return c;
}
// ritar monstret med fötterna mitt i (x, y)
export function drawMonster(c, m, x, y, f = 0, o = {}) {
  const im = o.flash ? monsterFlash(m.art, m.pal, f) : monsterSprite(m.art, m.pal, f);
  if (o.alpha != null) { c.save(); c.globalAlpha = o.alpha; }
  c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height + 1));
  if (o.alpha != null) c.restore();
}
