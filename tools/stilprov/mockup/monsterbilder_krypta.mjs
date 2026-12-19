// Kontrollbilder av Den sjunkna kryptans monster: node tools/stilprov/mockup/monsterbilder_krypta.mjs [skeleton wraith gloomglob warden]
// → shots/monster-krypta/<namn>-<bild>.jpg. Porträtt, skrik, helfigur i vila (snett och från sidan), attackens träffbild
// (snett och från sidan), förmågan (attack2) och döden. Servern körs på port 8994 (PORT=… ändrar).
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
// kameraavstånd: [helfigur, liggande, porträtt]; porträttet riktas mot huvudbenet
const AV = { skeleton: [1.15, 2.6, 1.25], wraith: [1.1, 4.0, 1.3], gloomglob: [2.5, 5.5, 4.4], warden: [1.6, 2.2, 1.2] };
const TRAFF = { skeleton: 16 / 36, wraith: 16 / 36, gloomglob: 16 / 36, warden: 16 / 36 }; // träffbilden som andel av attack-klippet
const F2 = { skeleton: 0.5, wraith: 18 / 40, gloomglob: 18 / 42, warden: 18 / 40 }; // förmågans visade bild
const val = process.argv.slice(2), namn = val.length ? val : ['gloomglob', 'skeleton', 'wraith', 'warden'];
const BILDER = namn.flatMap((n) => [
  { namn: `${n}-portratt`, q: `scen=portratt&hjalte=${n}&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-skrik`, q: `scen=portratt&hjalte=${n}&u=skrik&avst=${AV[n][2]}`, w: 240, h: 240 },
  { namn: `${n}-idle`, q: `scen=helfigur&hjalte=${n}&rot=0.6&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-idle-sida`, q: `scen=helfigur&hjalte=${n}&rot=1.45&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=1.0&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack-sida`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=${TRAFF[n]}&rot=1.57&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-laddar`, q: `scen=helfigur&hjalte=${n}&klipp=attack&t=0.25&rot=1.57&u=neutral&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-attack2`, q: `scen=helfigur&hjalte=${n}&klipp=attack2&t=${F2[n]}&rot=1.0&u=skrik&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-hit`, q: `scen=helfigur&hjalte=${n}&klipp=hit&t=0.22&rot=1.3&u=ont&avst=${AV[n][0]}`, w: 360, h: 420 },
  { namn: `${n}-dod`, q: `scen=helfigur&hjalte=${n}&klipp=dod&t=0.99&rot=0.9&u=dod&avst=${AV[n][1]}`, w: 360, h: 420 },
]);
const OUT = new URL('../../../shots/monster-krypta/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8994), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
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
