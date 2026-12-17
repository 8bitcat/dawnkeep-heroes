// Skärmbilder till App Store ur riktigt spel (aldrig startbilden, APPLE-FEL B 2.3.3), stående, utan rubriker.
//   node tools/storebilder.mjs [en|sv|de,fr,…] [iphone69|iphone65|ipad]   (utan språk: alla 15)
//   → app/store/skarmbilder/<språk>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   node tools/storebilder.mjs iap  → app/store/iap/granskning.jpg (butiken, 1242×2208)
// Bilderna: 1 gillesalen med två grupper ute, 2 lappen med en vald grupp och chansen, 3 kistan och berättelsen,
// 4 kartan med grupper på väg, 5 hjältarna med utrustning.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 9100 + Math.floor(Math.random() * 300);
const IAP = process.argv[2] === 'iap';
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
const SPRAK = IAP ? ['en'] : process.argv[2] ? process.argv[2].split(',') : ALLA;
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 }, iap: { vp: [414, 736], dpr: 3 } };
const ENHETER = IAP ? ['iap'] : process.argv[3] ? [process.argv[3]] : ['iphone69', 'iphone65', 'ipad'];
const DAG = '2026-12-14';
const fel = [];
const srv = await startServer(PORT);
const br = await chromium.launch();
for (const lang of SPRAK) for (const enh of ENHETER) {
  const E = ENHET[enh];
  const pg = await br.newPage({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr });
  pg.on('pageerror', (e) => fel.push(`${lang} ${enh}: ${e.message}`));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
  await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[]}' }));
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&dag=${DAG}${enh.startsWith('iphone') || IAP ? '&notch' : ''}`);
  await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 20000 });
  const ev = (f, a) => pg.evaluate(f, a);
  // en spelare en bit in: sex hjältar med utrustning, Dimskogen och Saltkusten öppna, sex dagar i rad, gåvan tagen
  await ev((DAG) => {
    const { S, ST, G } = window.__sh;
    S.heroes = []; S.nextId = 1; S.parties = []; S.log = [];
    const mk = (cls, lvl, name, skin, hair, gear) => { const h = ST.addHero(cls, lvl, name, { skin, hair }); h.seenLvl = lvl; h.xp = Math.floor(ST.xpNeed(lvl) * 0.6); Object.assign(h.gear, gear); h.done = lvl * 3; return h; };
    mk('knight', 6, 'Sir Bramwell', 0, 1, { w: 'w1a', a: 'a1b', t: 't0b' });
    mk('witch', 5, 'Mopsy', 1, 5, { w: 'w1b', a: 'a0a', t: 't1a' });
    mk('thief', 5, 'Nettle', 2, 2, { w: 'w0c', a: 'a1a', t: 't0c' });
    mk('archer', 4, 'Wren', 3, 0, { w: 'w1c', a: 'a0c', t: '' });
    mk('priest', 3, 'Orla', 4, 4, { w: '', a: 'a2a', t: 't2a' });
    mk('knight', 2, 'Tobin', 2, 3, { w: 'w0b', a: '', t: '' });
    Object.assign(S, { gold: 1240, rep: 74, potions: 3, horses: 0, inv: ['t1b', 'w2a'], trophies: ['beast', 'ghost', 'sneak', 'sea', 'fetch'], up: { board: 1, stable: 1, yard: 1, infirmary: 0, barracks: 0 } });
    Object.assign(S, { gift: { i: 5, last: DAG }, streak: { n: 6, last: DAG, best: 6, freeze: '' }, days: [DAG], sessions: 9, seen: { guide: 99 }, offer: 1, hardWin: true, nick: 'Merry Badger' });
    S.stats = { quests: 23, great: 9, fails: 2, today: { d: DAG, n: 2 } };
    S.board = { day: '', notes: [], refill: [] }; S.qn = 3;
    ST.refreshBoard();
    // två grupper ute: Dimskogen och Saltkusten
    const qs = S.board.notes.slice().sort((a, b) => b.r - a.r);
    const q1 = qs.find((q) => q.r === 2) || qs[0], q2 = qs.find((q) => q.r === 1 && q !== q1) || qs[1];
    ST.send(q1, [4, 5, 6]);
    S.parties[0].t1 = ST.now() + 47 * 60e3; S.parties[0].t0 = ST.now() - 30 * 60e3; void q2;
    S.board.refill = []; ST.refreshBoard();
    ST.persist(); G.go('guild');
  }, DAG);
  await pg.waitForTimeout(900);
  const mapp = IAP ? path.join(ROOT, 'app', 'store', 'iap') : path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
  fs.mkdirSync(mapp, { recursive: true });
  if (IAP) {
    await ev(() => { const t = window.__sh; t.G.modal = null; t.G.go('shop'); });
    await pg.waitForTimeout(900); await pg.screenshot({ path: path.join(mapp, 'granskning.jpg'), type: 'jpeg', quality: 92 });
    console.log('✓ app/store/iap/granskning.jpg'); await pg.close(); continue;
  }
  let n = 0;
  const bild = async (vanta = 400) => { await pg.waitForTimeout(vanta); await pg.screenshot({ path: path.join(mapp, `${enh}-${++n}.png`) }); };
  // 1. gillesalen
  await bild(1500);
  // 2. lappen: riddaren, häxan och tjuven valda mot ett svårare uppdrag
  await ev(() => { const { S, G } = window.__sh; const q = S.board.notes.filter((x) => !x.chain).sort((a, b) => b.d * 10 + b.r - a.d * 10 - a.r)[0]; G.show('quest', { q, ids: [1, 2, 3], guest: null }); });
  await bild(600);
  // 3. kistan och berättelsen
  await ev(() => { const { S, ST, G } = window.__sh; G.close(); const q = S.board.notes.find((x) => x.r === 1) || S.board.notes[0]; const p = { id: 'x1', q, heroes: [1, 2, 3], guest: null, t0: ST.now() - 6e5, t1: ST.now() - 1, res: 'great', seed: 4242 }; S.parties.push(p); G.openHome(p); });
  await bild(3800);
  // 4. kartan
  await ev(() => { const { G, S } = window.__sh; G.modal = null; G.queue.length = 0; G.bark = null; G.go('map'); });
  await bild(1200);
  // 5. hjältarna
  await ev(() => { const { G } = window.__sh; G.go('heroes'); });
  await bild(700);
  console.log(`✓ ${lang} ${enh}: ${n} bilder`);
  await pg.close();
}
await br.close(); srv.close();
console.log(fel.length ? fel.join('\n') : 'inga fel');
