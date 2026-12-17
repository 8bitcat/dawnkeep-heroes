// Rutorna i Dawnkeep Heroes: förberedelse före striden, välj hjälte, hjälten med utrustning och förmågor, byggnaderna,
// smedjan, segern och nederlaget, paus, dagens gåva och uppgifter, erbjudanden, inställningar, språk, så spelar du,
// fler spel – och guiden första gången (grundregel 1c: spelaren trycker på de riktiga knapparna).
import { V, PAL, rect, fillRR, rr, vgrad, panel, meter, text, textW } from './gfx.js';
import { para, wrap, LINE } from './font.js';
import { hit, button, iconButton, modal, scroll, endScroll, focusOnly, closeRect } from './ui.js';
import { G, say1 } from './app.js';
import { L, LANG, LANGS, langName, setLang } from './i18n.js';
import { icon } from './icons.js';
import { drawHero, heroPortrait } from './heroart.js';
import { drawMonster, monsterSize } from './monsters.js';
import { building } from './scenes.js';
import { CLASSES, SKILLS, BURSTS, MONSTERS, ELEM, BUILDINGS, GIFTS, DAILY, DAILY_GOLD, DAILY_BONUS, MAX_LVL, TIER_COL, goldT } from './data.js';
import {
  S, persist, heroById, stats, power, skillsOf, xpNeed, equip, unequip, canWear, bestFor, autoEquip, sellItem, sellPrice,
  itemPrice, forgeList, buyItem, bLvl, upCost, upgrade, treasuryRate, treasuryAmount, treasuryCap, collectTreasury, potions,
  ethers, starsOf, nextStory, storyQuest, giftReady, takeGift, streakNow, dailyList, owns, offerLeft, HOUR, gearDiff, bestUser, itemSlot,
} from './state.js';
import {
  fmtTime, fmtN, fit, clsName, regName, qName, lvLabel, starRow, fullItemName, itemTile, pill, productName, productDesc,
  doBuy, doRestore, SHOP_ICON,
} from './screens.js';
import { priceText } from './shop.js';
import { notisOn, setNotis, askOnce, declineAsk } from './notify.js';
import { soundOn, musicOn, setSfx, setMusic, play } from './sound.js';
import { APP_STORE_ID, VERSION, WEB } from './config.js';
import { moreGames, loadMore, moreIcon, openStore } from './flerspel.js';
import { BT, startBattle, continueWithFeather, retreat, endBattle, canAuto, setAuto, setFast, panelTop, fieldTop } from './battle.js';

export const M = {};
const close = () => G.close();
const W0 = () => Math.min(240, V.cw - 8);
// rutans innerbredd för en given bredd (samma som modal() räknar ut) och höjden på ett stycke text
const innerW = (w) => Math.min(w, V.cw - 8) - 16;
const paraH = (s, w, sc = 1, bold = false) => wrap(s, w, sc, bold).length * LINE * sc;
const FRAME = 18;   // modal(): innehållet är 18 enheter lägre än rutan

// ---------- förberedelse: monstren, gruppen och Strid! ----------
function ensureParty() {
  S.party = S.party.filter((id) => heroById(id)).slice(0, 3);
  for (const h of [...S.heroes].sort((a, b) => b.lvl - a.lvl)) { if (S.party.length >= 3) break; if (!S.party.includes(h.id)) S.party.push(h.id); }
}
M.prep = (c) => {
  const q = G.mdata.q;
  ensureParty();
  const r = modal(c, W0(), 316, qName(q), close, 'pap');
  let y = r.y;
  text(c, q.kind === 'story' ? `${regName(q.r)} · ${L(['Quest {0} of 6', 'Uppdrag {0} av 6'], q.i + 1)}` : L(['A bounty from the board', 'En jakt från tavlan']), r.x + r.w / 2, y, { align: 'c', color: PAL.ink2, scale: 0.85 });
  y += 12;
  if (q.kind === 'story') { const s = starsOf(q.r, q.i); starRow(c, r.x + r.w / 2 - 17, y, s, 10); y += 14; }
  // monstren
  const mons = [...new Set(q.waves.flat())];
  const mw = Math.min(56, r.w / mons.length);
  fillRR(c, r.x, y, r.w, 78, 6, 'rgba(60,30,60,0.1)');
  mons.forEach((m, k) => {
    const Mo = MONSTERS[m], sz = monsterSize(Mo.art), sc = Math.min(0.9, 46 / sz.h, (mw - 4) / sz.w), cx = r.x + r.w / 2 + (k - (mons.length - 1) / 2) * mw;
    drawMonster(c, Mo, cx, y + 52, Math.floor(G.t * 2) % 2, { scale: sc, flip: true });
    text(c, fit(L(Mo.n), mw - 2, 0.75), cx, y + 55, { align: 'c', color: PAL.ink, scale: 0.75 });
    (Mo.weak || []).slice(0, 2).forEach((el, j) => icon(c, el, cx - 12 + j * 12, y + 65, { size: 11 }));
  });
  text(c, L(['Weak to:', 'Svag mot:']), r.x + 3, y + 66, { color: PAL.ink2, scale: 0.7 });
  y += 84;
  text(c, (q.waves.length === 1 ? L(['1 wave', '1 våg']) : L(['{0} waves', '{0} vågor'], q.waves.length)) + ' · ' + L(['recommended {0}', 'rekommenderad {0}'], lvLabel(q.lvl)), r.x + r.w / 2, y, { align: 'c', color: PAL.ink, scale: 0.9, bold: true });
  y += 14;
  // gruppen
  const sw = r.w / 3;
  for (let k = 0; k < 3; k++) {
    const h = heroById(S.party[k]), px = r.x + k * sw;
    panel(c, px + 2, y, sw - 4, 52, h && h.lvl < q.lvl - 1 ? 'dawn' : 'note');
    if (h) {
      drawHero(c, h, px + sw / 2, y + 40, 'idle', Math.floor(G.t * 2 + k) % 2, { scale: 0.5 });
      text(c, fit(h.name, sw - 8, 0.8, true), px + sw / 2, y + 41, { align: 'c', color: PAL.ink, scale: 0.8, bold: true });
      text(c, lvLabel(h.lvl), px + sw - 6, y + 3, { align: 'r', color: h.lvl < q.lvl - 1 ? PAL.rod2 : PAL.ink2, scale: 0.75, bold: true });
    } else icon(c, 'plus', px + sw / 2 - 8, y + 18);
    G.rects['party_' + k] = { x: px + 2, y, w: sw - 4, h: 52 }; hit(px + 2, y, sw - 4, 52, () => { const back = G.mdata; G.close(); G.show('pick', { slot: k, back }); });
  }
  y += 56;
  const weak = S.party.map(heroById).filter(Boolean).some((h) => h.lvl < q.lvl - 1);
  if (weak) { para(c, L(['Some heroes are below the recommended level. Bounties and the Training Yard help.', 'Några hjältar är under rekommenderad nivå. Jakterna och övningsgården hjälper.']), r.x, y, r.w, { color: PAL.rod2, align: 'c', scale: 0.8 }); y += 20; }
  // belöning och föremål
  const first = q.kind === 'story' && starsOf(q.r, q.i) === 0;
  const xp0 = q.waves.flat().reduce((t, m) => t + MONSTERS[m].xp, 0) + (first ? Math.round(xpNeed(q.lvl) * 0.35) : 0);
  const g0 = q.waves.flat().reduce((t, m) => t + MONSTERS[m].gold, 0) + (first ? Math.round(goldT(q.lvl) * 1.5) : 0) + (q.gold | 0);
  icon(c, 'coin', r.x + 2, y, { size: 13 }); text(c, '~' + fmtN(g0), r.x + 17, y + 2, { color: PAL.ink, scale: 0.85 });
  icon(c, 'xp', r.x + 62, y, { size: 13 }); text(c, '~' + fmtN(xp0), r.x + 77, y + 2, { color: PAL.ink, scale: 0.85 });
  icon(c, 'potion', r.x + r.w - 76, y, { size: 13 }); text(c, String(potions()), r.x + r.w - 61, y + 2, { color: PAL.ink, scale: 0.85 });
  icon(c, 'ether', r.x + r.w - 50, y, { size: 13 }); text(c, String(ethers()), r.x + r.w - 35, y + 2, { color: PAL.ink, scale: 0.85 });
  icon(c, 'feather', r.x + r.w - 24, y, { size: 13 }); text(c, String(S.feathers | 0), r.x + r.w - 9, y + 2, { color: PAL.ink, scale: 0.85 });
  if (first && q.boss && q.hero) { y += 14; text(c, L(['Win to free {0} the {1}!', 'Vinn för att befria {1}n {0}!'], CLASSES[q.hero].hero, LANG === 'de' ? clsName(q.hero) : clsName(q.hero).toLowerCase()), r.x + r.w / 2, y + 2, { align: 'c', color: PAL.kri3, scale: 0.85, bold: true }); }
  const by = r.y + r.h - 28;
  button(c, r.x + 10, by, r.w - 20, 26, L(['Fight!', 'Strid!']), () => { if (!S.party.length) return; G.close(); startBattle(q); }, { kind: 'go', icon: 'attack' });
  G.rects.go = { x: r.x + 10, y: by, w: r.w - 20, h: 26 };
};
// välj hjälte till en plats i gruppen
M.pick = (c) => {
  const d = G.mdata;
  const r = modal(c, W0(), 330, L(['Choose a hero', 'Välj en hjälte']), () => { G.close(); if (d.back) G.show('prep', d.back); });
  const rowH = 38, list = [...S.heroes].sort((a, b) => b.lvl - a.lvl);
  const off = scroll(c, 'pick', r.x - 2, r.y, r.w + 4, r.h, list.length * rowH);
  list.forEach((h, i) => {
    const y = r.y + i * rowH - off, at = S.party.indexOf(h.id);
    panel(c, r.x, y, r.w, rowH - 4, at === d.slot ? 'gold' : at >= 0 ? 'teal' : 'note');
    heroPortrait(c, h, r.x + 4, y + 4, 26);
    text(c, fit(`${h.name} · ${clsName(h.cls)}`, r.w - 90, 1, true), r.x + 36, y + 5, { color: PAL.ink, bold: true });
    text(c, `${lvLabel(h.lvl)} · ${L(['Power {0}', 'Styrka {0}'], fmtN(power(h)))}`, r.x + 36, y + 18, { color: PAL.ink2, scale: 0.85 });
    if (at >= 0) text(c, String(at + 1), r.x + r.w - 10, y + 10, { align: 'r', color: PAL.ink, bold: true });
    hit(r.x, y, r.w, rowH - 4, () => {
      const p = [...S.party];
      if (at >= 0) { p[at] = p[d.slot]; }
      p[d.slot] = h.id;
      S.party = p.filter(Boolean).filter((v, k, arr) => arr.indexOf(v) === k).slice(0, 3); persist();
      play('equip', 0.6);
      G.close(); if (d.back) G.show('prep', d.back);
    });
  });
  endScroll(c);
};

// ---------- hjälten: värden, utrustning och förmågor ----------
const STATN = { hp: ['HP', 'HP'], mp: ['MP', 'MP'], atk: ['Attack', 'Anfall'], def: ['Defense', 'Försvar'], mag: ['Magic', 'Magi'], spd: ['Speed', 'Snabbhet'] };
const SLOTN = { w: ['Weapon', 'Vapen'], a: ['Armor', 'Rustning'], c: ['Charm', 'Smycke'] };
const STATN2 = { ...STATN, gold: ['Gold', 'Guld'], burst: ['Dawnburst', 'Dawnburst'] };
// «Anfall 12 → 18 (+6)», och för lyckoslanten och gryningsstenen «Guld +6 %»
function diffText(d) {
  const x = d.to - d.from, sg = x > 0 ? '+' : x < 0 ? '−' : '±', n = L(STATN2[d.st] || ['', '']);
  return d.st === 'gold' || d.st === 'burst' ? `${n} ${sg}${Math.abs(x)} %` : `${n} ${fmtN(d.from)} → ${fmtN(d.to)} (${sg}${Math.abs(x)})`;
}
// smedjans plan för «Köp det bästa åt alla»: det bästa föremålet per hjälte och plats som är en förbättring
function forgePlan() {
  const best = new Map();
  for (const id of forgeList()) { const b = bestUser(id); if (!b) continue; const k = b.h.id + ':' + itemSlot(id), o = best.get(k); if (!o || b.d.to - b.d.from > o.gain) best.set(k, { id, h: b.h, gain: b.d.to - b.d.from }); }
  const list = [...best.values()];
  return { list, cost: list.reduce((a, x) => a + itemPrice(x.id), 0) };
}
M.hero = (c) => {
  const h = heroById(G.mdata.id);
  if (!h) { G.close(); return; }
  if (h.isNew) { h.isNew = false; persist(); }
  const r = modal(c, W0(), Math.min(V.H - V.top - V.bot - 30, 440), `${h.name} · ${clsName(h.cls)}`, close);
  const sk = CLASSES[h.cls].skills, content = 250 + sk.length * 24 + 40;
  const off = scroll(c, 'hero', r.x - 4, r.y, r.w + 8, r.h, content);
  let y = r.y - off;
  // figuren
  fillRR(c, r.x, y, 84, 92, 8, 'rgba(60,30,60,0.12)');
  drawHero(c, h, r.x + 44, y + 84, 'idle', Math.floor(G.t * 2) % 2, { scale: 1.1 });
  const s = stats(h), sx = r.x + 92;
  text(c, lvLabel(h.lvl), sx, y + 2, { color: PAL.ink, bold: true, scale: 1.1 });
  meter(c, sx, y + 16, r.w - 92, 6, h.lvl >= MAX_LVL ? 1 : h.xp / xpNeed(h.lvl), 'lila');
  text(c, h.lvl >= MAX_LVL ? L(['Max level', 'Högsta nivå']) : `${fmtN(h.xp)} / ${fmtN(xpNeed(h.lvl))} XP`, sx, y + 25, { color: PAL.ink2, scale: 0.75 });
  ['hp', 'mp', 'atk', 'def', 'mag', 'spd'].forEach((k, i) => {
    const yy = y + 38 + Math.floor(i / 2) * 15, xx = sx + (i % 2) * ((r.w - 92) / 2);
    text(c, L(STATN[k]), xx, yy, { color: PAL.ink2, scale: 0.8 });
    text(c, fmtN(s[k]), xx + (r.w - 92) / 2 - 6, yy, { align: 'r', color: PAL.ink, bold: true, scale: 0.85 });
  });
  para(c, L(CLASSES[h.cls].trait), sx, y + 82, r.w - 92, { color: PAL.kri3, scale: 0.7 });
  y += 102;
  // utrustning
  text(c, L(['Gear', 'Utrustning']), r.x, y, { color: PAL.ink, bold: true });
  if (['w', 'a', 'c'].some((sl) => bestFor(h, sl)) || (!h.gear.c && S.inv.some((id) => /^(ring|pendant|boots|amulet|coin|dawnstone)\d$/.test(id)))) {
    button(c, r.x + r.w - 100, y - 7, 100, 24, L(['Best gear', 'Bästa utrustning']), () => { const n = autoEquip(h); if (n) { play('equip'); say1(L(['{0} put on new gear.', '{0} tog på ny utrustning.'], h.name)); } }, { kind: 'teal', small: true, icon: 'up' });
  }
  y += 20;
  ['w', 'a', 'c'].forEach((sl) => {
    const id = h.gear[sl];
    panel(c, r.x, y, r.w, 30, 'note');
    if (id) itemTile(c, id, r.x + 4, y + 4); else { fillRR(c, r.x + 4, y + 4, 22, 22, 4, 'rgba(60,30,60,0.15)'); icon(c, 'plus', r.x + 7, y + 7); }
    text(c, L(SLOTN[sl]), r.x + 32, y + 4, { color: PAL.ink2, scale: 0.75 });
    text(c, fit(id ? fullItemName(id) : L(['Empty', 'Tom']), r.w - 70, 0.95, true), r.x + 32, y + 15, { color: id ? PAL.ink : PAL.pap4, bold: true, scale: 0.95 });
    const bf = bestFor(h, sl), bd = bf && gearDiff(h, bf);
    if (bd) { const t = `+${bd.to - bd.from} ${L(STATN2[bd.st])}`; icon(c, 'up', r.x + r.w - 34 - textW(t, 0.75, true), y + 9, { size: 10 }); text(c, t, r.x + r.w - 22, y + 10, { align: 'r', color: PAL.gras4, scale: 0.75, bold: true }); }
    icon(c, 'back', r.x + r.w - 16, y + 8, { size: 12, alpha: 0.4 });
    G.rects['slot_' + sl] = { x: r.x, y, w: r.w, h: 30 }; hit(r.x, y, r.w, 30, () => { G.close(); G.show('gear', { id: h.id, slot: sl }); });
    y += 33;
  });
  y += 6;
  // förmågorna
  text(c, L(['Skills', 'Förmågor']), r.x, y, { color: PAL.ink, bold: true });
  y += 14;
  const B = BURSTS[h.cls];
  panel(c, r.x, y, r.w, 22, 'dawn');
  icon(c, 'sun', r.x + 4, y + 3);
  text(c, fit(`Dawnburst: ${L(B.n)}`, r.w - 26, 0.9, true), r.x + 24, y + 3, { color: PAL.ink, bold: true, scale: 0.9 });
  text(c, fit(L(B.d), r.w - 26, 0.72), r.x + 24, y + 13, { color: PAL.ink2, scale: 0.72 });
  y += 25;
  sk.forEach(([lv, id]) => {
    const S0 = SKILLS[id], has = h.lvl >= lv;
    panel(c, r.x, y, r.w, 22, has ? 'note' : 'night');
    icon(c, S0.el || (S0.kind === 'heal' ? 'heart' : S0.kind === 'buff' ? 'shield' : S0.kind === 'revive' ? 'feather' : 'attack'), r.x + 4, y + 3, { alpha: has ? 1 : 0.4 });
    text(c, fit(L(S0.n), r.w - 80, 0.9, true), r.x + 24, y + 3, { color: has ? PAL.ink : PAL.natt0, bold: true, scale: 0.9 });
    text(c, fit(L(S0.d || ['', '']), r.w - 30, 0.72), r.x + 24, y + 13, { color: has ? PAL.ink2 : PAL.natt0, scale: 0.72 });
    text(c, has ? `${S0.mp} MP` : lvLabel(lv), r.x + r.w - 5, y + 4, { align: 'r', color: has ? PAL.bla2 : PAL.gul1, scale: 0.8, bold: true });
    y += 24;
  });
  endScroll(c);
};
// byt föremål på en plats
M.gear = (c) => {
  const h = heroById(G.mdata.id), sl = G.mdata.slot;
  if (!h) { G.close(); return; }
  const back = () => { G.close(); G.show('hero', { id: h.id }); };
  const cur = h.gear[sl];
  const list = S.inv.filter((id) => { const ok = sl === 'w' ? /^(sword|mace|staff|daggers|bow|fists|lance)\d$/.test(id) : sl === 'a' ? /^(heavy|robe|light)\d$/.test(id) : /^(ring|pendant|boots|amulet|coin|dawnstone)\d$/.test(id); return ok; })
    .sort((a, b) => (canWear(h, b) - canWear(h, a)) || (+b.slice(-1) - +a.slice(-1)));
  const r = modal(c, W0(), FRAME + (cur ? 36 : 0) + (list.length ? list.length * 32 : 44) + 2, L(SLOTN[sl]), back);
  let y = r.y;
  if (cur) { panel(c, r.x, y, r.w, 32, 'gold'); itemTile(c, cur, r.x + 3, y + 3); text(c, fit(fullItemName(cur), r.w - 90, 0.95, true), r.x + 30, y + 4, { color: PAL.ink, bold: true, scale: 0.95 }); text(c, L(['Equipped', 'På']), r.x + 30, y + 15, { color: PAL.ink2, scale: 0.75 }); if (sl === 'c') button(c, r.x + r.w - 62, y + 4, 58, 24, L(['Take off', 'Ta av']), () => { unequip(h, 'c'); play('equip', 0.5); }, { kind: 'pap', small: true }); y += 36; }
  if (!list.length) { para(c, L(['Nothing in the bag for this slot. Win quests or visit the Forge in the keep.', 'Inget i packningen för den här platsen. Vinn uppdrag eller gå till smedjan i borgen.']), r.x, y + 10, r.w, { color: PAL.ink2, align: 'c' }); return; }
  const rowH = 32, off = scroll(c, 'gear', r.x - 2, y, r.w + 4, r.y + r.h - y, list.length * rowH);
  list.forEach((id, i) => {
    const yy = y + i * rowH - off, ok = canWear(h, id), d = ok && gearDiff(h, id), better = d ? d.to > d.from : false;
    panel(c, r.x, yy, r.w, rowH - 3, ok ? 'note' : 'night');
    c.save(); if (ok && !better) c.globalAlpha = 0.6;
    itemTile(c, id, r.x + 3, yy + 3.5);
    text(c, fit(fullItemName(id), r.w - 128, 0.9, true), r.x + 30, yy + 4, { color: ok ? PAL.ink : PAL.natt0, bold: true, scale: 0.9 });
    text(c, fit(d ? diffText(d) : L(['Another class', 'En annan klass']), r.w - 128, 0.75, true), r.x + 30, yy + 16, { color: ok ? (better ? PAL.gras4 : PAL.ink2) : PAL.natt0, scale: 0.75, bold: better });
    c.restore();
    button(c, r.x + r.w - 96, yy + 2.5, 44, 24, fmtN(sellPrice(id)), () => { if (sellItem(id)) { play('coins', 0.6); say1(L(['Sold for {0} gold.', 'Såld för {0} guld.'], sellPrice(id))); } }, { kind: 'pap', small: true, icon: 'coin' });
    if (ok) { button(c, r.x + r.w - 48, yy + 2.5, 48, 24, L(['Wear', 'Ta på']), () => { if (equip(h, id)) { play('equip'); back(); } }, { kind: better ? 'go' : 'teal', small: true }); G.rects['wear' + i] = { x: r.x + r.w - 48, y: yy + 2.5, w: 48, h: 24 }; }
  });
  endScroll(c);
};

// ---------- byggnaderna ----------
const BEFFECT = {
  treasury: (lv) => L(['{0} gold an hour, holds {1} hours', '{0} guld i timmen, rymmer {1} timmar'], BUILDINGS.treasury.rate[lv - 1] * (owns('treasury') ? 2 : 1), BUILDINGS.treasury.cap[lv - 1] * (owns('treasury') ? 2 : 1)),
  forge: (lv) => L(['Sells gear up to {0}', 'Säljer utrustning upp till {0}'], L(['tier {0}', 'nivå {0}'], lv)),
  chapel: (lv) => L(['{0} potions and {1} ethers in every battle', '{0} drycker och {1} etrar i varje strid'], BUILDINGS.chapel.pot[lv - 1], BUILDINGS.chapel.eth[lv - 1]),
  yard: (lv) => L(['{0} XP an hour for heroes below your best', '{0} XP i timmen åt hjältar under din bästa'], BUILDINGS.yard.xp[lv - 1]),
};
M.building = (c) => {
  const k = G.mdata.k, B0 = BUILDINGS[k], lv = bLvl(k), cost = upCost(k), dh = paraH(L(B0.d), innerW(W0()), 0.9) + 4;
  const r = modal(c, W0(), FRAME + 70 + dh + 31 + (k === 'treasury' || k === 'forge' ? 26 : 0) + (cost != null ? 28 : 0) + 2, L(B0.n), close);
  fillRR(c, r.x, r.y, r.w, 64, 8, 'rgba(60,30,60,0.1)');
  building(c, k, r.x + r.w / 2, r.y + 58, lv);
  pill(c, r.x + 4, r.y + 4, lvLabel(lv), PAL.natt2, PAL.gul0);
  let y = r.y + 70;
  para(c, L(B0.d), r.x, y, r.w, { color: PAL.ink2, align: 'c', scale: 0.9 }); y += dh;
  text(c, L(['Now: {0}', 'Nu: {0}'], BEFFECT[k](lv)), r.x + r.w / 2, y, { align: 'c', color: PAL.ink, scale: 0.85, bold: true }); y += 13;
  if (cost != null) { text(c, L(['Next: {0}', 'Nästa: {0}'], BEFFECT[k](lv + 1)), r.x + r.w / 2, y, { align: 'c', color: PAL.gras4, scale: 0.85, bold: true }); }
  else text(c, L(['Highest level!', 'Högsta nivån!']), r.x + r.w / 2, y, { align: 'c', color: PAL.gras4, scale: 0.85, bold: true });
  y += 18;
  if (k === 'treasury') { const ta = treasuryAmount(); button(c, r.x + 10, y, r.w - 20, 24, ta ? L(['Collect {0} gold', 'Hämta {0} guld'], fmtN(ta)) : L(['Full in {0}', 'Full om {0}'], fmtTime(treasuryCap() - Math.min(treasuryCap(), Date.now() - S.treasuryT))), () => { const g = collectTreasury(); if (g) { play('coins'); say1(L(['+{0} gold from the Treasury', '+{0} guld från skattkammaren'], fmtN(g))); } }, { kind: 'gold', icon: 'coin', disabled: !ta }); y += 26; }
  if (k === 'forge') { button(c, r.x + 10, y, r.w - 20, 24, L(['Open the Forge', 'Öppna smedjan']), () => { G.close(); G.show('forge'); }, { kind: 'teal', icon: 'forge' }); G.rects.openforge = { x: r.x + 10, y, w: r.w - 20, h: 24 }; y += 26; }
  if (cost != null) {
    button(c, r.x + 10, r.y + r.h - 26, r.w - 20, 24, L(['Upgrade', 'Bygg ut']) + '  ' + fmtN(cost), () => { if (upgrade(k)) { play('levelup'); say1(L(['{0} is now level {1}!', '{0} är nu nivå {1}!'], L(B0.n), bLvl(k))); G.st8('bygg_' + k + '_' + bLvl(k)); } }, { kind: 'go', icon: 'hammer', disabled: S.gold < cost, onDisabled: () => say1(L(['Not enough gold. Win quests and collect the Treasury.', 'Inte tillräckligt med guld. Vinn uppdrag och töm skattkammaren.']), 'bad') });
  }
  void treasuryRate;
};
// smedjan: dagens varor
M.forge = (c) => {
  const list = forgeList(), rowH = 38, plan = forgePlan(), intro = L(['New wares every day. Level up the Forge for better ones.', 'Nya varor varje dag. Bygg ut smedjan för bättre.']);
  const ih = paraH(intro, innerW(W0()), 0.85) + 6;
  const r = modal(c, W0(), FRAME + ih + Math.max(1, list.length) * rowH + (plan.list.length > 1 ? 28 : 0) + 2, L(['The Forge', 'Smedjan']), close);
  para(c, intro, r.x, r.y, r.w, { color: PAL.ink2, align: 'c', scale: 0.85 });
  const y0 = r.y + ih;
  const buy = (id, h) => {
    if (!buyItem(id)) return false;
    // den som har mest nytta tar på sig det direkt
    if (h && equip(h, id)) say1(L(['{0} put on {1}.', '{0} tog på {1}.'], h.name, fullItemName(id)));
    else say1(L(['In the bag.', 'I packningen.']));
    G.st8('smedja_kop'); return true;
  };
  list.forEach((id, i) => {
    const y = y0 + i * rowH, who = S.heroes.filter((h) => canWear(h, id)), b = bestUser(id);
    c.save(); if (!b) c.globalAlpha = 0.55;
    panel(c, r.x, y, r.w, rowH - 4, 'note');
    itemTile(c, id, r.x + 4, y + 6);
    text(c, fit(fullItemName(id), r.w - 106, 0.95, true), r.x + 32, y + 4, { color: PAL.ink, bold: true, scale: 0.95 });
    const line2 = b ? `${b.h.name} · ${diffText(b.d)}` : who.length ? L(['Worse than what they have', 'Sämre än det de har']) : L(['Nobody can use it yet', 'Ingen kan använda den än']);
    text(c, fit(line2, r.w - 106, 0.75, !!b), r.x + 32, y + 18, { color: b ? PAL.gras4 : PAL.ink2, scale: 0.75, bold: !!b });
    c.restore();
    const p = itemPrice(id);
    button(c, r.x + r.w - 70, y + 5, 66, 24, fmtN(p), () => { if (buy(id, b?.h)) play(b ? 'equip' : 'coins'); }, { kind: b ? 'go' : 'gold', icon: 'coin', disabled: S.gold < p, onDisabled: () => say1(L(['Not enough gold.', 'Inte tillräckligt med guld.']), 'bad') });
    G.rects['forge' + i] = { x: r.x + r.w - 70, y: y + 5, w: 66, h: 24 };
  });
  if (!list.length) text(c, L(['Sold out until tomorrow.', 'Slutsålt till i morgon.']), r.x + r.w / 2, y0 + 20, { align: 'c', color: PAL.ink2 });
  // köp allt som gör någon bättre, och ta på det direkt
  if (plan.list.length > 1) {
    const by = r.y + r.h - 26;
    button(c, r.x + 4, by, r.w - 8, 24, `${L(['Buy the best for everyone', 'Köp det bästa åt alla'])} · ${fmtN(plan.cost)}`, () => {
      let n = 0; for (const x of plan.list) { const it = itemPrice(x.id); if (S.gold < it) break; if (buyItem(x.id) && equip(x.h, x.id)) n++; }
      if (n) { play('equip'); say1(L(['{0} heroes got new gear.', '{0} hjältar fick ny utrustning.'], n)); G.st8('smedja_alla'); }
    }, { kind: 'go', icon: 'forge', disabled: S.gold < plan.cost, onDisabled: () => say1(L(['Not enough gold for everything. Buy one at a time.', 'Inte tillräckligt med guld för allt. Köp ett i taget.']), 'bad') });
    G.rects.forge_all = { x: r.x + 4, y: by, w: r.w - 8, h: 24 };
  }
};

// ---------- segern ----------
M.result = (c) => {
  const R0 = BT.result;
  if (!R0) { G.close(); return; }
  const res = R0.r, q = R0.q;
  const mh = 236 + (res.items.length ? 22 : 0) + (res.newHero ? 30 : 0);
  const r = modal(c, W0(), mh, L(['Victory!', 'Seger!']), null, 'dawn');
  const age = G.t - (G.mdata?.t0 ?? G.t);
  if (G.mdata && G.mdata.t0 == null) G.mdata.t0 = G.t;
  let y = r.y + 2;
  // stjärnorna poppar fram en i taget
  for (let i = 0; i < 3; i++) { const on = i < R0.stars, a = Math.min(1, Math.max(0, (age - 0.25 * i) * 4)), sz = 26 * (on ? 0.7 + 0.3 * a + (a < 1 ? 0.2 * Math.sin(a * Math.PI) : 0) : 0.8); icon(c, on && a > 0 ? 'star' : 'starOff', r.x + r.w / 2 - 44 + i * 30 + (26 - sz) / 2, y + (26 - sz) / 2, { size: Math.round(sz) }); }
  y += 30;
  const notes = [L(['Victory', 'Seger']), R0.anyKO ? L(['Someone fell', 'Någon föll']) : L(['Nobody fell', 'Ingen föll']), R0.turns <= R0.par ? L(['Fast: {0} turns', 'Snabbt: {0} turer'], R0.turns) : L(['{0} turns (3★ at {1})', '{0} turer (3★ vid {1})'], R0.turns, R0.par)];
  notes.forEach((n, i) => text(c, n, r.x + r.w / 2, y + i * 11, { align: 'c', color: i === 1 && R0.anyKO ? PAL.ink2 : i === 2 && R0.turns > R0.par ? PAL.ink2 : PAL.gras4, scale: 0.8 }));
  y += 38;
  panel(c, r.x, y, r.w, 22, 'note');
  icon(c, 'coin', r.x + 6, y + 3); text(c, '+' + fmtN(res.gold), r.x + 24, y + 6, { color: PAL.ink, bold: true });
  icon(c, 'xp', r.x + r.w / 2 + 4, y + 3); text(c, '+' + fmtN(res.xp) + ' XP', r.x + r.w / 2 + 22, y + 6, { color: PAL.ink, bold: true });
  y += 28;
  // nivåer
  const party = BT.B ? BT.B.heroes.map((u) => heroById(u.id)).filter(Boolean) : [];
  const sw = r.w / Math.max(1, party.length);
  party.forEach((h, k) => {
    const up = res.ups.find((u) => u.id === h.id), px = r.x + k * sw;
    drawHero(c, h, px + sw / 2, y + 44, up ? 'victory' : 'idle', Math.floor(G.t * 3) % 2, { scale: 0.55 });
    if (up) pill(c, px + sw / 2 - 18, y - 2, L(['Lv {0}!', 'Nv {0}!'], up.to), PAL.lila2, PAL.vit);
    meter(c, px + 6, y + 48, sw - 12, 4, h.lvl >= MAX_LVL ? 1 : h.xp / xpNeed(h.lvl), 'lila');
  });
  y += 58;
  // byte
  if (res.items.length) {
    text(c, L(['Loot', 'Byte']), r.x, y, { color: PAL.ink, bold: true, scale: 0.9 });
    res.items.slice(0, 4).forEach((id, i) => { itemTile(c, id, r.x + 34 + i * 26, y - 5); });
    if (res.items.length) text(c, fit(fullItemName(res.items[0]), r.w - 140, 0.75), r.x + 34 + Math.min(4, res.items.length) * 26 + 2, y, { color: PAL.ink2, scale: 0.75 });
    y += 22;
  }
  if (res.newHero) { const h = heroById(res.newHero); if (h) { panel(c, r.x, y, r.w, 26, 'gold'); heroPortrait(c, h, r.x + 4, y + 3, 20); text(c, fit(L(['{0} the {1} joins your keep!', '{0} ({1}) flyttar in i borgen!'], h.name, clsName(h.cls)), r.w - 32, 0.9, true), r.x + 28, y + 8, { color: PAL.ink, bold: true, scale: 0.9 }); y += 30; } }
  // knappar: vidare till nästa uppdrag (kort väg) eller tillbaka till borgen
  const ns = nextStory(), by = r.y + r.h - 26;
  const home = () => { endBattle(); G.close(); G.go('keep'); G.afterWin?.(R0); };
  if (q.kind === 'story' && ns && !(ns.r === q.r && ns.i === q.i)) {
    const bw = (r.w - 6) / 2;
    button(c, r.x, by, bw, 24, L(['Keep', 'Borgen']), home, { kind: 'night', icon: 'keep' });
    G.rects.home = { x: r.x, y: by, w: bw, h: 24 };
    button(c, r.x + bw + 6, by, bw, 24, L(['Next quest', 'Nästa uppdrag']), () => { endBattle(); G.close(); G.go('keep'); G.afterWin?.(R0); G.show('prep', { q: storyQuest(ns.r, ns.i) }); }, { kind: 'go', icon: 'play' });
    G.rects.next = { x: r.x + bw + 6, y: by, w: bw, h: 24 };
  } else { button(c, r.x + 20, by, r.w - 40, 24, L(['Back to the keep', 'Tillbaka till borgen']), home, { kind: 'go', icon: 'keep' }); G.rects.home = { x: r.x + 20, y: by, w: r.w - 40, h: 24 }; }
};
// ---------- nederlaget ----------
M.defeat = (c) => {
  const r = modal(c, W0(), 250, L(['The party fell', 'Gruppen föll']), null, 'night');
  para(c, L(['A Dawn Feather wakes the whole party with full health, and the battle goes on.', 'En gryningsfjäder väcker hela gruppen med full hälsa, och striden fortsätter.']), r.x, r.y + 4, r.w, { color: PAL.pap0, align: 'c' });
  icon(c, 'feather', r.x + r.w / 2 - 14, r.y + 34, { size: 28 });
  text(c, L(['You have {0}', 'Du har {0}'], S.feathers | 0), r.x + r.w / 2, r.y + 66, { align: 'c', color: PAL.ros0, bold: true });
  let y = r.y + 84;
  if ((S.feathers | 0) > 0) button(c, r.x + 10, y, r.w - 20, 24, L(['Use a Dawn Feather', 'Använd en gryningsfjäder']), () => { if (continueWithFeather()) { G.close(); play('revive'); } }, { kind: 'go', icon: 'feather' });
  else button(c, r.x + 10, y, r.w - 20, 24, `${productName('feathers')}  ${priceText('feathers')}`, async () => { const res = await doBuy('feathers'); if (res === 'ok' && continueWithFeather()) { G.close(); play('revive'); } }, { kind: 'go', icon: 'feather' });
  y += 30;
  para(c, L(['Or go home and keep half the XP. Tip: level up, buy gear at the Forge and hit the weak spots.', 'Eller gå hem och behåll halva erfarenheten. Tips: höj nivån, köp utrustning i smedjan och träffa de svaga punkterna.']), r.x, y, r.w, { color: PAL.natt0, align: 'c', scale: 0.85 });
  button(c, r.x + 30, r.y + r.h - 25, r.w - 60, 24, L(['Go home', 'Gå hem']), () => { const res = retreat(); endBattle(); G.close(); G.go('keep'); if (res?.xp) say1(L(['The heroes got {0} XP from the fight.', 'Hjältarna fick {0} XP från striden.'], res.xp)); }, { kind: 'pap', icon: 'back' });
};
// ---------- paus under striden ----------
M.pause = (c) => {
  const auto = canAuto(), r = modal(c, W0() - 20, FRAME + 2 + 30 + (auto ? 56 : 22) + 24 + 10 + 24 + 2, L(['Paused', 'Paus']), close, 'night');
  let y = r.y + 2;
  button(c, r.x, y, r.w, 24, L(['Continue', 'Fortsätt']), close, { kind: 'go', icon: 'play' }); y += 30;
  if (auto) { button(c, r.x, y, r.w, 24, BT.auto ? L(['Auto battle: on', 'Automatisk strid: på']) : L(['Auto battle: off', 'Automatisk strid: av']), () => setAuto(!BT.auto), { kind: BT.auto ? 'teal' : 'night', icon: 'auto' }); y += 28; button(c, r.x, y, r.w, 24, BT.fast ? L(['Speed: ×2', 'Fart: ×2']) : L(['Speed: ×1', 'Fart: ×1']), () => setFast(!BT.fast), { kind: BT.fast ? 'teal' : 'night', icon: 'fast' }); y += 28; }
  else { para(c, L(['Auto and ×2 open when you have won the quest once.', 'Auto och ×2 öppnas när du har vunnit uppdraget en gång.']), r.x, y + 1, r.w, { align: 'c', color: PAL.natt0, scale: 0.75 }); y += 22; }
  const bw = (r.w - 6) / 2;
  button(c, r.x, y, bw, 24, musicOn() ? L(['Music on', 'Musik på']) : L(['Music off', 'Musik av']), () => setMusic(!musicOn()), { kind: 'night', icon: 'music', small: true });
  button(c, r.x + bw + 6, y, bw, 24, soundOn() ? L(['Sound on', 'Ljud på']) : L(['Sound off', 'Ljud av']), () => setSfx(!soundOn()), { kind: 'night', icon: 'sound', small: true });
  button(c, r.x + 20, r.y + r.h - 25, r.w - 40, 24, L(['Retreat', 'Retirera']), () => { const res = retreat(); endBattle(); G.close(); G.go('keep'); if (res?.xp) say1(L(['The heroes got {0} XP from the fight.', 'Hjältarna fick {0} XP från striden.'], res.xp)); }, { kind: 'red', icon: 'back' });
};

// ---------- dagens gåva: sju kort, en missad dag tar inte bort något ----------
M.gift = (c) => {
  const d = G.mdata || {}, sn = streakNow(), iw = innerW(W0());
  const msg = sn >= 2 ? L(['{0} days in a row: +{1}% gold on the gift!', '{0} dagar i rad: +{1} % guld på gåvan!'], sn, Math.min(100, sn * 10)) : L(['A new card every day. Miss a day and you just continue where you were.', 'Ett nytt kort varje dag. Missar du en dag fortsätter du bara där du var.']);
  const got = d.res ? [d.res.gold ? `+${fmtN(d.res.gold + d.res.bonus)} ${L(['gold', 'guld'])}` : '', d.res.feather ? L(['+{0} Dawn Feather', '+{0} gryningsfjäder'], d.res.feather) : '', ...(d.res.items || []).map(fullItemName)].filter(Boolean).join(' · ') : '';
  const mh = paraH(msg, iw, 0.85), gh = got ? paraH(got, iw, 1, true) + 6 : 0;
  const r = modal(c, W0(), FRAME + 70 + mh + 8 + gh + 24 + 6, L(['Daily gift', 'Dagens gåva']), close, 'dawn');
  const day = d.res ? (S.gift.i - 1) % 7 : S.gift.i % 7, cw = (r.w - 12) / 7;
  GIFTS.forEach((g, i) => {
    const x = r.x + i * (cw + 2), y = r.y + 8, taken = i < day || (d.res && i === day);
    panel(c, x, y, cw, 54, i === day ? 'gold' : taken ? 'night' : 'note', 4);
    text(c, String(i + 1), x + cw / 2, y + 3, { align: 'c', color: taken ? PAL.natt0 : PAL.ink2, scale: 0.75, bold: true });
    icon(c, g.chest ? 'chest' : g.feather ? 'feather' : 'coin', x + cw / 2 - 8, y + 15, { alpha: taken && i !== day ? 0.5 : 1 });
    text(c, g.gold ? String(g.gold) : `×${g.feather || g.chest}`, x + cw / 2, y + 37, { align: 'c', color: taken ? PAL.natt0 : PAL.ink, scale: 0.72, bold: true });
    if (taken && i !== day) icon(c, 'check', x + cw / 2 - 6, y + 40, { size: 12 });
  });
  para(c, msg, r.x, r.y + 70, r.w, { color: PAL.ink2, align: 'c', scale: 0.85 });
  if (d.res) {
    para(c, got, r.x, r.y + 70 + mh + 6, r.w, { align: 'c', color: PAL.gras4, bold: true });
    button(c, r.x + 30, r.y + r.h - 25, r.w - 60, 24, L(['Thank you!', 'Tack!']), close, { kind: 'go' });
  } else button(c, r.x + 30, r.y + r.h - 25, r.w - 60, 24, giftReady() ? L(['Open the gift', 'Öppna gåvan']) : L(['Come back tomorrow', 'Kom tillbaka i morgon']), () => { const res = takeGift(); if (res) { play('coins'); d.res = res; G.mdata = d; G.st8('gava'); G.st8('gava_dag' + ((S.gift.i - 1) % 7 + 1)); } else G.close(); }, { kind: 'go', icon: 'gift', disabled: !giftReady() && !d.res, onDisabled: close });
};
// ---------- dagens uppgifter ----------
M.daily = (c) => {
  const list = dailyList(), d = S.daily;
  const r = modal(c, W0(), 238, L(['Daily tasks', 'Dagens uppgifter']), close);
  para(c, L(['Three new tasks every day: {0} gold each, and {1} more for all three.', 'Tre nya uppgifter varje dag: {0} guld var, och {1} till för alla tre.'], DAILY_GOLD, DAILY_BONUS), r.x, r.y + 2, r.w, { color: PAL.ink2, align: 'c', scale: 0.85 });
  list.forEach((k, i) => {
    const y = r.y + 30 + i * 40, done = d.done.includes(k), n = DAILY[k].n, pr = Math.min(n, d.prog[k] | 0);
    panel(c, r.x, y, r.w, 36, done ? 'teal' : 'note');
    icon(c, done ? 'check' : 'tasks', r.x + 4, y + 4);
    text(c, fit(L(DAILY[k].t), r.w - 70, 0.95, true), r.x + 24, y + 5, { color: PAL.ink, bold: true, scale: 0.95 });
    meter(c, r.x + 24, y + 21, r.w - 90, 6, pr / n, done ? 'gras' : 'gul');
    text(c, `${pr}/${n}`, r.x + r.w - 62, y + 20, { color: PAL.ink2, scale: 0.85 });
    icon(c, 'coin', r.x + r.w - 40, y + 10, { size: 13 }); text(c, String(DAILY_GOLD), r.x + r.w - 6, y + 13, { align: 'r', color: PAL.ink, scale: 0.85 });
  });
  text(c, d.bonus ? L(['All three done today. See you tomorrow!', 'Alla tre klara i dag. Vi ses i morgon!']) : L(['New tasks at midnight.', 'Nya uppgifter vid midnatt.']), r.x + r.w / 2, r.y + 154, { align: 'c', color: d.bonus ? PAL.gras4 : PAL.ink2, scale: 0.85 });
  button(c, r.x + 30, r.y + r.h - 25, r.w - 60, 24, 'OK', close, { kind: 'go' });
};
// ---------- belöningsruta ----------
M.reward = (c) => {
  const d = G.mdata;
  const r = modal(c, W0() - 20, 160, d.title, close, 'dawn');
  icon(c, d.icon || 'star', r.x + r.w / 2 - 12, r.y + 2, { size: 24 });
  para(c, d.body, r.x, r.y + 32, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 30, r.y + r.h - 25, r.w - 60, 24, L(['Hooray!', 'Hurra!']), close, { kind: 'go' });
};
// ---------- erbjudanden ----------
function offerBox(c, k, title, body, onNo) {
  const r = modal(c, W0() - 10, FRAME + 54 + paraH(body, innerW(W0() - 10)) + 10 + 54 + 2, title, () => { close(); onNo?.(); }, 'dawn');
  fillRR(c, r.x + r.w / 2 - 22, r.y + 2, 44, 44, 10, PAL.kontur); rr(c, r.x + r.w / 2 - 21, r.y + 3, 42, 42, 9); c.fillStyle = vgrad(c, r.y + 3, r.y + 45, [PAL.natt1, PAL.natt3]); c.fill();
  icon(c, SHOP_ICON[k] || 'star', r.x + r.w / 2 - 14, r.y + 10, { size: 28 });
  para(c, body, r.x, r.y + 54, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 10, r.y + r.h - 54, r.w - 20, 24, priceText(k), async () => { const res = await doBuy(k); if (res === 'ok') G.close(); }, { kind: 'go' });
  G.rects.offerbuy = { x: r.x + 10, y: r.y + r.h - 54, w: r.w - 20, h: 24 };
  button(c, r.x + 40, r.y + r.h - 25, r.w - 80, 24, L(['Not now', 'Inte nu']), () => { close(); onNo?.(); }, { kind: 'pap' });
  return r;
}
M.offer = (c) => {
  offerBox(c, 'starter', productName('starter'), L(['Well fought! {0} Only for the next {1}.', 'Bra kämpat! {0} Bara de närmaste {1}.'], productDesc('starter'), fmtTime(offerLeft())));
};
M.feathers = (c) => { offerBox(c, 'feathers', L(['Dawn Feathers', 'Gryningsfjädrar']), L(['You have {0}. {1}', 'Du har {0}. {1}'], S.feathers | 0, productDesc('feathers'))); };

// ---------- notisfrågan (spelets egen ruta före Apples) ----------
M.notis = (c) => {
  const r = modal(c, W0() - 20, 190, L(['First victory!', 'Första segern!']), () => { declineAsk(); close(); }, 'dawn');
  icon(c, 'bell', r.x + r.w / 2 - 12, r.y + 2, { size: 24 });
  para(c, L(['Want a note when the Treasury is full and when your daily gift is waiting?', 'Vill du få en notis när skattkammaren är full och när dagens gåva väntar?']), r.x, r.y + 32, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 10, r.y + r.h - 54, r.w - 20, 24, L(['Yes, tell me', 'Ja, säg till']), () => { askOnce(); close(); }, { kind: 'go' }); G.rects.notis_ja = { x: r.x + 10, y: r.y + r.h - 54, w: r.w - 20, h: 24 };
  button(c, r.x + 40, r.y + r.h - 25, r.w - 80, 24, L(['Not now', 'Inte nu']), () => { declineAsk(); close(); }, { kind: 'pap' });
};

// ---------- Mer: inställningar ----------
export function openUrl(u) { try { const B = window.Capacitor?.Plugins?.Browser; if (B?.open) B.open({ url: u }); else window.open(u, '_blank'); } catch { location.href = u; } }
M.more = (c) => {
  const rows = [
    [musicOn() ? L(['Music: on', 'Musik: på']) : L(['Music: off', 'Musik: av']), 'music', () => setMusic(!musicOn()), 'teal'],
    [soundOn() ? L(['Sounds: on', 'Ljud: på']) : L(['Sounds: off', 'Ljud: av']), 'sound', () => setSfx(!soundOn()), 'teal'],
    [notisOn() ? L(['Notifications: on', 'Notiser: på']) : L(['Notifications: off', 'Notiser: av']), 'bell', () => setNotis(!notisOn()), 'teal'],
    [`${L(['Language', 'Språk'])}: ${langName(LANG)}`, 'globe', () => { G.close(); G.show('lang'); }, 'teal'],
    [L(['How to play', 'Så spelar du']), 'book', () => { G.guideStep = 0; G.close(); G.show('howto'); }, 'pap'],
    [L(['Play the guide again', 'Spela guiden igen']), 'play', () => { S.seen.guide = 0; persist(); G.close(); G.go('keep'); }, 'pap'],
    [L(['More games from 8bitcat', 'Fler spel från 8bitcat']), 'star', () => { G.close(); G.show('flerspel'); }, 'pap'],
    [L(['Restore purchases', 'Återställ köp']), 'bag', doRestore, 'pap'],
    [L(['Rate Dawnkeep Heroes', 'Betygsätt Dawnkeep Heroes']), 'heart', () => openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`), 'pap'],
    [L(['Privacy', 'Integritet']), 'lock', () => openUrl(WEB + 'privacy.html'), 'pap'],
    [L(['Support', 'Hjälp']), 'quest', () => openUrl(WEB + 'support.html'), 'pap'],
  ];
  const r = modal(c, W0() - 10, FRAME + 2 + rows.length * 28 + 14, L(['Settings', 'Inställningar']), close);
  rows.forEach(([lab, ic, fn, k], i) => { button(c, r.x, r.y + 2 + i * 28, r.w, 24, lab, fn, { kind: k, icon: ic }); G.rects['row_' + ic] = { x: r.x, y: r.y + 2 + i * 28, w: r.w, h: 24 }; });
  text(c, `Dawnkeep Heroes ${VERSION}${G.appinfo ? ' · ' + G.appinfo : ''}`, r.x + r.w / 2, r.y + r.h - 8, { align: 'c', color: PAL.pap4, scale: 0.75 });
};
M.lang = (c) => {
  const r = modal(c, W0() - 20, FRAME + 2 + Math.ceil(LANGS.length / 2) * 27 + 2, L(['Language', 'Språk']), close);
  const cw = (r.w - 4) / 2;
  LANGS.forEach(([id, name], i) => button(c, r.x + (i % 2) * (cw + 4), r.y + 2 + Math.floor(i / 2) * 27, cw, 24, name, () => { if (id !== LANG) setLang(id); else G.close(); }, { kind: id === LANG ? 'go' : 'pap', small: true }));
};
// ---------- så spelar du (sidor, öppnas från inställningarna) ----------
const HOWTO = [
  ['keep', ['Your keep', 'Din borg'], ['The KEEP tab shows the next story quest. Tap Fight!, check the monsters and your party, then Fight! again.', 'Fliken BORGEN visar nästa berättelseuppdrag. Tryck på Strid!, titta på monstren och gruppen, och sedan Strid! igen.']],
  ['clock', ['Turn order', 'Turordning'], ['The portraits at the top show who acts next. Fast heroes act more often.', 'Porträtten överst visar vem som agerar härnäst. Snabba hjältar agerar oftare.']],
  ['wand', ['Weak spots', 'Svaga punkter'], ['Every monster has a weak spot. Gold skills hit it for double damage: WEAK!', 'Varje monster har en svag punkt. Gula förmågor träffar den med dubbel skada: SVAG!']],
  ['sun', ['Dawnburst', 'Dawnburst'], ['The sun meter fills when you hit and get hit. When it glows, tap DAWNBURST for the hero’s great attack.', 'Solmätaren fylls när du slår och blir slagen. När den lyser, tryck på DAWNBURST för hjältens stora anfall.']],
  ['armor', ['Gear and levels', 'Utrustning och nivåer'], ['In HEROES you put on weapons, armor and charms. The Forge in the keep sells new gear every day.', 'Under HJÄLTAR tar du på vapen, rustning och smycken. Smedjan i borgen säljer ny utrustning varje dag.']],
  ['hammer', ['Build the keep', 'Bygg borgen'], ['Tap a building to upgrade it. The Treasury earns gold while you are away, and the Training Yard trains the others.', 'Tryck på en byggnad för att bygga ut den. Skattkammaren tjänar guld medan du är borta, och övningsgården tränar de andra.']],
];
M.howto = (c) => {
  const n = HOWTO.length, i = Math.max(0, Math.min(n - 1, G.guideStep | 0)), [ic, t, body] = HOWTO[i];
  const r = modal(c, W0() - 10, 210, L(t), close);
  icon(c, ic, r.x + r.w / 2 - 12, r.y + 2, { size: 24 });
  para(c, L(body), r.x, r.y + 34, r.w, { color: PAL.ink, align: 'c' });
  for (let k = 0; k < n; k++) fillRR(c, r.x + r.w / 2 - n * 5 + k * 10, r.y + r.h - 34, 6, 4, 2, k === i ? PAL.glod1 : PAL.pap3);
  const bw = (r.w - 8) / 2, by = r.y + r.h - 25;
  if (i > 0) button(c, r.x, by, bw, 24, L(['Back', 'Tillbaka']), () => { G.guideStep = i - 1; }, { kind: 'pap' });
  button(c, r.x + bw + 8, by, bw, 24, i < n - 1 ? L(['Next', 'Nästa']) : L(['Done', 'Klar']), () => { if (i < n - 1) G.guideStep = i + 1; else G.close(); }, { kind: 'go' });
};
// ---------- fler spel från 8bitcat ----------
M.flerspel = (c) => {
  loadMore();
  const r = modal(c, W0(), 340, L(['More games', 'Fler spel']), close);
  const list = moreGames();
  const off = scroll(c, 'flerspel', r.x - 2, r.y, r.w + 4, r.h, list.length * 32);
  list.forEach((g, i) => {
    const y = r.y + i * 32 - off;
    panel(c, r.x, y, r.w, 29, 'note');
    const im = moreIcon(g);
    if (im) c.drawImage(im, r.x + 3, y + 3, 23, 23); else rect(c, r.x + 3, y + 3, 23, 23, PAL.pap3);
    text(c, fit(g.namn, r.w - 40, 1, true), r.x + 32, y + 9, { color: PAL.ink, bold: true });
    hit(r.x, y, r.w, 29, () => openStore(g));
  });
  endScroll(c);
};

// ---------- guiden första gången (grundregel 1c) ----------
// Varje steg pekar på en riktig knapp. Resten av skärmen tonas ner och tar inte emot tryck; guiden går vidare först
// när spelaren trycker på just den knappen. «Hoppa över» finns alltid, och inställningarna kan spela den igen.
//   0 Strid! i borgen → 1 Strid! i förberedelsen → 2 Anfall → 3 tryck på ett monster → 4 Förmågor → 5 en förmåga → klar
const TIPS = [
  { step: 0, where: 'fight', screen: 'keep', text: ['Monsters in the well! Tap Fight! to take the first quest.', 'Monster i brunnen! Tryck på Strid! för att ta första uppdraget.'] },
  { step: 1, where: 'go', modal: 'prep', text: ['Your three heroes are ready. Tap Fight!', 'Dina tre hjältar är redo. Tryck på Strid!'] },
  { step: 2, where: 'cmd_attack', screen: 'battle', adv: () => BT.menu === 'target', when: () => BT.menu === 'main' && BT.phase === 'menu', text: ['Your turn! Tap Attack.', 'Din tur! Tryck på Anfall.'] },
  { step: 3, where: 'foe0', screen: 'battle', when: () => BT.menu === 'target' && BT.phase === 'menu', text: ['Now tap a monster.', 'Tryck nu på ett monster.'], alt: 'foe1' },
  { step: 4, where: 'cmd_skills', screen: 'battle', when: () => BT.menu === 'main' && BT.phase === 'menu' && BT.actor?.cls === 'mage', text: ['Pell the mage knows magic. Tap Skills.', 'Magikern Pell kan magi. Tryck på Förmågor.'] },
  { step: 5, where: 'skill_fire', screen: 'battle', when: () => BT.menu === 'skills' && BT.phase === 'menu', text: ['Gold skills hit a weak spot for double damage. Tap Fire!', 'Gula förmågor träffar en svag punkt med dubbel skada. Tryck på Eld!'] },
];
export const GUIDE_DONE = 6;
export function drawTips(c) {
  const g = S.seen.guide | 0;
  if (g >= 99) return;
  const tip = TIPS.find((t) => t.step === g);
  if (!tip) return;
  if (tip.modal ? G.modal !== tip.modal : (G.modal || G.screen !== tip.screen)) return;
  if (tip.adv?.()) { tipStep(tip.step + 1); return; }
  if (tip.when && !tip.when()) return;
  const R2 = G.rects[tip.where] || (tip.alt && G.rects[tip.alt]);
  if (!R2) return;
  const tx = R2.x - 3, ty = R2.y - 3, tw = R2.w + 6, th = R2.h + 6;
  c.save(); c.fillStyle = 'rgba(16,10,34,0.66)';
  c.fillRect(0, 0, V.W, ty); c.fillRect(0, ty + th, V.W, V.H - ty - th); c.fillRect(0, ty, tx, th); c.fillRect(tx + tw, ty, V.W - tx - tw, th);
  c.restore();
  const p = 0.5 + 0.5 * Math.sin(G.t * 6);
  rr(c, tx, ty, tw, th, 6); c.strokeStyle = `rgba(255,226,140,${0.6 + 0.4 * p})`; c.lineWidth = 2; c.stroke();
  const lines = wrap(L(tip.text), Math.min(200, V.cw - 30)), w = Math.max(...lines.map((l) => textW(l))) + 16, h = lines.length * LINE + 24;
  const above = R2.y > V.H / 2;
  // i striden står lappen högst upp i fältet, så att hjältarna och deras hälsa syns (pilen pekar fortfarande på knappen)
  const inPanel = tip.screen === 'battle' && R2.y >= panelTop();
  const x = Math.round(Math.max(V.cx + 4, Math.min(V.cx + V.cw - w - 4, R2.x + R2.w / 2 - w / 2))), y = Math.round(inPanel ? fieldTop() + 24 : above ? ty - h - 14 : ty + th + 14);
  // en hand som pekar
  const bob = Math.sin(G.t * 6) * 2, hx = R2.x + R2.w / 2, hy = above ? ty - 6 + bob : ty + th + 6 - bob;
  c.beginPath(); if (above) { c.moveTo(hx - 5, hy - 6); c.lineTo(hx + 5, hy - 6); c.lineTo(hx, hy); } else { c.moveTo(hx - 5, hy + 6); c.lineTo(hx + 5, hy + 6); c.lineTo(hx, hy); } c.closePath(); c.fillStyle = PAL.gul1; c.fill(); c.strokeStyle = PAL.kontur; c.lineWidth = 0.8; c.stroke();
  panel(c, x, y, w, h, 'gold');
  lines.forEach((l, i) => text(c, l, x + 8, y + 5 + i * LINE, { color: PAL.ink }));
  const sk = L(['Skip guide', 'Hoppa över']), skw = textW(sk, 0.85, true) + 12, sx = x + w - skw - 2, sy = y + h - 16;
  text(c, sk, x + w - 8, y + h - 12.5, { align: 'r', color: PAL.gul3, scale: 0.85, bold: true });
  hit(sx, sy, skw, 16, () => { S.seen.guide = 99; persist(); G.st8('guide_hoppad'); });
  focusOnly([{ x: tx, y: ty, w: tw, h: th }, { x: sx, y: sy, w: skw, h: 16 }]);
}
export function tipStep(to) {
  const g = S.seen.guide | 0;
  if (g >= 99 || g >= to) return;
  S.seen.guide = to; persist();
  G.st8('guide_steg' + to);
  if (to >= GUIDE_DONE) { S.seen.guide = 99; persist(); G.st8('guide_klar'); }
}

export function drawModal(c) { (M[G.modal] || (() => { G.close(); }))(c); if (closeRect && G.modal) G.rects.modal_x = closeRect; }
void [ELEM, HOUR, treasuryRate];
