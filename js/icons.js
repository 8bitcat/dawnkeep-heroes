// Ikonerna i Dawnkeep Heroes: vektor med cel-shading på ett rutnät 16×16, ritade i skärmens upplösning och sparade.
// icon(c, namn, x, y, { size, alpha }). Okända namn ritar ingenting.
import { shape, flat, stick, line, glint, sparkle, poly, oval, box, sprite, drawSprite } from './vec.js';

const GOLD = ['#fff2b0', '#f8d25a', '#c88a20'], SILVER = ['#ffffff', '#c8ccd8', '#868e9c'], WOOD = ['#e8b878', '#b07a46', '#76502e'];
const RED = ['#ffb4a0', '#ec5a4a', '#a8303a'], BLUE = ['#c0e0ff', '#5a98e4', '#2e5ea8'], GREEN = ['#c8f090', '#6ab448', '#3a7a30'];
const PURP = ['#ecc8ff', '#a070e0', '#6038a0'], PAPER = ['#fffaf0', '#f2e2c0', '#c8a870'], ROSE = ['#ffe0d4', '#f6a8a0', '#c86a78'];
const o = { line: 0.9 };

const I = {
  coin(c) { shape(c, oval(8, 8.5, 6.2, 6.2), GOLD, o); flat(c, oval(8, 8.5, 4, 4), '#e8b040'); line(c, [[8, 5.6], [8, 11.4]], '#a87020', 1.2); glint(c, 5.6, 5.6, 1); },
  gold(c) { for (const [x, y] of [[5, 11], [11, 11], [8, 6]]) { shape(c, oval(x, y, 4.2, 3.2), GOLD, o); glint(c, x - 1.4, y - 1.2, 0.7); } },
  potion(c) { shape(c, box(6, 1.5, 4, 3, 1), WOOD, o); shape(c, poly([[6.4, 4.5], [9.6, 4.5], [9.6, 6.5], [13, 10], [12, 14.5], [4, 14.5], [3, 10], [6.4, 6.5]]), RED, o); flat(c, oval(6, 10, 1.2, 2), '#ffffff', 0.6); },
  ether(c) { shape(c, box(6, 1.5, 4, 3, 1), WOOD, o); shape(c, poly([[6.4, 4.5], [9.6, 4.5], [9.6, 6.5], [13, 10], [12, 14.5], [4, 14.5], [3, 10], [6.4, 6.5]]), BLUE, o); flat(c, oval(6, 10, 1.2, 2), '#ffffff', 0.6); sparkle(c, 10, 11, 1.6); },
  feather(c) { shape(c, poly([[3, 14], [6, 8], [10, 3], [14, 1.5], [13, 5], [9, 10], [4.5, 13.5]]), ROSE, o); line(c, [[2.5, 15], [12.5, 3]], '#c86a78', 0.8); },
  sword(c) { shape(c, poly([[11, 1.5], [14.5, 1.5], [14.5, 5], [6.5, 12.5], [3.8, 9.8]], true), SILVER, o); shape(c, poly([[2.5, 9], [4, 7.5], [8.5, 12], [7, 13.5]], true), GOLD, o); stick(c, [[4.5, 12], [2, 14.5]], ['#c89a6a', '#76502e'], 1.6); },
  attack(c) { I.sword(c); },
  armor(c) { shape(c, poly([[3, 3.5], [6, 2], [8, 3.5], [10, 2], [13, 3.5], [12.5, 8], [13, 13.5], [8, 15], [3, 13.5], [3.5, 8]]), SILVER, o); line(c, [[8, 4], [8, 14]], '#868e9c', 0.8); shape(c, oval(8, 8, 1.6, 1.6), GOLD, { line: 0.5 }); },
  charm(c) { shape(c, oval(8, 10, 5, 4.4), GOLD, o); flat(c, oval(8, 10, 3, 2.6), '#2b2550'); shape(c, poly([[8, 1.5], [10.5, 4], [8, 6.5], [5.5, 4]]), RED, { line: 0.7 }); glint(c, 7.2, 3.2, 0.7); },
  ring(c) { I.charm(c); },
  boots(c) { shape(c, poly([[4, 2], [9, 2], [9, 10], [14, 11.5], [14, 14.5], [3.5, 14.5]]), WOOD, o); line(c, [[4, 5], [9, 5]], '#76502e', 0.8); },
  amulet(c) { line(c, [[3, 2], [8, 8]], '#c88a20', 0.9); line(c, [[13, 2], [8, 8]], '#c88a20', 0.9); shape(c, oval(8, 10.5, 4, 4), GOLD, o); shape(c, oval(8, 10.5, 2.4, 2.4), BLUE, { line: 0.5 }); },
  pendant(c) { line(c, [[3, 2], [8, 7]], '#c8ccd8', 0.9); line(c, [[13, 2], [8, 7]], '#c8ccd8', 0.9); shape(c, poly([[8, 6.5], [11.5, 10.5], [8, 15], [4.5, 10.5]]), PURP, o); },
  dawnstone(c) { shape(c, poly([[8, 1.5], [13, 7], [8, 15], [3, 7]]), ROSE, o); line(c, [[3, 7], [13, 7]], '#c86a78', 0.6); sparkle(c, 13.5, 2.5, 1.6, '#fff2b0'); },
  chest(c) { shape(c, box(2, 7, 12, 7.5, 1), WOOD, o); shape(c, poly([[2, 7.5], [3, 3.5], [13, 3.5], [14, 7.5]]), WOOD, o); flat(c, box(2, 7, 12, 1.4, 0), '#c88a20'); shape(c, box(6.8, 6.2, 2.4, 3.4, 0.6), GOLD, { line: 0.6 }); },
  gear(c) { c.save(); c.translate(8, 8); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); shape(c, box(-1.6, -7.4, 3.2, 3.6, 0.6), SILVER, { line: 0.7, sd: 0, hl: 0 }); } c.restore(); shape(c, oval(8, 8, 5, 5), SILVER, o); flat(c, oval(8, 8, 2, 2), '#2b2550'); },
  friends(c) { shape(c, oval(11, 5.5, 2.6, 2.6), ROSE, o); shape(c, poly([[7, 14], [8, 9.5], [11, 8.5], [14, 9.5], [15, 14]]), BLUE, o); shape(c, oval(5.5, 6.5, 2.8, 2.8), ['#ffe6cc', '#f8c8a0', '#dc9c78'], o); shape(c, poly([[1, 14.5], [2, 10.5], [5.5, 9.5], [9, 10.5], [10, 14.5]]), GREEN, o); },
  bag(c) { shape(c, poly([[4, 6], [12, 6], [14, 14.5], [2, 14.5]]), RED, o); c.beginPath(); c.moveTo(5.5, 7); c.quadraticCurveTo(8, 0, 10.5, 7); c.strokeStyle = '#2a1c2e'; c.lineWidth = 1.4; c.stroke(); shape(c, oval(8, 10, 1.8, 1.8), GOLD, { line: 0.5 }); },
  shop(c) { I.bag(c); },
  keep(c) { shape(c, poly([[2, 15], [2, 6], [4, 6], [4, 4], [6, 4], [6, 6], [10, 6], [10, 4], [12, 4], [12, 6], [14, 6], [14, 15]], true), ['#f2ece2', '#c8c0b4', '#8e8680'], o); shape(c, poly([[6, 15], [6, 11], [8, 9.4], [10, 11], [10, 15]], true), WOOD, { line: 0.7 }); stick(c, [[8, 6], [8, 0.8]], ['#c89a6a', '#76502e'], 0.8); shape(c, poly([[8, 1], [12.5, 2], [8, 3.6]], true), RED, { line: 0.5 }); },
  heroes(c) { shape(c, poly([[3, 8], [3, 3], [8, 1.5], [13, 3], [13, 8], [8, 15]]), SILVER, o); shape(c, poly([[5, 7.4], [5, 4.3], [8, 3.4], [11, 4.3], [11, 7.4], [8, 12]]), RED, { line: 0.6 }); sparkle(c, 8, 7, 2.2, '#fff2b0'); },
  map(c) { shape(c, poly([[1.5, 3.5], [5.5, 2], [10.5, 3.5], [14.5, 2], [14.5, 12.5], [10.5, 14], [5.5, 12.5], [1.5, 14]], true), PAPER, o); line(c, [[5.5, 2.5], [5.5, 12.5]], '#c8a870', 0.7); line(c, [[10.5, 3.5], [10.5, 13.5]], '#c8a870', 0.7); line(c, [[3, 11], [7, 7], [9, 9], [12.5, 5]], '#c43e40', 0.9); },
  lock(c) { c.beginPath(); c.arc(8, 7, 3.4, Math.PI, 0); c.strokeStyle = '#2a1c2e'; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#c8ccd8'; c.lineWidth = 1.2; c.stroke(); shape(c, box(3, 7, 10, 8, 1.4), GOLD, o); flat(c, oval(8, 10.5, 1.2, 1.4), '#2a1c2e'); },
  up(c) { shape(c, poly([[8, 1.5], [14.5, 8.5], [10.5, 8.5], [10.5, 14.5], [5.5, 14.5], [5.5, 8.5], [1.5, 8.5]], true), GREEN, o); },
  close(c) { stick(c, [[4, 4], [12, 12]], ['#ffffff', '#f2e8d4'], 2); stick(c, [[12, 4], [4, 12]], ['#ffffff', '#f2e8d4'], 2); },
  check(c) { stick(c, [[3, 8.5], [6.5, 12], [13, 4]], ['#e0ffb0', '#6ab448'], 2.2); },
  star(c) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.9 : 6.8; p.push([8 + Math.cos(a) * r, 8.6 + Math.sin(a) * r]); } shape(c, poly(p, true), GOLD, o); },
  starOff(c) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.9 : 6.8; p.push([8 + Math.cos(a) * r, 8.6 + Math.sin(a) * r]); } shape(c, poly(p, true), ['#7a6aa8', '#4e4280', '#33285a'], o); },
  gift(c) { shape(c, box(2.5, 7, 11, 8, 1), RED, o); shape(c, box(1.8, 5, 12.4, 3, 1), RED, o); flat(c, box(7, 5, 2, 10, 0), '#f8d25a'); c.beginPath(); c.ellipse(5.8, 3.8, 2.4, 1.4, 0.4, 0, 7); c.ellipse(10.2, 3.8, 2.4, 1.4, -0.4, 0, 7); c.strokeStyle = '#c88a20'; c.lineWidth = 1.2; c.stroke(); },
  bell(c) { shape(c, poly([[8, 2], [11.5, 4.5], [12, 10], [14, 12.5], [2, 12.5], [4, 10], [4.5, 4.5]]), GOLD, o); shape(c, oval(8, 13.8, 1.6, 1.4), GOLD, { line: 0.6 }); },
  music(c) { stick(c, [[6, 12], [6, 3], [13, 1.5], [13, 10.5]], ['#ffffff', '#f2e8d4'], 1.2); shape(c, oval(4.4, 12.4, 2.4, 1.8, -0.3), ['#ffffff', '#f2e8d4', '#c8bca8'], o); shape(c, oval(11.4, 10.9, 2.4, 1.8, -0.3), ['#ffffff', '#f2e8d4', '#c8bca8'], o); },
  sound(c) { shape(c, poly([[2, 6], [5, 6], [9, 2.5], [9, 13.5], [5, 10], [2, 10]], true), ['#ffffff', '#f2e8d4', '#c8bca8'], o); c.beginPath(); c.arc(9, 8, 3.4, -0.8, 0.8); c.strokeStyle = '#fffaf0'; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(9, 8, 5.8, -0.8, 0.8); c.stroke(); },
  globe(c) { shape(c, oval(8, 8, 6.4, 6.4), BLUE, o); shape(c, poly([[4, 5], [7, 3.5], [8, 6], [6, 9], [4.5, 8]]), GREEN, { line: 0.6 }); shape(c, poly([[9.5, 9], [12.5, 8.5], [12, 12], [9.5, 12.5]]), GREEN, { line: 0.6 }); },
  share(c) { shape(c, box(3, 6.5, 10, 8.5, 1.6), ['#ffffff', '#f2e8d4', '#c8bca8'], o); stick(c, [[8, 10], [8, 1.5]], ['#ffffff', '#5a98e4'], 1.6); stick(c, [[5, 4.4], [8, 1.5], [11, 4.4]], ['#ffffff', '#5a98e4'], 1.6); },
  crown(c) { shape(c, poly([[2, 13], [1.5, 5], [5, 8.5], [8, 2.5], [11, 8.5], [14.5, 5], [14, 13]], true), GOLD, o); for (const x of [4.5, 8, 11.5]) flat(c, oval(x, 11, 1, 1), '#ec5a4a'); },
  trophy(c) { shape(c, poly([[4, 2], [12, 2], [11.5, 7], [8, 9.5], [4.5, 7]]), GOLD, o); shape(c, box(6.8, 9, 2.4, 3, 0.4), GOLD, { line: 0.6 }); shape(c, box(4.5, 12, 7, 2.6, 0.8), WOOD, { line: 0.7 }); },
  tasks(c) { shape(c, box(3, 1.5, 10, 13.5, 1.4), PAPER, o); for (let i = 0; i < 3; i++) { stick(c, [[4.8, 5.4 + i * 3.4], [5.8, 6.4 + i * 3.4], [7.2, 4.6 + i * 3.4]], ['#c8f090', i < 2 ? '#40803a' : '#c8a870'], 0.9, { noLine: true }); line(c, [[8.5, 5.6 + i * 3.4], [11.5, 5.6 + i * 3.4]], '#9c7a48', 0.8); } },
  clock(c) { shape(c, oval(8, 8, 6.4, 6.4), PAPER, o); line(c, [[8, 8], [8, 4.2]], '#2a1c2e', 1.1); line(c, [[8, 8], [10.8, 9.4]], '#2a1c2e', 1.1); },
  heart(c) { shape(c, poly([[8, 14], [2, 8], [2, 4.5], [5, 2.5], [8, 4.5], [11, 2.5], [14, 4.5], [14, 8]]), RED, o); glint(c, 4.8, 5, 0.9); },
  shield(c) { shape(c, poly([[2.5, 2.5], [13.5, 2.5], [13.5, 8], [8, 15], [2.5, 8]]), SILVER, o); shape(c, poly([[5, 4.5], [11, 4.5], [11, 8], [8, 12], [5, 8]]), BLUE, { line: 0.6 }); },
  guard(c) { I.shield(c); },
  wand(c) { stick(c, [[3, 14], [10.5, 5.5]], ['#d8a46a', '#8c5a32'], 1.6); shape(c, oval(11.5, 4.5, 2.4, 2.4), PURP, { line: 0.7 }); sparkle(c, 14, 1.8, 1.4, '#fff2b0'); sparkle(c, 7.5, 2, 1.2, '#fff2b0'); sparkle(c, 14, 8, 1, '#fff2b0'); },
  skills(c) { I.wand(c); },
  fire(c) { shape(c, poly([[8, 1.5], [11, 6], [13, 4.5], [13.5, 10], [11, 14.5], [5, 14.5], [2.5, 10.5], [4, 6], [6, 7.5]]), ['#fff6b0', '#ff9a40', '#de5a30'], o); flat(c, poly([[8, 7], [10, 10.5], [9.5, 13.5], [6.5, 13.5], [6, 10.5]]), '#fff2a0'); },
  frost(c) { for (const a of [0, Math.PI / 3, -Math.PI / 3]) stick(c, [[8 - Math.cos(a) * 6.4, 8 - Math.sin(a) * 6.4], [8 + Math.cos(a) * 6.4, 8 + Math.sin(a) * 6.4]], ['#ffffff', '#8ad0ff'], 1.4); shape(c, oval(8, 8, 2, 2), ['#ffffff', '#c0eaff', '#6ab0e8'], { line: 0.6 }); },
  spark(c) { shape(c, poly([[10, 1], [3.5, 9], [7.5, 9], [5.5, 15], [12.5, 6.5], [8.5, 6.5], [11, 1]], true), ['#fffbe0', '#f8d25a', '#c88a20'], o); },
  light(c) { I.sun(c); },
  dark(c) { shape(c, oval(8, 8, 6, 6), PURP, o); flat(c, oval(10, 6.5, 4.6, 4.6), '#2b2550'); },
  sun(c) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; stick(c, [[8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5], [8 + Math.cos(a) * 7.2, 8 + Math.sin(a) * 7.2]], ['#fff2b0', '#f8d25a'], 1.3); } shape(c, oval(8, 8, 4, 4), GOLD, o); },
  burst(c) { I.sun(c); },
  skull(c) { shape(c, poly([[3, 7], [4, 2.5], [8, 1.5], [12, 2.5], [13, 7], [11, 10.5], [11, 13.5], [5, 13.5], [5, 10.5]]), ['#ffffff', '#ece0c8', '#bcae94'], o); flat(c, oval(6, 7.4, 1.6, 1.8), '#2a1c2e'); flat(c, oval(10, 7.4, 1.6, 1.8), '#2a1c2e'); },
  forge(c) { shape(c, poly([[1.5, 7], [14.5, 7], [13, 9.5], [10, 10], [10.5, 14.5], [5.5, 14.5], [6, 10], [3, 9.5]], true), SILVER, o); stick(c, [[12, 1.5], [7.5, 6]], ['#c89a6a', '#76502e'], 1.4); shape(c, box(10.5, 0.5, 5, 3, 0.6), SILVER, { line: 0.6 }); sparkle(c, 4, 3.5, 1.6, '#ffc060'); },
  chapel(c) { shape(c, poly([[3, 15], [3, 8], [8, 3.5], [13, 8], [13, 15]], true), ['#ffffff', '#f2eadc', '#c8bca8'], o); shape(c, poly([[2, 8.6], [8, 2.6], [14, 8.6], [13, 9.4], [8, 4.6], [3, 9.4]], true), RED, { line: 0.6 }); stick(c, [[8, 3], [8, 0.4]], ['#fff2b0', '#f8d25a'], 0.8, { noLine: true }); shape(c, poly([[6.6, 15], [6.6, 11], [8, 9.8], [9.4, 11], [9.4, 15]], true), WOOD, { line: 0.5 }); },
  yard(c) { stick(c, [[8, 15], [8, 4]], ['#c89a6a', '#86542e'], 1.6); stick(c, [[4, 7], [12, 7]], ['#c89a6a', '#86542e'], 1.4); shape(c, oval(8, 3.4, 2.4, 2.4), PAPER, { line: 0.7 }); shape(c, poly([[5.5, 8], [10.5, 8], [10, 12.5], [6, 12.5]]), PAPER, { line: 0.7 }); stick(c, [[13, 2], [14, 14]], ['#ffffff', '#c8ccd8'], 0.9); },
  auto(c) { shape(c, oval(8, 8, 6.4, 6.4), ['#b4f0e0', '#44a09c', '#2e7070'], o); shape(c, poly([[6, 4.5], [12, 8], [6, 11.5]], true), ['#ffffff', '#fffaf0', '#d8e8e0'], { line: 0.6 }); },
  fast(c) { for (const x of [1.5, 7.5]) shape(c, poly([[x, 3.5], [x + 7, 8], [x, 12.5]], true), GOLD, { line: 0.8 }); },
  plus(c) { stick(c, [[8, 3], [8, 13]], ['#e0ffb0', '#6ab448'], 2.4); stick(c, [[3, 8], [13, 8]], ['#e0ffb0', '#6ab448'], 2.4); },
  book(c) { shape(c, poly([[8, 4], [14, 2.5], [14, 13], [8, 14.5], [2, 13], [2, 2.5]], true), PAPER, o); line(c, [[8, 4], [8, 14.5]], '#9c7a48', 0.8); shape(c, box(1.5, 12.6, 13, 2.2, 0.6), RED, { line: 0.6 }); },
  news(c) { shape(c, box(2, 3, 12, 10, 1.6), RED, o); for (const x of [5, 8, 11]) flat(c, box(x - 0.8, 5.5, 1.6, 5, 0.4), '#fffaf0'); },
  back(c) { shape(c, poly([[2, 8], [8, 2.5], [8, 5.5], [14, 5.5], [14, 10.5], [8, 10.5], [8, 13.5]], true), ['#ffffff', '#f2e8d4', '#c8bca8'], o); },
  play(c) { shape(c, poly([[4, 2], [14, 8], [4, 14]], true), GREEN, o); },
  hammer(c) { stick(c, [[4, 14], [10, 6]], ['#c89a6a', '#86542e'], 1.8); shape(c, poly([[6, 4], [10, 0.8], [15, 5.6], [11.5, 9]], true), SILVER, o); },
  quest(c) { shape(c, poly([[3, 2], [13, 2], [12, 6], [13, 14], [3, 14], [4, 6]]), PAPER, o); line(c, [[5.5, 6], [10.5, 6]], '#9c7a48', 0.8); line(c, [[5.5, 9], [10.5, 9]], '#9c7a48', 0.8); shape(c, oval(10.5, 12, 1.8, 1.8), RED, { line: 0.5 }); },
  eye(c) { shape(c, poly([[1.5, 8], [8, 3.5], [14.5, 8], [8, 12.5]]), ['#ffffff', '#fffaf0', '#d8c8ac'], o); shape(c, oval(8, 8, 2.6, 2.6), BLUE, { line: 0.6 }); flat(c, oval(8, 8, 1.1, 1.1), '#2a1c2e'); },
  flag(c) { stick(c, [[4, 15], [4, 1.5]], ['#c89a6a', '#76502e'], 1.2); shape(c, poly([[4.5, 2], [13.5, 3.5], [10.5, 6.5], [13.5, 9.5], [4.5, 9.5]], true), RED, o); },
  boss(c) { I.skull(c); },
  xp(c) { shape(c, poly([[8, 1.5], [10, 6], [14.5, 6.5], [11, 9.5], [12, 14.5], [8, 12], [4, 14.5], [5, 9.5], [1.5, 6.5], [6, 6]], true), ['#d8f8ff', '#6cc4e4', '#2a70b0'], o); },
};
export const hasIcon = (n) => !!I[n];
export function icon(c, name, x, y, opt = {}) {
  const f = I[name];
  if (!f) return;
  const size = opt.size || 16;
  const s = sprite('i:' + name + ':' + size, size + 2, size + 2, 1, 1, (g) => { g.scale(size / 16, size / 16); f(g); });
  drawSprite(c, s, x, y, { alpha: opt.alpha != null && opt.alpha < 1 ? opt.alpha : undefined });
}
