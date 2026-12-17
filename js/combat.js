// Stridsmotorn i Dawnkeep Heroes, utan grafik (går att köra i node för balansproven, tools/simprov.mjs).
// Turordningen är en tidslinje: varje figur fyller sin mätare med sin snabbhet, och den som når 100 först agerar.
// Spelaren ser de kommande åtta turerna överst. Hjältar väljer Anfall, Förmåga, Försvar eller Föremål; monstren
// väljer efter sin ai-lista. Ett slag mot en svag punkt gör dubbel skada («SVAG!»), och Dawnburst-mätaren fylls av
// skada man gör och tar.
import { SKILLS, BURSTS, MSKILLS, MONSTERS, CLASSES } from './data.js';

const T = globalThis.__dkTune || {};
export const HERO_MUL = T.hm ?? 1.6, FOE_MUL = T.fm ?? 1.35, FOE_HP = T.fh ?? 1, BURST_MAX = 100;
const ST_TURNS = { poison: 4, barrier: 3, ward: 3, might: 3, haste: 3, taunt: 3, regen: 4, stun: 1 };

// ---------- figurer ----------
export function heroUnit(h, s) {
  return { side: 'h', id: h.id, cls: h.cls, name: h.name, h, hp: s.hp, mhp: s.hp, mp: s.mp, mmp: s.mp, atk: s.atk, def: s.def, mag: s.mag, mdef: s.mdef, spd: s.spd, burstBonus: s.burst || 0,
    st: {}, burst: 0, ct: 0, guard: false };
}
// monster: scale höjer värdena för jaktuppdrag i ett område man kommit längre i
export function foeUnit(mid, idx, scale = 1) {
  const m = MONSTERS[mid], k = scale, kh = scale * FOE_HP;
  return { side: 'm', id: 'm' + idx, mid, art: m.art, pal: m.pal, name: m.n, boss: !!m.boss, hp: Math.round(m.hp * kh), mhp: Math.round(m.hp * kh), mp: 0, mmp: 0,
    atk: Math.round(m.atk * Math.sqrt(k)), def: Math.round(m.def * Math.sqrt(k)), mag: Math.round(m.mag * Math.sqrt(k)), mdef: Math.round((m.def + m.mag) / 2 * Math.sqrt(k)), spd: m.spd,
    weak: m.weak || [], res: m.res || [], ai: m.ai, st: {}, ct: 0, charge: null, stolen: false };
}

// ---------- striden ----------
// q = uppdraget ({waves, par, kind, ...}), party = [{h, s}] (hjälte + stats), items = { pot, eth, fea }
export function newBattle(q, party, items, o = {}) {
  const B = { q, wave: 0, waves: q.waves, heroes: party.map(({ h, s }) => heroUnit(h, s)), foes: [], turns: 0, kills: [], stolen: 0, items: { ...items }, usedFea: 0,
    anyKO: false, over: null, log: [], scale: o.scale || 1, rng: o.rng || Math.random, weakHits: 0, skillsUsed: 0, bursts: 0 };
  // olika startlägen så att den snabbaste inte alltid börjar på noll
  B.heroes.forEach((u, i) => { u.ct = 30 + i * 6 + u.spd; });
  spawnWave(B);
  return B;
}
export function spawnWave(B) {
  B.foes = B.waves[B.wave].map((mid, i) => foeUnit(mid, B.wave * 10 + i, B.scale));
  B.foes.forEach((u, i) => { u.ct = 10 + i * 8 + B.rng() * 10; });
}
export const alive = (list) => list.filter((u) => u.hp > 0);
const speedOf = (u) => Math.max(1, u.spd) * (u.st.haste ? 1.5 : 1) + 6;

// vem agerar härnäst: flyttar fram tiden tills någon når 100. → figuren
export function nextActor(B) {
  const all = [...alive(B.heroes), ...alive(B.foes)];
  let best = null, bt = Infinity;
  for (const u of all) { const t = (100 - u.ct) / speedOf(u); if (t < bt) { bt = t; best = u; } }
  if (!best) return null;
  for (const u of all) u.ct += speedOf(u) * Math.max(0, bt);
  best.ct = 0;
  return best;
}
// de kommande n turerna (för tidslinjen överst), utan att ändra striden
export function preview(B, n = 8, first = null) {
  const all = [...alive(B.heroes), ...alive(B.foes)].map((u) => ({ u, ct: u === first ? 0 : u.ct }));
  const out = first ? [first] : [];
  while (out.length < n && all.length) {
    let best = null, bt = Infinity;
    for (const x of all) { const t = (100 - x.ct) / speedOf(x.u); if (t < bt) { bt = t; best = x; } }
    for (const x of all) x.ct += speedOf(x.u) * Math.max(0, bt);
    best.ct = 0; out.push(best.u);
  }
  return out;
}

// början av en tur: gift, läkning, statusar räknas ned. → händelser
export function startTurn(B, u) {
  const ev = [];
  u.guard = false;
  if (u.st.poison) { const d = Math.max(1, Math.round(u.mhp * (u.side === 'm' && u.boss ? 0.025 : 0.06))); u.hp = Math.max(u.side === 'h' ? 1 : 0, u.hp - d); ev.push({ t: 'dot', tgt: u, dmg: d }); if (u.hp <= 0) { ev.push(...ko(B, u)); } }
  if (u.st.regen) { const hl = Math.round(u.mhp * 0.08); u.hp = Math.min(u.mhp, u.hp + hl); ev.push({ t: 'heal', tgt: u, amt: hl, quiet: true }); }
  for (const k of Object.keys(u.st)) { if (k === 'stun') continue; u.st[k]--; if (u.st[k] <= 0) delete u.st[k]; }
  return ev;
}
export const stunned = (u) => { if (u.st.stun) { delete u.st.stun; return true; } return false; };

// ---------- skada ----------
function dmgCalc(B, src, tgt, sk, o = {}) {
  const phys = sk.kind === 'phys';
  let A = phys ? src.atk : src.mag;
  if (src.st.might) A *= 1.3;
  const D = Math.max(1, phys ? tgt.def : tgt.mdef);
  let d = (sk.pow || 1) * A * A / (A + D) * (src.side === 'h' ? HERO_MUL : FOE_MUL);
  const el = sk.el || o.el;
  let weak = false, res = false;
  if (el && tgt.weak?.includes(el)) { d *= 2; weak = true; }
  else if (el && tgt.res?.includes(el)) { d *= 0.5; res = true; }
  const crit = src.side === 'h' && B.rng() < 0.05 + (sk.crit || 0);
  if (crit) d *= 1.5;
  if (tgt.guard) d *= 0.5;
  if (phys && tgt.st.barrier) d *= 0.6;
  if (!phys && tgt.st.ward) d *= 0.5;
  if (tgt.st.taunt && tgt.side === 'h') d *= 0.8;
  d *= 0.92 + B.rng() * 0.16;
  return { dmg: Math.max(1, Math.round(d)), crit, weak, res };
}
function ko(B, u) {
  const ev = [{ t: 'ko', tgt: u }];
  u.st = {}; u.burst = u.side === 'h' ? Math.floor((u.burst || 0) / 2) : 0; u.charge = null;
  if (u.side === 'm') B.kills.push(u.mid); else B.anyKO = true;
  return ev;
}
function hurt(B, src, tgt, r) {
  tgt.hp = Math.max(0, tgt.hp - r.dmg);
  const ev = [{ t: 'hit', src, tgt, ...r }];
  if (tgt.side === 'h' && tgt.hp > 0) tgt.burst = Math.min(BURST_MAX, tgt.burst + Math.round(r.dmg / tgt.mhp * 120 * (1 + tgt.burstBonus / 100)));
  if (src.side === 'h' && !src.bursting) src.burst = Math.min(BURST_MAX, src.burst + Math.round((r.weak ? 7 : 4) * (1 + src.burstBonus / 100)));
  if (r.weak && src.side === 'h') B.weakHits++;
  if (tgt.hp <= 0) ev.push(...ko(B, tgt));
  return ev;
}
const addSt = (u, list) => { for (const s of list || []) u.st[s] = ST_TURNS[s] || 3; };

// ---------- hjältens handling ----------
// act = { kind: 'skill'|'burst'|'guard'|'item', id, tgt (figur eller null) } → händelser
export function heroAct(B, u, act) {
  B.turns++;
  if (act.kind === 'guard') { u.guard = true; u.mp = Math.min(u.mmp, u.mp + Math.round(u.mmp * 0.08)); return [{ t: 'guard', src: u }]; }
  if (act.kind === 'item') return useItem(B, u, act.id, act.tgt);
  const isBurst = act.kind === 'burst';
  const sk = isBurst ? BURSTS[u.cls] : SKILLS[act.id];
  if (!isBurst && (sk.mp || 0) > u.mp) return [{ t: 'nomp', src: u }];
  if (!isBurst) { u.mp -= sk.mp || 0; if (act.id !== 'attack') B.skillsUsed++; }
  else { u.burst = 0; B.bursts++; u.bursting = true; }
  const ev = [{ t: 'use', src: u, sk, burst: isBurst, id: isBurst ? u.cls : act.id }];
  const foes = alive(B.foes), allies = B.heroes;
  let tg = [];
  if (sk.tgt === 'enemy') tg = [act.tgt && act.tgt.hp > 0 ? act.tgt : foes[0]];
  else if (sk.tgt === 'enemies') tg = foes;
  else if (sk.tgt === 'random') tg = Array.from({ length: sk.hits || 1 }, () => null);
  else if (sk.tgt === 'ally') tg = [act.tgt && act.tgt.hp > 0 ? act.tgt : u];
  else if (sk.tgt === 'allies') tg = sk.revive ? allies : alive(allies);
  else if (sk.tgt === 'self') tg = [u];
  else if (sk.tgt === 'deadally') tg = [act.tgt && act.tgt.hp <= 0 ? act.tgt : allies.find((x) => x.hp <= 0)].filter(Boolean);
  if (sk.kind === 'phys' || sk.kind === 'mag') {
    const hits = sk.tgt === 'random' ? 1 : sk.hits || 1;
    for (let t of tg) {
      for (let k = 0; k < hits; k++) {
        if (sk.tgt === 'random') { const live = alive(B.foes); if (!live.length) break; t = live[Math.floor(B.rng() * live.length)]; }
        if (!t || t.hp <= 0) break;
        const r = dmgCalc(B, u, t, sk);
        ev.push(...hurt(B, u, t, r));
        if (sk.st && t.hp > 0) { addSt(t, sk.st); ev.push({ t: 'status', tgt: t, st: sk.st }); }
        if (sk.steal && !t.stolen) { t.stolen = true; const g = Math.round(MONSTERS[t.mid].gold * (1 + B.rng())); B.stolen += g; ev.push({ t: 'steal', tgt: t, gold: g }); }
      }
    }
  } else if (sk.kind === 'heal') {
    for (const t of tg) {
      if (sk.revive && t.hp <= 0) { t.hp = t.mhp; ev.push({ t: 'revive', tgt: t }); }
      if (t.hp <= 0) continue;
      const amt = sk.pct ? Math.round(t.mhp * sk.pct) : sk.pow >= 99 ? t.mhp : Math.round(sk.pow * u.mag * 0.8 + t.mhp * 0.08);
      t.hp = Math.min(t.mhp, t.hp + amt);
      if (sk.cleanse) delete t.st.poison;
      if (sk.pow >= 99) { delete t.st.poison; t.mp = Math.min(t.mmp, t.mp + Math.round(t.mmp * 0.3)); }
      ev.push({ t: 'heal', tgt: t, amt });
      if (sk.st) addSt(t, sk.st);
    }
  } else if (sk.kind === 'revive') {
    for (const t of tg) { t.hp = Math.round(t.mhp * sk.pow); ev.push({ t: 'revive', tgt: t }); }
    if (!tg.length) ev.push({ t: 'fizzle', src: u });
  } else if (sk.kind === 'buff') {
    for (const t of tg) { if (t.hp <= 0) continue; addSt(t, sk.st); ev.push({ t: 'status', tgt: t, st: sk.st }); }
  }
  u.bursting = false;
  return ev;
}
export function useItem(B, u, id, tgt) {
  const ev = [{ t: 'item', src: u, id }];
  if (id === 'pot') { if (B.items.pot <= 0) return [{ t: 'noitem', src: u }]; B.items.pot--; const t = tgt && tgt.hp > 0 ? tgt : u; const amt = Math.max(60, Math.round(t.mhp * 0.45)); t.hp = Math.min(t.mhp, t.hp + amt); ev.push({ t: 'heal', tgt: t, amt }); }
  if (id === 'eth') { if (B.items.eth <= 0) return [{ t: 'noitem', src: u }]; B.items.eth--; const t = tgt && tgt.hp > 0 ? tgt : u; const amt = Math.max(20, Math.round(t.mmp * 0.5)); t.mp = Math.min(t.mmp, t.mp + amt); ev.push({ t: 'mp', tgt: t, amt }); }
  if (id === 'fea') { if (B.items.fea <= 0) return [{ t: 'noitem', src: u }]; const t = tgt && tgt.hp <= 0 ? tgt : B.heroes.find((x) => x.hp <= 0); if (!t) return [{ t: 'noitem', src: u }]; B.items.fea--; B.usedFea++; t.hp = Math.round(t.mhp * 0.6); ev.push({ t: 'revive', tgt: t }); }
  return ev;
}

// ---------- monstrens tur ----------
function pickWeighted(B, list) { const tot = list.reduce((a, [, w]) => a + w, 0); let r = B.rng() * tot; for (const [id, w] of list) { r -= w; if (r <= 0) return id; } return list[0][0]; }
function pickHero(B) {
  const hs = alive(B.heroes);
  const t = hs.filter((h) => h.st.taunt);
  if (t.length && B.rng() < 0.75) return t[0];
  // monstren siktar lite oftare på den som har minst hälsa kvar, men inte alltid
  if (B.rng() < 0.25) return hs.reduce((a, b) => (a.hp / a.mhp < b.hp / b.mhp ? a : b));
  return hs[Math.floor(B.rng() * hs.length)];
}
// → händelser. Bossen visar en varning (samlar mörker) turen före sin stora attack.
export function foeAct(B, u) {
  B.turns += 0;
  let id = u.charge || pickWeighted(B, u.ai);
  u.charge = null;
  // läka sig själv bara när det behövs
  if (MSKILLS[id].kind === 'heal' && u.hp > u.mhp * 0.7) id = 'hit';
  if (MSKILLS[id].kind === 'buff' && u.st.might) id = 'hit';
  const sk = MSKILLS[id], ev = [{ t: 'use', src: u, sk, id }];
  if (sk.kind === 'charge') { u.charge = sk.next; ev.push({ t: 'charge', src: u, next: sk.next }); return ev; }
  if (sk.kind === 'heal') { const amt = Math.round(u.mhp * (sk.pct || 0.1)); u.hp = Math.min(u.mhp, u.hp + amt); ev.push({ t: 'heal', tgt: u, amt }); return ev; }
  if (sk.kind === 'buff') { addSt(u, sk.st); ev.push({ t: 'status', tgt: u, st: sk.st }); return ev; }
  const tg = sk.tgt === 'heroes' ? alive(B.heroes) : [pickHero(B)];
  for (const t of tg) {
    if (!t || t.hp <= 0) continue;
    const r = dmgCalc(B, u, t, sk);
    ev.push(...hurt(B, u, t, r));
    if (sk.drain) { u.hp = Math.min(u.mhp, u.hp + Math.round(r.dmg * 0.6)); }
    if (sk.st && t.hp > 0 && (!sk.stc || B.rng() < sk.stc)) { addSt(t, sk.st); ev.push({ t: 'status', tgt: t, st: sk.st }); }
  }
  return ev;
}

// efter varje handling: ny våg, vinst eller förlust. → 'wave' | 'win' | 'lose' | null
export function checkEnd(B) {
  if (!alive(B.heroes).length) { B.over = 'lose'; return 'lose'; }
  if (!alive(B.foes).length) {
    if (B.wave + 1 < B.waves.length) { B.wave++; spawnWave(B); return 'wave'; }
    B.over = 'win'; return 'win';
  }
  return null;
}
// stjärnor: 1 vinst, 2 ingen föll, 3 inom par-turer
export function starsFor(B) { if (B.over !== 'win') return 0; return 1 + (B.anyKO ? 0 : 1) + (B.turns <= B.q.par ? 1 : 0); }

// ---------- automatiskt val (knappen Auto, och monstrens motsvarighet för proven) ----------
export function canUse(u, id) { return (SKILLS[id].mp || 0) <= u.mp; }
export function autoChoice(B, u, skills) {
  const hs = B.heroes, live = alive(hs), foes = alive(B.foes);
  if (u.burst >= BURST_MAX) return { kind: 'burst' };
  const dead = hs.filter((h) => h.hp <= 0);
  if (dead.length && skills.includes('revive') && canUse(u, 'revive')) return { kind: 'skill', id: 'revive', tgt: dead[0] };
  const low = live.filter((h) => h.hp < h.mhp * 0.45).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp);
  if (low.length >= 2 && skills.includes('healall') && canUse(u, 'healall')) return { kind: 'skill', id: 'healall' };
  if (low.length && skills.includes('heal') && canUse(u, 'heal')) return { kind: 'skill', id: 'heal', tgt: low[0] };
  if (u.hp < u.mhp * 0.45 && skills.includes('chiheal') && canUse(u, 'chiheal')) return { kind: 'skill', id: 'chiheal' };
  if (low.length && B.items.pot > 0 && !skills.includes('heal') && low[0].hp < low[0].mhp * 0.3) return { kind: 'item', id: 'pot', tgt: low[0] };
  if (dead.length && B.items.fea > 0 && B.auto !== 'safe' && live.length === 1) return { kind: 'item', id: 'fea', tgt: dead[0] };
  // bästa anfallet: svag punkt först, sedan flera mål, annars vanligt anfall
  let best = { kind: 'skill', id: 'attack', tgt: foes[0] }, bv = 0;
  const target = foes.reduce((a, b) => (a.hp < b.hp ? a : b), foes[0]);
  for (const id of skills) {
    const sk = SKILLS[id];
    if (!canUse(u, id) || (sk.kind !== 'phys' && sk.kind !== 'mag')) continue;
    if ((sk.mp || 0) > 0 && u.mp - sk.mp < u.mmp * 0.15 && foes.length === 1 && !foes[0].boss) continue;
    const tgts = sk.tgt === 'enemies' ? foes : [target];
    let v = 0;
    for (const t of tgts) {
      const wk = sk.el && t.weak.includes(sk.el) ? 2 : sk.el && t.res.includes(sk.el) ? 0.5 : 1;
      v += (sk.pow || 1) * (sk.hits || 1) * wk * (sk.kind === 'mag' ? u.mag : u.atk);
    }
    if (sk.tgt === 'enemies' && foes.length < 2) v *= 0.6;
    v -= (sk.mp || 0) * 0.4;
    if (v > bv) { bv = v; best = { kind: 'skill', id, tgt: sk.tgt === 'enemy' ? (sk.el ? foes.find((t) => t.weak.includes(sk.el)) || target : target) : null }; }
  }
  // stöd ibland
  if (skills.includes('ward') && canUse(u, 'ward') && foes.some((f) => f.charge) && !live.every((h) => h.st.ward)) return { kind: 'skill', id: 'ward' };
  if (skills.includes('provoke') && canUse(u, 'provoke') && !u.st.taunt && foes.length >= 2 && B.rng() < 0.4) return { kind: 'skill', id: 'provoke' };
  return best;
}
export const CLS = CLASSES;
