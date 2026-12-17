// Rutorna i Dawnkeep Heroes: uppdraget och gruppen, gruppen på väg, hemkomsten med berättelsen, hjälten och
// utrustningen, värvning, uppgraderingar, loggen, dagens gåva, erbjudanden, kartområden, Mer, guiden och Fler spel.
import { V, PAL, rect, panel, meter, blit, text, textW } from './gfx.js';
import { para, wrap, LINE } from './font.js';
import { hit, button, iconButton, modal, scroll, endScroll, focusOnly } from './ui.js';
import { G, say1 } from './app.js';
import { L, LANG, LANGS, langName, setLang } from './i18n.js';
import * as A from './art.js';
import { CLASSES, CLS_ORDER, REGIONS, QUESTS, CHAINS, ITEM, SLOTS, STORIES, GIFTS, UPGRADES, UP_ORDER, CLIENTS, BARKS, FROST, CURIOS, CURIO_REWARD, BANNERS, PETS, HOW, DAILY, DAILY_GOLD, DAILY_BONUS, ACHS, FEST, FEST_NAME } from './data.js';
import {
  S, now, persist, heroById, heroState, power, xpNeed, chance, needPower, partyPower, travelMin, send, freeTables, homeHeroes,
  equip, unequip, heal, healCost, dismiss, recruits, recruitCost, hire, maxHeroes, upCost, upgrade, takeGift, giftReady, streakNow,
  regionOpen, owns, goldKey, offerLeft, tables, partiesOut, sellItem, sellPrice, guestUsed, nextUnlock,
  dailyList, festActive, festDaysLeft, festNote, festGiftReady, takeFestGift, bannerOwned, petOwned, banner, pet, setBanner, setPet, curioCount, topRegion,
} from './state.js';
import { achDone, achCount, seeAch } from './mal.js';
import { gcAvailable, gcShow } from './gamecenter.js';
import { fmtTime, fmtMin, fmtN, fit, qTitle, clsName, regName, stars, heroFrame, chanceCol, productName, productDesc, doBuy, friends, openQuest, newBadge } from './screens.js';
import { priceText, restore, hasProduct } from './shop.js';
import { notisOn, setNotis, askOnce, declineAsk } from './notify.js';
import { soundOn, musicOn, ambOn, setSfx, setMusic, setAmb, play } from './sound.js';
import { vanner } from './vanner.js';
import { APP_STORE_ID, VERSION, WEB } from './config.js';
import { moreGames, loadMore, moreIcon, openStore } from './flerspel.js';

export const M = {};
const close = () => G.close();

// ---------- uppdraget: välj grupp, se chansen, skicka ut ----------
M.quest = (c) => {
  const d = G.mdata, q = d.q;
  const r = modal(c, 228, 330, fit(qTitle(q), 180), close);
  let y = r.y + 2;
  const cl = L(CLIENTS[q.client] || CLIENTS.farmer);
  text(c, fit(L(['Pinned by {0} · {1}', 'Uppsatt av {0} · {1}'], cl, regName(q.r)), r.w), r.x, y, { color: PAL.tra3 });
  y += 12;
  stars(c, r.x, y + 2, q.d); text(c, L(['Risk', 'Risk']), r.x + 33, y, { color: PAL.ink2 });
  A.icon(c, 'clock', r.x + 64, y - 4); text(c, fmtMin(travelMin(q)), r.x + 81, y, { color: PAL.ink });
  A.icon(c, 'coin', r.x + r.w - 54, y - 4); text(c, fmtN(q.gold * (goldKey() ? 2 : 1)), r.x + r.w, y, { align: 'r', color: PAL.tra3 });
  y += 14;
  A.icon(c, 'rep', r.x - 2, y - 4); text(c, `+${q.rep}`, r.x + 15, y, { color: PAL.ink });
  text(c, L(['Strength needed {0}', 'Styrka som behövs {0}'], needPower(q)), r.x + 40, y, { color: PAL.ink2 });
  y += 13;
  // vilka klasser som behövs
  const inParty = d.ids.map(heroById).filter(Boolean).map((h) => h.cls).concat(d.guest ? [d.guest.klass] : []);
  if (q.need.length) {
    text(c, L(['Needs:', 'Behöver:']), r.x, y + 4, { color: PAL.ink });
    let nx = r.x + 4 + textW(L(['Needs:', 'Behöver:']));
    q.need.forEach((cl2) => { A.icon(c, A.CLS_ICON[cl2], nx, y); const ok = inParty.includes(cl2); text(c, fit(clsName(cl2), 54), nx + 17, y + 4, { color: ok ? PAL.gras4 : PAL.rod2 }); nx += 22 + Math.min(54, textW(clsName(cl2))); });
  } else text(c, L(['Any heroes will do.', 'Vilka hjältar som helst.']), r.x, y + 4, { color: PAL.ink2 });
  y += 20;
  // gruppen: tre platser
  const sw = Math.floor((r.w - 8) / 3);
  for (let i = 0; i < 3; i++) {
    const sx = r.x + i * (sw + 4), id = d.ids[i], h = id && heroById(id), isGuest = !h && d.guest && i === d.ids.length;
    panel(c, sx, y, sw, 36, h || isGuest ? 'teal' : 'note');
    if (h) { blit(c, A.hero(h, 0, false), sx + 3, y + 3 - 4); text(c, fit(h.name, sw - 24), sx + 22, y + 6, { color: PAL.ink }); text(c, `${power(h)}`, sx + 22, y + 18, { color: PAL.ink2 }); A.icon(c, 'close', sx + sw - 14, y + 20, { alpha: 0.6 }); hit(sx, y, sw, 36, () => { d.ids.splice(i, 1); }); }
    else if (isGuest) { blit(c, A.mini(d.guest.klass, 0), sx + 6, y + 12); text(c, fit(d.guest.namn, sw - 22), sx + 20, y + 6, { color: PAL.ink }); text(c, L(['Guest', 'Gäst']), sx + 20, y + 18, { color: PAL.kri3 }); hit(sx, y, sw, 36, () => { d.guest = null; }); }
    else text(c, '+', sx + sw / 2, y + 14, { align: 'c', color: PAL.pap4, scale: 2 });
  }
  y += 42;
  // chansen
  const ch = chance(q, d.ids, d.guest), pw = partyPower(q, d.ids, d.guest);
  text(c, L(['Chance', 'Chans']), r.x, y + 1, { color: PAL.ink });
  meter(c, r.x + 40, y, r.w - 76, 10, ch, chanceCol(ch));
  text(c, d.ids.length || d.guest ? `${Math.round(ch * 100)}%` : '–', r.x + r.w, y + 1, { align: 'r', color: PAL.ink });
  if (d.ids.length || d.guest) text(c, L(['Party strength {0} / {1}', 'Gruppens styrka {0} / {1}'], pw, needPower(q)), r.x, y + 13, { color: PAL.ink2 });
  y += 26;
  // hjältar hemma att välja bland (och vänners utlånade)
  const avail = S.heroes.filter((h) => !d.ids.includes(h.id));
  const guests = (friends.list || vanner.cachad?.()?.vanner || []).filter((f) => f.lanad && CLASSES[f.lanad.klass] && !guestUsed(f.kod));
  const listH = r.y + r.h - 30 - y;
  const cellW = 44, perRow = Math.max(1, Math.floor(r.w / cellW)), cells = avail.length + (d.guest ? 0 : guests.length);
  const off = scroll(c, 'questpick', r.x - 2, y, r.w + 4, listH, Math.ceil(cells / perRow) * 40 + 2);
  avail.forEach((h, i) => {
    const cx = r.x + (i % perRow) * cellW, cy = y + Math.floor(i / perRow) * 40 - off, st = heroState(h);
    const fits = q.need.includes(h.cls) || CLASSES[h.cls].kinds.includes(q.kind);
    rect(c, cx, cy, cellW - 3, 37, st === 'home' ? (fits ? PAL.kri0 : PAL.pap1) : PAL.sten1);
    blit(c, A.hero(h, 0, st !== 'home'), cx + 2, cy - 2);
    text(c, String(power(h)), cx + cellW - 6, cy + 3, { align: 'r', color: PAL.ink });
    if (fits) A.icon(c, 'star', cx + cellW - 19, cy + 12);
    text(c, fit(h.name, cellW - 5), cx + 1, cy + 27, { color: st === 'home' ? PAL.ink : PAL.sten3 });
    if (st === 'hurt') A.icon(c, 'heart', cx + 22, cy + 12);
    if (st === 'out') A.icon(c, 'clock', cx + 22, cy + 12);
    hit(cx, cy, cellW - 3, 37, () => {
      if (st === 'out') { say1(L(['{0} is out on a quest.', '{0} är ute på uppdrag.'], h.name), 'bad'); return; }
      if (st === 'hurt') { G.show('hero', { id: h.id }); return; }
      if (d.ids.length + (d.guest ? 1 : 0) >= 3) { say1(L(['A party has three heroes at most.', 'En grupp har högst tre hjältar.']), 'bad'); return; }
      d.ids.push(h.id); play('equip', 0.5);
    });
  });
  if (!d.guest) guests.forEach((f, j) => {
    const i = avail.length + j, cx = r.x + (i % perRow) * cellW, cy = y + Math.floor(i / perRow) * 40 - off;
    rect(c, cx, cy, cellW - 3, 37, PAL.gul0);
    blit(c, A.mini(f.lanad.klass, 0), cx + 4, cy + 4);
    text(c, `${f.lanad.niva}`, cx + cellW - 6, cy + 3, { align: 'r', color: PAL.ink });
    text(c, fit(f.lanad.namn, cellW - 5), cx + 1, cy + 18, { color: PAL.ink });
    text(c, fit(f.namn || '', cellW - 5), cx + 1, cy + 27, { color: PAL.kri3 });
    hit(cx, cy, cellW - 3, 37, () => { if (d.ids.length >= 3) { say1(L(['A party has three heroes at most.', 'En grupp har högst tre hjältar.']), 'bad'); return; } d.guest = { kod: f.kod, namn: f.lanad.namn, klass: f.lanad.klass, niva: f.lanad.niva, van: f.namn }; play('equip', 0.5); });
  });
  endScroll(c);
  // knapparna
  const by = r.y + r.h - 24, bw = Math.floor((r.w - 6) / 2);
  button(c, r.x, by, bw, 22, L(['Best party', 'Bästa gruppen']), () => autoParty(d), { kind: 'pap' });
  G.rects.best = { x: r.x, y: by, w: bw, h: 22 };
  const can = d.ids.length || d.guest, full = freeTables() <= 0;
  button(c, r.x + bw + 6, by, bw, 22, L(['Send out', 'Skicka ut']), () => doSend(d), { kind: 'go', disabled: !can || full, onDisabled: () => (full ? G.show('busy') : say1(L(['Pick at least one hero.', 'Välj minst en hjälte.']), 'bad')) });
  G.rects.send = { x: r.x + bw + 6, y: by, w: bw, h: 22 };
};
function autoParty(d) {
  const q = d.q, hs = homeHeroes().slice();
  const pickIds = [];
  for (const need of q.need) { const h = hs.filter((x) => x.cls === need && !pickIds.includes(x.id)).sort((a, b) => power(b) - power(a))[0]; if (h) pickIds.push(h.id); }
  const rest = hs.filter((h) => !pickIds.includes(h.id)).sort((a, b) => (power(b) + (CLASSES[b.cls].kinds.includes(q.kind) ? 4 : 0)) - (power(a) + (CLASSES[a.cls].kinds.includes(q.kind) ? 4 : 0)));
  while (pickIds.length < 3 && rest.length) pickIds.push(rest.shift().id);
  d.ids = pickIds.slice(0, d.guest ? 2 : 3);
  if (!d.ids.length) say1(L(['Everyone is busy or resting.', 'Alla är upptagna eller vilar.']), 'bad');
  play('equip', 0.5);
}
function doSend(d) {
  const first = !S.stats.quests && !S.parties.length;
  const p = send(d.q, d.ids, d.guest);
  if (!p) { say1(L(['That party cannot go right now.', 'Gruppen kan inte ge sig av just nu.']), 'bad'); return; }
  play('depart');
  G.close();
  G.st8(first ? 'forsta_utskick' : 'utskick');
  G.onSent?.(p);
};

// ---------- en grupp på väg ----------
M.party = (c) => {
  const p = S.parties.find((x) => x.id === G.mdata.id);
  if (!p) { G.close(); return; }
  const r = modal(c, 220, 196, fit(qTitle(p.q), 170), close);
  const left = p.t1 - now();
  let y = r.y + 4;
  p.heroes.map(heroById).filter(Boolean).forEach((h, i) => { blit(c, A.hero(h, Math.floor(G.t * 5 + i) % 2 + 1, false), r.x + 4 + i * 24, y); });
  if (p.guest) blit(c, A.mini(p.guest.klass, Math.floor(G.t * 5) % 2), r.x + 6 + p.heroes.length * 24, y + 12);
  text(c, regName(p.q.r), r.x + r.w, y + 4, { align: 'r', color: PAL.kri3 });
  y += 34;
  meter(c, r.x, y, r.w, 9, 1 - Math.max(0, left) / (p.t1 - p.t0), 'kri');
  y += 14;
  text(c, left > 0 ? L(['Home in {0}', 'Hemma om {0}'], fmtTime(left)) : L(['They are home!', 'De är hemma!']), r.x + r.w / 2, y, { align: 'c', color: PAL.ink });
  y += 14;
  para(c, L(['Parties travel in real time, even when the app is closed. You will get a note when they are home.', 'Grupperna reser i riktig tid, även när appen är stängd. Du får en notis när de är hemma.']), r.x, y, r.w, { color: PAL.ink2 });
  const by = r.y + r.h - 24;
  if (left > 0) button(c, r.x, by - 26, r.w, 22, L(['Watch the quest', 'Titta på uppdraget']), () => G.watch(p, 'guild'), { kind: 'teal', icon: 'eye' });
  if (left > 0) button(c, r.x, by, r.w, 22, S.horses > 0 ? L(['Swift Horses ({0})', 'Snabba hästar ({0})'], S.horses) : L(['Swift Horses {0}', 'Snabba hästar {0}'], priceText('hastar')), () => G.hurry(), { kind: 'gold', icon: 'horse' });
  else button(c, r.x, by, r.w, 22, L(['Open the chest', 'Öppna kistan']), () => { G.close(); G.openHome(p); }, { kind: 'go', icon: 'chest' });
};

// ---------- hemkomsten: kistan, berättelsen och bytet ----------
M.result = (c) => {
  const e = G.mdata.e, age = G.t - (G.mdata.t0 ?? (G.mdata.t0 = G.t));
  const great = e.res === 'great', fail = e.res === 'fail';
  const title = e.chain ? L(CHAINS[e.chain.c].parts[e.chain.p]) : L(QUESTS[e.qi][0]);
  const r = modal(c, 230, 264 + (e.curio ? 16 : 0) + (e.festN ? 14 : 0), fit(title, 180), null, fail ? 'note' : 'pap');
  let y = r.y + 2;
  blit(c, A.chestSpr(age > 0.5), r.x + r.w / 2 - 11, y);
  if (age > 0.5 && !fail) for (let i = 0; i < 5; i++) { const a = G.t * 2 + i * 1.3, rr = 14 + (age * 10 % 6); rect(c, r.x + r.w / 2 + Math.cos(a) * rr, y + 8 + Math.sin(a) * rr * 0.5, 1, 1, PAL.gul0); }
  y += 20;
  const head = great ? L(['A great success!', 'En stor framgång!']) : fail ? L(['They came home empty-handed', 'De kom hem tomhänta']) : L(['Quest done!', 'Uppdraget klart!']);
  text(c, head, r.x + r.w / 2, y, { align: 'c', color: great ? PAL.glod2 : fail ? PAL.rod2 : PAL.gras4, scale: 1 });
  y += 14;
  // berättelsen skrivs fram
  const story = L(STORIES[e.res][e.si]).replace('{a}', e.names[0]).replace('{b}', e.names[1]).replace('{c}', e.names[2]);
  const n = Math.floor(Math.max(0, age - 0.4) * 55);
  rect(c, r.x - 2, y - 2, r.w + 4, 1, PAL.pap3);
  const lines = para(c, story, r.x, y, r.w, { color: PAL.ink, n });
  if (n < story.length && Math.floor(G.t * 20) % 3 === 0) play('quill', 0.25);
  y += Math.max(4, lines) * LINE + 6;
  rect(c, r.x - 2, y - 4, r.w + 4, 1, PAL.pap3);
  // bytet
  const items = [];
  items.push(['coin', `+${fmtN(e.gold)}`]);
  if (e.rep) items.push(['rep', `+${e.rep}`]);
  if (e.potion) items.push(['potion', '+1']);
  let ix = r.x;
  items.forEach(([ic, t]) => { A.icon(c, ic, ix, y - 2); text(c, t, ix + 17, y + 2, { color: PAL.ink }); ix += 22 + textW(t); });
  y += 16;
  if (e.item) { const it = ITEM[e.item]; A.icon(c, A.SLOT_ICON[it.s], r.x, y - 2); text(c, fit(`${L(it.n)}  +${it.p}`, r.w - 20), r.x + 18, y + 2, { color: PAL.kri3 }); y += 16; }
  if (e.trophy) { blit(c, A.trophySpr(e.trophy), r.x + 2, y - 2); text(c, L(['A new trophy for the shelf!', 'En ny trofé till hyllan!']), r.x + 18, y + 1, { color: PAL.glod2 }); y += 16; }
  for (const id of e.ups) { const h = heroById(id); if (h) { A.icon(c, 'up', r.x, y - 3); text(c, fit(L(['{0} reached level {1}!', '{0} nådde nivå {1}!'], h.name, h.lvl), r.w - 20), r.x + 18, y + 1, { color: PAL.gras4 }); y += 14; } }
  if (e.chainDone) { text(c, L(['The week quest is complete!', 'Veckouppdraget är klart!']), r.x, y + 1, { color: PAL.glod2 }); y += 14; }
  if (e.curio) { const cu = CURIOS.find((x) => x.id === e.curio); blit(c, A.curioSpr(e.curio), r.x + 1, y - 3); text(c, fit(L(['A curio for the shelf: {0}', 'Kuriosa till hyllan: {0}'], L(cu.n)), r.w - 20), r.x + 18, y + 1, { color: PAL.lila2 }); y += 16; }
  if (e.festN) { A.icon(c, 'lantern', r.x, y - 3); text(c, fit(e.festN >= FEST.notes ? L(['Festival notes {0}/{1}: the Lantern banner is yours!', 'Festlappar {0}/{1}: Lyktfanan är din!'], Math.min(e.festN, FEST.notes), FEST.notes) : L(['Festival notes {0}/{1}', 'Festlappar {0}/{1}'], Math.min(e.festN, FEST.notes), FEST.notes), r.w - 20), r.x + 18, y + 1, { color: PAL.glod2 }); y += 14; }
  if (fail) para(c, L(['Some heroes need rest. Stronger gear, higher levels or the right classes help next time.', 'Några hjältar behöver vila. Bättre utrustning, högre nivå eller rätt klasser hjälper nästa gång.']), r.x, y, r.w, { color: PAL.ink2 });
  button(c, r.x + 20, r.y + r.h - 24, r.w - 40, 22, great ? L(['Wonderful!', 'Underbart!']) : fail ? L(['We will try again', 'Vi försöker igen']) : L(['Well done!', 'Bra jobbat!']), () => { G.close(); G.afterResult?.(e); }, { kind: 'go' });
  G.rects.result_ok = { x: r.x + 20, y: r.y + r.h - 24, w: r.w - 40, h: 22 };
};

// ---------- hjälten: nivå, utrustning, låna ut, vila ----------
M.hero = (c) => {
  const h = heroById(G.mdata.id);
  if (!h) { G.close(); return; }
  if (h.lvl > (h.seenLvl || 1)) { h.seenLvl = h.lvl; persist(); }
  const r = modal(c, 224, 300, fit(h.name, 160), close);
  let y = r.y + 2;
  rect(c, r.x, y, 44, 44, PAL.tra3); rect(c, r.x + 1, y + 1, 42, 42, PAL.pap2);
  blit(c, A.hero(h, 0, Math.floor(G.t * 1.3) % 5 === 0 && G.t % 1 < 0.15), r.x + 13, y + 9);
  text(c, clsName(h.cls), r.x + 50, y + 2, { color: PAL.tra3 });
  text(c, L(['Level {0}', 'Nivå {0}'], h.lvl), r.x + 50, y + 13, { color: PAL.ink });
  meter(c, r.x + 50, y + 25, r.w - 50, 7, h.xp / xpNeed(h.lvl), 'gul');
  text(c, `${h.xp}/${xpNeed(h.lvl)}`, r.x + r.w, y + 13, { align: 'r', color: PAL.ink2 });
  A.icon(c, 'sword', r.x + 48, y + 33); text(c, L(['Strength {0}', 'Styrka {0}'], power(h)), r.x + 66, y + 36, { color: PAL.ink });
  y += 50;
  para(c, L(CLASSES[h.cls].trait), r.x, y, r.w, { color: PAL.ink2 });
  y += 14;
  const good = CLASSES[h.cls].kinds.map((k) => L(KIND_NAME[k])).join(', ');
  para(c, L(['Good at: {0}', 'Bra på: {0}'], good), r.x, y, r.w, { color: PAL.kri3 });
  y += 24;
  // utrustning
  ['w', 'a', 't'].forEach((s, i) => {
    const yy = y + i * 25, it = h.gear[s] && ITEM[h.gear[s]], cnt = S.inv.filter((x) => ITEM[x].s === s).length;
    panel(c, r.x, yy, r.w, 22, 'note');
    A.icon(c, A.SLOT_ICON[s], r.x + 3, yy + 3, it ? {} : { alpha: 0.3 });
    text(c, it ? fit(L(it.n), r.w - 90) : L(SLOTS[s]), r.x + 22, yy + 7, { color: it ? PAL.ink : PAL.pap4 });
    if (it) text(c, `+${it.p}`, r.x + r.w - 52, yy + 7, { color: PAL.kri3 });
    button(c, r.x + r.w - 42, yy + 2, 38, 17, cnt ? L(['Pick', 'Välj']) : it ? L(['Off', 'Av']) : '–', () => { if (cnt) G.show('items', { id: h.id, s }); else if (it) { unequip(h, s); play('equip'); } }, { kind: cnt ? 'gold' : 'pap', disabled: !cnt && !it, dot: cnt > 0 && !it });
  });
  y += 78;
  const st = heroState(h);
  if (st === 'hurt') { text(c, L(['Resting: {0}', 'Vilar: {0}'], fmtTime(h.hurt - now())), r.x, y + 4, { color: PAL.rod2 }); button(c, r.x + r.w - 92, y, 92, 18, S.potions > 0 ? L(['Potion ({0})', 'Dryck ({0})'], S.potions) : `${healCost(h)}`, () => { if (heal(h)) { play('heal'); say1(L(['{0} feels much better!', '{0} mår mycket bättre!'], h.name)); } else say1(L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad'); }, { kind: 'teal', icon: S.potions > 0 ? 'potion' : 'coin' }); y += 22; }
  else if (st === 'out') { text(c, L(['On a quest right now.', 'På uppdrag just nu.']), r.x, y + 4, { color: PAL.kri3 }); y += 22; }
  const lent = S.lend === h.id;
  button(c, r.x, r.y + r.h - 22, r.w - 50, 20, lent ? L(['Lent to friends', 'Utlånad till vänner']) : L(['Lend to friends', 'Låna ut till vänner']), () => G.setLend(lent ? 0 : h.id), { kind: lent ? 'teal' : 'pap', icon: 'friends' });
  const can = S.heroes.length > 3 && st !== 'out';
  button(c, r.x + r.w - 46, r.y + r.h - 22, 46, 20, G.mdata.sure ? L(['Sure?', 'Säker?']) : L(['Retire', 'Avsked']), () => { if (!G.mdata.sure) { G.mdata.sure = true; return; } if (dismiss(h)) { G.close(); say1(L(['{0} retired to a cosy cottage.', '{0} flyttade till en mysig stuga.'], h.name)); } }, { kind: G.mdata.sure ? 'red' : 'wood', disabled: !can, onDisabled: () => say1(L(['The guild needs at least three heroes.', 'Gillet behöver minst tre hjältar.']), 'bad') });
};
export const KIND_NAME = { beast: ['beasts', 'odjur'], ghost: ['ghosts', 'spöken'], sneak: ['locks and sneaking', 'lås och smygande'], hunt: ['hunting', 'jakt'], sea: ['the sea', 'havet'], fire: ['fire', 'eld'], escort: ['escorts', 'eskort'], fetch: ['finding things', 'att hitta saker'] };
// välj utrustning till en plats (eller sälj)
M.items = (c) => {
  const h = heroById(G.mdata.id), s = G.mdata.s;
  if (!h) { G.close(); return; }
  const r = modal(c, 220, 260, L(SLOTS[s]), close);
  const list = [...new Set(S.inv.filter((x) => ITEM[x].s === s))].sort((a, b) => ITEM[b].p - ITEM[a].p);
  const cur = h.gear[s] && ITEM[h.gear[s]];
  text(c, cur ? L(['Now: {0} +{1}', 'Nu: {0} +{1}'], L(cur.n), cur.p) : L(['Nothing equipped', 'Inget på'], ''), r.x, r.y + 2, { color: PAL.ink2 });
  const off = scroll(c, 'items', r.x - 2, r.y + 14, r.w + 4, r.h - 16, list.length * 26);
  list.forEach((id, i) => {
    const it = ITEM[id], yy = r.y + 14 + i * 26 - off, n = S.inv.filter((x) => x === id).length;
    panel(c, r.x, yy, r.w, 23, 'note');
    A.icon(c, A.SLOT_ICON[s], r.x + 3, yy + 3);
    text(c, fit(L(it.n) + (n > 1 ? ` ×${n}` : ''), r.w - 110), r.x + 22, yy + 4, { color: PAL.ink });
    text(c, `+${it.p}`, r.x + 22, yy + 13, { color: !cur || it.p > cur.p ? PAL.gras4 : PAL.ink2 });
    button(c, r.x + r.w - 92, yy + 3, 44, 17, L(['Equip', 'Ta på']), () => { equip(h, id); play('equip'); G.st8('utrustning'); G.close(); }, { kind: 'go' });
    button(c, r.x + r.w - 44, yy + 3, 40, 17, `${sellPrice(id)}`, () => { sellItem(id); play('coins'); }, { kind: 'pap', icon: 'coin' });
  });
  endScroll(c);
};

// ---------- värva hjältar vid dörren ----------
M.recruit = (c) => {
  const r = modal(c, 224, 230, L(['Recruit', 'Värva']), close);
  const list = recruits(), cost = recruitCost(), full = S.heroes.length >= maxHeroes();
  para(c, full ? L(['The bunks are full. Build Bunk Beds in the guild hall (hammer) for more heroes.', 'Sängarna är fulla. Bygg våningssängar i gillesalen (hammaren) för fler hjältar.']) : L(['Two hopefuls knock on the door each day.', 'Två hoppfulla knackar på dörren varje dag.']), r.x, r.y + 2, r.w, { color: PAL.ink2 });
  let y = r.y + 30;
  if (!list.length) text(c, L(['Come back tomorrow for new faces.', 'Kom tillbaka i morgon för nya ansikten.']), r.x + r.w / 2, y + 30, { align: 'c', color: PAL.tra3 });
  list.forEach((cand, i) => {
    panel(c, r.x, y, r.w, 64, 'note');
    blit(c, A.hero(cand, 0, false), r.x + 6, y + 6);
    text(c, cand.name, r.x + 30, y + 6, { color: PAL.ink });
    text(c, `${clsName(cand.cls)} · ${L(['Lv {0}', 'Nv {0}'], cand.lvl)}`, r.x + 30, y + 17, { color: PAL.tra3 });
    para(c, L(CLASSES[cand.cls].trait), r.x + 30, y + 28, r.w - 34, { color: PAL.ink2 });
    button(c, r.x + r.w - 64, y + 4, 60, 18, fmtN(cost), () => { const h = hire(i); if (h) { play('door'); say1(L(['{0} joined the guild!', '{0} gick med i gillet!'], h.name)); G.st8('rekryt'); } else say1(full ? L(['No free bunk.', 'Ingen ledig säng.']) : L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad'); }, { kind: 'go', icon: 'coin', disabled: full || S.gold < cost, onDisabled: () => say1(full ? L(['No free bunk.', 'Ingen ledig säng.']) : L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad') });
    y += 70;
  });
};

// ---------- gillets uppgraderingar ----------
M.upgrades = (c) => {
  const r = modal(c, 228, 290, L(['Guild upgrades', 'Gillets uppgraderingar']), close);
  UP_ORDER.forEach((k, i) => {
    const u = UPGRADES[k], y = r.y + 2 + i * 52, lvl = S.up[k], cost = upCost(k);
    panel(c, r.x, y, r.w, 48, 'note');
    A.icon(c, u.icon, r.x + 4, y + 4);
    text(c, fit(L(u.name), r.w - 90), r.x + 24, y + 4, { color: PAL.ink });
    for (let j = 0; j < u.cost.length; j++) rect(c, r.x + 24 + j * 8, y + 15, 6, 4, j < lvl ? PAL.gul1 : PAL.pap3);
    para(c, L(u.desc), r.x + 6, y + 24, r.w - 76, { color: PAL.ink2 });
    if (cost == null) text(c, L(['Done', 'Klar']), r.x + r.w - 8, y + 16, { align: 'r', color: PAL.gras4 });
    else button(c, r.x + r.w - 66, y + 14, 62, 19, fmtN(cost), () => { if (upgrade(k)) { play('levelup'); say1(L(['{0} upgraded!', '{0} uppgraderad!'], L(u.name))); G.st8('uppgradering'); } }, { kind: 'gold', icon: 'coin', disabled: S.gold < cost, onDisabled: () => say1(L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad') });
  });
};

// ---------- loggen: berättelserna ----------
M.log = (c) => {
  S.seen.log = now();
  const r = modal(c, 230, 340, L(['The guild log', 'Gillets logg']), close);
  if (!S.log.length) { para(c, L(['Nothing yet. Send out your first party!', 'Inget än. Skicka ut din första grupp!']), r.x, r.y + 10, r.w, { color: PAL.ink2, align: 'c' }); return; }
  const items = S.log.map((e) => {
    const story = L(STORIES[e.res][e.si]).replace('{a}', e.names[0]).replace('{b}', e.names[1]).replace('{c}', e.names[2]);
    return { e, story, h: 14 + wrap(story, r.w - 6).length * LINE + 8 };
  });
  const off = scroll(c, 'log', r.x - 2, r.y, r.w + 4, r.h, items.reduce((s, x) => s + x.h, 0));
  let y = r.y - off;
  for (const it of items) {
    if (y + it.h > r.y - 10 && y < r.y + r.h + 10) {
      const e = it.e, title = e.chain ? L(CHAINS[e.chain.c].parts[e.chain.p]) : L(QUESTS[e.qi][0]);
      A.icon(c, e.res === 'fail' ? 'heart' : e.res === 'great' ? 'star' : 'check', r.x, y);
      text(c, fit(title, r.w - 60), r.x + 18, y + 3, { color: PAL.ink });
      text(c, `+${fmtN(e.gold)}`, r.x + r.w, y + 3, { align: 'r', color: PAL.tra3 });
      para(c, it.story, r.x + 4, y + 15, r.w - 6, { color: PAL.ink2 });
      rect(c, r.x, y + it.h - 3, r.w, 1, PAL.pap2);
    }
    y += it.h;
  }
  endScroll(c);
};

// ---------- dagens gåva ----------
M.gift = (c) => {
  const d = G.mdata || {};
  const r = modal(c, 226, 200, L(['Daily gift', 'Dagens gåva']), close);
  const day = S.gift.i % 7, cw = Math.floor((r.w - 12) / 7);
  GIFTS.forEach((g, i) => {
    const cur = d.res ? (S.gift.i - 1) % 7 : day, x = r.x + i * (cw + 2), y = r.y + 10, taken = i < cur;
    panel(c, x, y, cw, 46, i === cur ? 'gold' : taken ? 'note' : 'pap');
    text(c, String(i + 1), x + cw / 2, y + 4, { align: 'c', color: PAL.ink2 });
    A.icon(c, g.chest ? 'chest' : g.potion ? 'potion' : g.horse ? 'horse' : 'coin', x + cw / 2 - 8, y + 15);
    text(c, g.gold ? String(g.gold) : `×${g.potion || g.horse || 1}`, x + cw / 2, y + 34, { align: 'c', color: PAL.ink });
  });
  const sn = streakNow();
  para(c, sn >= 3 ? L(['{0} days in a row: +20% gold on gifts!', '{0} dagar i rad: +20 % guld på gåvorna!'], sn) : L(['Come back tomorrow for the next card. Day 7 is a treasure chest.', 'Kom tillbaka i morgon för nästa kort. Dag 7 är en skattkista.']), r.x, r.y + 64, r.w, { color: PAL.ink2, align: 'c' });
  if (d.res) {
    const g = d.res;
    const t = [g.gold ? `+${g.gold + g.bonus}` : '', g.potion ? L(['+{0} potions', '+{0} drycker'], g.potion) : '', g.horse ? L(['+1 Swift Horses', '+1 snabba hästar']) : '', g.item ? L(ITEM[g.item].n) : ''].filter(Boolean).join(' · ');
    text(c, t, r.x + r.w / 2, r.y + 100, { align: 'c', color: PAL.gras4 });
    button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, L(['Thank you!', 'Tack!']), close, { kind: 'go' });
  } else button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, giftReady() ? L(['Open the gift', 'Öppna gåvan']) : L(['Come back tomorrow', 'Kom tillbaka i morgon']), () => { const res = takeGift(); if (res) { play('gift'); d.res = res; G.mdata = d; G.st8('gava'); } else G.close(); }, { kind: 'go', icon: 'gift', disabled: !giftReady() && !d.res, onDisabled: close });
};

// ---------- belöningsruta (köp, svit, nytt område) ----------
M.reward = (c) => {
  const d = G.mdata;
  const r = modal(c, 210, 150, d.title, close);
  A.icon(c, d.icon || 'star', r.x + r.w / 2 - 8, r.y + 4);
  para(c, d.body, r.x, r.y + 26, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, L(['Hooray!', 'Hurra!']), close, { kind: 'go' });
};

// ---------- erbjudanden ----------
function offerBox(c, k, title, body, onNo) {
  const r = modal(c, 214, 200, title, () => { close(); onNo?.(); });
  rect(c, r.x + r.w / 2 - 15, r.y + 2, 30, 30, PAL.tra3); rect(c, r.x + r.w / 2 - 14, r.y + 3, 28, 28, PAL.gul0); A.icon(c, SHOP_ICON[k] || 'star', r.x + r.w / 2 - 8, r.y + 9);
  para(c, body, r.x, r.y + 38, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 10, r.y + r.h - 50, r.w - 20, 22, `${productName(k)}  ${priceText(k)}`, async () => { const res = await doBuy(k); if (res === 'ok') G.close(); }, { kind: 'go' });
  button(c, r.x + 40, r.y + r.h - 24, r.w - 80, 20, L(['Not now', 'Inte nu']), () => { close(); onNo?.(); }, { kind: 'pap' });
  return r;
}
const SHOP_ICON = { guldnyckel: 'crown', askkarta: 'map', bord3: 'friends', startgille: 'bow', hastar: 'horse', frostkarta: 'snow', lyktpaket: 'lantern' };
M.offer = (c) => {
  const r = offerBox(c, 'startgille', L(['Starter Guild', 'Startgille']), L(['A great start! Get an archer, one more party slot forever and 500 gold. Only for the next {0}.', 'En fin start! Få en bågskytt, en gruppplats till för alltid och 500 guld. Bara de närmaste {0}.'], fmtTime(offerLeft())));
  void r;
};
M.busy = (c) => {
  const first = partiesOut().sort((a, b) => a.t1 - b.t1)[0];
  if (!owns('bord3')) offerBox(c, 'bord3', L(['Every table is busy', 'Alla bord är upptagna']), L(['All {0} parties are out. With the Third Table one more party can be out at the same time, forever.', 'Alla {0} grupper är ute. Med tredje bordet kan en grupp till vara ute samtidigt, för alltid.'], tables()));
  else {
    const r = modal(c, 210, 140, L(['Every table is busy', 'Alla bord är upptagna']), close);
    para(c, first ? L(['The next party is home in {0}.', 'Nästa grupp är hemma om {0}.'], fmtTime(first.t1 - now())) : L(['Open the chests of the parties that are home.', 'Öppna kistorna för grupperna som är hemma.']), r.x, r.y + 6, r.w, { color: PAL.ink, align: 'c' });
    button(c, r.x + 20, r.y + r.h - 24, r.w - 40, 22, 'OK', close, { kind: 'go' });
  }
};
M.horses = (c) => { offerBox(c, 'hastar', L(['Swift Horses', 'Snabba hästar']), L(['Every party that is out comes home right now, with all their loot.', 'Alla grupper som är ute kommer hem direkt, med allt sitt byte.'])); };

// ---------- ett område på kartan ----------
M.region = (c) => {
  const i = G.mdata.r, reg = REGIONS[i], open = regionOpen(i), cls = CLS_ORDER.find((k) => CLASSES[k].reg === i);
  const r = modal(c, 214, 210, regName(i), close);
  const done = S.log.filter((e) => e.r === i && e.res !== 'fail').length;
  if (open) para(c, L(['Open. {0} quests done here. New notes from {1} appear on the quest board.', 'Öppet. {0} uppdrag klara här. Nya lappar från {1} kommer upp på tavlan.'], done, regName(i)), r.x, r.y + 4, r.w, { color: PAL.ink, align: 'c' });
  else para(c, L(['Opens when the guild has {0} reputation (now {1}).', 'Öppnas när gillet har {0} i rykte (nu {1}).'], reg.rep, S.rep), r.x, r.y + 4, r.w, { color: PAL.ink, align: 'c' });
  if (cls) { blit(c, A.hero({ cls, skin: 2, hair: 3 }, 0, false), r.x + r.w / 2 - 9, r.y + 40); text(c, L(['New class: {0}', 'Ny klass: {0}'], clsName(cls)), r.x + r.w / 2, r.y + 72, { align: 'c', color: PAL.kri3 }); }
  if (!open && i === 3) button(c, r.x + 10, r.y + r.h - 26, r.w - 20, 22, `${productName('askkarta')}  ${priceText('askkarta')}`, async () => { G.st8('erbjudande_visat'); const res = await doBuy('askkarta'); if (res === 'ok') G.close(); }, { kind: 'go', icon: 'map' });
  else if (!open && i === FROST && hasProduct('frostkarta')) button(c, r.x + 10, r.y + r.h - 26, r.w - 20, 22, `${productName('frostkarta')}  ${priceText('frostkarta')}`, async () => { G.st8('erbjudande_visat'); const res = await doBuy('frostkarta'); if (res === 'ok') G.close(); }, { kind: 'go', icon: 'snow' });
  else button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, 'OK', close, { kind: 'pap' });
};

// ---------- välj hjälte att låna ut ----------
M.lend = (c) => {
  const r = modal(c, 220, 280, L(['Lend a hero', 'Låna ut en hjälte']), close);
  para(c, L(['Friends can take this hero along on one quest a day. You get part of the gold, and your hero stays here too.', 'Vänner kan ta med hjälten på ett uppdrag om dagen. Du får en del av guldet, och hjälten stannar kvar här också.']), r.x, r.y + 2, r.w, { color: PAL.ink2 });
  const off = scroll(c, 'lend', r.x - 2, r.y + 50, r.w + 4, r.h - 52, S.heroes.length * 26 + 26);
  S.heroes.forEach((h, i) => {
    const y = r.y + 50 + i * 26 - off, on = S.lend === h.id;
    panel(c, r.x, y, r.w, 23, on ? 'teal' : 'note');
    heroFrame(c, h, r.x + 2, y + 1);
    text(c, fit(`${h.name} · ${clsName(h.cls)} ${L(['Lv {0}', 'Nv {0}'], h.lvl)}`, r.w - 30), r.x + 26, y + 7, { color: PAL.ink });
    hit(r.x, y, r.w, 23, () => { G.setLend(h.id); G.close(); });
  });
  const y = r.y + 50 + S.heroes.length * 26 - off;
  button(c, r.x + 30, y + 2, r.w - 60, 18, L(['Lend nobody', 'Låna inte ut']), () => { G.setLend(0); G.close(); }, { kind: 'pap' });
  endScroll(c);
};

// ---------- notisfrågan (spelets egen ruta före Apples) ----------
M.notis = (c) => {
  const r = modal(c, 214, 170, L(['Home again!', 'Hemma igen!']), () => { declineAsk(); close(); });
  A.icon(c, 'bell', r.x + r.w / 2 - 8, r.y + 4);
  para(c, L(['Want a note when your heroes come home, and when new quests are pinned to the board?', 'Vill du få en notis när hjältarna kommer hem och när nya uppdrag sätts upp på tavlan?']), r.x, r.y + 26, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 10, r.y + r.h - 50, r.w - 20, 22, L(['Yes, tell me', 'Ja, säg till']), () => { askOnce(); close(); }, { kind: 'go' });
  button(c, r.x + 40, r.y + r.h - 24, r.w - 80, 20, L(['Not now', 'Inte nu']), () => { declineAsk(); close(); }, { kind: 'pap' });
};

// ---------- Mer: inställningar ----------
M.more = (c) => {
  const r = modal(c, 214, 349, L(['More', 'Mer']), close);
  const rows = [
    [musicOn() ? L(['Music: on', 'Musik: på']) : L(['Music: off', 'Musik: av']), 'music', () => setMusic(!musicOn())],
    [soundOn() ? L(['Sounds: on', 'Ljud: på']) : L(['Sounds: off', 'Ljud: av']), 'sound', () => setSfx(!soundOn())],
    [ambOn() ? L(['Ambience: on', 'Miljöljud: på']) : L(['Ambience: off', 'Miljöljud: av']), 'lantern', () => setAmb(!ambOn())],
    [notisOn() ? L(['Notifications: on', 'Notiser: på']) : L(['Notifications: off', 'Notiser: av']), 'bell', () => setNotis(!notisOn())],
    [`${L(['Language', 'Språk'])}: ${langName(LANG)}`, 'globe', () => G.show('lang')],
    [L(['How to play', 'Så spelar du']), 'book', () => { G.guideStep = 0; G.close(); G.show('guide'); }],
    [L(['Achievements', 'Prestationer']), 'medal', () => { G.close(); G.show('ach'); }],
    [L(['More games from 8bitcat', 'Fler spel från 8bitcat']), 'star', () => { G.close(); G.show('flerspel'); }],
    [L(['Restore purchases', 'Återställ köp']), 'bag', async () => { const n = await restore(); say1(n === 'web' ? L(['Purchases work in the app.', 'Köp fungerar i appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : L(['Purchases restored.', 'Köpen är återställda.'])); }],
    [L(['Rate Dawnkeep Heroes', 'Betygsätt Dawnkeep Heroes']), 'heart', () => openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`)],
    [L(['Privacy', 'Integritet']), 'lock', () => openUrl(WEB + 'privacy.html')],
  ];
  rows.forEach(([lab, ic, fn], i) => button(c, r.x, r.y + 2 + i * 27, r.w, 23, lab, fn, { kind: i < 4 ? 'teal' : 'pap', icon: ic }));
  text(c, `Dawnkeep Heroes ${VERSION}${G.appinfo ? ' · ' + G.appinfo : ''}`, r.x + r.w / 2, r.y + r.h - 8, { align: 'c', color: PAL.pap4 });
};
export function openUrl(u) { try { const B = window.Capacitor?.Plugins?.Browser; if (B?.open) B.open({ url: u }); else window.open(u, '_blank'); } catch { location.href = u; } }
M.lang = (c) => {
  const r = modal(c, 200, 330, L(['Language', 'Språk']), close);
  const cw = Math.floor((r.w - 4) / 2);
  LANGS.forEach(([id, name], i) => button(c, r.x + (i % 2) * (cw + 4), r.y + 2 + Math.floor(i / 2) * 25, cw, 21, name, () => { if (id !== LANG) setLang(id); else G.close(); }, { kind: id === LANG ? 'go' : 'pap' }));
};

// ---------- så spelar du (öppnas från Mer) ----------
const GUIDE = [
  ['note', ['The quest board', 'Uppdragstavlan'], ['Farmers, priests and sailors pin jobs to the board in the GUILD tab. Tap a note to see the risk, the time and the heroes it needs.', 'Bönder, präster och sjöfolk sätter upp jobb på tavlan under fliken GILLE. Tryck på en lapp för att se risken, tiden och vilka hjältar som behövs.']],
  ['friends', ['Pick a party', 'Välj en grupp'], ['Choose up to three heroes. The chance bar shows how likely they are to succeed. Best party picks for you. Then tap Send out.', 'Välj upp till tre hjältar. Mätaren visar chansen att lyckas. Bästa gruppen väljer åt dig. Tryck sedan på Skicka ut.']],
  ['clock', ['Real timers', 'Riktiga timers'], ['Parties travel in real time, even when the app is closed. When they are home, a chest waits by the door with gold, loot and a short story.', 'Grupperna reser i riktig tid, även när appen är stängd. När de är hemma väntar en kista vid dörren med guld, byte och en kort berättelse.']],
  ['heroes', ['Gear and levels', 'Utrustning och nivåer'], ['In HEROES you equip weapons, armour and charms, heal tired heroes and recruit new ones. The hammer in the hall upgrades the guild.', 'Under HJÄLTAR ger du hjältarna vapen, rustning och amuletter, låter trötta hjältar vila och värvar nya. Hammaren i salen uppgraderar gillet.']],
  ['map', ['Reputation and the map', 'Rykte och kartan'], ['Every quest done raises the guild’s reputation. It opens Mistwood, Saltcoast and Ashpeaks on the MAP, with new classes and better loot.', 'Varje klart uppdrag höjer gillets rykte. Det öppnar Dimskogen, Saltkusten och Askbergen på KARTAN, med nya klasser och bättre byte.']],
  ['snow', ['Frostfell', 'Frostfjällen'], ['Beyond the northern pass lies a new world: Frostfell, with the Rune Skald, frost gear and curios. Tap the sign at the top of the MAP.', 'Bortom norra passet ligger en ny värld: Frostfjällen, med runskalden, frostutrustning och kuriosa. Tryck på skylten högst upp på KARTAN.']],
  ['tasks', ['Every day', 'Varje dag'], ['The bar under the hall has three daily tasks, the Curio Shelf, your banners and pets, and the achievements.', 'Raden under salen har tre uppgifter om dagen, kuriosahyllan, dina fanor och husdjur och prestationerna.']],
];
M.guide = (c) => {
  const n = GUIDE.length, i = Math.max(0, Math.min(n - 1, G.guideStep | 0)), [ic, t, body] = GUIDE[i];
  const r = modal(c, 214, 200, L(t), close);
  A.icon(c, ic, r.x + r.w / 2 - 8, r.y + 4);
  para(c, L(body), r.x, r.y + 26, r.w, { color: PAL.ink, align: 'c' });
  for (let k = 0; k < n; k++) rect(c, r.x + r.w / 2 - n * 5 + k * 10, r.y + r.h - 32, 6, 4, k === i ? PAL.glod1 : PAL.pap3);
  const bw = Math.floor((r.w - 8) / 2), by = r.y + r.h - 24;
  if (i > 0) button(c, r.x, by, bw, 22, L(['Back', 'Tillbaka']), () => { G.guideStep = i - 1; }, { kind: 'pap' });
  button(c, r.x + bw + 8, by, bw, 22, i < n - 1 ? L(['Next', 'Nästa']) : L(['Done', 'Klar']), () => { if (i < n - 1) G.guideStep = i + 1; else G.close(); }, { kind: 'go' });
};

// ---------- fler spel från 8bitcat ----------
M.flerspel = (c) => {
  loadMore();
  const r = modal(c, 220, 340, L(['More games', 'Fler spel']), close);
  const list = moreGames();
  const off = scroll(c, 'flerspel', r.x - 2, r.y, r.w + 4, r.h, list.length * 30);
  list.forEach((g, i) => {
    const y = r.y + i * 30 - off;
    panel(c, r.x, y, r.w, 27, 'note');
    const im = moreIcon(g);
    if (im) c.drawImage(im, r.x + 2, y + 2); else rect(c, r.x + 2, y + 2, 23, 23, PAL.pap3);
    text(c, fit(g.namn, r.w - 34), r.x + 30, y + 9, { color: PAL.ink });
    hit(r.x, y, r.w, 27, () => openStore(g));
  });
  endScroll(c);
};

// ======================================================================= 1.1
// ---------- dagens uppgifter ----------
M.daily = (c) => {
  const list = dailyList(), d = S.daily;
  const r = modal(c, 222, 238, L(['Daily tasks', 'Dagens uppgifter']), close);
  para(c, L(['Three new tasks every day. {0} gold each, and {1} gold and a potion for all three.', 'Tre nya uppgifter varje dag. {0} guld var, och {1} guld och en dryck för alla tre.'], DAILY_GOLD, DAILY_BONUS), r.x, r.y + 2, r.w, { color: PAL.ink2, align: 'c' });
  list.forEach((k, i) => {
    const y = r.y + 34 + i * 40, done = d.done.includes(k), n = DAILY[k].n, pr = Math.min(n, d.prog[k] | 0);
    panel(c, r.x, y, r.w, 36, done ? 'teal' : 'note');
    A.icon(c, done ? 'check' : 'tasks', r.x + 4, y + 4);
    text(c, fit(L(DAILY[k].t), r.w - 70), r.x + 24, y + 5, { color: PAL.ink });
    meter(c, r.x + 24, y + 20, r.w - 90, 6, pr / n, done ? 'gras' : 'gul');
    text(c, `${pr}/${n}`, r.x + r.w - 62, y + 19, { color: PAL.ink2 });
    A.icon(c, 'coin', r.x + r.w - 40, y + 10); text(c, String(DAILY_GOLD), r.x + r.w - 6, y + 14, { align: 'r', color: PAL.tra3 });
  });
  const by = r.y + 34 + 3 * 40 + 2;
  text(c, d.bonus ? L(['All three done today. See you tomorrow!', 'Alla tre klara i dag. Vi ses i morgon!']) : L(['New tasks at midnight.', 'Nya uppgifter vid midnatt.']), r.x + r.w / 2, by + 2, { align: 'c', color: d.bonus ? PAL.gras4 : PAL.ink2 });
  button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, 'OK', close, { kind: 'go' });
};

// ---------- kuriosahyllan ----------
M.curios = (c) => {
  S.seen.curio = curioCount();
  const r = modal(c, 226, 296, L(['The Curio Shelf', 'Kuriosahyllan']), close);
  para(c, L(['Odd treasures turn up on quests, two in each region. Fill the shelf for {0} gold and the Snow Fox.', 'Konstiga skatter dyker upp på uppdragen, två i varje område. Fyll hyllan så får du {0} guld och snöräven.'], CURIO_REWARD), r.x, r.y + 2, r.w, { color: PAL.ink2, align: 'c' });
  const cw = Math.floor(r.w / 2);
  CURIOS.forEach((cu, i) => {
    const x = r.x + (i % 2) * cw, y = r.y + 40 + Math.floor(i / 2) * 40, has = !!S.curios[cu.id];
    rect(c, x + 2, y + 24, cw - 6, 3, PAL.tra2); rect(c, x + 2, y + 24, cw - 6, 1, PAL.tra1);
    blit(c, A.curioSpr(cu.id, !has), x + 6, y + 10);
    text(c, fit(has ? L(cu.n) : '???', cw - 28), x + 24, y + 8, { color: has ? PAL.ink : PAL.pap4 });
    text(c, fit(regName(cu.r), cw - 28), x + 24, y + 17, { color: cu.r === FROST ? PAL.bla2 : PAL.tra3 });
  });
  const n = curioCount();
  text(c, n >= CURIOS.length ? L(['The shelf is full! The Snow Fox lives by the fire.', 'Hyllan är full! Snöräven bor vid brasan.']) : L(['{0} of {1} found', '{0} av {1} hittade'], n, CURIOS.length), r.x + r.w / 2, r.y + r.h - 40, { align: 'c', color: n >= CURIOS.length ? PAL.gras4 : PAL.ink });
  button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, 'OK', close, { kind: 'go' });
};

// ---------- utseende: fanan och husdjuret ----------
// rutans text på en eller två rader (villkoren är längre än namnen)
function cellLabel(c, s, x, y, cw, own) {
  const ln = wrap(s, cw - 6), o = { align: 'c', color: own ? PAL.ink : PAL.pap4 };
  if (ln.length < 2) { text(c, s, x + cw / 2, y + 26, o); return; }
  text(c, ln[0], x + cw / 2, y + 22, o);
  text(c, fit(ln.slice(1).join(' '), cw - 6), x + cw / 2, y + 33, o);
}
M.decor = (c) => {
  if (!S.seen.decor) { S.seen.decor = 1; persist(); }
  const r = modal(c, 228, 330, L(['Guild looks', 'Gillets utseende']), close);
  text(c, L(['Banner over the fire', 'Fanan över brasan']), r.x, r.y + 2, { color: PAL.ink });
  const cw = Math.floor(r.w / 3);
  BANNERS.forEach((b, i) => {
    const x = r.x + (i % 3) * cw, y = r.y + 14 + Math.floor(i / 3) * 50, own = bannerOwned(b.id), on = banner() === b.id;
    panel(c, x + 1, y, cw - 3, 46, on ? 'gold' : own ? 'pap' : 'note');
    if (own) blit(c, A.bannerIcon(b.id), x + cw / 2 - 8, y + 4); else { c.save(); c.globalAlpha = 0.35; blit(c, A.bannerIcon(b.id), x + cw / 2 - 8, y + 4); c.restore(); A.icon(c, 'lock', x + cw / 2 - 8, y + 6, { alpha: 0.8 }); }
    cellLabel(c, own ? L(b.n) : L(HOW[b.how]), x, y, cw, own);
    hit(x + 1, y, cw - 3, 46, () => { if (setBanner(b.id)) { play('equip', 0.6); G.st8('fana_' + b.id); } else say1(L(HOW[b.how]), 'bad'); });
  });
  const py = r.y + 120;
  text(c, L(['A pet by the fire', 'Ett husdjur vid brasan']), r.x, py, { color: PAL.ink });
  PETS.forEach((pp, i) => {
    const x = r.x + (i % 3) * cw, y = py + 12 + Math.floor(i / 3) * 50, own = petOwned(pp.id), on = pet() === pp.id;
    panel(c, x + 1, y, cw - 3, 46, on ? 'gold' : own ? 'pap' : 'note');
    if (own) blit(c, A.petSpr(pp.id, 0), x + cw / 2 - 8, y + 6); else { c.save(); c.globalAlpha = 0.3; blit(c, A.petSpr(pp.id, 0), x + cw / 2 - 8, y + 6); c.restore(); A.icon(c, 'lock', x + cw / 2 - 8, y + 4, { alpha: 0.8 }); }
    cellLabel(c, own ? L(pp.n) : L(HOW[pp.how]), x, y, cw, own);
    hit(x + 1, y, cw - 3, 46, () => { if (on) { setPet(''); return; } if (setPet(pp.id)) { play('equip', 0.6); G.st8('djur_' + pp.id); } else say1(L(HOW[pp.how]), 'bad'); });
  });
  if (!owns('lyktpaket') && hasProduct('lyktpaket')) button(c, r.x + 6, r.y + r.h - 24, r.w - 12, 22, `${productName('lyktpaket')}  ${priceText('lyktpaket')}`, async () => { G.st8('erbjudande_visat'); await doBuy('lyktpaket'); }, { kind: 'gold', icon: 'lantern' });
  else button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, 'OK', close, { kind: 'go' });
};

// ---------- prestationer (+ Game Center) ----------
M.ach = (c) => {
  seeAch();
  const r = modal(c, 226, 340, L(['Achievements', 'Prestationer']), close);
  text(c, L(['{0} of {1}', '{0} av {1}'], achCount(), ACHS.length), r.x + r.w / 2, r.y + 1, { align: 'c', color: PAL.ink2 });
  const gc = gcAvailable(), listH = r.h - 14 - (gc ? 28 : 0);
  const off = scroll(c, 'ach', r.x - 2, r.y + 12, r.w + 4, listH, ACHS.length * 30);
  ACHS.forEach((a, i) => {
    const y = r.y + 12 + i * 30 - off, done = achDone(a.id);
    panel(c, r.x, y, r.w, 27, done ? 'gold' : 'note');
    A.icon(c, done ? 'medal' : 'lock', r.x + 3, y + 5, { alpha: done ? 1 : 0.5 });
    text(c, fit(L(a.n), r.w - 60), r.x + 22, y + 4, { color: done ? PAL.ink : PAL.ink2 });
    text(c, fit(L(a.d), r.w - 26), r.x + 22, y + 15, { color: PAL.tra3 });
    text(c, `+${a.p * 3}`, r.x + r.w - 4, y + 4, { align: 'r', color: done ? PAL.gras4 : PAL.pap4 });
  });
  endScroll(c);
  if (gc) button(c, r.x + 20, r.y + r.h - 24, r.w - 40, 22, 'Game Center', async () => { const res = await gcShow(); if (res === 'login') say1(L(['Sign in to Game Center in Settings.', 'Logga in i Game Center under Inställningar.']), 'bad'); }, { kind: 'teal', icon: 'medal' });
};

// ---------- Frostlyktefesten (händelsen som lanserar 1.1) ----------
M.fest = (c) => {
  const r = modal(c, 222, 262, L(FEST_NAME), close);
  if (!festActive()) { para(c, L(['The festival is over. Thank you for the lanterns!', 'Festen är slut. Tack för lyktorna!']), r.x, r.y + 20, r.w, { color: PAL.ink, align: 'c' }); button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, 'OK', close, { kind: 'go' }); return; }
  A.icon(c, 'lantern', r.x + r.w / 2 - 8, r.y + 2);
  para(c, L(['Lanterns light up the guild for {0} more days! Every day there is a festival note with extra gold and a gift by the fire. Finish {1} festival notes for the Lantern banner.', 'Lyktor lyser upp gillet i {0} dagar till! Varje dag finns en festlapp med extra guld och en gåva vid brasan. Klara {1} festlappar så får du Lyktfanan.'], festDaysLeft(), FEST.notes), r.x, r.y + 22, r.w, { color: PAL.ink, align: 'c' });
  const y = r.y + 104;
  text(c, L(['Festival notes {0}/{1}', 'Festlappar {0}/{1}'], Math.min(S.fest.n, FEST.notes), FEST.notes), r.x, y, { color: PAL.ink });
  for (let i = 0; i < FEST.notes; i++) { const on = i < S.fest.n; rect(c, r.x + i * 18, y + 12, 15, 15, on ? PAL.gul1 : PAL.pap2); A.icon(c, 'lantern', r.x + i * 18 - 1, y + 12, { alpha: on ? 1 : 0.3 }); }
  const fn = festNote();
  if (fn) button(c, r.x, y + 34, r.w, 22, L(['Today’s festival note', 'Dagens festlapp']), () => { G.close(); openQuest(fn); }, { kind: 'gold', icon: 'note' });
  else text(c, S.parties.some((p) => p.q.fest) ? L(['Today’s festival note is out on the road.', 'Dagens festlapp är ute på vägen.']) : L(['Today’s festival note is done. New one tomorrow!', 'Dagens festlapp är klar. En ny i morgon!']), r.x + r.w / 2, y + 40, { align: 'c', color: PAL.gras4 });
  button(c, r.x + 20, r.y + r.h - 24, r.w - 40, 22, festGiftReady() ? L(['Open the festival gift', 'Öppna festgåvan']) : L(['Gift opened today', 'Gåvan öppnad i dag']), () => { const g = takeFestGift(); if (g) { play('gift'); say1(L(['+{0} gold and a potion!', '+{0} guld och en dryck!'], g.gold)); G.st8('festgava'); } }, { kind: 'go', icon: 'gift', disabled: !festGiftReady(), onDisabled: () => say1(L(['Come back tomorrow.', 'Kom tillbaka i morgon.'])) });
};

// ---------- nytt i 1.1 (visas en gång efter uppdateringen) ----------
M.news = (c) => {
  const r = modal(c, 224, 300, L(['New in Dawnkeep', 'Nytt i Dawnkeep']), close, 'gold');
  const rows = [
    ['snow', L(['Frostfell: a new world beyond the northern pass, with 12 quests and two new week tales.', 'Frostfjällen: en ny värld bortom norra passet, med 12 uppdrag och två nya veckosagor.'])],
    ['harp', L(['The Rune Skald, yetis, snowmen, frost wyrms and frost gear.', 'Runskalden, jetier, snögubbar, frostdrakar och frostutrustning.'])],
    ['curio', L(['The Curio Shelf, banners and pets for the hall.', 'Kuriosahyllan, fanor och husdjur till salen.'])],
    ['tasks', L(['Daily tasks and 16 achievements in Game Center.', 'Dagens uppgifter och 16 prestationer i Game Center.'])],
    ['lantern', L(['The Frost Lantern Festival, from December 20 to January 10.', 'Frostlyktefesten, från 20 december till 10 januari.'])],
  ];
  let y = r.y + 2;
  for (const [ic, t] of rows) { A.icon(c, ic, r.x, y); const n = para(c, t, r.x + 20, y + 1, r.w - 20, { color: PAL.ink }); y += Math.max(18, n * LINE + 6); }
  button(c, r.x + 20, r.y + r.h - 24, r.w - 40, 22, L(['To Frostfell!', 'Till Frostfjällen!']), () => { G.close(); G.mapPage = 'frost'; G.go('map'); }, { kind: 'go', icon: 'snow' });
};

// ---------- guiden första gången (grundregel 1c: spelaren gör för att komma vidare) ----------
// Varje steg pekar på en riktig knapp. Resten av skärmen tonas ner och tar inte emot tryck; guiden går vidare först när
// spelaren trycker på just den knappen. Steget där gruppen reser är bara en förklaring (ingen spärr) tills kistan står
// vid dörren. «Hoppa över» finns alltid, och Mer → Så spelar du visar allt igen.
//   0 lappen → 1 Skicka ut (Bästa gruppen är redan vald) → 2 ögat (titta på striden) → 3 kistan → 4 HJÄLTAR → 5 KARTA → klar
const TIPS = [
  { step: 0, where: 'note0', screen: 'guild', text: ['Tap a note on the quest board to see the job.', 'Tryck på en lapp på tavlan för att se jobbet.'] },
  { step: 1, where: 'send', modal: 'quest', text: ['The best party is picked for you. Tap Send out!', 'Bästa gruppen är vald åt dig. Tryck på Skicka ut!'] },
  { step: 2, where: 'eye0', screen: 'guild', text: ['They travel in real time. Tap the eye to watch them on the road!', 'De reser i riktig tid. Tryck på ögat och se dem på vägen!'], alt: 'chest' },
  { step: 3, where: 'chest', screen: 'guild', text: ['They are home! Tap the chest by the door.', 'De är hemma! Tryck på kistan vid dörren.'], wait: ['Home in {0}. Then a chest waits by the door.', 'Hemma om {0}. Sedan väntar en kista vid dörren.'] },
  { step: 4, where: 'tab_heroes', screen: 'guild', text: ['Tap HEROES to give them loot and level them up.', 'Tryck på HJÄLTAR för att ge dem byte och höja nivån.'] },
  { step: 5, where: 'tab_map', screen: 'heroes', text: ['Tap MAP: reputation opens new regions.', 'Tryck på KARTA: rykte öppnar nya områden.'] },
];
export const GUIDE_DONE = 6;
export function drawTips(c) {
  const g = S.seen.guide | 0;
  if (g >= 99) return;
  const tip = TIPS.find((t) => t.step === g);
  if (!tip) return;
  if (tip.modal ? G.modal !== tip.modal : (G.modal || G.screen !== tip.screen)) return;
  // steg 1: guiden bjuder på gruppen så att Skicka ut alltid går
  if (tip.step === 1 && G.mdata && !G.mdata.ids.length && !G.mdata.autoT) { G.mdata.autoT = 1; autoParty(G.mdata); }
  let R2 = G.rects[tip.where], msg = tip.text;
  if (!R2 && tip.alt) R2 = G.rects[tip.alt];          // gruppen hann hem: peka på kistan direkt
  if (!R2 && tip.wait) {                              // gruppen är på väg: en förklaring utan spärr
    const p = partiesOut().sort((a, b) => a.t1 - b.t1)[0];
    if (!p) return;
    msg = [L(tip.wait, fmtTime(p.t1 - now())), L(tip.wait, fmtTime(p.t1 - now()))];
    const lines = wrap(L(msg), Math.min(190, V.cw - 30)), w = Math.max(...lines.map((l) => textW(l))) + 14, h = lines.length * LINE + 8;
    const x = Math.round(V.cx + V.cw / 2 - w / 2), y = V.top + 30;
    panel(c, x, y, w, h, 'gold'); lines.forEach((l, i) => text(c, l, x + 7, y + 4 + i * LINE, { color: PAL.ink }));
    return;
  }
  if (!R2) return;
  // allt utom målet tonas ner och tar inte emot tryck
  const tx = Math.round(R2.x) - 2, ty = Math.round(R2.y) - 2, tw = Math.round(R2.w) + 4, th = Math.round(R2.h) + 4;
  c.save(); c.fillStyle = 'rgba(30,20,24,0.62)';
  c.fillRect(0, 0, V.W, ty); c.fillRect(0, ty + th, V.W, V.H - ty - th); c.fillRect(0, ty, tx, th); c.fillRect(tx + tw, ty, V.W - tx - tw, th);
  c.restore();
  const lines = wrap(L(msg), Math.min(190, V.cw - 30)), w = Math.max(...lines.map((l) => textW(l))) + 14, h = lines.length * LINE + 22;
  const above = R2.y > V.H / 2;
  const x = Math.round(Math.max(V.cx + 4, Math.min(V.cx + V.cw - w - 4, R2.x + R2.w / 2 - w / 2))), y = Math.round(above ? R2.y - h - 14 : R2.y + R2.h + 14);
  // målet lyser och pulserar, med en hand som pekar
  const p = Math.floor(G.t * 4) % 2;
  c.save(); c.strokeStyle = p ? PAL.gul0 : PAL.glod1; c.lineWidth = 2; c.strokeRect(tx - 0.5, ty - 0.5, tw + 1, th + 1); c.restore();
  const bob = Math.round(Math.sin(G.t * 6) * 2), hx = Math.round(R2.x + R2.w / 2), hy = above ? ty - 6 + bob : ty + th + 6 - bob;
  for (let k = 0; k < 5; k++) rect(c, hx - 4 + k, above ? hy - 5 + k : hy + 5 - k, 9 - k * 2, 1, PAL.gul1);
  rect(c, hx - 1, above ? hy - 9 : hy + 6, 3, 4, PAL.gul1);
  panel(c, x, y, w, h, 'gold');
  lines.forEach((l, i) => text(c, l, x + 7, y + 5 + i * LINE, { color: PAL.ink }));
  const sk = L(['Skip guide', 'Hoppa över']), sx = x + w - textW(sk) - 12, sy = y + h - 16;
  text(c, sk, x + w - 6, y + h - 12, { align: 'r', color: PAL.gul3 });
  hit(sx, sy, textW(sk) + 12, 16, () => { S.seen.guide = 99; persist(); G.st8('guide_hoppad'); });
  focusOnly([{ x: tx, y: ty, w: tw, h: th }, { x: sx, y: sy, w: textW(sk) + 12, h: 16 }]);
}
export function tipStep(to) { if ((S.seen.guide | 0) < to && (S.seen.guide | 0) < 99) { S.seen.guide = to; persist(); if (to >= GUIDE_DONE) { S.seen.guide = 99; persist(); G.st8('guide_klar'); } } }

export function drawModal(c) { (M[G.modal] || (() => { G.close(); }))(c); }
void [partiesOut, CLASSES, BARKS, nextUnlock, tables];
