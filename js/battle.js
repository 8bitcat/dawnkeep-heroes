// Stridsskärmen i Dawnkeep Heroes: turordningen överst, monstren till vänster, hjältarna till höger och hälsan och
// kommandona nederst (Anfall, Förmågor, Försvar, Föremål, och Dawnburst när mätaren är full). Motorn är combat.js;
// här spelas varje händelse upp som en kort animation (steg fram, slag, siffror, effekt, tillbaka).
import { V, PAL, rect, rr, fillRR, vgrad, panel, meter, shadow, text, textW } from './gfx.js';
import { para, wrap, LINE } from './font.js';
import { hit, button, iconButton } from './ui.js';
import { G, say1 } from './app.js';
import { L } from './i18n.js';
import { icon } from './icons.js';
import { drawHero, heroPortrait } from './heroart.js';
import { drawMonster, monsterSprite } from './monsters.js';
import { battleBg } from './scenes.js';
import { glint, sparkle, poly, oval, shape, flat, line, stick } from './vec.js';
import { SKILLS, BURSTS, MSKILLS, REGIONS, CLASSES, ELEM } from './data.js';
import { S, persist, heroById, stats, skillsOf, potions, ethers, winRewards, loseRewards, bumpDaily, starsOf } from './state.js';
import * as CB from './combat.js';
import { play } from './sound.js';

export const BT = { on: false };
const TOPB = 30, PANEL_H = 160, ROW = 24;   // ROW = hjälteraden och knapparna, 24 enheter ≈ 44 punkter på en 390-telefon
export const panelTop = () => V.H - V.bot - PANEL_H;
export const fieldTop = () => V.top + TOPB;
const fitT = (s, w, sc = 1, bold = false) => { s = String(s); if (textW(s, sc, bold) <= w) return s; while (s.length > 1 && textW(s + '…', sc, bold) > w) s = s.slice(0, -1); return s + '…'; };
const field = () => { const y0 = V.top + TOPB, y1 = V.H - V.bot - PANEL_H; return { x: V.cx, y: y0, w: V.cw, h: y1 - y0 }; };
// figurernas storlek: större på höga telefoner så att slagfältet inte blir tomt
const BS = () => Math.max(1, Math.min(1.4, field().h / 220));
const clsName = (c) => L(CLASSES[c].name);
const skName = (sk) => L(sk.n);

// ---------------------------------------------------------------- start
// q = uppdraget (berättelse eller jakt). Gruppen = S.party.
export function startBattle(q) {
  const party = S.party.map(heroById).filter(Boolean).slice(0, 3).map((h) => ({ h, s: stats(h) }));
  const items = { pot: potions(), eth: ethers(), fea: S.feathers | 0 };
  const B = CB.newBattle(q, party, items, { scale: q.scale || 1 });
  Object.assign(BT, { on: true, B, q, actor: null, phase: 'intro', t: 0, steps: [], si: 0, st: 0, floats: [], fx: [], banner: null, menu: 'main', pend: null, fast: !!S.fast && cleared(q), auto: false,
    look: new Map(), shake: 0, introT: 0, cut: null, result: null, region: q.r | 0, turnN: 0, dark: 0 });
  layout(true);
  G.go('battle');
  play('battle_start');
  G.st8(q.kind === 'bounty' ? 'jakt_start' : 'strid_start');
}
const cleared = (q) => (q.kind === 'story' ? starsOf(q.r, q.i) > 0 : (S.stats.wins | 0) >= 3);
export const canAuto = () => BT.q && cleared(BT.q);

// var figurerna står. intro = de börjar utanför och går in
function layout(intro) {
  const F = field(), B = BT.B;
  // sicksack: främre, bakre, främre, så att ingen hjälte står på en annan och alla går att trycka på för sig
  B.heroes.forEach((u, i) => { const L0 = look(u); const k = BS(); L0.hx = F.x + F.w - (i % 2 === 0 ? 50 : 18) * k; const gap = Math.max(26 * k, Math.min(40 * k, F.h * 0.15)); L0.hy = F.y + F.h * 0.8 - (B.heroes.length - 1 - i) * gap; if (intro) L0.ox = 70; });
  const foes = B.foes, n = foes.length;
  const slots = foes.some((u) => u.boss) ? [[0.3, 0.97], [0.1, 0.72], [0.12, 0.98]]
    : n === 1 ? [[0.3, 0.86]] : n === 2 ? [[0.32, 0.74], [0.18, 0.96]] : n === 3 ? [[0.36, 0.7], [0.14, 0.8], [0.32, 0.99]] : [[0.38, 0.68], [0.14, 0.72], [0.3, 0.88], [0.1, 0.99]];
  const order = [...foes].sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0));
  order.forEach((u, i) => { const L0 = look(u), sl = slots[i] || slots[slots.length - 1]; L0.hx = F.x + F.w * sl[0]; L0.hy = F.y + F.h * sl[1] - 4; L0.ox = intro ? -90 : 0; });
}
function look(u) { let l = BT.look.get(u); if (!l) { l = { hx: 0, hy: 0, ox: 0, oy: 0, pose: 'idle', flash: 0, shake: 0, alpha: 1 }; BT.look.set(u, l); } return l; }
const pos = (u) => { const l = look(u); return [l.hx + l.ox, l.hy + l.oy]; };
const center = (u) => { const [x, y] = pos(u); return [x, y - BS() * (u.side === 'h' ? 26 : Math.min(60, (monsterSprite(u.art, u.pal, 0).h - 4) * 0.5))]; };

// ---------------------------------------------------------------- uppspelning
// ett steg: { d (sekunder), go() när det börjar, tick(f) varje bildruta }
const step = (d, go, tick) => BT.steps.push({ d, go, tick });
const spd = () => (BT.fast ? 2.2 : 1);
function playEvents(actor, ev, after) {
  BT.steps = []; BT.si = 0; BT.st = 0; BT.phase = 'anim';
  const A = actor, LA = A ? look(A) : null, dir = A && A.side === 'h' ? -1 : 1;
  const use = ev.find((e) => e.t === 'use');
  if (use) {
    const sk = use.sk, isB = use.burst, magic = sk.kind === 'mag' || sk.kind === 'heal' || sk.kind === 'buff' || sk.kind === 'revive' || sk.kind === 'charge';
    if (isB) step(1.5, () => { BT.cut = { u: A, sk, t: 0 }; play('burst'); }, (f) => { if (BT.cut) BT.cut.t = f; });
    step(0.26, () => { LA.pose = A.side === 'h' ? (magic ? 'cast' : 'wind') : 'idle'; if (use.id !== 'attack' && use.id !== 'hit' && !isB) BT.banner = { text: skName(sk), t: 0, foe: A.side === 'm' }; if (BT.cut && isB) BT.cut = null; },
      (f) => { if (!magic || A.side === 'm') LA.ox = dir * 16 * f; });
    if (sk.fx === 'leap') step(0.3, () => {}, (f) => { LA.oy = -90 * f; });
  }
  let firstHit = true;
  for (const e of ev) {
    if (e.t === 'use') continue;
    if (e.t === 'hit') {
      const fx = use?.sk.fx || 'slash', el = use?.sk.el;
      const d = firstHit ? 0.34 : 0.2;
      step(d, () => {
        if (A && A.side === 'h') LA.pose = (use?.sk.kind === 'mag') ? 'cast' : 'strike';
        if (fx === 'leap') LA.oy = 0;
        addFx(fx, A, e.tgt, el);
        const lt = look(e.tgt); lt.flash = 0.16; lt.shake = 0.25; if (e.tgt.side === 'h') lt.pose = 'hurt';
        addFloat(e.tgt, String(e.dmg), e.crit ? 'crit' : e.weak ? 'weak' : e.res ? 'res' : 'dmg');
        if (e.weak) addFloat(e.tgt, L(['WEAK!', 'SVAG!']), 'weaktag', -10);
        if (e.crit) addFloat(e.tgt, L(['Critical!', 'Kritiskt!']), 'crittag', -10);
        play(e.weak ? 'hit_weak' : e.crit ? 'hit_crit' : fxSound(fx, el));
        if (e.dmg > e.tgt.mhp * 0.25 || fx === 'quake') BT.shake = 0.3;
      });
      firstHit = false;
    } else if (e.t === 'ko') step(0.36, () => { const lt = look(e.tgt); lt.pose = e.tgt.side === 'h' ? 'ko' : 'idle'; play(e.tgt.side === 'h' ? 'ko_hero' : 'ko'); }, (f) => { if (e.tgt.side === 'm') look(e.tgt).alpha = 1 - f; });
    else if (e.t === 'heal') { if (e.quiet) continue; step(0.36, () => { addFx('heal', A, e.tgt); addFloat(e.tgt, '+' + e.amt, 'heal'); play('heal'); }); }
    else if (e.t === 'mp') step(0.34, () => { addFx('ward', A, e.tgt); addFloat(e.tgt, '+' + e.amt + ' MP', 'mp'); play('heal'); });
    else if (e.t === 'revive') step(0.5, () => { const lt = look(e.tgt); lt.pose = 'idle'; lt.alpha = 1; addFx('revive', A, e.tgt); addFloat(e.tgt, L(['Revived!', 'Uppe igen!']), 'heal'); play('revive'); });
    else if (e.t === 'status') step(0.26, () => { const st = e.st[0]; addFx(st === 'poison' ? 'spores' : st === 'stun' ? 'stun' : st === 'ward' ? 'ward' : st === 'barrier' || st === 'taunt' ? 'shield' : st === 'haste' ? 'haste' : 'might', A, e.tgt); addFloat(e.tgt, stName(st), st === 'poison' || st === 'stun' ? 'bad' : 'good', -12); play(st === 'poison' || st === 'stun' ? 'debuff' : 'buff'); });
    else if (e.t === 'steal') step(0.3, () => { addFloat(e.tgt, '+' + e.gold + ' ' + L(['gold', 'guld']), 'gold', -14); play('coins'); });
    else if (e.t === 'guard') step(0.34, () => { LA.pose = 'guard'; addFx('shield', A, A); play('guard'); });
    else if (e.t === 'charge') step(0.7, () => { addFx('gather', A, A); BT.banner = { text: L(['The Dusk King gathers darkness! Use Ward or Guard!', 'Skymningskungen samlar mörker! Använd Skydd eller Försvar!']), t: 0, foe: true, long: true }; play('charge'); });
    else if (e.t === 'dot') step(0.3, () => { const lt = look(e.tgt); lt.flash = 0.1; addFloat(e.tgt, String(e.dmg), 'poison'); play('poison'); });
    else if (e.t === 'item') step(0.3, () => { LA.pose = 'cast'; addFx('item', A, A, e.id); play('potion'); });
    else if (e.t === 'nomp') step(0.3, () => { addFloat(A, L(['Not enough MP', 'För lite MP']), 'bad'); });
    else if (e.t === 'noitem' || e.t === 'fizzle') step(0.3, () => { addFloat(A, L(['Nothing happened', 'Inget hände']), 'bad'); });
    else if (e.t === 'stun') step(0.5, () => { addFloat(e.tgt, L(['Stunned', 'Bedövad']), 'bad'); addFx('stun', null, e.tgt); });
  }
  step(0.24, () => {}, (f) => { if (LA) { LA.ox = LA.ox * (1 - f); LA.oy = LA.oy * (1 - f); } });
  step(0.05, () => { for (const u of [...BT.B.heroes, ...BT.B.foes]) { const l = look(u); if (u.hp > 0 && l.pose !== 'ko') l.pose = 'idle'; if (u.hp > 0) l.alpha = 1; l.ox = 0; l.oy = 0; } if (BT.banner && !BT.banner.long) BT.banner = null; });
  BT.after = after;
  startStep();
}
function startStep() { const s = BT.steps[BT.si]; if (s) { BT.st = 0; s.go?.(); } else { BT.phase = 'idle'; const a = BT.after; BT.after = null; a?.(); } }
function runSteps(dt) {
  const s = BT.steps[BT.si];
  if (!s) return;
  BT.st += dt * spd();
  s.tick?.(Math.min(1, BT.st / s.d));
  if (BT.st >= s.d) { BT.si++; startStep(); }
}
const fxSound = (fx, el) => (el === 'fire' || fx === 'fire' ? 'fire' : el === 'frost' || fx === 'frost' ? 'frost' : el === 'spark' || fx === 'spark' ? 'spark' : el === 'light' || fx === 'holy' ? 'holy' : el === 'dark' || fx === 'dark' || fx === 'eclipse' ? 'dark' : fx === 'arrow' || fx === 'arrows' ? 'arrow' : fx === 'punch' || fx === 'quake' || fx === 'charge' ? 'punch' : fx === 'bite' || fx === 'claw' ? 'claw' : 'slash');
const ST_NAME = { poison: ['Poison', 'Gift'], stun: ['Stun', 'Bedövad'], barrier: ['Barrier', 'Barriär'], ward: ['Ward', 'Skydd'], might: ['Might', 'Styrka'], haste: ['Haste', 'Hastighet'], taunt: ['Provoke', 'Utmanar'], regen: ['Regen', 'Läkning'] };
const stName = (k) => L(ST_NAME[k] || ['', '']);

// ---------------------------------------------------------------- turordning
function nextTurn() {
  const B = BT.B;
  if (B.over) return;
  const u = CB.nextActor(B);
  if (!u) return;
  BT.actor = u; BT.turnN++;
  const pre = CB.startTurn(B, u);
  const goOn = () => {
    const end = CB.checkEnd(B);
    if (end) { onEnd(end); return; }
    if (u.hp <= 0) { nextTurn(); return; }
    if (CB.stunned(u)) { playEvents(null, [{ t: 'stun', tgt: u }], () => nextTurn()); return; }
    if (u.side === 'm') { BT.phase = 'wait'; BT.waitT = 0.25; return; }
    if (BT.auto) { act(CB.autoChoice(B, u, skillsOf(u.h))); return; }
    BT.phase = 'menu'; BT.menu = 'main'; BT.pend = null; look(u).pose = 'ready';
    if (BT.turnN <= 2) play('your_turn');
  };
  if (pre.length) playEvents(null, pre, goOn); else goOn();
}
function act(a) {
  const u = BT.actor, B = BT.B;
  BT.phase = 'anim'; BT.menu = 'main';
  if (a.kind === 'skill' && a.id !== 'attack') G.onSkill?.(a.id);
  G.onAct?.(a, u);
  const ev = CB.heroAct(B, u, a);
  playEvents(u, ev, afterAct);
}
function afterAct() {
  const end = CB.checkEnd(BT.B);
  if (end) { onEnd(end); return; }
  nextTurn();
}
function onEnd(end) {
  if (end === 'wave') {
    BT.banner = { text: L(['Wave {0} of {1}', 'Våg {0} av {1}'], BT.B.wave + 1, BT.B.waves.length), t: 0, big: true };
    layout(false); for (const u of BT.B.foes) look(u).ox = -90;
    BT.phase = 'intro'; BT.introT = 0; play('wave');
    return;
  }
  BT.phase = 'over'; BT.overT = 0;
  if (end === 'win') { for (const u of BT.B.heroes) if (u.hp > 0) look(u).pose = 'victory'; play('victory'); }
  else play('defeat');
}
// spelaren valde något på menyn
function choose(a) {
  const u = BT.actor, B = BT.B, foes = CB.alive(B.foes);
  let tgtKind = null;
  if (a.kind === 'skill' || a.kind === 'burst') { const sk = a.kind === 'burst' ? BURSTS[u.cls] : SKILLS[a.id]; tgtKind = sk.tgt; }
  if (a.kind === 'item') tgtKind = a.id === 'fea' ? 'deadally' : 'ally';
  // korta vägar: ett mål → direkt
  if (tgtKind === 'enemy' && foes.length === 1) { act({ ...a, tgt: foes[0] }); return; }
  if (tgtKind === 'deadally') { const dead = B.heroes.filter((h) => h.hp <= 0); if (dead.length === 1) { act({ ...a, tgt: dead[0] }); return; } if (!dead.length) { say1(L(['Nobody has fallen.', 'Ingen har fallit.'])); return; } }
  if (tgtKind === 'enemy' || tgtKind === 'ally' || tgtKind === 'deadally') { BT.pend = { ...a, tk: tgtKind }; BT.menu = 'target'; return; }
  act(a);
}

// ---------------------------------------------------------------- effekter och siffror
function addFloat(u, txt, kind, dy = 0) { const [x, y] = center(u); BT.floats.push({ x: x + (Math.random() - 0.5) * 8, y: y - 8 + dy, txt, kind, t: 0 }); }
function addFx(kind, src, tgt, el) { BT.fx.push({ kind, src, tgt, el, t: 0, a: src ? center(src) : null, b: center(tgt) }); }
const FLOAT_COL = { dmg: [PAL.vit, PAL.kontur], crit: [PAL.gul0, PAL.rod3], weak: [PAL.glod0, PAL.rod3], res: [PAL.sten1, PAL.kontur], heal: [PAL.gras0, PAL.gras4], mp: [PAL.bla0, PAL.bla3], weaktag: [PAL.glod0, PAL.rod3], crittag: [PAL.gul0, PAL.rod3], bad: [PAL.lila0, PAL.lila3], good: [PAL.kri0, PAL.kri3], gold: [PAL.gul0, PAL.gul3], poison: [PAL.lila0, PAL.lila3] };
function drawFloats(c, dt) {
  BT.floats = BT.floats.filter((f) => (f.t += dt * spd()) < 1.1);
  for (const f of BT.floats) {
    const [col, out] = FLOAT_COL[f.kind] || FLOAT_COL.dmg, big = f.kind === 'dmg' || f.kind === 'crit' || f.kind === 'weak' || f.kind === 'heal';
    const pop = f.t < 0.12 ? 1 + (0.12 - f.t) * 4 : 1;
    c.save(); c.globalAlpha = Math.min(1, (1.1 - f.t) * 3);
    text(c, f.txt, f.x, f.y - f.t * 16, { align: 'c', color: col, outline: out, scale: (big ? (f.kind === 'crit' || f.kind === 'weak' ? 1.7 : 1.4) : 1) * pop, bold: true });
    c.restore();
  }
}
const FXCOL = { fire: ['#fff6b0', '#ffb040', '#e85a2c'], frost: ['#ffffff', '#a8e0ff', '#5aa0e0'], spark: ['#fffbe0', '#f8e060', '#c8a020'], light: ['#fffbe8', '#fff0a0', '#e8c060'], dark: ['#e8c8ff', '#9a60e0', '#4a2a80'], phys: ['#ffffff', '#f2e8d4', '#c8bca8'] };
function drawFx(c, dt) {
  BT.fx = BT.fx.filter((f) => (f.t += dt * spd()) < (f.kind === 'gather' ? 0.9 : 0.6));
  for (const f of BT.fx) {
    const p = f.t / 0.6, [bx, by] = f.b, col = FXCOL[f.el] || FXCOL[f.kind] || FXCOL.phys;
    c.save(); c.globalAlpha = Math.max(0, 1 - p * p);
    switch (f.kind) {
      case 'slash': case 'bigslash': case 'sweep': case 'claw': case 'stab': case 'bite': case 'charge': {
        const n = f.kind === 'claw' || f.kind === 'bite' ? 3 : f.kind === 'bigslash' ? 2 : 1, r = f.kind === 'bigslash' || f.kind === 'sweep' ? 20 : 14;
        for (let k = 0; k < n; k++) { c.beginPath(); c.arc(bx + (k - (n - 1) / 2) * 5, by, r, -2.4 + p * 0.6, -2.4 + p * 0.6 + 1.6 * Math.min(1, p * 3)); c.strokeStyle = col[1]; c.lineWidth = 3 * (1 - p) + 0.6; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke(); }
        sparkle(c, bx, by, 6 * (1 - p), col[0]); break;
      }
      case 'punch': case 'quake': for (let k = 0; k < 6; k++) { const a = k * 1.05 + p; sparkle(c, bx + Math.cos(a) * 10 * p, by + Math.sin(a) * 10 * p, 3 * (1 - p), '#fff2b0'); } if (f.kind === 'quake') for (let k = 0; k < 4; k++) flat(c, oval(bx - 12 + k * 8, by + 20 - p * 14 + (k % 2) * 4, 2.4, 2), '#8a7a6a'); break;
      case 'arrow': case 'arrows': {
        const [ax, ay] = f.a || [bx + 60, by], q = Math.min(1, p * 2.2), x = ax + (bx - ax) * q, y = ay + (by - ay) * q - Math.sin(q * Math.PI) * 10;
        if (q < 1) stick(c, [[x + 8, y - 0.5], [x, y]], ['#ffffff', '#c89a6a'], 1); else sparkle(c, bx, by, 7 * (1 - p), col[0]);
        if (f.kind === 'arrows') for (let k = 0; k < 4; k++) stick(c, [[bx - 14 + k * 9, by - 30 + q * 28], [bx - 15 + k * 9, by - 22 + q * 28]], ['#ffffff', '#c89a6a'], 1);
        break;
      }
      case 'fire': for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 4 + p * 14; shape(c, oval(bx + Math.cos(a) * r * 0.7, by + Math.sin(a) * r * 0.5 - p * 10, 4 * (1 - p) + 1, 6 * (1 - p) + 1), col, { line: 0.5 }); } break;
      case 'frost': for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; stick(c, [[bx, by], [bx + Math.cos(a) * 16 * Math.min(1, p * 2), by + Math.sin(a) * 16 * Math.min(1, p * 2)]], ['#ffffff', '#a8e0ff'], 1.6); } flat(c, oval(bx, by, 8, 8), '#e8f8ff', 0.5); break;
      case 'spark': { const pts = [[bx + 4, by - 70], [bx - 5, by - 40], [bx + 4, by - 34], [bx - 4, by]]; c.globalAlpha *= p < 0.5 ? 1 : 0.6; stick(c, pts, ['#ffffff', '#f8e060'], 2.4); sparkle(c, bx, by, 10 * (1 - p), '#fffbe0'); break; }
      case 'holy': flat(c, box2(bx - 9 + p * 3, by - 90, 18 - p * 6, 100), '#fff6c8', 0.55); sparkle(c, bx, by, 12 * (1 - p), '#fffbe8'); break;
      case 'dark': case 'eclipse': for (let k = 0; k < 8; k++) { const a = k * 0.8 + p * 3, r = 18 * (1 - p) + 2; flat(c, oval(bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.6, 3, 3), '#8a4ad0', 0.9); } flat(c, oval(bx, by, 10 * p, 10 * p), '#2a1040', 0.5); break;
      case 'drain': { const [ax, ay] = f.a || [bx, by]; for (let k = 0; k < 5; k++) { const q = Math.min(1, p * 1.6 - k * 0.1); if (q > 0) flat(c, oval(bx + (ax - bx) * q, by + (ay - by) * q - Math.sin(q * 3) * 6, 2.4, 2.4), '#b070f0'); } break; }
      case 'spores': for (let k = 0; k < 6; k++) flat(c, oval(bx - 14 + k * 6, by - p * 16 + (k % 2) * 6, 5 + p * 3, 4 + p * 2), '#b8d870', 0.55); break;
      case 'vines': for (let k = 0; k < 3; k++) stick(c, [[bx - 12 + k * 12, by + 26], [bx - 8 + k * 10, by + 6 - p * 10], [bx - 12 + k * 12, by - 10 * p]], ['#a8dc70', '#4e8a38'], 1.6); break;
      case 'heal': case 'revive': for (let k = 0; k < 6; k++) sparkle(c, bx - 12 + k * 5, by + 14 - p * 30 - (k % 3) * 6, 3.4 * (1 - p) + 0.8, f.kind === 'revive' ? '#fff2b0' : '#c8ffb0'); if (f.kind === 'revive') flat(c, box2(bx - 8, by - 60, 16, 80), '#fff6c8', 0.4); break;
      case 'shield': case 'ward': { const r = 16 + p * 3; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; c.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r * 1.2); } c.closePath(); c.fillStyle = f.kind === 'ward' ? 'rgba(200,150,255,0.3)' : 'rgba(150,210,255,0.3)'; c.fill(); c.strokeStyle = f.kind === 'ward' ? '#e8c8ff' : '#c8ecff'; c.lineWidth = 1.2; c.stroke(); break; }
      case 'might': case 'haste': for (let k = 0; k < 3; k++) { const x = bx - 8 + k * 8, y = by + 10 - p * 24 - k * 3; stick(c, [[x - 3, y + 3], [x, y], [x + 3, y + 3]], f.kind === 'haste' ? ['#fffbe0', '#f8d25a'] : ['#ffd0c0', '#ec5a4a'], 1.4); } break;
      case 'stun': for (let k = 0; k < 3; k++) { const a = G.t * 6 + k * 2.1; sparkle(c, bx + Math.cos(a) * 10, by - 22 + Math.sin(a) * 3, 2.4, '#fff2b0'); } break;
      case 'gather': for (let k = 0; k < 10; k++) { const a = k * 0.63, r = 50 * (1 - f.t / 0.9); flat(c, oval(bx + Math.cos(a) * r, by + Math.sin(a) * r, 2.4, 2.4), '#9a5ae0'); } break;
      case 'item': sparkle(c, bx, by - 20 - p * 10, 5 * (1 - p) + 1, f.el === 'eth' ? '#c0e0ff' : f.el === 'fea' ? '#ffd0d0' : '#ffd0c0'); break;
      default: sparkle(c, bx, by, 8 * (1 - p), col[0]);
    }
    c.restore();
  }
}
const box2 = (x, y, w, h) => (c) => { c.rect(x, y, w, h); };

// ---------------------------------------------------------------- ritning
export function drawBattle(c, dt) {
  const B = BT.B, F = field();
  if (!B) { G.go('keep'); return; }
  G.rects = G.rects || {};
  // logik
  if (BT.phase === 'intro') {
    BT.introT += dt * spd();
    const f = Math.min(1, BT.introT / 0.6);
    for (const u of [...B.heroes, ...B.foes]) { const l = look(u); if (l.ox > 0) l.ox = 70 * (1 - f); if (l.ox < 0) l.ox = -90 * (1 - f); l.pose = u.side === 'h' && f < 1 && u.hp > 0 ? 'walk' : l.pose === 'walk' ? 'idle' : l.pose; }
    if (f >= 1) { for (const u of [...B.heroes, ...B.foes]) { const l = look(u); l.ox = 0; if (l.pose === 'walk') l.pose = 'idle'; } BT.phase = 'idle'; if (BT.banner?.big) BT.banner.t = 0.6; nextTurn(); }
  } else if (BT.phase === 'anim') runSteps(dt);
  else if (BT.phase === 'wait') { BT.waitT -= dt * spd(); if (BT.waitT <= 0) { const u = BT.actor; const ev = CB.foeAct(B, u); playEvents(u, ev, afterAct); } }
  else if (BT.phase === 'over') { BT.overT += dt; if (BT.overT > 1.3 && !BT.result) finish(); }
  // skakning
  BT.shake = Math.max(0, BT.shake - dt);
  const sx = BT.shake ? (Math.random() - 0.5) * 4 * BT.shake / 0.3 : 0;
  c.save(); c.translate(sx, 0);
  battleBg(c, REGIONS[BT.region].bg, 0, F.y - 10, V.W, F.h + 14);
  if (B.foes.some((u) => u.charge)) { c.save(); c.globalAlpha = 0.25 + 0.1 * Math.sin(G.t * 6); rect(c, 0, F.y, V.W, F.h, '#2a1040'); c.restore(); }
  // figurerna, bakifrån och fram
  const all = [...B.foes, ...B.heroes].filter((u) => u.hp > 0 || look(u).pose === 'ko' || look(u).alpha > 0.02).sort((a, b) => look(a).hy - look(b).hy);
  const fr = Math.floor(G.t * 2.2) % 2;
  for (const u of all) {
    const l = look(u), [x, y] = pos(u);
    l.flash = Math.max(0, l.flash - dt); l.shake = Math.max(0, l.shake - dt);
    const jx = l.shake ? Math.sin(G.t * 60) * 2 : 0;
    const isActor = BT.actor === u && (BT.phase === 'menu');
    if (u.side === 'h') {
      const k = BS();
      shadow(c, x, y, 11 * k, 2.6 * k);
      if (isActor) { c.save(); c.globalAlpha = 0.35 + 0.2 * Math.sin(G.t * 6); c.fillStyle = '#fff2b0'; c.beginPath(); c.ellipse(x, y, 15 * k, 4 * k, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      const pose = u.hp <= 0 ? 'ko' : l.pose, f2 = pose === 'idle' || pose === 'ready' || pose === 'victory' || pose === 'walk' || pose === 'guard' ? (pose === 'walk' ? Math.floor(G.t * 6) % 2 : fr) : 0;
      drawHero(c, u.h, x + jx, y, pose, f2, { flash: l.flash > 0, scale: k });
      if (u.guard) { c.save(); c.globalAlpha = 0.35; c.strokeStyle = '#c8ecff'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x - 2 * k, y - 26 * k, 16 * k, 28 * k, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
      statusIcons(c, u, x - 10, y - 62 * k);
      hit(x - 16 * k, y - 54 * k, 32 * k, 56 * k, () => tapUnit(u), { quiet: true });
      G.rects['hero' + B.heroes.indexOf(u)] = { x: x - 16 * k, y: y - 54 * k, w: 32 * k, h: 56 * k };
    } else {
      const k = BS(), sp = monsterSprite(u.art, u.pal, 0), w = sp.w * 0.7 * k, h = (sp.h - 4) * k;
      shadow(c, x, y, Math.min(30 * k, w * 0.45), 3 * k);
      drawMonster(c, u, x + jx, y, u.boss ? fr : Math.floor(G.t * 2 + x) % 2, { flash: l.flash > 0, alpha: l.alpha < 1 ? l.alpha : undefined, scale: k });
      if (u.hp > 0) {
        statusIcons(c, u, x - 10, y - h - 10);
        const bw = Math.min(40, Math.max(24, w * 0.6));
        meter(c, x - bw / 2, y + 4, bw, 3.4, u.hp / u.mhp, u.hp / u.mhp > 0.5 ? 'gras' : u.hp / u.mhp > 0.25 ? 'gul' : 'rod');
        hit(x - w / 2, y - h, w, h + 8, () => tapUnit(u), { quiet: true });
        G.rects['foe' + B.foes.indexOf(u)] = { x: x - w / 2, y: y - h, w, h: h + 8 };
      }
    }
  }
  // mål-pilar
  if (BT.menu === 'target' && BT.phase === 'menu') {
    const list = BT.pend.tk === 'enemy' ? CB.alive(B.foes) : BT.pend.tk === 'deadally' ? B.heroes.filter((h) => h.hp <= 0) : CB.alive(B.heroes);
    for (const u of list) { const [x, y] = center(u), top = u.side === 'h' ? y - 36 * BS() : y - (monsterSprite(u.art, u.pal, 0).h - 4) * 0.5 * BS() - 10, b = Math.sin(G.t * 8) * 2; shape(c, poly([[x - 5, top - 9 + b], [x + 5, top - 9 + b], [x, top - 2 + b]], true), ['#fff6b0', '#f8d25a', '#c88a20'], { line: 0.9 }); }
  }
  drawFx(c, dt);
  drawFloats(c, dt);
  c.restore();
  // fönster för förmågans namn
  if (BT.banner) {
    const bn = BT.banner; bn.t += dt;
    const life = bn.long ? 3 : bn.big ? 1.6 : 1.4;
    if (bn.t > life) BT.banner = null;
    else {
      const sc = bn.big ? 1.5 : 1.05, w = Math.min(V.cw - 16, textW(bn.text, sc, true) + 26), lines = wrap(bn.text, V.cw - 40, sc, true), h = lines.length * 11 * sc + 8, x = V.W / 2 - w / 2, y = F.y + 6;
      c.save(); c.globalAlpha = Math.min(1, (life - bn.t) * 4, bn.t * 8);
      panel(c, x, y, w, h, bn.foe ? 'dark' : 'night', 4);
      lines.forEach((ln, i) => text(c, ln, V.W / 2, y + 4 + i * 11 * sc, { align: 'c', color: bn.foe ? PAL.ros0 : PAL.gul0, scale: sc, bold: true, title: bn.big }));
      c.restore();
    }
  }
  if (BT.cut) drawCut(c);
  drawTimeline(c);
  drawPanel(c);
  if (BT.phase === 'over') { c.save(); c.globalAlpha = Math.min(0.5, BT.overT); rect(c, 0, F.y, V.W, F.h, B.over === 'win' ? 'rgba(255,240,200,0.4)' : 'rgba(30,10,40,0.6)'); c.restore(); const t = B.over === 'win' ? L(['Victory!', 'Seger!']) : L(['Defeated…', 'Besegrade …']); text(c, t, V.W / 2, F.y + F.h * 0.34, { align: 'c', scale: 2.6 * Math.min(1, BT.overT * 3), color: B.over === 'win' ? PAL.gul0 : PAL.ros1, outline: PAL.kontur, title: true }); }
}
function statusIcons(c, u, x, y) {
  const list = Object.keys(u.st).filter((k) => k !== 'regen').slice(0, 3);
  const IC = { poison: 'skull', stun: 'star', barrier: 'shield', ward: 'dark', might: 'up', haste: 'fast', taunt: 'flag' };
  list.forEach((k, i) => icon(c, IC[k] || 'star', x + i * 9, y, { size: 9 }));
  if (u.charge) icon(c, 'dark', x + 20, y - 4, { size: 14 });
}
function tapUnit(u) {
  if (BT.phase !== 'menu' || BT.menu !== 'target') return;
  const tk = BT.pend.tk;
  if (tk === 'enemy' && u.side === 'm' && u.hp > 0) { G.onTarget?.(); act({ ...BT.pend, tgt: u }); }
  else if (tk === 'ally' && u.side === 'h' && u.hp > 0) act({ ...BT.pend, tgt: u });
  else if (tk === 'deadally' && u.side === 'h' && u.hp <= 0) act({ ...BT.pend, tgt: u });
}
// Dawnburst: helskärm med hjälten och namnet
function drawCut(c) {
  const k = BT.cut, u = k.u, f = k.t, F = field();
  c.save(); c.globalAlpha = Math.min(0.78, f * 4, (1 - f) * 4);
  rect(c, 0, 0, V.W, V.H, '#140c28');
  c.restore();
  const a = Math.min(1, f * 5, (1 - f) * 5);
  c.save(); c.globalAlpha = a;
  c.fillStyle = vgrad(c, F.y + 40, F.y + 150, ['rgba(255,200,140,0)', 'rgba(255,190,140,0.55)', 'rgba(255,200,140,0)']); c.fillRect(0, F.y + 40, V.W, 110);
  for (let i = 0; i < 12; i++) { const y = F.y + 46 + i * 9, x = ((i * 53 + f * 900) % (V.W + 80)) - 40; line(c, [[x, y], [x + 30, y]], '#fff2d0', 0.8); }
  const x = V.W * 0.62 + (1 - Math.min(1, f * 4)) * 60;
  drawHero(c, u.h, x, F.y + 150, 'victory', 0, { scale: 2.1 });
  text(c, L(BURSTS[u.cls].n), V.W * 0.08, F.y + 70, { color: PAL.gul0, outline: PAL.kontur, scale: 2, title: true });
  text(c, 'DAWNBURST', V.W * 0.08, F.y + 96, { color: PAL.ros1, outline: PAL.kontur, scale: 1.1, bold: true });
  c.restore();
}
function drawTimeline(c) {
  const B = BT.B, y = V.top, h = TOPB;
  rect(c, 0, 0, V.W, y + h, PAL.natt3);
  c.fillStyle = vgrad(c, y, y + h, [PAL.natt2, PAL.natt3]); c.fillRect(0, y, V.W, h); rect(c, 0, y + h - 1.2, V.W, 1.2, PAL.gul2);
  const first = BT.phase === 'menu' || BT.phase === 'wait' ? BT.actor : null;
  const list = CB.preview(B, 7, first && first.hp > 0 ? first : null);
  let x = V.cx + 4;
  const nx = L(['Next:', 'Nästa:']);
  text(c, nx, x, y + 10, { color: PAL.gul1, scale: 0.85, bold: true }); x += textW(nx, 0.85, true) + 4;
  const lim = V.cx + V.cw - 3 - (canAuto() ? 72 : 26);
  list.forEach((u, i) => {
    const s = i === 0 ? 23 : 15, yy = y + (i === 0 ? 3 : 7);
    if (x + s + (i === 1 ? 5 : 0) > lim) return;
    if (i === 1) { text(c, '›', x - 1, y + 9, { color: PAL.gul1, bold: true }); x += 5; }
    c.beginPath(); c.arc(x + s / 2, yy + s / 2 - 1, s / 2, 0, Math.PI * 2); c.fillStyle = u.side === 'h' ? PAL.natt1 : PAL.rod3; c.fill(); c.strokeStyle = i === 0 ? PAL.gul0 : PAL.kontur; c.lineWidth = i === 0 ? 1.4 : 0.8; c.stroke();
    if (u.side === 'h') heroPortrait(c, u.h, x + 1, yy, s - 2);
    else { const sp = monsterSprite(u.art, u.pal, 0); c.save(); c.beginPath(); c.arc(x + s / 2, yy + s / 2 - 1, s / 2 - 1, 0, Math.PI * 2); c.clip(); const k = (s * 1.3) / Math.max(sp.w, sp.h - 4); c.drawImage(sp.cv, x + s / 2 - sp.w * k / 2, yy + s - (sp.h) * k + 2, sp.w * k, sp.h * k); c.restore(); }
    x += s + 3;
  });
  // paus, auto och dubbel fart (auto och fart när uppdraget är klarat en gång)
  const right = V.cx + V.cw - 3;
  iconButton(c, right - 21, y + 4, 'gear', () => G.show('pause'), { size: 21 });
  if (canAuto()) { iconButton(c, right - 45, y + 4, 'auto', () => setAuto(!BT.auto), { size: 21, on: BT.auto }); iconButton(c, right - 69, y + 4, 'fast', () => setFast(!BT.fast), { size: 21, on: BT.fast }); }
  // våg och turer, uppe till höger i fältet
  const F = field(), parOk = B.turns <= B.q.par;
  text(c, L(['Wave {0}/{1}', 'Våg {0}/{1}'], B.wave + 1, B.waves.length), V.cx + V.cw - 5, F.y + 3, { align: 'r', color: PAL.vit, scale: 0.8, bold: true, outline: PAL.kontur });
  text(c, L(['Turns {0}/{1}', 'Turer {0}/{1}'], B.turns, B.q.par), V.cx + V.cw - 5, F.y + 13, { align: 'r', color: parOk ? PAL.gul1 : PAL.sten1, scale: 0.72, bold: true, outline: PAL.kontur });
}

// ---------------------------------------------------------------- nederst: hälsa och kommandon
function drawPanel(c) {
  const B = BT.B, y0 = V.H - V.bot - PANEL_H, x0 = V.cx, w = V.cw;
  rect(c, 0, y0, V.W, PANEL_H + V.bot, PAL.natt4);
  c.fillStyle = vgrad(c, y0, y0 + PANEL_H, [PAL.natt3, PAL.natt4]); c.fillRect(0, y0, V.W, PANEL_H + V.bot);
  rect(c, 0, y0, V.W, 1.4, PAL.gul2);
  const u = BT.actor, inMenu = BT.phase === 'menu' && u && u.side === 'h';
  // förmågorna tar hela panelen (magikern har upp till sju), annars hjältarnas rader överst och kommandona under
  if (inMenu && BT.menu === 'skills') { drawSkills(c, u, y0, x0, w); return; }
  // hjältarnas rader, 24 enheter höga: går att trycka på när en läkning väljer mål
  B.heroes.forEach((h, i) => {
    const y = y0 + 4 + i * ROW, on = BT.actor === h && BT.phase === 'menu', dead = h.hp <= 0;
    fillRR(c, x0 + 2, y, w - 4, ROW - 2, 5, on ? 'rgba(255,214,120,0.24)' : 'rgba(255,255,255,0.05)');
    if (on) { rr(c, x0 + 2, y, w - 4, ROW - 2, 5); c.strokeStyle = PAL.gul1; c.lineWidth = 1; c.stroke(); }
    heroPortrait(c, h.h, x0 + 5, y + 2, 18);
    text(c, fitT(h.name, 46, 0.95, true), x0 + 27, y + 6, { color: dead ? PAL.sten2 : on ? PAL.gul0 : PAL.vit, scale: 0.95, bold: true });
    const bx = x0 + 76, bw = w - 76 - 48;
    meter(c, bx, y + 5, bw * 0.6, 6, h.hp / h.mhp, h.hp / h.mhp > 0.5 ? 'gras' : h.hp / h.mhp > 0.25 ? 'gul' : 'rod');
    text(c, `${h.hp}`, bx + bw * 0.6 - 1, y + 12, { align: 'r', color: PAL.vit, scale: 0.72, bold: true, outline: PAL.kontur });
    meter(c, bx + bw * 0.6 + 3, y + 5, bw * 0.4 - 3, 6, h.mmp ? h.mp / h.mmp : 0, 'bla');
    text(c, `${h.mp}`, bx + bw - 1, y + 12, { align: 'r', color: PAL.bla0, scale: 0.72, bold: true, outline: PAL.kontur });
    // Dawnburst-mätaren
    const full = h.burst >= CB.BURST_MAX;
    meter(c, x0 + w - 45, y + 7, 40, 5, h.burst / CB.BURST_MAX, full ? 'glod' : 'ros');
    if (full) { c.save(); c.globalAlpha = 0.5 + 0.5 * Math.sin(G.t * 8); text(c, 'DAWN', x0 + w - 25, y + 13, { align: 'c', color: PAL.gul0, scale: 0.66, bold: true, outline: PAL.kontur }); c.restore(); }
    hit(x0, y, w, ROW, () => tapUnit(h), { quiet: true });
    G.rects['row' + i] = { x: x0, y, w, h: ROW };
  });
  // kommandon
  const cy = y0 + 4 + 3 * ROW + 4, ch = PANEL_H - (cy - y0) - 4;
  if (!inMenu) {
    const msg = BT.auto ? L(['Auto battle', 'Automatisk strid']) : BT.phase === 'over' ? '' : u && u.side === 'm' ? L(['{0} acts…', '{0} agerar …'], L(u.name)) : '';
    if (msg) text(c, msg, V.W / 2, cy + 8, { align: 'c', color: PAL.natt0, bold: true });
    if (BT.auto && BT.phase !== 'over') button(c, V.W / 2 - 60, cy + ch - ROW - 2, 120, ROW, L(['Stop auto', 'Stoppa auto']), () => { BT.auto = false; }, { kind: 'night' });
    return;
  }
  if (BT.menu === 'main') {
    const full = u.burst >= CB.BURST_MAX;
    const gw = (w - 12) / 2, gh = full ? ROW : 30;
    let yy = full ? cy : cy + Math.max(0, (ch - 2 * gh - 4) / 2);
    if (full) { button(c, x0 + 4, yy, w - 8, 21, `${L(['DAWNBURST', 'DAWNBURST'])}: ${L(BURSTS[u.cls].n)}`, () => choose({ kind: 'burst' }), { kind: 'go', icon: 'sun', small: true }); G.rects.cmd_burst = { x: x0 + 4, y: yy, w: w - 8, h: 21 }; yy += 24; }
    const cmds = [
      ['cmd_attack', L(['Attack', 'Anfall']), 'sword', () => choose({ kind: 'skill', id: 'attack' }), 'rose'],
      ['cmd_skills', L(['Skills', 'Förmågor']), 'wand', () => { BT.menu = 'skills'; G.onSkillsOpen?.(); }, 'lila'],
      ['cmd_guard', L(['Guard', 'Försvar']), 'shield', () => act({ kind: 'guard' }), 'night'],
      ['cmd_item', L(['Items', 'Föremål']), 'potion', () => { BT.menu = 'items'; }, 'night'],
    ];
    cmds.forEach(([id, lab, ic, fn, kind], i) => { const bx = x0 + 4 + (i % 2) * (gw + 4), by = yy + Math.floor(i / 2) * (gh + 4); button(c, bx, by, gw, gh, lab, fn, { kind, icon: ic }); G.rects[id] = { x: bx, y: by, w: gw, h: gh }; });
    return;
  }
  const back = (to, bx, by, bw) => { button(c, bx, by, bw, ROW, L(['Back', 'Tillbaka']), () => { BT.menu = to; BT.pend = null; }, { kind: 'night', icon: 'back' }); G.rects.cmd_back = { x: bx, y: by, w: bw, h: ROW }; };
  if (BT.menu === 'items') {
    const its = [['pot', 'potion', L(['Potion', 'Dryck']), L(['Heals 45%', 'Läker 45 %'])], ['eth', 'ether', L(['Ether', 'Eter']), L(['Restores MP', 'Ger MP'])], ['fea', 'feather', L(['Dawn Feather', 'Gryningsfjäder']), L(['Revives a hero', 'Väcker en hjälte'])]];
    const bw = (w - 16) / 3;
    its.forEach(([id, ic, name, d], i) => {
      const n = B.items[id], bx = x0 + 4 + i * (bw + 4);
      button(c, bx, cy, bw, 34, '', () => choose({ kind: 'item', id }), { kind: 'night', disabled: n <= 0, onDisabled: id === 'fea' ? () => G.show('feathers') : () => say1(L(['None left. The Chapel gives more for every quest.', 'Slut. Kapellet ger fler till varje uppdrag.'])) });
      icon(c, ic, bx + 4, cy + 8, { size: 16 });
      text(c, `×${n}`, bx + 23, cy + 6, { color: PAL.gul0, bold: true, scale: 0.95 });
      text(c, fitT(name, bw - 25, 0.7), bx + 23, cy + 18, { color: PAL.vit, scale: 0.7 });
      text(c, fitT(d, bw, 0.68), bx + bw / 2, cy + 37, { align: 'c', color: PAL.natt0, scale: 0.68 });
      G.rects['item_' + id] = { x: bx, y: cy, w: bw, h: 34 };
    });
    back('main', x0 + w - 94, cy + ch - ROW, 90);
    return;
  }
  if (BT.menu === 'target') {
    const tk = BT.pend.tk;
    text(c, tk === 'enemy' ? L(['Tap a monster', 'Tryck på ett monster']) : tk === 'deadally' ? L(['Tap a fallen hero', 'Tryck på en fallen hjälte']) : L(['Tap a hero', 'Tryck på en hjälte']), V.W / 2, cy + 8, { align: 'c', color: PAL.gul0, bold: true, scale: 1.1 });
    back(BT.pend.kind === 'item' ? 'items' : BT.pend.id === 'attack' ? 'main' : BT.pend.kind === 'burst' ? 'main' : 'skills', V.W / 2 - 50, cy + ch - ROW, 100);
  }
}
// förmågorna: hela panelen, 24 enheter höga knappar med «Eld · 5 MP» och märket SVAG när förmågan träffar en svag punkt
function drawSkills(c, u, y0, x0, w) {
  const B = BT.B, list = skillsOf(u.h), cols = 2, bw = (w - 12) / 2, bh = ROW, gap = 3;
  heroPortrait(c, u.h, x0 + 5, y0 + 4, 14);
  text(c, u.name, x0 + 22, y0 + 6, { color: PAL.gul0, scale: 0.9, bold: true });
  text(c, `${u.mp} MP`, x0 + w - 6, y0 + 6, { align: 'r', color: PAL.bla0, scale: 0.85, bold: true });
  const top = y0 + 21, rows = Math.floor((PANEL_H - 21 - ROW - 8) / (bh + gap));
  let anyWeak = false;
  list.slice(0, rows * cols).forEach((id, i) => {
    const s = SKILLS[id], bx = x0 + 4 + (i % cols) * (bw + 4), by = top + Math.floor(i / cols) * (bh + gap), ok = (s.mp || 0) <= u.mp;
    const weak = !!s.el && CB.alive(B.foes).some((f) => f.weak.includes(s.el)); anyWeak ||= weak;
    button(c, bx, by, bw, bh, '', () => choose({ kind: 'skill', id }), { kind: weak ? 'gold' : 'lila', disabled: !ok, onDisabled: () => say1(L(['Not enough MP. Guard to get some back, or use an Ether.', 'För lite MP. Försvara dig för att få tillbaka lite, eller ta en eter.'])) });
    const mp = `${s.mp || 0} MP`, mw = textW(mp, 0.72, true);
    const ink = !ok ? PAL.sten1 : weak ? PAL.ink : PAL.vit;
    text(c, fitT(skName(s), bw - mw - 16, 0.95, true), bx + 6, by + 6.5, { color: ink, scale: 0.95, bold: true });
    text(c, mp, bx + bw - 5, by + 8, { align: 'r', color: !ok ? PAL.sten1 : weak ? PAL.bla3 : PAL.bla0, scale: 0.72, bold: true });
    if (weak) { const t = L(['WEAK', 'SVAG']), tw = textW(t, 0.55, true) + 6; fillRR(c, bx + bw - tw - 2, by - 4, tw, 8, 3, PAL.rod2); text(c, t, bx + bw - tw / 2 - 2, by - 3.2, { align: 'c', color: PAL.vit, scale: 0.55, bold: true }); }
    G.rects['skill_' + id] = { x: bx, y: by, w: bw, h: bh };
  });
  const by = y0 + PANEL_H - ROW - 4;
  if (anyWeak) para(c, L(['WEAK = double damage against this monster', 'SVAG = dubbel skada mot det här monstret']), x0 + 6, by + 2, w - 104, { color: PAL.gul1, scale: 0.82, bold: true });
  button(c, x0 + w - 94, by, 90, ROW, L(['Back', 'Tillbaka']), () => { BT.menu = 'main'; }, { kind: 'night', icon: 'back' });
  G.rects.cmd_back = { x: x0 + w - 94, y: by, w: 90, h: ROW };
}

// ---------------------------------------------------------------- slutet
function finish() {
  const B = BT.B, party = B.heroes.map((u) => u.id);
  // dagens uppgifter
  if (B.skillsUsed) bumpDaily('spell5', B.skillsUsed);
  if (B.bursts) { bumpDaily('burst2', B.bursts); S.stats.bursts = (S.stats.bursts | 0) + B.bursts; }
  if (B.weakHits) bumpDaily('weak4', B.weakHits);
  S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; B.items.fea = S.feathers;
  persist();
  if (B.over === 'win') {
    const stars = CB.starsFor(B);
    const r = winRewards({ q: BT.q, kills: B.kills, stars, turns: B.turns, stolen: B.stolen, party });
    BT.result = { win: true, stars, r, q: BT.q, anyKO: B.anyKO, turns: B.turns, par: B.q.par };
    G.onWin?.(BT.result);
  } else {
    BT.result = { win: false };
    G.show('defeat');
  }
}
// nederlag: Gryningsfjädern väcker alla och striden fortsätter
export function continueWithFeather() {
  const B = BT.B;
  if ((S.feathers | 0) <= 0) return false;
  S.feathers--; B.items.fea = S.feathers; persist();
  for (const u of B.heroes) { u.hp = u.mhp; u.mp = Math.max(u.mp, Math.round(u.mmp * 0.5)); u.st = {}; look(u).pose = 'idle'; }
  B.over = null; BT.result = null; BT.phase = 'idle';
  G.st8('fjader_anvand');
  playEvents(null, B.heroes.map((u) => ({ t: 'revive', tgt: u })), () => nextTurn());
  return true;
}
export function retreat() {
  const B = BT.B;
  S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; persist();
  const r = loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id), q: B.q });
  BT.on = false;
  G.st8('reträtt');
  return r;
}
export function endBattle() { BT.on = false; BT.B = null; }
export const battleUnits = () => BT.B;
export function setAuto(on) { BT.auto = !!on; if (on && BT.phase === 'menu') act(CB.autoChoice(BT.B, BT.actor, skillsOf(BT.actor.h))); }
export function setFast(on) { BT.fast = !!on; S.fast = BT.fast; persist(); }
void [para, LINE, glint, stick, ELEM, MSKILLS, clsName];
