// Brann, den åttonde hjälten (rapporten 2s7): klassen Bastion finns bara i 3D-spelet och läggs till här, när spelet
// startar, så att 1.0:s data (js/data.js) inte ändras. Modellen och dragen finns redan (h_brann.glb, arena/drag.js).
// Brann ansluter när man vinner bossen i det sista spelbara området första gången (se spel.js, brannBelöning).
import { CLASSES, SKILLS, BURSTS } from '../../../js/data.js';

SKILLS.thunderhammer = { n: ['Thunder Hammer', 'Åskhammare'], d: ['Lightning through the hammer into one monster.', 'Blixten går genom hammaren in i ett monster.'], kind: 'mag', tgt: 'enemy', pow: 1.9, mp: 5, el: 'spark', fx: 'spark' };
SKILLS.stormquake = { n: ['Storm Quake', 'Stormskalv'], d: ['The hammer hits the ground and lightning hits every monster.', 'Hammaren slår i marken och blixten träffar alla monster.'], kind: 'mag', tgt: 'enemies', pow: 1.3, mp: 12, el: 'spark', fx: 'quake' };
CLASSES.bastion = { name: ['Bastion', 'Bastion'], hero: 'Brann', wpn: 'mace', arm: 'heavy',
  base: { hp: 132, mp: 26, atk: 14, def: 14, mag: 9, spd: 7 }, grow: { hp: 16, mp: 2.6, atk: 2.2, def: 2.3, mag: 1.0, spd: 0.4 },
  skills: [[1, 'provoke'], [3, 'thunderhammer'], [7, 'shieldwall'], [11, 'stormquake']],
  trait: ['Tough as a castle wall. Shields the party and strikes with thunder.', 'Seg som en borgmur. Skyddar gruppen och slår med åska.'] };
BURSTS.bastion = { n: ['Thunder Strike', 'Åskslaget'], kind: 'mag', tgt: 'enemies', pow: 3.3, el: 'spark', fx: 'b_ranger', d: ['Lightning from the sky strikes every monster.', 'Blixten från himlen slår ner i alla monster.'] };
