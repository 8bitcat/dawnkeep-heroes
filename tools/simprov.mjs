// Balansprov: spelar några dagar i snabbspolning (skickar bästa gruppen, tar hem, värvar, uppgraderar, utrustar)
// och skriver ut rykte, guld och nivåer per timme spelad. node tools/simprov.mjs [timmar]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const TIM = +(process.argv[2] || 48);
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage();
const errs = []; pg.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
await pg.goto(`http://127.0.0.1:${PORT}/index.html?lang=en`);
await pg.waitForFunction(() => window.__sh?.ready, null, { timeout: 8000 });
const out = await pg.evaluate((TIM) => {
  const { S, ST, G } = window.__sh, rows = [], t0 = ST.now();
  G.modal = null; let hours = 0, sends = 0, fails = 0;
  // spelaren tittar in var 30:e minut under 14 timmar per dag
  for (let step = 0; step < TIM * 2; step++) {
    const hourOfDay = (step / 2) % 24;
    if (hourOfDay < 14) {
      ST.refreshBoard();
      for (const p of ST.partiesHome()) { const e = ST.collect(p); if (e?.res === 'fail') fails++; }
      // utrusta: bästa föremålet i varje plats
      for (const h of S.heroes) for (const id of S.inv.slice()) { const it = window.__items?.[id]; void it; }
      for (const h of S.heroes) { for (const id of S.inv.slice().sort()) { try { ST.equip(h, id); } catch { /* ok */ } } }
      if (S.gift.last !== ST.today()) ST.takeGift();
      if (S.heroes.length < ST.maxHeroes() && S.gold >= ST.recruitCost() + 50) { ST.recruits(); ST.hire(0); }
      for (const k of ['stable', 'yard', 'board', 'barracks', 'infirmary']) { const c = ST.upCost(k); if (c != null && S.gold > c + 150) ST.upgrade(k); }
      for (const h of S.heroes) if (h.hurt > ST.now() && S.gold > ST.healCost(h) + 100) ST.heal(h);
      while (ST.freeTables() > 0) {
        const home = ST.homeHeroes().sort((a, b) => ST.power(b) - ST.power(a));
        if (!home.length) break;
        const notes = S.board.notes.slice().sort((a, b) => b.gold - a.gold);
        let sent = false;
        for (const q of notes) { const ids = home.slice(0, 3).map((h) => h.id); if (ST.chance(q, ids) >= 0.7) { ST.send(q, ids); sends++; sent = true; break; } }
        if (!sent) break;
      }
    }
    ST.skip(30 * 60e3);
    if (step % 12 === 11) { hours = Math.round((ST.now() - t0) / 36e5); rows.push(`${String(hours).padStart(3)} h  rykte ${String(S.rep).padStart(4)}  guld ${String(S.gold).padStart(6)}  hjältar ${S.heroes.length} (nivå ${S.heroes.map((h) => h.lvl).join(',')})  uppdrag ${S.stats.quests} (miss ${fails})  områden ${ST.openRegions().join('')}`); }
  }
  return { rows, sends };
}, TIM);
console.log(out.rows.join('\n'));
console.log(errs.join('\n') || 'inga fel');
await br.close(); srv.close();
