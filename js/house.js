// Plays the house pro's round in the background so the menu never stutters
import {houseScore} from './rules.js';
onmessage=e=>postMessage(houseScore(e.data));
