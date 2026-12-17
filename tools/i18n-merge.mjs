// Fyller på js/i18n/<språk>.js: node tools/i18n-merge.mjs saknas            → tools/i18n-saknas.json {en: sv} (det som saknas i något språk)
//                                node tools/i18n-merge.mjs <id> <fil.json>   → lägger in {en: översättning}, tar bort nycklar som inte längre används,
//                                                                              och skriver filen i samma ordning som tools/texter.json
import fs from 'fs';
const EN = JSON.parse(fs.readFileSync('tools/texter.json', 'utf8'));
const ids = fs.readdirSync('js/i18n').filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
const load = async (id) => (await import(`../js/i18n/${id}.js?${Date.now()}`)).default;
const [a, b] = process.argv.slice(2);
if (a === 'saknas') {
  const ut = {};
  for (const id of ids) { const D = await load(id); for (const k of Object.keys(EN)) if (typeof D[k] !== 'string' || !D[k].trim()) ut[k] = EN[k]; }
  fs.writeFileSync('tools/i18n-saknas.json', JSON.stringify(ut, null, 1));
  console.log(Object.keys(ut).length, 'texter saknas → tools/i18n-saknas.json');
} else {
  const D = await load(a), add = JSON.parse(fs.readFileSync(b, 'utf8'));
  const out = {};
  for (const k of Object.keys(EN)) { const t = add[k] ?? D[k]; if (typeof t === 'string') out[k] = t; }
  const body = Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n');
  fs.writeFileSync(`js/i18n/${a}.js`, `export default {\n${body}\n};\n`);
  console.log(a, Object.keys(out).length, 'texter');
}
