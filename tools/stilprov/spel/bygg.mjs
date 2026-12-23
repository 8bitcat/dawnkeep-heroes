// Bygger 3D-spelet som en fristående sida: node tools/stilprov/spel/bygg.mjs [utmapp] [--app]
// Koden (spelet, three.js och spelets regler ur js/) packas till ett inbäddat skript. Modellerna läggs i m/ (base64-text
// för artefakten, som inte serverar .glb; som .glb med --app), ansiktsbilderna i a/, porträtten i b/ och typsnitten i fonts/.
// --app: till iPhone-appen (app/build.mjs --3d). Då sparar spelet i det riktiga sparläget och köpen är påslagna.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const esbuild = await import('file:///D:/GamesProjects/bredsida/node_modules/esbuild/lib/main.js').then((m) => m.default || m);
const HAR = path.dirname(fileURLToPath(import.meta.url)), STIL = path.resolve(HAR, '..'), ROT = path.resolve(STIL, '..', '..'), VENDOR = path.join(STIL, 'vendor');
const ARG = process.argv.slice(2), APP = ARG.includes('--app'), UT = path.resolve(ARG.find((a) => !a.startsWith('--')) || path.join(HAR, 'dist'));
for (const d of ['m', 'a', 'b', 'fonts']) { fs.rmSync(path.join(UT, d), { recursive: true, force: true }); fs.mkdirSync(path.join(UT, d), { recursive: true }); }

const three = { name: 'three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(VENDOR, 'three.module.js') }));
  b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(VENDOR, 'addons', a.path.slice('three/addons/'.length)) }));
} };
const r = await esbuild.build({ entryPoints: [path.join(HAR, 'spel.js')], bundle: true, format: 'esm', minify: true, write: false, plugins: [three], target: 'es2022', legalComments: 'none' });
const kod = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// alla figurer (h_*) och all miljö (m_*)
const modeller = fs.readdirSync(path.join(STIL, 'modeller')).filter((f) => /^(h|m)_[a-z0-9_]+\.glb$/.test(f)).map((f) => f.slice(0, -4)).sort();
for (const f of modeller) { const src = path.join(STIL, 'modeller', f + '.glb'); if (APP) fs.copyFileSync(src, path.join(UT, 'm', f + '.glb')); else fs.writeFileSync(path.join(UT, 'm', f + '.txt'), fs.readFileSync(src).toString('base64')); }
for (const f of fs.readdirSync(path.join(HAR, 'fonts'))) fs.copyFileSync(path.join(HAR, 'fonts', f), path.join(UT, 'fonts', f));
fs.copyFileSync(path.join(HAR, 'typsnitt.css'), path.join(UT, 'typsnitt.css'));
// «Fler spel»: appens egna ikoner när App Store-listan inte går att hämta (js/flerspel.js reserv)
const MORE = path.join(HAR, '..', '..', '..', 'img', 'more'); fs.rmSync(path.join(UT, 'img', 'more'), { recursive: true, force: true }); fs.mkdirSync(path.join(UT, 'img', 'more'), { recursive: true });
for (const f of fs.readdirSync(MORE)) if (f.endsWith('.jpg')) fs.copyFileSync(path.join(MORE, f), path.join(UT, 'img', 'more', f));
const AJ = path.join(ROT, 'tools', 'blender', 'ansikten', 'jpg');
for (const f of fs.readdirSync(AJ)) if (f.endsWith('.jpg')) fs.copyFileSync(path.join(AJ, f), path.join(UT, 'a', f));
const BJ = path.join(HAR, 'bilder');
for (const f of fs.readdirSync(BJ)) if (/^(p|pg|f|m)-[a-z-]+\.jpg$/.test(f)) fs.copyFileSync(path.join(BJ, f), path.join(UT, 'b', f));

let html = fs.readFileSync(path.join(HAR, 'index.html'), 'utf8');
html = html.replace(/<!--IMPORTMAP-->[\s\S]*?<!--\/IMPORTMAP-->/, '');
// köpskyddet (js/kopskydd.js) först av alla skript: köp som blir klara innan spelet lyssnar, priserna och «Försök igen»
if (APP) html = html.replace('<meta charset="utf-8">', () => '<meta charset="utf-8"><script>' + fs.readFileSync(path.join(ROT, 'js', 'kopskydd.js'), 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
html = html.replace(/<!--SKRIPT-->[\s\S]*?<!--\/SKRIPT-->/, () => `<script>window.MODELLER='m/';window.ANSIKTEN='a/';window.BILDER='b/';window.MODELL_B64=${!APP};${APP ? 'window.SPEL3D_APP=true;' : ''}window.MODELL_LISTA=${JSON.stringify(modeller)};</script>\n<script type="module">${kod}</script>`);
fs.writeFileSync(path.join(UT, 'index.html'), html);
const storl = (d) => fs.readdirSync(path.join(UT, d)).reduce((a, f) => a + fs.statSync(path.join(UT, d, f)).size, 0) / 1e6;
console.log(UT, `sida ${(html.length / 1e6).toFixed(2)} MB · modeller ${modeller.length} (${storl('m').toFixed(1)} MB) · ansikten ${fs.readdirSync(path.join(UT, 'a')).length} · bilder ${fs.readdirSync(path.join(UT, 'b')).length}`);
