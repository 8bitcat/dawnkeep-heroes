// Bygger stridsarenan som en fristående sida för artefakten: node tools/stilprov/arena/bygg.mjs <utmapp>
// three.js och arenan packas till ett inbäddat skript (artefakten tillåter bara inbäddade skript eller CDN),
// modellerna läggs i m/ och ansiktsbilderna plockas ur modellerna till a/ (Safari kan stoppa bilder inne i GLB-filen).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const esbuild = await import('file:///D:/GamesProjects/bredsida/node_modules/esbuild/lib/main.js').then((m) => m.default || m);
const HAR = path.dirname(fileURLToPath(import.meta.url)), STIL = path.resolve(HAR, '..'), VENDOR = path.join(STIL, 'vendor');
const UT = path.resolve(process.argv[2] || path.join(HAR, 'dist'));
fs.mkdirSync(path.join(UT, 'm'), { recursive: true }); fs.mkdirSync(path.join(UT, 'a'), { recursive: true });

const three = { name: 'three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(VENDOR, 'three.module.js') }));
  b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(VENDOR, 'addons', a.path.slice('three/addons/'.length)) }));
} };
const r = await esbuild.build({ entryPoints: [path.join(HAR, 'arena.js')], bundle: true, format: 'esm', minify: true, write: false, plugins: [three], target: 'es2022', legalComments: 'none' });
const kod = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const namn = ['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann', 'tornling'];
for (const n of namn) {
  const src = path.join(STIL, 'modeller', `h_${n}.glb`); fs.writeFileSync(path.join(UT, 'm', `h_${n}.txt`), fs.readFileSync(src).toString('base64'));
}
// ansiktsuttrycken (alla hjältar och törnlingen) som jpg
const AJ = path.resolve(STIL, '..', 'blender', 'ansikten', 'jpg');
for (const f of fs.readdirSync(AJ)) if (f.endsWith('.jpg')) fs.copyFileSync(path.join(AJ, f), path.join(UT, 'a', f));

let html = fs.readFileSync(path.join(HAR, 'index.html'), 'utf8');
html = html.replace(/<!--IMPORTMAP-->[\s\S]*?<!--\/IMPORTMAP-->/, '');
html = html.replace(/<!--SKRIPT-->[\s\S]*?<!--\/SKRIPT-->/, () => `<script>window.MODELLER='m/';window.ANSIKTEN='a/';window.MODELL_B64=true;</script>\n<script type="module">${kod}</script>`);
fs.writeFileSync(path.join(UT, 'index.html'), html);
console.log(UT, (html.length / 1e6).toFixed(2) + ' MB sida', fs.readdirSync(path.join(UT, 'a')).length, 'ansikten');
