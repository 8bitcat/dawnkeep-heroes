// Bygger det spelbara provet som en fristående sida för artefakten: node tools/stilprov/spel/bygg.mjs [utmapp]
// Koden (spelet, three.js och spelets regler ur js/) packas till ett inbäddat skript. Modellerna läggs som base64 i m/,
// ansiktsbilderna i a/ och porträtten (tagna i 3D till skärmskissen) i b/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const esbuild = await import('file:///D:/GamesProjects/bredsida/node_modules/esbuild/lib/main.js').then((m) => m.default || m);
const HAR = path.dirname(fileURLToPath(import.meta.url)), STIL = path.resolve(HAR, '..'), ROT = path.resolve(STIL, '..', '..'), VENDOR = path.join(STIL, 'vendor');
const UT = path.resolve(process.argv[2] || path.join(HAR, 'dist'));
for (const d of ['m', 'a', 'b']) fs.mkdirSync(path.join(UT, d), { recursive: true });

const three = { name: 'three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(VENDOR, 'three.module.js') }));
  b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(VENDOR, 'addons', a.path.slice('three/addons/'.length)) }));
} };
const r = await esbuild.build({ entryPoints: [path.join(HAR, 'spel.js')], bundle: true, format: 'esm', minify: true, write: false, plugins: [three], target: 'es2022', legalComments: 'none' });
const kod = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// alla figurer (h_*) utom Brann (ingen klass i spelet än) och all miljö (m_*)
const modeller = fs.readdirSync(path.join(STIL, 'modeller')).filter((f) => /^(h|m)_[a-z0-9_]+\.glb$/.test(f) && f !== 'h_brann.glb').map((f) => f.slice(0, -4)).sort();
for (const f of modeller) fs.writeFileSync(path.join(UT, 'm', f + '.txt'), fs.readFileSync(path.join(STIL, 'modeller', f + '.glb')).toString('base64'));
const AJ = path.join(ROT, 'tools', 'blender', 'ansikten', 'jpg');
for (const f of fs.readdirSync(AJ)) if (f.endsWith('.jpg')) fs.copyFileSync(path.join(AJ, f), path.join(UT, 'a', f));
const BJ = path.join(ROT, 'shots', 'mockup');
for (const f of fs.readdirSync(BJ)) if (/^(p|pg|f)-[a-z-]+\.jpg$/.test(f)) fs.copyFileSync(path.join(BJ, f), path.join(UT, 'b', f));

let html = fs.readFileSync(path.join(HAR, 'index.html'), 'utf8');
html = html.replace(/<!--IMPORTMAP-->[\s\S]*?<!--\/IMPORTMAP-->/, '');
html = html.replace(/<!--SKRIPT-->[\s\S]*?<!--\/SKRIPT-->/, () => `<script>window.MODELLER='m/';window.ANSIKTEN='a/';window.BILDER='b/';window.MODELL_B64=true;window.MODELL_LISTA=${JSON.stringify(modeller)};</script>\n<script type="module">${kod}</script>`);
fs.writeFileSync(path.join(UT, 'index.html'), html);
const storl = (d) => fs.readdirSync(path.join(UT, d)).reduce((a, f) => a + fs.statSync(path.join(UT, d, f)).size, 0) / 1e6;
console.log(UT, `sida ${(html.length / 1e6).toFixed(2)} MB · modeller ${modeller.length} (${storl('m').toFixed(1)} MB) · ansikten ${fs.readdirSync(path.join(UT, 'a')).length} · bilder ${fs.readdirSync(path.join(UT, 'b')).length}`);
