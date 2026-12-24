# Överlämning – Dawnkeep Heroes (heroes-tycoon), 24 dec 2026

## 2.1 inskickad till App Review 24 dec kl. 09:12 (bygge 9, inskick 56e672f5, släpps själv efter godkännandet)
- **2.0 (bygge 6) är ute.** 2.1 innehåller balansen, omritningen, köpfixen och en rättning av 3D-världen. 3D-spelet går aldrig ut som självuppdatering. Kör inte `tools/slapp.mjs`.
- **3D-världen försvann i Safaris motor** när spelet sänkte upplösningen på en långsam telefon. Felet fanns i bygge 7 och 8 (bara TestFlight) och är rättat i `tools/stilprov/spel/motor.js`. Provat i Playwrights WebKit, inte på en riktig iPhone.
- **TestFlight:** 2.1 (9) är VALID och IN_BETA_TESTING, Carl är INSTALLED, inga kraschrapporter 24 dec.
- **Köpfixen** (`js/kopskydd.js` version 3, cherry-pick av 841a2ac) är med. `js/stats8.js` är kvar i version 1 med flit. Version 1 tar bara emot händelsens namn, så `kop_fel` kommer fram utan vara och utan Apples feltext tills version 2 är med.
- **Balansen:** I BALANS, 15 av 19 mål klaras och 4 är inte aktuella (mätt 2026-12-23 23:49 UTC, efter köpfixen).
- **Prov:** `tools/kop-prov.mjs` (låtsad App Store mot app/www, 70 kontroller), `prov.mjs`, `prov3d.mjs --app` och `omr-sprak.mjs` gav INGA FEL. Inget riktigt köp i TestFlight är gjort.
- **Texterna:** What's New för 2.1 på 15 språk i `app/appstore*.md`.
- **Butiksbilderna:** 15 språk, iPhone 6,9" och iPad 13", i `app/store/skarmbilder-3d/` (ligger inte i git). Görs om med `node tools/stilprov/spel/storebilder3d.mjs` efter `node app/build.mjs --3d`.
- **Kvar till inskicket, i den här mappen:**
  1. `node asc/asc-app.mjs nyversion --version 2.1`
  2. `node asc/asc-app.mjs version`
  3. `node asc/asc-app.mjs granskning`
  4. `node asc/asc-app.mjs bilder --om --mapp skarmbilder-3d`, och en gång till: alla rader ska då säga «redan samma 6 bilder» (läget COMPLETE och rätt kontrollsumma).
  5. `node asc/asc-app.mjs bygge` (ska säga bygge 9)
  6. `node asc/asc-app.mjs koll` (Kina ska vara avstängt)
  7. `node asc/asc-app.mjs skicka` (startprovet ingår, släpps automatiskt efter godkännande)
  8. `node asc/asc-app.mjs inskick`
- Alla fem köpen är APPROVED och inget nytt köp följer med.
- Grenen `balans` är ihopslagen med master (24 dec).

## Balansen (23 dec): klar på grenen `balans`, ska med i 2.1
- `js/balans.js` har alla siffror. Mät om med balansagenten (`node agent.mjs dawnkeep --fron 3 --samtidigt 2`, sedan `node krav.mjs dawnkeep`) om något i `js/` ändras.
- Slå ihop `balans` med master innan 2.1 byggs. Kör inte `tools/slapp.mjs` från den här koden.

## Omritningen (22 dec): klar, 2.0 (7) är VALID och IN_BETA_TESTING i TestFlight
- All grafik är omritad i spelets 3D-stil: världen, hjältarna, monstren, ikonerna, menyerna, titeln och porträtten. Grenen `omritning` är sammanslagen i master.
- Före och efter: https://kingensdator.taildec823.ts.net/rapport/heroes-tycoon-omritning/ (görs med `tools/omritning.mjs` och `tools/omr-sida.py`).
- Prov: alla 30 uppdrag, `prov.mjs`, `prov3d.mjs --app` och texten på 14 språk i 375×667 (`tools/omr-sprak.mjs`) gav INGA FEL. Likhetskollen: högst 9 %.
- Inte provat på en riktig iPhone: farten och färgikonerna i iOS WebKit. Titta på det först i TestFlight.
- **När 2.0 är godkänd: skicka in 2.1 direkt**, med omritningen och de 8 förslag som återstår i rapport 4 (listan `--vantar` nedan). Bygg förslagen till TestFlight under tiden, som 2.0 (8) och uppåt.
  - 2.1 behöver nya butiksbilder (`tools/stilprov/spel/storebilder3d.mjs`). De nuvarande visar den gamla grafiken.
  - 4p4 (PPO) görs i App Store Connect och 4p3 i de andra apparna, så de två följer inte med i själva bygget.

## Äldre: 2.0 (bygge 6) väntade på App Review (22 dec, nu ute)
- **Inskicket:** 7654bb4c-fe74-465a-9181-b6b234f9c460, WAITING_FOR_REVIEW sedan 22 dec 12:19. Det släpps automatiskt när det är godkänt (AFTER_APPROVAL) i 174 länder utan Kina. Carl sa ja 22 dec 10:3x: «gör alla fixar för dawnkeep och skicka sedan in det».
- **Bygge 6** innehåller 48 av 56 förslag i rapport 4 (alla 4u, 4m och 4a, 4s1, 4s2, 4s7, 4s8, 4p1, 4p2, 4p5, 4p6, 4p7 och 4p8) och de 74 nya texterna på 13 språk.
  - Commits f00a634 … 90cef54.
  - Bygget är VALID, IN_BETA_TESTING och Carl står som INSTALLED.
  - Loggen ligger i `bygg-2.0-6.log`.
- **Händelsen «Dawnkeep i 3D»** (2p8, id 6850641672) är inskickad (5405e631…).
  - Den publiceras 26 dec och pågår 27 dec–26 jan.
  - Länken är `dawnkeep://3d`, eftersom Apple kräver en länk. Schemat `dawnkeep` finns i bygget.
  - Ett avslag på händelsen påverkar inte appen.
- **Under granskningen:**
  - Ingen självuppdatering får gå ut, och 3D-spelet går aldrig som självuppdatering.
  - Koppla inte om bygget och dra inte tillbaka inskicket.
  - 2.0 (7) med omritningen är uppladdad. Nya ändringar byggs som 2.0 (8) till TestFlight: `bygg.sh dawnkeep 2.0 --3d` och sedan `asc-testflight.mjs`.
- **Kvar, märkt `--vantar` i tornet (rapporten heroes-tycoon, 48/56):**
  - 4s3 serverhändelser
  - 4s4 Game Center (`asc/asc-gamecenter.mjs` finns)
  - 4s5 veckoboss med vänner
  - 4s6 byggnadsvarianter i Blender
  - 4s9 nionde hjälten
  - 4p4 PPO, när 2.0 är READY_FOR_SALE
  - 4p9 händelseköp, efter 4s3
  - 4p3 Dawnkeep-kortet i andra appar, som görs av de apparnas sessioner
  - De första fem är det rekommenderade nästa arbetet, till 2.1 i TestFlight. Ta bort märket med `--inte-vantar <id>` när du börjar.
- **App Store-läget** heter nu «Miljöljud i tycoonspel» i ListAgents. Inskicks-id:t är redan rapporterat dit 22 dec, och ingen egen vänteloop läggs på granskningen.
- **När 2.0 är godkänd:**
  - Spara ett release-minne.
  - Starta PPO-testet (4p4).
  - Kolla `node asc/asc-event.mjs lage`.
- **Verktyg:**
  - `asc-app.mjs skicka` har nu startprovet: kraschrapporter i TestFlight för det kopplade bygget stoppar inskicket.
  - `asc-event.mjs skicka` återanvänder ett osänt utkast.
  - Prov på en kopia på NVMe: `C:/tmp/dk6` (node_modules är en länk till bramblegate-guild).

## Äldre: 20 dec 2026 kl. 16

## Läget 20 dec 16:00 (tornets stängningsväckning)
- Kollat med `node asc/asc-app.mjs inskick`: inget nytt inskick, senaste är 1.0 (a458431b…, COMPLETE). 2.0 står kvar i PREPARE_FOR_SUBMISSION med bygge 5, alla texter och bilder på 15 språk.
- **Det enda som väntar är Carls ja till 2.0 efter att han spelat.** Tornets startsignal räknas inte som jaet (App Store-läget 20 dec). Säger han ja: följ stegen 4–8 nedan (`node asc/asc-app.mjs skicka`, sedan händelsen 2p8 och bocka av 2p7/2p8).
- Väljer Carl förslag ur rapporten för bygge 4 (3u/3m/3a/3s/3p) först: bygg dem, nytt bygge med `bygg.sh dawnkeep 2.0 --3d`, och fråga om 2.0 ska skickas in med det nya bygget.
- Inga bakgrundsjobb, ingen vakt, inget i byggkön eller på grafikkortet.

## När du väcks
- **Läget 19 dec kväll:**
  - Version 2.0 finns i App Store Connect (PREPARE_FOR_SUBMISSION) med **bygge 5** kopplat.
  - Bygge 5 = bygge 4 + «Fler spel från 8bitcat» i inställningarna. Det är VALID, och Carl har det INSTALLED.
  - Texterna (What's New + 3D-beskrivningen) på 15 språk ligger i `app/appstore*.md`. De är **inte uppladdade än**: kör `node asc/asc-app.mjs version`.
  - 3D-bilderna är uppe för 13 av 15 språk. **Kvar: id och ms.** Kör `node asc/asc-app.mjs bilder --om --mapp skarmbilder-3d --sprak id,ms`. Den delade ASC-nyckeln gav 429 i flera timmar på kvällen 19 dec.
  - **UPPDATERAT 20 dec natt:** båda punkterna ovan är gjorda. Texterna på 15 språk och 3D-bilderna på alla 15 språk är uppe, och 2.0 är klar att skicka in med `node asc/asc-app.mjs skicka`. Det görs först när Carl har spelat och sagt ja (App Store-läget stoppade inskicket 20 dec). 2p7 och 2p8 står som `--vantar` i tornet.
  - Händelsebilderna finns i `app/store/event/dawnkeep3d/`.
  - Inget pågår, och inga bakgrundsjobb finns.
- **Ny rapport för 2.0 bygge 4 (19 dec kväll):** https://kingensdator.taildec823.ts.net/rapport/heroes-tycoon/. Bygge 5 har samma spel. Ingen spelkod ändrades.
  - Fem flikar med 55 förslag: 3u1–3u9, 3m1–3m16, 3a1–3a12, 3s1–3s9 och 3p1–3p9.
  - Källa: `kontrolltorn/app/rapporter/heroes-tycoon/`. Delarna ligger i `del/*.html|json`.
  - Sätts ihop med `node kontrolltorn/app/rapporter/_verktyg/dawnkeep3d-b4/satt-ihop.mjs` och kollas med `kolla.mjs <ut>`.
  - Verktygen `ux.mjs`, `spelmoment.mjs`, `film.mjs` och `remsa.py` ligger i samma mapp.
  - Bygge 3:s rapport ligger i `arkiv-2026-12-19-bygge3/`.
  - **När Carl väljer förslag i tornet:**
    - Bygg dem i hans ordning i `tools/stilprov/spel/`, en commit per del.
    - Kör `framsteg.mjs --rapport heroes-tycoon --klar <id>` och båda proven (INGA FEL).
    - Bygg nytt TestFlight-bygge med `bygg.sh dawnkeep 2.0 --3d`. 3D-spelet får aldrig gå som självuppdatering.
  - **Viktigast i rapporten:**
    - Dagens rad sticker ut på 390-skärmar (3u1).
    - Auto stannar på i alla strider (3m5, `startaStrid` nollar aldrig `BT.auto`).
    - Slagnamnen är svenska i alla språk (3a1, `arena/drag.js`).
    - Kameran tar inte hänsyn till figurens storlek: Skymningskungen syns bara till benen (3a2).
    - `kop_tryck_*` når inte tornets köptratt (3p1).
    - Nivåtaket 30 gör Skymningstornets mardröm (35–40) omöjlig (3s7).
    - 0 hämtningar sedan 18 dec, eftersom produktsidan visar den gamla grafiken.
  - **Väljer Carl förslag före inskicket:** fråga honom om 2.0 (5) ska skickas in som det är eller vänta på ett bygge med förslagen.
- **Det enda som väntar är Carls ja till 2.0 (App Store-läget frågar honom).**
- **Säger Carl ja, skicka in 2.0 (5) så här** (steg 1–4 är redan avbockade 19 dec: VALID, inskickskoll 0 fel, likhetskoll 9 %, inte i NAMNVAL; kolla CHN med `koll`):
  1. Kolla att bygget är VALID.
  2. Kolla appen mot APPLE-FEL.md och de tio grundreglerna (likhetskollen ≤30 %).
  3. `grep -i heroes-tycoon /d/GamesProjects/NAMNVAL.md`
  4. CHN ska vara avstängt och släppet ska stå på AFTER_APPROVAL.
  5. Ladda upp skärmbilderna från `app/store/skarmbilder-3d/<språk>/` (iphone69-1…6, ipad-1…6, klara på 15 språk, git ignorerar mappen). Gör dem om med `node tools/stilprov/spel/storebilder3d.mjs` om mappen saknas.
  6. Händelsen 2p8: sätt `publish`/`start`/`slut` på `dawnkeep3d` i `asc/asc-event.mjs` (start när 2.0 är ute, högst 31 dagar). Ta fram bilderna med `tools/event-bilder.mjs` och kör `node asc/asc-event.mjs skapa dawnkeep3d`.
  7. Bocka av: `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport heroes-tycoon --klar 2p7`, sedan samma med `--klar 2p8`.
  8. Kolla `asc-testflight.mjs --bundle io.eightbitcat.dawnkeep` och säg version, bygge och inskicks-id till App Store-läget.
- **Bevis:**
  - BESLUT.md 2026-12-19 (alla delarna).
  - Commits 6284eab … 3a1691c.
  - `bygg-2.0.log`: bygge 5 VALID 19 dec kväll (job-000321), IN_BETA_TESTING, Carl INSTALLED.
  - Nyckeln svarade fortfarande 429 vid sista försöket (sent 19 dec). Prova `node asc/asc-app.mjs inskick` först – svarar den, kör id/ms-bilderna och `version`.
  - Proven `prov.mjs` och `_omrade-prov --alla`: INGA FEL.
- **Öppen fråga:** ingen, utom Carls omdöme om 2.0.

## Läget nu
- **App Store: 1.0 (bygge 2) är ute, med självuppdatering 1.0.1** (e3976a0) och alla fem köpen. Nästa självuppdatering av den gamla grafiken: `node tools/slapp.mjs 1.0.2 "…"`.
- **TestFlight: 2.0 = hela spelet i 3D-animestil.** **Bygge 2.0 (4)** (19 dec eftermiddag, logg `bygg-2.0.log`) har alla 43 förslagen ur 2.0-rapporten (Carl valde alla i tornet): se BESLUT.md 2026-12-19 och commits 6284eab … 7b9deed. Bygge 2.0 (3) var det första 3D-bygget. Inte inskickat till App Review – Carl spelar först.
- **Rapporten 2.0:** https://kingensdator.taildec823.ts.net/rapport/heroes-tycoon/ – 41/43 bockade. Kvar: **2p7** (produktsidan i 3D: bilderna är KLARA i `app/store/skarmbilder-3d/`, 15 språk × iPhone 6,9 + iPad, laddas upp när 2.0 skickas in) och **2p8** (In-App Event «Dawnkeep i 3D» i `asc/asc-event.mjs`, skickas när 2.0 skickas in).
- **Nytt i 3D-spelet (alla i `tools/stilprov/spel/`):** dagens gåva/uppgifter/jakter (raden ovanför Nästa uppdrag), fliken Vänner (1.0:s server, `js/vanner.js`), träningsarenan (Övningsgården), repliker när man trycker på en hjälte, Brann (klassen Bastion i `brann.js`, belöning efter sista spelbara bossen), mardröm (☠-knappen i uppdragsrutan när området har tre stjärnor överallt), vintern 19 dec–2 jan (`VINTER` i spel.js: snö, Frostvarg, vinterjakt). Texterna på 15 språk: `sprak/omgang1.json`, `omgang2.json`, `lagg-in.mjs`. Snabbprov med egna steg: `EXTRA=<skript> node tools/prov3d.mjs <ut> sv lang [--app]`.
- Kolla läget: `node asc/asc-app.mjs inskick`. Pusha med `bash tools/push.sh origin master` (vanlig `git push` ger 403).
- **Inget arbete pågår** när bygge 2.0 (4) är VALID och Carls TestFlight-inbjudan är kollad. 2.0 ska inte skickas in förrän Carl sagt ja.

## 2.0 i TestFlight – 3D-spelet (19 dec)
- **Källa:** `tools/stilprov/spel/` (spel.js, strid3d.js, motor.js, borg.js, natur.js, miljo.js, guide.js, lagring.js). Reglerna kommer direkt ur `js/data.js`, `js/combat.js`, `js/state.js` och köpen ur `js/shop.js`.
- **Bygga appen:** `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/heroes-tycoon/ios-linux/bygg.sh dawnkeep 2.0 --3d` (från Git Bash med `MSYS_NO_PATHCONV=1`). `--3d` gör att `app/build.mjs --3d` lägger 3D-spelet i app/www via `node tools/stilprov/spel/bygg.mjs <www> --app` (modellerna som .glb, typsnitten lokalt). `build.mjs --3d --ota` vägrar: 3D-spelet släpps bara som nytt bygge.
- **I appen:** spelet fortsätter på spelarens riktiga sparfil från 1.0 (lagring.js utan prefix när `window.SPEL3D_APP`), riktiga köp + «Återställ köp», självuppdateringen får bara `notifyAppReady` och letar inte efter paket (annars skulle 1.0.x-paketen ersätta 3D-spelet). Capgo `resetWhenUpdate` byter till det inbyggda paketet när 2.0 installeras.
- **Innehåll:** alla fem områdena (ett område är spelbart när alla dess monster finns som `h_<id>.glb`), egen karta och eget slagfält per område, guide i fem steg (`guide.js`, öppnas igen med ? i borgen), monsterporträtt ur ansiktsbilderna.
- **Modellerna** (`tools/stilprov/modeller/`, 97 st, ~32 MB):
  - borgen `m_borg_*` (22): `blender -b --python tools/blender/miljo_borg.py -- [namn]`, bilder `shots/miljo-borg/`
  - naturen `m_n_*` (48): `tools/blender/miljo_natur.py`, provsida `tools/stilprov/spel/_natur-prov.mjs alla` → `shots/miljo-natur/`
  - monstren per område: `tools/blender/monster_{skog,krypta,glod,skymning}.py -- <id>` och `ansikte_{omr}.py`, kontrollbilder `tools/stilprov/mockup/monsterbilder_{omr}.mjs` → `shots/monster-{omr}/`. Gröndalens monster i `monster.py`.
- **Prov:** `PORT=8977 node tools/stilprov/spel/prov.mjs [app/www/index.html]` (hel genomgång, ska sluta INGA FEL) och `node tools/stilprov/spel/_omrade-prov.mjs [r ...] [--alla]` (strid i varje område → `shots/omraden/`). För appbygget: `MSYS_NO_PATHCONV=1 SID=/app/www/index.html`.
- **Kvar att se över:** prestanda på riktig iPhone (scenerna är 0,7–1,2 M trianglar med konturerna; blir det tungt: `ingenLinje` på bakgrunden i natur.js och lägre pixelRatio i motor.js), små animationsbrister som agenterna noterade (riddarens och kungens knäpiggar genom golvet när de faller, kungens mantel i hit), byggnadernas nivåvarianter (finns inte), vulkanen syns knappt på kartan.
- **Artefakten** https://claude.ai/artifact/RETvA9NS65RZDffRYMM7qs är kvar på provet från 18 dec (base64-modellerna blir nu för stora för en artefakt).

## Väntar
0. **Carls omdöme om 2.0 (4) i TestFlight.** Säger han ja: följ «När du väcks» överst. iPad-bilderna finns redan.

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

## Nästa steg när jag väcks
- **Har Carl spelat 2.0 i TestFlight:** gör det han säger i `tools/stilprov/spel/` (eller Blender-skripten), kör båda proven (INGA FEL) och bygg ett nytt TestFlight-bygge med `bygg.sh dawnkeep 2.0 --3d`. Säger han ja till att släppa: skicka in 2.0 till App Review enligt appstore-reglerna.
- **Har Carl svarat på prov 4:**
  - Vill han ha mer detaljer: gravyr i plåten, fler hårslingor, mönster i tyget (i `detalj.py`).
  - Säger han ja till stilen: bygg nästa monster (Gråtand, Daggklump) i hjalte.py med ett slag var i `MONSTER` i arena/drag.js.
  - Efter varje ändring: `bash tools/blender/bygg_alla.sh`, `node tools/stilprov/hjaltar.mjs`, `hjaltar_ark.py <vy>`, `hjaltar_rad.mjs`, `granska.mjs h_<namn> toon`, `film3d.mjs staende`.
  - Uppdatera artefakten. Källan är `stilsida/` i sessionens scratchpad (head, prov4, prov3, rest, script). Är den borta: läs artefakten och bygg om från dess HTML.
- **Kvar i rörelserna** (se ANIMATIONSGRANSKNING.md): Rowans Bakåthugg slutar högt bakom axeln, Pells stöt kommer i en liten båge, Bodos kross ~0,3 m till vänster, rundsparken i midjehöjd, Fennas båge passerar lågt, Rowans och Branns superslag går 0,1–0,2 m ner i marken.
- **Annars:** bygg Carls val ur rapporten för bygge 4 (3u/3m/3a/3s/3p, se överst). Listan nedan är 1.0-rapportens gamla val (17 dec), som ersattes av 3D-spelet:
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
