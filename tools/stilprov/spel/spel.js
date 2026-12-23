// Dawnkeep Heroes som spelbart prov i 3D-animestil (Carl 18 dec: «bygg detta till ett spelbart spel»).
// Spelets regler är de riktiga: uppdragen, monstren, värdena, turordningen och belöningarna kommer från js/data.js,
// js/combat.js och js/state.js. Här finns bara skärmarna och 3D-visningen. Provet sparar under egna nycklar.
import './lagring.js';
import './brann.js';
import '../../../js/stats8.js';
import '../../../js/flerspel8.js';
import { vanner } from '../../../js/vanner.js';
import { shareGame, moreGames, loadMore, openStore } from '../../../js/flerspel.js';
import { nollstall, iAppen } from './lagring.js';
import { buy, restore, startShop, canBuy, priceText, hasProduct } from '../../../js/shop.js';
import { THREE, V, Figur, Kamera, nyVarld, slappVarld, laddaModell, laddaProps, prop, finnsModell, rendera, storlek, styla, ren, cam, skarm, vinkel, TEST } from './motor.js';
import { malad } from './stil.js';
import { byggBorg, BORG_PROPS } from './borg.js';
import { byggKarta, NATUR_PROPS } from './natur.js';
import * as S3 from './strid3d.js';
import { startaGuide, stegGuide, guideKlar, visaTips, tipsSett, guidePagar, narTipsSlutar } from './guide.js';
import { L, T, fmt, oversattSidan, LANG, LANGS, setLang, langName } from './text.js';
import { musicOn, soundOn, setMusic, setSfx, play, music, unlock } from '../../../js/sound.js';
import { notisOn, setNotis, canAsk, askOnce, declineAsk } from '../../../js/notify.js';
import { happyMoment } from '../../../js/rate.js';
import { WEB, APP_STORE_ID, STATS_APP } from '../../../js/config.js';
import { startNotify, tellServer } from '../../../js/notify.js';
import { HJ, monInfo } from './strid3d.js';
import { HJALTAR } from '../arena/drag.js';
import { SKILLS, BURSTS, CLASSES, MONSTERS, REGIONS, BUILDINGS, B_ORDER, ELEM, TIERS, itemInfo, goldT, BOUNTY_POOL, GIFTS, DAILY, DAILY_GOLD, DAILY_BONUS, CLIENTS } from '../../../js/data.js';
import * as CB from '../../../js/combat.js';
import { BAL } from '../../../js/balans.js';
import {
  S, persist, ensureStart, heroById, stats, power, skillsOf, xpNeed, potions, ethers, winRewards, loseRewards, bumpDaily, bumpStreak,
  questOpen, starsOf, totalStars, nextStory, storyQuest, questsDone, regionOpen, bLvl, upCost, upgrade, treasuryAmount, treasuryRate, treasuryCap, treasuryFull,
  nick, today, addHero, heroOfClass, topLevel, giftReady, takeGift, streakNow, dailyList, dailyLeft, bounties, pending,
  collectTreasury, applyYard, offerLeft, owns, isNew, markSession, markDay, touch, forgeList, buyItem, itemPrice, itemName, bestUser, upgradeReady, autoEquip, PRODUCTS, ORDER, HOUR, kop, equip, canWear, unequip, bestFor, gearDiff,
  drillSteg, drillKost, drilla, nivaKrav, nivaRacker, faktor,
} from '../../../js/state.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const BILD = window.BILDER || './bilder/';
// ett område går att spela när alla dess monster finns som Blender-modeller (h_<id>.glb)
const OMR_NYCKEL = { meadow: 'ang', forest: 'skog', crypt: 'krypta', volcano: 'glod', dusk: 'skymning' };
const omrNyckel = (r) => OMR_NYCKEL[REGIONS[r].bg] || 'ang';
const spelbar = (r) => REGIONS[r].quests.every((q) => q.waves.every((w) => w.every((m) => finnsModell(monInfo(m).fil))));
const SPELBARA = REGIONS.findIndex((_, r) => !spelbar(r)) < 0 ? REGIONS.length : REGIONS.findIndex((_, r) => !spelbar(r));
const portratt = (cls) => `${BILD}p-${HJ[cls]}.jpg`;
const helbild = (cls) => `${BILD}f-${HJ[cls]}.jpg`;
// monstrens porträtt, tagna med spelets motor (tools/portratt.mjs)
const mbild = (mid) => { const a = monInfo(mid).ans; return `${BILD}m-${a}.jpg`; };
const mportratt = (mid) => `<img class="portr mon" src="${mbild(mid)}" alt="">`;
const elNamn = (e) => L(ELEM[e]);
// föremålets namn som i 1.0: «Steel Sword» på engelska, annars «Svärd (Stål)»
const foremalNamn = (id) => { const it = itemInfo(id); if (!it) return ''; const tn = L(TIERS[it.t - 1]), n = itemName(L, id); return LANG === 'en' ? `${tn} ${n}` : `${n} (${tn})`; };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => { e.style.opacity = 0; }, 2200); }

// ---------- renderaren och slingan
$('#scen').append(ren.domElement);
let vy = 'titel', last = performance.now();
const BORG = { W: null, ank: null, figs: [], kam: new Kamera() }, KARTA = { W: null, data: null, figs: [], kam: new Kamera(), pan: 0, r: 0, byggd: -1, senast: {} };
function storleksandring() { const W = innerWidth, H = innerHeight; storlek(W, H); S3.fxResize(H); }
addEventListener('resize', storleksandring);

function loop(t) { const dt = Math.min((t - last) / 1000, 0.05); last = t; steg(dt); requestAnimationFrame(loop); }
function steg(dt) {
  stegGuide();
  if (vy === 'strid') { S3.steg(dt); snoSteg(S3.varld(), dt); rendera(S3.varld().scene); stridEtiketter(); return; }
  if (vy === 'karta') { stegKarta(dt); rendera(KARTA.W.scene); return; }
  stegBorg(dt); rendera(BORG.W.scene);
}

// ---------- borgen
function byggBorgVarld() { BORG.W = nyVarld({ skugga: 14 }); BORG.ank = byggBorg(BORG.W); for (const k of B_ORDER) nivaFlaggor(k); if (vinterAktiv()) lagSno(BORG.W, [-14, 14, -12, 12], 14, 800, 0.17); }
// bygg ut syns på byggnaden (rapporten 2a2): en vimpel per nivå framför byggnaden, och när man bygger ut en byggnadsställning
// som damm virvlar kring och som sedan försvinner
const BFARG = { treasury: '#f0c45a', forge: '#e8602a', chapel: '#7ab0ff', yard: '#6ac85a' };
BORG.flaggor = {}; BORG.anim = [];
const BROT = { treasury: [-4.3, -3.6, 0.35], forge: [4.3, -3.6, -0.35], chapel: [-4.7, 0.9, 0.55], yard: [4.6, 1.1, -0.5] };   // samma plats och vridning som i borg.js
// en fana: svalstjärt i byggnadens färg med guldkant och en sol (hängande) eller en vimpel (på stång)
function fana(farg, w, h, liggande) { const g = new THREE.Group(), form = (q) => { const s = new THREE.Shape(), a = w * q / 2, b = h * q / 2; if (liggande) { s.moveTo(-w / 2, b); s.lineTo(a, b * 0.55); s.lineTo(a * 0.55, 0); s.lineTo(a, -b * 0.55); s.lineTo(-w / 2, -b); } else { s.moveTo(-a, h / 2); s.lineTo(a, h / 2); s.lineTo(a, -b); s.lineTo(0, -b + w * 0.42 * q); s.lineTo(-a, -b); } s.closePath(); return new THREE.ShapeGeometry(s); };
  const kant = new THREE.Mesh(form(1), new THREE.MeshStandardMaterial({ color: '#f0bc48', side: THREE.DoubleSide })); g.add(kant); for (const z of [0.012, -0.012]) { const d = new THREE.Mesh(form(0.84), new THREE.MeshStandardMaterial({ color: farg, side: THREE.DoubleSide })); d.position.z = z; g.add(d); }
  if (!liggande) { const sol = new THREE.Mesh(new THREE.CircleGeometry(w * 0.2, 14), new THREE.MeshStandardMaterial({ color: '#ffe9a8', side: THREE.DoubleSide })); sol.position.set(0, h * 0.1, 0.022); g.add(sol); } return g; }
function nivaFlaggor(k) { const W = BORG.W, gamla = BORG.flaggor[k]; if (gamla) W.scene.remove(gamla);
  const b = BORG.ank.bygg[k]; if (!b) return; const [bx, bz, rot] = BROT[k], n = Math.max(0, bLvl(k) - 1), g = new THREE.Group(), inv = new THREE.Matrix4().makeRotationY(-rot).multiply(new THREE.Matrix4().makeTranslation(-bx, 0, -bz)), box = new THREE.Box3(), v = V(), delar = [];
  b.traverse((o) => { if (!o.isMesh || o.userData.kontur) return; const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 400)); for (let i = 0; i < p.count; i += st) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(inv)); });
  g.position.set(bx, 0, bz); g.rotation.y = rot; const tra = () => new THREE.MeshStandardMaterial({ color: '#7a4a28' }), hang = k === 'treasury' || k === 'forge', bred = Math.min(3.4, (box.max.x - box.min.x) * 0.9), steg = n > 1 ? Math.min(0.7, bred / n) : 0;
  if (hang && n) { // en stång med hängande fanor på två stolpar framför byggnaden
    const z = box.max.z + 0.18, y = 2.15, l = Math.max(0.9, steg * (n - 1) + 0.8); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, l + 0.3, 8), tra()); st.rotation.z = Math.PI / 2; st.position.set(0, y, z); g.add(st);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, y + 0.12, 8), tra()); m.position.set(s * l / 2, (y + 0.12) / 2, z); g.add(m); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshStandardMaterial({ color: '#f0bc48' })); kn.position.set(s * l / 2, y + 0.17, z); g.add(kn); }
    for (let i = 0; i < n; i++) { const f = fana(BFARG[k], Math.min(0.46, (steg || 0.46) * 0.86), 0.82, false); f.position.set((i - (n - 1) / 2) * steg, y - 0.45, z + 0.05); f.userData.vaj = i; g.add(f); delar.push(f.position); }
  } else for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * steg, z = box.max.z + 0.3, st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.7, 8), tra()); st.position.set(x, 0.85, z); g.add(st);
    const f = fana(BFARG[k], 0.5, 0.32, true); f.position.set(x + 0.28, 1.5, z); f.userData.vaj = i; g.add(f); delar.push(V(x, 1.45, z)); }
  if (n >= 5) { const p = delar[n - 1], kr = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: '#ffd860', emissive: '#ffb020', emissiveIntensity: 0.8 })); kr.position.set(p.x, p.y + 0.75, p.z); g.add(kr); }
  styla(g, { linje: 0.014 }); W.scene.add(g); BORG.flaggor[k] = g; return g; }
function byggUtEffekt(k) { const W = BORG.W, b = BORG.ank.bygg[k]; if (!b) return; const box = new THREE.Box3().setFromObject(b), c = box.getCenter(V(0, 0, 0)), sz = box.getSize(V(0, 0, 0));
  // byggnadsställning av trä runt byggnaden: stolpar i hörnen och plankor i tre höjder
  const stalln = new THREE.Group(), tra = malad({ color: '#b07a40', transparent: true }), h = sz.y * 0.85;
  const x0 = box.min.x - 0.15, x1 = box.max.x + 0.15, z0 = box.min.z - 0.15, z1 = box.max.z + 0.15;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), tra); m.position.set(x, h / 2, z); stalln.add(m); }
  for (const y of [h * 0.3, h * 0.6, h * 0.92]) { for (const z of [z0, z1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.1, 0.22), tra); m.position.set((x0 + x1) / 2, y, z); stalln.add(m); }
    for (const x of [x0, x1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, z1 - z0), tra); m.position.set(x, y, (z0 + z1) / 2); stalln.add(m); } }
  W.scene.add(stalln);
  const damm = []; for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28 + Math.random() * 0.3, 7, 5), malad({ color: '#f2e2c4', transparent: true, opacity: 0.9 }, 'figur'));
    const v = Math.random() * Math.PI * 2; m.position.set(c.x + Math.cos(v) * sz.x * 0.55, 0.15 + Math.random() * 0.8, c.z + Math.sin(v) * sz.z * 0.55); m.userData.v = V(Math.cos(v) * 1.2, 0.5 + Math.random() * 0.9, Math.sin(v) * 1.2); W.scene.add(m); damm.push(m); }
  const g = nivaFlaggor(k); if (g) g.scale.setScalar(0.01);
  BORG.anim.push({ t: 0, steg(dt) { this.t += dt; const a = this.t;
    tra.opacity = a < 1.3 ? 1 : Math.max(0, 1 - (a - 1.3) / 0.5); stalln.scale.y = Math.min(1, a * 3);
    for (const m of damm) { m.position.addScaledVector(m.userData.v, dt); m.userData.v.y -= dt * 0.4; m.material.opacity = Math.max(0, 0.9 - a * 0.5); m.scale.setScalar(1 + a * 1.2); }
    if (g) g.scale.setScalar(Math.min(1, Math.max(0.01, (a - 0.8) * 2.5)) * (a > 0.8 && a < 1.4 ? 1 + Math.sin((a - 0.8) * 10) * 0.12 : 1));
    if (a > 2) { W.scene.remove(stalln); for (const m of damm) W.scene.remove(m); return true; } return false; } }); }
async function synkaBorgHjaltar() {
  for (const f of BORG.figs) f.ta_bort(); BORG.figs = [];
  const hs = S.heroes.slice(0, 7);
  for (let i = 0; i < hs.length; i++) { const h = hs[i], n = HJ[h.cls]; let g; try { g = await laddaModell('h_' + n); } catch { continue; }
    const f = new Figur(BORG.W, g, n, HJALTAR[n], { h: 1.75 }); if (h.farg) f.farga(h.farg); const [x, z, r] = BORG.ank.platser[i]; f.pos.set(x, 0, z); f.rot = r; f.h = h; BORG.figs.push(f); }
}
// hjältarna på gården går att trycka på (rapporten 2s6): hjälten vänder sig mot dig, jublar och säger en replik
const REPLIK = { knight: [['For Dawnkeep!', 'För Gryningsborgen!'], ['My shield is ready.', 'Min sköld är redo.']], cleric: [['The light keeps us safe.', 'Ljuset skyddar oss.'], ['Need healing? Just ask.', 'Behöver du läkning? Säg bara till.']],
  mage: [['I have a new spell to try.', 'Jag har en ny trollformel att prova.'], ['Fire or frost today?', 'Eld eller is i dag?']], rogue: [['Did someone drop this coin?', 'Har någon tappat det här myntet?'], ['Quick and quiet.', 'Snabbt och tyst.']],
  ranger: [['I can see the next camp from here.', 'Jag ser nästa läger härifrån.'], ['My arrows fly true.', 'Mina pilar träffar.']], monk: [['Breathe in. Strike.', 'Andas in. Slå.'], ['Calm mind, fast fists.', 'Lugnt sinne, snabba nävar.']],
  sunlancer: [['The dawn is with us!', 'Gryningen är med oss!'], ['Point me at the boss.', 'Peka ut bossen åt mig.']] };
const PRAT = { f: null, t: 0 };
function borgKlick(e) { const r = $('#scen').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let bast = null, bd = 46;
  for (const f of BORG.figs) { const [sx, sy] = skarm(f.pos.clone().setY(0.9), $('#scen')), d = Math.hypot(sx - x, (sy - y) * 0.7); if (d < bd) { bd = d; bast = f; } }
  if (!bast || !bast.h) return; const f = bast, rep = REPLIK[f.h.cls] || REPLIK.knight, rad = rep[(Math.random() * rep.length) | 0];
  f.rot = Math.atan2(cam.position.x - f.pos.x, cam.position.z - f.pos.z); f.spela(f.har('seger') ? 'seger' : 'idle'); f.uttryck('glad', 2);
  clearTimeout(f.tillbaka); f.tillbaka = setTimeout(() => f.idle(), 2200); play('tap');
  const p = $('#prat'); p.classList.remove('vink'); p.innerHTML = `<b>${f.h.name}</b>${L(rad)}`; p.hidden = false; PRAT.f = f; PRAT.t = 2.6; st8('hjalte_tryckt'); if (!S.pratTryckt) { S.pratTryckt = 1; persist(); } }
// 💬 över en hjälte var 20:e sekund tills spelaren har tryckt på en hjälte en gång (4u7)
function pratSteg(dt) { if (!PRAT.f) { if (S.pratTryckt || !S.firstWin || guidePagar() || !$('#modal').hidden || $('#borg').hidden) return; PRAT.v = (PRAT.v ?? 14) + dt;
    if (PRAT.v > 20) { PRAT.v = 0; const fl = BORG.figs.filter((f) => f.h); if (!fl.length) return; const p = $('#prat'); p.classList.add('vink'); p.innerHTML = '\uE027'; p.hidden = false; PRAT.f = fl[(Math.random() * fl.length) | 0]; PRAT.t = 3; } return; } PRAT.t -= dt; const p = $('#prat'); if (PRAT.t <= 0 || $('#borg').hidden) { p.hidden = true; PRAT.f = null; return; }
  const [x, y] = skarm(PRAT.f.pos.clone().setY(2.1), $('#scen')); p.style.transform = `translate(${Math.max(90, Math.min(innerWidth - 90, x)) - p.offsetWidth / 2}px,${y - p.offsetHeight}px)`; }
function borgKamera(direkt) { const st = innerWidth / innerHeight < 0.9; if (st) BORG.kam.satt(V(0, 15.5, 21.5), V(0, 0.2, -1.6), 56, 2, direkt); else BORG.kam.satt(V(0, 7.4, 11.0), V(0, 1.0, -1.9), 44, 2, direkt); }
let borgT = 0;
function stegBorg(dt) { borgT += dt; for (const f of BORG.figs) f.update(dt); snoSteg(BORG.W, dt);
  BORG.anim = BORG.anim.filter((a) => !a.steg(dt)); for (const g of Object.values(BORG.flaggor)) for (const f of g.children) if (f.userData.vaj != null) f.rotation.y = Math.sin(borgT * 2.4 + f.userData.vaj) * 0.18;
  if (vy === 'titel') { const a = borgT * 0.08; BORG.kam.satt(V(Math.sin(a) * 13, 6.5, Math.cos(a) * 13), V(0, 1.2, -1.5), 46, 1); }
  BORG.kam.steg(dt, borgT);
  if (BORG.W.essja) BORG.W.essja.material.emissiveIntensity = 1.8 + Math.sin(borgT * 9) * 0.5;
  if (vy === 'borg') { borgEtiketter(); pratSteg(dt); } }
function borgEtiketter() { const box = $('#borgEtiketter'), scen = $('#scen'), lagda = [];
  for (const k of B_ORDER) { let e = box.querySelector(`[data-k="${k}"]`);
    if (!e) { e = document.createElement('button'); e.className = 'etikett bygg'; e.dataset.k = k; e.onclick = () => byggnadModal(k); box.append(e); }
    const ny = (k === 'treasury' && treasuryFull()) || (upCost(k) != null && S.gold >= upCost(k));
    const html = `${L(BUILDINGS[k].n)}<small>${T('Level {0}', 'Nivå {0}', bLvl(k))}${k === 'treasury' ? ` · ${T('{0} gold', '{0} guld', fmt(treasuryAmount()))}` : ''}</small>${ny ? '<span class="ny">!</span>' : ''}`;
    if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; }
    let [x, y, syns] = skarm(BORG.ank.ankare[k], scen); const w2 = (e.offsetWidth || 110) / 2 + 10; x = Math.max(w2, Math.min(scen.clientWidth - w2, x)); y = Math.max((e.offsetHeight || 44) + 64, y);
    { const bw = e.offsetWidth || 110, bh = e.offsetHeight || 44; for (let f = 0; f < 4; f++) { const krock = lagda.find((q) => Math.abs(q.x - x) < (q.w + bw) / 2 + 4 && Math.abs(q.y - y) < (q.h + bh) / 2 + 4); if (!krock) break; y = krock.y + (krock.h + bh) / 2 + 6; } lagda.push({ x, y, w: bw, h: bh }); }
    e.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`; e.hidden = !syns; } }

// ---------- kartan
function byggKartVarld(r = KARTA.r) { if (KARTA.byggd === r && KARTA.W) return; for (const f of KARTA.figs) f.ta_bort(); KARTA.figs = []; slappVarld(KARTA.W);
  KARTA.W = nyVarld({ skugga: 10 }); KARTA.data = byggKarta(KARTA.W, omrNyckel(r)); KARTA.byggd = r; KARTA.r = r; if (vinterAktiv() && omrNyckel(r) !== 'glod') lagSno(KARTA.W, [-12, 12, -8, 10]); }
// senaste området som är öppet och spelbart (dit nästa uppdrag leder)
const aktuelltOmrade = () => { const n = nextStory(); if (n && n.r < SPELBARA) return n.r; let r = 0; while (r + 1 < SPELBARA && regionOpen(r + 1)) r++; return r; };
async function synkaKarta() {
  for (const f of KARTA.figs) f.ta_bort(); KARTA.figs = [];
  const R = KARTA.r, N = KARTA.data.noder, d = Math.min(questsDone(R), 6), nod = N[Math.max(0, d - (d >= 6 ? 1 : 0))];
  const grp = S.party.map(heroById).filter(Boolean);
  const off = [[-0.18, 0.12], [0.2, 0.15], [0, -0.2]];
  // hjältarna går från förra uppdraget till det nya efter en seger (rapporten 2a7)
  const fore = KARTA.senast[R], gar = fore != null && d > fore, fran = gar ? (fore > 0 ? N[fore - 1] : V(-6.6, 0.03, 2.8)) : null; KARTA.senast[R] = d;
  for (let i = 0; i < grp.length; i++) { const n = HJ[grp[i].cls]; const g = await laddaModell('h_' + n); const f = new Figur(KARTA.W, g, n, HJALTAR[n], { h: 0.75 }); if (grp[i].farg) f.farga(grp[i].farg);
    const p = (d > 0 ? N[d - 1] : V(-6.6, 0.03, 2.8)).clone(); f.pos.set(p.x + off[i][0], 0.22, p.z + off[i][1]); f.rot = 0.5; KARTA.figs.push(f);
    if (gar) { const till = f.pos.clone(), start = V(fran.x + off[i][0], 0.22, fran.z + off[i][1]); f.gang = { fran: start, till, t: -0.35 - i * 0.12, d: 1.9 }; if (i === 0) { KARTA.pan = Math.max(-4.5, Math.min(4.5, start.x)); kartKamera(true); } f.pos.copy(start); f.rot = Math.atan2(till.x - start.x, till.z - start.z); } }
  if (d < 6) { const q = REGIONS[R].quests[d], mid = q.waves[q.waves.length - 1][0], m = monInfo(mid); let g, ans = m.ans, ton = null, sk = 0.9;
    try { g = await laddaModell(m.fil); } catch { g = await laddaModell('h_tornling'); ans = 'tornling'; ton = m.ers?.ton; sk = 0.9 * (m.ers?.skala || 1); }
    const f = new Figur(KARTA.W, g, ans, {}, { h: q.boss ? 1.4 : sk, ton, monster: true }); f.pos.copy(N[d]).setY(0.22); f.rot = -0.8; KARTA.figs.push(f); }
  KARTA.pan = Math.max(-4, Math.min(4, N[d < 6 ? d : 5].x));
  void nod;
}
function kartKamera(direkt) { const st = innerWidth / innerHeight < 0.9;
  if (st) KARTA.kam.satt(V(KARTA.pan * 0.85, 10.5, 9.6), V(KARTA.pan, 0, 0.7), 50, 3, direkt); else KARTA.kam.satt(V(0, 8.2, 8.0), V(0, 0, 0.6), 36, 3, direkt); }
let kartT = 0;
function stegKarta(dt) { kartT += dt; snoSteg(KARTA.W, dt); for (const f of KARTA.figs) { if (f.gang) { const G = f.gang; G.t += dt; const a = Math.min(1, Math.max(0, G.t / G.d)); f.pos.lerpVectors(G.fran, G.till, a); f.pos.y = 0.22 + Math.abs(Math.sin(a * Math.PI * 7)) * 0.08 * (a < 1 ? 1 : 0); if (a >= 1) { f.gang = null; f.rot = 0.5; } } f.update(dt); } if (KARTA.W.kvarn) KARTA.W.kvarn.rotation.z += dt * 0.6;
  KARTA.data.ringar.forEach((r, i) => { r.scale.setScalar(i === Math.min(questsDone(KARTA.r), 5) ? 1 + Math.sin(kartT * 4) * 0.08 : 1); });
  { const g = KARTA.figs.find((f) => f.gang); if (g) KARTA.pan = Math.max(-4.5, Math.min(4.5, g.pos.x)); }   // kameran följer gruppen när den går (2a7)
  if (!(KARTA.hall > kartT)) kartKamera(false); KARTA.kam.steg(dt, kartT); kartEtiketter(); }
function kartEtiketter() { const box = $('#kartEtiketter'), scen = $('#scen'), N = KARTA.data.noder;
  N.forEach((p, i) => { let e = box.querySelector(`[data-i="${i}"]`);
    if (!e) { e = document.createElement('button'); e.className = 'etikett nod'; e.dataset.i = i; e.onclick = () => { if (questOpen(KARTA.r, i)) { KARTA.pan = Math.max(-4, Math.min(4, KARTA.data.noder[i].x)); forberedModal(KARTA.r, i); } else { const j = REGIONS[KARTA.r].quests.findIndex((_, k) => starsOf(KARTA.r, k) === 0); toast(j >= 0 && j < i ? T('Win quest {0} first.', 'Klara uppdrag {0} först.', j + 1) : T('Win the area before first.', 'Klara området innan först.')); } }; box.append(e); }
    const R = KARTA.r, q = REGIONS[R].quests[i], st = starsOf(R, i), open = questOpen(R, i), nasta = open && st === 0;
    const html = `${q.boss ? '\uE013' : i + 1}${mardVunnen(R, i) ? '<span class="mardm">\uE013</span>' : ''}<span class="stj">${st ? '\uE014'.repeat(st) + '\uE015'.repeat(3 - st) : open ? '' : '\uE012'}</span>`;
    if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; }
    e.classList.toggle('boss', !!q.boss); e.classList.toggle('last', !open); e.classList.toggle('nasta', nasta); e.classList.toggle('mardkvar', mardOppen(R) && !mardVunnen(R, i));
    const [x, y] = skarm(p.clone().add(V(0, 0.1, 0)), scen); e.style.left = x.toFixed(0) + 'px'; e.style.top = y.toFixed(0) + 'px'; e.style.transform = ''; });
}
{ let dra = null; const s = $('#scen');
  s.addEventListener('pointerdown', (e) => { if (vy === 'karta') dra = { x: e.clientX, p: KARTA.pan }; });
  addEventListener('pointermove', (e) => { if (dra && vy === 'karta') KARTA.pan = Math.max(-4.5, Math.min(4.5, dra.p - (e.clientX - dra.x) / innerWidth * 9)); });
  addEventListener('pointerup', () => { dra = null; });
  s.addEventListener('click', (e) => { if (vy === 'strid') stridKlick(e); else if (vy === 'borg' && !$('#borg').hidden) borgKlick(e); }); }
function ritaOmraden() {
  $('#omraden').innerHTML = REGIONS.map((r, i) => { const las = i >= SPELBARA || !regionOpen(i); const md = !las && mardOppen(i) && r.quests.some((_, j) => !mardVunnen(i, j)); return `<button aria-pressed="${i === KARTA.r}" data-r="${i}" style="${las ? 'opacity:.55' : ''}">${las ? '\uE012 ' : ''}${L(r.name)}${md ? ' <span class="mardflik">\uE013</span>' : ''}</button>`; }).join('');
  // första gången ett område får mardröm: en rad om det, en gång (4u3)
  for (let r = 0; r < SPELBARA; r++) if (mardOppen(r) && !(S.mardSedd || []).includes(r)) { S.mardSedd = [...(S.mardSedd || []), r]; persist(); setTimeout(() => toast('\uE013 ' + T('Nightmare unlocked in {0}! The red quests can be played again, much harder.', 'Mardröm upplåst i {0}! De röda uppdragen kan spelas igen, mycket svårare.', L(REGIONS[r].name))), 700); break; }
  const o = $('#omraden'), pil = () => { const kvar = o.scrollWidth - o.clientWidth - o.scrollLeft > 8; $('#omrPil').hidden = !kvar; o.classList.toggle('slut', !kvar); };
  o.onscroll = pil; requestAnimationFrame(() => { o.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); pil(); });
  $('#omraden').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; const r = +b.dataset.r;
    if (r >= SPELBARA) return toast(T('This area is coming soon.', 'Det här området kommer snart.'));
    if (!regionOpen(r)) return toast(T('Defeat the boss in {0} first.', 'Besegra bossen i {0} först.', L(REGIONS[r - 1].name)));
    if (r === KARTA.r) return; KARTA.r = r; musik(); byggKartVarld(r); ritaOmraden(); $('#kartNamn').textContent = L(REGIONS[r].name); await synkaKarta(); kartKamera(true); }; }

// ---------- skärmbyten
const SKARMAR = ['titel', 'borg', 'karta', 'hjaltar', 'butik', 'vanner', 'strid'];
// övergången: en kort toning när skärmen byts, och den nya visas först när dess värld är ritad (rapporten 2a3)
let forraSkarm = 'titel';
function tona(pa) { const t = $('#tona'); t.style.transition = pa ? 'opacity .09s' : 'opacity .24s'; t.style.opacity = pa ? 0.55 : 0; }
async function visa(s) {
  const byte = s !== forraSkarm && forraSkarm !== 'titel'; forraSkarm = s; if (byte) { tona(true); await new Promise((ok) => setTimeout(ok, 90)); }
  // lagren och menyn byts först när den nya scenen är byggd, så att ingen bildruta visar fel knappar (4a11)
  const bytLager = () => { for (const k of SKARMAR) $('#' + k).hidden = k !== s; $('#meny').hidden = !['borg', 'karta', 'hjaltar', 'butik', 'vanner'].includes(s); $$('#meny button').forEach((b) => b.setAttribute('aria-current', b.dataset.s === s)); };
  if (s !== 'karta') bytLager();
  stangModal.sedan = null; stangModal(); uppdateraVarden();
  if (s === 'borg' || s === 'hjaltar' || s === 'butik' || s === 'vanner') { if (vy !== 'borg') { vy = 'borg'; borgKamera(true); } }
  if (s === 'borg') { applyYard(); if (S.firstWin) setTimeout(borgTips, 600); if ((S.stats.wins | 0) >= 2 && tipsSett('borgen')) setTimeout(() => { if (!$('#borg').hidden) visaTips('trana'); }, 900); const m = nastaMal(); $('#ctaNamn').textContent = m.namn; $('#bCta').textContent = m.typ === 'jakt' ? T('Bounties', 'Jakter') : T('To the map', 'Till kartan'); }
  if (s === 'karta') { if (vy !== 'karta' && !visa.behall) KARTA.r = vy === 'strid' && BT.q?.kind === 'mardrom' ? BT.q.r : aktuelltOmrade(); visa.behall = false; byggKartVarld(KARTA.r); ritaOmraden(); $('#kartNamn').textContent = L(REGIONS[KARTA.r].name); await synkaKarta(); vy = 'karta'; kartKamera(true); bytLager();
    // Glödtopparna: kameran börjar uppe vid vulkanen och glider ner till kartan, så att områdets kännetecken syns (4a10)
    if (omrNyckel(KARTA.r) === 'glod' && !visa.vulkan) { visa.vulkan = true; KARTA.kam.satt(V(KARTA.pan * 0.85, 9.5, 13), V(1.5, 4.5, -17), 50, 3, true); KARTA.hall = kartT + 1.4; } }
  if (s === 'hjaltar') { ritaHjaltar(); st8('hjaltar_oppnad'); }
  if (s === 'butik') { ritaButik(); st8('butik_oppnad'); st8('butik_oppnad:' + (visa.fran || 'meny')); } visa.fran = null;
  if (s === 'vanner') { ritaVanner(true); st8('vanner_oppnad'); }
  if (s === 'karta') st8('karta_oppnad');
  if (s === 'strid') vy = 'strid';
  passaNamn(); musik(); if (byte) requestAnimationFrame(() => tona(false));
}
// skattkammarens tips: första gången finns en timmes guld i den, så att Hämta ger något (4m6). Visas bara när det finns
// minst 20 guld att hämta (4u4). När tipset är slut lyser Till kartan igen, så att spelaren hittar tillbaka till uppdraget.
function borgTips() { if ($('#borg').hidden || !guideKlar() || guidePagar() || tipsSett('borgen')) return;
  if (treasuryAmount() < 20) { S.treasuryT = Math.min(S.treasuryT, Date.now() - HOUR); persist(); }
  if (treasuryAmount() >= 20) visaTips('borgen'); }
narTipsSlutar((id) => { if (id === 'borgen') { const b = $('#bCta'); b.classList.add('puls'); setTimeout(() => b.classList.remove('puls'), 9000); } });
// musiken: borgen, områdets slinga på kartan och strid eller boss i striden (samma slingor som 1.0)
const OMR_MUSIK = ['meadow', 'forest', 'crypt', 'ember', 'dusk'];
const musik = () => music(vy === 'strid' ? (BT.q?.boss ? 'boss' : 'battle') : vy === 'karta' ? OMR_MUSIK[Math.min(4, KARTA.r)] : 'keep');
{ const forsta = () => { unlock(); musik(); removeEventListener('pointerdown', forsta); }; addEventListener('pointerdown', forsta); }
// ett kort ljud för varje tryck på en knapp
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled && !b.closest('#handling') && !b.dataset.kop) play('tap'); }, true);
// ---------- inställningarna (rapporten 19 dec, 2u2): samma val som i 1.0
const VER3D = '2.1';
const oppnaLank = (u) => { try { const B = window.Capacitor?.Plugins?.Browser; if (B?.open) B.open({ url: u }); else window.open(u, '_blank'); } catch { location.href = u; } };
function instModal() {
  st8('installningar');
  const vx = (pa) => `<span class="vaxel ${pa ? 'pa' : ''}" aria-hidden="true"></span>`;
  const rad = (id, ik, text, hoger = '') => `<button class="instrad" id="${id}"><span class="ik">${ik}</span>${text}${hoger}</button>`;
  modal(`<h2>${T('Settings', 'Inställningar')}</h2>
    ${rad('iMusik', '\uE020', T('Music', 'Musik'), vx(musicOn()))}${rad('iLjud', '\uE01F', T('Sounds', 'Ljud'), vx(soundOn()))}${rad('iNotis', '\uE01D', T('Notifications', 'Notiser'), vx(notisOn()))}
    ${rad('iSprak', '\uE01E', T('Language', 'Språk'), `<span class="v">${langName(LANG)}</span>`)}${rad('iGuide', '\uE021', T('Play the guide again', 'Spela guiden igen'))}
    ${rad('iAterstall', '\uE022', T('Restore purchases', 'Återställ köp'))}${rad('iBetyg', '\uE023', T('Rate Dawnkeep Heroes', 'Betygsätt Dawnkeep Heroes'))}
    ${rad('iFler', '\uE014', T('More games from 8bitcat', 'Fler spel från 8bitcat'))}${rad('iIntegritet', '\uE012', T('Privacy', 'Integritet'))}${rad('iHjalp', '?', T('Support', 'Hjälp'))}
    <p class="dim mitt" style="font-size:12px;margin:10px 0 0">Dawnkeep Heroes ${VER3D}</p>`, (r) => {
    r.querySelector('#iMusik').onclick = () => { setMusic(!musicOn()); instModal(); };
    r.querySelector('#iLjud').onclick = () => { setSfx(!soundOn()); instModal(); };
    r.querySelector('#iNotis').onclick = () => { setNotis(!notisOn()); setTimeout(instModal, 300); };
    r.querySelector('#iSprak').onclick = sprakModal;
    r.querySelector('#iGuide').onclick = async () => { stangModal(); await visa('borg'); startaGuide(); };
    r.querySelector('#iAterstall').onclick = async () => { const n = await restore(); toast(n === 'error' ? T('Could not reach the App Store.', 'Det gick inte att nå App Store.') : n > 0 ? T('Purchases restored.', '{0} köp återställda.', n) : T('No purchases to restore.', 'Inga köp att återställa.')); if (n > 0) efterKop(); };
    r.querySelector('#iBetyg').onclick = () => oppnaLank(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`);
    r.querySelector('#iFler').onclick = flerModal;
    r.querySelector('#iIntegritet').onclick = () => oppnaLank(WEB + 'privacy.html');
    r.querySelector('#iHjalp').onclick = () => oppnaLank(WEB + 'support.html');
  });
}
// «Fler spel från 8bitcat» som i 1.0 (grundreglerna): listan från App Store via flerspel8, appens egna ikoner utan nät
// Fler spel: fyra som liknar Dawnkeep och fyra mest spelade först, små ikoner (100 px) och «Visa alla» (4u10)
const LIKNAR = /hero|guild|lantern|bramble|knight|dungeon|tavern|quest|keep|castle|dragon|rpg/i, MEST = [/jupiter incident lite/i, /pixelcity/i, /santa/i, /smartphone|mobilfabriken/i, /saturn/i];
const mestPlats = (g) => { const i = MEST.findIndex((m) => m.test(g.namn)); return i < 0 ? 99 : i; };
const litenIkon = (u) => String(u || '').replace(/\/\d+x\d+(bb|-\d+)?\.(jpg|png|webp)$/i, '/100x100bb.jpg');
function flerModal(alla) { alla = alla === true;
  if (!alla) st8('flerspel'); loadMore();
  const lista = moreGames(), lik = [...lista.filter((g) => LIKNAR.test(g.namn)), ...lista.filter((g) => !LIKNAR.test(g.namn) && /role|adventure/i.test(g.genre || ''))].slice(0, 4), mest = lista.filter((g) => mestPlats(g) < 99 && !lik.includes(g)).sort((a, b) => mestPlats(a) - mestPlats(b)).slice(0, 4);
  const rad = (g) => `<button class="instrad fler" data-g="${lista.indexOf(g)}"><img src="${litenIkon(g.ikon)}" data-res="img/more/${g.id}.jpg" alt="" loading="lazy" onerror="if(this.dataset.res&&!this.src.endsWith(this.dataset.res)){this.src=this.dataset.res}else{this.style.visibility='hidden'}"><span>${g.namn}</span><span class="v">›</span></button>`;
  const grupp = (rub, l) => (l.length ? `<h3 class="flerrub">${rub}</h3>${l.map(rad).join('')}` : '');
  const html = alla || (!lik.length && !mest.length) ? lista.map(rad).join('')
    : grupp(T('Like Dawnkeep', 'Liknar Dawnkeep'), lik) + grupp(T('Most played', 'Mest spelade'), mest) + `<button class="btn sek bred" id="bFlerAlla" style="margin-top:10px">${T('Show all {0} games', 'Visa alla {0} spel', lista.length)}</button>`;
  modal(`<h2>${T('More games from 8bitcat', 'Fler spel från 8bitcat')}</h2><div class="flerlista">${html}</div>`, (r) => {
    r.querySelector('.flerlista').onclick = (e) => { if (e.target.closest('#bFlerAlla')) { st8('flerspel_alla'); return flerModal(true); } const b = e.target.closest('[data-g]'); if (b) openStore(lista[+b.dataset.g]); };
  });
  // listan från servern kommer efter en stund: rita om om rutan fortfarande är öppen
  if (!flerModal.vantat) { flerModal.vantat = true; setTimeout(() => { flerModal.vantat = false; if (!$('#modal').hidden && $('.flerlista') && moreGames() !== lista) flerModal(alla); }, 1500); }
}
function sprakModal() {
  modal(`<h2>${T('Language', 'Språk')}</h2><div class="sprakval">${LANGS.map(([id, namn]) => `<button class="btn ${id === LANG ? '' : 'sek'}" data-l="${id}">${namn}</button>`).join('')}</div>`, (r) => {
    r.querySelector('.sprakval').onclick = (e) => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === LANG) instModal(); else { st8('sprak_' + b.dataset.l); setLang(b.dataset.l); } };
  });
}
$('#bInst').onclick = instModal;
$('#meny').onclick = (e) => { const b = e.target.closest('button'); if (b) visa(b.dataset.s); };
// nästa mål för knappen i borgen: nästa uppdrag, annars nästa mardröm som inte är vunnen, annars dagens jakt (4u5, 4m16)
// är uppdraget låst tills en hjälte når en nivå är målet dagens jakter så länge det finns några
const jaktKvar = () => { const vj = vinterJakt(); return !!(vj && !vj.done) || bounties().some((b) => !b.done); };
function nastaMal() { const n = nextStory(); if (n && n.r < SPELBARA && !nivaRacker(n.r, n.i) && jaktKvar()) return { typ: 'jakt', namn: '\uE010 ' + T("Today's bounties", 'Dagens jakter') };
  if (n && n.r < SPELBARA) return { typ: 'story', r: n.r, i: n.i, namn: L(REGIONS[n.r].quests[n.i].n) };
  for (let r = 0; r < SPELBARA; r++) if (mardOppen(r)) { const i = REGIONS[r].quests.findIndex((_, j) => !mardVunnen(r, j)); if (i >= 0) return { typ: 'mard', r, i, namn: '\uE013 ' + T('Nightmare: {0}', 'Mardröm: {0}', L(REGIONS[r].quests[i].n)) }; }
  if (jaktKvar()) return { typ: 'jakt', namn: '\uE010 ' + T("Today's bounties", 'Dagens jakter') };
  return { typ: 'inget', namn: n ? T('More areas coming soon!', 'Fler områden kommer snart!') : T('All done for today!', 'Allt klart för i dag!') }; }
$('#bCta').onclick = async () => { const m = nastaMal(); if (m.typ === 'jakt') return jaktModal();
  if (m.typ === 'story' || m.typ === 'mard') { KARTA.r = m.r; visa.behall = true; await visa('karta'); forberedModal(m.r, m.i); return; }
  await visa('karta'); toast(m.namn); };
// guldet flyger: mynt från knappen till guldräknaren, som räknar upp (rapporten 2a1)
function guldFlyg(fran, fore) {
  const mal = $$('.vGuld').find((e) => e.offsetParent && !e.closest('#meny')); if (!fran || !mal) { uppdateraVarden(); return; }
  const a = fran.getBoundingClientRect(), b = mal.getBoundingClientRect(), n = 9;
  for (let i = 0; i < n; i++) { const m = document.createElement('i'); m.className = 'mynt'; m.textContent = '\uE001'; document.body.append(m);
    const x0 = a.left + a.width / 2 + (Math.random() - 0.5) * 30, y0 = a.top + a.height / 2 + (Math.random() - 0.5) * 16, x1 = b.left + 10, y1 = b.top + b.height / 2;
    m.animate([{ transform: `translate(${x0}px,${y0}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x0 + (Math.random() - 0.5) * 60}px,${y0 - 40 - Math.random() * 30}px) scale(1.1)`, opacity: 1, offset: 0.3 }, { transform: `translate(${x1}px,${y1}px) scale(.8)`, opacity: 1 }],
      { duration: 650, delay: i * 45, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'both' }).onfinish = () => m.remove(); }
  const t0 = performance.now() + 450, till = S.gold; const rakna = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 600)), v = fore + (till - fore) * k;
    for (const e of $$('.vGuld')) e.textContent = fmt(v); if (k < 1) requestAnimationFrame(rakna); else { uppdateraVarden(); mal.closest('.pill')?.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 260 }); } };
  requestAnimationFrame(rakna); }
function uppdateraVarden() { $$('.vGuld').forEach((e) => { e.textContent = fmt(S.gold); }); $$('.vFjader').forEach((e) => { e.textContent = S.feathers | 0; }); $('#vStj').textContent = totalStars(); ritaDagrad(); nyheter(); }

// ---------- dagens gåva, dagens uppgifter och jakterna (rapporten 2s2 och 2s3): samma regler och texter som 1.0
const qNamn = (q) => (q.kind === 'vinter' ? '\uE019 ' + T('Winter hunt: {0}', 'Vinterjakt: {0}', L(MONSTERS.frostwolf.n)) : q.kind === 'bounty' ? T('Bounty: {0}', 'Jakt: {0}', L(MONSTERS[q.main].n)) : q.kind === 'mardrom' ? T('Nightmare: {0}', 'Mardröm: {0}', L(q.n)) : L(q.n));
// mardrömsläget (rapporten 2s8): samma uppdrag på nivå +10 med dubbelt guld, när området har tre stjärnor överallt
// vinterhändelsen (rapporten 2s9): snö på borgen och kartan i två veckor, Frostvargen och en vinterjakt om dagen
const VINTER = ['2026-12-19', '2027-01-02'], vinterAktiv = () => { const d = today(); return d >= VINTER[0] && d <= VINTER[1]; };
function vinterJakt() { if (!vinterAktiv() || !S.firstWin) return null; const r = aktuelltOmrade();
  const pool = BOUNTY_POOL[r], bas = MONSTERS[pool[2]], lvl = REGIONS[r].quests[Math.min(REGIONS[r].quests.length - 1, Math.max(0, questsDone(r) - 1))].lvl;
  MONSTERS.frostwolf = { ...bas, n: ['Frost Wolf', 'Frostvarg'], art: 'wolf', hp: Math.round(bas.hp * 1.8), atk: Math.round(bas.atk * 1.15), gold: bas.gold * 2, xp: Math.round(bas.xp * 1.5), weak: ['fire'], res: ['frost'], boss: false };
  return { kind: 'vinter', r, lvl, main: 'frostwolf', client: 0, waves: [[pool[0], pool[1]], [pool[0], 'frostwolf', pool[1]]], par: 14, gold: Math.round(goldT(lvl) * 1.6 * faktor('guld', 'jakt', r)), done: S.vinter === today(), n: ['Winter hunt', 'Vinterjakt'] }; }
const SNO = new Map();
// runda flingor i stället för fyrkanter (4a8)
let flingT = null; const flingTex = () => { if (flingT) return flingT; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ffffffd0'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill(); flingT = new THREE.CanvasTexture(c); return flingT; };
function lagSno(W, [x0, x1, z0, z1], h = 12, n = 700, size = 0.09) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = x0 + Math.random() * (x1 - x0); p[i * 3 + 1] = Math.random() * h; p[i * 3 + 2] = z0 + Math.random() * (z1 - z0); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: size * 1.15, map: flingTex(), alphaTest: 0.1, transparent: true, opacity: 0.95, depthWrite: false }));
  W.scene.add(m); SNO.set(W, { m, h, t: 0 }); }
// stämningen i striden: snö under vinterjakten (4a8) och mardrömmens mörka, röda ljus (4a9)
function stridStamning(q) { const W = S3.varld(); if (!W?.hemi) return; const sc = W.scene;
  if (!W.ursprung) W.ursprung = { hemi: W.hemi.intensity, sun: W.sun.intensity, rim: W.rim.intensity, sunF: W.sun.color.clone(), hemiF: W.hemi.color.clone(), fog: sc.fog ? [sc.fog.color.clone(), sc.fog.near, sc.fog.far] : null, bg: sc.background };
  const o = W.ursprung, mard = q.kind === 'mardrom';
  W.hemi.intensity = o.hemi * (mard ? 0.6 : 1); W.sun.intensity = o.sun * (mard ? 0.6 : 1); W.rim.intensity = o.rim * (mard ? 1.6 : 1);
  W.sun.color.copy(mard ? new THREE.Color('#ffb0a4') : o.sunF); W.hemi.color.copy(mard ? new THREE.Color('#b88a98') : o.hemiF); W.rim.color.set(mard ? '#ff3a4a' : '#a8c8ff');
  sc.fog = mard ? new THREE.Fog('#3a0812', 9, 34) : o.fog ? new THREE.Fog(...o.fog) : null; sc.background = mard ? new THREE.Color('#2a0610') : o.bg;
  // träningsarenan står på borgens övningsgård: gården, tunnor och höbalar runt slagfältet (4a12)
  if (q.kind === 'ovning' && !W.gard) { W.gard = new THREE.Group(); for (const [n, x, z, r, sk] of [['m_borg_yard', 0.6, -6.5, 0, 1.25], ['m_borg_hobal', -5.2, -2.6, 0.4, 1], ['m_borg_tunna', 5.6, -2.2, 0, 1], ['m_borg_tunna', 6.2, -1.2, 0.6, 1], ['m_borg_hobal', -6, 1.6, -0.3, 1], ['m_borg_stand', -3.6, -5.2, 0.3, 1]]) { const o = prop(n); if (!o) continue; o.position.set(x, 0, z); o.rotation.y = r; o.scale.multiplyScalar(sk); W.gard.add(o); } sc.add(W.gard); }
  if (W.gard) W.gard.visible = q.kind === 'ovning';
  if (q.kind === 'vinter' && !SNO.get(W)) lagSno(W, [-12, 12, -10, 10], 12, 650, 0.15); if (SNO.get(W)) SNO.get(W).m.visible = q.kind === 'vinter'; }
function snoSteg(W, dt) { const o = SNO.get(W); if (!o) return; o.t += dt; const a = o.m.geometry.attributes.position, p = a.array;
  for (let i = 0; i < p.length; i += 3) { p[i + 1] -= dt * (0.7 + (i % 7) * 0.08); p[i] += Math.sin(o.t * 0.8 + i) * dt * 0.15; if (p[i + 1] < 0) p[i + 1] = o.h; } a.needsUpdate = true; }
const MARD_NIVA = 10, mardOppen = (r) => REGIONS[r].quests.every((_, j) => starsOf(r, j) >= 3), mardVunnen = (r, i) => !!S.mard?.[r]?.[i];
// mardrömmens nivå följer gruppen: gruppens nivå + 3, men aldrig över uppdraget + 10 eller under uppdraget + 3 (4m14).
// Förut var Skymningstornets mardröm nivå 35–40 med nivåtaket 30, och gick inte att vinna.
const gruppNiva = () => { const p = S.party.map(heroById).filter(Boolean); return p.length ? Math.round(p.reduce((a, h) => a + h.lvl, 0) / p.length) : 1; };
const mardNiva = (r, i) => { const l = REGIONS[r].quests[i].lvl; return Math.max(l + 3, Math.min(l + MARD_NIVA, gruppNiva() + 3)); };
const mardUppdrag = (r, i) => { const q = storyQuest(r, i); return { ...q, kind: 'mardrom', lvl: mardNiva(r, i), scale: 2.2 }; };
function ritaDagrad() { const g = $('#bGava'); if (!g) return; const dl = dailyLeft(), vj = vinterJakt(), jl = bounties().filter((b) => !b.done).length + (vj && !vj.done ? 1 : 0);
  g.classList.toggle('lyser', giftReady()); g.querySelector('.prick').hidden = !giftReady();
  $('#bUppg .rakn').textContent = dl ? dl : '\uE016'; $('#bUppg').classList.toggle('klar', !dl);
  $('#bJakt .rakn').textContent = jl; $('#bJakt').hidden = !bounties().length && !vj; $('#bJakt').classList.toggle('vinter', !!vj);
  $('#dagrad').style.setProperty('--n', $('#bJakt').hidden ? 2 : 3); }
// rubriken i toppraden krymper i stället för att klippas (rapporten 4u6)
function passaNamn() { for (const e of $$('.topp .namn')) { if (!e.offsetParent) continue; e.style.fontSize = ''; let f = Math.round(parseFloat(getComputedStyle(e).fontSize)); while (e.scrollWidth > e.clientWidth + 1 && f > 11) { f -= 1; e.style.fontSize = f + 'px'; } } }
// en rad när en uppgift blir klar (state.js lägger dem i pending)
function nyheter() { while (pending.length) { const n = pending.shift();
  if (n.t === 'daily') { toast(T('Daily task done: {0} (+{1} gold)', 'Dagens uppgift klar: {0} (+{1} guld)', L(DAILY[n.k].t), n.gold)); st8('daglig'); }
  if (n.t === 'dailyAll') { toast(T('All three daily tasks done! +{0} gold', 'Alla tre dagens uppgifter klara! +{0} guld', n.gold)); st8('daglig_alla'); } } }
function gavaModal(res) { const sn = streakNow(), dag = res ? (S.gift.i - 1) % 7 : S.gift.i % 7;
  const kort = GIFTS.map((g, i) => { const tagen = i < dag || (res && i === dag);
    return `<div class="gkort${i === dag ? ' idag' : ''}${tagen ? ' tagen' : ''}"><small>${i + 1}</small><i>${g.chest ? '\uE01B' : g.feather ? '\uE002' : '\uE001'}</i><b>${g.gold ? fmt(g.gold) : '×' + (g.feather || g.chest)}</b>${tagen && i !== dag ? '<em>\uE016</em>' : ''}</div>`; }).join('');
  const msg = sn >= 2 ? T('{0} days played: +{1}% gold on the gift!', '{0} dagar spelade: +{1} % guld på gåvan!', sn, Math.min(100, sn * 10)) : T('A new card every day. Miss a day and you just continue where you were.', 'Ett nytt kort varje dag. Missar du en dag fortsätter du bara där du var.');
  const fick = res ? [res.gold ? `+${fmt(res.gold + res.bonus)} ${T('gold', 'guld')}` : '', res.feather ? T('+{0} Dawn Feather', '+{0} gryningsfjäder', res.feather) : '', ...(res.items || []).map(foremalNamn)].filter(Boolean).join(' · ') : '';
  modal(`<h2 class="mitt" style="color:var(--guld)">\uE00E ${T('Daily gift', 'Dagens gåva')}</h2><div class="gkortrad">${kort}</div><p class="mitt dim" style="font-size:13.5px">${msg}</p>${fick ? `<p class="mitt" style="color:#8ee08a;font-weight:800;font-size:16px">${fick}</p>` : ''}`,
    (r) => { const b = r.querySelector('#bOppna'); if (b) b.onclick = () => { const fore = S.gold, x = takeGift(); if (!x) return stangModal(); b.disabled = true; play('oppna'); st8('gava'); st8('gava_dag' + ((S.gift.i - 1) % 7 + 1));
      // kortet vänds, kistan skakar och guldet flyger till räknaren (rapporten 4a7)
      const k = r.querySelector('.gkort.idag'); k?.classList.add('vand'); setTimeout(() => { play('coins'); gavaModal(x); const ny = $('#modal .gkort.idag'); if (ny) { ny.classList.add('fick'); if (x.gold) guldFlyg(ny, fore); else uppdateraVarden(); } else uppdateraVarden(); }, 650); }; const t = r.querySelector('#bTack'); if (t) t.onclick = stangModal; },
    `<div class="knapprad">${res ? `<button class="btn" id="bTack">${T('Thank you!', 'Tack!')}</button>` : giftReady() ? `<button class="btn" id="bOppna">\uE00E ${T('Open the gift', 'Öppna gåvan')}</button>` : `<button class="btn" disabled>${T('Come back tomorrow', 'Kom tillbaka i morgon')}</button>`}</div>`);
  st8('ruta_gift'); }
function uppgiftModal() { const list = dailyList(), d = S.daily;
  const rader = list.map((k) => { const klar = d.done.includes(k), n = DAILY[k].n, pr = Math.min(n, d.prog[k] | 0);
    return `<div class="rad uppg${klar ? ' klar' : ''}"><i class="ui">${klar ? '\uE016' : '\uE00F'}</i><div class="f"><b>${L(DAILY[k].t)}</b><div class="matare"><span style="width:${Math.round(pr / n * 100)}%"></span></div></div><small class="uppt">${pr}/${n}<br><span style="color:var(--guld)">\uE001 ${DAILY_GOLD}</span></small></div>`; }).join('');
  modal(`<h2 class="mitt" style="color:var(--guld)">\uE00F ${T('Daily tasks', 'Dagens uppgifter')}</h2><p class="mitt dim" style="font-size:13.5px">${T('Three new tasks every day: {0} gold each, and {1} more for all three.', 'Tre nya uppgifter varje dag: {0} guld var, och {1} till för alla tre.', DAILY_GOLD, DAILY_BONUS)}</p>${rader}
    <p class="mitt" style="font-size:13.5px;${d.bonus ? 'color:#8ee08a;font-weight:800' : 'color:var(--dim)'}">${d.bonus ? T('All three done today. See you tomorrow!', 'Alla tre klara i dag. Vi ses i morgon!') : T('New tasks at midnight.', 'Nya uppgifter vid midnatt.')}</p>`,
    (r) => { r.querySelector('#bOk').onclick = stangModal; }, `<div class="knapprad"><button class="btn" id="bOk">OK</button></div>`);
  st8('ruta_daily'); }
function jaktModal() { const list = bounties(), vj = vinterJakt();
  const vrad = vj ? `<div class="rad vinterrad${vj.done ? ' klar' : ''}">${mportratt('wolf')}<div class="f"><b>\uE019 ${T('Winter hunt: {0}', 'Vinterjakt: {0}', L(MONSTERS.frostwolf.n))}</b><small>${T('One a day until {0}. Extra reward: a Dawn Feather.', 'En om dagen till {0}. Extra belöning: en gryningsfjäder.', new Date(VINTER[1] + 'T12:00').toLocaleDateString(LANG, { month: 'long', day: 'numeric' }))}</small></div>${vj.done ? '<b style="color:#8ee08a;font-size:20px">\uE016</b>' : `<button class="btn liten" id="bVinter">\uE001 ${fmt(vj.gold)}</button>`}</div>` : '';
  const rader = list.length ? list.map((b, i) => `<div class="rad${b.done ? ' klar' : ''}">${mportratt(b.main)}<div class="f"><b>${qNamn(b)}</b><small>${T('For {0} · {1}', 'Åt {0} · {1}', L(CLIENTS[b.client]), T('Level {0}', 'Nivå {0}', b.lvl))}</small></div>${b.done ? '<b style="color:#8ee08a;font-size:20px">\uE016</b>' : `<button class="btn liten" data-j="${i}">\uE001 ${fmt(b.gold)}</button>`}</div>`).join('')
    : `<p class="mitt dim">${T('Win your first quest and the townsfolk will pin bounties here every day.', 'Vinn ditt första uppdrag så sätter stadsborna upp jakter här varje dag.')}</p>`;
  modal(`<h2 class="mitt" style="color:var(--guld)">\uE010 ${T("Today's bounties", 'Dagens jakter')}</h2>${vrad}${rader}`, (r) => {
    const bv = r.querySelector('#bVinter'); if (bv) bv.onclick = () => { st8('vinterjakt_vald'); forberedModal(vj.r, null, vj); };
    r.querySelectorAll('[data-j]').forEach((b) => { b.onclick = () => { const q = { ...list[+b.dataset.j], scale: 1 }; st8('jakt_vald'); forberedModal(q.r, null, q); }; }); });
  st8('ruta_jakt'); }
// ---------- vänner med borgkod (rapporten 2s4): samma server och texter som 1.0 (js/vanner.js)
// Brann ansluter efter bossen i det sista spelbara området (rapporten 2s7). Den som redan vunnit den får honom när spelet startar.
const sistaBoss = () => { const r = SPELBARA - 1, i = REGIONS[r].quests.findIndex((q) => q.boss); return i >= 0 ? [r, i] : null; };
function brannBelöning(r) { const sb = sistaBoss(); if (!sb || heroOfClass('bastion') || !BT.q.boss || BT.q.r !== sb[0]) return; const h = addHero('bastion', Math.max(1, topLevel() - 1)); if (!r.newHero) r.newHero = h.id; else r.brann = h.id; st8('ny_hjalte_brann'); }
function brannVidStart() { const sb = sistaBoss(); if (!sb || heroOfClass('bastion') || !(starsOf(sb[0], sb[1]) > 0)) return; addHero('bastion', Math.max(1, topLevel() - 1)); brannVidStart.ny = true; }
// Brann får en egen ruta med helbild, även för den som redan hade klarat sista bossen (4m15)
function brannModal() { brannVidStart.ny = false; st8('brann_ruta'); play('levelup');
  modal(`<div class="panel" style="padding:0;overflow:hidden;margin:0 0 8px"><img src="${helbild('bastion')}" alt="" style="width:100%;max-height:300px;object-fit:cover;object-position:50% 20%;display:block"></div><h2 class="mitt" style="color:var(--guld)">${T('{0} joins your keep!', '{0} ansluter till borgen!', 'Brann')}</h2><p class="mitt dim">${L(CLASSES.bastion.name)}: ${L(CLASSES.bastion.trait)}</p>`,
    (r) => { r.querySelector('#bBrann').onclick = () => { stangModal(); visa('hjaltar'); }; }, `<div class="knapprad"><button class="btn" id="bBrann">${T('See the heroes', 'Se hjältarna')}</button></div>`); }
let vanLista = null;
// dagens resultat till vännernas lista, som i 1.0
const rapporteraDag = () => { try { vanner.rapportera({ dag: today(), stjarnor: Math.min(99, S.stats.today.d === today() ? S.stats.today.n : 0), tips: 0, ledtradar: S.stats.wins, streak: streakNow(), rang: totalStars() }); } catch { /* inget nät */ } };
// utan nät: en tydlig rad och Försök igen i stället för prickar och en tyst knapp (4u8, 4m7)
let vanFel = false;
function ritaVanner(hamta) { const kod = vanner.kod(); $('#minKod').textContent = kod ? kod.slice(0, 3) + ' ' + kod.slice(3) : '· · ·'; $('#mittNamn').textContent = kod ? nick() : T('The code comes when you are online', 'Koden kommer när du är uppkopplad');
  $('#bBjud').disabled = !kod; $('#bBjud').style.opacity = kod ? '' : '.5';
  const list = vanLista || vanner.cachad()?.vanner || [];
  const felRad = vanFel ? `<div class="panel mitt" style="margin-top:10px"><b>\uE028 ${T('No connection right now', 'Ingen kontakt just nu')}</b><p class="dim" style="font-size:13px;margin:4px 0 8px">${T('Your friends show up when you are online again.', 'Dina vänner syns när du är uppkopplad igen.')}</p><button class="btn liten" id="bVanIgen">${T('Try again', 'Försök igen')}</button></div>` : '';
  $('#vanLista').innerHTML = list.length ? felRad + list.map((f) => `<div class="rad van"><span class="prick2${f.inne ? ' inne' : ''}"></span><div class="f"><b>${(f.namn || '?').replace(/[<>&]/g, '')}</b><small>${T('{0} stars', '{0} stjärnor', f.rang | 0)}${f.streak ? ` · ${f.streak} ${T('days played', 'dagar spelade')}` : ''}</small></div>${f.stjarnor ? `<small style="font-weight:800">\uE005 ${T('{0} today', '{0} i dag', f.stjarnor)}</small>` : ''}</div>`).join('')
    : vanFel ? felRad
    : `<p class="mitt dim" style="font-size:14px">${hamta && !vanLista ? T('Looking for your friends …', 'Letar efter dina vänner …') : T('No friends yet. Share your code and see how far your friends have come and how many quests they won today.', 'Inga vänner än. Dela din kod och se hur långt dina vänner har kommit och hur många uppdrag de vann i dag.')}</p>`;
  const ig = $('#bVanIgen'); if (ig) ig.onclick = () => { ig.disabled = true; ritaVanner(true); };
  if (hamta) { tellServer(); (async () => { try { if (!vanner.kod()) await vanner.reg(); const l = await vanner.lista(today()); vanLista = l?.vanner || vanLista || []; vanFel = !l || !!l.cachad; } catch { vanFel = true; } if (vanFel) st8('vanner_utan_nat'); if (!$('#vanner').hidden) ritaVanner(false); })(); } }
$('#bBjud').onclick = async () => { const k = vanner.kod() || (await vanner.reg())?.kod; if (!k) return toast(T('No connection to the server right now.', 'Ingen kontakt med servern just nu.')); st8('bjud_in'); ritaVanner(false); await shareGame(k); };
$('#bLaggTill').onclick = () => { $('#kodRuta').hidden = false; $('#bLaggTill').hidden = true; $('#kodIn').value = ''; $('#kodIn').focus(); };
$('#bKodAvbryt').onclick = () => { $('#kodRuta').hidden = true; $('#bLaggTill').hidden = false; };
$('#bKodOk').onclick = async () => { const b = $('#bKodOk'); b.disabled = true; const res = await vanner.laggTill($('#kodIn').value); b.disabled = false;
  if (res?.ok) { vanLista = res.vanner || vanLista; play('coins'); toast(T('Friend added!', 'Vän tillagd!')); st8('kompis'); $('#bKodAvbryt').click(); ritaVanner(false); }
  else { play('debuff'); toast(res?.fel === 'kod' ? T('No keep has that code.', 'Ingen borg har den koden.') : res?.fel === 'egen' ? T('That is your own code.', 'Det är din egen kod.') : T('Could not reach the server.', 'Kunde inte nå servern.')); } };
// en inbjudningslänk (dawnkeep://v/123456) som öppnar appen lägger till vännen direkt
try { window.Capacitor?.Plugins?.App?.addListener?.('appUrlOpen', async (e) => { const k = vanner.kodUrLank?.(e?.url || ''); if (!k) return; const res = await vanner.laggTill(k); if (res?.ok) { vanLista = res.vanner || vanLista; toast(T('Friend added!', 'Vän tillagd!')); if (vy !== 'strid') visa('vanner'); } }); } catch { /* webben */ }
$('#bGava').onclick = () => gavaModal(); $('#bUppg').onclick = uppgiftModal; $('#bJakt').onclick = jaktModal;

// ---------- modaler
// rutan: krysset och foten (knapparna) sitter fast, innehållet rullar (rapporten 2u7)
function modal(html, setup, fot = '') { if ($('#modal').hidden) play('oppna'); const m = $('#modal'), r = m.querySelector('.ruta'); r.innerHTML = `<button class="stang" aria-label="${T('Close', 'Stäng')}">\uE017</button><div class="inne">${html}</div>${fot ? `<div class="fot">${fot}</div>` : ''}`; m.hidden = false; r.querySelector('.stang').onclick = stangModal; m.onclick = (e) => { if (e.target === m) stangModal(); }; setup?.(r); r.querySelector('.inne').scrollTop = 0; }
function stangModal() { if (!$('#modal').hidden) play('stang'); $('#modal').hidden = true; const f = stangModal.sedan; stangModal.sedan = null; if (f && !$('#karta').hidden) setTimeout(() => { if ($('#modal').hidden && !$('#karta').hidden) f(); }, 250); }

// ---------- smedjan som i 1.0.1 (rapporten 2u6): det bästa först, vad som ändras och för vem, dubbletter ihop, det onyttiga
// nedtonat och «Köp det bästa åt alla»
const STATN = { hp: ['HP', 'Hälsa'], mp: ['MP', 'MP'], atk: ['Attack', 'Anfall'], def: ['Defense', 'Försvar'], mag: ['Magic', 'Magi'], spd: ['Speed', 'Snabbhet'], gold: ['Gold', 'Guld'], burst: ['Dawnburst', 'Superslag'] };
function skillnad(d) { const x = d.to - d.from, sg = x > 0 ? '+' : x < 0 ? '−' : '±', n = L(STATN[d.st] || ['', '']);
  return d.st === 'gold' || d.st === 'burst' ? `${n} ${sg}${Math.abs(x)} %` : `${n} ${fmt(d.from)} → ${fmt(d.to)} (${sg}${Math.abs(x)})`; }
function smedjePlan() { const best = new Map();
  for (const id of forgeList()) { const b = bestUser(id); if (!b) continue; const k = b.h.id + ':' + itemInfo(id).slot, o = best.get(k); if (!o || b.d.to - b.d.from > o.gain) best.set(k, { id, h: b.h, gain: b.d.to - b.d.from }); }
  const list = [...best.values()]; return { list, cost: list.reduce((a, x) => a + itemPrice(x.id), 0) }; }
function smedjan() {
  const lista = forgeList(); if (!lista.length) return `<p class="dim">${T('Sold out until tomorrow.', 'Slutsålt till i morgon.')}</p>`;
  const antal = {}; for (const id of lista) antal[id] = (antal[id] || 0) + 1;
  const rader = Object.keys(antal).map((id) => ({ id, b: bestUser(id), vem: S.heroes.filter((h) => canWear(h, id)) }))
    .sort((x, y) => (y.b ? y.b.d.to - y.b.d.from : -1) - (x.b ? x.b.d.to - x.b.d.from : -1));
  const plan = smedjePlan();
  return `<p class="dim" style="font-size:13px;margin:0 0 4px">${T('New wares every day. Level up the Forge for better ones.', 'Nya varor varje dag. Bygg ut smedjan för bättre.')}</p>`
    + rader.map(({ id, b, vem }) => `<div class="rad" style="${b ? '' : 'opacity:.5'}"><div class="f"><b>${foremalNamn(id)}${antal[id] > 1 ? ` <span class="tagg">×${antal[id]}</span>` : ''}</b><small style="${b ? 'color:#8ee08a;font-weight:800' : ''}">${b ? `${b.h.name} · ${skillnad(b.d)}` : vem.length ? T('Worse than what they have', 'Sämre än det de har') : T('Nobody can use it yet', 'Ingen kan använda den än')}</small></div><button class="btn liten ${b ? '' : 'sek'}" data-kop="${id}" ${S.gold >= itemPrice(id) ? '' : 'disabled'}>${fmt(itemPrice(id))} \uE001</button></div>`).join('')
    + (plan.list.length > 1 ? `<div class="knapprad"><button class="btn sek" id="bAlla" ${S.gold >= plan.cost ? '' : 'disabled'}>${T('Buy the best for everyone', 'Köp det bästa åt alla')} · ${fmt(plan.cost)} \uE001</button></div>` : '');
}
function byggnadModal(k) {
  st8(k === 'forge' ? 'ruta_forge' : 'ruta_building');
  const B = BUILDINGS[k], niva = bLvl(k), kost = upCost(k);
  let extra = '';
  if (k === 'treasury') extra = `<div class="rad"><div class="f"><b>${T('{0} gold to collect', '{0} guld att hämta', fmt(treasuryAmount()))}</b><small>${T('{0} gold an hour, holds {1} hours', '{0} guld i timmen, fylls på {1} timmar', fmt(treasuryRate()), Math.round(treasuryCap() / HOUR))}</small></div><button class="btn liten" id="bHamta" ${treasuryAmount() > 0 ? '' : 'disabled'}>${T('Collect', 'Hämta')}</button></div>`;
  if (k === 'treasury' && S.firstWin && hasProduct('treasury') && !kop.own.treasury && !kop.own.crown) extra += /* aldrig ett köp före första segern */ `<div class="rad"><span class="mport" style="border-color:var(--kant)">\uE01C</span><div class="f"><b>${T('Royal Treasury', 'Dubbel skattkammare')}</b><small>${T('With it: {0} gold an hour, and double gold from every battle.', 'Med den: {0} guld i timmen, och dubbelt guld från varje strid.', fmt(treasuryRate() * 2))}</small></div><button class="btn liten" id="bDubbel" ${canBuy() ? '' : 'disabled'}>${priceText('treasury')}</button></div>`;
  if (k === 'chapel') extra = `<div class="rad"><div class="f"><b>${T('For every quest', 'Till varje uppdrag')}</b><small>${T('{0} potions and {1} ethers in every battle', '{0} läkedrycker och {1} etrar', potions(), ethers())}</small></div></div>`;
  // uppvaknandet: nivåtaket 30 → 40 för alla hjältar, i kapellet nivå 3 när någon har nått nivå 30 (rapporten 4s7)
  const VAKNA_PRIS = BAL.vaknaPris;
  if (k === 'chapel') extra += S.vakna ? `<div class="rad"><span class="mport" style="border-color:var(--guld)">\uE004</span><div class="f"><b>${T('Awakened', 'Uppvaknad')}</b><small>${T('Your heroes can reach level 40.', 'Hjältarna kan nå nivå 40.')}</small></div></div>`
    : `<div class="rad"><span class="mport" style="border-color:var(--guld)">\uE004</span><div class="f"><b>${T('Awakening', 'Uppvaknande')}</b><small>${topLevel() < 30 || niva < BAL.vaknaKapell ? T('Raises the level cap from 30 to 40. Needs a hero at level 30 and the Chapel at level 3.', 'Höjer nivåtaket från 30 till 40. Kräver en hjälte på nivå 30 och kapellet på nivå 3.') : T('Raises the level cap from 30 to 40 for every hero.', 'Höjer nivåtaket från 30 till 40 för alla hjältar.')}</small></div><button class="btn liten" id="bVakna" ${topLevel() >= 30 && niva >= BAL.vaknaKapell && S.gold >= VAKNA_PRIS ? '' : 'disabled'}>\uE001 ${fmt(VAKNA_PRIS)}</button></div>`;
  if (k === 'yard') extra = `<div class="rad"><div class="f"><b>${T('{0} XP an hour', '{0} erfarenhet i timmen', BUILDINGS.yard.xp[niva - 1])}</b><small>${T('for heroes below your strongest hero', 'till hjältar under din starkaste hjälte')}</small></div></div>`
    + `<div class="rad"><span class="mport" style="border-color:var(--kant)">\uE005</span><div class="f"><b>${T('Training arena', 'Träningsarenan')}</b><small>${T('Try every skill and the Dawnburst for free. No rewards and no risk.', 'Prova alla förmågor och superslaget gratis. Ingen belöning och ingen risk.')}</small></div><button class="btn liten" id="bTrana">${T('Train', 'Träna')}</button></div>`
    + (kanLanaAurelia() ? `<div class="rad"><img class="portr" src="${portratt('sunlancer')}" alt=""><div class="f"><b>${T('Try Aurelia', 'Prova Aurelia')}</b><small>${T('Borrow the Sunlancer for one battle in the arena.', 'Låna sollansiären för en strid i arenan.')}</small></div><button class="btn liten sek" id="bProvaAur">${T('Try', 'Prova')}</button></div>` : '');
  if (k === 'forge') extra = smedjan();
  // «Saknar guld»: hur mycket som fattas, när skattkammaren har det med och utan Dubbel skattkammare, och köpet (4p6)
  const fattas = kost != null && S.gold < kost ? kost - S.gold : 0;
  if (fattas) { const kvar = Math.max(0, fattas - treasuryAmount()), h1 = Math.max(1, Math.ceil(kvar / treasuryRate())), dubbelKan = S.firstWin && hasProduct('treasury') && !kop.own.treasury && !kop.own.crown, h2 = Math.max(1, Math.ceil(kvar / (treasuryRate() * 2)));
    extra += `<div class="rad saknar"><span class="mport" style="border-color:#e8a03a">\uE001</span><div class="f"><b>${T('{0} gold short', 'Saknar {0} guld', fmt(fattas))}</b><small>${dubbelKan ? T('The Treasury has it in about {0} h, or {1} h with {2}.', 'Skattkammaren har det om ungefär {0} h, eller {1} h med {2}.', h1, h2, pnamn('treasury')) : T('The Treasury has it in about {0} h.', 'Skattkammaren har det om ungefär {0} h.', h1)}</small></div>${dubbelKan && k !== 'treasury' ? `<button class="btn liten" id="bDubbel" ${canBuy() ? '' : 'disabled'}>\uE01C ${priceText('treasury')}</button>` : ''}</div>`;
    st8('saknar_guld_' + k); }
  modal(`<h2>${L(B.n)}</h2><p class="dim" style="margin:4px 0 8px">${T('Level {0}', 'Nivå {0}', niva)} · ${L(B.d)}</p>${extra}`, (r) => {
    r.querySelector('#bUpp').onclick = () => { if (upgrade(k)) { play('levelup'); stangModal(); byggUtEffekt(k); st8('bygg_' + k + '_' + bLvl(k)); toast(T('{0} is now level {1}!', '{0} är nu nivå {1}!', L(B.n), bLvl(k))); uppdateraVarden(); } };
    const db = r.querySelector('#bDubbel'); if (db) db.onclick = async () => { db.disabled = true; const x = await buy('treasury'); if (x === 'ok') { toast(T('Thank you! {0} is yours.', 'Tack! {0} är ditt.', pnamn('treasury'))); efterKop(); } else if (x === 'pending') toast(T('Waiting for approval.', 'Köpet väntar på godkännande.')); else if (x === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); byggnadModal(k); };
    const tr = r.querySelector('#bTrana'); if (tr) tr.onclick = () => { stangModal(); traning(); };
    const vk = r.querySelector('#bVakna'); if (vk) vk.onclick = () => { if (S.gold < VAKNA_PRIS || S.vakna) return; S.gold -= VAKNA_PRIS; S.vakna = Date.now(); for (const h of S.heroes) if (h.lvl >= 30) h.xp = 0; persist(); play('levelup'); st8('uppvaknande'); byggUtEffekt('chapel'); toast(T('Awakened! Your heroes can now reach level 40.', 'Uppvaknad! Hjältarna kan nu nå nivå 40.')); uppdateraVarden(); byggnadModal(k); };
    const pa = r.querySelector('#bProvaAur'); if (pa) pa.onclick = () => { stangModal(); traning(true); };
    const h = r.querySelector('#bHamta'); if (h) h.onclick = () => { const fore = S.gold, g = collectTreasury(); play('coins'); st8('skattkammare_tomd'); toast(T('+{0} gold', '+{0} guld', fmt(g))); guldFlyg(h, fore); if (guidePagar()) setTimeout(stangModal, 500); else setTimeout(() => byggnadModal(k), 0); };
    // köpet tas på direkt av den som får mest nytta (som i 1.0.1, rapporten 2m5)
    r.querySelectorAll('[data-kop]').forEach((b) => { b.onclick = () => { const id = b.dataset.kop, bu = bestUser(id); if (!buyItem(id)) return; st8('smedja_kop');
      if (bu && equip(bu.h, id)) { play('equip'); } if (bu && bu.h.gear[itemInfo(id).slot] === id) toast(T('{0} put on {1}.', '{0} tog på {1}.', bu.h.name, foremalNamn(id))); else toast(T('In the bag.', 'I packningen.')); persist(); uppdateraVarden(); byggnadModal(k); }; });
    const alla = r.querySelector('#bAlla'); if (alla) alla.onclick = () => { let n = 0; for (const x of smedjePlan().list) { if (S.gold < itemPrice(x.id)) break; if (buyItem(x.id) && equip(x.h, x.id)) n++; }
      persist(); if (n) st8('smedja_alla'); if (n) toast(T('{0} heroes got new gear.', '{0} hjältar fick ny utrustning.', n)); uppdateraVarden(); byggnadModal(k); };
  }, `<div class="knapprad"><button class="btn" id="bUpp" ${kost != null && S.gold >= kost ? '' : 'disabled'}>${kost == null ? T('Highest level!', 'Högsta nivån') : T('Upgrade to level {0} · {1} gold', 'Bygg ut till nivå {0} · {1} guld', niva + 1, fmt(kost))}</button></div>`);
}

// ⚡ Klara direkt: ett uppdrag med tre stjärnor ger sin belöning utan strid, högst 10 gånger om dagen. Räknas inte till
// dagens uppgifter (rapporten 4s1).
const DIREKT_MAX = BAL.direktPerDag;
const direktKvar = () => DIREKT_MAX - (S.direkt?.d === today() ? S.direkt.n : 0);
function klaraDirekt(r, i, knapp) { if (direktKvar() <= 0) return; const q = storyQuest(r, i), fore = S.gold;
  S.direkt = { d: today(), n: (S.direkt?.d === today() ? S.direkt.n : 0) + 1 };
  const res = winRewards({ q, kills: q.waves.flat(), stars: 3, turns: q.par, stolen: 0, party: S.party.slice(0, 3), direkt: true }); persist(); st8('klara_direkt'); play('coins');
  guldFlyg(knapp, fore); toast(`\uE024 ${T('+{0} gold', '+{0} guld', fmt(res.gold))} · ${T('+{0} XP', '+{0} erfarenhet', fmt(res.xp))}${res.ups.length ? ' · ' + res.ups.map((x) => T('{0} reaches level {1}!', '{0} når nivå {1}!', heroById(x.id).name, x.to)).join(' ') : ''}`);
  setTimeout(() => { if (!$('#modal').hidden) forberedModal(r, i); }, 50); }
function forberedModal(r, i, jakt) {
  const q = jakt || REGIONS[r].quests[i], st = jakt ? 0 : starsOf(r, i), mard = !jakt && mardOppen(r), last = !jakt && !nivaRacker(r, i);
  const vagor = q.waves.map((w, k) => { const c = {}; w.forEach((m) => { c[m] = (c[m] || 0) + 1; });
    return `<div class="rad">${Object.keys(c).map((m) => mportratt(m)).join('')}<div class="f"><b>${T('Wave {0}', 'Våg {0}', k + 1)}: ${Object.entries(c).map(([m, n]) => `${L(MONSTERS[m].n)}${n > 1 ? ` ×${n}` : ''}`).join(', ')}</b><small>${Object.keys(c).map((m) => (MONSTERS[m].weak || []).map((e) => `<span class="tagg svag">${T('WEAK', 'SVAG')}: ${elNamn(e)}</span>`).join('')).join('')}</small></div></div>`; }).join('');
  const grp = () => S.heroes.map((h) => `<button data-h="${h.id}" aria-pressed="${S.party.includes(h.id)}"><img src="${portratt(h.cls)}" alt="">${h.name} · ${h.lvl}</button>`).join('');
  modal(`<h2>${qNamn(q)}</h2><p class="dim" style="margin:4px 0 6px">${q.boss ? T('BOSS', 'Boss') + ' · ' : ''}${T('Recommended level {0}', 'Rekommenderad nivå {0}', q.lvl)}${jakt ? ` · \uE001 ${fmt(q.gold)}` : ` · ${st ? '\uE014'.repeat(st) + '\uE015'.repeat(3 - st) : T('Not won yet', 'Inte klarat')}`}</p>
    ${last ? `<div class="rad" id="nivaLas"><span class="mport" style="border-color:var(--guld)">\uE012</span><div class="f"><b>${T('Opens when a hero reaches level {0}.', 'Öppnas när en hjälte når nivå {0}.', nivaKrav(r, i))}</b><small>${T('Bounties give the most XP.', 'Jakterna ger mest erfarenhet.')}</small></div></div>` : ''}${vagor}${mard ? `<div class="rad"><span class="mport" style="border-color:#a04060">\uE013</span><div class="f"><b>${T('Nightmare: level {0} and double gold.', 'Mardröm: nivå {0} och dubbelt guld.', mardNiva(r, i))}</b><small>${mardVunnen(r, i) ? '\uE016 ' + T('Won', 'Vunnen') : T('Unlocked: three stars on every quest in the area.', 'Upplåst: tre stjärnor på alla uppdrag i området.')}</small></div></div>` : ''}${!jakt && st >= 3 ? `<div class="rad"><span class="mport" style="border-color:var(--guld)">\uE024</span><div class="f"><b>${T('Win instantly', 'Klara direkt')}</b><small>${T('Same reward as a three-star win, without the battle. {0} left today.', 'Samma belöning som en seger med tre stjärnor, utan strid. {0} kvar i dag.', direktKvar())}</small></div><button class="btn liten" id="bDirekt" ${direktKvar() ? '' : 'disabled'}>\uE024</button></div>` : ''}<h3 style="margin-top:12px;font-size:15px">${T('Your party', 'Gruppen')} <span class="dim" style="font:600 12px var(--txt)">(${T('tap to swap, three at most', 'tryck för att byta, högst tre')})</span></h3><div class="valj" id="grp">${grp()}</div>
    <p class="dim" style="font-size:12.5px;margin:4px 0">${T('With you: {0} potions · {1} ethers · {2} Dawn Feathers. Three stars: win, nobody falls, {3} turns at most.', 'Med dig: {0} läkedrycker · {1} etrar · {2} gryningsfjädrar. Tre stjärnor: vinn, ingen faller, högst {3} turer.', potions(), ethers(), S.feathers | 0, q.par)}</p>`, (rr) => {
    rr.querySelector('#grp').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const id = +b.dataset.h;
      if (S.party.includes(id)) { if (S.party.length > 1) S.party = S.party.filter((x) => x !== id); } else if (S.party.length < 3) S.party.push(id); else toast(T('The party is full. Take someone out first.', 'Gruppen är full. Ta först ur någon.'));
      persist(); rr.querySelector('#grp').innerHTML = grp(); };
    const bs = rr.querySelector('#bStrid'); if (bs) bs.onclick = () => { stangModal(); startaStrid(jakt || storyQuest(r, i)); };
    const bj = rr.querySelector('#bTillJakt'); if (bj) bj.onclick = () => { st8('niva_jakter'); jaktModal(); };
    const bm = rr.querySelector('#bMard'); if (bm) bm.onclick = () => { stangModal(); st8('mardrom_start'); startaStrid(mardUppdrag(r, i)); };
    const bd = rr.querySelector('#bDirekt'); if (bd) bd.onclick = () => klaraDirekt(r, i, bd);
  }, `<div class="knapprad">${mard ? `<button class="btn sek" id="bMard">\uE013 ${T('Nightmare', 'Mardröm')} · ${T('Lv {0}', 'Nv {0}', mardNiva(r, i))}</button>` : ''}${last ? `<button class="btn" id="bTillJakt">\uE010 ${T('Bounties', 'Jakter')}</button>` : `<button class="btn" id="bStrid">${T('Fight!', 'Till strid!')}</button>`}</div>`);
}

// ---------- hjältar
function ritaHjaltar() {
  $('#hjalteLista').innerHTML = S.heroes.map((h) => `<button class="hkort" data-h="${h.id}"><img src="${portratt(h.cls)}" alt=""><span class="mrk">${S.party.includes(h.id) ? `<span class="grp">${T('In the party', 'I gruppen')}</span>` : ''}${upgradeReady(h) ? `<span class="up">${T('Better gear', 'Bättre utrustning')}</span>` : ''}</span><div class="i"><b>${h.name}</b><small>${L(CLASSES[h.cls].name)} · ${T('level {0}', 'nivå {0}', h.lvl)} · ${T('power {0}', 'styrka {0}', power(h))}</small></div></button>`).join('')
    // de som saknas syns sist: Aurelia i skugga med «i Butiken», Brann låst tills han är vunnen (4p7)
    + (!heroOfClass('sunlancer') && hasProduct('sunlancer') ? `<button class="hkort skugga" data-saknas="sunlancer"><img src="${portratt('sunlancer')}" alt=""><span class="mrk"><span class="las">\uE00B ${T('In the Shop', 'I Butiken')}</span></span><div class="i"><b>Aurelia</b><small>${L(CLASSES.sunlancer.name)}</small></div></button>` : '')
    + (!heroOfClass('bastion') && sistaBoss() ? `<button class="hkort skugga" data-saknas="bastion"><img src="${portratt('bastion')}" alt=""><span class="mrk"><span class="las">\uE012 ${T('Locked', 'Låst')}</span></span><div class="i"><b>Brann</b><small>${T('Joins after the boss in {0}', 'Ansluter efter bossen i {0}', L(REGIONS[sistaBoss()[0]].name))}</small></div></button>` : '');
  $('#hjalteLista').onclick = (e) => { const b = e.target.closest('[data-h]'); if (b) return hjalteModal(heroById(+b.dataset.h));
    const sk = e.target.closest('[data-saknas]'); if (sk?.dataset.saknas === 'sunlancer') { st8('hjaltar_aurelia_skugga'); visa.fran = 'hjaltar'; visa('butik'); } else if (sk) toast(T('Brann joins after the boss in {0}.', 'Brann ansluter efter bossen i {0}.', L(REGIONS[sistaBoss()[0]].name))); };
}
// rustningens färg: standard och tre färger som låses upp på nivå 10, 20 och 30 (rapporten 4s8)
const FARGVAL = [['#d8c09a', 1], ['#7a8cf0', 10], ['#f08a6a', 20], ['#8ad89a', 30]];
const FARGNAMN = [() => T('Standard', 'Standard'), () => T('Midnight', 'Midnatt'), () => T('Ember', 'Glöd'), () => T('Forest', 'Skog')];
// övningen (Drill): guld ger ett litet steg till på vapnet eller rustningen
const DRILLRAD = { w: () => [T('Weapon', 'Vapen'), `${T('Attack', 'Anfall')} · ${T('Magic', 'Magi')}`], a: () => [T('Armor', 'Rustning'), `${T('HP', 'Hälsa')} · ${T('Defense', 'Försvar')}`] };
const drillProc = (n) => (n * BAL.drill.procent).toLocaleString(LANG, { maximumFractionDigits: 1 });
const drillRad = (h, sl) => { const [namn, varden] = DRILLRAD[sl](), n = drillSteg(h, sl), k = drillKost(h, sl);
  return `<div class="rad"><div class="f"><b>${namn} ${n ? `<span class="tagg">+${drillProc(n)} %</span>` : ''}</b><small>${k == null ? T('More steps at the next level.', 'Fler steg på nästa nivå.') : `${varden} +${drillProc(1)} %`}</small></div><button class="btn liten" data-drill="${sl}" ${k != null && S.gold >= k ? '' : 'disabled'}>${k == null ? '\uE012' : `${fmt(k)} \uE001`}</button></div>`; };
function hjalteModal(h, rulla = 0) {
  st8('ruta_hero');
  const s = stats(h), C = CLASSES[h.cls], need = xpNeed(h.lvl), iGrp = S.party.includes(h.id);
  const PLATS = { w: T('Weapon', 'Vapen'), a: T('Armor', 'Rustning'), c: T('Charm', 'Smycke') };
  const gear = ['w', 'a', 'c'].map((sl) => { const id = h.gear[sl], battre = !!bestFor(h, sl); return `<div class="rad tryck" data-plats="${sl}"><div class="f"><b>${id ? foremalNamn(id) : T('Empty', 'Inget')}${battre ? ` <span class="tagg" style="background:var(--gron);color:#0a2a10">${T('NEW', 'NY')}</span>` : ''}</b><small>${PLATS[sl]}</small></div></div>`; }).join('');
  const fm = C.skills.map(([l, id]) => `<div class="rad" style="${h.lvl < l ? 'opacity:.45' : ''}"><div class="f"><b>${L(SKILLS[id].n)} ${SKILLS[id].mp ? `<span class="tagg">${SKILLS[id].mp} MP</span>` : ''}</b><small>${h.lvl < l ? `${T('Level {0}', 'Nivå {0}', l)} · ` : ''}${L(SKILLS[id].d)}</small></div></div>`).join('');
  modal(`<img src="${helbild(h.cls)}" alt="" style="width:100%;max-height:260px;object-fit:cover;object-position:50% 18%;border-radius:12px;display:block">
    <h2 style="margin-top:10px">${h.name}</h2><p class="dim" style="margin:2px 0 6px">${L(C.name)} · ${T('level {0}', 'nivå {0}', h.lvl)} · ${L(C.trait)}</p>
    <div class="bar xp"><i style="width:${Math.min(100, 100 * h.xp / need)}%"></i></div><small class="dim">${T('{0} of {1} XP to the next level', '{0} av {1} erfarenhet till nästa nivå', fmt(h.xp), fmt(need))}</small>
    <div class="stats"><div><small>${T('HP', 'Hälsa')}</small><b>${s.hp}</b></div><div><small>MP</small><b>${s.mp}</b></div><div><small>${T('Attack', 'Anfall')}</small><b>${s.atk}</b></div><div><small>${T('Defense', 'Försvar')}</small><b>${s.def}</b></div><div><small>${T('Magic', 'Magi')}</small><b>${s.mag}</b></div><div><small>${T('Speed', 'Snabbhet')}</small><b>${s.spd}</b></div></div>
    <h3 style="font-size:15px">${T('Gear', 'Utrustning')} <span class="dim" style="font:600 12px var(--txt)">(${T('tap to change', 'tryck för att byta')})</span></h3>${gear}
    <h3 style="font-size:15px;margin-top:10px">${T('Drill', 'Övning')}</h3>${drillRad(h, 'w')}${drillRad(h, 'a')}
    <h3 style="font-size:15px;margin-top:10px">${T('Armor color', 'Rustningens färg')}</h3><div class="fargrad">${FARGVAL.map(([f, l], v) => `<button data-farg="${v}" aria-pressed="${(h.farg | 0) === v}" ${h.lvl < l ? 'disabled' : ''}><i style="background:${f}"></i><small>${h.lvl < l ? '\uE012 ' + T('Lv {0}', 'Nv {0}', l) : FARGNAMN[v]()}</small></button>`).join('')}</div>
    <details class="fall"><summary>${T('Skills', 'Förmågor')} (${C.skills.filter(([l]) => h.lvl >= l).length}/${C.skills.length})</summary>${fm}</details>
    <div class="rad"><div class="f"><b>\uE004 ${L(BURSTS[h.cls].n)} <span class="tagg">${T('Dawnburst', 'Superslag')}</span></b><small>${L(BURSTS[h.cls].d)}</small></div></div>`, (r) => {
    r.querySelectorAll('[data-plats]').forEach((e) => { e.onclick = () => utrustningModal(h, e.dataset.plats); });
    r.querySelectorAll('[data-drill]').forEach((e) => { e.onclick = () => { if (!drilla(h, e.dataset.drill)) return; play('equip'); st8('drill'); uppdateraVarden(); ritaHjaltar(); hjalteModal(h, r.querySelector('.inne').scrollTop); }; });
    r.querySelectorAll('[data-farg]').forEach((e) => { e.onclick = () => { h.farg = +e.dataset.farg; persist(); play('equip'); st8('rustningsfarg_' + h.farg); synkaBorgHjaltar(); hjalteModal(h); }; });
    r.querySelector('#bGrp').onclick = () => { if (iGrp) { if (S.party.length <= 1) return toast(T('Someone has to come along.', 'Någon måste vara med.')); S.party = S.party.filter((x) => x !== h.id); } else { if (S.party.length >= 3) return toast(T('The party is full. Take someone out first.', 'Gruppen är full. Ta först ur någon.')); S.party.push(h.id); } persist(); ritaHjaltar(); synkaBorgHjaltar(); hjalteModal(h); };
    r.querySelector('#bBast').onclick = () => { const n = autoEquip(h); if (n) st8('auto_utrusta'); toast(n ? T('{0} put on new gear.', '{0} bytte {1} föremål.', h.name, n) : T('Nothing better in the bag.', 'Inget bättre i förrådet.')); ritaHjaltar(); hjalteModal(h); };
  }, `<div class="knapprad"><button class="btn sek" id="bGrp">${iGrp ? T('Take out of the party', 'Ta ur gruppen') : T('Take along', 'Ta med')}</button><button class="btn" id="bBast" ${upgradeReady(h) ? '' : 'disabled'}>${T('Best gear', 'Sätt på bästa')}</button></div>`);
  if (rulla) $('#modal .inne').scrollTop = rulla;
}
// byta utrustning på en plats: allt i förrådet som hjälten kan bära, med vad som ändras
function utrustningModal(h, sl) {
  const nu = h.gear[sl], lista = [...new Set(S.inv.filter((id) => itemInfo(id)?.slot === sl && canWear(h, id)))]
    .map((id) => ({ id, d: gearDiff(h, id) })).sort((a, b) => (b.d ? b.d.to - b.d.from : 0) - (a.d ? a.d.to - a.d.from : 0));
  const PLATS = { w: T('Weapon', 'Vapen'), a: T('Armor', 'Rustning'), c: T('Charm', 'Smycke') };
  modal(`<h2>${h.name} · ${PLATS[sl]}</h2><div class="rad"><div class="f"><b>${nu ? foremalNamn(nu) : T('Empty', 'Inget')}</b><small>${T('Equipped', 'På nu')}</small></div>${nu && sl === 'c' ? `<button class="btn sek liten" id="bAv">${T('Take off', 'Ta av')}</button>` : ''}</div>
    ${lista.length ? lista.map(({ id, d }) => { const upp = d && d.to > d.from; return `<div class="rad"><div class="f"><b>${foremalNamn(id)}</b><small style="${upp ? 'color:#8ee08a;font-weight:800' : ''}">${d ? skillnad(d) : ''}</small></div><button class="btn liten ${upp ? '' : 'sek'}" data-pa="${id}">${T('Wear', 'Ta på')}</button></div>`; }).join('')
    : `<p class="dim">${T('Nothing in the bag for this slot. Win quests or visit the Forge in the keep.', 'Inget i förrådet för den här platsen. Vinn uppdrag eller gå till smedjan i borgen.')}</p>`}`, (r) => {
    r.querySelectorAll('[data-pa]').forEach((b) => { b.onclick = () => { if (equip(h, b.dataset.pa)) { persist(); toast(T('{0} put on {1}.', '{0} tog på {1}.', h.name, foremalNamn(b.dataset.pa))); ritaHjaltar(); hjalteModal(h); } }; });
    const av = r.querySelector('#bAv'); if (av) av.onclick = () => { if (unequip(h, sl)) { ritaHjaltar(); hjalteModal(h); } };
  }, `<div class="knapprad"><button class="btn sek" id="bTillbaka">${T('Back', 'Tillbaka')}</button></div>`);
  $('#bTillbaka').onclick = () => hjalteModal(h);
}
// ---------- butiken
const PNAMN = { crown: [['Dawn Crown: Everything', 'Kungapaketet'], ['Aurelia the Sunlancer, the Starter Pack, double gold forever and Dawn armor for every hero.', 'Allt i spelet, Aurelia och gryningsrustning åt alla']], treasury: [['Royal Treasury', 'Dubbel skattkammare'], ['Double gold from every battle and from the Treasury, forever.', 'Dubbelt guld från alla strider och skattkammaren']], sunlancer: [['Aurelia the Sunlancer', 'Aurelia, sollansiären'], ['A hero who leaps from the sky with a lance of light. Joins at your level.', 'En ny hjälte som hoppar från himlen']], starter: [['Starter Pack', 'Startpaketet'], ['1,500 gold, 5 Dawn Feathers and Sunsteel weapons for your first three heroes.', '1 500 guld, 5 fjädrar och bättre vapen']], feathers: [['5 Dawn Feathers', '5 gryningsfjädrar'], ['A feather wakes the whole party after a defeat, so the fight goes on.', 'Väcker hela gruppen när striden är förlorad']] };
const pnamn = (k, i = 0) => L(PNAMN[k][i]);
// butiken (rapporten 2u8): startpaketet först, Kungapaketet med Aurelia i bild och vad varje köp ger just nu
const tid = (ms) => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
function nuText(k) {
  if (k === 'treasury') return T('Now: {0} gold an hour → {1} with it', 'Nu: {0} guld i timmen → {1} med den', fmt(treasuryRate()), fmt(treasuryRate() * 2));
  if (k === 'feathers') return T('You have {0}', 'Du har {0}', S.feathers | 0);
  if (k === 'sunlancer') return T('Joins at level {0}', 'Ansluter på nivå {0}', Math.max(...S.heroes.map((h) => h.lvl)));
  return '';
}
function ritaButik() { const kan = canBuy();
  const knapp = (k, stor) => { const agd = PRODUCTS[k].once && owns(k); return `<button class="btn ${stor ? '' : 'liten'}" data-kop="${k}" ${agd || !kan ? 'disabled' : ''}>${agd ? T('Bought', 'Köpt') : priceText(k)}</button>`; };
  const lista = ORDER.filter(hasProduct);
  const krona = lista.includes('crown') ? `<div class="kronkort panel"><img src="${BILD}f-aurelia.jpg" alt=""><div class="i"><b>\uE01A ${pnamn('crown')}</b><small>${pnamn('crown', 1)}</small>${knapp('crown', true)}</div></div>` : '';
  const rad = (k) => { const nu = nuText(k);
    return `<div class="rad"><span class="mport" style="border-color:var(--kant)">${{ treasury: '\uE01C', sunlancer: `<img src="${portratt('sunlancer')}" alt="">`, starter: '\uE00E', feathers: '\uE002' }[k]}</span><div class="f"><b>${pnamn(k)}</b><small>${pnamn(k, 1)}</small>${nu ? `<small class="nu">${nu}</small>` : ''}</div>${knapp(k)}</div>`; };
  $('#butikLista').innerHTML = (lista.includes('starter') && !owns('starter') ? `<div class="panel" style="padding:4px 14px">${rad('starter')}</div>` : '') + krona + `<div class="panel" style="padding:4px 14px">` + lista.filter((k) => k !== 'crown' && (k !== 'starter' || owns('starter'))).map(rad).join('')
    + `<div class="knapprad"><button class="btn sek liten" id="bAterstall" ${kan ? '' : 'disabled'}>${T('Restore purchases', 'Återställ köp')}</button></div><p class="dim" style="font-size:12.5px">${kan ? T('No ads. Purchases are shared with Family Sharing.', 'Ingen reklam. Köpen delas med familjedelning.') : T('Purchases work in the app.', 'Köp fungerar i appen.')}</p></div>`;
  $$('#butikLista [data-kop]').forEach((b) => { b.onclick = async () => { b.disabled = true; st8('kop_tryck_' + b.dataset.kop); const r = await buy(b.dataset.kop);
    if (r === 'ok') { toast(T('Thank you! {0} is yours.', 'Tack! {0} är ditt.', pnamn(b.dataset.kop))); efterKop(b.dataset.kop); } else if (r === 'pending') toast(T('Waiting for approval.', 'Köpet väntar på godkännande.')); else if (r === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); ritaButik(); }; });
  $('#bAterstall').onclick = async () => { const n = await restore(); toast(n === 'error' ? T('Could not reach the App Store.', 'Det gick inte att nå App Store.') : n > 0 ? T('Purchases restored.', '{0} köp återställda.', n) : T('No purchases to restore.', 'Inga köp att återställa.')); if (n > 0) efterKop(); ritaButik(); }; }
const KOPT = {
  crown: ['Aurelia has joined, the Starter Pack is yours, gold is doubled and every hero wears Dawn armor.', 'Aurelia har flyttat in, startpaketet är ditt, guldet är dubblat och alla hjältar bär gryningsrustning.'],
  treasury: ['Every battle and the Treasury now give double gold.', 'Varje strid och skattkammaren ger nu dubbelt guld.'],
  sunlancer: ['Aurelia the Sunlancer has moved into the keep. Put her in your party!', 'Sollansiären Aurelia har flyttat in i borgen. Ta med henne i gruppen!'],
  starter: ['1,500 gold, 5 Dawn Feathers and Sunsteel weapons are yours.', '1 500 guld, 5 gryningsfjädrar och solstålsvapen är dina.'],
  feathers: ['5 Dawn Feathers are in your pack.', '5 gryningsfjädrar ligger i packningen.'],
};
function efterKop(k) { uppdateraVarden(); synkaBorgHjaltar(); if (!$('#hjaltar').hidden) ritaHjaltar();
  if (k && KOPT[k] && vy !== 'strid') modal(`<h2 class="mitt" style="color:var(--guld)">${T('Thank you!', 'Tack!')}</h2><p class="mitt">${L(KOPT[k])}</p>`, (r) => { r.querySelector('#bOk').onclick = stangModal; }, `<div class="knapprad"><button class="btn" id="bOk">${T('Hooray!', 'Hurra!')}</button></div>`); }
// efter segerrutan, som i 1.0: notisfrågan efter första segern (2p5), startpaketet som erbjudande från tredje passet i
// 72 timmar (2p2) och betygsfrågan i ett glatt ögonblick (2p6). Svarar true om en ruta visades.
// högst ett erbjudande som visas av sig självt per spelpass, räknat över alla sorter
const erbjFar = () => S.erbjPass !== S.sessions, erbjVisat = () => { S.erbjPass = S.sessions; persist(); };
function efterSeger(e) { if (!e) return false;
  if (S.stats.wins === 1 && canAsk()) { modal(`<h2 class="mitt" style="color:var(--guld)">\uE01D ${T('First victory!', 'Första segern!')}</h2><p class="mitt">${T('Want a note when the Treasury is full and when your daily gift is waiting?', 'Vill du få en notis när skattkammaren är full och när dagens gåva väntar?')}</p>`, (r) => { r.querySelector('.stang').onclick = () => { declineAsk(); stangModal(); }; },
    `<div class="knapprad"><button class="btn sek" id="bNej">${T('Not now', 'Inte nu')}</button><button class="btn" id="bJa">${T('Yes, tell me', 'Ja, säg till')}</button></div>`);
    $('#bJa').onclick = () => { askOnce(); stangModal(); }; $('#bNej').onclick = () => { declineAsk(); stangModal(); }; return true; }
  if (S.sessions >= 3 && hasProduct('starter') && !owns('starter') && !owns('crown') && !S.offer && erbjFar()) { erbjVisat(); S.offer = Date.now(); persist(); st8('startpaket_visat'); st8('erbjudande_visat'); erbjudandeModal(); return true; }
  // Kungapaketet en gång efter första bossen, om startpaketets erbjudande har gått ut; betygsfrågan väntar till nästa glada ögonblick (4p8)
  if (e.q.boss && e.r.first && hasProduct('crown') && !owns('crown') && !S.kungVisad && erbjFar() && (!hasProduct('starter') || owns('starter') || (S.offer && offerLeft() <= 0))) { erbjVisat(); S.kungVisad = Date.now(); persist(); st8('kungapaket_visat'); st8('erbjudande_visat'); erbjudandeModal('crown'); return true; }
  if (e.q.boss && e.r.first) happyMoment('boss', S.days.length); else if (e.stars === 3 && S.stats.threeStar >= 5) happyMoment('tre', S.days.length);
  return false; }
function erbjudandeModal(k = 'starter') { const kung = k === 'crown';
  modal(`<img src="${BILD}${kung ? 'f-aurelia' : 'f-rowan'}.jpg" alt="" style="width:100%;max-height:200px;object-fit:cover;object-position:50% 18%;border-radius:12px;display:block"><h2 class="mitt" style="color:var(--guld);margin-top:10px">${kung ? '\uE01A' : '\uE00E'} ${pnamn(k)}</h2>
    <p class="mitt">${kung ? T('The first boss is beaten! {0}', 'Första bossen är besegrad! {0}', pnamn(k, 1)) : T('Well fought! {0} It is always in the Shop.', 'Bra kämpat! {0} Det finns alltid i butiken.', pnamn('starter', 1).replace(/[.!]?\s*$/, '.'))}</p>`, null,
    `<div class="knapprad"><button class="btn sek" id="bSenare">${T('Not now', 'Inte nu')}</button><button class="btn" id="bErbj" ${canBuy() ? '' : 'disabled'}>${priceText(k)}</button></div>`);
  $('#bSenare').onclick = stangModal;
  $('#bErbj').onclick = async () => { $('#bErbj').disabled = true; st8('kop_tryck_' + k); const r = await buy(k); if (r === 'ok') { stangModal(); efterKop(k); } else { if (r === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); $('#bErbj').disabled = false; } };
}

// ---------- striden
const BT = { B: null, q: null, auto: false, fart: 1, val: null, mal: null, laddar: false, prompt: null };
// träningsarenan (rapporten 2s5): tre träningsmonster med mycket hälsa, full mätare och full energi varje tur
// lan: Aurelia lånas för en strid i arenan när hon inte är köpt (rapporten 4p5)
const kanLanaAurelia = () => !heroOfClass('sunlancer') && hasProduct('sunlancer');
function traning(lan) { lan = lan === true && kanLanaAurelia(); st8(lan ? 'prova_aurelia' : 'ovning_start'); startaStrid({ kind: 'ovning', lan, n: ['Training arena', 'Träningsarenan'], r: 0, lvl: 1, par: 99, waves: [['halmdocka', 'halmdocka', 'halmdocka']] }); }
// halmdockorna i träningsarenan: ofarliga mål med törnlingens rörelser i halmens färg (4a12)
MONSTERS.halmdocka = { ...MONSTERS.goblin, n: ['Training Thornling', 'Övningstörnling'], art: 'goblin', weak: ['fire'], res: [], xp: 0, gold: 0 };
async function startaStrid(q) {
  let grp = S.party.map(heroById).filter(Boolean).slice(0, 3);
  if (q.lan) grp = [...grp.slice(0, 2), { id: -7, cls: 'sunlancer', name: 'Aurelia', lvl: Math.max(1, topLevel()), xp: 0, gear: { w: CLASSES.sunlancer.wpn + '3', a: CLASSES.sunlancer.arm + '3', c: '' }, skin: 0, hair: 0, seenLvl: 1, isNew: false }];
  const party = grp.map((h) => ({ h, s: stats(h) }));
  const B = CB.newBattle(q, party, { pot: potions(), eth: ethers(), fea: S.feathers | 0 }, { scale: q.scale || 1 });
  if (q.kind === 'ovning') { B.ovning = true; B.items = { pot: 0, eth: 0, fea: 0 }; for (const f of B.foes) { f.mhp = f.hp = f.mhp * 40; f.atk = Math.ceil(f.atk * 0.3); f.mag = Math.ceil((f.mag || 0) * 0.3); } }
  for (const u of B.heroes) u.farg = heroById(u.id)?.farg | 0;
  kortaBoss(B); Object.assign(BT, { B, q, val: null, mal: null });
  // auto stängs vid varje ny strid; bara omspel av ett vunnet uppdrag behåller det, aldrig i träningsarenan (rapporten 4m5)
  if (!(q.kind === 'story' && starsOf(q.r, q.i) > 0)) BT.auto = false; $('#bAuto').setAttribute('aria-pressed', BT.auto); if (!B.ovning) st8('strid_start'); play('battle_start');
  laddarVisa(T('Loading the battle …', 'Laddar striden …'), 0);
  await S3.laddaFor(B, (a) => laddarVisa(T('Loading the battle …', 'Laddar striden …'), a));
  B.mard = q.kind === 'mardrom'; await S3.forbered(B, omrNyckel(q.r || 0)); stridStamning(q); laddarVisa(null);
  await visa('strid'); ritaHkort(); ritaTidslinje(null); hud();
  S3.banner(qNamn(q), T('Wave {0} of {1}', 'Våg {0} av {1}', 1, B.waves.length), '#ffd060');
  await S3.vanta(1.5);
  if (S3.harBoss(B)) await S3.bossEntre(B);
  turer();
}
async function turer() {
  const B = BT.B;
  while (!B.over) {
    const u = CB.nextActor(B); if (!u) break;
    BT.aktor = u; ritaTidslinje(u); ritaHkort();
    const ev0 = CB.startTurn(B, u); if (ev0.length) await S3.visaHandelser(ev0);
    if (u.hp <= 0) { if (await kollaSlut()) return; continue; }
    if (CB.stunned(u)) { S3.banner(T('Stunned', 'Bedövad'), u.side === 'h' ? u.name : L(u.name), '#9ad8ff'); await S3.vanta(0.9); continue; }
    if (u.side === 'h') {
      let act, niva = 1;
      if (BT.auto) { await S3.vanta(0.3); act = autoVal(B, u); }
      else ({ act, niva } = await spelarVal(u));
      if (B.over) return;
      let bak = null; if (act.kind === 'burst' && niva > 1) { const m = 1 + (niva - 1) * 0.15; bak = { atk: u.atk, mag: u.mag }; u.atk = Math.round(u.atk * m); u.mag = Math.round(u.mag * m); }
      if (act.kind === 'burst') st8('dawnburst');
      const ev = CB.heroAct(B, u, act); if (bak) Object.assign(u, bak);
      visaHandling(false); await S3.spelaHjalte(u, act, ev, { niva });
    } else { visaHandling(false); await S3.vanta(0.25); const ev = CB.foeAct(B, u); await S3.spelaMonster(u, ev); }
    S3.synka(B); hud();
    if (await kollaSlut()) return;
  }
}
// bossarna har en fjärdedel mindre hälsa i 3D, där varje drag tar längre tid att spela upp (rapporten 2m7)
function kortaBoss(B) { for (const u of B.foes) if (u.boss && !u.kort3d) { u.mhp = Math.round(u.mhp * BAL.bossHalsa); u.hp = Math.min(u.hp, u.mhp); u.kort3d = true; } }
async function kollaSlut() { const B = BT.B, r = CB.checkEnd(B);
  if (r === 'wave') { BT.mal = null; kortaBoss(B); await S3.nyVag(B); hud(); return false; }
  if (r === 'win' || r === 'lose') { await avsluta(); return true; } return false; }

function spelarVal(u) { return new Promise((ok) => { BT.val = { u, ok }; S3.seVal(u); visaHandling(true); }); }
function valj(act, niva = 1) { const v = BT.val; if (!v) return; BT.val = null; stangArk(); slutaPrompt(); v.ok({ act, niva }); }
const levandeFoes = () => CB.alive(BT.B.foes);
function malMonster() { const lev = levandeFoes(); if (!BT.mal || BT.mal.hp <= 0 || !lev.includes(BT.mal)) BT.mal = lev[0] || null; return BT.mal; }
// en förmåga: mål efter typ
// en läkande förmåga när ingen behöver den tonas ner, som «Inte nog MP» (rapporten 4m3)
const onodigLakning = (sk, u) => sk.kind === 'heal' && !sk.revive && !sk.cleanse && (sk.tgt === 'self' ? u.hp >= u.mhp : BT.B.heroes.every((h) => h.hp <= 0 || h.hp >= h.mhp));
function anvand(id) { const u = BT.val?.u; if (!u) return; const sk = SKILLS[id];
  if (onodigLakning(sk, u)) return toast(T('Everyone has full health.', 'Alla har full hälsa.'));
  if ((sk.mp || 0) > u.mp) return toast(T('Not enough MP. Guard to get some back, or use an Ether.', 'Inte nog MP. Försvar fyller på lite.'));
  if (sk.tgt === 'enemy') return valj({ kind: 'skill', id, tgt: malMonster() });
  if (sk.tgt === 'ally') return prompt(T('Tap a hero', 'Tryck på en hjälte'), (t) => t.side === 'h' && t.hp > 0, (t) => valj({ kind: 'skill', id, tgt: t }));
  if (sk.tgt === 'deadally') { const d = BT.B.heroes.filter((h) => h.hp <= 0); if (!d.length) return toast(T('Nobody has fallen.', 'Ingen har fallit.')); if (d.length === 1) return valj({ kind: 'skill', id, tgt: d[0] });
    return prompt(T('Tap a fallen hero', 'Tryck på en fallen hjälte'), (t) => t.side === 'h' && t.hp <= 0, (t) => valj({ kind: 'skill', id, tgt: t })); }
  valj({ kind: 'skill', id }); }
function foremal(id) { const B = BT.B; if ((B.items[id] | 0) <= 0) return toast(id === 'fea' ? T('No Dawn Feathers left.', 'Inga fjädrar kvar.') : T('None left. The Chapel gives more for every quest.', 'Slut. Kapellet ger fler till varje uppdrag.'));
  if (id === 'fea') { const d = B.heroes.filter((h) => h.hp <= 0); if (!d.length) return toast(T('Nobody has fallen.', 'Ingen har fallit.')); if (d.length === 1) return valj({ kind: 'item', id, tgt: d[0] }); return prompt(T('Tap a fallen hero', 'Tryck på en fallen hjälte'), (t) => t.side === 'h' && t.hp <= 0, (t) => valj({ kind: 'item', id, tgt: t })); }
  prompt(T('Tap a hero', 'Tryck på en hjälte'), (t) => t.side === 'h' && t.hp > 0, (t) => valj({ kind: 'item', id, tgt: t })); }
function prompt(text, ok, gor) { stangArk(); BT.prompt = { ok, gor }; $('#promptText').textContent = text; $('#prompt').hidden = false; ritaHkort(); }
function slutaPrompt() { BT.prompt = null; $('#prompt').hidden = true; ritaHkort(); }
$('#bAvbryt').onclick = slutaPrompt;
function vald(t) { if (BT.prompt) { if (BT.prompt.ok(t)) BT.prompt.gor(t); else toast(T('You cannot choose that one.', 'Det går inte att välja den.')); return; } if (t.side === 'm' && t.hp > 0) { BT.mal = t; } }
function stridKlick(e) { const r = $('#scen').getBoundingClientRect(), u = S3.figurVid(e.clientX - r.left, e.clientY - r.top); if (u) vald(u); }

function visaHandling(b) { const u = BT.val?.u; if (b && BT.B?.ovning) { u.burst = CB.BURST_MAX; u.mp = u.mmp; if (u.hp > 0) u.hp = u.mhp; ritaHkort(); } $('#handling').hidden = !b; $('#vantar').hidden = b; $('#tur').hidden = !b;
  if (b) $('#tur').innerHTML = `${T('Your turn: {0}', 'Din tur: {0}', `<b>${u.name}</b>`)} · \uE004 ${u.burst >= CB.BURST_MAX ? T('Dawnburst ready!', 'Superslaget är redo!') : T('meter {0} %', 'mätaren {0} %', Math.round(u.burst))}`;
  if (!b) { $('#vantar').textContent = BT.aktor ? (BT.aktor.side === 'h' ? T('{0} acts…', '{0} agerar …', BT.aktor.name) : T('{0} attacks …', '{0} anfaller …', L(BT.aktor.name))) : '…'; stangArk(); return; }
  document.documentElement.style.setProperty('--hj', HJALTAR[HJ[u.cls]].glod); if (BT.B.turns <= 2) play('your_turn');
  const redo = u.burst >= CB.BURST_MAX, bs = $('#bSuper'); bs.disabled = !redo; bs.classList.toggle('redo', redo); bs.style.setProperty('--p', redo ? 0 : u.burst / 100);
  if (redo) visaTips('superslag');
  bs.querySelector('small').textContent = redo ? T('Hold to charge', 'Håll in för att ladda') : T('Meter {0} %', 'Mätaren {0} %', Math.round(u.burst));
  $('#bForm').disabled = skillsOf(u.h).length === 0; }
$('#bSlag').onclick = () => valj({ kind: 'skill', id: 'attack', tgt: malMonster() });
$('#bForsvar').onclick = () => valj({ kind: 'guard' });
$('#bForm').onclick = () => { const u = BT.val?.u; if (!u) return; if (!$('#ark').hidden && $('#ark').dataset.typ === 'form') return stangArk(); const m = malMonster();
  oppnaArk('form', skillsOf(u.h).map((id) => { const sk = SKILLS[id], full = onodigLakning(sk, u), ok = (sk.mp || 0) <= u.mp && !full, svag = sk.el && m && m.weak.includes(sk.el), res = sk.el && m && m.res.includes(sk.el);
    return `<div class="rad" data-id="${id}" aria-disabled="${!ok}"><div class="f"><b>${L(sk.n)} ${svag ? `<span class="tagg svag">${T('WEAK', 'SVAG')}</span>` : ''}${res ? `<span class="tagg res">${T('RESISTS', 'MOTSTÅR')}</span>` : ''}</b><small>${full ? T('Everyone has full health.', 'Alla har full hälsa.') : L(sk.d)}</small></div><span class="mpk">${sk.mp || 0} MP</span></div>`; }).join('') + `<p class="dim" style="font-size:12px;margin:6px 0 2px">${T('{0} has {1} of {2} MP.', '{0} har {1} av {2} MP.', u.name, u.mp, u.mmp)}${m && m.weak.length ? ` ${T('{0} is weak to {1}.', '{0} är svag mot {1}.', L(m.name), m.weak.map(elNamn).join(' · ').toLowerCase())}` : ''}</p>`, (id) => anvand(id)); };
$('#bForemal').onclick = () => { if (!$('#ark').hidden && $('#ark').dataset.typ === 'item') return stangArk(); const I = BT.B.items;
  oppnaArk('item', [['pot', T('Potion', 'Läkedryck'), T('Heals one hero (at least 60 HP).', 'Läker en hjälte (minst 60 hälsa).')], ['eth', T('Ether', 'Eter'), T('Restores MP', 'Fyller på MP hos en hjälte.')], ['fea', T('Dawn Feather', 'Gryningsfjäder'), T('Revives a hero', 'Väcker en fallen hjälte.')]].map(([id, n, d]) => `<div class="rad" data-id="${id}" aria-disabled="${!(I[id] > 0)}"><div class="f"><b>${n} ×${I[id] | 0}</b><small>${d}</small></div></div>`).join(''), (id) => foremal(id)); };
function oppnaArk(typ, html, klick) { const a = $('#ark'); a.dataset.typ = typ; a.innerHTML = html; a.hidden = false; a.onclick = (e) => { const r = e.target.closest('[data-id]'); if (r) klick(r.dataset.id); }; }
function stangArk() { $('#ark').hidden = true; }
// superslaget: håll in för att ladda (nivå 1–3)
{ const b = $('#bSuper'); let ned = false;
  b.addEventListener('pointerdown', (e) => { const u = BT.val?.u; if (!u || b.disabled) return; e.preventDefault(); b.setPointerCapture?.(e.pointerId); ned = true; stangArk(); S3.laddaStart(u); ladd(); });
  const ladd = () => { if (!ned) return; const n = S3.laddNiva(); if (n) { b.style.setProperty('--p', n.andel); b.querySelector('small').textContent = T('Level {0} · release', 'Nivå {0} · släpp', n.niva); } requestAnimationFrame(ladd); };
  const upp = () => { if (!ned) return; ned = false; const niva = S3.laddaSlut(); valj({ kind: 'burst', tgt: malMonster() }, niva); };
  b.addEventListener('pointerup', upp); b.addEventListener('pointercancel', upp); b.addEventListener('lostpointercapture', upp); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
// Auto använder aldrig köpta gryningsfjädrar (rapporten 2m6): förlustrutan frågar i stället
function autoVal(B, u) { const f = B.items.fea; B.items.fea = 0; try { return CB.autoChoice(B, u, skillsOf(u.h)); } finally { B.items.fea = f; } }
$('#bAuto').onclick = () => { BT.auto = !BT.auto; $('#bAuto').setAttribute('aria-pressed', BT.auto); if (BT.auto && BT.val) valj(autoVal(BT.B, BT.val.u)); };
// ×3 för uppdrag man redan har vunnit (rapporten 2m7)
$('#bFart').onclick = () => { const vunnet = BT.q && BT.q.r != null && starsOf(BT.q.r, BT.q.i) > 0; BT.fart = BT.fart === 1 ? 2 : BT.fart === 2 && vunnet ? 3 : 1; S3.satFart(BT.fart); $('#bFart').textContent = '×' + BT.fart; $('#bFart').setAttribute('aria-pressed', BT.fart > 1); };
$('#bFly').onclick = () => modal(`<h2>${T('Retreat from the battle?', 'Fly från striden?')}</h2><p class="dim">${T('The heroes get half the XP for the monsters they defeated. The quest does not count.', 'Hjältarna får halva erfarenheten för monstren de besegrat. Uppdraget räknas inte.')}</p><div class="knapprad"><button class="btn sek" id="bNej">${T('Stay', 'Stanna')}</button><button class="btn" id="bJa">${T('Retreat', 'Fly')}</button></div>`, (r) => {
  r.querySelector('#bNej').onclick = stangModal; r.querySelector('#bJa').onclick = () => { stangModal(); if (BT.B.ovning) { BT.B.over = 'flykt'; BT.val = null; S3.rensa(); visa('borg'); return; } st8('flykt'); const B = BT.B; B.over = 'flykt'; BT.val = null; S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; persist(); loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id), q: BT.q }); S3.rensa(); visa('karta'); }; });

// hjältekorten, tidslinjen och monstrens etiketter
function ritaHkort() { const B = BT.B; if (!B) return;
  $('#hkort').innerHTML = B.heroes.map((u, i) => { const hp = S3.visHp(u), st = Object.keys(u.st).map((s) => ({ poison: '\uE02C', barrier: '\uE006', ward: '\uE02A', might: '↑', haste: '»', taunt: '!', regen: '+', stun: '\uE02B' }[s] || '')).join('');
    return `<button class="hk ${u === BT.aktor ? 'aktiv' : ''} ${hp <= 0 ? 'fallen' : ''} ${BT.prompt && BT.prompt.ok(u) ? 'mal' : ''}" data-i="${i}" style="--hj:${HJALTAR[HJ[u.cls]].glod}"><img src="${portratt(u.cls)}" alt=""><div class="f"><b>${u.name}</b>
      <div class="bar hp"><i style="width:${100 * hp / u.mhp}%"></i></div><small>${Math.max(0, Math.round(hp))}/${u.mhp}</small><div class="bar mp"><i style="width:${100 * u.mp / Math.max(1, u.mmp)}%"></i></div><div class="bar dw ${u.burst >= CB.BURST_MAX ? 'full' : ''}"><i style="width:${u.burst}%"></i></div></div>${st ? `<span class="st">${st}</span>` : ''}</button>`; }).join('');
  $('#hkort').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) vald(B.heroes[+b.dataset.i]); }; }
function ritaTidslinje(forst) { const B = BT.B; const lista = CB.preview(B, innerWidth < 500 ? 5 : 8, forst);
  $('#tidslinje').innerHTML = lista.map((u) => (u.side === 'h' ? `<span class="t"><img src="${portratt(u.cls)}" alt=""></span>` : `<span class="t m"><img src="${mbild(u.mid)}" alt=""></span>`)).join('');
  $('#vaginfo').innerHTML = `<b>${T('Wave {0}/{1}', 'Våg {0}/{1}', B.wave + 1, B.waves.length)}</b><br>${T('Turns {0}/{1}', 'Tur {0}/{1}', B.turns, B.q.par)}`; }
function hud() { ritaHkort(); if (BT.B) ritaTidslinje(BT.aktor); }
function stridEtiketter() { const B = BT.B; if (!B) return; const box = $('#fEtiketter'), sett = new Set(), mal = malMonster(), lagda = [], bredd = $('#scen').clientWidth;
  for (const u of B.foes) { const id = u.id; sett.add(id); let e = box.querySelector(`[data-id="${id}"]`);
    if (!e) { e = document.createElement('button'); e.className = 'fetikett'; e.dataset.id = id; e.onclick = () => vald(u); box.append(e); e._u = u; }
    const p = S3.skarmPos(u, u.boss ? 1.4 : 1), hp = S3.visHp(u); if (!p || hp <= 0 || S3.rorSig(u) || p[0] < -10 || p[0] > bredd + 10 || p[1] < 30) { e.hidden = true; continue; } e.hidden = false; // utanför bilden: ingen skylt vid kanten (4a3)
    const html = `${L(u.name)}<div class="bar"><i style="width:${100 * hp / u.mhp}%"></i></div>${u.weak.length ? `<div class="tg">${T('WEAK', 'SVAG')}: ${u.weak.map(elNamn).join(', ')}</div>` : ''}`;
    if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; }
    e.classList.toggle('vald', u === mal && !!BT.val);
    // inom skärmen och aldrig ovanpå en annan skylt (den senare flyttas uppåt)
    const bw = e.offsetWidth || 96, bh = e.offsetHeight || 40; let x = Math.max(bw / 2 + 4, Math.min(bredd - bw / 2 - 4, p[0])), y = p[1];
    for (let f = 0; f < 4; f++) { const k = lagda.find((q) => Math.abs(q.x - x) < (q.w + bw) / 2 + 3 && Math.abs(q.y - y) < (q.h + bh) / 2 + 3); if (!k) break; y = k.y - (k.h + bh) / 2 - 4; }
    y = Math.max(bh + 70, y); lagda.push({ x, y, w: bw, h: bh });
    e.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`; }
  for (const e of [...box.children]) if (!sett.has(e.dataset.id)) e.remove(); }

// slutet av striden
async function avsluta() {
  const B = BT.B, party = B.heroes.map((u) => u.id); BT.val = null; visaHandling(false);
  if (B.ovning) { play('victory'); S3.banner(T('Well trained!', 'Bra tränat!'), T('Training arena', 'Träningsarenan'), '#ffd060'); await S3.seger(B); st8('ovning_klar');
    const lan = BT.q.lan && kanLanaAurelia() && erbjFar(); if (lan) erbjVisat();
    modal(`<h2 class="mitt" style="color:var(--guld)">\uE005 ${T('Well trained!', 'Bra tränat!')}</h2><p class="mitt dim">${T('The arena gives no rewards. Win quests and bounties for gold and XP.', 'Arenan ger ingen belöning. Vinn uppdrag och jakter för guld och erfarenhet.')}</p>
      ${lan ? `<div class="panel" style="padding:0;overflow:hidden;margin:8px 0"><img src="${BILD}f-aurelia.jpg" alt="" style="width:100%;max-height:190px;object-fit:cover;object-position:50% 18%;display:block"><div style="padding:10px 12px"><b style="font:800 18px var(--rub);color:var(--guld)">${T('Keep Aurelia in your keep', 'Ta med Aurelia i borgen')}</b><br><small class="dim">${pnamn('sunlancer', 1)}</small><div class="knapprad"><button class="btn" id="bAurKop" ${canBuy() ? '' : 'disabled'}>${priceText('sunlancer')}</button></div></div></div>` : ''}`,
      (r) => { r.querySelector('.stang').onclick = r.querySelector('#bTillBorg').onclick = () => { S3.rensa(); visa('borg'); }; r.querySelector('#bIgen').onclick = () => { stangModal(); S3.rensa(); traning(BT.q.lan); };
        const ak = r.querySelector('#bAurKop'); if (ak) ak.onclick = async () => { ak.disabled = true; st8('kop_tryck_sunlancer'); st8('prova_aurelia_kop'); const x = await buy('sunlancer'); if (x === 'ok') { S3.rensa(); stangModal(); efterKop('sunlancer'); visa('borg'); } else { if (x === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); else if (x === 'pending') toast(T('Waiting for approval.', 'Köpet väntar på godkännande.')); ak.disabled = !canBuy(); } }; },
      `<div class="knapprad"><button class="btn sek" id="bTillBorg">${T('To the keep', 'Till borgen')}</button><button class="btn" id="bIgen">${T('Again', 'Igen')}</button></div>`); return; }
  if (B.skillsUsed) bumpDaily('spell5', B.skillsUsed);
  if (B.bursts) { bumpDaily('burst2', B.bursts); S.stats.bursts = (S.stats.bursts | 0) + B.bursts; }
  if (B.weakHits) bumpDaily('weak4', B.weakHits);
  S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; B.items.fea = S.feathers; persist();
  if (B.over === 'win') {
    play('victory'); S3.banner(T('Victory!', 'Seger!'), qNamn(BT.q), '#ffd060'); await S3.seger(B);
    const forsta = !S.firstWin, stars = CB.starsFor(B), r = winRewards({ q: BT.q, kills: B.kills, stars, turns: B.turns, stolen: B.stolen, party }); brannBelöning(r); if (BT.q.kind === 'vinter') { S.vinter = today(); S.gold += BT.q.gold; r.gold += BT.q.gold; S.feathers = (S.feathers | 0) + 1; r.vinterFj = 1; persist(); st8('vinterjakt_vunnen'); } if (BT.q.kind === 'mardrom') { S.mard = S.mard || {}; (S.mard[BT.q.r] = S.mard[BT.q.r] || [])[BT.q.i] = 1; S.gold += r.gold; r.gold *= 2; persist(); st8('mardrom_vunnen'); } const svit = bumpStreak(); if (svit.milestone) { S.feathers = (S.feathers | 0) + 1; r.svit = svit.milestone; persist(); st8('svit_' + svit.milestone); } rapporteraDag(); markDay();
    await S3.nivaUpp(r.ups.map((x) => ({ u: B.heroes.find((h) => h.id === x.id), niva: x.to })).filter((x) => x.u));
    if (forsta) st8('forsta_vinst'); st8('strid_vunnen'); st8(BT.q.kind === 'bounty' ? 'jakt_vunnen' : `uppdrag_${(BT.q.r | 0) + 1}_${(BT.q.i | 0) + 1}`); if (BT.q.boss && r.first) st8('boss_' + ((BT.q.r | 0) + 1)); if (stars === 3) st8('tre_stjarnor'); if (r.newHero) st8('ny_hjalte');
    BT.efter = { stars, r, q: BT.q }; segerModal(stars, r, B);
  } else { play('defeat'); st8('strid_forlorad'); S3.banner(T('Defeated…', 'Besegrade …'), T('The party fell', 'Hjältarna föll'), '#ff8a7a'); await S3.nederlag(); nederlagModal(); }
}
function segerModal(stars, r, B) {
  const q = BT.q, ny = r.newHero ? heroById(r.newHero) : null;
  // nytt föremål som gör någon i gruppen starkare: sätt på det direkt härifrån (rapporten 2m5)
  const redo = S.party.map(heroById).filter((h) => h && upgradeReady(h));
  const ups = r.ups.map((x) => { const h = heroById(x.id), nya = CLASSES[h.cls].skills.filter(([l]) => l > x.from && l <= x.to).map(([, id]) => L(SKILLS[id].n)); return `<div class="rad"><img class="portr" src="${portratt(h.cls)}" alt=""><div class="f"><b>${T('{0} reaches level {1}!', '{0} når nivå {1}!', h.name, x.to)}</b><small>${nya.length ? T('New skill: {0}', 'Ny förmåga: {0}', nya.join(', ')) : T('Stronger in every stat', 'Starkare i alla värden')}</small></div></div>`; }).join('');
  const kriterier = [[T('Win the battle', 'Vinn striden'), true], [T('Nobody fell', 'Ingen hjälte föll'), !B.anyKO], [T('{0} turns at most ({1})', 'Högst {0} turer ({1})', q.par, B.turns), B.turns <= q.par]];
  const guldFore = S.gold - r.gold;
  modal(`<span class="pill segerguld"><i class="ikon guld">\uE001</i><span class="vGuld">${fmt(guldFore)}</span></span><h2 class="mitt" style="color:var(--guld);font-size:30px">${T('Victory!', 'Seger!')}</h2><p class="dim mitt" style="margin:2px 0">${qNamn(q)}</p>
    <div class="stjarnor">${[0, 1, 2].map((k) => `<span class="${k < stars ? 'ja' : ''}" style="animation-delay:${0.2 + k * 0.25}s">${k < stars ? '\uE014' : '\uE015'}</span>`).join('')}</div>
    <p class="dim mitt" style="font-size:12px;margin:0 0 8px">${kriterier.map(([t, ok]) => `${ok ? '\uE016' : '\uE018'} ${t}`).join(' · ')}</p>
    ${ny ? `<div class="panel" style="padding:0;overflow:hidden;margin:8px 0"><img src="${`${BILD}f-${HJ[ny.cls]}-seger.jpg`}" alt="" style="width:100%;max-height:260px;object-fit:cover;object-position:50% 20%;display:block"><div style="padding:10px 12px"><b style="font:800 20px var(--rub);color:var(--guld)">${T('{0} joins your keep!', '{0} ansluter till borgen!', ny.name)}</b><br><small class="dim">${L(CLASSES[ny.cls].name)}: ${L(CLASSES[ny.cls].trait)}</small></div></div>` : ''}
    ${r.brann ? `<div class="rad"><img class="portr" src="${portratt('bastion')}" alt=""><div class="f"><b style="color:var(--guld)">${T('{0} joins your keep!', '{0} ansluter till borgen!', 'Brann')}</b><small>${L(CLASSES.bastion.name)}: ${L(CLASSES.bastion.trait)}</small></div></div>` : ''}
    <div class="rad" id="guldRad"><i class="ikon guld">\uE001</i><div class="f"><b>${T('+{0} gold', '+{0} guld', fmt(r.gold))}</b><small>${r.first ? T('The first win gives an extra reward', 'Första gången ger extra belöning') : T('From the monsters', 'Från monstren')}${B.stolen ? ` · ${T('{0} stolen by Kit', '{0} stulet av Kit', fmt(B.stolen))}` : ''}</small></div></div>
    ${r.svit ? `<div class="rad svitrad"><span class="mport" style="border-color:#ff8a3a">\uE025</span><div class="f"><b>${T('{0} days played!', '{0} dagar spelade!', r.svit)}</b><small>${T('+{0} Dawn Feather', '+{0} gryningsfjäder', 1)}</small></div></div>` : ''}
    ${r.vinterFj ? `<div class="rad"><span class="ikon">\uE002</span><div class="f"><b>${T('+{0} Dawn Feather', '+{0} gryningsfjäder', 1)}</b><small>\uE019 ${T('Winter hunt', 'Vinterjakt')}</small></div></div>` : ''}
    <div class="rad"><span class="ikon">\uE003</span><div class="f"><b>${T('+{0} XP', '+{0} erfarenhet', fmt(r.xp))}</b><small>${T('for everyone in the party', 'till alla i gruppen')}</small></div></div>
    ${ups}${r.items.map((id) => { const it = itemInfo(id); return `<div class="rad"><span class="ikon">\uE029</span><div class="f"><b>${foremalNamn(id)}</b><small>${T('New item in the bag', 'Nytt föremål i förrådet')}</small></div></div>`; }).join('')}
    ${redo.length ? `<div class="knapprad"><button class="btn sek" id="bSattPa">${T('Put on the new gear: {0}', 'Sätt på det nya: {0}', redo.map((h) => h.name).join(', '))}</button></div>` : ''}`, (rr) => {
    const sp = rr.querySelector('#bSattPa'); if (sp) sp.onclick = () => { let n = 0; for (const h of redo) n += autoEquip(h); toast(T('{0} new pieces of gear put on.', '{0} nya föremål på.', n)); sp.disabled = true; synkaBorgHjaltar(); };
    setTimeout(() => { const g = rr.querySelector('#guldRad'); if (g && !$('#modal').hidden) { play('coins'); guldFlyg(g, guldFore); } }, 900);
    const ut = async () => { S3.rensa(); await visa('karta'); const e = BT.efter; BT.efter = null;
      // låt hjältarna gå klart till nästa uppdrag innan en ruta läggs över kartan (rapporten 2a7)
      if (KARTA.figs.some((f) => f.gang)) await new Promise((ok) => setTimeout(ok, 2300)); return efterSeger(e); };
    rr.querySelector('.stang').onclick = ut;
    rr.querySelector('#bKarta').onclick = ut;
    rr.querySelector('#bNasta').onclick = async () => { const n = nextStory(), oppna = () => { if (n && n.r < SPELBARA) forberedModal(n.r, n.i); else toast(T('More areas coming soon!', 'Fler områden kommer snart!')); };
      if (await ut()) { stangModal.sedan = oppna; return; } oppna(); }; // efter erbjudandet eller notisfrågan öppnas nästa uppdrag ändå (4m13)
  }, `<div class="knapprad"><button class="btn sek" id="bKarta">${T('To the map', 'Till kartan')}</button><button class="btn" id="bNasta">${T('Next quest', 'Nästa uppdrag')}</button></div>`);
}
// förlusten (rapporten 2m6 och 2p3): varför det gick dåligt och vad man kan göra, och fjädrar att köpa när de är slut
function forlustRad() { const B = BT.B, q = BT.q, grp = B.heroes.map((u) => heroById(u.id)).filter(Boolean), snitt = Math.round(grp.reduce((a, h) => a + h.lvl, 0) / Math.max(1, grp.length)), tips = [];
  if (snitt < q.lvl) tips.push(T('Your party is level {0} and the quest recommends {1}. Earlier quests and the Training Yard give XP.', 'Gruppen är nivå {0} och uppdraget rekommenderar {1}. Tidigare uppdrag och övningsgården ger erfarenhet.', snitt, q.lvl));
  if (grp.some((h) => upgradeReady(h))) tips.push(T('There is better gear in the bag. Tap Best gear under Heroes.', 'Det finns bättre utrustning i förrådet. Tryck på Sätt på bästa under Hjältar.'));
  else if (bLvl('forge') && forgeList().some((id) => bestUser(id))) tips.push(T('The Forge has gear that makes your heroes stronger.', 'Smedjan har utrustning som gör hjältarna starkare.'));
  if ((B.weakHits | 0) < 2 && B.foes.some((m) => m.weak?.length)) tips.push(T('Use skills the monsters are WEAK to. They do double damage.', 'Använd förmågor som monstren är SVAGA mot. De gör dubbel skada.'));
  if (!tips.length) tips.push(T('Guard when a monster gathers power, and heal before someone falls.', 'Försvara dig när ett monster samlar kraft, och läk innan någon faller.'));
  return tips.slice(0, 2).map((t) => `<div class="rad"><span class="ikon">\uE026</span><div class="f"><small style="color:var(--ink);font-size:13.5px">${t}</small></div></div>`).join(''); }
function vackAlla() { const B = BT.B; st8('fjader_anvand'); S.feathers--; B.items.fea = S.feathers; persist();
  for (const u of B.heroes) { u.hp = u.mhp; u.mp = Math.max(u.mp, Math.round(u.mmp * 0.5)); u.st = {}; } B.over = null; stangModal(); S3.aterupplivaAlla(B); hud(); turer(); }
function nederlagModal() { const f = S.feathers | 0, kopa = f <= 0 && hasProduct('feathers') && erbjFar(); if (kopa) erbjVisat();
  modal(`<h2 class="mitt" style="color:#ff8a7a">${T('Defeated…', 'Besegrade …')}</h2><p class="dim mitt">${T('A Dawn Feather wakes the whole party with full health, and the battle goes on.', 'Hjältarna föll. En gryningsfjäder väcker hela gruppen med full hälsa, och striden fortsätter.')}</p>${forlustRad()}${BT.q?.kind !== 'ovning' ? `<div class="rad"><span class="mport" style="border-color:var(--kant)">\uE005</span><div class="f"><b>${T('Training arena', 'Träningsarenan')}</b><small>${T('Try every skill and the Dawnburst for free.', 'Prova alla förmågor och superslaget gratis.')}</small></div><button class="btn liten sek" id="bTraningF">${T('Train in the arena', 'Träna i arenan')}</button></div>` : ''}`, (r) => {
    r.querySelector('.stang').onclick = retirera; r.querySelector('#bRet').onclick = retirera;
    const tf = r.querySelector('#bTraningF'); if (tf) tf.onclick = () => { st8('forlust_trana'); retirera(); setTimeout(traning, 400); }; // (4m8)
    r.querySelector('#bFj').onclick = async () => { if ((S.feathers | 0) > 0) return vackAlla();
      const b = r.querySelector('#bFj'); b.disabled = true; st8('kop_tryck_feathers'); st8('forlust_kop'); const x = await buy('feathers');
      if (x === 'ok' && (S.feathers | 0) > 0) { uppdateraVarden(); vackAlla(); } else { if (x === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); else if (x === 'pending') toast(T('Waiting for approval.', 'Köpet väntar på godkännande.')); b.disabled = !canBuy(); } };
  }, `<div class="knapprad"><button class="btn sek" id="bRet">${T('Retreat', 'Retirera')}</button>${kopa ? `<button class="btn" id="bFj" ${canBuy() ? '' : 'disabled'}>\uE003 ${T('5 Dawn Feathers', '5 fjädrar')} · ${priceText('feathers')}</button>` : `<button class="btn" id="bFj" ${f > 0 ? '' : 'disabled'}>${T('Use a Dawn Feather', 'Använd fjäder')} (${f})</button>`}</div>`); }
function retirera() { st8('retratt'); const B = BT.B, r = loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id), q: BT.q }); S3.rensa(); visa('karta'); toast(T('The heroes got {0} XP from the fight.', 'Hjältarna fick {0} erfarenhet.', fmt(r.xp))); }

// ---------- laddning och start
function laddarVisa(text, andel = 0) { const e = $('#laddar'); if (text == null) { e.hidden = true; return; } e.hidden = false; $('#laddarText').textContent = text; e.querySelector('i').style.width = (andel * 100).toFixed(0) + '%'; }
async function spela() {
  $('#bSpela').disabled = true; $('#laddbar').hidden = false; ensureStart(); brannVidStart();
  const filer = [...new Set(S.heroes.map((h) => 'h_' + HJ[h.cls])), 'h_tornling'], prog = {};
  await Promise.all(filer.map((f) => laddaModell(f, (n, t) => { prog[f] = t ? n / t : 0.5; $('#laddbar i').style.width = (100 * Object.values(prog).reduce((a, b) => a + b, 0) / filer.length).toFixed(0) + '%'; }).catch(() => null)));
  await synkaBorgHjaltar(); byggKartVarld();
  await visa('borg'); if (!guideKlar()) startaGuide(); else if (brannVidStart.ny) setTimeout(brannModal, 800); else valkommen();
}
// «Välkommen tillbaka» efter minst 4 timmar borta: skattkammarens guld, gåvan och uppgifterna, och Hämta allt (4m10)
function valkommen() { const b = borta; borta = 0; if (b < 4 * HOUR || !S.firstWin || !guideKlar() || guidePagar()) return;
  const g = treasuryAmount(), fullH = Math.floor((Date.now() - S.treasuryT - treasuryCap()) / HOUR), gava = giftReady(), dl = dailyLeft();
  if (g <= 0 && !gava) return; st8('valkommen');
  modal(`<h2 class="mitt" style="color:var(--guld)">${T('Welcome back!', 'Välkommen tillbaka!')}</h2><p class="mitt dim" style="font-size:13.5px">${T('You were away for {0} h. This is waiting:', 'Du var borta i {0} h. Det här väntar:', Math.floor(b / HOUR))}</p>
    ${g > 0 ? `<div class="rad" id="vtGuld"><i class="ikon guld">\uE001</i><div class="f"><b>${T('{0} gold in the Treasury', '{0} guld i skattkammaren', fmt(g))}</b><small>${fullH >= 1 ? T('Full for {0} h. Upgrade it to hold more.', 'Full sedan {0} h. Bygg ut den så rymmer den mer.', fullH) : T('{0} gold an hour', '{0} guld i timmen', fmt(treasuryRate()))}</small></div></div>` : ''}
    ${gava ? `<div class="rad"><span class="mport" style="border-color:var(--guld)">\uE00E</span><div class="f"><b>${T('Daily gift', 'Dagens gåva')}</b><small>${T('A new card is ready.', 'Ett nytt kort väntar.')}</small></div></div>` : ''}
    ${dl ? `<div class="rad"><span class="mport" style="border-color:var(--kant)">\uE00F</span><div class="f"><b>${T('Daily tasks', 'Dagens uppgifter')}</b><small>${T('{0} left today', '{0} kvar i dag', dl)}</small></div></div>` : ''}`,
    (r) => { r.querySelector('#bAllt').onclick = () => { const fore = S.gold, x = collectTreasury(); let gv = null; if (giftReady()) { gv = takeGift(); st8('gava'); } play('coins'); st8('valkommen_hamta'); uppdateraVarden();
      const rad = r.querySelector('#vtGuld') || r.querySelector('#bAllt'); guldFlyg(rad, fore); toast(T('+{0} gold', '+{0} guld', fmt(x + (gv ? (gv.gold | 0) + (gv.bonus | 0) : 0)))); setTimeout(() => { stangModal(); if (gv) gavaModal(gv); }, 700); }; },
    `<div class="knapprad"><button class="btn" id="bAllt">${T('Collect all', 'Hämta allt')}</button></div>`); }
$('#bSpela').onclick = spela;
// mätningen (rapporten 2p1): samma händelser som 1.0, med version 2.0 så att tornet kan jämföra
try { window.stats8?.start(STATS_APP, { version: VER3D, befintlig: !isNew }); } catch { /* ingen statistik */ }
if (isNew) st8('intro_start'); st8('session');
let borta = S.lastSeen ? Date.now() - S.lastSeen : 0;
markSession(); markDay();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { borta = S.lastSeen ? Date.now() - S.lastSeen : 0; markSession(); markDay(); if (!$('#borg').hidden && $('#modal').hidden) valkommen(); } else { touch(); persist(); } });
$('#bOm').onclick = () => modal(`<h2>${T('Start over?', 'Börja om?')}</h2><p class="dim">${T('The preview save is deleted. The app is not affected.', 'Provets sparläge raderas. Appen påverkas inte.')}</p><div class="knapprad"><button class="btn" id="bJa">${T('Start over', 'Börja om')}</button></div>`, (r) => { r.querySelector('#bJa').onclick = () => { nollstall(); location.reload(); }; });
if (S.heroes.length) { $('#bOm').hidden = iAppen; $('#bSpela').textContent = T('Continue', 'Fortsätt'); }
if (iAppen) { $('#titelText').textContent = T('Defend Dawnkeep with your heroes.', 'Försvara Gryningsborgen med dina hjältar.');
  try { window.Capacitor?.Plugins?.CapacitorUpdater?.notifyAppReady?.(); } catch { /* ok */ } // annars rullar självuppdateringen tillbaka
  tellServer(); loadMore();   // listan «Fler spel» hämtas i förväg; borgkoden finns innan spelaren öppnar Vänner
  startNotify(() => { if (vy !== 'strid' && $('#modal').hidden && $('#titel').hidden) visa('borg'); });
  startShop((k) => { if (k) toast(T('Thank you! {0} is yours.', 'Tack! {0} är ditt.', pnamn(k))); efterKop(); if (!$('#butik').hidden) ritaButik(); }); }

oversattSidan();
laddarVisa(T('Loading the world …', 'Laddar världen …'), 0);
await laddaProps([...BORG_PROPS, ...NATUR_PROPS], (a) => laddarVisa(T('Loading the world …', 'Laddar världen …'), a));
laddarVisa(null);
byggBorgVarld(); S3.init({ scen: $('#scen'), tal: $('#tal'), banner: $('#banner'), flash: $('#flash'), vinj: $('#vinj'), hud });
ritaOmraden(); storleksandring(); borgKamera(true);
requestAnimationFrame(loop);

// ---------- styrning för proven (?test=1)
window.spel = { visa, startaStrid: (r = 0, i = 0) => startaStrid(storyQuest(r, i)), auto: (b) => { if (!!b !== BT.auto) $('#bAuto').click(); }, fart: (f) => { BT.fart = f; S3.satFart(f); },
  lage: () => ({ vy, skarm: SKARMAR.find((k) => !$('#' + k).hidden), strid: BT.B ? { over: BT.B.over, wave: BT.B.wave, turns: BT.B.turns, val: !!BT.val } : null, modal: !$('#modal').hidden, guld: S.gold, stj: totalStars(), hjaltar: S.heroes.map((h) => `${h.name} ${h.lvl}`) }),
  spela, S, steg, valj, malMonster, BT, BORG, cam, addHero };
window.klar = true;
void [THREE, cam, vinkel, TEST, regionOpen];
