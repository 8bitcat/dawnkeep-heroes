// Kontrollbilder av Törnskogens monster: node tools/stilprov/mockup/monsterbilder_skog.mjs [mossglob shroom bat treant] → shots/monster-skog/<namn>-<bild>.jpg
// Porträtt (ansiktet), skrik, helfigur i vila (snett och från sidan), attackens träffbild (snett och från sidan), extra förmåga, träff och död.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const AV = { mossglob: [2.3, 3.0, 3.6], shroom: [1.7, 2.2, 2.4], bat: [1.9, 2.6, 1.6], treant: [1.45, 1.9, 1.5] }; // kameraavstånd: helfigur, liggande, porträtt
const TRAFF = { mossglob: 16 / 36, shroom: 16 / 36, bat: 16 / 36, treant: 16 / 36 }; // träffbilden som andel av attack-klippet
const EXTRA = { shroom: 18 / 40, bat: 18 / 40, treant: 18 / 40 }; // attack2: toppen
const val = process.argv.slice(2), namn = val.length ? val : Object.keys(AV);
const BILDER = namn.flatMap((n) => [
  { namn: `${n}-portratt`, q: `scen=portratt&hjalte=${n}&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-skrik`, q: `scen=portratt&hjalte=${n}&u=skrik&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-idle`, q: `scen=helfigur&hjalte=${n}&rot=0.6&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-idle-sida`, q: `scen=helfigur&hjalte=${n}&rot=1.45&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=1.2&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack-sida`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=1.57&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  ...(EXTRA[n] ? [{ namn: `${n}-attack2`, q: `scen=helfigur&hjalte=${n}&klipp=attack2&t=${EXTRA[n]}&rot=0.9&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 }] : []),
  { namn: `${n}-hit`, q: `scen=helfigur&hjalte=${n}&klipp=hit&t=0.2&rot=0.9&u=ont&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-dod`, q: `scen=helfigur&hjalte=${n}&klipp=dod&t=0.99&rot=0.9&u=dod&avst=${AV[n][1]}`, w: 360, h: 420 },
]);
const OUT = new URL('../../../shots/monster-skog/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8993), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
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
