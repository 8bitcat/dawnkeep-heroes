// Titta på uppdraget: gruppen från sidan, i områdets landskap. Hjältarna vandrar ut, får syn på monstren (!),
// slåss i realtid med laddmätare (var och en agerar när mätaren är full), och vandrar hem med bytet. Man styr
// ingenting, men ett tryck på en hjälte hejar på den (mätaren fylls snabbare). Utgången är den som redan är lottad
// vid utskicket (p.res): striden här visar bara vägen dit, så kistan och berättelsen stämmer alltid med det man såg.
// Allt ritas i Drömgårdens kit: 1 bildpunkt = 1 spelpixel, ljus uppifrån vänster, sel-out-kontur, varma skuggor.
import { V, PAL, rect, panel, meter, shadow, blit, text, textW } from './gfx.js';
import { hit, button, iconButton } from './ui.js';
import { G, say1 } from './app.js';
import { L } from './i18n.js';
import * as A from './art.js';
import { REGIONS, CLASSES } from './data.js';
import { S, now, heroById, power, useHorse, bumpDaily } from './state.js';
import { SCR, area, fmtTime, qTitle, regName, fit } from './screens.js';
import { priceText } from './shop.js';
import { play } from './sound.js';

const ARK = window.ARK, C = ARK.PAL, K = C.kontur;
const STEN = C.sten, GUL = C.gul, ROD = C.rod, GRAS = C.gras, VAT = C.vatten, LILA = C.lila, VIT = C.vitt, TRA = C.tra, JORD = C.jord, SAND = C.sand;
const GLOD = [0xffb070, 0xf0843c, 0xd9532b, 0x9a3420], KRI = [0x9ad4cc, 0x6cb8b0, 0x4f9d9a, 0x36706e];
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const SH = 184, LH = 128;               // scenens höjd; landskapslagren är 128 höga och marken fyller resten
const OUT = 0.3, BACK = 0.8;            // resans delar: ut 0–30 %, strid 30–80 %, hem 80–100 %

// ======================================================================= MONSTREN (tittar åt vänster)
// r = färgramp [ljus, mellan, mörk, mörkast]
const MON = {
  wolf: { w: 22, h: 14, hp: 1, spd: 0.3, draw(P, r, f) {
    const b = f ? 1 : 0;
    P.ellips(12, 7, 7, 4, r[1]); P.rect(7, 4, 10, 2, r[0]); P.rect(9, 9, 8, 2, r[2]);
    P.ellips(5, 5, 3, 3, r[1]); P.rect(1, 5, 4, 2, r[1]); P.px(0, 5, K); P.rect(5, 1, 2, 3, r[2]); P.px(5, 1, r[0]); P.px(4, 4, GUL[1]);
    P.linje(19, 6, 21, 2 + b, r[1]); P.px(21, 2 + b, r[0]);
    for (const [x, o] of [[7, 0], [9, 1], [15, 1], [17, 0]]) P.rect(x, 10 + ((o + b) % 2 ? 0 : 1), 2, 3, r[2]);
  } },
  rat: { w: 13, h: 8, hp: 0.6, spd: 0.4, draw(P, r, f) {
    P.ellips(7, 4, 4, 3, r[1]); P.rect(5, 2, 4, 1, r[0]); P.rect(1, 4, 3, 2, r[1]); P.px(0, 4, ROD[1]); P.rect(4, 1, 2, 2, ROD[0]); P.px(3, 3, K);
    P.linje(11, 5, 12, 2 + (f ? 1 : 0), ROD[0]); P.rect(4, 7, 1, 1, r[2]); P.rect(9, 7, 1, 1, r[2]);
  } },
  boar: { w: 21, h: 14, hp: 1.3, spd: 0.25, draw(P, r, f) {
    P.ellips(12, 7, 8, 5, r[1]); P.rect(6, 2, 12, 2, r[2]); for (let x = 7; x < 18; x += 2) P.px(x, 1, r[3]);
    P.ellips(4, 7, 4, 3, r[1]); P.rect(0, 7, 2, 3, r[0]); P.px(0, 8, K); P.rect(2, 9, 1, 2, VIT[0]); P.px(1, 9, VIT[0]); P.px(4, 5, K); P.rect(5, 3, 2, 2, r[2]);
    P.rect(7, 11, 2, 3 - (f ? 1 : 0), r[3]); P.rect(15, 11, 2, 2 + (f ? 1 : 0), r[3]); P.px(20, 5, r[2]);
  } },
  troll: { w: 20, h: 26, hp: 2.2, spd: 0.2, draw(P, r, f) {
    P.ellips(10, 14, 8, 9, r[1]); P.ellips(9, 11, 6, 5, r[0]); P.ellips(7, 6, 5, 4, r[1]);
    for (const [x, y] of [[4, 3], [9, 2], [12, 6], [5, 14], [14, 12], [11, 18]]) P.rect(x, y, 2, 2, GRAS[2 + (x % 2)]);
    P.px(4, 6, GUL[1]); P.px(7, 6, GUL[1]); P.rect(4, 9, 4, 1, r[3]); P.px(5, 10, VIT[0]);
    P.rect(1, 12 - (f ? 1 : 0), 3, 8, r[2]); P.rect(5, 22, 4, 4, r[2]); P.rect(12, 22, 4, 4, r[2]);
  } },
  crab: { w: 18, h: 12, hp: 1.1, spd: 0.28, draw(P, r, f) {
    P.ellips(9, 8, 7, 3, r[1]); P.rect(4, 5, 10, 1, r[0]); P.rect(3, 10, 12, 1, r[2]);
    P.rect(6, 2, 1, 3, r[2]); P.rect(10, 2, 1, 3, r[2]); P.px(6, 1, K); P.px(10, 1, K);
    const u = f ? 1 : 0; P.ellips(2, 3 - u, 2, 2, r[1]); P.px(0, 2 - u, r[0]); P.ellips(16, 3 + u, 2, 2, r[1]);
    for (let i = 0; i < 3; i++) { P.px(4 + i * 2, 11, r[3]); P.px(11 + i * 2, 11, r[3]); }
  } },
  ghost: { w: 14, h: 17, hp: 0.9, spd: 0.33, draw(P, r, f) {
    P.ellips(7, 6, 6, 6, r[0]); P.rect(1, 6, 12, 7, r[0]); P.rect(10, 4, 2, 9, r[1]);
    for (let x = 1; x < 13; x++) { const d = ((x + (f ? 1 : 0)) % 4 < 2) ? 2 : 0; P.rect(x, 13, 1, 1 + d, x > 9 ? r[1] : r[0]); }
    P.rect(3, 5, 2, 3, K); P.rect(7, 5, 2, 3, K); P.px(3, 5, r[2]); P.rect(4, 10, 3, 1, r[2]); P.px(2, 3, VIT[0]);
  } },
  bandit: { w: 14, h: 24, hp: 1.2, spd: 0.32, draw(P, r, f) {
    P.rect(4, 2, 7, 7, r[2]); P.rect(5, 1, 5, 1, r[2]); P.rect(5, 4, 4, 4, C.hud[2][1]); P.rect(5, 4, 4, 1, r[3]); P.px(5, 5, K); P.px(7, 5, K);
    P.rect(4, 7, 6, 2, ROD[1]); P.rect(3, 9, 8, 9, r[1]); P.rect(3, 9, 2, 9, r[0]); P.rect(9, 10, 2, 8, r[2]);
    P.rect(4, 13, 6, 1, TRA[3]); P.px(6, 13, GUL[1]);
    P.rect(1, 11 - (f ? 1 : 0), 2, 4, C.hud[2][1]); P.linje(0, 10 - (f ? 1 : 0), 0, 6 - (f ? 1 : 0), STEN[0]);
    P.rect(4, 18, 2, 5, r[3]); P.rect(8, 18, 2, 5, r[3]); P.rect(3, 23, 3, 1, TRA[4]); P.rect(8, 23, 3, 1, TRA[4]);
  } },
  bird: { w: 16, h: 11, hp: 0.6, spd: 0.42, fly: true, draw(P, r, f) {
    P.ellips(8, 6, 5, 3, r[1]); P.ellips(4, 4, 3, 2, r[1]); P.rect(0, 4, 2, 1, GUL[2]); P.px(3, 3, K); P.rect(12, 5, 3, 2, r[2]);
    if (f) { P.rect(6, 0, 6, 3, r[0]); P.rect(8, 0, 3, 1, r[2]); } else { P.rect(6, 8, 6, 3, r[2]); P.rect(7, 7, 4, 1, r[0]); }
  } },
  serpent: { w: 16, h: 24, hp: 1.6, spd: 0.24, draw(P, r, f) {
    const s = f ? 1 : 0;
    for (let y = 6; y < 22; y++) { const x = 7 + Math.round(Math.sin(y / 3 + s) * 2); P.rect(x, y, 5, 1, y % 3 ? r[1] : r[0]); P.px(x + 4, y, r[2]); }
    P.ellips(6, 5, 5, 3, r[1]); P.rect(1, 5, 4, 2, r[1]); P.px(4, 3, GUL[1]); P.rect(6, 1, 1, 2, r[2]); P.rect(9, 2, 1, 2, r[2]); P.px(1, 7, K);
    P.rect(2, 21, 13, 3, VAT[1]); P.rect(2, 21, 13, 1, VIT[0]); P.px(4, 22, VAT[0]);
  } },
  imp: { w: 13, h: 16, hp: 0.9, spd: 0.36, fly: true, draw(P, r, f) {
    const s = f ? 1 : 0;
    P.ellips(6, 10, 5, 5, r[2]); P.ellips(6, 9, 4, 4, r[1]); P.ellips(6, 8, 2, 3, r[0]);
    P.rect(3 - s, 2, 2, 4, r[1]); P.rect(6, 0 + s, 2, 5, r[1]); P.rect(9 + s, 3, 2, 3, r[1]); P.px(6, 0 + s, GUL[0]);
    P.px(4, 9, K); P.px(7, 9, K); P.rect(5, 12, 2, 1, r[3]);
  } },
  golem: { w: 22, h: 26, hp: 2.6, spd: 0.18, draw(P, r, f) {
    P.rect(4, 6, 14, 12, r[1]); P.rect(6, 1, 10, 6, r[1]); P.rect(4, 6, 14, 2, r[0]); P.rect(6, 1, 10, 1, r[0]);
    P.rect(0, 8 - (f ? 1 : 0), 4, 10, r[2]); P.rect(18, 8, 4, 9, r[2]); P.rect(5, 18, 5, 8, r[2]); P.rect(12, 18, 5, 8, r[2]);
    P.px(8, 3, GLOD[0]); P.px(12, 3, GLOD[0]); P.linje(7, 9, 11, 14, GLOD[1]); P.linje(11, 14, 15, 10, GLOD[2]); P.px(9, 20, GLOD[1]);
  } },
  slime: { w: 14, h: 11, hp: 0.8, spd: 0.3, draw(P, r, f) {
    const s = f ? 1 : 0;
    P.ellips(7, 6 + s, 6, 4 - s, r[1]); P.rect(1, 8, 12, 3, r[1]); P.rect(2, 10, 10, 1, r[2]); P.rect(4, 3 + s, 3, 2, r[0]); P.px(3, 4 + s, VIT[0]);
    P.px(4, 7, K); P.px(8, 7, K); P.rect(5, 9, 3, 1, r[2]);
  } },
  // 1.1 Frostfjällen
  yeti: { w: 20, h: 27, hp: 2.3, spd: 0.21, draw(P, r, f) {
    const s = f ? 1 : 0;
    P.ellips(10, 15, 8, 9, r[1]); P.ellips(9, 12, 6, 6, r[0]); P.ellips(8, 6, 5, 5, r[1]); P.ellips(7, 5, 3, 3, r[0]);
    P.rect(4, 6, 6, 4, 0x8cb0d0); P.px(5, 7, K); P.px(8, 7, K); P.rect(5, 9, 4, 1, 0x4a6e9c); P.px(6, 9, VIT[0]);
    P.rect(1, 12 - s, 3, 10, r[1]); P.rect(0, 20 - s, 4, 3, 0x8cb0d0); P.rect(16, 13, 3, 9, r[2]);
    P.rect(5, 23, 4, 4, r[2]); P.rect(12, 23, 4, 4, r[2]); P.rect(4, 26, 5, 1, 0x8cb0d0); P.rect(12, 26, 5, 1, 0x8cb0d0);
    for (const [x, y] of [[10, 16], [13, 19], [7, 20]]) P.px(x, y, r[2]);
  } },
  snowman: { w: 16, h: 24, hp: 1.1, spd: 0.27, draw(P, r, f) {
    P.ellips(8, 18, 7, 6, r[0]); P.ellips(8, 9, 5, 5, r[0]); P.ellips(10, 19, 4, 4, r[1]); P.ellips(10, 10, 3, 3, r[1]);
    P.rect(4, 1, 8, 4, 0x3c2a3e); P.rect(3, 4, 10, 1, 0x3c2a3e); P.rect(4, 3, 8, 1, ROD[1]);
    P.px(6, 8, K); P.px(9, 8, K); P.rect(2, 10, 4, 1, GLOD[1]); P.px(1, 10, GLOD[2]);
    P.px(8, 16, K); P.px(8, 19, K); P.rect(4, 13, 9, 2, ROD[1]); P.rect(10, 15, 2, 3, ROD[2]);
    P.linje(2, 15, -1, 10 + (f ? 1 : 0), TRA[3]); P.linje(14, 15, 16, 11 - (f ? 1 : 0), TRA[3]);
  } },
  wyrm: { w: 22, h: 18, hp: 1.6, spd: 0.3, fly: true, draw(P, r, f) {
    const s = f ? 1 : 0;
    P.ellips(12, 11, 6, 4, r[1]); P.ellips(11, 10, 4, 2, r[0]); P.ellips(5, 7, 4, 3, r[1]); P.rect(0, 7, 3, 2, r[1]); P.px(0, 8, K); P.px(4, 6, GUL[0]);
    P.rect(5, 3, 1, 2, r[2]); P.rect(7, 3, 1, 2, r[2]);
    if (s) { P.linje(10, 8, 15, 0, r[2]); P.linje(15, 0, 18, 7, r[2]); P.rect(12, 3, 4, 4, r[0]); } else { P.linje(10, 9, 16, 15, r[2]); P.linje(16, 15, 18, 9, r[2]); P.rect(13, 11, 3, 3, r[0]); }
    P.linje(17, 12, 21, 14, r[2]); P.px(21, 13, r[0]); P.rect(9, 14, 2, 2, r[3]); P.rect(14, 14, 2, 2, r[3]);
    P.px(1, 10, VIT[0]); P.px(2, 11, VIT[0]);
  } },
};
// färgramper per område (vale, mist, salt, ash)
const RAMP = {
  wolf: [[0xd8d0c0, 0xb0a898, 0x8a8278, 0x645e58], [0xb0a898, 0x8a8278, 0x645e58, 0x443e3c], [0xd8d0c0, 0xb0a898, 0x8a8278, 0x645e58], [0x8a7c78, 0x645858, 0x463c40, 0x2e2628], [0xfff8ec, 0xdce8f4, 0xa8c0d8, 0x6c88a8]],
  rat: [[0xb0a898, 0x8a8278, 0x645e58, 0x443e3c]],
  boar: [[0xb98450, 0x96643c, 0x74482c, 0x52301e]],
  troll: [[0x8cb87a, 0x6a9a5e, 0x4e7a48, 0x365a34]],
  crab: [[0xff9a84, 0xe8604c, 0xc23e3a, 0x8c2636]],
  ghost: [[0xfff8ec, 0xf0e4cc, 0x9a8ea8, 0x6a5c7c], [0xd8f4ee, 0xa8dcd2, 0x4f9d9a, 0x36706e], [0xd8f0ff, 0xb8d8ff, 0x5a90dc, 0x3d6cb8], [0xffe0b0, 0xffb070, 0xd9532b, 0x9a3420], [0xeef8ff, 0xc8e4f6, 0x6c9cc8, 0x4a6e9c]],
  bandit: [[0x86c04a, 0x67a63e, 0x4c8a36, 0x386c2e], [0x6a8ea4, 0x4e6e86, 0x364e68, 0x283a50], [0x5a90dc, 0x3d6cb8, 0x284a88, 0x1e3666], [0x8c5a3c, 0x6c4028, 0x4c2c1c, 0x341c12], [0xb8a8d8, 0x8a74b0, 0x5e4c88, 0x3e3060]],
  bird: [[0x6a6470, 0x4a4450, 0x2e2a34, 0x1e1a22], [0x6a6470, 0x4a4450, 0x2e2a34, 0x1e1a22], [0xfff8ec, 0xf0e4cc, 0xb0a898, 0x8a8278], [0xffd080, 0xf0843c, 0xd9532b, 0x9a3420], [0xfff8ec, 0xeef0f4, 0xc0c8d4, 0x8a94a8]],
  serpent: [[0x9ad4cc, 0x6cb8b0, 0x4f9d9a, 0x36706e], [0x9ad4cc, 0x6cb8b0, 0x4f9d9a, 0x36706e], [0x9ad4cc, 0x6cb8b0, 0x4f9d9a, 0x36706e], [0x9ad4cc, 0x6cb8b0, 0x4f9d9a, 0x36706e], [0xc8e4f6, 0x9cc8e8, 0x6c9cc8, 0x4a6e9c]],
  imp: [[0xffd080, 0xf0843c, 0xd9532b, 0x9a3420], [0xd8f4ee, 0x9ad4cc, 0x4f9d9a, 0x36706e], [0xb8d8ff, 0x5a90dc, 0x3d6cb8, 0x284a88], [0xfff0a0, 0xf0843c, 0xc23e3a, 0x8c2636]],
  golem: [[0x8a7c78, 0x645858, 0x463c40, 0x2e2628]],
  slime: [[0xc8ec8a, 0x86c04a, 0x4c8a36, 0x386c2e], [0xb8e4dc, 0x6cb8b0, 0x4f9d9a, 0x36706e], [0xb8d8ff, 0x6cc4e4, 0x3e9ad0, 0x2a70b0], [0xffc0a0, 0xe8604c, 0xc23e3a, 0x8c2636], [0xeef8ff, 0xc8e4f6, 0x9cc8e8, 0x6c9cc8]],
  yeti: [[0xfff8ec, 0xe8eef4, 0xc0ccd8, 0x8a9aac]],
  snowman: [[0xfff8ec, 0xdce8f4, 0xa8c0d8, 0x6c88a8]],
  wyrm: [[0xc8f0f4, 0x8ad0e0, 0x4f9db8, 0x36708c]],
};
// vilka monster en uppdragstyp ger i varje område
const FOES0 = {
  beast: ['wolf rat', 'boar troll wolf', 'crab', 'wolf golem', 'yeti wolf snowman wyrm'],
  ghost: ['ghost', 'ghost', 'ghost', 'ghost', 'ghost snowman'],
  sneak: ['bandit rat', 'bandit', 'bandit', 'bandit', 'bandit wolf'],
  hunt: ['bird', 'bird boar', 'bird', 'bird', 'bird wyrm'],
  sea: ['serpent crab', 'serpent crab', 'serpent crab', 'serpent', 'serpent slime'],
  fire: ['imp', 'imp', 'imp crab', 'imp golem', 'wyrm snowman'],
  escort: ['bandit wolf', 'bandit boar', 'bandit crab', 'bandit golem', 'wolf yeti'],
  fetch: ['slime rat', 'slime bird', 'slime crab', 'slime imp', 'yeti snowman'],
};
const FOES = Object.fromEntries(Object.entries(FOES0).map(([k, v]) => [k, v.map((t) => t.split(' '))]));
function monSpr(type, reg, f) {
  const m = MON[type], rr = RAMP[type], ramp = rr[Math.min(reg, rr.length - 1)];
  return A.spr(`mon:${type}:${reg}:${f}`, m.w, m.h, (P) => m.draw(P, ramp, f));
}

// ======================================================================= LANDSKAPEN (parallax i tre lager)
const TILE = 160;
const LAND = [
  { sky: [0xc8ecf8, 0xb0e0f2, 0x98d4ec], far: [GRAS[3], GRAS[2]], mid: 'vale', ground: [GRAS[1], GRAS[2]], path: [JORD[0], JORD[1], JORD[2]] },
  { sky: [0xd0dcd8, 0xbccac6, 0xa6b8b4], far: [0x5c7a74, 0x6e8c86], mid: 'mist', ground: [0x6e9a5a, 0x5a8a4a], path: [0x9a8a68, 0x7a6a50, 0x5c4e3c] },
  { sky: [0xd0f0fa, 0xb4e4f6, 0x98d8f0], far: [VAT[2], VAT[1]], mid: 'salt', ground: [SAND[0], SAND[1]], path: [SAND[1], SAND[2], SAND[3]] },
  { sky: [0x9a6a72, 0x7a5064, 0x5e4058], far: [0x3c2a3e, 0x4c3648], mid: 'ash', ground: [0x7a6c6a, 0x645858], path: [0x5c5050, 0x4a4042, 0x3a3234] },
  { sky: [0x5a6ea8, 0x7a8ec0, 0xa8bcd8], far: [0xc8d8ec, 0xeef4fa], mid: 'frost', ground: [0xeef4fa, 0xd4e2f0], path: [0xdce8f4, 0xb8cce0, 0x94acc8] },
];
function sky(reg) {
  const Ld = LAND[reg];
  return A.spr(`sky:${reg}`, 32, SH, (P) => {
    const bands = [[0, 40, 0], [40, 26, 1], [66, SH - 66, 2]];
    for (const [y, h, i] of bands) P.rect(0, y, 32, h, Ld.sky[i]);
    P.dither(0, 36, 32, 8, Ld.sky[0], Ld.sky[1], 0.5); P.dither(0, 62, 32, 8, Ld.sky[1], Ld.sky[2], 0.5);
    if (reg === 4) for (let x = 0; x < 32; x++) { const y = 14 + Math.round(Math.sin(x / 32 * Math.PI * 2) * 3); P.px(x, y, 0x9ad4cc); P.px(x, y + 1, 0x6cb8b0); if (x % 3) P.px(x, y + 2, 0x6cb8b0); }   // norrsken
  }, false);
}
function farLayer(reg) {
  const Ld = LAND[reg];
  return A.spr(`far:${reg}`, TILE, LH, (P) => {
    const r = ARK.rng(reg * 31 + 7);
    if (reg === 2) {   // havet med skum
      P.rect(0, 58, TILE, 30, Ld.far[0]); P.rect(0, 58, TILE, 2, Ld.far[1]);
      for (let i = 0; i < 18; i++) { const x = Math.floor(r() * TILE), y = 62 + Math.floor(r() * 22); P.rect(x, y, 4 + Math.floor(r() * 6), 1, i % 3 ? VAT[1] : VIT[0]); }
      P.rect(118, 44, 6, 14, VIT[0]); P.rect(118, 44, 6, 2, ROD[1]); P.rect(119, 40, 4, 4, GUL[1]); P.rect(117, 56, 8, 2, STEN[2]);   // fyren
      return;
    }
    // kullar, granar eller toppar som silhuett
    for (let x = 0; x < TILE; x++) {
      const t = x / TILE * Math.PI * 2;
      const h = reg === 3 ? 30 + Math.abs(Math.sin(t * 2.0)) * 26 + Math.sin(t * 5) * 5 : reg === 4 ? 26 + Math.abs(Math.sin(t * 1.5)) * 30 + Math.sin(t * 4) * 4 : 18 + Math.sin(t * 2) * 8 + Math.sin(t * 3 + 1) * 5;
      const top = 88 - Math.round(h);
      P.rect(x, top, 1, 88 - top, Ld.far[0]);
      if (reg === 4) { for (let y = top; y < top + 6 && y < 88; y++) P.px(x, y, Ld.far[1]); if (x % 5 === 0) P.px(x, top + 6, Ld.far[1]); }
      else if (reg !== 3) P.px(x, top, Ld.far[1]);
      if (reg === 3 && x % 37 === 9) for (let y = top + 3; y < 86; y += 2) P.px(x + ((y >> 2) % 2), y, GLOD[2]);   // lavastrimmor
    }
    if (reg === 1) for (let i = 0; i < 14; i++) { const x = Math.floor(i * 11.4 + r() * 6), b = 70 + Math.floor(r() * 8), h = 16 + Math.floor(r() * 10); for (let y = 0; y < h; y++) { const w = Math.max(1, Math.floor(y / 2.4)); P.rect(x - w, b - h + y, w * 2 + 1, 1, y % 4 === 0 ? Ld.far[1] : 0x4a6660); } }
    if (reg === 3) { P.ellips(40, 30, 4, 3, 0x7a6070); P.ellips(46, 24, 5, 4, 0x8a7080); P.ellips(52, 18, 4, 3, 0x9a8090); }   // rök
  }, false);
}
function midLayer(reg) {
  return A.spr(`mid:${reg}`, TILE, LH, (P) => {
    const r = ARK.rng(reg * 17 + 3);
    if (reg === 0) {   // runda träd och staket
      for (const x of [14, 70, 126]) { P.rect(x + 3, 78, 3, 14, TRA[3]); P.ellips(x + 4, 72, 9, 8, GRAS[2]); P.ellips(x + 2, 69, 6, 5, GRAS[1]); P.px(x - 1, 67, GRAS[0]); P.rect(x - 4, 78, 17, 2, GRAS[3]); }
      for (let x = 30; x < 62; x += 6) P.rect(x, 84, 2, 8, TRA[2]); P.rect(30, 86, 32, 1, TRA[1]); P.rect(30, 89, 32, 1, TRA[2]);
      for (let x = 92; x < 118; x += 2) P.rect(x, 82 + (x % 4 ? 1 : 0), 1, 10, GUL[x % 3 ? 1 : 2]);   // vete
    } else if (reg === 1) {   // mörka granar och dimma
      for (const x of [8, 46, 88, 132]) { P.rect(x + 4, 84, 2, 8, TRA[4]); for (let y = 0; y < 30; y++) { const w = Math.max(1, Math.floor(y / 2.2)); P.rect(x + 5 - w, 56 + y, w * 2, 1, y % 5 === 0 ? 0x4e7a5e : 0x36584e); } }
      for (let i = 0; i < 6; i++) { const x = Math.floor(r() * TILE); P.rect(x, 74 + Math.floor(r() * 10), 20 + Math.floor(r() * 16), 2, 0xe0ece8, 0.5); }
      for (const x of [30, 108]) { P.rect(x, 86, 3, 6, VIT[0]); P.rect(x - 1, 84, 5, 2, ROD[1]); P.px(x, 84, ROD[0]); }   // svampar
    } else if (reg === 2) {   // klippor och drivved
      for (const x of [20, 96]) { P.ellips(x, 86, 12, 7, STEN[2]); P.ellips(x - 3, 83, 8, 4, STEN[1]); P.px(x - 6, 81, STEN[0]); }
      P.rect(56, 88, 18, 3, TRA[2]); P.rect(56, 88, 18, 1, TRA[1]); P.rect(140, 84, 2, 8, TRA[3]); P.rect(136, 84, 10, 1, TRA[2]);
      for (let i = 0; i < 4; i++) P.px(40 + i * 31, 90, VIT[0]);
    } else if (reg === 4) {   // snöiga granar, en stuga med ljus och snödrivor
      for (const x of [10, 52, 104, 146]) { P.rect(x + 4, 84, 2, 8, TRA[4]); for (let y = 0; y < 28; y++) { const w = Math.max(1, Math.floor(y / 2.2)); P.rect(x + 5 - w, 58 + y, w * 2, 1, y % 5 === 0 ? 0xfff8ec : y % 5 === 1 ? 0xd4e2f0 : 0x3e6e5c); } }
      P.rect(74, 78, 18, 12, TRA[2]); P.rect(74, 78, 18, 1, TRA[1]); for (let k = 0; k < 5; k++) P.rect(72 + k, 77 - k, 22 - k * 2, 1, 0xfff8ec); P.rect(78, 82, 3, 3, GUL[0]); P.rect(85, 83, 3, 7, TRA[4]);
      for (let i = 0; i < 5; i++) P.ellips(Math.floor(r() * TILE), 90, 8, 2, 0xeef4fa);
    } else {   // svarta stenar och glöd
      for (const x of [16, 78, 134]) { P.rect(x, 76, 10, 16, 0x4a3a40); P.rect(x + 2, 72, 6, 4, 0x4a3a40); P.rect(x, 76, 2, 16, 0x5e4a52); P.px(x + 5, 82, GLOD[1]); }
      for (let i = 0; i < 8; i++) P.px(Math.floor(r() * TILE), 70 + Math.floor(r() * 20), GLOD[i % 2]);
    }
  }, false);
}
function groundLayer(reg) {
  const Ld = LAND[reg], GH = SH - 92;
  return A.spr(`gnd:${reg}`, 64, GH, (P) => {
    const r = ARK.rng(reg * 13 + 1);
    P.rect(0, 0, 64, GH, Ld.ground[0]); P.rect(0, 0, 64, 2, Ld.ground[1]);
    // slagfältet: en bred väg/äng med små stenar och tuvor, mörkare längst fram
    P.rect(0, 14, 64, 56, Ld.path[0]); P.rect(0, 14, 64, 1, Ld.path[1]); P.rect(0, 69, 64, 1, Ld.path[1]);
    P.dither(0, 70, 64, 4, Ld.path[0], Ld.ground[1], 0.5); P.rect(0, 74, 64, GH - 74, Ld.ground[1]);
    for (let i = 0; i < 28; i++) P.px(Math.floor(r() * 64), 16 + Math.floor(r() * 52), Ld.path[1 + (i % 2)]);
    for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 60), y = 20 + Math.floor(r() * 44); P.rect(x, y, 3, 2, Ld.path[2]); P.px(x, y, Ld.path[1]); }
    for (let i = 0; i < 10; i++) P.rect(Math.floor(r() * 62), 3 + Math.floor(r() * 8), 2, 1, Ld.ground[1]);
    for (let i = 0; i < 8; i++) P.rect(Math.floor(r() * 62), 76 + Math.floor(r() * (GH - 78)), 2, 1, Ld.ground[0]);
  }, false);
}
// moln högt upp (långsammast)
function clouds(reg) {
  return A.spr(`moln:${reg}`, 200, 50, (P) => {
    const col = reg === 3 ? [0x8a6a7a, 0x7a5a6c] : reg === 1 ? [0xe4ece8, 0xcad8d4] : reg === 4 ? [0x9ad4cc, 0x6cb8b0] : [0xfff8ec, 0xe4eef2];
    for (const [x, y, w] of [[14, 14, 26], [92, 26, 34], [160, 10, 20]]) { P.ellips(x + w / 2, y, w / 2, 5, col[1]); P.ellips(x + w / 2 - 3, y - 2, w / 3, 4, col[0]); P.rect(x, y + 3, w, 2, col[1]); }
  }, false);
}
function drawLand(c, x0, y0, w, reg, scroll) {
  const sk = sky(reg);
  c.drawImage(sk, 0, 0, 32, SH, x0, y0, w, SH);
  const lay = (im, spd, y, drift = 0) => { const off = ((Math.floor(scroll * spd + drift) % im.width) + im.width) % im.width; for (let x = -off; x < w; x += im.width) c.drawImage(im, Math.round(x0 + x), y0 + y); };
  lay(clouds(reg), 0.08, 2, G.t * 2); lay(farLayer(reg), 0.2, 0); lay(midLayer(reg), 0.5, 0); lay(groundLayer(reg), 1, 92);
}

// ======================================================================= STRIDEN (en simulering för ögat)
let B = null;                     // { id, phase, wave, heroes[], foes[], fx[], nums[], banner, t }
const CLS_SPD = { knight: 0.33, witch: 0.3, thief: 0.46, archer: 0.4, priest: 0.32, smith: 0.28, skald: 0.36 };
const H_POS = [[42, 122], [18, 138], [46, 156], [20, 172]];
function partyOf(p) {
  const hs = p.heroes.map(heroById).filter(Boolean).map((h) => ({ h, cls: h.cls, name: h.name, pow: power(h), lvl: h.lvl }));
  if (p.guest) hs.push({ h: { cls: p.guest.klass, skin: 3, hair: 2, id: 'g' }, cls: p.guest.klass, name: p.guest.namn, pow: 6 + (p.guest.niva - 1) * 2, lvl: p.guest.niva, guest: true });
  return hs;
}
function newBattle(p) {
  const hs = partyOf(p).map((x, i) => ({ ...x, i, hp: 60 + x.lvl * 8, max: 60 + x.lvl * 8, atb: 0.2 + i * 0.25, act: null, hurt: 0, cheer: 0, x: 0 }));
  B = { id: p.id, p, phase: '', wave: 0, heroes: hs, foes: [], fx: [], nums: [], banner: null, t: 0, clear: 0, retreat: false, seed: p.seed | 0 };
}
const waves = (p) => Math.min(4, 1 + p.q.d);
function spawnWave(p, k, last) {
  const reg = p.q.r, list = FOES[p.q.kind] ? FOES[p.q.kind][reg] : ['slime'];
  const rr = ARK.rng(B.seed + k * 977), n = Math.min(3, 1 + Math.floor(p.q.d / 2) + (k % 2));
  const avg = B.heroes.reduce((a, h) => a + 8 + h.pow * 0.8, 0) / Math.max(1, B.heroes.length);
  const tough = last && p.res === 'fail' ? 7 : p.res === 'great' ? 0.75 : 1;
  B.foes = [];
  for (let i = 0; i < n; i++) {
    const type = list[Math.floor(rr() * list.length)], m = MON[type];
    const hp = Math.round(avg * (2.6 + rr() * 1.4) * m.hp * tough);
    B.foes.push({ type, i, hp, max: hp, atb: rr() * 0.5, spd: m.spd * (0.9 + rr() * 0.2), act: null, hurt: 0, dead: 0, x: 0, dmg: Math.round((5 + p.q.d * 2) * (last && p.res === 'fail' ? 2.6 : 1)) });
  }
}
const F_FEET = [126, 146, 166];
function foePos(f, w) { const m = MON[f.type], fx = w - 40 - [0, 26, 6][f.i] - m.w / 2, fy = F_FEET[f.i]; return [Math.round(fx), Math.round(fy - m.h - (m.fly ? 10 : 0))]; }
function heroPos(h) { return [H_POS[h.i][0], H_POS[h.i][1] - 29]; }
function num(x, y, s, col) { B.nums.push({ x, y, s: String(s), col, t: 0 }); }
function hitHero(h, d) {
  if (B.retreat) return;
  h.hp = Math.max(B.p.res === 'fail' && B.wave >= waves(B.p) ? 0 : Math.ceil(h.max * 0.2), h.hp - d); h.hurt = 0.35;
  const [x, y] = heroPos(h); num(x + 9, y - 2, d, PAL.rod1); play('hit', 0.35, 0.8);
  if (B.p.res === 'fail' && B.wave >= waves(B.p) && B.heroes.some((x2) => x2.hp <= x2.max * 0.25)) { B.retreat = true; B.banner = { s: L(['Too strong! Retreat!', 'För starka! Reträtt!']), t: 0, col: PAL.rod1 }; play('fail', 0.6); }
}
function hitFoe(f, d, w) {
  if (f.dead) return;
  f.hp = Math.max(0, f.hp - d); f.hurt = 0.3;
  const [x, y] = foePos(f, w); num(x + MON[f.type].w / 2, y - 2, d, PAL.gul0); play('hit', 0.4, 1.2);
  if (f.hp <= 0) f.dead = 0.01;
}
function act(a, isHero, w) {
  if (isHero) {
    const live = B.foes.filter((f) => !f.dead);
    if (!live.length) return;
    // prästen helar den som är mest skadad
    const weak = B.heroes.slice().sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
    if (a.cls === 'priest' && weak.hp < weak.max * 0.6) { const v = Math.round(10 + a.pow * 0.6); weak.hp = Math.min(weak.max, weak.hp + v); const [x, y] = heroPos(weak); num(x + 9, y - 2, '+' + v, PAL.gras0); B.fx.push({ k: 'heal', x: x + 9, y: y + 12, t: 0 }); play('heal', 0.4); return; }
    const tgt = live[Math.floor(Math.random() * live.length)], [tx, ty] = foePos(tgt, w), m = MON[tgt.type];
    const d = Math.round((8 + a.pow * 0.8) * (0.85 + Math.random() * 0.3) * (B.p.res === 'great' ? 1.15 : 1));
    const [hx, hy] = heroPos(a), cx = tx + m.w / 2, cy = ty + m.h / 2;
    if (a.cls === 'witch' || a.cls === 'archer' || (a.cls === 'priest')) { B.fx.push({ k: a.cls === 'archer' ? 'arrow' : a.cls === 'priest' ? 'water' : 'orb', x0: hx + 14, y0: hy + 14, x1: cx, y1: cy, t: 0, dur: 0.3, on: () => hitFoe(tgt, d, w) }); play(a.cls === 'archer' ? 'arrow' : 'zap', 0.35); }
    else { B.fx.push({ k: a.cls === 'smith' ? 'slam' : a.cls === 'thief' ? 'stab' : 'slash', x: cx, y: cy, t: 0 }); hitFoe(tgt, d, w); if (a.cls === 'thief') setTimeout(() => B && hitFoe(tgt, Math.round(d * 0.4), w), 140); if (a.cls === 'smith') B.shake = 0.25; }
  } else {
    const live = B.heroes.filter((h) => h.hp > 0);
    if (!live.length) return;
    const tgt = live[Math.floor(Math.random() * live.length)], [x, y] = heroPos(tgt);
    B.fx.push({ k: 'claw', x: x + 9, y: y + 14, t: 0 }); hitHero(tgt, Math.round(a.dmg * (0.8 + Math.random() * 0.4)));
  }
}
function stepBattle(dt, w) {
  B.t += dt; B.shake = Math.max(0, (B.shake || 0) - dt);
  for (const n of B.nums) n.t += dt; B.nums = B.nums.filter((n) => n.t < 1.1);
  for (const f of B.fx) { f.t += dt; if (f.on && f.t >= f.dur) { f.on(); f.on = null; } } B.fx = B.fx.filter((f) => f.t < (f.dur || 0.35) + 0.15);
  if (B.banner) B.banner.t += dt;
  if (B.phase !== 'fight' || B.retreat) return;
  if (B.clear > 0) { B.clear -= dt; if (B.clear <= 0) { B.wave++; spawnWave(B.p, B.wave, B.wave >= waves(B.p)); B.banner = { s: L(['Fight {0}/{1}', 'Strid {0}/{1}'], Math.min(B.wave, waves(B.p)), waves(B.p)), t: 0, col: PAL.gul0 }; } return; }
  const all = [...B.heroes.map((a) => [a, true]), ...B.foes.filter((f) => !f.dead).map((a) => [a, false])];
  for (const [a, isH] of all) {
    a.hurt = Math.max(0, a.hurt - dt); a.cheer = Math.max(0, (a.cheer || 0) - dt);
    if (isH && a.hp <= 0) continue;
    if (a.act) { a.act.t += dt; if (!a.act.done && a.act.t >= 0.16) { a.act.done = true; act(a, isH, w); } if (a.act.t >= 0.42) a.act = null; continue; }
    a.atb += dt * (isH ? CLS_SPD[a.cls] || 0.3 : a.spd) * (a.cheer > 0 ? 1.8 : 1);
    if (a.atb >= 1) { a.atb = 0; a.act = { t: 0 }; }
  }
  for (const f of B.foes) if (f.dead) f.dead += dt;
  if (B.foes.length && B.foes.every((f) => f.dead)) {
    B.clear = 2; B.banner = { s: L(['Victory!', 'Seger!']), t: 0, col: PAL.gul0 }; play('success', 0.5);
    for (const h of B.heroes) h.hp = Math.min(h.max, h.hp + Math.round(h.max * 0.25));
  }
}

// ======================================================================= SKÄRMEN
SCR.watch = (c, dt) => {
  const a = area(), p = S.parties.find((x) => x.id === G.data?.id);
  rect(c, 0, a.y, V.W, a.h, PAL.tra4);
  if (!p) { G.go('guild'); return; }
  if (!B || B.id !== p.id) newBattle(p);
  const x = a.x, w = a.w, total = p.t1 - p.t0, left = p.t1 - now(), f = Math.max(0, Math.min(1, 1 - left / total)), home = left <= 0;
  const reg = p.q.r;
  // rubrik
  iconButton(c, x + 4, a.y + 3, 'back', () => G.go(G.data?.from || 'guild'), { size: 20 });
  text(c, fit(qTitle(p.q), w - 34), x + 30, a.y + 4, { color: PAL.pap0 });
  text(c, regName(reg), x + 30, a.y + 14, { color: PAL.kri1 });
  // fas
  const phase = home ? 'home' : f < OUT ? 'out' : f < BACK ? 'fight' : 'back';
  if (phase !== B.phase) {
    if (phase === 'fight') { B.wave = 1 + Math.min(waves(p) - 1, Math.floor((f - OUT) / (BACK - OUT) * waves(p))); spawnWave(p, B.wave, B.wave >= waves(p)); B.banner = { s: L(['Monsters ahead!', 'Monster framför!']), t: 0, col: PAL.gul0 }; play('board_new', 0.5); B.alarm = 1.2; }
    B.phase = phase;
  }
  stepBattle(dt, w);
  if (B.alarm) B.alarm = Math.max(0, B.alarm - dt);
  // scenen
  const sy = a.y + 26, shake = B.shake ? Math.round(Math.sin(G.t * 60) * 2) : 0;
  c.save(); c.beginPath(); c.rect(x, sy, w, SH); c.clip();
  const walking = phase === 'out' || phase === 'back';
  B.scroll = (B.scroll || 0) + (walking ? dt * 16 * (phase === 'back' ? -1 : 1) : 0);
  drawLand(c, x + shake, sy, w, reg, B.scroll);
  // monstren som skymtar i slutet av vägen ut
  if (phase === 'out' && f > OUT - 0.04) { const pk = monSpr((FOES[p.q.kind] || FOES.fetch)[reg][0], reg, Math.floor(G.t * 3) % 2), m0 = MON[(FOES[p.q.kind] || FOES.fetch)[reg][0]]; blit(c, pk, x + w - 12 - m0.w / 2, sy + 130 - m0.h); }
  // hjältarna
  const ordered = B.heroes.slice().sort((h1, h2) => H_POS[h1.i][1] - H_POS[h2.i][1]);
  for (const h of ordered) {
    let [hx, hy] = heroPos(h);
    const down = h.hp <= 0 || (B.retreat && h.hp <= h.max * 0.25);
    let step = walking ? 1 + (Math.floor(G.t * 6 + h.i) % 2) : 0;
    if (h.act) { const t = h.act.t; hx += t < 0.16 ? t / 0.16 * 10 : Math.max(0, 10 - (t - 0.16) / 0.26 * 10); step = 1; }
    if (h.hurt > 0) hx -= 2;
    if (B.clear > 0 || phase === 'home') hy -= Math.abs(Math.sin(G.t * 8 + h.i)) * 3 | 0;
    shadow(c, x + hx + 9 + shake, sy + H_POS[h.i][1], 6, 1);
    if (h.hurt > 0 && Math.floor(G.t * 20) % 2) { c.save(); c.globalAlpha = 0.5; blit(c, A.hero(h.h, step, true), x + hx + shake, sy + hy); c.restore(); }
    else blit(c, A.hero(h.h, step, down || Math.floor(G.t * 0.7 + h.i) % 7 === 0), x + hx + shake, sy + hy + (down ? 2 : 0));
    if (down) for (let k = 0; k < 3; k++) { const an = G.t * 4 + k * 2.1; rect(c, x + hx + 9 + Math.cos(an) * 6, sy + hy - 2 + Math.sin(an) * 2, 2, 2, PAL.gul0); }
    // utropstecken när monstren dyker upp
    if (B.alarm > 0 || (phase === 'out' && f > OUT - 0.04)) { rect(c, x + hx + 8, sy + hy - 10, 3, 6, PAL.kontur); rect(c, x + hx + 8, sy + hy - 3, 3, 2, PAL.kontur); rect(c, x + hx + 9, sy + hy - 9, 1, 4, PAL.rod1); rect(c, x + hx + 9, sy + hy - 2, 1, 1, PAL.rod1); }
    if (h.cheer > 0) A.icon(c, 'heart', x + hx + 1, sy + hy - 14 - (1 - h.cheer / 1.2) * 8, { alpha: Math.min(1, h.cheer * 2) });
    if (phase === 'back' && p.res !== 'fail' && h.i === 0) A.icon(c, 'bag', x + hx + 1, sy + hy - 16);
    if (phase === 'fight' || phase === 'home') hit(x + hx - 2, sy + hy - 2, 22, 33, () => { if (h.hp > 0 && phase === 'fight') { h.cheer = 1.2; h.atb = Math.min(0.99, h.atb + 0.3); play('tap', 0.5, 1.4); bumpDaily('cheer5'); if (!S.seen.cheer) { S.seen.cheer = 1; G.st8('heja'); } } }, { quiet: true });
  }
  // monstren
  if (phase === 'fight') for (const fo of B.foes) {
    const m = MON[fo.type], [fx, fy0] = foePos(fo, w); let fx2 = fx, fy = fy0;
    if (fo.dead && fo.dead > 0.6) continue;
    if (fo.act) { const t = fo.act.t; fx2 -= t < 0.16 ? t / 0.16 * 10 : Math.max(0, 10 - (t - 0.16) / 0.26 * 10); }
    if (fo.hurt > 0) fx2 += 2;
    if (m.fly) fy += Math.round(Math.sin(G.t * 4 + fo.i) * 2);
    const im = monSpr(fo.type, reg, Math.floor(G.t * 3 + fo.i) % 2);
    shadow(c, x + fx + m.w / 2 + shake, sy + F_FEET[fo.i], Math.max(4, m.w / 3), 1);
    c.save();
    if (fo.dead) { c.globalAlpha = Math.max(0, 1 - fo.dead / 0.6); fy += fo.dead * 10; }
    else if (fo.hurt > 0 && Math.floor(G.t * 20) % 2) c.globalAlpha = 0.45;
    if (fo.type === 'ghost' && !fo.dead) c.globalAlpha *= 0.85;
    blit(c, im, x + fx2 + shake, sy + fy); c.restore();
    if (!fo.dead) { const bw = Math.max(12, m.w - 2); rect(c, x + fx + (m.w - bw) / 2 - 1, sy + fy0 - 5, bw + 2, 4, PAL.kontur); rect(c, x + fx + (m.w - bw) / 2, sy + fy0 - 4, Math.round(bw * fo.hp / fo.max), 2, fo.hp / fo.max > 0.35 ? PAL.rod1 : PAL.glod1); }
  }
  // effekter
  for (const e of B.fx) {
    const ex = (v) => x + v + shake;
    if (e.k === 'slash') { const n = Math.min(5, Math.floor(e.t / 0.05)); for (let i = 0; i < n; i++) { rect(c, ex(e.x - 6 + i * 3), sy + e.y - 6 + i * 3, 3, 2, i % 2 ? PAL.vit : PAL.sten0); } }
    else if (e.k === 'stab') { if (e.t < 0.25) { rect(c, ex(e.x - 7), sy + e.y - 1, 12, 1, PAL.gul0); rect(c, ex(e.x - 4), sy + e.y + 3, 9, 1, PAL.vit); } }
    else if (e.k === 'slam') { const r = 4 + e.t * 40; for (let k = 0; k < 10; k++) { const an = k / 10 * Math.PI * 2; rect(c, ex(e.x + Math.cos(an) * r), sy + e.y + Math.sin(an) * r * 0.5, 2, 2, k % 2 ? PAL.glod1 : PAL.gul0); } }
    else if (e.k === 'claw') { if (e.t < 0.25) for (let i = 0; i < 3; i++) rect(c, ex(e.x - 4 + i * 3), sy + e.y - 5, 1, 9, PAL.rod1); }
    else if (e.k === 'heal') { for (let k = 0; k < 4; k++) { const yy = sy + e.y - e.t * 30 - k * 5; rect(c, ex(e.x - 5 + k * 3), yy, 3, 1, PAL.gras0); rect(c, ex(e.x - 4 + k * 3), yy - 1, 1, 3, PAL.gras0); } }
    else if (e.dur) {
      const t = Math.min(1, e.t / e.dur), px0 = e.x0 + (e.x1 - e.x0) * t, py0 = e.y0 + (e.y1 - e.y0) * t - Math.sin(t * Math.PI) * (e.k === 'arrow' ? 6 : 10);
      if (t < 1) {
        if (e.k === 'arrow') { rect(c, ex(px0 - 6), sy + py0, 7, 1, PAL.tra2); rect(c, ex(px0), sy + py0 - 1, 2, 3, PAL.sten0); rect(c, ex(px0 - 7), sy + py0 - 1, 2, 3, PAL.rod1); }
        else { const col = e.k === 'water' ? PAL.vat1 : PAL.lila1; rect(c, ex(px0 - 2), sy + py0 - 2, 5, 5, PAL.kontur); rect(c, ex(px0 - 1), sy + py0 - 1, 3, 3, col); rect(c, ex(px0 - 1), sy + py0 - 1, 1, 1, PAL.vit); for (let k = 1; k < 4; k++) rect(c, ex(px0 - k * 4), sy + py0 + Math.sin(G.t * 20 + k) * 2, 1, 1, col); }
      } else { for (let k = 0; k < 6; k++) { const an = k + e.t * 9, r2 = (e.t - e.dur) * 60; rect(c, ex(e.x1 + Math.cos(an) * r2), sy + e.y1 + Math.sin(an) * r2, 2, 2, e.k === 'water' ? PAL.vat0 : PAL.lila0); } }
    }
  }
  for (const n of B.nums) text(c, n.s, x + n.x + shake, sy + n.y - n.t * 14, { align: 'c', color: n.col, outline: PAL.kontur });
  // banderoll
  if (B.banner && B.banner.t < 1.8) { const bw = textW(B.banner.s) + 16; panel(c, x + w / 2 - bw / 2, sy + 8, bw, 15, 'dark'); text(c, B.banner.s, x + w / 2, sy + 11, { align: 'c', color: B.banner.col }); }
  if (phase === 'home') { shadow(c, x + w - 49, sy + 152, 10, 1); blit(c, A.chestSpr(Math.floor(G.t * 2) % 2 === 0), x + w - 60, sy + 136); }
  c.restore();
  rect(c, x, sy + SH, w, 1, PAL.kontur);
  // resan som en linje: gillet → striden → hem
  let y = sy + SH + 6;
  const lx = x + 22, lw = w - 44;
  A.icon(c, 'guild', x + 3, y - 2); A.icon(c, 'risk', lx + lw * (OUT + BACK) / 2 - 8, y - 2); A.icon(c, 'chest', x + w - 19, y - 2);
  rect(c, lx, y + 6, lw, 2, PAL.tra3); rect(c, lx + lw * OUT, y + 6, lw * (BACK - OUT), 2, PAL.rod2);
  rect(c, lx, y + 6, Math.round(lw * f), 2, PAL.gul1);
  blit(c, A.mini(B.heroes[0]?.cls || 'knight', walking ? Math.floor(G.t * 5) % 2 : 0), lx + lw * f - 4, y);
  y += 20;
  const status = phase === 'home' ? L(['Home! Open the chest', 'Hemma! Öppna kistan']) : phase === 'out' ? L(['On the road to {0}', 'På väg till {0}'], regName(reg)) : phase === 'back' ? (p.res === 'fail' ? L(['Heading home', 'På väg hem']) : L(['Heading home with the loot', 'På väg hem med bytet'])) : B.retreat ? L(['Too strong! Retreat!', 'För starka! Reträtt!']) : L(['Fight {0}/{1}', 'Strid {0}/{1}'], Math.min(B.wave, waves(p)), waves(p));
  text(c, fit(status, w - 70), x + 4, y, { color: PAL.pap0 });
  if (!home) text(c, fmtTime(left), x + w - 4, y, { align: 'r', color: PAL.gul1 });
  y += 14;
  // hjältarna: liv och laddning
  for (const h of B.heroes) {
    panel(c, x + 4, y, w - 8, 22, 'pap');
    A.portrait(c, h.h, x + 6, y + 2);
    text(c, fit(h.name, 70), x + 27, y + 2, { color: PAL.ink });
    text(c, L(['Lv {0}', 'Nv {0}'], h.lvl), x + 27, y + 11, { color: PAL.tra3 });
    const mx = x + 104, mw = w - 116;
    meter(c, mx, y + 4, mw, 5, h.hp / h.max, h.hp / h.max > 0.35 ? 'gras' : 'rod');
    meter(c, mx, y + 13, mw, 4, phase === 'fight' ? h.atb : 1, h.cheer > 0 ? 'gul' : 'kri');
    y += 24;
  }
  if (phase === 'fight' && !B.retreat) { text(c, L(['Tap a hero to cheer them on!', 'Tryck på en hjälte för att heja på!']), x + w / 2, y + 2, { align: 'c', color: PAL.gul1 }); }
  // knapp längst ner
  const by = a.y + a.h - 28;
  if (home) button(c, x + 20, by, w - 40, 22, L(['Open the chest', 'Öppna kistan']), () => { const pp = p; G.go('guild'); G.openHome(pp); }, { kind: 'go', icon: 'chest' });
  else if (left > 60e3) button(c, x + 20, by, w - 40, 22, S.horses > 0 ? L(['Swift Horses ({0})', 'Snabba hästar ({0})'], S.horses) : L(['Swift Horses {0}', 'Snabba hästar {0}'], priceText('hastar')), () => G.hurry(), { kind: 'gold', icon: 'horse' });
  void CLASSES; void REGIONS; void useHorse; void say1;
};
// öppnar vyn för en grupp (från raden i gillet, kartan eller gruppens ruta)
export function watch(p, from = G.screen) { if (!p) return; if (G.modal) G.close(); G.go('watch', { id: p.id, from: from === 'watch' ? 'guild' : from }); bumpDaily('watch1'); G.onWatch?.(); G.st8(S.seen.watched ? 'titta' : 'forsta_titta'); if (!S.seen.watched) S.seen.watched = 1; }
G.watch = watch;
export const _strid = { MON, FOES, get B() { return B; } };
