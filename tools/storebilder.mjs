// Skärmbilder till App Store ur riktigt spel (aldrig startbilden, APPLE-FEL B 2.3.3), stående, utan rubriker.
//   node tools/storebilder.mjs [en|sv|de,fr,…] [iphone69|iphone65|ipad]   (utan språk: alla 15)
//   → app/store/skarmbilder/<språk>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   node tools/storebilder.mjs iap  → app/store/iap/granskning.jpg (butiken, 1242×2208)
// Bilderna: 1 Dawnburst mitt i bossen, 2 förmågorna i striden, 3 borgen, 4 kartan, 5 hjälten med utrustning, 6 segern.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 9100 + Math.floor(Math.random() * 300);
const IAP = process.argv[2] === 'iap';
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
const ARG = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const SPRAK = IAP ? ['en'] : ARG[0] ? ARG[0].split(',') : ALLA;
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 }, iap: { vp: [414, 736], dpr: 3 } };
const ENHETER = IAP ? ['iap'] : ARG[1] ? [ARG[1]] : ['iphone69', 'iphone65', 'ipad'];
const DAG = '2026-12-14';
const fel = [];
const srv = await startServer(PORT);
const br = await chromium.launch();

// en spelare en bit in: sex hjältar på nivå 10–13 med stål- och järnutrustning, två regioner klara, en halvvägs
function spelare(DAG) {
  const { S, ST } = window.__sh;
  localStorage.clear();
  S.heroes = []; S.nextId = 1;
  const mk = (cls, lvl, gear) => { const h = ST.addHero(cls, lvl); h.isNew = false; h.seenLvl = lvl; h.xp = Math.floor(ST.xpNeed(lvl) * 0.55); Object.assign(h.gear, gear); return h; };
  mk('knight', 13, { w: 'sword3', a: 'heavy2', c: 'ring2' });
  mk('cleric', 12, { w: 'mace3', a: 'robe3', c: 'pendant2' });
  mk('mage', 13, { w: 'staff3', a: 'robe3', c: '' });
  mk('rogue', 11, { w: 'daggers2', a: 'light2', c: '' });
  mk('ranger', 11, { w: 'bow3', a: 'light2', c: '' });
  mk('monk', 10, { w: 'fists2', a: 'light2', c: '' });
  S.party = [1, 2, 3];
  S.gold = 4820; S.feathers = 3;
  S.inv = ['sword2', 'robe2', 'boots2', 'bow2'];
  S.prog = [[3, 3, 3, 2, 3, 3], [3, 2, 3, 3, 3, 3], [3, 3, 2, 0], [], []];
  S.b = { treasury: 3, forge: 3, chapel: 2, yard: 2 };
  S.treasuryT = Date.now() - 3 * 3600e3; S.yardT = Date.now();
  S.gift = { i: 5, last: DAG }; S.streak = { n: 6, last: DAG, best: 6 };
  S.days = [0, 1, 2, 3, 4, 5].map((d) => ST.addDays(DAG, -d)); S.sessions = 9; S.lastSeen = Date.now();
  S.seen = { guide: 99, notis: 1, howto: 1 }; S.firstWin = true; S.offer = 0; S.nick = 'Bold Comet';
  S.stats = { ...S.stats, wins: 34, bosses: 2, threeStar: 24, bursts: 11 };
  S.daily = { day: DAG, list: [], prog: {}, done: [], bonus: true };   // inga uppgiftsrutor över segern
  ST.persist();
}

async function tap(pg, name, wait = 400) {
  const p = await pg.evaluate((nm) => { const { G, V } = window.__sh; const r = G.rects[nm]; if (!r) return null; const k = window.innerWidth / V.W; return { x: (r.x + r.w / 2) * k, y: (r.y + r.h / 2) * k }; }, name);
  if (!p) throw new Error('saknar ruta ' + name);
  await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(wait);
}
const stang = (pg) => pg.evaluate(() => { const { G } = window.__sh; G.queue.length = 0; for (let i = 0; i < 5 && G.modal; i++) G.close(); });
const lage = (pg) => pg.evaluate(() => { const { G, BT } = window.__sh; return { screen: G.screen, modal: G.modal, phase: BT.phase, menu: BT.menu, actor: BT.actor?.cls, over: BT.B?.over, rects: Object.keys(G.rects) }; });
// vänta tills det är en hjältes tur i menyn
async function minTur(pg) {
  for (let i = 0; i < 120; i++) { const s = await lage(pg); if (s.modal || s.over) return s; if (s.phase === 'menu' && s.menu === 'main') return s; await pg.waitForTimeout(150); }
  throw new Error('ingen tur');
}

async function ettSet(lang, enh) {
  const E = ENHET[enh];
  const pg = await br.newPage({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr });
  pg.on('pageerror', (e) => fel.push(`${lang} ${enh}: ${e.message}`));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
  await pg.route('**/8bitcat.github.io/**', (r) => r.fulfill({ status: 404, body: '' }));
  await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[]}' }));
  const url = `http://127.0.0.1:${PORT}/?lang=${lang}&dag=${DAG}${enh.startsWith('iphone') || IAP ? '&notch' : ''}`;
  await pg.goto(url);
  await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 20000 });
  await pg.evaluate(spelare, DAG);
  await pg.goto(url);
  await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 20000 });
  await pg.waitForTimeout(600); await stang(pg);
  const mapp = IAP ? path.join(ROOT, 'app', 'store', 'iap') : (process.env.SKARM_UT ? path.join(process.env.SKARM_UT, lang) : path.join(ROOT, 'app', 'store', 'skarmbilder', lang));
  fs.mkdirSync(mapp, { recursive: true });
  const ta = async (n) => { await pg.waitForTimeout(250); await pg.screenshot({ path: path.join(mapp, `${enh}-${n}.png`) }); };
  if (IAP) {
    await pg.evaluate(() => window.__sh.G.go('shop')); await pg.waitForTimeout(900);
    const png = path.join(mapp, 'granskning.png'); await pg.screenshot({ path: png });
    execFileSync('python', ['-c', `from PIL import Image\nImage.open(r'${png}').convert('RGB').save(r'${path.join(mapp, 'granskning.jpg')}', quality=92)`]);
    fs.rmSync(png); console.log('✓ app/store/iap/granskning.jpg'); await pg.close(); return;
  }
  // 3 borgen
  await pg.evaluate(() => window.__sh.G.go('keep')); await pg.waitForTimeout(1400); await ta(3);
  // 4 kartan (rulla så att den öppna regionen syns)
  await pg.evaluate(() => window.__sh.G.go('map')); await pg.waitForTimeout(900); await ta(4);
  // 5 riddaren med utrustning
  await pg.evaluate(() => window.__sh.G.go('heroes')); await pg.waitForTimeout(500); await tap(pg, 'hero_row0', 700); await ta(5);
  await stang(pg);
  // striden: Törnskogens boss
  await pg.evaluate(() => { const { G, ST } = window.__sh; G.go('keep'); G.show('prep', { q: ST.storyQuest(1, 5) }); }); await pg.waitForTimeout(600);
  await tap(pg, 'go', 1200);
  // 2 magikerns förmågor
  let gjort2 = false, gjort1 = false;
  for (let i = 0; i < 40 && !(gjort1 && gjort2); i++) {
    const s = await minTur(pg); if (s.modal || s.over) break;
    if (!gjort2 && s.actor === 'mage') {
      await tap(pg, 'cmd_skills', 500); await ta(2); gjort2 = true;
      const r = (await lage(pg)).rects.find((x) => /^skill_(firestorm|blizzard|thunder)$/.test(x)) || (await lage(pg)).rects.find((x) => /^skill_/.test(x));
      await tap(pg, r, 300);
      const t = (await lage(pg)).rects.find((x) => /^foe\d$/.test(x)); if (t && (await lage(pg)).menu === 'target') await tap(pg, t, 300);
      continue;
    }
    if (!gjort1 && gjort2 && s.actor === 'knight') {
      await pg.evaluate(() => { window.__sh.BT.actor.burst = 100; }); await pg.waitForTimeout(250);
      await tap(pg, 'cmd_burst', 650); await ta(1); gjort1 = true; continue;
    }
    await tap(pg, 'cmd_attack', 250);
    const t = (await lage(pg)).rects.find((x) => /^foe\d$/.test(x)); if (t) await tap(pg, t, 250);
  }
  // resten automatiskt, sedan 6 segern
  await pg.evaluate(() => { const { BT } = window.__sh; BT.auto = true; BT.fast = true; });
  for (let i = 0; i < 400; i++) { const s = await lage(pg); if (s.modal === 'result' || s.modal === 'defeat') break; await pg.waitForTimeout(200); }
  const slut = await lage(pg);
  if (slut.modal !== 'result') fel.push(`${lang} ${enh}: ingen seger (${slut.modal})`);
  await pg.waitForTimeout(3200); await ta(6);
  console.log(`✓ ${lang} ${enh}${gjort1 && gjort2 ? '' : ' (saknar ' + (gjort1 ? '' : 'burst ') + (gjort2 ? '' : 'förmågor') + ')'}`);
  await pg.close();
}
// hoppar över färdiga set (alla sex bilder finns, utan --om) och försöker en gång till vid fel
const OM = process.argv.includes('--om');
for (const lang of SPRAK) for (const enh of ENHETER) {
  const mapp = process.env.SKARM_UT ? path.join(process.env.SKARM_UT, lang) : path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
  if (!IAP && !OM && [1, 2, 3, 4, 5, 6].every((n) => fs.existsSync(path.join(mapp, `${enh}-${n}.png`)))) continue;
  try { await ettSet(lang, enh); } catch (e) { console.log(`… ${lang} ${enh}: ${e.message}, försöker igen`); try { await ettSet(lang, enh); } catch (e2) { fel.push(`${lang} ${enh}: ${e2.message}`); } }
}
await br.close(); srv.close();
if (fel.length) { console.log(fel.join('\n')); process.exit(1); }
