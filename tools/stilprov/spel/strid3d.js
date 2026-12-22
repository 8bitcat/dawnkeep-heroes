// Striden i 3D: tre hjältar mot vågor av monster på ängen. Stridsmotorn (js/combat.js) räknar ut allt först, och här
// spelas händelserna upp med arenans drag (drag.js): varje c.traff(...) i ett drag blir en takt där spelets riktiga
// skada visas, så att siffrorna alltid är spelets egna. Text i dragen (t.ex. «STYRKA +30%») visas inte; i stället
// visas den status spelet verkligen lade på.
import { THREE, V, Figur, Kamera, nyVarld, slappVarld, laddaModell, finnsModell, skarm, vinkel, cam, ren, skelClone } from './motor.js';
import { byggSlagfalt } from './natur.js';
import { FX, ease, rnd } from '../arena/fx.js';
import { HJALTAR, MONSTER } from '../arena/drag.js';
import { SKILLS, BURSTS, MSKILLS } from '../../../js/data.js';
import { L as Lt, T } from './text.js';
import { play } from '../../../js/sound.js';
// ljuden som i 1.0 (rapporten 2s1): träffens ljud efter förmågans element och effekt
const fxLjud = (fx, el) => (el === 'fire' || fx === 'fire' ? 'fire' : el === 'frost' || fx === 'frost' ? 'frost' : el === 'spark' || fx === 'spark' ? 'spark' : el === 'light' || fx === 'holy' ? 'holy' : el === 'dark' || fx === 'dark' || fx === 'eclipse' ? 'dark' : fx === 'arrow' || fx === 'arrows' ? 'arrow' : fx === 'punch' || fx === 'quake' || fx === 'charge' ? 'punch' : fx === 'bite' || fx === 'claw' ? 'claw' : 'slash');
let traffLjud = 'slash';

// slagnamnen i arena/drag.js är svenska; här är de engelska nycklarna så att de översätts som allt annat (rapporten 4a1)
const SLAG_EN = { Snabbhugg: 'Quick Cut', 'Bakåthugg': 'Backhand Cut', Klubbslag: 'Mace Strike', Svepslag: 'Sweeping Blow', 'Arkan stöt': 'Arcane Jab',
  Stavslag: 'Staff Strike', Korshugg: 'Cross Cut', Snurrhugg: 'Spin Cut', 'Bågslag': 'Bow Strike', Dubbelskott: 'Double Shot', 'Snabba nävar': 'Quick Fists',
  Rundspark: 'Roundhouse Kick', 'Lansstöt': 'Lance Thrust', 'Uppåtsvep': 'Rising Sweep', Hammarslag: 'Hammer Blow', 'Sköldstöt': 'Shield Bash' };
export const HJ = { knight: 'rowan', cleric: 'mira', mage: 'pell', rogue: 'kit', ranger: 'fenna', monk: 'bodo', sunlancer: 'aurelia', bastion: 'brann' };
// monstrens modeller; saknas en modell används törnlingen i annan färg och storlek
export const MON = {
  glob: { fil: 'h_glob', ans: 'glob', ers: { ton: '#8ad0ff', skala: 0.72 } },
  goblin: { fil: 'h_tornling', ans: 'tornling' },
  halmdocka: { fil: 'h_tornling', ans: 'tornling' },   // träningsarenans övningstörnling (4a12)
  wolf: { fil: 'h_wolf', ans: 'wolf', ers: { ton: '#b4b0c8', skala: 1.0 } },
  boar: { fil: 'h_boar', ans: 'boar', ers: { ton: '#d09070', skala: 1.75 } },
  frostwolf: { fil: 'h_wolf', ans: 'wolf', ton: '#9ccaff', ers: { ton: '#9ccaff', skala: 1.1 } },
};
export const monInfo = (mid) => MON[mid] || (finnsModell('h_' + mid) ? { fil: 'h_' + mid, ans: mid } : { fil: 'h_tornling', ans: 'tornling', ers: { ton: '#c0a0ff', skala: 1 } });
// vilket drag i arenan som visar en förmåga
const DRAG = {
  knight: { provoke: 'trollB', powerslash: 'trollA', shieldwall: 'trollB', cleave: 'slag2' },
  cleric: { heal: 'trollA', barrier: 'trollB', ward: 'trollB', healall: 'trollA', revive: 'trollA', holy: 'super' },
  mage: { fire: 'trollA', frost: 'trollB', spark: 'trollB', haste: 'seger', firestorm: 'super', blizzard: 'super', thunder: 'super' },
  rogue: { quickstab: 'slag2', steal: 'trollA', poisonblade: 'slag1', assassinate: 'super' },
  ranger: { aimedshot: 'slag2', arrowrain: 'trollB', might: 'seger', frostarrow: 'slag2' },
  monk: { flurry: 'slag1', chiheal: 'trollB', focus: 'trollB', quake: 'super' },
  sunlancer: { leap: 'super', sunspear: 'trollA', rally: 'trollB', skyfall: 'super' },
  bastion: { provoke: 'trollB', thunderhammer: 'slag1', shieldwall: 'trollB', stormquake: 'trollA' },
};
const ST_NAMN = { poison: ['Poison', 'GIFT'], barrier: ['Barrier', 'BARRIÄR'], ward: ['Ward', 'SKYDD'], might: ['Might', 'STYRKA'], haste: ['Haste', 'SNABBHET'], taunt: ['Provoke', 'HÅNAR'], regen: ['Regen', 'LÄKER'], stun: ['Stunned', 'BEDÖVAD'] };
const stNamn = (s) => (ST_NAMN[s] ? Lt(ST_NAMN[s]).toUpperCase() : s);
const EL_F = { fire: '#ff8a30', frost: '#9ae0ff', spark: '#c8b8ff', light: '#ffe070', dark: '#a070ff', phys: '#ffffff' };
const FPS = 30;

let W, F, kam, el = {}, tid = 0, fart = 1, later = [], handlingar = [], siffror = [], figs = new Map(), markor, laddning = null, sagLage = 'oversikt';
export const valdFig = (u) => figs.get(u);

// ---------- start
export function init(element) {
  el = element; kam = new Kamera();
  markor = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 40), new THREE.MeshBasicMaterial({ color: '#ffd870', transparent: true, opacity: 0.9, depthWrite: false }));
  markor.rotation.x = -Math.PI / 2; markor.userData.ingenStil = true; markor.userData.delad = true; markor.visible = false;
  omrade('ang');
  oversikt(true);
  return W;
}
export const varld = () => W;
// slagfältet byggs om när striden sker i ett annat område (ang, skog, krypta, glod, skymning)
let omrNu = null;
export function omrade(omr) { if (omr === omrNu) return; omrNu = omr;
  for (const [, f] of figs) f.ta_bort(); figs.clear(); slappVarld(W);
  W = nyVarld({ skugga: 9 }); byggSlagfalt(W, omr); F = new FX(W.scene, cam, ren); W.scene.add(markor); }
export const satFart = (f) => { fart = f; };

// laddar modellerna en strid behöver. pa(andel)
export async function laddaFor(B, pa) {
  const filer = new Set();
  for (const u of B.heroes) filer.add('h_' + HJ[u.cls]);
  for (const wv of B.waves) for (const mid of wv) { const m = monInfo(mid); filer.add(finnsModell(m.fil) ? m.fil : 'h_tornling'); }
  filer.add('h_tornling');
  const lista = [...filer], prog = {};
  await Promise.all(lista.map((f) => laddaModell(f, (n, t) => { prog[f] = t ? n / t : 0.5; pa?.(Object.values(prog).reduce((a, b) => a + b, 0) / lista.length); })
    .catch(() => { prog[f] = 1; return null; })));
}
async function monsterGltf(mid) { const m = monInfo(mid);
  if (finnsModell(m.fil)) { try { return { g: await laddaModell(m.fil), ans: m.ans, ton: m.ton || null, skala: mid === 'boar' ? 1.35 : 1.15 }; } catch { /* reserv */ } }
  return { g: await laddaModell('h_tornling'), ans: 'tornling', ton: m.ers?.ton || null, skala: 1.15 * (m.ers?.skala || 1) }; }

// ---------- platser
const HPLATS = [[1.15, 1.25], [2.2, -0.1], [2.75, 2.2]];
function fplatser(foes) { const n = foes.length, boss = foes.some((u) => u.boss);
  if (boss) return n === 1 ? [[-2.0, 1.0]] : [[-2.1, 1.0], [-1.0, -0.4], [-1.1, 2.5]];
  return [[[-1.45, 1.05]], [[-1.2, 0.35], [-1.95, 2.0]], [[-1.15, -0.1], [-2.1, 1.2], [-1.3, 2.55]], [[-1.05, -0.3], [-2.15, 0.55], [-1.2, 1.75], [-2.25, 2.8]]][Math.min(n, 4) - 1]; }
const mitten = () => { const f = [...figs.values()].filter((x) => x.u.side === 'm' && !x.borta); if (!f.length) return V(-1.5, 0, 1); return f.reduce((a, x) => a.add(x.pos), V()).multiplyScalar(1 / f.length); };
const hmitten = () => V(1.9, 0, 1.05);

// skapar figurerna för en strid (hjältarna) och första vågen. Hjältarna går in från höger, monstren från vänster.
export async function forbered(B, omr = 'ang') {
  omrade(omr);
  for (const [, f] of figs) { f.mardAura?.stopp(); f.ta_bort(); } figs.clear(); handlingar = []; later = []; for (const s of siffror) s.el.remove(); siffror = [];
  for (let i = 0; i < B.heroes.length; i++) { const u = B.heroes[i], namn = HJ[u.cls], g = await laddaModell('h_' + namn);
    const f = new Figur(W, g, namn, HJALTAR[namn]); if (u.farg) f.farga(u.farg); f.u = u; f.vis = u.hp; const [x, z] = HPLATS[i]; f.hem.set(x, 0, z); f.pos.set(x + 5, 0, z); f.ga = { fran: f.pos.clone(), till: f.hem.clone(), t: 0, d: 0.9 + i * 0.12 }; figs.set(u, f); }
  await nyaMonster(B, true);
  oversikt(true);
}
async function nyaMonster(B, intro) {
  const pl = fplatser(B.foes), ord = [...B.foes].sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0));
  for (let i = 0; i < ord.length; i++) { const u = ord[i], m = await monsterGltf(u.mid);
    const def = m.ans === 'tornling' ? MONSTER.h_tornling : { vapen: [], glod: '#ff8a5a', hp: 1 };
    // mardröm: monstren rödtonade med röd glöd (4a9)
    const f = new Figur(W, m.g, m.ans, def, { skala: m.skala, ton: B.mard ? '#ff9a9a' : m.ton, monster: true }); f.u = u; if (B.mard) f.mardAura = F.aura(() => f.pos, { farg: '#ff2a3a', farg2: '#ff6a5a', niva: () => 0.2, liv: 600 }); f.vis = u.hp; const [x, z] = pl[i] || pl[pl.length - 1];
    f.hem.set(x, 0, z); f.pos.set(x - 5.5, 0, z); f.ga = { fran: f.pos.clone(), till: f.hem.clone(), t: 0, d: 0.8 + i * 0.15 }; figs.set(u, f);
    if (!intro) F.burst(f.hem.clone().setY(0.4), 16, { typ: 'rok', farg: '#c8b890', farg2: '#6a5a40', s: [0.4, 1.0], fart: 1.2, livP: 0.8, a: 0.6 }); }
}
export async function nyVag(B) { play('wave'); if (!harBoss(B)) banner(T('Wave {0}', 'Våg {0}', B.wave + 1), T('of {0}', 'av {0}', B.waves.length), '#ffd060'); await nyaMonster(B, false); oversikt(); if (harBoss(B)) await bossEntre(B); await vanta(1.3); }

// ---------- kameran
function oversikt(direkt = false) { sagLage = 'oversikt'; const st = cam.aspect < 0.9;
  if (st) kam.satt(V(0.8, 6.4, 16.8), V(0.3, 1.5, 1.1), 55, 2.5, direkt); else kam.satt(V(0.9, 3.2, 10.8), V(0.2, 1.0, 1.0), 40, 2.5, direkt); }
// närbilden tar med både den som gör något och målet (rapporten 2a4): avståndet räknas så att båda ryms i bildens bredd
// figurens storlek: 1 för en hjälte, större för stora bossar, så att kameran backar och hela figuren syns (rapporten 4a2)
const figHojd = (f) => { try { return Math.max(1, Math.min(3.2, f.hojd() / 2.1)); } catch { return 1; } };
function narbild(a, b, k = 3.5, extra = 0, hojd = 1) { sagLage = 'nar'; const st = cam.aspect < 0.9, m = a.clone().lerp(b, 0.5), d = a.distanceTo(b);
  const fov = (st ? 44 : 40) * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(fov / 2) * cam.aspect), behov = (d / 2 + 1.3) / Math.tan(hfov / 2);
  const z = Math.max(((st ? 8.4 : 5.0) + d * (st ? 0.9 : 0.55) - extra) * (0.35 + 0.65 * hojd), behov);
  const pos = m.clone().add(V(st ? 1.8 : 0.6, 1.8 * hojd + extra * 0.4 + Math.max(0, z - 9) * 0.12, z)); kam.satt(pos, m.clone().add(V(0, 0.95 * hojd, 0)), st ? 44 : 40, k); }
function egenbild(f, k = 3) { sagLage = 'nar'; const st = cam.aspect < 0.9, p = f.pos.clone(), dir = f.u.side === 'h' ? -1 : 1, h = figHojd(f);
  kam.satt(p.clone().add(V(dir * 2.2 * h, 1.4 * h, (st ? 5.4 : 3.4) * h)), p.clone().add(V(0, 1.0 * h, 0)), 40, k); }
export { bossEntre };
export function seVal(u) { const f = figs.get(u); if (!f) return; markera(u); oversikt(); }
export function markera(u) { const f = u && figs.get(u); markor.visible = !!f; if (f) { markor.userData.f = f; markor.material.color.set(f.def.glod || '#ffd870'); } }

// ---------- händelserna i en handling
// delar upp skadan på dragets takter: en «runda» = en träff per mål (svep) eller ett hugg (flera hugg på ett mål)
function fordela(traffar, N, random) {
  const ut = Array.from({ length: Math.max(N, 1) }, () => []); if (!traffar.length) return ut;
  let rundor = [];
  if (random) rundor = traffar.map((t) => [t]);
  else { const n = new Map(); for (const t of traffar) { const k = n.get(t.e.tgt) || 0; n.set(t.e.tgt, k + 1); (rundor[k] ||= []).push(t); } }
  const R = rundor.length, M = ut.length;
  if (R <= M) rundor.forEach((r, j) => ut[R === 1 ? M - 1 : Math.round(j * (M - 1) / (R - 1))].push(...r));
  else rundor.forEach((r, j) => ut[Math.min(M - 1, Math.floor(j * M / R))].push(...r));
  return ut;
}
function grupper(ev) { const traffar = [], ovriga = []; let sist = null;
  for (const e of ev) { if (e.t === 'hit') { sist = { e, extra: [] }; traffar.push(sist); }
    else if (e.t === 'use' || e.t === 'item') { /* visas som banderoll */ }
    else if (sist && (e.t === 'status' || e.t === 'steal' || e.t === 'ko') && e.tgt === sist.e.tgt) sist.extra.push(e);
    else ovriga.push(e); }
  return { traffar, ovriga }; }
// provkör ett drag utan grafik: hur många takter (c.traff) och läkningar (c.lak) det har
const planCache = new Map();
function plan(d) { if (planCache.has(d)) return planCache.get(d);
  let n = 0, lak = 0; const noll = () => ({ stopp() {} });
  const Fp = new Proxy({}, { get: (t, k) => (k === 'tex' ? () => new Proxy({}, { get: () => null }) : (...a) => { const o = a.find((x) => x && typeof x === 'object' && typeof x.vid === 'function'); if (o) o.vid(V()); return noll(); }) });
  const c = { F: Fp, k: 1, niva: 1, p: () => V(), traff: () => n++, skadaHjalte: () => n++, lak: () => lak++, text() {}, ekon() {}, dolj() {}, fram: () => V(1, 0, 0), later: (f, fn) => fn() };
  for (const k of Object.keys(d.fx || {}).map(Number).sort((a, b) => a - b)) { try { d.fx[k](c); } catch { /* bara räkning */ } }
  const p = { n, lak, forsta: Math.min(...Object.keys(d.fx || { 10: 0 }).map(Number).filter((k) => k >= 6).concat([12])) }; planCache.set(d, p); return p; }

// texter över samma figur läggs på olika höjd i stället för ovanpå varandra (rapporten 4a6, 4a3)
function siffra(text, typ, pos, farg) { const e = document.createElement('div'); e.className = 'tal ' + typ; e.textContent = text; if (farg) e.style.color = farg; el.tal.append(e);
  const p = pos.clone(), n = siffror.filter((s) => s.t < 0.7 && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 0.6).length; p.y += n * 0.42;
  siffror.push({ el: e, pos: p, t: 0, typ, w: 0 }); }
function text(f, t, farg) { siffra(t, 'text', f.punkt('huvud').add(V(0, 0.3 + rnd() * 0.1, 0)), farg); }
export function banner(t, sub, f) { const b = el.banner; b.querySelector('b').textContent = t; b.querySelector('small').textContent = sub || ''; b.style.setProperty('--f', f || '#ffd060'); b.classList.remove('syns'); void b.offsetWidth; b.classList.add('syns'); }

function visaTraff({ e, extra }, aktor) {
  const f = figs.get(e.tgt); if (!f) return;
  f.vis = Math.max(0, f.vis - e.dmg);
  siffra(String(e.dmg), e.crit || e.weak ? 'krit' : 'vanlig', f.punkt('huvud').add(V(rnd() * 0.5 - 0.25, 0, 0))); play(e.weak ? 'hit_weak' : e.crit ? 'hit_crit' : traffLjud);
  if (e.weak) text(f, T('WEAK!', 'SVAG!'), '#ffd040'); else if (e.res) text(f, T('RESISTS', 'MOTSTÅR'), '#c8c0d8');
  if (!f.handling) F.traff(f.punkt('brost'), { farg: '#fff0c0', farg2: aktor?.def?.glod || '#ff7a30', k: 0.6 });
  const ko = extra.some((x) => x.t === 'ko');
  for (const x of extra) { if (x.t === 'status') text(f, x.st.map(stNamn).join(' · '), '#c8a8ff'); if (x.t === 'steal') siffra(T('+{0} gold', '+{0} guld', x.gold), 'text', f.punkt('huvud').add(V(0, 0.45, 0)), '#ffd860'); }
  if (ko) fall(f); else if (!f.handling) { if (f.u.guard) { F.kupol(() => f.punkt('mark'), { farg: '#9ad8ff', r: 0.8, liv: 0.5 }); f.uttryck('ont', 0.4); } else f.spela('hit'); }
  el.hud?.();
}
function fall(f) { play(f.u.side === 'm' ? 'ko' : 'ko_hero'); if (f.u.side === 'm') { f.dod = true; f.mardAura?.stopp(); f.mardAura = null; f.spela(f.har('dod') ? 'dod' : 'hit'); f.dodT = 0; f.uttryck('dod', 99);
    // bossen faller i slowmotion med kameran på sig, en vit blixt och skakning (rapporten 4a4)
    if (f.u.boss) { F.slow(1.6, 0.28); F.blixt.farg = '#fff4d0'; F.blixt.a = 0.55; F.skaka(0.5); egenbild(f, 1.4); F.ring(f.punkt('mark'), { farg: '#ffd060', r1: 3.6, liv: 1.2 }); F.burst(f.punkt('brost'), 40, { typ: 'stjarna', farg: '#fff', farg2: '#ffb040', s: [0.16, 0.03], fart: 2.4, upp: 1.2, livP: 1.2 }); banner(T('Boss defeated!', 'Bossen besegrad!'), Lt(f.u.name), '#ffd060'); } }
  else { f.spela('hit'); f.fallMal = 1; f.uttryck('ont', 99); f.ko = true; text(f, T('DOWN', 'FÄLLD'), '#ff8a7a'); } }
function resa(f) { play('revive'); f.fallMal = 0; f.ko = false; f.tillf = null; f.idle(); F.pelare(f.punkt('mark'), { farg: '#ffe8a0', r: 0.5, h: 4, liv: 0.9 }); F.ring(f.punkt('mark'), { farg: '#ffe070', r1: 2, liv: 0.6 }); text(f, T('Revived!', 'UPPSTÅNDEN').toUpperCase(), '#ffe08a'); }
function visaOvrig(e) {
  const f = figs.get(e.tgt || e.src); if (!f) return;
  switch (e.t) {
    case 'heal': if (e.quiet && e.amt <= 0) break; if (!e.quiet) play('heal'); f.vis = Math.min(f.u.mhp, f.vis + e.amt); siffra(`+${e.amt}`, 'lak', f.punkt('huvud')); if (!e.quiet) { F.pelare(f.punkt('mark'), { farg: '#b8ffa0', r: 0.45, h: 3, liv: 0.8, inre: '#fffbe0' }); F.burst(f.punkt('brost'), 14, { typ: 'stjarna', farg: '#fff', farg2: '#9aff8a', s: [0.1, 0.02], fart: 1.2, upp: 1, livP: 0.8 }); } if (f.u.side === 'h') f.uttryck('glad', 1); break;
    case 'revive': f.vis = f.u.hp; resa(f); break;
    case 'mp': play('heal'); siffra(`+${e.amt} MP`, 'mp', f.punkt('huvud')); F.burst(f.punkt('brost'), 12, { typ: 'stjarna', farg: '#fff', farg2: '#6ab0ff', s: [0.1, 0.02], fart: 1.2, upp: 1, livP: 0.7 }); break;
    case 'status': play(e.st.includes('poison') ? 'poison' : e.tgt.side === 'h' ? 'buff' : 'debuff'); text(f, e.st.map(stNamn).join(' · '), e.tgt.side === 'h' ? '#9ae8ff' : '#c8a8ff'); F.ring(f.punkt('mark'), { farg: e.tgt.side === 'h' ? '#9ad8ff' : '#c8a8ff', r1: 1.4, liv: 0.5 }); break;
    case 'guard': play('guard'); F.kupol(() => f.punkt('mark'), { farg: '#9ad8ff', r: 0.9, liv: 1.1 }); text(f, T('Guard', 'FÖRSVAR').toUpperCase(), '#9ad8ff'); break;
    case 'charge': play('charge'); text(f, T('Gathers darkness…', 'SAMLAR KRAFT …').toUpperCase(), '#ff8a7a'); F.ring(f.punkt('mark'), { farg: '#ff5a4a', r1: 2.4, liv: 0.8 }); break;
    case 'dot': play('poison'); f.vis = Math.max(0, f.vis - e.dmg); siffra(String(e.dmg), 'gift', f.punkt('huvud')); F.burst(f.punkt('brost'), 14, { typ: 'rok', farg: '#a8ff60', farg2: '#3a6a1a', s: [0.2, 0.5], fart: 0.8, upp: 0.6, livP: 0.8, a: 0.6 }); if (!f.handling) f.spela('hit'); break;
    case 'ko': fall(f); break;
    case 'nomp': text(f, T('Not enough MP', 'INTE NOG MP').toUpperCase(), '#9ab8ff'); break;
    case 'noitem': text(f, T('EMPTY', 'SLUT'), '#c8c0d8'); break;
    case 'fizzle': text(f, T('Nothing happened', 'INGEN ATT VÄCKA').toUpperCase(), '#c8c0d8'); break;
    default: break;
  }
  el.hud?.();
}
// visar händelser utan handling (gift i början av turen, fjädern)
export async function visaHandelser(ev) { if (!ev.length) return; for (const e of ev) visaOvrig(e); await vanta(0.75); }

// ---------- en handling = ett drag som spelas av en figur
function ctx(fig, mal, hooks, k = 1, niva = 0) {
  return { F, k, niva,
    p: (n) => { if (n === 'mal') return mal.punkt('brost'); if (n === 'malmark') return mal.punkt('mark'); if (n === 'malhuvud') return mal.punkt('huvud');
      if (n === 'spets') return fig.punkt((fig.def.vapen || [])[0] || 'hand_r'); if (n === 'greppvapen') { const v = (fig.def.vapen || [])[0]; return v ? fig.punkt(v + '§grepp') : fig.punkt('hand_l'); }
      if (n === 'handmitt') return fig.punkt('hand_l').lerp(fig.punkt('hand_r'), 0.5).add(mal.pos.clone().sub(fig.pos).setY(0).normalize().multiplyScalar(0.1));
      if (n === 'hjaltebrost') return mal.punkt('brost'); if (n === 'hjaltemark') return mal.punkt('mark'); return fig.punkt(n); },
    traff: () => hooks.takt(), skadaHjalte: () => hooks.takt(), lak: () => hooks.lak(), text() {},
    ekon: () => eko(fig), dolj: (b) => fig.visa(!b), fram: () => mal.pos.clone().sub(fig.pos).setY(0).normalize(),
    later: (f, fn) => later.push({ t: tid + f / FPS, fn }) };
}
function eko(fig) { const k = skelClone(fig.root); k.traverse((o) => { o.layers.disable(1); if (o.userData.kontur) o.visible = false; }); k.position.copy(fig.root.position); k.quaternion.copy(fig.root.quaternion); k.scale.copy(fig.root.scale);
  const bn = {}; k.traverse((o) => { if (o.isBone) bn[o.name] = o; }); for (const n in fig.ben) if (bn[n]) { bn[n].position.copy(fig.ben[n].position); bn[n].quaternion.copy(fig.ben[n].quaternion); bn[n].scale.copy(fig.ben[n].scale); }
  F.eko(k, { farg: fig.def.glod || '#fff', liv: 0.35, a: 0.5 }); }
function kor(fig, mal, d, { k = 1, niva = 0, klipp, hooks }) {
  return new Promise((klar) => {
    const c = ctx(fig, mal, hooks, k, niva); fig.handling = true; fig.spela(klipp || 'idle'); const dur = fig.klipp.duration;
    const fran = fig.pos.clone(), dit = d.narstrid ? mal.pos.clone().add(fig.pos.clone().sub(mal.pos).setY(0).normalize().multiplyScalar((d.avst || 1.15) * (mal.u.boss ? 1.5 : 1))) : fig.pos.clone();
    for (const s of d.spar || []) later.push({ t: tid + s[0] / FPS, fn: () => F.spar(fig.sparPunkter(s[2]), { c0: s[3], c1: s[4], liv: (s[1] - s[0]) / FPS, bredd: s[5] || 1 }) });
    if (d.narstrid) F.burst(fig.punkt('mark').add(V(0, 0.15, 0)), 10, { typ: 'rok', farg: '#d8c8a0', farg2: '#8a7a5a', s: [0.25, 0.6], fart: 0.8, livP: 0.6, a: 0.5 });
    handlingar.push({ fig, mal, d, c, t: 0, f: -1, dur, fran, dit, klar, hooks });
  });
}
function stegHandling(h, dt) {
  h.t += dt; const fr = Math.floor(h.t * FPS + 1e-6);
  for (let f = h.f + 1; f <= fr; f++) { const fn = h.d.fx?.[f]; if (fn) try { fn(h.c); } catch (e) { console.error(e); } }
  h.f = Math.max(h.f, fr);
  const ut = Math.min(h.t / 0.22, 1), hem = h.t > h.dur ? Math.min((h.t - h.dur) / 0.32, 1) : 0;
  if (h.d.narstrid) h.fig.pos.lerpVectors(h.fran, h.dit, ease(ut) * (1 - ease(hem)));
  h.fig.rot = vinkel(h.fig.pos, h.mal.pos);
  if (h.t > h.dur && !h.ute) { h.ute = true; if (!h.fig.ko) h.fig.idle(); }
  if (h.t > h.dur + (h.d.narstrid ? 0.34 : 0.08)) { h.fig.pos.copy(h.fran); h.fig.handling = false; h.slut = true; h.hooks.slut?.(); h.klar(); }
}

// allt som ska visas under en handling: takterna får träffarna, läkning/status kommer på första c.lak eller mitt i draget
async function spelaUpp(fig, mal, d, ev, { k = 1, niva = 0, klipp, random = false, banderoll }) {
  const P = plan(d), { traffar, ovriga } = grupper(ev), takter = fordela(traffar, P.n, random); let ti = 0, visadOvrig = false;
  const visaO = () => { if (visadOvrig) return; visadOvrig = true; for (const e of ovriga) visaOvrig(e); };
  const flinch = () => { const mals = new Set(traffar.map((t) => t.e.tgt)); for (const u of mals) { const f = figs.get(u); if (f && !f.dod && !f.ko && !f.handling && f.namnKlipp !== 'hit') f.spela('hit'); } };
  const hooks = { takt: () => { const lista = takter[Math.min(ti, takter.length - 1)] || []; ti++; if (lista.length) lista.forEach((t) => visaTraff(t, fig)); else flinch(); if (!P.lak && ti === 1) visaO(); },
    lak: () => visaO(), slut: () => { while (ti < takter.length) hooks.takt(); visaO(); } };
  if (!P.n && !P.lak) later.push({ t: tid + P.forsta / FPS, fn: visaO });
  if (banderoll) banner(...banderoll);
  await kor(fig, mal, d, { k, niva, klipp, hooks });
  await vanta(0.25);
}

// hjältens tur: act från stridsmotorn, ev = händelserna heroAct gav. o.niva = superslagets laddning
export async function spelaHjalte(u, act, ev, o = {}) {
  const fig = figs.get(u); if (!fig) return; markera(null);
  const namn = HJ[u.cls], H = HJALTAR[namn], forsta = ev.find((e) => e.t === 'hit' || e.t === 'heal' || e.t === 'status' || e.t === 'revive' || e.t === 'mp');
  const malU = forsta?.tgt && forsta.tgt !== u ? forsta.tgt : act.tgt || (ev.find((e) => e.tgt)?.tgt) || u;
  let mal = figs.get(malU) || fig; if (mal === fig) { const m = [...figs.values()].find((x) => x.u.side === 'm' && !x.dod); if (m) mal = m; }
  const fel = ev.find((e) => e.t === 'nomp' || e.t === 'noitem');
  if (fel) { visaOvrig(fel); await vanta(0.6); return; }
  if (act.kind === 'guard' || act.kind === 'item') {
    if (act.kind === 'item') play('potion');
    const d = act.kind === 'guard' ? PSEUDO.guard : PSEUDO.item;
    egenbild(fig); await spelaUpp(fig, mal, d, ev, { klipp: 'trollB', banderoll: [act.kind === 'guard' ? T('Guard', 'Försvar') : { pot: T('Potion', 'Läkedryck'), eth: T('Ether', 'Eter'), fea: T('Dawn Feather', 'Gryningsfjäder') }[act.id], H.namn, H.glod] }); oversikt(); return; }
  let dn, k = 1, niva = 0, namnText;
  if (act.kind === 'burst') { dn = u.cls === 'cleric' ? 'trollA' : 'super'; niva = o.niva || 1; k = 1 + (niva - 1) * 0.3; namnText = Lt(BURSTS[u.cls].n); }
  else if (act.id === 'attack') { fig.kombo = !fig.kombo; dn = fig.kombo ? 'slag1' : 'slag2'; const sv = H.drag[dn].namn; namnText = T(SLAG_EN[sv] || sv, sv); }
  else { dn = DRAG[u.cls]?.[act.id] || 'trollA'; namnText = Lt(SKILLS[act.id].n); if (dn === 'super') niva = 1; }
  const d = H.drag[dn]; const sk = act.kind === 'burst' ? BURSTS[u.cls] : SKILLS[act.id]; traffLjud = fxLjud(sk.fx, sk.el); if (act.kind === 'burst') play('burst');
  if (dn === 'super' || act.kind === 'burst') { egenbild(fig, 4); later.push({ t: tid + 0.3, fn: () => narbild(fig.pos, mal.pos, 3, 0.6, Math.max(figHojd(fig), figHojd(mal))) }); } else narbild(fig.pos, mal.pos, 3.2, 0, Math.max(figHojd(fig), figHojd(mal)));
  await spelaUpp(fig, mal, d, ev, { k, niva, klipp: dn, random: sk.tgt === 'random', banderoll: [namnText, act.kind === 'burst' ? `${T('Dawnburst', 'Superslag').toUpperCase()} · ${T('level {0}', 'nivå {0}', niva)}` : H.namn, H.glod] });
  oversikt();
}
const PSEUDO = {
  guard: { sjalv: true, fx: { 8: (c) => { c.F.kupol(() => c.p('mark'), { farg: '#9ad8ff', r: 0.95, liv: 1.1 }); c.F.ring(c.p('mark'), { farg: '#9ad8ff', r1: 2, liv: 0.5 }); c.lak(); } } },
  item: { sjalv: true, fx: { 5: (c) => { c.F.sprite(c.p('hand_r'), { farg: '#c8ffd0', s0: 0.2, s1: 1.2, liv: 0.5 }); c.F.burst(c.p('hand_r'), 16, { typ: 'stjarna', farg: '#fff', farg2: '#9aff8a', s: [0.1, 0.02], fart: 1.5, livP: 0.6 }); }, 10: (c) => c.lak() } },
};

// monstrets tur
export async function spelaMonster(u, ev) {
  const fig = figs.get(u); if (!fig) return; markera(null);
  const use = ev.find((e) => e.t === 'use'), id = use?.id || 'hit', sk = MSKILLS[id] || MSKILLS.hit; traffLjud = fxLjud(sk.fx, sk.el);
  const traffMal = ev.find((e) => e.t === 'hit')?.tgt; const mal = figs.get(traffMal) || [...figs.values()].find((x) => x.u.side === 'h' && !x.ko) || fig;
  const d = monsterDrag(fig, sk, id);
  if (d.narstrid || sk.tgt === 'hero') narbild(fig.pos, mal.pos, 3.2, 0, Math.max(figHojd(fig), figHojd(mal))); else { sagLage = 'oversikt'; oversikt(); }
  await spelaUpp(fig, mal, d, ev, { klipp: 'attack', banderoll: [Lt(sk.n), Lt(u.name), u.boss ? '#ff6a5a' : '#c8ff90'] });
  if (u.charge) { F.aura(() => fig.pos, { farg: '#a050ff', niva: () => 2, liv: 1.2 }); }
  oversikt();
}
const mCache = new Map();
function monsterDrag(fig, sk, id) {
  if (fig.kort === 'tornling' && (sk.tgt === 'hero') && sk.kind === 'phys') return MONSTER.h_tornling.drag.attack;
  const key = fig.kort + ':' + id; if (mCache.has(key)) return mCache.get(key);
  const dur = fig.clips.attack?.duration || 1.2, hf = Math.max(6, Math.round(dur * FPS * 0.45)), farg = EL_F[sk.el] || '#ffd0a0';
  const fx = sk.fx; let d;
  if (sk.kind === 'buff' || sk.kind === 'heal' || sk.kind === 'charge') d = { sjalv: true, fx: { [hf]: (c) => { const m = c.p('mark'); c.F.ring(m, { farg: sk.kind === 'heal' ? '#9aff8a' : '#ff6a4a', r1: 2.6, liv: 0.7 }); c.F.lampa(c.p('brost'), sk.kind === 'heal' ? '#9aff8a' : '#ff5a3a', 30, 0.8); c.F.skaka(0.06); c.lak(); } } };
  else if (sk.tgt === 'heroes') d = { sjalv: true, fx: { [hf]: (c) => {
    for (const x of figs.values()) if (x.u.side === 'h' && !x.ko) { const m = x.punkt('mark');
      if (fx === 'quake') { c.F.chock(m, { farg: '#e8d0a0', k: 0.6 }); c.F.stenar(m, { k: 0.6, n: 8 }); }
      else if (fx === 'spores') c.F.burst(x.punkt('brost'), 20, { typ: 'rok', farg: '#b0e070', farg2: '#4a6a20', s: [0.3, 0.8], fart: 1, livP: 1, a: 0.6 });
      else if (fx === 'vines') c.F.rankor(m, { n: 5, h: 0.9, liv: 1 });
      else c.F.explosion(x.punkt('brost'), { farg, farg2: '#401020', k: 0.5, rok: false }); }
    if (fx === 'quake') { c.F.chock(c.p('mark'), { farg: '#e8d0a0', k: 1.2 }); c.F.skaka(0.25); }
    c.skadaHjalte(); } } };
  else if (sk.kind === 'mag') d = { fx: { [hf - 3]: (c) => c.F.projektil(c.p('brost'), () => c.p('hjaltebrost'), { tid: 0.3, bage: 0.2, farg, farg2: '#301030', storlek: 0.5, svans: 'laga', vid: (p) => { c.F.explosion(p, { farg, farg2: '#301030', k: 0.6, rok: false }); c.skadaHjalte(); } }) } };
  else d = { narstrid: true, avst: 1.2 * fig.skala / 1.15, fx: { [hf]: (c) => { const h = c.p('hjaltebrost'); c.F.traff(h, { farg: '#ffe0c0', farg2: fx === 'charge' ? '#ff6a30' : '#c84a30', k: fx === 'charge' ? 1.3 : 1 }); if (fx === 'charge') { c.F.chock(c.p('hjaltemark'), { farg: '#ffd0a0', k: 0.7 }); c.F.skaka(0.15); } else c.F.skaka(0.05); c.skadaHjalte(); } } };
  mCache.set(key, d); return d;
}

// superslaget laddas medan knappen hålls in: nivå 1–3
export function laddaStart(u) { const fig = figs.get(u); if (!fig) return; const g = fig.def.glod; laddning = { fig, t: 0, niva: 1, g };
  fig.spela('ladda', { loop: [10 / 30, 1] }); egenbild(fig, 2.4); laddning.aura = F.aura(() => fig.pos, { farg: g, niva: () => (laddning ? laddning.niva : 3) });
  F.ring(fig.punkt('mark'), { farg: g, r1: 2.2, liv: 0.5 }); }
export function laddaSlut() { const L = laddning; if (!L) return 1; laddning = null; L.aura.stopp(); el.vinj.style.opacity = 0; return L.niva; }
export const laddNiva = () => (laddning ? { niva: laddning.niva, andel: Math.min(laddning.t / 1.9, 1) } : null);
function stegLadd(dt) { const L = laddning; if (!L) return; L.t += dt; const n = L.t < 1.1 ? 1 : L.t < 1.9 ? 2 : 3, fig = L.fig;
  if (n > L.niva) { L.niva = n; if (n >= 3) fig.basU = 'skrik'; F.ring(fig.punkt('mark'), { farg: L.g, r1: 2.2 + n * 0.5, liv: 0.5 }); F.burst(fig.punkt('brost'), 20 + n * 10, { typ: 'stjarna', farg: '#fff', farg2: L.g, s: [0.14, 0.02], fart: 3, livP: 0.6 });
    F.skaka(0.03 * n); F.lampa(fig.punkt('brost'), L.g, 20 + n * 10, 0.4); siffra(T('LEVEL {0}', 'NIVÅ {0}', n), 'niva', fig.punkt('huvud').add(V(0, 0.3, 0)), n >= 3 ? '#fff4c0' : L.g); }
  F.skaka(L.niva >= 3 ? 0.012 : 0); el.vinj.style.opacity = Math.min(L.t / 2, 1) * 0.7; el.vinj.style.setProperty('--f', L.g); }

// seger: hjältarna jublar
export async function seger(B) { markera(null); const hj = [...figs.values()].filter((f) => f.u.side === 'h');
  hj.forEach((f, i) => later.push({ t: tid + i * 0.18, fn: () => { if (f.ko) resa(f); f.spela('seger'); f.uttryck(i === 1 ? 'glad' : 'seger', 99); f.rot = 0.5; } }));
  const st = cam.aspect < 0.9; kam.satt(V(st ? 3.4 : 2.4, 2.4, st ? 11 : 7.4), V(1.75, 1.0, 1.0), st ? 42 : 36, 2);
  await vanta(2.4); }
// förlusten: kameran går ner mot de fallna hjältarna och den som besegrade dem (rapporten 2a8)
const mitt = (fs) => fs.reduce((a, f) => a.add(f.pos), V(0, 0, 0)).multiplyScalar(1 / Math.max(1, fs.length));
export async function nederlag() { markera(null); const hj = [...figs.values()].filter((f) => f.u.side === 'h'), mo = [...figs.values()].filter((f) => f.u.side === 'm' && !f.dod);
  if (hj.length) { const a = mitt(hj), b = mo.length ? mitt(mo) : a.clone(); narbild(a, b, 1.6, 1.2); mo.forEach((f) => { f.spela?.('seger'); }); } else kam.satt(V(3, 5.5, 9), V(1.6, 0.4, 1), 40, 1.5);
  await vanta(1.8); }
// nivå upp: en ljuspelare och «NIVÅ 2!» över hjälten innan segerrutan (rapporten 2a9). lista = [{ u, niva }]
export async function nivaUpp(lista) { if (!lista.length) return; play('levelup');
  // en hjälte i taget, med namnet, så att texterna inte ligger över varandra (rapporten 4m11)
  lista.forEach(({ u, niva }, i) => later.push({ t: tid + i * 0.95, fn: () => { const f = figs.get(u); if (!f) return; if (i) play('levelup');
    F.pelare(f.punkt('mark'), { farg: '#fff0a0', r: 0.55, h: 5, liv: 1.2 }); F.ring(f.punkt('mark'), { farg: '#ffe070', r1: 2.2, liv: 0.8 });
    F.burst(f.punkt('brost'), 18, { typ: 'stjarna', farg: '#fff', farg2: '#ffd040', s: [0.12, 0.03], fart: 1.6, upp: 1.4, livP: 0.9 });
    siffra(`${u.name}: ${T('LEVEL {0}!', 'NIVÅ {0}!', niva)}`, 'niva', f.punkt('huvud').add(V(0, 0.45, 0)), '#fff4c0'); } }));
  await vanta(1.4 + lista.length * 0.95); }
// bossen kommer: kameran mot bossen, namnet i helbild och marken skakar (rapporten 2a10)
async function bossEntre(B) { const u = B.foes.find((x) => x.boss), f = u && figs.get(u); if (!f) return false;
  await vanta(0.9); egenbild(f, 2.2); F.skaka(0.5); play('charge');
  later.push({ t: tid + 0.35, fn: () => { banner(Lt(u.name), T('BOSS', 'BOSS'), '#ff6a5a'); F.ring(f.punkt('mark'), { farg: '#ff5a4a', r1: 3.2, liv: 1 }); F.skaka(0.35); } });
  await vanta(2.2); oversikt(); return true; }
export const harBoss = (B) => B.foes.some((x) => x.boss);
export function aterupplivaAlla(B) { for (const u of B.heroes) { const f = figs.get(u); if (f) { f.vis = u.hp; resa(f); } } oversikt(); }
export function rensa() { for (const [, f] of figs) { f.mardAura?.stopp(); f.ta_bort(); } figs.clear(); markera(null); for (const s of siffror) s.el.remove(); siffror = []; handlingar = []; later = []; }

// ---------- etiketter och val av mål
// monstret anfaller eller går in: då göms skylten (rapporten 2a6)
export function rorSig(u) { const f = figs.get(u); return !!f && (f.handling || !!f.ga); }
export function skarmPos(u, hojd = 1) { const f = figs.get(u); if (!f) return null; const p = f.punkt('huvud').add(V(0, 0.28 * hojd, 0)); return skarm(p, el.scen); }
export function figurVid(x, y) { // närmaste levande figur under en tryckning (i CSS-punkter i scenen)
  let bast = null, bd = 1e9;
  for (const [u, f] of figs) { if (f.dod || f.borta) continue; const a = skarm(f.punkt('mark'), el.scen), b = skarm(f.punkt('huvud'), el.scen), cx = (a[0] + b[0]) / 2, h = Math.abs(a[1] - b[1]);
    if (y > b[1] - 20 && y < a[1] + 20 && Math.abs(x - cx) < Math.max(34, h * 0.4)) { const d = Math.abs(x - cx); if (d < bd) { bd = d; bast = u; } } }
  return bast; }
export const visHp = (u) => { const f = figs.get(u); return f ? f.vis : u.hp; };
export function synka(B) { for (const u of [...B.heroes, ...B.foes]) { const f = figs.get(u); if (f) f.vis = u.hp; } }

// ---------- slingan
export const vanta = (s) => new Promise((ok) => later.push({ t: tid + s, fn: ok }));
export function steg(dtReal) {
  let dt = dtReal * fart; if (F.hitstop > 0) { F.hitstop -= dtReal; dt = 0; } else if (F.slowmo > 0) { F.slowmo -= dtReal; dt *= F.slowF; }
  tid += dt;
  for (let i = later.length - 1; i >= 0; i--) if (later[i].t <= tid) { const l = later[i]; later.splice(i, 1); try { l.fn(); } catch (e) { console.error(e); } }
  for (let i = handlingar.length - 1; i >= 0; i--) { stegHandling(handlingar[i], dt); if (handlingar[i]?.slut) handlingar.splice(i, 1); }
  stegLadd(dt);
  const mm = mitten(), hm = hmitten();
  for (const [u, f] of figs) {
    if (f.ga) { f.ga.t += dt; const a = Math.min(f.ga.t / f.ga.d, 1); f.pos.lerpVectors(f.ga.fran, f.ga.till, ease(a)); if (a >= 1) f.ga = null; }
    if (!f.handling && !f.dod && !f.ko && f.namnKlipp !== 'idle' && f.namnKlipp !== 'ladda' && f.klar() && !(laddning && laddning.fig === f)) f.idle();
    if (!f.handling && !f.dod) f.rot = vinkel(f.pos, u.side === 'h' ? mm : hm) + (f.namnKlipp === 'seger' ? 0.6 : 0);
    if (f.dod) { f.dodT += dt; if (f.dodT > 1.2 && !f.lov) { f.lov = true; F.burst(f.punkt('mark').add(V(0, 0.4, 0)), 26, { typ: 'lov', farg: '#ffe8a0', farg2: '#8a6a3a', s: [0.14, 0.1], fart: 1.4, upp: 1.6, livP: 1.2, radie: 0.5 }); }
      if (f.dodT > 1.3) f.root.scale.setScalar(f.skala * Math.max(0.001, 1 - (f.dodT - 1.3) / 0.35)); if (f.dodT > 1.7 && !f.borta) { f.borta = true; f.visa(false); } }
    f.update(dt);
  }
  for (const [u, f] of figs) if (f.borta && f.dodT > 2) { f.ta_bort(); figs.delete(u); }
  if (markor.visible) { const f = markor.userData.f; markor.position.copy(f.pos).setY(0.03); markor.scale.setScalar((f.u.boss ? 1.7 : 1) * (1 + Math.sin(tid * 5) * 0.06)); }
  if (W.kvarn) W.kvarn.rotation.z += dtReal * 0.4;
  F.update(dt); kam.skak = F.skak; kam.steg(dtReal, tid);
  stegSiffror(dtReal);
  el.flash.style.background = F.blixt.farg; el.flash.style.opacity = F.blixt.a.toFixed(3);
}
function stegSiffror(dt) { const Wd = el.scen.clientWidth, Hd = el.scen.clientHeight;
  for (let i = siffror.length - 1; i >= 0; i--) { const s = siffror[i]; s.t += dt; const liv = s.typ === 'niva' ? 1.7 : s.typ === 'text' ? 1.4 : 1.1; if (s.t > liv) { s.el.remove(); siffror.splice(i, 1); continue; }
    const p = s.pos.clone().add(V(0, s.t * 0.5, 0)).project(cam); const sc = s.t < 0.1 ? 0.4 + s.t / 0.1 : s.t < 0.22 ? 1.4 - (s.t - 0.1) / 0.12 * 0.4 : 1;
    if (!s.w) s.w = s.el.offsetWidth || 60; const hw = s.w / 2 + 40;   // hela texten minst 40 punkter innanför kanten (2a4, 4a6)
    const sx = Math.max(hw, Math.min(Wd - hw, (p.x + 1) / 2 * Wd)), sy = Math.max(80, Math.min(Hd - 230, (1 - p.y) / 2 * Hd));
    s.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%) scale(${(sc * (s.typ === 'krit' ? 1.35 : 1)).toFixed(3)})`; s.el.style.opacity = s.t > liv - 0.3 ? (liv - s.t) / 0.3 : 1; } }
export const fxResize = (h) => F?.resize(h);
