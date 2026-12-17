// Game Center för Dawnkeep Heroes (1.1) via App Store Connect API – kopierad från Hollowmere
// (hollowmere-motel-night-desk/app/tools/asc-gamecenter.mjs, bafb476 + 1eb6201) 2026-12-15 och anpassad.
// Nyckeln (94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node asc/asc-gamecenter.mjs forutsattning     App ID:t har GAME_CENTER? App Store-profilen har entitlementen?
//   node asc/asc-gamecenter.mjs lage              Game Center, topplistorna och prestationerna
//   node asc/asc-gamecenter.mjs skapa             slå på Game Center och skapa/uppdatera topplistor, prestationer, texter
//   node asc/asc-gamecenter.mjs bilder [mapp]     prestationsbilderna (<id>.png 1024×1024, standard app/store/gamecenter,
//                                                 ritade av tools/gc-bilder.py) på VARJE språkversion; klara hoppas över,
//                                                 --om byter alla. Kör alltid efter skapa: en språkversion utan bild ger
//                                                 409 vid inskicket (Hollowmere 1.2, 15 dec).
//   node asc/asc-gamecenter.mjs koppla <version>  Game Center på appversionen + topplistor/prestationer med i inskicket
// Id:na här och i js/mal.js (gcAchievements/gcScores) måste vara samma. Ett vendorIdentifier kan aldrig återanvändas
// efter att det tagits bort hos Apple – byt aldrig namn på dem.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6848601191', BUNDLE = 'io.eightbitcat.dawnkeep';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (nyckeln delas av alla sessioner): vänta och försök igen; 5xx: kort väntan, högst 4 nya försök
async function call(method, p, body, varv = 0) {
  try { return await call1(method, p, body); } catch (e) {
    if (e.status >= 500 && varv < 4) { const s = 5 * (varv + 1); console.log(`  (${e.status} – försöker igen om ${s} s)`); await new Promise((r) => setTimeout(r, s * 1000)); return call(method, p, body, varv + 1); }
    if (e.status !== 429 || varv >= 12) throw e;
    const s = 60 + varv * 30; console.log(`  (429 – väntar ${s} s, försök ${varv + 2})`);
    await new Promise((r) => setTimeout(r, s * 1000)); return call(method, p, body, varv + 1);
  }
}
async function call1(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); return true; } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; return false; } };

// appens 15 språk i App Store Connect (samma som asc/asc-app.mjs SPELSPRAK); nyckeln i texterna = ASC-språket
const SPRAK = ['en-US', 'sv', 'de-DE', 'fr-FR', 'es-ES', 'it', 'pt-BR', 'nl-NL', 'da', 'no', 'fi', 'pl', 'tr', 'id', 'ms'];

// Texterna på de 13 övriga språken nedan är reserv: spelets js/i18n går före (se under TOPPLISTOR).
// ---------- prestationerna: [titel, beskrivning] (samma text före och efter) ----------
export const PRESTATIONER = [
  { id: 'dawnkeep.ach.first_quest', ref: 'Första kistan', poang: 10, text: {
    'en-US': ['First Chest', 'Bring your first party home.'], sv: ['Första kistan', 'Ta hem din första grupp.'],
    'de-DE': ['Die erste Truhe', 'Bring deine erste Gruppe nach Hause.'], 'fr-FR': ['Le premier coffre', 'Ramène ton premier groupe à la maison.'],
    'es-ES': ['El primer cofre', 'Trae a casa a tu primer grupo.'], it: ['Il primo forziere', 'Riporta a casa il tuo primo gruppo.'],
    'pt-BR': ['O primeiro baú', 'Traga seu primeiro grupo de volta para casa.'], 'nl-NL': ['De eerste kist', 'Breng je eerste groep thuis.'],
    da: ['Den første kiste', 'Få din første gruppe hjem.'], no: ['Den første kista', 'Få den første gruppen din hjem.'],
    fi: ['Ensimmäinen arkku', 'Tuo ensimmäinen ryhmäsi kotiin.'], pl: ['Pierwsza skrzynia', 'Sprowadź do domu swoją pierwszą drużynę.'],
    tr: ['İlk Sandık', 'İlk grubunu eve getir.'], id: ['Peti Pertama', 'Bawa pulang rombongan pertamamu.'], ms: ['Peti Pertama', 'Bawa pulang kumpulan pertama anda.'] } },
  { id: 'dawnkeep.ach.quests_25', ref: '25 uppdrag', poang: 30, text: {
    'en-US': ['Busy Board', 'Finish 25 quests.'], sv: ['Full tavla', 'Klara 25 uppdrag.'],
    'de-DE': ['Volles Brett', 'Erledige 25 Aufträge.'], 'fr-FR': ['Tableau bien rempli', 'Termine 25 quêtes.'],
    'es-ES': ['Tablón lleno', 'Completa 25 misiones.'], it: ['Bacheca piena', 'Completa 25 missioni.'],
    'pt-BR': ['Mural cheio', 'Conclua 25 missões.'], 'nl-NL': ['Vol bord', 'Voltooi 25 opdrachten.'],
    da: ['Fuld tavle', 'Fuldfør 25 opgaver.'], no: ['Full tavle', 'Fullfør 25 oppdrag.'],
    fi: ['Täysi taulu', 'Suorita 25 tehtävää.'], pl: ['Pełna tablica', 'Ukończ 25 zadań.'],
    tr: ['Dolu Pano', '25 görev tamamla.'], id: ['Papan Penuh', 'Selesaikan 25 misi.'], ms: ['Papan Penuh', 'Selesaikan 25 misi.'] } },
  { id: 'dawnkeep.ach.quests_100', ref: '100 uppdrag', poang: 80, text: {
    'en-US': ['Guild of Legend', 'Finish 100 quests.'], sv: ['Ett legendariskt gille', 'Klara 100 uppdrag.'],
    'de-DE': ['Legendäre Gilde', 'Erledige 100 Aufträge.'], 'fr-FR': ['Guilde de légende', 'Termine 100 quêtes.'],
    'es-ES': ['Gremio de leyenda', 'Completa 100 misiones.'], it: ['Gilda leggendaria', 'Completa 100 missioni.'],
    'pt-BR': ['Guilda lendária', 'Conclua 100 missões.'], 'nl-NL': ['Legendarisch gilde', 'Voltooi 100 opdrachten.'],
    da: ['Et legendarisk laug', 'Fuldfør 100 opgaver.'], no: ['Et legendarisk laug', 'Fullfør 100 oppdrag.'],
    fi: ['Legendaarinen kilta', 'Suorita 100 tehtävää.'], pl: ['Legendarna gildia', 'Ukończ 100 zadań.'],
    tr: ['Efsanevi Lonca', '100 görev tamamla.'], id: ['Serikat Legendaris', 'Selesaikan 100 misi.'], ms: ['Persatuan Lagenda', 'Selesaikan 100 misi.'] } },
  { id: 'dawnkeep.ach.great_10', ref: '10 storartade lyckanden', poang: 40, text: {
    'en-US': ['Storybook Heroes', 'Win 10 great successes.'], sv: ['Sagohjältar', 'Få 10 storartade lyckanden.'],
    'de-DE': ['Helden wie im Märchen', 'Erziele 10 große Erfolge.'], 'fr-FR': ['Héros de conte', 'Remporte 10 grands succès.'],
    'es-ES': ['Héroes de cuento', 'Logra 10 grandes éxitos.'], it: ['Eroi da favola', 'Ottieni 10 grandi successi.'],
    'pt-BR': ['Heróis de conto de fadas', 'Conquiste 10 grandes sucessos.'], 'nl-NL': ['Sprookjeshelden', 'Behaal 10 grote successen.'],
    da: ['Eventyrhelte', 'Opnå 10 store succeser.'], no: ['Eventyrhelter', 'Oppnå 10 store suksesser.'],
    fi: ['Satujen sankarit', 'Saavuta 10 suurta menestystä.'], pl: ['Bohaterowie z bajki', 'Odnieś 10 wielkich sukcesów.'],
    tr: ['Masal Kahramanları', '10 büyük başarı kazan.'], id: ['Pahlawan Dongeng', 'Raih 10 sukses besar.'], ms: ['Wira Dongeng', 'Raih 10 kejayaan besar.'] } },
  { id: 'dawnkeep.ach.mistwood', ref: 'Dimskogen', poang: 20, text: {
    'en-US': ['Into the Mist', 'Open Mistwood.'], sv: ['In i dimman', 'Öppna Dimskogen.'],
    'de-DE': ['In den Nebel', 'Öffne den Nebelwald.'], 'fr-FR': ['Dans la brume', 'Ouvre Brumebois.'],
    'es-ES': ['Hacia la bruma', 'Abre Bosquebruma.'], it: ['Nella bruma', 'Apri Boscobruma.'],
    'pt-BR': ['Rumo à névoa', 'Abra o Bosque da Névoa.'], 'nl-NL': ['De nevel in', 'Open het Nevelwoud.'],
    da: ['Ind i tågen', 'Åbn Tågeskoven.'], no: ['Inn i tåken', 'Åpne Tåkeskogen.'],
    fi: ['Usvaan', 'Avaa Usvametsä.'], pl: ['We mgłę', 'Odblokuj Mglisty Las.'],
    tr: ['Sise Doğru', 'Sisli Orman\'ı aç.'], id: ['Menembus Kabut', 'Buka Hutan Kabut.'], ms: ['Menembusi Kabus', 'Buka Hutan Kabus.'] } },
  { id: 'dawnkeep.ach.saltcoast', ref: 'Saltkusten', poang: 30, text: {
    'en-US': ['Salt and Spray', 'Open Saltcoast.'], sv: ['Salt och skum', 'Öppna Saltkusten.'],
    'de-DE': ['Salz und Gischt', 'Öffne die Salzküste.'], 'fr-FR': ['Sel et embruns', 'Ouvre la Côte Salée.'],
    'es-ES': ['Sal y espuma', 'Abre la Costa Salada.'], it: ['Sale e spruzzi', 'Apri la Costa Salata.'],
    'pt-BR': ['Sal e espuma', 'Abra a Costa do Sal.'], 'nl-NL': ['Zout en schuim', 'Open de Zoutkust.'],
    da: ['Salt og skum', 'Åbn Saltkysten.'], no: ['Salt og skum', 'Åpne Saltkysten.'],
    fi: ['Suolaa ja vaahtoa', 'Avaa Suolaranta.'], pl: ['Sól i piana', 'Odblokuj Solny Brzeg.'],
    tr: ['Tuz ve Köpük', 'Tuzlu Kıyı\'yı aç.'], id: ['Garam dan Buih', 'Buka Pantai Garam.'], ms: ['Garam dan Buih', 'Buka Pantai Garam.'] } },
  { id: 'dawnkeep.ach.ashpeaks', ref: 'Askbergen', poang: 50, text: {
    'en-US': ['Ember Road', 'Open Ashpeaks.'], sv: ['Glödvägen', 'Öppna Askbergen.'],
    'de-DE': ['Der Glutpfad', 'Öffne die Aschegipfel.'], 'fr-FR': ['La route des braises', 'Ouvre Cendremont.'],
    'es-ES': ['Camino de brasas', 'Abre Monteceniza.'], it: ['La via delle braci', 'Apri Montecenere.'],
    'pt-BR': ['Caminho das brasas', 'Abra os Picos de Cinza.'], 'nl-NL': ['De gloeiende weg', 'Open de Asbergen.'],
    da: ['Glødevejen', 'Åbn Askebjergene.'], no: ['Glødeveien', 'Åpne Askefjellene.'],
    fi: ['Hiillostie', 'Avaa Tuhkahuiput.'], pl: ['Droga żaru', 'Odblokuj Popielne Góry.'],
    tr: ['Kor Yolu', 'Kül Dağları\'nı aç.'], id: ['Jalan Bara', 'Buka Puncak Abu.'], ms: ['Jalan Bara', 'Buka Puncak Abu.'] } },
  { id: 'dawnkeep.ach.frostfell', ref: 'Frostfjällen', poang: 60, text: {
    'en-US': ['Beyond the Frost', 'Open Frostfell, the new world.'], sv: ['Bortom frosten', 'Öppna Frostfjällen, den nya världen.'],
    'de-DE': ['Jenseits des Frosts', 'Öffne die Frostberge, die neue Welt.'], 'fr-FR': ['Au-delà du givre', 'Ouvre les Monts Givrés, le nouveau monde.'],
    'es-ES': ['Más allá de la escarcha', 'Abre los Montes Helados, el nuevo mundo.'], it: ['Oltre la brina', 'Apri Montebrina, il nuovo mondo.'],
    'pt-BR': ['Além da geada', 'Abra os Montes Gelados, o novo mundo.'], 'nl-NL': ['Voorbij de vorst', 'Open de Vorstbergen, de nieuwe wereld.'],
    da: ['Bag frosten', 'Åbn Frostfjeldene, den nye verden.'], no: ['Bortenfor frosten', 'Åpne Frostfjellene, den nye verdenen.'],
    fi: ['Hallan tuolla puolen', 'Avaa Hallatunturit, uusi maailma.'], pl: ['Za mrozem', 'Odblokuj Mroźne Szczyty, nowy świat.'],
    tr: ['Ayazın Ötesinde', 'Yeni dünya Ayaz Dağları\'nı aç.'], id: ['Di Balik Embun Beku', 'Buka Pegunungan Beku, dunia baru.'], ms: ['Di Sebalik Fros', 'Buka Banjaran Beku, dunia baharu.'] } },
  { id: 'dawnkeep.ach.frost_10', ref: '10 uppdrag i Frostfjällen', poang: 80, text: {
    'en-US': ['Snow on the Boots', 'Finish 10 quests in Frostfell.'], sv: ['Snö på stövlarna', 'Klara 10 uppdrag i Frostfjällen.'],
    'de-DE': ['Schnee an den Stiefeln', 'Erledige 10 Aufträge in den Frostbergen.'], 'fr-FR': ['De la neige sur les bottes', 'Termine 10 quêtes dans les Monts Givrés.'],
    'es-ES': ['Nieve en las botas', 'Completa 10 misiones en los Montes Helados.'], it: ['Neve sugli stivali', 'Completa 10 missioni a Montebrina.'],
    'pt-BR': ['Neve nas botas', 'Conclua 10 missões nos Montes Gelados.'], 'nl-NL': ['Sneeuw op de laarzen', 'Voltooi 10 opdrachten in de Vorstbergen.'],
    da: ['Sne på støvlerne', 'Fuldfør 10 opgaver i Frostfjeldene.'], no: ['Snø på støvlene', 'Fullfør 10 oppdrag i Frostfjellene.'],
    fi: ['Lunta saappaissa', 'Suorita 10 tehtävää Hallatuntureilla.'], pl: ['Śnieg na butach', 'Ukończ 10 zadań w Mroźnych Szczytach.'],
    tr: ['Botlarda Kar', 'Ayaz Dağları\'nda 10 görev tamamla.'], id: ['Salju di Sepatu Bot', 'Selesaikan 10 misi di Pegunungan Beku.'], ms: ['Salji di Kasut But', 'Selesaikan 10 misi di Banjaran Beku.'] } },
  { id: 'dawnkeep.ach.curios_all', ref: 'Hela kuriosahyllan', poang: 100, text: {
    'en-US': ['Curio Collector', 'Fill the whole Curio Shelf.'], sv: ['Kuriosasamlaren', 'Fyll hela kuriosahyllan.'],
    'de-DE': ['Kuriositätensammler', 'Fülle das ganze Kuriositätenregal.'], 'fr-FR': ['Collectionneur de curiosités', 'Remplis toute l\'étagère des curiosités.'],
    'es-ES': ['Coleccionista de curiosidades', 'Llena todo el estante de curiosidades.'], it: ['Collezionista di curiosità', 'Riempi tutto lo scaffale delle curiosità.'],
    'pt-BR': ['Colecionador de curiosidades', 'Encha toda a estante de curiosidades.'], 'nl-NL': ['Rariteitenverzamelaar', 'Vul de hele rariteitenplank.'],
    da: ['Kuriositetssamleren', 'Fyld hele kuriositetshylden.'], no: ['Kuriosasamleren', 'Fyll hele kuriosahyllen.'],
    fi: ['Kummajaisten keräilijä', 'Täytä koko kummajaishylly.'], pl: ['Kolekcjoner osobliwości', 'Zapełnij całą półkę osobliwości.'],
    tr: ['Nadire Koleksiyoncusu', 'Nadireler rafını tamamen doldur.'], id: ['Kolektor Barang Antik', 'Penuhi seluruh rak barang antik.'], ms: ['Pengumpul Barang Antik', 'Penuhkan seluruh rak barang antik.'] } },
  { id: 'dawnkeep.ach.week_quest', ref: 'Veckouppdrag', poang: 40, text: {
    'en-US': ['Three-Part Tale', 'Finish a week quest.'], sv: ['En saga i tre delar', 'Klara ett veckouppdrag.'],
    'de-DE': ['Eine Saga in drei Teilen', 'Schaffe einen Wochenauftrag.'], 'fr-FR': ['Un conte en trois parties', 'Termine une quête de la semaine.'],
    'es-ES': ['Un cuento en tres partes', 'Completa una misión semanal.'], it: ['Una fiaba in tre parti', 'Completa una missione della settimana.'],
    'pt-BR': ['Um conto em três partes', 'Conclua uma missão da semana.'], 'nl-NL': ['Een verhaal in drie delen', 'Voltooi een weekopdracht.'],
    da: ['En saga i tre dele', 'Fuldfør en ugeopgave.'], no: ['En saga i tre deler', 'Fullfør et ukeoppdrag.'],
    fi: ['Kolmiosainen tarina', 'Suorita viikon tehtävä.'], pl: ['Opowieść w trzech częściach', 'Ukończ zadanie tygodnia.'],
    tr: ['Üç Bölümlük Masal', 'Bir haftalık görev tamamla.'], id: ['Kisah Tiga Babak', 'Selesaikan satu misi mingguan.'], ms: ['Kisah Tiga Bahagian', 'Selesaikan satu misi mingguan.'] } },
  { id: 'dawnkeep.ach.hero_lv10', ref: 'Hjälte nivå 10', poang: 50, text: {
    'en-US': ['Seasoned', 'Raise a hero to level 10.'], sv: ['Erfaren', 'Höj en hjälte till nivå 10.'],
    'de-DE': ['Erfahren', 'Bring einen Helden auf Stufe 10.'], 'fr-FR': ['Aguerri', 'Fais monter un héros au niveau 10.'],
    'es-ES': ['Curtido', 'Sube a un héroe al nivel 10.'], it: ['Esperto', 'Porta un eroe al livello 10.'],
    'pt-BR': ['Experiente', 'Leve um herói ao nível 10.'], 'nl-NL': ['Doorgewinterd', 'Breng een held naar niveau 10.'],
    da: ['Erfaren', 'Bring en helt op på niveau 10.'], no: ['Erfaren', 'Få en helt opp på nivå 10.'],
    fi: ['Kokenut', 'Nosta sankari tasolle 10.'], pl: ['Zaprawiony w boju', 'Awansuj bohatera na poziom 10.'],
    tr: ['Tecrübeli', 'Bir kahramanı 10. seviyeye çıkar.'], id: ['Berpengalaman', 'Naikkan seorang pahlawan ke level 10.'], ms: ['Berpengalaman', 'Naikkan seorang wira ke tahap 10.'] } },
  { id: 'dawnkeep.ach.full_guild', ref: '10 hjältar', poang: 40, text: {
    'en-US': ['Full House', 'Have 10 heroes in the guild.'], sv: ['Fullt hus', 'Ha 10 hjältar i gillet.'],
    'de-DE': ['Volles Haus', 'Habe 10 Helden in der Gilde.'], 'fr-FR': ['Maison pleine', 'Aie 10 héros dans la guilde.'],
    'es-ES': ['Casa llena', 'Ten 10 héroes en el gremio.'], it: ['Casa piena', 'Abbi 10 eroi nella gilda.'],
    'pt-BR': ['Casa cheia', 'Tenha 10 heróis na guilda.'], 'nl-NL': ['Vol huis', 'Heb 10 helden in het gilde.'],
    da: ['Fuldt hus', 'Hav 10 helte i lauget.'], no: ['Fullt hus', 'Ha 10 helter i lauget.'],
    fi: ['Täysi talo', 'Kokoa kiltaan 10 sankaria.'], pl: ['Pełny dom', 'Miej 10 bohaterów w gildii.'],
    tr: ['Dolu Ev', 'Loncada 10 kahraman olsun.'], id: ['Rumah Penuh', 'Miliki 10 pahlawan di serikat.'], ms: ['Rumah Penuh', 'Miliki 10 wira dalam persatuan.'] } },
  { id: 'dawnkeep.ach.streak_7', ref: 'Sju dagar i rad', poang: 50, text: {
    'en-US': ['Every Day a Quest', 'Send out a party 7 days in a row.'], sv: ['Ett uppdrag varje dag', 'Skicka ut en grupp 7 dagar i rad.'],
    'de-DE': ['Jeden Tag ein Auftrag', 'Schicke 7 Tage in Folge eine Gruppe los.'], 'fr-FR': ['Une quête chaque jour', 'Envoie un groupe en mission 7 jours de suite.'],
    'es-ES': ['Una misión cada día', 'Envía un grupo 7 días seguidos.'], it: ['Una missione al giorno', 'Manda fuori un gruppo per 7 giorni di fila.'],
    'pt-BR': ['Uma missão por dia', 'Envie um grupo 7 dias seguidos.'], 'nl-NL': ['Elke dag een opdracht', 'Stuur 7 dagen op rij een groep op pad.'],
    da: ['En opgave hver dag', 'Send en gruppe ud 7 dage i træk.'], no: ['Et oppdrag hver dag', 'Send ut en gruppe 7 dager på rad.'],
    fi: ['Joka päivä tehtävä', 'Lähetä ryhmä matkaan 7 päivänä peräkkäin.'], pl: ['Codziennie zadanie', 'Wysyłaj drużynę przez 7 dni z rzędu.'],
    tr: ['Her Gün Bir Görev', '7 gün üst üste bir grup gönder.'], id: ['Setiap Hari Satu Misi', 'Kirim rombongan 7 hari berturut-turut.'], ms: ['Setiap Hari Satu Misi', 'Hantar kumpulan 7 hari berturut-turut.'] } },
  { id: 'dawnkeep.ach.festival', ref: 'Frostlyktefesten', poang: 60, text: {
    'en-US': ['Lantern Bearer', 'Finish 5 festival notes during the Frost Lantern Festival.'], sv: ['Lyktbärare', 'Klara 5 festlappar under Frostlyktefesten.'],
    'de-DE': ['Laternenträger', 'Erledige 5 Festzettel beim Frostlaternenfest.'], 'fr-FR': ['Porteur de lanterne', 'Termine 5 affiches de fête pendant la Fête des lanternes de givre.'],
    'es-ES': ['Portador de faroles', 'Completa 5 avisos de fiesta durante el Festival de los Faroles de Escarcha.'], it: ['Portatore di lanterne', 'Completa 5 avvisi della festa durante la Festa delle Lanterne di Brina.'],
    'pt-BR': ['Portador de lanternas', 'Conclua 5 bilhetes do festival durante o Festival das Lanternas de Gelo.'], 'nl-NL': ['Lantaarndrager', 'Voltooi 5 feestbriefjes tijdens het Vorstlantaarnfeest.'],
    da: ['Lygtebærer', 'Fuldfør 5 festsedler under Frostlygtefesten.'], no: ['Lyktebærer', 'Fullfør 5 festlapper under Frostlyktefesten.'],
    fi: ['Lyhdynkantaja', 'Suorita 5 juhlalappua Hallalyhtyjuhlan aikana.'], pl: ['Niosący latarnię', 'Ukończ 5 świątecznych kartek podczas Festiwalu Mroźnych Latarni.'],
    tr: ['Fener Taşıyıcı', 'Ayaz Fenerleri Şenliği\'nde 5 şenlik notu tamamla.'], id: ['Pembawa Lentera', 'Selesaikan 5 catatan festival selama Festival Lentera Beku.'], ms: ['Pembawa Tanglung', 'Selesaikan 5 nota pesta semasa Pesta Tanglung Beku.'] } },
  { id: 'dawnkeep.ach.daily_all', ref: 'Alla dagens uppgifter', poang: 30, text: {
    'en-US': ['Errand Runner', 'Finish all three daily tasks in one day.'], sv: ['Ärendespringare', 'Klara alla tre dagens uppgifter samma dag.'],
    'de-DE': ['Laufbursche', 'Erledige alle drei Tagesaufgaben an einem Tag.'], 'fr-FR': ['Coursier', 'Termine les trois tâches du jour en une journée.'],
    'es-ES': ['Recadero', 'Completa las tres tareas diarias en un día.'], it: ['Fattorino', 'Completa tutti e tre i compiti del giorno in un giorno.'],
    'pt-BR': ['Mensageiro', 'Conclua as três tarefas do dia no mesmo dia.'], 'nl-NL': ['Loopjongen', 'Voltooi alle drie dagtaken op één dag.'],
    da: ['Ærindedreng', 'Fuldfør alle tre dagens opgaver på én dag.'], no: ['Visergutt', 'Fullfør alle tre dagens oppgaver på én dag.'],
    fi: ['Juoksupoika', 'Suorita kaikki kolme päivän tehtävää samana päivänä.'], pl: ['Goniec', 'Ukończ wszystkie trzy zadania dnia jednego dnia.'],
    tr: ['Ayak İşçisi', 'Günlük üç görevin hepsini aynı gün tamamla.'], id: ['Pesuruh', 'Selesaikan ketiga tugas harian dalam satu hari.'], ms: ['Budak Suruhan', 'Selesaikan ketiga-tiga tugasan harian dalam sehari.'] } },
];

// ---------- topplistorna: [namn, ändelse (många), ändelse (en)] – utan ändelse visas bara talet ----------
export const TOPPLISTOR = [
  { id: 'dawnkeep.lb.reputation', ref: 'Gillets rykte', text: {
    'en-US': ['Guild Reputation'], sv: ['Gillets rykte'], 'de-DE': ['Ruf der Gilde'], 'fr-FR': ['Réputation de la guilde'],
    'es-ES': ['Fama del gremio'], it: ['Fama della gilda'], 'pt-BR': ['Reputação da guilda'], 'nl-NL': ['Reputatie van het gilde'],
    da: ['Laugets ry'], no: ['Laugets rykte'], fi: ['Killan maine'], pl: ['Sława gildii'], tr: ['Lonca Ünü'], id: ['Reputasi Serikat'], ms: ['Reputasi Persatuan'] } },
  { id: 'dawnkeep.lb.quests', ref: 'Klarade uppdrag', text: {
    'en-US': ['Quests Finished', ' quests', ' quest'], sv: ['Klarade uppdrag', ' uppdrag', ' uppdrag'],
    'de-DE': ['Erledigte Aufträge', ' Aufträge', ' Auftrag'], 'fr-FR': ['Quêtes terminées', ' quêtes', ' quête'],
    'es-ES': ['Misiones completadas', ' misiones', ' misión'], it: ['Missioni completate', ' missioni', ' missione'],
    'pt-BR': ['Missões concluídas', ' missões', ' missão'], 'nl-NL': ['Voltooide opdrachten', ' opdrachten', ' opdracht'],
    da: ['Fuldførte opgaver', ' opgaver', ' opgave'], no: ['Fullførte oppdrag', ' oppdrag', ' oppdrag'],
    fi: ['Suoritetut tehtävät', ' tehtävää', ' tehtävä'], pl: ['Ukończone zadania', ' zadań', ' zadanie'],
    tr: ['Tamamlanan görevler', ' görev', ' görev'], id: ['Misi selesai', ' misi', ' misi'], ms: ['Misi selesai', ' misi', ' misi'] } },
  { id: 'dawnkeep.lb.great', ref: 'Storartade lyckanden', text: {
    'en-US': ['Great Successes', ' great successes', ' great success'], sv: ['Storartade lyckanden', ' lyckanden', ' lyckande'],
    'de-DE': ['Große Erfolge', ' Erfolge', ' Erfolg'], 'fr-FR': ['Grands succès', ' succès', ' succès'],
    'es-ES': ['Grandes éxitos', ' éxitos', ' éxito'], it: ['Grandi successi', ' successi', ' successo'],
    'pt-BR': ['Grandes sucessos', ' sucessos', ' sucesso'], 'nl-NL': ['Grote successen', ' successen', ' succes'],
    da: ['Store succeser', ' succeser', ' succes'], no: ['Store suksesser', ' suksesser', ' suksess'],
    fi: ['Suuret menestykset', ' menestystä', ' menestys'], pl: ['Wielkie sukcesy', ' sukcesów', ' sukces'],
    tr: ['Büyük başarılar', ' başarı', ' başarı'], id: ['Sukses besar', ' sukses', ' sukses'], ms: ['Kejayaan besar', ' kejayaan', ' kejayaan'] } },
];

// Spelets egna översättningar (js/i18n/<id>.js, nyckel = engelska texten) går före texterna ovan, så att butiken och
// spelet säger samma sak; texterna ovan är bara reserv när spelet saknar en rad. Ändelserna på topplistorna är kvar.
{
  const SPELID = { 'de-DE': 'de', 'fr-FR': 'fr', 'es-ES': 'es', it: 'it', 'pt-BR': 'pt', 'nl-NL': 'nl', da: 'da', no: 'nb', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', ms: 'ms' };
  for (const [loc, g] of Object.entries(SPELID)) {
    const f = new URL(`../js/i18n/${g}.js`, import.meta.url);
    if (!fs.existsSync(f)) continue;
    const T = (await import('data:text/javascript;base64,' + fs.readFileSync(f).toString('base64'))).default || {};
    for (const p of [...PRESTATIONER, ...TOPPLISTOR]) {
      const en = p.text['en-US'], t = [...p.text[loc]];
      if (T[en[0]]) t[0] = T[en[0]];
      if (p.poang && T[en[1]]) t[1] = T[en[1]];
      p.text[loc] = t;
    }
  }
}
// kontroller: alla språk, inga emojier, titel ≤ 30 tecken, beskrivning ≤ 200, högst 100 poäng var och 1000 totalt
{
  let summa = 0;
  for (const p of [...PRESTATIONER, ...TOPPLISTOR]) {
    for (const l of SPRAK) if (!p.text[l]) throw new Error(`${p.id}: saknar ${l}`);
    for (const l of Object.keys(p.text)) if (!SPRAK.includes(l)) throw new Error(`${p.id}: okänt språk ${l}`);
    if (/\p{Extended_Pictographic}/u.test(JSON.stringify(p.text))) throw new Error(`${p.id}: emojier`);
    for (const [l, [t, b]] of Object.entries(p.text)) {
      if ([...t].length > 30) throw new Error(`${p.id} ${l}: titeln är ${[...t].length} tecken`);
      if (p.poang && [...b].length > 200) throw new Error(`${p.id} ${l}: beskrivningen är ${[...b].length} tecken`);
    }
    if (p.poang) { if (p.poang > 100) throw new Error(`${p.id}: över 100 poäng`); summa += p.poang; }
  }
  if (summa > 1000) throw new Error(`prestationerna har ${summa} poäng (högst 1000)`);
}
const texterPa = (p) => SPRAK.map((locale) => [locale, p.text[locale]]);

async function detalj() {
  try { return (await get(`/v1/apps/${APP}/gameCenterDetail`)).data; } catch (e) { if (e.status === 404) return null; throw e; }
}

const OM = process.argv.includes('--om');
const [, , cmd, a1] = process.argv.filter((x) => x !== '--om');

if (cmd === 'forutsattning') {
  const bid = (await get(`/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=5`)).data.find((b) => b.attributes.identifier === BUNDLE);
  if (!bid) throw new Error(`inget App ID ${BUNDLE}`);
  const caps = await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`);
  console.log('förmågor på App ID:', caps.map((c) => c.attributes.capabilityType).join(', '));
  if (!caps.some((c) => c.attributes.capabilityType === 'GAME_CENTER')) {
    await steg('GAME_CENTER på App ID:t', async () => {
      await call('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'GAME_CENTER' }, relationships: { bundleId: rel('bundleIds', bid.id) } } });
      return 'påslagen';
    });
  }
  for (const p of await alla(`/v1/bundleIds/${bid.id}/profiles?limit=50`)) {
    if (p.attributes.profileType !== 'IOS_APP_STORE') continue;
    const inn = Buffer.from(p.attributes.profileContent, 'base64').toString('latin1');
    console.log(`profil ${p.attributes.name} ${p.attributes.profileState}: game-center ${inn.includes('com.apple.developer.game-center') ? 'JA' : 'NEJ'}, aps ${inn.includes('aps-environment') ? 'JA' : 'NEJ'}`);
  }
  console.log('(ios-linux/asc-xtool.mjs signering byter en profil som saknar game-center mot en ny)');
}

if (cmd === 'lage') {
  const d = await detalj();
  if (!d) { console.log('Game Center är inte påslaget för appen'); process.exit(0); }
  console.log('gameCenterDetail', d.id, JSON.stringify(d.attributes));
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`)) console.log(' topplista', x.attributes.vendorIdentifier, x.id, x.attributes.referenceName);
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`)) {
    const lok = await alla(`/v1/gameCenterAchievements/${x.id}/localizations?limit=50`);
    let bilder = 0;
    for (const l of lok) { try { const b = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data; if (['COMPLETE', 'UPLOAD_COMPLETE'].includes(b?.attributes?.assetDeliveryState?.state)) bilder++; } catch { /* ingen */ } }
    console.log(' prestation', x.attributes.vendorIdentifier, x.id, `${x.attributes.points}p`, `${lok.length} språk, ${bilder} bilder klara`);
  }
}

if (cmd === 'skapa') {
  let d = await detalj();
  if (!d) {
    await steg('Game Center på appen', async () => {
      d = (await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', APP) } } })).data;
      return d.id;
    });
  }
  if (!d) throw new Error('inget gameCenterDetail');
  const harLb = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`);
  for (const t of TOPPLISTOR) {
    let lb = harLb.find((x) => x.attributes.vendorIdentifier === t.id);
    const attrs = { referenceName: t.ref, defaultFormatter: 'INTEGER', submissionType: 'BEST_SCORE', scoreSortType: 'DESC' };
    await steg(`topplista ${t.id}`, async () => {
      if (lb) { await call('PATCH', `/v1/gameCenterLeaderboards/${lb.id}`, { data: { type: 'gameCenterLeaderboards', id: lb.id, attributes: { referenceName: t.ref } } }); return 'finns'; }
      lb = (await call('POST', '/v1/gameCenterLeaderboards', { data: { type: 'gameCenterLeaderboards', attributes: { ...attrs, vendorIdentifier: t.id }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${lb.id}`;
    });
    if (!lb) continue;
    const lok = await alla(`/v1/gameCenterLeaderboards/${lb.id}/localizations?limit=50`);
    for (const [locale, [name, formatterSuffix, formatterSuffixSingular]] of texterPa(t)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${t.id} ${locale}`, async () => {
        const at = { name };
        if (formatterSuffix) Object.assign(at, { formatterSuffix, formatterSuffixSingular: formatterSuffixSingular || formatterSuffix });
        if (f) { await call('PATCH', `/v1/gameCenterLeaderboardLocalizations/${f.id}`, { data: { type: 'gameCenterLeaderboardLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale, ...at }, relationships: { gameCenterLeaderboard: rel('gameCenterLeaderboards', lb.id) } } });
        return 'ny';
      });
    }
  }
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  for (const p of PRESTATIONER) {
    let a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    await steg(`prestation ${p.id}`, async () => {
      if (a) { await call('PATCH', `/v1/gameCenterAchievements/${a.id}`, { data: { type: 'gameCenterAchievements', id: a.id, attributes: { referenceName: p.ref, points: p.poang, showBeforeEarned: true, repeatable: false } } }); return 'finns'; }
      a = (await call('POST', '/v1/gameCenterAchievements', { data: { type: 'gameCenterAchievements', attributes: { referenceName: p.ref, vendorIdentifier: p.id, points: p.poang, showBeforeEarned: true, repeatable: false }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${a.id}`;
    });
    if (!a) continue;
    const lok = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`);
    for (const [locale, [name, besk]] of texterPa(p)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${p.id} ${locale}`, async () => {
        const at = { name, beforeEarnedDescription: besk, afterEarnedDescription: besk };
        if (f) { await call('PATCH', `/v1/gameCenterAchievementLocalizations/${f.id}`, { data: { type: 'gameCenterAchievementLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations', attributes: { locale, ...at }, relationships: { gameCenterAchievement: rel('gameCenterAchievements', a.id) } } });
        return 'ny';
      });
    }
  }
  console.log('Nästa: node asc/asc-gamecenter.mjs bilder (varje språkversion måste ha en bild, annars 409 vid inskicket)');
}

if (cmd === 'bilder') {
  const mapp = a1 || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'store', 'gamecenter');
  const d = await detalj();
  if (!d) throw new Error('Game Center är inte påslaget – kör skapa först');
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  let klara = 0, nya = 0;
  for (const p of PRESTATIONER) {
    const a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    const fil = path.join(mapp, p.id.split('.').pop() + '.png');
    if (!a || !fs.existsSync(fil)) { console.log(`✗ ${p.id}: ${a ? 'bild saknas ' + fil : 'prestationen finns inte'}`); process.exitCode = 1; continue; }
    const buf = fs.readFileSync(fil);
    const lok = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`);
    if (lok.length < SPRAK.length) { console.log(`✗ ${p.id}: bara ${lok.length} av ${SPRAK.length} språk – kör skapa`); process.exitCode = 1; }
    for (const l of lok) {
      await steg(`  ${p.id} ${l.attributes.locale}`, async () => {
        try {
          const g = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data;
          // en bild som redan är klar hos Apple byts bara med --om (så att en avbruten körning kan fortsätta)
          if (g && !OM && ['COMPLETE', 'UPLOAD_COMPLETE'].includes(g.attributes?.assetDeliveryState?.state)) { klara++; return 'finns redan'; }
          if (g) await call('DELETE', `/v1/gameCenterAchievementImages/${g.id}`);
        } catch (e) { if (e.status !== 404) throw e; }
        const res = (await call('POST', '/v1/gameCenterAchievementImages', { data: { type: 'gameCenterAchievementImages', attributes: { fileName: path.basename(fil), fileSize: buf.length }, relationships: { gameCenterAchievementLocalization: rel('gameCenterAchievementLocalizations', l.id) } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/gameCenterAchievementImages/${res.id}`, { data: { type: 'gameCenterAchievementImages', id: res.id, attributes: { uploaded: true } } });
        nya++;
        return path.basename(fil);
      });
    }
  }
  console.log(`bilder: ${nya} uppladdade, ${klara} fanns redan`);
}

if (cmd === 'koppla') {
  // Game Center på appversionen; nya topplistor och prestationer följer med versionen in till App Review
  if (!a1) throw new Error('ange versionen, t.ex. 1.1');
  const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[versionString]=${a1}&filter[platform]=IOS&limit=5`)).data[0];
  if (!v) throw new Error(`ingen appversion ${a1}`);
  let gv = null;
  try { gv = (await get(`/v1/appStoreVersions/${v.id}/gameCenterAppVersion`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!gv) {
    await steg(`Game Center på version ${a1}`, async () => {
      gv = (await call('POST', '/v1/gameCenterAppVersions', { data: { type: 'gameCenterAppVersions', relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } })).data;
      return gv.id;
    });
  } else console.log(`✓ Game Center finns redan på version ${a1} (${gv.id})`);
  const d = await detalj();
  for (const [typ, lista, relTyp] of [['gameCenterLeaderboards', TOPPLISTOR, 'gameCenterLeaderboard'], ['gameCenterAchievements', PRESTATIONER, 'gameCenterAchievement']]) {
    const finns = await alla(`/v1/gameCenterDetails/${d.id}/${typ}?limit=200`);
    const slapptyp = relTyp + 'Releases';
    const slappta = new Set();
    try { for (const r of await alla(`/v1/gameCenterDetails/${d.id}/${typ === 'gameCenterLeaderboards' ? 'leaderboardReleases' : 'achievementReleases'}?limit=200&include=${relTyp}`)) slappta.add(r.relationships?.[relTyp]?.data?.id); } catch { /* inga än */ }
    for (const x of lista) {
      const o = finns.find((f) => f.attributes.vendorIdentifier === x.id);
      if (!o) { console.log(`✗ ${x.id} finns inte – kör skapa`); process.exitCode = 1; continue; }
      if (slappta.has(o.id)) { console.log(`✓ ${x.id} redan med`); continue; }
      await steg(`${x.id} med i inskicket`, async () => {
        await call('POST', `/v1/${slapptyp}`, { data: { type: slapptyp, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id), [relTyp]: rel(typ, o.id) } } });
        return 'ok';
      });
    }
  }
}

if (!['forutsattning', 'lage', 'skapa', 'bilder', 'koppla'].includes(cmd)) {
  console.log('kommandon: forutsattning | lage | skapa | bilder [mapp] [--om] | koppla <version>');
  process.exitCode = 1;
}
