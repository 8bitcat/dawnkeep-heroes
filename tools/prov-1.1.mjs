// Provspel för 1.1 (Frostfjällen): ett sparläge långt fram i spelet under Frostlyktefesten, sedan varje ny del med en
// bild i shots/1.1/<språk>/. node tools/prov-1.1.mjs [--lang sv] → skriver «inga fel» eller felen, exit 1 vid fel.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { startServer } from './serve.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LANG = arg('lang', 'sv'), W = 390, H = 844, DIR = `shots/1.1/${LANG}`;
const PORT = 9500 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
mkdirSync(DIR, { recursive: true });
const br = await chromium.launch();
const errs = [];
async function page(q = '') {
  const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|handelse/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&dag=2026-12-22&testkop=1${q}`);
  await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 8000 });
  await pg.waitForTimeout(500);
  return pg;
}
let n = 0;
const shot = async (pg, name) => { await pg.waitForTimeout(400); await pg.screenshot({ path: `${DIR}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const tapRect = async (pg, name) => {
  const p = await pg.evaluate((nm) => { const { G, V } = window.__sh; const r = G.rects[nm]; if (!r) return null; const cv = document.getElementById('game'), b = cv.getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / V.W, y: b.top + (r.y + r.h / 2) * b.height / V.H }; }, name);
  if (!p) { errs.push('saknar yta ' + name); return false; }
  await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(300); return true;
};
// ett gille som kommit långt: rykte 430 (Frostfjällen öppna), 9 hjältar, guide klar
async function advanced(pg, rep = 430) {
  await pg.evaluate((rep) => {
    const { S, ST, persist } = window.__sh;
    S.seen.guide = 99; S.rep = rep; S.gold = 6000; S.stats.quests = 64; S.stats.great = 12; S.potions = 3;
    S.days = Array.from({ length: 9 }, (_, i) => `2026-12-${String(10 + i).padStart(2, '0')}`);
    for (const [cls, lvl] of [['archer', 9], ['priest', 8], ['smith', 10], ['knight', 7], ['witch', 7], ['thief', 6]]) ST.addHero(cls, lvl);
    S.heroes.forEach((h) => { h.lvl = Math.max(h.lvl, 8); h.gear = { w: 'w3c', a: 'a3c', t: 't3c' }; });
    S.curios = { acorn: 1, bell: 1, whistle: 1, bottle: 1, egg: 1 };
    S.board.day = ''; S.news = ''; S.seen.weekDone = 1;
    persist();
  }, rep);
  await pg.reload(); await pg.waitForFunction(() => window.__sh?.ready); await pg.waitForTimeout(1200);
}
const ev = (pg, f, a) => pg.evaluate(f, a);
const close = (pg) => ev(pg, () => window.__sh.G.close());

const pg = await page();
await advanced(pg);
// «Nytt i Dawnkeep» ska komma av sig själv
const m0 = await ev(pg, () => window.__sh.G.modal);
if (m0 !== 'news') errs.push('nyheterna visades inte: ' + m0);
await shot(pg, 'nyheter');
await close(pg);
await pg.waitForTimeout(2600);           // prestationerna (redan klara) delas ut som toast
await shot(pg, 'gillet-fest');
// kartan: skylten vid passet och Frostfjällens sida
await tapRect(pg, 'tab_map'); await shot(pg, 'karta-hem');
await tapRect(pg, 'frostsign'); await shot(pg, 'karta-frost');
if (!(await ev(pg, () => window.__sh.S.seen.frost))) errs.push('frostsidan markerades inte som sedd');
// ett uppdrag i Frostfjällen: skicka, titta på striden, ta hem
const sent = await ev(pg, () => {
  const { S, ST } = window.__sh;
  let q = S.board.notes.find((x) => x.r === 4);
  if (!q) { for (let i = 0; i < 40 && !q; i++) { S.board.day = ''; S.qn += 7; ST.refreshBoard(); q = S.board.notes.find((x) => x.r === 4); } }
  if (!q) return 'ingen frostlapp';
  const ids = S.heroes.filter((h) => ST.heroState(h) === 'home').sort((a, b) => ST.power(b) - ST.power(a)).slice(0, 3).map((h) => h.id);
  const p = ST.send(q, ids); return p ? p.id : 'kunde inte skicka';
});
if (!/^\d+$/.test(String(sent))) errs.push('frostuppdrag: ' + sent);
await ev(pg, (id) => { const { S, G, skip } = window.__sh; const p = S.parties.find((x) => x.id === id); skip((p.t1 - p.t0) * 0.45); G.watch(p); }, sent);
await pg.waitForTimeout(2500); await shot(pg, 'strid-frost');
await ev(pg, () => window.__sh.skip(400 * 60e3)); await ev(pg, () => window.__sh.G.go('guild')); await pg.waitForTimeout(500);
await ev(pg, (id) => { const { S, G } = window.__sh; const p = S.parties.find((x) => x.id === id); G.openHome(p); }, sent);
await pg.waitForTimeout(2600); await shot(pg, 'hemkomst-frost');
await ev(pg, () => { const { G } = window.__sh; G.close(); });
// fler frostuppdrag tills en kuriosa hittas (kollar att kuriosa går att hitta)
const cur = await ev(pg, () => {
  const { S, ST, skip } = window.__sh;
  for (let k = 0; k < 40; k++) {
    S.board.day = ''; S.qn += 3; ST.refreshBoard();
    const q = S.board.notes.find((x) => x.r === 4) || S.board.notes[0];
    const ids = S.heroes.filter((h) => ST.heroState(h) === 'home').slice(0, 3).map((h) => h.id);
    S.heroes.forEach((h) => { h.hurt = 0; });
    const p = ST.send(q, ids); if (!p) continue;
    skip(400 * 60e3); const e = ST.collect(p);
    if (e?.curio && q.r === 4) return e.curio;
  }
  return null;
});
if (!cur) errs.push('ingen frostkuriosa på 40 uppdrag'); else console.log('kuriosa:', cur);
// rutorna
for (const [m, name] of [['daily', 'dagens-uppgifter'], ['curios', 'kuriosahyllan'], ['decor', 'utseende'], ['ach', 'prestationer'], ['fest', 'festen'], ['region', 'region-frost']]) {
  await ev(pg, ([m]) => { const { G } = window.__sh; G.close(); G.show(m, m === 'region' ? { r: 4 } : undefined); }, [m]);
  await shot(pg, name);
}
await close(pg);
// butiken med de nya köpen och NY-märket
await tapRect(pg, 'tab_shop'); await shot(pg, 'butik');
// köp Lyktpaketet (testkop) → fanan och ugglan i salen
const r = await ev(pg, async () => { const sh = await import('./js/shop.js'); return sh.buy('lyktpaket'); });
if (r !== 'ok') errs.push('lyktpaketet: ' + r);
await ev(pg, () => window.__sh.G.close());
await tapRect(pg, 'tab_guild'); await pg.waitForTimeout(800); await shot(pg, 'gillet-lyktpaket');
const look = await ev(pg, () => window.__sh.S.cos);
if (look.banner !== 'star' || look.pet !== 'owl') errs.push('lyktpaketet gav inte fana/uggla: ' + JSON.stringify(look));
await ev(pg, () => { const { G } = window.__sh; G.close(); G.show('more'); }); await shot(pg, 'meny');
await ev(pg, () => { const { G } = window.__sh; G.close(); G.guideStep = 5; G.show('guide'); }); await shot(pg, 'guide-frost');
await pg.close();

// ett gille som inte kommit dit än: Frostfjällen är låsta, med köpet på kartsidan
const pg2 = await page();
await advanced(pg2, 150);
await close(pg2);
await tapRect(pg2, 'tab_map'); await tapRect(pg2, 'frostsign'); await shot(pg2, 'karta-frost-last');
const ok2 = await ev(pg2, async () => { const sh = await import('./js/shop.js'); return sh.buy('frostkarta'); });
await pg2.waitForTimeout(400);
const after = await ev(pg2, () => ({ open: window.__sh.S.heroes.some((h) => h.cls === 'skald'), name: window.__sh.S.heroes.find((h) => h.cls === 'skald')?.name }));
if (ok2 !== 'ok' || !after.open) errs.push('frostkartan: ' + ok2 + ' ' + JSON.stringify(after));
await ev(pg2, () => window.__sh.G.close());
await shot(pg2, 'karta-frost-kopt');
await pg2.close();

console.log(errs.join('\n') || 'inga fel');
await br.close(); srv.close();
process.exit(errs.length ? 1 : 0);
