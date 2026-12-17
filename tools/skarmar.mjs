// Skärmbilder av startskärmen och alla rutor: shots/sk-<namn>.png. node tools/skarmar.mjs [lang] [w] [h]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import fs from 'fs';
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 393), H = +(process.argv[4] || 852);
const srv = await startServer(8992);
fs.mkdirSync('shots', { recursive: true });
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
const fel = [];
pg.on('pageerror', (e) => fel.push('pageerror: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[{"kod":"222333","namn":"Frosty Toad","rang":3,"streak":4,"inne":true,"idag":{"stjarnor":2,"tips":12}},{"kod":"555111","namn":"Mossy Lantern","rang":1,"streak":0,"inne":false,"idag":null}]}' }));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
// en spelare som har spelat lite: två dammar vunna, en kista på väg
await pg.addInitScript(() => { localStorage.setItem('dawnkeep.save', JSON.stringify({ v: 1, wins: { 0: 1, 1: 1 }, matches: 4, stones: { river: 1, slate: 1, granite: 1 }, sweepers: { pip: 1 }, stone: 'granite', chest: { n: 2, ready: 0, opened: 0 }, gift: { i: 2, last: '' }, streak: { n: 3, last: '2026-12-12', best: 3, freeze: '' }, days: ['2026-12-11', '2026-12-12'], seen: { first: 1, tut1: 1 }, offer: Date.now() - 3600e3 })); });
await pg.goto(`http://127.0.0.1:8992/?lang=${lang}&notch`);
await pg.waitForTimeout(900);
const shot = async (n) => { await pg.waitForTimeout(250); await pg.screenshot({ path: `shots/sk-${n}.png` }); };
await shot('home');
for (const [m, d] of [['gift'], ['shop'], ['stones'], ['friends'], ['settings'], ['guide'], ['more'], ['pond', { i: 2 }], ['table'], ['offer'], ['notis'], ['chest'], ['streak'], ['reward', { stone: 'quartz', title: 'Skruvkvarts', body: 'Skruvar mycket mer.' }], ['result', { win: true, first: true, me: 4, opp: 2, pondIdx: 2, ends: [{ team: 'me', n: 2 }, { team: 'opp', n: 1 }, { team: null, n: 0 }, { team: 'me', n: 2 }] }]]) {
  await pg.evaluate(([m, d]) => { window.__pp.G.modal = m; window.__pp.G.mdata = d || {}; }, [m, d]);
  await shot(m);
}
await pg.evaluate(() => { window.__pp.G.modal = null; window.__pp.playDaily(); });
await pg.waitForTimeout(1500); await shot('daily');
console.log(fel.length ? fel.join('\n') : 'inga fel');
await b.close(); srv.close();
