# Beslut – Dawnkeep Heroes (Carl frågas inte – rekommenderat val, en rad per beslut)

## 17 dec
- 2026-12-17 Startsignal från Kontrolltornet (start-1797503850252.txt), session heroes-tycoon-39. Repo skapat först (f908af2).
- 2026-12-17 Mappen ligger kvar på D: i stället för C:\GamesProjects + junction: VS Code höll mappen öppen («Device or resource busy» vid flytten). Kan flyttas senare när fönstret är stängt.
- 2026-12-17 **Grafikstil: pixel, alltså Drömgården-stilen.** Utredning: Carl vill ha detaljerade hjältar och monster och strider «som final fantasy». Förebilden är 16-bitarsepokens turbaserade strider, som är pixelgrafik med stora, detaljerade monster. Utrustningen ska synas på hjälten (vapen och rustning byts), och det kräver figurer som ritas i lager i kod – det går inte med bildmodeller. Low poly och handmålat föll bort: kan inte ritas i kod med samma detalj och kan inte visa utrustningen. Detaljen kommer från storleken: hjältar 24×36 bildpunkter (Drömgårdens bönder är 25 höga, stridshjältarna är bredare och har vapen), monster 40–96 bildpunkter, bossar störst, 3–5 toner per material, sel-out-kontur och 1–3 detaljer.
- 2026-12-17 **Namn: Dawnkeep Heroes.** App Store-sökning (iTunes Search API, US) gav ingen app som heter Dawnkeep; Emberkeep (7 appar), Hearthkeep, Valorhold, Lanternhold, Starhold och Sunforge var tagna eller nära. «Dawn» knyter ihop borgen, gryningspaletten och specialattacken.
- 2026-12-17 Specialattacken heter **Dawnburst** (inte Limit Break, som är ett annat spels term). Mätaren fylls av skada man tar (mest) och delar ut.
- 2026-12-17 Appskalet tas från Bramblegate Guild (HEAD 6ef9123 via git archive): köp (StoreKit 2), notiser, stats8, betygsfråga, kompisserver, självuppdatering, Game Center-tillägget, hemmabygge (ios-linux), ASC-verktyg. Allt spelinnehåll, alla figurer och menyernas utseende skrivs nya.
- 2026-12-17 Menyernas formspråk: **gryning** – nattindigo paneler med guldkant och rosa/guld gryningsljus, i stället för Bramblegates pergament och trä (grundregel 1: egna menyer per spel). Ramperna hålls nära Drömgårdens (lila, blå, gul, röd).
- 2026-12-17 Striden är turbaserad med synlig turordning (hastighet avgör), inte realtidsmätare: lättare att läsa och trycka på en telefon och spelaren hinner välja. Grupp om tre hjältar (plats på skärmen i stående läge).
- 2026-12-17 Kort väg i striden: Anfall → tryck på monstret (2 tryck). «Auto» och «×2» finns för uppdrag man redan klarat.
- 2026-12-17 Hjältarna läker helt efter varje uppdrag (ingen väntan, ingen energi). Förlust: använd en Dawn Feather och fortsätt, eller dra dig tillbaka med halva erfarenheten.
- 2026-12-17 Tycoon-delen är borgens fyra byggnader (Skattkammare, Smedja, Kapell, Övningsgård), uppgraderas med guld direkt, utan timers. Skattkammaren har ett tak (8 h, högre med nivå) som visas (RETENTION 6).
- 2026-12-17 Fem köp (G3: $0.99 och $19.99 finns): Dawn Feathers $0.99 (förbrukning), Starter Pack $1.99 (G2), Sunlancer Aurelia $2.99, Royal Treasury $4.99 (Populärast), Dawn Crown $19.99 (Bäst värde).
- 2026-12-17 Identitet: bundle io.eightbitcat.dawnkeep, server dawnkeep.8bitcat.io, GitHub 8bitcat/dawnkeep-heroes (Pages för integritet, support och självuppdatering), statistiknamn `dawnkeep`, sparnycklar `dawnkeep.*`.
- 2026-12-17 Stående läge, iPhone och iPad, 15 språk (en sv de fr es it pt nl da nb fi pl tr id ms) som Bramblegate.
