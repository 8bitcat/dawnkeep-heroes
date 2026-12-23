// Balansen i Dawnkeep Heroes (balansagenten, 23 dec 2026): alla siffror som styr hur fort spelet går, på ett ställe.
// Mål: de 30 uppdragen räcker till ungefär dag 21 med 20 minuter om dagen, och något nytt händer varje dag.
//
// Vägen framåt är första segern i varje uppdrag, dagens tre jakter och övningen (Drill) för guld. Att spela om ett
// uppdrag ger mindre, så att den som spelar kort varje dag hinner nästan lika långt som den som spelar om samma strid.
// Tabellerna har en siffra per område. De gäller bara områden som öppnas efter uppdateringen (S.bal.r = det sista
// området som var öppet då). I de områden man redan var i ger allt lika mycket som förut.
export const BAL = {
  xp: { forsta: [1, 0.15, 0.12, 0.1, 0.1], jakt: [1, 0.28, 0.23, 0.2, 0.19], om: [0.4, 0.03, 0.02, 0.015, 0.015] },
  guld: { forsta: [1, 1, 0.8, 0.6, 0.5], jakt: [1, 1, 0.8, 0.6, 0.5], om: [0.6, 0.3, 0.2, 0.15, 0.12] },
  nivaUnder: 2,              // ett uppdrag öppnas när någon hjälte är högst så många nivåer under den rekommenderade
  // övningen: varje steg ger 0,5 % på vapnets eller rustningens värden, högst två steg per hjältenivå
  drill: { procent: 0.5, perNiva: 2, bas: 26, vaxt: 1.084 },
  startGuldTimmar: 2,        // skattkammaren har redan två timmars guld när spelet börjar (första belöningen)
  direktPerDag: 10,          // ⚡ Klara direkt
  vaknaPris: 20000, vaknaKapell: 3,
  bossHalsa: 0.75,           // bossarna i 3D-spelet
  svitGava: [3, 7, 14, 30],  // speldagar som ger en gryningsfjäder (sedan var 30:e)
};
