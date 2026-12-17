// Skärmarna i Dawnkeep Heroes: gillesalen med uppdragstavlan och grupperna ute, hjältarna, kartan, butiken och
// vännerna – plus överraden (rykte, guld) och flikraden. Rutorna (uppdrag, hemkomst, hjälte …) ligger i modals.js.
import { V, PAL, rect, panel, band, meter, shadow, blit, text, textW } from './gfx.js';
import { para, wrap, LINE } from './font.js';
import { hit, button, iconButton, scroll, endScroll } from './ui.js';
import { G, say1 } from './app.js';
import { L } from './i18n.js';
import * as A from './art.js';
import { CLASSES, REGIONS, QUESTS, CHAINS, ITEM, UPGRADES, FROST, CURIOS, ACHS, FEST_NOTE } from './data.js';
import {
  S, now, persist, today, regionOpen, nextUnlock, repFrac, tables, maxHeroes, heroState, power, xpNeed, homeHeroes,
  refreshBoard, chainNote, nextRefill, partiesOut, partiesHome, freeTables, travelMin, needPower, recruitCost,
  market, itemPrice, buyItem, PRODUCTS, ORDER, owns, offerLeft, goldKey, giftReady, heal, healCost, nick,
  festNote, festActive, festGiftReady, dailyList, dailyLeft, banner, pet, curioCount,
} from './state.js';
import { priceText, buy, restore, canBuy, hasProduct } from './shop.js';
import { achCount, achUnseen } from './mal.js';
import { vanner } from './vanner.js';
import { play } from './sound.js';

export const SCR = {};
export const TOP = 28, TABS = 34;
export const area = () => ({ x: V.cx, y: V.top + TOP, w: V.cw, h: V.H - V.bot - TABS - V.top - TOP });
G.rects = {};
const R = (name, x, y, w, h) => { G.rects[name] = { x, y, w, h }; };

// ---------- små hjälpare ----------
export function fmtTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
}
export const fmtMin = (min) => (min >= 60 ? (min % 60 ? `${Math.floor(min / 60)}${L(['h', 'h'])} ${Math.round(min % 60)}${L(['m', 'm'])}` : `${min / 60}${L(['h', 'h'])}`) : `${Math.round(min)} ${L(['min', 'min'])}`);
export const fmtN = (n) => { const s = String(Math.round(n)); return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s; };
export function fit(s, w) { s = String(s); if (textW(s) <= w) return s; while (s.length > 1 && textW(s + '…') > w) s = s.slice(0, -1); return s + '…'; }
export const qTitle = (q) => (q.chain ? L(CHAINS[q.chain.c].parts[q.chain.p]) : q.fest ? L(FEST_NOTE, L(QUESTS[q.qi][0])) : L(QUESTS[q.qi][0]));
export const specialNotes = () => [chainNote(), festNote()].filter(Boolean);
// «NY» på det som kom i 1.1 tills spelaren har sett det
export function newBadge(c, x, y) { const lab = L(['NEW', 'NY']), tw = textW(lab) + 6; rect(c, x, y, tw, 10, PAL.kontur); rect(c, x + 1, y + 1, tw - 2, 8, PAL.rod1); text(c, lab, x + 3, y + 1, { color: PAL.vit }); return tw; }
export const clsName = (c) => L(CLASSES[c].name);
export const regName = (r) => L(REGIONS[r].name);
export function stars(c, x, y, n, max = 5) { for (let i = 0; i < max; i++) { const on = i < n; rect(c, x + i * 6, y + 1, 5, 4, on ? PAL.kontur : PAL.pap3); rect(c, x + i * 6 + 1, y, 3, 6, on ? PAL.kontur : PAL.pap3); if (on) { rect(c, x + i * 6 + 1, y + 1, 3, 4, PAL.glod1); rect(c, x + i * 6 + 1, y + 1, 1, 1, PAL.glod0); } } }
export function heroFrame(c, h, x, y, o = {}) {   // porträtt i en liten ram
  rect(c, x, y, 20, 20, o.dim ? PAL.sten3 : PAL.tra4); rect(c, x + 1, y + 1, 18, 18, o.dim ? PAL.sten2 : PAL.pap2);
  if (h) { if (o.dim) { c.save(); c.globalAlpha = 0.55; } A.portrait(c, h, x + 1, y + 1); if (o.dim) c.restore(); }
}
const chanceCol = (ch) => (ch >= 0.75 ? 'gras' : ch >= 0.45 ? 'gul' : 'rod');
export { chanceCol };

// ---------- överraden ----------
export function drawTop(c) {
  rect(c, 0, 0, V.W, V.top + TOP, PAL.plum0);
  band(c, 0, V.top, V.W, TOP);
  const x = V.cx + 4, y = V.top + 5;
  A.icon(c, 'rep', x, y);
  text(c, String(S.rep), x + 18, y + 2, { color: PAL.vit, shadow: PAL.tra4 });
  const nu = nextUnlock(), mx = x + 22 + textW(String(S.rep));
  if (nu) meter(c, mx + 2, y + 5, 34, 6, repFrac(), 'kri');
  hit(x, y - 3, mx + 40 - x, 22, () => G.go('map'));
  const gx = V.cx + V.cw / 2 - 6;
  A.icon(c, 'coin', gx, y);
  text(c, fmtN(S.gold), gx + 18, y + 2, { color: PAL.gul0, shadow: PAL.tra4 });
  hit(gx, y - 3, 60, 22, () => G.go('shop'));
  if (goldKey()) A.icon(c, 'crown', gx + 22 + textW(fmtN(S.gold)), y);
  iconButton(c, V.cx + V.cw - 24, V.top + 3, 'gear', () => G.show('more'), { size: 21 });
}
// ---------- flikraden ----------
const TABLIST = [['guild', 'guild', ['Guild', 'Gille']], ['heroes', 'heroes', ['Heroes', 'Hjältar']], ['map', 'map', ['Map', 'Karta']], ['shop', 'bag', ['Shop', 'Butik']], ['friends', 'friends', ['Friends', 'Vänner']]];
export function drawTabs(c) {
  const y = V.H - V.bot - TABS;
  rect(c, 0, y, V.W, TABS + V.bot, PAL.tra3);
  band(c, 0, y, V.W, 4);
  const tw = Math.floor(V.cw / TABLIST.length);
  TABLIST.forEach(([id, ic, name], i) => {
    const x = V.cx + i * tw, on = G.screen === id;
    const down = hit(x, y, tw, TABS, () => { if (G.screen !== id) G.go(id); });
    if (on) { rect(c, x + 2, y + 3, tw - 4, TABS - 4, PAL.kontur); rect(c, x + 3, y + 4, tw - 6, TABS - 6, PAL.pap1); rect(c, x + 3, y + 4, tw - 6, 1, PAL.vit); }
    A.icon(c, ic, x + tw / 2 - 8, y + 5 + (down ? 1 : 0));
    const lab = fit(L(name), tw - 4);
    text(c, lab, x + tw / 2, y + 22, { align: 'c', color: on ? PAL.ink : PAL.pap1 });
    R('tab_' + id, x, y, tw, TABS);
    const dot = (id === 'heroes' && S.heroes.some((h) => h.lvl > (h.seenLvl || 1))) || (id === 'shop' && ((offerLeft() > 0 && !owns('startgille')) || !S.seen.shop11)) || (id === 'map' && !S.seen.frost);
    if (dot) { rect(c, x + tw - 12, y + 6, 6, 6, PAL.kontur); rect(c, x + tw - 11, y + 7, 4, 4, PAL.rod1); }
  });
}

// ======================================================================= GILLESALEN
const walkers = new Map();
function hallHeroes(c, L0, dt) {
  const hs = S.heroes.filter((h) => heroState(h) !== 'out');
  const w = L0.w, x0 = L0.x0, yFloor = L0.y + 100;
  hs.forEach((h, i) => {
    let wk = walkers.get(h.id);
    if (!wk) { wk = { x: 20 + ((i * 53) % Math.max(40, w - 70)), tx: 0, wait: Math.random() * 3, row: i % 3, blink: Math.random() * 4 }; walkers.set(h.id, wk); }
    wk.wait -= dt; wk.blink -= dt;
    if (wk.blink < -0.15) wk.blink = 2 + Math.random() * 4;
    if (wk.wait <= 0 && !wk.tx) { wk.tx = 12 + Math.random() * (w - 40); wk.wait = 0; }
    let step = 0;
    if (wk.tx) { const d = wk.tx - wk.x, sp = 14 * dt; if (Math.abs(d) <= sp) { wk.x = wk.tx; wk.tx = 0; wk.wait = 2 + Math.random() * 6; } else { wk.x += Math.sign(d) * sp; step = 1 + (Math.floor(G.t * 6) % 2); } }
    wk.y = yFloor + wk.row * 8;
    wk.h = h; wk.step = step;
  });
  const list = hs.map((h) => walkers.get(h.id)).sort((a, b) => a.y - b.y);
  for (const wk of list) {
    const x = x0 + Math.round(wk.x), y = L0.y + Math.round(wk.y - L0.y);
    shadow(c, x + 9, y + 27, 6, 1);
    const hurt = wk.h.hurt > now();
    blit(c, A.hero(wk.h, wk.step, wk.blink < 0 || hurt), x, y);
    if (hurt) A.icon(c, 'heart', x + 11, y - 2, { alpha: 0.9 });
    hit(x, y, 18, 28, () => G.show('hero', { id: wk.h.id }), { quiet: false });
  }
  // hjälte som pratar (hemkomst)
  if (G.bark && !G.modal && G.t >= G.bark.t && G.t - G.bark.t < 3.5) {
    const wk = walkers.get(G.bark.id);
    if (wk) { const bx = x0 + wk.x + 9, by = wk.y - 4; const ln = wrap(G.bark.msg, 110), bw = Math.max(...ln.map((l) => textW(l))) + 8, bh = ln.length * LINE + 4; const px = Math.max(V.cx + 2, Math.min(V.cx + V.cw - bw - 2, bx - bw / 2)); panel(c, px, by - bh, bw, bh, 'pap'); ln.forEach((l, i) => text(c, l, px + 4, by - bh + 3 + i * LINE, { color: PAL.ink })); }
  }
}
SCR.guild = (c, dt) => {
  refreshBoard();
  const a = area(), w = V.W, lay = A.hallLayout(w), y0 = a.y;
  rect(c, 0, a.y, V.W, a.h, PAL.plum0);
  blit(c, A.hallBg(w), 0, y0);
  // fanan (1.1: utseende) och festlyktorna
  const bs = banner() !== 'teal' && A.bannerSpr(banner());
  if (bs) blit(c, bs, lay.fire.x + 12 - 1, y0 + 10 - 1);
  if (festActive()) blit(c, A.garlandSpr(w, Math.floor(G.t * 1.5) % 4), 0, y0 + 6);
  // eld och sken
  const F = lay.fire;
  blit(c, A.fireSpr(Math.floor(G.t * 7) % 3), F.x + 14, y0 + F.y + F.h - 19);
  c.save(); c.globalAlpha = 0.08 + 0.03 * Math.sin(G.t * 9); rect(c, F.x - 4, y0 + F.y + 10, F.w + 8, 60, PAL.glod0); c.restore();
  // lapparna på tavlan
  const B = lay.board, notes = S.board.notes;
  text(c, L(['QUESTS', 'UPPDRAG']), B.x + B.w / 2, y0 + B.y - 8, { align: 'c', color: PAL.pap0, shadow: PAL.tra4 });
  const cols = Math.floor((B.w - 8) / 16), all = specialNotes().concat(notes);
  all.slice(0, cols * 3).forEach((q, i) => {
    const nx = B.x + 5 + (i % cols) * 16 + ((i * 7) % 3) - 1, ny = y0 + B.y + 6 + Math.floor(i / cols) * 18 + ((i * 5) % 3);
    blit(c, A.noteSpr(+q.id || i, !!(q.chain || q.fest)), nx, ny);
    hit(nx, ny, 14, 14, () => openQuest(q));
  });
  // troféer på spiskappan och hyllan
  S.trophies.slice(-8).forEach((k, i) => { const onShelf = i >= 4, tx = onShelf ? lay.shelf.x + 4 + (i - 4) * 12 : lay.mantel.x + 2 + i * 13, ty = y0 + (onShelf ? lay.shelf.y - 13 : lay.mantel.y - 18); blit(c, A.trophySpr(k), tx, ty); });
  // dörren: öppen med en kista när en grupp kommit hem
  const D = lay.door, home = partiesHome();
  if (goldKey()) { const gx = D.x + D.w / 2 - 8; A.icon(c, 'crown', gx, y0 + D.y - 18); }
  if (home.length) {
    rect(c, D.x + 4, y0 + D.y + 8, D.w - 8, D.h - 8, PAL.plum0); rect(c, D.x + 4, y0 + D.y + 8, D.w - 8, 2, PAL.tra4);
    const bob = Math.round(Math.sin(G.t * 5) * 1.5), cx = D.x + D.w / 2 - 11, cy = y0 + D.y + D.h - 4 + bob;
    shadow(c, cx + 11, y0 + D.y + D.h + 14, 10, 2);
    blit(c, A.chestSpr(false), cx, cy);
    if (Math.floor(G.t * 3) % 2) { rect(c, cx + 3, cy - 2, 1, 1, PAL.gul0); rect(c, cx + 18, cy + 1, 1, 1, PAL.gul0); }
    text(c, home.length > 1 ? `×${home.length}` : '', cx + 23, cy + 4, { color: PAL.gul0, shadow: PAL.kontur });
    hit(D.x - 4, y0 + D.y, D.w + 8, D.h + 20, () => G.openHome());
    R('chest', D.x - 4, y0 + D.y, D.w + 8, D.h + 20);
  }
  blit(c, A.tableSpr(), w - 52 - (w > 240 ? 20 : 0), y0 + 128);
  // husdjuret ligger vid brasan
  const pt = pet();
  if (pt) { const px = F.x + F.w + 2, py = y0 + lay.floor + 4, blink = Math.floor(G.t * 0.7) % 6 === 0 ? 1 : 0; shadow(c, px + 8, py + 13, 7, 1); blit(c, A.petSpr(pt, blink), px, py); hit(px - 2, py - 2, 20, 16, () => { G.petT = G.t; play('tap', 0.5, 1.6); }, { quiet: true }); if (G.petT && G.t - G.petT < 1.2) A.icon(c, 'heart', px + 4, py - 12 - (G.t - G.petT) * 8, { alpha: 1 - (G.t - G.petT) / 1.2 }); }
  hallHeroes(c, { y: y0, w, x0: 0 }, dt);
  // knappar i salen: uppgraderingar, loggen, dagens gåva
  iconButton(c, V.cx + 4, y0 + 12, 'hammer', () => G.show('upgrades'), { size: 20, kind: 'pap' });
  iconButton(c, V.cx + 4, y0 + 36, 'book', () => G.show('log'), { size: 20, kind: 'pap', dot: S.log.length && S.log[0].t > (S.seen.log || 0) });
  if (giftReady() && S.stats.quests > 0) iconButton(c, V.cx + V.cw - 26, y0 + 12, 'gift', () => G.show('gift'), { size: 22, on: true, dot: true });
  // 1.1: raden med dagens uppgifter, kuriosa, utseende, prestationer och festen
  drawHallBar(c, y0 + A.HALL_H);
  // listan: grupperna ute och tavlan
  drawList(c, a, y0 + A.HALL_H + BAR_H);
};
export const BAR_H = 24;
function drawHallBar(c, y) {
  rect(c, 0, y, V.W, BAR_H, PAL.tra3); rect(c, 0, y, V.W, 1, PAL.kontur); rect(c, 0, y + 1, V.W, 1, PAL.tra2);
  const items = [
    ['tasks', `${3 - dailyLeft()}/3`, () => G.show('daily'), dailyLeft() > 0 && S.stats.quests > 0, 'daily'],
    ['curio', `${curioCount()}/${CURIOS.length}`, () => G.show('curios'), (S.seen.curio | 0) < curioCount(), 'curios'],
    ['banner', '', () => G.show('decor'), !S.seen.decor, 'decor'],
    ['medal', `${achCount()}/${ACHS.length}`, () => G.show('ach'), achUnseen() > 0, 'ach'],
  ];
  if (festActive()) items.push(['lantern', '', () => G.show('fest'), festGiftReady() || (!!festNote() && !S.parties.some((p) => p.q.fest)), 'fest']);
  const bw = Math.floor((V.cw - 4) / items.length);
  items.forEach(([ic, lab, fn, dot, id], i) => {
    const x = V.cx + 2 + i * bw;
    const down = hit(x, y + 2, bw - 2, BAR_H - 3, fn);
    rect(c, x, y + 3, bw - 2, BAR_H - 5, down ? PAL.tra4 : PAL.tra2); rect(c, x, y + 3, bw - 2, 1, PAL.tra1);
    const tw = lab ? textW(lab) + 2 : 0, ix = x + Math.round((bw - 2 - 16 - tw) / 2);
    A.icon(c, ic, ix, y + 4 + (down ? 1 : 0));
    if (lab) text(c, lab, ix + 18, y + 8, { color: PAL.pap0 });
    if (dot) { rect(c, x + bw - 9, y + 4, 6, 6, PAL.kontur); rect(c, x + bw - 8, y + 5, 4, 4, PAL.rod1); }
    R('bar_' + id, x, y + 2, bw - 2, BAR_H - 3);
  });
}
function drawList(c, a, ly) {
  const lh = a.y + a.h - ly, x = a.x + 3, w = a.w - 6;
  rect(c, 0, ly, V.W, lh, PAL.tra4);
  rect(c, 0, ly, V.W, 1, PAL.kontur);
  const out = S.parties.slice().sort((p, q) => p.t1 - q.t1), notes = specialNotes().concat(S.board.notes);
  const rows = [];
  rows.push({ t: 'head', label: L(['Parties out  {0}/{1}', 'Grupper ute  {0}/{1}'], out.length, tables()) });
  if (!out.length) rows.push({ t: 'empty' });
  out.forEach((p) => rows.push({ t: 'party', p }));
  rows.push({ t: 'head', label: L(['Quest board', 'Uppdragstavlan']) });
  notes.forEach((q) => rows.push({ t: 'note', q }));
  if (S.board.refill.length) rows.push({ t: 'refill' });
  const hOf = (r) => (r.t === 'head' ? 14 : r.t === 'empty' || r.t === 'refill' ? 16 : 30);
  const total = rows.reduce((s, r) => s + hOf(r), 0) + 6;
  const off = scroll(c, 'guildlist', a.x, ly + 1, a.w, lh - 1, total);
  let y = ly + 4 - off;
  let firstNote = true, firstParty = true;
  for (const r of rows) {
    const h = hOf(r);
    if (y + h > ly - 30 && y < ly + lh + 30) {
      if (r.t === 'head') text(c, r.label, x + 2, y + 3, { color: PAL.tra0 });
      else if (r.t === 'empty') text(c, L(['All heroes are home. Pick a note below!', 'Alla hjältar är hemma. Välj en lapp nedanför!']), x + 2, y + 3, { color: PAL.tra1 });
      else if (r.t === 'refill') text(c, L(['New note in {0}', 'Ny lapp om {0}'], fmtTime(nextRefill())), x + 2, y + 3, { color: PAL.tra1 });
      else if (r.t === 'party') { drawParty(c, r.p, x, y, w, firstParty); firstParty = false; }
      else if (r.t === 'note') { drawNote(c, r.q, x, y, w, firstNote); if (!r.q.chain && !r.q.fest) firstNote = false; }
    }
    y += h;
  }
  endScroll(c);
}
function drawParty(c, p, x, y, w, first) {
  const left = p.t1 - now(), home = left <= 0;
  panel(c, x, y, w, 27, home ? 'gold' : 'pap');
  const ids = p.heroes.slice(0, 3);
  ids.forEach((id, i) => { const h = S.heroes.find((x2) => x2.id === id); if (h) blit(c, A.mini(h.cls, home ? 0 : Math.floor(G.t * 4 + i) % 2), x + 4 + i * 8, y + 8); });
  if (p.guest) blit(c, A.mini(p.guest.klass, 0), x + 4 + ids.length * 8, y + 8);
  const tx = x + 8 + Math.max(3, ids.length + (p.guest ? 1 : 0)) * 8;
  text(c, fit(qTitle(p.q), w - (tx - x) - 46), tx, y + 4, { color: PAL.ink });
  if (home) {
    text(c, L(['Home! Open the chest', 'Hemma! Öppna kistan']), tx, y + 15, { color: PAL.tra3 });
    button(c, x + w - 40, y + 4, 36, 19, '', () => G.openHome(p), { kind: 'go', icon: 'chest' });
  } else {
    const f = 1 - left / (p.t1 - p.t0), long = left > 30 * 60e3, rx = x + w - (long ? 54 : 30);
    meter(c, tx, y + 16, Math.max(20, rx - tx - 36), 6, f, 'kri');
    text(c, fmtTime(left), rx - 4, y + 15, { align: 'r', color: PAL.ink2 });
    if (long) iconButton(c, x + w - 51, y + 3, 'horse', () => G.hurry(), { size: 21, kind: 'gold' });
    iconButton(c, x + w - 27, y + 3, 'eye', () => G.watch(p), { size: 21, kind: 'teal' });
    if (first) R('eye0', x + w - 27, y + 3, 21, 21);
  }
  hit(x, y, w - (home ? 44 : 56), 27, () => (home ? G.openHome(p) : G.watch(p)), { quiet: false });
  if (first) R('party0', x, y, w, 27);
}
function drawNote(c, q, x, y, w, first) {
  panel(c, x, y, w, 27, q.chain || q.fest ? 'gold' : 'note');
  A.icon(c, q.fest ? 'lantern' : 'note', x + 3, y + 5);
  const tx = x + 22;
  const title = q.chain ? L(['Week quest {0}/3', 'Veckouppdrag {0}/3'], q.chain.p + 1) + ': ' + qTitle(q) : qTitle(q);
  text(c, fit(title, w - 26 - 46), tx, y + 4, { color: PAL.ink });
  stars(c, tx, y + 17, q.d);
  A.icon(c, 'clock', tx + 32, y + 12);
  text(c, fmtMin(travelMin(q)), tx + 49, y + 15, { color: PAL.ink2 });
  let nx = tx + 52 + textW(fmtMin(travelMin(q)));
  q.need.forEach((cl) => { A.icon(c, A.CLS_ICON[cl], nx, y + 11); nx += 15; });
  A.icon(c, 'coin', x + w - 40, y + 5);
  text(c, fmtN(q.gold * (goldKey() ? 2 : 1)), x + w - 4, y + 8, { align: 'r', color: PAL.tra3 });
  // området som en färgad flik i kanten (namnet står i lappen och på kartan)
  const rc = [PAL.gras2, PAL.kri2, PAL.vat2, PAL.glod2, PAL.bla0][q.r] || PAL.gras2;
  rect(c, x + 1, y + 3, 2, 21, rc);
  hit(x, y, w, 27, () => openQuest(q));
  if (first) R('note0', x, y, w, 27);
}
export function openQuest(q) {
  play('note_tear', 0.7);
  G.show('quest', { q, ids: [], guest: null });
  G.st8(S.stats.quests ? 'uppdrag_valt' : 'forsta_uppdrag_valt');
}

// ======================================================================= HJÄLTARNA
SCR.heroes = (c) => {
  const a = area();
  rect(c, 0, a.y, V.W, a.h, PAL.tra4);
  const x = a.x + 4, w = a.w - 8;
  let y = a.y + 6;
  text(c, L(['Heroes {0}/{1}', 'Hjältar {0}/{1}'], S.heroes.length, maxHeroes()), x + 2, y + 5, { color: PAL.pap0 });
  A.icon(c, 'potion', x + 76, y + 1); text(c, String(S.potions), x + 93, y + 5, { color: PAL.pap0 });
  A.icon(c, 'chest', x + 104, y + 1); text(c, String(S.inv.length), x + 121, y + 5, { color: PAL.pap0 });
  button(c, x + w - 70, y, 70, 20, L(['Recruit', 'Värva']), () => G.show('recruit'), { kind: 'go', icon: 'plus', dot: S.heroes.length < maxHeroes() && S.gold >= recruitCost() && S.stats.quests >= 2 });
  y += 26;
  const rowH = 36, list = S.heroes, off = scroll(c, 'heroes', a.x, y, a.w, a.y + a.h - y, list.length * rowH + 6);
  list.forEach((h, i) => {
    const yy = y + i * rowH - off, st = heroState(h);
    if (yy < y - rowH || yy > a.y + a.h) return;
    panel(c, x, yy, w, rowH - 4, 'pap');
    heroFrame(c, h, x + 5, yy + 6, { dim: st !== 'home' });
    text(c, fit(h.name, w - 120), x + 30, yy + 4, { color: PAL.ink });
    text(c, fit(clsName(h.cls), 70), x + 30, yy + 14, { color: PAL.tra3 });
    text(c, L(['Lv {0}', 'Nv {0}'], h.lvl), x + 30, yy + 23, { color: PAL.ink2 });
    meter(c, x + 52, yy + 24, 34, 5, h.xp / xpNeed(h.lvl), 'gul');
    if (h.lvl > (h.seenLvl || 1)) A.icon(c, 'up', x + 86, yy + 17);
    const gx = x + w - 104;
    ['w', 'a', 't'].forEach((s, k) => { rect(c, gx + k * 18, yy + 4, 17, 17, PAL.pap2); if (h.gear[s]) A.icon(c, A.SLOT_ICON[s], gx + k * 18, yy + 4); else A.icon(c, A.SLOT_ICON[s], gx + k * 18, yy + 4, { alpha: 0.25 }); });
    A.icon(c, 'sword', x + w - 48, yy + 4); text(c, String(power(h)), x + w - 31, yy + 7, { color: PAL.ink });
    const stTxt = st === 'out' ? L(['On a quest', 'På uppdrag']) : st === 'hurt' ? L(['Resting {0}', 'Vilar {0}'], fmtTime(h.hurt - now())) : (S.lend === h.id ? L(['Lent to friends', 'Utlånad']) : L(['At home', 'Hemma']));
    text(c, fit(stTxt, 100), x + w - 4, yy + 22, { align: 'r', color: st === 'hurt' ? PAL.rod2 : st === 'out' ? PAL.kri3 : PAL.gras4 });
    hit(x, yy, w, rowH - 4, () => G.show('hero', { id: h.id }));
  });
  endScroll(c);
};

// ======================================================================= KARTAN
// Två sidor (1.1): hemlandet med de fyra första områdena, och Frostfjällen bortom norra passet.
const FOG = { mist: [0.0, 0.03, 0.46, 0.53], salt: [0.7, 0.34, 1, 1], ash: [0.44, 0.0, 0.92, 0.4] };
export const spotOf = (q) => { const reg = A.MAP_REG[REGIONS[q.r].id]; return reg.spots[(+q.id || q.qi) % reg.spots.length]; };
const homeSpot = (q) => (q.r === FROST ? A.FROST_GATE : spotOf(q));
function partyWalk(p, from, to, X, Y, c, gate) {
  const f = Math.max(0, Math.min(1, (now() - p.t0) / (p.t1 - p.t0)));
  // gate: på huvudkartan försvinner frostgrupperna genom passet, på frostkartan kommer de in genom det
  let t;
  if (gate === 'out') { if (f > 0.25 && f < 0.75) return; t = f <= 0.25 ? f / 0.25 : 1 - (f - 0.75) / 0.25; }
  else if (gate === 'in') { if (f < 0.25 || f > 0.75) return; const g = (f - 0.25) / 0.5; t = g < 0.45 ? g / 0.45 : g < 0.55 ? 1 : 1 - (g - 0.55) / 0.45; }
  else t = f < 0.45 ? f / 0.45 : f < 0.55 ? 1 : 1 - (f - 0.55) / 0.45;
  if (p.t1 <= now()) { if (gate === 'in') return; t = 0; }
  const px0 = X(from[0] + (to[0] - from[0]) * t), py0 = Y(from[1] + (to[1] - from[1]) * t);
  const cl = p.heroes.map((id) => S.heroes.find((h) => h.id === id)?.cls).filter(Boolean).concat(p.guest ? [p.guest.klass] : []);
  const still = t === 1;
  cl.forEach((k, i) => { shadow(c, px0 + i * 7 + 4, py0 + 11, 3, 1); blit(c, A.mini(k, still ? 0 : Math.floor(G.t * 5 + i) % 2), px0 + i * 7 - 4, py0); });
  if (still && Math.floor(G.t * 4) % 2) { rect(c, px0 + 2, py0 - 4, 1, 3, PAL.vit); rect(c, px0 + 1, py0 - 3, 3, 1, PAL.vit); }
  hit(px0 - 6, py0 - 4, 28, 18, () => (p.t1 <= now() ? G.openHome(p) : G.watch(p)));
}
function noteFlag(c, q, fx, fy) {
  rect(c, fx, fy - 8, 1, 9, PAL.tra4); rect(c, fx + 1, fy - 8, 5, 4, q.d >= 4 ? PAL.rod1 : PAL.gul1); rect(c, fx + 1, fy - 8, 5, 1, PAL.vit);
  hit(fx - 4, fy - 10, 12, 14, () => openQuest(q));
}
function repPanel(c, a, py) {
  const x = a.x + 4, w = a.w - 8, nu = nextUnlock();
  panel(c, x, py, w, Math.min(52, a.y + a.h - py - 4), 'pap');
  A.icon(c, 'rep', x + 5, py + 5);
  text(c, L(['Reputation {0}', 'Rykte {0}'], S.rep), x + 24, py + 8, { color: PAL.ink });
  if (nu) {
    meter(c, x + 6, py + 24, w - 12, 7, repFrac(), 'kri');
    text(c, fit(L(['Next: {0} at {1}, with the {2}', 'Nästa: {0} vid {1}, med {2}'], regName(nu.r), nu.rep, clsName(nu.cls)), w - 12), x + 6, py + 34, { color: PAL.tra3 });
  } else text(c, L(['Every region is open. The guild is famous!', 'Alla områden är öppna. Gillet är berömt!']), x + 6, py + 24, { color: PAL.gras4 });
}
function mapSign(c, x, y, label, fn, o = {}) {
  const tw = textW(label) + (o.icon ? 22 : 10);
  const down = hit(x - (o.right ? tw : 0), y, tw, 16, fn);
  const bx = x - (o.right ? tw : 0) + (down ? 1 : 0);
  rect(c, bx, y, tw, 15, PAL.kontur); rect(c, bx + 1, y + 1, tw - 2, 13, PAL.tra1); rect(c, bx + 1, y + 1, tw - 2, 1, PAL.tra0);
  if (o.icon) A.icon(c, o.icon, bx + 2, y);
  text(c, label, bx + (o.icon ? 19 : 5), y + 3, { color: PAL.vit, shadow: PAL.tra4 });
  return tw;
}
SCR.map = (c) => {
  if (G.mapPage === 'frost') return frostPage(c);
  const a = area();
  rect(c, 0, a.y, V.W, a.h, PAL.tra4);
  const mw = V.W, mh = A.MAP_H, my = a.y + Math.max(2, Math.min(8, Math.floor((a.h - mh - 60) / 2)));
  blit(c, A.mapBg(mw), 0, my);
  const X = (f) => Math.round(f * mw), Y = (f) => my + Math.round(f * mh);
  // låsta områden: dimma, lås och ryktet som krävs
  REGIONS.forEach((reg, i) => {
    if (i === 0 || i === FROST) return;
    const f = FOG[reg.id];
    if (!regionOpen(i)) {
      c.save(); c.globalAlpha = 0.62; rect(c, X(f[0]), Y(f[1]), X(f[2]) - X(f[0]), Y(f[3]) - Y(f[1]), PAL.pap3); c.restore();
      for (let yy = Y(f[1]); yy < Y(f[3]); yy += 2) for (let xx = X(f[0]) + ((yy >> 1) % 2); xx < X(f[2]); xx += 4) rect(c, xx, yy, 1, 1, PAL.pap4);
    }
    const cxy = A.MAP_REG[reg.id].c, lx = X(cxy[0]), ly = Y(cxy[1]);
    hit(X(f[0]), Y(f[1]), X(f[2]) - X(f[0]), Y(f[3]) - Y(f[1]), () => G.show('region', { r: i }));
    if (!regionOpen(i)) { A.icon(c, 'lock', lx - 8, ly - 14); }
  });
  for (const q of S.board.notes) { if (q.r === FROST) continue; const s = spotOf(q); noteFlag(c, q, X(s[0]), Y(s[1])); }
  // grupperna går ut och hem längs stigarna (frostgrupperna försvinner genom passet)
  for (const p of S.parties) partyWalk(p, [A.TOWN[0], A.TOWN[1] + 0.06], homeSpot(p.q), X, Y, c, p.q.r === FROST ? 'out' : '');
  // namnen på områdena
  REGIONS.forEach((reg, i) => {
    if (i === FROST) return;
    const cxy = A.MAP_REG[reg.id].c, lx = X(cxy[0]), ly = Y(cxy[1]) + (i === 0 ? 30 : 4);
    const nm = regName(i), tw = textW(nm) + 6;
    rect(c, lx - tw / 2, ly, tw, 11, regionOpen(i) ? PAL.pap0 : PAL.sten1); rect(c, lx - tw / 2, ly + 11, tw, 1, PAL.tra4);
    text(c, nm, lx, ly + 1, { align: 'c', color: PAL.ink });
    if (!regionOpen(i) && i === 3 && !owns('askkarta') && !goldKey()) { A.icon(c, 'map', lx + tw / 2 + 1, ly - 3); }
  });
  text(c, 'Dawnkeep', X(A.TOWN[0]), Y(A.TOWN[1]) + 14, { align: 'c', color: PAL.vit, outline: PAL.tra4 });
  // skylten vid norra passet: till Frostfjällen
  const gx = X(A.FROST_GATE[0]) + 6, gy = Y(A.FROST_GATE[1]) + 2;
  const sw = mapSign(c, gx - 30, gy, regName(FROST), () => { G.mapPage = 'frost'; G.onMapPage?.('frost'); }, { icon: 'snow' });
  if (!S.seen.frost) newBadge(c, gx - 30 + sw - 8, gy - 8);
  R('frostsign', gx - 30, gy, sw, 16);
  repPanel(c, a, my + mh + 6);
};
function frostPage(c) {
  const a = area();
  rect(c, 0, a.y, V.W, a.h, PAL.tra4);
  const mw = V.W, mh = A.MAP_H, my = a.y + Math.max(2, Math.min(8, Math.floor((a.h - mh - 60) / 2)));
  blit(c, A.frostMapBg(mw), 0, my);
  const X = (f) => Math.round(f * mw), Y = (f) => my + Math.round(f * mh), open = regionOpen(FROST);
  if (open) hit(3, my + 3, mw - 6, mh - 6, () => G.show('region', { r: FROST }));
  else {
    c.save(); c.globalAlpha = 0.55; rect(c, 3, my + 3, mw - 6, mh - 6, '#c8e4f6'); c.restore();
    for (let yy = my + 4; yy < my + mh - 4; yy += 2) for (let xx = 4 + ((yy >> 1) % 2); xx < mw - 4; xx += 4) rect(c, xx, yy, 1, 1, '#9cc8e8');
  }
  for (const q of S.board.notes) { if (q.r !== FROST) continue; const s = spotOf(q); noteFlag(c, q, X(s[0]), Y(s[1])); }
  for (const p of S.parties) if (p.q.r === FROST) partyWalk(p, A.FROST_ENTRY, spotOf(p.q), X, Y, c, 'in');
  // namnet och lyktbyn
  const nm = regName(FROST), tw = textW(nm) + 8;
  rect(c, mw / 2 - tw / 2, my + 30, tw, 12, open ? PAL.pap0 : PAL.sten1); rect(c, mw / 2 - tw / 2, my + 42, tw, 1, PAL.tra4);
  text(c, nm, mw / 2, my + 32, { align: 'c', color: PAL.ink });
  if (!open) {
    A.icon(c, 'lock', mw / 2 - 8, my + mh / 2 - 30);
    const bx = a.x + 14, bw = a.w - 28;
    panel(c, bx, my + mh / 2 - 10, bw, 66, 'pap');
    para(c, L(['A new world beyond the northern pass. Opens at {0} reputation (now {1}), with the Rune Skald.', 'En ny värld bortom norra passet. Öppnas vid {0} i rykte (nu {1}), med runskalden.'], REGIONS[FROST].rep, S.rep), bx + 6, my + mh / 2 - 5, bw - 12, { color: PAL.ink, align: 'c' });
    if (!owns('frostkarta') && hasProduct('frostkarta')) button(c, bx + 8, my + mh / 2 + 31, bw - 16, 20, `${productName('frostkarta')}  ${priceText('frostkarta')}`, async () => { G.st8('erbjudande_visat'); await doBuy('frostkarta'); }, { kind: 'go', icon: 'snow' });
  }
  // tillbaka till hemlandet
  mapSign(c, a.x + 4, my + mh - 20, L(['Home lands', 'Hemlandet']), () => { G.mapPage = 'home'; }, { icon: 'back' });
  repPanel(c, a, my + mh + 6);
}

// ======================================================================= BUTIKEN
const PNAME = {
  guldnyckel: [['Guild Golden Key', 'Gillets guldnyckel'], ['Every region and class, double gold forever and a golden shield over the door.', 'Alla områden och klasser, dubbelt guld för alltid och en guldsköld över dörren.']],
  bord3: [['Third Table', 'Tredje bordet'], ['One more party can be out at the same time, forever.', 'En grupp till kan vara ute samtidigt, för alltid.']],
  askkarta: [['Ashpeaks Map', 'Askbergens karta'], ['Opens Ashpeaks now, and an Ember Smith joins the guild.', 'Öppnar Askbergen direkt, och en glödsmed går med i gillet.']],
  startgille: [['Starter Guild', 'Startgille'], ['An archer, one more party slot forever and 500 gold.', 'En bågskytt, en gruppplats till för alltid och 500 guld.']],
  hastar: [['Swift Horses', 'Snabba hästar'], ['Every party that is out comes home right now.', 'Alla grupper som är ute kommer hem direkt.']],
  frostkarta: [['Frostfell Expedition', 'Frostfjällsexpeditionen'], ['Opens Frostfell, the new world, right now, and a Rune Skald joins the guild.', 'Öppnar Frostfjällen, den nya världen, direkt, och en runskald går med i gillet.']],
  lyktpaket: [['Lantern Pack', 'Lyktpaketet'], ['The Starry Night banner, a Snow Owl by the fire and 300 gold.', 'Fanan Stjärnnatten, en snöuggla vid brasan och 300 guld.']],
};
export const productName = (k) => L(PNAME[k][0]);
export const productDesc = (k) => L(PNAME[k][1]);
export async function doBuy(k) {
  const r = await buy(k);
  if (r === 'ok') { play('buy'); }
  else if (r === 'web') say1(L(['Purchases work in the app.', 'Köp fungerar i appen.']), 'bad');
  else if (r === 'pending') say1(L(['Waiting for approval.', 'Väntar på godkännande.']));
  else if (r === 'error') say1(L(['The purchase did not go through.', 'Köpet gick inte igenom.']), 'bad');
  return r;
}
SCR.shop = (c) => {
  const a = area();
  rect(c, 0, a.y, V.W, a.h, PAL.tra4);
  const x = a.x + 4, w = a.w - 8, mk = market(), list = ORDER.filter(hasProduct);
  const hOf = (k) => Math.max(50, 15 + wrap(productDesc(k), w - 108).length * LINE + (k === 'startgille' && offerLeft() > 0 ? 22 : 12));
  const total = list.reduce((t, k) => t + hOf(k), 0) + 24 + mk.length * 32 + 40;
  const off = scroll(c, 'shop', a.x, a.y + 2, a.w, a.h - 2, total);
  let y = a.y + 6 - off;
  list.forEach((k) => {
    const rowH = hOf(k), own = PRODUCTS[k].once && owns(k), best = k === 'guldnyckel', pop = k === 'bord3';
    panel(c, x, y, w, rowH - 5, best ? 'gold' : 'pap');
    rect(c, x + 5, y + 8, 26, 26, PAL.tra3); rect(c, x + 6, y + 9, 24, 24, PAL.pap2); A.icon(c, PRODUCTS[k].icon, x + 10, y + 13);
    text(c, fit(productName(k), w - 110), x + 37, y + 5, { color: PAL.ink });
    para(c, productDesc(k), x + 37, y + 15, w - 108, { color: PAL.ink2 });
    if (PRODUCTS[k].nytt && !own && !S.seen.shop11) newBadge(c, x + 4, y - 4);
    if (best || pop) { const lab = best ? L(['Best value', 'Bäst värde']) : L(['Most popular', 'Populärast']), tw = textW(lab) + 8; rect(c, x + w - tw - 4, y - 4, tw, 11, PAL.rod2); text(c, lab, x + w - 8, y - 3, { align: 'r', color: PAL.vit }); }
    if (k === 'startgille' && offerLeft() > 0 && !own) text(c, L(['Offer ends in {0}', 'Erbjudandet slutar om {0}'], fmtTime(offerLeft())), x + 37, y + rowH - 16, { color: PAL.rod2 });
    if (own) text(c, L(['Owned', 'Köpt']), x + w - 10, y + 16, { align: 'r', color: PAL.gras4 });
    else button(c, x + w - 66, y + 12, 60, 20, priceText(k), () => doBuy(k), { kind: best ? 'go' : 'gold' });
    y += rowH;
  });
  // marknaden: utrustning för guld
  text(c, L(['Market (new wares every day)', 'Marknaden (nya varor varje dag)']), x + 2, y + 6, { color: PAL.pap0 });
  y += 20;
  mk.forEach((id) => {
    const it = ITEM[id];
    panel(c, x, y, w, 28, 'note');
    A.icon(c, A.SLOT_ICON[it.s], x + 4, y + 5);
    text(c, fit(L(it.n), w - 120), x + 24, y + 4, { color: PAL.ink });
    text(c, L(['+{0} power', '+{0} styrka'], it.p), x + 24, y + 15, { color: PAL.kri3 });
    button(c, x + w - 70, y + 4, 64, 19, fmtN(itemPrice(id)), () => { if (buyItem(id)) { play('coins'); say1(L(['Bought! Equip it on a hero.', 'Köpt! Ge den till en hjälte.'])); } else { play('fel'); say1(L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad'); } }, { kind: 'wood', icon: 'coin', disabled: S.gold < itemPrice(id), onDisabled: () => say1(L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad') });
    y += 32;
  });
  if (!mk.length) { text(c, L(['Sold out until tomorrow.', 'Slutsålt till i morgon.']), x + 4, y + 2, { color: PAL.tra1 }); y += 16; }
  button(c, x + 20, y + 6, w - 40, 20, L(['Restore purchases', 'Återställ köp']), async () => { const n = await restore(); say1(n === 'web' ? L(['Purchases work in the app.', 'Köp fungerar i appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : L(['Purchases restored.', 'Köpen är återställda.'])); }, { kind: 'pap' });
  endScroll(c);
  void canBuy;
};

// ======================================================================= VÄNNER
const fr = { t: -99, busy: false, list: null, entering: false, code: '' };
export const friends = fr;
SCR.friends = (c) => {
  const a = area();
  rect(c, 0, a.y, V.W, a.h, PAL.tra4);
  if (G.t - fr.t > 20 && !fr.busy) { fr.t = G.t; fr.busy = true; G.tellServer?.(); vanner.lista(today()).then((l) => { fr.list = l?.vanner || vanner.cachad?.()?.vanner || fr.list || []; }).catch(() => {}).finally(() => { fr.busy = false; }); }
  const x = a.x + 4, w = a.w - 8, kod = vanner.kod();
  let y = a.y + 6;
  panel(c, x, y, w, 50, 'teal');
  text(c, L(['Your guild code', 'Din gilleskod']), x + 8, y + 5, { color: PAL.ink });
  text(c, kod ? kod.slice(0, 3) + ' ' + kod.slice(3) : '· · ·', x + 8, y + 16, { scale: 2, color: PAL.vit, shadow: PAL.kri3 });
  text(c, nick(), x + 8, y + 37, { color: PAL.ink });
  button(c, x + w - 66, y + 26, 60, 19, L(['Invite', 'Bjud in']), () => G.invite(), { kind: 'go', icon: 'share' });
  y += 56;
  if (fr.entering) {
    text(c, L(["Enter a friend's code", 'Skriv en väns kod']), x + w / 2, y + 2, { align: 'c', color: PAL.pap0 });
    const shown = (fr.code + '------').slice(0, 6);
    text(c, shown.slice(0, 3) + ' ' + shown.slice(3), x + w / 2, y + 14, { align: 'c', scale: 2, color: PAL.gul0 });
    const kw = Math.floor((w - 8) / 3), kh = 22;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', 'OK'].forEach((k, i) => {
      const kx = x + (i % 3) * (kw + 4), ky = y + 36 + Math.floor(i / 3) * (kh + 3);
      button(c, kx, ky, kw, kh, k, async () => {
        if (k === '<') fr.code = fr.code.slice(0, -1);
        else if (k === 'OK') {
          if (fr.code.length !== 6) return;
          const res = await vanner.laggTill(fr.code);
          if (res?.ok) { fr.list = res.vanner || fr.list; fr.entering = false; fr.code = ''; play('gift'); say1(L(['Friend added!', 'Vän tillagd!'])); G.st8('kompis'); } else { play('fel'); say1(res?.fel === 'kod' ? L(['No guild has that code.', 'Inget gille har den koden.']) : res?.fel === 'egen' ? L(['That is your own code.', 'Det är din egen kod.']) : L(['Could not reach the server.', 'Kunde inte nå servern.']), 'bad'); }
        } else if (fr.code.length < 6) fr.code += k;
      }, { kind: k === 'OK' ? (fr.code.length === 6 ? 'go' : 'dark') : 'pap' });
    });
    button(c, x + 40, y + 36 + 4 * (kh + 3) + 2, w - 80, 20, L(['Cancel', 'Avbryt']), () => { fr.entering = false; fr.code = ''; }, { kind: 'wood' });
    return;
  }
  button(c, x, y, w, 21, L(['Add a friend with a code', 'Lägg till vän med kod']), () => { fr.entering = true; fr.code = ''; }, { kind: 'teal', icon: 'plus' });
  y += 26;
  // min utlånade hjälte
  const lent = S.heroes.find((h) => h.id === S.lend);
  panel(c, x, y, w, 30, 'pap');
  if (lent) heroFrame(c, lent, x + 4, y + 5); else { rect(c, x + 4, y + 5, 20, 20, PAL.pap2); A.icon(c, 'heroes', x + 6, y + 7, { alpha: 0.4 }); }
  text(c, L(['Lend a hero to friends', 'Låna ut en hjälte till vänner']), x + 30, y + 5, { color: PAL.ink });
  text(c, fit(lent ? `${lent.name}, ${clsName(lent.cls)} ${L(['Lv {0}', 'Nv {0}'], lent.lvl)}` : L(['You get a share of their loot.', 'Du får en del av deras byte.']), w - 36), x + 30, y + 16, { color: PAL.tra3 });
  hit(x, y, w, 30, () => G.show('lend'));
  y += 36;
  const list = fr.list || vanner.cachad?.()?.vanner || [];
  if (!list.length) { para(c, fr.busy && !fr.list ? L(['Looking for your friends …', 'Letar efter dina vänner …']) : L(['No friends yet. Share your code: you can borrow each other’s heroes, and the lender gets part of the loot.', 'Inga vänner än. Dela din kod: ni kan låna varandras hjältar, och den som lånar ut får en del av bytet.']), x + 6, y + 8, w - 12, { color: PAL.pap1, align: 'c' }); return; }
  const rowH = 30, off = scroll(c, 'friends', a.x, y, a.w, a.y + a.h - y, list.length * rowH);
  list.forEach((f, i) => {
    const yy = y + i * rowH - off;
    panel(c, x, yy, w, rowH - 3, 'note');
    rect(c, x + 6, yy + 10, 6, 6, PAL.kontur); rect(c, x + 7, yy + 11, 4, 4, f.inne ? PAL.gras1 : PAL.pap3);
    text(c, fit(f.namn || '?', w - 110), x + 18, yy + 5, { color: PAL.ink });
    text(c, L(['Reputation {0}', 'Rykte {0}'], f.rang | 0) + (f.streak ? ` · ${f.streak} ` + L(['days', 'dagar']) : ''), x + 18, yy + 15, { color: PAL.tra3 });
    if (f.lanad && CLASSES[f.lanad.klass]) { A.icon(c, A.CLS_ICON[f.lanad.klass], x + w - 70, yy + 5); text(c, fit(`${f.lanad.namn} ${L(['Lv {0}', 'Nv {0}'], f.lanad.niva)}`, 50), x + w - 6, yy + 9, { align: 'r', color: PAL.kri3 }); }
  });
  endScroll(c);
};

// ======================================================================= ritning
export function drawScreen(c, dt) {
  G.rects = {};
  (SCR[G.screen] || SCR.guild)(c, dt);
  drawTop(c);
  drawTabs(c);
}
export { heal, healCost, needPower, partiesOut, freeTables, homeHeroes, UPGRADES };
