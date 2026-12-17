// Köpprov: ?testkop=1 låtsas köpa alla fem köpen och kollar att varje köp ger det som butiken lovar.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[]}' }));
await pg.goto(`http://127.0.0.1:${PORT}/index.html?lang=en&testkop=1`);
await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 8000 });
const res = await pg.evaluate(async () => {
  const { S, ST, G } = window.__sh, shop = await import('./js/shop.js'), out = {};
  const before = { gold: S.gold, heroes: S.heroes.length, tables: ST.tables() };
  // en grupp ute, så att hästarna har något att göra
  ST.send(S.board.notes[0], [S.heroes[0].id]);
  out.hastar = [await shop.buy('hastar'), ST.partiesOut().length === 0 ? 'alla hemma' : 'FEL: gruppen är kvar ute'];
  out.startgille = [await shop.buy('startgille'), S.gold - before.gold >= 500 ? '+500 guld' : 'FEL guld', S.heroes.some((h) => h.cls === 'archer') ? 'bågskytt' : 'FEL ingen bågskytt', ST.tables() === before.tables + 1 ? '+1 bord' : 'FEL bord'];
  out.bord3 = [await shop.buy('bord3'), ST.tables() === before.tables + 2 ? '+1 bord' : 'FEL bord'];
  out.askkarta = [await shop.buy('askkarta'), ST.regionOpen(3) ? 'Askbergen öppna' : 'FEL', S.heroes.some((h) => h.cls === 'smith') ? 'smed' : 'FEL ingen smed'];
  out.guldnyckel = [await shop.buy('guldnyckel'), [1, 2, 3].every(ST.regionOpen) ? 'alla områden' : 'FEL', ST.goldKey() ? 'dubbelt guld' : 'FEL'];
  out.igen = await shop.buy('guldnyckel');
  out.modal = G.modal;
  return out;
});
console.log(JSON.stringify(res, null, 1));
console.log(errs.join('\n') || 'inga fel');
await br.close(); srv.close();
