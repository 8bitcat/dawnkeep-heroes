// Filmar stridsprovet bild för bild: node tools/stilprov/film3d.mjs [stående|liggande] → shots/modell/strid-<läge>.mp4 + stillbilder
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { startServer } from '../serve.mjs';
const lage = process.argv[2] || 'staende', BRED = lage === 'liggande';
const OUT = new URL('../../shots/modell/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const FR = OUT + `ram-${lage}/`; fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
const srv = await startServer(8995), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: BRED ? { width: 640, height: 360 } : { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
await pg.goto('http://127.0.0.1:8995/tools/stilprov/strid3d.html');
await pg.waitForFunction(() => window.klar, null, { timeout: 60000 }).catch((e) => { console.log('FEL VID START:', errs.join(' | ')); process.exit(1); });
const HIT = await pg.evaluate(() => window.HIT);
const N = +(process.env.BILDER || 90);
for (let i = 0; i < N; i++) {
  await pg.evaluate((t) => window.steg(t), i / 30);
  await pg.screenshot({ path: FR + String(i).padStart(3, '0') + '.png' });
}
for (const [n, t] of [['fore', HIT - 0.2], ['traff', HIT + 0.05], ['efter', HIT + 0.3]]) {
  await pg.evaluate((t) => window.steg(t), t); await pg.screenshot({ path: OUT + `strid-${lage}-${n}.png` });
}
await br.close(); srv.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', FR + '%03d.png', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', OUT + `strid-${lage}.mp4`]);
console.log('FILM', OUT + `strid-${lage}.mp4`, errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
