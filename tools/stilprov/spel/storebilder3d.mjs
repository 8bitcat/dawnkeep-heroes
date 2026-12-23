// Skärmbilder till App Store ur 3D-spelet i appbygget (rapporten 2p7), stående och utan rubriker. Kör först node app/build.mjs --3d.
//   node tools/stilprov/spel/storebilder3d.mjs [en|sv|de,fr,…] [iphone69|iphone65|ipad]   (utan språk: alla 15, utan enhet: iphone69 och ipad)
//   → app/store/skarmbilder-3d/<språk>/<enhet>-N.png
// Bilderna: 1 superslaget i bosstriden, 2 förmågorna i striden, 3 borgen, 4 kartan, 5 en hjälte med utrustning, 6 segern.
// Datumet låses (dag=2026-12-14) så att vinterns snö inte kommer med. Vännerservern och mätningen svarar med låtsassvar.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const { startServer } = await import(new URL('../../serve.mjs', import.meta.url).href);
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
const ARG = process.argv.slice(2);
const SPRAK = ARG[0] ? ARG[0].split(',') : ALLA;
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 } };
const ENHETER = ARG[1] ? [ARG[1]] : ['iphone69', 'ipad'];
const DAG = '2026-12-14', PORT = 9400 + Math.floor(Math.random() * 300);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const fel = [];

// en spelare som kommit en bit: fem hjältar, tre områden klara, bra utrustning
function sparfil() {
  const nu = Date.now();
  const hj = [['knight', 'Rowan', 'sword', 'heavy', 19], ['cleric', 'Mira', 'mace', 'robe', 18], ['mage', 'Pell', 'staff', 'robe', 19], ['rogue', 'Kit', 'daggers', 'light', 18], ['ranger', 'Fenna', 'bow', 'light', 17]];
  localStorage.setItem('dawnkeep.save', JSON.stringify({ v: 1, gold: 8650, feathers: 4, nextId: 6, party: [1, 2, 3], inv: ['ring4'],
    heroes: hj.map(([cls, name, w, a, lvl], i) => ({ id: i + 1, cls, name, lvl, xp: 40, gear: { w: w + '4', a: a + '4', c: i < 3 ? 'ring3' : 'boots3' }, skin: 0, hair: 1, seenLvl: lvl, isNew: false })),
    prog: [[3, 3, 3, 3, 3, 3], [3, 3, 3, 3, 3, 3], [3, 3, 2, 3, 3, 0], [], []], b: { treasury: 4, forge: 4, chapel: 3, yard: 3 }, treasuryT: nu - 3 * 3600e3, yardT: nu,
    firstWin: true, sessions: 9, lastSeen: nu - 3600e3, offer: nu, stats: { wins: 30, losses: 2, bursts: 12, kills: 160, bosses: 2, threeStar: 20, bounties: 3, today: { d: '', n: 0 } } }));
  localStorage.setItem('dk3d.guide', 'klar'); localStorage.setItem('dk3d.tips', JSON.stringify(['borgen', 'superslag', 'trana']));
}

async function ettSet(lang, enh) {
  const E = ENHET[enh];
  const ctx = await br.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr, locale: lang });
  await ctx.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await ctx.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[]}' }));
  await ctx.addInitScript(sparfil);
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => fel.push(`${lang} ${enh}: ${e.message}`));
  const mapp = path.join(ROOT, 'app', 'store', 'skarmbilder-3d', lang); fs.mkdirSync(mapp, { recursive: true });
  const ta = async (n) => { await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(mapp, `${enh}-${n}.png`) }); };
  const dolj = () => pg.evaluate(() => { document.querySelector('#modal').hidden = true; document.querySelector('#toast').style.opacity = 0; });
  await pg.goto(`http://127.0.0.1:${PORT}/app/www/index.html?lang=${lang}&dag=${DAG}`);
  await pg.waitForFunction(() => window.klar === true, null, { timeout: 180000 });
  await pg.click('#bSpela'); await pg.waitForFunction(() => !document.querySelector('#borg').hidden, null, { timeout: 120000 });
  await pg.waitForTimeout(2500); await dolj();
  // 3 borgen
  await pg.waitForTimeout(800); await ta(3);
  // 5 en hjälte med utrustning
  await pg.click('#meny [data-s="hjaltar"]'); await pg.waitForTimeout(700); await pg.click('#hjalteLista [data-h="1"]'); await pg.waitForTimeout(800); await ta(5); await dolj();
  // 4 kartan (Den sjunkna kryptan, där nästa uppdrag finns)
  await pg.click('#meny [data-s="karta"]'); await pg.waitForTimeout(3200); await ta(4);
  // striden: kryptans boss
  await pg.evaluate(() => window.spel.startaStrid(2, 5));
  await pg.waitForFunction(() => window.spel.lage().strid?.val, null, { timeout: 120000 });
  // 2 förmågorna: vänta på magikern och öppna förmågorna
  for (let i = 0; i < 20; i++) { const c = await pg.evaluate(() => window.spel.BT.val?.u?.cls); if (c === 'mage') break; await pg.click('#bSlag'); await pg.waitForFunction(() => window.spel.lage().strid?.val || window.spel.lage().strid?.over, null, { timeout: 60000 }); }
  await pg.waitForTimeout(600); await pg.click('#bForm'); await pg.waitForTimeout(700); await ta(2); await pg.click('#bForm');
  // 1 superslaget (Pells Solstorm): fyll bara magikerns mätare, slå med de andra tills hans tur börjar med knappen redo, håll den och ta bilden mitt i slaget
  const fyll = () => pg.evaluate(() => { for (const u of window.spel.BT.B.heroes) if (u.cls === 'mage') u.burst = 100; });
  await fyll(); await pg.click('#bSlag').catch(() => {});
  for (let i = 0; i < 10; i++) { await pg.waitForFunction(() => window.spel.lage().strid?.val || window.spel.lage().strid?.over, null, { timeout: 60000 }); await pg.waitForTimeout(400);
    if (await pg.evaluate(() => window.spel.BT.val?.u?.cls === 'mage' && !document.querySelector('#bSuper').disabled)) break; await fyll(); await pg.click('#bSlag').catch(() => {}); }
  const b = await pg.locator('#bSuper').boundingBox();
  if (b) { await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.waitForTimeout(1600); await pg.mouse.up(); if (process.env.TIDER) { for (const t of [300, 400, 400, 400, 400, 400]) { await pg.waitForTimeout(t); await pg.screenshot({ path: path.join(mapp, `tid-${Date.now()}.png`) }); } } else { // laddningens «NIVÅ 2» bleknar just då och ser ut som en dubbeltext i en stillbild – dölj den bara i bilden
      // bilden tas när slaget träffar (ljuset och skadan syns). Av siffrorna som ligger ovanpå varandra i en stillbild behålls en stor och en text.
      await pg.addStyleTag({ content: '.tal.niva,.tal[data-dold]{visibility:hidden!important}' }); await pg.waitForFunction(() => document.querySelector('.tal.krit'), null, { timeout: 20000, polling: 'raf' });
      await pg.evaluate(() => { const rensa = () => { document.querySelectorAll('.tal').forEach((e) => { const typ = ['krit', 'text'].find((t) => e.classList.contains(t)); if (!typ || document.querySelector('.tal.' + typ) !== e) e.dataset.dold = 1; }); requestAnimationFrame(rensa); }; rensa(); });
      await pg.screenshot({ path: path.join(mapp, `${enh}-1.png`) }); } }
  // 6 segern
  await pg.evaluate(() => { window.spel.auto(true); window.spel.fart(3); });
  await pg.waitForFunction(() => window.spel.lage().strid?.over, null, { timeout: 400000 });
  await pg.waitForFunction(() => !document.querySelector('#modal').hidden, null, { timeout: 30000 }); await pg.waitForTimeout(3200); await pg.evaluate(() => { document.querySelector('#toast').style.opacity = 0; }); await ta(6);
  await ctx.close();
  console.log(`✓ ${lang} ${enh}`);
}

for (const lang of SPRAK) for (const enh of ENHETER) { try { await ettSet(lang, enh); } catch (e) { fel.push(`${lang} ${enh}: ${e.message.split('\n')[0]}`); console.log(`✗ ${lang} ${enh}`); } }
await br.close(); srv.close();
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'INGA FEL');
process.exit(fel.length ? 1 : 0);
