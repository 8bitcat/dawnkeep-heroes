// Tar stillbilderna till skärmskissen: node tools/stilprov/mockup/bilder.mjs [namn ...] → shots/mockup/<namn>.jpg + ankare.json
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const H = ['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann'];
const BILDER = [
  ...H.map((n) => ({ namn: `p-${n}`, q: `scen=portratt&hjalte=${n}`, w: 160, h: 160 })),
  ...H.map((n) => ({ namn: `pg-${n}`, q: `scen=portratt&hjalte=${n}&u=glad`, w: 160, h: 160 })),
  { namn: 'p-tornling', q: 'scen=portratt&hjalte=tornling', w: 160, h: 160 },
  { namn: 'p-tornling-skrik', q: 'scen=portratt&hjalte=tornling&u=skrik', w: 160, h: 160 },
  ...['rowan', 'pell', 'aurelia', 'kit'].map((n) => ({ namn: `f-${n}`, q: `scen=helfigur&hjalte=${n}`, w: 360, h: 420 })),
  { namn: 'f-aurelia-seger', q: 'scen=helfigur&hjalte=aurelia&klipp=seger&t=0.85', w: 360, h: 420 },
  { namn: 'f-kit-seger', q: 'scen=helfigur&hjalte=kit&klipp=seger&t=0.85&u=seger', w: 360, h: 420 },
  { namn: 'grupp', q: 'scen=grupp', w: 390, h: 600 },
  { namn: 'borg', q: 'scen=borg', w: 390, h: 340 },
  { namn: 'borg-enbit', q: 'scen=borg&lage=enbit', w: 390, h: 340 },
  ...['ang', 'skog', 'krypta', 'glod'].map((o) => ({ namn: `karta-${o}`, q: `scen=karta&omr=${o}${o === 'ang' ? '' : '&figurer=0'}`, w: 390, h: 230 })),
  { namn: 'strid-start', q: 'scen=strid', w: 390, h: 560 },
  { namn: 'strid-seger', q: 'scen=strid&lage=seger', w: 390, h: 400 },
];
// bilder ur själva stridsarenan (effekterna finns där): hjälte, drag, tid i sekunder
const ARENA = [['a-rowan-super', 'rowan', 'super', 0.66], ['a-rowan-slag', 'rowan', 'slag1', 0.5], ['a-mira-skydd', 'mira', 'trollB', 1.25], ['a-pell-eld', 'pell', 'trollA', 0.62], ['a-tornling', 'rowan', 'monster', 0.56]];
const val = process.argv.slice(2), lista = val.length ? BILDER.filter((b) => val.some((v) => b.namn.startsWith(v))) : BILDER;
const OUT = new URL('../../../shots/mockup/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8985), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ankFil = OUT + 'ankare.json', ank = fs.existsSync(ankFil) ? JSON.parse(fs.readFileSync(ankFil, 'utf8')) : {}, fel = [];
for (const b of lista) {
  const pg = await br.newPage({ viewport: { width: b.w, height: b.h }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => fel.push(`${b.namn}: ${e.message}`)); pg.on('console', (c) => c.type() === 'error' && fel.push(`${b.namn}: ${c.text()}`));
  await pg.goto(`http://127.0.0.1:${PORT}/tools/stilprov/mockup/scen.html?${b.q}`);
  try { await pg.waitForFunction(() => window.klar, null, { timeout: 90000 }); } catch { fel.push(`${b.namn}: blev aldrig klar`); await pg.close(); continue; }
  await pg.screenshot({ path: `${OUT}${b.namn}.jpg`, type: 'jpeg', quality: 90 });
  const a = await pg.evaluate(() => window.ankare); if (Object.keys(a).length) ank[b.namn] = a;
  console.log(b.namn); await pg.close();
}
for (const [namn, hj, drag, tid] of ARENA.filter(([n]) => !val.length || val.some((v) => n.startsWith(v)))) {
  const pg = await br.newPage({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2 }); pg.on('pageerror', (e) => fel.push(`${namn}: ${e.message}`));
  await pg.goto(`http://127.0.0.1:${PORT}/tools/stilprov/arena/index.html?film=1&hjalte=${hj}`);
  await pg.addStyleTag({ content: '#app>:not(#scen){display:none!important}#scen>:not(canvas):not(#tal):not(#banner):not(#vinj){display:none!important}' });
  await pg.waitForFunction(() => window.klar, null, { timeout: 60000 });
  const tick = (s) => pg.evaluate((n) => { for (let i = 0; i < n; i++) window.tick(1 / 30); }, Math.round(s * 30));
  await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await tick(1.2);
  await pg.evaluate((d) => window.gor(d, { niva: 3 }), drag); await tick(tid);
  await pg.locator('#scen').screenshot({ path: `${OUT}${namn}.jpg`, type: 'jpeg', quality: 90 }); console.log(namn); await pg.close();
}
fs.writeFileSync(ankFil, JSON.stringify(ank, null, 1));
console.log(fel.length ? 'FEL:\n' + [...new Set(fel)].join('\n') : 'INGA FEL');
await br.close(); srv.close();
