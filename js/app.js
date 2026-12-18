// Screens, buttons and the flow of the game. Rules are in rules.js, the 3D world is in scene.js.
import * as R from './rules.js';
import {Stage} from './scene.js';
import {portraits} from './figure.js';
import {sfx,sound} from './sound.js';
import {art,icon,picture} from './art.js';
import * as Net from './online.js';
const {SITE,live}=Net;
const {CARDS,CREW,WEATHER,WORLDS,BOSSES,NODES,EVENTS,TOUR,DAILY}=R;

const $=id=>document.getElementById(id), panel=$('panel'), rnd=n=>Math.floor(Math.random()*n), wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const signed=(v,s='')=>v>0?'+'+s+v:v<0?'−'+s+-v:'0', many=(n,w)=>n+' '+w+(n===1?'':'s'), num=n=>n.toLocaleString('en-US');
const overUnder=d=>d===0?'Even par':Math.abs(d)+(d<0?' under':' over');
const keyOf=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const today=()=>keyOf(new Date()), dayBefore=k=>{const [y,m,d]=k.split('-').map(Number);return keyOf(new Date(y,m-1,d-1))};
const nameOf=(H,t)=>t==='water'?(H.world==='volcano'?'lava':H.world==='moon'?'goo':H.weather==='snow'?'ice':'water'):t;

/* ---------- What this browser remembers ---------- */
let D={daily:null,tour:null,lastDone:null,streak:0,played:0,bestDaily:null,bestPoints:0,bestHoles:0,bestTour:0,history:[],owner:null,sound:true,fast:false,low:false,seen:false};
try{ const now=localStorage.getItem('stackedbag.v3'), old=JSON.parse(localStorage.getItem('stackedbag.v2')||'null'); if(now) Object.assign(D,JSON.parse(now)); else if(old) Object.assign(D,{lastDone:old.lastDone,streak:old.streak||0,played:old.played||0,bestDaily:old.bestDaily??null,bestHoles:old.bestRun||0}) }catch(e){}
let S=null, busy=false, picked=null;        // S is the game on screen, or null on the menu
const keep=()=>{ try{localStorage.setItem('stackedbag.v3',JSON.stringify(D))}catch(e){} };
const save=()=>{ if(S) D[S.mode]=S; keep(); cloud() };
/* Signed-in players also save to their account, a moment after anything changes */
let cloudT=0, cloudLast='';
const SAVED=['daily','tour','lastDone','streak','played','bestDaily','bestPoints','bestHoles','bestTour','history','seen'];
function cloud(now){ if(!Net.me||D.owner!==Net.me.id) return; clearTimeout(cloudT); cloudT=setTimeout(async()=>{ const o=Object.fromEntries(SAVED.map(k=>[k,D[k]])), j=JSON.stringify(o); if(j===cloudLast) return; try{await Net.push(o);cloudLast=j}catch(e){console.warn('save',e.message)} },now?0:1500) }
// After logging in: bring the account's progress together with this device's
async function sync(){ const id=Net.me.id, theirs=await Net.pull(), other=D.owner&&D.owner!==id, mine=other?{...D,...blank()}:D; const m=Net.merge(mine,theirs,D.owner===id); for(const k of SAVED) D[k]=m[k]; D.owner=id; keep(); cloud(true); await post().catch(()=>{}) }
const blank=()=>({daily:null,tour:null,lastDone:null,streak:0,played:0,bestDaily:null,bestPoints:0,bestHoles:0,bestTour:0,history:[]});
// Send any finished round that isn't on the board yet
async function post(){ if(!Net.me?.name) return; let err; for(const k of ['daily','tour']){ const G=D[k]; if(!G||G.phase!=='over'||G.sent||!G.moves||(k==='tour'&&!G.done)) continue; try{ await (k==='daily'?Net.postDaily(G):Net.postTour(G)); G.sent=true }catch(e){ if(e.code===400) G.sent='no'; err=e } } keep(); cloud(); if(err) throw err }
const streak=()=>D.lastDone===today()||D.lastDone===dayBefore(today())?D.streak:0;
sound.on=D.sound;

/* ---------- The 3D stage, or a stand-in when the device can't do 3D ---------- */
let stage, pics={};
try{ stage=new Stage($('view'),{calm,low:D.low}); stage.speed=D.fast?1.9:1; stage.onBolt=sfx.thunder; pics=portraits() }
catch(e){ console.warn(e); $('view').hidden=true; stage=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='spot'?()=>({x:0,y:0}):async()=>{}}) }
const face=id=>`<span class="face">${pics[id]?`<img src="${pics[id]}" alt="">`:CREW[id].name[0]}</span>`;
let last=0, slow=0, frames=0;
function loop(now){ requestAnimationFrame(loop); const dt=Math.min(.1,(now-last)/1000||.016); last=now; if(!stage.H) return; stage.step(dt); stage.draw?.();
  if(!D.low&&++frames>50&&frames<400&&!document.hidden){ slow=slow*.96+dt*.04; if(slow>.042){D.low=true;slow=0;stage.setLow(true);save()} } }
if(!window.__still) requestAnimationFrame(loop);
let shown='';
function setScene(H,cut=true){ const k=JSON.stringify(H); if(k!==shown){ shown=k; stage.setHole(H); sfx.weather(H.weather) } }
const fit=()=>{ const away=panel.classList.contains('away'); stage.setInset?.(away?0:panel.offsetHeight*(S?.phase==='play'&&S.teed?.97:.96)) };
new ResizeObserver(fit).observe(panel); addEventListener('resize',()=>{stage.resize?.();fit()});

/* ---------- Little builders ---------- */
const fold=(c,S0=S,o={})=>{ const d=CARDS[c.id], w=S0?.hole&&S0.phase==='play'?R.worth(S0,c):{...d,by:[]}, v=S0?.hole&&S0.phase==='play'?R.face(S0,c):d.id==='finder'?'?':d.yards?d.yards+(c.up&&d.art!=='wedge'&&c.id!=='finder'?25:0):d.mul?(d.mul<1?'÷2':'×'+d.mul):d.add?signed(d.add):'';
  return `<${o.tag||'span'} class="card ${d.yards?'':'swing'} r${d.rare} ${o.cls||''}" ${o.attr||''} aria-label="${d.name}${c.up?' tuned up':''} ${v}"><span class="n ${w.by.length?'lit':''}">${c.id==='finder'&&!(S0?.phase==='play')?'≤'+(c.up?220:160):v}</span>${art(d.art)}<small>${d.name}</small>${c.up?'<span class="up">+</span>':''}</${o.tag||'span'}>` };
const about=c=>{ const d=CARDS[c.id]; return (d.text||(d.yards?'A '+d.yards+' yard club.':d.mul?(d.mul<1?'Halves your club.':`Multiplies your club by ${d.mul}.`):d.add>0?`Adds ${d.add} yards.`:`Takes off ${-d.add} yards.`))+(c.up?' Tuned up: '+R.upText(c.id).replace(/^./,x=>x.toLowerCase()):'') };
const who=(id,o='')=>`<button class="who" data-who="${id}" ${o}>${face(id)}<span><b>${CREW[id].name}</b><span>${CREW[id].text}</span></span></button>`;
const ballsRow=n=>`<span class="balls" role="img" aria-label="${many(n,'ball')} left">${Array.from({length:TOUR.maxBalls},(_,i)=>`<i class="${i<n?'':'off'}"></i>`).join('')}</span>`;
const purse=()=>`<div class="purse">${ballsRow(S.balls)}<b>$${S.cash}</b></div>`;
const chips=a=>`<dl class="chips">${a.map(([t,v])=>`<div><dt>${t}</dt><dd class="n">${v}</dd></div>`).join('')}</dl>`;
const marks=h=>h.log.map(l=>`<i class="${l.zone}" title="${l.zone}"></i>`+'<i class="putt" title="putt"></i>'.repeat(l.putts)).join('');
let toastT; function toast(big,small=''){ const t=$('toast'); t.className=''; void t.offsetWidth; t.innerHTML=esc(big)+(small?`<span>${esc(small)}</span>`:''); t.className='show'; clearTimeout(toastT); toastT=setTimeout(()=>{t.className='';t.textContent=''},calm?1800:1500) }
const untilNext=()=>{ const n=new Date(), m=Math.ceil((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n)/6e4); return m>=60?`${Math.floor(m/60)}h ${m%60}m`:m+'m' };
const put=(cls,html)=>{ panel.className=cls; panel.innerHTML=html; panel.scrollTop=0; $('top').className=cls==='home'?'home':''; fit() };

/* ---------- Drawing the right screen ---------- */
function render(){
  const ph=S?.phase??'home'; $('clock').hidden=true;
  $('side').innerHTML=S?`${S.mode==='tour'?`<button class="round" data-do="bag" aria-label="Your bag, ${S.bag.length} cards">${icon('bag')}<em>${S.bag.length}</em></button>`:''}<button class="round" data-do="pause" aria-label="Menu">${icon('menu')}</button>`:live()?(Net.me?`<button id="acct" class="in" data-do="account" aria-label="Your account">${face(Net.me.face||'bob')}</button>`:'<button id="acct" data-do="account">Sign up</button>'):'';
  $('crew').innerHTML=S&&ph!=='over'?S.crew.map(id=>`<button data-tip="${id}" aria-label="${CREW[id].name}: ${CREW[id].text}">${face(id)}</button>`).join(''):'';
  if(S&&ph!=='over') stage.setCrew(S.crew);
  ({home,play:S?.teed?playing:intro,hole:scored,over:ended,draft,loot,map,shop,rest,event})[ph]();
}
const heading=(a,b)=>{ $('title').textContent=a; $('sub').textContent=b };

function home(){
  heading('Stacked Bag','Golf, but you play it with cards');
  const k=today(), P=R.dailyPlan(k), d=D.daily?.key===k&&D.daily.v===3?D.daily:null, done=d?.phase==='over', t=D.tour&&D.tour.phase!=='over'&&D.tour.v===3?D.tour:null;
  const H=R.newDaily(k).hole; setScene(H); stage.setCrew([P.caddie,...Object.keys(CREW).filter(x=>x!==P.caddie).slice(P.n%18,P.n%18+4)]); stage.tee(0); stage.hold('wood'); stage.heroCam(); stage.hideAim();
  put('home',`<div class="stack"><button class="who hot" data-do="daily">${face(P.caddie)}<span><b>${done?`Daily #${P.n}: ${overUnder(R.toPar(d)).toLowerCase()}`:d?`Daily #${P.n}: hole ${d.n+1} of 3`:`Daily #${P.n}`}</b><span>${done?`${num(d.points)} points. Next one in ${untilNext()}.`:d?'Pick up where you left off.':`${P.holes.map((h,i)=>{const n=WEATHER[h.weather].name.replace('Clear','Clear skies');return i?n.toLowerCase():n}).join(', ').replace(/, ([^,]*)$/,' and $1')}. ${CREW[P.caddie].name} is on the bag.`}</span></span></button>
    <button class="who" data-do="tour">${face(t?.crew.at(-1)??'sal')}<span><b>${t?`The Tour: ${WORLDS[t.map.world].name}`:'The Tour'}</b><span>${t?`${many(t.done,'hole')} in, ${many(t.balls,'ball')} left. Keep going.`:'Pick your path, stack caddies, see how far you get. No timer.'}</span></span></button></div>
    ${chips([['Streak',streak()],['Best daily',D.bestPoints?num(D.bestPoints):D.bestDaily===null?'None':D.bestDaily?signed(D.bestDaily):'Even'],['Tour holes',D.bestHoles],['Tour best',num(D.bestTour)]])}
    <div class="row three" style="margin-top:12px"><button class="alt" data-do="board">Scores</button><button class="alt" data-do="help">How to play</button><button class="alt" data-do="settings">Settings</button></div>`);
}

// The card you read before each hole. The daily clock has not started yet.
function intro(){
  const H=S.hole, W=WEATHER[H.weather], wild=W.wild, daily=S.mode==='daily'; holeHead();
  const fresh=shown!==JSON.stringify(H); setScene(H); stage.tee(S.pos,{cut:fresh}); stage.hideAim(); stage.overCam();
  put('',`<h2>${WORLDS[H.world].name}</h2><p class="dim">${daily?`Hole ${S.n+1} of 3`:S.node.type==='boss'?'Final hole of this course':S.node.type==='elite'?'Tough hole':'Hole '+(S.done+1)}, par ${H.par}, ${H.pin} yards</p>
    <div class="stack"><div class="deal" style="grid-template-columns:44px minmax(0,1fr)"><span class="round">${icon(H.weather)}</span><span><b>${W.name}</b><span>${W.text}</span></span></div>
    ${H.boss?`<div class="deal" style="grid-template-columns:44px minmax(0,1fr)"><span class="round">${icon(S.node?.type==='boss'?'boss':'elite')}</span><span><b>${BOSSES[H.boss].name}</b><span>${BOSSES[H.boss].text}${S.node?.type==='boss'?' Every stroke over par costs two balls.':''}</span></span></div>`:''}
    ${daily&&!D.seen?`<p class="dim">You get ${DAILY.clock} seconds to pick your cards, then stop the needle in the middle to hit it clean.</p>`:''}
    <button class="go" data-do="teeoff">Tee off</button></div>`);
}
function holeHead(){ const H=S.hole; heading(S.mode==='daily'?`Hole ${S.n+1} of 3`:`Hole ${S.done+(S.phase==='play'?1:0)}`,`Par ${H.par}, ${H.pin} yards${H.weather!=='clear'?', '+WEATHER[H.weather].name.toLowerCase():''}`) }

function playing(){
  const H=S.hole; holeHead(); setScene(H); stage.tee(S.pos); const daily=S.mode==='daily';
  const lie=R.zoneAt(H,S.pos), w=R.windNow(S);
  put('play',`${chips([['Strokes',S.strokes],['To flag',Math.abs(H.pin-S.pos)],['Wind',w?signed(w,' '):'Calm'],daily?['Points',num(S.points)]:['Balls',S.balls]])}
    <svg id="strip" aria-hidden="true"></svg><div id="say" aria-live="polite"></div>
    <div id="hand" class="${S.hand.length>5?'six':''}" style="--n:${Math.max(5,S.hand.length)}">${S.hand.map((c,i)=>fold(c,S,{tag:'button',cls:(S.fresh.includes(c.u)?'new ':'')+(S.charged===c.u?'zap':''),attr:`data-u="${c.u}" aria-pressed="false" style="animation-delay:${i*45}ms"`})).join('')}</div>
    <div class="row"><button class="go" id="hit">Hit it</button><button class="alt" id="swap">Swap</button></div>`);
  if(S.fresh.length) sfx.deal(S.fresh.length); S.fresh=[]; S.lie=lie; update(); if(daily) startClock();
}
function update(){
  if(!$('say')) return; const p=R.plan(S,S.sel), H=S.hole, fog=H.weather==='fog', one=S.sel.length===1&&S.hand.find(c=>c.u===S.sel[0]);
  for(const c of panel.querySelectorAll('.card')) c.setAttribute('aria-pressed',S.sel.includes(+c.dataset.u));
  $('hit').disabled=busy||!p.ok; $('swap').disabled=busy||!S.sel.length||!S.swaps; $('swap').textContent=`Swap (${S.swaps})`;
  const say=$('say');
  if(!S.sel.length) say.innerHTML=S.msg?`<strong>${S.msg[0]}</strong><span>${S.msg[1]}</span>`:H.weather!=='clear'?`<strong>${WEATHER[H.weather].name}</strong><span>${WEATHER[H.weather].text}</span>`:'<strong>Tap a club, then hit it</strong><span>Yellow swing cards change the distance. Use up to two.</span>';
  else if(!p.ok) say.innerHTML=one&&CARDS[one.id].text?`<strong>${CARDS[one.id].name}</strong><span>${about(one)}</span>`:`<span>${p.why}</span>`;
  else{
    const math=p.parts.map(x=>`<i class="${x.k==='club'?'club':x.k==='mul'?'mul':x.n==='wind'||COST_WORDS.includes(x.n)?'':'add'}">${x.k==='club'?x.v:x.k==='mul'?(x.v<1?'÷'+ +(1/x.v).toFixed(1):'×'+x.v):signed(x.v)}${x.k==='club'||(x.k==='mul'&&x.n!=='heat'&&x.n!=='Moe')?'':' '+x.n.toLowerCase()}</i>`).join('');
    const [t,c]=fog?['Somewhere out in the fog','']:p.zone==='hole'?['In the hole!','good']:p.zone==='green'?[`On the green, ${p.miss} yards out: ${many(p.putts,'putt')}`,'good']:p.wet?[p.zone==='water'?`In the ${nameOf(H,'water')}: `+(p.free?'Molly has you covered':'penalty stroke'):'Out of bounds: '+(p.free?'Molly has you covered':'penalty stroke'),'bad']:[`${p.skipAt!=null?'Skips to the':'Lands in the'} ${p.zone}, ${p.miss} yards left`,''];
    say.innerHTML=`<span class="math">${math}<b>= ${p.carry}</b></span><strong class="${c}">${t}</strong>`;
  }
  strip(p.ok?p:null,fog); if(p.ok&&!busy){ stage.showAim(S.pos,p,fog); stage.hold(CARDS[p.cards.find(R.isClub).id].art) } else stage.hideAim();
  for(const b of $('crew').children) b.classList.toggle('on',p.ok&&p.by.includes(b.dataset.tip));
}
const COST_WORDS=['rough','sand','crater','rain'];
// The flat yardage bar: every number is how far it is from your ball
function strip(p,fog){
  const el=$('strip'); if(!el) return; const H=S.hole, w=el.clientWidth||360, L=H.oob, X=y=>8+Math.min(L,Math.max(0,y))/L*(w-16), y0=22, hg=13, col={rough:'#2f8f4e',fair:'#86d24f',green:'#d3ff94',water:H.world==='volcano'?'#ff6a1a':H.world==='moon'?'#58e08a':'#3fa9f5',sand:'#ffe08a',crater:'#d98a6a'}, seg=(a,b,c)=>`<rect x="${X(a)}" y="${y0}" width="${Math.max(2,X(b)-X(a))}" height="${hg}" fill="${c}"/>`;
  let h=`<rect x="8" y="${y0-2}" width="${w-16}" height="${hg+4}" rx="6" fill="#05190f"/>`+seg(0,H.rough,col.rough)+seg(H.rough,H.green[0],col.fair)+seg(H.green[0],H.green[1],col.green)+seg(H.green[1],L,col.rough)+H.haz.map(z=>seg(z.a,z.b,col[z.t])).join('');
  const back=S.pos>H.pin, t=H.haz.filter(z=>back?z.b<S.pos&&z.a>H.pin-60:z.b>S.pos).map(z=>({x:(X(z.a)+X(z.b))/2,s:back?`${S.pos-z.b}–${S.pos-z.a}`:`${Math.max(0,z.a-S.pos)}–${z.b-S.pos}`,c:col[z.t]})); t.push({x:X(H.pin),s:String(Math.abs(H.pin-S.pos)),c:'#fff'});
  t.sort((a,b)=>a.x-b.x).forEach(o=>o.w=o.s.length*7.7+9); for(let i=1;i<t.length;i++) t[i].x=Math.max(t[i].x,t[i-1].x+(t[i].w+t[i-1].w)/2); for(let i=t.length-1,m=w;i>=0;i--){t[i].x=Math.min(t[i].x,m-t[i].w/2);m=t[i].x-t[i].w/2}
  if(t[0].x-t[0].w/2<0){ const keep=t.filter(o=>o.c==='#fff'||o.c===col.water); t.length=0; t.push(...keep.slice(-5)) }
  h+=t.map(o=>`<text x="${Math.max(o.w/2,o.x)}" y="${y0+hg+17}" text-anchor="middle" fill="${o.c}">${o.s}</text>`).join('');
  h+=`<path d="M${X(H.pin)} ${y0+hg}V2" stroke="#fff" stroke-width="2.200"/><path d="M${X(H.pin)} 2l12 4.500-12 4.500Z" fill="#ff4f3d"/><circle cx="${X(S.pos)}" cy="${y0+hg/2}" r="6.500" fill="#fff" stroke="#10241b" stroke-width="2"/>`;
  if(p&&!fog) h+=`<path d="M${X(p.to)} ${y0-1}l-7-11h14Z" fill="${p.wet?'#ff5a44':'#ffe27a'}" stroke="#10241b" stroke-width="1.500"/>`;
  el.innerHTML=h;
}

/* ---------- The daily shot clock and swing meter ---------- */
let clockT=0, lastTick=0;
function startClock(){ S.left??=DAILY.clock; $('clock').hidden=false; clearInterval(clockT); lastTick=performance.now(); drawClock(); clockT=setInterval(tickClock,100) }
function tickClock(){ const n=performance.now(), dt=Math.min(.5,(n-lastTick)/1000); lastTick=n; if(S?.mode!=='daily'||S.phase!=='play'||!S.teed){clearInterval(clockT);$('clock').hidden=true;return} if(busy||document.hidden||!$('sheet').hidden) return; const was=Math.ceil(S.left); S.left=Math.max(0,S.left-dt); const now=Math.ceil(S.left); if(now!==was){ if(now<=5&&now>0) sfx.tick(); if(now%5===0) save() } drawClock(); if(S.left<=0) timeUp() }
function drawClock(){ $('secs').textContent=Math.ceil(S.left); $('ring').style.strokeDashoffset=100-S.left/DAILY.clock*100; $('clock').classList.toggle('low',S.left<=5) }
function timeUp(){ let u=R.plan(S,S.sel).ok?S.sel:null; if(!u){ const c=S.hand.filter(R.isClub); u=[c[Math.floor(c.length/2)].u] } sfx.buzz(); toast('Time!','Your caddie swung for you.'); shoot([...u],{off:-10,sec:0,late:true}) }
function meter(us){
  const p=R.plan(S,us), big=p.clean>=200, pure=big?.038:p.clean<=80?.06:.048, sec=S.left; busy=true; update();
  $('hand').outerHTML=`<div id="meter" style="--p:${pure*100}%"><div id="bar"><div id="needle"></div></div><div class="ends"><span>Comes up short</span><span>Goes long</span></div></div>`; panel.querySelector('.row').innerHTML='<button class="go swingnow" id="swing" style="grid-column:1/-1">Swing!</button>';
  return new Promise(done=>{ const t0=performance.now(), pass=big?820:960; let x=0, over=false; const at=n=>{ const q=(n-t0)/pass, f=q%2; return [f<1?f:2-f,q] };
    const end=n=>{ if(over) return; over=true; removeEventListener('keydown',key); const [v,q]=at(n); x=v; const d=x-.5, a=Math.abs(d), off=q>6?-20:a<=pure?0:(a<=.13?5:a<=.27?10:20)*(d<0?-1:1); if($('needle')) $('needle').style.left=x*100+'%'; done({off,sec}) };
    const key=e=>{ if(e.code==='Space'||e.code==='Enter'){e.preventDefault();end(performance.now())} }; addEventListener('keydown',key); $('swing').addEventListener('pointerdown',()=>end(performance.now())); $('swing').addEventListener('click',()=>end(performance.now()));
    const go=n=>{ if(over||!$('needle')) return; const [v,q]=at(n); $('needle').style.left=v*100+'%'; q>6?end(n):requestAnimationFrame(go) }; requestAnimationFrame(go) });
}
const FEEL={0:'Pure!',5:'A touch long',10:'Long',20:'Way long','-5':'A touch short','-10':'Short','-20':'Chunked it'};

/* ---------- Taking a shot ---------- */
async function hit(){
  if(busy||!R.plan(S,S.sel).ok) return; const us=[...S.sel]; sfx.tap();
  if(S.mode==='daily'){ const m=await meter(us); if(m.off===0) sfx.pure(); else if(Math.abs(m.off)>=20) sfx.shank(); toast(FEEL[m.off],m.off?signed(m.off)+' yards':''); await wait(calm?0:D.fast?160:330); return shoot(us,m) }
  shoot(us,{});
}
async function shoot(us,o){
  busy=true; clearInterval(clockT); $('clock').hidden=true; const from=S.pos, H=S.hole, p=R.plan(S,us,o.off||0), power=Math.min(1,p.carry/280);
  stage.hideAim(); panel.classList.add('away'); fit(); stage.hold(CARDS[p.cards.find(R.isClub).id].art);
  const cheer=p.by.filter(b=>CREW[b]); if(cheer.length) stage.cheer(cheer);
  setTimeout(()=>sfx.whoosh(),330/stage.speed); const sw=stage.swingClub(power); await sw; sfx.hit(power); stage.burst(from,from?'grass':'grass',8);
  if(p.skipAt!=null){ await stage.flyBall(from,p.skipAt,p.carry); sfx.skip(); stage.burst(p.skipAt,'water',16); await stage.flyBall(p.skipAt,p.to,40,{skip:true}) } else await stage.flyBall(from,p.to,p.carry);
  if(p.zone==='water'){ sfx.splash(); stage.burst(p.to,'water',40); toast(H.world==='volcano'?'Sizzle!':H.world==='moon'?'Gooped!':'Splash!',p.free?'Molly finds it. No penalty.':'One penalty stroke.') }
  else if(p.zone==='out'){ sfx.shank(); toast('Out of bounds!',p.free?'Molly finds it. No penalty.':'One penalty stroke.') }
  else if(p.zone==='sand'||p.zone==='crater'){ sfx.sand(); stage.burst(p.to,'sand',26) } else { sfx.land(); stage.burst(p.to,'grass',12) }
  if(p.wet){ if(stage.ball) stage.ball.visible=false; await wait(calm?0:900/stage.speed) }
  if(p.zone==='green'||p.zone==='hole'){ stage.holeCam(); await wait(calm?0:420/stage.speed); let a=p.to; if(p.putts===2){ const m=H.pin+(a>H.pin?3:-3); sfx.putt(); await stage.roll(a,m,650); await wait(calm?0:260/stage.speed); a=m } if(Math.abs(a-H.pin)>.1){ if(p.putts) sfx.putt(); await stage.roll(a,H.pin,520) } sfx.cup(); if(stage.ball) stage.ball.visible=false }
  const r=R.play(S,us,o); S.left=DAILY.clock;
  if(S.phase==='play'){
    const left=Math.abs(S.hole.pin-S.pos), lie=R.zoneAt(S.hole,S.pos), cost=R.COST[lie]*(S.hole.boss==='thick'?2:1), clean=R.has(S,'sandy')&&lie!=='crater', next=clean?(lie==='sand'?'Sandy adds 30 to your next shot.':'Sandy gets you out clean.'):`Your next shot loses ${cost}.`;
    S.msg=r.wet?[r.zone==='water'?`In the ${nameOf(H,'water')}`:'Out of bounds',r.free?'No penalty. Hit again from the same spot.':'Hit again from the same spot.']:{fairway:['Fairway',left+' yards left.'],rough:['In the rough',left+' left. '+next],sand:['In the sand',left+' left. '+next],crater:['In a crater',left+' left. '+next]}[lie]||['Back on the tee',''];
    if(r.event?.t==='quake'){ toast('Earthquake!',`The flag moved ${Math.abs(r.event.step)} yards ${r.event.step<0?'closer to the tee':'further out'}.`); sfx.rumble(); const go=stage.rumble(); setScene(S.hole); await go; S.msg[1]=`The flag moved. ${left} left.${cost&&!r.wet?' '+next:''}` }
    if(r.event?.t==='meteor'){ sfx.meteor(); const spot=r.event.at??r.event.splash??Math.min(S.hole.oob-5,S.pos+30+rnd(60)); await stage.meteorHit(spot,{splash:r.event.splash!=null,onHit:()=>{sfx.boom();setScene(S.hole);stage.ball&&(stage.ball.visible=true)}}); if(r.event.at) S.msg[1]+=' New crater ahead.' }
  } else if(S.mode==='tour'){ D.bestHoles=Math.max(D.bestHoles,S.done); D.bestTour=Math.max(D.bestTour,S.points) }
  if(S.phase!=='play'&&!S.gaveUp){ const good=S.result.under; stage.burst(H.pin,'win',good?80:24); good?sfx.win():sfx.ok(); if(good) stage.cheer(S.crew,true); await wait(calm?0:(good?750:400)/stage.speed) } else if(S.phase!=='play') sfx.lose();
  busy=false; save(); render();
}

/* ---------- After a hole ---------- */
let counting=0;
function tally(then){
  const r=S.result, d=S.strokes-S.hole.par, run=++counting, cold=shown!==JSON.stringify(S.hole); setScene(S.hole); if(cold) stage.tee(S.pos); stage.holeCam(); stage.hideAim(); if(stage.golfer&&!S.gaveUp) stage.golfer.visible=false;
  put('',`<h2 class="big">${S.gaveUp?'Picked up':R.scoreName(S.strokes,S.hole.par)+(d<0?'!':'')}</h2><p class="dim">${many(S.strokes,'stroke')} on a par ${S.hole.par}.${then.note||''}</p><ul id="multis"></ul><div class="sum" id="sum"></div>${then.buttons}`);
  const box=$('multis'), sum=$('sum'), base=r.base+(r.base?r.speed:0); let x=1; const line=(n,v)=>{const l=document.createElement('li');l.innerHTML=`<span>${esc(n)}</span><b>${v}</b>`;box.append(l)}, show=total=>{sum.innerHTML=`<i>${num(base)}</i><i>×${+x.toFixed(2)}</i>${total===undefined?'':`<strong>${num(total)}</strong>`}`;fit()};
  if(!r.base){ sum.innerHTML='<strong>0 points</strong>'; return }
  (async()=>{ const gap=calm||S.counted?0:D.fast?130:260; line(R.scoreName(S.strokes,S.hole.par),num(r.base)); if(r.speed) line('Speed bonus','+'+r.speed); show(); if(gap) await wait(gap*1.3);
    for(const [i,[n,v]] of r.multi.entries()){ if(run!==counting) return; x+=v; line(n,'+'+v+' multi'); show(); if(gap){sfx.multi(i);await wait(gap)} } if(run!==counting) return; show(r.total); if(gap) sfx.coin(); S.counted=true })();
}
function scored(){
  holeHead(); const tour=S.mode==='tour';
  tally(tour?{note:S.change>0?` You win back ${many(S.change,'ball')}.`:S.change<0?` That costs you ${many(-S.change,'ball')}.`:'',buttons:`<div class="purse">${ballsRow(S.balls)}<b>+$${S.earned}</b></div><button class="go" data-do="claim">${S.node.type==='hole'?'Pick a card':'Meet a caddie'}</button>`}:{buttons:`<button class="go" data-do="next">${S.n<2?'Next hole':'See my card'}</button>`});
}
function ended(){
  if(S.hole?.pin&&shown!==JSON.stringify(S.hole)){setScene(S.hole);stage.tee(0)} stage.overCam(); if(S.mode==='daily') return dailyCard();
  heading('The Tour',WORLDS[S.map.world].name); const H=S.hole;
  put('',`<h2 class="big">${S.quit?'Called it a day':'Out of balls'}</h2><p>${!S.quit&&(S.gaveUp||S.strokes>H?.par)?`${R.scoreName(S.strokes,H.par)} on a ${BOSSES[H.boss]?BOSSES[H.boss].name.replace('The ','')+' ':''}${WEATHER[H.weather].name.toLowerCase()} hole did it. `:''}You played ${many(S.done,'hole')} and cleared ${many(S.act,'course')}.</p>
    <div class="sum"><strong>${num(S.points)} points</strong></div><p class="dim" style="text-align:center">${S.points>=D.bestTour?'Your best Tour yet.':`Your best is ${num(D.bestTour)}.`}</p>
    ${S.crew.length?`<div id="crewrow" style="display:flex;justify-content:center;gap:8px;margin:0 0 16px">${S.crew.map(id=>`<span style="width:52px">${face(id)}</span>`).join('')}</div>`:''}
    <div id="standing"></div><div class="row even"><button class="go" data-do="share">Copy score</button><button class="alt" data-do="newtour">New Tour</button></div>`);
  if(live()) standing();
}
function dailyCard(){
  const t=R.toPar(S), n=S.plan.n; heading('Daily #'+n,'');
  put('',`<h2 class="big">${overUnder(t)}</h2><p>${num(S.points)} points with ${CREW[S.crew[0]].name} on the bag.${D.streak>1&&D.lastDone===S.key?` That's ${D.streak} days in a row.`:S.points>=D.bestPoints?' Your best daily yet.':` Your best is ${num(D.bestPoints)}.`}</p>
    <div class="slip">${S.holes.map(h=>`<div><b>Par ${h.par}</b><span class="marks">${marks(h)}</span><span>${num(h.points)}</span></div>`).join('')}</div>
    <div id="standing"></div><div class="row even"><button class="go" data-do="share">Copy score</button><button class="alt" data-do="tour">Play the Tour</button></div><p class="dim" style="margin:14px 0 0;text-align:center">Next daily in ${untilNext()}.</p>`);
  if(live()) standing();
}
async function standing(){
  const el=$('standing'), daily=S.mode==='daily'; if(!el) return;
  if(!Net.me?.name){ el.innerHTML=`<div class="join"><span><b>Save your score</b>Get on the leaderboard and keep your streak on any phone.</span><button class="alt" data-do="account">${Net.me?'Pick a name':'Sign up'}</button></div>`; return fit() }
  if(!daily&&!S.done) return; const G=S;
  if(!S.sent){ el.innerHTML='<p class="dim">Saving your score&hellip;</p>'; try{ await post() }catch(e){ if(S!==G||!$('standing')) return; $('standing').innerHTML=`<p class="dim">${esc(e.message)}</p>${e.code===400?'':'<button class="text" data-do="retry">Try again</button>'}`; return fit() } }
  try{ const a=await (daily?Net.boards.day(S.key):Net.boards.tour()); if(S===G&&$('standing')) $('standing').innerHTML=boardList(a,daily?'day':'tour',5) }catch(e){ if($('standing')) $('standing').innerHTML='' } fit();
}
const boardList=(a,kind,max=60)=>{ const rows=a.slice(0,max), mine=a.find(x=>x.me); if(mine&&!rows.includes(mine)) rows.push(mine); return `<ol class="board">${rows.map(x=>`<li class="${x.me?'me':''}"><b>${x.place}</b>${face(CREW[x.face]?x.face:'bob')}<span>${esc(x.name)}</span><span>${kind==='day'?overUnder(x.to_par):kind==='tour'?many(x.holes,'hole'):many(x.played,'round')}</span><b>${num(x.points)}</b></li>`).join('')}</ol>` };
function shareText(){
  const sq={fairway:'🟩',rough:'🟫',sand:'🟨',crater:'🟧',water:'🟦',out:'🟥',green:'⛳',hole:'⭐'}, url=live()?'\n'+SITE.url:'';
  if(S.mode!=='daily') return `Stacked Bag, The Tour\n${num(S.points)} points, ${many(S.done,'hole')}, ${many(S.act,'course')} cleared\nCrew: ${S.crew.map(id=>CREW[id].name).join(', ')}${url}`;
  return `Stacked Bag #${S.plan.n}: ${overUnder(R.toPar(S)).toLowerCase()}, ${num(S.points)} points\n`+S.holes.map(h=>`Par ${h.par} ${h.log.map(l=>sq[l.zone]+'⚪'.repeat(l.putts)).join('')}`).join('\n')+url;
}

/* ---------- The Tour ---------- */
let offerPending=null;
function draft(){
  const first=S.why==='start', full=S.crew.length>=TOUR.maxCrew; heading('The Tour',first?'Five balls, one bag, no timer':`${many(S.done,'hole')} played`); backdropForTour();
  if(offerPending) return put('',`${purse()}<h2>Who goes home?</h2><p class="dim">Your cart fits five. Pick who ${CREW[offerPending].name} replaces.</p><div class="stack">${S.crew.map(id=>who(id,'data-do="fire"')).join('')}</div><button class="text" data-do="unpend">Go back</button>`);
  put('',`${purse()}<h2>${first?'Hire your first caddie':S.why==='boss'?'You cleared the course!':'A caddie wants in'}</h2><p class="dim">${first?'Caddies change the rules, and their powers stack. Go over par and you lose balls. Run out and the Tour is over.':'Pick one to join your crew.'}</p><div class="stack">${S.offer.map(id=>who(id,'data-do="hire"')).join('')}</div>${first?'':`<button class="text" data-do="skip">${full?'Keep my crew as it is':'No thanks'}</button>`}`);
}
function backdropForTour(){ const w=S.map.world; if(stage.H?.world!==w) setScene(R.genHole(R.dice(S.seed+w),4,{world:w,weather:w==='moon'?'moon':'clear'})); stage.tee(0); stage.hideAim(); stage.overCam() }
function loot(){ heading('The Tour',`${many(S.done,'hole')} played`); put('',`${purse()}<h2>Add a card to your bag</h2><p class="dim">You have ${S.bag.length} cards. A small bag shows you the good ones more often.</p><div class="stack">${S.offer.map((c,i)=>`<button class="deal" data-do="take" data-i="${i}">${fold(c,null)}<span><b>${CARDS[c.id].name}${c.up?' +':''}</b><span>${about(c)}</span></span><span></span></button>`).join('')}</div><button class="text" data-do="skip">Skip it</button>`) }
function map(){
  heading(WORLDS[S.map.world].name,`Course ${S.act+1}, ${many(S.done,'hole')} played`); backdropForTour(); const rows=S.map.rows, open=R.openNodes(S), nr=S.row+1, n=rows.length; if(picked!=null&&!open.includes(picked)) picked=null; if(picked==null&&open.length===1) picked=open[0];
  const px=(l,r)=>rows[r].length===1?50:17+l*33, py=r=>100-(r+.5)/n*100, at=(l,r)=>`left:${px(l,r)}%;top:${py(r)}%`;
  let lines=''; rows.forEach((row,r)=>row.forEach((a,l)=>a.next.forEach(m=>{ const been=S.path[r]===l&&S.path[r+1]===m, can=r===S.row&&l===S.lane; lines+=`<line x1="${px(l,r)}" y1="${py(r)}" x2="${px(m,r+1)}" y2="${py(r+1)}" stroke="${been?'#ffe27a':can?'#fff':'#3d8a68'}" stroke-width="${been||can?4:2.500}" stroke-dasharray="${been?'none':'2 7'}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` })));
  const spots=rows.map((row,r)=>row.map((a,l)=>{ const can=r===nr&&open.includes(l), been=S.path[r]===l; return `<button class="${been?'been':can?'can':''} ${a.type} ${can&&picked===l?'sel':''}" style="${at(l,r)}" data-do="${can?'node':'peek'}" data-r="${r}" data-l="${l}" aria-label="${NODES[a.type].name}${a.weather?', '+WEATHER[a.weather].name:''}">${icon(a.type)}${a.weather&&a.weather!=='clear'?`<span class="wx">${icon(a.weather)}</span>`:''}</button>` }).join('')).join('');
  const s=picked!=null?rows[nr][picked]:null;
  put('',`${purse()}<div id="map"><svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${spots}</div><div id="spot">${s?spotText(s):'<b>Pick your next stop</b><span class="dim">Tap a glowing spot. You work your way up to the final hole.</span>'}</div><button class="go" data-do="gonode" ${s?'':'disabled'}>Go</button>`);
}
const spotText=s=>`<b>${NODES[s.type].name}${s.weather?': '+WEATHER[s.weather].name.toLowerCase():''}</b><span>${[s.boss?BOSSES[s.boss].name+'. '+BOSSES[s.boss].text:'',s.weather?WEATHER[s.weather].text:'',NODES[s.type].text||''].filter(Boolean).join(' ')}</span>`;
function shop(){
  heading('Pro shop',WORLDS[S.map.world].name); backdropForTour(); const sh=S.shop, full=S.crew.length>=TOUR.maxCrew, drop=R.dropCost(S);
  if(offerPending) return put('',`${purse()}<h2>Who goes home?</h2><p class="dim">Your cart fits five. Pick who ${CREW[offerPending].name} replaces.</p><div class="stack">${S.crew.map(id=>who(id,'data-do="fire"')).join('')}</div><button class="text" data-do="unpend">Go back</button>`);
  put('',`${purse()}<div class="stack">${sh.crew.map(c=>`<button class="who" data-do="buycrew" data-who="${c.id}" ${S.cash<c.cost?'disabled':''}>${face(c.id)}<span><b>${CREW[c.id].name}</b><span>${CREW[c.id].text}</span></span><span class="cost">$${c.cost}</span></button>`).join('')}
    ${sh.cards.map((c,i)=>`<button class="deal" data-do="buycard" data-i="${i}" ${S.cash<c.cost?'disabled':''}>${fold(c,null)}<span><b>${CARDS[c.id].name}${c.up?' +':''}</b><span>${about(c)}</span></span><span class="cost">$${c.cost}</span></button>`).join('')}</div>
    <div class="row even" style="margin:14px 0"><button class="alt" data-do="buyball" ${S.cash<sh.ball||S.balls>=TOUR.maxBalls?'disabled':''}>A ball, $${sh.ball}</button><button class="alt" data-do="dropcard" ${S.cash<drop||sh.dropped?'disabled':''}>Toss a card, $${drop}</button></div><button class="go" data-do="leave">Leave the shop</button>`);
}
function rest(){ heading('19th hole',WORLDS[S.map.world].name); backdropForTour(); put('',`${purse()}<h2>Take a breather</h2><p class="dim">You only have time for one.</p><div class="stack"><button class="deal" style="grid-template-columns:44px minmax(0,1fr)" data-do="drink"><span class="round">${icon('rest')}</span><span><b>Grab a drink</b><span>Win back 3 balls.</span></span></button><button class="deal" style="grid-template-columns:44px minmax(0,1fr)" data-do="tune" ${S.bag.some(c=>!c.up)?'':'disabled'}><span class="round">${icon('bag')}</span><span><b>Hit the range</b><span>Tune up one card for good.</span></span></button></div>`) }
function event(){ const e=EVENTS[S.event]; heading('Who knows',WORLDS[S.map.world].name); backdropForTour(); if(S.told) return put('',`${purse()}${picture(e.art)}<h2 style="text-align:center">${e.name}</h2><p style="text-align:center">${S.told}</p><button class="go" data-do="leave">Keep going</button>`);
  put('',`${purse()}${picture(e.art)}<h2 style="text-align:center">${e.name}</h2><p style="text-align:center">${e.text}</p><div class="stack">${e.picks.map((p,i)=>`<button class="deal" style="grid-template-columns:minmax(0,1fr)" data-do="choose" data-i="${i}" ${!p.ok||p.ok(S)?'':'disabled'}><span><b>${p.t}</b><span>${p.s}</span></span></button>`).join('')}</div>`) }

/* ---------- Pop-up sheets ---------- */
function sheet(html){ $('sheet').innerHTML=`<div role="dialog" aria-modal="true">${html}</div>`; $('sheet').hidden=false; $('sheet').querySelector('button')?.focus({preventScroll:true}) }
const shut=()=>{ $('sheet').hidden=true; $('sheet').innerHTML='' };
const CLOSE='<button class="go" data-do="shut" style="margin-top:8px">Done</button>';
const sorted=a=>[...a].sort((x,y)=>(CARDS[y.id].yards||0)-(CARDS[x.id].yards||0)||x.id.localeCompare(y.id));
function bagSheet(){ const a=sorted(S.bag); sheet(`<h2>Your bag</h2><p class="dim">${S.bag.length} cards${S.phase==='play'?`, ${S.deck.length} still to draw`:''}. Tap one to see what it does.</p><div class="bag">${a.map(c=>fold(c,null,{tag:'button',attr:`data-do="tell" data-u="${c.u}"`})).join('')}</div><p id="tell" style="min-height:44px">&nbsp;</p>${CLOSE}`) }
function pickSheet(title,text,f,act){ sheet(`<h2>${title}</h2><p class="dim">${text}</p><div class="bag">${sorted(S.bag.filter(f)).map(c=>fold(c,null,{tag:'button',attr:`data-do="choosecard" data-u="${c.u}"`})).join('')}</div><p id="tell" style="min-height:44px">Tap a card.</p><button class="go" id="sure" data-do="${act}" disabled>Pick a card</button><button class="text" data-do="shut">Never mind</button>`) }
function helpSheet(){ sheet(`<h2>How to play</h2><ul class="list" style="margin:12px 0"><li>Pick one club and up to two yellow swing cards. The bar under the hole shows how far away everything is.</li><li>Land on the green and you putt out. Within 5 yards of the flag takes one putt, anywhere else on it takes two.</li><li>Rough costs your next shot 15 yards, sand costs 30. Water and out of bounds cost a penalty stroke.</li><li>Don't like your hand? Select the bad cards and swap them.</li></ul><h3>The daily</h3><p>Three holes, one try, and everyone gets the same cards, wind and weather. You have ${DAILY.clock} seconds per shot. After you pick, stop the needle in the middle to hit it clean. Seconds you don't use are worth points.</p><h3>The Tour</h3><p>Choose your path up the map. Holes pay cash and cards, tough holes pay a caddie. Every stroke over par costs a ball, and an eagle wins one back. No timer.</p><h3>Points and multis</h3><p>A good score on the hole sets your base. Everything clever you do adds to the multi, like holing out, beating the weather, skipping off water or stringing birdies together.</p><h3>Weather</h3><ul class="list">${Object.entries(WEATHER).filter(([,w])=>w.wild).map(([k,w])=>`<li><b>${w.name}.</b> ${w.text}</li>`).join('')}</ul>${CLOSE}`) }
function settingsSheet(){ const t=(k,n,s)=>`<button class="set" role="switch" aria-checked="${!!D[k]}" data-do="toggle" data-k="${k}"><span>${n}<small>${s}</small></span><i></i></button>`; sheet(`<h2>Settings</h2>${t('sound','Sound','Swings, splashes and thunder')}${t('fast','Fast mode','Quicker swings and ball flight')}${t('low','Simple graphics','Saves battery. Turns on by itself if things get choppy')}${CLOSE}`) }
const TABS={day:'Today',all:'All time',tour:'The Tour',mine:'Mine'};
async function boardSheet(tab){
  tab=typeof tab==='string'?tab:live()?'day':'mine'; const mine=D.history.slice(-30).reverse();
  sheet(`<h2>Scores</h2>${live()?`<div class="tabs" role="tablist">${Object.entries(TABS).map(([k,n])=>`<button role="tab" aria-selected="${k===tab}" data-do="tab" data-k="${k}">${n}</button>`).join('')}</div>`:''}<div id="lb" style="min-height:180px">${tab!=='mine'?'<p class="dim">Loading&hellip;</p>':mine.length?`<ol class="board plain">${mine.map(h=>`<li><b>#${h.n}</b><span>${new Date(h.key+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span><span>${overUnder(h.par)}</span><b>${num(h.points)}</b></li>`).join('')}</ol>`:'<p class="dim">Finish a daily and it shows up here.</p>'}</div>${CLOSE}`);
  if(tab==='mine') return; const still=()=>$('lb')&&$('sheet').querySelector(`[data-k="${tab}"][aria-selected=true]`);
  try{ const a=await (tab==='day'?Net.boards.day(today()):Net.boards[tab]()); if(still()) $('lb').innerHTML=a.length?boardList(a,tab):`<p class="dim">${tab==='day'?'Nobody has posted a score today. Go first.':'Nothing here yet. Be the first.'}</p>` }catch(e){ if(still()) $('lb').innerHTML='<p class="dim">Can\'t reach the scoreboard right now.</p>' }
}

/* ---------- Accounts ---------- */
let chosen='bob';
const faces=()=>`<div class="faces" role="group" aria-label="Pick a face">${Object.keys(CREW).map(id=>`<button type="button" data-do="pickface" data-k="${id}" aria-label="${CREW[id].name}" aria-pressed="${id===chosen}">${face(id)}</button>`).join('')}</div>`;
const nameField=(v='')=>`<label>Player name<input id="pname" name="nickname" autocomplete="nickname" minlength="3" maxlength="16" pattern="[A-Za-z0-9][A-Za-z0-9 _.\\-]{1,14}[A-Za-z0-9]" title="3 to 16 letters and numbers" required value="${esc(v)}"></label>`;
function accountSheet(tab){
  const me=Net.me; if(me&&me.name&&tab!=='edit') return profileSheet();
  if(me){ chosen=me.face||chosen; sheet(`<h2>${me.name?'Edit your player':'Pick your player name'}</h2><form class="form" data-form="profile">${nameField(me.name)}<span>Pick a face</span>${faces()}<p class="err" role="alert"></p><button class="go">Save</button></form>${me.name?'<button class="text" data-do="account">Never mind</button>':''}`); showFace(); return }
  const up=tab!=='login'; if(up) chosen=Object.keys(CREW)[rnd(Object.keys(CREW).length)];
  sheet(`<h2>${up?'Sign up':'Welcome back'}</h2><div class="tabs" role="tablist"><button role="tab" aria-selected="${up}" data-do="account">Sign up</button><button role="tab" aria-selected="${!up}" data-do="login">Log in</button></div>
    <form class="form" data-form="${up?'signup':'login'}">${up?nameField():''}<label>Email<input id="email" type="email" autocomplete="email" required></label><label>Password<input id="pass" type="password" autocomplete="${up?'new-password':'current-password'}" minlength="8" maxlength="72" required></label>${up?`<span>Pick a face</span>${faces()}`:''}<p class="err" role="alert"></p><button class="go">${up?'Create my account':'Log in'}</button>${up?'<p class="fine">Free. Your progress on this device comes with you. You must be 13 or older. <a href="privacy.html" target="_blank" rel="noopener">What we store</a></p>':''}</form><button class="text" data-do="shut">Not now</button>`); showFace();
}
function profileSheet(){ const me=Net.me; sheet(`<div class="meet">${face(me.face)}<span><h2>${esc(me.name)}</h2><span class="dim">${esc(me.email||'')}</span></span></div>${chips([['Streak',streak()],['Dailies',D.played],['Best daily',num(D.bestPoints)],['Tour best',num(D.bestTour)]])}<p class="dim" style="margin:12px 0">Your progress saves to your account as you play.</p><div class="stack"><button class="go" data-do="shut">Done</button><div class="row even"><button class="alt" data-do="editme">Edit player</button><button class="alt" data-do="logout">Log out</button></div></div><button class="text" data-do="erase">Delete my account</button>`) }
const showFace=()=>$('sheet').querySelector('.faces [aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'});
document.addEventListener('submit',async e=>{
  const f=e.target.closest('[data-form]'); if(!f) return; e.preventDefault(); const kind=f.dataset.form, err=f.querySelector('.err'), b=f.querySelector('.go'), label=b.textContent, v=id=>f.querySelector('#'+id)?.value.trim();
  err.textContent=''; b.disabled=true; b.textContent='One second…';
  try{
    if(kind==='signup'){ if(await Net.signUp({email:v('email'),password:f.querySelector('#pass').value,name:v('pname'),face:chosen})==='confirm'){ sheet(`<h2>Check your email</h2><p style="margin:8px 0 14px">We sent a link to confirm your account. Tap it, then log in here.</p>${CLOSE}`); return } }
    else if(kind==='login') await Net.logIn({email:v('email'),password:f.querySelector('#pass').value}); else await Net.saveProfile(v('pname'),chosen);
    if(kind!=='profile') await sync(); else await post().catch(()=>{}); const fresh=Net.me.name; if(S&&S.phase==='over'&&D[S.mode]) S=D[S.mode]; else if(S&&kind!=='profile') S=D[S.mode]||null; if(fresh) shut(); else accountSheet(); render(); if(fresh){ sfx.win(); toast(kind==='login'?'Welcome back':kind==='signup'?'You\'re in':'Saved',kind==='signup'?'Your progress is safe now.':'') }
  }catch(x){ if(Net.me&&!Net.me.name&&kind==='signup'){ await sync().catch(()=>{}); accountSheet(); render(); const n=$('sheet').querySelector('.err'); if(n) n.textContent=x.message; return } err.textContent=x.message; b.disabled=false; b.textContent=label }
});
function pauseSheet(){ sheet(`<h2>${S.mode==='daily'?'Daily #'+S.plan.n:'The Tour'}</h2><p class="dim">Your game is saved as you go.</p><div class="stack" style="margin:12px 0"><button class="go" data-do="shut">Keep playing</button><button class="alt" data-do="home">Main menu</button><button class="alt" data-do="help">How to play</button><button class="alt" data-do="settings">Settings</button></div>${S.mode==='tour'&&S.phase!=='over'?'<button class="text" data-do="quit">Give up this Tour</button>':''}`) }

/* ---------- Buttons ---------- */
const go=()=>{save();render()}, act=a=>{const ok=R.act(S,a);if(ok){offerPending=null;picked=null}return ok};
const startTour=()=>{S=R.newTour('tour-'+Date.now()+'-'+rnd(1e6));offerPending=picked=null;go()};
const DO={
  daily(){const k=today();S=D.daily?.key===k&&D.daily.v===3?D.daily:R.newDaily(k);go()}, tour(){if(D.tour&&D.tour.v===3&&D.tour.phase!=='over'){S=D.tour;go()}else startTour()}, newtour:startTour,
  home(){shut();if(S)S.sel=[];save();S=null;clearInterval(clockT);render()}, pause:pauseSheet, help:helpSheet, settings:settingsSheet, board:()=>boardSheet(), tab(b){boardSheet(b.dataset.k);sfx.tap()},
  account:()=>accountSheet(), login:()=>accountSheet('login'), editme:()=>accountSheet('edit'), pickface(b){chosen=b.dataset.k;for(const x of $('sheet').querySelectorAll('.faces button'))x.setAttribute('aria-pressed',x===b);sfx.tap()},
  async logout(){const o=Object.fromEntries(SAVED.map(k=>[k,D[k]]));await Net.push(o).catch(()=>{});await Net.logOut().catch(()=>{});leave()},
  async erase(b){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete everything for good';return}b.textContent='Deleting…';try{await Net.removeAccount();leave();toast('Account deleted')}catch(e){b.textContent=e.message}},
  bag:bagSheet, shut,
  quit(b){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to give up';return}shut();act({t:'quit'});go()},
  teeoff(){S.teed=true;D.seen=true;sfx.ok();go()},
  next(){S.counted=false;S.teed=false;R.nextDaily(S);if(S.phase==='over')finishDaily();go()}, claim(){S.counted=false;S.teed=false;act({t:'claim'});go()},
  hire(b){const id=b.dataset.who;if(S.crew.length>=TOUR.maxCrew){offerPending=id;render();return}act({t:'hire',id});sfx.ok();go()},
  fire(b){const id=offerPending;if(act({t:S.phase==='shop'?'buycrew':'hire',id,fire:b.dataset.who}))sfx.ok();offerPending=null;go()}, unpend(){offerPending=null;render()}, skip(){act({t:'skip'});go()}, leave(){act({t:'leave'});go()},
  take(b){act({t:'take',i:+b.dataset.i});sfx.deal(2);go()},
  node(b){const l=+b.dataset.l;if(picked===l)return DO.gonode();picked=l;sfx.tap();const t=panel.scrollTop;map();panel.scrollTop=t}, peek(b){const s=S.map.rows[b.dataset.r][b.dataset.l];$('spot').innerHTML=spotText(s);sfx.tap()}, gonode(){if(picked==null)return;const l=picked;picked=null;S.teed=false;if(act({t:'node',l})){sfx.whoosh();go()}},
  buycrew(b){const c=S.shop.crew.find(c=>c.id===b.dataset.who);if(S.cash<c.cost)return;if(S.crew.length>=TOUR.maxCrew){offerPending=c.id;render();return}if(act({t:'buycrew',id:c.id}))sfx.coin();go()},
  buycard(b){if(act({t:'buycard',i:+b.dataset.i}))sfx.coin();go()}, buyball(){if(act({t:'buyball'}))sfx.coin();go()},
  dropcard(){pickSheet('Toss a card','It leaves your bag for good.',()=>true,'reallydrop')}, reallydrop(b){if(act({t:'drop',u:+b.dataset.u})){sfx.coin();shut();go()}else{$('tell').textContent='You need at least six cards and three clubs.'}},
  drink(){act({t:'drink'});sfx.ok();go()}, tune(){pickSheet('Tune up a card','The upgrade is permanent.',c=>!c.up,'reallytune')}, reallytune(b){act({t:'tune',u:+b.dataset.u});sfx.pure();shut();go()},
  choosecard(b){for(const c of $('sheet').querySelectorAll('.card'))c.setAttribute('aria-pressed',c===b);const c=S.bag.find(c=>c.u==b.dataset.u),s=$('sure');s.disabled=false;s.dataset.u=c.u;const tune=s.dataset.do==='reallytune';s.textContent=(tune?'Tune the ':'Toss the ')+CARDS[c.id].name;$('tell').textContent=tune?R.upText(c.id):about(c);sfx.tap()},
  tell(b){const c=S.bag.find(c=>c.u==b.dataset.u);$('tell').textContent=CARDS[c.id].name+': '+about(c);sfx.tap()},
  choose(b){act({t:'choose',i:+b.dataset.i});sfx.ok();go()}, retry:standing,
  toggle(b){const k=b.dataset.k;D[k]=!D[k];b.setAttribute('aria-checked',D[k]);if(k==='sound'){sound.on=D.sound;sfx.weather(D.sound?stage.H?.weather:'')}if(k==='fast')stage.speed=D.fast?1.9:1;if(k==='low'){stage.setLow(D.low);frames=999}sfx.tap();save()},
  async share(b){const t=shareText();try{await navigator.clipboard.writeText(t);b.textContent='Copied!';toast('Copied','Paste it anywhere.')}catch(e){if(!$('copytext')){b.parentNode.insertAdjacentHTML('afterend','<textarea id="copytext" readonly aria-label="Your score, ready to copy"></textarea>')}$('copytext').value=t;$('copytext').focus();$('copytext').select();fit()}}
};
function leave(){ Object.assign(D,blank(),{owner:null}); cloudLast=''; S=null; keep(); shut(); render() }
function finishDaily(){ D.bestPoints=Math.max(D.bestPoints,S.points); const t=R.toPar(S); if(D.bestDaily===null||t<D.bestDaily) D.bestDaily=t; if(!D.history.some(h=>h.key===S.key)) D.history.push({key:S.key,n:S.plan.n,par:t,points:S.points}); if(D.lastDone!==S.key){ D.streak=D.lastDone===dayBefore(S.key)?D.streak+1:1; D.lastDone=S.key; D.played++ } }
document.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(e.target.id==='sheet') return shut(); if(!b||b.disabled) return;
  if(b.id==='hit') return hit(); if(b.id==='swap'){ if(!busy&&R.swap(S,[...S.sel])){sfx.deal(3);save();playing()} return }
  if(b.dataset.tip){ const c=CREW[b.dataset.tip]; toast(c.name,c.text); sfx.tap(); return }
  if(b.classList.contains('card')&&b.dataset.u!==undefined&&!b.dataset.do){ if(busy) return; const u=+b.dataset.u; const on=!S.sel.includes(u); S.sel=on?[...S.sel,u]:S.sel.filter(x=>x!==u); on?sfx.lift():sfx.drop(); update(); return }
  const f=DO[b.dataset.do]; if(f&&!(busy&&b.dataset.do!=='shut')){ if(!['shut','toggle','tell','choosecard','node','peek'].includes(b.dataset.do)) sfx.tap(); f(b) }
});
$('view').addEventListener('pointerdown',()=>{ if(busy&&!D.fast){ stage.speed=3.2; const t=setInterval(()=>{if(!busy){stage.speed=D.fast?1.9:1;clearInterval(t)}},80) } });
addEventListener('keydown',e=>{ if(e.target.matches('input,textarea')) return; if(e.key==='Escape'&&!$('sheet').hidden) return shut(); if(S?.phase!=='play'||!S.teed||busy||!$('sheet').hidden) return; const i=+e.key-1; if(i>=0&&i<S.hand.length) panel.querySelectorAll('.card')[i].click(); else if(e.key==='Enter'&&e.target===document.body) hit(); else if(e.key==='s') $('swap').click() });
for(const ev of ['pagehide','visibilitychange']) addEventListener(ev,save,true);
setInterval(()=>{ if(!S&&$('sheet').hidden) render() },60000);
Net.init(()=>{leave()}).then(async()=>{ if(!live()) return; if(Net.me){ await sync(); if(S&&!busy&&S.phase!=='play') S=D[S.mode]||S } if(!S) render() }).catch(e=>console.warn('online',e));

/* ---------- Start ---------- */
const hot=window.claude?.hot; hot?.snapshot?.(()=>({v:3,S}));
const boot=d=>{ if(d?.v===3&&d.S) S=d.S; render() };
hot?.ready?hot.ready(boot):boot(hot?.data);
if(window.__still) window.game={R,stage,get S(){return S},set S(v){S=v},D,render,sheets:{helpSheet,settingsSheet,boardSheet,bagSheet},shoot,Net};
