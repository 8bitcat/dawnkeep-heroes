// Fotoark av en Blender-modell: node tools/stilprov/granska.mjs rowan [toon|std] → shots/modell/<m>-<stil>-*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from '../serve.mjs';
const m = process.argv[2] || 'rowan', stil = process.argv[3] || 'toon';
const OUT = new URL('../../shots/modell/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const srv = await startServer(8994), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 360, height: 480 }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
await pg.goto(`http://127.0.0.1:8994/tools/stilprov/modell.html?m=${m}&stil=${stil}`);
await pg.waitForFunction(() => window.klar, null, { timeout: 30000 }).catch(() => {});
const VY = [['fram', 'idle', 0, 'fram'], ['bak', 'idle', 0, 'bak'], ['sida', 'idle', 0, 'sida'], ['ansikte', 'idle', 0, 'ansikte'],
  ['hugg1', 'attack', 0.25, 'fram'], ['hugg2', 'attack', 0.4, 'fram'], ['hugg3', 'attack', 0.55, 'fram'], ['traff', 'hit', 0.25, 'fram']];
for (const [n, anim, t, vy, zoom] of VY) {
  const r = await pg.evaluate((o) => window.visa?.(o), { m, anim, t, vy, zoom: zoom || 1 });
  if (n === 'fram') console.log('info', JSON.stringify(r));
  await pg.screenshot({ path: OUT + `${m}-${stil}-${n}.png` });
}
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
await br.close(); srv.close();
