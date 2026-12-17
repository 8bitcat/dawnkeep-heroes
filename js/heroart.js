// Hjältarna i Dawnkeep Heroes, ritade i vektor med cel-shading (vec.js) – högupplösta, inte pixel.
// Varje hjälte byggs i lager: bakre arm (sköld/koger/mantel), ben, kropp och kläder i rustningens nivåfärg, huvud
// med ansikte, hår och huvudbonad, och främre arm med vapnet. Utrustningen syns: vapen och rustning byter färg
// (brons → järn → stål → solstål → månsilver → gryning) och riddarens hjälm byter form med nivån.
// Hjältarna tittar åt vänster (monstren står till vänster). Origo = mitt mellan fötterna, figuren är ~52 hög.
// Poser: idle (andas), walk, ready, wind, strike, cast, guard, hurt, victory, ko.
import { CLASSES, TIER_COL, itemInfo } from './data.js';
import { shape, flat, stick, line, glint, sparkle, poly, oval, box, tone, sprite, drawSprite } from './vec.js';

export const HW = 72, HH = 70, OX = 38, OY = 62;
const SKIN = [['#ffe6cc', '#f8c8a0', '#dc9c78'], ['#fff0e4', '#f8d8c4', '#e0aa98'], ['#f6c48c', '#dca064', '#b4783e'], ['#d49a6a', '#b07448', '#86522e'], ['#9c6a48', '#7a4c30', '#56321e']];
const HAIR = [['#b07a4c', '#7c5030', '#56321e'], ['#fff0a8', '#e8c060', '#b88a30'], ['#f08a5a', '#c8583a', '#8c3424'], ['#6a5a62', '#3e3240', '#261c28'], ['#fffaf0', '#dcd4c8', '#a89e92'], ['#c898e0', '#9466b8', '#644088']];
const EYE = ['#4a7ac8', '#3a8a5a', '#8a5a3a', '#7a4ab0', '#3a6a8a', '#a0603a'];
const RED = ['#ff9a8a', '#d84a4a', '#9a2a3a'], GOLD = ['#fff2b0', '#f8d25a', '#c88a20'], WING = ['#ffffff', '#f2eadc', '#c8bca8'];
const tierOf = (h, s) => itemInfo(h.gear?.[s])?.t || 1;
const T = (t) => TIER_COL[Math.max(0, Math.min(5, t - 1))];

// ---------------------------------------------------------------- klädfärger per klass
function outfit(h) {
  const A = T(tierOf(h, 'a'));
  switch (h.cls) {
    case 'knight': return { body: A, trim: RED, legs: ['#9a94a0', '#6c6672', '#4a4450'], boots: A, cape: ['#e05a5a', '#b03440', '#7a2030'], metal: true };
    case 'sunlancer': return { body: A, trim: WING, legs: ['#7aa8e8', '#4a78c8', '#2e5296'], boots: A, cape: ['#6aa0f0', '#3e70c8', '#28488c'], metal: true };
    case 'cleric': return { body: ['#fffaf0', '#f4ead8', '#d4c4a8'], trim: A, legs: ['#fffaf0', '#f4ead8', '#d4c4a8'], boots: ['#d8a46a', '#a87442', '#7a4e2a'], robe: true };
    case 'mage': return { body: ['#c8a0f0', '#8a5cc8', '#5c3896'], trim: A, legs: ['#8a5cc8', '#5c3896', '#3e2468'], boots: ['#b88a5a', '#865c34', '#5c3a20'], robe: true };
    case 'rogue': return { body: ['#7a9a7a', '#4e6e52', '#344c3a'], trim: A, legs: ['#6a5c68', '#463a46', '#2e2630'], boots: ['#a87a52', '#7a5232', '#52341e'] };
    case 'ranger': return { body: ['#b4e070', '#78b448', '#4e8434'], trim: A, legs: ['#c8986a', '#986a44', '#6a4428'], boots: ['#b07a4a', '#7c5030', '#56321e'] };
    case 'monk': return { body: ['#ffc880', '#f0943e', '#c46424'], trim: A, legs: ['#7a6a60', '#54463e', '#382e28'], boots: ['#f0e0c0', '#cdb894', '#a08a68'] };
    default: return { body: A, trim: A, legs: A, boots: A };
  }
}

// ---------------------------------------------------------------- poser
// lean = överkroppens lutning (negativ = framåt mot vänster), dy = huka, fa/ba = främre/bakre hand relativt axeln,
// wa = vapnets vinkel (0 = åt vänster… nej: 0 = åt höger i canvas, π = vänster), step = benens isär
const POSE = {
  idle: { lean: 0, dy: 0, fa: [-3, 10], ba: [3, 10], wa: 1.95, step: 0 },
  walk: { lean: -0.05, dy: 0, fa: [-3, 10], ba: [4, 9], wa: 1.9, step: 3 },
  ready: { lean: -0.08, dy: 1, fa: [-7, 6], ba: [3, 9], wa: -2.6, step: 2.5 },
  wind: { lean: 0.12, dy: 0.5, fa: [3, -7], ba: [4, 8], wa: -1.2, step: 3 },
  strike: { lean: -0.25, dy: 2, fa: [-11, 4], ba: [5, 6], wa: 3.0, step: 5 },
  cast: { lean: -0.04, dy: 0, fa: [-6, -6], ba: [-3, 4], wa: -1.75, step: 1.5 },
  guard: { lean: 0.05, dy: 2.5, fa: [-6, 3], ba: [-4, 4], wa: -1.75, step: 3 },
  hurt: { lean: 0.28, dy: 1, fa: [2, 8], ba: [5, 7], wa: 1.2, step: 2 },
  victory: { lean: 0.04, dy: -0.5, fa: [-2, -11], ba: [4, 8], wa: -1.6, step: 1.5 },
};

// ---------------------------------------------------------------- vapen (från handen hx,hy i vinkel a)
function weapon(c, type, t, hx, hy, a) {
  const M = T(t), dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx;
  const P = (along, side) => [hx + dx * along + px * side, hy + dy * along + py * side];
  const M3 = [M[0], M[1], M[2]];
  if (type === 'sword') {
    stick(c, [P(-3, 0), P(1.5, 0)], ['#c89a6a', '#7c5030'], 1.6);
    shape(c, poly([P(2, -1.6), P(16, -1.4), P(19.5, 0), P(16, 1.4), P(2, 1.6)], true), M3, { line: 0.8, sd: 0.8, hl: 0.6 });
    line(c, [P(3, 0), P(16, 0)], M[0], 0.5);
    shape(c, poly([P(1.2, -4), P(2.4, -4), P(2.4, 4), P(1.2, 4)], true), GOLD, { line: 0.7, sd: 0.5, hl: 0.4 });
    flat(c, oval(...P(-3.6, 0), 1.3, 1.3), '#f8d25a');
  } else if (type === 'mace') {
    stick(c, [P(-2, 0), P(11, 0)], ['#c89a6a', '#86542e'], 1.6);
    const cx = P(13.5, 0);
    for (let k = 0; k < 4; k++) { const q = a + k * Math.PI / 2 + 0.4; shape(c, poly([[cx[0] + Math.cos(q) * 3, cx[1] + Math.sin(q) * 3], [cx[0] + Math.cos(q + 0.25) * 5.8, cx[1] + Math.sin(q + 0.25) * 5.8], [cx[0] + Math.cos(q + 0.55) * 3, cx[1] + Math.sin(q + 0.55) * 3]], true), M[2], { line: 0.6 }); }
    shape(c, oval(cx[0], cx[1], 3.6, 3.6), M3, { line: 0.8 });
    glint(c, cx[0] - 1, cx[1] - 1.2, 0.8);
  } else if (type === 'staff') {
    stick(c, [P(-6, 0), P(19, 0)], ['#d8a46a', '#8c5a32'], 1.8);
    const g = ['#9ad4ff', '#ff9a84', '#b8f0a0', '#fff0a0', '#e0c8ff', '#ffd0e8'][t - 1];
    const cx = P(21.5, 0);
    shape(c, poly([P(18, -2.6), P(21, -3.8), P(24, -2.6), P(25, 0), P(24, 2.6), P(21, 3.8), P(18, 2.6)]), M3, { line: 0.7 });
    shape(c, oval(cx[0], cx[1], 2.6, 2.6), [tone(g, 0.5), g, tone(g, -0.3)], { line: 0.6 });
    glint(c, cx[0] - 0.9, cx[1] - 0.9, 0.8);
  } else if (type === 'daggers') {
    stick(c, [P(-2, 0), P(1, 0)], ['#a87a52', '#5c3a20'], 1.5);
    shape(c, poly([P(1.5, -1.2), P(9, -0.8), P(11, 0), P(9, 0.8), P(1.5, 1.2)], true), M3, { line: 0.7, sd: 0.6, hl: 0.4 });
    shape(c, poly([P(0.8, -2.4), P(1.8, -2.4), P(1.8, 2.4), P(0.8, 2.4)], true), M[2], { line: 0.5 });
  } else if (type === 'bow') {
    const top = [hx + 2, hy - 13], bot = [hx + 2, hy + 13], cxp = hx - 8;
    const arc = () => { c.beginPath(); c.moveTo(...top); c.quadraticCurveTo(cxp, hy, ...bot); };
    arc(); c.strokeStyle = '#2a1c2e'; c.lineWidth = 3.8; c.stroke();
    arc(); c.strokeStyle = M[1]; c.lineWidth = 2; c.stroke();
    line(c, [top, [hx + 4, hy], bot], '#fffaf0', 0.5);
    shape(c, box(hx - 4.5, hy - 2.5, 3, 5, 1), ['#c89a6a', '#7c5030', '#56321e'], { line: 0.6 });
  } else if (type === 'fists') {
    for (let k = -1; k <= 1; k++) shape(c, poly([P(1.5, k * 1.6 - 0.6), P(7.5, k * 2.2), P(1.5, k * 1.6 + 0.6)], true), M3, { line: 0.6, sd: 0.4, hl: 0.3 });
    shape(c, oval(...P(0.5, 0), 2.4, 3), M3, { line: 0.7 });
  } else if (type === 'lance') {
    stick(c, [P(-10, 0), P(27, 0)], ['#f0d8a8', '#b08850'], 1.8);
    shape(c, poly([P(26, -2), P(36, 0), P(26, 2), P(27.5, 0)], true), M3, { line: 0.8, sd: 0.6, hl: 0.5 });
    shape(c, poly([P(1, -3), P(4, -2.4), P(4, 2.4), P(1, 3)], true), M3, { line: 0.6 });
    flat(c, poly([P(22, 1.4), P(25, 5.5), P(19, 4.5)], true), '#ec6450');
  }
}

// ---------------------------------------------------------------- huvudet (centrum hx, hy)
function head(c, h, hx, hy, o) {
  const sk = SKIN[h.skin | 0], hr = HAIR[h.hair | 0], cls = h.cls, ta = tierOf(h, 'a'), M = T(ta), eye = EYE[((h.hair | 0) + (h.skin | 0)) % EYE.length];
  const helmet = cls === 'knight' && ta >= 3;
  // hår och plym bakom huvudet
  if (cls === 'cleric') shape(c, poly([[hx - 6, hy - 5], [hx + 4, hy - 9], [hx + 10, hy - 2], [hx + 10, hy + 12], [hx + 6, hy + 15], [hx + 1, hy + 9]]), hr, { line: 0.9 });
  if (cls === 'ranger') shape(c, poly([[hx + 4, hy], [hx + 9, hy + 3], [hx + 11, hy + 10], [hx + 9, hy + 14], [hx + 6, hy + 8]]), hr, { line: 0.8 });
  if (cls === 'sunlancer') shape(c, poly([[hx + 5, hy - 4], [hx + 12, hy - 1], [hx + 16, hy + 7], [hx + 14, hy + 12], [hx + 10, hy + 5], [hx + 6, hy + 2]]), hr, { line: 0.9 });
  if (helmet) shape(c, poly([[hx + 3, hy - 10], [hx + 10, hy - 16], [hx + 16, hy - 12], [hx + 13, hy - 5], [hx + 8, hy - 7]]), RED, { line: 0.8 });
  // ansiktet
  if (!helmet) {
    shape(c, poly([[hx - 9, hy - 2], [hx - 7.5, hy - 8], [hx, hy - 10], [hx + 7.5, hy - 7.5], [hx + 9, hy], [hx + 6.5, hy + 6.5], [hx - 1, hy + 8.6], [hx - 7.5, hy + 5.5]]), sk, { line: 1, sd: 1.8, hl: 0.9 });
    shape(c, oval(hx + 6, hy + 1, 1.8, 2.4), sk, { line: 0.7, sd: 0.6 });
    const ey = hy + 0.5;
    if (o.closed) { line(c, [[hx - 6.4, ey + 0.8], [hx - 4, ey + 1.2]], '#2a1c2e', 0.9); line(c, [[hx - 1.6, ey + 1.2], [hx + 1.6, ey + 0.8]], '#2a1c2e', 0.9); }
    else if (o.hurt) { for (const ex of [-5.2, 0]) { line(c, [[ex + hx - 1.2, ey - 1.2], [ex + hx + 1.2, ey + 1.2]], '#2a1c2e', 0.9); line(c, [[ex + hx + 1.2, ey - 1.2], [ex + hx - 1.2, ey + 1.2]], '#2a1c2e', 0.9); } }
    else {
      for (const [ex, rx] of [[-5.2, 1.25], [0, 1.6]]) {
        flat(c, oval(hx + ex, ey, rx, 2.1), '#fffaf0');
        flat(c, oval(hx + ex - 0.3, ey + 0.2, rx * 0.8, 1.7), eye);
        flat(c, oval(hx + ex - 0.3, ey + 0.4, rx * 0.42, 0.95), '#2a1c2e');
        glint(c, hx + ex - 0.7, ey - 0.6, 0.5);
        line(c, [[hx + ex - rx - 0.2, ey - 2.2], [hx + ex + rx + 0.2, ey - 2.5]], '#2a1c2e', 0.75);
      }
    }
    line(c, [[hx - 3.6, hy - 3.2], [hx - 6.6, hy - 2.6]], hr[2], 0.7);
    line(c, [[hx - 1.6, hy - 3.4], [hx + 1.6, hy - 3.2]], hr[2], 0.7);
    flat(c, oval(hx - 7.2, hy + 3.8, 1.4, 0.8), '#f6a0a0', 0.6); flat(c, oval(hx + 2.6, hy + 4, 1.6, 0.8), '#f6a0a0', 0.5);
    if (o.hurt) flat(c, oval(hx - 3, hy + 5.6, 1.2, 0.9), '#7a3040'); else line(c, [[hx - 4.2, hy + 5.2], [hx - 2.6, hy + 5.6], [hx - 1.6, hy + 5.1]], '#7a3040', 0.7);
  }
  // hår och huvudbonad
  if (cls === 'knight') {
    if (!helmet) {
      shape(c, poly([[hx + 7, hy + 1], [hx + 10, hy + 2], [hx + 9, hy + 7], [hx + 6.5, hy + 6]]), hr, { line: 0.6 });
      shape(c, poly([[hx - 9.5, hy - 1], [hx - 8.5, hy - 8], [hx, hy - 11.5], [hx + 8.5, hy - 8.5], [hx + 10, hy + 1], [hx + 7, hy + 2], [hx + 5, hy - 3], [hx - 7.5, hy - 3]]), M, { line: 1 });
      shape(c, box(hx - 5.2, hy - 4, 1.6, 7, 0.5), M, { line: 0.6 });
      line(c, [[hx - 8.4, hy - 4], [hx + 9, hy - 4.4]], M[2], 0.6);
    } else {
      shape(c, poly([[hx - 9.5, hy + 1], [hx - 9, hy - 8], [hx, hy - 12], [hx + 9, hy - 8.5], [hx + 10, hy + 3], [hx + 7, hy + 9], [hx - 2, hy + 10], [hx - 8.5, hy + 7]]), M, { line: 1, sd: 2 });
      flat(c, box(hx - 9.6, hy - 0.8, 12.6, 2.2, 0.8), '#2a1c2e');
      flat(c, oval(hx - 6, hy + 0.3, 1.3, 0.6), '#fff2b0'); flat(c, oval(hx - 1.4, hy + 0.3, 1.3, 0.6), '#fff2b0');
      for (let i = 0; i < 4; i++) flat(c, oval(hx - 6 + i * 2.4, hy + 5, 0.5, 0.8), M[2]);
      line(c, [[hx - 0.5, hy - 11.5], [hx - 1.5, hy - 1]], M[0], 0.8);
      if (ta >= 5) {
        shape(c, poly([[hx + 7, hy - 6], [hx + 13, hy - 13], [hx + 19, hy - 15], [hx + 16, hy - 10], [hx + 19, hy - 9], [hx + 14, hy - 5], [hx + 16, hy - 3], [hx + 9, hy - 1]]), WING, { line: 0.8 });
        shape(c, poly([[hx - 3, hy - 11], [hx - 1.5, hy - 15], [hx, hy - 12], [hx + 1.5, hy - 15.5], [hx + 3, hy - 11]], true), h.crown ? GOLD : RED, { line: 0.7 });
      }
    }
  } else if (cls === 'cleric') {
    shape(c, poly([[hx - 9.5, hy - 1], [hx - 8, hy - 8.5], [hx - 1, hy - 11.5], [hx + 7, hy - 9], [hx + 10, hy - 2], [hx + 9, hy + 6], [hx + 5.5, hy - 2], [hx + 1, hy - 6], [hx - 4, hy - 4.5], [hx - 7.5, hy - 3]]), hr, { line: 1 });
    line(c, [[hx - 9, hy - 4.4], [hx + 9.5, hy - 5.6]], M[1], 1.1);
    shape(c, poly([[hx - 4.5, hy - 7.5], [hx - 3, hy - 5], [hx - 4.5, hy - 2.6], [hx - 6, hy - 5]]), ['#d8f0ff', '#8ac8f8', '#4a8ac8'], { line: 0.6 });
  } else if (cls === 'mage') {
    shape(c, poly([[hx - 8.5, hy - 2], [hx - 7, hy - 7], [hx, hy - 9.5], [hx + 8, hy - 7], [hx + 9.5, hy + 4], [hx + 6, hy + 2], [hx + 4, hy - 3], [hx - 6, hy - 3]]), hr, { line: 0.9 });
    const H = ['#8ab0f0', '#3e6cc0', '#284a88'];
    shape(c, poly([[hx - 7, hy - 8], [hx - 3, hy - 16], [hx + 3, hy - 23], [hx + 12, hy - 26], [hx + 8, hy - 21], [hx + 7, hy - 14], [hx + 8, hy - 8.5]]), H, { line: 1, sd: 2.2 });
    shape(c, poly([[hx - 14, hy - 5], [hx - 4, hy - 9], [hx + 6, hy - 9.5], [hx + 14, hy - 6.5], [hx + 13, hy - 4], [hx, hy - 4.5], [hx - 13, hy - 2.5]]), H, { line: 1 });
    line(c, [[hx - 6.5, hy - 9.2], [hx + 8, hy - 9.8]], M[1], 1.4);
    sparkle(c, hx - 0.5, hy - 15, 1.6, '#fff2b0'); sparkle(c, hx + 4, hy - 20, 1.1, '#fff2b0');
  } else if (cls === 'rogue') {
    const G = ['#86a886', '#4e6e52', '#2e4434'];
    shape(c, poly([[hx - 10.5, hy + 1], [hx - 9.5, hy - 8], [hx - 1, hy - 12.5], [hx + 8, hy - 10], [hx + 12, hy - 1], [hx + 14, hy + 9], [hx + 9, hy + 12], [hx + 9, hy + 2], [hx + 4, hy - 4], [hx - 6, hy - 4.5], [hx - 8.5, hy + 2]]), G, { line: 1 });
    shape(c, poly([[hx - 9.2, hy + 2.6], [hx + 5.5, hy + 2.6], [hx + 6.5, hy + 8], [hx - 1, hy + 9.4], [hx - 7.6, hy + 6.5]]), ['#7a6a78', '#54465a', '#3a2e3e'], { line: 0.8, sd: 0.8 });
    line(c, [[hx - 6, hy - 4.6], [hx + 3, hy - 4.8]], hr[1], 1);
  } else if (cls === 'ranger') {
    shape(c, poly([[hx - 9.5, hy - 1.5], [hx - 8, hy - 8], [hx, hy - 10.5], [hx + 8, hy - 8], [hx + 10, hy], [hx + 7.5, hy + 5], [hx + 5, hy - 2], [hx - 3, hy - 5], [hx - 7.5, hy - 3]]), hr, { line: 0.9 });
    shape(c, poly([[hx + 6, hy - 10], [hx + 14, hy - 20], [hx + 15, hy - 17], [hx + 8, hy - 8.5]]), RED, { line: 0.6 });
    shape(c, poly([[hx - 11, hy - 5.5], [hx - 6, hy - 11.5], [hx + 3, hy - 13], [hx + 10, hy - 9.5], [hx + 12, hy - 6], [hx + 2, hy - 6.6]]), ['#b4e070', '#5ea43e', '#3a6c2c'], { line: 0.9 });
  } else if (cls === 'monk') {
    shape(c, oval(hx + 1, hy - 11.5, 3, 2.6), hr, { line: 0.8 });
    line(c, [[hx - 9.2, hy - 4], [hx + 9.4, hy - 4.6]], M[1], 1.6);
    shape(c, poly([[hx + 8.5, hy - 4.6], [hx + 13, hy - 2], [hx + 12, hy + 3], [hx + 10, hy - 1.6]]), M, { line: 0.6 });
  } else if (cls === 'sunlancer') {
    shape(c, poly([[hx - 9.5, hy - 1], [hx - 9, hy - 8.5], [hx, hy - 12], [hx + 8.5, hy - 9], [hx + 10, hy - 2], [hx + 6, hy - 3], [hx - 7.5, hy - 3.5]]), M, { line: 1 });
    shape(c, poly([[hx - 9.5, hy - 2.5], [hx - 7.5, hy + 4], [hx - 6, hy - 2]]), M, { line: 0.7 });
    shape(c, poly([[hx + 5, hy - 8], [hx + 11, hy - 15], [hx + 17, hy - 17], [hx + 14, hy - 12], [hx + 17, hy - 11], [hx + 12, hy - 7], [hx + 8, hy - 4]]), WING, { line: 0.8 });
    shape(c, oval(hx - 1.5, hy - 8, 1.7, 1.7), RED, { line: 0.6 });
  }
}

// ---------------------------------------------------------------- hela figuren
function figure(c, h, pose, frame) {
  const P = POSE[pose] || POSE.idle, O = outfit(h), cls = h.cls, sk = SKIN[h.skin | 0];
  const wt = tierOf(h, 'w'), wtype = CLASSES[cls].wpn, A = T(tierOf(h, 'a'));
  const breathe = (pose === 'idle' || pose === 'ready' || pose === 'guard') && frame ? 0.7 : 0;
  const dy = P.dy + breathe;
  let step = P.step;
  if (pose === 'walk') step = frame ? 4 : -4;
  const hipY = -13 + dy * 0.4, lean = P.lean;
  const rot = (x, y) => [x * Math.cos(lean) - (y - hipY) * Math.sin(lean), hipY + x * Math.sin(lean) + (y - hipY) * Math.cos(lean)];
  const shY = -26 + dy, fsh = rot(-4.5, shY), bsh = rot(4.5, shY);
  const fh = [fsh[0] + P.fa[0], fsh[1] + P.fa[1]], bh = [bsh[0] + P.ba[0], bsh[1] + P.ba[1]];
  const head0 = rot(-0.5, -37 + dy);
  // ---- bakom: mantel, koger
  if (O.cape) shape(c, poly([rot(-3, shY - 1), rot(6, shY - 1), [bsh[0] + 9 + (pose === 'strike' ? 4 : 0), -3], [bsh[0] + 2, -1.5], [bsh[0] - 4, -6]]), O.cape, { line: 0.9 });
  if (cls === 'ranger') {
    shape(c, poly([rot(3, shY - 2), rot(9, shY - 6), rot(11, shY + 9), rot(6, shY + 12)]), ['#c89a6a', '#8c5a32', '#5c3a20'], { line: 0.8 });
    for (let i = 0; i < 3; i++) { const q = rot(6 + i * 1.6, shY - 4 - i * 0.6); shape(c, poly([q, [q[0] + 1.4, q[1] - 4], [q[0] + 2.6, q[1]]], true), '#ec6450', { line: 0.5 }); }
  }
  // ---- bakre arm (+ sköld)
  stick(c, [bsh, [(bsh[0] + bh[0]) / 2 + 1, (bsh[1] + bh[1]) / 2], bh], [O.body[0], O.metal ? A[2] : O.body[2]], 4.2);
  shape(c, oval(bh[0], bh[1], 2.2, 2.2), sk, { line: 0.7, sd: 0.6 });
  if (cls === 'knight') {
    const sx = bh[0] + 1, sy = bh[1] - 4;
    shape(c, poly([[sx - 6, sy - 6], [sx + 6, sy - 6], [sx + 6, sy + 3], [sx, sy + 9], [sx - 6, sy + 3]]), A, { line: 1, sd: 1.8 });
    shape(c, poly([[sx - 3.6, sy - 3.8], [sx + 3.6, sy - 3.8], [sx + 3.6, sy + 2.4], [sx, sy + 6], [sx - 3.6, sy + 2.4]]), RED, { line: 0.6, sd: 1 });
    shape(c, poly([[sx - 0.8, sy - 3], [sx + 0.8, sy - 3], [sx + 0.8, sy + 4], [sx - 0.8, sy + 4]], true), GOLD, { line: 0.4 });
  }
  // ---- ben
  if (!O.robe) {
    for (const [fx, col, bc] of [[3.2 + step * 0.4, O.legs[2], O.boots[2]], [-2.6 - step * 0.6, O.legs[1], O.boots[1]]]) {
      stick(c, [[fx * 0.45, hipY + 1], [fx, -4]], [tone(col, 0.25), col], 4.4);
      shape(c, poly([[fx - 2.6, -5.5], [fx + 2.4, -5.5], [fx + 2.4, -1], [fx + 1.6, 0], [fx - 4.4, 0], [fx - 4.4, -1.6]]), [tone(bc, 0.3), bc, tone(bc, -0.3)], { line: 0.9, sd: 0.8 });
    }
  } else {
    const sw = pose === 'walk' ? (frame ? 1.5 : -1.5) : step * 0.3;
    for (const fx of [-4, 2.5]) shape(c, oval(fx + sw * 0.5, -0.6, 2.8, 1.5), O.boots, { line: 0.7, sd: 0.4 });
    shape(c, poly([rot(-6, hipY - 3), rot(6, hipY - 3), [8 + sw, -1.5], [3, -0.6], [-3, -0.6], [-9 + sw, -1.5]]), O.body, { line: 1, sd: 2 });
    shape(c, poly([[-9.3 + sw, -3.6], [8.3 + sw, -3.6], [8 + sw, -1.5], [3, -0.6], [-3, -0.6], [-9 + sw, -1.5]]), O.trim, { line: 0.6, sd: 0.4, hl: 0.3 });
  }
  // ---- kropp
  shape(c, poly([rot(-6.5, shY - 1.5), rot(-1, shY - 2.6), rot(6.5, shY - 1.5), rot(6, hipY), rot(-6, hipY)]), O.metal ? A : O.body, { line: 1, sd: 2 });
  if (cls === 'knight') { shape(c, poly([rot(-3, shY + 1), rot(3, shY + 1), rot(3, hipY - 1), rot(-3, hipY - 1)], true), RED, { line: 0.6, sd: 0.8 }); shape(c, oval(...rot(0, shY + 5), 1.6, 1.6), GOLD, { line: 0.5 }); }
  if (cls === 'sunlancer') { shape(c, poly([rot(-3.5, shY + 1), rot(3.5, shY + 1), rot(2.5, hipY - 1), rot(-2.5, hipY - 1)], true), O.trim, { line: 0.6, sd: 0.6 }); sparkle(c, ...rot(0, shY + 5), 2.4, '#f8d25a'); }
  if (cls === 'cleric') { line(c, [rot(0, shY - 2), rot(0, hipY)], A[1], 1.6); line(c, [rot(-2.4, shY + 3), rot(2.4, shY + 3)], A[1], 1.6); }
  if (cls === 'mage') shape(c, poly([rot(-6.5, shY - 1.5), rot(6.5, shY - 1.5), rot(5, shY + 2), rot(-5, shY + 2)]), A, { line: 0.6, sd: 0.5, hl: 0.4 });
  if (cls === 'rogue') line(c, [rot(5, shY), rot(-5, hipY - 1)], '#7a5232', 1.4);
  if (cls === 'ranger') { shape(c, poly([rot(-6.5, shY - 1.5), rot(-1, shY - 2.6), rot(6.5, shY - 1.5), rot(4, shY + 3), rot(-4, shY + 3)]), ['#d8b080', '#a87a4a', '#7c5030'], { line: 0.6, sd: 0.5 }); line(c, [rot(5.5, shY - 1), rot(-5, hipY - 1)], '#7c5030', 1.4); }
  if (cls === 'monk') shape(c, poly([rot(-6.5, shY - 1.5), rot(-2, shY - 2.4), rot(4, hipY - 2), rot(-1, hipY - 1)]), sk, { line: 0.6, sd: 0.6 });
  // bälte i nivåfärg
  shape(c, poly([rot(-6.2, hipY - 2.6), rot(6.2, hipY - 2.6), rot(6.1, hipY), rot(-6.1, hipY)], true), O.metal ? ['#a87a52', '#7a5232', '#52341e'] : A, { line: 0.6, sd: 0.4, hl: 0.3 });
  const bk = rot(-1.4, hipY - 2.8);
  shape(c, box(bk[0], bk[1], 2.8, 3, 0.6), GOLD, { line: 0.4, sd: 0.3, hl: 0.2 });
  if (O.metal) for (const sx of [-6, 6]) shape(c, oval(...rot(sx, shY), 3.6, 2.8), A, { line: 0.8, sd: 1 });
  // ---- huvud
  head(c, h, head0[0], head0[1], { hurt: pose === 'hurt', closed: pose === 'victory' && frame });
  // ---- främre arm + vapen
  const elbow = [(fsh[0] + fh[0]) / 2 + (fh[1] < fsh[1] ? -1.5 : 1), (fsh[1] + fh[1]) / 2 + 1];
  stick(c, [fsh, elbow, fh], [O.body[0], O.metal ? A[1] : cls === 'monk' ? sk[1] : O.body[1]], 4.4);
  if (O.metal) shape(c, oval(elbow[0], elbow[1], 2, 2), A, { line: 0.6 });
  const restUp = wtype === 'staff' || wtype === 'lance';
  if (wtype === 'bow') weapon(c, 'bow', wt, fh[0], fh[1], 0);
  else weapon(c, wtype, wt, fh[0], fh[1], (pose === 'idle' || pose === 'walk') && restUp ? -1.68 : P.wa);
  shape(c, oval(fh[0], fh[1], 2.3, 2.3), sk, { line: 0.7, sd: 0.6 });
  if (wtype === 'daggers') weapon(c, 'daggers', wt, ...rot(5, hipY - 1), 1.3);
}

// → sprite { cv, w, h, ox, oy }
export function heroSprite(h, pose = 'idle', frame = 0) {
  const key = `h:${h.cls}:${h.skin}:${h.hair}:${h.gear?.w}:${h.gear?.a}:${h.crown ? 1 : 0}:${pose}:${frame}`;
  return sprite(key, HW, HH, OX, OY, (c) => {
    if (pose === 'ko') { c.translate(24, -7); c.rotate(-Math.PI / 2); figure(c, h, 'hurt', 0); }
    else figure(c, h, pose, frame);
  });
}
// ritar figuren med fötterna i (x, y). o: { flip (titta åt höger), flash, alpha, scale }
export function drawHero(c, h, x, y, pose = 'idle', frame = 0, o = {}) { drawSprite(c, heroSprite(h, pose, frame), x, y, o); }
// porträtt: huvudet i en cirkel (size = diameter)
export function heroPortrait(c, h, x, y, size = 20) {
  const s = heroSprite(h, 'idle', 0), sx = s.cv.width / s.w, k = size / 24;
  c.save(); c.beginPath(); c.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); c.clip();
  c.drawImage(s.cv, (s.ox - 13) * sx, (s.oy - 50) * sx, 26 * sx, 26 * sx, x - k, y, 26 * k, 26 * k);
  c.restore();
}
