# Överlämning – Dawnkeep Heroes (heroes-tycoon), 19 dec 2026 natt (avslutande)

## Läget nu
- **1.0 (bygge 2) är godkänd och ute i App Store (18 dec kväll)**, med alla fem köpen godkända.
  - **Självuppdatering 1.0.1 är släppt** (e3976a0, tagg v1.0.1) med rapportvalen u1, m4, a3, u3, m14, m15 och u4. Den ligger live på GitHub Pages och kontrollsumman stämmer.
  - Nästa självuppdatering släpps med `node tools/slapp.mjs 1.0.2 "…"`. Skriptet pushar själv med push.sh.
  - TestFlight: bygge 2 står som IN_BETA_TESTING och Carl som INSTALLED.
  - Kolla läget: `node asc/asc-app.mjs inskick`.
- **Inget arbete pågår.** Inga vakter, loopar eller köjobb körs, och grafikkortet används inte.
- **Senast gjort:** skärmskissen blev ett spelbart prov i 3D (avsnittet nedan). Carl har fått länken och väntas säga vad han tycker när han spelat.
- **Allt är committat och pushat** (99bd525 och den här överlämningen). Pusha med `bash tools/push.sh origin master`. En vanlig `git push` ger 403.

## Spelbart prov i 3D (18 dec natt)
- Artefakt: https://claude.ai/artifact/RETvA9NS65RZDffRYMM7qs (källa `tools/stilprov/spel/`, commit 5d3b245).
- Borgen, kartan (Gröndalsängarna), förberedelse, strid med slag/superslag (håll in)/förmågor/föremål, seger och nederlag, hjältar och butik (köpen avstängda).
- Reglerna kommer direkt ur `js/data.js`, `js/combat.js` och `js/state.js`. Provet sparar under `dawnkeep3d:` och rör inte appen.
- Monstren daggklump, gråtand och Gamle Bete är byggda i Blender (c40e7ec, `tools/blender/monster.py`). Övriga områden är låsta tills deras monster finns.
- Bygg: `node tools/stilprov/spel/bygg.mjs`. Prov: `node tools/stilprov/spel/prov.mjs [tools/stilprov/spel/dist/index.html]` → `shots/spel3d/`. Senaste prov: en hel strid till seger, INGA FEL.
- Kvar att finslipa: kartans kamera på stående telefon (nod 1 ligger i kanten), mer luft under figurerna i striden, och porträtt av de nya monstren (nu visas en ikon).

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

- **Stridsarenan (18 dec natt, Carl: «superslag och massa animationer, partiklar, eld och spår efter svärdet … man ska kunna ladda upp sitt slag, alla trollformler ska vara animationer och effekter … 6–10 per hjälte … monstren ska också ha slag»):**
  - Artefakt: https://claude.ai/artifact/5r7FDnMBj3pD67jxLAKJgV. Välj hjälte, Slag (växlar slag 1/2), håll in Superslag för att ladda (nivå 1–3), Förmåga 1 och 2, Törnlingen anfaller och ▶ Visa alla drag.
  - Varje hjälte har 8 rörelser i Blender (`tools/blender/rorelser.py`): slag1, slag2, ladda, super, trollA, trollB, hit, seger. Törnlingen har attack, hit och dod.
  - Effektmotorn: `tools/stilprov/arena/fx.js` (partiklar, svärdsspår, blixtar, pelare, kupoler, explosioner, aura, rankor, ekobilder, hitstop och slowmotion). Dragen med namn, träffar och effekter per bildruta: `arena/drag.js`. Scenen, kameran och knapparna: `arena/arena.js` och `arena/index.html`.
  - Granska: `node tools/stilprov/arena/prov.mjs <hjälte ...>` ger `shots/arena/<hjälte>.jpg` (en rad per drag, stegad klocka). Telefonprov: `node tools/stilprov/arena/ui-prov.mjs` (kräver `dist/`).
  - Bygg artefakten: `node tools/stilprov/arena/bygg.mjs <utmapp>` packar three och arenan i ett skript, modellerna som base64-.txt i `m/` (artefakten serverar inte .glb) och ansiktena i `a/`. Publicera om med Artifact `url` ovan och samma `files`-lista.

- **Arenan version 3 (18 dec, Carl: «mer mun och detaljer i ansiktet som visar arg, glad … som anime»; «Divine Protection täcker bara halva gubben»; «svingarna är halva och går inte igenom med kroppen»; «alla ska kunna slå fienden med sitt vapen»):**
  - **Ansikten:** `tools/blender/ansikte.py` ritar 8 uttryck per hjälte (neutral, blunk, arg, skrik, glad, seger, ont, fokus) och 5 för törnlingen (neutral, blunk, skrik, ont, dod) som `tools/blender/ansikten/jpg/<namn>-<uttryck>.jpg`. Neutral bakas fortfarande in i GLB:n som `ansikten/<namn>.png`. Alla nio tar ungefär 6 minuter. Ark: `python tools/blender/ansikten_ark.py` ger `shots/ansikten/uttryck.jpg`.
  - Arenan byter bild i ansiktsmaterialet per rörelse (`KLIPP_U` i arena.js) och blinkar var 2–5 sekund. Knappen 🙂 Ansikten visar alla uttryck i närbild. Närbildsprov: `node tools/stilprov/arena/ansikte-prov.mjs <hjälte ...>` ger `shots/ansikten/<hjälte>-arena.jpg`.
  - Rättat gammalt fel: munnen i neutralt läge ritades aldrig för sex av hjältarna.
  - **Kupolen** (`kupol()` i fx.js) är äggformad och 3 enheter hög för skydd runt kroppen, så den täcker från fötterna till över huvudet.
  - **Rörelserna** är omgjorda av en granskningsagent: alla slag dras tillbaka, passerar målet och följer igenom med kroppen. Pell har stavstöt och stavslag, Fenna Bågslag, Bodo en riktig rundspark. Före/efter och kvarvarande brister: `tools/stilprov/arena/ANIMATIONSGRANSKNING.md`.
  - **Hela spelet som bilder:** `node tools/genomgang.mjs` ger 45 bilder i `shots/genomgang/` (guide, borg, hjältar, karta, uppdrag, boss, vänner, butik). Artefakt: https://claude.ai/artifact/EwzCePKTDjYoJ6Df5RbeyF. Spelet har inget gille.

- **Skärmskiss av hela spelet i animestil (18 dec kväll, Carl: «visa mig hemskärmen och allt annat, hur skulle spelet se ut så här?»):** designyta https://claude.ai/artifact/F2tfS2omfebSYSL4ykVsLw med elva telefonskärmar (start, borgen, hjältarna, en hjälte, kartan, förberedelse, striden, superslaget, seger, ny hjälte, butiken).
  - Bilderna: `node tools/stilprov/mockup/bilder.mjs [namn ...]` ger `shots/mockup/*.jpg`. `scen.js` bygger borgen (`scen=borg`), kartområdena (`scen=karta&omr=ang|skog|krypta|glod`), striden (`scen=strid&lage=start|seger`), porträtt (`scen=portratt&hjalte=&u=`), helfigur och gruppbild i 3D med arenans toon. Arenabilderna (`a-*`) tas ur själva arenan.
  - Designytans källfiler ligger i scratchpaden (`design/project/*.dc.html`). Är de borta: läs artefaktens filer med Artifact `read` och `path`.
  - Carl har fått frågan om han säger ja till stilen. Spelet (1.0/1.0.1 i App Store) har fortfarande den gamla grafiken.

## Väntar
0. **Carls omdöme om det spelbara 3D-provet** (https://claude.ai/artifact/RETvA9NS65RZDffRYMM7qs). Det är ett prov vid sidan av appen. Inget i App Store är ändrat.
1. **Carls ja eller nej till att bygga om spelet i animestil (skärmskissen och arenan version 3), och om han vill ha ett förslag på ett gille.** Säger han ja: striden byggs om i 3D först, sedan monstren och bossarna (bara törnlingen finns), sedan menyerna. Det kräver ett nytt bygge till App Store. Räcker detaljnivån? Vilka av de åtta ska behållas eller göras om, och ska Brann bli en ny klass? Vilka drag och effekter ska justeras?
   - Bygg inte om hela spelet i ny stil innan han har sagt ja.
   - Den nya stilen släpps först efter att 1.0 är godkänd, enligt hans val.
2. ~~Apples granskning av 1.0~~ Klart 18 dec: godkänd, och 1.0.1 är släppt som självuppdatering.

## Nästa steg när jag väcks
- **Har Carl spelat 3D-provet:** gör det han säger i `tools/stilprov/spel/`, kör `node tools/stilprov/spel/bygg.mjs` och `prov.mjs tools/stilprov/spel/dist/index.html` (ska sluta med INGA FEL) och uppdatera artefakten med samma `file_path` och `root` (`tools/stilprov/spel/dist`, filerna i m/, a/ och b/). Utan nya önskemål: finslipa kartans kamera på stående telefon, ta porträtt av daggklump, gråtand och Gamle Bete (`tools/stilprov/mockup/monsterbilder.mjs`) och visa dem i tidslinjen och förberedelsen, och bygg Törnskogens monster (sporhatt, skymningsfladdermus, mossklump, Äldste Törnrygg) med `tools/blender/monster.py` så att område 2 kan låsas upp.
- **Har Carl svarat på prov 4:**
  - Vill han ha mer detaljer: gravyr i plåten, fler hårslingor, mönster i tyget (i `detalj.py`).
  - Säger han ja till stilen: bygg nästa monster (Gråtand, Daggklump) i hjalte.py med ett slag var i `MONSTER` i arena/drag.js.
  - Efter varje ändring: `bash tools/blender/bygg_alla.sh`, `node tools/stilprov/hjaltar.mjs`, `hjaltar_ark.py <vy>`, `hjaltar_rad.mjs`, `granska.mjs h_<namn> toon`, `film3d.mjs staende`.
  - Uppdatera artefakten. Källan är `stilsida/` i sessionens scratchpad (head, prov4, prov3, rest, script). Är den borta: läs artefakten och bygg om från dess HTML.
- **Kvar i rörelserna** (se ANIMATIONSGRANSKNING.md): Rowans Bakåthugg slutar högt bakom axeln, Pells stöt kommer i en liten båge, Bodos kross ~0,3 m till vänster, rundsparken i midjehöjd, Fennas båge passerar lågt, Rowans och Branns superslag går 0,1–0,2 m ner i marken.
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
  - Stridsarenan: `shots/arena/<hjälte>.jpg` (alla drag per hjälte, rad för rad), `shots/arena/ui-1..4.png` (telefonvyn). Commits 69ce310 (arenan) och 92b8404 (törnlingens dödsrörelse). Artefakten version 3: `shots/arena-slut/<hjälte>.jpg` (alla åtta INGA FEL), `shots/arena-granskning/` (agentens ark och före/efter), `shots/ansikten/`.
  - `shots/stilprov-alla.jpg` och `shots/stilprov-jamfor.jpg`.
- 3D-provet: `shots/spel3d/` (en hel spelgenomgång i telefonstorlek, INGA FEL), monstren i `shots/monster/`. Commits c40e7ec (monstren), 5d3b245 (spelet), 99bd525.
- Beslut: BESLUT.md, raderna från 17 dec om grafikprov 2, 3 och 4 och från 18 dec om stridsarenan.
- Rapporten: `D:\GamesProjects\kontrolltorn\app\rapporter\heroes-tycoon\index.html`.
