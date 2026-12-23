// Snabbprov av 3D-spelet (tools/stilprov/spel) i Playwright: node tools/prov3d.mjs <ut-mapp> [lang] [ny|lang] [--app]
// Spelar titel → borgen (guiden) → kartan → uppdragsrutan → striden (två drag) och tar en bild av varje steg, plus
// borgens byggnader, hjältarna och butiken. Skriver konsolfel och returnerar exit 1 om något gick fel.
// --app: provar det byggda app/www (kör först node app/build.mjs --3d), annars källkoden direkt.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { startServer } = await import('./serve.mjs');
const OUT = path.resolve(process.argv[2] || 'shots/prov3d'); fs.mkdirSync(OUT, { recursive: true });
const SPRAK = process.argv[3] || 'en', LAGE = process.argv[4] || 'ny', APP = process.argv.includes('--app');
const PORT = +(process.env.PORT || 8970 + Math.floor(Math.random() * 20));
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, locale: SPRAK });
await ctx.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
// vännerservern tar inte emot anrop från 127.0.0.1 (CORS), så den svarar här med ett låtsassvar
await ctx.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"kod":"482915","vanner":[]}' }));
const KEY = APP ? 'dawnkeep.save' : 'dawnkeep3d:dawnkeep.save', GK = APP ? 'dk3d.guide' : 'dawnkeep3d:dk3d.guide';
if (LAGE === 'lang') await ctx.addInitScript(([KEY, GK]) => {
  if (localStorage.getItem(KEY)) return; const nu = Date.now();
  const hj = [['knight', 'Rowan', 'sword', 'heavy', 12], ['cleric', 'Mira', 'mace', 'robe', 11], ['mage', 'Pell', 'staff', 'robe', 12], ['rogue', 'Kit', 'daggers', 'light', 10]];
  localStorage.setItem(KEY, JSON.stringify({ v: 1, gold: 4200, feathers: 3, nextId: 5, party: [1, 2, 3], inv: ['sword4', 'staff4', 'ring3', 'heavy4'],
    heroes: hj.map(([cls, name, w, a, lvl], i) => ({ id: i + 1, cls, name, lvl, xp: 30, gear: { w: w + '3', a: a + '3', c: i < 3 ? 'ring2' : '' }, skin: 0, hair: 1, seenLvl: lvl, isNew: false })),
    prog: [[3, 3, 2, 3, 3, 3], [3, 2, 0], [], [], []], b: { treasury: 3, forge: 3, chapel: 2, yard: 2 }, treasuryT: nu - 5 * 3600e3, yardT: nu,
    firstWin: true, sessions: 6, lastSeen: nu - 3600e3, stats: { wins: 9, losses: 1, bursts: 3, kills: 40, bosses: 1, threeStar: 6, bounties: 0, today: { d: '', n: 0 } } }));
  localStorage.setItem(GK, 'klar');
}, [KEY, GK]);
const pg = await ctx.newPage();
const fel = []; pg.on('pageerror', (e) => fel.push('pageerror: ' + e.message)); pg.on('console', (c) => { if (c.type() === 'error' && !/favicon|404/.test(c.text())) fel.push(c.text()); });
const v = (ms) => pg.waitForTimeout(ms);
let n = 0; const bild = async (namn) => { await pg.screenshot({ path: path.join(OUT, `${String(++n).padStart(2, '0')}-${namn}.png`) }); };
const klick = async (sel, t = 8000) => { try { await pg.locator(sel).first().click({ timeout: t }); return true; } catch (e) { fel.push(`klick ${sel}: ${e.message.split('\n')[0]}`); return false; } };
const url = APP ? `/app/www/index.html?lang=${SPRAK}` : `/tools/stilprov/spel/index.html?lang=${SPRAK}`;
await pg.goto(`http://127.0.0.1:${PORT}${url}`);
await pg.waitForFunction(() => window.klar === true, null, { timeout: 120000 });
await v(800); await bild('titel');
await klick('#bSpela'); await pg.waitForFunction(() => !document.querySelector('#borg').hidden, null, { timeout: 120000 }); await v(1500); await bild('borg');
if (process.env.EXTRA) { const { pathToFileURL } = await import('node:url'); const f = await import(pathToFileURL(path.resolve(process.env.EXTRA)).href); await f.default({ pg, v, bild, klick, fel }); }
for (const k of ['treasury', 'forge']) { await klick(`#borgEtiketter [data-k="${k}"]`); await v(500); await bild('bygg-' + k); await pg.evaluate(() => { document.querySelector('#modal').hidden = true; }); }
await klick('#meny [data-s="hjaltar"]'); await v(600); await bild('hjaltar');
await klick('#hjalteLista [data-h]'); await v(600); await bild('hjalte'); await pg.evaluate(() => { document.querySelector('#modal').hidden = true; });
await klick('#meny [data-s="butik"]'); await v(600); await bild('butik');
await klick('#meny [data-s="borg"]'); await v(800);
await klick('#bCta'); await v(2500); await bild('karta-forbered');
await klick('#bStrid'); await pg.waitForFunction(() => window.spel.lage().strid?.val, null, { timeout: 120000 }); await v(600); await bild('strid');
await klick('#bForm'); await v(400); await bild('formagor'); await klick('#bForm');
await klick('#bSlag'); await v(4000); await bild('strid-efter-slag');
const lage = await pg.evaluate(() => window.spel.lage());
console.log(JSON.stringify({ sprak: SPRAK, lage: LAGE, skarm: lage.skarm, strid: lage.strid, bilder: n, fel }, null, 0));
await br.close(); srv.close();
process.exit(fel.length ? 1 : 0);
