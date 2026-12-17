// Hjältarna i Dawnkeep Heroes, ritade i lager pixel för pixel med Drömgårdens kit (window.ARK):
// kropp och hud, kläder/rustning i utrustningens nivåfärg, hjälm eller hatt, och vapnet i handen.
// Utrustningen syns: vapen och rustning byter färg (brons → järn → stål → solstål → månsilver → gryning), och
// riddarens hjälm byter form med nivån. Sidovy mot vänster (monstren står till vänster i striden).
// Poser: idle (2 andetag), walk (2 steg), ready, wind, strike, cast, guard, hurt, victory, ko.
// Canvas 44×42 bildpunkter, fötterna på rad 40, kroppen kring x = 24. Allt cachas per nyckel.
import { CLASSES, TIER_COL } from './data.js';
import { itemInfo } from './data.js';

const A = window.ARK, C = A.PAL;
const K = C.kontur, TRA = C.tra, STEN = C.sten, GUL = C.gul, ROD = C.rod, GRAS = C.gras, VIT = C.vitt, LILA = C.lila, BLA = C.bla, JORD = C.jord;
const hex = (s) => parseInt(s.slice(1), 16);
const TIER = TIER_COL.map((r) => r.map(hex));
const HAIR = [[0x8a5a34, 0x6a4024, 0x4a2a18], [0xf0d080, 0xd8a848, 0xa87a30], [0xd06a3a, 0xa84a2a, 0x7a3020], [0x4a3a3a, 0x2e2426, 0x1e1618], [0xe8e0d0, 0xc8bca8, 0x9a8e7c], [0x9a6ab0, 0x7a4c90, 0x52307c]];
const ORANGE = [0xffc070, 0xf09040, 0xc86428, 0x8a4020];
const ROSE = 0xf0a0a0;
export const HW = 44, HH = 42, FOOT = 40, CX = 24;
const cache = new Map();

// tier för en plats (1–6)
const tierOf = (h, s) => itemInfo(h.gear?.[s])?.t || 1;

// --------------------------------------------------------------------- vapen
// ritas från handen (hx, hy) i riktning (dx, dy) (normaliserad), med typens längd
function weapon(P, type, t, hx, hy, dx, dy) {
  const T = TIER[t - 1], n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const px = -dy, py = dx;   // vinkelrätt
  const line = (len, off, col, from = 0) => { for (let i = from; i <= len; i++) P.px(Math.round(hx + dx * i + px * off), Math.round(hy + dy * i + py * off), col); };
  if (type === 'sword') {
    line(3, 0, TRA[3]); line(3, 1, TRA[4]);                       // fäste
    for (let o = -2; o <= 3; o++) P.px(Math.round(hx + dx * 3 + px * o), Math.round(hy + dy * 3 + py * o), T[2]);   // parerstång
    line(15, 0, T[0], 4); line(15, 1, T[2], 4); line(14, -0.6, T[1], 5);
    P.px(Math.round(hx + dx * 16), Math.round(hy + dy * 16), T[1]);
    P.px(Math.round(hx - dx), Math.round(hy - dy), GUL[1]);           // knapp
  } else if (type === 'mace') {
    line(10, 0, TRA[2]); line(10, 1, TRA[3]);
    const ex = hx + dx * 12, ey = hy + dy * 12;
    P.ellips(Math.round(ex), Math.round(ey), 3, 3, T[2]); P.ellips(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2, T[1]); P.px(Math.round(ex) - 1, Math.round(ey) - 2, T[0]);
    for (const [ax, ay] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) P.px(Math.round(ex + ax), Math.round(ey + ay), T[3]);
  } else if (type === 'staff') {
    line(19, 0, TRA[2], -3); line(19, 1, TRA[3], -3);
    const ex = hx + dx * 21, ey = hy + dy * 21;
    for (let o = -2; o <= 2; o++) P.px(Math.round(ex - dx * 2 + px * o), Math.round(ey - dy * 2 + py * o), T[2]);   // klo runt kulan
    P.ellips(Math.round(ex), Math.round(ey), 2, 2, [0x9ad4ff, 0xff9a84, 0xb8f0a0, 0xfff0a0, 0xe0c8ff, 0xffd0e8][t - 1]);
    P.px(Math.round(ex) - 1, Math.round(ey) - 1, VIT[0]);
  } else if (type === 'daggers') {
    line(2, 0, TRA[3]); line(8, 0, T[0], 3); line(8, 1, T[2], 3); P.px(Math.round(hx + dx * 3 + px * -1), Math.round(hy + dy * 3 + py * -1), T[3]); P.px(Math.round(hx + dx * 3 + px * 2), Math.round(hy + dy * 3 + py * 2), T[3]);
  } else if (type === 'bow') {
    // bågen hålls lodrätt framför handen
    for (let i = -9; i <= 9; i++) { const bx = Math.round(hx - 3 + Math.abs(i) * Math.abs(i) / 22), by = hy + i; P.px(bx, by, Math.abs(i) > 6 ? T[2] : T[1]); P.px(bx + 1, by, T[3]); }
    P.px(hx - 3, hy - 1, TRA[3]); P.px(hx - 3, hy, TRA[3]); P.px(hx - 3, hy + 1, TRA[3]);
    for (let i = -9; i <= 9; i++) P.px(hx + 1 + Math.round(Math.abs(i) * Math.abs(i) / 22) - (Math.abs(i) < 9 ? 0 : 0), hy + i, VIT[1], 0.9);
  } else if (type === 'fists') {
    for (let k = 0; k < 3; k++) { const ox = hx + dx * 2 + px * (k - 1) * 1.5, oy = hy + dy * 2 + py * (k - 1) * 1.5; for (let i = 0; i < 4; i++) P.px(Math.round(ox + dx * i), Math.round(oy + dy * i), i < 2 ? T[1] : T[0]); }
  } else if (type === 'lance') {
    line(26, 0, TRA[1], -8); line(26, 1, TRA[3], -8);
    for (let o = -2; o <= 3; o++) P.px(Math.round(hx + dx * 2 + px * o), Math.round(hy + dy * 2 + py * o), T[2]);
    for (let i = 27; i <= 32; i++) { const w = Math.max(0, Math.round((32 - i) / 2)); for (let o = -w; o <= w + 1; o++) P.px(Math.round(hx + dx * i + px * o), Math.round(hy + dy * i + py * o), o <= 0 ? T[0] : T[2]); }
    P.px(Math.round(hx + dx * 24 + px * -2), Math.round(hy + dy * 24 + py * -2), ROD[1]); P.px(Math.round(hx + dx * 23 + px * -3), Math.round(hy + dy * 23 + py * -3), ROD[1]);
  }
}

// --------------------------------------------------------------------- huvudet
function head(P, h, x, y, opt = {}) {
  const sk = C.hud[h.skin | 0], hr = HAIR[h.hair | 0], cls = h.cls, ta = tierOf(h, 'a'), T = TIER[ta - 1];
  // ansikte (vänd åt vänster, tre kvart)
  P.rect(x + 2, y + 2, 9, 8, sk[1]); P.rect(x + 3, y + 10, 7, 1, sk[1]);
  P.rect(x + 2, y + 2, 2, 7, sk[0]); P.px(x + 1, y + 6, sk[1]);                  // panna, näsa
  P.rect(x + 9, y + 3, 2, 7, sk[2]); P.px(x + 3, y + 10, sk[2]);
  if (opt.closed) { P.rect(x + 3, y + 6, 2, 1, K); P.rect(x + 7, y + 6, 2, 1, K); }
  else if (opt.hurt) { P.px(x + 3, y + 5, K); P.px(x + 4, y + 6, K); P.px(x + 4, y + 5, K); P.px(x + 3, y + 6, K); P.px(x + 7, y + 5, K); P.px(x + 7, y + 6, K); }
  else { P.rect(x + 3, y + 5, 2, 2, K); P.px(x + 3, y + 5, VIT[0]); P.rect(x + 7, y + 5, 1, 2, K); }
  P.px(x + 3, y + 8, ROSE); P.px(x + 4, y + 8, ROSE);
  P.px(x + 4, y + 9, opt.hurt ? K : sk[2]);
  // hår och huvudbonad per klass
  if (cls === 'knight') {
    if (ta <= 2) {                                 // öppen hjälm med nässkydd
      P.rect(x + 1, y - 1, 11, 4, T[1]); P.rect(x + 2, y - 2, 8, 1, T[1]); P.rect(x + 1, y - 1, 3, 2, T[0]); P.rect(x + 9, y + 2, 3, 6, T[2]); P.rect(x + 3, y + 3, 1, 3, T[2]);
      P.rect(x + 10, y + 7, 2, 3, hr[1]);
    } else if (ta <= 4) {                          // stängd hjälm med visirspringa
      P.rect(x + 1, y - 2, 11, 12, T[1]); P.rect(x + 2, y - 3, 8, 1, T[1]); P.rect(x + 1, y - 2, 3, 10, T[0]); P.rect(x + 9, y - 1, 3, 11, T[2]);
      P.rect(x + 1, y + 5, 8, 1, K); P.px(x + 3, y + 5, 0xfff0a0); P.rect(x + 2, y + 8, 6, 1, T[2]); for (let i = 0; i < 3; i++) P.px(x + 3 + i * 2, y + 7, T[3]);
      P.rect(x + 6, y - 5, 2, 3, ROD[1]); P.rect(x + 8, y - 4, 3, 2, ROD[2]); P.px(x + 6, y - 5, ROD[0]);
    } else {                                       // krönt hjälm med vingar
      P.rect(x + 1, y - 2, 11, 12, T[1]); P.rect(x + 2, y - 3, 8, 1, T[1]); P.rect(x + 1, y - 2, 3, 10, T[0]); P.rect(x + 9, y - 1, 3, 11, T[2]);
      P.rect(x + 1, y + 5, 8, 1, K); P.px(x + 3, y + 5, 0xfff0a0); P.rect(x + 2, y + 8, 6, 1, T[2]);
      for (let i = 0; i < 5; i++) { P.rect(x + 10 + i, y - 1 - i, 2, 2, i < 2 ? T[0] : VIT[0]); P.px(x + 11 + i, y + 1 - i, VIT[1]); }
      P.rect(x + 5, y - 5, 3, 3, h.crown ? GUL[1] : ROD[1]); P.px(x + 5, y - 5, h.crown ? GUL[0] : ROD[0]);
    }
  } else if (cls === 'cleric') {
    P.rect(x + 1, y, 11, 3, hr[1]); P.rect(x + 2, y - 1, 8, 1, hr[1]); P.rect(x + 8, y + 1, 4, 11, hr[1]); P.rect(x + 10, y + 3, 2, 10, hr[2]); P.rect(x + 2, y, 3, 1, hr[0]); P.px(x + 1, y + 3, hr[1]);
    P.rect(x + 1, y + 1, 10, 1, T[2]); P.px(x + 3, y + 1, T[0]); P.rect(x + 4, y, 2, 2, 0x9ad4ff); P.px(x + 4, y, VIT[0]);      // ring med sten
  } else if (cls === 'mage') {
    const H1 = BLA[2], H2 = BLA[3], H0 = BLA[1];
    P.rect(x + 9, y + 2, 3, 7, hr[1]); P.px(x + 9, y + 9, hr[2]); P.rect(x + 2, y + 9, 2, 3, hr[0]); P.px(x + 3, y + 11, hr[1]); // skägg
    P.rect(x - 2, y + 1, 16, 2, H1); P.rect(x - 2, y + 2, 16, 1, H2);                                   // brätte
    P.rect(x + 1, y - 2, 10, 3, H1); P.rect(x + 3, y - 4, 7, 2, H1); P.rect(x + 5, y - 6, 5, 2, H1); P.rect(x + 7, y - 8, 4, 2, H1); P.rect(x + 10, y - 9, 3, 2, H1); P.px(x + 13, y - 8, H1);
    P.rect(x + 1, y - 2, 3, 3, H0); P.rect(x + 3, y - 4, 2, 2, H0); P.rect(x + 9, y - 2, 2, 3, H2);
    P.rect(x + 1, y, 10, 1, T[1]); P.px(x + 6, y, T[0]);
    for (const [sx, sy] of [[5, -3], [8, -6]]) P.px(x + sx, y + sy, GUL[0]);
  } else if (cls === 'rogue') {
    const H1 = GRAS[4], H0 = GRAS[3], H2 = 0x26402a;
    P.rect(x, y - 1, 12, 5, H1); P.rect(x + 1, y - 2, 9, 1, H1); P.rect(x + 9, y + 1, 4, 10, H1); P.rect(x + 11, y + 4, 3, 7, H2); P.rect(x + 1, y - 1, 3, 2, H0); P.px(x, y + 4, H1);
    P.rect(x + 1, y + 7, 9, 3, 0x3a3038); P.rect(x + 1, y + 7, 9, 1, 0x4e4048); P.px(x + 1, y + 8, 0x4e4048);   // ansiktsduk
    P.rect(x + 2, y + 1, 7, 1, hr[1]);
  } else if (cls === 'ranger') {
    P.rect(x + 1, y - 1, 11, 4, hr[1]); P.rect(x + 2, y - 2, 8, 1, hr[1]); P.rect(x + 9, y + 1, 3, 9, hr[1]); P.rect(x + 11, y + 4, 2, 8, hr[2]); P.rect(x + 2, y - 1, 3, 1, hr[0]); P.px(x + 1, y + 3, hr[1]);
    P.rect(x, y - 1, 12, 2, GRAS[3]); P.rect(x + 1, y - 3, 9, 2, GRAS[2]); P.px(x + 2, y - 3, GRAS[1]);    // mössa
    P.rect(x + 9, y - 6, 1, 5, T[1]); P.rect(x + 10, y - 7, 1, 3, ROD[1]); P.px(x + 10, y - 7, ROD[0]);   // fjäder
  } else if (cls === 'monk') {
    P.rect(x + 2, y + 1, 9, 2, sk[1]); P.rect(x + 3, y, 7, 1, sk[1]); P.px(x + 4, y + 1, sk[0]); P.px(x + 5, y, sk[0]);
    P.rect(x + 7, y - 3, 3, 3, hr[1]); P.px(x + 8, y - 3, hr[0]); P.rect(x + 10, y - 2, 2, 1, hr[2]);
    P.rect(x + 1, y + 2, 11, 2, T[2]); P.rect(x + 1, y + 2, 11, 1, T[1]); P.rect(x + 11, y + 3, 3, 1, T[2]); P.rect(x + 12, y + 4, 2, 2, T[2]);
  } else if (cls === 'sunlancer') {
    P.rect(x + 9, y + 3, 3, 4, hr[1]); for (let i = 0; i < 8; i++) P.rect(x + 11 + Math.floor(i / 2), y + 4 + i, 2, 1, i < 5 ? hr[1] : hr[2]);
    P.rect(x + 1, y - 2, 11, 5, T[1]); P.rect(x + 2, y - 3, 8, 1, T[1]); P.rect(x + 1, y - 2, 3, 3, T[0]); P.rect(x + 9, y - 1, 3, 4, T[2]); P.rect(x + 1, y + 2, 2, 4, T[1]);
    for (let i = 0; i < 4; i++) { P.rect(x + 9 + i, y - 3 - i, 2, 1, VIT[0]); P.rect(x + 10 + i, y - 2 - i, 2, 1, VIT[1]); }
    P.rect(x + 5, y - 1, 2, 2, ROD[1]); P.px(x + 5, y - 1, ROD[0]);
  }
}

// --------------------------------------------------------------------- kroppen
// klassens klädfärger: [ljus, bas, skugga, mörk]
function cloth(h) {
  const T = TIER[tierOf(h, 'a') - 1];
  switch (h.cls) {
    case 'knight': return { body: T, trim: [ROD[0], ROD[1], ROD[2], ROD[3]], legs: [STEN[2], STEN[3], STEN[4], 0x2e2a2a], boots: T, robe: false };
    case 'sunlancer': return { body: T, trim: [VIT[0], VIT[1], VIT[2], 0x9a8e7c], legs: [BLA[1], BLA[2], BLA[3], 0x1e2e58], boots: T, robe: false };
    case 'cleric': return { body: [VIT[0], VIT[1], VIT[2], 0xb0a088], trim: T, legs: [VIT[1], VIT[2], 0xb0a088, 0x8a7e6a], boots: [TRA[1], TRA[2], TRA[3], TRA[4]], robe: true };
    case 'mage': return { body: [LILA[1], LILA[2], LILA[3], 0x3a2058], trim: T, legs: [LILA[2], LILA[3], 0x3a2058, 0x2a1840], boots: [TRA[2], TRA[3], TRA[4], 0x3a2214], robe: true };
    case 'rogue': return { body: [0x5a6a58, 0x445444, 0x334033, 0x24302a], trim: T, legs: [0x4e4048, 0x3a3038, 0x2c242a, 0x1e181c], boots: [TRA[2], TRA[3], TRA[4], 0x3a2214], robe: false };
    case 'ranger': return { body: [GRAS[1], GRAS[2], GRAS[3], GRAS[4]], trim: T, legs: [TRA[2], TRA[3], TRA[4], 0x3a2214], boots: [TRA[1], TRA[2], TRA[3], TRA[4]], robe: false };
    case 'monk': return { body: ORANGE, trim: T, legs: [0x5a4a40, 0x443830, 0x342a24, 0x241c18], boots: [0xd8c8ac, 0xb8a890, 0x948670, 0x6a5e4e], robe: false };
    default: return { body: [STEN[0], STEN[1], STEN[2], STEN[3]], trim: T, legs: [STEN[2], STEN[3], STEN[4], K], boots: [TRA[2], TRA[3], TRA[4], K], robe: false };
  }
}

// pose → kroppens och armens läge
// hand = handens position relativt X (kroppens vänsterkant), dir = vapnets riktning
const POSES = {
  idle: { lean: 0, dy: 0, hand: [1, 25], dir: [-0.35, 1] },
  walk: { lean: 0, dy: 0, hand: [1, 24], dir: [-0.3, 1] },
  ready: { lean: 0, dy: 0, hand: [-1, 21], dir: [-0.8, -0.6] },
  wind: { lean: 1, dy: 0, hand: [7, 12], dir: [0.5, -1] },
  strike: { lean: -2, dy: 1, hand: [-3, 21], dir: [-1, 0.25] },
  cast: { lean: 0, dy: 0, hand: [-1, 14], dir: [-0.15, -1] },
  guard: { lean: 1, dy: 2, hand: [0, 20], dir: [-0.4, -1] },
  hurt: { lean: 3, dy: 0, hand: [4, 22], dir: [0.4, 1] },
  victory: { lean: 0, dy: 0, hand: [3, 9], dir: [0.15, -1] },
};

function body(P, h, pose, frame) {
  const pz = POSES[pose] || POSES.idle, cl = cloth(h), cls = h.cls, X = 17 + pz.lean;
  const breathe = pose === 'idle' || pose === 'ready' ? (frame % 2) : 0;
  const by = pz.dy;                                   // hukar
  const top = 4 + by + breathe;
  const wt = tierOf(h, 'w'), wtype = CLASSES[cls].wpn, B = cl.body, T = TIER[tierOf(h, 'a') - 1];
  // ---- bakre arm och sköld/koger/mantel (bakom kroppen)
  if (cls === 'ranger') { P.rect(X + 9, top + 13, 4, 11, TRA[3]); P.rect(X + 9, top + 13, 1, 11, TRA[2]); for (let i = 0; i < 3; i++) { P.rect(X + 10 + i, top + 9, 1, 4, TRA[1]); P.px(X + 10 + i, top + 8, ROD[1]); } }
  if (cls === 'sunlancer' || cls === 'knight') { P.rect(X + 8, top + 13, 5, 16, cls === 'knight' ? ROD[2] : BLA[2]); P.rect(X + 11, top + 14, 2, 16, cls === 'knight' ? ROD[3] : BLA[3]); }   // mantel
  P.rect(X + 9, top + 13, 3, 8, B[2]); P.rect(X + 9, top + 21, 3, 2, C.hud[h.skin | 0][2]);
  if (cls === 'knight') {                             // sköld på bakre armen
    const sx = X + 9, sy = top + 13;
    P.rect(sx, sy, 6, 9, T[1]); P.rect(sx + 1, sy + 9, 4, 2, T[1]); P.rect(sx + 2, sy + 11, 2, 1, T[2]);
    P.rect(sx, sy, 2, 9, T[0]); P.rect(sx + 4, sy + 1, 2, 9, T[2]);
    P.rect(sx + 2, sy + 3, 2, 4, ROD[1]); P.rect(sx + 1, sy + 4, 4, 2, ROD[1]); P.px(sx + 2, sy + 3, ROD[0]);
  }
  // ---- ben
  const walk = pose === 'walk' ? (frame % 2 ? 1 : -1) : 0;
  const legTop = top + 23 - breathe;
  const legH = FOOT - 3 - legTop;
  if (!cl.robe) {
    P.rect(X + 7 - walk, legTop, 3, legH, cl.legs[2]);                         // bakre benet
    P.rect(X + 3 + walk, legTop, 3, legH, cl.legs[1]); P.px(X + 3 + walk, legTop, cl.legs[0]);
    P.rect(X + 6 - walk, FOOT - 3, 5, 3, cl.boots[2]); P.rect(X + 6 - walk, FOOT - 3, 5, 1, cl.boots[1]);
    P.rect(X + 1 + walk, FOOT - 3, 5, 3, cl.boots[1]); P.rect(X + 1 + walk, FOOT - 3, 5, 1, cl.boots[0]);
  } else {
    // mantelns kjol, vidare nedåt, med kant i nivåfärgen
    for (let y = legTop - 2; y < FOOT - 1; y++) { const w = 10 + Math.floor((y - legTop + 2) / 4); P.rect(X + 1 - Math.floor((w - 10) / 2) - (y > FOOT - 6 ? walk : 0), y, w, 1, y < legTop + 3 ? B[1] : B[1]); P.px(X + 1 - Math.floor((w - 10) / 2), y, B[0]); P.rect(X + w - 3 - Math.floor((w - 10) / 2), y, 2, 1, B[2]); }
    P.rect(X - 1, FOOT - 3, 13, 2, cl.trim[1]); P.rect(X - 1, FOOT - 3, 13, 1, cl.trim[0]);
    P.rect(X + 1, FOOT - 1, 4, 1, cl.boots[1]); P.rect(X + 7, FOOT - 1, 4, 1, cl.boots[2]);
  }
  // ---- bålen
  P.rect(X + 2, top + 12, 9, 12, B[1]);
  P.rect(X + 2, top + 12, 2, 11, B[0]); P.rect(X + 9, top + 13, 2, 11, B[2]); P.rect(X + 2, top + 23, 9, 1, B[2]);
  if (cls === 'knight') { P.rect(X + 4, top + 14, 4, 10, ROD[1]); P.rect(X + 4, top + 14, 1, 10, ROD[0]); P.rect(X + 7, top + 15, 1, 9, ROD[2]); P.rect(X + 5, top + 17, 2, 2, GUL[1]); P.rect(X + 1, top + 11, 4, 3, B[0]); P.rect(X + 1, top + 13, 4, 1, B[2]); }
  if (cls === 'sunlancer') { P.rect(X + 4, top + 14, 4, 8, VIT[1]); P.rect(X + 5, top + 15, 2, 3, GUL[1]); P.px(X + 5, top + 15, GUL[0]); P.rect(X + 1, top + 11, 4, 3, B[0]); }
  if (cls === 'cleric') { P.rect(X + 5, top + 12, 2, 12, T[1]); P.px(X + 5, top + 12, T[0]); P.rect(X + 4, top + 16, 4, 1, T[1]); P.rect(X + 2, top + 21, 9, 2, T[2]); }
  if (cls === 'mage') { P.rect(X + 2, top + 12, 9, 2, T[1]); P.rect(X + 2, top + 12, 9, 1, T[0]); P.rect(X + 2, top + 21, 9, 2, T[2]); P.px(X + 6, top + 22, GUL[0]); }
  if (cls === 'rogue') { P.linje(X + 2, top + 13, X + 10, top + 22, TRA[3]); P.rect(X + 2, top + 21, 9, 2, TRA[3]); P.rect(X + 5, top + 21, 2, 2, T[1]); P.px(X + 5, top + 21, T[0]); }
  if (cls === 'ranger') { P.rect(X + 2, top + 21, 9, 2, TRA[3]); P.rect(X + 5, top + 21, 2, 2, T[1]); P.linje(X + 9, top + 12, X + 3, top + 20, TRA[4]); P.rect(X + 2, top + 12, 3, 4, TRA[2]); }
  if (cls === 'monk') { P.rect(X + 2, top + 21, 9, 2, T[1]); P.rect(X + 2, top + 21, 9, 1, T[0]); P.rect(X + 2, top + 23, 2, 3, T[2]); P.linje(X + 3, top + 12, X + 8, top + 20, ORANGE[3]); P.rect(X + 2, top + 12, 3, 4, C.hud[h.skin | 0][1]); }
  // rustningens nivå syns också på bältet/axeln
  if (cls !== 'knight' && cls !== 'sunlancer') { P.rect(X + 9, top + 12, 3, 2, T[1]); P.px(X + 9, top + 12, T[0]); }
  // ---- huvudet
  head(P, h, X + (pose === 'hurt' ? 1 : 0), top, { hurt: pose === 'hurt', closed: frame === 9 });
  // ---- främre arm + vapen
  const [hx0, hy0] = pz.hand, hx = X + hx0, hy = hy0 + by + breathe;
  const sx = X + 2, sy = top + 13;                                      // axeln
  // armen som tjock linje från axeln till handen
  const sl = cls === 'knight' || cls === 'sunlancer' ? T : cls === 'monk' ? C.hud[h.skin | 0] : B;
  for (let i = 0; i <= 10; i++) { const ax = Math.round(sx + (hx - sx) * i / 10), ay = Math.round(sy + (hy - sy) * i / 10); P.rect(ax, ay, 3, 3, sl[1]); P.px(ax, ay, sl[0]); }
  if (cls === 'knight' || cls === 'sunlancer') P.rect(sx - 1, sy - 1, 4, 3, T[0]);
  const sk = C.hud[h.skin | 0];
  if (wtype === 'bow') { P.rect(hx, hy, 3, 3, sk[1]); weapon(P, 'bow', wt, hx, hy + 1, -1, 0); }
  else {
    let [dx, dy] = pz.dir;
    if (wtype === 'staff' && pose === 'idle') { dx = -0.1; dy = -1; }          // staven står uppåt
    if (wtype === 'lance' && (pose === 'idle' || pose === 'walk')) { dx = -0.08; dy = -1; }
    if (wtype === 'lance' && pose === 'ready') { dx = -1; dy = -0.35; }
    if (wtype === 'daggers') { weapon(P, 'daggers', wt, X + 10, top + 21, 0.2, 1); }   // andra dolken i bältet
    weapon(P, wtype, wt, hx + 1, hy + 1, dx, dy);
    P.rect(hx, hy, 3, 3, sk[1]); P.px(hx, hy, sk[0]);
  }
}

function ko(P, h) {
  const cl = cloth(h), sk = C.hud[h.skin | 0], hr = HAIR[h.hair | 0], y = FOOT - 7;
  P.rect(8, y + 3, 8, 3, cl.legs[1]); P.rect(5, y + 3, 4, 4, cl.boots[1]);
  P.rect(15, y + 1, 13, 6, cl.body[1]); P.rect(15, y + 1, 13, 2, cl.body[0]); P.rect(15, y + 6, 13, 1, cl.body[2]);
  P.rect(28, y, 8, 7, sk[1]); P.rect(30, y, 7, 3, hr[1]); P.rect(35, y + 2, 2, 5, hr[2]);
  P.rect(30, y + 4, 2, 1, K); P.rect(33, y + 4, 2, 1, K);
  weapon(P, CLASSES[h.cls].wpn === 'bow' ? 'daggers' : CLASSES[h.cls].wpn, tierOf(h, 'w'), 14, FOOT - 1, -1, 0.05);
}

// → canvas HW×HH. pose: se POSES + 'ko'. frame: 0/1 (andetag, steg)
export function heroSprite(h, pose = 'idle', frame = 0) {
  const key = `${h.cls}:${h.skin}:${h.hair}:${h.gear?.w}:${h.gear?.a}:${h.crown ? 1 : 0}:${pose}:${frame}`;
  let c = cache.get(key);
  if (!c) {
    const P = A.Pix(HW, HH);
    if (pose === 'ko') ko(P, h); else body(P, h, pose, frame);
    P.kontur();
    c = P.canvas(); cache.set(key, c);
  }
  return c;
}
// vit siluett (träffblink)
export function heroFlash(h, pose, frame) {
  const key = `F:${h.cls}:${h.gear?.w}:${h.gear?.a}:${pose}:${frame}`;
  let c = cache.get(key);
  if (!c) { const src = heroSprite(h, pose, frame); c = document.createElement('canvas'); c.width = HW; c.height = HH; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff8ec'; g.fillRect(0, 0, HW, HH); cache.set(key, c); }
  return c;
}
// porträtt: huvudet ur idle-figuren (16×16)
export function heroPortrait(c, h, x, y, size = 16) {
  const im = heroSprite(h, 'idle', 0);
  c.drawImage(im, 15, h.cls === 'mage' ? 1 : 0, size, size, Math.round(x), Math.round(y), size, size);
}
// ritar figuren med fötterna i (x, y), spegelvänd om flip (åt höger)
export function drawHero(c, h, x, y, pose = 'idle', frame = 0, o = {}) {
  const im = o.flash ? heroFlash(h, pose, frame) : heroSprite(h, pose, frame);
  const dx = Math.round(x - (o.flip ? HW - CX : CX)), dy = Math.round(y - FOOT);
  if (o.alpha != null) { c.save(); c.globalAlpha = o.alpha; }
  if (o.flip) { c.save(); c.translate(dx + HW, dy); c.scale(-1, 1); c.drawImage(im, 0, 0); c.restore(); }
  else c.drawImage(im, dx, dy);
  if (o.alpha != null) c.restore();
}
