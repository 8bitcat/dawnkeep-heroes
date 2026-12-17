// Gruppbild av alla åtta hjältar: node tools/stilprov/hjaltar_rad.mjs → shots/hjaltar/rad.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../serve.mjs';
const N = (process.env.RAD || 'kit,pell,mira,rowan,aurelia,brann,bodo,fenna').split(',');
const OUT = new URL('../../shots/hjaltar/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const srv = await startServer(8997), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 560 }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(`http://127.0.0.1:8997/tools/stilprov/modell.html?m=${N.map((n) => 'h_' + n).join(',')}`);
await pg.waitForFunction(() => window.klar, null, { timeout: 60000 }).catch(() => {});
await pg.evaluate(() => window.rad({}));
await pg.screenshot({ path: OUT + 'rad.png' });
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
await br.close(); srv.close();
