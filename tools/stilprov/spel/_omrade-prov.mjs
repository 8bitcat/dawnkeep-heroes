// Strid i varje område (alla uppdrag eller bara bossen) med auto: node tools/stilprov/spel/_omrade-prov.mjs [r ...] [--alla]
// → shots/omraden/r<r>-q<i>-{start,mitt}.jpg. Testar att modellerna laddas och att kameran får med alla.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const A = process.argv.slice(2), ALLA = A.includes('--alla'), OMR = A.filter((a) => /^\d$/.test(a)).map(Number);
const PORT = +(process.env.PORT || 8978), srv = await startServer(PORT), UT = 'shots/omraden'; fs.mkdirSync(UT, { recursive: true });
const SID = process.env.SID || '/tools/stilprov/spel/index.html';
const b = await chromium.launch({ args: ['--use-angle=d3d11'] }), pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') fel.push(m.text()); });
await pg.goto(`http://127.0.0.1:${PORT}${SID}?test=1`); await pg.waitForFunction(() => window.klar, null, { timeout: 180000 });
await pg.evaluate(() => localStorage.setItem('dk3d.guide', 'klar'));
await pg.click('#bSpela'); await pg.waitForSelector('#borg:not([hidden])', { timeout: 120000 });
for (const r of OMR.length ? OMR : [0, 1, 2, 3, 4]) for (const i of ALLA ? [0, 1, 2, 3, 4, 5] : [5]) {
  await pg.evaluate(() => { for (const h of window.spel.S.heroes) { h.lvl = 30; } });
  await pg.evaluate(([r, i]) => window.spel.startaStrid(r, i), [r, i]);
  await pg.waitForSelector('#strid:not([hidden])', { timeout: 120000 }); await pg.waitForTimeout(2500);
  await pg.screenshot({ path: `${UT}/r${r}-q${i}-start.jpg`, quality: 80 });
  await pg.evaluate(() => { window.spel.auto(true); window.spel.fart(3); });
  await pg.waitForTimeout(7000); await pg.screenshot({ path: `${UT}/r${r}-q${i}-mitt.jpg`, quality: 80 });
  await pg.waitForFunction(() => window.spel.lage().strid?.over, null, { timeout: 240000 }).catch(() => fel.push(`r${r} q${i}: striden tog inte slut`));
  console.log(`r${r} q${i}`, JSON.stringify(await pg.evaluate(() => window.spel.lage().strid)));
  await pg.evaluate(() => { window.spel.auto(false); return window.spel.visa('borg'); }); await pg.waitForTimeout(500);
}
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'INGA FEL');
await b.close(); process.exit(0);
