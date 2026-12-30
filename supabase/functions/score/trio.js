// The daily: a par 3, a par 4 and a par 5, the same three for everyone. You get 1, 2 and 3 shots, and each hole scores how close you finish, 0 to 100.
// A round is just the taps you made. play() turns them back into shots and scores, on your phone and on the server, so the server never has to believe a score.
// Nothing in here touches the page, because it also runs on Supabase (tools/ready.mjs copies it there).
import * as R from './rules.js';

export const PARS=[3,4,5], MAX=300, CUP=.18;   // feet. Inside CUP it drops
export const shotsOf=par=>par-2;
export const scoreOf=ft=>ft<=CUP?100:Math.round(100*Math.exp(-ft/30)*100)/100;   // the pin's scoring. The database has the same formula
// No sand or pond runs out into the water or out of bounds along the sides: it's trimmed back, or dropped if little is left
export function tidy(H){ const wet=k=>k==='water'||k==='out'; H.haz=H.haz.map(h=>{ const side=h.c<0?0:1, room=R.WILD-2-Math.abs(h.c); return wet(H.edge[side])&&h.w>room?{...h,w:room}:h }).filter(h=>h.w>=6); return H }
const LANDS=['meadow','coast','desert','alpine','autumn','sakura','volcano','moon'], made={};
export function holesOf(key){ return made[key]??=(()=>{ const w=R.shuffle([...LANDS],R.dice('trio-land'+key)); return PARS.map((par,i)=>tidy({...R.genHole(R.dice('trio'+key+'-'+par),par,{world:w[i]}),weather:'clear'})) })() }

// reach: yards. spray: how much a miss goes sideways. speed: how long the needle takes, so lower is harder
export const CLUBS={safe:{reach:225,spray:2.2,speed:1},send:{reach:275,spray:4.6,speed:.57},green:{reach:225,spray:1,speed:1},putt:{reach:40,spray:1,speed:1}};
// A bad lie makes the needle quicker too
export const LIES={rough:.85,path:.85,drop:.72,trees:.72,sand:.72,crater:.72};
const DRY={fairway:1,rough:1,path:1,green:1,hole:1,tee:1}, WET={water:1,out:1}, far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), cupOf=H=>[H.pin,H.ps];
// Where your caddie aims a long one: as far as the club goes, on dry grass with room around it
function spot(H,pos,reach){
  let best=null, top=-1e9; for(let d=reach;d>=reach-70;d-=5) for(const s of [0,-6,6,-12,12]){ const e=s-pos[1]; if(Math.abs(e)>=d) continue; const y=pos[0]+Math.sqrt(d*d-e*e); if(y>H.green[0]-30) continue;
    const z=R.zoneAt(H,y,s); if(z!=='fairway'&&z!=='rough') continue; let v=d-Math.abs(s)*.4-(z==='rough'?12:0); for(const [a,b] of [[-14,0],[14,0],[0,-14],[0,14],[-26,0],[26,0]]) if(!DRY[R.zoneAt(H,y+a,s+b)]) v-=Math.abs(a)>20?8:20; if(v>top){ top=v; best=[y,s] } }
  return best||[Math.min(pos[0]+reach*.7,H.green[0]-30),0];
}
// What you can hit from here. Long shots give you a choice: Safe or Send it. Anything in range of the flag goes at the flag
export function options(st){
  const H=st.hole, cup=cupOf(H), left=far(st.pos,cup), last=st.shot===shotsOf(H.par)-1, one=(c,to)=>({c,to,yards:far(st.pos,to),left:far(to,cup),pin:to===cup,sweep:CLUBS[c].speed*(LIES[st.lie]||1)});
  if(st.lie==='green') return [one('putt',cup)]; if(left<=CLUBS.green.reach) return [one('green',cup)];
  const send=one('send',left<=CLUBS.send.reach+10?cup:spot(H,st.pos,CLUBS.send.reach)); return last?[send]:[one('safe',spot(H,st.pos,CLUBS.safe.reach)),send];
}
// p and d are how far each tap was from the middle of the bar, from -.5 to .5. Long and right are plus
function swing(H,pos,o,p,d){
  const L=o.yards||1, uy=(o.to[0]-pos[0])/L, us=(o.to[1]-pos[1])/L, size=o.c==='putt'?Math.max(L,4):45+.735*L, along=size*p*.5, wide=d*60*size/170*CLUBS[o.c].spray, at=[o.to[0]+uy*along-us*wide,o.to[1]+us*along+uy*wide];
  const zone=R.zoneAt(H,...at), wet=!!WET[zone]; return {at,zone,wet,ft:wet?999:Math.min(2998,Math.round(far(at,cupOf(H))*300)/100),carry:far(at,pos)};
}
// In the water with shots to spare: you drop on dry grass beside it, in line with where it went in. If it's wet all the way across, that's on the near side
const BACK=60;   // yards you lose with a drop
function dropAt(H,pos,at){ const go=at[1]<0?1:-1; for(let y=at[0]-BACK;y>5;y-=5) for(let i=0;i*3<=Math.abs(at[1]);i++){ const q=[y,at[1]+go*i*3], z=R.zoneAt(H,...q); if(z==='fairway'||z==='rough'||z==='path') return q } return pos }
export const start=key=>{ const holes=holesOf(key); return {key,n:0,shot:0,pos:[0,0],lie:'tee',hole:holes[0],holes,done:[],total:0,over:false} };
// Plays one shot and says what happened. The round moves on to the next hole by itself
export function hit(st,c,p,d){
  const ok=v=>typeof v==='number'&&v>=-.5&&v<=.5; if(st.over||!ok(p)||!ok(d)) throw Error('bad shot'); const o=options(st).find(o=>o.c===c); if(!o) throw Error('no such club');
  const H=st.hole, from=st.pos, r={...swing(H,from,o,p,d),c,from,to:o.to,pin:o.pin,n:st.n,shot:st.shot}; st.shot++; r.last=r.ft<=CUP||st.shot>=shotsOf(H.par);
  if(r.last){ r.score=r.wet?0:scoreOf(r.ft); st.done.push({par:H.par,ft:r.ft,score:r.score,at:r.at,zone:r.zone}); st.total=Math.round(st.done.reduce((a,h)=>a+h.score,0)*100)/100; st.n++; st.shot=0; st.pos=[0,0]; st.lie='tee'; if(st.n>=PARS.length) st.over=true; else st.hole=st.holes[st.n] }
  else if(r.wet){ st.pos=r.drop=dropAt(H,from,r.at); st.lie='drop' } else { st.pos=r.at; st.lie=r.zone==='hole'?'green':r.zone==='tee'?'rough':r.zone }
  return r;
}
// A whole round from its taps: [club, distance, direction] for each shot
export function play(key,moves){ if(!Array.isArray(moves)||moves.length>6) throw Error('bad round'); const st=start(key); for(const m of moves){ if(!Array.isArray(m)||m.length!==3) throw Error('bad shot'); hit(st,...m) } return st }
