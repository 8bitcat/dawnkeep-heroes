// Närbilder av alla ansiktsuttryck i arenan (knappen Ansikten): node tools/stilprov/arena/ansikte-prov.mjs rowan [mira ...]
// → shots/ansikten/<hjälte>-arena.jpg (hjältens uttryck och sedan törnlingens, med stegad klocka)
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { startServer } from '../../serve.mjs';
const hjaltar = process.argv.slice(2).length ? process.argv.slice(2) : ['rowan'];
const OUT = new URL('../../../shots/ansikten/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT + 'tmp', { recursive: true });
const PORT = +(process.env.PORT || 8987), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 420, height: 760 }, deviceScaleFactor: 1 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
await pg.goto(`http://127.0.0.1:${PORT}/${process.env.SIDA || 'tools/stilprov/arena/index.html'}?film=1&hjalte=${hjaltar[0]}`);
await pg.waitForFunction(() => window.klar, null, { timeout: 60000 });
const tick = (s) => pg.evaluate((n) => { for (let i = 0; i < n; i++) window.tick(1 / 30); }, Math.round(s * 30));
for (const h of hjaltar) {
  await pg.evaluate((h) => window.gor('valj', { hjalte: h }), h); await tick(1.5);
  await pg.evaluate(() => window.gor('ansikten')); const files = []; let i = -1;
  for (let k = 0; k < 400; k++) {
    const j = await pg.evaluate(() => (window.S.ans ? window.S.ans.i : 99)); if (j === 99) break;
    if (j !== i) { i = j; await tick(0.7); await pg.waitForTimeout(150); const f = `${OUT}tmp/${h}-${i}.png`; await pg.locator('#scen').screenshot({ path: f }); files.push(f); }
    await tick(0.1);
  }
  fs.writeFileSync(OUT + 'tmp/lista.json', JSON.stringify({ files, anims: ['uttryck'], n: files.length, ut: OUT + h + '-arena.jpg' }));
  execFileSync('python', ['-c', `
import json,sys
from PIL import Image
L=json.load(open(sys.argv[1])); ims=[Image.open(f).convert('RGB') for f in L['files']]
w,h=ims[0].size; k=min(len(ims),7); r=(len(ims)+k-1)//k; a=Image.new('RGB',(w*k//2,h*r//2),'#1c1430')
for i,im in enumerate(ims): a.paste(im.resize((w//2,h//2)),((i%k)*w//2,(i//k)*h//2))
a.save(L['ut'],quality=86); print(L['ut'],a.size)`, OUT + 'tmp/lista.json'], { stdio: 'inherit' });
}
console.log(errs.length ? 'FEL: ' + [...new Set(errs)].join(' | ') : 'INGA FEL');
await br.close(); srv.close();
