// Fotar stilprovet i 3D: node tools/stilprov/foto.mjs [flat mjuk toon] → shots/stilprov/3d-<mat>.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../serve.mjs';
const OUT = new URL('../../shots/stilprov/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const mats = process.argv.slice(2).length ? process.argv.slice(2) : ['flat', 'mjuk', 'toon'];
const srv = await startServer(8993), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844), TAG = process.env.VW ? '-bred' : '';
const pg = await br.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
for (const m of mats) {
  await pg.goto(`http://127.0.0.1:8993/tools/stilprov/stil3d.html?mat=${m}`);
  await pg.waitForFunction(() => window.klar, null, { timeout: 30000 }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + `3d-${m}${TAG}.png` }); console.log('ok', m);
}
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
await br.close(); srv.close();
