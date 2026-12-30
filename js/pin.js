// Closest to the pin: one hole a day, the same for everyone, and one swing. Your score is how close you got, 0 to 100.
// 100 is a hole in one, and anything near it takes a swing within a few thousandths of a second of perfect.
// Results are anonymous: a random id for this browser, how far it finished from the cup, and a name if you're signed in.
import * as R from './rules.js';
import {SITE,live} from './online.js';

const START=Date.parse('2026-12-18'), DAY=864e5, LANDS=['meadow','coast','desert','alpine','autumn','meadow','coast'];
export const CUP=.18;                         // feet. Inside this it drops
export const SWEEP=620;                       // ms for the needle to cross the bar once. Faster is harder
export const numberOf=key=>Math.round((Date.parse(key)-START)/DAY)+1;
// The hole: a par 3 with today's seed. Calm weather, so it's only you against the needle
// From Dec 26 the course is drawn at random from all eight, never the same two days running. Before that it went round five
const MIX='2026-12-26', ALL=['meadow','coast','desert','alpine','autumn','sakura','volcano','moon'];
const roll=key=>ALL[Math.floor(R.dice('land'+key)()*ALL.length)], before=key=>new Date(Date.parse(key)-DAY).toISOString().slice(0,10);
export function landOf(key){ if(key<MIX) return LANDS[numberOf(key)%LANDS.length]; const w=roll(key), y=key===MIX?LANDS[numberOf(before(key))%LANDS.length]:roll(before(key)); return w!==y?w:ALL[(ALL.indexOf(w)+1)%ALL.length] }
// From Dec 26 no sand or pond runs out into the water or out of bounds along the sides: it's trimmed back, or dropped if little is left
function tidy(H){ const wet=k=>k==='water'||k==='out'; H.haz=H.haz.map(h=>{ const side=h.c<0?0:1, room=R.WILD-2-Math.abs(h.c); return wet(H.edge[side])&&h.w>room?{...h,w:room}:h }).filter(h=>h.w>=6); return H }
export function holeOf(key){ const H={...R.genHole(R.dice('pin'+key),3,{world:landOf(key)}),weather:'clear'}; return key<MIX?H:tidy(H) }
// The same formula the database uses, so the chart and your screen always agree
export const scoreOf=ft=>ft<=CUP?100:Math.round(100*Math.exp(-ft/30)*100)/100;
export const feet=ft=>ft>=999?'In the drink':ft<1?`${Math.max(1,Math.round(ft*12))} in`:`${Math.floor(ft)} ft ${Math.round((ft%1)*12)%12} in`;
// p and d are how far each tap was from the middle of the bar, from -.5 to .5. Long and right are plus
export function shot(H,p,d){
  const cup=[H.pin,H.ps], len=Math.hypot(H.pin,H.ps), uy=H.pin/len, us=H.ps/len;
  const along=len*p*.5, wide=d*60, at=[cup[0]+uy*along-us*wide,cup[1]+us*along+uy*wide];
  const zone=R.zoneAt(H,...at), wet=zone==='water'||zone==='out', ft=wet?999:Math.min(2998,Math.hypot(at[0]-cup[0],at[1]-cup[1])*3);
  return {at,zone,wet,ft:Math.round(ft*100)/100,carry:Math.hypot(...at),score:wet?0:scoreOf(ft)};
}
// This browser's id. Random, and it only says "the same browser as yesterday"
const sid=()=>{ let s=localStorage.getItem('stackedbag.sid'); if(!s){ s=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join(''); localStorage.setItem('stackedbag.sid',s) } return s };
const rpc=async(f,body)=>{ const r=await fetch(SITE.api+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SITE.key,'content-type':'application/json'},body:JSON.stringify(body)}); if(!r.ok){ const t=await r.text().catch(()=>''); throw new Error(/wrong day/.test(t)?'That pin has closed':'Could not reach the scores') } return r.json() };
export const online=()=>live();
export const send=(key,r,name)=>rpc('pin_shot',{p_day:key,p_sid:sid(),p_ft:r.ft,p_dy:r.at[0],p_ds:r.at[1],p_name:name||null});
export const stats=key=>rpc('pin_stats',{p_day:key,p_sid:sid()});
// Bring friends: this browser came in on someone's link, and how many came in on yours
export const credit=ref=>rpc('credit_friend',{p_ref:ref,p_friend:sid()}), friends=ref=>rpc('friend_count',{p_ref:ref});
// Your streak on a given day, from the days you played. n is days played in a row, left is mulligans left, saved says one is covering the days since your last swing
export function streakOf(days,now){ const num=d=>Math.round(Date.parse(d)/DAY), t=num(now); let n=0, left=1, prev=null;
  for(const d of [...new Set(days)].map(num).filter(d=>d<=t).sort((a,b)=>a-b)){ const gap=prev===null?0:d-prev-1; if(gap>left) n=0; else left-=gap; n++; if(n%7===0) left=Math.min(2,left+1); prev=d }
  const gap=prev===null?0:Math.max(0,t-prev-1); return gap>left?{n:0,left,saved:false}:{n,left:left-gap,saved:gap>0&&n>0} }
// How a finished day went for you. ft is your distance, or null if you didn't play. Nothing to say if nobody hit dry land
export function lastSay(st,ft){ const b=st.balls?.[0], dry=b&&b.ft<999; if(ft!=null&&ft<999&&(!b||ft<=b.ft)) return st.n>1?{won:true}:null; if(!dry) return null; return ft==null?{}:{place:st.n-st.beat} }
