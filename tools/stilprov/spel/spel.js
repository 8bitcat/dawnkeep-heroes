// Dawnkeep Heroes som spelbart prov i 3D-animestil (Carl 18 dec: «bygg detta till ett spelbart spel»).
// Spelets regler är de riktiga: uppdragen, monstren, värdena, turordningen och belöningarna kommer från js/data.js,
// js/combat.js och js/state.js. Här finns bara skärmarna och 3D-visningen. Provet sparar under egna nycklar.
import './lagring.js';
import { nollstall, iAppen } from './lagring.js';
import { buy, restore, startShop, canBuy, priceText, hasProduct } from '../../../js/shop.js';
import { THREE, V, Figur, Kamera, nyVarld, slappVarld, laddaModell, laddaProps, finnsModell, rendera, storlek, ren, cam, skarm, vinkel, TEST } from './motor.js';
import { byggBorg, BORG_PROPS } from './borg.js';
import { byggKarta, NATUR_PROPS } from './natur.js';
import * as S3 from './strid3d.js';
import { startaGuide, stegGuide, guideKlar } from './guide.js';
import { HJ, monInfo } from './strid3d.js';
import { HJALTAR } from '../arena/drag.js';
import { SKILLS, BURSTS, CLASSES, MONSTERS, REGIONS, BUILDINGS, B_ORDER, ELEM, TIERS, itemInfo } from '../../../js/data.js';
import * as CB from '../../../js/combat.js';
import {
  S, persist, ensureStart, heroById, stats, power, skillsOf, xpNeed, potions, ethers, winRewards, loseRewards, bumpDaily, bumpStreak,
  questOpen, starsOf, totalStars, nextStory, storyQuest, questsDone, regionOpen, bLvl, upCost, upgrade, treasuryAmount, treasuryRate, treasuryCap, treasuryFull,
  collectTreasury, applyYard, forgeList, buyItem, itemPrice, itemName, bestUser, upgradeReady, autoEquip, PRODUCTS, ORDER, HOUR, kop,
} from '../../../js/state.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const L = (p) => (Array.isArray(p) ? p[1] : p);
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
const fmt = (n) => Math.round(n).toLocaleString('sv-SE');
const elNamn = (e) => L(ELEM[e]);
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
    const html = `${L(BUILDINGS[k].n)}<small>Nivå ${bLvl(k)}${k === 'treasury' ? ` · ${fmt(treasuryAmount())} guld` : ''}</small>${ny ? '<span class="ny">!</span>' : ''}`;
    if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; }
    let [x, y, syns] = skarm(BORG.ank.ankare[k], scen); const w2 = (e.offsetWidth || 110) / 2 + 6; x = Math.max(w2, Math.min(scen.clientWidth - w2, x)); y = Math.max((e.offsetHeight || 44) + 64, y);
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
    if (!e) { e = document.createElement('button'); e.className = 'etikett nod'; e.dataset.i = i; e.onclick = () => { if (questOpen(KARTA.r, i)) forberedModal(KARTA.r, i); else toast('Klara uppdraget innan först.'); }; box.append(e); }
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
  $('#omraden').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; const r = +b.dataset.r;
    if (r >= SPELBARA) return toast('Det här området kommer snart.');
    if (!regionOpen(r)) return toast(`Besegra bossen i ${L(REGIONS[r - 1].name)} först.`);
    if (r === KARTA.r) return; KARTA.r = r; byggKartVarld(r); ritaOmraden(); $('#kartNamn').textContent = L(REGIONS[r].name); await synkaKarta(); kartKamera(true); }; }

// ---------- skärmbyten
const SKARMAR = ['titel', 'borg', 'karta', 'hjaltar', 'butik', 'strid'];
async function visa(s) {
  for (const k of SKARMAR) $('#' + k).hidden = k !== s;
  $('#meny').hidden = !['borg', 'karta', 'hjaltar', 'butik'].includes(s);
  $$('#meny button').forEach((b) => b.setAttribute('aria-current', b.dataset.s === s));
  stangModal(); uppdateraVarden();
  if (s === 'borg' || s === 'hjaltar' || s === 'butik') { if (vy !== 'borg') { vy = 'borg'; borgKamera(true); } }
  if (s === 'borg') { applyYard(); const n = nextStory(); $('#ctaNamn').textContent = n ? (n.r < SPELBARA ? L(REGIONS[n.r].quests[n.i].n) : 'Fler områden kommer snart!') : 'Allt är klart!'; }
  if (s === 'karta') { if (vy !== 'karta' && !visa.behall) KARTA.r = aktuelltOmrade(); visa.behall = false; byggKartVarld(KARTA.r); ritaOmraden(); $('#kartNamn').textContent = L(REGIONS[KARTA.r].name); await synkaKarta(); vy = 'karta'; kartKamera(true); }
  if (s === 'hjaltar') ritaHjaltar();
  if (s === 'butik') ritaButik();
  if (s === 'strid') vy = 'strid';
}
$('#bGuide').onclick = async () => { await visa('borg'); startaGuide(); };
$('#meny').onclick = (e) => { const b = e.target.closest('button'); if (b) visa(b.dataset.s); };
$('#bCta').onclick = async () => { const n = nextStory(); await visa('karta'); if (n && n.r < SPELBARA) forberedModal(n.r, n.i); else toast('Fler områden kommer snart!'); };
function uppdateraVarden() { $$('.vGuld').forEach((e) => { e.textContent = fmt(S.gold); }); $$('.vFjader').forEach((e) => { e.textContent = S.feathers | 0; }); $('#vStj').textContent = totalStars(); }

// ---------- modaler
function modal(html, setup) { const m = $('#modal'), r = m.querySelector('.ruta'); r.innerHTML = `<button class="stang" aria-label="Stäng">✕</button>${html}`; m.hidden = false; r.querySelector('.stang').onclick = stangModal; m.onclick = (e) => { if (e.target === m) stangModal(); }; setup?.(r); r.scrollTop = 0; }
function stangModal() { $('#modal').hidden = true; }

function byggnadModal(k) {
  const B = BUILDINGS[k], niva = bLvl(k), kost = upCost(k);
  let extra = '';
  if (k === 'treasury') extra = `<div class="rad"><div class="f"><b>${fmt(treasuryAmount())} guld att hämta</b><small>${fmt(treasuryRate())} guld i timmen, fylls på ${Math.round(treasuryCap() / HOUR)} timmar</small></div><button class="btn liten" id="bHamta" ${treasuryAmount() > 0 ? '' : 'disabled'}>Hämta</button></div>`;
  if (k === 'chapel') extra = `<div class="rad"><div class="f"><b>Till varje uppdrag</b><small>${potions()} läkedrycker och ${ethers()} etrar</small></div></div>`;
  if (k === 'yard') extra = `<div class="rad"><div class="f"><b>${BUILDINGS.yard.xp[niva - 1]} erfarenhet i timmen</b><small>till hjältar under din starkaste hjälte</small></div></div>`;
  if (k === 'forge') extra = forgeList().map((id) => { const it = itemInfo(id), bu = bestUser(id); return `<div class="rad"><div class="f"><b>${L(TIERS[it.t - 1])} ${itemName(L, id).toLowerCase()}</b><small>${bu ? `${bu.h.name}: ${bu.d.from} → ${bu.d.to}` : 'Ingen i gruppen blir starkare'}</small></div><button class="btn liten" data-kop="${id}" ${S.gold >= itemPrice(id) ? '' : 'disabled'}>${fmt(itemPrice(id))} ●</button></div>`; }).join('') || '<p class="dim">Smedjan har sålt slut i dag.</p>';
  modal(`<h2>${L(B.n)}</h2><p class="dim" style="margin:4px 0 8px">Nivå ${niva} · ${L(B.d)}</p>${extra}
    <div class="knapprad"><button class="btn" id="bUpp" ${kost != null && S.gold >= kost ? '' : 'disabled'}>${kost == null ? 'Högsta nivån' : `Bygg ut till nivå ${niva + 1} · ${fmt(kost)} guld`}</button></div>`, (r) => {
    r.querySelector('#bUpp').onclick = () => { if (upgrade(k)) { toast(`${L(B.n)} är nu nivå ${bLvl(k)}!`); uppdateraVarden(); byggnadModal(k); } };
    const h = r.querySelector('#bHamta'); if (h) h.onclick = () => { const g = collectTreasury(); toast(`+${fmt(g)} guld`); uppdateraVarden(); byggnadModal(k); };
    r.querySelectorAll('[data-kop]').forEach((b) => { b.onclick = () => { const id = b.dataset.kop; if (buyItem(id)) { const bu = bestUser(id); toast(`Köpt! ${bu ? `Sätt det på ${bu.h.name} under Hjältar.` : ''}`); uppdateraVarden(); byggnadModal(k); } }; });
  });
}

function forberedModal(r, i) {
  const q = REGIONS[r].quests[i], st = starsOf(r, i);
  const vagor = q.waves.map((w, k) => { const c = {}; w.forEach((m) => { c[m] = (c[m] || 0) + 1; });
    return `<div class="rad">${Object.keys(c).map((m) => mportratt(m)).join('')}<div class="f"><b>Våg ${k + 1}: ${Object.entries(c).map(([m, n]) => `${L(MONSTERS[m].n)}${n > 1 ? ` ×${n}` : ''}`).join(', ')}</b><small>${Object.keys(c).map((m) => (MONSTERS[m].weak || []).map((e) => `<span class="tagg svag">SVAG: ${elNamn(e)}</span>`).join('')).join('')}</small></div></div>`; }).join('');
  const grp = () => S.heroes.map((h) => `<button data-h="${h.id}" aria-pressed="${S.party.includes(h.id)}"><img src="${portratt(h.cls)}" alt="">${h.name} · ${h.lvl}</button>`).join('');
  modal(`<h2>${L(q.n)}</h2><p class="dim" style="margin:4px 0 6px">${q.boss ? 'Boss · ' : ''}Rekommenderad nivå ${q.lvl} · ${st ? '★'.repeat(st) + '☆'.repeat(3 - st) : 'Inte klarat'}</p>
    ${vagor}<h3 style="margin-top:12px;font-size:15px">Gruppen <span class="dim" style="font:600 12px var(--txt)">(tryck för att byta, högst tre)</span></h3><div class="valj" id="grp">${grp()}</div>
    <p class="dim" style="font-size:12.5px;margin:4px 0">Med dig: ${potions()} läkedrycker · ${ethers()} etrar · ${S.feathers | 0} gryningsfjädrar. Tre stjärnor: vinn, ingen faller, högst ${q.par} turer.</p>
    <div class="knapprad"><button class="btn" id="bStrid">Till strid!</button></div>`, (rr) => {
    rr.querySelector('#grp').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const id = +b.dataset.h;
      if (S.party.includes(id)) { if (S.party.length > 1) S.party = S.party.filter((x) => x !== id); } else if (S.party.length < 3) S.party.push(id); else toast('Gruppen är full. Ta först ur någon.');
      persist(); rr.querySelector('#grp').innerHTML = grp(); };
    rr.querySelector('#bStrid').onclick = () => { stangModal(); startaStrid(storyQuest(r, i)); };
  });
}

// ---------- hjältar
function ritaHjaltar() {
  $('#hjalteLista').innerHTML = S.heroes.map((h) => `<button class="hkort" data-h="${h.id}"><img src="${portratt(h.cls)}" alt="">${S.party.includes(h.id) ? '<span class="grp">I gruppen</span>' : ''}${upgradeReady(h) ? '<span class="up">Bättre utrustning</span>' : ''}<div class="i"><b>${h.name}</b><small>${L(CLASSES[h.cls].name)} · nivå ${h.lvl} · styrka ${power(h)}</small></div></button>`).join('');
  $('#hjalteLista').onclick = (e) => { const b = e.target.closest('[data-h]'); if (b) hjalteModal(heroById(+b.dataset.h)); };
}
function hjalteModal(h) {
  const s = stats(h), C = CLASSES[h.cls], need = xpNeed(h.lvl), iGrp = S.party.includes(h.id);
  const gear = ['w', 'a', 'c'].map((sl) => { const id = h.gear[sl], it = itemInfo(id); return `<div class="rad"><div class="f"><b>${it ? `${L(TIERS[it.t - 1])} ${itemName(L, id).toLowerCase()}` : 'Inget'}</b><small>${{ w: 'Vapen', a: 'Rustning', c: 'Smycke' }[sl]}</small></div></div>`; }).join('');
  const fm = C.skills.map(([l, id]) => `<div class="rad" style="${h.lvl < l ? 'opacity:.45' : ''}"><div class="f"><b>${L(SKILLS[id].n)} ${SKILLS[id].mp ? `<span class="tagg">${SKILLS[id].mp} MP</span>` : ''}</b><small>${h.lvl < l ? `Nivå ${l} · ` : ''}${L(SKILLS[id].d)}</small></div></div>`).join('');
  modal(`<img src="${helbild(h.cls)}" alt="" style="width:100%;max-height:300px;object-fit:cover;object-position:50% 18%;border-radius:12px;display:block">
    <h2 style="margin-top:10px">${h.name}</h2><p class="dim" style="margin:2px 0 6px">${L(C.name)} · nivå ${h.lvl} · ${L(C.trait)}</p>
    <div class="bar xp"><i style="width:${Math.min(100, 100 * h.xp / need)}%"></i></div><small class="dim">${fmt(h.xp)} av ${fmt(need)} erfarenhet till nästa nivå</small>
    <div class="stats"><div><small>Hälsa</small><b>${s.hp}</b></div><div><small>MP</small><b>${s.mp}</b></div><div><small>Anfall</small><b>${s.atk}</b></div><div><small>Försvar</small><b>${s.def}</b></div><div><small>Magi</small><b>${s.mag}</b></div><div><small>Snabbhet</small><b>${s.spd}</b></div></div>
    <h3 style="font-size:15px">Utrustning</h3>${gear}
    <h3 style="font-size:15px;margin-top:10px">Förmågor</h3>${fm}
    <div class="rad"><div class="f"><b>☀ ${L(BURSTS[h.cls].n)} <span class="tagg">Superslag</span></b><small>${L(BURSTS[h.cls].d)}</small></div></div>
    <div class="knapprad"><button class="btn sek" id="bGrp">${iGrp ? 'Ta ur gruppen' : 'Ta med i gruppen'}</button><button class="btn" id="bBast" ${upgradeReady(h) ? '' : 'disabled'}>Sätt på bästa</button></div>`, (r) => {
    r.querySelector('#bGrp').onclick = () => { if (iGrp) { if (S.party.length <= 1) return toast('Någon måste vara med.'); S.party = S.party.filter((x) => x !== h.id); } else { if (S.party.length >= 3) return toast('Gruppen är full. Ta först ur någon.'); S.party.push(h.id); } persist(); ritaHjaltar(); synkaBorgHjaltar(); hjalteModal(h); };
    r.querySelector('#bBast').onclick = () => { const n = autoEquip(h); toast(n ? `${h.name} bytte ${n} föremål.` : 'Inget bättre i förrådet.'); ritaHjaltar(); hjalteModal(h); };
  });
}
// ---------- butiken
const PNAMN = { crown: ['Kungapaketet', 'Allt i spelet, Aurelia och gryningsrustning åt alla'], treasury: ['Dubbel skattkammare', 'Dubbelt guld från alla strider och skattkammaren'], sunlancer: ['Aurelia, sollansiären', 'En ny hjälte som hoppar från himlen'], starter: ['Startpaketet', '1 500 guld, 5 fjädrar och bättre vapen'], feathers: ['5 gryningsfjädrar', 'Väcker hela gruppen när striden är förlorad'] };
function ritaButik() { const kan = canBuy();
  $('#butikLista').innerHTML = ORDER.filter(hasProduct).map((k) => { const agd = PRODUCTS[k].once && kop.own[k];
    return `<div class="rad"><span class="mport" style="border-color:var(--kant)">${{ crown: '👑', treasury: '💰', sunlancer: '☀', starter: '🎁', feathers: '✦' }[k]}</span><div class="f"><b>${PNAMN[k][0]}</b><small>${PNAMN[k][1]}</small></div><button class="btn liten" data-kop="${k}" ${agd || !kan ? 'disabled' : ''}>${agd ? 'Köpt' : priceText(k)}</button></div>`; }).join('')
    + `<div class="knapprad"><button class="btn sek liten" id="bAterstall" ${kan ? '' : 'disabled'}>Återställ köp</button></div>${kan ? '' : '<p class="dim" style="font-size:12.5px">Köp fungerar i appen.</p>'}`;
  $$('#butikLista [data-kop]').forEach((b) => { b.onclick = async () => { b.disabled = true; const r = await buy(b.dataset.kop);
    if (r === 'ok') { toast(`Tack! ${PNAMN[b.dataset.kop][0]} är ditt.`); efterKop(); } else if (r === 'pending') toast('Köpet väntar på godkännande.'); else if (r === 'error') toast('Köpet gick inte igenom. Försök igen.'); ritaButik(); }; });
  $('#bAterstall').onclick = async () => { const n = await restore(); toast(n === 'error' ? 'Det gick inte att nå App Store.' : n > 0 ? `${n} köp återställda.` : 'Inga köp att återställa.'); if (n > 0) efterKop(); ritaButik(); }; }
function efterKop() { uppdateraVarden(); synkaBorgHjaltar(); if (!$('#hjaltar').hidden) ritaHjaltar(); }

// ---------- striden
const BT = { B: null, q: null, auto: false, fart: 1, val: null, mal: null, laddar: false, prompt: null };
async function startaStrid(q) {
  const party = S.party.map(heroById).filter(Boolean).slice(0, 3).map((h) => ({ h, s: stats(h) }));
  const B = CB.newBattle(q, party, { pot: potions(), eth: ethers(), fea: S.feathers | 0 }, { scale: q.scale || 1 });
  Object.assign(BT, { B, q, val: null, mal: null });
  laddarVisa('Laddar striden …', 0);
  await S3.laddaFor(B, (a) => laddarVisa('Laddar striden …', a));
  await S3.forbered(B, omrNyckel(q.r || 0)); laddarVisa(null);
  await visa('strid'); ritaHkort(); ritaTidslinje(null); hud();
  S3.banner(L(q.n), `Våg 1 av ${B.waves.length}`, '#ffd060');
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
    if (CB.stunned(u)) { S3.banner('Bedövad', u.side === 'h' ? u.name : L(u.name), '#9ad8ff'); await S3.vanta(0.9); continue; }
    if (u.side === 'h') {
      let act, niva = 1;
      if (BT.auto) { await S3.vanta(0.3); act = CB.autoChoice(B, u, skillsOf(u.h)); }
      else ({ act, niva } = await spelarVal(u));
      if (B.over) return;
      let bak = null; if (act.kind === 'burst' && niva > 1) { const m = 1 + (niva - 1) * 0.15; bak = { atk: u.atk, mag: u.mag }; u.atk = Math.round(u.atk * m); u.mag = Math.round(u.mag * m); }
      const ev = CB.heroAct(B, u, act); if (bak) Object.assign(u, bak);
      visaHandling(false); await S3.spelaHjalte(u, act, ev, { niva });
    } else { visaHandling(false); await S3.vanta(0.25); const ev = CB.foeAct(B, u); await S3.spelaMonster(u, ev); }
    S3.synka(B); hud();
    if (await kollaSlut()) return;
  }
}
async function kollaSlut() { const B = BT.B, r = CB.checkEnd(B);
  if (r === 'wave') { BT.mal = null; await S3.nyVag(B); hud(); return false; }
  if (r === 'win' || r === 'lose') { await avsluta(); return true; } return false; }

function spelarVal(u) { return new Promise((ok) => { BT.val = { u, ok }; S3.seVal(u); visaHandling(true); }); }
function valj(act, niva = 1) { const v = BT.val; if (!v) return; BT.val = null; stangArk(); slutaPrompt(); v.ok({ act, niva }); }
const levandeFoes = () => CB.alive(BT.B.foes);
function malMonster() { const lev = levandeFoes(); if (!BT.mal || BT.mal.hp <= 0 || !lev.includes(BT.mal)) BT.mal = lev[0] || null; return BT.mal; }
// en förmåga: mål efter typ
function anvand(id) { const u = BT.val?.u; if (!u) return; const sk = SKILLS[id];
  if ((sk.mp || 0) > u.mp) return toast('Inte nog MP. Försvar fyller på lite.');
  if (sk.tgt === 'enemy') return valj({ kind: 'skill', id, tgt: malMonster() });
  if (sk.tgt === 'ally') return prompt('Tryck på en hjälte', (t) => t.side === 'h' && t.hp > 0, (t) => valj({ kind: 'skill', id, tgt: t }));
  if (sk.tgt === 'deadally') { const d = BT.B.heroes.filter((h) => h.hp <= 0); if (!d.length) return toast('Ingen har fallit.'); if (d.length === 1) return valj({ kind: 'skill', id, tgt: d[0] });
    return prompt('Tryck på en fallen hjälte', (t) => t.side === 'h' && t.hp <= 0, (t) => valj({ kind: 'skill', id, tgt: t })); }
  valj({ kind: 'skill', id }); }
function foremal(id) { const B = BT.B; if ((B.items[id] | 0) <= 0) return toast(id === 'fea' ? 'Inga fjädrar kvar.' : 'Slut. Kapellet ger fler till varje uppdrag.');
  if (id === 'fea') { const d = B.heroes.filter((h) => h.hp <= 0); if (!d.length) return toast('Ingen har fallit.'); if (d.length === 1) return valj({ kind: 'item', id, tgt: d[0] }); return prompt('Tryck på en fallen hjälte', (t) => t.side === 'h' && t.hp <= 0, (t) => valj({ kind: 'item', id, tgt: t })); }
  prompt('Tryck på en hjälte', (t) => t.side === 'h' && t.hp > 0, (t) => valj({ kind: 'item', id, tgt: t })); }
function prompt(text, ok, gor) { stangArk(); BT.prompt = { ok, gor }; $('#promptText').textContent = text; $('#prompt').hidden = false; ritaHkort(); }
function slutaPrompt() { BT.prompt = null; $('#prompt').hidden = true; ritaHkort(); }
$('#bAvbryt').onclick = slutaPrompt;
function vald(t) { if (BT.prompt) { if (BT.prompt.ok(t)) BT.prompt.gor(t); else toast('Det går inte att välja den.'); return; } if (t.side === 'm' && t.hp > 0) { BT.mal = t; } }
function stridKlick(e) { const r = $('#scen').getBoundingClientRect(), u = S3.figurVid(e.clientX - r.left, e.clientY - r.top); if (u) vald(u); }

function visaHandling(b) { const u = BT.val?.u; $('#handling').hidden = !b; $('#vantar').hidden = b;
  if (!b) { $('#vantar').textContent = BT.aktor ? (BT.aktor.side === 'h' ? `${BT.aktor.name} agerar …` : `${L(BT.aktor.name)} anfaller …`) : '…'; stangArk(); return; }
  document.documentElement.style.setProperty('--hj', HJALTAR[HJ[u.cls]].glod);
  const redo = u.burst >= CB.BURST_MAX, bs = $('#bSuper'); bs.disabled = !redo; bs.classList.toggle('redo', redo); bs.style.setProperty('--p', redo ? 0 : u.burst / 100);
  bs.querySelector('small').textContent = redo ? 'Håll in för att ladda' : `Mätaren ${Math.round(u.burst)} %`;
  $('#bForm').disabled = skillsOf(u.h).length === 0; }
$('#bSlag').onclick = () => valj({ kind: 'skill', id: 'attack', tgt: malMonster() });
$('#bForsvar').onclick = () => valj({ kind: 'guard' });
$('#bForm').onclick = () => { const u = BT.val?.u; if (!u) return; if (!$('#ark').hidden && $('#ark').dataset.typ === 'form') return stangArk(); const m = malMonster();
  oppnaArk('form', skillsOf(u.h).map((id) => { const sk = SKILLS[id], ok = (sk.mp || 0) <= u.mp, svag = sk.el && m && m.weak.includes(sk.el), res = sk.el && m && m.res.includes(sk.el);
    return `<div class="rad" data-id="${id}" aria-disabled="${!ok}"><div class="f"><b>${L(sk.n)} ${svag ? '<span class="tagg svag">SVAG</span>' : ''}${res ? '<span class="tagg res">MOTSTÅR</span>' : ''}</b><small>${L(sk.d)}</small></div><span class="mpk">${sk.mp || 0} MP</span></div>`; }).join('') + `<p class="dim" style="font-size:12px;margin:6px 0 2px">${u.name} har ${u.mp} av ${u.mmp} MP.${m && m.weak.length ? ` ${L(m.name)} är svag mot ${m.weak.map(elNamn).join(' och ').toLowerCase()}.` : ''}</p>`, (id) => anvand(id)); };
$('#bForemal').onclick = () => { if (!$('#ark').hidden && $('#ark').dataset.typ === 'item') return stangArk(); const I = BT.B.items;
  oppnaArk('item', [['pot', 'Läkedryck', 'Läker en hjälte (minst 60 hälsa).'], ['eth', 'Eter', 'Fyller på MP hos en hjälte.'], ['fea', 'Gryningsfjäder', 'Väcker en fallen hjälte.']].map(([id, n, d]) => `<div class="rad" data-id="${id}" aria-disabled="${!(I[id] > 0)}"><div class="f"><b>${n} ×${I[id] | 0}</b><small>${d}</small></div></div>`).join(''), (id) => foremal(id)); };
function oppnaArk(typ, html, klick) { const a = $('#ark'); a.dataset.typ = typ; a.innerHTML = html; a.hidden = false; a.onclick = (e) => { const r = e.target.closest('[data-id]'); if (r) klick(r.dataset.id); }; }
function stangArk() { $('#ark').hidden = true; }
// superslaget: håll in för att ladda (nivå 1–3)
{ const b = $('#bSuper'); let ned = false;
  b.addEventListener('pointerdown', (e) => { const u = BT.val?.u; if (!u || b.disabled) return; e.preventDefault(); b.setPointerCapture?.(e.pointerId); ned = true; stangArk(); S3.laddaStart(u); ladd(); });
  const ladd = () => { if (!ned) return; const n = S3.laddNiva(); if (n) { b.style.setProperty('--p', n.andel); b.querySelector('small').textContent = `Nivå ${n.niva} · släpp`; } requestAnimationFrame(ladd); };
  const upp = () => { if (!ned) return; ned = false; const niva = S3.laddaSlut(); valj({ kind: 'burst', tgt: malMonster() }, niva); };
  b.addEventListener('pointerup', upp); b.addEventListener('pointercancel', upp); b.addEventListener('lostpointercapture', upp); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
$('#bAuto').onclick = () => { BT.auto = !BT.auto; $('#bAuto').setAttribute('aria-pressed', BT.auto); if (BT.auto && BT.val) valj(CB.autoChoice(BT.B, BT.val.u, skillsOf(BT.val.u.h))); };
$('#bFart').onclick = () => { BT.fart = BT.fart === 1 ? 2 : 1; S3.satFart(BT.fart); $('#bFart').textContent = '×' + BT.fart; $('#bFart').setAttribute('aria-pressed', BT.fart > 1); };
$('#bFly').onclick = () => modal(`<h2>Fly från striden?</h2><p class="dim">Hjältarna får halva erfarenheten för monstren de besegrat. Uppdraget räknas inte.</p><div class="knapprad"><button class="btn sek" id="bNej">Stanna</button><button class="btn" id="bJa">Fly</button></div>`, (r) => {
  r.querySelector('#bNej').onclick = stangModal; r.querySelector('#bJa').onclick = () => { stangModal(); const B = BT.B; B.over = 'flykt'; BT.val = null; S.feathers = Math.max(0, (S.feathers | 0) - B.usedFea); B.usedFea = 0; persist(); loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id) }); S3.rensa(); visa('karta'); }; });

// hjältekorten, tidslinjen och monstrens etiketter
function ritaHkort() { const B = BT.B; if (!B) return;
  $('#hkort').innerHTML = B.heroes.map((u, i) => { const hp = S3.visHp(u), st = Object.keys(u.st).map((s) => ({ poison: '☠', barrier: '🛡', ward: '✧', might: '↑', haste: '»', taunt: '!', regen: '+', stun: '✱' }[s] || '')).join('');
    return `<button class="hk ${u === BT.aktor ? 'aktiv' : ''} ${hp <= 0 ? 'fallen' : ''} ${BT.prompt && BT.prompt.ok(u) ? 'mal' : ''}" data-i="${i}" style="--hj:${HJALTAR[HJ[u.cls]].glod}"><img src="${portratt(u.cls)}" alt=""><div class="f"><b>${u.name}</b>
      <div class="bar hp"><i style="width:${100 * hp / u.mhp}%"></i></div><small>${Math.max(0, Math.round(hp))}/${u.mhp}</small><div class="bar mp"><i style="width:${100 * u.mp / Math.max(1, u.mmp)}%"></i></div><div class="bar dw"><i style="width:${u.burst}%"></i></div></div>${st ? `<span class="st">${st}</span>` : ''}</button>`; }).join('');
  $('#hkort').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) vald(B.heroes[+b.dataset.i]); }; }
function ritaTidslinje(forst) { const B = BT.B; const lista = CB.preview(B, innerWidth < 500 ? 5 : 8, forst);
  $('#tidslinje').innerHTML = lista.map((u) => (u.side === 'h' ? `<span class="t"><img src="${portratt(u.cls)}" alt=""></span>` : `<span class="t m"><img src="${mbild(u.mid)}" alt=""></span>`)).join('');
  $('#vaginfo').innerHTML = `<b>Våg ${B.wave + 1}/${B.waves.length}</b><br>Tur ${B.turns}/${B.q.par}`; }
function hud() { ritaHkort(); if (BT.B) ritaTidslinje(BT.aktor); }
function stridEtiketter() { const B = BT.B; if (!B) return; const box = $('#fEtiketter'), sett = new Set(), mal = malMonster(), lagda = [], bredd = $('#scen').clientWidth;
  for (const u of B.foes) { const id = u.id; sett.add(id); let e = box.querySelector(`[data-id="${id}"]`);
    if (!e) { e = document.createElement('button'); e.className = 'fetikett'; e.dataset.id = id; e.onclick = () => vald(u); box.append(e); e._u = u; }
    const p = S3.skarmPos(u, u.boss ? 1.4 : 1), hp = S3.visHp(u); if (!p || hp <= 0) { e.hidden = true; continue; } e.hidden = false;
    const html = `${L(u.name)}<div class="bar"><i style="width:${100 * hp / u.mhp}%"></i></div>${u.weak.length ? `<div class="tg">SVAG: ${u.weak.map(elNamn).join(', ')}</div>` : ''}`;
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
    S3.banner('Seger!', L(BT.q.n), '#ffd060'); await S3.seger(B);
    const stars = CB.starsFor(B), r = winRewards({ q: BT.q, kills: B.kills, stars, turns: B.turns, stolen: B.stolen, party }); bumpStreak();
    segerModal(stars, r, B);
  } else { S3.banner('Besegrade …', 'Hjältarna föll', '#ff8a7a'); await S3.nederlag(); nederlagModal(); }
}
function segerModal(stars, r, B) {
  const q = BT.q, ny = r.newHero ? heroById(r.newHero) : null;
  const ups = r.ups.map((x) => { const h = heroById(x.id), nya = CLASSES[h.cls].skills.filter(([l]) => l > x.from && l <= x.to).map(([, id]) => L(SKILLS[id].n)); return `<div class="rad"><img class="portr" src="${portratt(h.cls)}" alt=""><div class="f"><b>${h.name} når nivå ${x.to}!</b><small>${nya.length ? `Ny förmåga: ${nya.join(', ')}` : 'Starkare i alla värden'}</small></div></div>`; }).join('');
  const kriterier = [['Vinn striden', true], ['Ingen hjälte föll', !B.anyKO], [`Högst ${q.par} turer (${B.turns})`, B.turns <= q.par]];
  modal(`<h2 class="mitt" style="color:var(--guld);font-size:30px">Seger!</h2><p class="dim mitt" style="margin:2px 0">${L(q.n)}</p>
    <div class="stjarnor">${[0, 1, 2].map((k) => `<span class="${k < stars ? 'ja' : ''}" style="animation-delay:${0.2 + k * 0.25}s">★</span>`).join('')}</div>
    <p class="dim mitt" style="font-size:12px;margin:0 0 8px">${kriterier.map(([t, ok]) => `${ok ? '✓' : '✗'} ${t}`).join(' · ')}</p>
    ${ny ? `<div class="panel" style="padding:0;overflow:hidden;margin:8px 0"><img src="${BILD}f-${HJ[ny.cls]}-seger.jpg" onerror="this.src='${helbild(ny.cls)}'" alt="" style="width:100%;max-height:260px;object-fit:cover;object-position:50% 20%;display:block"><div style="padding:10px 12px"><b style="font:800 20px var(--rub);color:var(--guld)">${ny.name} ansluter till borgen!</b><br><small class="dim">${L(CLASSES[ny.cls].name)}: ${L(CLASSES[ny.cls].trait)}</small></div></div>` : ''}
    <div class="rad"><i class="ikon guld">●</i><div class="f"><b>+${fmt(r.gold)} guld</b><small>${r.first ? 'Första gången ger extra belöning' : 'Från monstren'}${B.stolen ? ` · ${fmt(B.stolen)} stulet av Kit` : ''}</small></div></div>
    <div class="rad"><span class="ikon" style="background:#6a4ad0">✦</span><div class="f"><b>+${fmt(r.xp)} erfarenhet</b><small>till alla i gruppen</small></div></div>
    ${ups}${r.items.map((id) => { const it = itemInfo(id); return `<div class="rad"><span class="ikon" style="background:#3a8a5a">⚒</span><div class="f"><b>${L(TIERS[it.t - 1])} ${itemName(L, id).toLowerCase()}</b><small>Nytt föremål i förrådet</small></div></div>`; }).join('')}
    <div class="knapprad"><button class="btn sek" id="bKarta">Till kartan</button><button class="btn" id="bNasta">Nästa uppdrag</button></div>`, (rr) => {
    rr.querySelector('.stang').onclick = () => { S3.rensa(); visa('karta'); };
    rr.querySelector('#bKarta').onclick = () => { S3.rensa(); visa('karta'); };
    rr.querySelector('#bNasta').onclick = async () => { S3.rensa(); const n = nextStory(); await visa('karta'); if (n && n.r < SPELBARA) forberedModal(n.r, n.i); else toast('Fler områden kommer snart!'); };
  });
}
function nederlagModal() { const f = S.feathers | 0;
  modal(`<h2 class="mitt" style="color:#ff8a7a">Besegrade …</h2><p class="dim mitt">Hjältarna föll. En gryningsfjäder väcker hela gruppen med full hälsa, och striden fortsätter.</p>
    <div class="knapprad"><button class="btn sek" id="bRet">Retirera</button><button class="btn" id="bFj" ${f > 0 ? '' : 'disabled'}>Använd fjäder (${f} kvar)</button></div>`, (r) => {
    r.querySelector('.stang').onclick = retirera; r.querySelector('#bRet').onclick = retirera;
    r.querySelector('#bFj').onclick = () => { const B = BT.B; if ((S.feathers | 0) <= 0) return; S.feathers--; B.items.fea = S.feathers; persist();
      for (const u of B.heroes) { u.hp = u.mhp; u.mp = Math.max(u.mp, Math.round(u.mmp * 0.5)); u.st = {}; } B.over = null; stangModal(); S3.aterupplivaAlla(B); hud(); turer(); }; }); }
function retirera() { const B = BT.B, r = loseRewards({ kills: B.kills, party: B.heroes.map((u) => u.id) }); S3.rensa(); visa('karta'); toast(`Hjältarna fick ${fmt(r.xp)} erfarenhet.`); }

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
$('#bOm').onclick = () => modal('<h2>Börja om?</h2><p class="dim">Provets sparläge raderas. Appen påverkas inte.</p><div class="knapprad"><button class="btn" id="bJa">Börja om</button></div>', (r) => { r.querySelector('#bJa').onclick = () => { nollstall(); location.reload(); }; });
if (S.heroes.length) { $('#bOm').hidden = iAppen; $('#bSpela').textContent = 'Fortsätt'; }
if (iAppen) { $('#titelText').textContent = 'Försvara Gryningsborgen med dina hjältar.';
  try { window.Capacitor?.Plugins?.CapacitorUpdater?.notifyAppReady?.(); } catch { /* ok */ } // annars rullar självuppdateringen tillbaka
  startShop((k) => { if (k) toast(`Tack! ${PNAMN[k][0]} är ditt.`); efterKop(); if (!$('#butik').hidden) ritaButik(); }); }

laddarVisa('Laddar världen …', 0);
await laddaProps([...BORG_PROPS, ...NATUR_PROPS], (a) => laddarVisa('Laddar världen …', a));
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
