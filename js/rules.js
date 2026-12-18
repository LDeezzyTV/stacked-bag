// Stacked Bag: every rule of the game lives in this file. No graphics, no timers.
// Cards play in the order you tap them. Change the numbers here to change how the game plays.

export const VERSION = 2;                          // bump this when a change would make old rounds play out differently
export const HAND = 6, SWAPS = 2, FOCUS = 3;       // cards held, swaps per hole, Focus per shot
export const DAILY = {holes:3, over:4, clock:30};  // holes, strokes over par before you pick up, seconds per shot
export const TOUR = {balls:5, maxBalls:8, maxCrew:5, cash:5, stretch:.03, drink:3, cut:200, grow:1.27};
export const WINDS = [-15,-10,-5,0,5,10,15], COST = {rough:15, sand:30, crater:30};

/* ---------- Cards ----------
   Clubs have yards. Swing cards have do(x), which runs when the card plays. x has:
   add(yards)  mul(times)  multi(amount)  xmulti(times)  flair(points)  and the list of cards already played.
   cost = Focus. n = how many are in a new Tour bag. rare: 1 common, 2 uncommon, 3 rare. once = gone for the rest of the hole. */
const plus = v => v>0?'+'+v:'−'+-v;
export const CARDS = {
  driver:{name:'Driver',yards:250,n:1,art:'wood',rare:1}, wood3:{name:'3 wood',yards:215,n:1,art:'wood',rare:1}, iron2:{name:'2 iron',yards:230,art:'iron',rare:1}, hybrid:{name:'Hybrid',yards:190,art:'wood',rare:1},
  iron5:{name:'5 iron',yards:170,n:1,art:'iron',rare:1}, iron7:{name:'7 iron',yards:145,n:2,art:'iron',rare:1}, iron9:{name:'9 iron',yards:120,n:1,art:'iron',rare:1},
  wedge:{name:'Wedge',yards:90,n:2,art:'wedge',rare:1}, lob:{name:'Lob',yards:60,n:1,art:'wedge',rare:1}, chip:{name:'Chip',yards:30,n:1,art:'wedge',rare:1}, putter:{name:'Putter',yards:10,art:'putter',rare:1},
  banana:{name:'Banana wood',yards:215,art:'banana',rare:2,text:'Counts as a Slice too, so it scores +0.5 multi.'},
  twin:{name:'Spring iron',yards:170,art:'spring',rare:2,text:'Gives you 1 Charge.'},
  loyal:{name:'Loyal wedge',yards:90,art:'loyal',rare:2,text:'Comes right back to your hand.'},
  faithful:{name:'Old Faithful',yards:145,art:'faithful',rare:2,text:'Goes 10 yards further for good every time you use it.'},
  glass:{name:'Glass driver',yards:330,art:'glass',rare:3,text:'Scores ×1.5 multi. One time in four, it shatters.'},
  cannon:{name:'Cannon',yards:400,cost:1,art:'cannon',rare:3,text:'400 yards. Good luck stopping it.'},
  finder:{name:'Finder',yards:160,art:'finder',rare:3,text:'Goes exactly to the flag if it is 160 yards away or less.'},

  smash:{name:'Smash',tag:S=>count(S,'barb')?'+60':'+30',cost:1,n:2,art:'smash',rare:1,text:'Adds 30 yards.',do:x=>{const b=x.crew('barb');x.add(b?60:30);if(b)x.multi(.25*b)}},
  choke:{name:'Choke up',tag:'−15',cost:0,n:1,art:'choke',rare:1,text:'Takes off 15 yards.',do:x=>x.add(-15)},
  half:{name:'Half swing',tag:'÷2',cost:0,n:1,art:'half',rare:1,text:'Halves your yards so far.',do:x=>x.mul(.5)},
  top:{name:'Topspin',tag:'+10',cost:0,art:'top',rare:1,text:'Adds 10 yards.',do:x=>x.add(10)},
  back:{name:'Backspin',tag:'−10',cost:0,art:'back',rare:1,text:'Takes off 10 yards.',do:x=>x.add(-10)},
  nudge:{name:'Nudge',tag:'+5',cost:0,n:1,art:'nudge',rare:1,text:'Adds 5 yards.',do:x=>x.add(5)},
  tap:{name:'Soft hands',tag:'−5',cost:0,art:'tap',rare:1,text:'Takes off 5 yards.',do:x=>x.add(-5)},
  slice:{name:'Slice',tag:S=>count(S,'bob')?'+'+40*count(S,'bob'):'−20',cost:0,n:2,art:'slice',rare:1,text:'Takes off 20 yards and scores +0.5 multi.',do:x=>{const b=x.crew('bob');x.add(b?40*b:-20);x.sliced()}},
  hook:{name:'Hook',tag:'+90',cost:0,art:'hook',rare:1,text:'Right after a Slice: adds 90 yards and scores +1 multi. Any other time: takes off 20.',do:x=>{if(x.last&&isSlice(x.last)){x.add(90);x.multi(1)}else x.add(-20)}},
  windup:{name:'Windup',tag:'⚡1',cost:0,art:'windup',rare:1,text:'Gives you 1 Charge. Charge waits until you Unload it.',do:x=>x.charge++},
  unload:{name:'Unload',tag:'⚡!',cost:1,art:'unload',rare:1,text:'Spends all your Charge. Each one adds 30 yards and scores +0.5 multi.',do:x=>{const n=x.charge,k=x.crew('chuck');x.charge=0;x.spent+=n;if(n){x.add(n*(30+10*k));x.multi(.5*n)}}},
  turbo:{name:'Turbo',tag:'×1.5',cost:1,art:'turbo',rare:1,text:'Multiplies your yards so far by 1.5.',do:x=>x.mul(1.5)},
  ladder:{name:'Ladder',tag:'+15 each',cost:1,art:'ladder',rare:1,text:'Adds 15 yards for every card before it.',do:x=>x.add(15*x.played.length)},
  quick:{name:'Fast hands',tag:'◉2',cost:0,art:'quick',rare:2,text:'If you play it first, it gives you 2 Focus for this shot.',do:()=>{}},
  waggle:{name:'Waggle',tag:'next ×2',cost:1,art:'waggle',rare:2,text:'The next card counts twice.',do:x=>x.boost++},
  echo:{name:'Echo',tag:'again',cost:1,art:'echo',rare:2,text:'Plays the card before it again.',do:x=>{if(x.last&&x.last.id!=='echo')x.again(x.last)}},
  showboat:{name:'Showboat',tag:'+1 multi',cost:1,art:'showboat',rare:2,text:'Takes off 30 yards and scores +1 multi.',do:x=>{x.add(-30);x.multi(1)}},
  juice:{name:'Juice',tag:'×2 close',cost:1,art:'juice',rare:2,text:'Stop within 10 yards of the flag and score ×2 multi.',do:x=>x.later(p=>{if(p.miss<=10&&(p.zone==='green'||p.zone==='hole'))x.xmulti(2)})},
  skimmer:{name:'Skipping stone',tag:'skips',cost:1,art:'skimmer',rare:2,text:'This shot skips off water. Each skip scores +1 multi.',do:x=>{x.skips++;x.skipPay+=1}},
  aim:{name:'Dead aim',tag:'15 closer',cost:1,art:'finder',rare:2,text:'The ball stops up to 15 yards closer to the flag.',do:x=>x.pull+=15},
  stinger:{name:'Stinger',tag:'steady',cost:1,art:'stinger',rare:2,text:'This shot ignores wind, weather and a bad lie.',do:x=>x.steady=true},
  walkoff:{name:'Walk-off',tag:'last',cost:1,art:'walkoff',rare:2,text:'If you play it last, it scores +0.25 multi for every card in the shot.',do:x=>{if(x.i===x.cards.length-1)x.multi(.25*x.cards.length)}},
  hero:{name:'Hero ball',tag:'×3 or −1',cost:1,art:'hero',rare:2,text:'A coin flip. Heads scores ×3 multi. Tails costs you 1 multi.',do:x=>x.flips++},
  rocket:{name:'Rocket',tag:'×2',cost:2,art:'rocket',rare:3,text:'Doubles your yards so far.',do:x=>x.mul(2)},
  orbit:{name:'Orbit',tag:'laps',cost:1,art:'orbit',rare:3,text:'Every 1,000 yards laps the planet and scores +3 multi. Only the yards left over count.',do:x=>x.orbit++},
  slam:{name:'Grand slam',tag:'×2 multi',cost:2,once:true,art:'slam',rare:3,text:'Scores ×2 multi. Once a hole.',do:x=>x.xmulti(2)},
  gimme:{name:'Gimme',tag:'it counts',cost:2,once:true,art:'gimme',rare:3,text:'Reach the green and it counts as holed. Once a hole.',do:x=>x.gimme=true},
  // These work on their own, before you swing
  tip:{name:'Caddie\'s tip',tag:'draw 2',cost:1,use:true,art:'tip',rare:1,text:'Draw 2 cards.',go:S=>more(S,2)},
  zen:{name:'Deep breath',tag:'◉2',cost:0,use:true,once:true,art:'zen',rare:2,text:'Gain 2 Focus for this shot. Once a hole.',go:S=>{S.focus+=2}},
  coil:{name:'Coil',tag:'⚡3',cost:1,use:true,once:true,art:'coil',rare:2,text:'Gain 3 Charge. Once a hole.',go:S=>{S.charge+=3}},
  dance:{name:'Rain dance',tag:'weather?',cost:0,use:true,once:true,art:'dance',rare:2,text:'The weather changes to something else wild. Once a hole.',go:S=>{const w=Object.keys(WEATHER).filter(k=>WEATHER[k].wild&&k!==S.hole.weather&&k!=='moon');S.hole.weather=w[Math.floor(roll(S,7)*w.length)];charge(S)}},
  yips:{name:'The yips',tag:'',cost:0,dead:true,art:'yips',rare:0,text:'Does nothing. Can\'t be swapped. Toss it at a shop.'}
};
export const isClub = c => CARDS[c.id].yards>0;
export const isSlice = c => c.id==='slice'||c.id==='banana';
export const costOf = c => { const k=CARDS[c.id].cost||0; return c.up?Math.max(0,k-1):k };
export const upText = id => { const d=CARDS[id]; return d.art==='wedge'||id==='loyal'?'Never needs a second putt.':id==='finder'?'Reaches 220 yards.':d.yards?'Goes 25 yards further.':d.cost?'Costs 1 less Focus.':'Also scores +0.25 multi.' };

/* ---------- Caddies ----------
   Most of what they do is in HOOKS below, or where the code asks x.crew('name'). tour = only offered on the Tour. */
export const CREW = {
  bob:{name:'Banana Bob',text:'Every Slice adds 40 yards instead of losing 20.',cost:6}, lou:{name:'Lucky Lou',text:'Every Slice scores +1 multi instead of +0.5.',cost:6},
  vic:{name:'Vulture Vic',text:'Each Slice in your bag scores +0.2 multi every hole.',cost:6,tour:true}, dale:{name:'Double Dale',text:'Once a hole, play two clubs in one shot.',cost:8},
  skip:{name:'Skipper',text:'Every shot skips off water. Each skip scores +0.5 multi.',cost:7}, juan:{name:'One-Putt Juan',text:'You never need a second putt.',cost:8},
  wendy:{name:'Windy Wendy',text:'The wind is always at your back.',cost:5}, barb:{name:'Big Barb',text:'Smash adds 60 yards and scores +0.25 multi.',cost:5},
  molly:{name:'Mulligan Molly',text:'Your first lost ball each hole is free.',cost:6}, pat:{name:'Pushy Pat',text:'3 extra swaps every hole. Each one you don\'t use scores +0.15 multi.',cost:7},
  carl:{name:'Copycat Carl',text:'The first swing card in every shot counts twice.',cost:8}, eddie:{name:'Encore Eddie',text:'The last card in every shot counts twice.',cost:8},
  meg:{name:'Magnet Meg',text:'Stop within 5 yards of the flag and it drops in.',cost:8}, ike:{name:'Iron Ike',text:'Every iron goes 40 yards further and scores 40 flair.',cost:5},
  sandy:{name:'Sandy',text:'Sand, craters and rough cost you nothing, and shots from them score +1 multi.',cost:6}, bert:{name:'Early Bert',text:'Tee shots go 60 yards further and score +0.25 multi.',cost:6},
  pete:{name:'Pockets Pete',text:'You hold one extra card.',cost:8}, gus:{name:'Grip-It Gus',text:'Your Driver goes 375 yards and scores +0.5 multi.',cost:6},
  tina:{name:'Tinker Tina',text:'You get 1 extra Focus every shot.',cost:9}, zoe:{name:'Zen Zoe',text:'Focus you don\'t use carries over, up to 6.',cost:7},
  moe:{name:'Purist Moe',text:'A club with no swing cards flies 25% further and scores ×1.5 multi.',cost:7}, connie:{name:'Combo Connie',text:'Shots with 4 or more cards score ×1.5 multi.',cost:8},
  chuck:{name:'Charged-Up Chuck',text:'Start every hole with 2 Charge. Each Charge adds 10 more yards.',cost:7}, dee:{name:'Daredevil Dee',text:'Stop within 10 yards of water, sand or a crater and score +1 multi.',cost:6},
  lonnie:{name:'Long-Shot Lonnie',text:'Holing out from off the green scores ×2 multi.',cost:8}, shelly:{name:'Showboat Shelly',text:'Every hole scores +1 multi.',cost:5},
  norma:{name:'Stormy Norma',text:'Holes with wild weather score ×1.5 multi.',cost:7}, penny:{name:'Penny Wedge',text:'Every wedge you play scores 80 flair.',cost:5},
  fay:{name:'Full-Send Fay',text:'Every 100 yards a shot carries scores +0.15 multi.',cost:7}, rusty:{name:'Rusty',text:'Every once-a-hole card you use scores +1 multi.',cost:6},
  tim:{name:'Tiny Tim',text:'With 12 cards or fewer in your bag, every hole scores ×2 multi.',cost:8,tour:true}, hal:{name:'Hoarder Hal',text:'Every card in your bag scores +0.06 multi each hole.',cost:6,tour:true},
  sal:{name:'Snowball Sal',text:'Scores +0.2 multi for every hole you have finished.',cost:8,tour:true}, hank:{name:'Heater Hank',text:'Your birdie streak scores triple.',cost:6,tour:true},
  cathy:{name:'Cash Cathy',text:'Every birdie or better pays $4 more.',cost:5,tour:true}, ben:{name:'Banker Ben',text:'Every $2 you are holding scores +0.1 multi.',cost:7,tour:true},
  mabel:{name:'Medic Mabel',text:'Beat the cut by double and win back a ball.',cost:7,tour:true}, uma:{name:'Understudy Uma',text:'Copies the caddie hired just before her.',cost:9,tour:true}
};
// end(x): before the ball lands. land(x,p): once we know where it stopped. hole(S,add,times): when the hole is scored.
const HOOKS = {
  bert:{end:x=>{if(x.S.pos===0){x.add(60,'Bert');x.multi(.25)}}}, moe:{end:x=>{if(x.cards.length===1){x.mul(1.25,'Moe');x.xmulti(1.5)}}}, connie:{land:x=>{if(x.cards.length>=4)x.xmulti(1.5)}},
  dee:{land:(x,p)=>{if(!p.wet&&x.H.haz.some(h=>p.to>=h.a-10&&p.to<=h.b+10))x.multi(1);else return false}}, lonnie:{land:(x,p)=>{if(p.zone==='hole')x.xmulti(2);else return false}},
  fay:{land:(x,p)=>x.multi(.15*Math.floor(p.carry/100))}, sandy:{land:x=>{if(COST[x.lie])x.multi(1);else return false}},
  shelly:{hole:(S,add)=>add(1)}, norma:{hole:(S,add,times)=>WEATHER[S.hole.weather].wild&&times(1.5)}, vic:{hole:(S,add)=>add(.2*S.bag.filter(isSlice).length)}, tim:{hole:(S,add,times)=>S.bag.length<=12&&times(2)},
  hal:{hole:(S,add)=>add(.06*S.bag.length)}, sal:{hole:(S,add)=>add(.2*S.done)}, ben:{hole:(S,add)=>add(.1*Math.floor(S.cash/2))}, pat:{hole:(S,add)=>add(.15*S.swaps)}
};
// Who is really working: Uma turns into whoever stands before her
export const crewOf = S => S.crew.map((id,i)=>{ let k=i; while(S.crew[k]==='uma'&&k>0) k--; return id==='uma'?(S.crew[k]==='uma'?null:S.crew[k]):id }).filter(Boolean);
export const count = (S,id) => S?.crew?crewOf(S).filter(x=>x===id).length:0;
export const has = (S,id) => count(S,id)>0;

/* ---------- Trick shots: named combos with their own bonus ---------- */
export const TRICKS = {
  snake:{name:'The Snake',text:'Play a Slice, then a Hook right after it.',m:1,t:(x)=>x.ids.some((id,i)=>id==='hook'&&i&&isSlice({id:x.ids[i-1]}))},
  dip:{name:'Double dip',text:'Play the same swing card twice in a row.',m:0.5,t:x=>x.ids.some((id,i)=>i&&id===x.ids[i-1]&&!CARDS[id].yards)},
  stairs:{name:'Staircase',text:'Three plus cards in a row, each bigger than the last.',m:1.5,t:x=>{let n=0,l=0;for(const [v] of x.adds){if(v>l){n++}else n=v>0?1:0;l=v>0?v:0;if(n>=3)return true}return false}},
  yoyo:{name:'Yo-yo',text:'Your yards go up, then down, then up again.',m:1,t:x=>{const d=x.adds.map(a=>Math.sign(a[0]));return d.some((v,i)=>v>0&&d.slice(i+1).some((w,j)=>w<0&&d.slice(i+j+2).includes(1)))}},
  house:{name:'Full house',text:'Play 5 or more cards in one shot.',m:1.5,t:x=>x.cards.length>=5},
  allin:{name:'All in',text:'Spend 4 or more Focus on one shot.',m:0.5,t:x=>x.paid>=4},
  dump:{name:'Blackout',text:'Unload 4 or more Charge at once.',m:1.5,t:x=>x.spent>=4},
  naked:{name:'Naked club',text:'One club, no help, and you stop within 5 yards.',m:1,t:(x,p)=>x.cards.length===1&&p.miss<=5},
  needle:{name:'The Needle',text:'Stop exactly on the flag.',m:1.5,t:(x,p)=>p.raw===0},
  thread:{name:'Threading it',text:'Stop on dry land with trouble within 15 yards on both sides.',m:1.5,t:(x,p)=>!p.wet&&p.zone!=='hole'&&x.H.haz.some(h=>h.b<p.to&&p.to-h.b<=15)&&x.H.haz.some(h=>h.a>p.to&&h.a-p.to<=15)},
  escape:{name:'Houdini',text:'From sand, rough or a crater to within 10 yards.',m:1,t:(x,p)=>!!COST[x.lie]&&p.miss<=10},
  water:{name:'Walk on water',text:'Skip off the water and stay dry.',m:0.5,t:(x,p)=>p.skipped>0&&!p.wet},
  sink:{name:'Skip and sink',text:'Skip off the water and reach the green.',m:1,t:(x,p)=>p.skipped>0&&(p.zone==='green'||p.zone==='hole')},
  moon:{name:'Moonshot',text:'Carry 500 yards or more.',m:0.5,t:(x,p)=>p.carry>=500},
  lap:{name:'Frequent flyer',text:'Lap the planet.',m:2,t:(x,p)=>p.laps>0},
  struck:{name:'Lightning rod',text:'Play the charged card and reach the green.',m:1,t:(x,p)=>x.struck&&(p.zone==='green'||p.zone==='hole')},
  boomerang:{name:'Boomerang',text:'Reach the green from behind the flag.',m:0.5,t:(x,p)=>p.dir<0&&(p.zone==='green'||p.zone==='hole')},
  ace:{name:'Ace',text:'A hole in one.',m:4,t:(x,p)=>p.zone==='hole'&&x.S.strokes===0}
};
// How rare the shot was. need = multi the shot earned, flair = points it pays
export const TIERS = [{name:'Safe',need:0,flair:0},{name:'Tidy',need:.5,flair:20},{name:'Slick',need:1.25,flair:60},{name:'Filthy',need:2.5,flair:200},{name:'Unhinged',need:4.5,flair:600},{name:'One in a million',need:8,flair:2000}];

// Weather changes the rules of one hole
export const WEATHER = {
  clear:{name:'Clear',text:'No tricks. Just golf.'},
  rain:{name:'Rain',text:'Every shot loses 10 yards, but the soft green means one putt within 10.',wild:true},
  snow:{name:'Snow',text:'Water is frozen. Your ball slides 40 yards across it.',wild:true},
  storm:{name:'Thunderstorm',text:'Lightning charges one card every shot. That card counts twice.',wild:true},
  meteor:{name:'Meteor shower',text:'A meteor lands after every shot. Craters play like sand.',wild:true},
  heat:{name:'Heat wave',text:'Thin air. Every shot flies 10% further.',wild:true},
  fog:{name:'Fog',text:'You can\'t see where the ball will land. Do the math.',wild:true},
  gale:{name:'Gale',text:'The wind is twice as strong.',wild:true},
  moon:{name:'Low gravity',text:'Every club goes half as far again.',wild:true},
  aurora:{name:'Northern lights',text:'The first swing card in every shot counts twice.',wild:true},
  eclipse:{name:'Eclipse',text:'Cards that add yards take them off, and the other way around.',wild:true},
  quake:{name:'Earthquake',text:'The flag moves after every shot.',wild:true}
};
export const WORLDS = {
  meadow:{name:'Clover Links',weather:['clear','rain','storm','gale','quake','meteor']}, desert:{name:'Red Mesa',weather:['heat','heat','gale','eclipse','quake','clear']},
  alpine:{name:'Frostpine',weather:['snow','snow','aurora','fog','clear']}, coast:{name:'Gull Point',weather:['rain','storm','gale','clear','heat']},
  autumn:{name:'Amber Hollow',weather:['fog','fog','gale','clear','eclipse','rain']}, volcano:{name:'Mount Shank',weather:['meteor','meteor','quake','heat','eclipse']},
  sakura:{name:'Blossom Park',weather:['clear','rain','aurora','gale','storm']}, moon:{name:'Tranquility Greens',weather:['moon','moon','meteor']}
};
// The last hole of each Tour course has one of these on top
export const BOSSES = {
  noswap:{name:'The Purist',text:'No swaps on this hole.'}, island:{name:'The Moat',text:'Water on both sides of the green.'}, thick:{name:'The Jungle',text:'Rough and sand cost double.'},
  tiny:{name:'The Stamp',text:'The green is tiny.'}, short:{name:'The Pickpocket',text:'You hold two fewer cards.'}, tired:{name:'The Marathon',text:'You get 1 less Focus every shot.'}, long:{name:'The Monster',text:'This hole is a third longer.'}
};

/* ---------- Seeded dice: the same seed always gives the same hole, cards and wind ---------- */
const hash = s => { let h=1779033703^s.length; for(const c of s){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19} return h>>>0 };
export const dice = seed => { let a=hash(String(seed)); for(let i=0;i<3;i++) a=Math.imul(a^a>>>15,2246822519)>>>0; return () => { a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 } };
export const shuffle = (a,r) => { for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a };
const pick = (a,r) => a[Math.floor(r()*a.length)], five = v => Math.round(v/5)*5, at = (a,i) => a[Math.min(i,a.length-1)], r2 = v => Math.round(v*100)/100;
const roll = (S,salt) => dice(S.dealSeed+'-roll'+S.turns+'-'+S.shots+'-'+salt)();

/* ---------- Holes ---------- */
export function genHole(r,par,{stretch=1,boss=null,world='meadow',weather='clear',tight=false}={}){
  const R=(a,b)=>a+5*Math.floor(r()*((b-a)/5+1)), haz=[], add=(t,a,w)=>haz.push({t,a:five(a),b:five(a)+w});
  if(boss==='long') stretch*=1.33;
  const pin=five(R(...{3:[140,205],4:[345,440],5:[490,575]}[par])*stretch), g=boss==='tiny'?5:tight?R(5,10):R(10,20), A=pin-g, B=pin+g;
  let guard=A-5;
  if(boss==='island'){ guard=A-35; add('water',guard,30); add('water',B+5,30) }
  else{
    if(r()<(tight?1:.75)){ const w=R(15,25); guard=A-5-w; add(r()<(tight?.6:.4)?'water':'sand',guard,w) }
    if(r()<(tight?.8:.45)) add(r()<(tight?.6:.4)?'water':'sand',B+5,R(15,25));
  }
  if(pin<300){ if(r()<.6||weather==='snow'||tight) add('water',Math.min(pin*.45,guard-(tight?45:60)),R(25,40)) }
  else for(let y=R(tight?175:215,245);y<guard-60;y+=tight?R(110,170):R(180,240)) add(r()<.7?'water':'sand',y,R(20,tight?40:30));
  haz.sort((x,y)=>x.a-y.a);
  return {par,pin,g,green:[A,B],haz,rough:pin<300?five(pin*.35):R(110,160),oob:B+(tight?45:60),boss,world,weather,bend:(r()*2-1),look:r()};
}
export function zoneAt(H,y){
  if(y===H.pin) return 'hole'; if(y===0) return 'tee'; if(y>H.oob||y<0) return 'out';
  if(y>=H.green[0]&&y<=H.green[1]) return 'green';
  for(const h of H.haz) if(y>=h.a&&y<=h.b) return h.t;
  return y<H.rough||y>H.green[1]?'rough':'fairway';
}

/* ---------- Dealing ---------- */
export const windNow = S => { const w=at(S.winds,S.shots)*(S.hole.weather==='gale'?2:1); return has(S,'wendy')?Math.abs(w):w };
const KIND = c => isClub(c)?0:CARDS[c.id].use?2:CARDS[c.id].dead?3:1, ORDER = Object.keys(CARDS);
const sortHand = h => h.sort((a,b)=>KIND(a)-KIND(b)||(KIND(a)?ORDER.indexOf(a.id)-ORDER.indexOf(b.id):clubYards(b)-clubYards(a))||a.u-b.u);
const clubYards = c => CARDS[c.id].yards+(c.g||0);

// Set up the hole in S.hole: shuffle the bag, deal a hand, set the wind
function teeUp(S,seed,bag){
  const r=dice(seed+'-deal');
  S.winds=Array.from({length:16},()=>pick(WINDS,r)); S.rolls=Array.from({length:24},()=>r()); S.dealSeed=seed;
  Object.assign(S,{phase:'play',deck:shuffle(bag.map(c=>({...c})),r),pile:[],burnt:[],hand:[],sel:[],pos:0,strokes:0,shots:0,used:{},log:[],msg:null,fresh:[],gaveUp:false,result:null,turns:0,
    flair:0,multi:0,xm:1,charge:2*count(S,'chuck'),focus:0,saved:0});
  S.swaps=S.hole.boss==='noswap'?0:SWAPS+3*count(S,'pat'); S.held=Math.max(3,HAND+count(S,'pete')-(S.hole.boss==='short'?2:0)); fillFocus(S); deal(S);
}
const fillFocus = S => { S.focus=Math.max(1,FOCUS+count(S,'tina')-(S.hole.boss==='tired'?1:0))+S.saved };
function drawCard(S){ if(!S.deck.length){S.deck=shuffle(S.pile,dice(S.dealSeed+'-again'+S.turns));S.pile=[]} return S.deck.pop() }
function charge(S){ S.charged=S.hole.weather==='storm'&&S.hand.length?S.hand[Math.floor(at(S.rolls,S.turns)*S.hand.length)].u:null }
// Draw back up to a full hand. A hand always has at least one club.
function deal(S){
  S.fresh=[]; S.sel=[]; S.turns++;
  while(S.hand.length<S.held){ const c=drawCard(S); if(!c) break; S.hand.push(c); S.fresh.push(c.u) }
  if(!S.hand.some(isClub)){
    const from=S.deck.some(isClub)?S.deck:S.pile, k=from.findIndex(isClub);
    if(k>=0){ const club=from.splice(k,1)[0], out=S.hand.pop(); if(out) S.pile.push(out); S.hand.push(club); S.fresh=S.fresh.filter(u=>u!==out?.u).concat(club.u) }
  }
  sortHand(S.hand); charge(S);
}
function more(S,n){ S.fresh=[]; S.sel=[]; for(let i=0;i<n&&S.hand.length<9;i++){ const c=drawCard(S); if(!c) break; S.hand.push(c); S.fresh.push(c.u) } sortHand(S.hand) }
const cardsOf = (S,us) => us.map(u=>S.hand.find(c=>c.u===u)).filter(Boolean);
const lift = (S,u) => S.hand.splice(S.hand.findIndex(c=>c.u===u),1)[0];
export function swap(S,us){
  if(!S.swaps||!us.length||S.phase!=='play'||cardsOf(S,us).some(c=>CARDS[c.id].dead)) return false;
  S.swaps--; S.moves?.push({t:'swap',u:[...us]}); for(const u of us) S.pile.push(lift(S,u)); const n=S.held; S.held=Math.max(n,S.hand.length+us.length); deal(S); S.held=n; return true;
}
// Play a card that works on its own
export function useCard(S,u){
  const c=S.hand.find(c=>c.u===u), d=c&&CARDS[c.id]; if(!d?.use||S.phase!=='play'||costOf(c)>S.focus) return false;
  S.moves?.push({t:'use',u}); S.focus-=costOf(c); (d.once?S.burnt:S.pile).push(lift(S,u)); S.sel=[]; S.fresh=[]; S.turns++;
  if(d.once) S.multi+=count(S,'rusty'); if(c.up&&!d.cost) S.multi+=.25; d.go(S); if(!S.hand.some(isClub)) deal(S); return true;
}

/* ---------- Shots ---------- */
export const tagOf = (S,c) => { const d=CARDS[c.id]; if(d.yards) return String(yardsOf(S,c).v); return typeof d.tag==='function'?d.tag(S):d.tag };
function yardsOf(S,c){
  const d=CARDS[c.id], by=[], H=S?.hole, live=S?.phase==='play'; let v=d.yards+(c.g||0);
  if(c.id==='finder') v=live?Math.min(c.up?220:160,Math.max(5,Math.abs(H.pin-S.pos))):c.up?220:160; else if(c.up&&d.art!=='wedge'&&c.id!=='loyal') v+=25;
  if((d.art==='iron'||c.id==='twin')&&has(S,'ike')){v+=40*count(S,'ike');by.push('ike')} if(c.id==='driver'&&has(S,'gus')){v=375+(c.up?25:0);by.push('gus')}
  if(live&&H.weather==='moon'&&c.id!=='finder'){v=five(v*1.5);by.push('weather')}
  return {v,by};
}
export const changed = (S,c) => isClub(c)?yardsOf(S,c).by.length>0:(isSlice(c)&&has(S,'bob'))||(c.id==='smash'&&has(S,'barb'));
// Work out a shot without playing it. us = the cards in order. off = how far the swing meter missed by. real = the coin flips count
export function plan(S,us,off=0,real=false){
  const H=S.hole, wx=H.weather, cards=cardsOf(S,us), clubs=cards.filter(isClub), two=has(S,'dale')&&!S.used.dale;
  if(!cards.length) return {ok:false,why:''};
  const odd=cards.find(c=>CARDS[c.id].use||CARDS[c.id].dead); if(odd) return {ok:false,use:CARDS[odd.id].use&&cards.length===1,why:CARDS[odd.id].dead?'The yips can\'t be played.':cards.length===1?'':CARDS[odd.id].name+' gets used on its own.'};
  let left=S.focus; for(const [i,c] of cards.entries()){ left-=costOf(c); if(left<0) return {ok:false,why:'Not enough Focus for that.',left}; if(c.id==='quick'&&i===0) left+=2 }
  if(!clubs.length) return {ok:false,why:'Add a club to hit, or swap these.',left};
  if(clubs.length>(two?2:1)) return {ok:false,why:(two?'Two clubs at most.':'One club per shot.')+' Drop one, or swap these.',left};
  const by=new Set(), parts=[], lie=zoneAt(H,S.pos), laters=[];
  const x={S,H,cards,ids:cards.map(c=>c.id),i:0,y:0,m:0,xm:1,f:0,adds:[],played:[],last:null,boost:0,charge:S.charge,spent:0,skips:0,skipPay:0,pull:0,flips:0,orbit:0,steady:false,gimme:false,lie,paid:cards.reduce((a,c)=>a+costOf(c),0),struck:false,
    crew:id=>{const n=count(S,id);if(n)by.add(id);return n}, add(v,n){ if(wx==='eclipse'&&!n&&!x.steady){v=-v;by.add('weather')} x.y+=v; if(!n||n!=='quiet') parts.push({v,n:n||CARDS[x.now.id].name,k:'add'}); if(!n) x.adds.push([v]) },
    mul(v,n){x.y*=v;parts.push({v,n:n||CARDS[x.now.id].name,k:'mul'})}, multi:v=>x.m+=v, xmulti:v=>x.xm*=v, flair:v=>x.f+=v, later:f=>laters.push(f), sliced(){x.multi(.5+.5*x.crew('lou'))},
    again:c=>{const d=CARDS[c.id];if(d.yards){const v=yardsOf(S,c).v;x.y+=v;parts.push({v,n:d.name,k:'club'})}else d.do(x)}};
  const firstMod=cards.find(c=>!isClub(c));
  cards.forEach((c,i)=>{
    const d=CARDS[c.id]; let k=1; x.i=i; x.now=c;
    if(x.boost){k+=x.boost;x.boost=0} if(S.charged===c.u){k++;x.struck=true} if(c===firstMod){ if(wx==='aurora'){k++;by.add('weather')} k+=x.crew('carl')*(c?1:0) } if(i===cards.length-1) k+=x.crew('eddie');
    for(let j=0;j<k;j++){
      if(d.yards){ const w=yardsOf(S,c); w.by.forEach(b=>by.add(b)); x.y+=w.v; parts.push({v:w.v,n:d.name,k:'club'}) } else d.do(x);
      if(c.id==='banana') x.sliced(); if(c.id==='twin') x.charge++; if(c.id==='glass') x.xmulti(1.5); if(c.id==='driver'&&has(S,'gus')) x.multi(.5); if(d.art==='iron'&&has(S,'ike')) x.flair(40); if((d.art==='wedge'||c.id==='loyal')&&has(S,'penny')) x.flair(80*x.crew('penny'));
      if(c.up&&!d.yards&&!d.cost) x.multi(.25);
    }
    if(d.once&&has(S,'rusty')) x.multi(x.crew('rusty')); x.played.push(c); x.last=c;
  });
  if(clubs.length>1) by.add('dale');
  const team=crewOf(S), ring=(hook,...a)=>team.forEach(id=>{ const f=HOOKS[id]?.[hook]; if(f&&f(...a)!==false&&(hook!=='end'||id!=='moe'||cards.length===1)) by.add(id) });
  x.now=null; ring('end',x);
  if(!x.steady){
    const cost=COST[lie]; if(cost){ if(has(S,'sandy')) by.add('sandy'); else x.add(-cost*(H.boss==='thick'?2:1),lie) }
    const w=windNow(S); if(w){ x.add(w,'wind'); if(w!==at(S.winds,S.shots)*(wx==='gale'?2:1)) by.add('wendy') }
    if(wx==='rain') x.add(-10,'rain'); if(wx==='heat') x.mul(1.1,'heat');
  }
  if(x.flips&&real) for(let j=0;j<x.flips;j++) if(roll(S,'hero'+j)<.5) x.xmulti(3); else x.multi(-1);
  const clean=Math.min(99995,Math.max(5,five(x.y))); let y=Math.max(5,clean+off), laps=0; if(off) parts.push({v:off,n:'timing',k:'add'});
  const carry=y; if(x.orbit&&y>=1000){ laps=Math.floor(y/1000); y=Math.max(5,y%1000); x.m+=3*laps*x.orbit }
  const dir=S.pos<=H.pin?1:-1; let to=S.pos+dir*y, zone=zoneAt(H,to), skipAt=null, skipped=0, putts=0, free=false;
  if(zone==='water'&&(x.skips||has(S,'skip')||wx==='snow')){ skipAt=to; const jumps=Math.max(1,x.skips); to+=dir*40; zone=zoneAt(H,to); skipped=1; if(zone!=='water'||jumps>1){ if(zone==='water'){to+=dir*40;zone=zoneAt(H,to);skipped=2} } x.m+=skipped*(x.skipPay+.5*x.crew('skip')); if(wx==='snow') by.add('weather') }
  if(x.pull&&zone!=='out'){ const gap=H.pin-to, step=Math.sign(gap)*Math.min(Math.abs(gap),x.pull), z=zoneAt(H,to+step); if(step&&(z!=='water'||zone==='water')){to+=step;zone=z} }
  const miss=Math.abs(to-H.pin), wet=zone==='water'||zone==='out', raw=miss, on=zone==='green'||zone==='hole';
  if(zone==='green'){
    if(x.gimme) zone='hole'; else if(has(S,'meg')&&miss<=5){zone='hole';by.add('meg')}
    else{ const near=wx==='rain'?10:5; putts=miss<=near?1:2;
      if(putts>1&&clubs.some(c=>c.up&&(CARDS[c.id].art==='wedge'||c.id==='loyal'))) putts=1; if(putts>1&&has(S,'juan')){putts=1;by.add('juan')} }
  }
  if(wet&&has(S,'molly')&&!S.used.molly){free=true;by.add('molly')}
  const p={ok:true,carry,clean,parts,to,zone,miss,raw,putts,skipAt,skipped,laps,dir,wet,free,two:clubs.length>1,cards,left,charge:x.charge,flips:x.flips,paid:x.paid,tricks:[]};
  x.multi(.1*(cards.length-1)); laters.forEach(f=>f(p)); ring('land',x,p);
  if(!wet) for(const id in TRICKS) if(TRICKS[id].t(x,p)){ p.tricks.push(id); x.multi(TRICKS[id].m) }
  if(wet){ p.m=0; p.xm=1; p.f=0; p.tier=-1 }
  else{ p.m=r2(x.m); p.xm=r2(x.xm); const got=x.m+(x.xm-1)*2; p.tier=0; TIERS.forEach((t,i)=>{if(got>=t.need)p.tier=i}); p.f=x.f+TIERS[p.tier].flair+(zone==='hole'?150:on?(miss<=5?60:30):zone==='fairway'?10:0) }
  p.by=[...by]; return p;
}
// Play it. Changes the score, the ball, the hand and sometimes the hole
export function play(S,us,{off=0,sec=0,late=false}={}){
  if(S.phase!=='play') return {ok:false}; const H=S.hole, p=plan(S,us,off,true); if(!p.ok) return p;
  const tour=S.mode==='tour'; S.moves?.push(tour?{t:'hit',u:[...us]}:{t:'hit',u:[...us],off,sec,late});
  S.strokes+=p.free?0:1+(p.wet?1:0)+p.putts; S.shots++; if(p.two) S.used.dale=1; if(p.free) S.used.molly=1;
  S.multi=r2(S.multi+p.m); S.xm=r2(S.xm*p.xm); S.flair+=p.f; S.charge=p.charge; S.saved=has(S,'zoe')?Math.min(6,Math.max(0,p.left)):0;
  S.log.push({cards:p.cards.map(c=>c.id),carry:p.carry,zone:p.zone,putts:p.putts,free:p.free,off,sec,late,skip:p.skipped>0,tier:p.tier,m:p.m,xm:p.xm,tricks:p.tricks});
  if(!p.wet) S.pos=p.zone==='hole'?H.pin:p.to;
  for(const c of p.cards){
    const d=CARDS[c.id], own=S.bag?.find(b=>b.u===c.u); if(c.id==='loyal') continue; lift(S,c.u);
    if(c.id==='faithful'){ c.g=(c.g||0)+10; if(own) own.g=c.g } if(c.id==='glass'&&roll(S,'glass'+c.u)<.25){ p.broke=true; if(own) S.bag.splice(S.bag.indexOf(own),1); continue }
    (d.once?S.burnt:S.pile).push(c);
  }
  const home=p.zone==='hole'||p.zone==='green';
  if(home||S.strokes>=H.par+DAILY.over){
    S.gaveUp=!home; S.phase='hole'; S.result=scoreHole(S); S.done++;
    S.holes.push({par:H.par,strokes:S.strokes,log:S.log,home,points:S.result.total,world:H.world,weather:H.weather}); S.points=Math.min(9e15,S.points+S.result.total); S.streak=S.result.under?S.streak+1:0;
    if(tour) settle(S);
  } else { p.event=shake(S); fillFocus(S); deal(S) }
  return p;
}
// Meteors and earthquakes happen between shots
function shake(S){
  const H=S.hole, r=S.rolls[(S.shots*2)%24], q=S.rolls[(S.shots*2+1)%24];
  if(H.weather==='quake'){
    const step=(r<.5?-1:1)*(q<.5?10:15), g=[H.green[0]+step,H.green[1]+step]; if(S.pos>=g[0]&&S.pos<=g[1]) return null;
    H.haz=H.haz.filter(h=>h.b<g[0]-4||h.a>g[1]+4); H.pin+=step; H.green=g; H.oob+=step; return {t:'quake',step};
  }
  if(H.weather==='meteor'){
    const w=15+5*Math.floor(q*2), lo=S.pos+35, hi=H.green[0]-w-5; if(hi<=lo) return {t:'meteor',at:null};
    const a=five(lo+r*(hi-lo)), b=a+w; H.haz=H.haz.filter(h=>h.t!=='crater'&&h.t!=='sand'||h.b<a||h.a>b);
    if(H.haz.some(h=>h.t==='water'&&h.b>=a&&h.a<=b)) return {t:'meteor',at:null,splash:a};
    H.haz.push({t:'crater',a,b}); H.haz.sort((x,y)=>x.a-y.a); return {t:'meteor',at:a+w/2};
  }
  return null;
}

/* ---------- Points: (base + flair) × multi ---------- */
export const scoreName = (s,par) => s===0?'Free hole':s===1?'Hole in one':({'-3':'Albatross','-2':'Eagle','-1':'Birdie',0:'Par',1:'Bogey',2:'Double bogey'})[s-par]??(s<par?par-s+' under':s-par+' over');
export const basePoints = (s,par) => { const d=s-par; return s<=1?2000:d<=-3?1200:d===-2?600:d===-1?280:d===0?100:d===1?40:0 };
export function scoreHole(S){
  const H=S.hole, d=S.strokes-H.par, home=!S.gaveUp, under=home&&d<0, list=[]; let m=S.multi, xm=S.xm;
  const add=(n,v)=>{v=r2(v);if(v){list.push([n,v]);m+=v}}, times=(n,v)=>{list.push([n,v,'x']);xm*=v}, base=home?basePoints(S.strokes,H.par):0, daily=S.mode==='daily';
  const speed=daily?S.log.reduce((a,l)=>a+Math.round(l.sec),0):0;
  S.log.forEach((l,i)=>{ if(l.tier<0) return; const n=`Shot ${i+1}: `+(l.tricks?.length?l.tricks.map(t=>TRICKS[t].name).join(', '):TIERS[l.tier].name); if(l.m) list.push([n,l.m]); if(l.xm!==1) list.push([n,l.xm,'x']) });
  if(home){
    if(WEATHER[H.weather].wild&&under) add('Beat the '+WEATHER[H.weather].name.toLowerCase(),.5);
    if(d<=0&&S.log.some(l=>l.zone==='water'||l.zone==='out')) add('Comeback',.5);
    const pure=S.log.filter(l=>l.off===0&&!l.late).length; if(daily&&pure) add(pure>1?pure+' pure swings':'Pure swing',.25*pure);
    if(H.boss) add('Beat '+BOSSES[H.boss].name,1);
    if(under&&S.streak) add(`On a heater, ${S.streak+1} in a row`,.25*S.streak*(1+2*count(S,'hank')));
    for(const id of crewOf(S)) HOOKS[id]?.hole?.(S,v=>add(CREW[id].name,v),v=>times(CREW[id].name,v));
    if(d>0) times(`${d} over par`,.5**d);
  }
  const X=r2(Math.max(.5,1+m)*xm), flair=S.flair+speed;
  return {base,flair,speed,list,x:X,total:home&&base+flair>0?Math.min(9e15,Math.round((base+flair)*X)):0,under,d};
}
// What the hole would score if this shot finishes it. A shot that stays out of the hole shows what is banked so far
export function preview(S,p){
  if(!p.ok||p.wet) return null; const home=p.zone==='green'||p.zone==='hole', n={...S,strokes:S.strokes+1+p.putts,flair:S.flair+p.f,multi:S.multi+p.m,xm:S.xm*p.xm}; if(!home) return {home,base:0,flair:n.flair,x:r2(Math.max(.5,1+n.multi)*n.xm)};
  return {home,...scoreHole({...n,gaveUp:false,log:[...S.log,{...p,late:true,sec:0}]})};
}

/* ---------- The daily: three hard holes and a bag built around one idea ---------- */
export const THEMES = {
  slice:{name:'Slice City',crew:['bob','lou'],cards:{slice:4,hook:3,banana:1,echo:1,waggle:1}}, charge:{name:'Fully Charged',crew:['chuck','carl'],cards:{windup:4,twin:1,unload:3,coil:1,waggle:1}},
  power:{name:'Full Send',crew:['fay','gus'],cards:{rocket:2,turbo:2,orbit:2,smash:2,half:1,stinger:1}}, skip:{name:'Skipping Stones',crew:['skip','dee'],cards:{skimmer:2,juice:2,aim:1,showboat:2,top:1,back:1}},
  precise:{name:'Dead Eye',crew:['meg','penny'],cards:{aim:2,juice:2,tap:2,top:1,back:1,showboat:1,loyal:1}}, combo:{name:'Chain Reaction',crew:['connie','tina'],cards:{quick:2,echo:2,ladder:2,walkoff:2,tip:1,top:1}},
  purist:{name:'The Purist',crew:['moe','wendy'],cards:{stinger:2,aim:1,zen:1,faithful:2,finder:1,juice:1}}, gamble:{name:'High Rollers',crew:['lonnie','norma'],cards:{hero:3,glass:1,slam:1,gimme:1,showboat:2,juice:1}},
  trouble:{name:'Troublemakers',crew:['sandy','dee'],cards:{showboat:2,juice:1,walkoff:1,top:1,back:1,tap:1,echo:1,turbo:1}}, encore:{name:'Encore',crew:['eddie','barb'],cards:{smash:3,echo:2,turbo:2,waggle:1,walkoff:1,back:1}}
};
const DAILY_CLUBS = {driver:1,wood3:1,hybrid:1,iron5:2,iron7:2,iron9:1,wedge:2,lob:2,chip:1}, DAILY_BASICS = {smash:1,choke:1,half:1,nudge:1,top:1};
const bagOf = (...sets) => { let u=0; return sets.flatMap(s=>Object.entries(s).flatMap(([id,n])=>Array.from({length:n},()=>({id,u:u++})))) };
const starter = () => bagOf(Object.fromEntries(Object.keys(CARDS).filter(k=>CARDS[k].n).map(k=>[k,CARDS[k].n])));
export const dayNumber = key => { const [y,m,d]=key.split('-').map(Number); return Math.max(1,Math.round((Date.UTC(y,m-1,d)-Date.UTC(2026,11,18))/864e5)+1) };
export function dailyPlan(key){
  const r=dice('day2-'+key), all=Object.keys(THEMES), n=dayNumber(key), theme=shuffle([...all],dice('themes'+Math.floor((n-1)/all.length)))[(n-1)%all.length];
  const worlds=shuffle(Object.keys(WORLDS),r).slice(0,3), seen=[], order=shuffle([3,4,5],r);
  const holes=worlds.map((w,i)=>{ const ok=WORLDS[w].weather.filter(x=>WEATHER[x].wild&&!seen.includes(x)), weather=pick(ok.length?ok:WORLDS[w].weather,r); seen.push(weather); return {world:w,weather,par:order[i],tight:true} });
  return {n,theme,crew:THEMES[theme].crew,holes};
}
export function newDaily(key){
  const P=dailyPlan(key), S={v:4,rv:VERSION,mode:'daily',key,n:0,done:0,crew:[...P.crew],plan:P,holes:[],points:0,streak:0,cash:0,moves:[]};
  S.bag=bagOf(DAILY_CLUBS,DAILY_BASICS,THEMES[P.theme].cards); dailyHole(S); return S;
}
function dailyHole(S){ const h=S.plan.holes[S.n], seed='d2-'+S.key+'-'+S.n; S.hole=genHole(dice(seed),h.par,h); teeUp(S,seed,S.bag) }
export function nextDaily(S){ S.n++; if(S.n>=DAILY.holes) S.phase='over'; else dailyHole(S) }
export const toPar = S => S.holes.reduce((a,h)=>a+h.strokes-h.par,0);
// How your round compares with the house pro
export const RANKS = [[0,'Weekend hacker'],[.3,'Club member'],[.6,'Low handicap'],[1,'Beat the house'],[2,'Tour pro'],[4,'Legend'],[8,'One in a million']];
export const rankOf = (points,house) => RANKS.filter(r=>points>=r[0]*house).at(-1)[1];

// One shot, swap or used card from a saved list of moves. Throws if it wasn't possible.
function step(S,m,opt){
  const us=m.t==='use'?[m.u]:m.u; if(S.phase!=='play'||!Array.isArray(us)||!us.length||new Set(us).size!==us.length||us.some(u=>!S.hand.some(c=>c.u===u))) throw Error('card not in hand');
  if(!(m.t==='swap'?swap(S,us):m.t==='use'?useCard(S,m.u):play(S,us,opt).ok)) throw Error('not possible');
}
const PLAYS = ['hit','swap','use'];
// Replays a finished daily from its moves. The score server uses this so nobody can make up a score.
export function replay(key,moves){
  if(!Array.isArray(moves)||moves.length>200) throw Error('bad moves'); const S=newDaily(key);
  for(const m of moves){
    if(S.phase==='hole') nextDaily(S); if(S.phase!=='play'||!PLAYS.includes(m.t)) throw Error('round already over');
    if(m.t==='hit'&&(![-20,-10,-5,0,5,10,20].includes(m.off)||!(m.sec>=0&&m.sec<=DAILY.clock))) throw Error('bad swing'); step(S,m,m);
  }
  if(S.phase==='hole') nextDaily(S); if(S.phase!=='over') throw Error('round not finished'); return S;
}

/* ---------- The Tour: a branching map of holes, shops and surprises ---------- */
export const COURSE_ORDER = ['meadow','desert','alpine','coast','autumn','volcano','sakura','moon'];
export const NODES = {
  hole:{name:'Hole'}, elite:{name:'Tough hole',text:'A bigger cut and a nasty twist. Finish it and a caddie joins you.'}, shop:{name:'Pro shop',text:'Spend your cash.'},
  rest:{name:'19th hole',text:'Win back balls or tune a card.'}, event:{name:'Who knows',text:'Could be anything.'}, boss:{name:'Final hole',text:'Miss the cut here and you lose twice the balls.'}
};
const ROWS = [['hole','hole','hole'],['hole','event','hole'],['hole','elite','shop'],['event','hole','hole'],['elite','hole','hole'],['rest','shop','rest']];
export function genMap(seed,act){
  const r=dice(seed+'-map'+act), world=COURSE_ORDER[act%COURSE_ORDER.length], wx=WORLDS[world].weather, rows=[];
  for(const types of ROWS){ const t=shuffle([...types],r), bag=shuffle([...new Set(wx)],r); rows.push(t.map((type,l)=>({type,l,r:rows.length,weather:type==='hole'||type==='elite'?bag[l%bag.length]:null,next:[]}))) }
  const b=Object.keys(BOSSES); rows.push([{type:'boss',l:1,r:rows.length,weather:pick(wx.filter(w=>w!=='clear'),r),boss:shuffle(b,dice(seed+'-boss'+Math.floor(act/b.length)))[act%b.length],next:[]}]);
  for(let i=0;i<rows.length-1;i++) for(const n of rows[i]){
    if(i===rows.length-2){n.next=[0];continue}
    n.next=[n.l]; const side=n.l===0?1:n.l===2?1:pick([0,2],r); if(r()<.62) n.next.push(side); n.next.sort();
  }
  return {world,rows};
}
export function newTour(seed){
  const S={v:4,rv:VERSION,mode:'tour',seed,act:0,row:-1,lane:null,done:0,crew:[],bag:starter(),balls:TOUR.balls,cash:TOUR.cash,holes:[],points:0,streak:0,removals:0,path:[],moves:[]};
  S.nextU=S.bag.length; S.map=genMap(seed,0); S.phase='draft'; S.offer=crewOffer(S,3); S.why='start'; return S;
}
const tag = S => S.seed+'-'+S.act+'-'+S.row;
export function crewOffer(S,n,salt=''){ return shuffle(Object.keys(CREW).filter(k=>!S.crew.includes(k)&&(k!=='uma'||S.crew.length)),dice(tag(S)+'-crew'+salt)).slice(0,n) }
export function cardOffer(S,n,salt='',good=0){
  const r=dice(tag(S)+'-cards'+salt), out=[];
  while(out.length<n){ const x=r()+good+S.act*.04, rare=x>.9?3:x>.5?2:1, id=pick(Object.keys(CARDS).filter(k=>CARDS[k].rare===rare&&!out.some(o=>o.id===k)),r); if(id) out.push({id,...(r()<.1+S.act*.06?{up:1}:{})}) }
  return out;
}
export const openNodes = S => S.row<0 ? [0,1,2] : S.map.rows[S.row][S.lane].next;
// The score you have to beat on a hole
export function cutFor(S,node){ const v=TOUR.cut*TOUR.grow**S.done*(node.type==='elite'?1.4:node.type==='boss'?1.8:1), k=10**Math.max(1,Math.floor(Math.log10(v))-1); return Math.round(v/k)*k }
export function enterNode(S,l){
  if(S.phase!=='map'||!openNodes(S).includes(l)) return false;
  S.row++; S.lane=l; S.path.push(l); const node=S.node=S.map.rows[S.row][l];
  if(['hole','elite','boss'].includes(node.type)){
    const r=dice(tag(S)+'-hole'), tough=node.type==='elite'; S.cut=cutFor(S,node);
    S.hole=genHole(r,pick(node.type==='boss'?[4,5]:[4,4,3,5],r),{stretch:1+TOUR.stretch*S.done+(tough?.1:0),boss:node.boss??(tough?pick(['thick','tiny','tired'],r):null),world:S.map.world,weather:node.weather,tight:S.act>1});
    teeUp(S,tag(S),S.bag);
  } else if(node.type==='shop') openShop(S); else if(node.type==='rest') S.phase='rest';
  else { const r=dice(tag(S)+'-event'); S.event=pick(Object.keys(EVENTS).filter(k=>!EVENTS[k].ok||EVENTS[k].ok(S)),r); S.roll=r(); S.phase='event' }
  return true;
}
// Pay out after a Tour hole
function settle(S){
  const d=S.strokes-S.hole.par, type=S.node.type, was=S.balls, t=S.result.total, beat=S.beat=t>=S.cut; let cash=type==='boss'?8:type==='elite'?5:3, heal=0;
  if(!beat) cash=1; if(!S.gaveUp&&d<0) cash+=-d+4*count(S,'cathy'); if(t>=3*S.cut) cash+=2; if(t>=2*S.cut) heal+=count(S,'mabel');
  const lost=beat?0:(t<S.cut/2?2:1)*(type==='boss'?2:1);
  S.balls=Math.max(0,Math.min(TOUR.maxBalls,was-lost+heal)); S.change=S.balls-was; S.earned=cash; S.cash+=cash; if(!S.balls) S.phase='over';
}
function claim(S){ const t=S.node.type; if(t==='hole'){ S.phase='loot'; S.offer=cardOffer(S,3) } else { S.phase='draft'; S.why=t; S.offer=crewOffer(S,3) } }
const addCard = (S,c) => S.bag.push({id:c.id,u:S.nextU++,...(c.up?{up:1}:{}),...(c.g?{g:c.g}:{})});
function moveOn(S){
  S.offer=null;
  if(S.node?.type==='boss'&&S.row===S.map.rows.length-1){ S.act++; S.row=-1; S.lane=null; S.path=[]; S.node=null; S.map=genMap(S.seed,S.act); S.balls=Math.min(TOUR.maxBalls,S.balls+2) }
  S.phase='map';
}
function hire(S,id,fire){ if(S.crew.length>=TOUR.maxCrew) S.crew[S.crew.indexOf(fire)]=id; else S.crew.push(id) }
export const price = c => ({1:3,2:5,3:8})[CARDS[c.id].rare]+(c.up?2:0), sellPrice = id => Math.floor(CREW[id].cost/2);
function openShop(S){ S.phase='shop'; S.shop={crew:crewOffer(S,3,'shop').map(id=>({id,cost:CREW[id].cost})),cards:cardOffer(S,4,'shop',.15).map(c=>({...c,cost:price(c)})),ball:4} }
export const dropCost = S => 3+S.removals;
function dropCard(S,u){ const i=S.bag.findIndex(c=>c.u===u); if(i<0||S.bag.length<=7||(isClub(S.bag[i])&&S.bag.filter(isClub).length<=4)) return false; S.bag.splice(i,1); return true }
const upgrade = (S,u) => { const c=S.bag.find(c=>c.u===u); if(!c||c.up||CARDS[c.id].dead) return false; c.up=1; return true };

/* Every choice on the Tour goes through act(), which checks it is allowed and writes it down.
   The score server replays that list, so a made-up run can't get on the leaderboard. */
export function act(S,a){ const ok=doAct(S,a); if(ok) S.moves?.push(a); return ok }
function doAct(S,a){
  const full=S.crew.length>=TOUR.maxCrew, crewOk=id=>!S.crew.includes(id)&&(!full||S.crew.includes(a.fire));
  if(a.t==='quit'){ if(S.phase==='over') return false; S.phase='over'; S.balls=0; S.quit=true; return true }
  if(a.t==='sell'){ if(!['shop','map','draft','loot','rest'].includes(S.phase)||!S.crew.includes(a.id)) return false; S.crew.splice(S.crew.indexOf(a.id),1); S.cash+=sellPrice(a.id); return true }
  switch(S.phase+':'+a.t){
    case 'draft:hire': if(!S.offer.includes(a.id)||!crewOk(a.id)) return false; hire(S,a.id,a.fire); moveOn(S); return true;
    case 'draft:skip': if(S.why==='start') return false; S.cash+=3; moveOn(S); return true;
    case 'loot:skip': S.cash+=1; moveOn(S); return true;
    case 'loot:take': if(!S.offer[a.i]) return false; addCard(S,S.offer[a.i]); moveOn(S); return true;
    case 'map:node': return enterNode(S,a.l);
    case 'hole:claim': claim(S); return true;
    case 'shop:buycrew': { const c=S.shop.crew.find(c=>c.id===a.id); if(!c||S.cash<c.cost||!crewOk(a.id)) return false; S.cash-=c.cost; hire(S,a.id,a.fire); S.shop.crew=S.shop.crew.filter(x=>x!==c); return true }
    case 'shop:buycard': { const c=S.shop.cards[a.i]; if(!c||S.cash<c.cost) return false; S.cash-=c.cost; addCard(S,c); S.shop.cards.splice(a.i,1); return true }
    case 'shop:buyball': if(S.cash<S.shop.ball||S.balls>=TOUR.maxBalls) return false; S.cash-=S.shop.ball; S.balls++; return true;
    case 'shop:drop': { const cost=dropCost(S); if(S.cash<cost||!dropCard(S,a.u)) return false; S.cash-=cost; S.removals++; return true }
    case 'shop:leave': moveOn(S); return true;
    case 'rest:drink': S.balls=Math.min(TOUR.maxBalls,S.balls+TOUR.drink); moveOn(S); return true;
    case 'rest:tune': if(!upgrade(S,a.u)) return false; moveOn(S); return true;
    case 'event:choose': { const p=EVENTS[S.event].picks[a.i]; if(S.told||!p||(p.ok&&!p.ok(S))) return false; S.told=p.go(S); return true }
    case 'event:leave': if(!S.told) return false; S.told=null; moveOn(S); return true;
  }
  return false;
}
export function replayTour(seed,moves){
  if(typeof seed!=='string'||seed.length>60||!Array.isArray(moves)||moves.length>8000) throw Error('bad run');
  const S=newTour(seed); S.moves=undefined;
  for(const m of moves){ if(S.phase==='over') throw Error('run already over'); if(PLAYS.includes(m.t)) step(S,m,{}); else if(!act(S,m)) throw Error('not allowed: '+m.t) }
  if(S.phase!=='over') throw Error('run not finished'); return S;
}

// Surprises. Each choice runs go(S) and says what happened
const any = (S,f) => { const a=S.bag.filter(f); return a[Math.floor(S.roll*a.length)] }, nameOf = c => CARDS[c.id].name;
export const EVENTS = {
  gator:{name:'The gator',art:'gator',text:'A gator is sitting on somebody\'s wallet.',picks:[
    {t:'Grab the wallet',s:'Win $10, lose a ball',ok:S=>S.balls>1,go:S=>{S.cash+=10;S.balls--;return 'You got the wallet. He got your ball.'}},
    {t:'Back away slowly',s:'Nothing happens',go:()=>'Probably smart.'}]},
  range:{name:'The old pro',art:'pro',text:'An old man watches you swing and sighs. He offers to help.',picks:[
    {t:'Take the lesson',s:'Two random cards get tuned',ok:S=>S.bag.some(c=>!c.up),go:S=>{const a=any(S,c=>!c.up&&c.id!=='yips');a.up=1;const b=any(S,c=>!c.up&&c.id!=='yips');if(b)b.up=1;return `Your ${nameOf(a)}${b?` and ${nameOf(b)} are`:' is'} tuned up.`}},
    {t:'Let him go through your bag',s:'He throws out your weakest card',ok:S=>S.bag.length>8,go:S=>{const order=['yips','choke','half','nudge','chip','slice','iron7','smash'],id=order.find(k=>S.bag.some(c=>c.id===k&&!c.up))||S.bag[0].id;S.bag.splice(S.bag.findIndex(c=>c.id===id),1);return `"Who plays a ${CARDS[id].name} anymore?"`}}]},
  woods:{name:'A bag in the woods',art:'bag',text:'Someone rage quit and left their clubs behind a tree.',picks:[
    {t:'Take the good stuff',s:'A rare card, plus the yips',go:S=>{const c=pick(Object.keys(CARDS).filter(k=>CARDS[k].rare===3),()=>S.roll);addCard(S,{id:c});addCard(S,{id:'yips'});return `You found a ${CARDS[c].name}. Now you know why they quit.`}},
    {t:'Check the pockets',s:'Win $5',go:S=>{S.cash+=5;return 'Five bucks and a pencil.'}}]},
  copier:{name:'The photocopier',art:'copier',text:'There is a working photocopier on the 4th tee. Nobody can explain it.',picks:[
    {t:'Copy your best card',s:'You get another one of your rarest card',go:S=>{const c=[...S.bag].sort((a,b)=>CARDS[b.id].rare-CARDS[a.id].rare||(b.up||0)-(a.up||0)||b.u-a.u)[0];addCard(S,c);return `Now you have two of ${nameOf(c)}. Still warm.`}},
    {t:'Copy your face',s:'Win $4',go:S=>{S.cash+=4;return 'Somebody paid for it. Don\'t ask.'}}]},
  bet:{name:'The big shot',art:'shades',text:'A guy in shades bets he can guess which hand the tee is in.',picks:[
    {t:'Take the bet',s:'Even odds: win $12 or lose $6',ok:S=>S.cash>=6,go:S=>{if(S.roll<.5){S.cash+=12;return 'Wrong hand. Pay up, big shot.'}S.cash-=6;return 'He got it. He always gets it.'}},
    {t:'No thanks',s:'Nothing happens',go:()=>'He looks disappointed.'}]},
  trophy:{name:'The cursed trophy',art:'trophy',text:'It glows. A caddie you don\'t know is holding it out to you.',picks:[
    {t:'Accept it',s:'A random caddie joins. So do the yips',ok:S=>S.crew.length<TOUR.maxCrew,go:S=>{const id=crewOffer(S,1,'trophy')[0];S.crew.push(id);addCard(S,{id:'yips'});return `${CREW[id].name} joins your crew. Your hands won't stop shaking.`}},
    {t:'Sell it',s:'Win $6',go:S=>{S.cash+=6;return 'Somebody else\'s problem now.'}}]},
  goose:{name:'Goose',art:'goose',text:'There is a goose on the cart path. It has seen you.',picks:[
    {t:'Pay the goose',s:'Lose $4',ok:S=>S.cash>=4,go:S=>{S.cash-=4;return 'It counted it twice.'}},
    {t:'Fight the goose',s:'Lose a ball, tune a random club',ok:S=>S.balls>1,go:S=>{S.balls--;const c=any(S,c=>!c.up&&isClub(c));if(c)c.up=1;return c?`You won. Your ${nameOf(c)} will never be the same.`:'You won. At what cost?'}},
    {t:'Wait it out',s:'Lose your birdie streak',go:S=>{S.streak=0;return 'Forty minutes. It watched you the whole time.'}}]},
  cart:{name:'Beverage cart',art:'cart',text:'She remembers your order.',picks:[
    {t:'The usual',s:'Win back 2 balls for $4',ok:S=>S.cash>=4,go:S=>{S.cash-=4;S.balls=Math.min(TOUR.maxBalls,S.balls+2);return 'Suddenly you feel great about your swing.'}},
    {t:'Just a water',s:'Win back 1 ball',go:S=>{S.balls=Math.min(TOUR.maxBalls,S.balls+1);return 'Hydration is a kind of club.'}}]}
};

/* ---------- The house pro: plays the same daily so you have a score to chase ---------- */
const orders = (n,max) => { const out=[]; const go=a=>{ if(a.length) out.push(a); if(a.length<max) for(let i=0;i<n;i++) if(!a.includes(i)) go([...a,i]) }; go([]); return out };
const ORDERS = {};
const ahead = (H,p) => { if(p.zone==='hole') return 0; if(p.zone==='green') return 0; const d=p.miss; return 1.4+1.1*Math.max(0,Math.ceil((d-260)/230))+(COST[p.zone]?.25:0)+(d<25?.2:0) };
// Every way to play this hand, best first. v = about what the hole will be worth
export function ideas(S,max=3){
  const n=Math.min(S.hand.length,7), list=ORDERS[n+'/'+max]??=orders(n,max), out=[];
  for(const o of list){
    const p=plan(S,o.map(i=>S.hand[i].u)); if(!p.ok) continue; const s=S.strokes+(p.free?0:1+(p.wet?1:0)+p.putts), e=p.wet?1.4+1.1*Math.max(0,Math.ceil((Math.abs(S.hole.pin-S.pos)-260)/230)):ahead(S.hole,p), end=s+e;
    const lo=Math.floor(end), base=basePoints(lo,S.hole.par)*(1-(end-lo))+basePoints(lo+1,S.hole.par)*(end-lo), more=e?.5*e:0;
    out.push({u:o.map(i=>S.hand[i].u),p,v:(base+S.flair+p.f+(e?50:0)+1)*Math.max(.5,1+S.multi+p.m+more)*S.xm*p.xm*(p.flips?.9:1)*(p.wet?.4:1)*.5**Math.max(0,end-S.hole.par)});
  }
  return out.sort((a,b)=>b.v-a.v);
}
export function houseScore(key){
  const S=newDaily(key); S.moves=undefined;
  while(S.phase!=='over'){ if(S.phase==='hole'){nextDaily(S);continue} const u=S.hand.find(c=>CARDS[c.id].use&&c.id!=='dance'&&costOf(c)<=Math.max(0,S.focus-2)); if(u&&useCard(S,u.u)) continue; const a=ideas(S,3); play(S,a[0].u,{off:0,sec:10}) }
  return S.points;
}
