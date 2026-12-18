// Kontrollbilder av Gröndalsängarnas monster: node tools/stilprov/mockup/monsterbilder.mjs → shots/monster/<namn>-<klipp>.jpg
// Porträtt (ansiktet), helfigur i vila och helfigur i attackens träffbild, snett framifrån och från sidan.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const AV = { glob: [2.2, 4.5, 1.9], wolf: [1.7, 3.4, 1], boar: [2.5, 4.2, 1.7] }; // kameraavstånd i vila och liggande
const TRAFF = { glob: 15 / 36, wolf: 16 / 36, boar: 17 / 39 }; // träffbilden som andel av attack-klippet
const val = process.argv.slice(2), namn = val.length ? val : ['glob', 'wolf', 'boar'];
const BILDER = namn.flatMap((n) => [
  { namn: `${n}-portratt`, q: `scen=portratt&hjalte=${n}&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-skrik`, q: `scen=portratt&hjalte=${n}&u=skrik&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-idle`, q: `scen=helfigur&hjalte=${n}&rot=0.6&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-idle-sida`, q: `scen=helfigur&hjalte=${n}&rot=1.45&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=1.2&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-dod`, q: `scen=helfigur&hjalte=${n}&klipp=dod&t=0.99&rot=0.9&u=dod&avst=${AV[n][1]}`, w: 360, h: 420 },
]);
const OUT = new URL('../../../shots/monster/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8986), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const fel = [];
for (const b of BILDER) {
  const pg = await br.newPage({ viewport: { width: b.w, height: b.h }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => fel.push(`${b.namn}: ${e.message}`)); pg.on('console', (c) => c.type() === 'error' && fel.push(`${b.namn}: ${c.text()}`));
  await pg.goto(`http://127.0.0.1:${PORT}/tools/stilprov/mockup/scen.html?${b.q}`);
  try { await pg.waitForFunction(() => window.klar, null, { timeout: 90000 }); } catch { fel.push(`${b.namn}: blev aldrig klar`); await pg.close(); continue; }
  await pg.screenshot({ path: `${OUT}${b.namn}.jpg`, type: 'jpeg', quality: 88 }); console.log(b.namn); await pg.close();
}
console.log(fel.length ? 'FEL:\n' + [...new Set(fel)].join('\n') : 'INGA FEL');
await br.close(); srv.close();
