// Kontrollbilder av Glödtopparnas monster: node tools/stilprov/mockup/monsterbilder_glod.mjs [namn ...] → shots/monster-glod/<namn>-<klipp>.jpg
// Porträtt (ansiktet), skrik, helfigur i vila (snett framifrån och från sidan), attackens träffbild, attack2 och döden.
// Kopia av monsterbilder.mjs med egen port (8995) och egen bildmapp; scen.js läser h_<namn>.glb och ansikten/jpg/<namn>-<u>.jpg.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const AV = { salamander: [2.5, 3.6, 2.6], golem: [1.35, 5, 1.6], imp: [1.6, 3, 1.4], wyvern: [1.4, 4, 1.6] }; // kameraavstånd i vila, liggande, porträtt
const TRAFF = { salamander: 16 / 36, golem: 17 / 38, imp: 16 / 36, wyvern: 18 / 40 }; // träffbilden som andel av attack-klippet
const A2 = { salamander: 17 / 36, golem: 18 / 40, imp: 16 / 36, wyvern: 18 / 40 };
const val = process.argv.slice(2), namn = val.length ? val : ['salamander', 'golem', 'imp', 'wyvern'];
const BILDER = namn.flatMap((n) => [
  { namn: `${n}-portratt`, q: `scen=portratt&hjalte=${n}&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-skrik`, q: `scen=portratt&hjalte=${n}&u=skrik&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-idle`, q: `scen=helfigur&hjalte=${n}&rot=0.6&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-idle-sida`, q: `scen=helfigur&hjalte=${n}&rot=1.57&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=1.57&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack-snett`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=0.9&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack2`, q: `scen=helfigur&hjalte=${n}&klipp=attack2&t=${A2[n]}&rot=1.2&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-hit`, q: `scen=helfigur&hjalte=${n}&klipp=hit&t=0.2&rot=1.2&u=ont&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-dod`, q: `scen=helfigur&hjalte=${n}&klipp=dod&t=0.99&rot=1.4&u=dod&avst=${AV[n][1]}`, w: 360, h: 420 },
]);
const OUT = new URL('../../../shots/monster-glod/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8995), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const fel = [];
const bara = process.env.BARA ? process.env.BARA.split(',') : null; // BARA=portratt,attack → bara de bilderna
for (const b of BILDER) {
  if (bara && !bara.some((x) => b.namn.endsWith('-' + x))) continue;
  const pg = await br.newPage({ viewport: { width: b.w, height: b.h }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => fel.push(`${b.namn}: ${e.message}`)); pg.on('console', (c) => c.type() === 'error' && fel.push(`${b.namn}: ${c.text()}`));
  await pg.goto(`http://127.0.0.1:${PORT}/tools/stilprov/mockup/scen.html?${b.q}`);
  try { await pg.waitForFunction(() => window.klar, null, { timeout: 90000 }); } catch { fel.push(`${b.namn}: blev aldrig klar`); await pg.close(); continue; }
  await pg.screenshot({ path: `${OUT}${b.namn}.jpg`, type: 'jpeg', quality: 88 }); console.log(b.namn); await pg.close();
}
console.log(fel.length ? 'FEL:\n' + [...new Set(fel)].join('\n') : 'INGA FEL');
await br.close(); srv.close();
