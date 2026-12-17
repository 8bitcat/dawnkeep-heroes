// Spelets innehåll i Dawnkeep Heroes: klasser och förmågor, monster, områden och berättelseuppdrag, utrustning,
// borgens byggnader, dagens gåvor och uppgifter. All text är par [engelska, svenska]; övriga språk i js/i18n/<id>.js.

// ---------- element ----------
export const ELEM = {
  phys: ['Physical', 'Fysisk'], fire: ['Fire', 'Eld'], frost: ['Frost', 'Frost'], spark: ['Lightning', 'Blixt'], light: ['Light', 'Ljus'], dark: ['Dark', 'Mörker'],
};

// ---------- förmågor ----------
// kind: 'phys' | 'mag' | 'heal' | 'buff' | 'revive' | 'special'
// tgt: 'enemy' | 'enemies' | 'ally' | 'allies' | 'self' | 'deadally'
// pow = multiplikator på atk (phys) eller mag (mag/heal); hits = antal slag; st = status som läggs på
export const SKILLS = {
  attack: { n: ['Attack', 'Anfall'], kind: 'phys', tgt: 'enemy', pow: 1, mp: 0, fx: 'slash' },
  // riddaren
  provoke: { n: ['Provoke', 'Utmana'], d: ['Monsters attack you for 3 turns. You take less damage.', 'Monstren anfaller dig i 3 turer. Du tar mindre skada.'], kind: 'buff', tgt: 'self', mp: 4, st: ['taunt', 'barrier'], fx: 'shield' },
  powerslash: { n: ['Power Slash', 'Kraftslag'], d: ['A heavy blow to one monster.', 'Ett tungt slag mot ett monster.'], kind: 'phys', tgt: 'enemy', pow: 1.9, mp: 6, fx: 'bigslash' },
  shieldwall: { n: ['Shield Wall', 'Sköldmur'], d: ['Barrier on the whole party: less physical damage.', 'Barriär på hela gruppen: mindre fysisk skada.'], kind: 'buff', tgt: 'allies', mp: 10, st: ['barrier'], fx: 'shield' },
  cleave: { n: ['Cleave', 'Svep'], d: ['Hits every monster.', 'Träffar alla monster.'], kind: 'phys', tgt: 'enemies', pow: 1.15, mp: 12, fx: 'sweep' },
  // prästen
  heal: { n: ['Heal', 'Läka'], d: ['Heals one hero.', 'Läker en hjälte.'], kind: 'heal', tgt: 'ally', pow: 2.6, mp: 5, fx: 'heal' },
  barrier: { n: ['Barrier', 'Barriär'], d: ['One hero takes half physical damage.', 'En hjälte tar halv fysisk skada.'], kind: 'buff', tgt: 'ally', mp: 5, st: ['barrier'], fx: 'shield' },
  ward: { n: ['Ward', 'Skydd'], d: ['The party takes half magic damage.', 'Gruppen tar halv magisk skada.'], kind: 'buff', tgt: 'allies', mp: 9, st: ['ward'], fx: 'ward' },
  healall: { n: ['Heal All', 'Läka alla'], d: ['Heals the whole party.', 'Läker hela gruppen.'], kind: 'heal', tgt: 'allies', pow: 1.6, mp: 12, fx: 'heal' },
  revive: { n: ['Revive', 'Återuppliva'], d: ['Brings a fallen hero back with half health.', 'Väcker en fallen hjälte med halv hälsa.'], kind: 'revive', tgt: 'deadally', pow: 0.5, mp: 14, fx: 'revive' },
  holy: { n: ['Holy Light', 'Heligt ljus'], d: ['Light magic on one monster.', 'Ljusmagi mot ett monster.'], kind: 'mag', tgt: 'enemy', pow: 2.4, mp: 9, el: 'light', fx: 'holy' },
  // magikern
  fire: { n: ['Fire', 'Eld'], d: ['Fire on one monster.', 'Eld mot ett monster.'], kind: 'mag', tgt: 'enemy', pow: 2.1, mp: 5, el: 'fire', fx: 'fire' },
  frost: { n: ['Frost', 'Frost'], d: ['Frost on one monster.', 'Frost mot ett monster.'], kind: 'mag', tgt: 'enemy', pow: 2.1, mp: 5, el: 'frost', fx: 'frost' },
  spark: { n: ['Lightning', 'Blixt'], d: ['Lightning on one monster.', 'Blixt mot ett monster.'], kind: 'mag', tgt: 'enemy', pow: 2.1, mp: 5, el: 'spark', fx: 'spark' },
  haste: { n: ['Haste', 'Hastighet'], d: ['One hero gets turns more often.', 'En hjälte får turer oftare.'], kind: 'buff', tgt: 'ally', mp: 8, st: ['haste'], fx: 'haste' },
  firestorm: { n: ['Firestorm', 'Eldstorm'], d: ['Fire on every monster.', 'Eld mot alla monster.'], kind: 'mag', tgt: 'enemies', pow: 1.35, mp: 14, el: 'fire', fx: 'fire' },
  blizzard: { n: ['Blizzard', 'Snöstorm'], d: ['Frost on every monster.', 'Frost mot alla monster.'], kind: 'mag', tgt: 'enemies', pow: 1.35, mp: 14, el: 'frost', fx: 'frost' },
  thunder: { n: ['Thunder', 'Åska'], d: ['Lightning on every monster.', 'Blixt mot alla monster.'], kind: 'mag', tgt: 'enemies', pow: 1.35, mp: 14, el: 'spark', fx: 'spark' },
  // tjuven
  quickstab: { n: ['Twin Stab', 'Dubbelhugg'], d: ['Two quick stabs.', 'Två snabba hugg.'], kind: 'phys', tgt: 'enemy', pow: 0.85, hits: 2, mp: 4, fx: 'stab' },
  steal: { n: ['Pickpocket', 'Ficktjuv'], d: ['A light hit that also steals gold.', 'Ett lätt slag som också stjäl guld.'], kind: 'phys', tgt: 'enemy', pow: 0.7, mp: 3, steal: true, fx: 'stab' },
  poisonblade: { n: ['Venom Blade', 'Giftklinga'], d: ['A hit that poisons the monster.', 'Ett hugg som förgiftar monstret.'], kind: 'phys', tgt: 'enemy', pow: 1.1, mp: 6, st: ['poison'], fx: 'stab' },
  assassinate: { n: ['Shadow Strike', 'Skuggslag'], d: ['A deadly strike that always hits hard.', 'Ett dödligt slag som alltid träffar hårt.'], kind: 'phys', tgt: 'enemy', pow: 2.7, mp: 10, crit: 1, fx: 'bigslash' },
  // jägaren
  aimedshot: { n: ['Aimed Shot', 'Siktat skott'], d: ['A careful shot, often critical.', 'Ett noga skott, ofta kritiskt.'], kind: 'phys', tgt: 'enemy', pow: 1.6, mp: 4, crit: 0.4, fx: 'arrow' },
  arrowrain: { n: ['Arrow Rain', 'Pilregn'], d: ['Arrows on every monster.', 'Pilar över alla monster.'], kind: 'phys', tgt: 'enemies', pow: 0.95, mp: 8, fx: 'arrows' },
  might: { n: ['Battle Song', 'Stridssång'], d: ['One hero hits harder for 3 turns.', 'En hjälte slår hårdare i 3 turer.'], kind: 'buff', tgt: 'ally', mp: 6, st: ['might'], fx: 'might' },
  frostarrow: { n: ['Frost Arrow', 'Frostpil'], d: ['An arrow of frost.', 'En pil av frost.'], kind: 'phys', tgt: 'enemy', pow: 1.7, mp: 7, el: 'frost', fx: 'arrow' },
  // munken
  flurry: { n: ['Flurry', 'Slagserie'], d: ['Three fast punches.', 'Tre snabba slag.'], kind: 'phys', tgt: 'enemy', pow: 0.62, hits: 3, mp: 5, fx: 'punch' },
  chiheal: { n: ['Inner Calm', 'Inre lugn'], d: ['Heals yourself and removes poison.', 'Läker dig själv och tar bort gift.'], kind: 'heal', tgt: 'self', pow: 0, pct: 0.38, mp: 5, cleanse: true, fx: 'heal' },
  focus: { n: ['Focus', 'Fokus'], d: ['You hit harder and act sooner.', 'Du slår hårdare och agerar snabbare.'], kind: 'buff', tgt: 'self', mp: 4, st: ['might', 'haste'], fx: 'might' },
  quake: { n: ['Earthshaker', 'Jordskalv'], d: ['Shakes every monster.', 'Skakar alla monster.'], kind: 'phys', tgt: 'enemies', pow: 1.3, mp: 12, fx: 'quake' },
  // sollansiären
  leap: { n: ['Sky Leap', 'Himmelssprång'], d: ['Leaps high and lands on one monster.', 'Hoppar högt och landar på ett monster.'], kind: 'phys', tgt: 'enemy', pow: 2.3, mp: 6, fx: 'leap' },
  sunspear: { n: ['Sun Spear', 'Solspjut'], d: ['A spear of light.', 'Ett spjut av ljus.'], kind: 'phys', tgt: 'enemy', pow: 1.7, mp: 7, el: 'light', fx: 'holy' },
  rally: { n: ['Rally', 'Samla'], d: ['The whole party hits harder.', 'Hela gruppen slår hårdare.'], kind: 'buff', tgt: 'allies', mp: 10, st: ['might'], fx: 'might' },
  skyfall: { n: ['Skyfall', 'Himmelsfall'], d: ['Comet strikes on every monster.', 'Kometer över alla monster.'], kind: 'phys', tgt: 'enemies', pow: 1.5, mp: 14, el: 'light', fx: 'holy' },
};

// Dawnburst: en per klass. Mätaren fylls av skada (mest den man tar). Full = specialattacken.
export const BURSTS = {
  knight: { n: ['Dawnbreaker', 'Gryningsslag'], kind: 'phys', tgt: 'enemies', pow: 3.2, fx: 'b_knight', d: ['A sweeping blade of sunrise hits every monster.', 'Ett svep av soluppgång träffar alla monster.'] },
  cleric: { n: ['Sunrise Grace', 'Soluppgångens nåd'], kind: 'heal', tgt: 'allies', pow: 99, revive: true, st: ['regen'], fx: 'b_cleric', d: ['Revives and fully heals the whole party.', 'Väcker och läker hela gruppen helt.'] },
  mage: { n: ['Solar Flare', 'Solstorm'], kind: 'mag', tgt: 'enemies', pow: 3.6, el: 'fire', fx: 'b_mage', d: ['A second sun burns every monster.', 'En andra sol bränner alla monster.'] },
  rogue: { n: ['Thousand Cuts', 'Tusen hugg'], kind: 'phys', tgt: 'random', pow: 0.95, hits: 7, crit: 0.3, fx: 'b_rogue', d: ['Seven lightning-fast cuts on random monsters.', 'Sju blixtsnabba hugg på slumpade monster.'] },
  ranger: { n: ['Starfall Volley', 'Stjärnfall'], kind: 'phys', tgt: 'enemies', pow: 2.8, el: 'spark', fx: 'b_ranger', d: ['Arrows fall like stars on every monster.', 'Pilar faller som stjärnor över alla monster.'] },
  monk: { n: ['Hundred Fists', 'Hundra nävar'], kind: 'phys', tgt: 'enemy', pow: 0.75, hits: 9, fx: 'b_monk', d: ['Nine blows on one monster.', 'Nio slag mot ett monster.'] },
  sunlancer: { n: ['Solaris Dive', 'Solarisdyk'], kind: 'phys', tgt: 'enemies', pow: 3.4, el: 'light', fx: 'b_sunlancer', d: ['Dives from the sun onto every monster.', 'Dyker från solen över alla monster.'] },
};

// ---------- klasser ----------
// base = stats på nivå 1, grow = per nivå. skills = [nivå, id]. wpn = vapentyp, arm = rustningstyp
export const CLASSES = {
  knight: { name: ['Knight', 'Riddare'], hero: 'Rowan', wpn: 'sword', arm: 'heavy', base: { hp: 120, mp: 20, atk: 14, def: 12, mag: 4, spd: 8 }, grow: { hp: 15, mp: 2, atk: 2.3, def: 2.1, mag: 0.4, spd: 0.45 }, skills: [[1, 'provoke'], [3, 'powerslash'], [8, 'shieldwall'], [13, 'cleave']], trait: ['Strong and tough. Protects the others.', 'Stark och tålig. Skyddar de andra.'] },
  cleric: { name: ['Cleric', 'Präst'], hero: 'Mira', wpn: 'mace', arm: 'robe', base: { hp: 88, mp: 52, atk: 8, def: 8, mag: 13, spd: 9 }, grow: { hp: 10, mp: 5, atk: 1.1, def: 1.2, mag: 2.1, spd: 0.5 }, skills: [[1, 'heal'], [2, 'barrier'], [5, 'healall'], [8, 'revive'], [11, 'ward'], [15, 'holy']], trait: ['Heals and protects the party.', 'Läker och skyddar gruppen.'] },
  mage: { name: ['Mage', 'Magiker'], hero: 'Pell', wpn: 'staff', arm: 'robe', base: { hp: 76, mp: 60, atk: 6, def: 6, mag: 16, spd: 10 }, grow: { hp: 8.5, mp: 6, atk: 0.8, def: 1, mag: 2.6, spd: 0.55 }, skills: [[1, 'fire'], [2, 'frost'], [4, 'spark'], [6, 'haste'], [9, 'firestorm'], [12, 'blizzard'], [16, 'thunder']], trait: ['Fire, frost and lightning. Find the weak spot!', 'Eld, frost och blixt. Hitta den svaga punkten!'] },
  rogue: { name: ['Rogue', 'Tjuv'], hero: 'Kit', wpn: 'daggers', arm: 'light', base: { hp: 92, mp: 30, atk: 13, def: 7, mag: 6, spd: 15 }, grow: { hp: 11, mp: 2.5, atk: 2.2, def: 1.3, mag: 0.6, spd: 0.8 }, skills: [[1, 'quickstab'], [3, 'steal'], [7, 'poisonblade'], [12, 'assassinate']], trait: ['Fast and sly. Steals gold in battle.', 'Snabb och listig. Stjäl guld i striden.'] },
  ranger: { name: ['Ranger', 'Jägare'], hero: 'Fenna', wpn: 'bow', arm: 'light', base: { hp: 96, mp: 34, atk: 13, def: 8, mag: 8, spd: 12 }, grow: { hp: 11.5, mp: 3, atk: 2.2, def: 1.4, mag: 0.9, spd: 0.65 }, skills: [[1, 'aimedshot'], [4, 'arrowrain'], [7, 'might'], [10, 'frostarrow']], trait: ['Arrows that hit every monster at once.', 'Pilar som träffar alla monster på en gång.'] },
  monk: { name: ['Monk', 'Munk'], hero: 'Bodo', wpn: 'fists', arm: 'light', base: { hp: 112, mp: 30, atk: 15, def: 9, mag: 7, spd: 11 }, grow: { hp: 14, mp: 2.5, atk: 2.4, def: 1.6, mag: 0.7, spd: 0.6 }, skills: [[1, 'flurry'], [3, 'chiheal'], [6, 'focus'], [11, 'quake']], trait: ['Many quick blows. Heals himself.', 'Många snabba slag. Läker sig själv.'] },
  sunlancer: { name: ['Sunlancer', 'Sollansiär'], hero: 'Aurelia', wpn: 'lance', arm: 'heavy', base: { hp: 118, mp: 32, atk: 16, def: 11, mag: 6, spd: 10 }, grow: { hp: 14.5, mp: 2.5, atk: 2.5, def: 1.9, mag: 0.6, spd: 0.55 }, skills: [[1, 'leap'], [4, 'sunspear'], [8, 'rally'], [12, 'skyfall']], trait: ['Leaps from the sky with a lance of light.', 'Hoppar från himlen med en lans av ljus.'] },
};
export const CLS_ORDER = ['knight', 'cleric', 'mage', 'rogue', 'ranger', 'monk', 'sunlancer'];
export const START_CLASSES = ['knight', 'cleric', 'mage'];
export const MAX_LVL = 30;
// guld som en strid ungefär ska ge på nivå l (monstrens guld och belöningarna är räknade ur den, se tools/simprov.mjs)
export const goldT = (l) => Math.round(22 * Math.pow(1.175, l));

// ---------- utrustning ----------
// Sex nivåer. Föremålets id = typ + nivå, t.ex. 'sword3'. Namnet = nivåns namn + typens namn.
export const TIERS = [['Bronze', 'Brons'], ['Iron', 'Järn'], ['Steel', 'Stål'], ['Sunsteel', 'Solstål'], ['Moonsilver', 'Månsilver'], ['Dawn', 'Gryning']];
export const TIER_COL = [['#f0c890', '#c98e52', '#a46a3a', '#6c4024'], ['#d8d0c0', '#a8a094', '#7e776e', '#4e4844'], ['#c8dcec', '#90aec4', '#66849e', '#3e5470'], ['#fff0a0', '#f6d050', '#d8a030', '#a06a1c'], ['#f4f8ff', '#c8dcf8', '#94acd8', '#5c6ea8'], ['#ffe2cc', '#ffaa8c', '#ec6c5a', '#a43c4a']];
export const WEAPONS = { sword: ['Sword', 'Svärd'], mace: ['Mace', 'Stav'], staff: ['Staff', 'Trollstav'], daggers: ['Daggers', 'Dolkar'], bow: ['Bow', 'Båge'], fists: ['Claws', 'Klor'], lance: ['Lance', 'Lans'] };
export const ARMORS = { heavy: ['Armor', 'Rustning'], robe: ['Robe', 'Mantel'], light: ['Tunic', 'Läderrock'] };
export const CHARMS = {
  ring: { n: ['Ring of Vigor', 'Livsring'], st: 'hp', v: [25, 55, 95, 150, 230, 340] },
  pendant: { n: ['Sage Pendant', 'Visdomssmycke'], st: 'mag', v: [3, 6, 10, 15, 21, 28], mp: [8, 16, 26, 38, 52, 70] },
  boots: { n: ['Swift Boots', 'Snabba stövlar'], st: 'spd', v: [2, 3, 5, 7, 9, 12] },
  amulet: { n: ['Guard Amulet', 'Skyddsamulett'], st: 'def', v: [3, 6, 10, 15, 21, 28] },
  coin: { n: ['Lucky Coin', 'Lyckoslant'], st: 'gold', v: [6, 10, 15, 20, 26, 33] },
  dawnstone: { n: ['Dawnstone', 'Gryningssten'], st: 'burst', v: [12, 20, 30, 40, 50, 65] },
};
export const W_ATK = [4, 9, 16, 25, 36, 50], A_DEF = [3, 7, 12, 18, 26, 36];
export const ITEM_PRICE = [60, 220, 650, 1600, 3800, 8000];
export const SLOTS = { w: ['Weapon', 'Vapen'], a: ['Armor', 'Rustning'], c: ['Charm', 'Smycke'] };
// föremålets id → { slot, type, t (1–6) }
export function itemInfo(id) {
  const m = /^([a-z]+)(\d)$/.exec(id || '');
  if (!m) return null;
  const type = m[1], t = +m[2];
  const slot = WEAPONS[type] ? 'w' : ARMORS[type] ? 'a' : CHARMS[type] ? 'c' : null;
  return slot ? { id, slot, type, t } : null;
}

// ---------- monster ----------
// art = ritfunktion i monsters.js, pal = färgvariant. ai = [förmåga, vikt]. size = höjd i bildpunkter (ungefär)
// weak/res = element. boss = true ger större figur och egen musik.
export const MSKILLS = {
  hit: { n: ['Attack', 'Anfall'], kind: 'phys', tgt: 'hero', pow: 1, fx: 'claw' },
  bite: { n: ['Bite', 'Bett'], kind: 'phys', tgt: 'hero', pow: 1.25, fx: 'bite' },
  howl: { n: ['Howl', 'Yl'], kind: 'buff', tgt: 'self', st: ['might'], fx: 'might' },
  charge: { n: ['Charge', 'Rusning'], kind: 'phys', tgt: 'hero', pow: 1.7, fx: 'charge' },
  stomp: { n: ['Stomp', 'Stamp'], kind: 'phys', tgt: 'heroes', pow: 0.75, fx: 'quake' },
  spores: { n: ['Spore Cloud', 'Spormoln'], kind: 'mag', tgt: 'heroes', pow: 0.5, st: ['poison'], fx: 'spores' },
  drain: { n: ['Drain', 'Sug'], kind: 'mag', tgt: 'hero', pow: 1.2, drain: true, fx: 'drain' },
  vines: { n: ['Vine Lash', 'Rankpiska'], kind: 'phys', tgt: 'heroes', pow: 0.85, fx: 'vines' },
  root: { n: ['Entangle', 'Snärja'], kind: 'phys', tgt: 'hero', pow: 0.8, st: ['stun'], fx: 'vines' },
  regrow: { n: ['Regrow', 'Växa åter'], kind: 'heal', tgt: 'self', pct: 0.1, fx: 'heal' },
  icebolt: { n: ['Ice Bolt', 'Isbult'], kind: 'mag', tgt: 'hero', pow: 1.3, el: 'frost', fx: 'frost' },
  curse: { n: ['Grave Curse', 'Gravens förbannelse'], kind: 'mag', tgt: 'heroes', pow: 0.6, st: ['poison'], el: 'dark', fx: 'dark' },
  bonecleave: { n: ['Bone Cleave', 'Benklyv'], kind: 'phys', tgt: 'heroes', pow: 0.95, fx: 'sweep' },
  firebreath: { n: ['Fire Breath', 'Eldande andedräkt'], kind: 'mag', tgt: 'heroes', pow: 0.85, el: 'fire', fx: 'fire' },
  fireball: { n: ['Fireball', 'Eldklot'], kind: 'mag', tgt: 'hero', pow: 1.4, el: 'fire', fx: 'fire' },
  slam: { n: ['Slam', 'Dunk'], kind: 'phys', tgt: 'hero', pow: 1.5, st: ['stun'], stc: 0.35, fx: 'charge' },
  tail: { n: ['Tail Swipe', 'Svansslag'], kind: 'phys', tgt: 'heroes', pow: 0.9, fx: 'sweep' },
  dive: { n: ['Sky Dive', 'Störtdyk'], kind: 'phys', tgt: 'hero', pow: 1.9, fx: 'charge' },
  darkwave: { n: ['Dusk Wave', 'Skymningsvåg'], kind: 'mag', tgt: 'heroes', pow: 0.9, el: 'dark', fx: 'dark' },
  gather: { n: ['Gathers darkness…', 'Samlar mörker …'], kind: 'charge', tgt: 'self', next: 'eclipse', fx: 'gather' },
  eclipse: { n: ['Eclipse', 'Förmörkelse'], kind: 'mag', tgt: 'heroes', pow: 2.2, el: 'dark', fx: 'eclipse' },
  shadowblade: { n: ['Shadow Blade', 'Skuggklinga'], kind: 'phys', tgt: 'hero', pow: 1.5, el: 'dark', fx: 'bigslash' },
};
export const MONSTERS = {
  // Gröndalen
  glob: { n: ['Dewglob', 'Daggklump'], art: 'glob', pal: 0, hp: 119, atk: 18, def: 2, mag: 9, spd: 6, xp: 10, gold: 9, weak: ['fire'], ai: [['hit', 1]] },
  goblin: { n: ['Thornling', 'Törnling'], art: 'goblin', pal: 0, hp: 168, atk: 25, def: 4, mag: 9, spd: 9, xp: 12, gold: 7, ai: [['hit', 1]] },
  wolf: { n: ['Greyfang', 'Gråtand'], art: 'wolf', pal: 0, hp: 182, atk: 28, def: 4, mag: 7, spd: 13, xp: 14, gold: 8, weak: ['fire'], ai: [['hit', 3], ['bite', 2], ['howl', 1]] },
  boar: { n: ['Old Tusk', 'Gamle Bete'], art: 'boar', pal: 0, hp: 1380, atk: 44, def: 8, mag: 14, spd: 8, xp: 287, gold: 102, boss: true, weak: ['frost'], ai: [['hit', 3], ['charge', 2], ['stomp', 2], ['howl', 1]] },
  // Törnskogen
  shroom: { n: ['Sporecap', 'Sporhatt'], art: 'shroom', pal: 0, hp: 182, atk: 45, def: 8, mag: 42, spd: 7, xp: 56, gold: 18, weak: ['fire'], ai: [['hit', 2], ['spores', 1]] },
  bat: { n: ['Duskbat', 'Skymningsfladdermus'], art: 'bat', pal: 0, hp: 141, atk: 48, def: 6, mag: 36, spd: 17, xp: 56, gold: 18, weak: ['spark'], ai: [['hit', 2], ['drain', 1]] },
  mossglob: { n: ['Mossglob', 'Mossklump'], art: 'glob', pal: 1, hp: 228, atk: 51, def: 9, mag: 30, spd: 7, xp: 59, gold: 18, weak: ['fire'], res: ['frost'], ai: [['hit', 1]] },
  treant: { n: ['Elder Thornback', 'Äldste Törnrygg'], art: 'treant', pal: 0, hp: 2500, atk: 91, def: 15, mag: 57, spd: 7, xp: 862, gold: 268, boss: true, weak: ['fire'], res: ['frost'], ai: [['hit', 3], ['vines', 2], ['root', 1], ['regrow', 1]] },
  // Den sjunkna kryptan
  skeleton: { n: ['Bonewalker', 'Bengångare'], art: 'skeleton', pal: 0, hp: 289, atk: 86, def: 15, mag: 26, spd: 10, xp: 135, gold: 48, weak: ['light'], ai: [['hit', 1]] },
  wraith: { n: ['Hollow Wraith', 'Tomhetsande'], art: 'wraith', pal: 0, hp: 255, atk: 58, def: 22, mag: 83, spd: 12, xp: 139, gold: 50, weak: ['light', 'fire'], res: ['frost'], ai: [['hit', 1], ['icebolt', 2]] },
  gloomglob: { n: ['Gloomglob', 'Dysterklump'], art: 'glob', pal: 2, hp: 340, atk: 80, def: 12, mag: 58, spd: 8, xp: 136, gold: 48, weak: ['light'], ai: [['hit', 2], ['drain', 1]] },
  warden: { n: ['Bone Warden', 'Benväktaren'], art: 'warden', pal: 0, hp: 5400, atk: 141, def: 20, mag: 106, spd: 9, xp: 1635, gold: 704, boss: true, weak: ['light'], res: ['dark'], ai: [['hit', 3], ['bonecleave', 2], ['curse', 2]] },
  // Glödtopparna
  salamander: { n: ['Cinderkin', 'Glödödla'], art: 'salamander', pal: 0, hp: 504, atk: 116, def: 18, mag: 99, spd: 12, xp: 233, gold: 124, weak: ['frost'], res: ['fire'], ai: [['hit', 2], ['firebreath', 1]] },
  golem: { n: ['Basalt Golem', 'Basaltgolem'], art: 'golem', pal: 0, hp: 828, atk: 139, def: 34, mag: 33, spd: 5, xp: 235, gold: 128, weak: ['spark'], res: ['fire'], ai: [['hit', 2], ['slam', 1]] },
  imp: { n: ['Ember Imp', 'Glödimp'], art: 'imp', pal: 0, hp: 378, atk: 86, def: 14, mag: 125, spd: 18, xp: 220, gold: 120, weak: ['frost'], res: ['fire'], ai: [['hit', 1], ['fireball', 2]] },
  wyvern: { n: ['Cinder Wyvern', 'Glödwyvern'], art: 'wyvern', pal: 0, hp: 6720, atk: 197, def: 26, mag: 167, spd: 13, xp: 2615, gold: 1866, boss: true, weak: ['frost'], res: ['fire'], ai: [['hit', 2], ['firebreath', 2], ['tail', 2], ['dive', 1]] },
  // Skymningstornet
  duskknight: { n: ['Dusk Knight', 'Skymningsriddare'], art: 'duskknight', pal: 0, hp: 1008, atk: 184, def: 36, mag: 68, spd: 11, xp: 338, gold: 322, weak: ['light'], res: ['dark'], ai: [['hit', 2], ['shadowblade', 1]] },
  gloomwolf: { n: ['Gloomfang', 'Dystertand'], art: 'wolf', pal: 1, hp: 792, atk: 170, def: 22, mag: 41, spd: 20, xp: 349, gold: 318, weak: ['light', 'fire'], ai: [['hit', 2], ['bite', 2], ['howl', 1]] },
  shade: { n: ['Dusk Shade', 'Skymningsskugga'], art: 'wraith', pal: 1, hp: 684, atk: 102, def: 30, mag: 170, spd: 15, xp: 350, gold: 336, weak: ['light'], res: ['dark', 'frost'], ai: [['hit', 1], ['darkwave', 1], ['drain', 1]] },
  dusking: { n: ['The Dusk King', 'Skymningskungen'], art: 'dusking', pal: 0, hp: 11960, atk: 221, def: 32, mag: 207, spd: 12, xp: 3745, gold: 4896, boss: true, weak: ['light'], res: ['dark'], ai: [['hit', 2], ['darkwave', 2], ['shadowblade', 2], ['gather', 1], ['drain', 1]] },
};

// ---------- områden och berättelseuppdrag ----------
// waves: listor av monster-id. par = antal turer för tredje stjärnan. lvl = rekommenderad nivå.
export const REGIONS = [
  { id: 'greenvale', name: ['Greenvale Meadows', 'Gröndalsängarna'], bg: 'meadow', lvl: 1, quests: [
    { n: ['Slime in the Well', 'Slem i brunnen'], lvl: 1, waves: [['glob', 'glob']], par: 6 },
    { n: ['Thornlings at the Mill', 'Törnlingar vid kvarnen'], lvl: 2, waves: [['glob', 'goblin'], ['goblin', 'goblin']], par: 19 },
    { n: ['Howls at Dusk', 'Ylanden i skymningen'], lvl: 3, waves: [['wolf', 'glob'], ['wolf', 'wolf']], par: 13 },
    { n: ['The Goblin Camp', 'Törnlingarnas läger'], lvl: 4, waves: [['goblin', 'goblin', 'glob'], ['wolf', 'goblin', 'goblin']], par: 21 },
    { n: ['Tracks of a Giant', 'Spår efter en jätte'], lvl: 5, waves: [['wolf', 'wolf', 'goblin'], ['glob', 'wolf', 'goblin', 'glob']], par: 20 },
    { n: ['Old Tusk', 'Gamle Bete'], lvl: 6, waves: [['goblin', 'goblin'], ['boar']], par: 20, boss: true, hero: 'rogue' },
  ] },
  { id: 'thornwood', name: ['Thornwood', 'Törnskogen'], bg: 'forest', lvl: 7, quests: [
    { n: ['Spores on the Path', 'Sporer på stigen'], lvl: 7, waves: [['shroom', 'shroom'], ['mossglob', 'shroom']], par: 17 },
    { n: ['Wings in the Dark', 'Vingar i mörkret'], lvl: 8, waves: [['bat', 'bat'], ['bat', 'shroom', 'bat']], par: 15 },
    { n: ['The Mossy Hollow', 'Mosshålan'], lvl: 9, waves: [['mossglob', 'mossglob'], ['shroom', 'mossglob', 'bat']], par: 18 },
    { n: ['Lost Woodcutters', 'Vilsna vedhuggare'], lvl: 10, waves: [['bat', 'shroom', 'bat'], ['mossglob', 'mossglob', 'shroom']], par: 18 },
    { n: ['Heart of the Wood', 'Skogens hjärta'], lvl: 11, waves: [['shroom', 'bat', 'shroom'], ['bat', 'mossglob', 'bat', 'shroom']], par: 19 },
    { n: ['Elder Thornback', 'Äldste Törnrygg'], lvl: 12, waves: [['shroom', 'mossglob'], ['treant']], par: 26, boss: true, hero: 'ranger' },
  ] },
  { id: 'crypt', name: ['The Sunken Crypt', 'Den sjunkna kryptan'], bg: 'crypt', lvl: 13, quests: [
    { n: ['Rattling Bones', 'Skramlande ben'], lvl: 13, waves: [['skeleton', 'skeleton'], ['skeleton', 'gloomglob']], par: 16 },
    { n: ['Cold Whispers', 'Kalla viskningar'], lvl: 14, waves: [['wraith', 'skeleton'], ['wraith', 'wraith']], par: 13 },
    { n: ['The Flooded Hall', 'Den översvämmade salen'], lvl: 15, waves: [['gloomglob', 'gloomglob'], ['skeleton', 'wraith', 'gloomglob']], par: 12 },
    { n: ['Tomb of the Nameless', 'De namnlösas grav'], lvl: 16, waves: [['skeleton', 'skeleton', 'wraith'], ['wraith', 'gloomglob', 'skeleton']], par: 12 },
    { n: ['The Bone Gate', 'Benporten'], lvl: 17, waves: [['wraith', 'skeleton', 'wraith'], ['skeleton', 'gloomglob', 'skeleton', 'wraith']], par: 11 },
    { n: ['Bone Warden', 'Benväktaren'], lvl: 18, waves: [['skeleton', 'wraith'], ['warden']], par: 31, boss: true, hero: 'monk' },
  ] },
  { id: 'ember', name: ['Ember Peaks', 'Glödtopparna'], bg: 'volcano', lvl: 19, quests: [
    { n: ['Ash on the Wind', 'Aska i vinden'], lvl: 19, waves: [['salamander', 'imp'], ['salamander', 'salamander']], par: 12 },
    { n: ['Stone That Walks', 'Sten som går'], lvl: 20, waves: [['golem', 'imp'], ['golem', 'salamander']], par: 15 },
    { n: ['The Lava Bridge', 'Lavabron'], lvl: 21, waves: [['imp', 'imp', 'salamander'], ['golem', 'imp', 'imp']], par: 13 },
    { n: ['Forge of the Old Kings', 'De gamla kungarnas smedja'], lvl: 22, waves: [['salamander', 'golem', 'imp'], ['golem', 'golem', 'salamander']], par: 16 },
    { n: ['The Burning Nest', 'Det brinnande boet'], lvl: 23, waves: [['imp', 'salamander', 'imp'], ['salamander', 'golem', 'imp', 'salamander']], par: 13 },
    { n: ['Cinder Wyvern', 'Glödwyvern'], lvl: 24, waves: [['salamander', 'imp'], ['wyvern']], par: 30, boss: true },
  ] },
  { id: 'duskspire', name: ['Duskspire', 'Skymningstornet'], bg: 'dusk', lvl: 25, quests: [
    { n: ['The Grey Stair', 'Den grå trappan'], lvl: 25, waves: [['duskknight', 'gloomwolf'], ['gloomwolf', 'gloomwolf']], par: 13 },
    { n: ['Shades of Evening', 'Kvällens skuggor'], lvl: 26, waves: [['shade', 'duskknight'], ['shade', 'shade']], par: 12 },
    { n: ['The Hall of Echoes', 'Ekonas sal'], lvl: 27, waves: [['gloomwolf', 'shade', 'gloomwolf'], ['duskknight', 'duskknight']], par: 13 },
    { n: ['The Last Watch', 'Den sista vakten'], lvl: 28, waves: [['duskknight', 'shade', 'duskknight'], ['gloomwolf', 'shade', 'gloomwolf', 'duskknight']], par: 16 },
    { n: ['Where Light Ends', 'Där ljuset tar slut'], lvl: 29, waves: [['shade', 'duskknight', 'shade'], ['duskknight', 'gloomwolf', 'shade', 'gloomwolf']], par: 14 },
    { n: ['The Dusk King', 'Skymningskungen'], lvl: 30, waves: [['duskknight', 'shade'], ['dusking']], par: 35, boss: true, hero: 'sunlancer' },
  ] },
];
// jaktuppdragen på tavlan: monster per område (de vanliga)
export const BOUNTY_POOL = [['glob', 'goblin', 'wolf'], ['shroom', 'bat', 'mossglob'], ['skeleton', 'wraith', 'gloomglob'], ['salamander', 'golem', 'imp'], ['duskknight', 'gloomwolf', 'shade']];
export const BOUNTY_NAMES = [
  [['Bounty: {0}', 'Jakt: {0}'], ['Clear the road of {0}', 'Rensa vägen från {0}'], ['{0} in the fields', '{0} på fälten']],
];
export const CLIENTS = [['the miller', 'mjölnaren'], ['the shepherd', 'herden'], ['the abbess', 'abbedissan'], ['the town guard', 'stadsvakten'], ['a lost merchant', 'en vilsen köpman'], ['the old smith', 'den gamle smeden']];

// ---------- borgens byggnader ----------
export const BUILDINGS = {
  treasury: { n: ['Treasury', 'Skattkammare'], d: ['Earns gold every hour, even while you are away.', 'Tjänar guld varje timme, även när du är borta.'], cost: [180, 600, 1800, 4800, 12000], rate: [24, 45, 80, 130, 190, 270], cap: [6, 8, 10, 12, 14, 16] },
  forge: { n: ['Forge', 'Smedja'], d: ['Sells better weapons and armor at every level.', 'Säljer bättre vapen och rustningar för varje nivå.'], cost: [300, 1300, 3800, 9500, 22000] },
  chapel: { n: ['Chapel', 'Kapell'], d: ['Potions and ethers for every quest.', 'Drycker och etrar till varje uppdrag.'], cost: [220, 900, 2700, 6500, 15000], pot: [2, 3, 4, 5, 6, 7], eth: [0, 1, 1, 2, 2, 3] },
  yard: { n: ['Training Yard', 'Övningsgård'], d: ['Heroes below your strongest hero train here and earn XP every hour.', 'Hjältar under din starkaste hjälte tränar här och får erfarenhet varje timme.'], cost: [260, 950, 3100, 7800, 17000], xp: [12, 28, 55, 95, 155, 240], cap: [8, 10, 12, 14, 16, 18] },
};
export const B_ORDER = ['treasury', 'forge', 'chapel', 'yard'];

// ---------- dagens gåva (sju kort, missad dag tar inte bort något) ----------
export const GIFTS = [{ gold: 120 }, { gold: 180 }, { feather: 1 }, { gold: 260 }, { chest: 1 }, { gold: 360 }, { chest: 2, gold: 500 }];

// ---------- dagens uppgifter ----------
export const DAILY = {
  win3: { t: ['Win 3 quests', 'Vinn 3 uppdrag'], n: 3 },
  burst2: { t: ['Use Dawnburst 2 times', 'Använd Dawnburst 2 gånger'], n: 2 },
  kill15: { t: ['Defeat 15 monsters', 'Besegra 15 monster'], n: 15 },
  spell5: { t: ['Use 5 skills', 'Använd 5 förmågor'], n: 5 },
  bounty1: { t: ['Win a bounty', 'Vinn ett jaktuppdrag'], n: 1 },
  weak4: { t: ['Hit a weak spot 4 times', 'Träffa en svag punkt 4 gånger'], n: 4 },
  stars1: { t: ['Win a quest with 3 stars', 'Vinn ett uppdrag med 3 stjärnor'], n: 1 },
  collect1: { t: ['Collect the Treasury', 'Töm skattkammaren'], n: 1 },
};
export const DAILY_GOLD = 80, DAILY_BONUS = 250;

// ---------- smeknamn (kompislistan, inga egna namn) ----------
export const NICK_A = ['Brave', 'Golden', 'Quiet', 'Swift', 'Lucky', 'Bright', 'Iron', 'Merry', 'Wise', 'Bold', 'Silver', 'Gentle'];
export const NICK_B = ['Lantern', 'Falcon', 'Badger', 'Oak', 'Comet', 'Fox', 'Banner', 'Ember', 'Raven', 'Stag', 'Sparrow', 'Shield'];
