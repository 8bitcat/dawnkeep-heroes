# Animationsgranskning 18 dec – svingar hela vägen igenom

Carl: «en del svingar är halva, de går liksom inte igenom med kroppen» och «låt alla karaktärer kunna slå fienden med sitt vapen».

## Så granskades det

- Vapenspetsens bana mättes bild för bild i modellen: x = hjältens vänster(+)/höger(−), z = framåt, y = höjd.
  Målet är monstrets bröst, ungefär (0, 1,3, avst).
- Arken gjordes ovanifrån och snett med banan inritad, och sedan i arenan med effekterna
  (`shots/arena-granskning/<hjälte>.jpg`).
- **Vridningen är kontrollerad:** spine/chest/hips Y negativ flyttar höger axel bakåt (mätt på Bodos axel).
- **Vågräta svingar:** sätt överarmen ut åt sidan (höger Z −90, vänster Z +90). Då styr X vinkeln i vågplanet:
  10 = ut åt sidan, 90 = rakt fram och 150 = snett över till andra sidan.
  Med Z nära 0 och X högt blir Z bara en rullning av armen. Det var därför de gamla svepen stannade framför kroppen.

## Granskningslista (före → efter)

| Hjälte | Rörelse | Före | Efter | Träffbild före → efter |
|---|---|---|---|---|
| Rowan | slag1 Snabbhugg | Hugget gick ner men kroppen följde knappt med. Ingen höftvridning, och träffen låg i slutet av slaget. | Uppladdning med vridning bort och vikten bak. Hugget går ovanifrån genom målet och ner till marken, med höft, bål och steg. Uppföljningen hålls 4 bilder. | 11 → **12** |
| Rowan | slag2 Bakåthugg | **Halvt:** svärdet gick från höger axel och stannade framför kroppen till höger. | Vågrätt: från vänster sida genom målet (bild 12, i brösthöjd) och ut till höger med hela överkroppen. | 12 → **12** (spår 7–17) |
| Rowan | super Gryningshugget | Fungerade (hopp och hugg ner i marken), men träffbilden låg när svärdet redan var i marken. | Rörelsen är oförändrad. Träffen ligger nu när svärdet passerar målet. | 14 → **12** (stjärnregnet 18 → 16) |
| Rowan | trollA Sköldslag | Stötte fram och stannade. | Vrider bort, stöter med höften och följer igenom åt höger. Ett spår på vänster hand har lagts till. | 11/12 (oförändrad) |
| Mira | slag1 Klubbslag | **Halvt:** klubban stannade pekande framåt. | Klubban går ovanifrån genom målet och ner förbi höften, med steg och böjd överkropp. | 11 (oförändrad, spår 5–17) |
| Mira | slag2 Svepslag | **Halvt:** armen var redan på väg över när träffen kom och stannade framför bröstet. | Vågrätt från höger sida genom målet och runt till vänster sida. | 12 → **11** |
| Pell | slag1 Arkan stöt | Skott med vänster hand. | **Närstrid:** staven dras tillbaka och stöts fram mot målet med djupt utfall. Den arkana effekten (lila ring och gnistor) sitter vid stavens topp. Projektilen är borttagen. `narstrid: true`, `avst: 1.25`, spår på 'stav'. | → **11** |
| Pell | slag2 Stavslag | **Halvt:** stannade framför kroppen. | Vågrätt från höger genom målet och runt till vänster. | 12 → **11** |
| Kit | slag1 Korshugg | Träffen låg i slutet. Dolkarna stannade ute vid sidorna i midjehöjd. | Börjar korsat högt och går snett ner genom målet och ut förbi höfterna, med steg. | 9 → **8** (spår 5–14) |
| Kit | slag2 Snurrhugg | **Halvt:** snurren slutade med dolken pekande mot målet och stannade där. | Ett helt varv, sedan ett vågrätt hugg genom målet och vidare till vänster, med hållning. | 12 → **15** (ekon 8 och 11, spår 6–19) |
| Kit | super Skuggdans | Två av tre träffar kom när dolkarna var bakom ryggen. | Rörelsen är oförändrad. Träffarna ligger när dolkarna är framför. | 8/16/22 → **6/10/23** |
| Fenna | slag1 | Snabbskott (pil). | **Bågslag:** bågen (vänster hand) svingas vågrätt från vänster sida genom målet och runt till höger, med steg och vridning. Gröna gnistor och löv vid träff. `narstrid: true`, `avst: 0.9`, spår på 'bage'. Dubbelskottet är kvar som skott. | → **11** |
| Bodo | slag1 Snabba nävar | **Krossen var vriden åt fel håll:** höger axel gick bakåt när högernäven slog. | Jabben vrider höger axel bak. Krossen vrider höften och axeln fram, och bakre foten trycker ifrån. Uppföljning och hållning har lagts till. | 4/8 (oförändrad) |
| Bodo | slag2 Rundspark | **Såg ut som en bakåtspark:** höften och benet pekade fel. | Riktig rundspark: knät upp, höften vrids runt (Y 25 → 80 → 115) och benet sträcks och sveper från höger sida genom målet (bild 10, i midjehöjd) och vidare till vänster. Knät dras tillbaka efteråt. | 11 → **10** (spår 5–16) |
| Bodo | super Tusen nävar | Vridningen var åt fel håll på varje slag. | Rätt vridning: vänster slag drar höger axel bak, höger slag för den fram. | oförändrad |
| Aurelia | slag1 Lansstöt | Bra. | Oförändrad. | 11 |
| Aurelia | slag2 Uppåtsvep | **Träffen kom när lansen pekade rakt upp**, alltså i slutet av svepet. | Svepet kommer lågt från höger. Träffen kommer när lansen passerar målet, och sedan går lansen vidare upp över huvudet med steg upp på tå. | 12 → **11** |
| Aurelia | super Solstörtning | **Fel:** lansen pekade ut åt höger sida i både hoppet och stöten. | I hoppet dras lansen tillbaka längs underarmen. Sedan stöter hon snett ner genom målet mot marken. | 15 → **13** (spår 8–16) |
| Brann | slag1 Hammarslag | Träffen låg när hammaren redan låg i marken. | Uppladdning med vridning, hammaren genom målet (bild 12) och ner i marken med vikten fram. | 13 → **12** (spår 7–16) |
| Brann | slag2 Sköldstöt | Stötte fram och stannade. | Samma sköldslag som Rowan: vrider bort, stöter och följer igenom. Ett spår på vänster hand har lagts till. | 12 (oförändrad) |
| Brann | super Åskslaget | Hammaren gick en halv meter ner i marken, och träffen låg efter nedslaget. | Hammaren stannar vid marken. Träffen ligger när den passerar målet. | 14 → **12** |
| Törnling | attack Törnhugg | **Halvt och vid sidan:** svärdet gick 0,8 m till höger om hjälten och stannade framför. | Överkroppen vrids bort i uppladdningen och med i hugget. Svärdet går genom hjältens bröst (bild 13) och ner förbi höften, med hållning. | 14 → **13** (spår 9–19) |

Supers och förmågor som är trollformler eller skott (Miras, Pells och Fennas super och flera trollA/trollB) har inte ändrats.

## Ändrade filer

- `tools/blender/rorelser.py`: hjälpdelarna `BAK`, `STEG`, `STEG2`, `UTFALL`, `sving()` och `skoldslag()`, samt de rörelser som står ovan.
- `tools/blender/hjalte.py`: bara törnlingens `attack`.
- `tools/stilprov/arena/drag.js`: träffbilder (`fx`), spår (`spar`), Pells och Fennas nya närstridsdrag och Rowans och Branns spår på sköldhanden.
- Nya GLB: alla nio (`h_rowan`, `h_mira`, `h_pell`, `h_kit`, `h_fenna`, `h_bodo`, `h_aurelia`, `h_brann`, `h_tornling`). Inga Traceback i loggarna.

## Kvar som inte är helt bra

- Rowans Bakåthugg: uppladdningen hamnar bakom vänster axel, och svärdet slutar högt bakom höger axel. Själva passagen genom målet är bra.
- Pells stöt kommer i en liten båge från höger. Staven pekar åt höger i uppladdningen, så det är ingen helt rak stöt. Den slutar rakt mot målet med utfall.
- Bodos kross går lite till vänster om mitten (näven ungefär 0,3 m vänster om hans egen mittlinje).
- Rundsparken träffar i midjehöjd (cirka 1,0–1,1 m) och inte i brösthöjd.
- Fennas båge är kort, så spetsen passerar målet lågt (0,5–0,8 m).
- I Rowans och Branns supers går vapnet lite ner i marken (0,1–0,2 m).

## Bilder

- Efter, i arenan: `shots/arena-granskning/<hjälte>.jpg`.
  Raderna i Rowans ark är slag1, slag2, super och trollA. I hans slag2-rad syns träffsiffran två bilder för tidigt, eftersom arket togs innan träffbilden flyttades till 12.
- Före: `shots/arena-granskning/fore-efter/<hjälte>-fore.jpg` (gamla modeller, snett).
- Före och efter ovanifrån, med vapenbanan: `fore-efter/rowan-slag2-fore-ovanifran.jpg` och `rowan-slag2-efter-ovanifran.jpg`.
