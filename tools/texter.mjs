// Samlar alla textpar [engelska, svenska] ur js/ (allt som L() får) → tools/texter.json { "English": "Svenska" }.
// node tools/texter.mjs   (översättningarna i js/i18n/<språk>.js har engelskan som nyckel)
import fs from 'fs';
const RE = /\[\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1\s*,\s*(['"`])((?:\\.|(?!\3)[^\\])*)\3\s*\]/g;
const unq = (q, s) => (q === '`' ? s : JSON.parse('"' + s.replace(/\\'/g, "'").replace(/"/g, '\\"') + '"'));
const ut = {};
for (const f of fs.readdirSync('js').filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync('js/' + f, 'utf8');
  for (const m of src.matchAll(RE)) { const en = unq(m[1], m[2]), sv = unq(m[3], m[4]); if (/[A-Za-z]/.test(en) && !/^#|^[a-z]{2}$/.test(en) && !(/^[a-z]+$/.test(en) && /^[a-z]+$/.test(sv) && en !== 'gold')) ut[en] = sv; }
}
fs.writeFileSync('tools/texter.json', JSON.stringify(ut, null, 1));
console.log(Object.keys(ut).length, 'texter,', Object.keys(ut).join(' ').length, 'tecken');
