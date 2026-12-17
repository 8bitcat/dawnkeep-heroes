// Fotograferar de åtta animehjältarna: node tools/stilprov/hjaltar.mjs [namn ...] → shots/hjaltar/<namn>-<vy>.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../serve.mjs';
const N = process.argv.slice(2).length ? process.argv.slice(2) : ['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann'];
const OUT = new URL('../../shots/hjaltar/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const srv = await startServer(8996), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 360, height: 480 }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
await pg.goto(`http://127.0.0.1:8996/tools/stilprov/modell.html?m=${N.map((n) => 'h_' + n).join(',')}`);
await pg.waitForFunction(() => window.klar, null, { timeout: 60000 }).catch(() => {});
for (const n of N) for (const vy of ['fram', 'sida', 'bak', 'ansikte']) {
  await pg.evaluate((o) => window.visa?.(o), { m: 'h_' + n, anim: 'idle', t: 0, vy });
  await pg.screenshot({ path: OUT + `${n}-${vy}.png` });
}
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
await br.close(); srv.close();
