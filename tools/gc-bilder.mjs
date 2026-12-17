// Game Center-prestationernas bilder (1024×1024 RGB) i Drömgården-stilen, ur spelets egna 16×16-ikoner i js/art.js
// (ritade med js/kit.js) plus tre egna ikoner här (träd, eldberg, stövel). Allt ritas på en 32×32-yta med EN
// pixelstorlek: medaljong i guld med ljus uppifrån vänster, pergament inuti, sel-out-kontur, ikonen i mitten.
// Förstoras ×32 utan utjämning. Game Center beskär bilden till en cirkel, så hörnen är bara bakgrund.
//   node tools/gc-bilder.mjs  → app/store/gamecenter/<namn>.png  (namnet = sista delen av id:t i asc/asc-gamecenter.mjs)
// Ritar bara, ändrar inget i spelet.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.join(ROT, 'app', 'store', 'gamecenter');

// ---------- spelets kit och ikoner, med en minimal canvas-stubbe ----------
function stubCanvas(w = 0, h = 0) {
  const c = { width: w, height: h, _im: null };
  c.getContext = () => ({ canvas: c, imageSmoothingEnabled: false,
    createImageData: (iw, ih) => ({ width: iw, height: ih, data: new Uint8ClampedArray(iw * ih * 4) }),
    putImageData: (im) => { c._im = im; }, drawImage: () => {} });
  return c;
}
globalThis.window = globalThis;
globalThis.document = { createElement: () => stubCanvas() };
vm.runInThisContext(fs.readFileSync(path.join(ROT, 'js', 'kit.js'), 'utf8'), { filename: 'kit.js' });
const ART = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(ROT, 'js', 'art.js'), 'utf8')).toString('base64'));
const A = window.ARK, C = A.PAL;

// en ikon ur spelet som 16×16 RGBA
function spelIkon(namn) {
  let im = null;
  ART.icon({ drawImage: (c) => { im = c._im; } }, namn, 0, 0);
  if (!im) throw new Error(`ikonen ${namn} finns inte i js/art.js`);
  return im;
}
// egna ikoner (16×16, samma regler: ramp 3–5 toner, ljus uppifrån vänster, sel-out)
const EGNA = {
  tree(P) { // Dimskogen: gran i dimma
    const G = C.gras;
    P.rect(7, 12, 2, 3, C.tra[3]); P.px(7, 12, C.tra[2]);
    for (let i = 0; i < 4; i++) { P.rect(6 - i, 3 + i * 2, 4 + i * 2, 2, G[2]); P.rect(6 - i, 3 + i * 2, 2, 1, G[1]); P.px(9 + i, 4 + i * 2, G[3]); }
    P.rect(7, 1, 2, 2, G[2]); P.px(7, 1, G[1]);
    P.rect(4, 11, 8, 1, G[3]);
    P.rect(1, 9, 3, 1, C.vitt[1]); P.rect(12, 7, 3, 1, C.vitt[1]); P.px(2, 9, C.vitt[0]); P.px(13, 7, C.vitt[0]);
  },
  peak(P) { // Askbergen: berg med glöd på toppen
    const S = C.sten;
    for (let i = 0; i < 9; i++) { const v = 7 - Math.round(i * 0.75), h = 8 + Math.round(i * 0.75); P.rect(v, 4 + i, h - v + 1, 1, S[2]); P.px(v, 4 + i, S[1]); P.px(h, 4 + i, S[3]); }
    P.rect(1, 13, 14, 1, S[3]);
    P.rect(6, 4, 4, 2, 0xf0843c); P.rect(7, 3, 2, 1, 0xffb070); P.px(6, 4, 0xffb070); P.px(9, 5, 0xd9532b);
    P.px(7, 1, 0xf0843c); P.px(10, 0, 0xd9532b); P.px(5, 2, 0xffb070);
    P.linje(8, 6, 6, 10, 0xd9532b); P.px(6, 10, 0xf0843c);
  },
  boot(P) { // Frostfjällen: stövel med snö
    const T = C.tra;
    P.rect(4, 3, 6, 8, T[2]); P.rect(4, 3, 2, 8, T[1]); P.rect(9, 3, 1, 8, T[3]);
    P.rect(4, 10, 10, 3, T[2]); P.rect(4, 10, 10, 1, T[1]); P.rect(12, 11, 2, 2, T[3]);
    P.rect(3, 13, 12, 1, T[4]);
    P.rect(4, 6, 6, 1, T[3]); P.px(6, 6, C.gul[2]);
    P.rect(3, 2, 8, 2, C.vitt[0]); P.px(10, 3, C.vitt[2]); P.rect(11, 9, 2, 1, C.vitt[0]); P.px(12, 9, C.vitt[1]);
    P.px(1, 5, C.bla[0]); P.px(13, 4, C.bla[0]); P.px(14, 7, C.bla[0]);
  },
};
function egenIkon(namn) {
  const P = A.Pix(16, 16); EGNA[namn](P); P.kontur();
  const data = new Uint8ClampedArray(16 * 16 * 4);
  for (let i = 0; i < 256; i++) { const v = P.d[i]; if (v < 0) continue; data[i * 4] = (v >> 16) & 255; data[i * 4 + 1] = (v >> 8) & 255; data[i * 4 + 2] = v & 255; data[i * 4 + 3] = 255; }
  return { width: 16, height: 16, data };
}

// ---------- prestationerna: ikon (spelets eller egen) och bakgrundens ramp (ljus ton, mörk ton) ----------
const BILDER = {
  first_quest: ['chest', C.tra[2], C.tra[3]],
  quests_25: ['note', C.jord[2], C.jord[3]],
  quests_100: ['trophy', C.rod[2], C.rod[3]],
  great_10: ['star', C.lila[2], C.lila[3]],
  mistwood: ['tree', C.gras[3], C.gras[4]],
  saltcoast: ['shell', C.vatten[3], C.vatten[4]],
  ashpeaks: ['peak', C.tak[2], C.tak[3]],
  frostfell: ['snow', C.skiffer[2], C.skiffer[3]],
  frost_10: ['boot', C.bla[2], C.bla[3]],
  curios_all: ['curio', C.lila[2], C.lila[3]],
  week_quest: ['book', C.tak[2], C.tak[3]],
  hero_lv10: ['sword', C.sten[3], C.sten[4]],
  full_guild: ['guild', C.gras[3], C.gras[4]],
  streak_7: ['horse', C.jord[3], C.jord[4]],
  festival: ['lantern', C.bla[2], C.bla[3]],
  daily_all: ['tasks', C.tra[3], C.tra[4]],
};

// ---------- 32×32: bakgrund, medaljong, ikon ----------
const N = 32, SKALA = 1024 / N;
function rita(ikonNamn, ljus, mork) {
  const P = A.Pix(N, N);
  // bakgrund: mörk ton med glesa romber i den ljusare (mönster, inte brus)
  P.rect(0, 0, N, N, mork);
  for (let y = 1; y < N; y += 4) for (let x = (y >> 2) % 2 ? 3 : 1; x < N; x += 4) P.px(x, y, ljus);
  // medaljongen: avstånd från mitten (15,5; 15,5)
  const GUL = C.gul, PAP = C.papper;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - 15.5, dy = y - 15.5, r = Math.hypot(dx, dy);
    const lag = dx + dy;                       // < 0 = mot ljuset (uppe till vänster)
    if (r <= 15.2 && r > 14.1) P.px(x, y, A.mix(A.mul(GUL[2], 0.42), C.kontur, 0.4));        // sel-out runt medaljongen
    else if (r <= 14.1 && r > 12.2) P.px(x, y, lag < -8 ? GUL[0] : lag < 4 ? GUL[1] : lag < 14 ? GUL[2] : GUL[3]);  // guldkant
    else if (r <= 12.2 && r > 11.2) P.px(x, y, lag < 0 ? GUL[3] : GUL[2]);                   // insänkt kant
    else if (r <= 11.2) P.px(x, y, lag > 10 && r > 9.4 ? PAP[2] : PAP[1]);                   // pergament, skugga nere till höger
  }
  // glans på guldkanten uppe till vänster (gräddvitt)
  for (const [x, y] of [[7, 5], [6, 6], [5, 7], [8, 4]]) P.px(x, y, C.vitt[0]);
  // ikonen, 16×16 i mitten (sel-out ingår)
  const im = EGNA[ikonNamn] ? egenIkon(ikonNamn) : spelIkon(ikonNamn);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = (y * 16 + x) * 4, al = im.data[i + 3] / 255;
    if (!al) continue;
    P.px(8 + x, 8 + y, (im.data[i] << 16) | (im.data[i + 1] << 8) | im.data[i + 2], al);
  }
  return P;
}

// ---------- PNG (RGB, utan genomskinlighet), förstorad med heltal ----------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(typ, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(typ), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(P) {
  const W = N * SKALA, rad = Buffer.alloc(1 + W * 3), rader = [];
  for (let y = 0; y < W; y++) {
    rad[0] = 0;
    for (let x = 0; x < W; x++) { const v = P.d[Math.floor(y / SKALA) * N + Math.floor(x / SKALA)]; const c = v < 0 ? 0 : v; rad[1 + x * 3] = (c >> 16) & 255; rad[2 + x * 3] = (c >> 8) & 255; rad[3 + x * 3] = c & 255; }
    rader.push(Buffer.from(rad));
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rader), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync(UT, { recursive: true });
for (const [namn, [ik, ljus, mork]] of Object.entries(BILDER)) {
  const b = png(rita(ik, ljus, mork));
  fs.writeFileSync(path.join(UT, namn + '.png'), b);
  console.log(namn.padEnd(12), ik.padEnd(8), b.length, 'byte');
}
