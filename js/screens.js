// Skärmarna i Dawnkeep Heroes: borgen (borggården med byggnaderna, nästa berättelseuppdrag och dagens jakter),
// hjältarna, kartan med de fem områdena, butiken och vännerna – plus överraden (guld, fjädrar) och flikraden.
// Stridsskärmen ligger i battle.js och rutorna (förberedelse, hjälte, smedja, resultat …) i modals.js.
import { V, PAL, rect, fillRR, rr, vgrad, panel, meter, shadow, text, textW } from './gfx.js';
import { para, wrap, LINE } from './font.js';
import { hit, button, iconButton, scroll, endScroll, dot } from './ui.js';
import { G, say1 } from './app.js';
import { L, LANG } from './i18n.js';
import { icon } from './icons.js';
import { drawHero, heroPortrait } from './heroart.js';
import { drawMonster, monsterSize } from './monsters.js';
import { keepBg, building, battleBg, KEEP_SPOTS, KEEP_H } from './scenes.js';
import { CLASSES, REGIONS, MONSTERS, BUILDINGS, B_ORDER, TIERS, TIER_COL, CLIENTS, ELEM, MAX_LVL } from './data.js';
import {
  S, persist, today, heroById, xpNeed, power, upgradeReady, regionOpen, questOpen, questsDone, starsOf, totalStars,
  nextStory, storyQuest, bounties, bLvl, upCost, treasuryAmount, treasuryFull, collectTreasury, giftReady, dailyLeft,
  PRODUCTS, ORDER, owns, offerLeft, nick, itemName, autoEquip,
} from './state.js';
import { priceText, buy, restore, hasProduct } from './shop.js';
import { vanner } from './vanner.js';
import { play } from './sound.js';
import { drawBattle } from './battle.js';

export const SCR = {};
export const TOP = 28, TABS = 36;
export const area = () => ({ x: V.cx, y: V.top + TOP, w: V.cw, h: V.H - V.bot - TABS - V.top - TOP });
G.rects = {};
const R = (name, x, y, w, h) => { G.rects[name] = { x, y, w, h }; };

// ---------- små hjälpare ----------
export function fmtTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
}
export const fmtN = (n) => { const s = String(Math.round(n)); return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s; };
export function fit(s, w, sc = 1, bold = false) { s = String(s); if (textW(s, sc, bold) <= w) return s; while (s.length > 1 && textW(s + '…', sc, bold) > w) s = s.slice(0, -1); return s + '…'; }
export const clsName = (c) => L(CLASSES[c].name);
export const regName = (r) => L(REGIONS[r].name);
export const qName = (q) => (q.kind === 'bounty' ? L(['Bounty: {0}', 'Jakt: {0}'], L(MONSTERS[q.main].n)) : L(q.n));
export const lvLabel = (n) => L(['Lv {0}', 'Nv {0}'], n);
// stjärnor: n av 3
export function starRow(c, x, y, n, size = 10, max = 3) { for (let i = 0; i < max; i++) icon(c, i < n ? 'star' : 'starOff', x + i * (size + 1), y, { size }); }
// föremålets namn med nivå («Järn» + «Svärd»)
export const tierName = (t) => L(TIERS[t - 1]);
// engelska: «Iron Sword»; alla andra språk: «Svärd (Järn)», så att ingen böjning behövs
export const fullItemName = (id) => { const t = +String(id).slice(-1), tn = tierName(t), n = itemName(L, id); return LANG === 'en' ? `${tn} ${n}` : `${n} (${tn})`; };
const ITEM_ICON = { sword: 'sword', mace: 'hammer', staff: 'wand', daggers: 'attack', bow: 'attack', fists: 'attack', lance: 'sword', heavy: 'armor', robe: 'armor', light: 'armor', ring: 'ring', pendant: 'pendant', boots: 'boots', amulet: 'amulet', coin: 'coin', dawnstone: 'dawnstone' };
export const itemIcon = (id) => ITEM_ICON[String(id).replace(/\d$/, '')] || 'bag';
// liten bricka med föremålets ikon och nivåfärg
export function itemTile(c, id, x, y, s = 22) {
  const t = +String(id).slice(-1) || 1, col = TIER_COL[t - 1];
  fillRR(c, x, y, s, s, 4, PAL.kontur);
  rr(c, x + 0.8, y + 0.8, s - 1.6, s - 1.6, 3.4); c.fillStyle = vgrad(c, y, y + s, [col[0], col[2]]); c.fill();
  icon(c, itemIcon(id), x + (s - 16) / 2, y + (s - 16) / 2, { size: 16 });
}
export function pill(c, x, y, label, col = PAL.rod2, ink = PAL.vit) { const w = textW(label, 0.85, true) + 8; fillRR(c, x, y, w, 11, 5.5, PAL.kontur); fillRR(c, x + 0.8, y + 0.8, w - 1.6, 9.4, 4.7, col); text(c, label, x + 4, y + 1.6, { color: ink, scale: 0.85, bold: true }); return w; }

// ---------- överraden ----------
export function drawTop(c) {
  c.fillStyle = vgrad(c, 0, V.top + TOP, [PAL.natt3, PAL.natt2]); c.fillRect(0, 0, V.W, V.top + TOP);
  rect(c, 0, V.top + TOP - 1, V.W, 1, PAL.gul2);
  const y = V.top + 6;
  // guld
  const gx = V.cx + 4;
  fillRR(c, gx, y - 1, 74, 17, 8.5, 'rgba(10,6,30,0.45)');
  icon(c, 'coin', gx + 1, y - 0.5, { size: 16 });
  text(c, fmtN(S.gold), gx + 20, y + 3.2, { color: PAL.gul0, bold: true });
  hit(gx, y - 3, 74, 21, () => G.show('building', { k: 'treasury' }));
  // gryningsfjädrar
  const fx = gx + 80;
  fillRR(c, fx, y - 1, 42, 17, 8.5, 'rgba(10,6,30,0.45)');
  icon(c, 'feather', fx + 1, y - 0.5, { size: 16 });
  text(c, String(S.feathers | 0), fx + 20, y + 3.2, { color: PAL.ros0, bold: true });
  hit(fx, y - 3, 42, 21, () => G.show('feathers'));
  // stjärnor
  const sx = fx + 48;
  if (V.cw > 230) { icon(c, 'star', sx, y, { size: 14 }); text(c, String(totalStars()), sx + 16, y + 3.2, { color: PAL.vit, bold: true }); }
  if (owns('crown')) icon(c, 'crown', V.cx + V.cw - 46, y, { size: 15 });
  iconButton(c, V.cx + V.cw - 24, V.top + 3, 'gear', () => G.show('more'), { size: 21 }); R('more', V.cx + V.cw - 24, V.top + 3, 21, 21);
}
// ---------- flikraden ----------
const TABLIST = [['keep', 'keep', ['Keep', 'Borgen']], ['heroes', 'heroes', ['Heroes', 'Hjältar']], ['map', 'map', ['Map', 'Karta']], ['shop', 'shop', ['Shop', 'Butik']], ['friends', 'friends', ['Friends', 'Vänner']]];
export function drawTabs(c) {
  const y = V.H - V.bot - TABS;
  c.fillStyle = vgrad(c, y, V.H, [PAL.natt2, PAL.natt4]); c.fillRect(0, y, V.W, TABS + V.bot);
  rect(c, 0, y, V.W, 1, PAL.gul2);
  const tw = V.cw / TABLIST.length;
  TABLIST.forEach(([id, ic, name], i) => {
    const x = V.cx + i * tw, on = G.screen === id;
    const down = hit(x, y, tw, TABS, () => { if (G.screen !== id) G.go(id); });
    if (on) { fillRR(c, x + 3, y + 3, tw - 6, TABS - 5, 7, 'rgba(255,220,160,0.18)'); rr(c, x + 3, y + 3, tw - 6, TABS - 5, 7); c.strokeStyle = PAL.gul2; c.lineWidth = 0.8; c.stroke(); }
    icon(c, ic, x + tw / 2 - 9, y + 4 + (down ? 1 : 0), { size: 18 });
    text(c, fit(L(name), tw - 4, 0.85, true), x + tw / 2, y + 24, { align: 'c', color: on ? PAL.gul0 : PAL.natt0, scale: 0.85, bold: true });
    R('tab_' + id, x, y, tw, TABS);
    const d = (id === 'heroes' && S.heroes.some((h) => upgradeReady(h) || h.isNew)) || (id === 'shop' && offerLeft() > 0 && !owns('starter')) || (id === 'keep' && G.screen !== 'keep' && (giftReady() || treasuryFull()));
    if (d) dot(c, x + tw / 2 + 6, y + 2);
  });
}

// ======================================================================= BORGEN
// hjältarna strosar på borggården; den som trycks på visar sin ruta
const walk = new Map();
function keepHeroes(c, x0, y0, w, dt) {
  const hs = S.heroes.slice(0, 7);
  hs.forEach((h, i) => {
    let st = walk.get(h.id);
    if (!st) { st = { x: w * (0.25 + 0.5 * ((i * 0.37) % 1)), tx: 0, wait: 1 + i * 0.7, flip: i % 2 === 0, f: 0 }; walk.set(h.id, st); }
    if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) st.tx = w * (0.2 + Math.random() * 0.6); }
    else { const d = st.tx - st.x, sp = 14 * dt; if (Math.abs(d) <= sp) { st.x = st.tx; st.wait = 2 + Math.random() * 4; } else { st.x += Math.sign(d) * sp; st.flip = d > 0; } st.f += dt * 6; }
    const y = y0 + KEEP_H - 10 - (i % 3) * 7, x = x0 + st.x;
    const moving = st.wait <= 0;
    drawHero(c, h, x, y, moving ? 'walk' : 'idle', moving ? Math.floor(st.f) % 4 : Math.floor(G.t * 2 + i) % 2, { flip: st.flip, scale: 0.5 });
    if (S.party.includes(h.id)) icon(c, 'flag', x - 4, y - 42, { size: 8 });
    hit(x - 11, y - 36, 22, 38, () => G.show('hero', { id: h.id }));
  });
}
SCR.keep = (c, dt) => {
  const a = area();
  const sx = 0, sw = V.W, sy = a.y;
  keepBg(c, sx, sy, sw, KEEP_H);
  // byggnaderna
  for (const k of B_ORDER) {
    const [fx, by] = KEEP_SPOTS[k], bx = sx + sw * fx, yy = sy + by;
    const lv = bLvl(k), canUp = upCost(k) != null && S.gold >= upCost(k);
    building(c, k, bx, yy, lv, k === 'treasury' && treasuryFull() ? G.t : 0);
    hit(bx - 24, yy - 44, 48, 48, () => G.show('building', { k }));
    R('b_' + k, bx - 24, yy - 44, 48, 48);
    pill(c, bx - 10, yy + 1, lvLabel(lv), PAL.natt2, PAL.gul0);
    if (canUp) icon(c, 'up', bx + 14, yy - 40, { size: 12 });
  }
  // skattkammarens guld som en bubbla att trycka på
  const ta = treasuryAmount();
  if (ta >= 1) {
    const [fx, by] = KEEP_SPOTS.treasury, bx = sx + sw * fx, yy = sy + by - 58 + Math.sin(G.t * 3) * 1.5;
    const lab = '+' + fmtN(ta), w = textW(lab, 0.9, true) + 22;
    fillRR(c, bx - w / 2, yy, w, 15, 7.5, PAL.kontur); fillRR(c, bx - w / 2 + 0.8, yy + 0.8, w - 1.6, 13.4, 6.7, treasuryFull() ? PAL.gul1 : PAL.pap0);
    icon(c, 'coin', bx - w / 2 + 2, yy + 1.5, { size: 12 });
    text(c, lab, bx - w / 2 + 16, yy + 3.4, { color: PAL.ink, scale: 0.9, bold: true });
    hit(bx - w / 2 - 3, yy - 3, w + 6, 21, () => { const g = collectTreasury(); if (g) { play('coins'); say1(L(['+{0} gold from the Treasury', '+{0} guld från skattkammaren'], fmtN(g))); G.st8('skattkammare_tomd'); } });
    R('treasury', bx - w / 2, yy, w, 15);
  }
  keepHeroes(c, sx, sy, sw, dt);
  // gåvan och dagens uppgifter
  iconButton(c, V.cx + 4, sy + 4, 'gift', () => G.show('gift'), { size: 24, dot: giftReady(), kind: giftReady() ? 'go' : 'night' });
  R('gift', V.cx + 4, sy + 4, 24, 24);
  const dl = dailyLeft();
  iconButton(c, V.cx + 32, sy + 4, 'tasks', () => G.show('daily'), { size: 24, badge: dl || null });

  // nedre delen: berättelsen och jakterna
  const ly = sy + KEEP_H, lh = a.y + a.h - ly;
  c.fillStyle = vgrad(c, ly, a.y + a.h, [PAL.natt3, PAL.natt4]); c.fillRect(0, ly, V.W, lh);
  rect(c, 0, ly, V.W, 1, PAL.gul2);
  const list = bounties();
  const content = 96 + 18 + list.length * 40 + 10;
  const off = scroll(c, 'keep', a.x, ly + 1, a.w, lh - 1, content);
  const x = a.x + 6, w = a.w - 12;
  let y = ly + 6 - off;
  const ns = nextStory();
  if (ns) {
    const q = storyQuest(ns.r, ns.i);
    panel(c, x, y, w, 88, 'dawn');
    text(c, fit(regName(ns.r), w - 70, 0.85, true), x + 8, y + 6, { color: PAL.ros3, scale: 0.85, bold: true });
    text(c, fit(qName(q), w - 70, 1.15, true), x + 8, y + 17, { color: PAL.ink, scale: 1.15, bold: true, title: true });
    const avg = Math.round(S.party.map(heroById).filter(Boolean).reduce((t, h, _, arr) => t + h.lvl / arr.length, 0));
    text(c, L(['Recommended {0}', 'Rekommenderad {0}'], lvLabel(q.lvl)) + ' · ' + L(['your party {0}', 'din grupp {0}'], lvLabel(avg)), x + 8, y + 32, { color: avg < q.lvl - 1 ? PAL.rod2 : PAL.ink2, scale: 0.85 });
    // monstren i uppdraget
    const mons = [...new Set(q.waves.flat())].slice(-3);
    mons.forEach((m, k) => { const M = MONSTERS[m], sz = monsterSize(M.art), sc = Math.min(0.42, 30 / sz.h); drawMonster(c, M, x + w - 18 - k * 26, y + 50, Math.floor(G.t * 2) % 2, { scale: sc, flip: true }); });
    if (q.boss) pill(c, x + w - 44, y + 4, L(['BOSS', 'BOSS']), PAL.rod2);
    button(c, x + 8, y + 56, w - 16, 26, L(['Fight!', 'Strid!']), () => G.show('prep', { q }), { kind: 'go', icon: 'attack' });
    R('fight', x + 8, y + 56, w - 16, 26);
  } else {
    panel(c, x, y, w, 88, 'gold');
    text(c, L(['The Dusk King is defeated!', 'Skymningskungen är besegrad!']), x + w / 2, y + 12, { align: 'c', color: PAL.ink, bold: true, title: true, scale: 1.1 });
    para(c, L(['Win every quest with 3 stars on the map, and take on the daily bounties.', 'Vinn alla uppdrag med 3 stjärnor på kartan, och ta dagens jakter.']), x + 10, y + 30, w - 20, { color: PAL.ink2, align: 'c' });
    button(c, x + 30, y + 58, w - 60, 22, L(['To the map', 'Till kartan']), () => G.go('map'), { kind: 'go', icon: 'map' });
  }
  y += 96;
  text(c, L(["Today's bounties", 'Dagens jakter']), x + 2, y + 2, { color: PAL.gul0, bold: true });
  y += 16;
  if (!list.length) { para(c, L(['Win your first quest and the townsfolk will pin bounties here every day.', 'Vinn ditt första uppdrag så sätter stadsborna upp jakter här varje dag.']), x + 6, y + 4, w - 12, { color: PAL.natt0, align: 'c' }); }
  list.forEach((b, i) => {
    const yy = y + i * 40;
    panel(c, x, yy, w, 36, b.done ? 'night' : 'pap');
    const M = MONSTERS[b.main];
    drawMonster(c, M, x + 18, yy + 32, b.done ? 0 : Math.floor(G.t * 2) % 2, { scale: Math.min(0.4, 28 / monsterSize(M.art).h), flip: true, alpha: b.done ? 0.5 : 1 });
    text(c, fit(qName(b), w - 110, 1, true), x + 36, yy + 6, { color: b.done ? PAL.natt0 : PAL.ink, bold: true });
    text(c, fit(L(['For {0} · {1}', 'Åt {0} · {1}'], L(CLIENTS[b.client]), lvLabel(b.lvl)), w - 110, 0.85), x + 36, yy + 19, { color: b.done ? PAL.natt0 : PAL.ink2, scale: 0.85 });
    if (b.done) { icon(c, 'check', x + w - 26, yy + 10, { size: 16 }); return; }
    button(c, x + w - 66, yy + 8, 60, 20, fmtN(b.gold), () => G.show('prep', { q: { ...b, scale: 1 } }), { kind: 'gold', icon: 'coin' });
    R('bounty' + i, x + w - 66, yy + 8, 60, 20);
  });
  endScroll(c);
};

// ======================================================================= HJÄLTARNA
SCR.heroes = (c) => {
  const a = area();
  c.fillStyle = vgrad(c, a.y, a.y + a.h, [PAL.natt3, PAL.natt4]); c.fillRect(0, a.y, V.W, a.h);
  const x = a.x + 6, w = a.w - 12;
  // gruppen överst
  panel(c, x, a.y + 6, w, 62, 'dawn');
  text(c, L(['Your party', 'Din grupp']), x + 8, a.y + 11, { color: PAL.ink, bold: true });
  text(c, L(['Tap a hero to swap', 'Tryck på en hjälte för att byta']), x + w - 8, a.y + 12, { align: 'r', color: PAL.ink2, scale: 0.8 });
  const sw = (w - 16) / 3;
  for (let k = 0; k < 3; k++) {
    const h = heroById(S.party[k]), px = x + 8 + k * sw;
    fillRR(c, px + 2, a.y + 24, sw - 4, 40, 6, 'rgba(60,30,60,0.12)');
    if (h) { heroPortrait(c, h, px + 4, a.y + 28, 24); text(c, fit(h.name, sw - 34, 0.9, true), px + 31, a.y + 31, { color: PAL.ink, scale: 0.9, bold: true }); text(c, lvLabel(h.lvl), px + 31, a.y + 43, { color: PAL.ink2, scale: 0.85 }); }
    hit(px + 2, a.y + 24, sw - 4, 40, () => G.show('pick', { slot: k }));
    R('slot' + k, px + 2, a.y + 24, sw - 4, 40);
  }
  // alla hjältar
  const ly = a.y + 74, rowH = 46;
  const list = S.heroes;
  const off = scroll(c, 'heroes', a.x, ly, a.w, a.y + a.h - ly, list.length * rowH + 40);
  list.forEach((h, i) => {
    const y = ly + i * rowH - off, inP = S.party.includes(h.id);
    panel(c, x, y, w, rowH - 4, inP ? 'gold' : 'pap');
    heroPortrait(c, h, x + 5, y + 5, 32);
    text(c, fit(`${h.name}`, w - 130, 1.05, true), x + 42, y + 5, { color: PAL.ink, bold: true, scale: 1.05 });
    text(c, `${clsName(h.cls)} · ${lvLabel(h.lvl)}`, x + 42, y + 18, { color: PAL.ink2, scale: 0.85 });
    meter(c, x + 42, y + 30, w - 140, 5, h.lvl >= MAX_LVL ? 1 : h.xp / xpNeed(h.lvl), 'lila');
    icon(c, 'attack', x + w - 92, y + 6, { size: 12 });
    text(c, fmtN(power(h)), x + w - 78, y + 8, { color: PAL.ink, scale: 0.9, bold: true });
    ['w', 'a', 'c'].forEach((s, k) => { if (h.gear[s]) itemTile(c, h.gear[s], x + w - 92 + k * 19, y + 21, 16); });
    if (h.isNew) pill(c, x + w - 34, y - 3, L(['NEW', 'NY']), PAL.rod2);
    else if (upgradeReady(h)) { icon(c, 'up', x + w - 18, y + 4, { size: 12 }); }
    if (inP) icon(c, 'flag', x + 2, y + 2, { size: 10 });
    hit(x, y, w, rowH - 4, () => G.show('hero', { id: h.id }));
    R('hero_row' + i, x, y, w, rowH - 4);
  });
  const by = ly + list.length * rowH - off;
  if (S.heroes.some(upgradeReady)) button(c, x + 30, by + 4, w - 60, 22, L(['Equip the best gear on everyone', 'Ge alla den bästa utrustningen']), () => { let n = 0; for (const h of S.heroes) n += autoEquip(h); play('equip'); say1(L(['{0} new pieces of gear put on.', '{0} nya delar på.'], n)); G.st8('auto_utrusta'); }, { kind: 'teal', icon: 'armor' });
  else text(c, L(['{0} items in the bag', '{0} föremål i packningen'], S.inv.length), a.x + a.w / 2, by + 10, { align: 'c', color: PAL.natt0, scale: 0.9 });
  endScroll(c);
};

// ======================================================================= KARTAN
SCR.map = (c) => {
  const a = area();
  c.fillStyle = vgrad(c, a.y, a.y + a.h, [PAL.natt3, PAL.natt4]); c.fillRect(0, a.y, V.W, a.h);
  const x = a.x + 6, w = a.w - 12, regH = 98;
  const off = scroll(c, 'map', a.x, a.y, a.w, a.h, REGIONS.length * (regH + 8) + 10);
  REGIONS.forEach((reg, r) => {
    const y = a.y + 6 + r * (regH + 8) - off, open = regionOpen(r);
    // bakgrund: en bit av områdets stridsbakgrund
    c.save(); rr(c, x, y, w, regH, 8); c.clip();
    battleBg(c, reg.bg, x, y, Math.round(w), regH);
    c.fillStyle = open ? 'rgba(20,10,40,0.18)' : 'rgba(20,10,40,0.66)'; c.fillRect(x, y, w, regH);
    c.restore();
    rr(c, x, y, w, regH, 8); c.strokeStyle = open ? PAL.gul2 : PAL.natt1; c.lineWidth = 1.2; c.stroke();
    fillRR(c, x + 6, y + 5, textW(regName(r), 1, true) + 12, 15, 7, 'rgba(20,10,40,0.6)');
    text(c, regName(r), x + 12, y + 8, { color: open ? PAL.gul0 : PAL.natt0, bold: true });
    const st = reg.quests.reduce((t, _, i) => t + starsOf(r, i), 0);
    if (open) { fillRR(c, x + w - 54, y + 5, 48, 15, 7, 'rgba(20,10,40,0.6)'); icon(c, 'star', x + w - 52, y + 6, { size: 12 }); text(c, `${st}/${reg.quests.length * 3}`, x + w - 38, y + 8, { color: PAL.vit, scale: 0.85, bold: true }); }
    if (!open) {
      icon(c, 'lock', x + w / 2 - 10, y + 32, { size: 20 });
      const prev = REGIONS[r - 1], boss = prev.quests[prev.quests.length - 1];
      text(c, fit(L(['Defeat {0} to open', 'Besegra {0} för att öppna'], L(boss.n)), w - 20, 0.9, true), x + w / 2, y + 58, { align: 'c', color: PAL.pap1, scale: 0.9, bold: true });
      hit(x, y, w, regH, () => say1(L(['Defeat {0} to open {1}.', 'Besegra {0} för att öppna {1}.'], L(boss.n), regName(r))));
      return;
    }
    // uppdragen som en stig
    const n = reg.quests.length, nx = (i) => x + 20 + i * (w - 40) / (n - 1), ny = (i) => y + 56 + (i % 2 ? -8 : 8);
    c.beginPath(); for (let i = 0; i < n; i++) (i ? c.lineTo : c.moveTo).call(c, nx(i), ny(i)); c.strokeStyle = 'rgba(255,240,200,0.7)'; c.setLineDash([2.5, 2.5]); c.lineWidth = 1.6; c.stroke(); c.setLineDash([]);
    reg.quests.forEach((q, i) => {
      const cx = nx(i), cy = ny(i), qo = questOpen(r, i), s = starsOf(r, i), rad = q.boss ? 11 : 8.5, cur = qo && s === 0;
      c.beginPath(); c.arc(cx, cy + 1.2, rad, 0, Math.PI * 2); c.fillStyle = PAL.skugga; c.fill();
      c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fillStyle = PAL.kontur; c.fill();
      c.beginPath(); c.arc(cx, cy, rad - 1, 0, Math.PI * 2); c.fillStyle = vgrad(c, cy - rad, cy + rad, !qo ? [PAL.sten2, PAL.sten4] : s ? [PAL.gul0, PAL.gul2] : q.boss ? [PAL.rod0, PAL.rod2] : [PAL.glod0, PAL.glod2]); c.fill();
      if (cur) { c.beginPath(); c.arc(cx, cy, rad + 2.5 + Math.sin(G.t * 5), 0, Math.PI * 2); c.strokeStyle = PAL.gul0; c.lineWidth = 1.2; c.stroke(); }
      if (!qo) icon(c, 'lock', cx - 6, cy - 6, { size: 12 });
      else if (q.boss) icon(c, 'skull', cx - 7, cy - 7, { size: 14 });
      else text(c, String(i + 1), cx, cy - 4.4, { align: 'c', color: PAL.ink, bold: true });
      if (qo) starRow(c, cx - 12, cy + rad + 2, s, 7);
      if (qo) hit(cx - 14, cy - 14, 28, 30, () => G.show('prep', { q: storyQuest(r, i) }));
      else hit(cx - 14, cy - 14, 28, 30, () => say1(L(['Win the quest before first.', 'Vinn uppdraget före först.'])));
      R(`node_${r}_${i}`, cx - 14, cy - 14, 28, 30);
    });
  });
  endScroll(c);
};

// ======================================================================= BUTIKEN
const PNAME = {
  crown: [['Dawn Crown: Everything', 'Gryningskronan: Allt'], ['Aurelia the Sunlancer, the Starter Pack, double gold forever and Dawn armor for every hero.', 'Sollansiären Aurelia, startpaketet, dubbelt guld för alltid och gryningsrustning åt varje hjälte.']],
  treasury: [['Royal Treasury', 'Kungliga skattkammaren'], ['Double gold from every battle and from the Treasury, forever.', 'Dubbelt guld från varje strid och från skattkammaren, för alltid.']],
  sunlancer: [['Aurelia the Sunlancer', 'Sollansiären Aurelia'], ['A hero who leaps from the sky with a lance of light. Joins at your level.', 'En hjälte som hoppar från himlen med en lans av ljus. Kommer på din nivå.']],
  starter: [['Starter Pack', 'Startpaket'], ['1,500 gold, 5 Dawn Feathers and Sunsteel weapons for your first three heroes.', '1 500 guld, 5 gryningsfjädrar och solstålsvapen åt dina tre första hjältar.']],
  feathers: [['5 Dawn Feathers', '5 gryningsfjädrar'], ['A feather wakes the whole party after a defeat, so the fight goes on.', 'En fjäder väcker hela gruppen efter ett nederlag, så att striden fortsätter.']],
};
export const SHOP_ICON = { crown: 'crown', treasury: 'chest', sunlancer: 'sun', starter: 'gift', feathers: 'feather' };
export const productName = (k) => L(PNAME[k][0]);
export const productDesc = (k) => L(PNAME[k][1]);
export async function doBuy(k) {
  G.st8('kop_tryck_' + k);
  const r = await buy(k);
  if (r === 'ok') play('coins');
  else if (r === 'web') say1(L(['Purchases work in the app.', 'Köp fungerar i appen.']), 'bad');
  else if (r === 'pending') say1(L(['Waiting for approval.', 'Väntar på godkännande.']));
  else if (r === 'error') say1(L(['The purchase did not go through.', 'Köpet gick inte igenom.']), 'bad');
  return r;
}
export async function doRestore() {
  const n = await restore();
  say1(n === 'web' ? L(['Purchases work in the app.', 'Köp fungerar i appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : L(['Purchases restored.', 'Köpen är återställda.']));
}
SCR.shop = (c) => {
  const a = area();
  c.fillStyle = vgrad(c, a.y, a.y + a.h, [PAL.natt3, PAL.natt4]); c.fillRect(0, a.y, V.W, a.h);
  const x = a.x + 6, w = a.w - 12, list = ORDER.filter(hasProduct);
  const hOf = (k) => Math.max(58, 22 + wrap(productDesc(k), w - 116, 0.9).length * LINE * 0.9 + (k === 'starter' && offerLeft() > 0 ? 14 : 6));
  const total = list.reduce((t, k) => t + hOf(k) + 8, 0) + 60;
  const off = scroll(c, 'shop', a.x, a.y, a.w, a.h, total);
  let y = a.y + 10 - off;
  list.forEach((k) => {
    const rowH = hOf(k), own = PRODUCTS[k].once && owns(k), best = k === 'crown', pop = k === 'treasury';
    panel(c, x, y, w, rowH, best ? 'gold' : k === 'starter' && offerLeft() > 0 ? 'dawn' : 'pap');
    fillRR(c, x + 6, y + 10, 34, 34, 8, PAL.kontur); rr(c, x + 7, y + 11, 32, 32, 7); c.fillStyle = vgrad(c, y + 11, y + 43, [PAL.natt1, PAL.natt3]); c.fill();
    icon(c, SHOP_ICON[k], x + 11, y + 15, { size: 24 });
    { const nm = productName(k), nw = rowH >= 50 ? w - 58 : w - 120, ns = Math.max(0.85, Math.min(1, nw / textW(nm, 1, true))); text(c, fit(nm, nw, ns, true), x + 46, y + 7, { color: PAL.ink, bold: true, scale: ns }); }
    para(c, productDesc(k), x + 46, y + 19, w - 116, { color: PAL.ink2, scale: 0.9 });
    if (best || pop) { const lab = best ? L(['Best value', 'Bäst värde']) : L(['Most popular', 'Populärast']); pill(c, x + w - textW(lab, 0.85, true) - 14, y - 5, lab, best ? PAL.rod2 : PAL.bla2); }
    if (k === 'starter' && offerLeft() > 0 && !own) text(c, L(['Offer ends in {0}', 'Erbjudandet slutar om {0}'], fmtTime(offerLeft())), x + 46, y + rowH - 13, { color: PAL.rod2, scale: 0.85, bold: true });
    if (own) { icon(c, 'check', x + w - 30, y + rowH / 2 - 8); }
    else button(c, x + w - 64, y + rowH / 2 - 11, 58, 22, priceText(k), () => doBuy(k), { kind: best ? 'go' : 'gold' });
    R('buy_' + k, x + w - 64, y + rowH / 2 - 11, 58, 22);
    y += rowH + 8;
  });
  button(c, x + 30, y + 4, w - 60, 22, L(['Restore purchases', 'Återställ köp']), doRestore, { kind: 'night' });
  text(c, L(['No ads. Purchases are shared with Family Sharing.', 'Ingen reklam. Köpen delas med familjedelning.']), a.x + a.w / 2, y + 34, { align: 'c', color: PAL.natt0, scale: 0.8 });
  endScroll(c);
};

// ======================================================================= VÄNNER
const fr = { t: -99, busy: false, list: null, entering: false, code: '' };
export const friends = fr;
SCR.friends = (c) => {
  const a = area();
  c.fillStyle = vgrad(c, a.y, a.y + a.h, [PAL.natt3, PAL.natt4]); c.fillRect(0, a.y, V.W, a.h);
  if (G.t - fr.t > 20 && !fr.busy) { fr.t = G.t; fr.busy = true; G.tellServer?.(); vanner.lista(today()).then((l) => { fr.list = l?.vanner || vanner.cachad?.()?.vanner || fr.list || []; }).catch(() => {}).finally(() => { fr.busy = false; }); }
  const x = a.x + 6, w = a.w - 12, kod = vanner.kod();
  let y = a.y + 8;
  panel(c, x, y, w, 56, 'dawn');
  text(c, L(['Your keep code', 'Din borgkod']), x + 8, y + 6, { color: PAL.ink2, scale: 0.85 });
  text(c, kod ? kod.slice(0, 3) + ' ' + kod.slice(3) : '· · ·', x + 8, y + 17, { scale: 2, color: PAL.ink, bold: true });
  text(c, nick(), x + 8, y + 40, { color: PAL.ink2, scale: 0.85 });
  button(c, x + w - 70, y + 28, 62, 22, L(['Invite', 'Bjud in']), () => G.invite(), { kind: 'go', icon: 'share' });
  y += 64;
  if (fr.entering) {
    text(c, L(["Enter a friend's code", 'Skriv en väns kod']), x + w / 2, y + 2, { align: 'c', color: PAL.pap0 });
    const shown = (fr.code + '------').slice(0, 6);
    text(c, shown.slice(0, 3) + ' ' + shown.slice(3), x + w / 2, y + 14, { align: 'c', scale: 2, color: PAL.gul0, bold: true });
    const kw = Math.floor((w - 8) / 3), kh = 24;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', 'OK'].forEach((k, i) => {
      const kx = x + (i % 3) * (kw + 4), ky = y + 40 + Math.floor(i / 3) * (kh + 4);
      button(c, kx, ky, kw, kh, k, async () => {
        if (k === '<') fr.code = fr.code.slice(0, -1);
        else if (k === 'OK') {
          if (fr.code.length !== 6) return;
          const res = await vanner.laggTill(fr.code);
          if (res?.ok) { fr.list = res.vanner || fr.list; fr.entering = false; fr.code = ''; play('coins'); say1(L(['Friend added!', 'Vän tillagd!'])); G.st8('kompis'); } else { play('debuff'); say1(res?.fel === 'kod' ? L(['No keep has that code.', 'Ingen borg har den koden.']) : res?.fel === 'egen' ? L(['That is your own code.', 'Det är din egen kod.']) : L(['Could not reach the server.', 'Kunde inte nå servern.']), 'bad'); }
        } else if (fr.code.length < 6) fr.code += k;
      }, { kind: k === 'OK' ? (fr.code.length === 6 ? 'go' : 'dark') : 'pap' });
    });
    button(c, x + 40, y + 40 + 4 * (kh + 4) + 2, w - 80, 22, L(['Cancel', 'Avbryt']), () => { fr.entering = false; fr.code = ''; }, { kind: 'night' });
    return;
  }
  button(c, x, y, w, 24, L(['Add a friend with a code', 'Lägg till vän med kod']), () => { fr.entering = true; fr.code = ''; }, { kind: 'teal', icon: 'plus' });
  y += 32;
  const list = fr.list || vanner.cachad?.()?.vanner || [];
  if (!list.length) { para(c, fr.busy && !fr.list ? L(['Looking for your friends …', 'Letar efter dina vänner …']) : L(['No friends yet. Share your code and see how far your friends have come, how many days in a row they play and how many quests they won today.', 'Inga vänner än. Dela din kod och se hur långt dina vänner har kommit, hur många dagar i rad de spelar och hur många uppdrag de vann i dag.']), x + 8, y + 8, w - 16, { color: PAL.natt0, align: 'c' }); return; }
  const rowH = 34, off = scroll(c, 'friends', a.x, y, a.w, a.y + a.h - y, list.length * rowH);
  list.forEach((f, i) => {
    const yy = y + i * rowH - off;
    panel(c, x, yy, w, rowH - 4, 'pap');
    c.beginPath(); c.arc(x + 10, yy + 15, 3.4, 0, Math.PI * 2); c.fillStyle = f.inne ? PAL.gras1 : PAL.pap3; c.fill();
    text(c, fit(f.namn || '?', w - 110, 1, true), x + 20, yy + 5, { color: PAL.ink, bold: true });
    text(c, L(['{0} stars', '{0} stjärnor'], f.rang | 0) + (f.streak ? ` · ${f.streak} ` + L(['days in a row', 'dagar i rad']) : ''), x + 20, yy + 17, { color: PAL.ink2, scale: 0.85 });
    if (f.stjarnor) { icon(c, 'attack', x + w - 42, yy + 8, { size: 12 }); text(c, L(['{0} today', '{0} i dag'], f.stjarnor), x + w - 28, yy + 10, { color: PAL.ink2, scale: 0.85 }); }
  });
  endScroll(c);
};

// ======================================================================= ritning
export function drawScreen(c, dt) {
  G.rects = {};
  if (G.screen === 'battle') { drawBattle(c, dt); return; }
  (SCR[G.screen] || SCR.keep)(c, dt);
  drawTop(c);
  drawTabs(c);
}
void [shadow, ELEM, BUILDINGS, wrap];
