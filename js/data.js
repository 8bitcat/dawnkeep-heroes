// Spelets innehåll: hjälteklasser, områden, uppdrag, utrustning, berättelser, gåvor och gillets uppgraderingar.
// All text är par [engelska, svenska]; övriga språk i js/i18n/<id>.js med engelskan som nyckel.

// ---------- hjälteklasser ----------
// base = grundstyrka, reg = området som öppnar klassen, kinds = uppdragstyper klassen är bra på
export const CLASSES = {
  knight: { name: ['Knight', 'Riddare'], base: 6, reg: 0, kinds: ['beast', 'escort', 'sea'], trait: ['Brave, loud, helmet two sizes too big.', 'Modig, högljudd, hjälmen två nummer för stor.'] },
  witch: { name: ['Witch', 'Häxa'], base: 6, reg: 0, kinds: ['ghost', 'fire', 'fetch'], trait: ['Sleepy, wise, patchwork cloak.', 'Sömnig, klok, mantel av lapptäcke.'] },
  thief: { name: ['Thief', 'Tjuv'], base: 5, reg: 0, kinds: ['sneak', 'hunt', 'fetch'], trait: ['Quick hands, kind heart, big hood.', 'Snabba händer, gott hjärta, stor luva.'] },
  archer: { name: ['Archer', 'Bågskytt'], base: 6, reg: 1, kinds: ['hunt', 'beast'], trait: ['Never misses, often whistles.', 'Missar aldrig, visslar ofta.'] },
  priest: { name: ['Tide Priest', 'Tidvattenspräst'], base: 6, reg: 2, kinds: ['sea', 'ghost', 'escort'], trait: ['Calms storms and grumpy sailors.', 'Lugnar stormar och sura sjömän.'] },
  smith: { name: ['Ember Smith', 'Glödsmed'], base: 8, reg: 3, kinds: ['fire', 'beast'], trait: ['Hits hard, hums softly.', 'Slår hårt, nynnar mjukt.'] },
  // 1.1 Frostfjällen
  skald: { name: ['Rune Skald', 'Runskald'], base: 9, reg: 4, kinds: ['ghost', 'escort', 'hunt'], trait: ['Sings to wolves. The wolves sing back.', 'Sjunger för vargar. Vargarna sjunger tillbaka.'] },
};
export const CLS_ORDER = ['knight', 'witch', 'thief', 'archer', 'priest', 'smith', 'skald'];

// ---------- områden (öppnas av gillets rykte) ----------
export const REGIONS = [
  { id: 'vale', name: ['Bramble Vale', 'Björnbärsdalen'], rep: 0, music: 'vale' },
  { id: 'mist', name: ['Mistwood', 'Dimskogen'], rep: 20, music: 'mistwood' },
  { id: 'salt', name: ['Saltcoast', 'Saltkusten'], rep: 80, music: 'saltcoast' },
  { id: 'ash', name: ['Ashpeaks', 'Askbergen'], rep: 220, music: 'ashpeaks' },
  // 1.1: den nya världen bortom norra passet (egen kartsida)
  { id: 'frost', name: ['Frostfell', 'Frostfjällen'], rep: 400, music: 'frostfell' },
];
export const FROST = 4;

// ---------- uppdrag per område: [titel, typ, uppdragsgivare] ----------
export const CLIENTS = {
  farmer: ['a farmer', 'en bonde'], miller: ['the miller', 'mjölnaren'], baker: ['the baker', 'bagaren'], priest: ['a priest', 'en präst'],
  sailor: ['a sailor', 'en sjöman'], mayor: ['the mayor', 'borgmästaren'], granny: ['a grandmother', 'en farmor'], kid: ['a brave child', 'ett modigt barn'],
  keeper: ['the lighthouse keeper', 'fyrvaktaren'], fisher: ['a fisher', 'en fiskare'], miner: ['a miner', 'en gruvarbetare'], hermit: ['a hermit', 'en eremit'],
  trapper: ['a trapper', 'en pälsjägare'], jarl: ['the jarl', 'jarlen'], innkeep: ['the innkeeper', 'värdshusvärden'],
};
export const QUESTS = [
  // Bramble Vale
  [['Wolves in the Barn', 'Vargar i ladan'], 'beast', 'farmer', 0],
  [['The Runaway Goat', 'Geten som rymde'], 'hunt', 'farmer', 0],
  [['Rats in the Mill', 'Råttor i kvarnen'], 'beast', 'miller', 0],
  [['A Ghost in the Bakery', 'Ett spöke i bageriet'], 'ghost', 'baker', 0],
  [['Find the Lost Ring', 'Hitta den borttappade ringen'], 'fetch', 'granny', 0],
  [['Guard the Market Cart', 'Vakta marknadsvagnen'], 'escort', 'mayor', 0],
  [['The Locked Cellar', 'Den låsta källaren'], 'sneak', 'baker', 0],
  [['Bees in the Belfry', 'Bin i klocktornet'], 'hunt', 'priest', 0],
  [['A Bonfire Gone Wild', 'En brasa som skenat'], 'fire', 'farmer', 0],
  [['The Scarecrow Walks', 'Fågelskrämman går'], 'ghost', 'kid', 0],
  // Mistwood
  [['Lights in the Mist', 'Ljus i dimman'], 'ghost', 'hermit', 1],
  [['The Talking Owl', 'Ugglan som pratar'], 'fetch', 'kid', 1],
  [['Boar at the Bridge', 'Vildsvin vid bron'], 'beast', 'farmer', 1],
  [['Stolen Mushrooms', 'Stulna svampar'], 'sneak', 'granny', 1],
  [['The Lost Woodcutter', 'Den vilsna vedhuggaren'], 'escort', 'miller', 1],
  [['Crows Took the Crown', 'Kråkorna tog kronan'], 'hunt', 'mayor', 1],
  [['A Witch-Light Fire', 'En irrbloss-brand'], 'fire', 'hermit', 1],
  [['Moss Troll Toll', 'Mosstrollets bro'], 'beast', 'priest', 1],
  [['The Whispering Well', 'Brunnen som viskar'], 'ghost', 'granny', 1],
  [['Herbs for the Healer', 'Örter till läkaren'], 'fetch', 'priest', 1],
  // Saltcoast
  [['Ghost in the Lighthouse', 'Spöke i fyren'], 'ghost', 'keeper', 2],
  [['Crab Trouble', 'Krabbtrubbel'], 'beast', 'fisher', 2],
  [['Smugglers in the Cove', 'Smugglare i viken'], 'sneak', 'sailor', 2],
  [['The Missing Fishing Boat', 'Den försvunna fiskebåten'], 'sea', 'fisher', 2],
  [['Gulls Stole the Map', 'Måsarna stal kartan'], 'hunt', 'sailor', 2],
  [['Storm at the Harbour', 'Storm i hamnen'], 'sea', 'keeper', 2],
  [['The Sea Witch’s Kettle', 'Havshäxans kittel'], 'fire', 'fisher', 2],
  [['Escort the Pearl Merchant', 'Följ pärlhandlaren'], 'escort', 'mayor', 2],
  [['A Song from the Waves', 'En sång från vågorna'], 'ghost', 'sailor', 2],
  [['Barnacle Beast', 'Havstulpanbesten'], 'beast', 'keeper', 2],
  // Ashpeaks
  [['Dragon Egg?!', 'Drakägg?!'], 'fire', 'miner', 3],
  [['The Lava Golem', 'Lavagolemen'], 'beast', 'miner', 3],
  [['Ash Wolves', 'Askvargar'], 'beast', 'hermit', 3],
  [['Lost in the Mine', 'Vilse i gruvan'], 'escort', 'miner', 3],
  [['The Ember Vault', 'Glödvalvet'], 'sneak', 'mayor', 3],
  [['Fire Birds', 'Eldfåglar'], 'hunt', 'hermit', 3],
  [['The Smoking Peak', 'Det rykande berget'], 'fire', 'priest', 3],
  [['Echoes in the Caldera', 'Ekon i kratern'], 'ghost', 'miner', 3],
  // Frostfell (1.1)
  [['The Yeti’s Sock', 'Jetins strumpa'], 'fetch', 'trapper', 4],
  [['Wolves on the Ice', 'Vargar på isen'], 'beast', 'trapper', 4],
  [['A Ghost in the Sauna', 'Ett spöke i bastun'], 'ghost', 'innkeep', 4],
  [['Escort the Sled Post', 'Följ slädposten'], 'escort', 'jarl', 4],
  [['The Frozen Bell Tower', 'Det frusna klocktornet'], 'ghost', 'priest', 4],
  [['Snow Owls Stole the Mail', 'Snöugglorna stal posten'], 'hunt', 'kid', 4],
  [['Thaw the Village Well', 'Tina byns brunn'], 'fire', 'granny', 4],
  [['The Jarl’s Lost Crown', 'Jarlens förlorade krona'], 'sneak', 'jarl', 4],
  [['Frost Wyrm Hatchling', 'Frostdrakungen'], 'beast', 'hermit', 4],
  [['Lanterns on the Glacier', 'Lyktor på glaciären'], 'escort', 'innkeep', 4],
  [['The Snowman Rebellion', 'Snögubbarnas uppror'], 'beast', 'kid', 4],
  [['Under the Ice Lake', 'Under issjön'], 'sea', 'fisher', 4],
];

// veckouppdraget: en berättelse i tre delar, en per vecka (turvis)
export const CHAINS = [
  { name: ['The Lighthouse Keeper’s Cat', 'Fyrvaktarens katt'], kind: 'fetch', parts: [['Who saw the cat?', 'Vem såg katten?'], ['Tracks on the cliffs', 'Spår på klipporna'], ['Home before the storm', 'Hem före stormen']] },
  { name: ['The Mayor’s Missing Hat', 'Borgmästarens försvunna hatt'], kind: 'sneak', parts: [['A hat-shaped clue', 'En hattformad ledtråd'], ['The crow’s nest', 'Kråkboet'], ['Return the hat in style', 'Lämna tillbaka hatten med stil']] },
  { name: ['The Midnight Bell', 'Midnattsklockan'], kind: 'ghost', parts: [['Who rings at midnight?', 'Vem ringer vid midnatt?'], ['The bell ringer’s diary', 'Klockringarens dagbok'], ['A song to rest the ghost', 'En sång som söver spöket']] },
  { name: ['The Great Cheese Wheel', 'Det stora osthjulet'], kind: 'escort', parts: [['Load the cart', 'Lasta vagnen'], ['Down the hill (carefully)', 'Nerför backen (försiktigt)'], ['The Cheese Fair', 'Ostmarknaden']] },
  // 1.1
  { name: ['The Lantern Choir', 'Lyktkören'], kind: 'escort', parts: [['Find the lost singers', 'Hitta de försvunna sångarna'], ['Rehearsal in the snow', 'Repetition i snön'], ['The midnight concert', 'Midnattskonserten']] },
  { name: ['The Ice Dragon’s Cold', 'Isdrakens förkylning'], kind: 'fetch', parts: [['A sneeze in the mountains', 'En nysning i fjällen'], ['Honey, lemon and courage', 'Honung, citron och mod'], ['A warm scarf for a dragon', 'En varm halsduk åt en drake']] },
];

// ---------- utrustning: plats w (vapen), a (rustning), t (amulett). tier = område ----------
export const ITEMS = [
  // tier 0
  { id: 'w0a', s: 'w', t: 0, p: 2, n: ['Wooden Sword', 'Träsvärd'] }, { id: 'w0b', s: 'w', t: 0, p: 3, n: ['Pitchfork', 'Höggaffel'] }, { id: 'w0c', s: 'w', t: 0, p: 4, n: ['Bent Dagger', 'Böjd dolk'] },
  { id: 'a0a', s: 'a', t: 0, p: 2, n: ['Quilted Vest', 'Vadderad väst'] }, { id: 'a0b', s: 'a', t: 0, p: 3, n: ['Pot Helmet', 'Kastrullhjälm'] }, { id: 'a0c', s: 'a', t: 0, p: 4, n: ['Leather Jerkin', 'Läderjacka'] },
  { id: 't0a', s: 't', t: 0, p: 2, n: ['Lucky Acorn', 'Turekollon'] }, { id: 't0b', s: 't', t: 0, p: 3, n: ['Bramble Charm', 'Björnbärsberlock'] }, { id: 't0c', s: 't', t: 0, p: 4, n: ['Grandma’s Scarf', 'Farmors halsduk'] },
  // tier 1
  { id: 'w1a', s: 'w', t: 1, p: 5, n: ['Oak Staff', 'Ekstav'] }, { id: 'w1b', s: 'w', t: 1, p: 6, n: ['Mossy Blade', 'Mossigt svärd'] }, { id: 'w1c', s: 'w', t: 1, p: 8, n: ['Owl-Feather Bow', 'Ugglefjäderbåge'] },
  { id: 'a1a', s: 'a', t: 1, p: 5, n: ['Bark Shield', 'Barksköld'] }, { id: 'a1b', s: 'a', t: 1, p: 6, n: ['Fog Cloak', 'Dimmantel'] }, { id: 'a1c', s: 'a', t: 1, p: 8, n: ['Ranger Mail', 'Jägarbrynja'] },
  { id: 't1a', s: 't', t: 1, p: 5, n: ['Glow Mushroom', 'Lyssvamp'] }, { id: 't1b', s: 't', t: 1, p: 6, n: ['Owl Pendant', 'Uggleberlock'] }, { id: 't1c', s: 't', t: 1, p: 8, n: ['Moonstone', 'Månsten'] },
  // tier 2
  { id: 'w2a', s: 'w', t: 2, p: 9, n: ['Harpoon', 'Harpun'] }, { id: 'w2b', s: 'w', t: 2, p: 11, n: ['Coral Wand', 'Korallstav'] }, { id: 'w2c', s: 'w', t: 2, p: 13, n: ['Captain’s Cutlass', 'Kaptenens sabel'] },
  { id: 'a2a', s: 'a', t: 2, p: 9, n: ['Oilskin Coat', 'Oljerock'] }, { id: 'a2b', s: 'a', t: 2, p: 11, n: ['Shell Armour', 'Snäckrustning'] }, { id: 'a2c', s: 'a', t: 2, p: 13, n: ['Tide Plate', 'Tidvattenpansar'] },
  { id: 't2a', s: 't', t: 2, p: 9, n: ['Sea Glass', 'Havsglas'] }, { id: 't2b', s: 't', t: 2, p: 11, n: ['Pearl Ring', 'Pärlring'] }, { id: 't2c', s: 't', t: 2, p: 13, n: ['Compass of Home', 'Hemkompassen'] },
  // tier 3
  { id: 'w3a', s: 'w', t: 3, p: 14, n: ['Ember Hammer', 'Glödhammare'] }, { id: 'w3b', s: 'w', t: 3, p: 17, n: ['Obsidian Axe', 'Obsidianyxa'] }, { id: 'w3c', s: 'w', t: 3, p: 20, n: ['Dragonbone Bow', 'Drakbensbåge'] },
  { id: 'a3a', s: 'a', t: 3, p: 14, n: ['Ash Mantle', 'Askmantel'] }, { id: 'a3b', s: 'a', t: 3, p: 17, n: ['Magma Mail', 'Magmabrynja'] }, { id: 'a3c', s: 'a', t: 3, p: 20, n: ['Dragon Scale', 'Drakfjäll'] },
  { id: 't3a', s: 't', t: 3, p: 14, n: ['Warm Stone', 'Varm sten'] }, { id: 't3b', s: 't', t: 3, p: 17, n: ['Phoenix Feather', 'Fenixfjäder'] }, { id: 't3c', s: 't', t: 3, p: 20, n: ['Heart of the Peak', 'Bergets hjärta'] },
  // tier 4 (Frostfjällen, 1.1)
  { id: 'w4a', s: 'w', t: 4, p: 21, n: ['Icicle Spear', 'Istappsspjut'] }, { id: 'w4b', s: 'w', t: 4, p: 24, n: ['Rune Harp', 'Runharpa'] }, { id: 'w4c', s: 'w', t: 4, p: 28, n: ['Frostbrand', 'Frostbrand'] },
  { id: 'a4a', s: 'a', t: 4, p: 21, n: ['Fur Cloak', 'Pälsmantel'] }, { id: 'a4b', s: 'a', t: 4, p: 24, n: ['Snow Plate', 'Snöpansar'] }, { id: 'a4c', s: 'a', t: 4, p: 28, n: ['Aurora Mail', 'Norrskensbrynja'] },
  { id: 't4a', s: 't', t: 4, p: 21, n: ['Lantern Charm', 'Lykteberlock'] }, { id: 't4b', s: 't', t: 4, p: 24, n: ['Snowflake Brooch', 'Snöflingebrosch'] }, { id: 't4c', s: 't', t: 4, p: 28, n: ['Star of the North', 'Nordstjärnan'] },
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const SLOTS = { w: ['Weapon', 'Vapen'], a: ['Armour', 'Rustning'], t: ['Charm', 'Amulett'] };

// ---------- berättelserna i loggen. {a} {b} {c} = hjältarnas namn ----------
export const STORIES = {
  great: [
    ['{a} charged in so loudly that the trouble simply ran away. {b} took notes. {c} took the snacks.', '{a} stormade in så högljutt att problemet sprang sin väg. {b} skrev anteckningar. {c} tog matsäcken.'],
    ['{b} fell asleep halfway, which turned out to be the cleverest plan anyone had. Everyone came home rich and rested.', '{b} somnade halvvägs, och det visade sig vara den smartaste planen av alla. Alla kom hem rika och utvilade.'],
    ['{c} found a secret door, {a} found a bigger secret door, and {b} found the treasure behind both.', '{c} hittade en lönndörr, {a} hittade en större lönndörr och {b} hittade skatten bakom båda.'],
    ['It was over before lunch. {a} insists it was over before breakfast.', 'Det var klart före lunch. {a} hävdar att det var klart före frukost.'],
    ['The villagers carried {a} home on their shoulders. {b} and {c} had to walk, and say so often.', 'Byborna bar hem {a} på axlarna. {b} och {c} fick gå, och säger det ofta.'],
    ['{b} cast a spell nobody understood, and somehow it fixed everything. A small parade followed.', '{b} gjorde en trollformel som ingen förstod, och på något sätt löste den allt. Det blev en liten parad.'],
    ['{c} talked the monster into a deal: it leaves, it gets a pie. Everyone wins, especially the pie shop.', '{c} övertalade monstret: det flyttar och får en paj. Alla vinner, särskilt pajbutiken.'],
    ['A perfect job. {a} polished the helmet twice on the way home just to be sure it gleamed.', 'Ett perfekt jobb. {a} putsade hjälmen två gånger på hemvägen, för säkerhets skull.'],
  ],
  ok: [
    ['Job done. {a} lost a boot, {b} found a different boot. Close enough.', 'Uppdraget klart. {a} tappade en stövel, {b} hittade en annan stövel. Nästan samma sak.'],
    ['{c} got the job done while {a} and {b} argued about the map. The map was upside down.', '{c} löste det medan {a} och {b} grälade om kartan. Kartan låg upp och ner.'],
    ['It took longer than planned because {b} had to pet every cat in the village.', 'Det tog längre tid än tänkt, för {b} var tvungen att klappa varje katt i byn.'],
    ['A bit muddy, a bit tired, fully paid. {a} wants a bath and a medal, in that order.', 'Lite leriga, lite trötta, fullt betalda. {a} vill ha ett bad och en medalj, i den ordningen.'],
    ['{a} tripped over the problem, which also solved the problem. Nobody mention it.', '{a} snubblade över problemet, och det löste också problemet. Ingen säger något.'],
    ['The client paid in coins and a slightly squashed cake. {c} has already eaten the cake.', 'Uppdragsgivaren betalade med mynt och en lite tillplattad tårta. {c} har redan ätit tårtan.'],
    ['Nothing went to plan, but everything went fine. {b} calls this “the plan”.', 'Inget gick enligt planen, men allt gick bra. {b} kallar det ”planen”.'],
    ['{a} made a speech, {b} made tea, {c} made it happen.', '{a} höll tal, {b} kokade te, {c} fick det gjort.'],
  ],
  fail: [
    ['They came home early, soaked and grumpy. {a} says the river started it.', 'De kom hem tidigt, genomblöta och sura. {a} säger att det var älvens fel.'],
    ['{b} turned the problem into a frog, then the frog into a bigger problem. Retreat was wise.', '{b} förvandlade problemet till en groda och grodan till ett större problem. Reträtten var klok.'],
    ['{c} got lost, {a} went looking, and {b} went looking for both of them. Nobody found the job.', '{c} gick vilse, {a} gick och letade och {b} letade efter båda. Ingen hittade uppdraget.'],
    ['It was much bigger than the note said. Next time, a stronger party and fewer jokes.', 'Det var mycket större än lappen sa. Nästa gång: en starkare grupp och färre skämt.'],
    ['{a} ran in, ran out, and kept running all the way home. Some bruises, lots of stories.', '{a} sprang in, sprang ut och fortsatte springa hela vägen hem. Några blåmärken, många historier.'],
    ['The client was not pleased, but did give them soup. {b} says the soup was the real reward.', 'Uppdragsgivaren var inte nöjd men bjöd på soppa. {b} säger att soppan var den riktiga belöningen.'],
  ],
};
// korta hemkomstrader (pratbubbla i salen, en per klass)
export const BARKS = {
  knight: [['Victory! Also, my helmet is stuck.', 'Seger! Dessutom sitter hjälmen fast.'], ['Did anyone see me? I was magnificent.', 'Såg någon mig? Jag var storartad.']],
  witch: [['Wake me for supper.', 'Väck mig till kvällsmaten.'], ['I only cursed it a little.', 'Jag förhäxade den bara lite.']],
  thief: [['I found this. Fairly. Mostly.', 'Jag hittade den här. Ärligt. Nästan.'], ['Home! Who moved my chair?', 'Hemma! Vem har flyttat min stol?']],
  archer: [['Bullseye. Twice.', 'Mitt i prick. Två gånger.'], ['The birds send their regards.', 'Fåglarna hälsar.']],
  priest: [['The sea was calm. Mostly thanks to me.', 'Havet var lugnt. Mest tack vare mig.'], ['Peace and salted fish to all.', 'Frid och saltfisk åt alla.']],
  smith: [['Hmm. Needs more hammering.', 'Hmm. Behöver mer hamrande.'], ['Warm in here. Good.', 'Varmt här inne. Bra.']],
  skald: [['A song for every snowflake!', 'En sång för varje snöflinga!'], ['My beard froze. Worth it.', 'Skägget frös. Det var värt det.']],
};

export const NAMES = ['Bramwell', 'Mopsy', 'Nettle', 'Wick', 'Tansy', 'Rook', 'Fennel', 'Hob', 'Marrow', 'Juniper', 'Clover', 'Bracken', 'Thistle', 'Wren', 'Pim', 'Orla', 'Tobin', 'Sorrel', 'Quill', 'Dunstan', 'Elsa', 'Moss', 'Barley', 'Ivo', 'Petra', 'Fable', 'Gus', 'Nell', 'Otto', 'Saga', 'Rowan', 'Bea', 'Alder', 'Ida', 'Finch', 'Lark', 'Hazel', 'Brin', 'Kit', 'Mabel'];
// startgänget: riddaren, häxan och tjuven från konceptet
export const STARTERS = [
  { cls: 'knight', name: 'Sir Bramwell' }, { cls: 'witch', name: 'Mopsy' }, { cls: 'thief', name: 'Nettle' },
];
export const NICK_A = ['Brave', 'Sleepy', 'Lucky', 'Jolly', 'Clever', 'Quiet', 'Bold', 'Merry', 'Swift', 'Cozy'];
export const NICK_B = ['Badger', 'Otter', 'Fox', 'Heron', 'Toad', 'Owl', 'Hare', 'Stoat', 'Wren', 'Boar'];

// ---------- dagens gåva (sju kort i rad) ----------
export const GIFTS = [
  { gold: 60 }, { potion: 1 }, { gold: 120 }, { horse: 1 }, { gold: 200 }, { potion: 2 }, { gold: 300, chest: 1 },
];

// ---------- gillets uppgraderingar: nivåer med pris ----------
export const UPGRADES = {
  board: { name: ['Bigger Board', 'Större tavla'], desc: ['One more note on the quest board.', 'En lapp till på uppdragstavlan.'], cost: [300, 1200], icon: 'note' },
  stable: { name: ['Stable', 'Stall'], desc: ['Parties travel 10% faster per level.', 'Grupperna reser 10 % snabbare per nivå.'], cost: [250, 900, 2600], icon: 'horse' },
  yard: { name: ['Training Yard', 'Övningsgård'], desc: ['+25% experience per level.', '+25 % erfarenhet per nivå.'], cost: [200, 800, 2400], icon: 'sword' },
  infirmary: { name: ['Infirmary', 'Sjukstuga'], desc: ['Wounds heal twice as fast per level.', 'Sår läker dubbelt så fort per nivå.'], cost: [150, 700], icon: 'potion' },
  barracks: { name: ['Bunk Beds', 'Våningssängar'], desc: ['Room for two more heroes.', 'Plats för två hjältar till.'], cost: [200, 900, 2800], icon: 'bed' },
};
export const UP_ORDER = ['board', 'stable', 'yard', 'barracks', 'infirmary'];

// ======================================================================= 1.1: Frostfjällen
// ---------- kuriosahyllan: två saker per område, hittas på uppdrag. Hela hyllan ger snöräven och guld ----------
export const CURIOS = [
  { id: 'acorn', r: 0, n: ['Golden Acorn', 'Guldekollon'] }, { id: 'bell', r: 0, n: ['Brass Bell', 'Mässingsklockan'] },
  { id: 'whistle', r: 1, n: ['Owl Whistle', 'Ugglepipan'] }, { id: 'glowcap', r: 1, n: ['Glowcap Lamp', 'Lyssvamplyktan'] },
  { id: 'bottle', r: 2, n: ['Message in a Bottle', 'Flaskpost'] }, { id: 'pearl', r: 2, n: ['Black Pearl', 'Svarta pärlan'] },
  { id: 'egg', r: 3, n: ['Cooled Dragon Egg', 'Svalnat drakägg'] }, { id: 'jar', r: 3, n: ['Ember in a Jar', 'Glöd i en burk'] },
  { id: 'globe', r: 4, n: ['Snow Globe', 'Snöglob'] }, { id: 'horn', r: 4, n: ['Frost Horn', 'Frosthornet'] },
];
export const CURIO_REWARD = 1500;

// ---------- utseende i salen: fanan över spisen och ett husdjur vid elden ----------
// how = vad som låser upp den (kollas i state.js cosOwned)
export const BANNERS = [
  { id: 'teal', n: ['Guild Teal', 'Gillets krickblå'], how: 'start' },
  { id: 'crimson', n: ['Crimson Bramble', 'Röda björnbäret'], how: 'great10' },
  { id: 'frost', n: ['Frost Rune', 'Frostrunan'], how: 'frost' },
  { id: 'lantern', n: ['Festival Lantern', 'Festlyktan'], how: 'festival' },
  { id: 'star', n: ['Starry Night', 'Stjärnnatten'], how: 'lyktpaket' },
  { id: 'gold', n: ['Golden Shield', 'Guldskölden'], how: 'guldnyckel' },
];
export const PETS = [
  { id: 'cat', n: ['Guild Cat', 'Gilleskatten'], how: 'quests25' },
  { id: 'hedgehog', n: ['Hedgehog', 'Igelkotten'], how: 'days7' },
  { id: 'pup', n: ['Snow Pup', 'Snövalpen'], how: 'frost10' },
  { id: 'fox', n: ['Snow Fox', 'Snöräven'], how: 'curios' },
  { id: 'owl', n: ['Snow Owl', 'Snöugglan'], how: 'lyktpaket' },
];
export const HOW = {
  start: ['From the start', 'Från början'],
  great10: ['Win 10 great successes', 'Få 10 storartade lyckanden'],
  frost: ['Open Frostfell', 'Öppna Frostfjällen'],
  festival: ['Finish 5 festival notes', 'Klara 5 festlappar'],
  lyktpaket: ['In the Lantern Pack', 'I Lyktpaketet'],
  guldnyckel: ['With the Guild Golden Key', 'Med gillets guldnyckel'],
  quests25: ['Finish 25 quests', 'Klara 25 uppdrag'],
  days7: ['Play on 7 different days', 'Spela 7 olika dagar'],
  frost10: ['10 quests in Frostfell', '10 uppdrag i Frostfjällen'],
  curios: ['Fill the Curio Shelf', 'Fyll kuriosahyllan'],
};

// ---------- dagens uppgifter: tre om dagen, 60 guld var och en dryck + 100 guld för alla tre ----------
export const DAILY = {
  send3: { n: 3, t: ['Send out 3 parties', 'Skicka ut 3 grupper'] },
  chest2: { n: 2, t: ['Open 2 chests', 'Öppna 2 kistor'] },
  great1: { n: 1, t: ['Win a great success', 'Få ett storartat lyckande'] },
  hard1: { n: 1, t: ['Finish a 3-star quest', 'Klara ett 3-stjärnigt uppdrag'] },
  market1: { n: 1, t: ['Buy something at the market', 'Köp något på marknaden'] },
  equip1: { n: 1, t: ['Give a hero new gear', 'Ge en hjälte ny utrustning'] },
  watch1: { n: 1, t: ['Watch a party on its quest', 'Titta på en grupp på uppdrag'] },
  cheer5: { n: 5, t: ['Cheer for your heroes 5 times', 'Heja på hjältarna 5 gånger'] },
  frost1: { n: 1, t: ['Finish a quest in Frostfell', 'Klara ett uppdrag i Frostfjällen'], frost: true },
};
export const DAILY_GOLD = 60, DAILY_BONUS = 100;

// ---------- prestationer (samma id som i Game Center, dawnkeep.ach.<id>) ----------
export const ACHS = [
  { id: 'first_quest', p: 10, n: ['First Chest', 'Första kistan'], d: ['Bring your first party home.', 'Ta hem din första grupp.'] },
  { id: 'quests_25', p: 30, n: ['Busy Board', 'Full tavla'], d: ['Finish 25 quests.', 'Klara 25 uppdrag.'] },
  { id: 'quests_100', p: 80, n: ['Guild of Legend', 'Ett legendariskt gille'], d: ['Finish 100 quests.', 'Klara 100 uppdrag.'] },
  { id: 'great_10', p: 40, n: ['Storybook Heroes', 'Sagohjältar'], d: ['Win 10 great successes.', 'Få 10 storartade lyckanden.'] },
  { id: 'mistwood', p: 20, n: ['Into the Mist', 'In i dimman'], d: ['Open Mistwood.', 'Öppna Dimskogen.'] },
  { id: 'saltcoast', p: 30, n: ['Salt and Spray', 'Salt och skum'], d: ['Open Saltcoast.', 'Öppna Saltkusten.'] },
  { id: 'ashpeaks', p: 50, n: ['Ember Road', 'Glödvägen'], d: ['Open Ashpeaks.', 'Öppna Askbergen.'] },
  { id: 'frostfell', p: 60, n: ['Beyond the Frost', 'Bortom frosten'], d: ['Open Frostfell, the new world.', 'Öppna Frostfjällen, den nya världen.'] },
  { id: 'frost_10', p: 80, n: ['Snow on the Boots', 'Snö på stövlarna'], d: ['Finish 10 quests in Frostfell.', 'Klara 10 uppdrag i Frostfjällen.'] },
  { id: 'curios_all', p: 100, n: ['Curio Collector', 'Kuriosasamlaren'], d: ['Fill the whole Curio Shelf.', 'Fyll hela kuriosahyllan.'] },
  { id: 'week_quest', p: 40, n: ['Three-Part Tale', 'En saga i tre delar'], d: ['Finish a week quest.', 'Klara ett veckouppdrag.'] },
  { id: 'hero_lv10', p: 50, n: ['Seasoned', 'Erfaren'], d: ['Raise a hero to level 10.', 'Höj en hjälte till nivå 10.'] },
  { id: 'full_guild', p: 40, n: ['Full House', 'Fullt hus'], d: ['Have 10 heroes in the guild.', 'Ha 10 hjältar i gillet.'] },
  { id: 'streak_7', p: 50, n: ['Every Day a Quest', 'Ett uppdrag varje dag'], d: ['Send out a party 7 days in a row.', 'Skicka ut en grupp 7 dagar i rad.'] },
  { id: 'festival', p: 60, n: ['Lantern Bearer', 'Lyktbärare'], d: ['Finish 5 festival notes during the Frost Lantern Festival.', 'Klara 5 festlappar under Frostlyktefesten.'] },
  { id: 'daily_all', p: 30, n: ['Errand Runner', 'Ärendespringare'], d: ['Finish all three daily tasks in one day.', 'Klara alla tre dagens uppgifter samma dag.'] },
];

// ---------- händelsen som lanserar utbyggnaden: Frostlyktefesten (datum kan styras från servern, /handelse) ----------
export const FEST = { id: 'lyktfest-2026', start: '2026-12-20', end: '2027-01-10', notes: 5, gift: 150 };
export const FEST_NAME = ['Frost Lantern Festival', 'Frostlyktefesten'];
export const FEST_NOTE = ['Festival note: {0}', 'Festlapp: {0}'];
