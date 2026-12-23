// Prov av det spelbara spelet: node tools/stilprov/spel/prov.mjs [sida]  → shots/spel3d/*.jpg
// Spelar som en ny spelare: titeln, borgen, kartan, förberedelsen, en strid på auto (fart ×2) och segern.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const SID = '/' + (process.argv[2] || 'tools/stilprov/spel/index.html').replace(/^\//, '');
const OUT = new URL('../../../shots/spel3d/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8987), srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: false });
// vännerservern tar inte emot anrop från 127.0.0.1 (CORS), så den svarar här med ett låtsassvar
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"kod":"482915","vanner":[]}' }));
const errs = []; pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); pg.on('console', (c) => { if (c.type() === 'error') errs.push(c.text()); });
const bild = (n) => pg.screenshot({ path: OUT + n + '.jpg', quality: 82, type: 'jpeg' });
const vanta = (ms) => pg.waitForTimeout(ms);
const lage = () => pg.evaluate(() => window.spel.lage());
await pg.goto(`http://127.0.0.1:${PORT}${SID}${SID.includes('?') ? '&' : '?'}test=1`);
await pg.waitForFunction(() => window.klar, null, { timeout: 90000 });
await pg.evaluate(() => localStorage.clear());
await vanta(1500); await bild('01-titel');
await pg.click('#bSpela'); await pg.waitForFunction(() => window.spel.lage().skarm === 'borg', null, { timeout: 120000 }); await vanta(2500); await bild('02-borg');
await pg.click('[data-k="forge"]', { force: true }).catch((e) => errs.push('smedjan: ' + e.message.split('\n')[0])); await vanta(600); await bild('03-smedja'); await pg.click('#modal .stang');
await pg.click('#bCta'); await pg.waitForSelector('#modal:not([hidden])', { timeout: 60000 }); await vanta(1200); await bild('04-forbered');
await pg.click('#modal .stang'); await vanta(800); await bild('05-karta');
await pg.click('[data-i="0"]'); await vanta(500); await pg.click('#bStrid');
await pg.waitForFunction(() => window.spel.lage().skarm === 'strid', null, { timeout: 120000 }); await vanta(2500); await bild('06-strid-start');
// första turen för hand om det är en hjälte: slag
for (let k = 0; k < 40; k++) { const l = await lage(); if (l.strid?.val) break; await vanta(300); }
await bild('07-strid-val'); await pg.click('#bForm').catch(() => {}); await vanta(500); await bild('08-formagor'); await pg.click('#bForm').catch(() => {});
await pg.click('#bSlag').catch(() => {}); await vanta(450); await bild('09-slag'); await vanta(900); await bild('10-slag2');
await pg.evaluate(() => { window.spel.auto(true); window.spel.fart(2); });
let n = 11; for (let k = 0; k < 240; k++) { const l = await lage(); if (l.modal || l.strid?.over) break; if (k % 12 === 6 && n < 18) await bild(String(n++) + '-strid'); await vanta(500); }
await vanta(3500); await bild('20-resultat');
console.log(JSON.stringify(await lage()));
// Hjältar och butik
await pg.click('#bKarta').catch(() => {}); await vanta(1500); await bild('21-karta-efter');
await pg.click('#meny [data-s="hjaltar"]'); await vanta(800); await bild('22-hjaltar');
await pg.click('.hkort'); await vanta(600); await bild('23-hjalte'); await pg.click('#modal .stang');
await pg.click('#meny [data-s="butik"]'); await vanta(600); await bild('24-butik');
console.log(errs.length ? 'FEL:\n' + [...new Set(errs)].join('\n') : 'INGA FEL');
await br.close(); srv.close();
