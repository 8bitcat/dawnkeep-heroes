// Mäter miljöljudet mot effekterna (BESLUT.md 2026-12-17): renderar en minut av två lägen offline i webbläsaren
// med spelets egna nivåer (master 0,9, MILJO i js/sound.js) och mäter med ffmpeg ebur128.
//   salen   : tryck, lappar, mynt, kistor, hemkomster + brasan och värdshuset (3 hjältar hemma)
//   striden : slag, trolldom, pilar, seger + landsbygden (och «En brasa som skenat»: branden + landsbygden)
// Effekterna är AI-filerna i audio/sfx/ om de finns (gpu:45), annars spelets syntljud. Kör om när AI-ljudet kommit.
//   node tools/miljo-niva.mjs     → tabell, och shots/miljo-niva-*.wav
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { spawnSync } from 'child_process';
import fs from 'fs';

const srv = await startServer(8988);
const b = await chromium.launch();
const pg = await b.newPage();
await pg.route('**/audio/amb/{landsbygd_gok,brand_stor}.m4a', (r) => r.fulfill({ status: 200, contentType: 'audio/mp4', body: fs.readFileSync(`ljud-app/amb/${r.request().url().split('/').pop()}`) }));
await pg.goto('http://127.0.0.1:8988/privacy.html');
const LAGEN = {
  salen: { fx: [[0.6, 'tap'], [2.5, 'tap'], [3, 'note_tear'], [5, 'tap'], [6, 'depart'], [9, 'tap'], [12, 'coins'], [15, 'tap'], [18, 'door'], [21, 'tap'], [24, 'return'], [25.5, 'chest'], [27, 'coins'], [30, 'tap'], [33, 'equip'], [36, 'tap'], [39, 'quill'], [42, 'tap'], [45, 'board_new'], [48, 'tap'], [51, 'levelup'], [54, 'tap'], [57, 'coins']], amb: { brasa: 1, tavern: 0.4 + 0.6 * 3 / 6 } },
  striden: { fx: (() => { const a = []; for (let t = 1; t < 56; t += 0.45) a.push([t, ['hit', 'zap', 'arrow', 'hit'][Math.round(t * 20) % 4]]); a.push([57, 'success']); return a; })(), amb: { landsbygd: 1 } },
  brand: { fx: (() => { const a = []; for (let t = 1; t < 56; t += 0.45) a.push([t, ['hit', 'zap', 'arrow', 'hit'][Math.round(t * 20) % 4]]); return a; })(), amb: { brand: 1, landsbygd: 0.5 } },
};
const res = await pg.evaluate(async (LAGEN) => {
  const { _sound, miljoNiva } = await import('/js/sound.js');
  const FIL = { brasa: 'brasa_oppen_spis', tavern: 'tavern_medeltid', landsbygd: 'landsbygd_gok', brand: 'brand_stor' };
  const SR = 44100, LEN = 60;
  const tmp = new OfflineAudioContext(2, SR, SR);
  const hamta = async (u) => { try { const r = await fetch(u); if (!r.ok) return null; return await tmp.decodeAudioData(await r.arrayBuffer()); } catch { return null; } };
  const wav = (buf) => {
    const n = buf.length, ch = [buf.getChannelData(0), buf.getChannelData(1)], out = new DataView(new ArrayBuffer(44 + n * 4));
    const s = (o, t) => [...t].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
    out.setUint32(24, SR, true); out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); s(36, 'data'); out.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) out.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, ch[c][i])) * 32767, true);
    let bin = ''; const u8 = new Uint8Array(out.buffer); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const ut = {};
  for (const [lage, L] of Object.entries(LAGEN)) {
    // effekterna
    const fx = new OfflineAudioContext(2, SR * LEN, SR), m = fx.createGain(); m.gain.value = 0.9; m.connect(fx.destination);
    let filer = 0;
    for (const [t, n] of L.fx) {
      const fb = await hamta(`/audio/sfx/${n}.m4a`);
      if (fb) { filer++; const s = fx.createBufferSource(); s.buffer = fb; s.connect(m); s.start(t); continue; }
      const d = _sound.SYN[n]; if (!d) continue;
      const [type, freqs, len, gain] = d;
      freqs.forEach((f, i) => { if (!f) return; const o = fx.createOscillator(), g = fx.createGain(), t0 = t + i * len; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t0 + len * 1.8); o.connect(g); g.connect(m); o.start(t0); o.stop(t0 + len * 2); });
    }
    // miljön (nivån efter vilka effekter som finns, som i spelet)
    const filerFinns = filer > 0;
    const am = new OfflineAudioContext(2, SR * LEN, SR);
    for (const [n, k] of Object.entries(L.amb)) { const ab = await hamta(`/audio/amb/${FIL[n]}.m4a`); if (!ab) continue; const s = am.createBufferSource(), g = am.createGain(); s.buffer = ab; s.loop = true; g.gain.value = miljoNiva(n, filerFinns) * k; s.connect(g); g.connect(am.destination); s.start(0); }
    ut[lage] = { fx: wav(await fx.startRendering()), amb: wav(await am.startRendering()), kalla: filer ? `${filer} AI-filer` : 'syntljud', gain: Object.fromEntries(Object.entries(L.amb).map(([n, k]) => [n, +(miljoNiva(n, filerFinns) * k).toFixed(3)])) };
  }
  return ut;
}, LAGEN);
await b.close(); srv.close();
fs.mkdirSync('shots', { recursive: true });
const lufs = (f) => { const r = spawnSync('ffmpeg', ['-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 << 20 }); return Number([...String(r.stderr).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1]); };
for (const [lage, r] of Object.entries(res)) {
  fs.writeFileSync(`shots/miljo-niva-${lage}-fx.wav`, Buffer.from(r.fx, 'base64'));
  fs.writeFileSync(`shots/miljo-niva-${lage}-miljo.wav`, Buffer.from(r.amb, 'base64'));
  const f = lufs(`shots/miljo-niva-${lage}-fx.wav`), a = lufs(`shots/miljo-niva-${lage}-miljo.wav`);
  console.log(`${lage.padEnd(8)} effekter (${r.kalla}) ${f.toFixed(1)} LUFS · miljö ${a.toFixed(1)} LUFS ${JSON.stringify(r.gain)} · skillnad ${(f - a).toFixed(1)} dB`);
}
