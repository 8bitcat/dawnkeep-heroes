# Dawnkeep Heroes – servern

`https://dawnkeep.8bitcat.io` (även `https://dawnkeep.pixelcity-kbk-push.workers.dev`) · Cloudflare Worker
`dawnkeep` + en SQLite-Durable Object (`Hub`). Ingen cron (`crons = []`): kom tillbaka-pushen körs av hubbens
**larm** varje timme. Gratisnivån, ingen kostnad. Koden: [src/index.js](src/index.js). Klienten: [../js/vanner.js](../js/vanner.js).

Servern gör fyra saker: kompisar via sexsiffrig kod, dagens hemkomna grupper (så att kompisar kan jämföra), låna ut
en hjälte till vännerna (låntagaren tackar med guld) och push (kompispush, tackpush, kom tillbaka-push). Inget konto,
ingen inloggning, inga namn som spelaren skriver själv.

## Kontraktet

JSON in och ut. CORS släpper in `capacitor://localhost`, `https://dawnkeep.8bitcat.io` och `http://localhost[:port]`
(utveckling). Fel svarar `{ ok:false, fel:'…' }`. Klienten ska tåla att servern inte svarar.

| Väg | In | Ut |
|---|---|---|
| `POST /reg` | `{ id, namn, sprak, tz, token?, rang?, streak? }` | `{ kod }` |
| `POST /van` | `{ id, kod }` | `{ ok:true, vanner:[…] }` eller `{ ok:false, fel }` |
| `POST /van/bort` | `{ id, kod }` | `{ ok }` |
| `GET /vanner?id=&dag=` | | `{ kod, vanner:[{ kod, namn, rang, streak, idag, inne, lanad }] }` |
| `POST /dag` | `{ id, dag, stjarnor, tips, ledtradar, streak, rang }` | `{ ok }` |
| `POST /lana` | `{ id, hjalte: { namn, klass, niva } \| null }` | `{ ok }` |
| `POST /tack` | `{ id, kod, guld, klass, namn }` | `{ ok }` eller `{ ok:false, fel }` |
| `POST /tack/hamta` | `{ id }` | `{ guld, fran:[{ namn, klass, guld, hjalte, t }] }` |
| `POST /bort` | `{ id }` | `{ ok }` – tar bort allt om installationen |
| `GET /v/<kod>` | | landningssida med «Open Dawnkeep Heroes» → `dawnkeep://v/<kod>` + App Store-länk (id 6848601191) |
| `GET /handelse` | | `{ id, start, end }` – spelets händelse (Frostlyktefesten), t.ex. `{ "id":"lyktfest-2026", "start":"2026-12-20", "end":"2027-01-10" }` |
| `GET /` | | 200, en rad text |

- **`id`** är installationens slumpade uuid (16–64 tecken, `0-9A-Za-z-`). Den som har id:t är spelaren, så det
  visas aldrig för någon annan. Trasigt id → 400 `fel:'id'`.
- **`/reg`** ger en sexsiffrig kod som är unik och stabil per id, och noterar «senast sedd». Alla fält utom `id`
  får utelämnas vid senare anrop (då står det gamla kvar).
  - `namn`: smeknamnet ur spelets lista. Servern släpper bara igenom bokstäver, siffror, mellanslag, `'`, `.`, `-`
    och högst 24 tecken. Saknas det blir det «Scribe».
  - `sprak`: en av `en sv de fr es it pt nl da nb fi pl tr id ms`. Regionsdelen tas bort (`de-DE` → `de`, `pt-BR` → `pt`),
    `no`/`nn` → `nb`, allt annat → `en`. Pushen skrivs på det språket.
  - `tz`: IANA-namn («Europe/Stockholm») eller `getTimezoneOffset()` i minuter.
  - `token`: APNs-enhetskoden (hex). Utelämnad = oförändrad, `null`/`''` = notiserna avstängda. En pushkod hör till
    en installation åt gången. Trasig kod → 400 `fel:'token'`.
  - `rang`: tal eller kort text (gillets rykte). `streak`: heltal.
- **`/van`** gör relationen ömsesidig. `fel:'kod'` = koden finns inte, `'egen'` = din egen kod, `'full'` = någon av
  er har redan 30 kompisar, `'id'` = du har inte anropat `/reg` än.
- **`/vanner`** – varje kompis: `{ kod, namn, rang, streak, idag, inne, lanad }`.
  - `idag` = `{ stjarnor, tips, ledtradar, t }` om kompisen har rapporterat för dagen `dag`, annars `null`.
    `stjarnor` = antal grupper som kommit hem i dag (0–9); `tips` och `ledtradar` är fria tal 0–99 som spelet
    bestämmer. `t` är när talen senast ändrades (ms). Utelämnas `dag` används dagens datum i din tidszon.
  - `inne` = hördes av de senaste 5 minuterna.
  - `lanad` = kompisens utlånade hjälte `{ namn, klass, niva }`, eller `null`.
  - Okänt id → `{ ok:false, fel:'id', kod:null, vanner:[] }`.
- **`/dag`** – `dag` är spelarens kalenderdag `YYYY-MM-DD` och måste vara serverns UTC-datum ± 1, annars `fel:'dag'`.
  Skicka gärna varje gång en grupp kommer hem: samma dag **höjs** talen (stjärnor, tips, ledtrådar) men sänks aldrig.
  Värdena kläms: stjärnor 0–9, tips och ledtrådar 0–99. Kompispushen går första gången i dag som `stjarnor` ≥ 1.
- **`/lana`** – hjälten spelaren lånar ut till sina vänner (en åt gången). `namn` tvättas som smeknamnet och kortas
  till 16 tecken, `klass` är en av `knight witch thief archer priest smith`, `niva` 1–50. Annars `fel:'hjalte'`.
  `hjalte: null` tar tillbaka hjälten.
- **`/tack`** – låntagaren (`id`) säger att vännen med `kod`:s hjälte har kommit hem. `guld` kläms till 0–500 och
  läggs till långivarens väntande tackguld; `klass` (en av nycklarna, annars `fel:'klass'`) och `namn` (hjältens
  namn, ≤ 16 tecken) följer med. Långivaren får en tackpush. Fel: `'kod'` okänd kod, `'egen'` din egen kod,
  `'van'` ni är inte vänner, `'grans'` = högst 1 tack per låntagare och långivare och timme, högst 10 tack per
  långivare och dygn (rullande 24 h), `'id'` okänt id.
- **`/tack/hamta`** – långivaren hämtar och nollar sitt väntande tackguld: `guld` = summan, `fran` = varje tack
  (äldst först) med `namn` = **låntagarens smeknamn**, `klass` och `hjalte` = den utlånade hjälten, `guld`, `t` (ms).
  Inget väntande → `{ guld:0, fran:[] }`. Spelet lägger guldet i kassan och kan visa raderna i loggen.
- **`/handelse`** – ingen nyckel, inget id. Datumen (`YYYY-MM-DD`) och id:t kan bytas utan appbygge med
  Worker-variablerna `HANDELSE_ID`, `HANDELSE_START` och `HANDELSE_END` (t.ex. i `[vars]` i `wrangler.toml` och
  `bash tools/server-deploy.sh`). Ogiltiga värden ignoreras; blir `start` senare än `end` gäller standardvärdena
  `lyktfest-2026`, `2026-12-20`, `2027-01-10`.

## Push

Titel «Dawnkeep Heroes», texten på mottagarens språk (15 språk, se `TEXT` i koden). Pushens data:
`{ djup: 'dagens' | 'tack', typ: 'van' | 'tack' | 'tillbaka' | 'nyvarld' }`.

- **Kompispush** (vid `/dag`, typ `van`): till kompisar som har pushkod och inte fått hem någon grupp i dag.
  «{namn}'s guild brought {n} parties home today. Your quest board is waiting!» / «{namn}s gille fick hem {n} grupper
  i dag. Din uppdragstavla väntar!». Högst en per mottagare och dag (mottagarens datum), aldrig 22–08 i mottagarens tid.
- **Tackpush** (vid `/tack`, typ `tack`, djup `tack`): till långivaren. «{låntagare}'s guild borrowed your {klass},
  and you got {guld} gold as thanks.» / «{låntagare}s gille lånade din {klass}, och du fick {guld} guld i tack.»
  Inte 22–08 i långivarens tid (guldet väntar ändå).
- **Kom tillbaka** (typ `tillbaka`): en gång efter 3 dagar utan besök, en gång efter 7 och en gång efter 14, sedan tyst
  tills spelaren öppnar spelet igen. Skickas 17–20 i mottagarens tid, högst 40 per varv. «New notes are pinned to the
  quest board, and your knight is asleep in the hall. Come back!» / «Nya lappar sitter på uppdragstavlan, och din
  riddare har somnat i salen. Kom tillbaka!». Körs av `Hub.alarm()` varje timme (larmet sätts av `/reg` och sätts om
  så länge det finns spelare), eftersom kontots fem gratis cron-triggers är slut.
- **Ny värld** (typ `nyvarld`, djup `dagens`, 1.1): «A new world is open! Frostfell waits beyond the northern pass, and
  the Frost Lantern Festival has begun.» / «En ny värld är öppen! Frostfjällen väntar bortom norra passet, och
  Frostlyktefesten har börjat.» En gång per spelare (kolumnen `nv`) till den som inte varit inne på 3 dagar (men inom
  60), 17–20 i mottagarens tid, i samma timvarv som kom tillbaka och inom samma 40 anrop. Går först när App Store
  (itunes lookup, id 6848601191, kollas högst var 6:e timme) visar version 1.1 eller senare. `NY_VARLD_NU=1` slår på
  den direkt (bara för prov med `wrangler dev`). `POST /test/nyvarld { nyckel, nu, koder:[…] }` torrkör den.
- Svarar Apple 410, `BadDeviceToken` eller `Unregistered` tas pushkoden bort.

## Vad som lagras

En rad per installation: id, kod, smeknamn, språk, tidszon, pushkod, rang, streak, dagens resultat (dag, antal
hemkomna grupper, tips, ledtrådar, tid), den utlånade hjälten (namn ur spelet, klass, nivå), när appen senast
hördes av och bokföring för pushen. Plus kompisparen (två koder) och tackraderna (vem som tackade vem, klass,
hjältenamn, guld, tid). Inget annat: ingen e-post, inget riktigt namn, ingen IP-adress, ingen plats.

En installation som varit tyst i 180 dagar tas bort helt. Hämtade tack tas bort efter två dygn.
`POST /bort { id }` tar bort allt direkt (även tackraderna åt båda håll).

**App Privacy** (deklareras av huvudsessionen): Identifiers → User ID (installations-id och kompiskod) och Device ID
(pushkoden), Gameplay Content (dagens grupper, rykte, streak, utlånad hjälte, tackguld) och smeknamnet under Other
User Content. Syfte App Functionality, kopplat till användarens id men inte till identiteten, ingen spårning.
Samma sak på `privacy.html`.

## Driftsätta

I Git Bash, från projektmappen. Nycklarna läses av skriptet och skrivs aldrig ut.

```bash
bash tools/server-deploy.sh            # ny kod
bash tools/server-deploy.sh --secrets  # första gången: APNS_KEY (teamnyckeln) och TEST_NYCKEL
```

Appen behöver också push på App ID:t, `aps-environment = production` i `App.entitlements` och
`@capacitor/push-notifications`.

## Testa

```bash
node server/test.mjs                                    # mot https://dawnkeep.8bitcat.io
QM_SERVER=https://dawnkeep.pixelcity-kbk-push.workers.dev node server/test.mjs   # om DNS-cachen inte hittar domänen
QM_SERVER=http://127.0.0.1:8787 QM_TEST_NYCKEL=… node server/test.mjs   # mot `npx wrangler dev --var NY_VARLD_NU:1 --var TEST_NYCKEL:…` (eller .dev.vars)
```

Testet skapar låtsasinstallationer, provar alla vägar och städar bort dem med `/bort`. Med testnyckeln
(`C:\Users\palss\.secrets\dawnkeep-test.txt`) torrkörs pushen: `POST /dag` och `POST /tack` med `{ nyckel, torr:true }`
svarar med vem som skulle fått push och texten. `POST /test/tillbaka { nyckel, nu, koder:[…] }` kör kom
tillbaka-planen vid tiden `nu` för de uppräknade koderna, `POST /test/texter { nyckel, sprak }` visar alla texter på
ett språk, `POST /test/larm { nyckel }` visar när larmet går nästa gång, och `POST /test/skicka { nyckel, token }`
skickar en riktig push; med en påhittad kod ska Apple svara `BadDeviceToken`, vilket visar att nyckeln och JWT:n godtas.
