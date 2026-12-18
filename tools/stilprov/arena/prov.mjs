// Granskning av stridsarenan: node tools/stilprov/arena/prov.mjs rowan [mira ...] → shots/arena/<hjälte>.jpg
// En rad per drag, fem bilder i speltid (klockan stegas med window.tick, så bilderna blir desamma varje gång).
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { startServer } from '../../serve.mjs';
const hjaltar = process.argv.slice(2).length ? process.argv.slice(2) : ['rowan'];
const SID = '/' + (process.env.SIDA || 'tools/stilprov/arena/index.html').replace(/^\//, '');
const DRAG = (process.env.DRAG || 'slag1,slag2,ladda,super,trollA,trollB,monster,doda').split(',');
const T = { slag1: [0.2, 0.35, 0.45, 0.6, 0.9], slag2: [0.25, 0.4, 0.5, 0.65, 0.95], ladda: [0.3, 0.8, 1.3, 1.9, 2.3], super: [0.15, 0.4, 0.55, 0.75, 1.1],
  trollA: [0.25, 0.4, 0.55, 0.75, 1.1], trollB: [0.25, 0.4, 0.6, 0.85, 1.2], monster: [0.2, 0.4, 0.5, 0.65, 0.9], doda: [0.3, 0.8, 1.3, 1.8, 2.6] };
const OUT = new URL(`../../../shots/${process.env.UT || 'arena'}/`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT + 'tmp', { recursive: true });
const PORT = +(process.env.PORT || 8996); const srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 420, height: 760 }, deviceScaleFactor: 1 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
await pg.goto(`http://127.0.0.1:${PORT}${SID}?film=1&hjalte=${hjaltar[0]}`);
await pg.waitForFunction(() => window.klar, null, { timeout: 60000 });
const tick = (s) => pg.evaluate((n) => { for (let i = 0; i < n; i++) window.tick(1 / 30); }, Math.round(s * 30));
for (const h of hjaltar) {
  await pg.evaluate((h) => window.gor('valj', { hjalte: h }), h); await tick(1);
  const files = [];
  for (const d of DRAG) {
    await pg.evaluate((d) => window.gor(d === 'super' ? 'super' : d, { niva: 3 }), d);
    let t0 = 0;
    for (const t of T[d]) { await tick(t - t0); t0 = t; if (d === 'ladda' && t >= 1.9 && t < 2) await pg.evaluate(() => window.gor('slapp'));
      const f = `${OUT}tmp/${h}-${d}-${t}.png`; await pg.locator('#scen').screenshot({ path: f }); files.push(f); }
    for (let i = 0; i < 120; i++) { const l = await pg.evaluate(() => window.lage()); if (!l.hand && !l.mhand && !l.ladd && !l.dod) break; await tick(0.2); }
    await tick(0.8);
  }
  fs.writeFileSync(OUT + 'tmp/lista.json', JSON.stringify({ files, anims: DRAG, n: 5, ut: OUT + h + '.jpg' }));
  execFileSync('python', [new URL('../rorelser_ark.py', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), OUT + 'tmp/lista.json'], { stdio: 'inherit' });
}
console.log(errs.length ? 'FEL: ' + [...new Set(errs)].join(' | ') : 'INGA FEL');
await br.close(); srv.close();
