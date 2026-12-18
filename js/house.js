// Plays rounds in the background so the menu never stutters: the house pro's, or an average golfer's
import {houseScore,clubhouse} from './rules.js';
onmessage=({data:d})=>postMessage(d.avg?clubhouse(d.avg):houseScore(d));
