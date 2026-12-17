# Överlämning – Dawnkeep Heroes (heroes-tycoon), 17 dec 2026 kl. 22 (avslutande)

## Läget nu
- **1.0 (bygge 2) ligger hos App Review.**
  - Skickades in 17 dec 14:48 med inskicks-id `a458431b-5b1b-4cf8-a8e7-8fe9852ede7c`, i läget WAITING_FOR_REVIEW, och släpps automatiskt efter godkännandet (AFTER_APPROVAL).
  - Alla fem köpen i appen ingår i samma inskick.
  - TestFlight: bygge 2 står som IN_BETA_TESTING och Carl som INSTALLED.
  - Kolla läget: `node asc/asc-app.mjs inskick`.
- **Inget arbete pågår.** Inga vakter, loopar eller köjobb körs, och grafikkortet används inte.
- **Commits är inte pushade.** Pusha med `bash tools/push.sh origin master`. En vanlig `git push` ger 403.

## Klart
- **Rapportval:** 7 av 44 är klara (u1, m4, a3, u3, m14, m15, u4). u5 är markerad som pågående (`--nu`).
- **Grafikprov 1:** former byggda i koden (3D facett/mjuk/toon, pixel, 2D poly).
  - Filer: `tools/stilprov/stil3d.html`, `foto.mjs`, `pixel.py`.
- **Grafikprov 2:** Rowan och Törnling modellerade i Blender, med skelett och rörelserna idle, attack och hit, i en stridsscen med effekter.
  - Skript: `tools/blender/lib.py`, `rowan.py` och `tornling.py`. De skriver `tools/stilprov/modeller/*.glb`.
  - Granskning och film: `tools/stilprov/modell.html`, `granska.mjs`, `strid3d.html`, `film3d.mjs`.
  - Blender: `D:\Tools\blender-4.5.15-windows-x64\blender.exe -b --python tools/blender/rowan.py`.
  - three.js ligger i `tools/stilprov/vendor/`, som git ignorerar. Kopiera den från santa-surfer och jsdelivr three@0.170.0 om den saknas.
  - Artefakten: https://claude.ai/artifact/JR6b1vprPy6rZ5S7EBBtdi (version 2, prov 2 överst).

- **Grafikprov 3 (17 dec kväll):** åtta animehjältar i gotisk kraftrustning och törnlingen som animemonster.
  - Bygg alla: `bash tools/blender/bygg_alla.sh [namn ...]` (ansikten med `ansikte.py`, fabriken i `fabrik.py`, figurerna i `hjalte.py`, färgerna i `hjaltar_data.py`). Det tar 15 sekunder och skriver `tools/stilprov/modeller/h_*.glb`.
  - Bilder: `node tools/stilprov/hjaltar.mjs`, `hjaltar_ark.py <vy>` och `hjaltar_rad.mjs`. Striden: `strid3d.html?hjalte=h_rowan&monster=h_tornling`.
  - Artefakten (version 3, prov 3 överst): https://claude.ai/artifact/JR6b1vprPy6rZ5S7EBBtdi

- **Grafikprov 4 (17 dec sent, Carl: «du måste ha mycket mer detaljer»):** detaljlagret `tools/blender/detalj.py` (klassen `Detaljhjalte`, som hjalte.py använder) ger fingrar, axelskal i lager med lister, nitar och filigran, räfflad bröstplåt med glödlinjer, magplåtar, knän med vingar, ledade stövlar, bälten med väskor och kedjor och mantel med foder.
  - `tools/stilprov/linjer.js` (LinjePass) ritar innerlinjer i båda visarna. Stäng av med `?linjer=0`.
  - `group()` i fabrik.py bakar in platsen i nätet. Vapen byggs runt origo med handtaget i origo.
  - Glödstyrkan per hjälte: `glodstyrka` i hjaltar_data.py (Brann 2,2, Fenna 3, annars 5).
  - Törnlingen har klohänder, taggrygg, magfjäll, barkplåtar, vårtor, kranium och svampar.
  - Artefakten (version 4, prov 4 överst): https://claude.ai/artifact/JR6b1vprPy6rZ5S7EBBtdi

## Väntar
1. **Carls svar på prov 4 (och 3).** Räcker detaljnivån? Vilka av de åtta ska behållas eller göras om, och ska Brann bli en ny klass? Bara Rowan och törnlingen har hugg och träff. De andra har bara vila.
   - Bygg inte om hela spelet i ny stil innan han har sagt ja.
   - Den nya stilen släpps först efter att 1.0 är godkänd, enligt hans val.
2. **Apples granskning av 1.0.** När 1.0 är godkänd släpps rapportvalen med självuppdatering via `tools/slapp.mjs`, och klart.mjs-notiserna skickas.

## Nästa steg när jag väcks
- **Har Carl svarat på prov 4:**
  - Vill han ha mer detaljer: gravyr i plåten, fler hårslingor, mönster i tyget (i `detalj.py`).
  - Säger han ja till stilen: ge alla åtta hugg, träff och specialanfall (som `ROWAN_EXTRA` i hjalte.py) och bygg nästa monster (Gråtand, Daggklump) i hjalte.py.
  - Efter varje ändring: `bash tools/blender/bygg_alla.sh`, `node tools/stilprov/hjaltar.mjs`, `hjaltar_ark.py <vy>`, `hjaltar_rad.mjs`, `granska.mjs h_<namn> toon`, `film3d.mjs staende`.
  - Uppdatera artefakten. Källan är `stilsida/` i sessionens scratchpad (head, prov4, prov3, rest, script). Är den borta: läs artefakten och bygg om från dess HTML.
- **Annars:** fortsätt rapportvalen i ordning:
  - u5 u6 u7
  - m2 m6 m8 m9 m11 m13 m17 m19
  - a1–a10, s1–s8, p1–p9
  - För varje del: en commit, en rad i BESLUT.md och `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport heroes-tycoon --klar <id>`.
  - Undantag: p6–p9 kräver nya köp och ett nytt bygge, p9 rekommenderas inte, och Apple Search Ads kräver Carls ja.
- **När 1.0 är godkänd:**
  - Släpp med `tools/slapp.mjs`.
  - Skicka klart-notiserna.
  - Skriv release-minnet.

## Öppna frågor
- Ska spelet byta till 3D-figurer byggda i Blender? Varje figur gör appen ungefär 0,5 MB större, och figurerna ritas inte längre i spelkoden. Carl bestämmer.

## Bevis
- Bilder och filmer:
  - `shots/modell/` innehåller arken (`h_rowan-toon-ark.jpg`, `h_tornling-toon-ark.jpg`), `fore-efter.jpg`, `strid-staende.mp4` och `strid-liggande.mp4`.
  - `shots/hjaltar/` innehåller prov 4: `rad.png` och `ark-fram/sida/bak/ansikte.jpg`.
  - Commits för prov 4: 4c1f52a (detaljrundan) och b8fab10 (BESLUT och överlämning).
  - `shots/stilprov-alla.jpg` och `shots/stilprov-jamfor.jpg`.
- Beslut: BESLUT.md, raderna från 17 dec om grafikprov 2, 3 och 4.
- Rapporten: `D:\GamesProjects\kontrolltorn\app\rapporter\heroes-tycoon\index.html`.
