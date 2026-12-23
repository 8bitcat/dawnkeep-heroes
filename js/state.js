// Sparläget (dawnkeep.save) och köpen (dawnkeep.kop, för sig så att inget i spelet kan ta bort ett köp).
// Här bor spelets regler utanför striden: hjältarna och deras värden, utrustning, kartan och stjärnorna,
// borgens byggnader (skattkammaren, smedjan, kapellet, övningsgården), jaktuppdragen, sviten, dagens gåva och uppgifter.
import {
  CLASSES, START_CLASSES, MAX_LVL, REGIONS, BUILDINGS, GIFTS, DAILY, DAILY_GOLD, DAILY_BONUS, NICK_A, NICK_B,
  itemInfo, goldT, W_ATK, A_DEF, CHARMS, ITEM_PRICE, WEAPONS, ARMORS, BOUNTY_POOL, MONSTERS, CLIENTS,
} from './data.js';
import { BAL } from './balans.js';

const KEY = 'dawnkeep.save', KOP_KEY = 'dawnkeep.kop';
const MIN = 60e3, H = 60 * MIN, DAY = 24 * H;
const fresh = () => ({
  v: 1, gold: 100, feathers: 1, heroes: [], nextId: 1, inv: [], party: [],
  prog: REGIONS.map(() => []),                    // stjärnor per berättelseuppdrag (0–3), längd = antal klarade + 1
  b: { treasury: 1, forge: 1, chapel: 1, yard: 1 }, treasuryT: Date.now() - BAL.startGuldTimmar * H, yardT: Date.now(), bal: { r: -1 },
  board: { day: '', list: [] }, shop: { day: '', list: [] },
  gift: { i: 0, last: '' }, streak: { n: 0, last: '', best: 0 }, days: [], sessions: 0, lastSeen: 0,
  nick: '', seen: {}, offer: 0, firstWin: false,
  stats: { wins: 0, losses: 0, bursts: 0, kills: 0, bosses: 0, threeStar: 0, bounties: 0, today: { d: '', n: 0 } },
  daily: { day: '', list: [], prog: {}, done: [], bonus: false }, news: '', look: {},
});
function read() {
  try {
    const s = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    s.b = { ...fresh().b, ...s.b }; s.stats = { ...fresh().stats, ...s.stats };
    while (s.prog.length < REGIONS.length) s.prog.push([]);
    const g = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (g && !g.bal) {   // sparad före balansen: områden som redan är öppna ger lika mycket som förut
      let o = 0; while (o + 1 < REGIONS.length && s.prog[o].filter((x) => x > 0).length >= REGIONS[o].quests.length) o++;
      s.bal = { r: o }; if (!g.treasuryT) s.treasuryT = Date.now();
    }
    // sviten bryts inte längre, så en sparad frysning blir en gryningsfjäder i stället
    if ((s.frys | 0) > 0) { s.feathers = (s.feathers | 0) + (s.frys | 0); s.frys = 0; }
    return s;
  } catch { return fresh(); }
}
export const S = read();
export const isNew = !localStorage.getItem(KEY);
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ingen lagring */ } }

// ---------- tid och dagar (?dag=ÅÅÅÅ-MM-DD i proven) ----------
const pad = (n) => String(n).padStart(2, '0');
export const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let fake = null, skew = 0;
try { const q = new URLSearchParams(location.search).get('dag'); if (/^\d{4}-\d\d-\d\d$/.test(q || '')) fake = q; } catch { /* ok */ }
export const now = () => Date.now() + skew;
export const skip = (ms) => { skew += ms; };
export const today = () => fake || dateStr(new Date(now()));
export const addDays = (date, n) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return dateStr(d); };
export function markDay() { const t = today(); if (!S.days.includes(t)) { S.days.push(t); if (S.days.length > 400) S.days.shift(); persist(); } }
export function markSession() { const n = now(); if (n - (S.lastSeen || 0) > 20 * MIN) S.sessions++; S.lastSeen = n; persist(); }
export function touch() { S.lastSeen = now(); }
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const seedOf = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------- köpen ----------
export const PRODUCTS = {
  crown: { once: true, usd: '$19.99', icon: 'crown' },
  treasury: { once: true, usd: '$4.99', icon: 'chest' },
  sunlancer: { once: true, usd: '$2.99', icon: 'lance' },
  starter: { once: true, usd: '$1.99', icon: 'gift' },
  feathers: { once: false, usd: '$0.99', icon: 'feather' },
};
export const ORDER = ['starter', 'crown', 'treasury', 'sunlancer', 'feathers'];
function readKop() { try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [] }; } catch { return { own: {}, tx: [] }; } }
export const kop = readKop();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ok */ } }
export const owns = (k) => !!kop.own[k] || (k !== 'crown' && k !== 'feathers' && !!kop.own.crown);
export const doubleGold = () => owns('treasury');
function grantStarter() {
  S.gold += 1500; S.feathers += 5;
  for (const cls of START_CLASSES) S.inv.push(CLASSES[cls].wpn + '4');
  // sätt på vapnen direkt hos de tre första hjältarna
  for (const h of S.heroes) { const id = CLASSES[h.cls].wpn + '4'; if (START_CLASSES.includes(h.cls) && S.inv.includes(id)) equip(h, id, true); }
}
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  if (p.once) kop.own[k] = true;
  if (k === 'feathers') S.feathers += 5;
  if (k === 'starter') grantStarter();
  if (k === 'sunlancer') addHero('sunlancer', Math.max(1, topLevel() - 1));
  if (k === 'crown') {
    if (!kop.tx.includes('crown-starter')) { grantStarter(); kop.tx.push('crown-starter'); }
    addHero('sunlancer', Math.max(1, topLevel() - 1));
    for (const h of S.heroes) { const id = CLASSES[h.cls].arm + '6'; S.inv.push(id); equip(h, id, true); }
    S.look.crown = 1;
  }
  persist(); persistKop();
  return true;
}
// Startpaketet visas av sig självt en gång, från tredje sessionen efter en seger. Det finns alltid kvar i butiken till samma pris,
// så ingen klocka visas. Kungapaketet väntar i 72 timmar efter det
export const offerLeft = () => (S.offer ? Math.max(0, S.offer + 72 * H - now()) : 0);

// ---------- hjältarna ----------
const LOOKS = { knight: { skin: 0, hair: 2 }, cleric: { skin: 2, hair: 1 }, mage: { skin: 1, hair: 4 }, rogue: { skin: 3, hair: 3 }, ranger: { skin: 0, hair: 2 }, monk: { skin: 4, hair: 3 }, sunlancer: { skin: 1, hair: 1 } };
export const heroById = (id) => S.heroes.find((h) => h.id === id);
export const heroOfClass = (cls) => S.heroes.find((h) => h.cls === cls);
export const xpNeed = (lvl) => Math.round(18 * Math.pow(lvl, 1.65));
export const topLevel = () => (S.heroes.length ? Math.max(...S.heroes.map((h) => h.lvl)) : 1);
export function addHero(cls, lvl = 1) {
  if (heroOfClass(cls)) return heroOfClass(cls);
  const h = { id: S.nextId++, cls, name: CLASSES[cls].hero, lvl: Math.min(maxLvl(), lvl), xp: 0, gear: { w: CLASSES[cls].wpn + '1', a: CLASSES[cls].arm + '1', c: '' }, ...LOOKS[cls], seenLvl: lvl, isNew: true };
  S.heroes.push(h);
  persist();
  return h;
}
export function ensureStart() {
  if (!S.heroes.length) { for (const c of START_CLASSES) addHero(c, 1); S.heroes.forEach((h) => { h.isNew = false; }); S.party = S.heroes.map((h) => h.id); }
  persist();
}
// övningen i smedjan: guld ger ett steg till på hjältens vapen ('w') eller rustning ('a'), högst två steg per hjältenivå
export const drillSteg = (h, sl) => h.drill?.[sl] | 0;
export const drillKost = (h, sl) => (drillSteg(h, sl) >= h.lvl * BAL.drill.perNiva ? null : Math.round(BAL.drill.bas * Math.pow(BAL.drill.vaxt, drillSteg(h, sl) + 1)));
export function drilla(h, sl) { const c = drillKost(h, sl); if (c == null || S.gold < c) return false; S.gold -= c; h.drill = { w: 0, a: 0, ...h.drill }; h.drill[sl]++; persist(); return true; }
// hur stor del av belöningen en strid ger. sort: 'forsta' (första segern i ett uppdrag eller en mardröm), 'jakt' eller 'om' (ett vunnet uppdrag igen)
export const faktor = (vad, sort, r) => (r <= (S.bal?.r ?? -1) ? 1 : BAL[vad][sort][r] ?? 1);
const sortAv = (q) => (q.kind === 'bounty' || q.kind === 'vinter' ? 'jakt' : (q.kind === 'story' && starsOf(q.r, q.i) === 0) || (q.kind === 'mardrom' && !S.mard?.[q.r]?.[q.i]) ? 'forsta' : 'om');
// värdena med utrustning
export function stats(h) {
  const C = CLASSES[h.cls], l = h.lvl - 1, o = {};
  for (const k of ['hp', 'mp', 'atk', 'def', 'mag', 'spd']) o[k] = Math.round(C.base[k] + C.grow[k] * l);
  o.gold = 0; o.burst = 0;
  for (const s of ['w', 'a', 'c']) {
    const it = itemInfo(h.gear[s]);
    if (!it) continue;
    const t = it.t - 1;
    if (it.slot === 'w') { if (it.type === 'staff' || it.type === 'mace') { o.mag += W_ATK[t]; o.atk += Math.round(W_ATK[t] * 0.45); } else o.atk += W_ATK[t]; }
    if (it.slot === 'a') { if (it.type === 'robe') { o.def += Math.round(A_DEF[t] * 0.7); o.mag += Math.round(A_DEF[t] * 0.4); o.mp += it.t * 4; } else if (it.type === 'light') { o.def += Math.round(A_DEF[t] * 0.85); o.spd += it.t; } else { o.def += A_DEF[t]; o.hp += it.t * 12; } }
    if (it.slot === 'c') { const ch = CHARMS[it.type]; o[ch.st] = (o[ch.st] || 0) + ch.v[t]; if (ch.mp) o.mp += ch.mp[t]; }
  }
  // övningen (Drill): vapnet ger anfall och magi, rustningen ger hälsa och försvar
  const dw = 1 + drillSteg(h, 'w') * BAL.drill.procent / 100, da = 1 + drillSteg(h, 'a') * BAL.drill.procent / 100;
  o.atk = Math.round(o.atk * dw); o.mag = Math.round(o.mag * dw); o.hp = Math.round(o.hp * da); o.def = Math.round(o.def * da);
  o.mdef = Math.round((o.def + o.mag) / 2);
  return o;
}
export const power = (h) => { const s = stats(h); return Math.round(s.hp / 8 + s.atk * 1.4 + s.def + s.mag * 1.2 + s.spd); };
export function skillsOf(h) { return CLASSES[h.cls].skills.filter(([l]) => h.lvl >= l).map(([, id]) => id); }
export function nextSkill(h) { return CLASSES[h.cls].skills.find(([l]) => h.lvl < l) || null; }
// erfarenhet → nivåer. → antal nya nivåer
export function giveXp(h, xp) {
  if (h.lvl >= maxLvl()) return 0;
  h.xp += Math.round(xp);
  let ups = 0;
  while (h.lvl < maxLvl() && h.xp >= xpNeed(h.lvl)) { h.xp -= xpNeed(h.lvl); h.lvl++; ups++; }
  if (h.lvl >= maxLvl()) h.xp = 0;
  return ups;
}

// ---------- utrustning ----------
export const canWear = (h, id) => { const it = itemInfo(id); if (!it) return false; if (it.slot === 'w') return CLASSES[h.cls].wpn === it.type; if (it.slot === 'a') return CLASSES[h.cls].arm === it.type; return true; };
export function equip(h, id, quiet) {
  const it = itemInfo(id), i = S.inv.indexOf(id);
  if (!it || i < 0 || !canWear(h, id)) return false;
  S.inv.splice(i, 1);
  if (h.gear[it.slot]) S.inv.push(h.gear[it.slot]);
  h.gear[it.slot] = id;
  if (!quiet) { bumpDaily('equip1'); persist(); }
  return true;
}
export function unequip(h, slot) { if (!h.gear[slot] || slot !== 'c') return false; S.inv.push(h.gear[slot]); h.gear[slot] = ''; persist(); return true; }
export const itemPrice = (id) => { const it = itemInfo(id); return it ? Math.round(ITEM_PRICE[it.t - 1] * (it.slot === 'c' ? 0.8 : 1)) : 0; };
export const sellPrice = (id) => Math.round(itemPrice(id) * 0.3);
export function sellItem(id) { const i = S.inv.indexOf(id); if (i < 0) return false; S.inv.splice(i, 1); S.gold += sellPrice(id); persist(); return true; }
// bästa föremålet i förrådet för en hjälte och plats (eller null)
export function bestFor(h, slot) {
  const cur = itemInfo(h.gear[slot]);
  let best = null;
  for (const id of S.inv) { const it = itemInfo(id); if (!it || it.slot !== slot || !canWear(h, id)) continue; if (slot === 'c' && cur && it.type !== cur.type) continue; if (!best || it.t > best.t) best = it; }
  return best && (!cur || best.t > cur.t) ? best.id : null;
}
export const itemSlot = (id) => itemInfo(id)?.slot || null;
// föremålets huvudtal: vapen → Anfall (stav och klubba → Magi), rustning → Försvar, smycke → sitt eget tal
export function mainStat(id) { const it = itemInfo(id); if (!it) return null; if (it.slot === 'w') return it.type === 'staff' || it.type === 'mace' ? 'mag' : 'atk'; if (it.slot === 'a') return 'def'; return CHARMS[it.type].st; }
// hjältens huvudtal nu och med föremålet på sig (det hjälten har på platsen byts ut): { st, from, to }
export function gearDiff(h, id) {
  const it = itemInfo(id); if (!it || !canWear(h, id)) return null;
  const st = mainStat(id), from = stats(h)[st] || 0, g = h.gear[it.slot];
  h.gear[it.slot] = id; const to = stats(h)[st] || 0; h.gear[it.slot] = g;
  return { st, from, to };
}
// den hjälte som har mest nytta av föremålet (gruppen först) och hur mycket: { h, d } eller null
export function bestUser(id) {
  let best = null;
  const order = [...S.party.map(heroById).filter(Boolean), ...S.heroes.filter((h) => !S.party.includes(h.id))];
  for (const h of order) { const d = gearDiff(h, id); if (d && d.to > d.from && (!best || d.to - d.from > best.d.to - best.d.from)) best = { h, d }; }
  return best;
}
export const upgradeReady = (h) => ['w', 'a', 'c'].some((s) => bestFor(h, s) || (s === 'c' && !h.gear.c && S.inv.some((id) => itemInfo(id)?.slot === 'c')));
export function autoEquip(h) { let n = 0; for (const s of ['w', 'a', 'c']) { const id = bestFor(h, s) || (s === 'c' && !h.gear.c ? S.inv.find((x) => itemInfo(x)?.slot === 'c') : null); if (id && equip(h, id, true)) n++; } if (n) persist(); return n; }

// ---------- kartan ----------
export const questsDone = (r) => S.prog[r].filter((s) => s > 0).length;
export const regionOpen = (r) => r === 0 || questsDone(r - 1) >= REGIONS[r - 1].quests.length;
export const questOpen = (r, i) => regionOpen(r) && i <= questsDone(r);
// nivån någon hjälte måste ha för nästa uppdrag (0 = ingen). Gäller inte områden som var öppna före balansen, och aldrig ett vunnet uppdrag.
export const nivaKrav = (r, i) => (r === 0 || r <= (S.bal?.r ?? -1) || starsOf(r, i) > 0 ? 0 : REGIONS[r].quests[i].lvl - BAL.nivaUnder);
export const nivaRacker = (r, i) => topLevel() >= nivaKrav(r, i);
export const starsOf = (r, i) => S.prog[r][i] | 0;
export const totalStars = () => S.prog.reduce((a, p) => a + p.reduce((b, s) => b + (s | 0), 0), 0);
export const topRegion = () => { let r = 0; while (r + 1 < REGIONS.length && regionOpen(r + 1)) r++; return r; };
// nästa berättelseuppdrag (det spelaren ska göra härnäst) eller null när allt är klart
export function nextStory() {
  for (let r = 0; r < REGIONS.length; r++) { if (!regionOpen(r)) return null; const d = questsDone(r); if (d < REGIONS[r].quests.length) return { r, i: d }; }
  return null;
}
export const storyQuest = (r, i) => ({ kind: 'story', r, i, ...REGIONS[r].quests[i] });
export const allDone = () => !nextStory();

// ---------- jaktuppdragen (3 om dagen, från öppna områden) ----------
export function refreshBoard() {
  const d = today();
  if (S.board.day === d && S.board.list.length) return;
  const R = rng(seedOf('board' + d));
  const top = topRegion(), list = [];
  const n = S.stats.wins ? 3 : 0;   // första gången: bara berättelsen
  for (let k = 0; k < n; k++) {
    const r = Math.max(0, top - (k === 2 && top > 0 ? 1 : 0));
    const pool = BOUNTY_POOL[r], waves = [];
    const nw = 2, base = REGIONS[r].quests[Math.min(REGIONS[r].quests.length - 2, Math.max(0, questsDone(r) - 1))];
    for (let w = 0; w < nw; w++) { const cnt = 2 + Math.floor(R() * 2) + (w === 1 ? 1 : 0); const wave = []; for (let i = 0; i < Math.min(4, cnt); i++) wave.push(pool[Math.floor(R() * pool.length)]); waves.push(wave); }
    const main = waves[1][0];
    const gold = Math.round(goldT(base.lvl) * 0.8 * (1 + R() * 0.3) * faktor('guld', 'jakt', r));
    list.push({ kind: 'bounty', id: d + ':' + k, r, n: null, main, client: Math.floor(R() * CLIENTS.length), lvl: base.lvl, waves, par: 12, gold, done: false });
  }
  S.board = { day: d, list };
  persist();
}
export const bounties = () => { refreshBoard(); return S.board.list; };

// ---------- borgens byggnader ----------
export const bLvl = (k) => S.b[k] | 0;
export const upCost = (k) => BUILDINGS[k].cost[bLvl(k) - 1] ?? null;
export function upgrade(k) { const c = upCost(k); if (c == null || S.gold < c) return false; if (k === 'treasury') collectTreasury(true); if (k === 'yard') applyYard(); S.gold -= c; S.b[k]++; persist(); return true; }
// skattkammaren: guld per timme med tak
export const treasuryRate = () => BUILDINGS.treasury.rate[bLvl('treasury') - 1] * (doubleGold() ? 2 : 1);
export const treasuryCap = () => BUILDINGS.treasury.cap[bLvl('treasury') - 1] * H * (doubleGold() ? 2 : 1);
export const treasuryAmount = () => Math.floor(treasuryRate() * Math.min(treasuryCap(), Math.max(0, now() - S.treasuryT)) / H);
export const treasuryFull = () => now() - S.treasuryT >= treasuryCap();
export function collectTreasury(quiet) { const g = treasuryAmount(); S.treasuryT = now(); if (g > 0) { S.gold += g; if (!quiet) bumpDaily('collect1'); } persist(); return g; }
// övningsgården: hjältar under den starkaste får erfarenhet per timme (med tak)
export function applyYard() {
  const t = now(), dt = Math.min(BUILDINGS.yard.cap[bLvl('yard') - 1] * H, Math.max(0, t - S.yardT));
  S.yardT = t;
  const xp = BUILDINGS.yard.xp[bLvl('yard') - 1] * dt / H, top = topLevel(), ups = [];
  if (xp >= 1) for (const h of S.heroes) if (h.lvl < top) { const u = giveXp(h, xp); if (u) ups.push(h.id); if (h.lvl > top) { h.lvl = top; h.xp = 0; } }
  persist();
  return ups;
}
export const potions = () => BUILDINGS.chapel.pot[bLvl('chapel') - 1];
export const ethers = () => BUILDINGS.chapel.eth[bLvl('chapel') - 1];
// smedjan: dagens varor (6 st), nivå ≤ smedjans nivå
export function forgeList() {
  const d = today() + ':' + bLvl('forge');
  if (S.shop.day === d && S.shop.list.length) return S.shop.list;
  const R = rng(seedOf('forge' + d)), out = [], cap = bLvl('forge');
  const wts = [...new Set(S.heroes.map((h) => CLASSES[h.cls].wpn))], ats = [...new Set(S.heroes.map((h) => CLASSES[h.cls].arm))];
  const charms = ['ring', 'pendant', 'boots', 'amulet', 'coin', 'dawnstone'];
  for (let k = 0; k < 6; k++) {
    const t = Math.max(1, cap - (R() < 0.6 ? 0 : 1));
    const type = k < 3 ? wts[Math.floor(R() * wts.length)] : k < 5 ? ats[Math.floor(R() * ats.length)] : charms[Math.floor(R() * charms.length)];
    out.push(type + t);
  }
  S.shop = { day: d, list: out };
  persist();
  return out;
}
export function buyItem(id) { const i = S.shop.list.indexOf(id); if (i < 0 || S.gold < itemPrice(id)) return false; S.gold -= itemPrice(id); S.shop.list.splice(i, 1); S.inv.push(id); persist(); return true; }

// ---------- belöningar efter en vunnen strid ----------
// res = { q, kills: [monster-id], stars, turns, stolen }. → { gold, xp, ups: [{id, from, to}], items: [], newHero, first }
export function winRewards(res) {
  const q = res.q, out = { gold: 0, xp: 0, ups: [], items: [], newHero: null, first: false, starsBefore: 0 };
  let gold = 0, xp = 0;
  for (const m of res.kills) { gold += MONSTERS[m].gold; xp += MONSTERS[m].xp; }
  gold += res.stolen | 0;
  const sort = sortAv(q), fg = faktor('guld', sort, q.r | 0), fx = faktor('xp', sort, q.r | 0);
  gold *= fg; xp *= fx;
  if (q.kind === 'bounty') { gold += q.gold; const b = S.board.list.find((x) => x.id === q.id); if (b) b.done = true; S.stats.bounties++; bumpDaily('bounty1'); }
  if (q.kind === 'story') {
    const before = starsOf(q.r, q.i); out.starsBefore = before;
    out.first = before === 0;
    if (out.first) { gold += goldT(q.lvl) * 1.5 * fg; xp += xpNeed(q.lvl) * 0.35 * fx; }
    if (res.stars > before) S.prog[q.r][q.i] = res.stars;
    if (q.boss && out.first) { S.stats.bosses++; if (q.hero && !heroOfClass(q.hero)) out.newHero = addHero(q.hero, Math.max(1, topLevel() - 1)).id; }
  }
  // lyckoslant (smycke) i gruppen
  const party = res.party.map(heroById).filter(Boolean);
  const luck = party.reduce((a, h) => a + (stats(h).gold || 0), 0);
  xp = Math.max(1, Math.round(xp));
  gold = Math.round(gold * (1 + luck / 100) * (doubleGold() ? 2 : 1));
  // byte: chans på ett föremål, säker hos bossen och vid första tre stjärnor
  const tier = Math.min(6, Math.max(1, Math.ceil(q.lvl / 5)));
  const drops = (q.boss && out.first ? 1 : 0) + (Math.random() < (q.kind === 'bounty' ? 0.45 : 0.3) ? 1 : 0);
  for (let k = 0; k < drops; k++) out.items.push(randomItem(Math.min(6, tier + (q.boss ? 1 : 0)), party));
  S.inv.push(...out.items);
  // erfarenhet till alla som var med (även fallna, så att ingen hamnar efter)
  for (const h of party) { const from = h.lvl, u = giveXp(h, xp); if (u) out.ups.push({ id: h.id, from, to: h.lvl }); }
  S.gold += gold; out.gold = gold; out.xp = xp;
  S.stats.wins++; S.stats.kills += res.kills.length;
  // «Klara direkt» (3D-spelet, rapporten 4s1) räknas inte till dagens uppgifter
  if (res.stars >= 3 && !res.direkt) { S.stats.threeStar++; bumpDaily('stars1'); }
  if (!res.direkt) { bumpDaily('win3'); bumpDaily('kill15', res.kills.length); }
  if (!S.firstWin) S.firstWin = true;
  const t = today(); if (S.stats.today.d !== t) S.stats.today = { d: t, n: 0 }; S.stats.today.n++;
  persist();
  return out;
}
export function loseRewards(res) {
  let xp = 0; for (const m of res.kills) xp += MONSTERS[m].xp;
  xp = Math.round(xp * 0.5 * (res.q ? faktor('xp', res.q.kind === 'bounty' || res.q.kind === 'vinter' ? 'jakt' : 'om', res.q.r | 0) : 1));
  const party = res.party.map(heroById).filter(Boolean), ups = [];
  for (const h of party) { const from = h.lvl, u = giveXp(h, xp); if (u) ups.push({ id: h.id, from, to: h.lvl }); }
  S.stats.losses++; S.stats.kills += res.kills.length;
  bumpDaily('kill15', res.kills.length);
  persist();
  return { xp, ups };
}
export function randomItem(tier, party) {
  const r = Math.random(), h = party[Math.floor(Math.random() * party.length)] || S.heroes[0];
  if (r < 0.4) return CLASSES[h.cls].wpn + tier;
  if (r < 0.75) return CLASSES[h.cls].arm + tier;
  const ch = ['ring', 'pendant', 'boots', 'amulet', 'coin', 'dawnstone'];
  return ch[Math.floor(Math.random() * ch.length)] + Math.max(1, tier - 1);
}
export const itemName = (L, id) => { const it = itemInfo(id); if (!it) return ''; return it.slot === 'c' ? L(CHARMS[it.type].n) : L(it.slot === 'w' ? WEAPONS[it.type] : ARMORS[it.type]); };

// ---------- svit och dagens gåva ----------
// nivåtaket: 30, eller 40 när uppvaknandet i kapellet är gjort (3D-spelet, rapporten 4s7). 1.0 sätter aldrig S.vakna.
export const maxLvl = () => (S.vakna ? 40 : MAX_LVL);
// speldagarna: varje dag med en vunnen strid räknas, och en missad dag tar inte bort något
export const streakNow = () => S.streak.n | 0;
// → { n, milestone }
export function bumpStreak() {
  const t = today(); if (S.streak.last === t) return { n: S.streak.n };
  S.streak.n = (S.streak.n | 0) + 1; S.streak.last = t; S.streak.best = Math.max(S.streak.best, S.streak.n); persist();
  const n = S.streak.n; return { n, milestone: BAL.svitGava.includes(n) || n % 30 === 0 ? n : 0 };
}
export const giftReady = () => S.gift.last !== today();
export function takeGift() {
  if (!giftReady()) return null;
  const g = GIFTS[S.gift.i % 7], sn = streakNow(), bonus = g.gold ? Math.round(g.gold * Math.min(1, sn * 0.1)) : 0, res = { ...g, bonus, items: [] };
  if (g.gold) S.gold += g.gold + bonus;
  if (g.feather) S.feathers += g.feather;
  if (g.chest) for (let k = 0; k < g.chest; k++) res.items.push(randomItem(Math.min(6, topRegion() + 1 + (k ? 1 : 0)), S.heroes));
  S.inv.push(...res.items);
  S.gift.i++; S.gift.last = today(); persist();
  return res;
}

// ---------- dagens uppgifter ----------
export const pending = [];   // meddelanden till main.js (uppgift klar …)
export function dailyList() {
  const d = today();
  if (S.daily.day !== d) {
    const R = rng(seedOf('daily' + d)), keys = Object.keys(DAILY).filter((k) => k !== 'collect1' || bLvl('treasury') >= 1), list = [];
    while (list.length < 3) { const k = keys[Math.floor(R() * keys.length)]; if (!list.includes(k)) list.push(k); }
    S.daily = { day: d, list, prog: {}, done: [], bonus: false }; persist();
  }
  return S.daily.list;
}
export function bumpDaily(k, n = 1) {
  dailyList();
  if (!S.daily.list.includes(k) || S.daily.done.includes(k)) return;
  S.daily.prog[k] = (S.daily.prog[k] | 0) + n;
  if (S.daily.prog[k] >= DAILY[k].n) {
    S.daily.done.push(k); S.gold += DAILY_GOLD; pending.push({ t: 'daily', k, gold: DAILY_GOLD });
    if (S.daily.done.length >= S.daily.list.length && !S.daily.bonus) { S.daily.bonus = true; S.gold += DAILY_BONUS; pending.push({ t: 'dailyAll', gold: DAILY_BONUS }); }
  }
  persist();
}
export const dailyLeft = () => { dailyList(); return S.daily.list.length - S.daily.done.length; };

// ---------- smeknamn ----------
export function nick() { if (!S.nick) rollNick(); return S.nick; }
export function rollNick() { S.nick = NICK_A[Math.floor(Math.random() * NICK_A.length)] + ' ' + NICK_B[Math.floor(Math.random() * NICK_B.length)]; persist(); return S.nick; }
export const HOUR = H;
