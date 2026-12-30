// Closest to the pin: one hole a day, the same for everyone, and one swing. Your score is how close you got, 0 to 100.
// 100 is a hole in one, and anything near it takes a swing within a few thousandths of a second of perfect.
// Results are anonymous: a random id for this browser, how far it finished from the cup, and a name if you're signed in.
import * as R from './rules.js';
import {SITE,live} from './online.js';
import {CUP,scoreOf,tidy} from './trio.js';
export {CUP,scoreOf};                         // CUP is in feet. Inside it the ball drops

const START=Date.parse('2026-12-18'), DAY=864e5, LANDS=['meadow','coast','desert','alpine','autumn','meadow','coast'];
export const SWEEP=620;                       // ms for the needle to cross the bar once. Faster is harder
export const numberOf=key=>Math.round((Date.parse(key)-START)/DAY)+1;
// The hole: a par 3 with today's seed. Calm weather, so it's only you against the needle
// From Dec 26 the course is drawn at random from all eight, never the same two days running. Before that it went round five
const MIX='2026-12-26', ALL=['meadow','coast','desert','alpine','autumn','sakura','volcano','moon'];
const roll=key=>ALL[Math.floor(R.dice('land'+key)()*ALL.length)], before=key=>new Date(Date.parse(key)-DAY).toISOString().slice(0,10);
export function landOf(key){ if(key<MIX) return LANDS[numberOf(key)%LANDS.length]; const w=roll(key), y=key===MIX?LANDS[numberOf(before(key))%LANDS.length]:roll(before(key)); return w!==y?w:ALL[(ALL.indexOf(w)+1)%ALL.length] }
export function holeOf(key){ const H={...R.genHole(R.dice('pin'+key),3,{world:landOf(key)}),weather:'clear'}; return key<MIX?H:tidy(H) }
export const feet=ft=>ft>=999?'In the drink':ft<1?`${Math.max(1,Math.round(ft*12))} in`:`${Math.floor(ft)} ft ${Math.round((ft%1)*12)%12} in`;
// p and d are how far each tap was from the middle of the bar, from -.5 to .5. Long and right are plus
export function shot(H,p,d){
  const cup=[H.pin,H.ps], len=Math.hypot(H.pin,H.ps), uy=H.pin/len, us=H.ps/len;
  const along=len*p*.5, wide=d*60, at=[cup[0]+uy*along-us*wide,cup[1]+us*along+uy*wide];
  const zone=R.zoneAt(H,...at), wet=zone==='water'||zone==='out', ft=wet?999:Math.min(2998,Math.hypot(at[0]-cup[0],at[1]-cup[1])*3);
  return {at,zone,wet,ft:Math.round(ft*100)/100,carry:Math.hypot(...at),score:wet?0:scoreOf(ft)};
}
// Where the ball first comes down, so it can hop and roll to exactly where shot() says it finished. Only for show: the score never changes.
// Sand, water and out of bounds stop it dead. back means it lands past its spot and spins back. The run never crosses trouble, and never rolls over the cup
// The daily also hits from down the hole (from), and its long shots run further (lay)
export function runOut(H,r,{from=[0,0],lay=false}={}){
  const dead={land:r.at,back:false,plug:true}, dry=z=>['green','hole','fairway','rough'].includes(z)||(lay&&z==='path'), putt=z=>z==='green'||z==='hole'; if(r.wet||!dry(r.zone)) return dead;
  const ay=r.at[0]-from[0], as=r.at[1]-from[1], len=Math.hypot(ay,as)||1, uy=ay/len, us=as/len, most=len*.35, dy=r.at[0]-H.pin, ds=r.at[1]-H.ps, past=dy*uy+ds*us, off=Math.abs(dy*us-ds*uy)*3, over=past>0&&off<2&&r.score<100;
  const spot=d=>[r.at[0]-uy*d,r.at[1]-us*d], safe=d=>{ for(let k=0;k<=1;k+=.1) if(!dry(R.zoneAt(H,...spot(d*k)))) return false; return true };
  if(putt(r.zone)&&r.score<100&&(over||Math.floor(r.ft*100)%4===0)&&!(past<0&&off<2)) for(const d of [4,3,2,1.2]) if(putt(R.zoneAt(H,...spot(-d)))&&safe(-d)) return {land:spot(-d),back:true,plug:false};
  if(lay){ for(let d=Math.min(most,r.zone==='rough'?6:17);d>1;d*=.7) if(safe(d)) return {land:spot(d),back:false,plug:false}; return dead }
  for(let d=Math.min(most,over?Math.min(6,past-.4):r.zone==='rough'?3:r.zone==='fairway'?9:6.5);d>.3;d*=.7) if(safe(d)) return {land:spot(d),back:false,plug:false};
  return dead;
}
// This browser's id. Random, and it only says "the same browser as yesterday"
const sid=()=>{ let s=localStorage.getItem('stackedbag.sid'); if(!s){ s=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join(''); localStorage.setItem('stackedbag.sid',s) } return s };
const NOPE={'wrong day':'That pin has closed','no such league':'No league has that code. Check it and try again.','name taken':'Somebody in the league has that name. Try another.','bad name':'Your name needs at least 2 letters or numbers.','bad league name':'The league name needs at least 2 letters or numbers.','league full':'That league is full. 50 players is the most.','too many leagues':'You can be in 10 leagues at once. Leave one first.'};
const rpc=async(f,body)=>{ const r=await fetch(SITE.api+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SITE.key,'content-type':'application/json'},body:JSON.stringify(body)}); if(!r.ok){ const t=await r.text().catch(()=>''), why=Object.keys(NOPE).find(k=>t.includes(k)); throw Object.assign(new Error(why?NOPE[why]:'Could not reach the scores'),{why}) } return r.status===204?null:r.json() };
export const online=()=>live();
export const send=(key,r,name)=>rpc('pin_shot',{p_day:key,p_sid:sid(),p_ft:r.ft,p_dy:r.at[0],p_ds:r.at[1],p_name:name||null});
export const stats=key=>rpc('pin_stats',{p_day:key,p_sid:sid()});
// The daily's three holes: only the taps go up. The server plays them back, works out the score and saves your first round of the day
export async function trioSend(key,moves,name){ let r; try{ r=await fetch(SITE.api+'/functions/v1/score',{method:'POST',headers:{apikey:SITE.key,'content-type':'application/json'},body:JSON.stringify({kind:'trio',day:key,sid:sid(),name:name||'',moves})}) }catch(e){ throw Error('Could not reach the scores') } const j=await r.json().catch(()=>({})); if(!r.ok) throw Object.assign(Error(r.status===400&&j.error||'Could not reach the scores'),{code:r.status}); return j }
export const trioBoard=(key,week=false)=>rpc('trio_board',{p_day:key,p_sid:sid(),p_week:week});
// Leagues: a private board of friends. p_sid says which player this browser is
export const leagues=day=>rpc('league_mine',{p_sid:sid(),p_day:day}), leaguePeek=(code,day)=>rpc('league_peek',{p_code:code,p_sid:sid(),p_day:day});
export const leagueMake=(name,me,day)=>rpc('league_make',{p_sid:sid(),p_name:name,p_me:me,p_day:day}), leagueJoin=(code,me,day)=>rpc('league_join',{p_code:code,p_sid:sid(),p_me:me,p_day:day}), leagueLeave=(code,who)=>rpc('league_leave',{p_code:code,p_sid:sid(),p_who:who||null});
export const leagueCode=t=>{ const c=String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,''); return /^[A-HJKMNP-Z2-9]{6}$/.test(c)?c:'' };
// Pins left this week, today's included. The week runs Monday to Sunday (UTC), like the database's
export const pinsLeft=day=>7-(new Date(Date.parse(day)).getUTCDay()+6)%7;
// Where you stand, in a few words
export function leagueLine(L,nth){ const a=L.rows||[], i=a.findIndex(r=>r.me), me=a[i], top=a[0]; if(a.length<2) return 'Just you so far. Send the link to your chat.'; if(!top.days) return 'New week. Nobody has swung yet.';
  if(i>0&&me.pts<top.pts) return `You're ${nth(a.findIndex(r=>r.pts===me.pts)+1)} of ${a.length}, ${(top.pts-me.pts).toFixed(2)} behind ${top.name}.`; const next=a.find(r=>!r.me); return next.pts===me.pts?`You're tied with ${next.name} for the lead.`:`You lead ${next.name} by ${(me.pts-next.pts).toFixed(2)}.` }
// Bring friends: this browser came in on someone's link, and how many came in on yours
export const credit=ref=>rpc('credit_friend',{p_ref:ref,p_friend:sid()}), friends=ref=>rpc('friend_count',{p_ref:ref});
// Your streak on a given day, from the days you played. n is days played in a row, left is mulligans left, saved says one is covering the days since your last swing
export function streakOf(days,now){ const num=d=>Math.round(Date.parse(d)/DAY), t=num(now); let n=0, left=1, prev=null;
  for(const d of [...new Set(days)].map(num).filter(d=>d<=t).sort((a,b)=>a-b)){ const gap=prev===null?0:d-prev-1; if(gap>left) n=0; else left-=gap; n++; if(n%7===0) left=Math.min(2,left+1); prev=d }
  const gap=prev===null?0:Math.max(0,t-prev-1); return gap>left?{n:0,left,saved:false}:{n,left:left-gap,saved:gap>0&&n>0} }
// How a finished day went for you. ft is your distance, or null if you didn't play. Nothing to say if nobody hit dry land
export function lastSay(st,ft){ const b=st.balls?.[0], dry=b&&b.ft<999; if(ft!=null&&ft<999&&(!b||ft<=b.ft)) return st.n>1?{won:true}:null; if(!dry) return null; return ft==null?{}:{place:st.n-st.beat} }
