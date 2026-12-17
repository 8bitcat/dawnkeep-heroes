// All grafik i Dawnkeep Heroes, ritad pixel för pixel med Drömgårdens kit (js/kit.js, window.ARK):
// hjältarna (sex klasser, gång och blink), små kartfigurer, ikoner, lappar, kistor, troféer, gillesalen och kartan.
// Regler (grafikstilar/dromgarden): 1 bildpunkt = 1 spelpixel, ljus uppifrån vänster, 3–5 toner per material,
// sel-out-kontur (P.kontur), varma skuggor, gräddvitt i stället för vitt. Allt cachas som canvas första gången.
const A = window.ARK, C = A.PAL;
const K = C.kontur, TRA = C.tra, PAP = C.papper, STEN = C.sten, GUL = C.gul, ROD = C.rod, GRAS = C.gras, VAT = C.vatten, LILA = C.lila, BLA = C.bla, VIT = C.vitt, JORD = C.jord;
const KRI = [0x9ad4cc, 0x6cb8b0, 0x4f9d9a, 0x36706e], GLOD = [0xffb070, 0xf0843c, 0xd9532b, 0x9a3420], PLUM = [0x54405a, 0x3c2a3e, 0x2a1d2e];
const cache = new Map();
// en sprite: w×h bildpunkter, ritad av fn(P), med sel-out-kontur. Cachas per nyckel.
export function spr(key, w, h, fn, outline = true) {
  let c = cache.get(key);
  if (!c) { const P = A.Pix(w, h); fn(P); if (outline) P.kontur(); c = P.canvas(); cache.set(key, c); }
  return c;
}
const R = (a, b) => A.rng(a * 7919 + b)();

// ======================================================================= HJÄLTAR
const HAIR = [[0x8a5a34, 0x6a4024, 0x4a2a18], [0xf0d080, 0xd8a848, 0xa87a30], [0xd06a3a, 0xa84a2a, 0x7a3020], [0x4a3a3a, 0x2e2426, 0x1e1618], [0xe8e0d0, 0xc8bca8, 0x9a8e7c], [0x9a6ab0, 0x7a4c90, 0x52307c]];
export const HERO_W = 18, HERO_H = 29;
// h = { cls, skin, hair }, f = { step: 0|1|2, blink }
function drawHero(P, h, f) {
  const sk = C.hud[h.skin % 5], hr = HAIR[h.hair % HAIR.length];
  const bob = f.step ? 1 : 0, ox = 1, oy = 4 + bob;
  const px = (x, y, c) => P.px(ox + x, oy + y, c), rect = (x, y, w, hh, c) => P.rect(ox + x, oy + y, w, hh, c);
  const cls = h.cls;
  // --- bakom kroppen: båge, stav, hammare
  if (cls === 'archer') { for (let y = 9; y <= 19; y++) px(13 + (y > 11 && y < 17 ? 1 : 0), y, TRA[2]); px(13, 9, TRA[3]); px(13, 19, TRA[3]); for (let y = 10; y <= 18; y++) px(12, y, VIT[1]); }
  if (cls === 'priest') { rect(0, 6, 1, 16, TRA[3]); rect(-1, 3, 3, 3, GUL[1]); px(0, 3, GUL[0]); px(1, 5, GUL[2]); }
  if (cls === 'skald') { rect(13, 7, 1, 11, GUL[2]); rect(13, 7, 3, 1, GUL[1]); px(15, 8, GUL[2]); rect(15, 9, 1, 4, GUL[2]); px(14, 13, GUL[2]); for (let y = 8; y <= 16; y++) px(14, y, y % 2 ? VIT[0] : VIT[1]); px(13, 7, GUL[0]); }
  // --- ben och skor (gång: benen växlar)
  const legC = { knight: [STEN[2], STEN[3]], witch: [PLUM[0], PLUM[1]], thief: [TRA[3], TRA[4]], archer: [GRAS[3], GRAS[4]], priest: [VIT[1], VIT[2]], smith: [TRA[3], TRA[4]], skald: [BLA[2], BLA[3]] }[cls];
  const lUp = f.step === 1 ? 1 : 0, rUp = f.step === 2 ? 1 : 0;
  if (cls !== 'priest') {
    rect(5, 18 - bob, 2, 3 - lUp + bob, legC[0]); px(6, 18 - bob, legC[1]);
    rect(9, 18 - bob, 2, 3 - rUp + bob, legC[0]); px(10, 18 - bob, legC[1]);
  }
  const boot = cls === 'knight' ? [STEN[3], STEN[4]] : [TRA[3], TRA[4]];
  rect(4, 21 - lUp, 3, 2, boot[0]); px(4, 21 - lUp, cls === 'knight' ? STEN[2] : TRA[2]); rect(4, 22 - lUp, 3, 1, boot[1]);
  rect(9, 21 - rUp, 3, 2, boot[0]); px(9, 21 - rUp, cls === 'knight' ? STEN[2] : TRA[2]); rect(9, 22 - rUp, 3, 1, boot[1]);
  // --- kropp
  const body = {
    knight: [KRI[1], KRI[2], KRI[3]], witch: [LILA[1], LILA[2], LILA[3]], thief: [TRA[1], TRA[2], TRA[3]],
    archer: [GRAS[2], GRAS[3], GRAS[4]], priest: [VIT[0], VIT[1], VIT[2]], smith: [GLOD[1], GLOD[2], GLOD[3]], skald: [BLA[1], BLA[2], BLA[3]],
  }[cls];
  const bodyH = cls === 'priest' ? 9 : 6;
  rect(4, 12, 8, bodyH, body[1]); rect(4, 12, 8, 1, body[0]); rect(4, 13, 1, bodyH - 1, body[0]); rect(11, 13, 1, bodyH - 1, body[2]); rect(5, 11 + bodyH, 6, 1, body[2]);
  if (cls === 'priest') { for (let x = 4; x < 12; x++) px(x, 18 + (x % 2), VAT[2]); rect(4, 20, 8, 1, VAT[3]); rect(5, 15, 6, 1, VAT[1]); }
  if (cls === 'witch') { // lapptäcke
    rect(5, 13, 2, 2, GUL[1]); rect(9, 14, 2, 2, KRI[1]); rect(6, 16, 2, 1, ROD[1]); rect(8, 12, 2, 1, GRAS[1]); px(5, 13, GUL[0]); px(9, 14, KRI[0]);
  }
  if (cls === 'knight') { rect(4, 16, 8, 1, GUL[2]); px(7, 16, GUL[0]); rect(7, 12, 2, 4, GUL[1]); rect(6, 13, 4, 1, GUL[1]); }
  if (cls === 'thief') { rect(4, 16, 8, 1, TRA[4]); rect(9, 16, 2, 2, TRA[3]); px(9, 16, GUL[2]); rect(5, 12, 1, 4, GRAS[3]); }
  if (cls === 'archer') { rect(6, 12, 4, 4, VIT[1]); px(6, 12, VIT[0]); rect(4, 16, 8, 1, TRA[3]); }
  if (cls === 'smith') { rect(5, 13, 6, 5, TRA[3]); rect(5, 13, 6, 1, TRA[2]); px(7, 14, TRA[4]); px(8, 14, TRA[4]); }
  if (cls === 'skald') { rect(4, 12, 8, 1, VIT[0]); rect(4, 17, 8, 1, VIT[1]); px(7, 14, GUL[1]); px(8, 15, GUL[1]); px(7, 16, GUL[2]); }
  // --- armar och händer
  const arm = cls === 'knight' ? [STEN[1], STEN[2]] : cls === 'smith' ? sk : [body[1], body[2]];
  const aw = cls === 'smith' ? 3 : 2;
  rect(4 - aw, 12, aw, 5, arm[0]); px(4 - aw, 12, cls === 'knight' ? STEN[0] : arm[0]); rect(4 - aw, 16, aw, 1, arm[1]);
  rect(12, 12, aw, 5, arm[0]); rect(12 + aw - 1, 13, 1, 4, arm[1]);
  rect(4 - aw, 17, 2, 1, sk[1]); rect(12 + aw - 2, 17, 2, 1, sk[1]);
  if (cls === 'smith') { rect(14, 13, 1, 6, TRA[3]); rect(13, 17, 4, 3, STEN[2]); rect(13, 17, 4, 1, STEN[1]); px(16, 19, STEN[3]); }
  if (cls === 'knight') { rect(12, 15, 1, 5, STEN[1]); px(11, 15, GUL[1]); px(13, 15, GUL[1]); }
  if (cls === 'thief') { px(13, 17, STEN[1]); px(13, 18, STEN[1]); }
  // --- huvud
  const head = [[5, 10], [4, 11], [3, 12], [3, 12], [3, 12], [3, 12], [3, 12], [4, 11], [5, 10]];
  head.forEach(([a, b], i) => { const y = 3 + i; for (let x = a; x <= b; x++) px(x, y, sk[1]); px(b, y, sk[2]); });
  for (let x = 5; x <= 10; x++) px(x, 11, sk[2]);
  rect(4, 5, 4, 2, sk[0]); px(5, 4, sk[0]);
  // hår (de flesta klasser), mössor och hjälmar ovanpå
  const hairTop = () => { rect(4, 2, 8, 3, hr[1]); rect(3, 4, 10, 2, hr[1]); rect(5, 2, 4, 1, hr[0]); px(4, 3, hr[0]); rect(3, 6, 1, 3, hr[1]); rect(12, 6, 1, 3, hr[2]); rect(11, 4, 2, 2, hr[2]); };
  // ögon
  const eyes = (sleepy) => {
    if (f.blink || sleepy) { rect(5, 9, 2, 1, K); rect(9, 9, 2, 1, K); if (sleepy && !f.blink) { px(5, 8, sk[2]); px(6, 8, sk[2]); px(9, 8, sk[2]); px(10, 8, sk[2]); } }
    else { rect(5, 8, 2, 2, K); rect(9, 8, 2, 2, K); px(5, 8, VIT[0]); px(9, 8, VIT[0]); }
    px(4, 10, ROD[0]); px(11, 10, ROD[0]); px(7, 10, sk[2]); px(8, 10, sk[2]);
  };
  if (cls === 'knight') {
    eyes(false);
    // för stor hjälm som sitter lågt: täcker pannan, visiret precis över ögonen
    for (let y = 0; y <= 7; y++) { const a = y === 0 ? 4 : y === 1 ? 3 : 2, b = y === 0 ? 11 : y === 1 ? 12 : 13; for (let x = a; x <= b; x++) px(x, y, STEN[1]); px(b, y, STEN[2]); }
    rect(3, 1, 3, 3, STEN[0]); rect(2, 7, 12, 1, STEN[3]); rect(2, 6, 12, 1, STEN[2]); px(7, 3, STEN[2]); px(7, 4, STEN[2]); px(7, 5, STEN[2]);
    rect(7, -3, 2, 3, ROD[1]); px(8, -3, ROD[0]); px(9, -2, ROD[2]); px(6, -1, ROD[2]); // plym
  } else if (cls === 'witch') {
    hairTop(); rect(3, 6, 1, 5, hr[1]); rect(12, 6, 1, 5, hr[2]);
    eyes(true);
    // spetsig, sned hatt med lappar och vid brätte
    rect(-1, 3, 17, 2, LILA[2]); rect(-1, 3, 17, 1, LILA[1]); rect(0, 4, 15, 1, LILA[3]);
    rect(4, 0, 8, 3, LILA[2]); rect(5, -2, 6, 2, LILA[2]); rect(6, -3, 4, 1, LILA[2]); rect(8, -4, 3, 1, LILA[2]); rect(10, -5, 2, 1, LILA[2]); px(12, -5, LILA[3]);
    rect(4, 0, 2, 3, LILA[1]); px(5, -2, LILA[1]); rect(9, 0, 2, 2, GUL[1]); px(9, 0, GUL[0]); rect(6, -2, 2, 1, KRI[1]); rect(4, 2, 8, 1, ROD[1]);
  } else if (cls === 'thief') {
    eyes(false);
    // luva: grön, täcker huvudet och sidorna, spets bakåt
    for (let y = 1; y <= 9; y++) { const a = y < 3 ? 4 : 2, b = y < 3 ? 11 : 13; px(a, y, GRAS[3]); px(a + 1, y, GRAS[3]); px(b, y, GRAS[4]); px(b - 1, y, GRAS[4]); }
    rect(4, 1, 8, 4, GRAS[3]); rect(5, 1, 4, 1, GRAS[2]); rect(4, 2, 2, 2, GRAS[2]); rect(4, 5, 8, 1, GRAS[4]);
    rect(12, -1, 2, 2, GRAS[3]); px(14, -2, GRAS[4]); rect(2, 10, 12, 2, GRAS[3]); rect(5, 11, 6, 1, GRAS[2]);
    px(7, 10, sk[2]); px(8, 10, K); px(9, 10, sk[2]); // snett leende
  } else if (cls === 'archer') {
    hairTop(); eyes(false);
    rect(3, 1, 10, 3, TRA[2]); rect(4, 1, 5, 1, TRA[1]); rect(2, 3, 12, 1, TRA[3]); rect(12, 2, 3, 1, TRA[3]);
    rect(11, -2, 1, 3, ROD[1]); rect(12, -4, 1, 3, ROD[1]); px(13, -5, ROD[0]); px(12, -1, ROD[2]); // fjäder
  } else if (cls === 'priest') {
    eyes(false);
    // luva i krickblått med vågkant
    for (let y = 1; y <= 10; y++) { px(2, y, KRI[2]); px(3, y, KRI[1]); px(12, y, KRI[2]); px(13, y, KRI[3]); }
    rect(4, 1, 8, 3, KRI[1]); rect(5, 1, 4, 1, KRI[0]); rect(3, 4, 10, 1, KRI[2]); px(5, 4, VIT[0]); px(8, 4, VIT[0]); px(11, 4, VIT[0]);
    rect(3, 11, 10, 2, KRI[2]); rect(4, 11, 8, 1, KRI[1]);
    rect(7, 13, 2, 2, GUL[1]); px(7, 13, GUL[0]); px(8, 14, GUL[2]); // snäcka
  } else if (cls === 'skald') {
    hairTop(); eyes(false);
    // pälsmössa och flätat skägg med guldpärlor
    rect(3, 0, 10, 4, VIT[1]); rect(4, -1, 8, 1, VIT[1]); rect(4, 0, 4, 1, VIT[0]); px(12, 1, VIT[2]); px(12, 2, VIT[2]);
    rect(2, 3, 12, 2, STEN[1]); rect(2, 3, 12, 1, STEN[0]); px(13, 4, STEN[2]);
    rect(4, 10, 8, 2, hr[1]); px(7, 10, sk[2]); px(8, 10, sk[2]); rect(5, 12, 2, 3, hr[1]); rect(9, 12, 2, 3, hr[2]); px(5, 15, GUL[1]); px(10, 15, GUL[1]);
  } else if (cls === 'smith') {
    hairTop();
    rect(3, 3, 10, 2, ROD[1]); rect(4, 3, 5, 1, ROD[0]); px(13, 4, ROD[2]); px(14, 5, ROD[2]); // bandana
    eyes(false);
    rect(4, 10, 8, 2, hr[1]); rect(5, 12, 6, 1, hr[1]); rect(6, 13, 4, 1, hr[2]); px(7, 10, sk[2]); px(8, 10, sk[2]); // skägg
  }
}
export function hero(h, step = 0, blink = false) {
  return spr(`h:${h.cls}:${h.skin}:${h.hair}:${step}:${blink ? 1 : 0}`, HERO_W, HERO_H, (P) => drawHero(P, h, { step, blink }));
}
// porträtt: huvudet (övre delen av figuren)
export function portrait(c, h, x, y) { const im = hero(h, 0, false); c.drawImage(im, 0, 0, HERO_W, 18, Math.round(x), Math.round(y), HERO_W, 18); }

// liten kartfigur (7×9) i klassens färger, två gångsteg
export function mini(cls, step) {
  return spr(`m:${cls}:${step}`, 9, 12, (P) => {
    const body = { knight: KRI[1], witch: LILA[1], thief: TRA[1], archer: GRAS[2], priest: VIT[0], smith: GLOD[1], skald: BLA[1] }[cls];
    const hat = { knight: STEN[1], witch: LILA[2], thief: GRAS[3], archer: TRA[2], priest: KRI[1], smith: ROD[1], skald: VIT[1] }[cls];
    const sk = C.hud[0];
    P.rect(2, 2, 5, 4, sk[1]); P.px(2, 2, sk[0]); P.px(3, 4, K); P.px(5, 4, K);
    P.rect(2, 1, 5, 2, hat); if (cls === 'witch') { P.rect(3, 0, 3, 1, hat); P.px(4, -1, hat); P.rect(1, 2, 7, 1, hat); } if (cls === 'knight') P.px(4, 0, ROD[1]);
    P.rect(2, 6, 5, 3, body); P.px(2, 6, VIT[0]);
    const s = step % 2; P.rect(2 + s, 9, 1, 2, TRA[4]); P.rect(5 - s, 9, 1, 2, TRA[4]);
  });
}

// ======================================================================= IKONER (16×16, ritas 1:1)
const ICON = {
  coin(P) { P.ellips(8, 8, 6, 6, GUL[2]); P.ellips(8, 8, 5, 5, GUL[1]); P.rect(6, 4, 3, 1, GUL[0]); P.rect(4, 6, 1, 3, GUL[0]); P.rect(7, 5, 2, 6, GUL[2]); P.px(7, 5, GUL[3]); P.rect(6, 6, 4, 1, GUL[3]); P.rect(6, 9, 4, 1, GUL[3]); P.px(11, 11, GUL[3]); },
  rep(P) { // stjärna i lagerkrans
    for (let i = 0; i < 5; i++) { P.px(3, 5 + i * 1.6, GRAS[2]); P.px(12, 5 + i * 1.6, GRAS[3]); P.px(4, 12, GRAS[2]); P.px(11, 12, GRAS[3]); }
    P.rect(2, 6, 2, 2, GRAS[2]); P.rect(12, 6, 2, 2, GRAS[3]); P.rect(3, 10, 2, 2, GRAS[1]); P.rect(11, 10, 2, 2, GRAS[3]);
    P.rect(7, 3, 2, 2, GUL[1]); P.rect(5, 5, 6, 2, GUL[1]); P.rect(6, 7, 4, 2, GUL[1]); P.rect(5, 9, 2, 2, GUL[2]); P.rect(9, 9, 2, 2, GUL[2]); P.px(7, 3, GUL[0]); P.px(6, 5, GUL[0]); P.px(8, 8, GUL[2]);
  },
  clock(P) { P.ellips(8, 8, 6, 6, TRA[3]); P.ellips(8, 8, 5, 5, VIT[0]); P.rect(5, 4, 3, 1, 0xffffff & VIT[0]); P.rect(8, 4, 1, 5, K); P.rect(8, 8, 3, 1, K); P.px(8, 3, TRA[2]); P.px(13, 8, VIT[2]); P.px(8, 13, VIT[2]); P.px(3, 8, VIT[2]); },
  sword(P) { for (let i = 0; i < 8; i++) { P.px(4 + i, 11 - i, STEN[0]); P.px(5 + i, 11 - i, STEN[1]); P.px(5 + i, 12 - i, STEN[2]); } P.rect(2, 10, 5, 2, GUL[2]); P.px(3, 10, GUL[0]); P.rect(3, 12, 2, 2, TRA[3]); P.px(2, 14, GUL[1]); },
  armor(P) { P.rect(3, 3, 10, 6, STEN[1]); P.rect(4, 9, 8, 2, STEN[1]); P.rect(5, 11, 6, 1, STEN[2]); P.rect(6, 12, 4, 1, STEN[2]); P.rect(7, 13, 2, 1, STEN[3]); P.rect(4, 4, 2, 5, STEN[0]); P.rect(12, 4, 1, 6, STEN[2]); P.rect(7, 4, 2, 7, ROD[1]); P.rect(5, 6, 6, 2, ROD[1]); P.px(7, 4, ROD[0]); },
  charm(P) { P.linje(4, 2, 8, 7, GUL[2]); P.linje(12, 2, 8, 7, GUL[2]); P.ellips(8, 10, 3, 3, KRI[2]); P.ellips(8, 10, 2, 2, KRI[1]); P.px(7, 9, KRI[0]); P.px(8, 9, VIT[0]); },
  chest(P) { P.rect(2, 7, 12, 7, TRA[2]); P.rect(2, 4, 12, 4, TRA[1]); P.rect(3, 3, 10, 1, TRA[1]); P.rect(2, 7, 12, 1, TRA[3]); P.rect(3, 4, 4, 1, TRA[0]); P.rect(4, 3, 1, 11, STEN[2]); P.rect(11, 3, 1, 11, STEN[2]); P.rect(7, 7, 2, 3, GUL[1]); P.px(7, 7, GUL[0]); P.rect(2, 12, 12, 2, TRA[3]); },
  horse(P) { P.rect(5, 3, 3, 2, TRA[2]); P.rect(4, 5, 5, 4, TRA[1]); P.rect(8, 6, 4, 3, TRA[1]); P.rect(10, 8, 3, 3, TRA[1]); P.rect(11, 10, 3, 2, TRA[2]); P.rect(3, 4, 2, 7, TRA[4]); P.px(6, 3, TRA[0]); P.rect(5, 5, 2, 1, TRA[0]); P.px(9, 7, K); P.px(13, 11, TRA[3]); P.rect(4, 9, 4, 5, TRA[2]); P.rect(4, 13, 4, 1, TRA[3]); },
  note(P) { P.rect(3, 3, 10, 11, PAP[1]); P.rect(3, 3, 10, 1, PAP[0]); P.rect(12, 4, 1, 10, PAP[3]); for (let y = 6; y < 13; y += 2) P.rect(5, y, 6, 1, PAP[4]); P.rect(7, 1, 2, 3, ROD[1]); P.px(7, 1, ROD[0]); },
  map(P) { P.rect(2, 3, 4, 11, PAP[1]); P.rect(6, 2, 4, 11, PAP[2]); P.rect(10, 3, 4, 11, PAP[1]); P.rect(2, 3, 4, 1, PAP[0]); P.linje(3, 11, 7, 7, ROD[2]); P.linje(7, 7, 11, 9, ROD[2]); P.rect(10, 5, 3, 3, GRAS[2]); P.px(11, 8, ROD[1]); P.rect(3, 5, 2, 2, VAT[1]); },
  gear(P) { P.ellips(8, 8, 5, 5, STEN[2]); for (const [x, y] of [[7, 1], [7, 13], [1, 7], [13, 7], [3, 3], [11, 3], [3, 11], [11, 11]]) P.rect(x, y, 2, 2, STEN[2]); P.ellips(8, 8, 4, 4, STEN[1]); P.ellips(8, 8, 2, 2, STEN[3]); P.rect(5, 5, 2, 1, STEN[0]); },
  friends(P) { P.ellips(5, 5, 2, 2, C.hud[0][1]); P.rect(2, 9, 6, 5, KRI[1]); P.rect(2, 9, 6, 1, KRI[0]); P.ellips(11, 6, 2, 2, C.hud[2][1]); P.rect(8, 10, 6, 4, ROD[1]); P.rect(8, 10, 6, 1, ROD[0]); P.px(4, 5, K); P.px(10, 6, K); P.rect(3, 2, 4, 2, HAIR[1][1]); P.rect(9, 3, 4, 2, HAIR[3][1]); },
  bag(P) { P.rect(3, 6, 10, 8, TRA[1]); P.rect(3, 6, 10, 1, TRA[0]); P.rect(12, 7, 1, 7, TRA[3]); P.rect(3, 13, 10, 1, TRA[3]); P.rect(5, 3, 1, 4, TRA[3]); P.rect(10, 3, 1, 4, TRA[3]); P.rect(5, 2, 6, 1, TRA[3]); P.ellips(8, 10, 2, 2, GUL[1]); P.px(7, 9, GUL[0]); },
  guild(P) { P.rect(3, 7, 10, 7, STEN[1]); P.rect(3, 7, 1, 7, STEN[0]); P.rect(12, 7, 1, 7, STEN[2]); for (let i = 0; i < 6; i++) P.rect(2 + i, 7 - i, 12 - i * 2, 1, ROD[1 + (i === 0 ? 1 : 0)]); P.px(7, 1, ROD[0]); P.rect(6, 10, 4, 4, TRA[3]); P.rect(6, 10, 4, 1, TRA[2]); P.px(9, 12, GUL[1]); P.rect(10, 3, 2, 3, STEN[2]); },
  heroes(P) { P.ellips(8, 6, 3, 3, C.hud[0][1]); P.rect(5, 2, 7, 3, STEN[1]); P.rect(4, 4, 9, 1, STEN[2]); P.rect(8, 0, 1, 2, ROD[1]); P.px(7, 6, K); P.px(9, 6, K); P.rect(4, 9, 8, 5, KRI[1]); P.rect(4, 9, 8, 1, KRI[0]); P.rect(7, 9, 2, 5, GUL[1]); },
  lock(P) { P.rect(4, 7, 8, 7, GUL[2]); P.rect(4, 7, 8, 1, GUL[1]); P.rect(4, 7, 1, 6, GUL[1]); P.rect(5, 3, 1, 4, STEN[2]); P.rect(10, 3, 1, 4, STEN[2]); P.rect(6, 2, 4, 1, STEN[2]); P.rect(7, 9, 2, 3, TRA[4]); },
  potion(P) { P.rect(7, 2, 2, 3, VIT[1]); P.rect(6, 1, 4, 1, TRA[2]); P.ellips(8, 10, 4, 4, VIT[1]); P.ellips(8, 11, 3, 3, ROD[1]); P.rect(5, 10, 6, 1, ROD[0]); P.px(6, 8, VIT[0]); P.px(6, 9, VIT[0]); },
  up(P) { P.rect(7, 4, 2, 9, GRAS[2]); for (let i = 0; i < 4; i++) P.rect(4 + i, 7 - i, 8 - i * 2, 1, GRAS[1]); P.px(7, 4, GRAS[0]); },
  close(P) { for (let i = 0; i < 9; i++) { P.rect(3 + i, 3 + i, 2, 2, ROD[1]); P.rect(11 - i, 3 + i, 2, 2, ROD[1]); } P.rect(3, 3, 1, 1, ROD[0]); },
  check(P) { for (let i = 0; i < 4; i++) P.rect(2 + i, 7 + i, 2, 2, GRAS[1]); for (let i = 0; i < 7; i++) P.rect(6 + i, 10 - i, 2, 2, GRAS[1]); P.px(2, 7, GRAS[0]); },
  book(P) { P.rect(2, 3, 12, 10, TRA[2]); P.rect(3, 3, 5, 9, PAP[0]); P.rect(8, 3, 5, 9, PAP[1]); P.rect(7, 3, 2, 10, TRA[3]); for (let y = 5; y < 11; y += 2) { P.rect(4, y, 3, 1, PAP[3]); P.rect(9, y, 3, 1, PAP[3]); } P.rect(10, 11, 1, 4, ROD[1]); },
  trophy(P) { P.rect(4, 2, 8, 6, GUL[1]); P.rect(5, 8, 6, 1, GUL[2]); P.rect(7, 9, 2, 2, GUL[2]); P.rect(5, 11, 6, 2, TRA[3]); P.rect(5, 11, 6, 1, TRA[2]); P.rect(2, 3, 2, 3, GUL[2]); P.rect(12, 3, 2, 3, GUL[2]); P.rect(5, 2, 2, 5, GUL[0]); P.px(11, 7, GUL[3]); },
  key(P) { P.ellips(5, 6, 3, 3, GUL[1]); P.ellips(5, 6, 1, 1, TRA[4]); P.rect(7, 6, 7, 2, GUL[2]); P.rect(11, 8, 1, 3, GUL[2]); P.rect(13, 8, 1, 2, GUL[2]); P.px(4, 4, GUL[0]); },
  gift(P) { P.rect(2, 6, 12, 8, ROD[1]); P.rect(2, 6, 12, 1, ROD[0]); P.rect(7, 4, 2, 10, GUL[1]); P.rect(2, 9, 12, 1, GUL[1]); P.rect(4, 3, 3, 3, GUL[2]); P.rect(9, 3, 3, 3, GUL[2]); P.px(7, 4, GUL[0]); P.rect(2, 12, 12, 2, ROD[2]); },
  bell(P) { P.rect(5, 4, 6, 7, GUL[1]); P.rect(4, 8, 8, 3, GUL[1]); P.rect(3, 11, 10, 1, GUL[2]); P.rect(7, 2, 2, 2, GUL[2]); P.rect(7, 12, 2, 2, TRA[3]); P.rect(6, 5, 1, 5, GUL[0]); },
  star(P) { P.rect(7, 2, 2, 3, GUL[1]); P.rect(3, 5, 10, 2, GUL[1]); P.rect(5, 7, 6, 2, GUL[1]); P.rect(4, 9, 3, 2, GUL[1]); P.rect(9, 9, 3, 2, GUL[1]); P.rect(3, 11, 2, 2, GUL[2]); P.rect(11, 11, 2, 2, GUL[2]); P.px(7, 3, GUL[0]); P.rect(4, 5, 3, 1, GUL[0]); },
  heart(P) { P.rect(3, 4, 4, 5, ROD[1]); P.rect(9, 4, 4, 5, ROD[1]); P.rect(4, 9, 8, 2, ROD[1]); P.rect(6, 11, 4, 1, ROD[2]); P.rect(7, 12, 2, 1, ROD[2]); P.rect(6, 6, 4, 3, ROD[1]); P.rect(4, 4, 2, 2, ROD[0]); P.rect(12, 5, 1, 4, ROD[2]); },
  music(P) { P.rect(6, 3, 1, 8, K); P.rect(11, 2, 1, 8, K); P.rect(6, 2, 6, 2, TRA[3]); P.ellips(5, 11, 2, 2, TRA[3]); P.ellips(10, 10, 2, 2, TRA[3]); P.px(4, 10, TRA[1]); P.px(9, 9, TRA[1]); },
  sound(P) { P.rect(2, 6, 3, 4, STEN[2]); P.rect(5, 4, 2, 8, STEN[2]); P.rect(7, 2, 1, 12, STEN[2]); P.px(10, 6, STEN[3]); P.px(10, 9, STEN[3]); P.rect(11, 7, 1, 2, STEN[3]); P.rect(12, 4, 1, 8, STEN[3]); P.rect(3, 6, 1, 1, STEN[0]); },
  globe(P) { P.ellips(8, 8, 6, 6, VAT[2]); P.ellips(8, 8, 5, 5, VAT[1]); P.rect(5, 5, 3, 3, GRAS[2]); P.rect(9, 9, 3, 2, GRAS[2]); P.rect(4, 9, 2, 2, GRAS[3]); P.px(5, 4, VAT[0]); P.px(4, 5, VAT[0]); },
  plus(P) { P.rect(7, 3, 2, 10, GRAS[1]); P.rect(3, 7, 10, 2, GRAS[1]); P.px(7, 3, GRAS[0]); P.px(3, 7, GRAS[0]); },
  hammer(P) { for (let i = 0; i < 8; i++) P.rect(4 + i, 12 - i, 1, 1, TRA[2]); P.rect(9, 2, 5, 4, STEN[2]); P.rect(9, 2, 5, 1, STEN[1]); P.rect(13, 3, 1, 3, STEN[3]); },
  bed(P) { P.rect(2, 8, 12, 4, ROD[1]); P.rect(2, 8, 12, 1, ROD[0]); P.rect(2, 5, 4, 4, VIT[0]); P.rect(1, 4, 1, 10, TRA[3]); P.rect(14, 7, 1, 7, TRA[3]); P.rect(2, 12, 12, 1, TRA[2]); },
  risk(P) { for (let i = 0; i < 9; i++) { P.px(3 + i, 3 + i, STEN[1]); P.px(12 - i, 3 + i, STEN[1]); P.px(4 + i, 3 + i, STEN[2]); P.px(11 - i, 3 + i, STEN[2]); } P.rect(2, 11, 3, 3, TRA[3]); P.rect(11, 11, 3, 3, TRA[3]); },
  back(P) { P.rect(5, 7, 9, 2, TRA[2]); for (let i = 0; i < 4; i++) P.rect(5 - i, 7 - i, 1, 2 + i * 2, TRA[2]); P.px(2, 7, TRA[1]); },
  crown(P) { P.rect(3, 6, 10, 6, GUL[1]); P.rect(3, 4, 2, 2, GUL[1]); P.rect(7, 3, 2, 3, GUL[1]); P.rect(11, 4, 2, 2, GUL[1]); P.rect(3, 10, 10, 2, GUL[2]); P.px(8, 8, ROD[1]); P.px(5, 8, KRI[1]); P.px(11, 8, KRI[1]); P.rect(4, 6, 2, 1, GUL[0]); },
  share(P) { P.rect(3, 7, 10, 7, KRI[1]); P.rect(3, 7, 10, 1, KRI[0]); P.rect(7, 2, 2, 8, TRA[3]); for (let i = 0; i < 3; i++) P.rect(5 + i, 4 - i, 6 - i * 2, 1, TRA[3]); },
  eye(P) { P.ellips(8, 8, 6, 4, VIT[0]); P.rect(2, 8, 13, 1, VIT[1]); P.ellips(8, 8, 3, 3, KRI[2]); P.ellips(8, 8, 1, 1, K); P.px(7, 6, VIT[0]); P.rect(3, 4, 10, 1, TRA[3]); P.px(2, 5, TRA[3]); P.px(13, 5, TRA[3]); },
  star2(P) { ICON.star(P); },
  // klassikoner
  helm(P) { P.rect(3, 3, 10, 9, STEN[1]); P.rect(4, 2, 8, 1, STEN[1]); P.rect(3, 8, 10, 1, K); P.rect(4, 3, 3, 4, STEN[0]); P.rect(12, 4, 1, 8, STEN[2]); P.rect(7, 0, 2, 3, ROD[1]); P.rect(3, 12, 10, 1, STEN[2]); },
  hat(P) { P.rect(1, 11, 14, 2, LILA[2]); P.rect(4, 7, 8, 4, LILA[2]); P.rect(5, 4, 5, 3, LILA[2]); P.rect(7, 2, 3, 2, LILA[2]); P.rect(9, 1, 3, 1, LILA[2]); P.rect(5, 7, 2, 3, LILA[1]); P.rect(8, 8, 2, 2, GUL[1]); P.rect(4, 10, 8, 1, ROD[1]); },
  hood(P) { P.rect(3, 3, 10, 11, GRAS[3]); P.rect(4, 2, 8, 1, GRAS[3]); P.rect(12, 1, 2, 2, GRAS[3]); P.rect(5, 6, 6, 6, C.hud[0][1]); P.rect(5, 6, 6, 1, GRAS[4]); P.px(6, 8, K); P.px(9, 8, K); P.rect(4, 3, 2, 3, GRAS[2]); },
  bow(P) { for (let y = 2; y <= 13; y++) P.px(5 + (y > 4 && y < 11 ? 2 : y > 3 && y < 12 ? 1 : 0), y, TRA[2]); P.rect(5, 2, 1, 12, VIT[1]); P.linje(4, 8, 13, 8, TRA[3]); P.rect(12, 7, 2, 3, ROD[1]); },
  shell(P) { P.ellips(8, 8, 6, 5, GUL[1]); P.rect(6, 12, 4, 2, GUL[2]); for (let i = -2; i <= 2; i++) P.linje(8, 12, 8 + i * 2, 4, GUL[2]); P.px(5, 5, GUL[0]); },
  anvil(P) { P.rect(2, 5, 12, 3, STEN[2]); P.rect(2, 5, 12, 1, STEN[1]); P.rect(5, 8, 6, 3, STEN[3]); P.rect(3, 11, 10, 2, STEN[3]); P.rect(13, 6, 2, 1, STEN[2]); P.rect(6, 2, 4, 2, GLOD[1]); P.px(7, 1, GLOD[0]); },
  // 1.1
  harp(P) { P.rect(3, 2, 2, 12, GUL[2]); P.rect(3, 2, 9, 2, GUL[1]); P.rect(11, 3, 2, 3, GUL[1]); P.linje(12, 5, 6, 13, GUL[2]); P.rect(3, 12, 5, 2, GUL[2]); for (let x = 5; x <= 9; x += 2) P.rect(x, 4, 1, 8 - (x - 5), VIT[0]); P.px(3, 2, GUL[0]); },
  snow(P) { const c = BLA[0]; P.rect(7, 1, 2, 14, c); P.rect(1, 7, 14, 2, c); for (let i = 0; i < 5; i++) { P.rect(3 + i, 3 + i, 2, 2, c); P.rect(11 - i, 3 + i, 2, 2, c); } P.rect(5, 2, 1, 2, c); P.rect(10, 2, 1, 2, c); P.rect(5, 12, 1, 2, c); P.rect(10, 12, 1, 2, c); P.rect(7, 7, 2, 2, VIT[0]); P.px(7, 1, VIT[0]); },
  lantern(P) { P.rect(6, 1, 4, 1, STEN[3]); P.rect(7, 2, 2, 1, STEN[3]); P.rect(4, 3, 8, 2, ROD[2]); P.rect(4, 5, 8, 7, GUL[1]); P.rect(5, 6, 3, 5, GUL[0]); P.rect(4, 5, 1, 7, ROD[1]); P.rect(11, 5, 1, 7, ROD[2]); P.rect(4, 12, 8, 2, ROD[2]); P.rect(7, 14, 2, 1, GUL[2]); },
  curio(P) { P.rect(2, 12, 12, 2, TRA[2]); P.rect(2, 12, 12, 1, TRA[1]); P.ellips(5, 9, 2, 3, KRI[1]); P.px(4, 7, KRI[0]); P.rect(9, 6, 4, 6, GUL[1]); P.rect(10, 5, 2, 1, GUL[2]); P.px(9, 6, GUL[0]); P.rect(7, 3, 2, 3, ROD[1]); P.px(7, 3, ROD[0]); },
  banner(P) { P.rect(3, 1, 10, 1, TRA[3]); P.rect(4, 2, 8, 9, ROD[1]); P.rect(4, 2, 2, 9, ROD[0]); P.rect(10, 2, 2, 9, ROD[2]); for (let i = 0; i < 3; i++) { P.rect(4 + i, 11 + i, 3 - i, 1, ROD[1]); P.rect(9 + i, 11 + i, 3 - i, 1, ROD[2]); } P.rect(7, 5, 2, 3, GUL[1]); P.px(7, 5, GUL[0]); },
  paw(P) { P.ellips(8, 10, 4, 3, TRA[2]); P.ellips(8, 9, 3, 2, TRA[1]); for (const [x, y] of [[3, 5], [6, 3], [10, 3], [13, 5]]) { P.ellips(x, y, 1.5, 1.5, TRA[2]); P.px(x, y - 1, TRA[1]); } },
  medal(P) { P.rect(5, 1, 2, 6, ROD[1]); P.rect(9, 1, 2, 6, BLA[2]); P.ellips(8, 10, 5, 5, GUL[2]); P.ellips(8, 10, 4, 4, GUL[1]); P.rect(7, 8, 2, 5, GUL[2]); P.rect(6, 9, 4, 1, GUL[2]); P.px(6, 8, GUL[0]); P.px(5, 9, GUL[0]); },
  tasks(P) { P.rect(3, 2, 10, 12, PAP[1]); P.rect(3, 2, 10, 1, PAP[0]); P.rect(12, 3, 1, 11, PAP[3]); for (let i = 0; i < 3; i++) { P.rect(5, 4 + i * 3, 2, 2, i < 2 ? GRAS[2] : PAP[3]); P.rect(8, 5 + i * 3, 4, 1, PAP[4]); } P.rect(2, 1, 12, 2, TRA[2]); P.rect(2, 13, 12, 2, TRA[2]); },
  // ---- Dawnkeep: strid, utrustning och borgen
  ether(P) { P.rect(6, 2, 4, 3, TRA[2]); P.rect(5, 5, 6, 2, BLA[0]); P.ellips(8, 10, 5, 4, BLA[2]); P.ellips(7, 9, 3, 2, BLA[1]); P.px(5, 8, VIT[0]); P.rect(6, 1, 4, 1, TRA[3]); },
  feather(P) { for (let i = 0; i < 11; i++) { P.rect(4 + Math.round(i * 0.6), 13 - i, 5 - Math.abs(i - 5) / 2, 1, i < 3 ? ROD[2] : ROD[1]); } P.linje(3, 15, 11, 2, GUL[1]); P.px(10, 3, GUL[0]); P.px(6, 7, ROD[0]); P.px(8, 5, GUL[0]); },
  ring(P) { for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) { const o = x * x / 30 + y * y / 20, i = x * x / 10 + y * y / 5; if (o <= 1 && i > 1) P.px(8 + x, 10 + y, y < 0 ? GUL[1] : GUL[2]); } P.rect(6, 3, 4, 4, ROD[1]); P.px(6, 3, ROD[0]); P.rect(7, 6, 2, 1, GUL[1]); },
  boots(P) { P.rect(4, 3, 5, 9, TRA[2]); P.rect(4, 3, 2, 9, TRA[1]); P.rect(4, 11, 9, 3, TRA[3]); P.rect(4, 11, 9, 1, TRA[2]); P.rect(3, 3, 7, 2, TRA[1]); P.px(10, 6, VIT[1]); P.px(11, 5, VIT[0]); },
  amulet(P) { P.linje(3, 2, 8, 8, GUL[2]); P.linje(13, 2, 8, 8, GUL[2]); P.ellips(8, 10, 4, 4, GUL[2]); P.ellips(8, 10, 3, 3, BLA[1]); P.px(7, 9, VIT[0]); },
  pendant(P) { P.linje(4, 2, 8, 7, STEN[1]); P.linje(12, 2, 8, 7, STEN[1]); for (let y = 0; y < 7; y++) P.rect(8 - (3 - Math.abs(y - 3)), 8 + y, (3 - Math.abs(y - 3)) * 2 + 1, 1, y < 3 ? LILA[1] : LILA[2]); P.px(7, 10, VIT[0]); },
  dawnstone(P) { for (let y = 0; y < 11; y++) { const w = 5 - Math.abs(y - 5); P.rect(8 - w, 3 + y, w * 2 + 1, 1, y < 5 ? 0xffd6c8 : 0xf4a49a); } P.px(7, 6, VIT[0]); P.px(6, 7, VIT[0]); P.px(2, 4, GUL[0]); P.px(13, 11, GUL[0]); },
  fire(P) { P.ellips(8, 10, 5, 5, GLOD[2]); P.ellips(8, 9, 4, 5, GLOD[1]); P.ellips(8, 10, 2, 3, GUL[1]); P.rect(7, 2, 2, 4, GLOD[1]); P.px(5, 4, GLOD[2]); P.px(11, 5, GLOD[1]); P.px(8, 11, GUL[0]); },
  frost(P) { for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (let i = -6; i <= 6; i++) P.px(8 + dx * i, 8 + dy * i, Math.abs(i) > 4 ? BLA[0] : 0x9ad4ff); P.rect(7, 7, 3, 3, VIT[0]); },
  spark(P) { const pts = [[10, 1], [5, 8], [8, 8], [5, 15], [12, 6], [9, 6], [11, 1]]; for (let i = 0; i < pts.length - 1; i++) { P.linje(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], GUL[1]); P.linje(pts[i][0] + 1, pts[i][1], pts[i + 1][0] + 1, pts[i + 1][1], GUL[0]); } },
  sun(P) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.linje(8 + Math.round(Math.cos(a) * 5), 8 + Math.round(Math.sin(a) * 5), 8 + Math.round(Math.cos(a) * 7), 8 + Math.round(Math.sin(a) * 7), GUL[2]); } P.ellips(8, 8, 4, 4, GUL[1]); P.ellips(7, 7, 2, 2, GUL[0]); },
  skull(P) { P.ellips(8, 7, 5, 5, VIT[0]); P.rect(5, 10, 7, 4, VIT[1]); P.rect(5, 6, 2, 3, K); P.rect(9, 6, 2, 3, K); P.px(8, 10, K); for (let i = 0; i < 3; i++) P.px(6 + i * 2, 13, K); },
  shield(P) { P.rect(3, 2, 10, 8, STEN[1]); P.rect(4, 10, 8, 2, STEN[1]); P.rect(5, 12, 6, 1, STEN[2]); P.rect(6, 13, 4, 1, STEN[2]); P.rect(3, 2, 3, 8, STEN[0]); P.rect(7, 4, 2, 7, ROD[1]); P.rect(5, 6, 6, 2, ROD[1]); },
  wand(P) { P.linje(3, 14, 10, 5, TRA[2]); P.linje(4, 14, 11, 5, TRA[3]); P.ellips(11, 4, 2, 2, LILA[1]); P.px(11, 3, VIT[0]); P.px(14, 2, GUL[0]); P.px(8, 2, GUL[0]); P.px(14, 7, GUL[1]); },
  keep(P) { P.rect(2, 6, 12, 9, STEN[1]); P.rect(2, 6, 3, 9, STEN[0]); for (let i = 0; i < 4; i++) P.rect(2 + i * 3, 4, 2, 2, STEN[1]); P.rect(6, 10, 4, 5, TRA[3]); P.rect(7, 1, 1, 5, TRA[3]); P.rect(8, 1, 4, 3, ROD[1]); },
  forge(P) { P.rect(2, 9, 12, 3, STEN[2]); P.rect(4, 12, 3, 3, STEN[3]); P.rect(9, 12, 3, 3, STEN[3]); P.rect(1, 7, 14, 3, STEN[1]); P.rect(1, 7, 14, 1, STEN[0]); P.rect(9, 3, 5, 3, TRA[2]); P.linje(8, 5, 4, 8, TRA[3]); P.px(3, 4, GLOD[1]); P.px(5, 3, GUL[0]); },
  chapel(P) { P.rect(3, 7, 10, 8, VIT[1]); P.rect(3, 7, 3, 8, VIT[0]); for (let i = 0; i < 4; i++) P.rect(8 - i, 3 + i, i * 2 + 1, 1, ROD[2]); P.rect(2, 7, 12, 1, ROD[2]); P.rect(7, 0, 1, 4, GUL[1]); P.rect(6, 1, 3, 1, GUL[1]); P.rect(7, 10, 2, 5, TRA[3]); },
  yard(P) { P.rect(7, 6, 2, 9, TRA[2]); P.rect(4, 7, 8, 2, TRA[2]); P.ellips(8, 4, 2, 2, PAP[1]); P.rect(5, 9, 6, 5, PAP[2]); P.rect(5, 9, 6, 1, PAP[1]); P.linje(12, 2, 13, 14, STEN[1]); P.rect(11, 9, 4, 1, TRA[3]); },
  auto(P) { P.ellips(8, 8, 6, 6, KRI[2]); P.ellips(8, 8, 4, 4, KRI[1]); P.rect(6, 5, 2, 6, VIT[0]); P.rect(8, 6, 2, 1, VIT[0]); P.rect(10, 7, 1, 2, VIT[0]); P.rect(8, 9, 2, 1, VIT[0]); },
  fast(P) { for (const x of [3, 8]) for (let y = 0; y < 9; y++) P.rect(x, 4 + y, 5 - Math.abs(y - 4), 1, GUL[1]); P.px(3, 4, GUL[0]); P.px(8, 4, GUL[0]); },
  news(P) { P.rect(2, 3, 12, 10, ROD[1]); P.rect(2, 3, 12, 1, ROD[0]); P.rect(2, 12, 12, 1, ROD[2]); for (const [x, y] of [[4, 6], [8, 6], [11, 6]]) P.rect(x, y, 2, 4, VIT[0]); P.rect(6, 6, 1, 4, VIT[0]); P.px(5, 7, VIT[0]); P.rect(9, 9, 2, 1, VIT[0]); },
};
export const CLS_ICON = { knight: 'helm', witch: 'hat', thief: 'hood', archer: 'bow', priest: 'shell', smith: 'anvil', skald: 'harp' };
export const SLOT_ICON = { w: 'sword', a: 'armor', t: 'charm' };
export function icon(c, name, x, y, o = {}) {
  const f = ICON[name];
  if (!f) return;
  const im = spr('i:' + name, 16, 16, f);
  if (o.alpha != null) { c.save(); c.globalAlpha = o.alpha; c.drawImage(im, Math.round(x), Math.round(y)); c.restore(); }
  else c.drawImage(im, Math.round(x), Math.round(y));
}

// ======================================================================= SAKER I SALEN
// lapp på tavlan (12×12), guld = veckouppdrag
export function noteSpr(seed, gold) {
  return spr(`n:${seed % 5}:${gold ? 1 : 0}`, 14, 14, (P) => {
    const tilt = seed % 3 - 1;
    P.rect(2, 3, 10, 9, gold ? GUL[0] : PAP[1]); P.rect(2, 3, 10, 1, gold ? 0xfff8d0 : PAP[0]); P.rect(11, 4, 1, 8, gold ? GUL[2] : PAP[3]);
    P.rect(2, 11, 10, 1, gold ? GUL[2] : PAP[2]);
    for (let y = 5; y < 11; y += 2) P.rect(4, y + (tilt > 0 && y > 7 ? 0 : 0), 5 + ((seed >> y) & 1), 1, PAP[4]);
    P.rect(6, 1, 2, 3, ROD[1]); P.px(6, 1, ROD[0]);
  });
}
// kistan när en grupp kommit hem (öppen = med glitter)
export function chestSpr(open) {
  return spr(`c:${open ? 1 : 0}`, 22, 18, (P) => {
    P.rect(2, 8, 18, 9, TRA[2]); P.rect(2, 8, 18, 1, TRA[1]); P.rect(2, 15, 18, 2, TRA[3]);
    P.rect(5, 8, 2, 9, STEN[2]); P.rect(15, 8, 2, 9, STEN[2]);
    if (open) { P.rect(2, 1, 18, 5, TRA[3]); P.rect(3, 2, 16, 3, TRA[4]); P.rect(4, 6, 14, 2, GUL[1]); P.px(6, 6, GUL[0]); P.px(11, 5, GUL[0]); P.rect(9, 4, 3, 2, GUL[1]); }
    else { P.rect(2, 3, 18, 5, TRA[1]); P.rect(3, 2, 16, 1, TRA[1]); P.rect(3, 3, 8, 1, TRA[0]); P.rect(5, 2, 2, 6, STEN[2]); P.rect(15, 2, 2, 6, STEN[2]); P.rect(9, 6, 4, 4, GUL[1]); P.px(9, 6, GUL[0]); P.px(10, 8, TRA[4]); }
  });
}
// troféer på hyllan, en per uppdragstyp (10×12)
export function trophySpr(kind) {
  return spr('t:' + kind, 12, 13, (P) => {
    switch (kind) {
      case 'beast': P.linje(2, 2, 5, 8, TRA[1]); P.linje(9, 2, 6, 8, TRA[1]); P.px(2, 4, TRA[1]); P.px(9, 4, TRA[1]); P.rect(3, 8, 6, 4, TRA[3]); P.rect(3, 8, 6, 1, TRA[2]); break;
      case 'ghost': P.rect(4, 1, 4, 1, STEN[3]); P.rect(3, 2, 6, 9, GUL[1]); P.rect(3, 2, 6, 1, STEN[3]); P.rect(3, 10, 6, 1, STEN[3]); P.rect(5, 4, 2, 4, GUL[0]); P.rect(2, 11, 8, 1, STEN[3]); break;
      case 'sneak': P.ellips(4, 4, 3, 3, GUL[1]); P.ellips(4, 4, 1, 1, TRA[4]); P.rect(6, 4, 4, 2, GUL[2]); P.rect(8, 6, 1, 3, GUL[2]); P.rect(2, 10, 8, 2, TRA[3]); break;
      case 'hunt': P.linje(3, 10, 8, 1, ROD[1]); P.linje(4, 10, 9, 1, ROD[2]); P.px(5, 6, ROD[0]); P.rect(2, 10, 8, 2, TRA[3]); break;
      case 'sea': P.ellips(6, 6, 4, 4, ROD[0]); for (let i = -2; i <= 2; i++) P.linje(6, 10, 6 + i * 2, 3, ROD[1]); P.rect(2, 10, 8, 2, TRA[3]); break;
      case 'fire': P.ellips(6, 6, 3, 5, GLOD[0]); P.px(5, 4, GLOD[2]); P.px(7, 7, GLOD[2]); P.px(4, 8, GLOD[2]); P.px(5, 2, VIT[0]); P.rect(2, 11, 8, 1, TRA[3]); break;
      case 'escort': P.rect(3, 1, 6, 5, GUL[1]); P.rect(4, 6, 4, 1, GUL[2]); P.rect(5, 7, 2, 2, GUL[2]); P.rect(3, 9, 6, 2, TRA[3]); P.rect(4, 1, 2, 4, GUL[0]); break;
      case 'fetch': P.ellips(6, 6, 4, 4, GUL[2]); P.ellips(6, 6, 2, 2, -1); P.rect(5, 1, 2, 2, KRI[1]); P.px(4, 4, GUL[0]); P.rect(2, 11, 8, 1, TRA[3]); break;
      default: P.rect(3, 3, 6, 6, GUL[1]);
    }
  });
}
// elden i spisen, tre bilder
export function fireSpr(fr) {
  return spr('f:' + fr, 22, 18, (P) => {
    const r = A.rng(fr * 31 + 7);
    P.rect(3, 14, 16, 3, TRA[3]); P.rect(3, 14, 16, 1, TRA[2]); P.rect(5, 13, 12, 1, TRA[4]);
    for (let x = 4; x < 18; x++) {
      const h = 4 + Math.round(6 * Math.sin((x - 3) / 14 * Math.PI) + r() * 3);
      for (let y = 0; y < h; y++) P.px(x, 13 - y, y > h - 3 ? GLOD[0] : y > h - 6 ? GLOD[1] : GLOD[2]);
      if (r() < 0.3) P.px(x, 12 - h, GUL[0]);
    }
    for (let x = 8; x < 14; x++) for (let y = 0; y < 3; y++) P.px(x, 12 - y, GUL[0]);
  }, false);
}

// ======================================================================= GILLESALEN (bakgrund)
export const HALL_H = 150;
// spisen, tavlan, dörren och hyllan: x-positioner i salen för bredden w
export function hallLayout(w) {
  const bw = Math.min(104, Math.round(w * 0.44));
  return { w, h: HALL_H, fire: { x: 6, y: 44, w: 50, h: 51 }, board: { x: Math.round(w / 2 - bw / 2) + 4, y: 14, w: bw, h: 64 }, door: { x: w - 46, y: 42, w: 36, h: 53 }, shelf: { x: w - 58, y: 26, w: 52 }, mantel: { x: 4, y: 38, w: 54 }, floor: 95 };
}
export function hallBg(w) {
  return spr('hall:' + w, w, HALL_H, (P) => {
    const L = hallLayout(w);
    // stenvägg
    for (let y = 0; y < 72; y++) for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 7), off = (row % 2) * 7, bx = (x + off) % 14, by = y % 7;
      const n = A.hash(Math.floor((x + off) / 14), row, 3);
      let col = n < 0.33 ? STEN[1] : n < 0.66 ? 0xa89c8c : STEN[2];
      if (by === 0 || bx === 0) col = STEN[3]; else if (by === 1 || bx === 1) col = A.mix(col, STEN[0], 0.45); else if (by === 6) col = A.mix(col, STEN[3], 0.4);
      P.px(x, y, A.mix(col, 0x8a6a50, 0.18));
    }
    // takbjälkar
    P.rect(0, 0, w, 6, TRA[3]); P.rect(0, 0, w, 1, TRA[2]); P.rect(0, 5, w, 1, TRA[4]);
    for (let x = 10; x < w; x += 48) { P.rect(x, 6, 6, 4, TRA[3]); P.rect(x, 6, 6, 1, TRA[2]); P.rect(x, 9, 6, 1, TRA[4]); }
    // träpanel
    for (let y = 72; y < L.floor; y++) for (let x = 0; x < w; x++) {
      let col = (x % 12 === 0) ? TRA[4] : (x % 12 === 1) ? TRA[1] : TRA[2];
      if (y === 72) col = TRA[1]; else if (y === 73) col = TRA[3]; else if (y > L.floor - 3) col = TRA[4];
      P.px(x, y, col);
    }
    // golvplankor
    for (let y = L.floor; y < HALL_H; y++) for (let x = 0; x < w; x++) {
      const row = Math.floor((y - L.floor) / 6), seam = (y - L.floor) % 6 === 0, off = (row * 23) % 40;
      let col = seam ? JORD[3] : ((x + off) % 40 === 0) ? JORD[3] : A.hash(Math.floor((x + off) / 40), row, 9) < 0.5 ? TRA[1] : 0xbe8650;
      if ((y - L.floor) % 6 === 1 && !seam) col = A.mix(col, TRA[0], 0.4);
      P.px(x, y, col);
    }
    P.rect(0, L.floor, w, 1, TRA[4]);
    // spisen: stenvalv, eldstad, kappa
    const F = L.fire;
    P.rect(F.x, F.y, F.w, F.h, STEN[2]); P.rect(F.x, F.y, F.w, 2, STEN[1]); P.rect(F.x, F.y, 2, F.h, STEN[1]); P.rect(F.x + F.w - 2, F.y, 2, F.h, STEN[3]);
    for (let y = F.y + 3; y < F.y + F.h; y += 6) for (let x = F.x + 2 + ((y / 6) % 2) * 4; x < F.x + F.w - 2; x += 9) P.rect(x, y, 1, 5, STEN[3]);
    P.rect(F.x + 9, F.y + 14, F.w - 18, F.h - 14, PLUM[2]); P.ellips(F.x + F.w / 2, F.y + 15, (F.w - 18) / 2, 6, PLUM[2]);
    P.rect(F.x + 10, F.y + F.h - 4, F.w - 20, 4, 0x1e1418);
    P.rect(F.x - 2, F.y - 6, F.w + 4, 5, TRA[2]); P.rect(F.x - 2, F.y - 6, F.w + 4, 1, TRA[1]); P.rect(F.x - 2, F.y - 2, F.w + 4, 1, TRA[4]);
    // fanan över spisen: krickblå med björnbärsgren och port
    const bx = F.x + 12, by = 10;
    P.rect(bx - 2, by - 2, 30, 2, TRA[3]);
    P.rect(bx, by, 26, 22, KRI[2]); P.rect(bx, by, 2, 22, KRI[1]); P.rect(bx + 24, by, 2, 22, KRI[3]);
    for (let i = 0; i < 6; i++) { P.px(bx + i, by + 22 + i, KRI[2]); P.px(bx + 25 - i, by + 22 + i, KRI[2]); P.rect(bx + i, by + 22, 26 - i * 2, i ? 1 : 1, KRI[2]); }
    for (let i = 0; i < 6; i++) P.rect(bx + i + 1, by + 22 + i, 24 - i * 2, 1, KRI[2]);
    P.rect(bx + 8, by + 6, 10, 12, GLOD[2]); P.rect(bx + 9, by + 5, 8, 1, GLOD[2]); P.rect(bx + 11, by + 10, 4, 8, KRI[3]); P.rect(bx + 10, by + 6, 2, 2, GLOD[1]);
    P.ellips(bx + 7, by + 5, 2, 2, LILA[2]); P.ellips(bx + 19, by + 5, 2, 2, LILA[2]); P.px(bx + 6, by + 4, LILA[0]); P.px(bx + 18, by + 4, LILA[0]); P.rect(bx + 4, by + 3, 18, 1, GRAS[3]);
    // tavlan: träram och korkbakgrund
    const B = L.board;
    P.rect(B.x, B.y, B.w, B.h, TRA[3]); P.rect(B.x, B.y, B.w, 1, TRA[1]); P.rect(B.x, B.y, 1, B.h, TRA[1]); P.rect(B.x + B.w - 1, B.y, 1, B.h, TRA[4]); P.rect(B.x, B.y + B.h - 1, B.w, 1, TRA[4]);
    for (let y = B.y + 3; y < B.y + B.h - 3; y++) for (let x = B.x + 3; x < B.x + B.w - 3; x++) P.px(x, y, A.hash(x, y, 5) < 0.12 ? JORD[2] : A.hash(x, y, 6) < 0.1 ? JORD[0] : JORD[1]);
    P.rect(B.x + 3, B.y + 3, B.w - 6, 1, JORD[2]);
    P.rect(B.x + B.w / 2 - 22, B.y - 9, 44, 9, TRA[2]); P.rect(B.x + B.w / 2 - 22, B.y - 9, 44, 1, TRA[1]); P.rect(B.x + B.w / 2 - 22, B.y - 1, 44, 1, TRA[4]);
    P.rect(B.x + 8, B.y + B.h, 3, HALL_H - B.y - B.h - 52, TRA[4]); P.rect(B.x + B.w - 11, B.y + B.h, 3, HALL_H - B.y - B.h - 52, TRA[4]);
    // dörren med järnband
    const D = L.door;
    P.rect(D.x - 3, D.y - 3, D.w + 6, D.h + 3, STEN[3]); P.rect(D.x - 3, D.y - 3, D.w + 6, 1, STEN[1]);
    P.ellips(D.x + D.w / 2, D.y + 6, D.w / 2, 8, TRA[2]); P.rect(D.x, D.y + 6, D.w, D.h - 6, TRA[2]);
    for (let x = D.x + 5; x < D.x + D.w; x += 6) P.rect(x, D.y, 1, D.h, TRA[3]);
    P.rect(D.x, D.y + 14, D.w, 2, STEN[3]); P.rect(D.x, D.y + 38, D.w, 2, STEN[3]); P.rect(D.x, D.y + 14, D.w, 1, STEN[2]);
    P.ellips(D.x + D.w - 8, D.y + 28, 2, 2, GUL[2]); P.px(D.x + D.w - 9, D.y + 27, GUL[0]);
    // hyllan över dörren och lyktor
    const S = L.shelf;
    P.rect(S.x, S.y, S.w, 3, TRA[2]); P.rect(S.x, S.y, S.w, 1, TRA[1]); P.rect(S.x + 3, S.y + 3, 2, 4, TRA[3]); P.rect(S.x + S.w - 5, S.y + 3, 2, 4, TRA[3]);
    for (const lx of [F.x + F.w + 6, D.x - 12]) { P.rect(lx, 46, 6, 8, GUL[1]); P.rect(lx, 45, 6, 1, K); P.rect(lx + 2, 42, 2, 3, STEN[3]); P.rect(lx + 1, 47, 2, 4, GUL[0]); P.rect(lx, 54, 6, 1, STEN[3]); }
    P.kontur(0, 0, w, HALL_H);
  }, false);
}
// bord med pallar och muggar (ritas ovanpå, framför hjältarna)
export function tableSpr() {
  return spr('table', 44, 20, (P) => {
    P.rect(2, 4, 40, 4, TRA[1]); P.rect(2, 4, 40, 1, TRA[0]); P.rect(2, 8, 40, 2, TRA[3]);
    P.rect(5, 10, 3, 9, TRA[3]); P.rect(36, 10, 3, 9, TRA[3]);
    P.rect(10, 0, 4, 4, STEN[1]); P.rect(10, 0, 4, 1, VIT[0]); P.rect(14, 1, 1, 2, STEN[2]);
    P.rect(28, 1, 4, 3, TRA[2]); P.rect(28, 0, 4, 1, GUL[0]); P.rect(32, 2, 1, 2, TRA[3]);
    P.rect(19, 2, 6, 2, GUL[1]); P.px(20, 2, GUL[0]);
  });
}

// ======================================================================= KARTAN
export const MAP_H = 240;
// områdenas mittpunkter och platser i normaliserade koordinater (0–1)
export const MAP_REG = {
  vale: { c: [0.42, 0.72], spots: [[0.22, 0.8], [0.6, 0.86], [0.3, 0.62], [0.55, 0.66], [0.18, 0.9], [0.68, 0.76]] },
  mist: { c: [0.2, 0.32], spots: [[0.12, 0.22], [0.28, 0.18], [0.16, 0.44], [0.32, 0.36], [0.08, 0.34], [0.36, 0.26]] },
  salt: { c: [0.8, 0.66], spots: [[0.84, 0.48], [0.9, 0.62], [0.82, 0.8], [0.74, 0.92], [0.92, 0.38], [0.78, 0.56]] },
  ash: { c: [0.68, 0.22], spots: [[0.56, 0.14], [0.7, 0.1], [0.84, 0.2], [0.62, 0.3], [0.5, 0.24], [0.78, 0.32]] },
  // 1.1: Frostfjällen har en egen kartsida (frostMapBg); på huvudkartan går grupperna till norra passet
  frost: { c: [0.5, 0.42], spots: [[0.24, 0.3], [0.5, 0.18], [0.78, 0.26], [0.3, 0.58], [0.7, 0.56], [0.52, 0.72], [0.16, 0.76], [0.84, 0.78]] },
};
export const TOWN = [0.46, 0.5];
export const FROST_GATE = [0.45, 0.07];      // norra passet på huvudkartan
export const FROST_ENTRY = [0.5, 0.97];      // där passet kommer in på Frostfjällens karta
export function mapBg(w) {
  return spr('map:' + w, w, MAP_H, (P) => {
    const H = MAP_H, X = (f) => Math.round(f * w), Y = (f) => Math.round(f * H);
    // pergament med mörkare kant i steg
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, H - 1 - y);
      let col = e < 2 ? PAP[3] : e < 5 ? PAP[2] : A.hash(x >> 3, y >> 3, 1) < 0.04 ? PAP[0] : PAP[1];
      if (e >= 5 && e < 8 && A.bayer(x, y) < 0.3) col = PAP[2];
      P.px(x, y, col);
    }
    // havet (Saltkusten) längs höger kant
    for (let y = 0; y < H; y++) { const edge = X(0.88 - 0.12 * Math.sin(y / H * 3.2) + (y > H * 0.5 ? -0.08 : 0)); for (let x = edge; x < w - 3; x++) { const col = x === edge ? 0xe8dcc0 : x === edge + 1 ? VAT[0] : (x + y * 3) % 19 === 0 ? VAT[0] : VAT[1]; P.px(x, y, col); } }
    for (let i = 0; i < 18; i++) { const x = X(0.9 + R(i, 1) * 0.08), y = Y(0.1 + R(i, 2) * 0.85); P.rect(x, y, 3, 1, VAT[0]); }
    // fälten i Björnbärsdalen
    for (let i = 0; i < 16; i++) {
      const x = X(0.12 + (i % 4) * 0.13 + R(i, 3) * 0.02), y = Y(0.6 + Math.floor(i / 4) * 0.08), fw = X(0.11), fh = Y(0.06);
      const col = [GRAS[1], GUL[1], GRAS[2], 0xd8c070][(i * 7) % 4];
      P.rect(x, y, fw, fh, col); P.rect(x, y, fw, 1, A.mix(col, 0xffffff, 0.3));
      for (let yy = y + 2; yy < y + fh; yy += 3) P.rect(x + 1, yy, fw - 2, 1, A.mix(col, 0x000000, 0.12));
    }
    // Dimskogen: täta trädkronor
    for (let i = 0; i < 46; i++) {
      const x = X(0.04 + R(i, 4) * 0.4), y = Y(0.08 + R(i, 5) * 0.42);
      P.rect(x, y + 4, 2, 3, TRA[3]); P.ellips(x + 1, y + 1, 4, 4, GRAS[3]); P.ellips(x, y, 3, 3, GRAS[2]); P.px(x - 1, y - 2, GRAS[1]);
    }
    for (let i = 0; i < 9; i++) { const x = X(0.06 + R(i, 6) * 0.34), y = Y(0.12 + R(i, 7) * 0.36); for (let k = 0; k < 14; k++) P.px(x + k, y + (k % 3 === 0 ? 1 : 0), VIT[0], 0.6); }
    // Askbergen: berg med glöd
    for (let i = 0; i < 9; i++) {
      const cx = X(0.48 + (i % 5) * 0.09 + R(i, 8) * 0.03), base = Y(0.3 + Math.floor(i / 5) * 0.1), h = 16 + Math.round(R(i, 9) * 14);
      for (let y = 0; y < h; y++) { const hw = Math.round(y * 0.85); for (let x = -hw; x <= hw; x++) P.px(cx + x, base - h + y, x < 0 ? (y < 4 ? STEN[0] : STEN[2]) : x === 0 ? STEN[3] : STEN[3]); }
      if (i % 3 === 0) { P.rect(cx - 1, base - h, 3, 2, GLOD[1]); P.px(cx, base - h - 1, GUL[0]); P.px(cx + 1, base - h - 4, STEN[1]); P.px(cx, base - h - 6, STEN[1]); }
    }
    // stigar från staden
    const road = (a, b) => { const n = 40; for (let i = 0; i <= n; i += 2) { const t = i / n, x = X(a[0] + (b[0] - a[0]) * t + Math.sin(t * 6) * 0.015), y = Y(a[1] + (b[1] - a[1]) * t); P.rect(x, y, 2, 1, TRA[3]); } };
    for (const [k, r] of Object.entries(MAP_REG)) if (k !== 'frost') road(TOWN, r.c);
    road(TOWN, FROST_GATE);
    // norra passet: snöig klyfta med en skylt (1.1)
    { const gx = X(FROST_GATE[0]), gy = Y(FROST_GATE[1]);
      for (let y = 0; y < 12; y++) { const hw = 10 - Math.floor(y / 2); P.rect(gx - hw - 6, gy - 8 + y, 6, 1, y < 3 ? VIT[0] : STEN[2]); P.rect(gx + hw, gy - 8 + y, 6, 1, y < 3 ? VIT[0] : STEN[3]); }
      P.rect(gx - 4, gy - 6, 8, 8, VIT[1]); P.rect(gx - 4, gy - 6, 8, 1, VIT[0]);
      P.rect(gx + 8, gy - 2, 1, 9, TRA[3]); P.rect(gx + 5, gy - 4, 9, 4, TRA[1]); P.rect(gx + 5, gy - 4, 9, 1, TRA[0]); P.rect(gx + 7, gy - 3, 5, 1, BLA[2]); }
    // fyren på kusten
    const lx = X(0.86), ly = Y(0.44);
    P.rect(lx, ly, 5, 14, VIT[0]); P.rect(lx, ly + 4, 5, 2, ROD[1]); P.rect(lx, ly + 9, 5, 2, ROD[1]); P.rect(lx - 1, ly - 3, 7, 3, STEN[3]); P.rect(lx + 1, ly - 2, 3, 2, GUL[0]); P.rect(lx + 4, ly + 1, 1, 13, VIT[2]);
    // staden Dawnkeep: hus med röda tak och porten
    const tx = X(TOWN[0]), ty = Y(TOWN[1]);
    P.rect(tx - 18, ty - 2, 36, 14, STEN[2]); P.rect(tx - 18, ty - 2, 36, 1, STEN[1]);
    for (let i = 0; i < 6; i++) P.rect(tx - 18 + i * 7, ty - 5, 4, 3, STEN[2]);
    for (const [hx, hy] of [[-13, -12], [-3, -15], [7, -11]]) { P.rect(tx + hx, ty + hy + 5, 9, 8, VIT[1]); for (let k = 0; k < 5; k++) P.rect(tx + hx - 1 + k, ty + hy + 4 - k, 11 - k * 2, 1, ROD[1]); P.rect(tx + hx + 3, ty + hy + 9, 3, 4, TRA[3]); P.px(tx + hx + 1, ty + hy + 7, GUL[0]); }
    P.rect(tx - 3, ty + 3, 6, 9, TRA[4]); P.ellips(tx, ty + 3, 3, 2, TRA[4]);
    // kompassros
    const kx = X(0.1), ky = Y(0.95) - 10;
    P.linje(kx, ky - 8, kx, ky + 8, TRA[3]); P.linje(kx - 8, ky, kx + 8, ky, TRA[3]); P.rect(kx - 1, ky - 8, 3, 3, ROD[1]); P.ellips(kx, ky, 2, 2, GUL[1]);
    P.kontur(0, 0, w, H);
  }, false);
}

// ======================================================================= 1.1: FROSTFJÄLLEN, KURIOSA, HUSDJUR, FANOR
const ICE = [0xeef8ff, 0xc8e4f6, 0x9cc8e8, 0x6c9cc8, 0x4a6e9c], PINE = [0x5a8a74, 0x3e6e5c, 0x2a5046];
export function frostMapBg(w) {
  return spr('fmap:' + w, w, MAP_H, (P) => {
    const H = MAP_H, X = (f) => Math.round(f * w), Y = (f) => Math.round(f * H);
    // snötäckt pergament: vitt i mitten, blåare mot kanten
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, H - 1 - y);
      let col = e < 2 ? ICE[3] : e < 5 ? ICE[2] : A.hash(x >> 3, y >> 3, 11) < 0.05 ? VIT[0] : ICE[0];
      if (e >= 5 && e < 8 && A.bayer(x, y) < 0.3) col = ICE[1];
      if (e >= 8 && A.hash(x >> 2, y >> 2, 12) < 0.04) col = ICE[1];
      P.px(x, y, col);
    }
    // fjällen längst upp: snöiga toppar
    for (let i = 0; i < 8; i++) {
      const cx = X(0.08 + i * 0.12 + R(i, 21) * 0.03), base = Y(0.2 + R(i, 22) * 0.04), h = 18 + Math.round(R(i, 23) * 16);
      for (let y = 0; y < h; y++) { const hw = Math.round(y * 0.9); for (let x = -hw; x <= hw; x++) P.px(cx + x, base - h + y, y < h * 0.35 ? (x < 0 ? VIT[0] : ICE[1]) : (x < 0 ? STEN[1] : STEN[2])); }
    }
    // glaciären uppe till höger
    for (let y = Y(0.22); y < Y(0.42); y++) for (let x = X(0.66 + (y - Y(0.22)) * 0.0008); x < X(0.94); x++) P.px(x, y, (x + y) % 9 === 0 ? VIT[0] : ICE[1]);
    // issjön till vänster
    P.ellips(X(0.26), Y(0.6), X(0.14), Y(0.09), ICE[2]); P.ellips(X(0.26), Y(0.6), X(0.12), Y(0.07), ICE[1]);
    for (let i = 0; i < 6; i++) P.rect(X(0.18 + R(i, 24) * 0.14), Y(0.56 + R(i, 25) * 0.08), 5, 1, VIT[0]);
    P.rect(X(0.3), Y(0.6), 4, 2, TRA[3]); P.px(X(0.3) + 1, Y(0.6) - 1, TRA[2]);   // ett hål i isen med en fiskestol
    // granskog med snö på grenarna
    for (let i = 0; i < 34; i++) {
      const x = X(0.04 + R(i, 26) * 0.92), y = Y(0.34 + R(i, 27) * 0.6);
      if (Math.abs(x - X(0.5)) < 22 && y > Y(0.7)) continue;
      if (Math.hypot((x - X(0.26)) / w, (y - Y(0.6)) / H) < 0.16) continue;
      P.rect(x, y + 6, 1, 2, TRA[3]);
      for (let k = 0; k < 7; k++) { const hw = Math.floor(k / 2) + 1; P.rect(x - hw + 1, y + k, hw * 2 - 1, 1, k % 3 === 0 ? VIT[0] : PINE[k % 2]); }
    }
    // det frusna tornet uppe i mitten
    const tx = X(0.5), ty = Y(0.16);
    P.rect(tx - 4, ty - 6, 8, 16, ICE[2]); P.rect(tx - 4, ty - 6, 2, 16, ICE[1]); P.rect(tx + 3, ty - 6, 1, 16, ICE[3]);
    for (let k = 0; k < 4; k++) P.rect(tx - 5 + k, ty - 7 - k, 10 - k * 2, 1, BLA[2]); P.px(tx, ty - 11, GUL[0]); P.rect(tx - 1, ty, 2, 3, GUL[1]);
    // byn Lyktholm: stugor med ljus i fönstren
    const vx = X(0.56), vy = Y(0.46);
    for (const [hx, hy] of [[-16, 0], [-4, -5], [8, 1], [-9, 9], [5, 11]]) {
      P.rect(vx + hx, vy + hy + 4, 9, 6, TRA[2]); P.rect(vx + hx, vy + hy + 4, 9, 1, TRA[1]);
      for (let k = 0; k < 4; k++) P.rect(vx + hx - 1 + k, vy + hy + 3 - k, 11 - k * 2, 1, VIT[k % 2]);
      P.rect(vx + hx + 2, vy + hy + 6, 2, 2, GUL[0]); P.rect(vx + hx + 6, vy + hy + 7, 2, 3, TRA[4]);
    }
    for (let i = 0; i < 5; i++) { const lx = vx - 20 + i * 10, ly = vy + 22; P.rect(lx, ly, 1, 4, TRA[4]); P.rect(lx - 1, ly - 2, 3, 2, GUL[0]); }
    // passet från söder och stigar till platserna
    const road = (a, b) => { const n = 40; for (let i = 0; i <= n; i += 2) { const t = i / n, x = X(a[0] + (b[0] - a[0]) * t + Math.sin(t * 6) * 0.012), y = Y(a[1] + (b[1] - a[1]) * t); P.rect(x, y, 2, 1, ICE[3]); } };
    for (const s of MAP_REG.frost.spots) road([0.5, 0.92], s);
    for (let y = Y(0.9); y < H - 3; y++) { const hw = 6 + (y - Y(0.9)) * 0.5; for (let x = -hw; x <= hw; x++) P.px(X(0.5) + Math.round(x), y, Math.abs(x) > hw - 2 ? STEN[2] : ICE[1]); }
    // norrsken i en remsa längst upp
    for (let x = 4; x < w - 4; x++) { const y0 = 5 + Math.round(Math.sin(x / 14) * 3); P.px(x, y0, 0x9ad4cc); if (x % 2) P.px(x, y0 + 1, 0x6cb8b0); }
    P.kontur(0, 0, w, H);
  }, false);
}

// kuriosa (14×14), en per id i data.js CURIOS
const CURIO_DRAW = {
  acorn(P) { P.ellips(7, 9, 4, 4, GUL[1]); P.ellips(6, 8, 2, 2, GUL[0]); P.rect(3, 4, 9, 3, TRA[2]); P.rect(3, 4, 9, 1, TRA[1]); P.rect(7, 2, 1, 2, TRA[3]); P.px(10, 11, GUL[2]); },
  bell(P) { P.rect(5, 3, 5, 6, GUL[1]); P.rect(4, 7, 7, 3, GUL[1]); P.rect(3, 10, 9, 1, GUL[2]); P.rect(6, 1, 3, 2, GUL[2]); P.rect(7, 11, 2, 2, TRA[3]); P.rect(5, 4, 1, 4, GUL[0]); },
  whistle(P) { P.ellips(6, 8, 4, 4, TRA[1]); P.ellips(6, 8, 2, 2, TRA[3]); P.rect(9, 6, 4, 3, TRA[2]); P.px(4, 6, TRA[0]); P.rect(4, 3, 2, 2, TRA[2]); P.rect(7, 3, 2, 2, TRA[2]); P.px(5, 7, K); P.px(7, 7, K); },
  glowcap(P) { P.rect(6, 7, 3, 6, VIT[1]); P.ellips(7, 6, 5, 3, KRI[1]); P.ellips(6, 5, 3, 2, KRI[0]); P.px(4, 6, VIT[0]); P.px(9, 5, VIT[0]); P.rect(3, 12, 9, 1, TRA[3]); },
  bottle(P) { P.rect(5, 4, 5, 8, KRI[1]); P.rect(5, 4, 1, 8, KRI[0]); P.rect(6, 2, 3, 2, KRI[2]); P.rect(6, 1, 3, 1, TRA[2]); P.rect(6, 6, 3, 4, PAP[1]); P.px(7, 7, PAP[4]); P.rect(5, 12, 5, 1, KRI[3]); },
  pearl(P) { P.ellips(7, 9, 6, 3, VIT[1]); P.ellips(7, 9, 5, 2, ROD[0]); P.ellips(7, 7, 3, 3, 0x3c2a3e); P.px(6, 6, LILA[0]); P.px(5, 7, LILA[1]); },
  egg(P) { P.ellips(7, 8, 4, 5, GLOD[2]); P.ellips(6, 7, 2, 3, GLOD[1]); P.px(5, 5, GLOD[0]); P.linje(5, 10, 8, 8, GLOD[3]); P.rect(3, 12, 9, 1, STEN[3]); },
  jar(P) { P.rect(4, 4, 7, 8, VIT[1]); P.rect(4, 4, 1, 8, VIT[0]); P.rect(4, 2, 7, 2, TRA[2]); P.ellips(7, 9, 2, 2, GLOD[1]); P.px(7, 8, GUL[0]); P.px(6, 10, GLOD[2]); },
  globe(P) { P.ellips(7, 6, 5, 5, ICE[1]); P.ellips(7, 6, 4, 4, ICE[2]); P.rect(5, 6, 4, 3, VIT[0]); P.rect(6, 4, 2, 2, PINE[0]); P.px(4, 3, VIT[0]); P.px(9, 4, VIT[0]); P.rect(3, 11, 9, 2, TRA[2]); P.rect(3, 11, 9, 1, TRA[1]); },
  horn(P) { P.linje(2, 3, 9, 9, ICE[1]); P.linje(3, 3, 10, 9, ICE[2]); P.ellips(10, 9, 3, 3, ICE[2]); P.ellips(10, 9, 2, 2, ICE[3]); P.rect(5, 5, 2, 1, GUL[1]); P.rect(7, 7, 2, 1, GUL[1]); P.px(2, 3, VIT[0]); },
};
export function curioSpr(id, dim = false) {
  return spr(`cu:${id}:${dim ? 1 : 0}`, 14, 14, (P) => {
    CURIO_DRAW[id]?.(P);
    if (dim) for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const c = P.get?.(x, y); if (c != null && c >= 0) P.px(x, y, 0x8a7c6c); }
  });
}

// husdjur vid brasan (16×12, två bilder: f = blink/svans)
const PET_DRAW = {
  cat(P, f) { P.ellips(8, 8, 5, 3, TRA[1]); P.ellips(4, 5, 3, 3, TRA[1]); P.rect(2, 1, 2, 2, TRA[1]); P.rect(5, 1, 2, 2, TRA[1]); P.px(3, 2, ROD[0]); P.linje(12, 8, 15, 4 + f, TRA[2]); P.px(3, 5, f ? TRA[3] : K); P.px(5, 5, f ? TRA[3] : K); P.rect(6, 7, 6, 1, TRA[2]); P.rect(4, 10, 2, 1, TRA[2]); P.rect(10, 10, 2, 1, TRA[2]); },
  hedgehog(P, f) { P.ellips(8, 8, 6, 3, TRA[3]); for (let x = 3; x < 14; x += 2) P.px(x, 4 + (x % 4 ? 0 : 1), TRA[4]); P.ellips(3, 9, 2, 2, TRA[0]); P.px(1, 9, K); P.px(3, 8, f ? TRA[1] : K); P.rect(5, 11, 1, 1, TRA[4]); P.rect(10, 11, 1, 1, TRA[4]); },
  pup(P, f) { P.ellips(9, 8, 5, 3, VIT[0]); P.ellips(4, 5, 3, 3, VIT[0]); P.rect(1, 3, 2, 4, ICE[2]); P.rect(5, 2, 2, 3, ICE[2]); P.px(2, 6, K); P.px(4, 5, f ? VIT[2] : K); P.linje(13, 7, 15, 4 + f, VIT[1]); P.rect(5, 10, 2, 2, VIT[1]); P.rect(11, 10, 2, 2, VIT[1]); P.rect(6, 8, 3, 1, BLA[1]); },
  fox(P, f) { P.ellips(8, 8, 5, 3, VIT[0]); P.ellips(4, 5, 3, 3, VIT[0]); P.rect(2, 1, 2, 3, VIT[0]); P.rect(5, 1, 2, 3, VIT[0]); P.px(2, 2, ICE[2]); P.px(0, 6, K); P.px(4, 5, f ? VIT[2] : K); P.ellips(14, 6 - f, 2, 4, VIT[0]); P.px(15, 3 - f, ICE[1]); P.rect(5, 10, 2, 2, VIT[1]); P.rect(10, 10, 2, 2, VIT[1]); },
  owl(P, f) { P.ellips(8, 7, 5, 5, VIT[0]); P.ellips(8, 9, 3, 3, VIT[1]); P.rect(4, 1, 2, 2, VIT[0]); P.rect(10, 1, 2, 2, VIT[0]); P.ellips(6, 5, 2, 2, GUL[0]); P.ellips(10, 5, 2, 2, GUL[0]); P.px(6, 5, f ? GUL[2] : K); P.px(10, 5, f ? GUL[2] : K); P.rect(7, 7, 2, 1, GUL[2]); for (let x = 5; x < 12; x += 3) P.px(x, 9, STEN[2]); P.rect(5, 12, 2, 0, TRA[3]); },
};
export function petSpr(id, f = 0) { return spr(`pet:${id}:${f}`, 17, 13, (P) => PET_DRAW[id]?.(P, f)); }

// fanan över spisen (samma form som den inbakade i hallBg; ritas ovanpå när en annan fana är vald)
const BAN = {
  crimson: { c: [ROD[0], ROD[1], ROD[2]], em(P, x, y) { P.ellips(x + 9, y + 9, 3, 3, LILA[2]); P.ellips(x + 15, y + 11, 3, 3, LILA[2]); P.px(x + 8, y + 8, LILA[0]); P.px(x + 14, y + 10, LILA[0]); P.rect(x + 7, y + 4, 12, 1, GRAS[3]); P.rect(x + 11, y + 14, 4, 5, GUL[1]); } },
  frost: { c: [ICE[1], ICE[2], ICE[3]], em(P, x, y) { const c = VIT[0]; P.rect(x + 12, y + 3, 2, 15, c); P.rect(x + 5, y + 10, 16, 2, c); for (let i = 0; i < 5; i++) { P.px(x + 8 + i, y + 6 + i, c); P.px(x + 17 - i, y + 6 + i, c); P.px(x + 8 + i, y + 15 - i, c); P.px(x + 17 - i, y + 15 - i, c); } } },
  lantern: { c: [PLUM[0], PLUM[1], PLUM[2]], em(P, x, y) { P.rect(x + 10, y + 3, 6, 2, ROD[2]); P.rect(x + 9, y + 5, 8, 10, GUL[1]); P.rect(x + 10, y + 6, 3, 8, GUL[0]); P.rect(x + 9, y + 15, 8, 2, ROD[2]); P.rect(x + 12, y + 1, 2, 2, STEN[3]); } },
  star: { c: [BLA[2], BLA[3], 0x1e3060], em(P, x, y) { P.ellips(x + 16, y + 7, 4, 4, GUL[0]); P.ellips(x + 18, y + 6, 3, 3, BLA[3]); for (const [sx, sy] of [[6, 5], [9, 13], [14, 16], [19, 14], [7, 18]]) { P.px(x + sx, y + sy, GUL[0]); P.px(x + sx + 1, y + sy, VIT[0]); } } },
  gold: { c: [GUL[0], GUL[1], GUL[2]], em(P, x, y) { P.rect(x + 8, y + 4, 10, 9, ROD[1]); P.rect(x + 9, y + 13, 8, 2, ROD[1]); P.rect(x + 11, y + 15, 4, 2, ROD[2]); P.rect(x + 8, y + 4, 10, 1, ROD[0]); P.rect(x + 12, y + 6, 2, 7, GUL[0]); P.rect(x + 10, y + 8, 6, 2, GUL[0]); } },
};
export function bannerSpr(id) {
  const b = BAN[id];
  if (!b) return null;
  return spr('ban:' + id, 28, 30, (P) => {
    const x = 1, y = 1;
    P.rect(x, y, 26, 22, b.c[1]); P.rect(x, y, 2, 22, b.c[0]); P.rect(x + 24, y, 2, 22, b.c[2]);
    for (let i = 0; i < 6; i++) P.rect(x + i + 1, y + 22 + i, 24 - i * 2, 1, b.c[1]);
    for (let i = 0; i < 6; i++) { P.px(x + i, y + 22 + i, b.c[0]); P.px(x + 25 - i, y + 22 + i, b.c[2]); }
    b.em(P, x, y);
  });
}
// en liten fana för utseenderutan (12×14)
export function bannerIcon(id) {
  return spr('bani:' + id, 14, 16, (P) => {
    const col = id === 'teal' ? [KRI[1], KRI[2], KRI[3]] : BAN[id].c;
    P.rect(1, 1, 12, 10, col[1]); P.rect(1, 1, 2, 10, col[0]); P.rect(11, 1, 2, 10, col[2]);
    for (let i = 0; i < 4; i++) P.rect(2 + i, 11 + i, 10 - i * 2, 1, col[1]);
    const acc = { teal: GLOD[2], crimson: LILA[2], frost: VIT[0], lantern: GUL[0], star: GUL[0], gold: ROD[1] }[id];
    P.rect(5, 4, 4, 5, acc); P.px(5, 4, VIT[0]);
  });
}
// festlyktor i en girlang under takbjälken (Frostlyktefesten)
export function garlandSpr(w, f) {
  return spr(`gar:${w}:${f}`, w, 14, (P) => {
    for (let x = 0; x < w; x++) P.px(x, 2 + Math.round(Math.sin(x / 16 * Math.PI) * 2 + 2), STEN[3]);
    const cols = [ROD[1], GUL[1], KRI[1], LILA[1]];
    for (let i = 0, x = 8; x < w - 6; x += 16, i++) {
      const y = 3 + Math.round(Math.sin(x / 16 * Math.PI) * 2 + 2), c = cols[(i + f) % 4];
      P.rect(x - 2, y + 1, 5, 6, c); P.rect(x - 1, y + 2, 2, 3, (i + f) % 2 ? GUL[0] : VIT[0]); P.rect(x - 2, y + 7, 5, 1, STEN[3]); P.px(x, y, STEN[3]);
    }
  });
}
