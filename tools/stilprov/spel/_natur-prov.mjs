// Bilder av naturen: node tools/stilprov/spel/_natur-prov.mjs [jobb ...]   → shots/miljo-natur/*.jpg
// Jobb: karta-<omr>[-ligg], strid-<omr>[-ligg|-nar], galleri-<grupp>, fore-karta-<omr>, fore-strid-ang, alla (standard: alla efter-bilder)
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../../serve.mjs';
const OUT = 'D:/GamesProjects/heroes-tycoon/shots/miljo-natur/'; fs.mkdirSync(OUT, { recursive: true });
const OMR = ['ang', 'skog', 'krypta', 'glod', 'skymning'];
const GRUPP = {
  ang: 'lov1,lov2,lov3,bjork',
  barr: 'gran1,gran2,gran3,buske1,buske2',
  ang2: 'sten1,sten2,sten3,klippa1,klippa2,blommor,vass',
  bygg: 'kvarn,stuga,gard,bro,brunn,nod,nod_boss',
  skog: 'jattetrad,svampar,stock,tornsnar,rotbage,mossa',
  krypta: 'valv,kolonn,kolonn_bruten,grav1,grav2,grav3,kryptingang,dodtrad1,dodtrad2,kandelaber',
  glod: 'basalt,lavasten,obsidian,vulkan',
  skymning: 'morktorn,ruin,kristall,staty',
};
let jobb = process.argv.slice(2); if (!jobb.length || jobb[0] === 'alla') jobb = [...OMR.flatMap((o) => [`karta-${o}`, `karta-${o}-ligg`, `strid-${o}`, `strid-${o}-ligg`])];
if (jobb[0] === 'galleri') jobb = Object.keys(GRUPP).map((g) => 'galleri-' + g);
if (jobb[0] === 'fore') jobb = ['fore-karta-ang', 'fore-karta-skog', 'fore-karta-krypta', 'fore-karta-glod', 'fore-strid-ang', 'fore-karta-ang-ligg', 'fore-strid-ang-ligg'];
const PORT = 8992, srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const fel = [];
for (const j of jobb) {
  const fore = j.startsWith('fore-'), d = j.replace(/^fore-/, '').split('-'), [vy, omr] = d, ligg = d.includes('ligg'), nar = d.includes('nar');
  const vp = vy === 'galleri' ? { width: 1600, height: 900 } : ligg ? { width: 844, height: 390 } : { width: 390, height: 844 };
  const pg = await br.newPage({ viewport: vp, deviceScaleFactor: vy === 'galleri' ? 1 : 2 });
  pg.on('pageerror', (e) => fel.push(j + ': ' + e.message)); pg.on('console', (c) => { if (c.type() === 'error') fel.push(j + ': ' + c.text()); });
  const qs = vy === 'galleri' ? `vy=galleri&grupp=${GRUPP[omr]}` : `vy=${vy}&omr=${omr}&pan=${process.env.PAN || 0}${fore ? '&gammal=1' : ''}${nar ? '&nar=1' : ''}${process.env.RAM ? '&ram=1' : ''}`;
  await pg.goto(`http://127.0.0.1:${PORT}/tools/stilprov/spel/_natur-prov.html?test=1&${qs}`);
  try { await pg.waitForFunction(() => window.klar, null, { timeout: 120000 }); } catch (e) { fel.push(j + ': tidsgräns'); }
  await pg.waitForTimeout(400);
  const s = await pg.evaluate(() => window.stat);
  await pg.screenshot({ path: OUT + j + '.jpg', type: 'jpeg', quality: 80 });
  console.log(j, JSON.stringify(s));
  await pg.close();
}
console.log(fel.length ? 'FEL:\n' + [...new Set(fel)].join('\n') : 'INGA FEL');
await br.close(); srv.close();
