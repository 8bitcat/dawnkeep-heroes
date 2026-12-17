// Balansprov: automatiska strider genom alla uppdrag (node tools/simprov.mjs [antal] [nivåskillnad]).
// Gruppen = de tre bästa hjältarna man har vid den tiden, på uppdragets rekommenderade nivå (+ skillnad),
// med utrustning från smedjans nivå. Skriver vinstandel, turer mot par och hur ofta någon faller.
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.window = globalThis;
if (process.env.TUNE) globalThis.__dkTune = JSON.parse(process.env.TUNE);
const { REGIONS, CLASSES, BUILDINGS } = await import('../js/data.js');
const ST = await import('../js/state.js');
const CB = await import('../js/combat.js');
const { MONSTERS } = await import('../js/data.js');
const GRP = [['glob', 'goblin', 'wolf', 'boar'], ['shroom', 'bat', 'mossglob', 'treant'], ['skeleton', 'wraith', 'gloomglob', 'warden'], ['salamander', 'golem', 'imp', 'wyvern'], ['duskknight', 'gloomwolf', 'shade', 'dusking']];
const HPK = JSON.parse(process.env.HPK || '[1,1,1,1,1]'), BHK = JSON.parse(process.env.BHK || '[1,1,1,1,1]'), DK = JSON.parse(process.env.DK || '[1,1,1,1,1]'), BDK = JSON.parse(process.env.BDK || '[1,1,1,1,1]');
GRP.forEach((g, r) => g.forEach((id) => { const m = MONSTERS[id]; m.hp = Math.round(m.hp * (m.boss ? BHK[r] : HPK[r])); const dk = DK[r] * (m.boss ? BDK[r] : 1); m.atk = Math.round(m.atk * dk); m.mag = Math.round(m.mag * dk); }));
if (process.env.DUMP) { console.log(JSON.stringify(Object.fromEntries(Object.entries(MONSTERS).map(([k, m]) => [k, [m.hp, m.atk, m.mag]])))); }
const N = +(process.argv[2] || 120), DL = +(process.argv[3] || 0);
const unlockOrder = [['knight', 'cleric', 'mage'], ['rogue'], ['ranger'], ['monk'], [], ['sunlancer']];
let bad = 0; const pars = [];
for (let r = 0; r < REGIONS.length; r++) {
  const have = unlockOrder.slice(0, r + 1).flat();
  for (let i = 0; i < REGIONS[r].quests.length; i++) {
    const q = ST.storyQuest(r, i), lvl = Math.max(1, Math.min(30, q.lvl + DL)), tier = Math.min(6, Math.max(1, Math.ceil(lvl / 5)));
    const chapel = Math.min(6, Math.max(1, Math.ceil(lvl / 5)));
    // bästa tre: riddare + präst + den starkaste skadegöraren
    const dmg = have.filter((c) => c !== 'knight' && c !== 'cleric');
    const pick = ['knight', 'cleric', dmg[dmg.length - 1] === 'sunlancer' ? 'sunlancer' : dmg.includes('monk') ? 'monk' : dmg[dmg.length - 1] || 'mage'];
    let wins = 0, turns = 0, ko = 0, three = 0, mh = 0, mn = 0, hh = 0, hn = 0, ht = 0, hl = 0;
    for (let n = 0; n < N; n++) {
      const party = pick.map((cls, k) => { const h = { id: k + 1, cls, name: cls, lvl, xp: 0, gear: { w: CLASSES[cls].wpn + tier, a: CLASSES[cls].arm + tier, c: '' } }; return { h, s: ST.stats(h) }; });
      const B = CB.newBattle(q, party, { pot: BUILDINGS.chapel.pot[chapel - 1], eth: BUILDINGS.chapel.eth[chapel - 1], fea: 0 });
      let guard = 0;
      while (!B.over && guard++ < 600) {
        const u = CB.nextActor(B);
        CB.startTurn(B, u);
        if (CB.checkEnd(B) && B.over) break;
        if (u.hp <= 0) continue;
        if (CB.stunned(u)) continue;
        const ev = u.side === 'h' ? CB.heroAct(B, u, CB.autoChoice(B, u, ST.skillsOf(party[B.heroes.indexOf(u)].h))) : CB.foeAct(B, u);
        for (const e of ev) { if (e.t === 'hit' && e.src.side === 'm') { mh += e.dmg / e.tgt.mhp; mn++; } if (e.t === 'hit' && e.src.side === 'h') { hh += e.dmg / e.tgt.mhp; hn++; } if (e.t === 'heal' && e.tgt.side === 'h') { hl += e.amt / e.tgt.mhp; ht++; } }
        CB.checkEnd(B);
      }
      if (B.over === 'win') { wins++; turns += B.turns; if (B.anyKO) ko++; if (CB.starsFor(B) === 3) three++; }
    }
    const wr = wins / N; pars.push(Math.ceil(turns / Math.max(1, wins) + (q.boss ? 0 : 1)));
    if ((DL === 0 && wr < 0.85) || (DL <= -3 && q.boss && wr > 0.9)) bad++;
    console.log(`${REGIONS[r].id.padEnd(10)} ${String(i + 1)} lv${String(lvl).padStart(2)} t${tier} ${pick.join('+').padEnd(22)} vinst ${(wr * 100).toFixed(0).padStart(3)}%  turer ${(turns / Math.max(1, wins)).toFixed(1).padStart(5)} / par ${q.par}  föll ${(ko / Math.max(1, wins) * 100).toFixed(0).padStart(3)}%  3★ ${(three / N * 100).toFixed(0).padStart(3)}%  m→h ${(mh / Math.max(1, mn) * 100).toFixed(0)}%  h→m ${(hh / Math.max(1, hn) * 100).toFixed(0)}%  läk ${(hl / Math.max(1, ht) * 100).toFixed(0)}%x${(ht / N).toFixed(1)}${q.boss ? '  BOSS' : ''}`);
  }
}
console.log(bad ? `AVVIKELSER: ${bad}` : 'BALANS OK');
if (process.env.PARS) console.log('PARS ' + JSON.stringify(pars));
