// Spelprov: kör hela första flödet i en riktig webbläsare (iPhone-storlek) och tar bilder av varje steg i shots/spel/.
// node tools/spelprov.mjs [--lang sv] [--w 390 --h 844]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { startServer } from './serve.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LANG = arg('lang', 'en'), W = +arg('w', 390), H = +arg('h', 844);
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
mkdirSync('shots/spel', { recursive: true });
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push('PAGE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n'))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errs.push(m.text()); });
await pg.addInitScript((l) => { localStorage.setItem('dawnkeep.lang', l); }, LANG);
await pg.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}`);
await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 8000 });
await pg.waitForTimeout(600);
let n = 0;
const shot = async (name) => { await pg.waitForTimeout(350); await pg.screenshot({ path: `shots/spel/${String(++n).padStart(2, '0')}-${name}.png` }); };
// tryck mitt i en namngiven yta (G.rects) i spelets koordinater
const tapRect = async (name) => {
  const p = await pg.evaluate((nm) => { const { G, V } = window.__sh; const r = G.rects[nm]; if (!r) return null; const cv = document.getElementById('game'), b = cv.getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / V.W, y: b.top + (r.y + r.h / 2) * b.height / V.H }; }, name);
  if (!p) { errs.push('saknar yta ' + name); return false; }
  await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(250); return true;
};
const ev = (f, a) => pg.evaluate(f, a);
await shot('gillet');
await tapRect('note0'); await shot('lappen');
// Bästa gruppen och Skicka ut
await ev(() => { const { G } = window.__sh; return G.modal; }).then((m) => { if (m !== 'quest') errs.push('lappen öppnade inte: ' + m); });
await tapRect('best'); await shot('basta-gruppen');
await tapRect('send'); await shot('skickad');
// guiden (1c): ögat → striden, sedan tillbaka till salen
await tapRect('eye0'); await pg.waitForTimeout(1500); await shot('titta');
await ev(() => window.__sh.G.go('guild')); await shot('vantar');
// spola fram tiden
await ev(() => { window.__sh.skip(3 * 60e3); }); await pg.waitForTimeout(800); await shot('hemma');
await tapRect('chest'); await pg.waitForTimeout(2500); await shot('berattelsen');
await tapRect('result_ok'); await shot('efter');
for (let i = 0; i < 3 && await ev(() => window.__sh.G.modal); i++) { await ev(() => window.__sh.G.close()); }
for (const t of ['heroes', 'map', 'shop', 'friends', 'guild']) { await tapRect('tab_' + t); await shot('flik-' + t); }
await ev(() => window.__sh.G.show('hero', { id: window.__sh.S.heroes[0].id })); await shot('hjalte');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('upgrades'); }); await shot('uppgraderingar');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('log'); }); await shot('loggen');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('more'); }); await shot('meny');
await ev(() => { window.__sh.G.close(); window.__sh.G.guideStep = 0; window.__sh.G.show('guide'); }); await shot('guide');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('recruit'); }); await shot('rekryter');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('gift'); }); await shot('gava');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('offer'); }); await shot('erbjudande');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('flerspel'); }); await pg.waitForTimeout(1200); await shot('flerspel');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('region', { r: 3 }); }); await shot('askbergen');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('notis'); }); await shot('notis');
await ev(() => window.__sh.G.close());
const st = await ev(() => { const S = window.__sh.S; return { gold: S.gold, rep: S.rep, quests: S.stats.quests, heroes: S.heroes.length, guide: S.seen.guide }; });
console.log(JSON.stringify(st));
console.log(errs.join('\n') || 'inga fel');
await br.close(); srv.close();
