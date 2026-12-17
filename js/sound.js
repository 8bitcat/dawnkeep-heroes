// Ljudet. Filerna i audio/sfx och audio/music görs av vår lokala AI (ACE-Step + Stable Audio, ai-ljud/bg_kedja.sh).
// Saknas en fil spelas en enkel syntton i stället, så att varje tryck alltid hörs. Musik och ljud slås av var för sig.
const KEY = 'dawnkeep.ljud';
const S = (() => { try { return { music: true, sfx: true, amb: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { music: true, sfx: true, amb: true }; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ok */ } };
export const soundOn = () => S.sfx, musicOn = () => S.music, ambOn = () => S.amb;

let ac = null, master = null, musicGain = null, ambGain = null, glideGain = null, miljoBus = null;
const bufs = new Map(), missing = new Set();
const SFX = ['tap', 'note_tear', 'door', 'coins', 'chest', 'depart', 'return', 'levelup', 'equip', 'fail', 'success', 'unlock', 'buy', 'gift', 'board_new', 'quill', 'heal', 'bark_knight', 'bark_witch', 'bark_thief', 'bark_archer', 'bark_priest', 'bark_smith'];
const MUSIC = ['hall', 'vale', 'mistwood', 'saltcoast', 'ashpeaks'];

function ctxOk() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(ac.destination);
      ambGain = ac.createGain(); ambGain.gain.value = 0; ambGain.connect(ac.destination);
      glideGain = ac.createGain(); glideGain.gain.value = 0; glideGain.connect(ac.destination);
      miljoBus = ac.createGain(); miljoBus.gain.value = S.sfx && S.amb ? 1 : 0; miljoBus.connect(ac.destination);
    } catch { return false; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return true;
}
async function loadBuf(path) {
  if (bufs.has(path)) return bufs.get(path);
  if (missing.has(path)) return null;
  try {
    const r = await fetch(path);
    // iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md, Beacon Beat 5c97e93).
    if ((!r.ok && r.status !== 0)) throw 0;
    const b = await ac.decodeAudioData(await r.arrayBuffer());
    bufs.set(path, b);
    if (path === 'audio/sfx/tap.m4a' && lager.size) miljo(miljoVill);   // AI-effekterna kom: miljön till sin vanliga nivå
    return b;
  } catch { missing.add(path); return null; }
}
export function preload() { if (!ctxOk()) return; for (const n of SFX) loadBuf(`audio/sfx/${n}.m4a`); }

// reservljud: korta synttoner. [vågform, frekvenser, längd per ton, styrka]
const SYN = {
  tap: ['square', [900], 0.025, 0.035], oppna: ['triangle', [392, 523], 0.05, 0.06], stang: ['triangle', [523, 392], 0.05, 0.06], fel: ['square', [150, 120], 0.08, 0.05],
  note_tear: ['sawtooth', [1800, 0, 1200], 0.03, 0.03], door: ['square', [110, 90, 130], 0.08, 0.05], coins: ['square', [1568, 2093, 1760], 0.04, 0.05], chest: ['triangle', [392, 523, 784, 1047], 0.07, 0.09],
  depart: ['triangle', [330, 440, 554, 659], 0.07, 0.08], return: ['triangle', [523, 659, 784, 1047], 0.08, 0.09], levelup: ['sine', [784, 988, 1175, 1568], 0.08, 0.1], equip: ['square', [660, 440], 0.04, 0.05],
  fail: ['triangle', [392, 349, 311, 262], 0.12, 0.07], success: ['triangle', [523, 659, 784, 1047, 1319], 0.09, 0.1], unlock: ['sine', [523, 784, 1047, 1568, 2093], 0.1, 0.1], buy: ['triangle', [1047, 1319, 1568], 0.08, 0.09],
  gift: ['triangle', [523, 784, 1047, 1568], 0.08, 0.1], board_new: ['square', [220, 0, 220], 0.03, 0.05], quill: ['sawtooth', [3000, 0, 2600], 0.015, 0.012], heal: ['sine', [440, 660, 880], 0.07, 0.07],
  bark_knight: ['square', [180, 150], 0.08, 0.05], bark_witch: ['sine', [500, 400, 300], 0.1, 0.05], bark_thief: ['square', [600, 700, 600], 0.05, 0.04], bark_archer: ['sine', [1200, 1600], 0.07, 0.05], bark_priest: ['sine', [330, 392], 0.15, 0.05], bark_smith: ['square', [140, 0, 140], 0.06, 0.06],
};
SYN.klick = SYN.tap;
// striden (bara syntljud, inga filer): slag, trolldom, pil
SYN.hit = ['square', [220, 140], 0.04, 0.03]; SYN.zap = ['triangle', [880, 1320, 1760], 0.03, 0.035]; SYN.arrow = ['sawtooth', [1400, 700], 0.02, 0.03];
function synth(name, vol) {
  const d = SYN[name]; if (!d) return;
  const [type, freqs, len, gain] = d;
  freqs.forEach((f, i) => {
    if (!f) return;
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * len;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain * vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t0 + len * 1.8);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + len * 2);
  });
}
export function play(name, vol = 1, rate = 1) {
  if (!S.sfx || !ctxOk()) return;
  const b = bufs.get(`audio/sfx/${name}.m4a`);
  if (!b) { loadBuf(`audio/sfx/${name}.m4a`); synth(name, vol); return; }
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g); g.connect(master); src.start();
}
// figurens röst när texten skrivs fram: ett kort mummel i figurens tonläge
let lastBlip = 0;
export function blip(pitch = 'mellan') {
  if (!S.sfx || !ctxOk()) return;
  const now = performance.now();
  if (now - lastBlip < 70) return;
  lastBlip = now;
  const f = ({ lag: 150, mellan: 250, hog: 380 })[pitch] || 250;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime;
  o.type = 'square'; o.frequency.value = f * (0.9 + Math.random() * 0.25);
  g.gain.setValueAtTime(0.028, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.06);
}

// musik och bakgrundsljud: en slinga i taget av varje, mjuk övergång
const loops = { music: { name: null, src: null, gain: () => musicGain, vol: 0.34 }, amb: { name: null, src: null, gain: () => ambGain, vol: 0.3 }, glide: { name: null, src: null, gain: () => glideGain, vol: 0.5 } };
async function setLoop(kind, name, path, alt) {
  const L = loops[kind];
  if (L.name === name) return;
  L.name = name;
  if (!ctxOk()) return;
  const g = L.gain(), t = ac.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.25);
  const old = L.src; L.src = null;
  if (old) setTimeout(() => { try { old.stop(); } catch { /* ok */ } }, 900);
  if (!name) return;
  const b = (await loadBuf(path)) || (alt ? await loadBuf(alt) : null);
  if (!b || L.name !== name) return;
  const src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.connect(g);
  src.start(ac.currentTime + (kind === 'glide' ? 0 : 0.6)); L.src = src;
  const on = kind === 'music' ? S.music : S.sfx;
  g.gain.setTargetAtTime(on ? L.vol : 0, ac.currentTime + (kind === 'glide' ? 0.02 : 0.6), kind === 'glide' ? 0.08 : 0.5);
}
// en låt som inte finns än (t.ex. frostfell före AI-ljudet) spelar en närliggande
const MUSIC_ALT = { frostfell: 'ashpeaks' };
export const music = (name) => setLoop('music', name, `audio/music/${name}.m4a`, MUSIC_ALT[name] && `audio/music/${MUSIC_ALT[name]}.m4a`);
export const ambience = (name) => setLoop('amb', name, `audio/sfx/${name}.m4a`);
// stenens glid: en slinga som går medan stenen rör sig
export function loopOn(name, vol = 0.5) { loops.glide.vol = vol; setLoop('glide', name, `audio/sfx/${name}.m4a`); }
export function loopOff() { setLoop('glide', null, null); }
export function setMusic(on) { S.music = !!on; persist(); if (ac) musicGain.gain.setTargetAtTime(on && loops.music.src ? loops.music.vol : 0, ac.currentTime, 0.2); }
export function setSfx(on) { S.sfx = !!on; persist(); miljoOnOff(); if (ac) { ambGain.gain.setTargetAtTime(on && loops.amb.src ? loops.amb.vol : 0, ac.currentTime, 0.2); glideGain.gain.setTargetAtTime(on && loops.glide.src ? loops.glide.vol : 0, ac.currentTime, 0.1); } }

// ---------- miljöljudet (slingorna Carl godkände 16 dec, BESLUT.md 2026-12-17) ----------
// Flera lager samtidigt (brasan + värdshuset i salen, landsbygden + branden i uppdragsvyn). miljo({namn: andel})
// tonar in lagren som nämns (2 s), tonar ut de andra (1,5 s) och ändrar nivån mjukt på de som redan spelar.
// Filerna är -23 LUFS (tools/miljoljud.mjs). Nivån = andel × MILJO (AI-effekterna finns) eller MILJO_SYNT (bara
// syntljud, som är 10–20 dB svagare). Uppmätt med tools/miljo-niva.mjs: miljön ska ligga 10–14 dB under effekterna.
// Saknas en fil (t.ex. Sonniss-slingorna i webbläsaren, de finns bara i App Store-bygget) blir det tyst, utan syntljud.
// Miljöljudet har en egen av-knapp (Mer → Miljöljud) och tystnar också när Ljud är av.
export const MILJO = { brasa: 0.3, tavern: 0.15, landsbygd: 0.3, brand: 0.3 };              // mät om när gpu:45 kommit
export const MILJO_SYNT = { brasa: 0.08, tavern: 0.04, landsbygd: 0.034, brand: 0.028 };   // 17 dec: salen −12, striden −10 dB
const aiFx = () => bufs.has('audio/sfx/tap.m4a');
export const miljoNiva = (n, ai = aiFx()) => (ai ? MILJO : MILJO_SYNT)[n] || 0;
// Kandidater i tur och ordning. Sonniss-filer (s: 1) får inte ligga på webben/i självuppdateringen: de läses först ur
// appens egna filer (tillägget Miljo, res/miljo i app-skalet, från nästa App Store-bygge), sedan ur audio/amb/ (finns i
// 1.1 bygge 4:s inbyggda paket) och annars spelas CC0-reserven, så att en självuppdatering ger CC0-ljud och inte tystnad.
const MILJO_FIL = {
  brasa: [{ f: 'brasa_oppen_spis' }], tavern: [{ f: 'tavern_medeltid' }],
  landsbygd: [{ f: 'landsbygd_gok', s: 1 }, { f: 'bondgard_djur' }], brand: [{ f: 'brand_stor', s: 1 }, { f: 'lagereld' }],
};
let miljoSokvag;   // undefined = inte frågat än, null = tillägget finns inte
async function appFil(f) {
  if (miljoSokvag === undefined) {
    miljoSokvag = null;
    try { const M = window.Capacitor?.Plugins?.Miljo; if (M?.sokvag) { const r = await M.sokvag(); if (r?.sokvag) miljoSokvag = String(r.sokvag).replace(/\/?$/, '/'); } } catch { /* ok */ }
  }
  return miljoSokvag ? window.Capacitor.convertFileSrc('file://' + miljoSokvag + f + '.m4a') : null;
}
async function miljoBuf(n) {
  for (const k of MILJO_FIL[n] || []) {
    const app = k.s ? await appFil(k.f) : null;
    for (const u of [app, `audio/amb/${k.f}.m4a`]) { const b = u && await loadBuf(u); if (b) return [b, u]; }
  }
  return [null, null];
}
const lager = new Map();   // namn → { src, g, vol }
let miljoVill = {};
function miljoOnOff() { if (miljoBus) miljoBus.gain.setTargetAtTime(S.sfx && S.amb ? 1 : 0, ac.currentTime, 0.25); }
export function miljo(andel = {}) {
  miljoVill = andel;
  if (!ac) return;      // före första trycket: unlock() spelar det som önskats
  const t = ac.currentTime, vill = Object.fromEntries(Object.entries(andel).map(([n, k]) => [n, +(miljoNiva(n) * k).toFixed(4)]));
  for (const [n, L] of lager) {
    if (vill[n] > 0) continue;
    lager.delete(n);
    L.g.gain.cancelScheduledValues(t); L.g.gain.setValueAtTime(L.g.gain.value, t); L.g.gain.linearRampToValueAtTime(0, t + 1.5);
    setTimeout(() => { try { L.src?.stop(); L.g.disconnect(); } catch { /* ok */ } }, 1700);
  }
  for (const [n, vol] of Object.entries(vill)) {
    if (!(vol > 0) || !MILJO_FIL[n]) continue;
    const L = lager.get(n);
    if (L) {
      if (Math.abs(L.vol - vol) > 0.001) { L.vol = vol; if (L.src) { L.g.gain.cancelScheduledValues(t); L.g.gain.setValueAtTime(L.g.gain.value, t); L.g.gain.linearRampToValueAtTime(vol, t + 1.5); } }
      continue;
    }
    const nytt = { src: null, g: ac.createGain(), vol };
    nytt.g.gain.value = 0; nytt.g.connect(miljoBus);
    lager.set(n, nytt);
    miljoBuf(n).then(([b, fil]) => {
      if (!b || lager.get(n) !== nytt) { if (!b) lager.delete(n); return; }
      const src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.connect(nytt.g);
      const t0 = ac.currentTime + 0.05;
      src.start(t0, Math.random() * b.duration * 0.8);   // olika startläge, så att samma ställe inte hörs varje gång
      nytt.src = src; nytt.fil = fil;
      nytt.g.gain.setValueAtTime(0, t0); nytt.g.gain.linearRampToValueAtTime(nytt.vol, t0 + 2);
    });
  }
}
export function setAmb(on) { S.amb = !!on; persist(); miljoOnOff(); }
export const _miljo = () => ({ bus: miljoBus ? miljoBus.gain.value : null, lager: [...lager].map(([n, L]) => ({ n, vol: L.vol, gain: L.g.gain.value, spelar: !!L.src, fil: L.fil })) });

// iOS: ljudet får starta först efter ett tryck
export function unlock() { if (ctxOk()) { preload(); miljo(miljoVill); } }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
export const _sound = { SFX, MUSIC, SYN };
