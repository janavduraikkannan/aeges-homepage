import { initNav } from './nav.js';
import { startEngine } from './motion/engine.js';
import opening from './chapters/opening.js';
import cursus from './chapters/cursus.js';
import concilium from './chapters/concilium.js';
import tabulae from './chapters/tabulae.js';
import tributum from './chapters/tributum.js';
import tabularium from './chapters/tabularium.js';
import aegis from './chapters/aegis.js';
import finale from './chapters/finale.js';

initNav(startEngine([opening, cursus, concilium, tabulae, tributum, tabularium, aegis, finale]));
