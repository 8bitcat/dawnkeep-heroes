// Kollar översättningarna i js/i18n/<språk>.js mot tools/texter.json (kör tools/texter.mjs först):
// alla nycklar finns, inga extra, samma {0}{1}…, samma antal \n,
// och korta knapptexter blir inte för breda. node tools/i18n-koll.mjs [de fr …]   → exit 1 vid fel
import fs from 'fs';
import { known } from '../js/font.js';
// i node finns ingen canvas: bredden uppskattas (systemtypsnittet, ungefär 4,6 punkter per tecken)
const textW = (s) => Math.round([...s].reduce((w, ch) => w + (/[mwMWÆŒ@]/.test(ch) ? 7 : /[ilIj.,:;'!|]/.test(ch) ? 2.4 : /[A-Z]/.test(ch) ? 5.6 : 4.6), 0));
const EN = JSON.parse(fs.readFileSync('tools/texter.json', 'utf8'));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync('js/i18n').filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
const ph = (s) => (s.match(/\{[\da-z]\}/g) || []).sort().join('');
const nl = (s) => (s.match(/\n/g) || []).length;
let fel = 0;
for (const id of ids) {
  const D = (await import(`../js/i18n/${id}.js?${Date.now()}`)).default;
  const err = [], warn = [];
  for (const k of Object.keys(EN)) {
    const t = D[k];
    if (typeof t !== 'string' || !t.trim()) { err.push(`saknas: ${JSON.stringify(k)}`); continue; }
    if (ph(t) !== ph(k)) err.push(`platshållare ${ph(k)} ≠ ${ph(t)}: ${JSON.stringify(k)}`);
    if (nl(t) !== nl(k)) err.push(`radbrytningar: ${JSON.stringify(k)}`);
    const bad = [...new Set([...t.replace(/\{[\da-z]\}/g, '')].filter((ch) => ch !== '\n' && !known(ch)))];
    if (bad.length) err.push(`tecken som typsnittet saknar ${bad.join(' ')}: ${JSON.stringify(t)}`);
    // korta etiketter (knappar, flikar): högst 40 % och 14 punkter bredare än engelskan
    const we = textW(k), wt = textW(t);
    if (k.length <= 24 && !k.includes('{') && wt > Math.max(we * 1.4, we + 14)) warn.push(`bred (${we}→${wt} pt): ${JSON.stringify(k)} → ${JSON.stringify(t)}`);
  }
  for (const k of Object.keys(D)) if (!(k in EN)) err.push(`extra nyckel: ${JSON.stringify(k)}`);
  console.log(`${id}: ${Object.keys(D).length} texter, ${err.length} fel, ${warn.length} breda`);
  for (const e of err) console.log('  FEL ' + e);
  for (const w of warn) console.log('  bred ' + w);
  fel += err.length;
}
process.exit(fel ? 1 : 0);
