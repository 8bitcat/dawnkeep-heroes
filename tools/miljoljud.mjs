// Miljöljudet (slingorna Carl godkände 16 dec på «Slingor att godkänna»): kopierar dem från ljudbiblioteket,
// sänker dem till -23 LUFS (bara sänkning, så att inget klipper) och skriver m4a/AAC 44,1 kHz som spelets övriga ljud.
//
// SONNISS-REGELN: repot är publikt och GitHub Pages publicerar master. Sonniss-licensen förbjuder vidarespridning,
// så Sonniss-slingorna läggs i ljud-app/amb/ (står i .gitignore) och kommer bara med i App Store-bygget
// (app/build.mjs). Självuppdateringen (app/paket.mjs → build.mjs --ota) tar aldrig med dem.
// CC0-slingorna ligger i audio/amb/ och får följa med självuppdateringen.
//   node tools/miljoljud.mjs           gör alla som saknas
//   node tools/miljoljud.mjs --om      gör om alla
import fs from 'fs';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = ['D:/GamesProjects/ljudbibliotek/slingor', '/mnt/d/GamesProjects/ljudbibliotek/slingor'].find((p) => fs.existsSync(p));
export const SLINGOR = [
  { namn: 'brasa_oppen_spis', fil: 'eld/brasa_oppen_spis.m4a', licens: 'CC0 1.0' },
  { namn: 'tavern_medeltid', fil: 'fantasi/tavern_medeltid.m4a', licens: 'CC0 1.0' },
  { namn: 'landsbygd_gok', fil: 'ambient/landsbygd_gok.m4a', licens: 'Sonniss GameAudioGDC', sonniss: true },
  { namn: 'brand_stor', fil: 'eld/brand_stor.m4a', licens: 'Sonniss GameAudioGDC', sonniss: true },
  // CC0-reserven när en Sonniss-fil saknas (webben, självuppdatering efter 1.1): App Store-läget 17 dec
  { namn: 'bondgard_djur', fil: 'natur/bondgard_djur.m4a', licens: 'CC0 1.0' },
  { namn: 'lagereld', fil: 'eld/lagereld.m4a', licens: 'CC0 1.0' },
];
export const SONNISS = SLINGOR.filter((s) => s.sonniss).map((s) => s.namn);
export const mal = (s) => path.join(ROOT, s.sonniss ? 'ljud-app' : 'audio', 'amb', `${s.namn}.m4a`);

// ffmpeg skriver mätningen (integrerad ljudstyrka) på stderr
function lufsOf(f) {
  const r = spawnSync('ffmpeg', ['-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const m = [...String(r.stderr).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  return m ? Number(m[1]) : NaN;
}

export function gorMiljoljud({ om = false, tyst = false } = {}) {
  if (!LIB) throw new Error('ljudbiblioteket (D:/GamesProjects/ljudbibliotek/slingor) hittas inte');
  const gjorda = [];
  for (const s of SLINGOR) {
    const ut = mal(s);
    if (!om && fs.existsSync(ut)) continue;
    const src = path.join(LIB, s.fil);
    if (!fs.existsSync(src)) throw new Error(`saknas i biblioteket: ${src}`);
    fs.mkdirSync(path.dirname(ut), { recursive: true });
    const i = lufsOf(src), db = Math.min(0, -23 - i);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-af', `volume=${db.toFixed(2)}dB`, '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2', '-movflags', '+faststart', ut]);
    gjorda.push(`${s.namn}: ${i} → ${lufsOf(ut)} LUFS (${s.licens}) → ${path.relative(ROOT, ut)}`);
  }
  if (!tyst) console.log(gjorda.length ? gjorda.join('\n') : 'alla slingor finns redan');
  return gjorda;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) gorMiljoljud({ om: process.argv.includes('--om') });
