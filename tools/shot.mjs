// Skärmbilder och genomspelning med Playwright: node tools/shot.mjs [sv|en] [bredd höjd dpr]
// Spelar första rummet med riktiga fingerdrag (plocka, skrubba, laga, inred), tar bilder av varje steg, husvyn,
// butiken, Mer och rutorna. Stats och servern fångas och släpps aldrig igenom.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 393), H = +(process.argv[4] || 852), D = +(process.argv[5] || 3);
const PORT = 8981 + Math.floor(Math.random() * 500);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: D });
const errs = [];
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
pg.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"123456","vanner":[{"kod":"222333","namn":"Sudsy Otter","rang":3,"streak":4,"idag":{"stjarnor":2,"tips":0,"ledtradar":5},"inne":true},{"kod":"444555","namn":"Tidy Puffin","rang":1,"streak":0,"idag":null,"inne":false}]}' }));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&notch=1&dag=2026-12-14`);
await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 20000 });
const n = { i: 0 };
const shot = async (name) => { await pg.waitForTimeout(350); await pg.screenshot({ path: `shots/${lang}-${String(++n.i).padStart(2, '0')}-${name}.png` }); };
const toPage = (lx, ly) => pg.evaluate(([x, y]) => { const v = window.__sh.V, r = document.getElementById('game').getBoundingClientRect(); return [r.left + x * r.width / v.W, r.top + y * r.height / v.H]; }, [lx, ly]);
const tap = async (lx, ly) => { const p = await toPage(lx, ly); await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(140); };
const drag = async (a, b, steps = 12) => { const p = await toPage(a[0], a[1]), q = await toPage(b[0], b[1]); await pg.mouse.move(p[0], p[1]); await pg.mouse.down(); await pg.waitForTimeout(60); for (let i = 1; i <= steps; i++) { await pg.mouse.move(p[0] + (q[0] - p[0]) * i / steps, p[1] + (q[1] - p[1]) * i / steps); await pg.waitForTimeout(16); } await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(120); };
const ev = (f, a) => pg.evaluate(f, a);
const geo = () => ev(() => { const s = window.__sh, V = s.V, top = V.top + 26 + 17, ox = V.cx + Math.floor((V.cw - 216) / 2); return { V: { ...V }, ox, oy: top, tray: top + 196 + 2 }; });

await shot('start-plocka');
let g = await geo();
// plocka: dra varje sak till rätt korg (korgarna i ordning enligt rummet)
const job = await ev(() => { const j = window.__sh.curJob(); return { items: j.items, room: j.room }; });
const bins = await ev(() => window.__sh.curJob() && ['trash', 'laundry', 'box']);
const binW = Math.floor((g.V.cw - 8 - 16) / 3);
const tidyR = await ev(() => window.__sh.tipRect('tidy'));
const binX = (i) => g.V.cx + 4 + 6 + i * (binW + 2) + binW / 2, binY = tidyR.y + tidyR.h / 2;
// en fel sak först (för stjärnorna och skakningen)
const first = job.items[0];
await drag([g.ox + first.x, g.oy + first.y], [binX(2), binY]);
await shot('fel-korg');
for (const it of job.items) { if (it.done) continue; await drag([g.ox + it.x, g.oy + it.y], [binX(bins.indexOf(it.bin)), binY]); }
await pg.waitForTimeout(700);
await shot('skrubba');
// skrubba med trasan i sicksack, sedan svampen och dammvippan
const zig = async () => { for (let y = 6; y < 196; y += 10) await drag([g.ox + 4, g.oy + y], [g.ox + 212, g.oy + y + 5], 22); };
const toolX = (i) => { const w = Math.floor((g.V.cw - 8 - 12 - 9) / 4); return g.V.cx + 4 + 6 + i * (w + 3) + w / 2; };
const scrubR = await ev(() => window.__sh.tipRect('scrub')), toolY = scrubR.y + scrubR.h / 2;
await zig(); await shot('skrubbat-trasa');
await tap(toolX(1), toolY); await zig();
await tap(toolX(2), toolY); await zig();
const left = await ev(() => ({ left: window.__sh.W.left, total: window.__sh.W.total, stage: window.__sh.curJob()?.stage }));
console.log('efter skrubb:', JSON.stringify(left));
if (left.stage === 'scrub') { await tap(toolX(3), toolY); await pg.waitForTimeout(300); await shot('lodder'); await ev(() => window.__sh.cleanAll()); }
await pg.waitForTimeout(1200);
await shot('laga');
// laga: tryck på varje trasig sak
const fixes = await ev(() => { const j = window.__sh.curJob(); return j ? j.fixed : null; });
const spots = await ev(async () => { const m = await import('./js/scene.js'); const d = await import('./js/data.js'); const j = window.__sh.curJob(); return d.ROOMS[d.ROOM_IDX[j.room]].fixes.map((_, i) => m.fixSpot(j.room, i)); });
for (const [x, y] of spots) await tap(g.ox + x, g.oy + y);
await pg.waitForTimeout(1300);
await shot('inred');
// inred: en stil per plats
const trayH = g.V.H - g.V.bot - 35 - g.tray, swH = Math.max(28, Math.min(70, trayH - 60)), swY = g.tray + 26 + Math.max(0, Math.floor((trayH - 60 - swH) / 2)) + swH / 2;
const sw = Math.floor((g.V.cw - 8 - 12 - 9) / 4), tabW = Math.floor((g.V.cw - 8 - 12) / 3);
for (let s = 0; s < 3; s++) { await tap(g.V.cx + 4 + 6 + s * (tabW + 1) + tabW / 2, g.tray + 12); await tap(g.V.cx + 4 + 6 + (s % 2) * (sw + 3) + sw / 2, swY); }
await shot('inrett');
await tap(g.V.cx + g.V.cw / 2, g.tray + trayH - 15);
await pg.waitForTimeout(1500);
await shot('rum-klart');
await ev(() => window.__sh.G.close()); await pg.waitForTimeout(300);
await shot('efter-rum');
await ev(() => { const G = window.__sh.G; G.modal = null; G.queue = []; G.go('house'); }); await shot('huset');
await ev(() => { const s = window.__sh.S; s.coins = 2600; for (const id of ['kitchen', 'bath', 'living']) { s.rooms[id].open = true; s.rooms[id].done = true; s.rooms[id].stars = 3; s.rooms[id].decor = { wall: 'rose', rug: 'patch', lamp: 'tulip' }; } s.rooms.living.mess = true; s.rooms.guest.open = true; s.rent = '2026-12-12'; window.__sh.persist(); window.__sh.G.data = null; }); await shot('huset-fullt');
await ev(() => window.__sh.G.go('shop')); await shot('butik');
await ev(() => window.__sh.G.go('more')); await shot('mer');
for (const m of ['gift', 'streak', 'friends', 'more', 'notis', 'offer', 'guide']) { await ev((k) => { const G = window.__sh.G; G.modal = k; G.mdata = {}; G.guideStep = 0; }, m); await pg.waitForTimeout(m === 'friends' || m === 'more' ? 900 : 120); await shot('ruta-' + m); }
await ev(() => { const G = window.__sh.G; G.modal = 'roominfo'; G.mdata = { id: 'kitchen' }; }); await shot('ruta-rum');
// snabbstädning i ett stökigt rum
await ev(() => { const G = window.__sh.G; G.modal = null; G.startClean('living', true); }); await shot('snabb');
for (const room of ['guest', 'library', 'attic', 'garden', 'bath', 'kitchen']) { await ev((r) => { const s = window.__sh.S; s.rooms[r].open = true; s.rooms[r].done = false; delete s.jobs[r]; window.__sh.G.startClean(r, false); }, room); await shot('rum-' + room); }
console.log(errs.length ? 'FEL I KONSOLEN:\n' + [...new Set(errs)].join('\n') : 'inga konsolfel', `· ${n.i} bilder i shots/`);
await br.close(); srv.close();
