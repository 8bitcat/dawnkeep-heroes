// Lägger in nya översättningar i spelets språkfiler: node tools/stilprov/spel/sprak/lagg-in.mjs <omgang.json>
// omgang.json = { "<språk>": { "English": "Översättning" } }. Nycklar som redan finns i en språkfil rörs inte.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const IN = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const [lang, d] of Object.entries(IN)) {
  const fil = path.join(ROT, 'js', 'i18n', lang + '.js');
  const gamla = (await import(pathToFileURL(fil).href + '?t=' + Date.now())).default;
  const nya = Object.entries(d).filter(([k]) => !(k in gamla));
  if (!nya.length) { console.log(lang, 'inget nytt'); continue; }
  let s = fs.readFileSync(fil, 'utf8'); const i = s.lastIndexOf('};');
  s = s.slice(0, i) + nya.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('') + s.slice(i);
  fs.writeFileSync(fil, s);
  const koll = (await import(pathToFileURL(fil).href + '?k=' + Date.now())).default;
  console.log(lang, '+' + nya.length, 'nu', Object.keys(koll).length);
}
