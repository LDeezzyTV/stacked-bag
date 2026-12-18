// Stacked Bag: every rule of the game lives in this file. No graphics, no timers.
// Change the numbers in the first half to change how the game plays.

export const VERSION = 1;                                  // bump this when a change would make old Tours play out differently
export const HAND = 5, SWAPS = 2;
export const DAILY = {holes:3, cap:10, clock:25};          // holes, most strokes one hole can cost, seconds per shot
export const TOUR = {balls:5, maxBalls:8, maxCrew:5, cash:4, stretch:.045, drink:3};
export const WINDS = [-15,-10,-5,0,5,10,15], COST = {rough:15, sand:30, crater:30};

// n = copies in the daily bag, start = copies in a new Tour bag. Clubs have yards. Swing cards add or multiply.
export const CARDS = {
  driver:{name:'Driver',yards:250,n:2,start:1,art:'wood',rare:1},
  wood3:{name:'3 wood',yards:215,n:2,start:1,art:'wood',rare:1},
  iron2:{name:'2 iron',yards:230,n:0,start:0,art:'iron',rare:1},
  hybrid:{name:'Hybrid',yards:190,n:2,start:1,art:'wood',rare:1},
  iron5:{name:'5 iron',yards:170,n:2,start:2,art:'iron',rare:1},
  iron7:{name:'7 iron',yards:145,n:2,start:2,art:'iron',rare:1},
  iron9:{name:'9 iron',yards:120,n:2,start:1,art:'iron',rare:1},
  wedge:{name:'Wedge',yards:90,n:2,start:2,art:'wedge',rare:1},
  lob:{name:'Lob',yards:60,n:2,start:1,art:'wedge',rare:1},
  chip:{name:'Chip',yards:30,n:2,start:1,art:'wedge',rare:1},
  cannon:{name:'Cannon',yards:400,n:0,start:0,art:'cannon',rare:3,text:'400 yards. Good luck stopping it.'},
  finder:{name:'Finder',yards:160,n:1,start:0,art:'finder',rare:3,text:'Goes exactly to the flag if it is 160 yards away or less.'},
  smash:{name:'Smash',add:30,n:2,start:1,art:'smash',rare:1},
  choke:{name:'Choke up',add:-15,n:2,start:1,art:'choke',rare:1},
  half:{name:'Half swing',mul:.5,n:2,start:1,art:'half',rare:1},
  slice:{name:'Slice',add:-20,n:3,start:2,art:'slice',rare:1},
  top:{name:'Topspin',add:10,n:1,start:0,art:'top',rare:1},
  back:{name:'Backspin',add:-10,n:1,start:0,art:'back',rare:1},
  nudge:{name:'Nudge',add:5,n:1,start:0,art:'nudge',rare:1},
  turbo:{name:'Turbo',mul:1.5,n:1,start:0,art:'turbo',rare:2},
  rocket:{name:'Rocket',mul:2,n:0,start:0,art:'rocket',rare:3},
  stinger:{name:'Stinger',calm:true,n:0,start:0,art:'stinger',rare:2,text:'This shot ignores wind, weather and a bad lie.'},
  gimme:{name:'Gimme',gimme:true,n:0,start:0,art:'gimme',rare:3,text:'Reach the green and it counts as holed.'}
};
export const isClub = c => CARDS[c.id].yards>0;
export const upText = id => CARDS[id].yards ? (CARDS[id].art==='wedge'?'Never needs a second putt.':id==='finder'?'Reaches 220 yards.':'Goes 25 yards further.') : 'Does not count toward your two swing cards.';

// The caddies. once = only offered on the Tour
export const CREW = {
  bob:{name:'Banana Bob',text:'Every Slice adds 40 yards instead of losing 20.',cost:6},
  dale:{name:'Double Dale',text:'Once a hole, play two clubs in one shot.',cost:9},
  skip:{name:'Skipper',text:'Your ball skips off water and runs 40 yards on.',cost:6},
  juan:{name:'One-Putt Juan',text:'You never need a second putt.',cost:9},
  wendy:{name:'Windy Wendy',text:'The wind is always at your back.',cost:5},
  barb:{name:'Big Barb',text:'Smash adds 60 yards instead of 30.',cost:5},
  molly:{name:'Mulligan Molly',text:'Your first lost ball each hole is free.',cost:7},
  pat:{name:'Pushy Pat',text:'You get 3 extra swaps every hole.',cost:8},
  carl:{name:'Copycat Carl',text:'Every swing card counts twice.',cost:8},
  meg:{name:'Magnet Meg',text:'Stop within 5 yards of the flag and it drops in.',cost:8},
  ike:{name:'Iron Ike',text:'Every iron goes 40 yards further.',cost:6},
  sandy:{name:'Sandy',text:'Shots from sand gain 30 yards. Rough costs nothing.',cost:5},
  bert:{name:'Early Bert',text:'Tee shots go 60 yards further.',cost:7},
  pete:{name:'Pockets Pete',text:'You hold one extra card.',cost:8},
  gus:{name:'Grip-It Gus',text:'Your Driver goes 375 yards instead of 250.',cost:6},
  tina:{name:'Tinker Tina',text:'Play up to five swing cards in one shot.',cost:6},
  moe:{name:'Purist Moe',text:'A club with no swing cards flies 25% further.',cost:6},
  shelly:{name:'Showboat Shelly',text:'Every hole scores +1 multi.',cost:6},
  norma:{name:'Stormy Norma',text:'Holes with wild weather score +1.5 multi.',cost:6},
  lou:{name:'Lucky Lou',text:'Every Slice you play scores +0.5 multi.',cost:5},
  sal:{name:'Snowball Sal',text:'Every shot gains 5 yards for each hole you have finished.',cost:7,tour:true},
  hank:{name:'Heater Hank',text:'Your birdie streak scores double.',cost:7,tour:true},
  cathy:{name:'Cash Cathy',text:'Every birdie or better pays $3 more.',cost:6,tour:true},
  mabel:{name:'Medic Mabel',text:'Make par and win back a ball.',cost:9,tour:true}
};

// Weather changes the rules of one hole
export const WEATHER = {
  clear:{name:'Clear',text:'No tricks. Just golf.'},
  rain:{name:'Rain',text:'Every shot loses 10 yards, but the soft green means one putt within 10.',wild:true},
  snow:{name:'Snow',text:'Water is frozen. Your ball slides 40 yards across it.',wild:true},
  storm:{name:'Thunderstorm',text:'Lightning charges one card every shot. That card counts double.',wild:true},
  meteor:{name:'Meteor shower',text:'A meteor lands after every shot. Craters play like sand.',wild:true},
  heat:{name:'Heat wave',text:'Thin air. Every shot flies 10% further.',wild:true},
  fog:{name:'Fog',text:'You can\'t see where the ball will land. Do the math.',wild:true},
  gale:{name:'Gale',text:'The wind is twice as strong.',wild:true},
  moon:{name:'Low gravity',text:'Every club goes half as far again.',wild:true},
  aurora:{name:'Northern lights',text:'The first swing card you pick counts twice.',wild:true},
  eclipse:{name:'Eclipse',text:'Plus cards subtract and minus cards add.',wild:true},
  quake:{name:'Earthquake',text:'The flag moves after every shot.',wild:true}
};
export const WORLDS = {
  meadow:{name:'Clover Links',weather:['clear','rain','storm','gale','quake','meteor']},
  desert:{name:'Red Mesa',weather:['heat','heat','gale','eclipse','quake','clear']},
  alpine:{name:'Frostpine',weather:['snow','snow','aurora','fog','clear']},
  coast:{name:'Gull Point',weather:['rain','storm','gale','clear','heat']},
  autumn:{name:'Amber Hollow',weather:['fog','fog','gale','clear','eclipse','rain']},
  volcano:{name:'Mount Shank',weather:['meteor','meteor','quake','heat','eclipse']},
  sakura:{name:'Blossom Park',weather:['clear','rain','aurora','gale','storm']},
  moon:{name:'Tranquility Greens',weather:['moon','moon','meteor']}
};
// The last hole of each Tour course has one of these on top
export const BOSSES = {
  noswap:{name:'The Purist',text:'No swaps on this hole.'}, island:{name:'The Moat',text:'Water on both sides of the green.'},
  thick:{name:'The Jungle',text:'Rough and sand cost double.'}, tiny:{name:'The Stamp',text:'The green is tiny.'},
  short:{name:'The Pickpocket',text:'You hold one less card.'}, long:{name:'The Monster',text:'This hole is a third longer.'}
};

/* ---------- Seeded dice: the same seed always gives the same hole, cards and wind ---------- */
const hash = s => { let h=1779033703^s.length; for(const c of s){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19} return h>>>0 };
export const dice = seed => { let a=hash(String(seed)); for(let i=0;i<3;i++) a=Math.imul(a^a>>>15,2246822519)>>>0; return () => { a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 } };
export const shuffle = (a,r) => { for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a };
const pick = (a,r) => a[Math.floor(r()*a.length)];
const five = v => Math.round(v/5)*5;

/* ---------- Holes ---------- */
export function genHole(r,par,{stretch=1,boss=null,world='meadow',weather='clear'}={}){
  const R=(a,b)=>a+5*Math.floor(r()*((b-a)/5+1)), haz=[], add=(t,a,w)=>haz.push({t,a:five(a),b:five(a)+w});
  if(boss==='long') stretch*=1.33;
  const pin=five(R(...{3:[140,205],4:[345,440],5:[490,575]}[par])*stretch), g=boss==='tiny'?5:R(10,20), A=pin-g, B=pin+g;
  let guard=A-5;
  if(boss==='island'){ guard=A-35; add('water',guard,30); add('water',B+5,30) }
  else{
    if(r()<.75){ const w=R(15,25); guard=A-5-w; add(r()<.4?'water':'sand',guard,w) }
    if(r()<.45) add(r()<.4?'water':'sand',B+5,R(15,25));
  }
  if(pin<300){ if(r()<.6||weather==='snow') add('water',Math.min(pin*.45,guard-60),R(25,40)) }
  else for(let at=R(215,245);at<guard-70;at+=R(180,240)) add(r()<.75?'water':'sand',at,R(20,30));
  haz.sort((x,y)=>x.a-y.a);
  return {par,pin,g,green:[A,B],haz,rough:pin<300?five(pin*.35):R(110,160),oob:B+60,boss,world,weather,bend:(r()*2-1),look:r()};
}
export function zoneAt(H,y){
  if(y===H.pin) return 'hole'; if(y===0) return 'tee'; if(y>H.oob||y<0) return 'out';
  if(y>=H.green[0]&&y<=H.green[1]) return 'green';
  for(const h of H.haz) if(y>=h.a&&y<=h.b) return h.t;
  return y<H.rough||y>H.green[1]?'rough':'fairway';
}

/* ---------- Dealing ---------- */
export const has = (S,id) => S.crew.includes(id);
const at = (a,i) => a[Math.min(i,a.length-1)];
export const windNow = S => { const w=at(S.winds,S.shots); return has(S,'wendy')?Math.abs(w):w };
const ORDER = Object.keys(CARDS).sort((a,b)=>(CARDS[b].yards||0)-(CARDS[a].yards||0));
const sortHand = h => h.sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id)||a.u-b.u);

// Set up the hole in S.hole: shuffle the bag, deal a hand, set the wind
function teeUp(S,seed,bag){
  const r=dice(seed+'-deal'), H=S.hole;
  S.winds=Array.from({length:16},()=>pick(WINDS,r)*(H.weather==='gale'?2:1));
  S.rolls=Array.from({length:24},()=>r()); S.dealSeed=seed;
  Object.assign(S,{phase:'play',deck:shuffle(bag.map(c=>({...c})),r),pile:[],hand:[],sel:[],pos:0,strokes:0,shots:0,used:{},log:[],msg:null,fresh:[],gaveUp:false,result:null,turns:0});
  S.swaps=H.boss==='noswap'?0:SWAPS+(has(S,'pat')?3:0);
  const n=HAND+(has(S,'pete')?1:0)-(H.boss==='short'?1:0);
  deal(S,Math.min(n,bag.length));
}
function drawCard(S){ if(!S.deck.length){S.deck=shuffle(S.pile,dice(S.dealSeed+'-again'+S.turns));S.pile=[]} return S.deck.pop() }
// Draw up to n cards. A hand always has at least one club.
function deal(S,n){
  S.fresh=[]; S.sel=[]; S.turns++;
  while(S.hand.length<n){ const c=drawCard(S); if(!c) break; S.hand.push(c); S.fresh.push(c.u) }
  if(!S.hand.some(isClub)){
    const from=S.deck.some(isClub)?S.deck:S.pile, k=from.findIndex(isClub);
    if(k>=0){ const club=from.splice(k,1)[0], out=S.hand.pop(); S.pile.push(out); S.hand.push(club); S.fresh=S.fresh.filter(u=>u!==out.u).concat(club.u) }
  }
  sortHand(S.hand);
  S.charged=S.hole.weather==='storm'?S.hand[Math.floor(at(S.rolls,S.turns)*S.hand.length)].u:null;
}
const cardsOf = (S,us) => us.map(u=>S.hand.find(c=>c.u===u)).filter(Boolean);
function toss(S,us){ const n=S.hand.length; for(const u of us){ const i=S.hand.findIndex(c=>c.u===u); S.pile.push(S.hand.splice(i,1)[0]) } deal(S,n) }
export function swap(S,us){ if(!S.swaps||!us.length||S.phase!=='play') return false; S.swaps--; S.moves?.push({t:'swap',u:[...us]}); toss(S,us); return true }

/* ---------- Shots ---------- */
const twice = m => m>=1 ? 1+(m-1)*2 : m/2;
// What a card is worth right now. by = the caddies and weather that changed it
export function worth(S,c,first=false){
  const d=CARDS[c.id], by=[], wx=S.hole?.weather; let {yards,add,mul}=d;
  if(yards){
    if(c.id==='finder') yards=Math.min(c.up?220:160,Math.max(5,Math.abs(S.hole.pin-S.pos))); else if(c.up&&d.art!=='wedge') yards+=25;
    if(d.art==='iron'&&has(S,'ike')){yards+=40;by.push('ike')} if(c.id==='driver'&&has(S,'gus')){yards=375+(c.up?25:0);by.push('gus')}
    if(wx==='moon'&&c.id!=='finder'){yards=five(yards*1.5);by.push('weather')}
    if(S.charged===c.u){yards*=2;by.push('charged')}
    return {yards,by};
  }
  if(c.id==='slice'&&has(S,'bob')){add=40;by.push('bob')} if(c.id==='smash'&&has(S,'barb')){add=60;by.push('barb')}
  const dbl=k=>{ if(add) add*=2; if(mul) mul=twice(mul); by.push(k) };
  if(add||mul){
    if(has(S,'carl')) dbl('carl'); if(S.charged===c.u) dbl('charged'); if(first&&wx==='aurora') dbl('weather');
    if(add&&wx==='eclipse'){add=-add;by.push('weather')}
  }
  return {add,mul,calm:d.calm,gimme:d.gimme,by};
}
export const face = (S,c,first) => { const w=worth(S,c,first); return w.yards?String(w.yards):w.mul?(w.mul<1?'÷'+ +(1/w.mul).toFixed(1):'×'+w.mul):w.add?(w.add>0?'+':'−')+Math.abs(w.add):'' };
// Work out a shot without playing it. off = how far the swing meter missed by (daily only)
export function plan(S,us,off=0){
  const H=S.hole, wx=H.weather, cards=cardsOf(S,us), clubs=cards.filter(isClub), mods=cards.filter(c=>!isClub(c));
  const two=has(S,'dale')&&!S.used.dale, most=has(S,'tina')?5:2, slots=mods.filter(c=>!c.up).length;
  if(!cards.length) return {ok:false,why:''};
  if(!clubs.length) return {ok:false,why:'Add a club to hit, or swap these.'};
  if(clubs.length>(two?2:1)) return {ok:false,why:(two?'Two clubs at most.':'One club per shot.')+' Drop one, or swap these.'};
  if(slots>most) return {ok:false,why:'Two swing cards at most. Drop one, or swap these.'};
  let y=0; const parts=[], by=new Set(), put=(v,n)=>{y+=v;parts.push({v,n,k:'add'})};
  const W=cards.map(c=>({c,...worth(S,c,c===mods[0])})); W.forEach(w=>w.by.forEach(b=>by.add(b)));
  const steady=W.some(w=>w.calm);
  W.filter(w=>w.yards).forEach(w=>{y+=w.yards;parts.push({v:w.yards,n:CARDS[w.c.id].name,k:'club'})}); if(clubs.length>1) by.add('dale'); if(slots>2) by.add('tina');
  W.filter(w=>w.mul).forEach(w=>{y*=w.mul;parts.push({v:w.mul,n:CARDS[w.c.id].name,k:'mul'})});
  if(!mods.length&&has(S,'moe')){y*=1.25;parts.push({v:1.25,n:'Moe',k:'mul'});by.add('moe')}
  W.filter(w=>w.add).forEach(w=>put(w.add,CARDS[w.c.id].name));
  if(S.pos===0&&has(S,'bert')){put(60,'Bert');by.add('bert')}
  if(has(S,'sal')&&S.done){put(5*S.done,'Sal');by.add('sal')}
  if(!steady){
    const lie=zoneAt(H,S.pos), cost=COST[lie];
    if(cost){ if(has(S,'sandy')&&lie!=='crater'){by.add('sandy');if(lie==='sand')put(30,'Sandy')} else put(-cost*(H.boss==='thick'?2:1),lie) }
    const w=windNow(S); if(w){put(w,'wind');if(w!==at(S.winds,S.shots))by.add('wendy')}
    if(wx==='rain') put(-10,'rain');
    if(wx==='heat'){y*=1.1;parts.push({v:1.1,n:'heat',k:'mul'})}
  }
  const clean=Math.max(5,five(y)); y=Math.max(5,clean+off); if(off) parts.push({v:off,n:'timing',k:'add'});
  const dir=S.pos<=H.pin?1:-1; let to=S.pos+dir*y, zone=zoneAt(H,to), skipAt=null, putts=0, free=false;
  if(zone==='water'&&(has(S,'skip')||wx==='snow')){skipAt=to;to+=dir*40;zone=zoneAt(H,to);by.add(wx==='snow'?'weather':'skip')}
  const miss=Math.abs(to-H.pin), wet=zone==='water'||zone==='out';
  if(zone==='green'){
    if(W.some(w=>w.gimme)) zone='hole'; else if(has(S,'meg')&&miss<=5){zone='hole';by.add('meg')}
    else{ const near=wx==='rain'?10:5; putts=miss<=near?1:2;
      if(putts>1&&clubs.some(c=>c.up&&CARDS[c.id].art==='wedge')) putts=1; if(putts>1&&has(S,'juan')){putts=1;by.add('juan')} }
  }
  if(wet&&has(S,'molly')&&!S.used.molly){free=true;by.add('molly')}
  return {ok:true,carry:y,clean,parts,to,zone,miss,putts,skipAt,dir,wet,free,two:clubs.length>1,by:[...by],cards};
}
// Play it. Changes the score, the ball, the hand and sometimes the hole
export function play(S,us,{off=0,sec=0,late=false}={}){
  const H=S.hole, p=plan(S,us,off); if(!p.ok||S.phase!=='play') return p;
  S.moves?.push(S.mode==='tour'?{t:'hit',u:[...us]}:{t:'hit',u:[...us],off,sec,late});
  S.strokes+=p.free?0:1+(p.wet?1:0)+p.putts; S.shots++; if(p.two) S.used.dale=1; if(p.free) S.used.molly=1;
  S.log.push({cards:p.cards.map(c=>c.id),carry:p.carry,zone:p.zone,putts:p.putts,free:p.free,off,sec,late,skip:p.skipAt!==null});
  if(!p.wet) S.pos=p.zone==='hole'?H.pin:p.to;
  const home=p.zone==='hole'||p.zone==='green', tour=S.mode==='tour', lost=tour?lostBalls(S):0;
  if(home||(tour&&lost>=S.balls)||(!tour&&S.strokes>=DAILY.cap)){
    if(!tour) S.strokes=Math.min(S.strokes,DAILY.cap);
    S.gaveUp=!home; S.phase='hole'; S.done++; S.result=scoreHole(S);
    S.holes.push({par:H.par,strokes:S.strokes,log:S.log,home,points:S.result.total,world:H.world,weather:H.weather});
    S.points+=S.result.total; S.streak=S.result.under?S.streak+1:0;
    if(tour) settle(S,lost);
  } else {
    p.event=shake(S); toss(S,us);
  }
  return p;
}
// Meteors and earthquakes happen between shots
function shake(S){
  const H=S.hole, r=S.rolls[(S.shots*2)%24], q=S.rolls[(S.shots*2+1)%24];
  if(H.weather==='quake'){
    const step=(r<.5?-1:1)*(q<.5?10:15), clear=[H.green[0]+step,H.green[1]+step];
    if(S.pos>=clear[0]&&S.pos<=clear[1]) return null;
    H.haz=H.haz.filter(h=>h.b<clear[0]-4||h.a>clear[1]+4); H.pin+=step; H.green=clear; H.oob+=step;
    return {t:'quake',step};
  }
  if(H.weather==='meteor'){
    const w=15+5*Math.floor(q*2), lo=S.pos+35, hi=H.green[0]-w-5; if(hi<=lo) return {t:'meteor',at:null};
    const a=five(lo+r*(hi-lo)), b=a+w; H.haz=H.haz.filter(h=>h.t!=='crater'&&h.t!=='sand'||h.b<a||h.a>b);
    if(H.haz.some(h=>h.t==='water'&&h.b>=a&&h.a<=b)) return {t:'meteor',at:null,splash:a};
    H.haz.push({t:'crater',a,b}); H.haz.sort((x,y)=>x.a-y.a); return {t:'meteor',at:a+w/2};
  }
  return null;
}

/* ---------- Points: a base score times every multi you earned ---------- */
export const scoreName = (s,par) => s===0?'Free hole':s===1?'Hole in one':({'-3':'Albatross','-2':'Eagle','-1':'Birdie',0:'Par',1:'Bogey',2:'Double bogey'})[s-par]??(s<par?par-s+' under':s-par+' over');
export function scoreHole(S){
  const H=S.hole, d=S.strokes-H.par, last=S.log.at(-1), home=!S.gaveUp, under=home&&d<0;
  const base=!home?0:S.strokes<=1?1000:d<=-3?800:d===-2?500:d===-1?300:d===0?150:d===1?50:0, multi=[], add=(n,x)=>multi.push([n,x]);
  const speed=S.mode==='daily'?S.log.reduce((a,l)=>a+Math.round(l.sec)*2,0):0;
  if(base){
    if(last.zone==='hole') add('Holed it from out there',1);
    const far=Math.max(...S.log.map(l=>l.carry)); if(far>=500) add('Moon shot, '+far+' yards',1); else if(far>=330) add('Long bomb, '+far+' yards',.5);
    if(WEATHER[H.weather].wild&&under) add('Beat the '+WEATHER[H.weather].name.toLowerCase(),.5);
    if(S.log.some(l=>l.skip)) add('Walked on water',.5);
    if(S.log.some(l=>l.cards.length>=4)) add('Kitchen sink',.5);
    if(last.cards.includes('slice')) add('Sliced it on purpose',.5);
    if(d<=0&&S.log.some(l=>l.zone==='water'||l.zone==='out')) add('Comeback',1);
    const pure=S.log.filter(l=>l.off===0&&!l.late).length; if(S.mode==='daily'&&pure) add(pure>1?pure+' pure swings':'Pure swing',.25*pure);
    if(S.swaps>=SWAPS) add('Never swapped',.25);
    if(H.boss) add('Beat '+BOSSES[H.boss].name,1); else if(S.node?.type==='elite') add('Tough hole',.5);
    if(under&&S.streak) add('On a heater, '+(S.streak+1)+' in a row',.5*S.streak*(has(S,'hank')?2:1));
    if(has(S,'shelly')) add('Shelly',1); if(has(S,'norma')&&WEATHER[H.weather].wild) add('Norma',1.5);
    const sl=S.log.reduce((a,l)=>a+l.cards.filter(c=>c==='slice').length,0); if(has(S,'lou')&&sl) add('Lou',.5*sl);
  }
  const x=1+multi.reduce((a,m)=>a+m[1],0);
  return {base,speed,multi,x,total:Math.round((base+(base?speed:0))*x),under,d};
}

/* ---------- The daily ---------- */
export const dayNumber = key => { const [y,m,d]=key.split('-').map(Number); return Math.max(1,Math.round((Date.UTC(y,m-1,d)-Date.UTC(2026,11,18))/864e5)+1) };
export function dailyPlan(key){
  const r=dice('day-'+key), all=Object.keys(CREW).filter(k=>!CREW[k].tour), n=dayNumber(key);
  const worlds=shuffle(Object.keys(WORLDS),r).slice(0,3), wild=[]; const order=shuffle([3,4,5],r);
  const holes=worlds.map((w,i)=>{ const c=WORLDS[w].weather.filter(x=>!wild.includes(x)); const weather=pick(c.length?c:WORLDS[w].weather,r); wild.push(weather); return {world:w,weather,par:order[i]} });
  return {n,caddie:shuffle([...all],dice('roster'+Math.floor((n-1)/all.length)))[(n-1)%all.length],holes};
}
const bagOf = k => { let u=0; return Object.keys(CARDS).flatMap(id=>Array.from({length:CARDS[id][k]},()=>({id,u:u++}))) };
export function newDaily(key){
  const P=dailyPlan(key), S={v:3,mode:'daily',key,n:0,done:0,crew:[P.caddie],plan:P,holes:[],points:0,streak:0,moves:[]};
  dailyHole(S); return S;
}
function dailyHole(S){ const h=S.plan.holes[S.n], seed='d-'+S.key+'-'+S.n; S.hole=genHole(dice(seed),h.par,h); teeUp(S,seed,bagOf('n')) }
export function nextDaily(S){ S.n++; if(S.n>=DAILY.holes) S.phase='over'; else dailyHole(S) }
export const toPar = S => S.holes.reduce((a,h)=>a+h.strokes-h.par,0);
// Replays a finished daily from its moves. The score server uses this so nobody can make up a score.
export function replay(key,moves){
  if(!Array.isArray(moves)||moves.length>120) throw Error('bad moves');
  const S=newDaily(key);
  for(const m of moves){
    if(S.phase==='hole') nextDaily(S); if(S.phase!=='play') throw Error('round already over');
    const us=m.u; if(!Array.isArray(us)||new Set(us).size!==us.length||us.some(u=>!S.hand.some(c=>c.u===u))) throw Error('card not in hand');
    if(m.t==='swap'){ if(!swap(S,us)) throw Error('no swaps left') }
    else{ if(![-20,-10,-5,0,5,10,20].includes(m.off)||!(m.sec>=0&&m.sec<=DAILY.clock)) throw Error('bad swing'); if(!play(S,us,m).ok) throw Error('bad shot') }
  }
  if(S.phase==='hole') nextDaily(S); if(S.phase!=='over') throw Error('round not finished');
  return S;
}

/* ---------- The Tour: a branching map of holes, shops and surprises ---------- */
export const COURSE_ORDER = ['meadow','desert','alpine','coast','autumn','volcano','sakura','moon'];
export const NODES = {
  hole:{name:'Hole'}, elite:{name:'Tough hole',text:'Longer and nastier. Beat it and a caddie joins you.'}, shop:{name:'Pro shop',text:'Spend your cash.'},
  rest:{name:'19th hole',text:'Win back balls or tune a club.'}, event:{name:'Who knows',text:'Could be anything.'}, boss:{name:'Final hole',text:'Every stroke over par costs two balls.'}
};
const ROWS = [['hole','hole','hole'],['hole','event','hole'],['hole','elite','shop'],['event','hole','hole'],['elite','hole','hole'],['rest','shop','rest']];
export function genMap(seed,act){
  const r=dice(seed+'-map'+act), world=COURSE_ORDER[act%COURSE_ORDER.length], wx=WORLDS[world].weather, rows=[];
  for(const types of ROWS){
    const t=shuffle([...types],r), bag=shuffle([...new Set(wx)],r);
    rows.push(t.map((type,l)=>({type,l,r:rows.length,weather:type==='hole'||type==='elite'?bag[l%bag.length]:null,next:[]})));
  }
  rows.push([{type:'boss',l:1,r:rows.length,weather:pick(wx.filter(w=>w!=='clear'),r),boss:shuffle(Object.keys(BOSSES),dice(seed+'-boss'+Math.floor(act/6)))[act%6],next:[]}]);
  for(let i=0;i<rows.length-1;i++) for(const n of rows[i]){
    if(i===rows.length-2){n.next=[0];continue}
    n.next=[n.l]; const side=n.l===0?1:n.l===2?1:pick([0,2],r); if(r()<.62) n.next.push(side); n.next.sort();
  }
  return {world,rows};
}
export function newTour(seed){
  const S={v:3,mode:'tour',seed,act:0,row:-1,lane:null,done:0,steps:0,crew:[],bag:bagOf('start'),balls:TOUR.balls,cash:TOUR.cash,holes:[],points:0,streak:0,removals:0,path:[],moves:[],rv:VERSION};
  S.nextU=S.bag.length; S.map=genMap(seed,0); S.phase='draft'; S.offer=crewOffer(S,3); S.why='start'; return S;
}
const tag = S => S.seed+'-'+S.act+'-'+S.row;
export function crewOffer(S,n,salt=''){ return shuffle(Object.keys(CREW).filter(k=>!S.crew.includes(k)),dice(tag(S)+'-crew'+salt)).slice(0,n) }
export function cardOffer(S,n,salt='',good=0){
  const r=dice(tag(S)+'-cards'+salt), out=[];
  while(out.length<n){ const x=r()+good, rare=x>.9?3:x>.6?2:1, id=pick(Object.keys(CARDS).filter(k=>CARDS[k].rare===rare&&k!=='slice'&&!out.some(o=>o.id===k)),r); if(id) out.push({id,up:r()<.12+S.act*.05}) }
  return out;
}
export const openNodes = S => S.row<0 ? [0,1,2] : S.map.rows[S.row][S.lane].next;
export function enterNode(S,l){
  if(S.phase!=='map'||!openNodes(S).includes(l)) return false;
  S.row++; S.lane=l; S.path.push(l); const node=S.node=S.map.rows[S.row][l]; S.steps++;
  if(['hole','elite','boss'].includes(node.type)){
    const r=dice(tag(S)+'-hole'), tough=node.type==='elite';
    S.hole=genHole(r,pick(node.type==='boss'?[4,5]:[4,4,3,5],r),{stretch:1+TOUR.stretch*S.done+(tough?.12:0),boss:node.boss??(tough?pick(['thick','tiny','short'],r):null),world:S.map.world,weather:node.weather});
    teeUp(S,tag(S),S.bag);
  } else if(node.type==='shop') openShop(S);
  else if(node.type==='rest') S.phase='rest';
  else { const r=dice(tag(S)+'-event'); S.event=pick(Object.keys(EVENTS).filter(k=>!EVENTS[k].ok||EVENTS[k].ok(S)),r); S.roll=r(); S.phase='event' }
  return true;
}
function lostBalls(S){ const over=Math.max(0,S.strokes-S.hole.par); return over*(S.node.type==='boss'?2:1) }
// Pay out after a Tour hole
function settle(S,lost){
  const d=S.strokes-S.hole.par, type=S.node.type, was=S.balls; let cash=type==='boss'?8:type==='elite'?5:3, heal=0;
  if(S.gaveUp) cash=0; else{ if(d<0) cash+=-d*2+(has(S,'cathy')?3:0); if(d<=-2) heal=1; if(d===0&&has(S,'mabel')) heal=1 }
  S.balls=Math.max(0,Math.min(TOUR.maxBalls,was-lost+heal)); S.change=S.balls-was; S.earned=cash; S.cash+=cash;
  if(!S.balls) S.phase='over';
}
// Leave the score screen and go to the reward
export function claim(S){
  if(S.phase!=='hole') return; const t=S.node.type;
  if(t==='hole'){ S.phase='loot'; S.offer=cardOffer(S,3) } else { S.phase='draft'; S.why=t; S.offer=crewOffer(S,3) }
}
export const addCard = (S,c) => S.bag.push({id:c.id,u:S.nextU++,...(c.up?{up:1}:{})});
export function moveOn(S){
  S.offer=null; S.pending=null;
  if(S.node?.type==='boss'&&S.row===S.map.rows.length-1){ S.act++; S.row=-1; S.lane=null; S.path=[]; S.node=null; S.map=genMap(S.seed,S.act); S.balls=Math.min(TOUR.maxBalls,S.balls+2) }
  S.phase='map';
}
export function hire(S,id,fire){
  if(S.crew.length>=TOUR.maxCrew){ if(!fire) return false; S.crew[S.crew.indexOf(fire)]=id } else S.crew.push(id);
  return true;
}
export const price = c => ({1:3,2:5,3:8})[CARDS[c.id].rare]+(c.up?2:0);
function openShop(S){
  S.phase='shop';
  S.shop={crew:crewOffer(S,2,'shop').map(id=>({id,cost:CREW[id].cost})),cards:cardOffer(S,3,'shop',.15).map(c=>({...c,cost:price(c)})),ball:4};
}
export const dropCost = S => 3+S.removals*2;
export function dropCard(S,u){ if(S.bag.length<=6) return false; const i=S.bag.findIndex(c=>c.u===u); if(i<0||S.bag.filter(isClub).length<=3&&isClub(S.bag[i])) return false; S.bag.splice(i,1); return true }
export const upgrade = (S,u) => { const c=S.bag.find(c=>c.u===u); if(!c||c.up) return false; c.up=1; return true };

/* Every choice on the Tour goes through act(), which checks it is allowed and writes it down.
   The score server replays that list, so a made-up run can't get on the leaderboard. */
export function act(S,a){ const ok=doAct(S,a); if(ok) S.moves?.push(a); return ok }
function doAct(S,a){
  const full=S.crew.length>=TOUR.maxCrew, crewOk=id=>!S.crew.includes(id)&&(!full||S.crew.includes(a.fire));
  switch(S.phase+':'+a.t){
    case 'draft:hire': if(!S.offer.includes(a.id)||!crewOk(a.id)) return false; hire(S,a.id,a.fire); moveOn(S); return true;
    case 'draft:skip': if(S.why==='start') return false; moveOn(S); return true;
    case 'loot:skip': moveOn(S); return true;
    case 'loot:take': if(!S.offer[a.i]) return false; addCard(S,S.offer[a.i]); moveOn(S); return true;
    case 'map:node': return enterNode(S,a.l);
    case 'hole:claim': claim(S); return true;
    case 'shop:buycrew': { const c=S.shop.crew.find(c=>c.id===a.id); if(!c||S.cash<c.cost||!crewOk(a.id)) return false; S.cash-=c.cost; hire(S,a.id,a.fire); S.shop.crew=S.shop.crew.filter(x=>x!==c); return true }
    case 'shop:buycard': { const c=S.shop.cards[a.i]; if(!c||S.cash<c.cost) return false; S.cash-=c.cost; addCard(S,c); S.shop.cards.splice(a.i,1); return true }
    case 'shop:buyball': if(S.cash<S.shop.ball||S.balls>=TOUR.maxBalls) return false; S.cash-=S.shop.ball; S.balls++; return true;
    case 'shop:drop': { const cost=dropCost(S); if(S.shop.dropped||S.cash<cost||!dropCard(S,a.u)) return false; S.cash-=cost; S.removals++; S.shop.dropped=true; return true }
    case 'shop:leave': moveOn(S); return true;
    case 'rest:drink': S.balls=Math.min(TOUR.maxBalls,S.balls+TOUR.drink); moveOn(S); return true;
    case 'rest:tune': if(!upgrade(S,a.u)) return false; moveOn(S); return true;
    case 'event:choose': { const p=EVENTS[S.event].picks[a.i]; if(S.told||!p||(p.ok&&!p.ok(S))) return false; S.told=p.go(S); return true }
    case 'event:leave': if(!S.told) return false; S.told=null; moveOn(S); return true;
  }
  if(a.t==='quit'&&S.phase!=='over'){ S.phase='over'; S.balls=0; S.quit=true; return true }
  return false;
}
export function replayTour(seed,moves){
  if(typeof seed!=='string'||seed.length>60||!Array.isArray(moves)||moves.length>6000) throw Error('bad run');
  const S=newTour(seed); S.moves=undefined;
  for(const m of moves){
    if(S.phase==='over') throw Error('run already over');
    if(m.t==='hit'||m.t==='swap'){
      const us=m.u; if(S.phase!=='play'||!Array.isArray(us)||new Set(us).size!==us.length||us.some(u=>!S.hand.some(c=>c.u===u))) throw Error('card not in hand');
      if(!(m.t==='swap'?swap(S,us):play(S,us).ok)) throw Error('bad shot');
    } else if(!act(S,m)) throw Error('not allowed: '+m.t);
  }
  if(S.phase!=='over') throw Error('run not finished');
  return S;
}

// Surprises. Each choice runs go(S) and says what happened
const randomCard = (S,f) => { const a=S.bag.filter(f); return a[Math.floor(S.roll*a.length)] };
export const EVENTS = {
  gator:{name:'The gator',art:'gator',text:'A gator is sitting on somebody\'s wallet.',picks:[
    {t:'Grab the wallet',s:'Win $9, lose a ball',ok:S=>S.balls>1,go:S=>{S.cash+=9;S.balls--;return 'You got the wallet. He got your ball.'}},
    {t:'Back away slowly',s:'Nothing happens',go:()=>'Probably smart.'}]},
  range:{name:'The old pro',art:'pro',text:'An old man watches you swing and sighs. He offers to help.',picks:[
    {t:'Take the lesson',s:'A random card gets tuned',ok:S=>S.bag.some(c=>!c.up),go:S=>{const c=randomCard(S,c=>!c.up);c.up=1;return `Your ${CARDS[c.id].name} is tuned up.`}},
    {t:'Ask about the slice',s:'Lose a Slice from your bag',ok:S=>S.bag.some(c=>c.id==='slice'),go:S=>{S.bag.splice(S.bag.findIndex(c=>c.id==='slice'),1);return 'One less Slice in your life.'}}]},
  woods:{name:'A bag in the woods',art:'bag',text:'Someone rage quit and left their clubs behind a tree.',picks:[
    {t:'Take the good stuff',s:'A rare card, plus a Slice',go:S=>{const c=pick(Object.keys(CARDS).filter(k=>CARDS[k].rare===3),()=>S.roll);addCard(S,{id:c});addCard(S,{id:'slice'});return `You found a ${CARDS[c].name}. The slice came with it.`}},
    {t:'Check the pockets',s:'Win $4',go:S=>{S.cash+=4;return 'Four bucks and a pencil.'}}]},
  bet:{name:'The big shot',art:'shades',text:'A guy in shades bets he can guess which hand the tee is in.',picks:[
    {t:'Take the bet',s:'Even odds: win $10 or lose $5',ok:S=>S.cash>=5,go:S=>{if(S.roll<.5){S.cash+=10;return 'Wrong hand. Pay up, big shot.'}S.cash-=5;return 'He got it. He always gets it.'}},
    {t:'No thanks',s:'Nothing happens',go:()=>'He looks disappointed.'}]},
  trophy:{name:'The cursed trophy',art:'trophy',text:'It glows. A caddie you don\'t know is holding it out to you.',picks:[
    {t:'Accept it',s:'A random caddie joins. So do 2 Slices',ok:S=>S.crew.length<TOUR.maxCrew,go:S=>{const id=crewOffer(S,1,'trophy')[0];S.crew.push(id);addCard(S,{id:'slice'});addCard(S,{id:'slice'});return `${CREW[id].name} joins your crew. Your swing feels off.`}},
    {t:'Sell it',s:'Win $5',go:S=>{S.cash+=5;return 'Somebody else\'s problem now.'}}]},
  goose:{name:'Goose',art:'goose',text:'There is a goose on the cart path. It has seen you.',picks:[
    {t:'Pay the goose',s:'Lose $4',ok:S=>S.cash>=4,go:S=>{S.cash-=4;return 'It counted it twice.'}},
    {t:'Fight the goose',s:'Lose a ball, tune a random club',ok:S=>S.balls>1,go:S=>{S.balls--;const c=randomCard(S,c=>!c.up&&isClub(c));if(c)c.up=1;return c?`You won. Your ${CARDS[c.id].name} will never be the same.`:'You won. At what cost?'}},
    {t:'Wait it out',s:'Lose your birdie streak',go:S=>{S.streak=0;return 'Forty minutes. It watched you the whole time.'}}]},
  cart:{name:'Beverage cart',art:'cart',text:'She remembers your order.',picks:[
    {t:'The usual',s:'Win back 2 balls for $4',ok:S=>S.cash>=4,go:S=>{S.cash-=4;S.balls=Math.min(TOUR.maxBalls,S.balls+2);return 'Suddenly you feel great about your swing.'}},
    {t:'Just a water',s:'Win back 1 ball',go:S=>{S.balls=Math.min(TOUR.maxBalls,S.balls+1);return 'Hydration is a kind of club.'}}]}
};
