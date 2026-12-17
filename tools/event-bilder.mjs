// Bilderna till händelsen Frostlyktefesten (In-App Event): kortet 1920×1080 (striden i Frostfjällen) och detaljsidan
// 1080×1920 (gillesalen under festen). node tools/event-bilder.mjs [--lang en] → app/store/event/lyktfest/[<locale>/]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { startServer } from './serve.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LANG = arg('lang', 'en'), LOC = { en: '', sv: 'sv' }[LANG] ?? LANG;
const OUT = `app/store/event/lyktfest${LOC ? '/' + LOC : ''}`;
mkdirSync(OUT, { recursive: true });
const PORT = 9500 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
const br = await chromium.launch();
async function page(W, H, dpr) {
  const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  pg.on('pageerror', (e) => { console.log('FEL', e.message); process.exitCode = 1; });
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&dag=2026-12-22&testkop=1`);
  await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 8000 });
  await pg.evaluate(() => {
    const { S, ST, persist } = window.__sh;
    S.seen.guide = 99; S.rep = 430; S.gold = 6000; S.stats.quests = 64; S.stats.great = 12; S.news = '1.1'; S.seen.weekDone = 1;
    for (const [cls, lvl] of [['archer', 9], ['priest', 8], ['smith', 10], ['knight', 7], ['witch', 7], ['thief', 6], ['skald', 8]]) ST.addHero(cls, lvl);
    S.heroes.forEach((h) => { h.lvl = Math.max(h.lvl, 8); h.gear = { w: 'w3c', a: 'a3c', t: 't3c' }; });
    S.board.day = '';
    persist();
  });
  await pg.reload(); await pg.waitForFunction(() => window.__sh?.ready); await pg.waitForTimeout(1500);
  await pg.evaluate(() => window.__sh.G.close());
  return pg;
}
async function frostBattle(pg) {
  const sent = await pg.evaluate(() => {
    const { S, ST } = window.__sh;
    let q = null; for (let i = 0; i < 60 && !q; i++) { S.board.day = ''; S.qn += 7; ST.refreshBoard(); q = S.board.notes.find((x) => x.r === 4); }
    if (!q) return 'ingen frostlapp';
    const home = S.heroes.filter((h) => ST.heroState(h) === 'home');
    const sk = home.find((h) => h.cls === 'skald');
    const ids = [sk, ...home.filter((h) => h !== sk).sort((a, b) => ST.power(b) - ST.power(a))].filter(Boolean).slice(0, 3).map((h) => h.id);
    const p = ST.send(q, ids); return p ? p.id : 'kunde inte skicka';
  });
  if (!/^\d+$/.test(String(sent))) throw new Error('frostuppdrag: ' + sent);
  await pg.evaluate((id) => { const { S, G, skip } = window.__sh; const p = S.parties.find((x) => x.id === id); skip((p.t1 - p.t0) * 0.5); G.watch(p); }, sent);
  await pg.waitForTimeout(3500);
}
const buyPack = (pg) => pg.evaluate(async () => { const sh = await import('./js/shop.js'); const r = await sh.buy('lyktpaket'); window.__sh.G.close(); return r; });
// kortet: striden i Frostfjällen, ×5 (390 px breda CSS → 1950), mitten 1920×1080 av scenen
const a = await page(390, 844, 5);
await buyPack(a);
await frostBattle(a);
await a.screenshot({ path: 'shots/_event-strid.png' });
// sidan: kartan, salen under festen och striden, ×3 (1080 = 360 CSS-px)
const b = await page(390, 844, 3);
console.log('lyktpaket', await buyPack(b));
await b.evaluate(() => window.__sh.G.go('guild')); await b.waitForTimeout(4500);
await b.screenshot({ path: 'shots/_event-sal.png' });
await b.evaluate(() => { const { G } = window.__sh; G.mapPage = 'frost'; G.go('map'); }); await b.waitForTimeout(800);
await b.screenshot({ path: 'shots/_event-karta.png' });
await frostBattle(b);
await b.screenshot({ path: 'shots/_event-strid3.png' });
await br.close(); srv.close();
execFileSync('python', ['-c', `
from PIL import Image
im = Image.open('shots/_event-strid.png').convert('RGB')
top, bot = 80 * 5, 357 * 5
cy = (top + bot) // 2
card = im.crop((0, bot - 1080 + 20, 1920, bot + 20))
card.save('${OUT}/kort.jpg', quality=92)
sal = Image.open('shots/_event-sal.png').convert('RGB').crop((45, 46 * 3, 45 + 1080, 274 * 3))
strid = Image.open('shots/_event-strid3.png').convert('RGB').crop((45, 80 * 3, 45 + 1080, 357 * 3))
karta = Image.open('shots/_event-karta.png').convert('RGB')
rest = 1920 - sal.size[1] - strid.size[1]
# kartan: Lyktholm och sjön (mitten av kartsidan)
kc = (230 * 3)
karta = karta.crop((45, kc - rest // 2, 45 + 1080, kc - rest // 2 + rest))
sida = Image.new('RGB', (1080, 1920))
sida.paste(karta, (0, 0)); sida.paste(sal, (0, rest)); sida.paste(strid, (0, rest + sal.size[1]))
sida.save('${OUT}/sida.jpg', quality=92)
print('kort', card.size, 'sida', sida.size, 'karta', rest)
`], { stdio: 'inherit' });
