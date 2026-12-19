// Dawnkeep Heroes som spelbart prov i 3D-animestil (Carl 18 dec: «bygg detta till ett spelbart spel»).
// Spelets regler är de riktiga: uppdragen, monstren, värdena, turordningen och belöningarna kommer från js/data.js,
// js/combat.js och js/state.js. Här finns bara skärmarna och 3D-visningen. Provet sparar under egna nycklar.
import './lagring.js';
import '../../../js/stats8.js';
import { nollstall, iAppen } from './lagring.js';
import { buy, restore, startShop, canBuy, priceText, hasProduct } from '../../../js/shop.js';
import { THREE, V, Figur, Kamera, nyVarld, slappVarld, laddaModell, laddaProps, finnsModell, rendera, storlek, ren, cam, skarm, vinkel, TEST } from './motor.js';
import { byggBorg, BORG_PROPS } from './borg.js';
import { byggKarta, NATUR_PROPS } from './natur.js';
import * as S3 from './strid3d.js';
import { startaGuide, stegGuide, guideKlar, visaTips } from './guide.js';
import { L, T, fmt, oversattSidan, LANG, LANGS, setLang, langName } from './text.js';
import { musicOn, soundOn, setMusic, setSfx, play, music, unlock } from '../../../js/sound.js';
import { notisOn, setNotis, canAsk, askOnce, declineAsk } from '../../../js/notify.js';
import { happyMoment } from '../../../js/rate.js';
import { WEB, APP_STORE_ID, STATS_APP } from '../../../js/config.js';
import { startNotify } from '../../../js/notify.js';
import { HJ, monInfo } from './strid3d.js';
import { HJALTAR } from '../arena/drag.js';
import { SKILLS, BURSTS, CLASSES, MONSTERS, REGIONS, BUILDINGS, B_ORDER, ELEM, TIERS, itemInfo } from '../../../js/data.js';
import * as CB from '../../../js/combat.js';
import {
  S, persist, ensureStart, heroById, stats, power, skillsOf, xpNeed, potions, ethers, winRewards, loseRewards, bumpDaily, bumpStreak,
  questOpen, starsOf, totalStars, nextStory, storyQuest, questsDone, regionOpen, bLvl, upCost, upgrade, treasuryAmount, treasuryRate, treasuryCap, treasuryFull,
  collectTreasury, applyYard, offerLeft, owns, isNew, markSession, markDay, touch, forgeList, buyItem, itemPrice, itemName, bestUser, upgradeReady, autoEquip, PRODUCTS, ORDER, HOUR, kop, equip, canWear, unequip, bestFor, gearDiff,
} from '../../../js/state.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const BILD = window.BILDER || '../../../shots/mockup/';
// ett område går att spela när alla dess monster finns som Blender-modeller (h_<id>.glb)
const OMR_NYCKEL = { meadow: 'ang', forest: 'skog', crypt: 'krypta', volcano: 'glod', dusk: 'skymning' };
const omrNyckel = (r) => OMR_NYCKEL[REGIONS[r].bg] || 'ang';
const spelbar = (r) => REGIONS[r].quests.every((q) => q.waves.every((w) => w.every((m) => finnsModell(monInfo(m).fil))));
const SPELBARA = REGIONS.findIndex((_, r) => !spelbar(r)) < 0 ? REGIONS.length : REGIONS.findIndex((_, r) => !spelbar(r));
const ANSB = window.ANSIKTEN || '../../blender/ansikten/jpg/';
const portratt = (cls) => `${BILD}p-${HJ[cls]}.jpg`;
const helbild = (cls) => (['rowan', 'pell', 'aurelia', 'kit'].includes(HJ[cls]) ? `${BILD}f-${HJ[cls]}.jpg` : `${BILD}pg-${HJ[cls]}.jpg`);
// monstrens porträtt: ansiktsbilden (samma som på modellen), törnlingen har ett eget porträtt
const mbild = (mid) => { const a = monInfo(mid).ans; return a === 'tornling' ? `${BILD}p-tornling.jpg` : `${ANSB}${a}-neutral.jpg`; };
const mportratt = (mid) => `<img class="portr mon" src="${mbild(mid)}" alt="">`;
const elNamn = (e) => L(ELEM[e]);
// föremålets namn som i 1.0: «Steel Sword» på engelska, annars «Svärd (Stål)»
const foremalNamn = (id) => { const it = itemInfo(id); if (!it) return ''; const tn = L(TIERS[it.t - 1]), n = itemName(L, id); return LANG === 'en' ? `${tn} ${n}` : `${n} (${tn})`; };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => { e.style.opacity = 0; }, 2200); }

// ---------- renderaren och slingan
$('#scen').append(ren.domElement);
let vy = 'titel', last = performance.now();
const BORG = { W: null, ank: null, figs: [], kam: new Kamera() }, KARTA = { W: null, data: null, figs: [], kam: new Kamera(), pan: 0, r: 0, byggd: -1 };
function storleksandring() { const W = innerWidth, H = innerHeight; storlek(W, H); S3.fxResize(H); }
addEventListener('resize', storleksandring);

function loop(t) { const dt = Math.min((t - last) / 1000, 0.05); last = t; steg(dt); requestAnimationFrame(loop); }
function steg(dt) {
  stegGuide();
  if (vy === 'strid') { S3.steg(dt); rendera(S3.varld().scene); stridEtiketter(); return; }
  if (vy === 'karta') { stegKarta(dt); rendera(KARTA.W.scene); return; }
  stegBorg(dt); rendera(BORG.W.scene);
}

// ---------- borgen
function byggBorgVarld() { BORG.W = nyVarld({ skugga: 14 }); BORG.ank = byggBorg(BORG.W); }
async function synkaBorgHjaltar() {
  for (const f of BORG.figs) f.ta_bort(); BORG.figs = [];
  const hs = S.heroes.slice(0, 7);
  for (let i = 0; i < hs.length; i++) { const h = hs[i], n = HJ[h.cls]; let g; try { g = await laddaModell('h_' + n); } catch { continue; }
    const f = new Figur(BORG.W, g, n, HJALTAR[n], { h: 1.75 }); const [x, z, r] = BORG.ank.platser[i]; f.pos.set(x, 0, z); f.rot = r; f.h = h; BORG.figs.push(f); }
}
function borgKamera(direkt) { const st = innerWidth / innerHeight < 0.9; if (st) BORG.kam.satt(V(0, 15.5, 21.5), V(0, 0.2, -1.6), 56, 2, direkt); else BORG.kam.satt(V(0, 7.4, 11.0), V(0, 1.0, -1.9), 44, 2, direkt); }
let borgT = 0;
function stegBorg(dt) { borgT += dt; for (const f of BORG.figs) f.update(dt);
  if (vy === 'titel') { const a = borgT * 0.08; BORG.kam.satt(V(Math.sin(a) * 13, 6.5, Math.cos(a) * 13), V(0, 1.2, -1.5), 46, 1); }
  BORG.kam.steg(dt, borgT);
  if (BORG.W.essja) BORG.W.essja.material.emissiveIntensity = 1.8 + Math.sin(borgT * 9) * 0.5;
  if (vy === 'borg') borgEtiketter(); }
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
  KARTA.W = nyVarld({ skugga: 10 }); KARTA.data = byggKarta(KARTA.W, omrNyckel(r)); KARTA.byggd = r; KARTA.r = r; }
// senaste området som är öppet och spelbart (dit nästa uppdrag leder)
const aktuelltOmrade = () => { const n = nextStory(); if (n && n.r < SPELBARA) return n.r; let r = 0; while (r + 1 < SPELBARA && regionOpen(r + 1)) r++; return r; };
async function synkaKarta() {
  for (const f of KARTA.figs) f.ta_bort(); KARTA.figs = [];
  const R = KARTA.r, N = KARTA.data.noder, d = Math.min(questsDone(R), 6), nod = N[Math.max(0, d - (d >= 6 ? 1 : 0))];
  const grp = S.party.map(heroById).filter(Boolean);
  const off = [[-0.18, 0.12], [0.2, 0.15], [0, -0.2]];
  for (let i = 0; i < grp.length; i++) { const n = HJ[grp[i].cls]; const g = await laddaModell('h_' + n); const f = new Figur(KARTA.W, g, n, HJALTAR[n], { h: 0.75 });
    const p = (d > 0 ? N[d - 1] : V(-6.6, 0.03, 2.8)).clone(); f.pos.set(p.x + off[i][0], 0.22, p.z + off[i][1]); f.rot = 0.5; KARTA.figs.push(f); }
  if (d < 6) { const q = REGIONS[R].quests[d], mid = q.waves[q.waves.length - 1][0], m = monInfo(mid); let g, ans = m.ans, ton = null, sk = 0.9;
    try { g = await laddaModell(m.fil); } catch { g = await laddaModell('h_tornling'); ans = 'tornling'; ton = m.ers?.ton; sk = 0.9 * (m.ers?.skala || 1); }
    const f = new Figur(KARTA.W, g, ans, {}, { h: q.boss ? 1.4 : sk, ton, monster: true }); f.pos.copy(N[d]).setY(0.22); f.rot = -0.8; KARTA.figs.push(f); }
  KARTA.pan = Math.max(-4, Math.min(4, N[d < 6 ? d : 5].x));
  void nod;
}
function kartKamera(direkt) { const st = innerWidth / innerHeight < 0.9;
  if (st) KARTA.kam.satt(V(KARTA.pan * 0.85, 10.5, 9.6), V(KARTA.pan, 0, 0.7), 50, 3, direkt); else KARTA.kam.satt(V(0, 8.2, 8.0), V(0, 0, 0.6), 36, 3, direkt); }
let kartT = 0;
function stegKarta(dt) { kartT += dt; for (const f of KARTA.figs) f.update(dt); if (KARTA.W.kvarn) KARTA.W.kvarn.rotation.z += dt * 0.6;
  KARTA.data.ringar.forEach((r, i) => { r.scale.setScalar(i === Math.min(questsDone(KARTA.r), 5) ? 1 + Math.sin(kartT * 4) * 0.08 : 1); });
  kartKamera(false); KARTA.kam.steg(dt, kartT); kartEtiketter(); }
function kartEtiketter() { const box = $('#kartEtiketter'), scen = $('#scen'), N = KARTA.data.noder;
  N.forEach((p, i) => { let e = box.querySelector(`[data-i="${i}"]`);
    if (!e) { e = document.createElement('button'); e.className = 'etikett nod'; e.dataset.i = i; e.onclick = () => { if (questOpen(KARTA.r, i)) forberedModal(KARTA.r, i); else toast(T('Win the quest before first.', 'Klara uppdraget innan först.')); }; box.append(e); }
    const R = KARTA.r, q = REGIONS[R].quests[i], st = starsOf(R, i), open = questOpen(R, i), nasta = open && st === 0;
    const html = `${q.boss ? '☠' : i + 1}<span class="stj">${st ? '★'.repeat(st) + '☆'.repeat(3 - st) : open ? '' : '🔒'}</span>`;
    if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; }
    e.classList.toggle('boss', !!q.boss); e.classList.toggle('last', !open); e.classList.toggle('nasta', nasta);
    const [x, y] = skarm(p.clone().add(V(0, 0.1, 0)), scen); e.style.left = x.toFixed(0) + 'px'; e.style.top = y.toFixed(0) + 'px'; e.style.transform = ''; });
}
{ let dra = null; const s = $('#scen');
  s.addEventListener('pointerdown', (e) => { if (vy === 'karta') dra = { x: e.clientX, p: KARTA.pan }; });
  addEventListener('pointermove', (e) => { if (dra && vy === 'karta') KARTA.pan = Math.max(-4.5, Math.min(4.5, dra.p - (e.clientX - dra.x) / innerWidth * 9)); });
  addEventListener('pointerup', () => { dra = null; });
  s.addEventListener('click', (e) => { if (vy === 'strid') stridKlick(e); }); }
function ritaOmraden() {
  $('#omraden').innerHTML = REGIONS.map((r, i) => { const las = i >= SPELBARA || !regionOpen(i); return `<button aria-pressed="${i === KARTA.r}" data-r="${i}" style="${las ? 'opacity:.55' : ''}">${las ? '🔒 ' : ''}${L(r.name)}</button>`; }).join('');
  const o = $('#omraden'), pil = () => { const kvar = o.scrollWidth - o.clientWidth - o.scrollLeft > 8; $('#omrPil').hidden = !kvar; o.classList.toggle('slut', !kvar); };
  o.onscroll = pil; requestAnimationFrame(() => { o.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); pil(); });
  $('#omraden').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; const r = +b.dataset.r;
    if (r >= SPELBARA) return toast(T('This area is coming soon.', 'Det här området kommer snart.'));
    if (!regionOpen(r)) return toast(T('Defeat the boss in {0} first.', 'Besegra bossen i {0} först.', L(REGIONS[r - 1].name)));
    if (r === KARTA.r) return; KARTA.r = r; musik(); byggKartVarld(r); ritaOmraden(); $('#kartNamn').textContent = L(REGIONS[r].name); await synkaKarta(); kartKamera(true); }; }

// ---------- skärmbyten
const SKARMAR = ['titel', 'borg', 'karta', 'hjaltar', 'butik', 'strid'];
async function visa(s) {
  for (const k of SKARMAR) $('#' + k).hidden = k !== s;
  $('#meny').hidden = !['borg', 'karta', 'hjaltar', 'butik'].includes(s);
  $$('#meny button').forEach((b) => b.setAttribute('aria-current', b.dataset.s === s));
  stangModal(); uppdateraVarden();
  if (s === 'borg' || s === 'hjaltar' || s === 'butik') { if (vy !== 'borg') { vy = 'borg'; borgKamera(true); } }
  if (s === 'borg') { applyYard(); if (S.firstWin) setTimeout(() => visaTips('borgen'), 600); const n = nextStory(); $('#ctaNamn').textContent = n ? (n.r < SPELBARA ? L(REGIONS[n.r].quests[n.i].n) : T('More areas coming soon!', 'Fler områden kommer snart!')) : T('Everything is done!', 'Allt är klart!'); }
  if (s === 'karta') { if (vy !== 'karta' && !visa.behall) KARTA.r = aktuelltOmrade(); visa.behall = false; byggKartVarld(KARTA.r); ritaOmraden(); $('#kartNamn').textContent = L(REGIONS[KARTA.r].name); await synkaKarta(); vy = 'karta'; kartKamera(true); }
  if (s === 'hjaltar') { ritaHjaltar(); st8('hjaltar_oppnad'); }
  if (s === 'butik') { ritaButik(); st8('butik_oppnad'); }
  if (s === 'karta') st8('karta_oppnad');
  if (s === 'strid') vy = 'strid';
  musik();
}
// musiken: borgen, områdets slinga på kartan och strid eller boss i striden (samma slingor som 1.0)
const OMR_MUSIK = ['meadow', 'forest', 'crypt', 'ember', 'dusk'];
const musik = () => music(vy === 'strid' ? (BT.q?.boss ? 'boss' : 'battle') : vy === 'karta' ? OMR_MUSIK[Math.min(4, KARTA.r)] : 'keep');
{ const forsta = () => { unlock(); musik(); removeEventListener('pointerdown', forsta); }; addEventListener('pointerdown', forsta); }
// ett kort ljud för varje tryck på en knapp
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled && !b.closest('#handling') && !b.dataset.kop) play('tap'); }, true);
// ---------- inställningarna (rapporten 19 dec, 2u2): samma val som i 1.0
const VER3D = '2.0';
const oppnaLank = (u) => { try { const B = window.Capacitor?.Plugins?.Browser; if (B?.open) B.open({ url: u }); else window.open(u, '_blank'); } catch { location.href = u; } };
function instModal() {
  st8('installningar');
  const vx = (pa) => `<span class="vaxel ${pa ? 'pa' : ''}" aria-hidden="true"></span>`;
  const rad = (id, ik, text, hoger = '') => `<button class="instrad" id="${id}"><span class="ik">${ik}</span>${text}${hoger}</button>`;
  modal(`<h2>${T('Settings', 'Inställningar')}</h2>
    ${rad('iMusik', '♫', T('Music', 'Musik'), vx(musicOn()))}${rad('iLjud', '🔊', T('Sounds', 'Ljud'), vx(soundOn()))}${rad('iNotis', '🔔', T('Notifications', 'Notiser'), vx(notisOn()))}
    ${rad('iSprak', '🌐', T('Language', 'Språk'), `<span class="v">${langName(LANG)}</span>`)}${rad('iGuide', '▶', T('Play the guide again', 'Spela guiden igen'))}
    ${rad('iAterstall', '↺', T('Restore purchases', 'Återställ köp'))}${rad('iBetyg', '♥', T('Rate Dawnkeep Heroes', 'Betygsätt Dawnkeep Heroes'))}
    ${rad('iIntegritet', '🔒', T('Privacy', 'Integritet'))}${rad('iHjalp', '?', T('Support', 'Hjälp'))}
    <p class="dim mitt" style="font-size:12px;margin:10px 0 0">Dawnkeep Heroes ${VER3D}</p>`, (r) => {
    r.querySelector('#iMusik').onclick = () => { setMusic(!musicOn()); instModal(); };
    r.querySelector('#iLjud').onclick = () => { setSfx(!soundOn()); instModal(); };
    r.querySelector('#iNotis').onclick = () => { setNotis(!notisOn()); setTimeout(instModal, 300); };
    r.querySelector('#iSprak').onclick = sprakModal;
    r.querySelector('#iGuide').onclick = async () => { stangModal(); await visa('borg'); startaGuide(); };
    r.querySelector('#iAterstall').onclick = async () => { const n = await restore(); toast(n === 'error' ? T('Could not reach the App Store.', 'Det gick inte att nå App Store.') : n > 0 ? T('Purchases restored.', '{0} köp återställda.', n) : T('No purchases to restore.', 'Inga köp att återställa.')); if (n > 0) efterKop(); };
    r.querySelector('#iBetyg').onclick = () => oppnaLank(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`);
    r.querySelector('#iIntegritet').onclick = () => oppnaLank(WEB + 'privacy.html');
    r.querySelector('#iHjalp').onclick = () => oppnaLank(WEB + 'support.html');
  });
}
function sprakModal() {
  modal(`<h2>${T('Language', 'Språk')}</h2><div class="sprakval">${LANGS.map(([id, namn]) => `<button class="btn ${id === LANG ? '' : 'sek'}" data-l="${id}">${namn}</button>`).join('')}</div>`, (r) => {
    r.querySelector('.sprakval').onclick = (e) => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === LANG) instModal(); else { st8('sprak_' + b.dataset.l); setLang(b.dataset.l); } };
  });
}
$('#bInst').onclick = instModal;
$('#meny').onclick = (e) => { const b = e.target.closest('button'); if (b) visa(b.dataset.s); };
$('#bCta').onclick = async () => { const n = nextStory(); await visa('karta'); if (n && n.r < SPELBARA) forberedModal(n.r, n.i); else toast(T('More areas coming soon!', 'Fler områden kommer snart!')); };
function uppdateraVarden() { $$('.vGuld').forEach((e) => { e.textContent = fmt(S.gold); }); $$('.vFjader').forEach((e) => { e.textContent = S.feathers | 0; }); $('#vStj').textContent = totalStars(); }

// ---------- modaler
// rutan: krysset och foten (knapparna) sitter fast, innehållet rullar (rapporten 2u7)
function modal(html, setup, fot = '') { if ($('#modal').hidden) play('oppna'); const m = $('#modal'), r = m.querySelector('.ruta'); r.innerHTML = `<button class="stang" aria-label="${T('Close', 'Stäng')}">✕</button><div class="inne">${html}</div>${fot ? `<div class="fot">${fot}</div>` : ''}`; m.hidden = false; r.querySelector('.stang').onclick = stangModal; m.onclick = (e) => { if (e.target === m) stangModal(); }; setup?.(r); r.querySelector('.inne').scrollTop = 0; }
function stangModal() { if (!$('#modal').hidden) play('stang'); $('#modal').hidden = true; }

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
    + rader.map(({ id, b, vem }) => `<div class="rad" style="${b ? '' : 'opacity:.5'}"><div class="f"><b>${foremalNamn(id)}${antal[id] > 1 ? ` <span class="tagg">×${antal[id]}</span>` : ''}</b><small style="${b ? 'color:#8ee08a;font-weight:800' : ''}">${b ? `${b.h.name} · ${skillnad(b.d)}` : vem.length ? T('Worse than what they have', 'Sämre än det de har') : T('Nobody can use it yet', 'Ingen kan använda den än')}</small></div><button class="btn liten ${b ? '' : 'sek'}" data-kop="${id}" ${S.gold >= itemPrice(id) ? '' : 'disabled'}>${fmt(itemPrice(id))} ●</button></div>`).join('')
    + (plan.list.length > 1 ? `<div class="knapprad"><button class="btn sek" id="bAlla" ${S.gold >= plan.cost ? '' : 'disabled'}>${T('Buy the best for everyone', 'Köp det bästa åt alla')} · ${fmt(plan.cost)} ●</button></div>` : '');
}
function byggnadModal(k) {
  st8(k === 'forge' ? 'ruta_forge' : 'ruta_building');
  const B = BUILDINGS[k], niva = bLvl(k), kost = upCost(k);
  let extra = '';
  if (k === 'treasury') extra = `<div class="rad"><div class="f"><b>${T('{0} gold to collect', '{0} guld att hämta', fmt(treasuryAmount()))}</b><small>${T('{0} gold an hour, holds {1} hours', '{0} guld i timmen, fylls på {1} timmar', fmt(treasuryRate()), Math.round(treasuryCap() / HOUR))}</small></div><button class="btn liten" id="bHamta" ${treasuryAmount() > 0 ? '' : 'disabled'}>${T('Collect', 'Hämta')}</button></div>`;
  if (k === 'treasury' && hasProduct('treasury') && !kop.own.treasury && !kop.own.crown) extra += `<div class="rad"><span class="mport" style="border-color:var(--kant)">💰</span><div class="f"><b>${T('Royal Treasury', 'Dubbel skattkammare')}</b><small>${T('With it: {0} gold an hour, and double gold from every battle.', 'Med den: {0} guld i timmen, och dubbelt guld från varje strid.', fmt(treasuryRate() * 2))}</small></div><button class="btn liten" id="bDubbel" ${canBuy() ? '' : 'disabled'}>${priceText('treasury')}</button></div>`;
  if (k === 'chapel') extra = `<div class="rad"><div class="f"><b>${T('For every quest', 'Till varje uppdrag')}</b><small>${T('{0} potions and {1} ethers in every battle', '{0} läkedrycker och {1} etrar', potions(), ethers())}</small></div></div>`;
  if (k === 'yard') extra = `<div class="rad"><div class="f"><b>${T('{0} XP an hour', '{0} erfarenhet i timmen', BUILDINGS.yard.xp[niva - 1])}</b><small>${T('for heroes below your strongest hero', 'till hjältar under din starkaste hjälte')}</small></div></div>`;
  if (k === 'forge') extra = smedjan();
  modal(`<h2>${L(B.n)}</h2><p class="dim" style="margin:4px 0 8px">${T('Level {0}', 'Nivå {0}', niva)} · ${L(B.d)}</p>${extra}`, (r) => {
    r.querySelector('#bUpp').onclick = () => { if (upgrade(k)) { play('levelup'); st8('bygg_' + k + '_' + bLvl(k)); toast(T('{0} is now level {1}!', '{0} är nu nivå {1}!', L(B.n), bLvl(k))); uppdateraVarden(); byggnadModal(k); } };
    const db = r.querySelector('#bDubbel'); if (db) db.onclick = async () => { db.disabled = true; const x = await buy('treasury'); if (x === 'ok') { toast(T('Thank you! {0} is yours.', 'Tack! {0} är ditt.', pnamn('treasury'))); efterKop(); } else if (x === 'pending') toast(T('Waiting for approval.', 'Köpet väntar på godkännande.')); else if (x === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); byggnadModal(k); };
    const h = r.querySelector('#bHamta'); if (h) h.onclick = () => { const g = collectTreasury(); play('coins'); st8('skattkammare_tomd'); toast(T('+{0} gold', '+{0} guld', fmt(g))); uppdateraVarden(); byggnadModal(k); };
    // köpet tas på direkt av den som får mest nytta (som i 1.0.1, rapporten 2m5)
    r.querySelectorAll('[data-kop]').forEach((b) => { b.onclick = () => { const id = b.dataset.kop, bu = bestUser(id); if (!buyItem(id)) return; st8('smedja_kop');
      if (bu && equip(bu.h, id)) { play('equip'); } if (bu && bu.h.gear[itemInfo(id).slot] === id) toast(T('{0} put on {1}.', '{0} tog på {1}.', bu.h.name, foremalNamn(id))); else toast(T('In the bag.', 'I packningen.')); persist(); uppdateraVarden(); byggnadModal(k); }; });
    const alla = r.querySelector('#bAlla'); if (alla) alla.onclick = () => { let n = 0; for (const x of smedjePlan().list) { if (S.gold < itemPrice(x.id)) break; if (buyItem(x.id) && equip(x.h, x.id)) n++; }
      persist(); if (n) st8('smedja_alla'); if (n) toast(T('{0} heroes got new gear.', '{0} hjältar fick ny utrustning.', n)); uppdateraVarden(); byggnadModal(k); };
  }, `<div class="knapprad"><button class="btn" id="bUpp" ${kost != null && S.gold >= kost ? '' : 'disabled'}>${kost == null ? T('Highest level!', 'Högsta nivån') : T('Upgrade to level {0} · {1} gold', 'Bygg ut till nivå {0} · {1} guld', niva + 1, fmt(kost))}</button></div>`);
}

function forberedModal(r, i) {
  const q = REGIONS[r].quests[i], st = starsOf(r, i);
  const vagor = q.waves.map((w, k) => { const c = {}; w.forEach((m) => { c[m] = (c[m] || 0) + 1; });
    return `<div class="rad">${Object.keys(c).map((m) => mportratt(m)).join('')}<div class="f"><b>${T('Wave {0}', 'Våg {0}', k + 1)}: ${Object.entries(c).map(([m, n]) => `${L(MONSTERS[m].n)}${n > 1 ? ` ×${n}` : ''}`).join(', ')}</b><small>${Object.keys(c).map((m) => (MONSTERS[m].weak || []).map((e) => `<span class="tagg svag">${T('WEAK', 'SVAG')}: ${elNamn(e)}</span>`).join('')).join('')}</small></div></div>`; }).join('');
  const grp = () => S.heroes.map((h) => `<button data-h="${h.id}" aria-pressed="${S.party.includes(h.id)}"><img src="${portratt(h.cls)}" alt="">${h.name} · ${h.lvl}</button>`).join('');
  modal(`<h2>${L(q.n)}</h2><p class="dim" style="margin:4px 0 6px">${q.boss ? T('BOSS', 'Boss') + ' · ' : ''}${T('Recommended level {0}', 'Rekommenderad nivå {0}', q.lvl)} · ${st ? '★'.repeat(st) + '☆'.repeat(3 - st) : T('Not won yet', 'Inte klarat')}</p>
    ${vagor}<h3 style="margin-top:12px;font-size:15px">${T('Your party', 'Gruppen')} <span class="dim" style="font:600 12px var(--txt)">(${T('tap to swap, three at most', 'tryck för att byta, högst tre')})</span></h3><div class="valj" id="grp">${grp()}</div>
    <p class="dim" style="font-size:12.5px;margin:4px 0">${T('With you: {0} potions · {1} ethers · {2} Dawn Feathers. Three stars: win, nobody falls, {3} turns at most.', 'Med dig: {0} läkedrycker · {1} etrar · {2} gryningsfjädrar. Tre stjärnor: vinn, ingen faller, högst {3} turer.', potions(), ethers(), S.feathers | 0, q.par)}</p>`, (rr) => {
    rr.querySelector('#grp').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const id = +b.dataset.h;
      if (S.party.includes(id)) { if (S.party.length > 1) S.party = S.party.filter((x) => x !== id); } else if (S.party.length < 3) S.party.push(id); else toast(T('The party is full. Take someone out first.', 'Gruppen är full. Ta först ur någon.'));
      persist(); rr.querySelector('#grp').innerHTML = grp(); };
    rr.querySelector('#bStrid').onclick = () => { stangModal(); startaStrid(storyQuest(r, i)); };
  }, `<div class="knapprad"><button class="btn" id="bStrid">${T('Fight!', 'Till strid!')}</button></div>`);
}

// ---------- hjältar
function ritaHjaltar() {
  $('#hjalteLista').innerHTML = S.heroes.map((h) => `<button class="hkort" data-h="${h.id}"><img src="${portratt(h.cls)}" alt=""><span class="mrk">${S.party.includes(h.id) ? `<span class="grp">${T('In the party', 'I gruppen')}</span>` : ''}${upgradeReady(h) ? `<span class="up">${T('Better gear', 'Bättre utrustning')}</span>` : ''}</span><div class="i"><b>${h.name}</b><small>${L(CLASSES[h.cls].name)} · ${T('level {0}', 'nivå {0}', h.lvl)} · ${T('power {0}', 'styrka {0}', power(h))}</small></div></button>`).join('');
  $('#hjalteLista').onclick = (e) => { const b = e.target.closest('[data-h]'); if (b) hjalteModal(heroById(+b.dataset.h)); };
}
function hjalteModal(h) {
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
    <details class="fall"><summary>${T('Skills', 'Förmågor')} (${C.skills.filter(([l]) => h.lvl >= l).length}/${C.skills.length})</summary>${fm}</details>
    <div class="rad"><div class="f"><b>☀ ${L(BURSTS[h.cls].n)} <span class="tagg">${T('Dawnburst', 'Superslag')}</span></b><small>${L(BURSTS[h.cls].d)}</small></div></div>`, (r) => {
    r.querySelectorAll('[data-plats]').forEach((e) => { e.onclick = () => utrustningModal(h, e.dataset.plats); });
    r.querySelector('#bGrp').onclick = () => { if (iGrp) { if (S.party.length <= 1) return toast(T('Someone has to come along.', 'Någon måste vara med.')); S.party = S.party.filter((x) => x !== h.id); } else { if (S.party.length >= 3) return toast(T('The party is full. Take someone out first.', 'Gruppen är full. Ta först ur någon.')); S.party.push(h.id); } persist(); ritaHjaltar(); synkaBorgHjaltar(); hjalteModal(h); };
    r.querySelector('#bBast').onclick = () => { const n = autoEquip(h); if (n) st8('auto_utrusta'); toast(n ? T('{0} put on new gear.', '{0} bytte {1} föremål.', h.name, n) : T('Nothing better in the bag.', 'Inget bättre i förrådet.')); ritaHjaltar(); hjalteModal(h); };
  }, `<div class="knapprad"><button class="btn sek" id="bGrp">${iGrp ? T('Take out of the party', 'Ta ur gruppen') : T('Add to the party', 'Ta med i gruppen')}</button><button class="btn" id="bBast" ${upgradeReady(h) ? '' : 'disabled'}>${T('Best gear', 'Sätt på bästa')}</button></div>`);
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
// butiken (rapporten 2u8): Kungapaketet med Aurelia i bild, märkena «Bäst värde» och «Populärast» som i 1.0, och vad varje
// köp ger just nu
const tid = (ms) => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
function nuText(k) {
  if (k === 'treasury') return T('Now: {0} gold an hour → {1} with it', 'Nu: {0} guld i timmen → {1} med den', fmt(treasuryRate()), fmt(treasuryRate() * 2));
  if (k === 'feathers') return T('You have {0}', 'Du har {0}', S.feathers | 0);
  if (k === 'starter' && offerLeft() > 0) return T('Offer ends in {0}', 'Erbjudandet slutar om {0}', tid(offerLeft()));
  if (k === 'sunlancer') return T('Joins at level {0}', 'Ansluter på nivå {0}', Math.max(...S.heroes.map((h) => h.lvl)));
  return '';
}
const MARKE = { crown: ['Best value', 'Bäst värde'], treasury: ['Most popular', 'Populärast'] };
function ritaButik() { const kan = canBuy();
  const knapp = (k, stor) => { const agd = PRODUCTS[k].once && owns(k); return `<button class="btn ${stor ? '' : 'liten'}" data-kop="${k}" ${agd || !kan ? 'disabled' : ''}>${agd ? T('Bought', 'Köpt') : priceText(k)}</button>`; };
  const lista = ORDER.filter(hasProduct);
  const krona = lista.includes('crown') ? `<div class="kronkort panel"><img src="${BILD}f-aurelia.jpg" alt=""><span class="marke guld">${L(MARKE.crown)}</span><div class="i"><b>👑 ${pnamn('crown')}</b><small>${pnamn('crown', 1)}</small>${knapp('crown', true)}</div></div>` : '';
  $('#butikLista').innerHTML = krona + `<div class="panel" style="padding:4px 14px">` + lista.filter((k) => k !== 'crown').map((k) => { const nu = nuText(k);
    return `<div class="rad"><span class="mport" style="border-color:var(--kant)">${{ treasury: '💰', sunlancer: `<img src="${portratt('sunlancer')}" alt="">`, starter: '🎁', feathers: '✦' }[k]}</span><div class="f"><b>${pnamn(k)}${MARKE[k] ? ` <span class="marke">${L(MARKE[k])}</span>` : ''}</b><small>${pnamn(k, 1)}</small>${nu ? `<small class="nu">${nu}</small>` : ''}</div>${knapp(k)}</div>`; }).join('')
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
function efterSeger(e) { if (!e) return false;
  if (S.stats.wins === 1 && canAsk()) { modal(`<h2 class="mitt" style="color:var(--guld)">🔔 ${T('First victory!', 'Första segern!')}</h2><p class="mitt">${T('Want a note when the Treasury is full and when your daily gift is waiting?', 'Vill du få en notis när skattkammaren är full och när dagens gåva väntar?')}</p>`, (r) => { r.querySelector('.stang').onclick = () => { declineAsk(); stangModal(); }; },
    `<div class="knapprad"><button class="btn sek" id="bNej">${T('Not now', 'Inte nu')}</button><button class="btn" id="bJa">${T('Yes, tell me', 'Ja, säg till')}</button></div>`);
    $('#bJa').onclick = () => { askOnce(); stangModal(); }; $('#bNej').onclick = () => { declineAsk(); stangModal(); }; return true; }
  if (S.sessions >= 3 && hasProduct('starter') && !owns('starter') && !owns('crown') && !S.offer) { S.offer = Date.now(); persist(); st8('startpaket_visat'); st8('erbjudande_visat'); erbjudandeModal(); return true; }
  if (e.q.boss && e.r.first) happyMoment('boss', S.days.length); else if (e.stars === 3 && S.stats.threeStar >= 5) happyMoment('tre', S.days.length);
  return false; }
function erbjudandeModal() {
  modal(`<img src="${BILD}f-rowan.jpg" alt="" style="width:100%;max-height:200px;object-fit:cover;object-position:50% 18%;border-radius:12px;display:block"><h2 class="mitt" style="color:var(--guld);margin-top:10px">🎁 ${pnamn('starter')}</h2>
    <p class="mitt">${T('Well fought! {0} Only for the next {1}.', 'Bra kämpat! {0} Bara de närmaste {1}.', pnamn('starter', 1), tid(offerLeft()))}</p>`, null,
    `<div class="knapprad"><button class="btn sek" id="bSenare">${T('Not now', 'Inte nu')}</button><button class="btn" id="bErbj" ${canBuy() ? '' : 'disabled'}>${priceText('starter')}</button></div>`);
  $('#bSenare').onclick = stangModal;
  $('#bErbj').onclick = async () => { $('#bErbj').disabled = true; st8('kop_tryck_starter'); const r = await buy('starter'); if (r === 'ok') { stangModal(); efterKop('starter'); } else { if (r === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); $('#bErbj').disabled = false; } };
}

// ---------- striden
const BT = { B: null, q: null, auto: false, fart: 1, val: null, mal: null, laddar: false, prompt: null };
async function startaStrid(q) {
  const party = S.party.map(heroById).filter(Boolean).slice(0, 3).map((h) => ({ h, s: stats(h) }));
  const B = CB.newBattle(q, party, { pot: potions(), eth: ethers(), fea: S.feathers | 0 }, { scale: q.scale || 1 });
  kortaBoss(B); Object.assign(BT, { B, q, val: null, mal: null }); st8('strid_start'); play('battle_start');
  laddarVisa(T('Loading the battle …', 'Laddar striden …'), 0);
  await S3.laddaFor(B, (a) => laddarVisa(T('Loading the battle …', 'Laddar striden …'), a));
  await S3.forbered(B, omrNyckel(q.r || 0)); laddarVisa(null);
  await visa('strid'); ritaHkort(); ritaTidslinje(null); hud();
  S3.banner(L(q.n), T('Wave {0} of {1}', 'Våg {0} av {1}', 1, B.waves.length), '#ffd060');
  await S3.vanta(1.5);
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
function kortaBoss(B) { for (const u of B.foes) if (u.boss && !u.kort3d) { u.mhp = Math.round(u.mhp * 0.75); u.hp = Math.min(u.hp, u.mhp); u.kort3d = true; } }
async function kollaSlut() { const B = BT.B, r = CB.checkEnd(B);
  if (r === 'wave') { BT.mal = null; kortaBoss(B); await S3.nyVag(B); hud(); return false; }
  if (r === 'win' || r === 'lose') { await avsluta(); return true; } return false; }

function spelarVal(u) { return new Promise((ok) => { BT.val = { u, ok }; S3.seVal(u); visaHandling(true); }); }
function valj(act, niva = 1) { const v = BT.val; if (!v) return; BT.val = null; stangArk(); slutaPrompt(); v.ok({ act, niva }); }
const levandeFoes = () => CB.alive(BT.B.foes);
function malMonster() { const lev = levandeFoes(); if (!BT.mal || BT.mal.hp <= 0 || !lev.includes(BT.mal)) BT.mal = lev[0] || null; return BT.mal; }
// en förmåga: mål efter typ
function anvand(id) { const u = BT.val?.u; if (!u) return; const sk = SKILLS[id];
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

function visaHandling(b) { const u = BT.val?.u; $('#handling').hidden = !b; $('#vantar').hidden = b; $('#tur').hidden = !b;
  if (b) $('#tur').innerHTML = `${T('Your turn: {0}', 'Din tur: {0}', `<b>${u.name}</b>`)} · ☀ ${u.burst >= CB.BURST_MAX ? T('Dawnburst ready!', 'Superslaget är redo!') : T('meter {0} %', 'mätaren {0} %', Math.round(u.burst))}`;
  if (!b) { $('#vantar').textContent = BT.aktor ? (BT.aktor.side === 'h' ? T('{0} acts…', '{0} agerar …', BT.aktor.name) : T('{0} attacks …', '{0} anfaller …', L(BT.aktor.name))) : '…'; stangArk(); return; }
  document.documentElement.style.setProperty('--hj', HJALTAR[HJ[u.cls]].glod); if (BT.B.turns <= 2) play('your_turn');
  const redo = u.burst >= CB.BURST_MAX, bs = $('#bSuper'); bs.disabled = !redo; bs.classList.toggle('redo', redo); bs.style.setProperty('--p', redo ? 0 : u.burst / 100);
  if (redo) visaTips('superslag');
  bs.querySelector('small').textContent = redo ? T('Hold to charge', 'Håll in för att ladda') : T('Meter {0} %', 'Mätaren {0} %', Math.round(u.burst));
  $('#bForm').disabled = skillsOf(u.h).length === 0; }
$('#bSlag').onclick = () => valj({ kind: 'skill', id: 'attack', tgt: malMonster() });
$('#bForsvar').onclick = () => valj({ kind: 'guard' });
$('#bForm').onclick = () => { const u = BT.val?.u; if (!u) return; if (!$('#ark').hidden && $('#ark').dataset.typ === 'form') return stangArk(); const m = malMonster();
  oppnaArk('form', skillsOf(u.h).map((id) => { const sk = SKILLS[id], ok = (sk.mp || 0) <= u.mp, svag = sk.el && m && m.weak.includes(sk.el), res = sk.el && m && m.res.includes(sk.el);
    return `<div class="rad" data-id="${id}" aria-disabled="${!ok}"><div class="f"><b>${L(sk.n)} ${svag ? `<span class="tagg svag">${T('WEAK', 'SVAG')}</span>` : ''}${res ? `<span class="tagg res">${T('RESISTS', 'MOTSTÅR')}</span>` : ''}</b><small>${L(sk.d)}</small></div><span class="mpk">${sk.mp || 0} MP</span></div>`; }).join('') + `<p class="dim" style="font-size:12px;margin:6px 0 2px">${T('{0} has {1} of {2} MP.', '{0} har {1} av {2} MP.', u.name, u.mp, u.mmp)}${m && m.weak.length ? ` ${T('{0} is weak to {1}.', '{0} är svag mot {1}.', L(m.name), m.weak.map(elNamn).join(' · ').toLowerCase())}` : ''}</p>`, (id) => anvand(id)); };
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
  r.querySelector('#bNej').onclick = stangModal; r.querySelector('#bJa').onclick = () => { stangModal(); st8('flykt'); const B = BT.B; B.over = 'flykt'; BT.val = null; S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; persist(); loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id) }); S3.rensa(); visa('karta'); }; });

// hjältekorten, tidslinjen och monstrens etiketter
function ritaHkort() { const B = BT.B; if (!B) return;
  $('#hkort').innerHTML = B.heroes.map((u, i) => { const hp = S3.visHp(u), st = Object.keys(u.st).map((s) => ({ poison: '☠', barrier: '🛡', ward: '✧', might: '↑', haste: '»', taunt: '!', regen: '+', stun: '✱' }[s] || '')).join('');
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
    const p = S3.skarmPos(u, u.boss ? 1.4 : 1), hp = S3.visHp(u); if (!p || hp <= 0 || S3.rorSig(u)) { e.hidden = true; continue; } e.hidden = false;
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
  if (B.skillsUsed) bumpDaily('spell5', B.skillsUsed);
  if (B.bursts) { bumpDaily('burst2', B.bursts); S.stats.bursts = (S.stats.bursts | 0) + B.bursts; }
  if (B.weakHits) bumpDaily('weak4', B.weakHits);
  S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; B.items.fea = S.feathers; persist();
  if (B.over === 'win') {
    play('victory'); S3.banner(T('Victory!', 'Seger!'), L(BT.q.n), '#ffd060'); await S3.seger(B);
    const forsta = !S.firstWin, stars = CB.starsFor(B), r = winRewards({ q: BT.q, kills: B.kills, stars, turns: B.turns, stolen: B.stolen, party }); bumpStreak(); markDay();
    if (forsta) st8('forsta_vinst'); st8('strid_vunnen'); st8(`uppdrag_${(BT.q.r | 0) + 1}_${(BT.q.i | 0) + 1}`); if (BT.q.boss && r.first) st8('boss_' + ((BT.q.r | 0) + 1)); if (stars === 3) st8('tre_stjarnor'); if (r.newHero) st8('ny_hjalte');
    BT.efter = { stars, r, q: BT.q }; segerModal(stars, r, B);
  } else { play('defeat'); st8('strid_forlorad'); S3.banner(T('Defeated…', 'Besegrade …'), T('The party fell', 'Hjältarna föll'), '#ff8a7a'); await S3.nederlag(); nederlagModal(); }
}
function segerModal(stars, r, B) {
  const q = BT.q, ny = r.newHero ? heroById(r.newHero) : null;
  // nytt föremål som gör någon i gruppen starkare: sätt på det direkt härifrån (rapporten 2m5)
  const redo = S.party.map(heroById).filter((h) => h && upgradeReady(h));
  const ups = r.ups.map((x) => { const h = heroById(x.id), nya = CLASSES[h.cls].skills.filter(([l]) => l > x.from && l <= x.to).map(([, id]) => L(SKILLS[id].n)); return `<div class="rad"><img class="portr" src="${portratt(h.cls)}" alt=""><div class="f"><b>${T('{0} reaches level {1}!', '{0} når nivå {1}!', h.name, x.to)}</b><small>${nya.length ? T('New skill: {0}', 'Ny förmåga: {0}', nya.join(', ')) : T('Stronger in every stat', 'Starkare i alla värden')}</small></div></div>`; }).join('');
  const kriterier = [[T('Win the battle', 'Vinn striden'), true], [T('Nobody fell', 'Ingen hjälte föll'), !B.anyKO], [T('{0} turns at most ({1})', 'Högst {0} turer ({1})', q.par, B.turns), B.turns <= q.par]];
  modal(`<h2 class="mitt" style="color:var(--guld);font-size:30px">${T('Victory!', 'Seger!')}</h2><p class="dim mitt" style="margin:2px 0">${L(q.n)}</p>
    <div class="stjarnor">${[0, 1, 2].map((k) => `<span class="${k < stars ? 'ja' : ''}" style="animation-delay:${0.2 + k * 0.25}s">★</span>`).join('')}</div>
    <p class="dim mitt" style="font-size:12px;margin:0 0 8px">${kriterier.map(([t, ok]) => `${ok ? '✓' : '✗'} ${t}`).join(' · ')}</p>
    ${ny ? `<div class="panel" style="padding:0;overflow:hidden;margin:8px 0"><img src="${BILD}f-${HJ[ny.cls]}-seger.jpg" onerror="this.src='${helbild(ny.cls)}'" alt="" style="width:100%;max-height:260px;object-fit:cover;object-position:50% 20%;display:block"><div style="padding:10px 12px"><b style="font:800 20px var(--rub);color:var(--guld)">${T('{0} joins your keep!', '{0} ansluter till borgen!', ny.name)}</b><br><small class="dim">${L(CLASSES[ny.cls].name)}: ${L(CLASSES[ny.cls].trait)}</small></div></div>` : ''}
    <div class="rad"><i class="ikon guld">●</i><div class="f"><b>${T('+{0} gold', '+{0} guld', fmt(r.gold))}</b><small>${r.first ? T('The first win gives an extra reward', 'Första gången ger extra belöning') : T('From the monsters', 'Från monstren')}${B.stolen ? ` · ${T('{0} stolen by Kit', '{0} stulet av Kit', fmt(B.stolen))}` : ''}</small></div></div>
    <div class="rad"><span class="ikon" style="background:#6a4ad0">✦</span><div class="f"><b>${T('+{0} XP', '+{0} erfarenhet', fmt(r.xp))}</b><small>${T('for everyone in the party', 'till alla i gruppen')}</small></div></div>
    ${ups}${r.items.map((id) => { const it = itemInfo(id); return `<div class="rad"><span class="ikon" style="background:#3a8a5a">⚒</span><div class="f"><b>${foremalNamn(id)}</b><small>${T('New item in the bag', 'Nytt föremål i förrådet')}</small></div></div>`; }).join('')}
    ${redo.length ? `<div class="knapprad"><button class="btn sek" id="bSattPa">${T('Put on the new gear: {0}', 'Sätt på det nya: {0}', redo.map((h) => h.name).join(', '))}</button></div>` : ''}`, (rr) => {
    const sp = rr.querySelector('#bSattPa'); if (sp) sp.onclick = () => { let n = 0; for (const h of redo) n += autoEquip(h); toast(T('{0} new pieces of gear put on.', '{0} nya föremål på.', n)); sp.disabled = true; synkaBorgHjaltar(); };
    const ut = async () => { S3.rensa(); await visa('karta'); const e = BT.efter; BT.efter = null; return efterSeger(e); };
    rr.querySelector('.stang').onclick = ut;
    rr.querySelector('#bKarta').onclick = ut;
    rr.querySelector('#bNasta').onclick = async () => { const n = nextStory(); if (await ut()) return; if (n && n.r < SPELBARA) forberedModal(n.r, n.i); else toast(T('More areas coming soon!', 'Fler områden kommer snart!')); };
  }, `<div class="knapprad"><button class="btn sek" id="bKarta">${T('To the map', 'Till kartan')}</button><button class="btn" id="bNasta">${T('Next quest', 'Nästa uppdrag')}</button></div>`);
}
// förlusten (rapporten 2m6 och 2p3): varför det gick dåligt och vad man kan göra, och fjädrar att köpa när de är slut
function forlustRad() { const B = BT.B, q = BT.q, grp = B.heroes.map((u) => heroById(u.id)).filter(Boolean), snitt = Math.round(grp.reduce((a, h) => a + h.lvl, 0) / Math.max(1, grp.length)), tips = [];
  if (snitt < q.lvl) tips.push(T('Your party is level {0} and the quest recommends {1}. Earlier quests and the Training Yard give XP.', 'Gruppen är nivå {0} och uppdraget rekommenderar {1}. Tidigare uppdrag och övningsgården ger erfarenhet.', snitt, q.lvl));
  if (grp.some((h) => upgradeReady(h))) tips.push(T('There is better gear in the bag. Tap Best gear under Heroes.', 'Det finns bättre utrustning i förrådet. Tryck på Sätt på bästa under Hjältar.'));
  else if (bLvl('forge') && forgeList().some((id) => bestUser(id))) tips.push(T('The Forge has gear that makes your heroes stronger.', 'Smedjan har utrustning som gör hjältarna starkare.'));
  if ((B.weakHits | 0) < 2 && B.foes.some((m) => m.weak?.length)) tips.push(T('Use skills the monsters are WEAK to. They do double damage.', 'Använd förmågor som monstren är SVAGA mot. De gör dubbel skada.'));
  if (!tips.length) tips.push(T('Guard when a monster gathers power, and heal before someone falls.', 'Försvara dig när ett monster samlar kraft, och läk innan någon faller.'));
  return tips.slice(0, 2).map((t) => `<div class="rad"><span class="ikon" style="background:#3a2c52">💡</span><div class="f"><small style="color:var(--ink);font-size:13.5px">${t}</small></div></div>`).join(''); }
function vackAlla() { const B = BT.B; st8('fjader_anvand'); S.feathers--; B.items.fea = S.feathers; persist();
  for (const u of B.heroes) { u.hp = u.mhp; u.mp = Math.max(u.mp, Math.round(u.mmp * 0.5)); u.st = {}; } B.over = null; stangModal(); S3.aterupplivaAlla(B); hud(); turer(); }
function nederlagModal() { const f = S.feathers | 0, kopa = f <= 0 && hasProduct('feathers');
  modal(`<h2 class="mitt" style="color:#ff8a7a">${T('Defeated…', 'Besegrade …')}</h2><p class="dim mitt">${T('A Dawn Feather wakes the whole party with full health, and the battle goes on.', 'Hjältarna föll. En gryningsfjäder väcker hela gruppen med full hälsa, och striden fortsätter.')}</p>${forlustRad()}`, (r) => {
    r.querySelector('.stang').onclick = retirera; r.querySelector('#bRet').onclick = retirera;
    r.querySelector('#bFj').onclick = async () => { if ((S.feathers | 0) > 0) return vackAlla();
      const b = r.querySelector('#bFj'); b.disabled = true; st8('kop_tryck_feathers'); st8('forlust_kop'); const x = await buy('feathers');
      if (x === 'ok' && (S.feathers | 0) > 0) { uppdateraVarden(); vackAlla(); } else { if (x === 'error') toast(T('The purchase did not go through.', 'Köpet gick inte igenom. Försök igen.')); else if (x === 'pending') toast(T('Waiting for approval.', 'Köpet väntar på godkännande.')); b.disabled = !canBuy(); } };
  }, `<div class="knapprad"><button class="btn sek" id="bRet">${T('Retreat', 'Retirera')}</button>${kopa ? `<button class="btn" id="bFj" ${canBuy() ? '' : 'disabled'}>✦ ${T('5 Dawn Feathers', '5 fjädrar')} · ${priceText('feathers')}</button>` : `<button class="btn" id="bFj" ${f > 0 ? '' : 'disabled'}>${T('Use a Dawn Feather', 'Använd fjäder')} (${f})</button>`}</div>`); }
function retirera() { st8('retratt'); const B = BT.B, r = loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id) }); S3.rensa(); visa('karta'); toast(T('The heroes got {0} XP from the fight.', 'Hjältarna fick {0} erfarenhet.', fmt(r.xp))); }

// ---------- laddning och start
function laddarVisa(text, andel = 0) { const e = $('#laddar'); if (text == null) { e.hidden = true; return; } e.hidden = false; $('#laddarText').textContent = text; e.querySelector('i').style.width = (andel * 100).toFixed(0) + '%'; }
async function spela() {
  $('#bSpela').disabled = true; $('#laddbar').hidden = false; ensureStart();
  const filer = [...new Set(S.heroes.map((h) => 'h_' + HJ[h.cls])), 'h_tornling'], prog = {};
  await Promise.all(filer.map((f) => laddaModell(f, (n, t) => { prog[f] = t ? n / t : 0.5; $('#laddbar i').style.width = (100 * Object.values(prog).reduce((a, b) => a + b, 0) / filer.length).toFixed(0) + '%'; }).catch(() => null)));
  await synkaBorgHjaltar(); byggKartVarld();
  await visa('borg'); if (!guideKlar()) startaGuide();
}
$('#bSpela').onclick = spela;
// mätningen (rapporten 2p1): samma händelser som 1.0, med version 2.0 så att tornet kan jämföra
try { window.stats8?.start(STATS_APP, { version: VER3D, befintlig: !isNew }); } catch { /* ingen statistik */ }
if (isNew) st8('intro_start'); st8('session');
markSession(); markDay();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { markSession(); markDay(); } else { touch(); persist(); } });
$('#bOm').onclick = () => modal(`<h2>${T('Start over?', 'Börja om?')}</h2><p class="dim">${T('The preview save is deleted. The app is not affected.', 'Provets sparläge raderas. Appen påverkas inte.')}</p><div class="knapprad"><button class="btn" id="bJa">${T('Start over', 'Börja om')}</button></div>`, (r) => { r.querySelector('#bJa').onclick = () => { nollstall(); location.reload(); }; });
if (S.heroes.length) { $('#bOm').hidden = iAppen; $('#bSpela').textContent = T('Continue', 'Fortsätt'); }
if (iAppen) { $('#titelText').textContent = T('Defend Dawnkeep with your heroes.', 'Försvara Gryningsborgen med dina hjältar.');
  try { window.Capacitor?.Plugins?.CapacitorUpdater?.notifyAppReady?.(); } catch { /* ok */ } // annars rullar självuppdateringen tillbaka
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
  spela, S, steg, valj, malMonster, BT };
window.klar = true;
void [THREE, cam, vinkel, TEST, regionOpen];
