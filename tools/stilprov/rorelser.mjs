// Granskningsark för rörelserna: node tools/stilprov/rorelser.mjs h_rowan [vy] → shots/rorelser/<m>.jpg (en rad per rörelse, fem steg)
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { startServer } from '../serve.mjs';
const m = process.argv[2] || 'h_rowan', vy = process.argv[3] || 'snett';
const ANIMS = (process.env.ANIMS || 'slag1,slag2,ladda,super,trollA,trollB,hit,seger').split(',');
const T = [0.12, 0.26, 0.4, 0.55, 0.75];
const OUT = new URL('../../shots/rorelser/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT + 'tmp', { recursive: true });
const srv = await startServer(8995), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 240, height: 300 }, deviceScaleFactor: 1 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
await pg.goto(`http://127.0.0.1:8995/tools/stilprov/modell.html?m=${m}&stil=toon`);
await pg.waitForFunction(() => window.klar, null, { timeout: 30000 }).catch(() => {});
const files = [];
for (const anim of ANIMS) for (const t of T) {
  await pg.evaluate((o) => window.visa?.(o), { m, anim, t, vy, zoom: 0.8, fix: true });
  const f = `${OUT}tmp/${m}-${anim}-${t}.png`; await pg.screenshot({ path: f }); files.push(f);
}
fs.writeFileSync(OUT + 'tmp/lista.json', JSON.stringify({ files, anims: ANIMS, n: T.length, ut: OUT + m + '.jpg' }));
execFileSync('python', [new URL('./rorelser_ark.py', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), OUT + 'tmp/lista.json'], { stdio: 'inherit' });
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
await br.close(); srv.close();
