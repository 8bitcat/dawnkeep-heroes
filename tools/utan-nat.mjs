// Prov utan nät (Apple 2.1a): alla anrop utanför den egna servern bryts. Spelet ska ändå starta och gå att spela.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9600 + Math.floor(Math.random() * 300);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
await pg.route((u) => !u.href.startsWith(`http://127.0.0.1:${PORT}/`), (r) => r.abort('internetdisconnected'));
const t0 = Date.now();
await pg.goto(`http://127.0.0.1:${PORT}/?lang=en`);
await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 15000 });
const ms = Date.now() - t0;
for (const m of ['friends', 'gift', 'more']) { await pg.evaluate((k) => { const G = window.__sh.G; G.modal = k; G.mdata = {}; }, m); await pg.waitForTimeout(1200); }
for (const s of ['shop', 'house', 'more']) { await pg.evaluate((k) => { const G = window.__sh.G; G.modal = null; G.go(k); }, s); await pg.waitForTimeout(800); }
await pg.evaluate(() => { const q = window.__sh; q.G.go('clean'); q.tidyAll(); });
await pg.waitForTimeout(800);
const ok = await pg.evaluate(() => window.__sh.curJob()?.stage === 'scrub');
await pg.screenshot({ path: 'shots/utan-nat.png' });
console.log(`start utan nät: ${ms} ms · städning går: ${ok} · sidfel: ${errs.length ? errs.join(' | ') : 'inga'}`);
await br.close(); srv.close?.();
process.exit(ok && !errs.length ? 0 : 1);
