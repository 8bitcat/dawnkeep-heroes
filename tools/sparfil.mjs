// Sparfilen för en spelare en bit in i spelet (skärmbilder och prov). Körs i sidan med page.evaluate(spelare, DAG).
// en spelare en bit in: sex hjältar på nivå 10–13 med stål- och järnutrustning, två regioner klara, en halvvägs
export function spelare(DAG) {
  const { S, ST } = window.__sh;
  localStorage.clear();
  S.heroes = []; S.nextId = 1;
  const mk = (cls, lvl, gear) => { const h = ST.addHero(cls, lvl); h.isNew = false; h.seenLvl = lvl; h.xp = Math.floor(ST.xpNeed(lvl) * 0.55); Object.assign(h.gear, gear); return h; };
  mk('knight', 13, { w: 'sword3', a: 'heavy2', c: 'ring2' });
  mk('cleric', 12, { w: 'mace3', a: 'robe3', c: 'pendant2' });
  mk('mage', 13, { w: 'staff3', a: 'robe3', c: '' });
  mk('rogue', 11, { w: 'daggers2', a: 'light2', c: '' });
  mk('ranger', 11, { w: 'bow3', a: 'light2', c: '' });
  mk('monk', 10, { w: 'fists2', a: 'light2', c: '' });
  S.party = [1, 2, 3];
  S.gold = 4820; S.feathers = 3;
  S.inv = ['sword2', 'robe2', 'boots2', 'bow2'];
  S.prog = [[3, 3, 3, 2, 3, 3], [3, 2, 3, 3, 3, 3], [3, 3, 2, 0], [], []];
  S.b = { treasury: 3, forge: 3, chapel: 2, yard: 2 };
  S.treasuryT = Date.now() - 3 * 3600e3; S.yardT = Date.now();
  S.gift = { i: 5, last: DAG }; S.streak = { n: 6, last: DAG, best: 6 };
  S.days = [0, 1, 2, 3, 4, 5].map((d) => ST.addDays(DAG, -d)); S.sessions = 9; S.lastSeen = Date.now();
  S.seen = { guide: 99, notis: 1, howto: 1 }; S.firstWin = true; S.offer = 0; S.nick = 'Bold Comet';
  S.stats = { ...S.stats, wins: 34, bosses: 2, threeStar: 24, bursts: 11 };
  S.daily = { day: DAG, list: [], prog: {}, done: [], bonus: true };   // inga uppgiftsrutor över segern
  ST.persist();
}
