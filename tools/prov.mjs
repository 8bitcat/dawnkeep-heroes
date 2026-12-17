// Provbilder av skärmar och rutor med en spelare en bit in: node tools/prov.mjs [språk] [bredd]  → shots/prov-<språk>/
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
import { spelare } from './sparfil.mjs';
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844, DAG = '2026-12-14', port = 8991;
const STIL = process.env.STIL ? `&stil=${process.env.STIL}` : '';
const OUT = new URL(`../shots/prov-${lang}${process.env.STIL ? '-' + process.env.STIL : ''}/`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const srv = await startServer(port), br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
for (const host of ['stats.8bitcat.io', 'appar.8bitcat.io', '8bitcat.github.io']) await pg.route(`**/${host}/**`, (r) => r.fulfill({ status: 404, body: '' }));
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[]}' }));
const url = `http://127.0.0.1:${port}/?lang=${lang}&dag=${DAG}&notch${STIL}`;
await pg.goto(url); await pg.waitForFunction(() => window.__sh?.ready); await pg.evaluate(spelare, DAG);
await pg.goto(url); await pg.waitForFunction(() => window.__sh?.ready); await pg.waitForTimeout(500);
const stang = () => pg.evaluate(() => { const { G } = window.__sh; G.queue.length = 0; for (let i = 0; i < 6 && G.modal; i++) G.close(); });
const ta = async (n) => { await pg.waitForTimeout(350); await pg.screenshot({ path: OUT + n + '.png' }); };
const VY = {
  strid: async () => { await pg.evaluate(() => { const { G, ST } = window.__sh; G.go('keep'); G.show('prep', { q: ST.storyQuest(1, 5) }); }); await pg.waitForTimeout(500);
    const p = await pg.evaluate(() => { const { G, V } = window.__sh; const r = G.rects.go; const k = window.innerWidth / V.W; return { x: (r.x + r.w / 2) * k, y: (r.y + r.h / 2) * k }; }); await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(2600); },
  borgen: async () => { await pg.evaluate(() => window.__sh.G.go('keep')); },
  smedja: async () => { await pg.evaluate(() => { const { G, S } = window.__sh; S.gold = 4820; G.go('keep'); G.show('forge'); }); },
  hjalte: async () => { await pg.evaluate(() => { const { G, S } = window.__sh; S.inv.push('staff4', 'robe2', 'ring3'); G.go('heroes'); G.show('hero', { id: 3 }); }); },
  utrustning: async () => { await pg.evaluate(() => { const { G } = window.__sh; G.show('gear', { id: 3, slot: 'w' }); }); },
  butik: async () => { await pg.evaluate(() => window.__sh.G.go('shop')); },
  paus: async () => { await pg.evaluate(() => window.__sh.G.show('pause')); },
  byggnad: async () => { await pg.evaluate(() => { const { G } = window.__sh; G.go('keep'); G.show('building', { k: 'chapel' }); }); },
  gava: async () => { await pg.evaluate(() => window.__sh.G.show('gift')); },
  skattkammare: async () => { await pg.evaluate(() => { const { G } = window.__sh; G.go('keep'); G.show('building', { k: 'treasury' }); }); },
  erbjudande: async () => { await pg.evaluate(() => { const { G, S } = window.__sh; S.offer = Date.now(); G.show('offer'); }); },
  fjadrar: async () => { await pg.evaluate(() => window.__sh.G.show('feathers')); },
  uppgifter: async () => { await pg.evaluate(() => window.__sh.G.show('daily')); },
};
const valda = process.argv[4] ? process.argv[4].split(',') : Object.keys(VY);
for (const k of valda) { await stang(); await VY[k](); await ta(k); }
console.log(`bilder: ${OUT}`); console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'INGA FEL');
await br.close(); srv.close();
