// Bygger app/www/ – Dawnkeep Heroes som det ligger i iPhone-appen (Capacitor). Spelet har inga byggsteg, så det här
// kopierar bara filerna och kontrollerar att index.html inte hämtar något utifrån (allt ska ligga lokalt, så att
// appen startar utan nät). Grafiken ritas i koden (js/sprites.js), ikonen och startbilden ligger i assets/ui/ och ljuden i audio/.
//   node build.mjs       (körs av "npm run sync", av app/paket.mjs och i codemagic.yaml)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const APP = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(APP, '..'), WWW = path.join(APP, 'www');
fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
for (const f of ['index.html', 'js', 'img', 'audio', 'assets']) {
  if (!fs.existsSync(path.join(ROOT, f))) { if (f === 'audio' || f === 'img') continue; throw new Error(`saknas i spelet: ${f}`); }
  fs.cpSync(path.join(ROOT, f), path.join(WWW, f), { recursive: true, filter: (src) => !/README\.md$/.test(src) && !/[\\/]_preview([\\/]|$)/.test(src) && !/manifest-(a|b)\.json\.bak$/.test(src) });
}
// Miljöljudet med Sonniss-licens (ljud-app/amb/, inte i git) följer bara med App Store-bygget. Licensen förbjuder
// vidarespridning, så självuppdateringen (app/paket.mjs kör build.mjs --ota, paketet läggs på GitHub Pages) tar
// aldrig med dem (BESLUT.md 2026-12-17). Saknas mappen görs den från ljudbiblioteket med tools/miljoljud.mjs.
const OTA = process.argv.includes('--ota');
const { SLINGOR, SONNISS, mal, gorMiljoljud } = await import(new URL('../tools/miljoljud.mjs', import.meta.url));
if (!OTA) {
  if (SLINGOR.some((s) => !fs.existsSync(mal(s)))) { try { gorMiljoljud({ tyst: true }); } catch (e) { console.warn(`⚠ miljöljudet kunde inte göras: ${e.message}`); } }
  for (const s of SLINGOR.filter((x) => x.sonniss)) {
    if (fs.existsSync(mal(s))) { fs.mkdirSync(path.join(WWW, 'audio', 'amb'), { recursive: true }); fs.copyFileSync(mal(s), path.join(WWW, 'audio', 'amb', `${s.namn}.m4a`)); }
    else console.warn(`⚠ App Store-bygget saknar miljöljudet ${s.namn} (kör node tools/miljoljud.mjs)`);
  }
} else {
  for (const n of SONNISS) fs.rmSync(path.join(WWW, 'audio', 'amb', `${n}.m4a`), { force: true });
}
if (fs.existsSync(path.join(ROOT, 'privacy.html'))) fs.copyFileSync(path.join(ROOT, 'privacy.html'), path.join(WWW, 'privacy.html'));

// appikonen och startbilden (assets/ui/, renderade av tools/ikon.mjs, RGB utan alfa) in i Xcode-katalogen
const XC = path.join(APP, 'ios', 'App', 'App', 'Assets.xcassets');
if (fs.existsSync(XC)) {
  const ikon = path.join(ROOT, 'assets', 'ui', 'appicon.png'), splash = path.join(ROOT, 'assets', 'ui', 'splash.png');
  if (!fs.existsSync(ikon) || !fs.existsSync(splash)) throw new Error('assets/ui/appicon.png eller splash.png saknas – kör node tools/ikon.mjs');
  fs.copyFileSync(ikon, path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'));
  for (const n of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.copyFileSync(splash, path.join(XC, 'Splash.imageset', n));
}

// index.html får inte hämta något utifrån (CDN, typsnitt …) – då startar appen inte utan nät och Apple klagar
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
if (/(src|href)\s*=\s*["']?(https?:)?\/\//i.test(html)) throw new Error('index.html hämtar något utifrån – lägg filen lokalt');
if (/"https?:\/\//.test(html.match(/<script type="importmap">[\s\S]*?<\/script>/)?.[0] || '')) throw new Error('importmap pekar på ett CDN');

// varning (stoppar inte): skript som laddas från ett CDN i spelkoden
const cdn = [];
(function leta(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { leta(p); continue; }
    if (!p.endsWith('.js')) continue;
    const m = fs.readFileSync(p, 'utf8').match(/https?:\/\/(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.g[a-z]+\.com)[^'"`\s]*/g);
    if (m) cdn.push(`${path.relative(WWW, p)}: ${m.join(', ')}`);
  }
})(path.join(WWW, 'js'));
if (cdn.length) console.warn(`⚠ spelkoden hämtar från CDN (fungerar inte utan nät):\n  ${cdn.join('\n  ')}`);

const antal = (function n(d) { let k = 0; for (const e of fs.readdirSync(d, { withFileTypes: true })) k += e.isDirectory() ? n(path.join(d, e.name)) : 1; return k; })(WWW);
const ver = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8').match(/VERSION = '([^']+)'/)?.[1];
console.log(`✓ app/www byggd${OTA ? ' (självuppdatering, utan Sonniss-ljud)' : ''}: ${antal} filer, spelversion ${ver}`);
