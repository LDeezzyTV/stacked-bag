// The rookie rounds. New players start here: three quick holes at a time, with one new thing to learn after each round.
// Nothing in here touches the daily, the Tour or the score server.
import * as R from './rules.js';
const {CARDS}=R, ROUNDS=4, HOLES=3;
export {ROUNDS,HOLES};
// The Gamble button is really a card. It is hidden from every list of cards, so it can't turn up in a shop or a bag
Object.defineProperty(CARDS,'gamble',{value:{name:'Gamble',tag:'×2',cost:0,art:'dice',rare:0,text:'Roll the die. 4 or higher doubles your points. 3 or lower drops it 20 yards short.',odds:['Double points','20 yards short'],brief:['×2','−20'],do:x=>x.roll(()=>x.xmulti(2),()=>x.add(-20))}});

// What each round teaches, and what finishing it unlocks
export const ROUND=[null,
  {name:'Safe or Gamble',text:'Three quick holes. Pick a club, then play it safe or gamble.'},
  {name:'Caddies',text:'Three more holes, with a caddie on your side.'},
  {name:'Trick shots',text:'Stack cards on your club and pull off combos.'},
  {name:'Weather',text:'Snow, rain and wind. Then everything is open.'}];
export const UNLOCK=[null,
  {name:'Caddies',text:'Caddies make you better. Pick one for your next round.'},
  {name:'Trick shots',icon:'bag',text:'Stack cards on a club. The right two in a row make a trick shot.'},
  {name:'Weather',icon:'rain',text:'Every kind of weather changes one rule.'},
  {name:'Prize wheel',icon:'wheel',text:'Spin it after each hole of a daily for a bonus on the next one.'}];
export const PALS=['shelly','juan','stella'];        // who you can pick in round 2. All three do something you notice right away
// seed, par, world, weather. Picked by hand: hole 1 sits just past a 7 iron, and the last one fits a 5 iron exactly
const COURSE=[null,
  [['rk1a8304',3,'meadow'],['rk1b4764',4,'meadow'],['rk1c673',3,'meadow']],
  [['rk2a828',4,'coast'],['rk2b8',3,'coast'],['rk2c38',4,'coast']],
  [['rk3a87',5,'desert'],['rk3b139',4,'desert'],['rk3c48',3,'desert']],
  [['rk4a36',3,'alpine','snow'],['rk4b83',4,'coast','rain'],['rk4c27',4,'meadow','gale']]];
const CLUBS=['driver','wood3','hybrid','iron5','iron7','iron9','wedge','lob','chip','putter'];
const BAG={driver:1,wood3:1,hybrid:1,iron5:1,iron7:2,iron9:1,wedge:2,lob:1,chip:1,smash:3,turbo:2,slice:2,hook:2,dice:2,choke:1,half:1};
const OPEN=[['driver','iron5','smash','turbo','slice','hook'],['driver','hybrid','slice','hook','dice','smash']];   // round 3 deals you the trick shots the coach talks about
const bag=k=>{ let u=0; return k<3?[]:Object.entries({...BAG,...(k===4?{stinger:2}:{})}).flatMap(([id,n])=>Array.from({length:n},()=>({id,u:u++}))) };

export function start(k,crew=[]){
  // plain = no trick shots, no mishaps, no bonus for extra cards. Only the first two rounds
  const S={v:4,rv:R.VERSION,mode:'daily',rookie:k,plain:k<3,key:'rookie-'+k,salt:String(Math.random()),n:0,done:0,crew:k>2||k===2&&crew.length?[...crew]:[],plan:{n:0,holes:COURSE[k]},holes:[],points:0,streak:0,cash:0,short:true,luck:false,met:k===4,bag:bag(k)};
  hole(S); return S;
}
function hole(S){
  const [seed,par,world,weather='clear']=COURSE[S.rookie][S.n]; S.hole={...R.genHole(R.dice(seed),par,{world}),weather}; R.teeUp(S,seed,S.bag); S.left=undefined;
  if(S.rookie<4){ S.winds=S.winds.map(()=>0); S.cross=S.cross.map(()=>0) }
  const want=S.rookie===3&&OPEN[S.n]; if(want){ const all=[...S.hand,...S.deck]; S.hand=want.map(id=>all.splice(all.findIndex(c=>c.id===id),1)[0]); S.deck=all; S.fresh=S.hand.map(c=>c.u) }
  if(S.plain) deal(S); S.teed=ready(S);
}
// No card to read first: straight onto the tee
export const ready=S=>S.rookie===1||S.rookie===2&&S.crew.length>0||S.rookie===3&&!!S.met;
export function next(S){ S.n++; S.counted=false; if(S.n>=HOLES) S.phase='over'; else hole(S) }
/* Rounds 1 and 2 have no bag. You get three clubs that make sense from where you are: the one that fits, one shorter and one longer */
export function deal(S){
  if(S.phase!=='play') return; S.deck=[]; S.pile=[]; S.hand=CLUBS.map((id,u)=>({id,u})).concat({id:'gamble',u:99}); S.fresh=[]; let b=0, v=1e9;
  CLUBS.forEach((_,i)=>{ const p=R.plan(S,[i],{aim:0}), w=(p.wet?900:p.zone==='hole'?-60:p.zone==='green'?0:p.zone==='fairway'?15:40)+p.miss; if(w<v){b=i;v=w} });
  const at=Math.max(0,Math.min(CLUBS.length-3,b-1)); S.hand=S.hand.filter(c=>c.id==='gamble'||c.u>=at&&c.u<at+3); S.sel=[b]; S.aim=0;
}
// A word from your caddie. t is how many shots you've hit on this hole
export function coach(S){
  const n=S.n, t=S.shots;
  if(S.rookie===1) return n===0&&!t?'Your club is picked. <b>Play it safe</b>, or <b>gamble</b> for double points.':n===1&&!t?'Longer hole, so it takes two shots. Every gamble you win doubles it <b>again</b>.':n===2&&!t?'Your 5 iron fits this one exactly. <b>Two perfect taps is a hole in one.</b>':'';
  if(S.rookie===2) return n===0&&!t?`I'm with you for the whole round. <b>${R.CREW[S.crew[0]].text}</b>`:'';
  if(S.rookie===3) return n===0&&!t?'Tap <b>Smash</b>, then <b>Turbo</b>. That\'s a trick shot called Power play.':n===0&&t===1?'Blue numbers are what a card costs. You get <b>3 Focus</b> every shot.':n===1&&!t?'Tap <b>Slice</b>, then <b>Hook</b>. The red number is your multi: points × multi is your score.':n===1&&t===1?'Hate your cards? <b>Swap</b> them. You get 2 swaps a hole.':'';
  return n===0&&!t?'<b>Wind helps</b> means you fly further. <b>Wind hurts</b> means you stop short.':'';
}
// The needle is slower and the white is wider while you learn
export const ease=(S,W)=>{ const k=[0,1.7,1.5,1.35,1.2][S.rookie]; return {...W,pure:Math.min(.12,W.pure*k),pass:W.pass*(S.rookie===1?1.3:1.15)} };
