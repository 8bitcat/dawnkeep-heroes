// Ljudet. Filerna i audio/sfx och audio/music kommer ur 8bitcats ljudbibliotek (bara CC0, tools/ljud.py, audio/CREDITS.md).
// Saknas en fil spelas en enkel syntton i stället, så att varje tryck alltid hörs. Musik och ljud slås av var för sig.
const KEY = 'dawnkeep.ljud';
// 3D-spelet i källkoden ligger tre mappar ner och sätter window.LJUD_BAS = '../../../' (appen och webben: tomt)
const BAS = (typeof window !== 'undefined' && window.LJUD_BAS) || '';
const S = (() => { try { return { music: true, sfx: true, amb: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { music: true, sfx: true, amb: true }; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ok */ } };
export const soundOn = () => S.sfx, musicOn = () => S.music, ambOn = () => S.amb;

let ac = null, master = null, musicGain = null, ambGain = null, glideGain = null;
const bufs = new Map(), missing = new Set();
const SFX = ['tap', 'oppna', 'stang', 'coins', 'equip', 'levelup', 'victory', 'defeat', 'heal', 'revive', 'buff', 'debuff', 'your_turn', 'wave', 'potion', 'poison', 'guard', 'charge', 'burst', 'battle_start', 'hit_weak', 'hit_crit', 'slash', 'claw', 'punch', 'arrow', 'fire', 'frost', 'spark', 'holy', 'dark', 'ko', 'ko_hero'];
const MUSIC = ['keep', 'battle', 'boss', 'meadow', 'forest', 'crypt', 'ember', 'dusk'];

function ctxOk() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(ac.destination);
      ambGain = ac.createGain(); ambGain.gain.value = 0; ambGain.connect(ac.destination);
      glideGain = ac.createGain(); glideGain.gain.value = 0; glideGain.connect(ac.destination);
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
    return b;
  } catch { missing.add(path); return null; }
}
export function preload() { if (!ctxOk()) return; for (const n of SFX) loadBuf(`${BAS}audio/sfx/${n}.m4a`); }

// reservljud: korta synttoner. [vågform, frekvenser, längd per ton, styrka]
const SYN = {
  tap: ['square', [900], 0.025, 0.035], oppna: ['triangle', [392, 523], 0.05, 0.06], stang: ['triangle', [523, 392], 0.05, 0.06], fel: ['square', [150, 120], 0.08, 0.05],
  coins: ['square', [1568, 2093, 1760], 0.04, 0.05], equip: ['square', [660, 440], 0.04, 0.05], levelup: ['sine', [784, 988, 1175, 1568], 0.08, 0.1],
  victory: ['triangle', [523, 659, 784, 1047, 1319], 0.1, 0.1], defeat: ['triangle', [392, 349, 311, 262], 0.14, 0.07], heal: ['sine', [440, 660, 880], 0.07, 0.07],
  revive: ['sine', [523, 784, 1047, 1568], 0.09, 0.09], buff: ['triangle', [523, 659, 784], 0.06, 0.06], debuff: ['triangle', [400, 300, 220], 0.07, 0.06],
  your_turn: ['sine', [880, 1175], 0.06, 0.06], wave: ['sawtooth', [110, 90], 0.15, 0.05], potion: ['sine', [600, 800, 1000], 0.05, 0.05], poison: ['sawtooth', [200, 160], 0.08, 0.035],
  guard: ['square', [300, 250], 0.05, 0.05], charge: ['sawtooth', [90, 110, 130, 150], 0.12, 0.04], burst: ['triangle', [392, 523, 784, 1047, 1568], 0.08, 0.1],
  battle_start: ['sawtooth', [1800, 2400], 0.05, 0.03], hit_weak: ['square', [180, 120], 0.06, 0.06], hit_crit: ['square', [400, 200, 120], 0.05, 0.06],
  slash: ['sawtooth', [1200, 500], 0.03, 0.035], claw: ['sawtooth', [900, 400], 0.03, 0.035], punch: ['square', [220, 140], 0.04, 0.05], arrow: ['sawtooth', [1400, 700], 0.02, 0.03],
  fire: ['sawtooth', [300, 500, 400], 0.05, 0.04], frost: ['triangle', [1760, 2349, 2093], 0.04, 0.04], spark: ['square', [1200, 300, 1500], 0.03, 0.035],
  holy: ['sine', [1047, 1319, 1568], 0.08, 0.07], dark: ['sawtooth', [160, 120, 90], 0.08, 0.04], ko: ['triangle', [300, 200, 120], 0.08, 0.06], ko_hero: ['triangle', [262, 196, 147], 0.1, 0.06],
};
SYN.klick = SYN.tap;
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
  const b = bufs.get(`${BAS}audio/sfx/${name}.m4a`);
  if (!b) { loadBuf(`${BAS}audio/sfx/${name}.m4a`); synth(name, vol); return; }
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g); g.connect(master); src.start();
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
export const music = (name) => setLoop('music', name, `${BAS}audio/music/${name}.m4a`);
export const ambience = (name) => setLoop('amb', name, `${BAS}audio/sfx/${name}.m4a`);
export function setMusic(on) { S.music = !!on; persist(); if (ac) musicGain.gain.setTargetAtTime(on && loops.music.src ? loops.music.vol : 0, ac.currentTime, 0.2); }
export function setSfx(on) { S.sfx = !!on; persist(); if (ac) { ambGain.gain.setTargetAtTime(on && loops.amb.src ? loops.amb.vol : 0, ac.currentTime, 0.2); glideGain.gain.setTargetAtTime(on && loops.glide.src ? loops.glide.vol : 0, ac.currentTime, 0.1); } }

// iOS: ljudet får starta först efter ett tryck
export function unlock() { if (ctxOk()) preload(); }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
export const _sound = { SFX, MUSIC, SYN };
