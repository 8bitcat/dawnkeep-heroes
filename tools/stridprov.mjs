// Stridsprov: öppnar «Titta på uppdraget» i varje fas (ut, monster framför, strid, reträtt, hem) och i alla fyra områden.
// → shots/strid/*.png   node tools/stridprov.mjs [--lang sv]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { startServer } from './serve.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LANG = arg('lang', 'en');
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
mkdirSync('shots/strid', { recursive: true });
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
await pg.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}`);
await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 8000 });
const ev = (f, a) => pg.evaluate(f, a);
await ev(() => {
  const { S, ST } = window.__sh;
  S.seen.guide = 99; S.heroes = []; S.nextId = 1;
  ST.addHero('knight', 4, 'Sir Bramwell', { skin: 0, hair: 1 }); ST.addHero('witch', 4, 'Mopsy', { skin: 1, hair: 5 }); ST.addHero('archer', 3, 'Wren', { skin: 3, hair: 0 }); ST.addHero('priest', 3, 'Orla', { skin: 4, hair: 4 }); ST.addHero('thief', 3, 'Nettle', { skin: 2, hair: 2 }); ST.addHero('smith', 3, 'Brannoc', { skin: 2, hair: 3 });
  S.rep = 300; ST.persist();
});
// sätter upp en grupp där resan har kommit f av vägen, och öppnar vyn
const setup = (o) => ev((o) => {
  const { S, ST, G } = window.__sh;
  G.modal = null; S.parties = [];
  const q = { id: 'x' + o.r + o.kind, qi: [0, 12, 21, 32][o.r], r: o.r, d: o.d, kind: o.kind, min: 60, need: [], client: 'farmer', gold: 50, xp: 10, rep: 2 };
  const t = ST.now(), tot = 60 * 60e3;
  const p = { id: 'p' + Math.random(), q, heroes: o.ids, guest: o.guest || null, t0: t - tot * o.f, t1: t - tot * o.f + tot, res: o.res, seed: 1234 };
  S.parties.push(p); G.watch(p, 'guild');
}, o);
let n = 0;
const shot = async (name, wait = 600) => { await pg.waitForTimeout(wait); await pg.screenshot({ path: `shots/strid/${String(++n).padStart(2, '0')}-${name}.png` }); };
await setup({ r: 0, kind: 'beast', d: 2, f: 0.12, res: 'ok', ids: [1, 2, 5] }); await shot('vale-ut', 900);
await setup({ r: 0, kind: 'beast', d: 2, f: 0.285, res: 'ok', ids: [1, 2, 5] }); await shot('vale-monster', 500);
await setup({ r: 0, kind: 'beast', d: 2, f: 0.45, res: 'ok', ids: [1, 2, 5] }); await shot('vale-strid', 2500); await shot('vale-strid2', 3500);
// heja på första hjälten
await ev(() => { const B = window.__strid?.B; void B; });
await setup({ r: 1, kind: 'ghost', d: 3, f: 0.5, res: 'great', ids: [2, 4, 3] }); await shot('mist-strid', 3000);
await setup({ r: 2, kind: 'sea', d: 3, f: 0.55, res: 'ok', ids: [1, 3, 4], guest: { kod: '111222', namn: 'Lucky Otter', klass: 'thief', niva: 5 } }); await shot('salt-strid', 3000);
await setup({ r: 3, kind: 'fire', d: 4, f: 0.75, res: 'fail', ids: [1, 6, 2] }); await shot('ash-strid-fail', 9000);
await setup({ r: 3, kind: 'beast', d: 4, f: 0.5, res: 'great', ids: [1, 6, 5] }); await shot('ash-golem', 3000);
await setup({ r: 1, kind: 'fetch', d: 1, f: 0.9, res: 'ok', ids: [2, 5] }); await shot('mist-hem', 900);
await setup({ r: 2, kind: 'hunt', d: 2, f: 1.01, res: 'great', ids: [3, 1] }); await shot('salt-hemma', 900);
// alla monstertyper i en rad (kollas mot stilen)
await setup({ r: 0, kind: 'escort', d: 5, f: 0.5, res: 'ok', ids: [1, 2, 3] }); await shot('vale-eskort', 2000);
const st = await ev(() => ({ screen: window.__sh.G.screen }));
console.log(JSON.stringify(st));
console.log(errs.join('\n') || 'inga fel');
await br.close(); srv.close();
