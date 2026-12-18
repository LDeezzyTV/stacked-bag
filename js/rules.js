// Stacked Bag: every rule of the game lives in this file. No graphics, no timers.
// Cards play in the order you tap them. Change the numbers here to change how the game plays.

export const VERSION = 3;                          // bump this when a change would make old rounds play out differently
export const HAND = 6, SWAPS = 2, FOCUS = 3;       // cards held, swaps per hole, Focus per shot
export const DAILY = {holes:5, over:4, clock:30};  // holes, strokes over par before you pick up, seconds per shot
export const TOUR = {balls:5, maxBalls:8, maxCrew:5, cash:5, stretch:.03, drink:3, cut:160, grow:1.25};
export const WINDS = [-15,-10,-5,0,5,10,15], COST = {rough:15, sand:30, crater:30, trees:40};
export const FAIR = 20, WILD = 40, AIMS = [-20,-10,0,10,20], CROSS = [-2,-1,-1,0,0,1,1,2];   // fairway half width, where the trees start, how far you can aim off, crosswinds

/* ---------- Cards ----------
   Clubs have yards. Swing cards have do(x), which runs when the card plays. x has:
   add(yards)  mul(times)  multi(amount)  xmulti(times)  flair(points)  and the list of cards already played.
   cost = Focus. n = how many are in a new Tour bag. rare: 1 common, 2 uncommon, 3 rare. once = gone for the rest of the hole. */
const plus = v => v>0?'+'+v:'−'+-v;
export const CARDS = {
  driver:{name:'Driver',yards:250,n:1,art:'wood',rare:1}, wood3:{name:'3 wood',yards:215,n:1,art:'wood',rare:1}, iron2:{name:'2 iron',yards:230,art:'iron',rare:1}, hybrid:{name:'Hybrid',yards:190,art:'wood',rare:1},
  iron5:{name:'5 iron',yards:170,n:1,art:'iron',rare:1}, iron7:{name:'7 iron',yards:145,n:2,art:'iron',rare:1}, iron9:{name:'9 iron',yards:120,n:1,art:'iron',rare:1},
  wedge:{name:'Wedge',yards:90,n:2,art:'wedge',rare:1}, lob:{name:'Lob',yards:60,n:1,art:'wedge',rare:1}, chip:{name:'Chip',yards:30,n:1,art:'wedge',rare:1}, putter:{name:'Putter',yards:10,art:'putter',rare:1},
  banana:{name:'Banana wood',yards:215,art:'banana',rare:2,text:'Counts as a Slice too, so it bends 10 right and scores +0.5 multi.'},
  twin:{name:'Spring iron',yards:170,art:'spring',rare:2,text:'Gives you 2 Charge.'},
  loyal:{name:'Loyal wedge',yards:90,art:'loyal',rare:2,text:'Scores +0.4 multi and comes right back to your hand.'},
  faithful:{name:'Old Faithful',yards:145,art:'faithful',rare:2,text:'Scores +0.2 multi for every time you have ever used it.'},
  glass:{name:'Glass driver',yards:330,art:'glass',rare:3,text:'Scores ×2 multi. One time in four, it shatters.'},
  cannon:{name:'Cannon',yards:400,art:'cannon',rare:3,text:'Scores +1 multi. Good luck stopping it.'},
  finder:{name:'Finder',yards:160,art:'finder',rare:3,text:'Goes exactly to the flag if it is 160 yards away or less, and never left or right.'},

  smash:{name:'Smash',tag:S=>count(S,'barb')?'+60':'+30',cost:1,n:2,art:'smash',rare:1,text:'Adds 30 yards.',do:x=>{const b=x.crew('barb');x.add(b?60:30);if(b)x.multi(.5*b)}},
  choke:{name:'Choke up',tag:'−15',cost:0,n:1,art:'choke',rare:1,text:'Takes off 15 yards.',do:x=>x.add(-15)},
  half:{name:'Half swing',tag:'÷2',cost:0,n:1,art:'half',rare:1,text:'Halves your yards so far.',do:x=>x.mul(.5)},
  top:{name:'Topspin',tag:'+10',cost:0,art:'top',rare:1,text:'Adds 10 yards.',do:x=>x.add(10)},
  back:{name:'Backspin',tag:'−10',cost:0,art:'back',rare:1,text:'Takes off 10 yards.',do:x=>x.add(-10)},
  nudge:{name:'Nudge',tag:'+5',cost:0,n:1,art:'nudge',rare:1,text:'Adds 5 yards.',do:x=>x.add(5)},
  tap:{name:'Soft hands',tag:'−5',cost:0,art:'tap',rare:1,text:'Takes off 5 yards.',do:x=>x.add(-5)},
  slice:{name:'Slice',tag:S=>has(S,'bob')?'+0':'−20',cost:0,n:2,art:'slice',rare:1,text:'Takes off 20 yards, bends 10 right and scores +0.5 multi.',do:x=>{if(!x.crew('bob'))x.add(-20);x.sliced()}},
  hook:{name:'Hook',tag:'+90',cost:0,n:1,art:'hook',rare:1,text:'Bends 10 left. Right after a Slice it also adds 90 yards and scores +1 multi. Any other time it takes off 20.',do:x=>{x.bend(-10);if(x.last&&isSlice(x.last)){x.add(90);x.multi(1)}else x.add(-20)}},
  windup:{name:'Windup',tag:'⚡1',cost:0,art:'windup',rare:1,text:'Gives you 1 Charge. It keeps, even on the next hole, until you Unload it.',do:x=>x.charge++},
  unload:{name:'Unload',tag:'⚡!',cost:1,art:'unload',rare:1,text:'Spends all your Charge. Each one adds 15 yards, and each scores more than the last: +0.3, +0.6, +0.9 and up.',do:x=>{const n=x.charge;x.charge=0;x.spent+=n;if(n){x.add(15*n);x.multi(.15*n*(n+1))}}},
  turbo:{name:'Turbo',tag:'×1.5',cost:1,art:'turbo',rare:1,text:'Multiplies your yards so far by 1.5.',do:x=>x.mul(1.5)},
  ladder:{name:'Ladder',tag:'+10 each',cost:1,art:'ladder',rare:1,text:'Adds 10 yards and scores +0.2 multi for every card before it.',do:x=>{x.add(10*x.played.length);x.multi(.2*x.played.length)}},
  quick:{name:'Fast hands',tag:'◉2',cost:0,art:'quick',rare:2,text:'If you play it first, it gives you 2 Focus for this shot and scores +0.25 multi.',do:x=>{if(x.i===0)x.multi(.25)}},
  waggle:{name:'Waggle',tag:'next ×2',cost:1,art:'waggle',rare:2,text:'The next card counts twice.',do:x=>x.boost++},
  echo:{name:'Echo',tag:'again',cost:1,art:'echo',rare:2,text:'Plays the card before it again.',do:x=>{if(x.last&&x.last.id!=='echo')x.again(x.last)}},
  showboat:{name:'Showboat',tag:'+1 multi',cost:1,art:'showboat',rare:2,text:'Takes off 30 yards and scores +1 multi.',do:x=>{x.add(-30);x.multi(1)}},
  juice:{name:'Juice',tag:'×2 close',cost:1,art:'juice',rare:2,text:'Stop within 10 yards of the flag and score ×2 multi.',do:x=>x.later(p=>{if(p.miss<=10&&(p.zone==='green'||p.zone==='hole'))x.xmulti(2)})},
  skimmer:{name:'Skipping stone',tag:'skips',cost:1,art:'skimmer',rare:2,text:'This shot skips off water. Each skip scores +1 multi.',do:x=>{x.skips++;x.skipPay+=1}},
  aim:{name:'Dead aim',tag:'10 closer',cost:1,art:'finder',rare:2,text:'The ball stops up to 10 yards closer to the flag.',do:x=>x.pull+=10},
  stinger:{name:'Stinger',tag:'steady',cost:1,art:'stinger',rare:2,text:'This shot ignores wind, weather and a bad lie.',do:x=>x.steady=true},
  bank:{name:'Bank shot',tag:'kicks back',cost:0,art:'bank',rare:2,text:'If it sails off either side, it kicks back to the fairway and scores +1.5 multi.',do:x=>x.bank++},
  laser:{name:'Laser sight',tag:'easy swing',cost:1,art:'laser',rare:1,text:'The sweet spots on this swing are twice as big.',do:x=>x.sight++},
  walkoff:{name:'Walk-off',tag:'last',cost:1,art:'walkoff',rare:2,text:'If you play it last, it scores +0.25 multi for every card in the shot.',do:x=>{if(x.i===x.cards.length-1)x.multi(.25*x.cards.length)}},
  hero:{name:'Hero ball',tag:'4+ ×3',cost:1,art:'hero',rare:2,text:'Roll the die. 4 or higher scores ×3 multi. 3 or lower cuts it in half.',odds:['×3 multi','÷2 multi'],brief:['×3','÷2'],do:x=>x.flips++},
  rocket:{name:'Rocket',tag:'×2',cost:2,art:'rocket',rare:3,text:'Doubles your yards so far.',do:x=>x.mul(2)},
  orbit:{name:'Orbit',tag:'×2, laps',cost:2,art:'orbit',rare:3,text:'Doubles your yards so far. Every 500 yards laps the planet for +2 multi, and only the yards left over count.',do:x=>{x.mul(2);x.orbit++}},
  slam:{name:'Grand slam',tag:'×2 multi',cost:3,once:true,art:'slam',rare:3,text:'Scores ×2 multi. Once a hole.',do:x=>x.xmulti(2)},
  gimme:{name:'Gimme',tag:'it counts',cost:2,once:true,art:'gimme',rare:3,text:'Reach the green and it counts as holed. Once a hole.',do:x=>x.gimme=true},
  // Risky or conditional ones. These replaced Nudge, Topspin and Soft hands in anything started since the dice arrived
  dice:{name:'Lucky die',tag:'4+ +50',cost:0,art:'dice',rare:1,text:'Roll the die. 4 or higher adds 50 yards and +0.5 multi. 3 or lower takes off 20 yards.',odds:['+50 yards, +0.5 multi','−20 yards'],brief:['+50','−20'],do:x=>x.roll(()=>{x.add(50);x.multi(.5)},()=>x.add(-20))},
  heat:{name:'Hot hand',tag:S=>S?.hot?'+'+r2(.4*S.hot)+' multi':'+10',cost:0,art:'heat',rare:1,text:'Adds 10 yards, and +0.4 multi for every hole in a row you have made par or better.',do:x=>{x.add(10);x.multi(.4*(x.S.hot||0))}},
  rhythm:{name:'In rhythm',tag:'step down',cost:0,art:'rhythm',rare:2,text:'Hit a shorter club than your last shot for +0.5 multi. Every step down in a row adds another 0.5.',do:x=>{const y=Math.max(0,...x.cards.filter(isClub).map(c=>CARDS[c.id].yards)), n=x.S.lastY&&y<x.S.lastY?(x.S.steps||0)+1:0;x.multi(.5*n)}},
  beach:{name:'Beach ball',tag:'sand ×2',cost:0,art:'beach',rare:2,text:'Out of sand or a crater, it costs you nothing and scores ×2 multi. From anywhere else it takes off 10 yards.',do:x=>{if(x.lie==='sand'||x.lie==='crater'){x.sandy=true;x.xmulti(2)}else x.add(-10)}},
  // Named builds, in Tours started from 'tour3-' on. build = which one it belongs to
  bomb:{name:'Bomb',tag:'+40',cost:1,art:'cannon',rare:2,v3:1,build:'long',text:'Adds 40 yards, and +0.5 multi for every Woods level.',do:x=>{x.add(40);x.multi(.5*(x.S.lv?.wood||0))}},
  gripit:{name:'Grip it',tag:'250+ ×1.5',cost:0,art:'slam',rare:2,v3:1,build:'long',text:'If the shot carries 250 yards or more, it scores ×1.5 multi.',do:x=>x.later(p=>{if(p.carry>=250)x.xmulti(1.5)})},
  prism:{name:'Prism',tag:'×1.25 each',cost:1,art:'laser',rare:2,v3:1,build:'glass',text:'Scores ×1.25 multi for every stamped card in the shot.',do:x=>{const n=x.cards.filter(c=>c.st).length;if(n)x.xmulti(r2(1.25**n))}},
  shards:{name:'Shards',tag:S=>'+'+(S?.shards||0)+' multi',cost:1,art:'glass',rare:3,v3:1,build:'glass',text:'Scores +1 multi for every Glass card that has shattered this run.',do:x=>x.multi(x.S.shards||0)},
  tipjar:{name:'Tip jar',tag:'+$1',cost:0,art:'juice',rare:1,v3:1,build:'gold',text:'Pays $1 when you play it, and scores +0.5 multi if you have $10 or more.',do:x=>{if(x.S.cash>=10)x.multi(.5)}},
  spender:{name:'Big spender',tag:S=>'×'+r2(1.1**Math.floor((S?.cash||0)/5)),cost:1,art:'bank',rare:3,v3:1,build:'gold',text:'Scores ×1.1 multi for every $5 you have.',do:x=>x.xmulti(r2(1.1**Math.floor(x.S.cash/5)))},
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
/* ---------- Club levels and stamps (Tours started from 'tour3-' on) ----------
   A club family's level multiplies every shot hit with that family. A stamp sits on one card in your bag for the rest of the run. */
export const FAMS = {wood:'Woods',iron:'Irons',wedge:'Wedges',putter:'Putter'};
export const famOf = c => { const d=CARDS[c.id]; if(!d.yards) return null; return FAMS[d.art]?d.art:d.yards>=180?'wood':d.yards>=100?'iron':d.yards>=25?'wedge':'putter' };
export const LEVEL = .2, levelCost = (S,f) => 4+2*(S.lv?.[f]||0)+((S.heat||0)>=3?1:0);
export const STAMPS = {gold:{name:'Gold',text:'+$2 every time you play it.',cost:5}, holo:{name:'Holo',text:'+1 multi when you play it.',cost:5}, glass:{name:'Glass',text:'×2 multi. 1 in 5 chance it shatters.',cost:6}, echo:{name:'Echo',text:'Fires twice. Swing cards only.',cost:6}};
export const BUILDS = {long:{name:'Long ball',text:'Level up your Woods and hit it 250+.',crew:['gus']},glass:{name:'Glass cannon',text:'Stamp cards Glass, and cash in when they break.',crew:['crystal']},gold:{name:'Gold rush',text:'Hoard cash. Gold stamps pay you to swing.',crew:['goldie','ben']}};
// Your caddie's emergency club. It only shows up near the green when nothing in your hand is close to the right length
Object.defineProperty(CARDS,'pitch',{enumerable:false,value:{name:'Bump and run',yards:1,art:'wedge',rare:0,text:'Your caddie\'s emergency club. Rolls it up to the flag but never drops in, and the shot scores ×0.5 multi.'}});
export const stampOk = (c,k) => !!c&&!c.st&&!!STAMPS[k]&&!CARDS[c.id].dead&&!CARDS[c.id].use&&!(k==='echo'&&isClub(c));
export const upText = id => { const d=CARDS[id]; return d.art==='wedge'||id==='loyal'?'Never needs a second putt.':id==='finder'?'Reaches 220 yards.':d.yards?'Goes 25 yards further.':d.cost?'Costs 1 less Focus.':'Also scores +0.25 multi.' };

/* ---------- Caddies ----------
   Most of what they do is in HOOKS below, or where the code asks x.crew('name'). tour = only offered on the Tour. */
export const CREW = {
  bob:{name:'Banana Bob',text:'Slices fly straight and lose no yards. Each one you play in a hole scores +0.5 more than the last.',cost:6}, lou:{name:'Lucky Lou',text:'Every Slice scores +1 multi instead of +0.5.',cost:6},
  vic:{name:'Vulture Vic',text:'Each Slice in your bag scores +0.3 multi every hole.',cost:6,tour:true}, dale:{name:'Double Dale',text:'Once a hole, play two clubs in one shot.',cost:8},
  skip:{name:'Skipper',text:'Every shot skips off water. Each skip scores +0.5 multi.',cost:7}, juan:{name:'One-Putt Juan',text:'You never need a second putt.',cost:8},
  wendy:{name:'Windy Wendy',text:'The wind is always at your back, and never blows sideways.',cost:5}, barb:{name:'Big Barb',text:'Smash adds 60 yards and scores +0.5 multi.',cost:5},
  molly:{name:'Mulligan Molly',text:'Your first lost ball each hole is free.',cost:6}, pat:{name:'Pushy Pat',text:'3 extra swaps every hole. Each one you don\'t use scores +0.15 multi.',cost:7},
  carl:{name:'Copycat Carl',text:'The first swing card in every shot counts twice and scores +0.25 multi.',cost:8}, eddie:{name:'Encore Eddie',text:'The last card in every shot counts twice.',cost:8},
  meg:{name:'Magnet Meg',text:'Stop within 5 yards of the flag and it drops in.',cost:8}, ike:{name:'Iron Ike',text:'Every iron goes 40 yards further and scores +0.4 multi.',cost:5},
  sandy:{name:'Sandy',text:'Sand and craters cost you nothing. Landing in one scores +1 multi, and so does hitting out.',cost:6}, bert:{name:'Early Bert',text:'Tee shots go 60 yards further and score +0.25 multi.',cost:7},
  pete:{name:'Pockets Pete',text:'You hold one extra card.',cost:8}, gus:{name:'Grip-It Gus',text:'Your Driver goes 375 yards and scores +0.5 multi.',cost:6},
  tina:{name:'Tinker Tina',text:'You get 2 extra Focus every shot and hold one extra card.',cost:9}, zoe:{name:'Zen Zoe',text:'Focus you don\'t use carries over, up to 6, and scores +0.1 multi each.',cost:7},
  moe:{name:'Purist Moe',text:'A club with no swing cards flies 25% further and scores +0.75 multi.',cost:7}, connie:{name:'Combo Connie',text:'Shots with 4 or more cards score ×1.35 multi.',cost:9},
  chuck:{name:'Charged-Up Chuck',text:'Get 2 free Charge at the start of every hole.',cost:7}, dee:{name:'Daredevil Dee',text:'Stop within 10 yards of water, sand or a crater and score +1 multi.',cost:6},
  woody:{name:'Backwoods Woody',text:'Rough and trees cost you nothing, and shots from them score +1 multi.',cost:6}, stella:{name:'Steady Stella',text:'Your sweet spots are 60% bigger.',cost:7},
  carla:{name:'Chaos Carla',text:'Anything but a perfect swing can cause a mishap, and every mishap scores +1.5 multi.',cost:6}, lonnie:{name:'Long-Shot Lonnie',text:'Holing out from off the green scores ×2 multi.',cost:8}, shelly:{name:'Showboat Shelly',text:'Every hole scores +1 multi.',cost:5},
  norma:{name:'Stormy Norma',text:'Holes with wild weather score ×1.5 multi.',cost:7}, penny:{name:'Penny Wedge',text:'Every wedge you play scores 100 flair and +0.25 multi.',cost:5},
  fay:{name:'Full-Send Fay',text:'Every 100 yards a shot carries scores +0.2 multi.',cost:7}, rusty:{name:'Rusty',text:'Every once-a-hole card you use scores +1 multi.',cost:6},
  tim:{name:'Tiny Tim',text:'With 12 cards or fewer in your bag, every hole scores ×2 multi.',cost:8,tour:true}, hal:{name:'Hoarder Hal',text:'Every card in your bag scores +0.06 multi each hole.',cost:6,tour:true},
  sal:{name:'Snowball Sal',text:'Scores +0.2 multi for every hole you have finished.',cost:8,tour:true}, hank:{name:'Heater Hank',text:'Your birdie streak scores triple, and pars keep it alive.',cost:6,tour:true},
  cathy:{name:'Cash Cathy',text:'Every birdie or better pays $4 more.',cost:5,tour:true}, ben:{name:'Banker Ben',text:'Every $2 you are holding scores +0.1 multi.',cost:7,tour:true},
  mabel:{name:'Medic Mabel',text:'Beat the cut by double and win back a ball.',cost:7,tour:true},
  goldie:{name:'Goldie',text:'Every Gold card you play scores ×1.2 multi.',cost:6,tour:true,stamps:true}, crystal:{name:'Crystal',text:'Glass cards never shatter and score ×2.5 instead of ×2.',cost:9,tour:true,stamps:true},
  holly:{name:'Holly',text:'Every Holo card in your bag scores +0.25 multi on every shot.',cost:7,tour:true,stamps:true}, ray:{name:'Rerun Ray',text:'Echo cards fire three times instead of twice.',cost:7,tour:true,stamps:true}, uma:{name:'Understudy Uma',text:'Copies the caddie hired just before her.',cost:9,tour:true}
};
// end(x): before the ball lands. land(x,p): once we know where it stopped. hole(S,add,times): when the hole is scored.
const HOOKS = {
  bert:{end:x=>{if(x.S.pos===0){x.add(60,'Bert');x.multi(.25)}}}, moe:{end:x=>{if(x.cards.length===1){x.mul(1.25,'Moe');x.multi(.75)}}}, connie:{land:x=>{if(x.cards.length>=4)x.xmulti(1.35)}},
  dee:{land:(x,p)=>{if(!p.wet&&close(x.H,p.to,10).some(Boolean))x.multi(1);else return false}}, lonnie:{land:(x,p)=>{if(p.zone==='hole')x.xmulti(2);else return false}},
  fay:{land:(x,p)=>x.multi(.2*Math.floor(p.carry/100))}, sandy:{land:(x,p)=>{const n=[x.lie,p.zone].filter(z=>z==='sand'||z==='crater').length;if(n)x.multi(n);else return false}}, woody:{land:x=>{if(x.lie==='rough'||x.lie==='trees')x.multi(1);else return false}}, zoe:{land:(x,p)=>{if(p.left>0)x.multi(.1*Math.min(6,p.left));else return false}},
  shelly:{hole:(S,add)=>add(1)}, norma:{hole:(S,add,times)=>WEATHER[S.hole.weather].wild&&times(1.5)}, vic:{hole:(S,add)=>add(.3*S.bag.filter(isSlice).length)}, tim:{hole:(S,add,times)=>S.bag.length<=12&&times(2)},
  hal:{hole:(S,add)=>add(.06*S.bag.length)}, holly:{end:x=>{const n=(x.S.bag||[]).filter(c=>c.st==='holo').length;if(n)x.multi(.25*n);else return false}}, sal:{hole:(S,add)=>add(.2*S.done)}, ben:{hole:(S,add)=>add(.1*Math.floor(S.cash/2))}, pat:{hole:(S,add)=>add(.15*S.swaps)}
};
// Who is really working: Uma turns into whoever stands before her
export const crewOf = S => S.crew.map((id,i)=>{ let k=i; while(S.crew[k]==='uma'&&k>0) k--; return id==='uma'?(S.crew[k]==='uma'?null:S.crew[k]):id }).filter(Boolean);
export const count = (S,id) => S?.crew?crewOf(S).filter(x=>x===id).length:0;
export const has = (S,id) => count(S,id)>0;

/* ---------- Trick shots: named combos with their own bonus ---------- */
export const TRICKS = {
  snake:{name:'The Snake',text:'Play a Slice, then a Hook right after it.',m:1,t:(x)=>x.ids.some((id,i)=>id==='hook'&&i&&isSlice({id:x.ids[i-1]}))},
  dip:{name:'Double dip',text:'Play the same swing card twice in a row.',m:0.5,t:x=>x.ids.some((id,i)=>i&&id===x.ids[i-1]&&!CARDS[id].yards)},
  power:{name:'Power play',text:'Play Smash, then Turbo or Rocket right after it.',m:0.75,t:x=>x.ids.some((id,i)=>i&&(id==='turbo'||id==='rocket')&&x.ids[i-1]==='smash')},
  butter:{name:'Like butter',text:'Finish with Backspin or Soft hands and stop within 5 yards.',m:1,t:(x,p)=>['back','tap'].includes(x.ids.at(-1))&&p.miss<=5&&!p.wet},
  curtain:{name:'Curtain call',text:'Play Showboat, then finish with Walk-off.',m:1.5,t:x=>x.ids.at(-1)==='walkoff'&&x.ids.at(-2)==='showboat'},
  stairs:{name:'Staircase',text:'Three plus cards in a row, each bigger than the last.',m:2,t:x=>{let n=0,l=0;for(const [v] of x.adds){if(v>l){n++}else n=v>0?1:0;l=v>0?v:0;if(n>=3)return true}return false}},
  yoyo:{name:'Yo-yo',text:'Your yards go up, then down, then up again.',m:0.75,t:x=>{const d=x.adds.map(a=>Math.sign(a[0]));return d.some((v,i)=>v>0&&d.slice(i+1).some((w,j)=>w<0&&d.slice(i+j+2).includes(1)))}},
  house:{name:'Full house',text:'Play 5 or more cards in one shot.',m:2,t:x=>x.cards.length>=5},
  allin:{name:'All in',text:'Spend 4 or more Focus on one shot.',m:1,t:x=>x.paid>=4},
  dump:{name:'Blackout',text:'Unload 4 or more Charge at once.',m:1.5,t:x=>x.spent>=4},
  naked:{name:'Naked club',text:'One club, no help, and you stop within 5 yards.',m:0.5,t:(x,p)=>x.cards.length===1&&p.miss<=5},
  needle:{name:'The Needle',text:'Stop exactly on the flag.',m:1,t:(x,p)=>p.raw===0},
  thread:{name:'Threading it',text:'Stop with trouble within 10 yards on both sides of you.',m:1.5,t:(x,p)=>{if(p.zone==='hole'||TROUBLE[p.zone])return false;const c=close(x.H,p.to,10);return c[0]&&c[1]||c[2]&&c[3]}},
  escape:{name:'Houdini',text:'From sand, trees or a crater to within 10 yards.',m:1,t:(x,p)=>COST[x.lie]>15&&p.miss<=10},
  water:{name:'Walk on water',text:'Skip off the water and stay dry.',m:0.5,t:(x,p)=>p.skipped>0&&!p.wet},
  sink:{name:'Skip and sink',text:'Skip off the water and reach the green.',m:1,t:(x,p)=>p.skipped>0&&(p.zone==='green'||p.zone==='hole')},
  moon:{name:'Moonshot',text:'Carry 500 yards or more.',m:0.5,t:(x,p)=>p.carry>=500},
  lap:{name:'Frequent flyer',text:'Lap the planet.',m:2,t:(x,p)=>p.laps>0},
  struck:{name:'Lightning rod',text:'Play the charged card and reach the green.',m:1,t:(x,p)=>x.struck&&(p.zone==='green'||p.zone==='hole')},
  boomerang:{name:'Boomerang',text:'Reach the green from behind the flag.',m:0.5,t:(x,p)=>p.dir<0&&(p.zone==='green'||p.zone==='hole')},
  bent:{name:'Shot shaper',text:'Aim away from the flag and bend it back onto the green.',m:0.5,t:(x,p)=>x.aim&&x.aim+x.curve===0&&(p.zone==='green'||p.zone==='hole')},
  path:{name:'Cart path',text:'Bounce off the cart path and stay dry.',m:0.5,t:(x,p)=>p.kicked&&!p.banked},
  oops:{name:'Meant to do that',text:'Have a mishap and still reach the green.',m:2,t:(x,p)=>!!p.oops&&(p.zone==='green'||p.zone==='hole')},
  ace:{name:'Ace',text:'A hole in one.',m:4,t:(x,p)=>p.zone==='hole'&&x.S.strokes===0}
};
// How rare the shot was. need = multi the shot earned, flair = points it pays
export const TIERS = [{name:'Safe',need:0,flair:0},{name:'Tidy',need:.5,flair:20},{name:'Slick',need:1.25,flair:60},{name:'Filthy',need:2.5,flair:200},{name:'Unhinged',need:4.5,flair:600},{name:'One in a million',need:8,flair:2000}];

// Weather changes the rules of one hole
export const WEATHER = {
  clear:{name:'Clear',text:'No tricks. Just golf.'},
  rain:{name:'Rain',text:'Shots lose 10 yards and the grip is slippery, but one putt within 10.',swing:{pure:.72},wild:true},
  snow:{name:'Snow',text:'Water is frozen, so balls slide 40 yards across it. The needle slides too.',swing:{slide:1},wild:true},
  storm:{name:'Thunderstorm',text:'Lightning charges one card every shot so it counts twice. It also blinds you mid-swing.',swing:{blink:1},wild:true},
  meteor:{name:'Meteor shower',text:'A meteor lands after every shot and leaves a crater. The needle speeds up.',swing:{pass:.82},wild:true},
  heat:{name:'Heat wave',text:'Shots fly 10% further. The sweet spot shimmers around.',swing:{wander:.5},wild:true},
  fog:{name:'Fog',text:'You can\'t see where the ball will land. Do the math.',swing:{hide:1},wild:true},
  gale:{name:'Gale',text:'The wind is twice as strong, and it pushes the sweet spot around.',swing:{wander:1},wild:true},
  moon:{name:'Low gravity',text:'Every club goes half as far again. The needle floats.',swing:{pass:1.25,pure:.7},wild:true},
  aurora:{name:'Northern lights',text:'The first swing card in every shot counts twice.',wild:true},
  eclipse:{name:'Eclipse',text:'Cards that add yards take them off, and the other way around. Left is right, too.',swing:{flip:1},wild:true},
  quake:{name:'Earthquake',text:'The flag moves after every shot, and the ground shakes while you swing.',swing:{shake:1},wild:true}
};
export const WORLDS = {
  meadow:{name:'Clover Links',edge:['trees','trees','water','out'],weather:['clear','rain','storm','gale','quake','meteor']}, desert:{name:'Red Mesa',edge:['trees','out','trees'],weather:['heat','heat','gale','eclipse','quake','clear']},
  alpine:{name:'Frostpine',edge:['trees','trees','water'],weather:['snow','snow','aurora','fog','clear']}, coast:{name:'Gull Point',edge:['water','water','out','trees'],weather:['rain','storm','gale','clear','heat']},
  autumn:{name:'Amber Hollow',edge:['trees','trees','water'],weather:['fog','fog','gale','clear','eclipse','rain']}, volcano:{name:'Mount Shank',edge:['water','out','trees'],weather:['meteor','meteor','quake','heat','eclipse']},
  sakura:{name:'Blossom Park',edge:['trees','water','out'],weather:['clear','rain','aurora','gale','storm']}, moon:{name:'Tranquility Greens',edge:['out','trees','water'],weather:['moon','moon','meteor']}
};
// The last hole of each Tour course has one of these on top
export const BOSSES = {
  noswap:{name:'The Purist',text:'No swaps on this hole.'}, island:{name:'The Moat',text:'Water on both sides of the green.'}, thick:{name:'The Jungle',text:'Rough, sand and trees cost double.'},
  tiny:{name:'The Stamp',text:'The green is tiny.'}, short:{name:'The Pickpocket',text:'You hold two fewer cards.'}, tired:{name:'The Marathon',text:'You get 1 less Focus every shot.'}, long:{name:'The Monster',text:'This hole is a third longer.'}
};

/* ---------- What can go wrong on a bad swing ----------
   y = yards further or shorter, s = yards further offline, focus = Focus lost on your next shot */
export const TROUBLE = {water:1,out:1,sand:1,crater:1,trees:1};
export const MISHAPS = {
  goose:{name:'You hit a goose',text:'It is fine. It is also furious.',y:-30}, branch:{name:'Off a branch',text:'It rattled around up there for a while.',y:-20,s:10,in:['meadow','alpine','autumn','sakura']},
  fan:{name:'You hit a fan',text:'He wants you to sign the bruise.',y:-15,s:-5}, sprinkler:{name:'Sprinklers!',text:'You are soaked. 1 less Focus next shot.',focus:1,in:['meadow','coast','sakura','autumn']},
  sign:{name:'Off the yardage sign',text:'It kicked hard to the side.',s:15}, divot:{name:'All divot',text:'Most of that was dirt.',y:-40}, cart:{name:'You dented a cart',text:'It took a long bounce down the path.',y:40},
  gopher:{name:'Gopher!',text:'He moved your ball and he is not sorry.',y:-20,s:5,in:['meadow','sakura','autumn','coast']}, lucky:{name:'Lucky bounce',text:'Do not tell anyone about that one.',luck:1},
  cactus:{name:'Cactus',text:'Getting it out took a while. 1 less Focus next shot.',y:-15,focus:1,in:['desert']}, snake:{name:'That was not a stick',text:'You swung in a hurry.',y:-25,s:10,in:['desert']},
  bank:{name:'Plugged in a snowbank',text:'You had to dig. 1 less Focus next shot.',y:-20,focus:1,in:['alpine']}, yeti:{name:'Something threw it back',text:'Nobody saw what.',y:-45,in:['alpine']},
  gull:{name:'A gull took it',text:'It got bored and dropped it.',y:-35,s:10,in:['coast']}, vent:{name:'Steam vent',text:'It launched your ball.',y:50,in:['volcano']}, rock:{name:'Off a lava rock',text:'Wild bounce.',y:20,s:15,in:['volcano']},
  alien:{name:'Something moved it',text:'There are tiny footprints.',s:20,in:['moon']}, dust:{name:'Moon dust',text:'You can\'t see. 1 less Focus next shot.',focus:1,in:['moon']}
};
export const levelOf = off => ({0:0,5:1,10:2,20:3})[Math.abs(off)];
// How far offline a bad tap sends it: longer shots miss bigger
export const sideMiss = (d,carry,touch) => Math.sign(d)*five([0,5,15,35][Math.abs(d)]*(carry>=180?1:carry>=80||touch?.7:.4));
// Touch shots: near the green you get the right club now, so the swing itself asks more of you
export const touchy = S => !!S.short&&S.shots>0&&toFlag(S)<=100;
// Everything the app needs to draw the two swing meters for this shot
export function swingOf(S,us){
  const p=plan(S,us), W=WEATHER[S.hole.weather].swing||{}, n=us.length-1, big=p.clean>=200, easy=(1+.6*count(S,'stella'))*(1+p.sight), k=(W.pure||1)*easy, w=crossNow(S);
  return {...W, pure:Math.min(.14,Math.max(.022,(big?.042:touchy(S)?.036:p.clean<=80?.06:.05)-.003*n)*k), pass:Math.max(560,((big?800:touchy(S)?790:930)-38*n)*(W.pass||1)), cross:w, mid:.5+w*(S.hole.weather==='gale'?.07:.05)};
}

/* ---------- Seeded dice: the same seed always gives the same hole, cards and wind ---------- */
const hash = s => { let h=1779033703^s.length; for(const c of s){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19} return h>>>0 };
export const dice = seed => { let a=hash(String(seed)); for(let i=0;i<3;i++) a=Math.imul(a^a>>>15,2246822519)>>>0; return () => { a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 } };
export const shuffle = (a,r) => { for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a };
const pick = (a,r) => a[Math.floor(r()*a.length)], five = v => Math.round(v/5)*5, at = (a,i) => a[Math.min(i,a.length-1)], r2 = v => Math.round(v*100)/100;
const roll = (S,salt) => dice(S.dealSeed+(S.salt||'')+'-roll'+S.turns+'-'+S.shots+'-'+salt)();

/* ---------- Holes ---------- */
/* A hole runs away from you. y is yards up the hole, s is yards to the side: left is minus, right is plus.
   haz = {t, a, b, c, w}: from a to b yards, centred c to the side, w wide each way. */
const root = (a,b) => Math.sqrt(a*a+b*b);
export function genHole(r,par,{stretch=1,boss=null,world='meadow',weather='clear',tight=false}={}){
  const R=(a,b)=>a+5*Math.floor(r()*((b-a)/5+1)), haz=[], add=(t,a,l,c,w)=>haz.push({t,a:five(a),b:five(a)+l,c,w}), wet=k=>r()<k?'water':'sand';
  if(boss==='long') stretch*=1.33;
  const pin=five(R(...{3:[140,205],4:[345,440],5:[490,575]}[par])*stretch), g=boss==='tiny'?5:tight?R(5,10):R(10,20), gw=Math.max(13,Math.round(g*1.5)), gs=R(-15,15), ps=gs+pick(gw>=20?[-10,-5,0,5,10]:[-5,0,5],r), A=pin-g, B=pin+g;
  let guard=A-5;
  if(boss==='island'){ guard=A-35; add('water',guard,30,gs,46); add('water',B+5,30,gs,46) }
  else{
    if(r()<(tight?1:.75)){ const l=R(15,25), t=wet(tight?.6:.4); guard=A-5-l; add(t,guard,l,gs+R(-5,5),t==='water'?R(26,42):R(18,28)) }
    if(r()<(tight?.8:.45)){ const t=wet(tight?.6:.4); add(t,B+5,R(15,25),gs+R(-10,10),t==='water'?R(26,42):R(18,28)) }
  }
  // Across the hole. Some you have to carry, some you can aim around
  const across=(y,l)=>{ const t=wet(.7), full=r()<.5; add(t,y,l,full?0:R(-15,15),full?(t==='water'?R(40,46):28):R(14,20)) };
  if(pin<300){ if(r()<.6||weather==='snow'||tight) across(Math.min(pin*.45,guard-(tight?45:60)),R(25,40)) }
  else for(let y=R(tight?175:215,245);y<guard-60;y+=tight?R(110,170):R(180,240)) across(y,R(20,tight?40:30));
  // Down the sides
  const free=(a,b,c,w)=>!haz.some(h=>h.b>=a-4&&h.a<=b+4&&Math.abs(h.c-c)<h.w+w+3), beside=(t,a,l,c,w)=>{ a=five(a); if(free(a,a+l,c,w)) add(t,a,l,c,w) };
  if(boss!=='island') for(const q of r()<.5?[-1,1]:[1,-1]) if(r()<(tight?.85:.55)) beside(wet(.3),pin-R(5,15),R(20,25),gs+q*(gw+R(10,15)),R(7,10));
  for(let y=pin<300?R(60,90):R(150,190);y<guard-30;y+=R(70,130)) if(r()<(tight?.75:.55)){ const q=r()<.5?-1:1; beside(wet(.45),y,R(25,40),q*R(24,34),R(9,14)) }
  haz.sort((x,y)=>x.a-y.a);
  const edge=WORLDS[world].edge, L=pick(edge,r), E=r()<.75?pick(edge.filter(x=>x!==L).concat('trees'),r):L, path=par>3&&r()<.5?(r()<.5?-1:1):0;
  return {par,pin,g,gw,gs,ps,green:[A,B],haz,edge:[L,E],path,rough:pin<300?five(pin*.35):R(110,160),oob:B+(tight?45:60),boss,world,weather,bend:(r()*2-1),look:r()};
}
const inside = (h,y,s) => { const m=(h.a+h.b)/2, v=(y-m)/((h.b-h.a)/2+.5), u=(s-h.c)/h.w; return v*v+u*u<=1 };
export function zoneAt(H,y,s=0){
  if(root(y-H.pin,s-H.ps)<1.5) return 'hole'; if(Math.abs(y)<3&&Math.abs(s)<5) return 'tee'; if(y>H.oob||y<-5) return 'out';
  const v=(y-H.pin)/(H.g+.5), u=(s-H.gs)/(H.gw+.5); if(v*v+u*u<=1) return 'green';
  for(const h of H.haz) if(inside(h,y,s)) return h.t;
  const e=Math.abs(s); if(e>WILD){ const k=H.edge[s<0?0:1]; return k==='trees'&&e>70?'out':k }
  if(H.path&&s*H.path>=25&&s*H.path<=34&&y>40&&y<H.green[0]-25) return 'path';
  return e<=FAIR&&y>=H.rough&&y<H.green[0]?'fairway':'rough';
}
// Is there trouble within d yards? Answers for short, long, left and right
const close = (H,[y,s],d) => [[-1,0],[1,0],[0,-1],[0,1]].map(([a,b])=>{ for(let k=5;k<=d;k+=5) if(TROUBLE[zoneAt(H,y+a*k,s+b*k)]) return true; return false });
// Who gets you out of this lie for free
export const easyLie = (S,lie) => (lie==='sand'||lie==='crater')&&has(S,'sandy')?'sandy':(lie==='rough'||lie==='trees')&&has(S,'woody')?'woody':null;
export const here = S => [S.pos,S.side];
// Yards from the ball to the flag, to the nearest 5
export const toFlag = S => Math.max(5,five(root(S.hole.pin-S.pos,S.hole.ps-S.side)));

/* ---------- Dealing ---------- */
export const windNow = S => { const w=at(S.winds,S.shots)*(S.hole.weather==='gale'?2:1); return has(S,'wendy')?Math.abs(w):w };
export const crossNow = S => has(S,'wendy')?0:at(S.cross,S.shots);
const KIND = c => isClub(c)?0:CARDS[c.id].use?2:CARDS[c.id].dead?3:1, ORDER = Object.keys(CARDS);
const sortHand = h => h.sort((a,b)=>KIND(a)-KIND(b)||(KIND(a)?ORDER.indexOf(a.id)-ORDER.indexOf(b.id):clubYards(b)-clubYards(a))||a.u-b.u);
const clubYards = c => CARDS[c.id].yards;

// Set up the hole in S.hole: shuffle the bag, deal a hand, set the wind
export function teeUp(S,seed,bag){
  const r=dice(seed+'-deal');
  S.winds=Array.from({length:16},()=>pick(WINDS,r)); S.cross=Array.from({length:16},()=>pick(CROSS,r)); S.rolls=Array.from({length:24},()=>r()); S.dealSeed=seed;
  Object.assign(S,{phase:'play',deck:shuffle(bag.map(c=>({...c})),r),pile:[],burnt:[],hand:[],sel:[],aim:0,pos:0,side:0,dazed:0,slices:0,strokes:0,shots:0,used:{},log:[],msg:null,fresh:[],gaveUp:false,result:null,turns:0,
    flair:0,multi:0,xm:1,charge:(S.charge||0)+2*count(S,'chuck'),focus:0,saved:0});
  S.on=S.perk||null; S.perk=null; S.spun=null; S.lastY=S.steps=0;
  S.swaps=S.hole.boss==='noswap'?0:Math.max(0,SWAPS+3*count(S,'pat')+(S.on==='swaps'?3:0)-((S.heat||0)>=5?1:0)); S.held=Math.max(3,HAND+count(S,'pete')+count(S,'tina')-(S.hole.boss==='short'?2:0)); fillFocus(S); deal(S);
}
const fillFocus = S => { S.focus=Math.max(1,FOCUS+2*count(S,'tina')-(S.hole.boss==='tired'?1:0)-S.dazed)+S.saved+(S.on==='focus'?1:0); S.dazed=0 };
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
  shortGame(S); offerPitch(S); sortHand(S.hand); charge(S);
}
/* Holding nothing but clubs that are too long is bad luck, not difficulty. So your caddie trades the longest club in your hand for
   whichever one left in your bag fits best. Rounds that started before this rule came in don't get it. */
/* Dice and the prize wheel start with the December 19 daily too, and with Tours whose seed starts with tour2. Rounds from before that don't change */
const DAY1 = '2026-12-18', fresh = key => key>=SHORT.day||key<DAY1;
export const NEW = ['dice','heat','rhythm','beach'], GONE = ['nudge','top','tap'];
const pool = S => Object.keys(CARDS).filter(k=>!(S.luck?GONE:NEW).includes(k)&&(!CARDS[k].v3||S.stamps));
const SHORT = {day:'2026-12-19',run:1797621520661}, CLOSE = 100, OVER = DAILY.over;
const lieCost = S => { const z=zoneAt(S.hole,...here(S)); return easyLie(S,z)||S.on==='rough'?0:(COST[z]||0)*(S.hole.boss==='thick'?2:1) };
function shortGame(S){
  if(!S.short||toFlag(S)>200) return; const want=toFlag(S)+lieCost(S), off=c=>Math.abs(yardsOf(S,c).v-want), mine=S.hand.filter(isClub); if(!mine.length||mine.some(c=>toFlag(S)<=CLOSE?off(c)<=10:yardsOf(S,c).v<=want+15)) return;
  let best=null; for(const from of [S.deck,S.pile]) for(const c of from) if(isClub(c)&&(!best||off(c)<off(best.c))) best={c,from}; if(!best||off(best.c)>=Math.min(...mine.map(off))) return;
  const out=mine.sort((a,b)=>yardsOf(S,b).v-yardsOf(S,a).v||a.u-b.u)[0]; best.from.splice(best.from.indexOf(best.c),1); lift(S,out.u); S.pile.push(out); S.hand.push(best.c); S.fresh=S.fresh.filter(u=>u!==out.u).concat(best.c.u);
}
/* Still nothing close? From 100 yards in, the caddie hands you a Bump and run. Tours from tour3 and dailies from December 20 */
const pitchOn = S => !!S.short&&(!!S.stamps||S.mode!=='tour'&&String(S.key)>='2026-12-20');
function offerPitch(S){
  const i=S.hand.findIndex(c=>c.id==='pitch'); if(i>=0) S.hand.splice(i,1);
  if(!pitchOn(S)||toFlag(S)>CLOSE) return; const want=toFlag(S)+lieCost(S);
  if(S.hand.some(c=>isClub(c)&&Math.abs(yardsOf(S,c).v-want)<=15)) return; S.hand.push({id:'pitch',u:9000+S.shots}); S.fresh.push(9000+S.shots);
}
/* Or take a stroke and back up, to where a clean swing with your shortest club finds the green. Not the hole: it's a way out, not a gift. */
export function backSpot(S){
  if(!S.short||S.phase!=='play'||!S.shots||toFlag(S)>CLOSE||S.strokes+2>S.hole.par+OVER) return null; const H=S.hole, club=S.hand.filter(isClub).sort((a,b)=>yardsOf(S,a).v-yardsOf(S,b).v||a.u-b.u)[0]; if(!club) return null;
  let best=null; for(let y=H.green[0]-5;y>=0;y-=5){ if(zoneAt(H,y,0)!=='fairway') continue; const T={...S,pos:y,side:0}; if(toFlag(T)<=toFlag(S)) continue; if(toFlag(T)>270) break; const p=plan(T,[club.u],{aim:0}); const off=Math.abs(p.miss-10); if(p.ok&&p.zone==='green'&&p.miss>=5&&(!best||off<best.off)) best={at:[y,0],off,yards:toFlag(T),club:club.id} }
  return best;
}
export function backUp(S){ const b=backSpot(S); if(!b) return false; S.moves?.push({t:'back'}); [S.pos,S.side]=b.at; S.strokes++; S.aim=0; S.sel=[]; S.fresh=[]; S.backs=(S.backs||0)+1; return true }
function more(S,n){ S.fresh=[]; S.sel=[]; for(let i=0;i<n&&S.hand.length<9;i++){ const c=drawCard(S); if(!c) break; S.hand.push(c); S.fresh.push(c.u) } sortHand(S.hand) }
const cardsOf = (S,us) => us.map(u=>S.hand.find(c=>c.u===u)).filter(Boolean);
const lift = (S,u) => S.hand.splice(S.hand.findIndex(c=>c.u===u),1)[0];
export function swap(S,us){
  if(!S.swaps||!us.length||S.phase!=='play'||cardsOf(S,us).some(c=>CARDS[c.id].dead)) return false;
  S.swaps--; S.moves?.push({t:'swap',u:[...us]}); for(const u of us){ const c=lift(S,u); if(c.id!=='pitch') S.pile.push(c) } const n=S.held; S.held=Math.max(n,S.hand.length+us.length); deal(S); S.held=n; return true;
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
  const d=CARDS[c.id], by=[], H=S?.hole, live=S?.phase==='play'; let v=d.yards;
  if(c.id==='pitch') v=live?toFlag(S):0; else if(c.id==='finder') v=live?Math.min(c.up?220:160,toFlag(S)):c.up?220:160; else if(c.up&&d.art!=='wedge'&&c.id!=='loyal') v+=25;
  if((d.art==='iron'||c.id==='twin')&&has(S,'ike')){v+=40*count(S,'ike');by.push('ike')} if(c.id==='driver'&&has(S,'gus')){v=375+(c.up?25:0);by.push('gus')}
  if(live&&H.weather==='moon'&&c.id!=='finder'&&c.id!=='pitch'){v=five(v*1.5);by.push('weather')}
  return {v,by};
}
export const changed = (S,c) => isClub(c)?yardsOf(S,c).by.length>0:(isSlice(c)&&has(S,'bob'))||(c.id==='smash'&&has(S,'barb'));
/* Work out a shot without playing it. us = the cards in order. The swing: aim = yards left or right of the flag you point it,
   off = yards long or short, dir = how badly you pushed it left or right (-3 to 3). real = the coin flips and mishaps count */
export function plan(S,us,{off=0,dir=0,aim=S.aim||0,force}={},real=false){
  const H=S.hole, wx=H.weather, cards=cardsOf(S,us), clubs=cards.filter(isClub), two=has(S,'dale')&&!S.used.dale;
  if(!cards.length) return {ok:false,why:''};
  const odd=cards.find(c=>CARDS[c.id].use||CARDS[c.id].dead); if(odd) return {ok:false,use:CARDS[odd.id].use&&cards.length===1,why:CARDS[odd.id].dead?'The yips can\'t be played.':cards.length===1?'':CARDS[odd.id].name+' gets used on its own.'};
  let left=S.focus; for(const [i,c] of cards.entries()){ left-=costOf(c); if(left<0) return {ok:false,why:'Not enough Focus for that.',left}; if(c.id==='quick'&&i===0) left+=2 }
  if(!clubs.length) return {ok:false,why:'Add a club to hit, or swap these.',left};
  if(clubs.length>(two?2:1)) return {ok:false,why:(two?'Two clubs at most.':'One club per shot.')+' Drop one, or swap these.',left};
  const by=new Set(), parts=[], lie=zoneAt(H,S.pos,S.side), laters=[];
  const x={S,H,cards,ids:cards.map(c=>c.id),i:0,y:0,m:0,xm:1,f:0,adds:[],played:[],last:null,boost:0,charge:S.charge,spent:0,skips:0,skipPay:0,pull:0,flips:0,orbit:0,bank:0,sight:0,curve:0,slices:S.slices||0,from:[],src:'',aim,steady:false,gimme:false,sandy:false,dice:[],rolls:0,lie,paid:cards.reduce((a,c)=>a+costOf(c),0),struck:false,
    crew:id=>{const n=count(S,id);if(n)by.add(id);return n}, add(v,n){ if(wx==='eclipse'&&!n&&!x.steady){v=-v;by.add('weather')} x.y+=v; if(!n||n!=='quiet') parts.push({v,n:n||CARDS[x.now.id].name,k:'add'}); if(!n) x.adds.push([v]) },
    mul(v,n){x.y*=v;parts.push({v,n:n||CARDS[x.now.id].name,k:'mul'})}, multi(v,n){x.m+=v;x.why(v,n)}, xmulti(v,n){x.xm*=v;x.why(v,n,'x')}, why(v,n,k){if(v)x.from.push([n||x.src||'',v,k])}, flair:v=>x.f+=v, later:f=>laters.push(f), sliced(){const b=x.crew('bob');x.multi(.5+.5*x.crew('lou')+.5*b*x.slices);x.slices++;if(!b)x.bend(10)}, bend(v){x.curve+=v},
    // force = see what happens if every die comes up good (true) or bad (false)
    roll(good,bad){ const j=x.rolls++, f=real?1+Math.floor(roll(S,'die'+j)*6):0, ok=real?f>3:force??true, n=x.now; if(real) x.dice.push({id:n.id,face:f,ok}); ok?good():bad() },
    again:c=>{const d=CARDS[c.id];if(d.yards){const v=yardsOf(S,c).v;x.y+=v;parts.push({v,n:d.name,k:'club'})}else d.do(x)}};
  const firstMod=cards.find(c=>!isClub(c));
  cards.forEach((c,i)=>{
    const d=CARDS[c.id]; let k=1; x.i=i; x.now=c; x.src=d.name;
    if(x.boost){k+=x.boost;x.boost=0} if(S.charged===c.u){k++;x.struck=true} if(c.st==='echo'&&!isClub(c)) k+=1+count(S,'ray'); if(c===firstMod){ if(wx==='aurora'){k++;by.add('weather')} k+=x.crew('carl'); x.multi(.25*count(S,'carl'),CREW.carl.name) } if(i===cards.length-1) k+=x.crew('eddie'); if(c.id==='pitch') k=1;
    for(let j=0;j<k;j++){
      if(d.yards){ const w=yardsOf(S,c); w.by.forEach(b=>by.add(b)); x.y+=w.v; parts.push({v:w.v,n:d.name,k:'club'}) } else d.do(x);
      if(c.id==='pitch'){ x.steady=true; x.xmulti(.5,d.name) } if(c.id==='banana') x.sliced(); if(c.id==='twin') x.charge+=2; if(c.id==='glass') x.xmulti(2); if(c.id==='cannon') x.multi(1); if(c.id==='loyal') x.multi(.4); if(c.id==='faithful'&&c.g) x.multi(.2*c.g); if(c.id==='driver'&&has(S,'gus')) x.multi(.5,CREW.gus.name); if(d.art==='iron'&&has(S,'ike')) x.multi(.4*count(S,'ike'),CREW.ike.name); if((d.art==='wedge'||c.id==='loyal')&&has(S,'penny')) { x.flair(100*x.crew('penny')); x.multi(.25*count(S,'penny'),CREW.penny.name) }
      if(c.up&&!d.yards&&!d.cost) x.multi(.25);
    }
    if(d.once&&has(S,'rusty')) x.multi(x.crew('rusty'),CREW.rusty.name); x.played.push(c); x.last=c;
    if(c.st==='gold'){ x.gold=(x.gold||0)+1; if(has(S,'goldie')) x.xmulti(1.2**x.crew('goldie'),CREW.goldie.name) } if(c.st==='holo') x.multi(1,'Holo'); if(c.st==='glass') x.xmulti(has(S,'crystal')?2.5:2,'Glass');
    const L=isClub(c)&&S.lv?S.lv[famOf(c)]:0; if(L) x.xmulti(1+LEVEL*L,`${FAMS[famOf(c)]} level ${L}`);
  });
  if(clubs.length>1) by.add('dale');
  const team=crewOf(S), ring=(hook,...a)=>team.forEach(id=>{ const f=HOOKS[id]?.[hook]; x.src=CREW[id].name; if(f&&f(...a)!==false&&(hook!=='end'||id!=='moe'||cards.length===1)) by.add(id) });
  x.now=null; ring('end',x);
  if(!x.steady){
    const cost=S.on==='rough'||x.sandy?0:COST[lie]; if(cost){ const pal=easyLie(S,lie); if(pal) by.add(pal); else x.add(-cost*(H.boss==='thick'?2:1),lie) }
    const w=windNow(S); if(w){ x.add(w,'wind'); if(w!==at(S.winds,S.shots)*(wx==='gale'?2:1)) by.add('wendy') }
    if(wx==='rain') x.add(-10,'rain'); if(wx==='heat') x.mul(1.1,'heat');
  }
  if(x.flips&&(real||force!==undefined)) for(let j=0;j<x.flips;j++){ const q=real?roll(S,'hero'+j):0, ok=real?q<.5:force; if(real) x.dice.push({id:'hero',face:ok?4+Math.floor(q*6):1+Math.floor((q-.5)*6),ok}); x.xmulti(ok?3:.5,CARDS.hero.name) }
  const clean=Math.min(99995,Math.max(5,five(x.y))); let y=Math.max(5,clean+off), laps=0; if(off) parts.push({v:off,n:'timing',k:'add'});
  const carry=y; if(x.orbit&&y>=500){ laps=Math.floor(y/500); y=Math.max(5,y%500); x.m+=2*laps*x.orbit; x.why(2*laps*x.orbit,laps>1?laps+' laps':'A lap') }
  // Where it goes. e = yards past the flag along your line, l = yards right of that line
  const D=toFlag(S), dy=H.pin-S.pos, ds=H.ps-S.side, len=root(dy,ds), uy=len<1?1:dy/len, us1=len<1?0:ds/len, bad=levelOf(off)+Math.abs(dir);
  let e=y-D, l=aim+x.curve+(x.ids.includes('finder')?0:sideMiss(wx==='eclipse'?-dir:dir,carry,touchy(S))), oops=null, hit=null;
  const spot=()=>[Math.round(H.pin+uy*e-us1*l),Math.round(H.ps+us1*e+uy*l)];
  if(real&&bad&&!S.plain&&roll(S,'oops')<(Math.abs(dir)===3||levelOf(off)===3||bad>=4?.75:bad===3||has(S,'carla')?.45:0)){
    const list=Object.keys(MISHAPS).filter(k=>!MISHAPS[k].in||MISHAPS[k].in.includes(H.world)); oops=list[Math.floor(roll(S,'which')*list.length)]; const M=MISHAPS[oops]; hit=spot();
    if(M.luck){ e=five(e/2); l=five(l/2) } else{ e=Math.max(5-D,e+(M.y||0)); l+=(l<0?-1:l>0?1:roll(S,'way')<.5?-1:1)*(M.s||0) }
  }
  let to=spot(), zone=zoneAt(H,...to), skipAt=null, skipped=0, putts=0, free=false, kicked=null;
  if(x.bank&&Math.abs(to[1])>WILD&&TROUBLE[zone]){ kicked=to; to=[to[0],Math.sign(to[1])*15]; zone=zoneAt(H,...to); x.m+=1.5*x.bank; x.why(1.5*x.bank,'Bank shot'); x.banked=true }
  if(zone==='path'){ kicked=to; to=[to[0]+(uy<0?-40:40),to[1]]; zone=zoneAt(H,...to); if(zone==='path') zone='rough' }
  if(zone==='water'&&(x.skips||has(S,'skip')||wx==='snow')){ skipAt=to; const jumps=Math.max(1,x.skips), hop=()=>{ to=[Math.round(to[0]+uy*40),Math.round(to[1]+us1*40)]; zone=zoneAt(H,...to); if(zone==='path') zone='rough' }; hop(); skipped=1; if(zone==='water'&&jumps>1){ hop(); skipped=2 } const pay=skipped*(x.skipPay+.5*x.crew('skip')); x.m+=pay; x.why(pay,skipped>1?skipped+' skips':'A skip'); if(wx==='snow') by.add('weather') }
  if(x.pull&&zone!=='out'){ const gy=H.pin-to[0], gs=H.ps-to[1], d=root(gy,gs), k=d<=x.pull?1:x.pull/d, t=[Math.round(to[0]+gy*k),Math.round(to[1]+gs*k)], z=zoneAt(H,...t); if(d&&(z!=='water'||zone==='water')){to=t;zone=z==='path'?'rough':z} }
  if(zone==='hole'&&x.ids.includes('pitch')&&!x.gimme) zone='green';
  const miss=Math.round(root(to[0]-H.pin,to[1]-H.ps)), wet=zone==='water'||zone==='out', raw=miss, on=zone==='green'||zone==='hole';
  if(zone==='green'){
    if(x.gimme) zone='hole'; else if(has(S,'meg')&&miss<=5){zone='hole';by.add('meg')} else if(S.on==='magnet'&&miss<=10) zone='hole';
    else{ const near=wx==='rain'?10:5; putts=miss<=near?1:2;
      if(putts>1&&clubs.some(c=>c.up&&(CARDS[c.id].art==='wedge'||c.id==='loyal'))) putts=1; if(putts>1&&has(S,'juan')){putts=1;by.add('juan')} }
  }
  if(wet&&has(S,'molly')&&!S.used.molly){free=true;by.add('molly')}
  if(oops&&x.crew('carla')) x.multi(1.5*x.crew('carla'),CREW.carla.name);
  const p={ok:true,carry,clean,parts,to,zone,miss,raw,putts,skipAt,skipped,laps,dir:S.pos>H.pin?-1:1,wet,free,two:clubs.length>1,cards,left,charge:x.charge,flips:x.flips,dice:x.dice,rolls:x.rolls+x.flips,paid:x.paid,tricks:[],aim,curve:x.curve,sight:x.sight,kicked,banked:!!x.banked,oops,hit,slices:x.slices,gold:x.gold||0};
  if(!S.plain) x.multi(.1*(cards.length-1),cards.length+' cards');   // S.plain = a rookie round, see rookie.js
  x.src='Juice'; laters.forEach(f=>f(p)); ring('land',x,p);
  if(!wet&&!S.plain) for(const id in TRICKS) if(TRICKS[id].t(x,p)){ p.tricks.push(id); x.multi(TRICKS[id].m,TRICKS[id].name) }
  if(wet){ p.m=0; p.xm=1; p.f=0; p.tier=-1 }
  else{ p.m=r2(x.m); p.xm=r2(x.xm); const got=x.m+(x.xm-1)*2; p.tier=0; if(!S.plain) TIERS.forEach((t,i)=>{if(got>=t.need)p.tier=i}); p.f=x.f+TIERS[p.tier].flair+(zone==='hole'?150:on?(miss<=5?60:30):zone==='fairway'?10:0) }
  // Add up the pieces that share a name: [name, amount, 'x' if it multiplies]
  p.from=[]; if(!wet) for(const [n,v,k] of x.from){ const was=p.from.find(f=>f[0]===n&&f[2]===k); if(was) was[1]=r2(k?was[1]*v:was[1]+v); else p.from.push([n,r2(v),k]) }
  p.by=[...by]; return p;
}
// Play it. Changes the score, the ball, the hand and sometimes the hole
export function play(S,us,{off=0,dir=0,aim=S.aim||0,sec=0,late=false}={}){
  if(S.phase!=='play') return {ok:false}; const H=S.hole, p=plan(S,us,{off,dir,aim},true); if(!p.ok) return p;
  const tour=S.mode==='tour'; S.moves?.push({t:'hit',u:[...us],aim,off,dir,...(tour?{}:{sec,late})});
  S.strokes+=p.free?0:1+(p.wet?1:0)+p.putts; S.shots++; if(p.two) S.used.dale=1; if(p.free) S.used.molly=1;
  S.multi=r2(S.multi+p.m); S.xm=r2(S.xm*p.xm); S.flair+=p.f; S.charge=p.charge; S.slices=p.slices; S.saved=has(S,'zoe')?Math.min(6,Math.max(0,p.left)):0;
  S.log.push({cards:p.cards.map(c=>c.id),carry:p.carry,zone:p.zone,putts:p.putts,free:p.free,off,dir,sec,late,oops:p.oops,skip:p.skipped>0,tier:p.tier,m:p.m,xm:p.xm,tricks:p.tricks,from:p.from});
  if(!p.wet) [S.pos,S.side]=p.zone==='hole'?[H.pin,H.ps]:p.to; S.aim=0; if(p.oops) S.dazed=MISHAPS[p.oops].focus||0;
  for(const c of p.cards){
    const d=CARDS[c.id], own=S.bag?.find(b=>b.u===c.u); if(c.st==='gold'&&tour) S.cash+=2; if(c.id==='tipjar'&&tour) S.cash+=1; if(c.id==='loyal') continue; lift(S,c.u); if(c.id==='pitch') continue;
    if(c.st==='glass'&&!has(S,'crystal')&&roll(S,'stamp'+c.u)<.2){ p.shattered=(p.shattered||[]).concat(c.id); S.shards=(S.shards||0)+1; if(own) S.bag.splice(S.bag.indexOf(own),1); continue }
    if(c.id==='faithful'){ c.g=(c.g||0)+1; if(own) own.g=c.g } if(c.id==='glass'&&roll(S,'glass'+c.u)<.25){ p.broke=true; if(S.stamps) S.shards=(S.shards||0)+1; if(own) S.bag.splice(S.bag.indexOf(own),1); continue }
    (d.once?S.burnt:S.pile).push(c);
  }
  if(S.luck){ const y=Math.max(...p.cards.filter(isClub).map(c=>CARDS[c.id].yards)); S.steps=S.lastY&&y<S.lastY?(S.steps||0)+1:0; S.lastY=y }
  const home=p.zone==='hole'||p.zone==='green';
  if(home||S.strokes>=H.par+DAILY.over){
    S.gaveUp=!home; S.phase='hole'; S.result=scoreHole(S); S.done++; if(S.luck) S.hot=home&&S.strokes<=H.par?(S.hot||0)+1:0;
    S.holes.push({par:H.par,strokes:S.strokes,log:S.log.map(({from,...l})=>l),home,points:S.result.total,world:H.world,weather:H.weather}); S.points=Math.min(9e15,S.points+S.result.total); S.streak=S.result.under?S.streak+1:S.result.d===0&&home&&has(S,'hank')?S.streak:0;
    if(tour) settle(S);
  } else { p.event=shake(S); fillFocus(S); deal(S) }
  return p;
}
// Meteors and earthquakes happen between shots
function shake(S){
  const H=S.hole, r=S.rolls[(S.shots*2)%24], q=S.rolls[(S.shots*2+1)%24];
  if(H.weather==='quake'){
    const step=(r<.5?-1:1)*(q<.5?10:15), g=[H.green[0]+step,H.green[1]+step]; if(root(S.pos-H.pin-step,S.side-H.ps)<H.gw+3) return null;
    H.haz=H.haz.filter(h=>h.b<g[0]-4||h.a>g[1]+4||Math.abs(h.c-H.gs)>h.w+H.gw); H.pin+=step; H.green=g; H.oob+=step; return {t:'quake',step};
  }
  if(H.weather==='meteor'){
    const w=15+5*Math.floor(q*2), lo=S.pos+35, hi=H.green[0]-w-5; if(hi<=lo) return {t:'meteor',at:null};
    const a=five(lo+r*(hi-lo)), b=a+w, c=five((q-.5)*40), cw=14+Math.floor(q*8), hits=h=>h.b>=a&&h.a<=b&&Math.abs(h.c-c)<h.w+cw; if(H.haz.some(h=>h.t==='water'&&hits(h))) return {t:'meteor',at:null,splash:[a,c]};
    H.haz=H.haz.filter(h=>!hits(h)); H.haz.push({t:'crater',a,b,c,w:cw}); H.haz.sort((x,y)=>x.a-y.a); return {t:'meteor',at:[a+w/2,c]};
  }
  return null;
}

/* ---------- Points: (base + flair) × multi ---------- */
export const scoreName = (s,par) => s===0?'Free hole':s===1?'Hole in one':({'-3':'Albatross','-2':'Eagle','-1':'Birdie',0:'Par',1:'Bogey',2:'Double bogey'})[s-par]??(s<par?par-s+' under':s-par+' over');
export const basePoints = (s,par) => { const d=s-par; return s<=1?2000:d<=-3?1200:d===-2?600:d===-1?280:d===0?100:d===1?40:0 };
export function scoreHole(S){
  const H=S.hole, d=S.strokes-H.par, home=!S.gaveUp, under=home&&d<0, list=[]; let m=S.multi, xm=S.xm;
  const add=(n,v)=>{v=r2(v);if(v){list.push([n,v]);m+=v}}, times=(n,v)=>{list.push([n,v,'x']);xm*=v}, base=home?basePoints(S.strokes,H.par):0, daily=S.mode==='daily', plain=daily&&S.short;   // plain = short games only pay for things you can see coming
  const speed=daily?S.log.reduce((a,l)=>a+Math.round(l.sec),0):0;
  S.log.forEach((l,i)=>{ if(l.tier<0) return; const n=`Shot ${i+1}: `+(l.tricks?.length?l.tricks.map(t=>TRICKS[t].name).join(', '):TIERS[l.tier].name); const why=k=>l.from?.filter(f=>!!f[2]===k); if(l.m) list.push([n,l.m,undefined,why(false)]); if(l.xm!==1) list.push([n,l.xm,'x',why(true)]) });
  if(home){
    if(!plain&&WEATHER[H.weather].wild&&under) add('Beat the '+WEATHER[H.weather].name.toLowerCase(),.5);
    if(!plain&&d<=0&&S.log.some(l=>l.zone==='water'||l.zone==='out')) add('Comeback',.5);
    const swung=S.log.filter(l=>!l.late&&!l.ahead), perfect=swung.filter(l=>l.off===0&&l.dir===0).length, shanks=swung.filter(l=>levelOf(l.off)===3||Math.abs(l.dir)===3).length; if(perfect) add(perfect>1?perfect+' perfect swings':'Perfect swing',.5*perfect); if(shanks&&!plain) add(shanks>1?shanks+' shanks':'Shank',-.5*shanks);
    if(H.boss) add('Beat '+BOSSES[H.boss].name,1);
    if(!plain&&under&&S.streak) add(`On a heater, ${S.streak+1} in a row`,.25*S.streak*(1+2*count(S,'hank')));
    for(const id of crewOf(S)) HOOKS[id]?.hole?.(S,v=>add(CREW[id].name,v),v=>times(CREW[id].name,v));
    if(S.on==='multi') add('Wheel: +1 multi',1); if(S.on==='double') times('Wheel: ×2',2); if(S.on==='jackpot') times('Wheel: jackpot',3); if(S.on==='whammy') times('The goose',.5);
    if(d>0) times(`${d} over par`,.5**d);
  }
  const X=r2(Math.max(.5,1+m)*xm), flair=S.flair+speed;
  return {base,flair,speed,list,x:X,total:home&&base+flair>0?Math.min(9e15,Math.round((base+flair)*X)):0,under,d};
}
// What the hole would score if this shot finishes it. A shot that stays out of the hole shows what is banked so far
export function preview(S,p){
  if(!p.ok||p.wet) return null; const home=p.zone==='green'||p.zone==='hole', n={...S,strokes:S.strokes+1+p.putts,flair:S.flair+p.f,multi:S.multi+p.m,xm:S.xm*p.xm}; if(!home) return {home,base:0,flair:n.flair,x:r2(Math.max(.5,1+n.multi)*n.xm)};
  return {home,...scoreHole({...n,gaveUp:false,log:[...S.log,{...p,ahead:true,sec:0}]})};
}

/* ---------- The prize wheel ----------
   w = the chance out of 100, and also how wide the wedge is drawn, so what you see is what you get. It changes your next hole.
   Make birdie or better and the goose comes off the wheel. Spins are never sold for real money. */
export const WHEEL = [
  {id:'double',name:'×2 next hole',tag:'×2',w:12,color:'#ffd23f',text:'Everything you score on the next hole counts double.'},
  {id:'swaps',name:'3 more swaps',tag:'+3 swaps',w:13,color:'#3fa9f5',text:'Swap cards 3 more times on the next hole.'},
  {id:'whammy',name:'The goose',tag:'÷2',w:15,color:'#20242b',bad:true,text:'It follows you around. The next hole scores half.'},
  {id:'multi',name:'+1 multi',tag:'+1 multi',w:17,color:'#ff6a55',text:'Start the next hole with +1 multi.'},
  {id:'jackpot',name:'Jackpot',tag:'×3',w:4,color:'#ffffff',text:'Everything you score on the next hole counts triple.'},
  {id:'focus',name:'Extra Focus',tag:'+1 Focus',w:16,color:'#c58bff',text:'1 more Focus on every shot of the next hole.'},
  {id:'magnet',name:'Magnet',tag:'Magnet',w:9,color:'#ff9ad0',text:'Stop within 10 yards of the flag on the next hole and it drops in.'},
  {id:'rough',name:'Clean lies',tag:'No rough',w:14,color:'#7fe08a',text:'Rough, sand and trees cost you nothing on the next hole.'}
];
export const perkOf = id => WHEEL.find(w=>w.id===id), SPIN = 2;   // what a spin costs in a Tour shop, in pretend money
export const wheelOf = S => S.mode==='daily'&&S.result?.under?WHEEL.map(w=>w.bad?{...WHEEL[0],w:w.w,safe:true}:w):WHEEL;
export const canSpin = S => !!S.luck&&S.mode==='daily'&&S.phase==='hole'&&!S.spun&&S.n+1<S.plan.holes.length;
function turnWheel(S){ const r=dice(`${S.dealSeed}${S.salt||''}-wheel-${S.points}-${S.strokes}-${S.done}-${S.cash}`), W=wheelOf(S); let x=r()*100, i=0; while(i<W.length-1&&(x-=W[i].w)>=0) i++; S.perk=W[i].id; return S.spun={i,at:.08+.84*r(),safe:W!==WHEEL} }
export function spin(S){ if(!canSpin(S)) return false; S.moves?.push({t:'spin'}); return turnWheel(S) }

/* ---------- The daily: three hard holes and a bag built around one idea ---------- */
// tip = how to win with this bag, in one breath. clubs and basics replace the usual ones
export const THEMES = {
  slice:{name:'Slice City',tip:'Slices score big but bend right. Play a Hook straight after one and it flies true.',crew:['bob','lou'],cards:{slice:4,hook:3,banana:1,echo:1,waggle:1}}, charge:{name:'Fully Charged',tip:'Windups save up Charge, even between holes. Spend it all at once with Unload.',crew:['chuck','carl'],cards:{windup:5,twin:1,unload:3,waggle:1}},
  power:{name:'Full Send',tip:'Distance is points. Add yards first, then multiply them with Turbo or Rocket.',crew:['fay','gus'],pars:[4,5,4,5,4],cards:{rocket:2,turbo:2,smash:3,juice:1,half:1,stinger:1}}, skip:{name:'Skipping Stones',tip:'Every shot bounces off water. Aim across it, because every skip scores.',crew:['skip','dee'],cards:{skimmer:2,juice:2,aim:1,showboat:2,back:1,rhythm:1}},
  precise:{name:'Dead Eye',tip:'Stop within 5 yards of the flag and it drops in. Wedges score extra.',crew:['meg','penny'],cards:{aim:2,juice:2,laser:1,back:1,showboat:1,loyal:1,heat:1}}, combo:{name:'Chain Reaction',tip:'Stack 4 or more cards on one shot. You get 5 Focus every shot to do it.',crew:['connie','tina'],cards:{quick:2,echo:2,ladder:2,walkoff:2,rhythm:1}},
  purist:{name:'The Purist',tip:'Keep it simple. A club with nothing on it goes further and scores big.',crew:['moe','wendy'],clubs:{loyal:2,finder:1,iron9:1,hybrid:1,iron7:1},basics:{half:1,choke:1,back:1},cards:{juice:2,aim:1,rhythm:1}}, gamble:{name:'High Rollers',tip:'Let it ride. Lucky dice and Hero balls pay out on a 4 or higher.',crew:['lonnie','norma'],cards:{hero:3,dice:2,slam:1,gimme:1,showboat:1,juice:1}},
  trouble:{name:'Troublemakers',tip:'Sand is your friend. Stop in it on purpose, then blast out with a Beach ball.',crew:['sandy','dee'],cards:{beach:3,showboat:2,bank:1,juice:1,walkoff:1,turbo:1}}, encore:{name:'Encore',tip:'The last card you add counts twice, so finish with your best one.',crew:['eddie','barb'],cards:{smash:3,echo:1,turbo:2,rhythm:2,waggle:1,walkoff:1}}
};
const CLUBS = {driver:1,wood3:1,hybrid:1,iron5:1,iron7:2,iron9:2,wedge:2,lob:2,chip:2};   // what everybody carries in a daily or a party
const DAILY_CLUBS = {driver:1,wood3:1,hybrid:1,iron5:2,iron7:2,iron9:1,wedge:2,lob:2,chip:1}, DAILY_BASICS = {smash:1,choke:1,half:1,nudge:1,top:1};   // DAILY_CLUBS is the bag from the very first daily
const DAY1_CARDS = {aim:2,juice:2,laser:1,tap:1,top:1,back:1,showboat:1,loyal:1};
const BASICS = {smash:1,choke:1,half:1,dice:2,heat:1};
const bagFor = t => { const T=THEMES[t], c={...CLUBS}; for(const k in T.clubs) c[k]=(c[k]||0)+T.clubs[k]; return bagOf(c,T.basics||BASICS,T.cards) };
const bagOf = (...sets) => { let u=0; return sets.flatMap(s=>Object.entries(s).flatMap(([id,n])=>Array.from({length:n},()=>({id,u:u++})))) };
const starter = luck => luck?bagOf({...Object.fromEntries(Object.keys(CARDS).filter(k=>CARDS[k].n&&!GONE.includes(k)).map(k=>[k,CARDS[k].n])),dice:1,heat:1}):bagOf(Object.fromEntries(Object.keys(CARDS).filter(k=>CARDS[k].n).map(k=>[k,CARDS[k].n])));
export const dayNumber = key => { const [y,m,d]=key.split('-').map(Number); return Math.max(1,Math.round((Date.UTC(y,m-1,d)-Date.UTC(2026,11,18))/864e5)+1) };
export function dailyPlan(key){
  const r=dice('day3-'+key), all=Object.keys(THEMES), n=dayNumber(key), theme=key<DAY1?pick(all,dice('warm-'+key)):shuffle([...all],dice('themes'+Math.floor((n-1)/all.length)))[(n-1)%all.length];
  const worlds=shuffle(Object.keys(WORLDS),r).slice(0,DAILY.holes), seen=[], order=shuffle([3,4,4,5,pick([3,4,5],r)],r);
  const holes=worlds.map((w,i)=>{ const ok=WORLDS[w].weather.filter(x=>WEATHER[x].wild&&!seen.includes(x)), weather=pick(ok.length?ok:WORLDS[w].weather,r); seen.push(weather); return {world:w,weather,par:fresh(key)&&THEMES[theme].pars?.[i]||order[i],tight:true} });
  return {n,theme,crew:THEMES[theme].crew,holes};
}
export function newDaily(key){
  const P=dailyPlan(key), S={v:4,rv:VERSION,mode:'daily',key,n:0,done:0,crew:[...P.crew],plan:P,holes:[],points:0,streak:0,cash:0,short:fresh(key),luck:fresh(key),hot:0,moves:[]};
  S.bag=S.short?bagFor(P.theme):bagOf(DAILY_CLUBS,DAILY_BASICS,DAY1_CARDS); dailyHole(S); return S;
}
/* A party plays a daily from a made-up date, so everyone gets the same one. Easy keeps to bags and weather you can pick up as you go. */
const EASY = {themes:['slice','power','precise','skip','gamble','purist'],weather:['clear','rain','snow','heat','aurora','gale']};
export function newParty(key,{holes=5,easy=true}={}){
  const S=newDaily(key), r=dice('party-'+key), P=S.plan; if(easy&&!EASY.themes.includes(P.theme)) P.theme=pick(EASY.themes,r);
  P.crew=THEMES[P.theme].crew; P.holes=P.holes.map((h,i)=>{ const ok=easy?WORLDS[h.world].weather.filter(w=>EASY.weather.includes(w)):0; return {...h,par:THEMES[P.theme].pars?.[i]||h.par,weather:easy?(i&&ok.length?pick(ok,r):'clear'):h.weather,tight:!easy||i>1} }).slice(0,holes);
  S.crew=[...P.crew]; S.charge=0; S.bag=bagFor(P.theme); dailyHole(S); return S;
}
function dailyHole(S){ const h=S.plan.holes[S.n], seed='d3-'+S.key+'-'+S.n; S.hole=genHole(dice(seed),h.par,h); teeUp(S,seed,S.bag) }
export function nextDaily(S){ S.n++; if(S.n>=DAILY.holes) S.phase='over'; else dailyHole(S) }
export const isWarmup = key => key<DAY1;
export const toPar = S => S.holes.reduce((a,h)=>a+h.strokes-h.par,0);
// How your round compares with the house pro
export const RANKS = [[0,'Weekend hacker'],[.3,'Club member'],[.6,'Low handicap'],[1,'Beat the house'],[2,'Tour pro'],[4,'Legend'],[8,'One in a million']];
export const rankOf = (points,house) => RANKS.filter(r=>points>=r[0]*house).at(-1)[1];

// What an average golfer shoots on a day, worked out by playing it 9 times with an ordinary swing. Same answer for everybody
export function clubhouse(key,rounds=9){
  const r=dice('clubhouse-'+key), out=[], tap=()=>{const v=r();return v<.45?0:v<.88?1:v<.97?2:3}, sign=()=>r()<.5?-1:1;
  for(let i=0;i<rounds;i++){ const S=newDaily(key); S.moves=undefined;
    while(S.phase!=='over'){ if(S.phase==='hole'){ if(r()<.6) spin(S); nextDaily(S); continue } const a=ideas(S,2), b=a[Math.min(a.length-1,Math.floor(a.length*r()*r()*.08))]; if(S.swaps&&b.p.miss>60&&toFlag(S)<200&&r()<.5){ const far=S.hand.filter(isClub).filter(c=>CARDS[c.id].yards>toFlag(S)+40).map(c=>c.u); if(far.length&&swap(S,far)) continue } play(S,b.u,{aim:b.aim,off:sign()*[0,5,10,20][tap()],dir:sign()*tap(),sec:8}) }
    out.push(S) }
  const mid=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)], avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  return {points:mid(out.map(S=>S.points)),par:Math.round(avg(out.map(toPar))),holes:out[0].holes.map((_,i)=>({strokes:avg(out.map(S=>S.holes[i].strokes)),points:mid(out.map(S=>S.holes[i].points))})),rounds};
}

const swingOk = m => [-20,-10,-5,0,5,10,20].includes(m.off)&&[-3,-2,-1,0,1,2,3].includes(m.dir)&&AIMS.includes(m.aim);
// One shot, swap or used card from a saved list of moves. Throws if it wasn't possible.
function step(S,m,opt){
  if(m.t==='back'){ if(!backUp(S)) throw Error('not possible'); return }
  const us=m.t==='use'?[m.u]:m.u; if(S.phase!=='play'||!Array.isArray(us)||!us.length||new Set(us).size!==us.length||us.some(u=>!S.hand.some(c=>c.u===u))) throw Error('card not in hand'); if(m.t==='hit'&&!swingOk(m)) throw Error('bad swing');
  if(!(m.t==='swap'?swap(S,us):m.t==='use'?useCard(S,m.u):play(S,us,opt).ok)) throw Error('not possible');
}
const PLAYS = ['hit','swap','use','back'];
// Replays a finished daily from its moves. The score server uses this so nobody can make up a score.
export function replay(key,moves){
  if(!Array.isArray(moves)||moves.length>400) throw Error('bad moves'); const S=newDaily(key);
  for(const m of moves){
    if(m.t==='spin'){ if(!spin(S)) throw Error('no spin left'); continue }
    if(S.phase==='hole') nextDaily(S); if(S.phase!=='play'||!PLAYS.includes(m.t)) throw Error('round already over');
    if(m.t==='hit'&&!(m.sec>=0&&m.sec<=DAILY.clock)) throw Error('bad swing'); step(S,m,m);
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
  const S={v:4,rv:VERSION,mode:'tour',seed,act:0,row:-1,lane:null,done:0,crew:[],bag:starter(!String(seed).startsWith('tour-')),balls:TOUR.balls,cash:TOUR.cash,holes:[],points:0,streak:0,removals:0,path:[],short:!(+String(seed).split('-')[1]<SHORT.run),luck:!String(seed).startsWith('tour-'),hot:0,moves:[]};
  if(String(seed).startsWith('tour3-')){ S.stamps=true; S.lv={wood:0,iron:0,wedge:0,putter:0}; S.heat=Math.min(8,Math.max(0,+(String(seed).match(/-h(\d)$/)?.[1]||0))); if(S.heat>=2) S.balls--; if(S.heat>=6) S.cash=0 }
  S.nextU=S.bag.length; S.map=hotMap(S,genMap(seed,0)); S.phase='draft'; S.offer=crewOffer(S,3); S.why='start'; return S;
}
const tag = S => S.seed+'-'+S.act+'-'+S.row;
/* Heat: beat three courses and the next run can be harder. Each level keeps the ones below it */
export const HEAT = ['The cut is 15% higher','Start with 4 balls','Everything in the shop costs $1 more','The cut grows faster','1 less swap every hole','Start with $0','Wild weather on every hole','Missing the cut costs 1 more ball'];
export const WIN_ACT = 3;
const hot = (S,n) => (S.heat||0)>=n, more$ = S => hot(S,3)?1:0;
function hotMap(S,M){ if(hot(S,7)){ const r=dice(S.seed+'-heat'+S.act), wild=WORLDS[M.world].weather.filter(w=>w!=='clear'); for(const row of M.rows) for(const n of row) if(n.weather==='clear') n.weather=pick(wild,r) } return M }
export function crewOffer(S,n,salt=''){ return shuffle(Object.keys(CREW).filter(k=>!S.crew.includes(k)&&(k!=='uma'||S.crew.length)&&(!CREW[k].stamps||S.stamps)),dice(tag(S)+'-crew'+salt)).slice(0,n) }
export function cardOffer(S,n,salt='',good=0){
  const r=dice(tag(S)+'-cards'+salt), out=[];
  while(out.length<n){ const x=r()+good+S.act*.04, rare=x>.9?3:x>.5?2:1, id=pick(pool(S).filter(k=>CARDS[k].rare===rare&&!out.some(o=>o.id===k)),r); if(id) out.push({id,...(r()<.1+S.act*.06?{up:1}:{})}) }
  return out;
}
export const openNodes = S => S.row<0 ? [0,1,2] : S.map.rows[S.row][S.lane].next;
// The score you have to beat on a hole
export function cutFor(S,node){ const v=TOUR.cut*(hot(S,1)?1.15:1)*(hot(S,4)?1.28:TOUR.grow)**S.done*(node.type==='elite'?1.4:node.type==='boss'?1.8:1), k=10**Math.max(1,Math.floor(Math.log10(v))-1); return Math.round(v/k)*k }
// Builds the hole for the stop you are on and deals the first hand
export function setup(S){
  const node=S.node;
  const r=dice(tag(S)+'-hole'), tough=node.type==='elite'; S.cut=cutFor(S,node);
  S.hole=genHole(r,pick(node.type==='boss'?[4,5]:[4,4,3,5],r),{stretch:1+TOUR.stretch*S.done+(tough?.1:0),boss:node.boss??(tough?pick(['thick','tiny','tired'],r):null),world:S.map.world,weather:node.weather,tight:S.act>1});
  teeUp(S,tag(S),S.bag);
}
export function enterNode(S,l){
  if(S.phase!=='map'||!openNodes(S).includes(l)) return false;
  S.row++; S.lane=l; S.path.push(l); const node=S.node=S.map.rows[S.row][l];
  if(['hole','elite','boss'].includes(node.type)) setup(S);
  else if(node.type==='shop') openShop(S); else if(node.type==='rest') S.phase='rest';
  else { const r=dice(tag(S)+'-event'); S.event=pick(Object.keys(EVENTS).filter(k=>!EVENTS[k].ok||EVENTS[k].ok(S)),r); S.roll=r(); S.phase='event' }
  return true;
}
// Pay out after a Tour hole
function settle(S){
  const d=S.strokes-S.hole.par, type=S.node.type, was=S.balls, t=S.result.total, beat=S.beat=t>=S.cut; let cash=type==='boss'?8:type==='elite'?5:3, heal=0;
  if(!beat) cash=1; if(!S.gaveUp&&d<0) cash+=-d+4*count(S,'cathy'); if(t>=3*S.cut) cash+=2; if(t>=2*S.cut) heal+=count(S,'mabel');
  const lost=beat?0:(t<S.cut/2?2:1)*(type==='boss'?2:1)+(hot(S,8)?1:0);
  S.balls=Math.max(0,Math.min(TOUR.maxBalls,was-lost+heal)); S.change=S.balls-was; S.earned=cash; S.cash+=cash; if(!S.balls) S.phase='over';
}
function claim(S){ const t=S.node.type; if(t==='hole'){ S.phase='loot'; S.offer=cardOffer(S,3) } else { S.phase='draft'; S.why=t; S.offer=crewOffer(S,3) } }
const addCard = (S,c) => S.bag.push({id:c.id,u:S.nextU++,...(c.up?{up:1}:{}),...(c.g?{g:c.g}:{})});
function moveOn(S){
  S.offer=null;
  if(S.node?.type==='boss'&&S.row===S.map.rows.length-1){ S.act++; S.row=-1; S.lane=null; S.path=[]; S.node=null; S.map=hotMap(S,genMap(S.seed,S.act)); if(S.stamps&&S.act===WIN_ACT) S.won=true; S.balls=Math.min(TOUR.maxBalls,S.balls+2) }
  S.phase='map';
}
function hire(S,id,fire){ if(S.crew.length>=TOUR.maxCrew) S.crew[S.crew.indexOf(fire)]=id; else S.crew.push(id) }
export const price = c => ({1:3,2:5,3:8})[CARDS[c.id].rare]+(c.up?2:0), sellPrice = id => Math.floor(CREW[id].cost/2);
function openShop(S){ const m=more$(S); S.phase='shop'; S.shop={crew:crewOffer(S,3,'shop').map(id=>({id,cost:CREW[id].cost+m})),cards:cardOffer(S,4,'shop',.15).map(c=>({...c,cost:price(c)+m})),ball:4+m}; if(S.stamps){ const r=dice(tag(S)+'-stamps'), k=Object.keys(STAMPS), a=pick(k,r), b=pick(k.filter(x=>x!==a),r); S.shop.stamps=[a,b].map(k=>({k,cost:STAMPS[k].cost+m})) } }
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
    case 'shop:spin': if(!S.luck||S.shop.spun||S.cash<SPIN) return false; S.cash-=SPIN; S.shop.spun=turnWheel(S); return true;
    case 'shop:stamp': { const t=S.shop.stamps?.[a.i], c=S.bag.find(c=>c.u===a.u); if(!t||S.cash<t.cost||!stampOk(c,t.k)) return false; S.cash-=t.cost; c.st=t.k; S.shop.stamps.splice(a.i,1); return true }
    case 'shop:level': { if(!S.lv||!FAMS[a.f]) return false; const cost=levelCost(S,a.f); if(S.cash<cost) return false; S.cash-=cost; S.lv[a.f]++; return true }
    case 'rest:range': if(!S.lv||!FAMS[a.f]) return false; S.lv[a.f]++; moveOn(S); return true;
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
  for(const m of moves){ if(S.phase==='over') throw Error('run already over'); if(PLAYS.includes(m.t)) step(S,m,{aim:m.aim,off:m.off,dir:m.dir}); else if(!act(S,m)) throw Error('not allowed: '+m.t) }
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
    {t:'Take the good stuff',s:'A rare card, plus the yips',go:S=>{const c=pick(Object.keys(CARDS).filter(k=>CARDS[k].rare===3&&(!CARDS[k].v3||S.stamps)),()=>S.roll);addCard(S,{id:c});addCard(S,{id:'yips'});return `You found a ${CARDS[c].name}. Now you know why they quit.`}},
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
const ahead = (H,p) => { if(p.zone==='hole') return 0; if(p.zone==='green') return 0; const d=p.miss; return 1.4+1.1*Math.max(0,Math.ceil((d-260)/230))+(p.zone==='trees'?.5:COST[p.zone]?.25:0)+(d<25?.2:0) };
// Every way to play this hand, best first. v = about what the hole will be worth
export function ideas(S,max=3){
  const n=Math.min(S.hand.length,7), list=ORDERS[n+'/'+max]??=orders(n,max), out=[], far=1.4+1.1*Math.max(0,Math.ceil((toFlag(S)-260)/230)), good=p=>p.zone==='green'||p.zone==='hole'||p.zone==='fairway';
  const worth=p=>{ const s=S.strokes+(p.free?0:1+(p.wet?1:0)+p.putts), e=p.wet?far:ahead(S.hole,p), end=s+e, lo=Math.floor(end), base=basePoints(lo,S.hole.par)*(1-(end-lo))+basePoints(lo+1,S.hole.par)*(end-lo), more=e?.5*e:0;
    return (base+S.flair+p.f+(e?50:0)+1)*Math.max(.5,1+S.multi+p.m+more)*S.xm*p.xm*(p.flips&&!S.luck?1.35:1)*(p.wet?.4:1)*.5**Math.max(0,end-S.hole.par) };
  for(const o of list){
    const u=o.map(i=>S.hand[i].u); let p=plan(S,u,{aim:0}); if(!p.ok) continue; const even=S.luck&&p.rolls, both=(q,aim)=>even?(worth(plan(S,u,{aim,force:true}))+worth(plan(S,u,{aim,force:false})))/2:worth(q); let v=both(p,0);
    // Line it up: undo any bend first, then look either side if that still finds trouble
    const line=Math.max(-20,Math.min(20,-p.curve)), tries=p.curve?[line]:[]; if(!good(p)) for(const a of AIMS) if(a&&a!==line) tries.push(a);
    for(const aim of tries){ const q=plan(S,u,{aim}), w=both(q,aim); if(w>v){p=q;v=w} if(good(p)&&!p.curve) break }
    out.push({u,p,v,aim:p.aim});
  }
  return out.sort((a,b)=>b.v-a.v);
}
// The house pro is good, not perfect: same swings for everybody
// With dice and the wheel one round can go wild, so those days take the middle of three
export const houseScore = key => fresh(key)&&key>=SHORT.day ? [0,1,2].map(i=>houseRound(key,i)).sort((a,b)=>a-b)[1] : houseRound(key,0);
function houseRound(key,n){
  const S=newDaily(key), r=dice('house-'+key+(n||'')), tap=()=>{const v=r();return v<.5?0:v<.9?1:2}; S.moves=undefined;
  while(S.phase!=='over'){
    if(S.phase==='hole'){spin(S);nextDaily(S);continue} const u=S.hand.find(c=>CARDS[c.id].use&&c.id!=='dance'&&costOf(c)<=Math.max(0,S.focus-2)); if(u&&useCard(S,u.u)) continue;
    const a=ideas(S,3)[0], sign=()=>r()<.5?-1:1; play(S,a.u,{aim:a.aim,off:sign()*[0,5,10][tap()],dir:sign()*tap(),sec:10});
  }
  return S.points;
}
