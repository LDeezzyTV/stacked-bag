// Screens, buttons and the flow of the game. Rules are in rules.js, the 3D world is in scene.js.
import * as R from './rules.js';
import {sfx,sound} from './sound.js';
import {art,icon,picture} from './art.js';
import {FACES} from './faces.js';
import * as Net from './online.js';
import * as Portal from './portal.js';
import * as Party from './party.js';
const PARTY=false;   // live party rounds are switched off for now. Set to true to bring back the button, the help and party links
import * as Count from './count.js';
import * as Pin from './pin.js';
import * as Trio from './trio.js';
import * as Flat from './flat.js';
const {SITE,live}=Net;
const {CARDS,CREW,WEATHER,WORLDS,BOSSES,NODES,EVENTS,TOUR,DAILY,TIERS,TRICKS,THEMES,MISHAPS}=R;

const $=id=>document.getElementById(id), panel=$('panel'), rnd=n=>Math.floor(Math.random()*n), wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const signed=(v,s='')=>v>0?'+'+s+v:v<0?'−'+s+-v:'0', many=(n,w)=>n+' '+w+(n===1?'':'s');
// 12,345 stays as it is. Silly late game numbers turn into 4.21B
const num=n=>{ if(n<1e6) return Math.round(n).toLocaleString('en-US'); const i=Math.min(4,Math.floor(Math.log10(n)/3)-2); return (n/10**(6+i*3)).toPrecision(3)+['M','B','T','Q','Qi'][i] };
const mult=x=>x>=1000?num(x):String(+x.toFixed(x>=100?0:x>=10?1:2));
const overUnder=d=>d===0?'Even par':Math.abs(d)+(d<0?' under':' over');
// The daily changes at midnight UTC, so the whole world is always on the same one
const keyOf=t=>new Date(t).toISOString().slice(0,10), DAY=864e5;
const today=()=>keyOf(Date.now()), dayBefore=k=>keyOf(Date.parse(k)-DAY);
const nameOf=(H,t)=>t==='water'?(H.world==='volcano'?'lava':H.world==='moon'?'goo':H.weather==='snow'?'ice':'water'):t==='trees'?({desert:'cactus',moon:'crystals',volcano:'burnt trees'}[H.world]||'trees'):t;
const far=v=>v>20?Math.round(v/5)*5:v, sideways=v=>v?Math.abs(v)+(v<0?' left':' right'):'straight';
const listOf=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);

/* ---------- What this browser remembers ---------- */
const blank=()=>({daily:null,tour:null,lastDone:null,streak:0,played:0,bestDaily:null,bestPoints:0,bestHoles:0,bestTour:0,history:[],tricks:{},tiers:{},best:null,rk:0,heat:0,remind:0,from:null,credited:false,friends:0,gold:0});
const SAVED=[...Object.keys(blank()),'seen'];
let D={...blank(),owner:null,sound:true,fast:false,pick:true,level:'auto',auto:matchMedia('(pointer:coarse)').matches?1:2,seen:false,rook:null,all:null};
try{
  const now=localStorage.getItem('stackedbag.v4'), old=JSON.parse(localStorage.getItem('stackedbag.v3')||'null');
  if(now) Object.assign(D,JSON.parse(now)); else if(old) for(const k of ['lastDone','streak','played','owner','sound','fast']) D[k]=old[k]??D[k]; // scores were on another scale before
}catch(e){}

const touch=matchMedia('(pointer:coarse)').matches; if(D.gfx!==3){ D.gfx=3; D.res=1; D.auto=touch?1:2 }   // older versions could push a phone up to desktop graphics
// The flat pin is in preview: stackedbag.app/?new=1 turns it on for this browser, ?new=0 turns it off
const FLAT='stackedbag.flat';
// The flat 2D preview is retired: Logan picked the cleaned-up 3D pin. Anyone who turned it on goes back to 3D
try{ localStorage.removeItem(FLAT); const q=new URLSearchParams(location.search); if(q.has('new')){ q.delete('new'); history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')) } }catch(e){}
const flatOn=()=>false;
// While the flat pin is up the 3D isn't drawn, and if the pin is the first thing you see the 3D doesn't even load until you leave it
let flatNow=false, started3D=false;
const want3D=()=>{ if(started3D) return; started3D=true; load3D() };
const tapAt=(e,t0)=>{ const n=performance.now(), t=e?.timeStamp; return t>t0&&t<=n?t:n };   // when the tap actually landed, even if a slow frame held it up
const fits=G=>G&&G.v===4&&G.rv===R.VERSION?G:null;         // a saved game from older rules can't be finished
let S=null, busy=false, picked=null, pend=null;   // pend: a Tour pick waiting for its confirm button                       // S is the game on screen, or null on the menu
const keep=()=>{ creditFriend(); try{localStorage.setItem('stackedbag.v4',JSON.stringify(D))}catch(e){} };
const save=()=>{ if(S?.party){ remember(); report(); return keep() } if(S&&!S.plain) D[S.mode]=S; keep(); cloud() };
const flagged=()=>S?.mode==='pin'||S?.mode==='trio';   // the two closest-to-the-pin modes share the clean look
const clean=()=>!S||flagged(), menuHole=()=>Pin.holeOf(today());   // the menu stands on today's pin, so opening it has nothing to load
const holesOf=()=>S?.party?S.party.holes:DAILY.holes;
const aside=()=>!!S&&!!(S.party||S.plain);       // rounds that aren't the Tour
/* Signed-in players also save to their account, a moment after anything changes */
let cloudT=0, cloudLast='';
function cloud(now){ if(!Net.me||D.owner!==Net.me.id) return; clearTimeout(cloudT); cloudT=setTimeout(async()=>{ const o=Object.fromEntries(SAVED.map(k=>[k,D[k]])), j=JSON.stringify(o); if(j===cloudLast) return; try{await Net.push(o);cloudLast=j}catch(e){console.warn('save',e.message)} },now?0:1500) }
// After logging in: bring the account's progress together with this device's
async function sync(){ const id=Net.me.id, theirs=await Net.pull(), other=D.owner&&D.owner!==id, mine=other?{...D,...blank()}:D; const m=Net.merge(mine,theirs,D.owner===id); for(const k of SAVED) D[k]=m[k]??D[k]; D.daily=fits(D.daily); D.tour=fits(D.tour); D.owner=id; keep(); cloud(true); await post().catch(()=>{}) }
// Send any finished round that isn't on the board yet
async function post(){ if(!Net.me?.name) return; let err; for(const k of ['tour']){ const G=D[k]; if(!fits(G)||G.phase!=='over'||G.sent||G.helped||!G.moves||(k==='tour'&&!G.done)) continue; try{ await Net.postTour(G); G.sent=true }catch(e){ if(e.code===400) G.sent='no'; err=e } } keep(); cloud(); if(err) throw err }
// A score sent to a group chat comes back as a challenge for that day's daily
const rival=n=>D.vs?.n===n?D.vs:null, tag=t=>String(t||'').replace(/[^\w '-]/g,'').trim().slice(0,16);
sound.on=D.sound;

/* ---------- The 3D stage. Until it has loaded, or if the device can't do 3D, a stand-in takes every call ---------- */
const blankStage=()=>new Proxy({},{get:(t,k)=>k in t?t[k]:k==='spot'?()=>({x:0,y:0}):async()=>{}});
let stage=blankStage(); const level=()=>D.level==='auto'?D.auto:+D.level, canvas=$('view'), breathe=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));
async function load3D(){
  try{
    await breathe(); const {Stage}=await import('./scene.js'); await breathe();
    const st=new Stage(canvas,{calm,level:level()}); st.tidy=clean(); if(D.level==='auto') st.setRes(D.res); st.speed=D.fast?1.9:1; st.onBolt=sfx.thunder; st.setBall?.(D.gold?'gold':'white'); await breathe();
    const H=S?.hole?.pin?S.hole:menuHole(); await st.setHole(H,breathe); st.setCrew(S?.crew||R.dailyPlan(today()).crew); st.tee(0,{cut:true}); await breathe(); await st.warm(); while(busy) await wait(80);
    stage=st; shown=JSON.stringify(H); if(window.game) window.game.stage=st; fit(); render(); for(let i=0;i<30;i++) st.step(.05);
    // A computer starts on High. Time a few real frames once, and drop to Medium if its graphics card can't keep up
    if(D.level==='auto'&&!touch&&!D.bench){ if(D.auto>1&&st.bench()>14){ D.auto=1; st.setLevel(1); for(let i=0;i<8;i++) st.step(.05) } D.bench=1; keep() }   // anything slower after that, the loop below handles
    st.draw(); last=performance.now(); if(!window.__still) requestAnimationFrame(loop); await breathe(); document.body.classList.add('ready'); Portal.sdk.loaded();
  }catch(e){ console.warn(e); canvas.hidden=true; document.body.classList.add('ready','flat') }
}
const face=id=>`<span class="face"><i style="--x:${FACES.indexOf(id)%8};--y:${Math.floor(FACES.indexOf(id)/8)}"></i></span>`;
let last=0, span=0, count=0, calmFor=1.5, before=0, stuck=false, needling=false; const LAZY=new Set(['map','shop','draft','loot','rest','event','over']);
function loop(now){
  requestAnimationFrame(loop); if(flatNow) return; const gap=now-last, lazy=!S||LAZY.has(S.phase)||(needling&&!!$('meter'))||(flagged()&&!busy); if(gap<9.5||(gap<60&&!$('sheet').hidden)||(lazy&&gap<30)) return;   // 60 a second is plenty on a 120 Hz screen, 30 behind menus where nothing flies, and less behind a sheet
  const dt=Math.min(.1,gap/1000||.016); last=now; if(!stage.H||stage.building) return; stage.step(dt); stage.draw?.();
  // On Auto, aim for 60: first draw fewer pixels, then drop a level. If fewer pixels didn't help, put them back
  if(D.level!=='auto'||stuck||stage.level!==D.auto||!$('sheet').hidden||lazy){ span=count=0; return } if((calmFor-=dt)>0) return;
  span+=dt; count++; if(span<1.5||count<5) return; const avg=span/count; span=count=0; if(avg<.0205){ before=0; return }
  const helped=!before||avg<before*.93; calmFor=.6; before=avg;
  if((helped||!touch)&&D.res>.66) D.res=+(D.res*.86).toFixed(2); else if(D.auto>0&&avg>.026&&(!touch||avg<.0328||avg>.0345)){ D.auto--; before=0; keep(); return }   // less detail means building the course again, and the trees would move, so that waits for the next hole
  else{ stuck=true; if(!helped) D.res=1 }   // a steady 30 means the phone is saving battery
  stage.setRes(D.res); stage.draw(); keep();   // a new size clears the picture, so draw it again before anyone sees
}
// Lower detail that was waiting for a new hole
function ease(){ if(D.level==='auto'&&typeof stage.level==='number'&&stage.level!==D.auto){ D.res=1; stage.setLevel(D.auto,false); stage.setRes(1); keep() } }
let shown='';
function setScene(H){ const k=JSON.stringify(H); if(k===shown) return; const jump=shown&&JSON.parse(shown).look!==H.look; shown=k; calmFor=1.5; if(jump) canvas.classList.add('swap'); stage.tidy=clean(); ease(); stage.setHole(H); sfx.weather(H.weather); if(jump) requestAnimationFrame(()=>requestAnimationFrame(()=>canvas.classList.remove('swap'))) }
// Building a hole takes long enough to see. A curtain names the next one while that happens behind it, a step at a time, and lifts once it has been drawn
let curtainUp=false, tired=false;
// Nobody swings before the course is there: the needle would stutter and there'd be no ball to watch. After 10 seconds they can anyway
const loaded=()=>tired||flatNow||document.body.classList.contains('ready');
async function holdOn(b){ b.textContent='Loading the course\u2026'; for(let i=0;i<100&&!loaded();i++) await wait(100); tired=!loaded() }
async function curtain(H,big,small,go){
  if(curtainUp) return; if(JSON.stringify(H)===shown||canvas.hidden||!document.body.classList.contains('ready')) return go();
  const c=$('curtain'), t0=performance.now(); curtainUp=true; c.innerHTML=`<b>${esc(big)}</b><span>${esc(small)}</span><i></i>`; c.className='on';
  try{ await wait(calm?30:190); shown=JSON.stringify(H); stage.tidy=true; ease(); await stage.setHole(H,breathe); sfx.weather(H.weather) }catch(e){ console.warn(e); shown='' }
  go(); try{ await stage.warm(); for(let i=0;i<24;i++) stage.step(.05); stage.draw(); await breathe(); await wait(Math.max(0,700-(performance.now()-t0))) }catch(e){ console.warn(e) }
  last=performance.now(); calmFor=1.5; c.className=''; curtainUp=false;
}
const trioCurtain=(k,i,go)=>{ const H=Trio.holesOf(k)[i]; return curtain(H,`Par ${H.par}`,`${WORLDS[H.world].name}, ${yardsLeft(H,[0,0])} yards`,go) };
const fit=()=>{ if(flatNow) document.body.style.setProperty('--fbot',(panel.offsetHeight+24)+'px'); const away=panel.classList.contains('away'); stage.setInset?.(away?0:panel.offsetHeight*(S?.phase==='play'&&S.teed?.97:.96),panel.classList.contains('home')?0:panel.offsetHeight*(panel.classList.contains('play')?.86:1)-26) };
new ResizeObserver(fit).observe(panel); addEventListener('resize',()=>{ stage.resize?.(); fit(); if(!stage.building&&document.body.classList.contains('ready')&&!canvas.hidden) stage.draw() });

/* ---------- Little builders ---------- */
const ORB='<i class="orb"></i>', BOLT='<svg class="bolt" viewBox="0 0 12 18" aria-hidden="true"><path d="M7.500 0 0 10.500H4.500L3 18 12 6.500H7Z"/></svg>';
const glyph=t=>esc(t).replace(/◉/g,ORB).replace(/⚡/g,BOLT), spoken=t=>t.replace(/◉/g,'Focus ').replace(/⚡/g,'Charge ');
const fold=(c,S0=S,o={})=>{
  const d=CARDS[c.id], on=S0?.phase==='play', t=c.id==='finder'&&!on?'≤'+(c.up?220:160):R.tagOf(on?S0:{...(S0||{}),crew:S0?.crew||[],phase:''},c), cost=R.costOf(c), was=d.cost||0;
  return `<${o.tag||'span'} class="card ${d.yards?'':d.use?'swing use':d.dead?'dead':'swing'} r${d.rare} ${c.st?'st-'+c.st:''} ${o.cls||''}" ${o.attr||''} aria-label="${d.name}${c.up?' tuned up':''}, ${spoken(t)}${cost?`, costs ${cost} Focus`:''}">${cost||was?`<em class="cost1 ${cost<was?'cheap':''}">${cost}</em>`:''}${d.brief?`<span class="n fork"><b>4+ ${d.brief[0]}</b><b>1–3 ${d.brief[1]}</b></span>`:`<span class="n s${t.length<=4?1:t.length<=7?2:3} ${on&&R.changed(S0,c)?'lit':''}">${glyph(t)}</span>`}${art(d.art)}<small class="${/\S{8}/.test(d.name)?'long':''}">${d.name}</small>${c.up?'<span class="up">+</span>':''}${c.st?`<span class="stamp ${c.st}">${R.STAMPS[c.st].name}</span>`:''}</${o.tag||'span'}>` };
const about=(c,S0=S)=>{ const d=CARDS[c.id], k=id=>R.count(S0,id), t=c.id==='slice'&&(k('bob')||k('lou'))?`${k('bob')?'Flies straight and loses no yards.':'Takes off 20 yards and bends 10 right.'} Scores +${+(.5+.5*k('lou')+.5*k('bob')*(S0.slices||0)).toFixed(1)} multi${k('bob')?', and the next one scores more':''}.`:c.id==='smash'&&k('barb')?`Adds 60 yards and scores +${.5*k('barb')} multi.`:d.text; return (d.build?`${R.BUILDS[d.build].name} build. `:'')+(t||`A ${d.yards} yard club.`)+(c.g?` Right now that is +${+(.2*c.g).toFixed(1)}.`:'')+(c.up?' Tuned: '+R.upText(c.id).replace(/^./,x=>x.toLowerCase()):'')+(c.st?` ${R.STAMPS[c.st].name} stamp: ${R.STAMPS[c.st].text.replace(/^./,x=>x.toLowerCase())}`:'') };
const who=(id,o='',right='')=>`<button class="who" data-who="${id}" ${o}>${face(id)}<span><b>${CREW[id].name}</b><span>${CREW[id].text}</span></span>${right}</button>`;
const meet=id=>`<div class="who plain">${face(id)}<span><b>${CREW[id].name}</b><span>${CREW[id].text}</span></span></div>`;
const tile=(ic,b,t)=>`<div class="deal thin"><span class="round">${icon(ic)}</span><span><b>${b}</b><span>${t}</span></span></div>`;
const ballsRow=n=>`<span class="balls" role="img" aria-label="${many(n,'ball')} left">${Array.from({length:Math.max(TOUR.balls,n)},(_,i)=>`<i class="${i<n?'':'off'}"></i>`).join('')}</span>`;
const purse=()=>`<div class="purse">${ballsRow(S.balls)}<b>$${S.cash}</b></div>`;
const chips=a=>`<dl class="chips">${a.map(([t,v,c=''])=>`<div class="${c}"><dt>${t}</dt><dd class="n">${v}</dd></div>`).join('')}</dl>`;
const tierTag=t=>`<em class="tier t${t}">${TIERS[t].name}</em>`;
const marks=h=>h.log.map(l=>`<i class="t${l.tier<0?'x':l.tier}" title="${l.tier<0?'Lost ball':TIERS[l.tier].name}"></i>`).join('');
let toastT; function toast(big,small='',cls='',ms=1500){ const t=$('toast'); t.className=''; void t.offsetWidth; t.innerHTML=`<b>${esc(big)}</b>`+(small?`<span>${small.includes('<')?small:esc(small)}</span>`:''); t.style.setProperty('--ms',ms+'ms'); t.className='show '+cls; clearTimeout(toastT); toastT=setTimeout(()=>{t.className='';t.textContent=''},calm?1800:ms) }
const untilNext=()=>{ const m=Math.ceil((DAY-Date.now()%DAY)/6e4); return m>=60?`${Math.floor(m/60)}h ${m%60}m`:m+'m' };
const put=(cls,html)=>{ pend=null; panel.className=cls; panel.innerHTML=html; panel.scrollTop=0; $('top').className=cls==='home'?'home':''; fit() };

/* ---------- Drawing the right screen ---------- */
let inPlay=false;
function render(){
  if(Party.code&&Party.room) catchUp();
  const on=S?.phase==='play'&&!!S.teed; if(on!==inPlay) Portal.sdk.playing(inPlay=on);
  const ph=S?.phase??'home', flat=S?.mode==='pin'&&flatOn(); if(flat!==flatNow){ flatNow=flat; document.body.classList.toggle('flat',flat); if(!flat){ Flat.unmount(); document.body.classList.remove('fdark') } } if(!flat) want3D(); document.body.classList.toggle('pinui',flagged()&&!flat); $('clock').hidden=true; $('chain').hidden=true; hud();
  $('side').innerHTML=S?.plain?`<button class="round" data-do="pause" aria-label="Menu">${icon('menu')}</button>`:S?`<button class="round" data-do="bag" aria-label="Your bag, ${S.bag.length} cards">${icon('bag')}<em>${S.bag.length}</em></button><button class="round" data-do="pause" aria-label="Menu">${icon('menu')}</button>`:live()?(Net.me?`<button id="acct" class="in" data-do="account" aria-label="Your account">${face(CREW[Net.me.face]?Net.me.face:'bob')}</button>`:'<button id="acct" data-do="account">Sign up</button>'):'';
  // While you play, each caddie's face comes with what they do, so you never have to remember. Tap the arrow to fold it away
  const says=S&&!S.plain&&ph==='play'&&S.teed&&S.crew.length&&D.crewText!==false, fold=S&&!S.plain&&ph==='play'&&S.teed&&S.crew.length?`<button class="crewfold" data-do="crewtext" aria-label="${says?'Hide':'Show'} what your caddies do">${says?'▾':'▸'}</button>`:'';
  $('crew').className=says?'says':''; $('crew').innerHTML=S&&ph!=='over'?S.crew.map(id=>`<button data-tip="${id}" aria-label="${CREW[id].name}: ${CREW[id].text}">${face(id)}${says?`<span><b>${CREW[id].name}</b> ${CREW[id].text.split(/(?<=[.!]) /)[0]}</span>`:''}</button>`).join('')+fold:'';
  if(S&&ph!=='over') stage.setCrew(S.crew);
  $('room').innerHTML=''; if(Party.code&&Party.room){ drawRoom(); const r=Party.room; if(r.phase==='lobby') return lobby(); if(r.phase==='done'||S.wait) return standings() }
  if(S?.mode==='tour'&&locked()&&ph!=='over'&&ph!=='hole') return passScreen();
  ({home,pin:pinScreen,trio:trioScreen,play:S?.teed?playing:intro,hole:scored,over:ended,draft,loot,map,shop,rest,event})[ph]();
}
const heading=(a,b)=>{ $('title').textContent=a; $('sub').innerHTML=b };

function menuScene(){ const k=today(), P=R.dailyPlan(k); setScene(menuHole()); const rest=Object.keys(CREW).filter(x=>!P.crew.includes(x)); stage.setCrew([...P.crew,...[0,1,2].map(i=>rest[(P.n*7+i*11)%rest.length])]); stage.tee(0); stage.hold('wood'); stage.heroCam(); stage.hideAim(); stage.setRivals?.([]) }
/* ---------- Bring 3 friends, get the Gold ball. Looks only: it never helps a score ----------
   Your links carry a random code. A new browser that arrives on one and plays anything counts once. */
const REF='stackedbag.ref', FRIENDS=3, myRef=()=>{ let r=localStorage.getItem(REF); if(!/^[a-z0-9]{8}$/.test(r||'')){ r=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join(''); localStorage.setItem(REF,r) } return r }, refq=()=>'r='+myRef();
function creditFriend(){ if(!D.from||D.credited||!live()||!(D.played||D.bestHoles||Object.keys({...D.pins,...D.trios}).length)) return; D.credited=true; Pin.credit(D.from).catch(()=>{ D.credited=false }) }
let friendsAt=0;
function checkFriends(){ if(D.gold||!live()||Date.now()-friendsAt<6e4) return; friendsAt=Date.now(); Pin.friends(myRef()).then(n=>{ n=+n||0; const was=D.friends; D.friends=n; if(n>=FRIENDS){ D.gold=1; stage.setBall?.('gold'); sfx.win(); toast('Gold ball unlocked!',`${n} friends played on your links. Your ball is gold now.`,'t5',4000) } if(n!==was||D.gold){ keep(); if(!S) render() } }).catch(()=>{}) }
// Keep the streak alive: how long is left, and a calendar alarm so you don't forget
function streakBar(){ const {n,saved}=pinRun(); if(!n) return ''; const ask=D.remind?'':'<button class="text" data-do="remind">Remind me</button>'; return pinRec(today())?`<div class="streakbar safe"><b>🔥 ${n}</b><span>day streak. Safe until tomorrow.</span>${ask}</div>`:`<div class="streakbar"><b>🔥 ${n}</b><span>${saved?'day streak, saved by a mulligan. Hit today\'s pin to keep it.':`day streak ends in <em>${untilNext()}</em>. Hit today's pin to keep it.`}</span>${ask}</div>` }
const pad=n=>String(n).padStart(2,'0');
function remindSheet(){ sheet(`<h2>Daily reminder</h2><p class="dim">Pick a time. Your phone's calendar will ping you every day, so you never lose your streak. Remove it from your calendar any time.</p><div class="stack">${[[8,'Morning','8:00 AM'],[12,'Lunch','12:00 PM'],[18,'After work','6:00 PM'],[21,'Evening','9:00 PM']].map(([h,n,t])=>`<button class="deal thin" data-do="remindat" data-h="${h}"><span class="round">⏰</span><span><b>${n}</b><span>${t} every day</span></span></button>`).join('')}</div><button class="text" data-do="shut">Never mind</button>`) }
function remindAt(h){
  const d=new Date(); d.setDate(d.getDate()+(d.getHours()>=h?1:0)); const day=`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`, now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Stacked Bag//Daily//EN','BEGIN:VEVENT',`UID:daily-${Date.now()}@stackedbag.app`,`DTSTAMP:${now}`,`DTSTART:${day}T${pad(h)}0000`,`DTEND:${day}T${pad(h)}1000`,'RRULE:FREQ=DAILY','SUMMARY:⛳ Stacked Bag daily','DESCRIPTION:New holes are up. Keep your streak alive: '+SITE.url,'URL:'+SITE.url,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Stacked Bag daily','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})); a.download='stacked-bag-daily.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4e4);
  D.remind=h; keep(); shut(); sfx.ok(); toast('Reminder ready','Open the file and tap Add to put it in your calendar.','',3200); render();
}
function home(){
  checkFriends(); lgLoad();
  heading('Stacked Bag','Golf, but you play it with cards');
  const t=fits(D.tour)&&D.tour.phase!=='over'?D.tour:null;
  menuScene();
  put('home',`${streakBar()}<div class="stack">${pinButton()}${trioButton()}
    <button class="who" data-do="tour">${face(t?.crew.at(-1)??'sal')}<span><b>${t?`The Tour: ${WORLDS[t.map.world].name}`:'The Tour'}</b><span>${t?`${many(t.done,'hole')} in, ${many(t.balls,'ball')} left. Keep going.`:SITE.pass&&!Net.me?.pass?'Build a ridiculous bag and see how far it goes. First course free.':'Build a ridiculous bag and see how far it goes. No timer.'}</span></span></button>
    ${PARTY&&live()?`<button class="who live" data-do="party">${face('connie')}<span><b>Party</b><span>Play live with friends. Share a link and everyone hits at once.</span></span></button>`:''}</div>
    ${leagueBar()}${chips([['Streak',pinStreak()],['Best daily',trioBest()?tri(trioBest()):'None'],['Tour holes',D.bestHoles],['Tricks',Object.keys(D.tricks).length+'/'+Object.keys(TRICKS).length]])}
    <div class="row three"><button class="alt" data-do="board">Scores</button><button class="alt" data-do="help">Help</button><button class="alt" data-do="settings">Settings</button></div>`);
}

// The card you read before each hole. The daily clock has not started yet.
function intro(){
  const H=S.hole, W=WEATHER[H.weather], daily=S.mode==='daily'; holeHead();
  const fresh=shown!==JSON.stringify(H); setScene(H); stage.tee(S.pos,{cut:fresh}); stage.hideAim(); stage.overCam();
  if(daily&&!S.met&&S.n===0) return put('',`<h2>${THEMES[S.plan.theme].name}</h2><p>${S.short?THEMES[S.plan.theme].tip:'Today\'s bag is built around these two.'}</p><div class="stack">${S.crew.map(meet).join('')}<div class="fan">${Object.keys(THEMES[S.plan.theme].cards).slice(0,6).map(id=>fold({id,u:0},null,{tag:'button',attr:`data-do="read" data-k="${id}"`})).join('')}</div><p id="tell" class="dim">Tap a card to see what it does.</p><button class="go" data-do="met">Got it<i id="teein"></i></button></div>`);
  const boss=S.node?.type==='boss', tough=S.node?.type==='elite';
  put('',`<h2>${WORLDS[H.world].name}</h2><p class="dim">${daily?`Hole ${S.n+1} of ${holesOf()}`:boss?'Final hole of this course':tough?'Tough hole':'Hole '+(S.done+1)}, par ${H.par}, ${H.pin} yards</p>
    <div class="stack">${S.cut?`<div class="cut"><span>Beat</span><b>${num(S.cut)}</b><span>points or you lose ${boss?'2 balls':'a ball'}. Score under half that and you lose ${boss?4:2}.</span></div>`:''}
    ${S.on?tile('wheel',R.perkOf(S.on).name,R.perkOf(S.on).text):''}${tile(H.weather,W.name,W.text)}${sides(H)}${H.boss?tile(boss?'boss':'elite',BOSSES[H.boss].name,BOSSES[H.boss].text):''}
    ${D.taught<1?`<ul class="first"><li>You have a hand of cards. White ones are clubs, yellow ones change the shot.</li><li>A plain club is safe but scores small. Stack cards on it to score big.</li><li>Your caddie talks you through the first few shots.</li></ul>`:''}
    <button class="go" data-do="teeoff">Tee off<i id="teein"></i></button></div>`);
}
const sides=H=>{ const [l,r]=H.edge.map(e=>e==='out'?'out of bounds':nameOf(H,e)); return tile('wind',l===r?`${l[0].toUpperCase()+l.slice(1)} on both sides`:`${l[0].toUpperCase()+l.slice(1)} left, ${r} right`,`${H.edge.some(e=>e!=='trees')?'Miss wide and it costs you a stroke.':`Miss wide and your next shot loses ${R.COST.trees}.`}${H.path?` There is a cart path down the ${H.path<0?'left':'right'}.`:''}`) };
function holeHead(){ const H=S.hole; heading(S.mode==='daily'?`Hole ${S.n+1} of ${holesOf()}`:`Hole ${S.done+(S.phase==='play'?1:0)}`,`Par ${H.par}, ${H.pin} yards${H.weather!=='clear'?', '+WEATHER[H.weather].name.toLowerCase():''}${S.on?` <b class="perk">${R.perkOf(S.on).tag}</b>`:''}${S.mode==='tour'?ballsRow(S.balls):''}`) }

/* ---------- Playing a hole ---------- */
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.500 3 6 12l9.500 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const backRow=()=>{ const b=R.backSpot(S); return b?`<button class="text" data-do="backup">Back up to ${b.yards} for your ${CARDS[b.club].name} <small>(1 stroke)</small></button>`:'' };
let ghost=null;            // a card the mouse is over, so you can see what it would do before you pick it
// Where a shot ends up, in words
const where=(p,fog,H=S.hole)=>fog?['Somewhere out in the fog','']:p.zone==='hole'?['In the hole!','good']:p.zone==='green'?[`On the green, ${p.miss} out: ${many(p.putts,'putt')}`,'good']:p.wet?[p.zone==='water'?`In the ${nameOf(H,'water')}: `+(p.free?'Molly has you covered':'penalty stroke'):'Out of bounds: '+(p.free?'Molly has you covered':'penalty stroke'),'bad']:[`${p.kicked?(p.banked?'Kicks back to the':'Bounces off the path to the'):p.skipAt!=null?'Skips to the':'Lands in the'} ${nameOf(H,p.zone)}, ${far(p.miss)} left`,''];
/* The shot math: every step of the yards, then every step of the multi, then where it ends up.
   With a die in the shot it shows the good roll and the bad roll instead of pretending to know */
function mathBar(p,low,fog){
  const H=S.hole, all=p.parts, names=all.length<=(panel.clientWidth>500?5:2), chip=x=>{ const own=p.cards.find(c=>CARDS[c.id].name===x.n), v=x.k==='club'?x.v:x.k==='mul'?(x.v<1?'÷'+ +(1/x.v).toFixed(1):'×'+x.v):signed(x.v); return own&&CARDS[own.id].brief?`<i class="die1">${pips(5)} ${CARDS[own.id].brief.join(' / ')}</i>`:`<i class="${x.k==='club'?'club':x.k==='mul'?'mul':own?'add':''}">${own?names?`${esc(x.n)} `:'':''}${v}${own?'':' '+esc(x.n.toLowerCase())}</i>` };
  const add=ghost!=null?`<small class="if">With ${CARDS[cardBy(ghost).id].name}</small>`:'<small>Yards</small>', bend=p.curve?`<i class="aim">bends ${sideways(p.curve)}</i>`:'', span=low&&low.carry!==p.carry?`${num(Math.min(low.carry,p.carry))} or ${num(Math.max(low.carry,p.carry))}`:num(p.carry);
  let h=`<div class="calc ${all.length>6?'lots':''}">${add}${all.map(chip).join('')}<b>= ${span}</b>${bend}</div>`;
  if(low){ const row=(q,c,f)=>{ const t=fog?null:R.preview(S,q); return `<div class="${c}"><span>${p.rolls>1?c==='up'?'Best':'Worst':f.map(pips).join('')}</span><span>${low.carry!==p.carry?`<b>${num(q.carry)}</b> `:''}${where(q,fog)[0]}</span><b>${t?.home?num(t.total):'×'+mult(Math.max(.5,1+S.multi+q.m)*S.xm*q.xm)}</b></div>` }; return h+`<div class="forks">${row(p,'up',[4,5,6])}${row(low,'down',[1,2,3])}</div>` }
  const pv=fog?null:R.preview(S,p), steps=[...(S.shots&&(S.multi||S.xm!==1)?[['so far',Math.max(.5,1+S.multi)*S.xm,'=']]:[]),...p.from,...(pv?.home?pv.list.filter(([n])=>!n.startsWith('Shot ')):[])], show=steps.slice(0,4), more=steps.length-show.length;
  if(steps.length&&!p.wet) h+=`<div class="calc m"><small>Multi</small>${show.map(([n,v,k])=>`<i>${k==='='?mult(v):k?(v<1?'÷'+ +(1/v).toFixed(1):'×'+mult(v)):signed(+v.toFixed(2))} ${esc(n.replace('Wheel: ',''))}</i>`).join('')}${more>0?`<i>${more} more</i>`:''}<b>= ×${mult(pv?.home?pv.x:Math.max(.5,1+S.multi+p.m)*S.xm*p.xm)}</b></div>`;
  return h;
}
let peeked=null, tossing=false;      // the card whose text is showing, and whether you are picking cards to swap
// Your caddie lines up the club that fits, so there is always a sensible shot ready. Cards go on top of it
function firstClub(){ if(!D.pick) return []; let b=null; for(const c of S.hand.filter(R.isClub)){ const p=R.plan(S,[c.u],{aim:0}); if(!p.ok) continue; const v=(p.wet?900:p.zone==='hole'?-50:p.zone==='green'?0:p.zone==='fairway'?20:45)+p.miss; if(!b||v<b.v) b={u:c.u,v} } return b&&b.v<900?[b.u]:[] }
const maxClubs=()=>R.has(S,'dale')&&!S.used.dale?2:1, cardBy=u=>S.hand.find(c=>c.u===u);
// Focus left after playing these cards in this order
const focusAfter=us=>us.reduce((f,u,i)=>f-R.costOf(cardBy(u))+(i===0&&cardBy(u).id==='quick'?2:0),S.focus);
// What the selection becomes if you tap this card, or null if you can't
function tapped(u){
  const c=cardBy(u), d=CARDS[c.id]; if(d.dead) return null;
  if(S.sel.includes(u)){ const us=S.sel.filter(x=>x!==u); while(us.length&&focusAfter(us)<0) us.pop(); return us }
  if(tossing) return [...S.sel,u]; if(d.use) return R.costOf(c)<=S.focus?[u]:null;
  let us=S.sel.filter(x=>!CARDS[cardBy(x).id].use); const clubs=us.filter(x=>R.isClub(cardBy(x)));
  if(c.id==='quick') return [u,...us]; us=R.isClub(c)&&clubs.length>=maxClubs()?us.map(x=>x===clubs.at(-1)?u:x):[...us,u]; return focusAfter(us)>=0?us:null;      // a second club takes the first one's place
}
let pitchTold=false;
function playing(){
  const H=S.hole; holeHead(); if(!pitchTold&&S.hand.some(c=>c.id==='pitch')){ pitchTold=true; setTimeout(()=>toast('Bump and run','Nothing in your bag fits, so your caddie handed you this. It rolls up to the flag, but the shot scores ×0.5.','',3400),400) } setScene(H); stage.tee(R.here(S)); const daily=S.mode==='daily', w=R.windNow(S), x=R.crossNow(S), n=S.hand.length, cols=n<=7?Math.max(6,n):Math.ceil(n/2);
  put('play',`<div id="float" aria-live="polite"></div>${chips([['Strokes',S.strokes],['To flag',R.toFlag(S)],[w>0?'Wind helps':w<0?'Wind hurts':x?'Wind pushes':'Wind',(x<0?'‹'.repeat(-x)+' ':'')+(w?signed(w):x?'':'Calm')+(x>0?' '+'›'.repeat(x):'')],daily?['Points',num(S.points)]:['To beat',num(S.cut),'goal']])}
    <svg id="strip" aria-hidden="true"></svg><div id="math" aria-live="polite"></div><div id="line"><button id="left" aria-label="Aim left">${ARROW}<em></em></button><div id="say" aria-live="polite"></div><button id="right" aria-label="Aim right">${ARROW}<em></em></button></div><div id="fuel"><span><small>Focus</small><span id="focus"></span></span><span><small>This hole</small><span id="score"></span></span></div>
    <div id="hand" class="${cols>5?'six':''} ${n>7?'two':''}" style="--n:${cols}">${S.hand.map((c,i)=>fold(c,S,{tag:'button',cls:(S.fresh.includes(c.u)?'new ':'')+(S.charged===c.u?'zap':''),attr:`data-u="${c.u}" aria-pressed="false" style="animation-delay:${i*40}ms"`})).join('')}</div>
    <div class="row"><button class="go" id="hit">Hit it</button><button class="alt" id="swap">Swap</button></div>${backRow()}${again()}`);
  if(S.fresh.length) sfx.deal(S.fresh.length); S.fresh=[]; peeked=ghost=null; tossing=nudged=false; if(!S.sel.length) S.sel=firstClub(); if(shotSeen!==S.key+S.seed+S.n+S.done+'.'+S.shots){ shotSeen=S.key+S.seed+S.n+S.done+'.'+S.shots; D.taught++ } update(); if(daily) startClock();
}
// The first few shots come with a word from your caddie
let shotSeen=''; D.taught??=D.played||D.history.length?9:0;
const COACH=['',"I've picked you a club. Tap <b>Hit it</b>, then tap twice to stop the needle in the white.","Now tap a <b>yellow card</b> to add it to the shot. The blue number is what it costs, and you get 3 Focus a shot.","The <b>red number</b> is your multi. Combos push it up, and points × multi is what the hole scores.","Hate your cards? <b>Swap</b> them. You get 2 swaps a hole."];
const coachTip=()=>{ const t=COACH[D.taught]; return t?`<div class="tip coach">${face(S.crew[0]||'bob')}<span>${t}</span></div>`:'' };
// Where the multi comes from, apart from the trick shots that get their own tag
const bits=a=>(a||[]).map(([n,v,k])=>`${k?'×'+mult(v):signed(+v.toFixed(2))} ${/^\d/.test(n)?'for ':''}${esc(n)}`), why=p=>bits(p.from.filter(f=>!p.tricks.some(t=>TRICKS[t].name===f[0]))).join(', ');
function update(){
  hud(); if(!$('say')) return; const sel=ghost!=null&&tapped(ghost)||S.sel, p=tossing?{ok:false,why:''}:R.plan(S,sel), bad=p.ok&&p.rolls?R.plan(S,sel,{force:false}):null, H=S.hole, fog=H.weather==='fog', use=p.use&&S.hand.find(c=>c.u===S.sel[0]), broke=use&&R.costOf(use)>S.focus;
  if(ghost==null) for(const c of panel.querySelectorAll('#hand .card')){ const i=S.sel.indexOf(+c.dataset.u); c.setAttribute('aria-pressed',i>=0); c.dataset.n=i<0?'':tossing?'×':i+1; c.classList.toggle('poor',i<0&&!tapped(+c.dataset.u)) } $('hand').classList.toggle('toss',tossing);
  for(const [id,d] of [['left',-1],['right',1]]){ const b=$(id), on=S.aim*d>0; b.disabled=busy||S.aim*d>=20; b.classList.toggle('on',on); b.querySelector('em').textContent=on?Math.abs(S.aim):'Aim' }
  const hit=$('hit'); if(ghost==null) hit.disabled=busy||!(tossing||p.ok||(use&&!broke)); hit.textContent=tossing?'Keep my hand':use?'Use it':'Hit it'; hit.className=tossing?'alt':'go';
  const sw=$('swap'); sw.disabled=busy||!S.swaps||(tossing&&!S.sel.length); sw.className=tossing?'go':'alt'; sw.textContent=tossing?`Swap ${S.sel.length||''}`.trim():`Swap (${S.swaps})`;
  const say=$('say');
  if(tossing) say.innerHTML=`<strong>Tap the cards you don't want</strong><span>You get new ones back. ${many(S.swaps,'swap')} left on this hole.</span>`;
  else if(!sel.length) say.innerHTML=S.msg?`<strong>${S.msg[0]}</strong><span>${S.msg[1]}</span>`:H.weather!=='clear'?`<strong>${WEATHER[H.weather].name}</strong><span>${WEATHER[H.weather].text}</span>`:'<strong>Tap a club, then stack cards on it</strong><span>They play in the order you tap them.</span>';
  else if(use) say.innerHTML=`<strong>${CARDS[use.id].name}</strong><span>${broke?'You need more Focus to use this.':'Use it now, before you swing.'}</span>`;
  else if(!p.ok) say.innerHTML=`<span>${p.why}</span>`;
  else{ const [t,c]=bad?[`Rolls ${p.rolls>1?p.rolls+' dice':'a die'} when you hit it`,'']:where(p,fog); say.innerHTML=`<strong class="${c}">${t}</strong>` }
  $('math').innerHTML=p.ok?mathBar(p,bad,fog):'';
  // Focus, Charge and what this shot would do to the score
  const left=p.left??(use?S.focus-R.costOf(use):S.focus), total=Math.max(S.focus,left), charge=p.ok?p.charge:S.charge;
  $('focus').innerHTML=`<span class="orbs ${total>4?'small':''}" role="img" aria-label="${Math.max(0,left)} Focus left">${total>6?ORB+`<b>${Math.max(0,left)}</b>`:Array.from({length:total},(_,i)=>`<i class="orb ${i<left?'':'spent'}"></i>`).join('')}</span>${S.charge||charge?`<span class="charge" aria-label="${charge} Charge">${BOLT}<b>${charge}</b></span>`:''}`;
  const pv=p.ok&&!fog&&!bad?R.preview(S,p):null, pts=pv?pv.base+pv.flair:S.flair, x=pv?pv.x:Math.max(.5,1+S.multi)*S.xm;
  $('score').innerHTML=`<i class="pts">${num(pts)}</i><i class="x">×</i><i class="mul">${mult(x)}</i>${pv?.home?`<b class="${S.cut?(pv.total>=S.cut?'good':'bad'):''}">${num(pv.total)}</b>`:''}`;
  // Tier, trick shots and the last card you tapped float over the course
  const short=peeked!=null&&!tossing&&!S.sel.includes(peeked)&&cardBy(peeked)&&!CARDS[cardBy(peeked).id].dead?Math.max(0,-(CARDS[cardBy(peeked).id].use?S.focus-R.costOf(cardBy(peeked)):focusAfter([...S.sel.filter(x=>!CARDS[cardBy(x).id].use),peeked]))):0, news=p.ok?p.tricks.filter(t=>!D.tricks[t]):[], tip=(ghost??peeked)!=null&&S.hand.find(c=>c.u===(ghost??peeked)), pills=p.ok&&!fog&&!p.wet&&ghost==null?[p.tier?tierTag(p.tier):'',...p.tricks.filter(t=>D.tricks[t]).map(t=>`<em class="trick">${TRICKS[t].name} +${TRICKS[t].m}</em>`),news.length?`<em class="trick fresh">${news.length>1?news.length+' new trick shots':'New trick shot'} +${news.reduce((a,t)=>a+TRICKS[t].m,0)}</em>`:''].join(''):'';
  $('float').innerHTML=busy?'':(!tip?coachTip():'')+(tip?`<div class="tip"><b>${CARDS[tip.id].name}${tip.up?'+':''}</b> ${CARDS[tip.id].odds?odds(tip.id):about(tip)}${R.costOf(tip)?` Costs ${R.costOf(tip)} Focus.`:''}${short?` <u>You need ${short} more.</u>`:''}</div>`:'')+(pills?`<div class="pills">${pills}</div>`:'');
  strip(p.ok?p:null,fog,bad); if(p.ok&&!busy){ stage.showAim(R.here(S),{...p,stray:[10,Math.abs(R.sideMiss(2,p.carry,R.touchy(S)))]},fog); stage.hold(CARDS[p.cards.find(R.isClub).id].art) } else stage.hideAim();
  [...$('crew').children].forEach((b,i)=>b.classList.toggle('on',!!p.ok&&p.by.includes(b.dataset.tip==='uma'?R.crewOf(S)[i]:b.dataset.tip)));
}
// The hole from above, tee on the left. Up is left of you. Numbers are yards from your ball to whatever is on your line
function strip(p,fog,low){
  const el=$('strip'); if(!el) return; const H=S.hole, w=el.clientWidth||360, hgt=62, L=H.oob, kx=(w-12)/(L+6), ky=hgt/112, X=y=>8+Math.max(-4,y)*kx, Y=s=>hgt/2+Math.max(-54,Math.min(54,s))*ky;
  const C={rough:'#2c8a4b',fair:'#86d24f',green:'#d3ff94',trees:'#14512c',out:'#54302f',water:H.world==='volcano'?'#ff6a1a':H.world==='moon'?'#58e08a':'#3fa9f5',sand:'#ffe08a',crater:'#d98a6a'}, N={...C,trees:'#9fe0b0',out:'#ffb3a5'};
  const oval=(h,c)=>`<ellipse cx="${X((h.a+h.b)/2)}" cy="${Y(h.c)}" rx="${Math.max(1.5,(h.b-h.a)/2*kx)}" ry="${h.w*ky}" fill="${c}"/>`;
  let h=`<defs><clipPath id="cp"><rect x="2" y="0" width="${w-4}" height="${hgt}" rx="9"/></clipPath></defs><g clip-path="url(#cp)"><rect width="${w}" height="${hgt}" fill="${C.rough}"/><rect x="${X(H.rough)}" y="${Y(-20)}" width="${(H.green[0]-H.rough+4)*kx}" height="${40*ky}" rx="7" fill="${C.fair}"/>`;
  H.edge.forEach((e,i)=>{ h+=`<rect y="${i?Y(40):0}" width="${w}" height="${Y(-40)}" fill="${C[e]}"/>`; if(e==='trees') for(let x=5;x<w;x+=9) h+=`<circle cx="${x+(x*7%4)}" cy="${i?hgt-3.500:3.500}" r="4.500" fill="#2f7d46"/>`; if(e==='out') h+=`<path d="M0 ${i?Y(40):Y(-40)}H${w}" stroke="#fff" stroke-width="1.500" stroke-dasharray="3 5"/>` });
  if(H.path) h+=`<path d="M${X(40)} ${Y(H.path*29)}H${X(H.green[0]-25)}" stroke="#d8cfbf" stroke-width="4" stroke-linecap="round"/>`;
  h+=oval({a:H.green[0],b:H.green[1],c:H.gs,w:H.gw},C.green)+H.haz.map(z=>oval(z,C[z.t])).join('')+'</g>';
  const bx=X(S.pos), by=Y(S.side), fx=X(H.pin), fy=Y(H.ps);
  if(p&&!fog){ const q=p.skipAt||p.kicked||p.to, tx=X(p.to[0]), ty=Y(p.to[1]), bad=p.wet?'#ff5a44':'#ffe27a'; h+=`<path d="M${bx} ${by}Q${(bx+X(q[0]))/2} ${(by+Y(q[1]))/2-(p.curve?p.curve*ky*.9:0)} ${X(q[0])} ${Y(q[1])}${q!==p.to?`L${tx} ${ty}`:''}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/><ellipse cx="${tx}" cy="${ty}" rx="${Math.max(4,10*kx)}" ry="${Math.max(4,Math.abs(R.sideMiss(2,p.carry,R.touchy(S)))*ky)}" fill="${bad}33" stroke="${bad}" stroke-width="1.500"/><circle cx="${tx}" cy="${ty}" r="3" fill="${bad}" stroke="#10241b" stroke-width="1"/>` }
  h+=`<path d="M${fx} ${fy}v-17" stroke="#fff" stroke-width="2"/><path d="M${fx} ${fy-17}l10 3.800-10 3.800Z" fill="#ff4f3d"/><circle class="own" cx="${bx}" cy="${by}" r="5.500" fill="#fff" stroke="#10241b" stroke-width="2"/>`;
  if(low&&!fog) h+=`<circle cx="${X(low.to[0])}" cy="${Y(low.to[1])}" r="4" fill="#ff5a4455" stroke="#ff8a7a" stroke-width="1.500"/>`;
  // Distances along your line
  const back=S.pos>H.pin, on=z=>{ const t=((z.a+z.b)/2-S.pos)/(H.pin-S.pos||1), s=S.side+(H.ps-S.side)*Math.min(1.2,t)+S.aim*Math.min(1,t); return Math.abs(z.c-s)<z.w }, t=H.haz.filter(z=>(back?z.b<S.pos&&z.a>H.pin-60:z.b>S.pos)&&on(z)).map(z=>({x:(X(z.a)+X(z.b))/2,s:back?`${far(S.pos-z.b)}–${far(S.pos-z.a)}`:`${Math.max(0,far(z.a-S.pos))}–${far(z.b-S.pos)}`,c:N[z.t]})); t.push({x:fx,s:String(R.toFlag(S)),c:'#fff'});
  t.sort((a,b)=>a.x-b.x).forEach(o=>o.w=o.s.length*7.7+9); for(let i=1;i<t.length;i++) t[i].x=Math.max(t[i].x,t[i-1].x+(t[i].w+t[i-1].w)/2); for(let i=t.length-1,m=w;i>=0;i--){t[i].x=Math.min(t[i].x,m-t[i].w/2);m=t[i].x-t[i].w/2}
  if(t[0].x-t[0].w/2<0){ const keep=t.filter(o=>o.c==='#fff'||o.c===C.water); t.length=0; t.push(...keep.slice(-5)) }
  stripAt={X,Y};
  el.innerHTML=h+t.map(o=>`<text x="${Math.max(o.w/2,o.x)}" y="${hgt+15}" text-anchor="middle" fill="${o.c}">${o.s}</text>`).join(''); if(Party.code) dotRivals();
}

/* ---------- The daily shot clock ---------- */
let clockT=0, lastTick=0;
function startClock(){ S.left??=DAILY.clock; $('clock').hidden=false; clearInterval(clockT); lastTick=performance.now(); drawClock(); clockT=setInterval(tickClock,100) }
function tickClock(){ const n=performance.now(), dt=Math.min(S?.party?3:.5,(n-lastTick)/1000); lastTick=n; if(S?.mode!=='daily'||S.phase!=='play'||!S.teed){clearInterval(clockT);$('clock').hidden=true;return} if(busy||(!S.party&&(document.hidden||!$('sheet').hidden))) return; const was=Math.ceil(S.left); S.left=Math.max(0,S.left-dt); const now=Math.ceil(S.left); if(now!==was){ if(now<=5&&now>0) sfx.tick(); if(now%5===0) save() } drawClock(); if(S.left<=0) timeUp() }
function drawClock(){ $('secs').textContent=Math.ceil(S.left); $('ring').style.strokeDashoffset=100-S.left/DAILY.clock*100; $('clock').classList.toggle('low',S.left<=5) }
function timeUp(){ if(tossing){tossing=false;S.sel=[]} let u=R.plan(S,S.sel).ok?S.sel:null; if(!u){ const c=S.hand.filter(R.isClub); u=[c[Math.floor(c.length/2)].u] } const o={aim:0,off:-10,dir:rnd(2)?1:-1,sec:0,late:true}; if(document.hidden&&S.party){ clearInterval(clockT); R.play(S,[...u],o); S.left=DAILY.clock; save(); return render() } sfx.buzz(); toast('Time!','Your caddie swung for you.'); shoot([...u],o) }
/* ---------- The swing: stop the needle once for distance, once for direction ----------
   The fancier the shot, the faster the needle and the smaller the sweet spot. Weather messes with it too. */
async function meter(us){
  const W=R.swingOf(S,us), aim=S.aim, sec=S.left??0, lane=(id,n,a,b)=>`<div class="lane" id="${id}"><b>${n}</b><div class="bar ${W.shake&&!calm?'quake':''}"><i class="zones"></i><i class="needle"></i></div><div class="ends"><span>${a}</span><span>${b}</span></div></div>`; busy=true; needling=true; update();
  $('fuel').hidden=$('line').hidden=true; $('hand').outerHTML=`<div id="meter">${lane('m0','Distance','Short','Long')}${lane('m1','Direction','Left','Right')}</div>`; panel.querySelector('.row').innerHTML='<button class="go swingnow" id="swing" style="grid-column:1/-1">Swing!</button>'; fit();
  const one=(el,mid)=>new Promise(done=>{
    const needle=el.querySelector('.needle'), zones=el.querySelector('.zones'), wide=el.querySelector('.bar').clientWidth, t0=performance.now(); let over=false, x=0; el.classList.add('on');
    const look=n=>{ const t=(n-t0)/1000, q=(n-t0)/W.pass, f=q%2, l=f<1?f:2-f, c=mid+(W.wander||0)*.075*Math.sin(t*2.3+mid*9); return [W.slide?.5-.5*Math.cos(l*Math.PI):l,q,c] };
    const paint=n=>{ const [v,q,c]=look(n), t=(n-t0)/1000; needle.style.transform=`translateX(${v*wide}px)`; needle.style.opacity=W.blink&&t%.85>.62?0:1; if(W.wander||!zones.style.length) zones.style.cssText=`--c:${c*100}%;--p:${W.pure*100}%`; if(W.hide) zones.style.opacity=Math.max(.06,1-Math.max(0,t-.45)*1.6); return q };
    const end=n=>{ if(over||n-t0<90) return; over=true; removeEventListener('keydown',key); $('swing')?.removeEventListener('pointerdown',tap); const [v,q,c]=look(n), d=v-c, a=Math.abs(d), lv=q>6?3:a<=W.pure?0:a<=W.pure+.085?1:a<=W.pure+.2?2:3; paint(n); needle.style.opacity=1; zones.style.opacity=1; el.classList.remove('on'); el.classList.add('done','l'+lv); lv?sfx.tap():sfx.lift(); done(lv*(d<0?-1:1)||0) };
    const tap=e=>{e.preventDefault();end(tapAt(e,t0))}, key=e=>{ if(!e.repeat&&(e.code==='Space'||e.code==='Enter')) tap(e) }; addEventListener('keydown',key); $('swing').addEventListener('pointerdown',tap);
    const go=n=>{ if(over||!needle.isConnected) return; paint(Math.max(n,t0))>6?end(n):requestAnimationFrame(go) }; requestAnimationFrame(go) });
  const a=await one($('m0'),.5); if($('swing')) $('swing').textContent='Again!'; const b=await one($('m1'),W.mid); needling=false;
  return {aim,off:Math.sign(a)*[0,5,10,20][Math.abs(a)]||0,dir:b,sec};
}
const LONG={0:'right on distance',5:'a touch long',10:'long',20:'way long','-5':'a touch short','-10':'short','-20':'way short'}, WIDE={0:'dead straight',1:'a touch right',2:'right',3:'way right','-1':'a touch left','-2':'left','-3':'way left'};
function feel(m){ const bad=Math.max(R.levelOf(m.off),Math.abs(m.dir)), good=!m.off&&!m.dir; good?sfx.pure():bad===3?sfx.shank():sfx.tap(); toast(good?'Perfect!':bad===3?'Shanked it!':bad===2?'Ugly':!m.off||!m.dir?'Nice swing':'Not bad',good?'':`${LONG[m.off]}, ${WIDE[S.hole.weather==='eclipse'?-m.dir||0:m.dir]}`.replace(/^./,c=>c.toUpperCase()),good?'t1':'') }

/* ---------- Taking a shot ---------- */
// Play the cards out one at a time with the yards running up
async function chain(p){
  if(calm||p.cards.length<2||p.rolls) return; const el=$('chain'), q=[...p.parts], gap=D.fast?110:210; let y=0, k=0, before='';
  el.innerHTML=`<div class="cards">${p.cards.map(c=>fold(c)).join('')}</div><div class="run"><b>0</b> yards<span></span></div>`; el.hidden=false; const n=el.querySelector('b'), note=el.querySelector('.run span'), cards=el.querySelectorAll('.card');
  const step=x=>{ y=x.k==='mul'?y*x.v:y+x.v; n.textContent=num(Math.max(0,Math.round(y))); n.parentNode.classList.remove('bump'); void n.offsetWidth; n.parentNode.classList.add('bump') };
  for(const [i,c] of p.cards.entries()){ const me=CARDS[c.id].name; cards[i].classList.add('hit'); while(q.length&&(q[0].n===me||(c.id==='echo'&&q[0].n===before))) step(q.shift()); sfx.multi(Math.min(9,k++)); before=me; await wait(gap) }
  for(const x of q){ note.textContent=x.n; step(x); sfx.lift(); await wait(gap*.7) }
  n.textContent=num(p.carry); await wait(gap);
}
async function hit(){
  if(busy) return; ghost=null; const p=R.plan(S,S.sel), us=[...S.sel];
  if(p.use){ if(R.useCard(S,us[0])){ sfx.pure(); if(p.use&&S.hole.weather&&shown!==JSON.stringify(S.hole)) toast(WEATHER[S.hole.weather].name,WEATHER[S.hole.weather].text); save(); playing() } return }
  if(!p.ok) return; sfx.tap(); busy=true; update(); clearInterval(clockT); await chain(p);
  const m=await meter(us); $('chain').hidden=true; feel(m); await wait(calm?0:D.fast?260:520); shoot(us,m);
}
// Shout about a good shot: how rare it was and which tricks it pulled off
async function shout(p,fresh){
  if(S.plain||p.wet||(p.tier<1&&!p.tricks.length)) return; const t=p.tier, hold=t>=4?2300:t>=3?1700:1150;
  sfx.tier(t); stage.excite?.(Math.min(1,.15+t*.2)); if(t>=2) sfx.crowd(t/5); if(t>=3){ stage.hitFx=Math.min(1,t*.22); stage.burst(R.here(S),'win',20+t*16) }
  const got=[p.f?`+${num(p.f)} flair`:'',p.m?`${p.m>0?'+':'−'}${mult(Math.abs(p.m))} multi`:'',p.xm!==1?`×${mult(p.xm)}`:''].filter(Boolean).join(', ');
  toast(TIERS[t].name+(t>=3?'!':''),`${p.tricks.map(id=>`<em class="trick ${fresh.includes(id)?'fresh':''}">${fresh.includes(id)?'New: ':''}${TRICKS[id].name}</em>`).join('')}<i>${got}</i>`,'shout t'+t,hold); await wait(calm?0:(D.fast?.5:.72)*hold);
}
// Rewards for watching an ad. Only on the Tour, once per course each, and that run stays off the leaderboard
let undo=null;             // the game as it was before the last shot
const canUndo=()=>Portal.ads()&&undo&&S?.mode==='tour'&&S.mullAct!==S.act, canDouble=()=>Portal.ads()&&S.mode==='tour'&&S.beat&&S.doubleAct!==S.act;
const bonus=(k,t)=>`<button class="text" data-do="${k}">${t} <small>(watch an ad)</small></button>`, again=()=>canUndo()?bonus('mulligan','Hit that shot again'):'';
async function reward(ask){ busy=true; const on=sound.on; sound.on=false; sfx.weather(''); let ok=false; try{ok=await ask()}catch(e){console.warn('ad',e)} sound.on=on; sfx.weather(on?stage.H?.weather:''); busy=false; return ok }
async function shoot(us,o){
  Count.step('start');
  const luck=R.plan(S,us,o,true).dice; if(luck?.length){ busy=true; clearInterval(clockT); await rollDice(luck) }
  undo=Portal.ads()&&S.mode==='tour'?structuredClone(S):null; busy=true; clearInterval(clockT); $('clock').hidden=true; const from=R.here(S), H=S.hole, p=R.plan(S,us,o,true), power=Math.min(1,p.carry/280);
  stage.hideAim(); stage.setTrail?.(p.tier); panel.classList.add('away'); fit(); stage.hold(CARDS[p.cards.find(R.isClub).id].art);
  const cheer=p.by.filter(b=>S.crew.includes(b)); if(cheer.length) stage.cheer(cheer);
  setTimeout(()=>sfx.whoosh(),330/stage.speed); await stage.swingClub(power); $('chain').hidden=true; sfx.hit(power); if(p.tier>=3) stage.hitFx=.7; stage.burst(from,'grass',8); let start=from, wow=p.tier>=4&&!D.fast;
  if(p.laps){ const n=Math.min(p.laps,5); await stage.flyBall(from,[H.oob+70,from[1]],900); if(stage.ball) stage.ball.visible=false; for(let i=1;i<=n;i++){ toast(`Lap ${i===5&&p.laps>5?p.laps:i}`,'around the planet'); sfx.whoosh(); sfx.multi(i*2); await wait(calm?0:420/stage.speed) } if(stage.ball) stage.ball.visible=true; start=[from[0]-70,from[1]] }
  // The ball can hit something, kick off the path or the trees, and skip on water before it settles
  const legs=[]; if(p.hit) legs.push([p.hit,'oops']); if(p.kicked) legs.push([p.kicked,'kick']); if(p.skipAt){ legs.push([p.skipAt,'skip']); if(p.skipped>1) legs.push([p.skipAt.map((v,i)=>v+(p.to[i]-v)/2),'skip']) } legs.push([p.to,'']);
  for(const [i,[at,why]] of legs.entries()){
    const was=i?legs[i-1][1]:''; await stage.flyBall(start,at,i?(was==='skip'?40:70):p.laps?p.carry%500||p.carry:p.carry,{skip:was==='skip',slow:wow&&!why&&!i}); start=at;
    if(why==='oops'){ const M=MISHAPS[p.oops]; sfx.bonk(); stage.shake=.35; stage.burst(at,'rock',10); toast(M.name,M.text,'oops',2000); await wait(calm?0:(D.fast?500:950)) }
    if(why==='kick'){ sfx.bonk(); if(p.banked){ toast('Bank shot!','Off the side and back in play.'); stage.burst(at,'grass',16) } else toast('Cart path!','It kicks 40 yards on.'); await wait(calm?0:260) }
    if(why==='skip'){ sfx.skip(); stage.burst(at,'water',16) } }
  if(p.zone==='water'){ sfx.splash(); stage.burst(p.to,'water',40); toast(H.world==='volcano'?'Sizzle!':H.world==='moon'?'Gooped!':'Splash!',p.free?'Molly finds it. No penalty.':'One penalty stroke, and no points for that shot.') }
  else if(p.zone==='out'){ sfx.shank(); toast('Out of bounds!',p.free?'Molly finds it. No penalty.':'One penalty stroke, and no points for that shot.') }
  else if(p.zone==='sand'||p.zone==='crater'){ sfx.sand(); stage.burst(p.to,'sand',26) } else if(p.zone==='trees'){ sfx.trees(); stage.burst(p.to,'leaf',22) } else { sfx.land(); stage.burst(p.to,'grass',12) }
  if(p.wet){ if(stage.ball) stage.ball.visible=false; await wait(calm?0:900/stage.speed) }
  if(p.zone==='green'||p.zone==='hole'){ stage.holeCam(); await wait(calm?0:420/stage.speed); let a=p.to; const cup=[H.pin,H.ps]; if(p.putts===2){ const k=3/Math.max(3,p.miss), m=cup.map((v,i)=>v+(a[i]-v)*k); sfx.putt(); await stage.roll(a,m,650); await wait(calm?0:260/stage.speed); a=m } if(p.miss>0){ if(p.putts) sfx.putt(); await stage.roll(a,cup,520) } sfx.cup(); if(stage.ball) stage.ball.visible=false }
  const r=R.play(S,us,o); if(S.phase!=='play') Count.hole(); const fresh=r.wet?[]:r.tricks.filter(t=>!D.tricks[t]); S.left=DAILY.clock; if(!r.wet&&!S.plain){ for(const t of r.tricks) D.tricks[t]=(D.tricks[t]||0)+1; D.tiers[r.tier]=(D.tiers[r.tier]||0)+1 }
  if(S.phase==='play'||!S.gaveUp) await shout(r,fresh); if(r.broke){ toast('Crack!','Your Glass driver shattered.'); sfx.shatter(); await wait(calm?0:900) }
  if(r.shattered){ toast('Shattered!',`Your Glass ${r.shattered.map(id=>CARDS[id].name).join(' and ')} broke.`); sfx.shatter(); await wait(calm?0:900) } else if(r.gold&&S.mode==='tour'){ sfx.coin(); toast(`+$${2*r.gold}`,'Gold stamp'); await wait(calm?0:500) }
  if(S.phase==='play'){
    const left=R.toFlag(S), lie=R.zoneAt(S.hole,...R.here(S)), cost=R.COST[lie]*(S.hole.boss==='thick'?2:1), pal=R.easyLie(S,lie), next=pal?`${CREW[pal].name} gets you out clean.`:`Your next shot loses ${cost}.`;
    S.msg=r.wet?[r.zone==='water'?`In the ${nameOf(H,'water')}`:'Out of bounds',r.free?'No penalty. Hit again from the same spot.':'Hit again from the same spot.']:{fairway:['Fairway',left+' yards left.'],rough:['In the rough',left+' left. '+next],sand:['In the sand',left+' left. '+next], trees:[`In the ${nameOf(H,'trees')}`,left+' left. '+next],crater:['In a crater',left+' left. '+next]}[lie]||['Back on the tee',''];
    if(r.event?.t==='quake'){ toast('Earthquake!',`The flag moved ${Math.abs(r.event.step)} yards ${r.event.step<0?'closer to the tee':'further out'}.`); sfx.rumble(); const go=stage.rumble(); setScene(S.hole); await go; S.msg[1]=`The flag moved. ${left} left.${cost&&!r.wet?' '+next:''}` }
    if(r.event?.t==='meteor'){ sfx.meteor(); const spot=r.event.at??r.event.splash??[Math.min(S.hole.oob-5,S.pos+30+rnd(60)),rnd(60)-30]; await stage.meteorHit(spot,{splash:r.event.splash!=null,onHit:()=>{sfx.boom();setScene(S.hole);stage.ball&&(stage.ball.visible=true)}}); if(r.event.at) S.msg[1]+=' New crater ahead.' } if(r.oops&&MISHAPS[r.oops].focus){ S.msg[1]+=' 1 less Focus this shot.'; S.dazedAt=S.key+S.done+'.'+S.shots; S.dazedBy=MISHAPS[r.oops].name }
  } else { if(S.mode==='tour'){ D.bestHoles=Math.max(D.bestHoles,S.done); D.bestTour=Math.max(D.bestTour,S.points) } if(S.result.total>(D.best?.points||0)) D.best={points:S.result.total,world:S.hole.world,mode:S.mode} }
  if(S.phase!=='play'&&!S.gaveUp){ const good=S.result.under; stage.burst([H.pin,H.ps],'win',good?80:24); good?sfx.win():sfx.ok(); if(good) stage.cheer(S.crew,true); await wait(calm?0:(good?600:300)/stage.speed) } else if(S.phase!=='play') sfx.lose();
  if(S.party) brag(r); busy=false; save(); render();
}

/* ---------- After a hole: points × multi ---------- */
let counting=0;
function tally(then){
  const r=S.result, d=S.strokes-S.hole.par, run=++counting, cold=shown!==JSON.stringify(S.hole); setScene(S.hole); if(cold) stage.tee(R.here(S)); stage.holeCam(); stage.hideAim(); if(stage.golfer&&!S.gaveUp) stage.golfer.visible=false;
  put('tally',`<h2 class="big">${S.gaveUp?'Picked up':R.scoreName(S.strokes,S.hole.par)+(d<0?'!':'')}</h2><p class="dim">${many(S.strokes,'stroke')} on a par ${S.hole.par}</p>
    <div class="sum"><i class="pts" id="pts">0</i><i class="x">×</i><i class="mul" id="mul">1</i></div><ul id="multis"></ul><div class="total"><strong id="total">${r.base?'&nbsp;':'0 points'}</strong></div>${S.cut?`<div class="cutbar" id="cutbar"><i></i><span>To beat: ${num(S.cut)}</span></div>`:''}<p id="verdict" class="dim"></p>${then}`);
  const box=$('multis'), tick=(id,v)=>{ const e=$(id); if(!e) return; e.textContent=v; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') };
  const line=(n,v,c='',w)=>{ const id=Object.keys(CREW).find(k=>CREW[k].name===n), l=document.createElement('li'); l.className=c; l.innerHTML=`${id?face(id):''}<span>${esc(n)}${w?.length>1||w?.length&&!n.includes(w[0][0])?`<small>${bits(w).join(', ')}</small>`:''}</span><b>${v}</b>`; box.append(l); box.scrollTop=1e4; if(id) stage.cheer([id]) };
  const end=()=>{ tick('total',num(r.total)+' points'); if(S.cut){ const b=$('cutbar'); b.className='cutbar '+(S.beat?'made':'missed'); b.firstChild.style.width=Math.min(100,r.total/S.cut*100)+'%'; $('verdict').innerHTML=(S.beat?`You made the cut${r.total>=3*S.cut?' by a mile':''}. `:'You missed the cut. ')+(S.change<0?`That costs ${many(-S.change,'ball')}. `:S.change>0?`You win back ${many(S.change,'ball')}. `:'')+`<b>+$${S.earned}</b>` } fit() };
  if(S.gaveUp){ $('pts').textContent='0'; box.hidden=true; $('verdict').textContent=`${DAILY.over} over is the limit, so you pick up and move on.`; return end() }
  (async()=>{ const gap=calm||S.counted?0:Math.max(D.fast?60:90,Math.min(D.fast?130:270,(D.fast?1400:2900)/(r.list.length+3))); let p=r.base, m=1, xm=1;
    const pay=async(n,v,f,c,w)=>{ if(run!==counting||!$('pts')) return false; f(); line(n,v,c,w); if(gap) await wait(gap); return run===counting&&$('pts') };
    if(!await pay(R.scoreName(S.strokes,S.hole.par),num(r.base),()=>{tick('pts',num(p));gap&&sfx.slam()})) return; if(r.flair-r.speed&&!await pay(S.short?'Style points':'Flair','+'+num(r.flair-r.speed),()=>{p+=r.flair-r.speed;tick('pts',num(p));gap&&sfx.slam()})) return; if(r.speed&&!await pay('Speed bonus','+'+r.speed,()=>{p+=r.speed;tick('pts',num(p))})) return;
    for(const [i,[n,v,k,w]] of r.list.entries()) if(!await pay(n,k?'×'+mult(v):signed(+v.toFixed(2)),()=>{ if(k)xm*=v;else m+=v; tick('mul',mult(Math.max(.5,m)*xm)); if(gap) k?sfx.times():sfx.multi(Math.min(i,12)) },k?'times':'',w)) return;
    if(gap) await wait(gap); if(run!==counting||!$('pts')) return; $('mul').textContent=mult(r.x); if(gap){ sfx.slam(); sfx.coin(); if(S.cut) S.beat?sfx.ok():sfx.lose(); if(S.cut?r.total>=3*S.cut:r.total>=5000){ stage.excite?.(1); sfx.crowd(.8) } } S.counted=true; end() })();
}
function scored(){
  holeHead(); const tour=S.mode==='tour'; if(tour) $('sub').innerHTML=$('sub').textContent+ballsRow(S.balls);
  tally(tour?`<button class="go" data-do="claim">${S.node.type==='hole'?'Pick a card':'Meet a caddie'}</button>${canDouble()?bonus('double',`Double it to $${S.earned*2}`):S.beat?'':again()}`:R.canSpin(S)?`<div class="row even"><button class="go" data-do="wheel">Spin the wheel</button><button class="alt" data-do="next">${S.party?'Standings':'Next hole'}</button></div>`:`<button class="go" data-do="next">${S.party?'Standings':S.n<holesOf()-1?'Next hole':'See my card'}</button>`);
}
// The best single shot of the round, for bragging
function bestShot(){ let b=null; S.holes.forEach((h,i)=>h.log.forEach(l=>{ const v=l.tier<0?-1:l.m+(l.xm-1)*2; if(l.tier>=1&&(!b||v>b.v)) b={...l,v,hole:i+1} })); return b }
const boast=b=>b?`<div class="brag">${tierTag(b.tier)}<span>Best shot: ${b.carry} yards on hole ${b.hole}.${b.tricks.length?` ${listOf(b.tricks.map(t=>TRICKS[t].name))}.`:''}</span></div>`:'';
function ended(){
  if(S.hole?.pin&&shown!==JSON.stringify(S.hole)){setScene(S.hole);stage.tee(0)} stage.overCam(); if(!S.told){ S.told=true; keep(); Portal.onRunComplete({mode:S.mode,points:S.points,holes:S.holes.length,toPar:R.toPar(S)}) } 
  heading('The Tour',WORLDS[S.map.world].name); const H=S.hole;
  put('',`<h2 class="big">${S.quit?'Called it a day':'Out of balls'}</h2><p>${!S.quit&&S.result?`You needed ${num(S.cut)} on a ${BOSSES[H.boss]?BOSSES[H.boss].name.replace('The ','')+' ':''}${WEATHER[H.weather].name.toLowerCase()} hole and got ${num(S.result.total)}. `:''}You played ${many(S.done,'hole')} and cleared ${many(S.act,'course')}.</p>
    <div class="total"><strong>${num(S.points)} points</strong></div><p class="dim mid">${S.points>=D.bestTour?'Your best Tour yet.':`Your best is ${num(D.bestTour)}.`}</p>
    ${S.crew.length?`<div class="crewrow">${S.crew.map(face).join('')}</div>`:''}${boast(bestShot())}
    <div id="standing"></div><div class="row even"><button class="go" data-do="share">${touch&&navigator.share?'Send score':'Copy score'}</button><button class="alt" data-do="newtour">New Tour</button></div>${S.quit?'':again()}`);
  if(live()) standing();
}
async function standing(){
  const el=$('standing'); if(!el) return; if(S.helped){ el.innerHTML='<p class="dim">Runs with an ad bonus stay off the leaderboard.</p>'; return fit() }
  if(!Net.me?.name){ el.innerHTML=`<div class="join"><span><b>Save your score</b>Get on the leaderboard and keep your streak on any phone.</span><button class="alt" data-do="account">${Net.me?'Pick a name':'Sign up'}</button></div>`; return fit() }
  if(!S.done) return; const G=S;
  if(!S.sent){ el.innerHTML='<p class="dim">Saving your score&hellip;</p>'; try{ await post() }catch(e){ if(S!==G||!$('standing')) return; $('standing').innerHTML=`<p class="dim">${esc(e.message)}</p>${e.code===400?'':'<button class="text" data-do="retry">Try again</button>'}`; return fit() } }
  try{ const a=await Net.boards.tour(); if(S===G&&$('standing')) $('standing').innerHTML=boardList(a,5) }catch(e){ if($('standing')) $('standing').innerHTML='' } fit();
}
const boardList=(a,max=60)=>{ const rows=a.slice(0,max), mine=a.find(x=>x.me); if(mine&&!rows.includes(mine)) rows.push(mine); return `<ol class="board">${rows.map(x=>`<li class="${x.me?'me':''}"><b>${x.place}</b>${face(CREW[x.face]?x.face:'bob')}<span>${esc(x.name)}</span><span>${many(x.holes,'hole')+(x.heat?` <em class="hb">H${x.heat}</em>`:'')}</span><b>${num(x.points)}</b></li>`).join('')}</ol>` };
function shareText(){
  if(S.mode==='pin') return pinText(); if(S.mode==='trio') return trioText();
  const url='\n'+Net.address(), b=bestShot(), brag=b&&b.tier>=2?`\nBest shot: ${TIERS[b.tier].name}${b.tricks.length?` (${b.tricks.map(t=>TRICKS[t].name).join(', ')})`:''}`:'';
  return `Stacked Bag, The Tour${S.heat?' 🔥 Heat '+S.heat:''}\n${num(S.points)} points, ${many(S.done,'hole')}, ${many(S.act,'course')} cleared\nCrew: ${S.crew.map(id=>CREW[id].name).join(', ')}${brag}${url}?${refq()}`;
}

/* ---------- Tour picks: tap to choose, then confirm. Nothing locks in by accident ---------- */
const LOCK={hire:n=>`Hire ${n}`,take:n=>`Take ${n}`,buycrew:(n,c)=>`Buy ${n} for ${c}`,buycard:(n,c)=>`Buy ${n} for ${c}`,choose:n=>n,drink:n=>n,fire:n=>`Send ${n} home`,skip:(n,c,b)=>b.textContent.trim()};
function lockIn(b){
  for(const x of panel.querySelectorAll('.picked')) x.classList.remove('picked'); b.classList.add('picked'); pend=b; sfx.lift();
  const name=b.querySelector('b')?.textContent.trim()||b.textContent.trim(), cost=b.querySelector('.cost')?.textContent.trim()||'';
  let bar=$('lockbar'); if(!bar){ panel.insertAdjacentHTML('beforeend','<div id="lockbar"><button class="go" id="lockin"></button></div>'); bar=$('lockbar') } $('lockin').textContent=LOCK[b.dataset.do](name,cost,b); fit();
}
/* ---------- What's working against you (and for you) on this shot ---------- */
function effects(){
  const H=S.hole, out=[]; if(!H) return out;
  if(H.boss&&BOSSES[H.boss]) out.push({bad:1,n:BOSSES[H.boss].name,t:BOSSES[H.boss].text});
  if(H.weather&&H.weather!=='clear'&&WEATHER[H.weather]) out.push({w:1,n:WEATHER[H.weather].name,t:WEATHER[H.weather].text});
  if(S.heat) out.push({bad:1,n:'Heat '+S.heat,t:R.HEAT.slice(0,S.heat).join('. ')+'.'});
  if(S.on){ const k=R.perkOf(S.on); if(k) out.push({bad:k.bad?1:0,n:k.name,t:k.text}) }
  if(S.dazedAt===S.key+S.done+'.'+S.shots) out.push({bad:1,n:S.dazedBy,t:'1 less Focus this shot.'});
  if(S.shots){ const lie=R.zoneAt(H,...R.here(S)), cost=(R.COST[lie]||0)*(H.boss==='thick'?2:1); if(cost&&!R.easyLie(S,lie)) out.push({bad:1,n:{rough:'In the rough',sand:'In the sand',trees:'In the trees',crater:'In a crater'}[lie]||'Bad lie',t:`This shot loses ${cost} yards.`}) }
  return out;
}
const fxRow=()=>{ const a=effects(); return a.length?`<div id="fx">${a.map((e,i)=>`<button class="fx ${e.bad?'bad':e.w?'wx':'good'}" data-do="fx" data-i="${i}">${e.bad?'▼ ':e.w?'':'▲ '}${esc(e.n)}</button>`).join('')}</div>`:'' };
// Up in the corner for the whole hole, even while the ball is in the air: your score so far and what's in effect
function hud(){ const el=$('hud'); if(!el) return; const on=S&&S.phase==='play'&&S.teed&&!S.plain; if(!on){ if(el.innerHTML) el.innerHTML=''; return }
  const x=Math.max(.5,1+S.multi)*S.xm, html=`<div class="sc"><span><small>${S.mode==='tour'?'Run':'Total'}</small><b>${num(S.points)}</b></span><span><small>This hole</small><b>${num(S.flair)} <i>×${mult(x)}</i></b></span></div>${fxRow()}`;
  el.className=S.mode==='daily'&&!S.party?'clocked':''; if(html!==el.innerHTML) el.innerHTML=html }

/* ---------- Closest to the pin: one swing a day ---------- */
let pinStats=null;
let lgs=(()=>{ try{ return JSON.parse(localStorage.getItem('stackedbag.leagues'))||[] }catch(e){ return [] } })(), lgAt=0, lgTab=0;   // the leagues this browser is in
const pinRec=k=>D.pins?.[k];
function pinStart(){ const k=today(); pinStats=null; S={v:4,rv:R.VERSION,mode:'pin',phase:'pin',key:k,plain:true,crew:[],bag:[],hole:Pin.holeOf(k)}; render() }
function pinButton(){ const k=today(), n=Pin.numberOf(k), m=pinRec(k), v=rival('p'+n);
  return `<button class="who ${m?'':'hot'}" data-do="pin"><span class="face flagface">${icon('flag')}</span><span><b>Pin #${n}: one swing</b><span>${m?`${Pin.feet(m.ft)} away, ${m.score.toFixed(2)}. See how you rank.`:v?`${esc(v.name)} scored ${v.p.toFixed(2)}. Beat it.`:'Closest to the pin. Everyone gets the same hole.'}</span></span></button>` }
function pinScreen(){
  if(flatNow) return flatPin();
  const k=S.key, H=S.hole, n=Pin.numberOf(k), m=pinRec(k), v=rival('p'+n), len=Math.round(Math.hypot(H.pin,H.ps));
  heading(`Pin #${n}`,`${len} yards, ${WORLDS[H.world].name}`); setScene(H); stage.tee(0); stage.setCrew([]);
  if(m) return pinResult();
  stage.overCam(); stage.hideAim(); stage.hold(CARDS.iron7.art);
  const lane=(id,name,a,b)=>`<div class="lane" id="${id}"><b>${name}</b><div class="bar"><i class="zones" style="--c:50%;--p:2.5%"></i><i class="needle"></i></div><div class="ends"><span>${a}</span><span>${b}</span></div></div>`;
  const {n:run,saved}=pinRun();
  put('',`<p class="mid pinsay">${v?`<b class="beat">${esc(v.name)} scored ${v.p.toFixed(2)}. Beat it.</b>`:run?`<b class="beat">${run}-day streak.</b> ${saved?'A mulligan saved it. Swing today.':'Swing today to keep it.'}`:'<b>One swing a day.</b> Closest to the pin wins.'}</p><p class="mid pinlead" id="pinlast"></p><p class="mid pinlead" id="pinlead"></p><ol class="pinhow"><li><b>Tap</b> to stop the first needle in the middle for distance.</li><li><b>Tap again</b> for direction. 100 is a hole in one.</li></ol><div id="meter">${lane('m0','Distance','Short','Long')}${lane('m1','Direction','Left','Right')}</div><button class="go swingnow" id="swing" data-do="pinready" style="width:100%">I'm ready</button>${touch?'':'<p class="dim mid keys">Click anywhere or press Space to tap.</p>'}`);
  pinLead(k); pinLast(k);
  spaceStarts(pinReady);
}
// Space or Enter works like the big button, for as long as that button is up
function spaceStarts(f,at='#swing[data-do]'){ const b=panel.querySelector(at), key=e=>{ if(!b?.isConnected||!b.dataset.do) return removeEventListener('keydown',key); if(!e.repeat&&(e.code==='Space'||e.code==='Enter')&&$('sheet').hidden){ e.preventDefault(); removeEventListener('keydown',key); f() } }; addEventListener('keydown',key) }
// The needle starts only once you say so
// A pin left open past midnight (phones keep tabs alive for days) switches to today's pin instead of sending a swing the server will refuse
function freshPin(){ if(S?.mode==='trio') return freshTrio(); if(S?.mode!=='pin'||S.practice||S.key===today()||busy||document.querySelector('#meter .lane.on')) return false; pinStart(); toast('New day, new pin',`Pin #${Pin.numberOf(today())} is ready.`,'',2200); return true }
function pinReady(){ if(freshPin()) return; const b=$('swing'); if(!b?.dataset.do||S?.mode!=='pin') return; if(!loaded()) return holdOn(b).then(pinReady); delete b.dataset.do; b.textContent='Swing!'; panel.querySelector('.pinhow')?.remove(); fit(); pinSwing() }
// The needle runs at a steady speed, and where you stopped it is measured to the millisecond
function tapLane(el,sweep=Pin.SWEEP){ return new Promise(done=>{ const needle=el.querySelector('.needle'), wide=el.querySelector('.bar').clientWidth, t0=performance.now(); let over=false; el.classList.add('on');
  const at=t=>{ const f=((t-t0)/sweep)%2; return f<1?f:2-f }, paint=t=>needle.style.transform=`translateX(${at(t)*wide}px)`, off=()=>{ removeEventListener('keydown',key); removeEventListener('pointerdown',end) };
  const end=e=>{ if(e?.target?.closest?.('#side,#sheet,#toast')) return; e?.preventDefault?.(); if(over) return; const t=tapAt(e,t0); if(t-t0<120) return; over=true; navigator.vibrate?.(12); off(); paint(t); const d=at(t)-.5; el.classList.remove('on'); el.classList.add('done',Math.abs(d)<.025?'l0':Math.abs(d)<.1?'l1':'l3'); (flatNow?sfx.ftick:sfx.tap)(); done(d) };
  const key=e=>{ if(!e.repeat&&(e.code==='Space'||e.code==='Enter')) end(e) }; addEventListener('keydown',key); addEventListener('pointerdown',end);   // anywhere on the screen counts, so a thumb never misses the button
  const go=t=>{ if(over||!needle.isConnected) return off(); paint(t); requestAnimationFrame(go) }; requestAnimationFrame(go) }) }
async function pinSwing(){
  const a=await tapLane($('m0')); if(!$('swing')) return; $('swing').textContent='Again!'; const b=await tapLane($('m1')); if(S?.mode!=='pin') return;
  const k=S.key, H=S.hole, r=Pin.shot(H,a,b);
  if(S.practice){ busy=true; await flatFly(r); busy=false; if(S?.mode!=='pin') return; S.tried=r; S.fresh=1; return render() }
  D.pins={...Object.fromEntries(Object.entries(D.pins||{}).filter(([d])=>d>=dayBefore(k))),[k]:{ft:r.ft,score:r.score,at:r.at,zone:r.zone}}; logPin(k,r.score); keep(); Count.step('start');
  if(flatNow){ busy=true; await flatFly(r); Count.hole(); busy=false; if(S?.mode!=='pin') return; S.fresh=1; return render() }
  busy=true; await flyShot(H,r); Count.hole(); busy=false; panel.classList.remove('away'); if(S?.mode!=='pin') return; S.fresh=1; render();
}
// Swing, flight, landing and the call. The pin hits from the tee. The daily hits from anywhere, lays up (lay) and putts
// Where a ball that leaves the course is seen going: into the near side of the woods, the river or the back gardens, never miles past them. Only for show
function lostAt(H,r){ const [y,s]=r.at, wide=Math.abs(s)>40, long=y>H.oob-2; return r.wet&&(wide||long)?[Math.min(y,H.oob+8),Math.sign(s)*Math.min(Math.abs(s),H.edge?.[s<0?0:1]==='water'?60:54)]:null }
async function flyShot(H,r,{from=[0,0],aim,lay=false,putt=false,power=.6,ace=true,left=0}={}){
  const lost=lostAt(H,r), seen=lost||r.at, woods=lost&&Math.abs(r.at[1])>40&&H.edge?.[r.at[1]<0?0:1]==='trees', wide=lost||lay||!r.wet&&r.ft>90&&S?.mode==='trio';
  stage.hideAim(); panel.classList.add('away'); fit(); const close=!lay&&r.ft<10; let foot=99, read;
  const onRing=i=>{ sfx.ring(i); read.lit(i); navigator.vibrate?.(14) }, onFt=(d,down)=>{ read.show(d); if(down&&d<15&&Math.floor(d)!==foot){ foot=Math.floor(d); if(!calm) sfx.near(1-d/15) } };   // down on the green it ticks once a foot, slowing as the ball does
  if(putt){ read=pinRead(); sfx.putt(); await stage.puttPin(from,r.at,{ft:r.ft,onRing,onFt}) }
  else{ setTimeout(()=>sfx.whoosh(),330/stage.speed); await stage.swingClub(power); sfx.hit(power); stage.burst(from,'grass',8);
    const run=lost?{land:lost,back:false,plug:true}:Pin.runOut(H,r,{from,lay}); read=pinRead(); if(close&&!calm) setTimeout(()=>{ if(busy) sfx.rise() },(1150+Math.min(1000,r.carry*4))*.68/stage.speed);
    await stage.flyPin(seen,run,r.carry,{ft:r.ft,from,aim,lay:!!wide,lost:!!lost,onHop:sfx.hop,onRing,onFt,
      onLand:()=>{ if(woods){ sfx.trees(); const p=stage.turf(seen); p.y+=2.4; stage.burst(p,'leaf',34,1) } else if(r.wet&&r.zone!=='water') sfx.land(); else if(r.wet){ sfx.splash(); stage.burst(seen,'water',40,wide?.8:.35) } if(r.wet){ if(stage.ball) stage.ball.visible=false } else if(r.zone==='sand'){ sfx.sand(); stage.burst(r.at,'sand',26,wide?.7:.3) } else { close?sfx.stick():sfx.land(); stage.burst(run.land,'grass',close?18:11,wide?.6:.2); navigator.vibrate?.(close?25:12) } }}) }
  if(r.ft<=Pin.CUP){ read.gone(); await wait(calm?0:300); await stage.roll(r.at,[H.pin,H.ps],400); sfx.cup(); if(stage.ball) stage.ball.visible=false; stage.burst([H.pin,H.ps],'win',120,.32); stage.thump(stage.at([H.pin,H.ps]),'#ffd46b',.8); sfx.win(); toast(ace?'HOLE IN ONE!':"IT'S IN!",'A perfect 100.','shout t5',2600); navigator.vibrate?.([60,40,60,40,120]) }
  else if(r.score===undefined&&(lay||r.wet)){ read.set(r.wet?(r.zone==='water'?'In the drink':'Out of bounds'):`${left} yd`,false,r.wet?`drop, ${left} yd left`:'left to the pin'); if(r.wet) sfx.lose(); else if(r.zone==='fairway'||r.zone==='green'){ sfx.ok(); toast(r.c==='send'?'Bombed it':'Fairway','','',1300) } else toast(`In the ${nameOf(H,r.zone==='path'?'cart path':r.zone)}`.replace('In the cart','On the cart'),'','',1300) }
  else { read.set(pinLabel(r),close); if(r.ft<3){ sfx.win(); stage.burst([H.pin,H.ps],'win',60,.28); toast('Stuck it!','','shout near',1800); navigator.vibrate?.([30,30,30]) } else if(close){ sfx.pure(); stage.burst(r.at,'win',26,.25); toast('Close!','','shout near',1500) } else if(r.ft<20&&!r.wet){ sfx.ok(); toast('Nice shot','','',1300) } }
  await wait(calm?0:close?500:250); if(!wide) stage.pinCam(r.at); await wait(calm?0:close?1100:850); read.gone();
}
// The live distance at the bottom of the screen while the ball is up, where the panel was
function pinRead(){ const el=$('pinread'); let was=''; el.className='on'; el.innerHTML='<b></b><span>to the pin</span>'; const b=el.firstChild, put=t=>{ if(t!==was) b.textContent=was=t };
  return {show:d=>put(d>=90?Math.round(d/3)+' yd':d>=30?Math.round(d)+' ft':Pin.feet(d)), lit:i=>{ el.classList.add('r'+i); b.getAnimations?.().forEach(a=>a.cancel()); if(!calm) b.animate([{scale:1.16},{scale:1}],{duration:260,easing:'ease-out'}) },
    set:(t,hot,sub)=>{ put(t); el.lastChild.textContent=sub??(/\d/.test(t)?'from the cup':''); el.classList.add('fin'); if(hot) el.classList.add('gold') }, gone:()=>{ el.className='' }} }
// The score runs up from nothing, ticking as it goes
function runUp(el,to,max=100){ if(calm||!el||to<=0) return; const num=el.firstChild, ms=500+to/max*600, t0=performance.now()+260; let step=0; el.classList.add('running');
  const go=t=>{ if(!el.isConnected) return; const k=Math.min(1,Math.max(0,(t-t0)/ms)), e=1-(1-k)**3, v=to*e; num.data=(k<1?v:to).toFixed(2); if(k<1){ if(v>=step){ step=v+Math.max(max/25,to/16); sfx.count(v/max) } requestAnimationFrame(go) } else { el.classList.remove('running'); el.classList.add('landed'); if(to>=max*.6) sfx.coin() } }; num.data='0.00'; requestAnimationFrame(go) }
function pinResult(){
  if(flatNow) return flatResult();
  const k=S.key, H=S.hole, n=Pin.numberOf(k), m=pinRec(k), v=rival('p'+n);
  const gone=m.zone==='water'||m.zone==='out'; stage.ringsShow(gone?999:m.ft); stage.pinCam(m.at); stage.hideAim(); if(stage.golfer) stage.golfer.visible=false; if(stage.ball){ stage.ball.visible=!gone&&m.score<100; stage.restBall(m.at) }
  const vs=v?m.score>=v.p?`<p class="mid">You beat ${esc(v.name)} by <b>${(m.score-v.p).toFixed(2)}</b>.</p>`:`<p class="mid">${esc(v.name)} wins by <b>${(v.p-m.score).toFixed(2)}</b>.</p>`:'';
  put('',`<div class="fres"><p class="fbig">${m.score.toFixed(2)}<small> / 100</small></p><p class="ffeet">${pinLabel(m)}${m.score===100?' · hole in one!':''}</p></div>${vs}<div id="pinstats"><p class="dim mid">${live()?'Checking how everyone did&hellip;':''}</p></div>${pinHooks(k,m)}
    <div class="row even"><button class="go" data-do="share">${touch&&navigator.share?'Send score':'Copy score'}</button>${trioNow(today()).over?'<button class="alt" data-do="home">Main menu</button>':'<button class="alt" data-do="trio">Play the Daily</button>'}</div><p class="dim mid ftmrw">Tomorrow: ${tomorrowOf(k)} · new pin in ${untilNext()}</p>`);
  if(S.fresh===1) runUp(panel.querySelector('.fbig'),m.score); S.fresh=0;
  if(v&&m.score>=v.p&&!m.cheered){ m.cheered=1; keep(); sfx.win(); confetti(panel,26) }
  pinLoad();
}
async function pinLoad(){
  if(!live()) return; const k=S.key, m=pinRec(k), G=S;
  try{ pinStats=m.sent?await Pin.stats(k):await Pin.send(k,m,tag(Net.me?.name)); m.sent=1; keep() }catch(e){ if($('pinstats')) $('pinstats').innerHTML=`<p class="dim mid">${esc(e.message)}. <button class="text" data-do="pin">${/closed/.test(e.message)?"Play today's pin":'Try again'}</button></p>`; return }
  if(S!==G||!$('pinstats')) return; const st=pinStats, others=st.n-1, pct=others>0?st.beat/others*100:100;
  stage.setRivals?.(st.balls.map((b,i)=>({id:'pin'+i,at:[b.dy,b.ds],color:'#f2f5f0'}))); if(flatNow) Flat.setRivals(st.balls);
  $('pinstats').innerHTML=`<p class="mid pinrank">${others>0?`Better than <b>${pct>=99?pct.toFixed(2):pct.toFixed(1)}%</b> of ${num(others)} ${others===1?'golfer':'golfers'} today`:`You're the first one on the green today.`}</p><div id="pinboards"></div>`; lgBoards(); if(lgs.length) lgLoad(true).then(()=>{ if(S===G) lgBoards() });
}
// 20 bars of 5 points each, like the daily trivia charts. Yours is lit up
/* ---------- The daily: a par 3, a par 4 and a par 5. Rules in trio.js, swing and ball flight shared with the pin ---------- */
// What's saved for a day is only the taps ({m:[[club,distance,direction]...]}), and the round is played back from them
const trioRec=k=>D.trios?.[k], trioOn=k=>{ const m=trioRec(k)?.m; return !!m?.length&&m.length<=6 };
function trioNow(k){ try{ return Trio.play(k,trioRec(k)?.m||[]) }catch(e){ if(D.trios) delete D.trios[k]; return Trio.start(k) } }   // a round the current rules can't play starts over
const trioLog=()=>D.trioLog??=[], trioBest=()=>Math.max(0,...trioLog().map(x=>x[1])), tri=v=>v.toFixed(2);
function trioStart(){ const k=today(); S={v:4,rv:R.VERSION,mode:'trio',phase:'trio',key:k,plain:true,crew:[],bag:[],show:null,hole:Trio.holesOf(k)[0]}; render() }
function trioButton(){ const k=today(), n=Pin.numberOf(k), st=trioNow(k), v=rival('t'+n), done=st.over, going=trioOn(k)&&!done;
  return `<button class="who ${!done&&pinRec(k)?'hot':''}" data-do="trio"><span class="face flagface triface" aria-hidden="true"><i>3</i><i>4</i><i>5</i></span><span><b>Daily #${n}: par 3, 4, 5</b><span>${done?`${tri(st.total)} out of 300. See how you rank.`:going?`You're on hole ${st.n+1} of 3 with ${tri(st.total)}. Keep going.`:v?`<b class="beat">${esc(v.name)} scored ${tri(v.p)}. Beat it.</b>`:'Three holes, six shots. Get closest on every one.'}</span></span></button>` }
// The three holes along the top of the card: what each one scored, and the shots you have left on this one
function trioStrip(st,i){ return `<ol class="tri">${st.holes.map((H,j)=>{ const h=st.done[j], n=Trio.shotsOf(H.par), used=j===st.n?st.shot:j<st.n?n:0; return `<li class="${j===i?'on':''}"><span>Par ${H.par}</span>${h?`<b>${tri(h.score)}</b>`:`<b class="balls" aria-label="${n-used} of ${n} shots left">${Array.from({length:n},(_,q)=>`<i class="${q<used?'x':''}"></i>`).join('')}</b>`}</li>` }).join('')}</ol>` }
const yardsLeft=(H,at)=>Math.max(1,Math.round(Math.hypot(H.pin-at[0],H.ps-at[1]))), LIE={rough:'in the rough',sand:'in the sand',crater:'in a crater',trees:'in the trees',path:'on the cart path',drop:'playing a drop',fairway:'on the fairway',green:'on the green'};
const parLine=H=>`par ${H.par}, ${yardsLeft(H,[0,0])} yards`;
const lanes=()=>{ const lane=(id,name,a,b)=>`<div class="lane" id="${id}"><b>${name}</b><div class="bar"><i class="zones" style="--c:50%;--p:2.5%"></i><i class="needle"></i></div><div class="ends"><span>${a}</span><span>${b}</span></div></div>`; return `<div id="meter">${lane('m0','Distance','Short','Long')}${lane('m1','Direction','Left','Right')}</div>` };
function trioScreen(){
  const k=S.key, st=trioNow(k), n=Pin.numberOf(k); if(st.over&&S.show==null) return trioResult(st); if(S.show!=null) return trioHole(st,S.show);
  const H=S.hole=st.hole, os=Trio.options(st), v=rival('t'+n), first=!st.n&&!st.shot, left=yardsLeft(H,st.pos), shots=Trio.shotsOf(H.par), last=st.shot===shots-1;
  heading(`Daily #${n}`,`Hole ${st.n+1} of 3, ${parLine(H)}, ${WORLDS[H.world].name}`); stage.setCrew([]); setScene(H); stage.setRivals?.([]); stage.hideAim(); stage.tee(st.pos); stage.hold(CARDS[os[0].c==='putt'?'putter':os[0].c==='green'?'iron7':'driver'].art);
  if(st.lie==='green'){ stage.golfer&&(stage.golfer.visible=false); stage.restBall(st.pos); stage.pinCam(st.pos) } else if(!st.shot) stage.overCam();
  const hard=Trio.LIES[st.lie], say=first?v?`<b class="beat">${esc(v.name)} scored ${tri(v.p)}. Beat it.</b>`:'<b>1 shot, then 2, then 3.</b> Closest to the pin on every hole.':st.lie==='green'?`<b>Last shot.</b> ${Pin.feet(Math.hypot(H.pin-st.pos[0],H.ps-st.pos[1])*3)} to the cup.`:`<b>${last?shots>1?'Last shot.':'One shot.':`Shot ${st.shot+1} of ${shots}.`}</b> ${st.shot?`${left} yards left, ${LIE[st.lie]||'on the fairway'}.${hard?' The needle is quicker.':''}`:`${left} yards to the pin.`}`;
  const what=o=>o.pin?'At the flag':`${Math.round(o.yards)} yd, leaves ${Math.round(o.left)}`, pick=os.length>1?`<div class="row even tripick">${os.map(o=>`<button class="${o.c==='send'?'go':'alt'}" data-do="trioready" data-c="${o.c}"><b>${o.c==='send'?'Send it':'Safe'}</b><span>${what(o)}</span><span>${o.c==='send'?'Fast and risky':'Steady needle'}</span></button>`).join('')}</div>`:`${os[0].c==='send'?`<p class="dim mid tritip">It's a long way, so you have to send it. Fast needle.</p>`:''}<button class="go swingnow" id="swing" data-do="trioready" data-c="${os[0].c}" style="width:100%">I'm ready</button>`;
  put('',`${trioStrip(st,st.n)}<p class="mid pinsay">${say}</p>${first?'<p class="mid pinlead" id="pinlead"></p><ol class="pinhow"><li><b>Tap</b> to stop the first needle in the middle for distance.</li><li><b>Tap again</b> for direction. Each hole scores up to 100.</li></ol>':''}${lanes()}${pick}${touch?'':`<p class="dim mid keys">${os.length>1?'Pick one, then click':'Click'} anywhere or press Space to tap.</p>`}`);
  if(first) trioLead(k); if(os.length<2) spaceStarts(()=>trioReady(os[0].c));
}
// A daily you haven't started moves on to today's if the page was left open past midnight. One you've started can still be finished
function freshTrio(){ if(S?.mode!=='trio'||S.key===today()||busy||trioOn(S.key)||document.querySelector('#meter .lane.on')) return false; trioStart(); toast('New day, new holes',`Daily #${Pin.numberOf(today())} is ready.`,'',2200); return true }
function trioReady(c){ if(S?.mode!=='trio'||busy||panel.querySelector('.lane.on')||freshTrio()) return; const o=Trio.options(trioNow(S.key)).find(o=>o.c===c); if(!o) return; if(!loaded()) return holdOn($('swing')||panel.querySelector('.tripick .go b')).then(()=>trioReady(c));
  const row=panel.querySelector('.tripick'); if(row) row.outerHTML='<button class="go swingnow" id="swing" style="width:100%">Swing!</button>'; else { const b=$('swing'); if(!b?.dataset.do) return; delete b.dataset.do; b.textContent=c==='putt'?'Putt!':'Swing!' }
  panel.querySelector('.pinhow')?.remove(); panel.querySelector('.tritip')?.remove(); fit(); trioSwing(o) }
async function trioSwing(o){
  const G=S, k=S.key, speed=Pin.SWEEP*o.sweep, a=await tapLane($('m0'),speed); if(S!==G||!$('swing')) return; $('swing').textContent='Again!'; const b=await tapLane($('m1'),speed); if(S!==G||!$('swing')) return;
  const cut=v=>Math.round(v*1e4)/1e4, mv=[o.c,cut(a),cut(b)], st=trioNow(k), H=st.hole, r=Trio.hit(st,...mv), old=trioRec(k)?.m||[];
  D.trios={...Object.fromEntries(Object.entries(D.trios||{}).filter(([d])=>d>=dayBefore(k))),[k]:{...trioRec(k),m:[...old,mv]}}; if(st.over) D.trioLog=[...trioLog().filter(x=>x[0]!==k),[k,st.total]].slice(-200); keep(); Count.step('start');
  busy=true; const lay=!r.last&&!r.pin; await flyShot(H,r,{from:r.from,aim:r.to,lay,putt:r.c==='putt',power:r.c==='putt'?.1:r.c==='green'?.6:r.c==='safe'?.85:1.1,ace:!r.shot,left:yardsLeft(H,r.drop||r.at)}); busy=false; panel.classList.remove('away'); if(r.last) Count.hole(); if(S!==G) return;
  if(r.last&&!st.over) S.show=r.n; if(st.over) Portal.onRunComplete({mode:'daily',points:st.total,holes:3}); S.fresh=1; render();
}
// Look at the green again: where the ball finished on that hole
function trioGreen(H,h){ S.hole=H; setScene(H); const gone=h.zone==='water'||h.zone==='out'; stage.setCrew([]); stage.ringsShow(gone?999:h.ft); if(!gone&&h.ft>90) stage.layCam(h.at); else stage.pinCam(gone?[H.pin-6,H.ps]:h.at); if(gone&&S.fresh===1&&stage.eye&&stage.eye.distanceTo(stage.eyeTo)>14){ canvas.classList.add('swap'); stage.eye.copy(stage.eyeTo); stage.look.copy(stage.lookTo); requestAnimationFrame(()=>requestAnimationFrame(()=>canvas.classList.remove('swap'))) } stage.hideAim(); if(stage.golfer) stage.golfer.visible=false; if(stage.ball){ stage.ball.visible=!gone&&h.score<100; stage.restBall(h.at) } }
function trioHole(st,i){ const h=st.done[i], H=st.holes[i], N=st.holes[i+1]; heading(`Daily #${Pin.numberOf(S.key)}`,`Hole ${i+1} of 3, ${parLine(H)}, ${WORLDS[H.world].name}`); trioGreen(H,h);
  put('',`${trioStrip(st,i)}<div class="fres"><p class="fbig">${tri(h.score)}<small> / 100</small></p><p class="ffeet">${pinLabel(h)}</p></div><p class="mid pinsay">${i?`${tri(st.total)} after two holes. `:''}Next: ${parLine(N)}. You get ${many(Trio.shotsOf(N.par),'shot')}.</p><button class="go" data-do="trionext" style="width:100%">Next hole</button>`);
  if(S.fresh===1) runUp(panel.querySelector('.fbig'),h.score); S.fresh=0; spaceStarts(()=>DO.trionext(),'[data-do=trionext]') }
function trioResult(st){
  const k=S.key, n=Pin.numberOf(k), v=rival('t'+n), best=trioBest(), h=st.done[2]; heading(`Daily #${n}`,'Par 3, 4, 5. Closest to the pin'); trioGreen(st.holes[2],h);
  const vs=v?`<p class="mid">${st.total>=v.p?`You beat ${esc(v.name)} by <b>${tri(st.total-v.p)}</b>.`:`${esc(v.name)} wins by <b>${tri(v.p-st.total)}</b>.`}</p>`:'';
  put('',`<div class="fres"><p class="fbig">${tri(st.total)}<small> / 300</small></p></div><ol class="tri big">${st.done.map(h=>`<li><span>Par ${h.par}</span><b>${tri(h.score)}</b><em>${h.zone==='water'?"In water":h.zone==='out'?"Lost ball":pinLabel(h)}</em></li>`).join('')}</ol>${vs}<div id="pinstats"><p class="dim mid">${live()?'Checking how everyone did&hellip;':''}</p></div>
    <div class="row even"><button class="go" data-do="share">${touch&&navigator.share?'Send score':'Copy score'}</button><button class="alt" data-do="${pinRec(today())?'home':'pin'}">${pinRec(today())?'Main menu':"Today's pin"}</button></div><p class="dim mid ftmrw">${trioLog().length>1?`Your best is ${tri(best)}. `:''}New holes in ${untilNext()}</p>`);
  if(S.fresh===1) runUp(panel.querySelector('.fbig'),st.total,300); S.fresh=0; const m=trioRec(k); if(v&&st.total>=v.p&&!m.cheered){ m.cheered=1; keep(); sfx.win(); confetti(panel,26) }
  trioLoad(st);
}
async function trioLoad(st){
  if(!live()) return; const k=S.key, G=S, m=trioRec(k); let b;
  try{ b=S.board=m.sent?await Pin.trioBoard(k):await Pin.trioSend(k,m.m,tag(Net.me?.name)); m.sent=1; keep() }catch(e){ if(S===G&&$('pinstats')) $('pinstats').innerHTML=`<p class="dim mid">${esc(e.message)} ${e.code===400?'':'<button class="text" data-do="trio">Try again</button>'}</p>`; return fit() }
  if(S!==G||!$('pinstats')) return; const others=b.n-1, pct=others>0?b.beat/others*100:100;
  $('pinstats').innerHTML=`<p class="mid pinrank">${others>0?`Better than <b>${pct.toFixed(pct>=99?2:1)}%</b> of ${num(others)} ${others===1?'golfer':'golfers'} today`:"You're the first to finish today."}</p><p class="pinboardh">Today's leaderboard</p>${trioTable(b,innerHeight<720?3:5)}`; fit();
}
// The top of the board, with your own row at the bottom if you're further down
function trioTable(b,max,week){ const a=b.top||[], i=a.findIndex(r=>r.me), top=a.slice(0,max); if(i>=max) top[max-1]=a[i]; else if(i<0&&b.me) top.splice(max-1,1,{...b.me,me:true});
  return `<ol class="pinboard">${top.map(r=>`<li class="${r.me?'me':''}"><span>${r.place}</span><b>${r.me?'You':esc(r.name||'Guest')}${week?`<small>${many(r.days,'day')}</small>`:''}</b><em>${tri(+r.score)}</em></li>`).join('')}</ol>` }
function trioLead(k){ if(!live()) return; Pin.trioBoard(k).then(b=>{ const el=$('pinlead'), t=b?.top?.[0]; if(!el||S?.key!==k||S.mode!=='trio') return; el.innerHTML=t?`Today's leader: <b>${esc(t.name||'a guest')}</b>, ${tri(+t.score)}`:'Nobody has finished today. Be the first.'; fit() }).catch(()=>{}) }
function trioText(){
  const k=S.key, n=Pin.numberOf(k), st=trioNow(k), v=rival('t'+n), me=tag(Net.me?.name), b=S.board, others=b?b.n-1:0, bar=s=>'🟩'.repeat(Math.round(s/20))+'⬜'.repeat(5-Math.round(s/20));
  return `Stacked Bag ⛳ Daily #${n}: ${tri(st.total)} / 300\n${st.done.map(h=>`Par ${h.par} ${bar(h.score)} ${h.zone==='water'?'💦':h.zone==='out'?'Out of bounds':h.score===100?'IN THE HOLE':Pin.feet(h.ft)}`).join('\n')}${others>0?`\nBetter than ${(b.beat/others*100).toFixed(0)}% of ${num(others)} today`:''}${v?st.total>=v.p?`\nBeat ${v.name}'s ${tri(v.p)} 😤`:`\nLost to ${v.name} by ${tri(v.p-st.total)}`:''}\nThink you can beat me?\n${Net.address()}?vs=t${n}.${Math.round(st.total*100)}${me?'.'+encodeURIComponent(me):''}&${refq()}`;
}

/* ---------- The flat pin (preview) ---------- */
// Every pin you've hit, newest last, so we can show your streak, your best and your last week
const pinLog=()=>D.pinLog??=Object.entries(D.pins||{}).map(([d,m])=>[d,m.score]).sort();
function logPin(k,score){ D.pinLog=[...pinLog().filter(x=>x[0]!==k),[k,score]].slice(-200) }
// A streak counts the days you played. Mulligans cover missed days: you start with one, earn one for every 7 days in a row, and hold two at most
const pinRun=()=>Pin.streakOf(pinLog().map(x=>x[0]),today()), pinStreak=()=>pinRun().n;
const pinLabel=m=>m.zone==='water'?'In the drink':m.zone==='out'?'Out of bounds':Pin.feet(m.ft);
function flatPin(){
  const k=S.key, H=S.hole, n=Pin.numberOf(k), m=pinRec(k), v=rival('p'+n), T=Flat.themeOf(H), len=Math.round(Math.hypot(H.pin,H.ps)), run=pinStreak();
  Flat.mount(H,k); Portal.sdk.loaded?.(); heading(`Pin #${n}`,`${len} yards · ${T.icon} ${T.name}`);
  if(S.practice&&S.tried) return pinTryCard();
  if(m&&!S.practice) return flatResult();
  Flat.reset();
  const lane=(id,name,a,b)=>`<div class="lane" id="${id}"><b>${name}</b><div class="bar"><i class="zones" style="--c:50%;--p:2.5%"></i><i class="needle"></i></div><div class="ends"><span>${a}</span><span>${b}</span></div></div>`;
  const say=S.practice?"<b>Practice swing.</b> This one doesn't count.":v?`<b class="beat">${esc(v.name)} scored ${v.p.toFixed(2)}. Beat it.</b>`:run?`<b>🔥 ${run}-day streak.</b> Keep it going.`:'<b>One swing a day.</b> Closest to the pin wins.';
  put('pin2d',`<p class="fsay">${say}</p><ol class="pinhow"><li><b>Tap</b> to stop the first needle in the middle for distance.</li><li><b>Tap again</b> for direction. 100 is a hole in one.</li></ol><div id="meter">${lane('m0','Distance','Short','Long')}${lane('m1','Direction','Left','Right')}</div><button class="go swingnow" id="swing" data-do="pinready" style="width:100%">I'm ready</button>${touch?'':'<p class="dim mid keys">Click anywhere or press Space to tap.</p>'}`);
  const key=e=>{ if(!$('swing')?.dataset.do){ removeEventListener('keydown',key); return } if(!e.repeat&&(e.code==='Space'||e.code==='Enter')&&$('sheet').hidden){ e.preventDefault(); removeEventListener('keydown',key); pinReady() } }; addEventListener('keydown',key);
}
async function flatFly(r){
  const b=$('swing'); if(b){ b.disabled=true; b.textContent='Fore!' } sfx.fswing(); await wait(calm?0:180);
  await Flat.fly(r,{calm,sound:{hit:sfx.fhit,land:sfx.fland,sand:sfx.fsand,splash:sfx.fsplash,cup:sfx.fcup}});
  if(r.score===100){ sfx.face(); if(!calm) Flat.confetti(70); toast('HOLE IN ONE!','A perfect 100.','shout t5',2600); navigator.vibrate?.([60,40,60,40,120]) }
  else if(r.ft<3){ sfx.fgood(); toast('Stuck it!',Pin.feet(r.ft),'shout t4',1800); navigator.vibrate?.([30,30,30]) }
  else if(r.ft<10){ sfx.fgood(); toast('Close!',Pin.feet(r.ft),'shout t2',1400) }
  await wait(calm?0:650);
}
// Your score, how you rank, your streak and a peek at tomorrow
// Your streak, your best and your last 7 days, and what tomorrow's course is
function pinHooks(k,m){ const {n:run,left}=pinRun(), log=pinLog(), best=Math.max(...log.map(x=>x[1]),m.score), week=Array.from({length:7},(_,i)=>{ const t=Date.parse(k)-(6-i)*DAY, d=keyOf(t), x=log.find(e=>e[0]===d); return `<span class="${d===k?'t':''} ${x?'':'x'}"><s><i style="height:${x?Math.max(10,x[1]):0}%"></i></s><em>${'SMTWTFS'[new Date(t).getUTCDay()]}</em></span>` }).join('');
  return `<div class="frow"><span>${run>1?`<b class="beat">${run}-day streak</b>`:'<b>Day 1</b> of your streak'}<br><span class="dim">Best ${best.toFixed(2)} · ${left?`${left} ${left>1?'mulligans':'mulligan'} left`:'No mulligans left'}</span></span><span class="fspark wk" aria-label="Your last 7 pins">${week}</span></div>` }
const tomorrowOf=k=>`<b>${WORLDS[Pin.landOf(keyOf(Date.parse(k)+DAY))].name}</b>`;
function flatResult(){
  const k=S.key, H=S.hole, n=Pin.numberOf(k), m=pinRec(k), v=rival('p'+n), wet=m.zone==='water'||m.zone==='out', run=pinStreak(), log=pinLog(), best=Math.max(...log.map(x=>x[1]),m.score);
  const next=keyOf(Date.parse(k)+DAY), T2=Flat.themeOf(Pin.holeOf(next)), week=Array.from({length:7},(_,i)=>{ const d=keyOf(Date.parse(k)-(6-i)*DAY), x=log.find(e=>e[0]===d); return `<i class="${d===k?'t':''} ${x?'':'x'}" style="height:${x?Math.max(8,x[1]):0}%" title="${d}"></i>` }).join('');
  const vs=v?m.score>=v.p?`<p class="mid">You beat ${esc(v.name)} by <b>${(m.score-v.p).toFixed(2)}</b>.</p>`:`<p class="mid">${esc(v.name)} wins by <b>${(v.p-m.score).toFixed(2)}</b>.</p>`:'';
  put('pin2d',`<div class="fres"><p class="fbig">${m.score.toFixed(2)}<small> / 100</small></p><p class="ffeet">${pinLabel(m)}${m.score===100?' · hole in one!':''}</p></div>${vs}<div id="pinstats"><p class="dim mid">${live()?'Checking how everyone did&hellip;':''}</p></div>
    <div class="frow"><span>${run>1?`<b>🔥 ${run}-day streak</b>`:'<b>Day 1</b> of your streak'}<br><span class="dim">Best ${best.toFixed(2)}</span></span><span class="fspark" aria-label="Your last 7 pins">${week}</span></div>
    <div class="row even"><button class="go" data-do="share">${touch&&navigator.share?'Send score':'Copy score'}</button><button class="alt" data-do="home">Main menu</button></div>
    <p class="dim mid ftmrw">Tomorrow: ${T2.icon} <b>${T2.name}</b> · new pin in ${untilNext()}</p><button class="text" data-do="pinpractice">Practice swing (doesn't count)</button>`);
  const fresh=S.fresh; S.fresh=0; if(!fresh) Flat.place(m.at,wet||m.score===100); Flat.zoom(m.at,{ms:fresh&&!calm?850:0,label:pinLabel(m),rivals:pinStats?.balls});
  if(v&&m.score>=v.p&&!m.cheered){ m.cheered=1; keep(); sfx.fgood(); if(!calm) Flat.confetti(40) }
  pinLoad();
}
function pinTryCard(){
  const r=S.tried, wet=r.zone==='water'||r.zone==='out', fresh=S.fresh; S.fresh=0;
  put('pin2d',`<div class="fres"><p class="fbig">${r.score.toFixed(2)}<small> / 100</small></p><p class="ffeet">${pinLabel(r)} · practice</p></div><p class="dim mid">Practice swings don't count. Your real one is the first swing of the day.</p><div class="row even"><button class="go" data-do="pinpractice">Again</button><button class="alt" data-do="pinmine">My real score</button></div>`);
  if(!fresh) Flat.place(r.at,wet); Flat.zoom(r.at,{ms:fresh&&!calm?700:0,label:pinLabel(r)});
}
/* ---------- Group chat leagues: a private board for the pin. Everyone's scores add up Monday to Sunday ---------- */
const LG='stackedbag.leagues', LGW='stackedbag.lgweek', stash=(k,v)=>{ try{ if(v===undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k,JSON.stringify(v)) }catch(e){ return null } };
// Kept on this browser so the menu draws at once, then refreshed from the server. The pin's own today() can roll over while the tab sleeps
function lgSave(a){ lgs=a; stash(LG,a) }
async function lgLoad(force){ if(!live()||!lgs.length||(!force&&Date.now()-lgAt<3e4)) return; lgAt=Date.now(); try{ const a=await Pin.leagues(today()), was=JSON.stringify(lgs); lgSave(a||[]); lgWeek(); if(!S&&JSON.stringify(lgs)!==was&&$('sheet').hidden) render() }catch(e){} }
// The first time you look in a new week, hear who won the last one. If something else is on screen it waits for the next look
function lgWeek(){ const seen=stash(LGW)||{}, won=lgs.find(L=>seen[L.code]&&seen[L.code]!==L.week&&L.last); stash(LGW,Object.fromEntries(lgs.map(L=>[L.code,L===won?seen[L.code]:L.week]))); if(won) setTimeout(()=>lgWon(won),900) }
function lgWon(L){ if(!$('sheet').hidden||S&&!(S.mode==='pin'&&pinRec(S.key))||busy) return; stash(LGW,{...stash(LGW),[L.code]:L.week}); const me=L.last.me, i=lgs.findIndex(x=>x.code===L.code);
  sheet(`<div class="lgwon"><p class="dim">${esc(L.name)}</p><h2>${me?'You won the week!':`${esc(L.last.name)} won the week`}</h2><p class="fbig">${(+L.last.pts).toFixed(2)}<small> points</small></p><p class="dim">Everyone starts from zero again. ${me?'Now defend it.':'Your turn.'}</p>${pinRec(today())?`<button class="go" data-do="league" data-i="${i}">See the new week</button>`:'<button class="go" data-do="pin">Take today\'s swing</button>'}<button class="text" data-do="shut">Not now</button></div>`); if(me){ sfx.win(); confetti($('sheet').firstChild,26) } }
const leagueBar=()=>!live()?'':`<div class="invitebar lgbar"><span>${lgs.length?`<b>${esc(lgs[0].name)}</b><small>${esc(Pin.leagueLine(lgs[0],nth))}${lgs.length>1?` And ${many(lgs.length-1,'more league')}.`:''}</small>`:`<b>Group chat league</b><small>Your own pin board, with a winner every week.${D.gold?'':` Bring ${FRIENDS} new friends for the Gold ball.`}</small>`}</span><button class="go small" data-do="league">${lgs.length?'Open':'Start'}</button></div>`;
const lgFt=r=>r.today==null?'&ndash;':r.today>=999?'Missed':Pin.feet(r.today);
function lgTable(L,max=99,edit,link){ const a=L.rows||[], i=a.findIndex(r=>r.me), top=i<max?a.slice(0,max):[...a.slice(0,max-1),a[i]];
  return `<div class="lghead">${link||'<span></span>'}<span>Today</span><span>Week</span></div><ol class="pinboard lg">${top.map(r=>`<li class="${r.me?'me':''}"><span>${a.findIndex(x=>x.pts===r.pts)+1}</span><b>${r.me?'You':esc(r.name)}${r.wins?`<small>${many(r.wins,'win')}</small>`:''}</b>${edit&&!r.me?`<button class="text" data-do="lgkick" data-c="${L.code}" data-n="${esc(r.name)}">Remove</button>`:`<i>${lgFt(r)}</i><em>${(+r.pts).toFixed(2)}</em>`}</li>`).join('')}</ol>` }
// On the result card: your leagues first, then everyone
function lgBoards(){ const el=$('pinboards'), m=S?.mode==='pin'&&pinRec(S.key); if(!el||!m||!pinStats) return; const n=Math.min(lgs.length,2); if(lgTab>=n) lgTab=0; const mine=n&&lgTab>=0, rows=innerHeight<720?3:5;
  el.innerHTML=(n?`<div class="tabs lgtabs" role="tablist">${lgs.slice(0,n).map((L,i)=>`<button role="tab" aria-selected="${lgTab===i}" data-do="lgtab" data-i="${i}">${esc(L.name)}</button>`).join('')}<button role="tab" aria-selected="${lgTab<0}" data-do="lgtab" data-i="-1">Everyone</button></div>`:'')+(mine?`${lgTable(lgs[lgTab],rows,0,`<button class="text" data-do="league" data-i="${lgTab}">Open the league</button>`)}`:pinBoard(pinStats,m,n?rows:5)+(n?'':'<button class="text" data-do="league">Start a league with your group chat</button>')); fit() }
function leagueSheet(i=0,edit){ i=Math.max(0,Math.min(+i||0,lgs.length-1)); const L=lgs[i]; if(!L) return leagueNew(); const left=Pin.pinsLeft(today());
  sheet(`<h2>${esc(L.name)}</h2>${lgs.length>1?`<div class="tabs lgtabs" role="tablist">${lgs.map((x,j)=>`<button role="tab" aria-selected="${j===i}" data-do="league" data-i="${j}">${esc(x.name)}</button>`).join('')}</div>`:''}<p class="dim">Every pin score this week adds up. Most points after Sunday's pin wins. ${left===1?"<b>Today is the last pin.</b>":`${left} pins left, counting today.`}</p>${L.last?`<p>Last week: <b class="beat">${L.last.me?'You':esc(L.last.name)}</b> won with ${(+L.last.pts).toFixed(2)}.</p>`:''}
    ${lgTable(L,99,edit)}<button class="go" data-do="lginvite" data-i="${i}" style="width:100%;margin-top:12px">Invite friends</button><p class="dim mid lgcode">Or they can enter the code <b>${L.code}</b>.${D.gold?'':` New friends who play count toward your Gold ball, ${D.friends||0} of ${FRIENDS} so far.`}</p>
    <div class="row even"><button class="alt" data-do="lgnew">New league</button><button class="alt" data-do="shut">Done</button></div><div class="row even">${L.own&&L.n>1?`<button class="text" data-do="${edit?'league':'lgedit'}" data-i="${i}">${edit?'Done removing':'Remove a player'}</button>`:''}<button class="text" data-do="lgleave" data-i="${i}">Leave league</button></div>`) }
const lgName=()=>`<label>Your name<input id="lgme" autocomplete="nickname" minlength="2" maxlength="16" required value="${esc(Net.me?.name||D.nick||'')}"></label>`;
function leagueNew(){ sheet(`<h2>Start a league</h2><p class="dim">A private board for your group chat. Everyone takes one swing a day at the pin, and the most points by Sunday wins the week. No account needed.</p><form class="form" data-form="league"><label>League name<input id="lgname" autocomplete="off" minlength="2" maxlength="24" placeholder="Sunday Scramble" required></label>${lgName()}<p class="err" role="alert"></p><button class="go" data-act="make">Start it</button><label>Got a code?<span class="codes"><input id="lgcode" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BCDFGH" aria-label="League code"><button class="alt" data-act="code" formnovalidate>Join</button></span></label></form><button class="text" data-do="shut">Not now</button>`) }
function leagueAsk(L){ sheet(`<h2>Join ${esc(L.name)}</h2><p class="dim">${L.n===1?'1 friend is':`${L.n} friends are`} in. Everyone takes one swing a day at the same pin, and the most points by Sunday wins the week.</p><form class="form" data-form="lgjoin" data-code="${L.code}">${lgName()}<p class="err" role="alert"></p><button class="go">Join</button></form><button class="text" data-do="shut">Not now</button>`) }
async function leagueLink(code){ try{ const L=await Pin.leaguePeek(code,today()); if(!L) return toast('That league has closed','Ask your friend for a new link.','',3200); if(!L.in) return leagueAsk(L); lgPut(L); leagueSheet(lgs.findIndex(x=>x.code===L.code)) }catch(e){ toast("Can't open the league",'Check your connection and tap the link again.','',3200) } }
function lgPut(L){ lgSave(lgs.some(x=>x.code===L.code)?lgs.map(x=>x.code===L.code?L:x):[...lgs,L]); lgWeek() }
async function leagueForm(f,by){ const err=f.querySelector('.err'), v=id=>f.querySelector('#'+id)?.value.trim()||'', me=v('lgme'), typed=by?.dataset.act==='code', code=f.dataset.code||(typed?Pin.leagueCode(v('lgcode')):''), b=by||f.querySelector('.go'), label=b.textContent; err.textContent='';
  if(typed&&!code){ err.textContent='Codes are 6 letters and numbers.'; return } if(me.length<2){ err.textContent='Add your name first.'; $('lgme').focus(); return } b.disabled=true; b.textContent='One second…';
  try{ const L=code?await Pin.leagueJoin(code,me,today()):await Pin.leagueMake(v('lgname'),me,today()); D.nick=me; keep(); lgPut(L); sfx.ok(); const i=lgs.findIndex(x=>x.code===L.code); lgTab=Math.min(i,1); shut();
    if(code&&!pinRec(today())){ if(S&&S.mode!=='pin') goMenu(); if(S?.mode!=='pin') pinStart(); return toast(`You're in ${L.name}`,'Take your swing. It counts for the league.','',2800) } if(S?.mode==='pin') lgBoards(); else if(!S) render(); leagueSheet(i); toast(code?`You're in ${L.name}`:'League started',code?'Your score today already counts.':'Now send the link to your chat.','',2600)
  }catch(e){ err.textContent=e.message; b.disabled=false; b.textContent=label } }
async function lgInvite(L){ const u=`${Net.address()}?league=${L.code}&${refq()}`, t=`${L.name} ⛳ One golf swing a day, same hole for everyone. Most points by Sunday wins. Get in:\n${u}`;
  try{ if(touch&&navigator.share){ await navigator.share({text:t}); return } await navigator.clipboard.writeText(t); toast('Link copied','Paste it in your group chat.') }catch(e){ if(e?.name!=='AbortError') toast('Copy this link',u,'',5000) } }
// Asks once more before it does anything you can't take back
async function lgOut(b,L,who){ if(!b.dataset.sure){ b.dataset.sure=1; b.textContent=who?'Tap again':'Tap again to leave'; return } b.disabled=true; try{ await Pin.leagueLeave(L.code,who); if(who){ const x=await Pin.leaguePeek(L.code,today()); if(x) lgPut(x); leagueSheet(lgs.findIndex(x=>x.code===L.code),true) } else { lgSave(lgs.filter(x=>x!==L)); shut(); toast(`You left ${L.name}`) } if(S?.mode==='pin') lgBoards(); else if(!S) render() }catch(e){ b.disabled=false; toast("That didn't work",e.message) } }
// Today's leader on the pin screen, so you know what you're aiming at
function pinLead(k){ if(!live()) return; Pin.stats(k).then(st=>{ const el=$('pinlead'), b=st?.balls?.[0]; if(!el||S?.key!==k) return; el.innerHTML=b&&b.ft<999?`Today's leader: <b>${esc(b.name||'a guest')}</b>, ${Pin.feet(b.ft)}`:"No one's on the green yet today. Be the first."; fit() }).catch(()=>{}) }
// How yesterday's pin finished: who won it, and where you came if you played
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function pinLast(k){ if(!live()) return; const y=dayBefore(k), m=pinRec(y); Pin.stats(y).then(st=>{ const el=$('pinlast'), b=st?.balls?.[0]; if(!el||S?.key!==k||!st.n) return;
  const say=Pin.lastSay(st,m&&m.sent?m.ft:null); if(!say) return; const who=b?`<b>${esc(b.name||'A guest')}</b>`:'';
  el.innerHTML=say.won?`<b class="beat">You won yesterday's pin</b> from ${Pin.feet(m.ft)}.`:say.place?`Yesterday: <b>${nth(say.place)} of ${num(st.n)}</b>. ${who} won, ${Pin.feet(b.ft)}`:`${who} won yesterday from ${Pin.feet(b.ft)}.`; fit() }).catch(()=>{}) }
// Today's top 5 with how far each ball finished from the cup. If you're not in it, you're added at the bottom with your place
function pinBoard(st,m,max=5){ const all=[...(st.balls||[]),{me:1,ft:m.ft}].sort((a,b)=>a.ft-b.ft), i=all.findIndex(r=>r.me), top=i<max?all.slice(0,max):[...all.slice(0,max-1),all[i]], place=r=>r.me&&i>=11?Math.max(i+1,st.n-st.beat):all.indexOf(r)+1;
  return `<p class="pinboardh">Today's leaderboard</p><ol class="pinboard">${top.map(r=>`<li class="${r.me?'me':''}"><span>${place(r)}</span><b>${r.me?'You':esc(r.name||'Guest')}</b><em>${r.me?pinLabel(m):r.ft>=999?'Missed':Pin.feet(r.ft)}</em></li>`).join('')}</ol>` }
function pinChart(h,score){
  const top=Math.max(1,...h), mine=Math.min(19,Math.floor(score/5)), w=300, ht=96, bw=w/20;
  return `<svg class="pinchart" viewBox="0 -16 ${w} ${ht+34}" role="img" aria-label="How everyone scored today">${h.map((c,i)=>{ const y=c?Math.max(3,c/top*ht):1; return `<rect x="${i*bw+1}" y="${ht-y}" width="${bw-2}" height="${y}" rx="2" class="${i===mine?'me':''}"/>` }).join('')}
    <text x="${Math.min(w-16,Math.max(16,mine*bw+bw/2))}" y="${ht-Math.max(3,h[mine]/top*ht)-5}" text-anchor="middle" class="you">You</text><text x="0" y="${ht+15}">0</text><text x="${w/2}" y="${ht+15}" text-anchor="middle">50</text><text x="${w}" y="${ht+15}" text-anchor="end">100</text></svg>` }
function pinText(){
  const k=S.key, n=Pin.numberOf(k), m=pinRec(k), v=rival('p'+n), me=tag(Net.me?.name), st=pinStats, bar='🟩'.repeat(Math.round(m.score/10))+'⬜'.repeat(10-Math.round(m.score/10));
  const rank=st&&st.n>1?`\nBetter than ${((st.beat/(st.n-1))*100).toFixed(1)}% of ${num(st.n-1)} golfers`:'', dare=v?m.score>=v.p?`\nBeat ${v.name} by ${(m.score-v.p).toFixed(2)} 😤`:`\nLost to ${v.name} by ${(v.p-m.score).toFixed(2)}`:'';
  const run=pinStreak(), fire=run>1?`  🔥${run}`:'';
  return `Stacked Bag ⛳ Pin #${n}\n${/\d/.test(pinLabel(m))?pinLabel(m)+' from the cup':pinLabel(m)}: ${m.score.toFixed(2)}${fire}\n${bar}${rank}${dare}\nThink you can beat me?\n${Net.address()}?vs=p${n}.${Math.round(m.score*100)}${me?'.'+encodeURIComponent(me):''}&${refq()}`;
}

/* ---------- Dice: 4 or higher is good. The roll is already decided by the round, this shows it ---------- */
const DOTS={1:[[15,15]],2:[[8,8],[22,22]],3:[[8,8],[15,15],[22,22]],4:[[8,8],[22,8],[8,22],[22,22]],5:[[8,8],[22,8],[15,15],[8,22],[22,22]],6:[[8,7],[22,7],[8,15],[22,15],[8,23],[22,23]]};
const pips=n=>`<svg class="pip" viewBox="0 0 30 30" aria-hidden="true"><rect x="1" y="1" width="28" height="28" rx="7"/>${DOTS[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</svg>`;
const odds=id=>{ const [a,b]=CARDS[id].odds; return `<span class="odds"><span class="up">${[4,5,6].map(pips).join('')}<b>${a}</b></span><span class="down">${[1,2,3].map(pips).join('')}<b>${b}</b></span></span>` };
const FRONT={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
// Little bits of paper, moved only with transforms so phones don't sweat. They tidy up after themselves
function confetti(box,n=18,colors=['#ffd23f','#ff6a55','#3fa9f5','#7fe08a','#ffffff']){ if(calm) return; for(let i=0;i<n;i++){ const b=document.createElement('i'), a=Math.random()*6.28, d=70+Math.random()*130; b.className='bit'; b.style.background=colors[i%colors.length]; box.append(b); b.animate([{transform:'translate(0,0) rotate(0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d-40}px) rotate(${400*Math.random()}deg) scale(1)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate(${Math.cos(a)*d*1.15}px,${Math.sin(a)*d+190}px) rotate(${900*Math.random()}deg) scale(.5)`,opacity:0}],{duration:900+Math.random()*500,easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=()=>b.remove() } }
const shake=el=>!calm&&el.animate([0,-9,8,-6,5,-2,0].map(x=>({transform:`translateX(${x}px)`})),{duration:330});
async function rollDice(list){
  const el=$('luck'), ms=calm?0:D.fast?480:800, good=list.every(d=>d.ok), none=!list.some(d=>d.ok);
  el.innerHTML=`<div class="dice">${list.slice(0,3).map(()=>`<div class="hop"><div class="tilt"><div class="die">${[1,2,3,4,5,6].map(n=>`<span class="f${n}">${pips(n)}</span>`).join('')}</div></div></div>`).join('')}</div><p></p>`; el.hidden=false; if(ms) sfx.dice();
  el.querySelectorAll('.hop').forEach((h,i)=>{ const [x,y]=FRONT[list[i].face], die=h.querySelector('.die'), end=`rotateX(${x+(i%2?-720:720)}deg) rotateY(${y+1080}deg)`; die.style.transform=end; if(!ms) return; die.animate([{transform:'rotateX(0deg) rotateY(0deg)'},{transform:end}],{duration:ms,easing:'cubic-bezier(.15,.65,.3,1)'}); h.animate([{transform:'translate(-90px,-210px)'},{transform:'translate(-30px,0)',offset:.34,easing:'ease-out'},{transform:'translate(-12px,-64px)',offset:.54,easing:'ease-in'},{transform:'translate(0,0)',offset:.74,easing:'ease-out'},{transform:'translate(0,-13px)',offset:.87,easing:'ease-in'},{transform:'translate(0,0)'}],{duration:ms,easing:'ease-in'}) });
  await wait(ms); const p=el.querySelector('p'); p.innerHTML=list.slice(0,3).map(d=>`<span class="${d.ok?'up':'down'}">${CARDS[d.id].odds[d.ok?0:1]}</span>`).join(''); if(ms){ p.animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1.18)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:200}); none?sfx.bonk():sfx.pure(); none?shake(el.querySelector('.dice')):confetti(el.querySelector('.dice'),good?14:8) }
  await wait(calm?250:D.fast?380:620); el.hidden=true; el.innerHTML='';
}

/* ---------- The prize wheel ---------- */
const polar=(deg,r)=>[(Math.sin(deg/57.2958)*r).toFixed(2),(-Math.cos(deg/57.2958)*r).toFixed(2)];
function wheelSheet(){
  const tour=S.mode==='tour'; if(!tour&&!R.canSpin(S)) return DO.next(); const W=R.wheelOf(S), safe=W!==R.WHEEL; let a=0;
  const slices=W.map(w=>{ const b=a+w.w*3.6, m=(a+b)/2, [x,y]=polar(a,97), [X,Y]=polar(b,97); a=b; return `<path d="M0 0L${x} ${y}A97 97 0 0 1 ${X} ${Y}Z" fill="${w.color}"/><text transform="rotate(${m}) translate(0 -91) rotate(90)" fill="${w.bad?'#fff':'#10241b'}" font-size="${w.w<6?9:w.tag.length>6?10.5:13}">${w.bad?'Goose ÷2':w.tag}</text>` }).join('');
  sheet(`<h2>Spin for your next hole</h2><p class="dim">${safe?'You made birdie or better, so the goose is off the wheel.':tour?`$${R.SPIN} a spin, once a visit.`:'Make birdie or better and the goose comes off the wheel.'} Bigger wedge, better chance.</p>
    <div class="wheelbox"><svg class="wheel" id="wheel" viewBox="-100 -100 200 200" role="img" aria-label="Prize wheel: ${W.map(w=>w.name+' '+w.w+'%').join(', ')}"><circle r="99" fill="#10241b"/>${slices}<circle r="13" fill="#10241b"/><circle r="8" fill="#fffef8"/></svg><i class="peg" id="peg"></i></div><p id="won">&nbsp;</p>
    <button class="go" id="spinbtn" data-do="spinit">Spin</button><button class="text" id="nospin" data-do="${tour?'shut':'spun'}">Skip it</button>`);
}
async function spinIt(b){
  const W=R.wheelOf(S), el=$('wheel'), tour=S.mode==='tour', r=tour?(act({t:'spin'})?S.shop.spun:null):R.spin(S); if(!r) return shut(); save(); b.disabled=true; b.textContent='Round it goes'; $('nospin').hidden=true;
  let a=0; for(let i=0;i<r.i;i++) a+=W[i].w; const end=360*(D.fast?4:7)-(a+W[r.i].w*r.at)*3.6, ms=D.fast?2200:4300, t0=performance.now(), peg=$('peg'); let was=-1;
  // Slows down smoothly and clicks past every wedge. Where it stops was picked by the real odds before it moved
  await new Promise(done=>{ const go=n=>{ if(!el.isConnected) return done(); const t=calm?1:Math.min(1,Math.max(0,n-t0)/ms), deg=end*(1-(1-t)**4); el.style.transform=`rotate(${deg}deg)`; let at=((360-deg%360)%360)/3.6, i=0; while(i<W.length-1&&(at-=W[i].w)>=0) i++; if(i!==was){ if(was>=0){ sfx.peg(); peg.animate([{transform:'rotate(-24deg)'},{transform:'rotate(0)'}],{duration:110}) } was=i } t<1?requestAnimationFrame(go):done() }; requestAnimationFrame(go) });
  if(!el.isConnected) return; await wait(calm?0:150); if(!el.isConnected) return;      // the beat before it lands
  const w=W[r.i], box=el.parentNode; $('won').innerHTML=`<b class="${w.bad?'down':'up'}">${w.name}</b> ${w.text}`; if(!calm){ el.animate([{transform:`rotate(${end}deg) scale(1)`},{transform:`rotate(${end}deg) scale(1.07)`,offset:.35},{transform:`rotate(${end}deg) scale(1)`}],{duration:260}); $('won').animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1.08)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:240}) }
  if(w.bad){ sfx.honk(); shake(box); box.insertAdjacentHTML('beforeend',`<span class="honk">${picture('goose')}</span>`) } else{ w.id==='jackpot'||w.id==='double'?sfx.win():sfx.pure(); confetti(box,w.id==='jackpot'?44:w.id==='double'?30:20) }
  if(S.party) Party.shout('shot',{k:'spin',v:S.perk}); b.disabled=false; b.dataset.do='spun'; b.textContent=tour?'Back to the shop':S.party?'Standings':'Next hole';
}

/* ---------- Party: everyone plays the same holes at the same time ---------- */
const YELLS=['👏','😂','💀','🔥','😱','🦢'], KEEP='stackedbag.party';
const saved=()=>{ try{return JSON.parse(sessionStorage.getItem(KEEP)||'null')}catch(e){return null} };
let pal=null;              // who I am in this party
const remember=()=>{ try{sessionStorage.setItem(KEEP,JSON.stringify({code:Party.code,pal,room:Party.room,S}))}catch(e){} };
// A party round is a daily from a date far in the future, picked by the code, so everyone gets the same one
const partyKey=(c,k)=>{ const r=R.dice(`party-${c}-${k}`), d=(a,b)=>String(a+Math.floor(r()*b)).padStart(2,'0'); return `${d(3000,6000)}-${d(1,12)}-${d(1,28)}` };
function doorSheet(c=''){
  const me=Net.me?.name?Net.me:null; chosen=me?.face||D.nickface||Object.keys(CREW)[rnd(Object.keys(CREW).length)];
  sheet(`<h2>${c?'Join party '+c:'Play live with friends'}</h2><p class="dim">Same holes, same cards, same clock. Hop in a call and talk trash.</p><form class="form" data-form="party">${me?'':nameField(D.nick||'')+`<span>Pick a face</span>${faces()}`}<p class="err" role="alert"></p>${c?`<button class="go" data-act="join" data-code="${c}">Join</button>`:`<button class="go" data-act="make">Start a party</button><label>Got a code?<span class="codes"><input id="pcode" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BCDFG" aria-label="Party code"><button class="alt" data-act="join">Join</button></span></label>`}</form><button class="text" data-do="shut">Not now</button>`); showFace();
}
async function knock(f,b){
  const typed=Party.tidy(f.querySelector('#pcode')?.value), c=b?.dataset.code||typed, make=!c&&b?.dataset.act==='make', err=f.querySelector('.err'), me=Net.me?.name?Net.me:{name:f.querySelector('#pname').value.trim(),face:chosen}; b??=f.querySelector('.go');
  if(!make&&c.length<5){ err.textContent='Codes are 5 letters.'; return } const label=b.textContent; err.textContent=''; b.disabled=true; b.textContent='One second…'; if(!Net.me?.name){ D.nick=me.name; D.nickface=me.face }
  try{ await walkIn(make?Party.newCode():c,{id:crypto.randomUUID(),name:me.name,face:me.face},{make}); shut(); sfx.ok() }catch(e){ err.textContent=e.message; b.disabled=false; b.textContent=label }
}
async function walkIn(c,who,o){
  if(S&&!S.party) save(); clearInterval(clockT); pal=await Party.enter(c,who,{...o,on:heard}); S=o.S||null; teeBy=0; feedLines=[]; history.replaceState(null,'','?party='+c); clearInterval(beatT); beatT=setInterval(beat,1000); remember(); render();
}
function goHome(){ Party.leave(); clearInterval(beatT); clearInterval(clockT); try{sessionStorage.removeItem(KEEP)}catch(e){} history.replaceState(null,'',location.pathname); stage.setRivals?.([]); $('feed').innerHTML=$('room').innerHTML=''; S=null; render() }
// Opening a party link, coming back after a refresh, or coming back from paying
async function arrive(){
  const q=new URLSearchParams(location.search), c=Party.tidy(q.get('party')), o=saved();
  if(q.has('pass')){ history.replaceState(null,'',location.pathname); for(let i=0;i<12&&!await Net.checkPass().catch(()=>0);i++) await wait(2000); if(Net.me?.pass){ sfx.win(); toast('Welcome to the club','The whole Tour is yours.','',2600) } else toast('Payment received?','Your pass can take a minute. Refresh if it doesn\'t show up.','',4000); render() }
  if(!PARTY||c.length!==5||Party.code) return; if(o?.code===c&&o.pal) try{ return await walkIn(c,o.pal,{was:o.room,S:o.S}) }catch(e){} doorSheet(c);
}
function heard(what,x){
  if(what==='room'){ remember(); teeBy=0; next=0; if(!busy) render(); return } if(what==='lost') return feed('Reconnecting…');
  if(what==='came'){ feed('joined',x); sfx.ok() } if(what==='left') feed('left',x); if(what==='yell'&&x.who){ feed(YELLS[x.e]||'👏',x.who); sfx.tap() } if(what==='shot'&&x.who) feed(tale(x),x.who);
  drawRoom(); if($('plist')) fillList();
}
// What just happened to somebody, in a few words
const tale=({k,v,x})=>k==='wet'?(v==='out'?'is out of bounds':'found the water'):k==='oops'&&MISHAPS[v]?MISHAPS[v].name.replace(/[!.]$/,'').replace(/^You /,'').toLowerCase():k==='spin'?(v==='whammy'?'spun the goose':`spun ${R.perkOf(v)?.name||'the wheel'}`):k==='back'?`took a stroke and backed up`:k==='in'?`${x?num(x)+' points':'picked up'}${v&&v!=='x'?`, ${R.scoreName(+v.split('/')[0],+v.split('/')[1]).toLowerCase()}`:''}`:k==='tier'&&TIERS[+v]?`${TIERS[+v].name.toLowerCase()} shot, ${x} out`:`${x} yards out`;
function brag(r){ const inn=S.phase==='hole'; Party.shout('shot',inn?{k:'in',v:S.gaveUp?'x':`${S.strokes}/${S.hole.par}`,x:S.result.total}:r.wet?{k:'wet',v:r.zone}:r.oops?{k:'oops',v:r.oops}:r.tier>=3?{k:'tier',v:String(r.tier),x:R.toFlag(S)}:{k:'left',x:R.toFlag(S)}) }
const report=()=>Party.report({go:S.party.go,n:S.n,st:S.phase==='hole'?'in':S.teed?'play':'tee',pts:S.points,str:S.strokes,out:S.phase==='play'?R.toFlag(S):0,pos:S.phase==='play'?R.here(S):[S.hole.pin,S.hole.ps||0],par:R.toPar(S),h:S.holes.map(h=>h.points),s:S.holes.map(h=>h.home?h.strokes:0)});
// Bring my round to where the room is. Holes I missed count as nothing
function catchUp(){
  const r=Party.room; if(r.phase==='lobby'){ S=null; return } if(S?.party?.go!==r.go||S.party.code!==Party.code){ S=R.newParty(partyKey(Party.code,r.go),{holes:r.holes,easy:r.easy}); S.party={code:Party.code,go:r.go,holes:r.holes}; S.salt=pal.id; save() }
  let moved=false; while(S.n<r.hole&&S.n<r.holes-1){ if(S.phase==='play') giveUp(); S.counted=S.teed=S.wait=false; S.met=true; S.left=undefined; R.nextDaily(S); moved=true } if(r.phase==='done'&&S.phase==='play') giveUp(); if(moved){ shut(); save() }
}
function giveUp(){ const H=S.hole; S.gaveUp=true; S.phase='hole'; S.strokes=H.par+DAILY.over; S.done++; S.streak=0; S.holes.push({par:H.par,strokes:S.strokes,log:S.log.map(({from,...l})=>l),home:false,points:0,world:H.world,weather:H.weather}) }
// Once a second: tee people off who are asleep, and if I'm the host, move on when everyone is in
let beatT=0, teeBy=0, next=0;
function beat(){
  const r=Party.room; if(!r||r.phase!=='play'||!S?.party) return; const now=Date.now();
  if(S.phase==='play'&&!S.teed&&!busy){ teeBy||=now+(S.n?20:35)*1000; const left=Math.ceil((teeBy-now)/1000); if($('teein')) $('teein').textContent=left<=10?` (${Math.max(0,left)})`:''; if(left<=0){ teeBy=0; S.met=true; DO.teeoff() } } else teeBy=0;
  const out=slow(); if(S.wait&&$('pmsg')) $('pmsg').innerHTML=waiting(out);
  if(!Party.isHost()) return; if(!out.length){ next||=now+(S.wait?8000:14000); if(now>=next) onward() } else next=out.every(p=>!p.me&&now-p.heard>55000)&&!out.some(p=>p.me)?onward():0;
}
const inRound=()=>Party.people().filter(p=>p.go===Party.room.go), slow=()=>inRound().filter(p=>p.n<Party.room.hole||(p.n===Party.room.hole&&p.st!=='in'));
function onward(){ const r=Party.room; next=0; Party.move(r.hole<r.holes-1?{hole:r.hole+1}:{phase:'done'}); return 0 }
const waiting=out=>out.length?`Waiting on ${esc(listOf(out.slice(0,4).map(p=>p.me?'you':p.name)))}.`:Party.room.hole<Party.room.holes-1?'Everyone\'s in. Next hole in a moment.':'Everyone\'s in. Adding it up.';
// The little scoreboard under your caddies, everyone's ball on the course, and who just did what
/* Every hole has two crowns: fewest strokes, and most points. Ties both get one. So you can win by playing clean or by going off,
   and one gigantic hole can't decide the whole thing. Most crowns wins, then fewest strokes, then most points. */
function ranked(){
  const r=Party.room, a=inRound().map(p=>({...p,crowns:0,low:[],top:[]}));
  for(let i=0;i<r.holes;i++){ if(!(r.phase==='done'||i<r.hole||a.every(p=>p.h.length>i))) break; const s=Math.min(...a.map(p=>p.s[i]||99)), h=Math.max(...a.map(p=>p.h[i]||0)); for(const p of a){ if(s<99&&p.s[i]===s){ p.crowns++; p.low[i]=1 } if(h>0&&p.h[i]===h){ p.crowns++; p.top[i]=1 } } }
  return a.sort((x,y)=>y.crowns-x.crowns||x.par-y.par||y.pts-x.pts);
}
const CROWN=`<span class="crown">${icon('boss')}</span>`;
function drawRoom(){
  const r=Party.room, on=r?.phase==='play'&&S?.party&&!S.wait; if(!on){ nearby=[]; $('room').innerHTML=''; stage.setRivals?.([]); return }
  const a=ranked(), top=a.slice(0,4), me=a.find(p=>p.me); if(a.length<2){ $('room').innerHTML='' } else { if(me&&!top.includes(me)) top[3]=me; $('room').innerHTML=top.map(p=>`<span class="${p.me?'me':''}" style="--c:${p.color}">${face(p.face)}<b>${CROWN}${p.crowns}</b><i>${p.n>r.hole||p.st==='in'?'in':p.st==='tee'?'tee':p.out+'y'}</i></span>`).join('')+toBeat(a) }
  const near=a.filter(p=>!p.me&&p.n===S.n&&p.st==='play'); stage.setRivals?.(near.map(p=>({id:p.id,hole:p.n,at:p.pos,color:p.color}))); dotRivals(near);
}
// What the people who are already in have posted on this hole
const toBeat=a=>{ const i=Party.room.hole, inn=a.filter(p=>!p.me&&p.s.length>i), s=Math.min(...inn.map(p=>p.s[i]||99)), h=Math.max(0,...inn.map(p=>p.h[i]||0)); return inn.length&&S.phase==='play'&&(s<99||h)?`<span class="beat">To beat: ${s<99?many(s,'stroke'):''}${s<99&&h?' or ':''}${h?num(h)+' points':''}</span>`:'' };
let stripAt=null;
let nearby=[];
function dotRivals(a=nearby){ nearby=a; const el=$('strip'), own=el?.querySelector('.own'); if(!own) return; el.querySelector('.rv')?.remove(); if(a.length) own.insertAdjacentHTML('beforebegin',`<g class="rv">${a.map(p=>`<circle cx="${stripAt.X(p.pos[0])}" cy="${stripAt.Y(p.pos[1])}" r="4.5" fill="${p.color}" stroke="#10241b" stroke-width="1.500"/>`).join('')}</g>`) }
let feedLines=[];
function feed(text,p){ const l={id:rnd(1e9)}; feedLines=[...feedLines.slice(-2),l]; $('feed').insertAdjacentHTML('beforeend',`<span id="f${l.id}" style="--c:${p?.color||'#fff'}">${p?`<b>${esc(p.me?'You':p.name)}</b> `:''}${esc(text)}</span>`); while($('feed').children.length>(S?.teed&&!S.wait?2:3)) $('feed').firstChild.remove(); setTimeout(()=>$('f'+l.id)?.remove(),4500) }
const yells=()=>`<div class="yells" role="group" aria-label="Send a reaction">${YELLS.map((e,i)=>`<button data-do="yell" data-k="${i}" aria-label="Send ${e}">${e}</button>`).join('')}</div>`;
function lobby(){
  heading('Party',`Code ${Party.code}`); menuScene(); const host=Party.isHost(), r=Party.room;
  put('lobby',`<h2 class="code" aria-label="Code ${[...Party.code].join(' ')}">${Party.code}</h2><button class="alt" data-do="invite">Copy invite</button><ol class="board party" id="plist"></ol><p id="why"></p>${yells()}<div id="pgo"></div><button class="text" data-do="home">Leave</button>`); fillList();
}
function standings(){
  const r=Party.room, over=r.phase==='done', a=ranked(); heading(over?'Final card':`Hole ${r.hole+1} of ${r.holes}`,`Party ${Party.code}`); stage.overCam(); stage.hideAim(); const won=over&&a[0]; if(won&&S.told!==r.go){ S.told=r.go; a[0].me?sfx.win():sfx.ok(); stage.cheer?.(S.crew,true); save() }
  put('lobby',`<h2 class="big">${won?(won.me?'You win!':esc(won.name)+' wins!'):'Standings'}</h2><p id="pmsg" class="dim">${over?`${many(won?.crowns||0,'crown')} over ${r.holes} holes.`:waiting(slow())}</p><ol class="board party" id="plist"></ol><p id="why"></p>${R.canSpin(S)?'<button class="go" data-do="wheel">Spin the wheel</button>':''}${yells()}<div id="pgo"></div>${over?'<button class="text" data-do="home">Leave</button>':''}`); fillList();
}
const line=p=>{ const r=Party.room, i=r.hole, got=(on,t)=>on?`<em>${t}</em>`:t; return r.phase==='done'?`${overUnder(p.par)}, ${num(p.pts)} points`:p.h.length>i?`${got(p.low[i],p.s[i]?many(p.s[i],'stroke'):'Picked up')}, ${got(p.top[i],num(p.h[i])+' points')}`:p.st==='tee'?'On the tee':`${many(p.str,'stroke')} so far, ${p.out} out` };
const best=(a,f,t)=>{ const m=Math.max(...a.map(f)), w=a.filter(p=>f(p)===m); return `${esc(listOf(w.map(p=>p.me?'you':p.name)))}, ${t(w[0])}` };
function fillList(){
  const r=Party.room, host=Party.isHost(), lob=r.phase==='lobby', a=lob?Party.people():ranked(), boss=Party.people()[0];
  $('plist').innerHTML=a.map((p,i)=>`<li class="${p.me?'me':''} ${lob?'lob':''}"><b>${lob?'':i+1}</b><span style="--c:${p.color}" class="ring">${face(p.face)}</span><span>${esc(p.name)}${p.host?'<small>host</small>':''}</span><span>${lob?'':line(p)}</span><b>${lob?'':CROWN+p.crowns}</b></li>`).join(''); $('why').innerHTML=lob?'<b>Two crowns on every hole:</b> one for fewest strokes, one for most points. Most crowns wins.':r.phase==='done'?`<b>Lowest round:</b> ${best(a,p=>-p.par,p=>overUnder(p.par).toLowerCase())}<br><b>Most points:</b> ${best(a,p=>p.pts,p=>num(p.pts))}`:'Crowns go to the fewest strokes and the most points.';
  const html=lob?(host?`<div class="tabs"><button data-do="holes" data-k="3" aria-selected="${r.holes===3}">3 holes</button><button data-do="holes" data-k="5" aria-selected="${r.holes===5}">5 holes</button></div><div class="tabs"><button data-do="easy" data-k="1" aria-selected="${r.easy}">Easygoing</button><button data-do="easy" data-k="0" aria-selected="${!r.easy}">Wild weather</button></div><button class="go" data-do="start">${a.length<2?'Start on my own':`Start with ${a.length} players`}</button>`:`<p class="dim mid">${r.holes} holes, ${r.easy?'easygoing':'wild weather'}. Waiting for ${esc(boss.name)} to start.</p>`)
    :r.phase==='done'?`<div class="row even"><button class="go" data-do="sharewin">Copy results</button>${host?'<button class="alt" data-do="start">Play again</button>':''}</div>${host?'':`<p class="dim mid">${esc(boss.name)} can start another one.</p>`}`
    :host?`<button class="${slow().length?'alt':'go'}" data-do="onward">${slow().length?'Don\'t wait for them':r.hole<r.holes-1?'Next hole':'Final card'}</button>`:''; if($('pgo').dataset.h!==html){ $('pgo').innerHTML=html; $('pgo').dataset.h=html } fit();
}
const partyText=()=>`Stacked Bag party, ${Party.room.holes} holes\n`+ranked().map((p,i)=>`${['🥇','🥈','🥉'][i]||' '+(i+1)+'.'} ${p.name}: ${p.crowns} 👑 (${overUnder(p.par).toLowerCase()}, ${num(p.pts)} points)`).join('\n')+'\n'+Net.address();

/* ---------- The Club Pass: the first course is free, the rest of the Tour is for members ---------- */
const locked=()=>!!SITE.pass&&!Portal.ads()&&!Net.me?.pass&&S.act>=1;
function passScreen(){
  heading('The Tour',`${many(S.act,'course')} cleared`); stage.overCam(); stage.hideAim?.();
  put('',`<h2>You cleared the first course</h2><p>That one's free. The Club Pass opens the rest of the Tour, with seven more worlds, meaner final holes and builds that get out of hand.</p><div class="price"><b>$5</b><span>Once, not a subscription. It works everywhere you log in, and this run picks up right where you left it.</span></div>
    ${!live()?`<p>Get it at <a href="${SITE.url}" target="_blank" rel="noopener">the main site</a>.</p>`:Net.me?.name?'<button class="go" data-do="buy">Get the Club Pass</button>':'<button class="go" data-do="account">Sign up to get the pass</button><p class="dim mid">The pass lives on your account, so you need one first. It\'s free.</p>'}
    <button class="alt" data-do="newtour" style="margin-top:10px">Play the first course again</button><button class="text" data-do="home">Main menu</button>`);
  if(Net.me) Net.checkPass().then(y=>{ if(y&&S?.mode==='tour') render() }).catch(()=>{});
}

/* ---------- The Tour ---------- */
let offerPending=null, stampAt=0;
const swapOut=()=>put('',`${purse()}<h2>Who goes home?</h2><p class="dim">Your cart fits five. Pick who ${CREW[offerPending].name} replaces.</p><div class="stack">${S.crew.map(id=>who(id,'data-do="fire"')).join('')}</div><button class="text" data-do="unpend">Go back</button>`);
function draft(){
  const first=S.why==='start', full=S.crew.length>=TOUR.maxCrew; heading('The Tour',first?'Five balls, one bag, no timer':`${many(S.done,'hole')} played`); backdropForTour(); if(offerPending) return swapOut();
  put('',`${purse()}<h2>${first?'Hire your first caddie':S.why==='boss'?'You cleared the course!':'A caddie wants in'}</h2><p class="dim">${first?'Every hole has a score to beat, and it climbs fast. Caddies bend the rules and their powers stack, so build around them.':S.why==='boss'?'You get 2 balls back. Pick one to join your crew.':'Pick one to join your crew.'}</p><div class="stack">${S.offer.map(id=>who(id,'data-do="hire"')).join('')}</div>${first?'':`<button class="text" data-do="skip">${full?'Keep my crew, take $3':'No thanks, take $3'}</button>`}`);
}
function backdropForTour(){ const w=S.map.world; if(stage.H?.world!==w) setScene(R.genHole(R.dice(S.seed+w),4,{world:w,weather:w==='moon'?'moon':'clear'})); stage.tee(0); stage.hideAim(); stage.overCam() }
const offerRow=(c,o,right='')=>`<button class="deal" ${o}>${fold(c,null)}<span><b>${CARDS[c.id].name}${c.up?'+':''}</b><span>${about(c)}</span></span>${right}</button>`;
function loot(){ heading('The Tour',`${many(S.done,'hole')} played`); put('',`${purse()}<h2>Add a card to your bag</h2><p class="dim">You have ${S.bag.length} cards. A small bag shows you the good ones more often.</p><div class="stack">${S.offer.map((c,i)=>offerRow(c,`data-do="take" data-i="${i}"`,'<span></span>')).join('')}</div><button class="text" data-do="skip">Skip it, take $1</button>`) }
function map(){
  heading(WORLDS[S.map.world].name,`Course ${S.act+1}${S.heat?', Heat '+S.heat:''}, ${many(S.done,'hole')} played`); backdropForTour(); beatHeat(); const rows=S.map.rows, open=R.openNodes(S), nr=S.row+1, n=rows.length; if(picked!=null&&!open.includes(picked)) picked=null; if(picked==null&&open.length===1) picked=open[0];
  const px=(l,r)=>rows[r].length===1?50:17+l*33, py=r=>100-(r+.5)/n*100, at=(l,r)=>`left:${px(l,r)}%;top:${py(r)}%`;
  let lines=''; rows.forEach((row,r)=>row.forEach((a,l)=>a.next.forEach(m=>{ const been=S.path[r]===l&&S.path[r+1]===m, can=r===S.row&&l===S.lane; lines+=`<line x1="${px(l,r)}" y1="${py(r)}" x2="${px(m,r+1)}" y2="${py(r+1)}" stroke="${been?'#ffe27a':can?'#fff':'#3d8a68'}" stroke-width="${been||can?4:2.500}" stroke-dasharray="${been?'none':'2 7'}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` })));
  const spots=rows.map((row,r)=>row.map((a,l)=>{ const can=r===nr&&open.includes(l), been=S.path[r]===l; return `<button class="${been?'been':can?'can':''} ${a.type} ${can&&picked===l?'sel':''}" style="${at(l,r)}" data-do="${can?'node':'peek'}" data-r="${r}" data-l="${l}" aria-label="${NODES[a.type].name}${a.weather?', '+WEATHER[a.weather].name:''}">${icon(a.type)}${a.weather&&a.weather!=='clear'?`<span class="wx">${icon(a.weather)}</span>`:''}</button>` }).join('')).join('');
  const s=picked!=null?rows[nr][picked]:null;
  put('',`${purse()}<div id="map"><svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${spots}</div><div id="spot">${s?spotText(s,true):'<b>Pick your next stop</b><span class="dim">Tap a glowing spot. You work your way up to the final hole.</span>'}</div><button class="go" data-do="gonode" ${s?'':'disabled'}>Go</button>`);
}
function beatHeat(){ if(!S.won||S.wonSeen) return; S.wonSeen=true; const h=S.heat||0, next=Math.min(8,h+1), opened=next>(D.heat||0); if(opened) D.heat=next; save(); sfx.win(); confetti(panel,30);
  toast(h?`You beat Heat ${h}!`:'You beat the Tour!',opened?`Heat ${next} is open. Start a new run to try it. This run keeps going.`:h>=8?'That was the top. Keep this run going.':'Keep this run going for points.','t4',4200) }
const spotText=(s,next)=>`<b>${NODES[s.type].name}${s.weather?': '+WEATHER[s.weather].name.toLowerCase():''}${next&&s.weather?`<em>Beat ${num(R.cutFor(S,s))}</em>`:''}</b><span>${[s.boss?BOSSES[s.boss].name+'. '+BOSSES[s.boss].text:'',s.weather?WEATHER[s.weather].text:'',NODES[s.type].text||''].filter(Boolean).join(' ')}</span>`;
function shop(){
  heading('Pro shop',WORLDS[S.map.world].name); backdropForTour(); const sh=S.shop, drop=R.dropCost(S); if(offerPending) return swapOut();
  put('',`${purse()}${sh.crew.length?`<h3>Caddies</h3><div class="stack">${sh.crew.map(c=>who(c.id,`data-do="buycrew" ${S.cash<c.cost?'disabled':''}`,`<span class="cost">$${c.cost}</span>`)).join('')}</div>`:''}
    ${sh.cards.length?`<h3>Cards</h3><div class="stack">${sh.cards.map((c,i)=>offerRow(c,`data-do="buycard" data-i="${i}" ${S.cash<c.cost?'disabled':''}`,`<span class="cost">$${c.cost}</span>`)).join('')}</div>`:''}
    ${S.lv?`<h3>Upgrades</h3><div class="stack"><button class="deal thin" data-do="range"><span class="round art">${art('iron')}</span><span><b>Range session</b><span>Level up Woods, Irons, Wedges or Putter. ${Object.values(S.lv).some(Boolean)?Object.entries(R.FAMS).filter(([f])=>S.lv[f]).map(([f,n])=>`${n} ${S.lv[f]}`).join(', ')+'.':'All at level 0.'}</span></span><span class="cost">$${Math.min(...Object.keys(R.FAMS).map(f=>R.levelCost(S,f)))}+</span></button>${(sh.stamps||[]).map((t,i)=>`<button class="deal thin" data-do="buystamp" data-i="${i}" ${S.cash<t.cost?'disabled':''}><span class="round stampicon ${t.k}">${R.STAMPS[t.k].name[0]}</span><span><b>${R.STAMPS[t.k].name} stamp</b><span>Put it on one card: ${R.STAMPS[t.k].text.replace(/^./,x=>x.toLowerCase())}</span></span><span class="cost">$${t.cost}</span></button>`).join('')}</div>`:''}
    ${S.luck?`<button class="deal thin spinrow" data-do="wheel" ${sh.spun||S.cash<R.SPIN?'disabled':''}><span class="round">${icon('wheel')}</span><span><b>Spin the wheel</b><span>${sh.spun?`You got ${R.perkOf(S.perk)?.name||'your prize'}.`:'Win something for your next hole. Mind the goose.'}</span></span><span class="cost">$${R.SPIN}</span></button>`:''}
    <div class="row even" style="margin:16px 0 14px"><button class="alt" data-do="buyball" ${S.cash<sh.ball||S.balls>=TOUR.maxBalls?'disabled':''}>A ball, $${sh.ball}</button><button class="alt" data-do="dropcard" ${S.cash<drop?'disabled':''}>Toss a card, $${drop}</button></div><button class="go" data-do="leave">Leave the shop</button>${S.crew.length?'<p class="dim mid">Tap one of your caddies up top to sell them.</p>':''}`);
}
function rest(){ heading('19th hole',WORLDS[S.map.world].name); backdropForTour(); put('',`${purse()}<h2>Take a breather</h2><p class="dim">You only have time for one.</p><div class="stack"><button class="deal thin" data-do="drink"><span class="round">${icon('rest')}</span><span><b>Grab a drink</b><span>Win back ${TOUR.drink} balls.</span></span></button><button class="deal thin" data-do="tune" ${S.bag.some(c=>!c.up&&!CARDS[c.id].dead)?'':'disabled'}><span class="round">${icon('bag')}</span><span><b>Tune a card</b><span>Tune up one card for good.</span></span></button>${S.lv?`<button class="deal thin" data-do="freerange"><span class="round art">${art('iron')}</span><span><b>Range session</b><span>Level up a club family for free.</span></span></button>`:''}</div>`) }
function event(){ const e=EVENTS[S.event]; heading('Who knows',WORLDS[S.map.world].name); backdropForTour(); if(S.told) return put('',`${purse()}${picture(e.art)}<h2 class="mid">${e.name}</h2><p class="mid">${S.told}</p><button class="go" data-do="leave">Keep going</button>`);
  put('',`${purse()}${picture(e.art)}<h2 class="mid">${e.name}</h2><p class="mid">${e.text}</p><div class="stack">${e.picks.map((p,i)=>`<button class="deal solo" data-do="choose" data-i="${i}" ${!p.ok||p.ok(S)?'':'disabled'}><span><b>${p.t}</b><span>${p.s}</span></span></button>`).join('')}</div>`) }

/* ---------- Pop-up sheets ---------- */
function sheet(html){ $('sheet').innerHTML=`<div role="dialog" aria-modal="true">${html}</div>`; $('sheet').hidden=false; $('sheet').querySelector('button')?.focus({preventScroll:true}) }
const shut=()=>{ $('sheet').hidden=true; $('sheet').innerHTML='' };
const CLOSE='<button class="go" data-do="shut" style="margin-top:8px">Done</button>';
const sorted=a=>[...a].sort((x,y)=>(CARDS[y.id].yards||0)-(CARDS[x.id].yards||0)||x.id.localeCompare(y.id));
const flat=()=>({...S,phase:''});
const builds=()=>{ const n={}; for(const c of S.bag){ const b=CARDS[c.id].build; if(b) n[b]=(n[b]||0)+1 } const k=Object.keys(n); return k.length?`<p class="builds">${k.map(b=>`<span class="b-${b}"><b>${R.BUILDS[b].name}</b> ${n[b]} card${n[b]>1?'s':''}. ${R.BUILDS[b].text}</span>`).join('')}</p>`:'' };
const levels=()=>S.lv?`<div class="levels">${Object.entries(R.FAMS).map(([f,n])=>`<span class="${S.lv[f]?'on':''}"><small>${n}</small><b>Lv ${S.lv[f]}</b>${S.lv[f]?`<i>×${mult(1+R.LEVEL*S.lv[f])}</i>`:''}</span>`).join('')}</div>`:'';
function bagSheet(){ const a=sorted(S.bag); sheet(`<h2>Your bag</h2>${levels()}${builds()}<p class="dim">${S.bag.length} cards${S.phase==='play'?`, ${S.deck.length} still to draw`:''}. Tap one to see what it does.</p><div class="bag">${a.map(c=>fold(c,flat(),{tag:'button',attr:`data-do="tell" data-u="${c.u}"`})).join('')}</div><p id="tell">&nbsp;</p>${CLOSE}`) }
const leveled=f=>toast(`${R.FAMS[f]} level ${S.lv[f]}`,`Every shot with them scores ×${mult(1+R.LEVEL*S.lv[f])} multi.`,'t3',2200);
function famSheet(free){ sheet(`<h2>Range session</h2><p class="dim">Level up one club family for the rest of the run. Each level adds ×${mult(R.LEVEL)} to the multi of every shot with it.</p><div class="stack">${Object.entries(R.FAMS).map(([f,n])=>{ const L=S.lv[f], cost=R.levelCost(S,f); return `<button class="deal thin fam" data-do="pickfam" data-f="${f}" ${!free&&S.cash<cost?'disabled':''}><span class="round art">${art(f)}</span><span><b>${n}: level ${L} → ${L+1}</b><span>Shots score ×${mult(1+R.LEVEL*(L+1))} multi${L?`, up from ×${mult(1+R.LEVEL*L)}`:''}.</span></span>${free?'':`<span class="cost">$${cost}</span>`}</button>` }).join('')}</div><button class="go" id="sure" data-do="${free?'reallyrange':'reallylevel'}" disabled style="margin-top:14px">Pick a family</button><button class="text" data-do="shut">Never mind</button>`) }
function pickSheet(title,text,f,act){ sheet(`<h2>${title}</h2><p class="dim">${text}</p><div class="bag">${sorted(S.bag.filter(f)).map(c=>fold(c,flat(),{tag:'button',attr:`data-do="choosecard" data-u="${c.u}"`})).join('')}</div><p id="tell">Tap a card.</p><button class="go" id="sure" data-do="${act}" disabled>Pick a card</button><button class="text" data-do="shut">Never mind</button>`) }
function caddieSheet(id){ const sell=S.mode==='tour'&&['shop','map','draft','loot','rest'].includes(S.phase); sheet(`<div class="meet">${face(id)}<span><h2>${CREW[id].name}</h2><span>${CREW[id].text}</span></span></div><div class="row even"><button class="go" data-do="shut">Done</button>${sell?`<button class="alt" data-do="sell" data-who="${id}">Sell for $${R.sellPrice(id)}</button>`:''}</div>`) }
function trickSheet(){ const n=Object.keys(D.tricks).length, all=Object.keys(TRICKS).length; sheet(`<h2>Trick shots</h2><p class="dim">${n===all?'You have hit every one. Respect.':`You have hit ${n} of ${all}. Pull one off and it adds to the multi every time.`}</p><ul class="tricks">${Object.entries(TRICKS).map(([id,t])=>`<li class="${D.tricks[id]?'got':''}"><span><b>${t.name}</b>${t.text}</span><em>+${t.m}</em>${D.tricks[id]?`<small>Hit ${D.tricks[id]===1?'once':num(D.tricks[id])+' times'}</small>`:''}</li>`).join('')}</ul><h3>How rare was that?</h3><p>Every shot gets a rating from how much multi it earns. The rarer it is, the more flair it pays.</p><div class="ladder">${TIERS.map((t,i)=>`<div>${tierTag(i)}<span>${t.flair?`+${num(t.flair)} flair`:'No bonus'}</span><b>${D.tiers[i]?num(D.tiers[i]):'—'}</b></div>`).join('')}</div>${CLOSE}`) }
function helpSheet(){ sheet(`<h2>How to play</h2><ul class="list"><li>Pick one club, then stack yellow cards on it. <b>They play in the order you tap them</b>, so Smash then Turbo goes further than Turbo then Smash.</li><li>A blue number is what a card costs in Focus. You get ${R.FOCUS} Focus every shot.</li><li>Green cards work on their own. Pick one and tap Use it before you swing.</li><li>Land on the green and you putt out. Within 5 yards of the flag takes one putt, anywhere else on it takes two.</li><li>Rough costs your next shot ${R.COST.rough} yards, sand costs ${R.COST.sand}, trees cost ${R.COST.trees}. Water and out of bounds cost a penalty stroke and that shot scores nothing.</li><li>Close to the flag but every club is too long? You can take a stroke and back up to where one fits.</li><li>Bad hand? Tap Swap, pick the cards you hate and get new ones. You get ${R.SWAPS} swaps a hole.</li>
  <li>Cards you can't play right now are faded out. Tapping a different club trades it for the one you picked.</li></ul>
  <h3>Points × multi</h3><p>Your score on the hole plus flair makes the points. Combos, trick shots and caddies make the multi. Hitting a plain club at the flag is safe but small. Slice into Hook, wind up then Unload, or stack everything on one swing and it gets silly. Every stroke over par cuts the hole in half again.</p>
  <h3>The swing</h3><p>Once you pick your cards you stop the needle twice. The first is distance, the second is left or right. Both dead centre is a perfect swing and adds to your multi. Miss badly and you are in the trees, the water or out of bounds, and something stupid might happen to your ball on the way. More cards make it faster, and the weather messes with it.</p>
  <h3>Left and right</h3><p>The arrows aim you 10 or 20 yards off the flag. Use them to go around trouble, or to make room for a shot that bends. A Slice bends right and a Hook bends left, so one after the other goes straight.</p>
  <h3>The pin and the daily</h3><p>No cards here, just the needle. The pin is one hole and one swing a day. The daily is a par 3, a par 4 and a par 5 with 1, 2 and 3 shots, and you score how close you finish on each, up to 300. On a long shot you pick Safe or Send it. Send it goes further, but the needle is faster and a miss goes a lot wider. A bad lie makes the needle faster too. Everyone gets the same holes, and your first round is the one that counts.</p>
  ${PARTY&&live()?`<h3>Party</h3><p>Send a link and everyone plays the same holes at the same time, with the same cards and the same clock. You can see where their balls end up and how they're scoring. Every hole has two crowns, one for the fewest strokes and one for the most points, and the most crowns wins. Up to ${Party.MAX} people.</p>`:''}
  <h3>The Tour</h3><p>Every hole has a score to beat, and it keeps climbing. Miss it and you lose a ball. Run out and you're done. Holes pay cash and cards, tough holes pay a caddie, and you can hold five caddies at once. No timer.</p>
  <h3>Weather</h3><ul class="list">${Object.entries(WEATHER).filter(([,w])=>w.wild).map(([k,w])=>`<li><b>${w.name}.</b> ${w.text}</li>`).join('')}</ul>${CLOSE}`) }
const LEVELS={auto:'Auto',0:'Low',1:'Medium',2:'High'};
function settingsSheet(){ const t=(k,n,s)=>`<button class="set" role="switch" aria-checked="${!!D[k]}" data-do="toggle" data-k="${k}"><span>${n}<small>${s}</small></span><i></i></button>`; sheet(`<h2>Settings</h2>${t('pick','Caddie picks a club','Every shot starts with the club that fits')}${t('sound','Sound','Swings, splashes and thunder')}${t('fast','Fast mode','Quicker swings, ball flight and scoring')}<div class="set col"><span>Graphics<small>Low saves battery. Auto steps down if things get choppy</small></span><div class="tabs">${['auto',0,1,2].map(k=>`<button data-do="level" data-k="${k}" aria-selected="${String(D.level)===String(k)}">${LEVELS[k]}</button>`).join('')}</div></div>${CLOSE}`) }
const TABS={day:'Today',week:'Week',tour:'Tour',mine:'Mine'};
// The week runs Monday to Sunday, midnight UTC, like the daily
const weekLeft=()=>{ const n=Date.now(), d=(new Date(n).getUTCDay()+6)%7, m=Math.ceil((7*DAY-d*DAY-n%DAY)/6e4), h=Math.floor(m/60); return h>=24?`${Math.floor(h/24)}d ${h%24}h`:h?`${h}h ${m%60}m`:m+'m' };
async function boardSheet(tab){
  tab=TABS[tab]?tab:live()?'day':'mine'; const mine=trioLog().slice(-30).reverse();
  sheet(`<h2>Scores</h2>${live()?`<div class="tabs" role="tablist">${Object.entries(TABS).map(([k,n])=>`<button role="tab" aria-selected="${k===tab}" data-do="tab" data-k="${k}">${n}</button>`).join('')}</div>`:''}<div id="lb" style="min-height:180px">${tab!=='mine'?'<p class="dim">Loading&hellip;</p>':chips([['Best daily',trioBest()?tri(trioBest()):'None'],['Best Tour',D.bestTour?num(D.bestTour):'None'],['Most holes',D.bestHoles]])+(mine.length?`<ol class="board plain">${mine.map(([k,v])=>`<li><b>#${Pin.numberOf(k)}</b><span>${new Date(k+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span><span></span><b>${tri(v)}</b></li>`).join('')}</ol>`:'<p class="dim">Finish a daily and it shows up here.</p>')}</div><button class="text" data-do="tricks">Trick shots: ${Object.keys(D.tricks).length} of ${Object.keys(TRICKS).length}</button>${CLOSE}`);
  if(tab==='mine') return; const still=()=>$('lb')&&$('sheet').querySelector(`[data-k="${tab}"][aria-selected=true]`), week=tab==='week';
  try{ const a=tab==='tour'?await Net.boards.tour():await Pin.trioBoard(today(),week), any=tab==='tour'?a.length:a.top?.length; if(still()) $('lb').innerHTML=(any?tab==='tour'?boardList(a):trioTable(a,10,week):`<p class="dim">${tab==='day'?'Nobody has finished the daily today. Go first.':week?'Nobody has played a daily this week. Go first.':'Nothing here yet. Be the first.'}</p>`)+(week?`<p class="dim mid">Every daily from Monday adds up, so play every day. Resets in ${weekLeft()}.</p>`:'') }catch(e){ if(still()) $('lb').innerHTML='<p class="dim">Can\'t reach the scoreboard right now.</p>' }
}

/* ---------- Player counts: only whoever runs the game gets these ---------- */
const STEPS=[['land','Opened the game'],['start','Hit a shot'],['h1','Finished hole 1'],['h2','Finished hole 2'],['h3','Finished hole 3']];
async function countSheet(days=7,rows){
  sheet(`<h2>Player counts</h2><p class="dim">New visitors only. Each one is counted once.</p><div class="tabs" role="tablist" style="margin-top:10px">${[[1,'Today'],[7,'7 days'],[30,'30 days'],[400,'All']].map(([d,n])=>`<button role="tab" data-do="counts" data-k="${d}" aria-selected="${d===days}">${n}</button>`).join('')}</div><div id="lb" style="min-height:250px"><p class="dim">Loading&hellip;</p></div>${CLOSE}`);
  try{ rows??=await Net.counts(days+1); rows=(rows||[]).filter(r=>r.day>Count.day(-days));   /* your calendar, the server runs on UTC */ if(!$('lb')||$('sheet').querySelector('[aria-selected=true]')?.dataset.k!=days) return; $('lb').innerHTML=funnel(rows); fit() }catch(e){ if($('lb')) $('lb').innerHTML='<p class="dim">Can\'t reach the counts right now.</p>' }
}
// Which posts bring people in. The tags come from links like stackedbag.app/?from=reddit (see js/count.js)
const DOOR_NAMES={link:'Challenge links',friends:'Group chats',dles:'Daily games list',reddit:'Reddit',tiktok:'TikTok',ig:'Instagram',yt:'YouTube',discord:'Discord',hn:'Hacker News',itch:'itch.io',x:'X',fb:'Facebook',site:'Direct or other'};
function doors(rows){
  const by={}; for(const r of rows){ const d=by[r.door]??={land:0,back:0}; if(r.step==='land') d.land+=r.n; else if(r.step==='back'&&r.day<Count.day(-1)) d.back+=r.n }
  const list=Object.entries(by).filter(([,d])=>d.land).sort((a,b)=>b[1].land-a[1].land), top=list[0]?.[1].land; if(!top) return '';
  return `<h3 style="margin-top:14px">Where they came from</h3><div class="funnel">${list.map(([k,d])=>`<div><span>${esc(DOOR_NAMES[k]||k)}</span><i style="width:${Math.max(1,d.land/top*100)}%"></i><b>${num(d.land)}<small>${num(d.back)} back</small></b></div>`).join('')}</div>`;
}
function funnel(rows){
  const sum=(s,f=()=>1)=>rows.filter(r=>r.step===s&&f(r)).reduce((a,r)=>a+r.n,0), n=STEPS.map(([s])=>sum(s)), top=n[0]; if(!top) return '<p class="dim">Nobody new yet. Share the link and check back.</p>'; const pct=(a,b)=>b?Math.round(a/b*100)+'%':'';
  const drops=n.map((v,i)=>i?1-v/(n[i-1]||1):0), worst=drops.indexOf(Math.max(...drops));
  // Someone who came today hasn't had a next day yet, so they don't count against it
  const full=r=>r.day<Count.day(-1), had=sum('land',full), back=sum('back',full);
  return `<div class="funnel">${STEPS.map(([,t],i)=>`<div><span>${t}</span><i style="width:${Math.max(1,n[i]/Math.max(...n)*100)}%"></i><b>${num(n[i])}<small>${pct(n[i],top)}</small></b></div>`).join('')}<div><span>Back next day</span><i style="width:${had?Math.max(1,back/had*100):1}%"></i><b>${had?num(back):'–'}<small>${pct(back,had)}</small></b></div></div>
    <p>${drops[worst]>0?`Biggest drop: <b>${pct(drops[worst],1)}</b> leave between "${STEPS[worst-1][1].toLowerCase()}" and "${STEPS[worst][1].toLowerCase()}".`:'Nobody has dropped off yet.'}</p><p class="dim">${had?`Back next day is out of the ${num(had)} who have had a full next day.`:'Back next day needs a couple of days to fill in.'}</p>${doors(rows)}`;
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
function profileSheet(){ const me=Net.me; sheet(`<div class="meet">${face(me.face)}<span><h2>${esc(me.name)}</h2><span class="dim">${esc(me.email||'')}</span></span></div>${chips([['Streak',pinStreak()],['Best daily',trioBest()?tri(trioBest()):'None'],['Tour best',num(D.bestTour)]])}<p class="dim" style="margin:12px 0">Your progress saves to your account as you play.</p><div class="stack"><button class="go" data-do="shut">Done</button><div class="row even"><button class="alt" data-do="editme">Edit player</button><button class="alt" data-do="logout">Log out</button></div></div><button class="text" data-do="erase">Delete my account</button>`); const b=$('sheet').querySelector('[data-do=logout]'); Net.counts(1).then(a=>{ if(a&&b.isConnected) b.closest('.stack').insertAdjacentHTML('beforeend','<button class="alt" data-do="counts">Player counts</button>') }).catch(()=>{}) }
const showFace=()=>$('sheet').querySelector('.faces [aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'});
document.addEventListener('submit',async e=>{
  const f=e.target.closest('[data-form]'); if(!f) return; e.preventDefault(); const kind=f.dataset.form; if(kind==='party') return knock(f,e.submitter); if(kind==='league'||kind==='lgjoin') return leagueForm(f,e.submitter); const err=f.querySelector('.err'), b=f.querySelector('.go'), label=b.textContent, v=id=>f.querySelector('#'+id)?.value.trim();
  err.textContent=''; b.disabled=true; b.textContent='One second…';
  try{
    if(kind==='signup'){ if(await Net.signUp({email:v('email'),password:f.querySelector('#pass').value,name:v('pname'),face:chosen})==='confirm'){ sheet(`<h2>Check your email</h2><p style="margin:8px 0 14px">We sent a link to confirm your account. Tap it, then log in here.</p>${CLOSE}`); return } }
    else if(kind==='login') await Net.logIn({email:v('email'),password:f.querySelector('#pass').value}); else await Net.saveProfile(v('pname'),chosen);
    if(kind!=='profile') await sync(); else await post().catch(()=>{}); const fresh=Net.me.name; if(aside()); else if(S&&S.phase==='over'&&D[S.mode]) S=D[S.mode]; else if(S&&kind!=='profile') S=D[S.mode]||null; if(fresh) shut(); else accountSheet(); render(); if(fresh){ sfx.win(); toast(kind==='login'?'Welcome back':kind==='signup'?'You\'re in':'Saved',kind==='signup'?'Your progress is safe now.':'') }
  }catch(x){ if(Net.me&&!Net.me.name&&kind==='signup'){ await sync().catch(()=>{}); accountSheet(); render(); const n=$('sheet').querySelector('.err'); if(n) n.textContent=x.message; return } err.textContent=x.message; b.disabled=false; b.textContent=label }
});
function pauseSheet(){ if(flagged()) return sheet(`<h2>${S.mode==='pin'?'Closest to the pin':'The Daily'}</h2><p class="dim">${S.mode==='pin'?'One swing a day. Your first one is the one that counts.':'Three holes a day. Your round is saved after every shot.'}</p><div class="stack" style="margin:12px 0"><button class="go" data-do="shut">Back</button><button class="alt" data-do="home">Main menu</button><div class="row even"><button class="alt" data-do="help">Help</button><button class="alt" data-do="settings">Settings</button></div></div>`); if(S.party) return sheet(`<h2>Party ${Party.code}</h2><p class="dim">The clock keeps running while this is open.</p><div class="stack" style="margin:12px 0"><button class="go" data-do="shut">Keep playing</button><button class="alt" data-do="invite">Copy invite</button><div class="row three"><button class="alt" data-do="tricks">Tricks</button><button class="alt" data-do="help">Help</button><button class="alt" data-do="settings">Settings</button></div></div><button class="text" data-do="home">Leave the party</button>`); sheet(`<h2>The Tour</h2><p class="dim">Your game is saved as you go.</p><div class="stack" style="margin:12px 0"><button class="go" data-do="shut">Keep playing</button><button class="alt" data-do="home">Main menu</button><div class="row three"><button class="alt" data-do="tricks">Tricks</button><button class="alt" data-do="help">Help</button><button class="alt" data-do="settings">Settings</button></div></div>${S.mode==='tour'&&S.phase!=='over'?'<button class="text" data-do="quit">Give up this Tour</button>':''}`) }

/* ---------- Buttons ---------- */
const go=()=>{save();render()}, act=a=>{const ok=R.act(S,a);if(ok){undo=offerPending=null;picked=null}return ok};
const startTour=(h=0)=>{shut();S=R.newTour('tour3-'+Date.now()+'-'+rnd(1e6)+(h>0?'-h'+Math.min(8,h):''));undo=offerPending=picked=null;go()};
// Beat three courses and the next Heat opens. Each one adds a rule and keeps the ones below it
const pickHeat=()=>D.heat>=1?sheet(`<h2>Pick your Heat</h2><p class="dim">Beat three courses to open the next one. Each Heat keeps every rule below it.</p><div class="stack">${[0,...R.HEAT.slice(0,D.heat).map((_,i)=>i+1)].reverse().map(h=>`<button class="deal thin heat" data-do="heatgo" data-h="${h}"><span class="round hot h${h}">${h||'0'}</span><span><b>${h?'Heat '+h:'No heat'}</b><span>${h?R.HEAT[h-1]+(h>1?', plus everything below.':'.'):'The regular Tour.'}</span></span></button>`).join('')}</div><button class="text" data-do="shut">Never mind</button>`):startTour(0);
const goMenu=()=>{ undo=null; shut(); if(Party.code) return goHome(); if(S) S.sel=[]; save(); S=null; clearInterval(clockT); render() };
const DO={
  trio(){ shut(); const k=today(), st=trioNow(k); trioCurtain(k,Math.min(st.n,2),trioStart) }, trioready(b){ trioReady(b.dataset.c) }, trionext(){ if(S?.show==null||curtainUp) return; const G=S; sfx.tap(); trioCurtain(S.key,S.show+1,()=>{ if(S===G) S.show=null; render() }) },
  wheel:()=>wheelSheet(), spinit:b=>spinIt(b), spun(){ shut(); if(S.mode==='tour') return stay(); if(S.wait) return render(); DO.next() }, tour(){shut();if(fits(D.tour)&&D.tour.phase!=='over'){S=D.tour;go()}else pickHeat()}, newtour:()=>pickHeat(), heatgo:b=>startTour(+b.dataset.h||0),
  async mulligan(){ const B=undo; if(!canUndo()||!await reward(Portal.onShotMulligan)) return; S=B; undo=null; S.mullAct=S.act; S.helped=true; S.sel=[]; S.fresh=[]; S.msg=['Mulligan','Same spot, same cards. Hit it again.']; go() },
  async double(){ if(!canDouble()||!await reward(Portal.onDoubleReward)) return; S.cash+=S.earned; S.earned*=2; S.doubleAct=S.act; S.helped=true; sfx.coin(); go() },
  home(){ if(curtainUp) return; if(Party.code) return goMenu(); const H=menuHole(); shut(); if(S) S.sel=[]; save(); curtain(H,'Stacked Bag',WORLDS[H.world].name,goMenu) }, pause:pauseSheet, crewtext(){D.crewText=D.crewText===false;keep();render()}, fx(b){const e=effects()[+b.dataset.i];if(e)toast(e.n,e.t,'',2600)}, pin(){ shut(); const H=menuHole(); curtain(H,`Pin #${Pin.numberOf(today())}`,`${WORLDS[H.world].name}, ${yardsLeft(H,[0,0])} yards`,pinStart) }, league(b){leagueSheet(b.dataset.i)}, lgedit(b){leagueSheet(b.dataset.i,true)}, lgnew:leagueNew, lginvite(b){lgInvite(lgs[+b.dataset.i])}, lgleave(b){lgOut(b,lgs[+b.dataset.i])}, lgkick(b){lgOut(b,lgs.find(L=>L.code===b.dataset.c),b.dataset.n)}, lgtab(b){lgTab=+b.dataset.i;sfx.tap();lgBoards()}, pinready:pinReady, pinpractice(){S.practice=1;S.tried=null;S.fresh=0;render()}, pinmine(){S.practice=0;S.tried=null;S.fresh=0;render()}, help:helpSheet, settings:settingsSheet, tricks:trickSheet, board:()=>boardSheet(), tab(b){boardSheet(b.dataset.k);sfx.tap()},
  account:()=>accountSheet(), login:()=>accountSheet('login'), editme:()=>accountSheet('edit'), pickface(b){chosen=b.dataset.k;for(const x of $('sheet').querySelectorAll('.faces button'))x.setAttribute('aria-pressed',x===b);sfx.tap()},
  async logout(){const o=Object.fromEntries(SAVED.map(k=>[k,D[k]]));await Net.push(o).catch(()=>{});await Net.logOut().catch(()=>{});leave()},
  async erase(b){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete everything for good';return}b.textContent='Deleting…';try{await Net.removeAccount();leave();toast('Account deleted')}catch(e){b.textContent=e.message}},
  bag:bagSheet, shut, remind:()=>remindSheet(), remindat:b=>remindAt(+b.dataset.h), counts:b=>countSheet(+b.dataset.k||7),
  quit(b){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to give up';return}shut();act({t:'quit'});go()},
  met(){S.met=true;go()},

  read(b){const d=CARDS[b.dataset.k];for(const c of panel.querySelectorAll('.fan .card'))c.setAttribute('aria-pressed',c===b);$('tell').textContent=d.name+': '+about({id:b.dataset.k})+(d.cost?` Costs ${d.cost} Focus.`:'');fit();sfx.tap()},
  teeoff(){S.teed=true;D.seen=true;sfx.ok();go()},
  party:()=>doorSheet(), start(){Party.move({phase:'play',go:Party.room.go+1,hole:0})}, onward:()=>onward(), holes(b){Party.move({holes:+b.dataset.k});sfx.tap()}, easy(b){Party.move({easy:b.dataset.k==='1'});sfx.tap()}, relobby(){Party.move({phase:'lobby'})}, yell(b){const e=+b.dataset.k;Party.shout('yell',{e});feed(YELLS[e],Party.people().find(p=>p.me));sfx.tap()},
  async invite(b){const t=`Play Stacked Bag with me right now\n${Net.address()}?party=${Party.code}`;try{await navigator.clipboard.writeText(t);b.textContent='Copied!';toast('Copied','Paste it in your chat.')}catch(e){sheet(`<h2>Send them this</h2><textarea id="copytext" readonly aria-label="Party link">${esc(t)}</textarea>${CLOSE}`);$('copytext').select()}},
  buy(){ if(!Net.me?.name) return accountSheet(); location.href=SITE.pass+(SITE.pass.includes('?')?'&':'?')+'client_reference_id='+Net.me.id },
  backup(b){ if(busy) return; if(!b.dataset.sure){ b.dataset.sure=1; b.innerHTML='Tap again: that\'s 1 stroke'; return sfx.tap() } if(!R.backUp(S)) return; const n=R.toFlag(S); S.msg=['Backed up',`${n} yards left from the fairway. That cost a stroke.`]; toast('Backed up','One stroke, clean lie.'); sfx.ok(); if(S.party) Party.shout('shot',{k:'back',x:n}); save(); playing() },
  next(){if(S.party){S.wait=true;return go()}S.counted=false;S.teed=false;R.nextDaily(S);go()}, claim(){S.counted=false;S.teed=false;act({t:'claim'});go()},
  hire(b){const id=b.dataset.who;if(S.crew.length>=TOUR.maxCrew){offerPending=id;render();return}act({t:'hire',id});sfx.ok();go()},
  fire(b){const id=offerPending;if(act({t:S.phase==='shop'?'buycrew':'hire',id,fire:b.dataset.who}))sfx.ok();offerPending=null;go()}, unpend(){offerPending=null;render()}, skip(){act({t:'skip'});go()}, leave(){act({t:'leave'});go()},
  sell(b){if(act({t:'sell',id:b.dataset.who}))sfx.coin();shut();go()},
  take(b){act({t:'take',i:+b.dataset.i});sfx.deal(2);go()},
  node(b){const l=+b.dataset.l;if(picked===l)return DO.gonode();picked=l;sfx.tap();const t=panel.scrollTop;map();panel.scrollTop=t}, peek(b){const s=S.map.rows[b.dataset.r][b.dataset.l];$('spot').innerHTML=spotText(s);sfx.tap()}, gonode(){if(picked==null)return;const l=picked;picked=null;S.teed=false;if(act({t:'node',l})){sfx.whoosh();go()}},
  buycrew(b){const c=S.shop.crew.find(c=>c.id===b.dataset.who);if(S.cash<c.cost)return;if(S.crew.length>=TOUR.maxCrew){offerPending=c.id;render();return}if(act({t:'buycrew',id:c.id}))sfx.coin();stay()},
  buycard(b){if(act({t:'buycard',i:+b.dataset.i}))sfx.coin();stay()}, buyball(){if(act({t:'buyball'}))sfx.coin();stay()},
  dropcard(){pickSheet('Toss a card','It leaves your bag for good.',()=>true,'reallydrop')}, reallydrop(b){if(act({t:'drop',u:+b.dataset.u})){sfx.coin();shut();stay()}else{$('tell').textContent='You need at least seven cards and four clubs.'}},
  drink(){act({t:'drink'});sfx.ok();go()}, range:()=>famSheet(false), freerange:()=>famSheet(true),
  pickfam(b){for(const x of $('sheet').querySelectorAll('.fam'))x.classList.toggle('picked',x===b);const f=b.dataset.f,s=$('sure');s.disabled=false;s.dataset.f=f;s.textContent=s.dataset.do==='reallyrange'?`Level up ${R.FAMS[f]}`:`Level up ${R.FAMS[f]} for $${R.levelCost(S,f)}`;sfx.tap()},
  reallylevel(b){if(act({t:'level',f:b.dataset.f})){sfx.coin();sfx.level();shut();stay();leveled(b.dataset.f)}}, reallyrange(b){if(act({t:'range',f:b.dataset.f})){sfx.level();shut();go();leveled(b.dataset.f)}},
  buystamp(b){const t=S.shop.stamps[+b.dataset.i];stampAt=+b.dataset.i;pickSheet(`${R.STAMPS[t.k].name} stamp`,R.STAMPS[t.k].text+' It stays on the card for the rest of the run.',c=>R.stampOk(c,t.k),'reallystamp')},
  reallystamp(b){if(act({t:'stamp',i:stampAt,u:+b.dataset.u})){sfx.stamp();shut();stay();const c=S.bag.find(c=>c.u===+b.dataset.u);toast(`${R.STAMPS[c.st].name} ${CARDS[c.id].name}`,R.STAMPS[c.st].text,'t3',2200)}}, tune(){pickSheet('Tune up a card','The upgrade is permanent.',c=>!c.up&&!CARDS[c.id].dead,'reallytune')}, reallytune(b){act({t:'tune',u:+b.dataset.u});sfx.pure();shut();go()},
  choosecard(b){for(const c of $('sheet').querySelectorAll('.card'))c.setAttribute('aria-pressed',c===b);const c=S.bag.find(c=>c.u==b.dataset.u),s=$('sure');s.disabled=false;s.dataset.u=c.u;const tune=s.dataset.do==='reallytune',st=s.dataset.do==='reallystamp';s.textContent=(tune?'Tune the ':st?'Stamp the ':'Toss the ')+CARDS[c.id].name;$('tell').textContent=tune?R.upText(c.id):about(c);sfx.tap()},
  tell(b){const c=S.bag.find(c=>c.u==b.dataset.u);for(const x of $('sheet').querySelectorAll('.card'))x.setAttribute('aria-pressed',x===b);$('tell').textContent=CARDS[c.id].name+': '+about(c);sfx.tap()},
  choose(b){act({t:'choose',i:+b.dataset.i});sfx.ok();go()}, retry:standing,
  toggle(b){const k=b.dataset.k;D[k]=!D[k];b.setAttribute('aria-checked',D[k]);if(k==='sound'){sound.on=D.sound;sfx.weather(D.sound?stage.H?.weather:'')}if(k==='fast')stage.speed=D.fast?1.9:1;sfx.tap();save()},
  level(b){D.level=b.dataset.k==='auto'?'auto':+b.dataset.k;D.res=1;before=0;stuck=false;if(D.level==='auto'){D.auto=touch?1:2;D.bench=0}calmFor=1.5;stage.setRes(1);stage.setLevel(level());for(const x of b.parentNode.children)x.setAttribute('aria-selected',x===b);sfx.tap();save()},
  sharewin:b=>DO.share(b,partyText()),
  async share(b,t=shareText()){if(navigator.share&&touch)try{await navigator.share({text:t});return}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(t);b.textContent='Copied!';toast('Copied','Paste it anywhere.')}catch(e){if(!$('copytext')){b.parentNode.insertAdjacentHTML('afterend','<textarea id="copytext" readonly aria-label="Your score, ready to copy"></textarea>')}$('copytext').value=t;$('copytext').focus();$('copytext').select();fit()}}
};
const stay=()=>{ const t=panel.scrollTop; go(); panel.scrollTop=t };      // redraw without jumping back to the top
function leave(){ if(Party.code) goHome(); Object.assign(D,blank(),{owner:null}); cloudLast=''; S=null; keep(); shut(); render() }
document.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(e.target.id==='sheet') return shut(); if(!b||b.disabled) return;
  if(b.id==='left'||b.id==='right'){ if(!busy){ S.aim=Math.max(-20,Math.min(20,S.aim+(b.id==='left'?-10:10))); sfx.tap(); update() } return } if(b.id==='hit'){ if(!tossing) return hit(); if(!busy){ tossing=false; S.sel=firstClub(); sfx.drop(); update() } return } if(b.id==='swap'){ if(busy) return; if(!tossing){ tossing=true; peeked=null; S.sel=[]; sfx.tap(); update() } else if(R.swap(S,[...S.sel])){sfx.deal(3);save();playing()} return }
  if(b.dataset.tip){ if(busy) return; const id=b.dataset.tip; sfx.tap(); if(S.phase==='play'&&S.teed) return toast(CREW[id].name,CREW[id].text,'',2400); return caddieSheet(id) }
  if(b.classList.contains('card')&&b.dataset.u!==undefined&&!b.dataset.do){ if(busy) return; ghost=null; const u=+b.dataset.u, us=tapped(u); if(!us){ peeked=u; update(); sfx.buzzy(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return } const on=us.includes(u); S.sel=us; peeked=on&&!tossing&&CARDS[cardBy(u).id].text?u:null; on?sfx.lift():sfx.drop(); update(); return }
  if(b.id==='lockin'){ const t=pend; pend=null; $('lockbar')?.remove(); if(t?.isConnected&&!busy){ sfx.tap(); DO[t.dataset.do](t) } return }
  if(S?.mode==='tour'&&LOCK[b.dataset.do]&&!busy&&b!==pend){ lockIn(b); return }   // first tap picks, the confirm button (or a second tap) locks it in
  if(b===pend){ pend=null; $('lockbar')?.remove() }
  const f=DO[b.dataset.do]; if(f&&!(busy&&b.dataset.do!=='shut')){ if(!['shut','toggle','level','tell','read','choosecard','node','peek'].includes(b.dataset.do)) sfx.tap(); f(b) }
});
let nudged=false; addEventListener('pointermove',e=>{ if(e.movementX||e.movementY) nudged=true },{passive:true});   // a mouse that is just sitting there isn't pointing at anything
panel.addEventListener('pointerover',e=>{ if(e.pointerType!=='mouse'||!nudged||S?.plain||busy||tossing||!S?.teed||S.phase!=='play') return; const c=e.target.closest('#hand .card'), u=c&&!S.sel.includes(+c.dataset.u)&&tapped(+c.dataset.u)&&!CARDS[cardBy(+c.dataset.u).id].use?+c.dataset.u:null; if(u!==ghost){ ghost=u; update() } });
panel.addEventListener('pointerleave',()=>{ if(ghost!=null){ ghost=null; update() } });
$('view').addEventListener('pointerdown',()=>{ if(busy&&!D.fast){ stage.speed=3.2; const t=setInterval(()=>{if(!busy){stage.speed=D.fast?1.9:1;clearInterval(t)}},80) } });
addEventListener('keydown',e=>{ if(e.target.matches('input,textarea')) return; if(e.key==='Escape'&&!$('sheet').hidden) return shut(); if(S?.phase!=='play'||!S.teed||busy||!$('sheet').hidden) return; const i=+e.key-1; if(i>=0&&i<S.hand.length) panel.querySelectorAll('#hand .card')[i].click(); else if(e.key==='Enter'&&e.target===document.body) $('hit').click(); else if(e.key==='s') $('swap').click(); else if(e.key==='ArrowLeft') $('left').click(); else if(e.key==='ArrowRight') $('right').click() });
for(const ev of ['pagehide','visibilitychange']) addEventListener(ev,save,true);
addEventListener('visibilitychange',()=>{ sound.pause(document.hidden); if(!document.hidden) freshPin() });   // no rain in your pocket
setInterval(()=>{ if(!S&&!Party.code&&$('sheet').hidden) render(); else freshPin() },60000);
Net.init(()=>{leave()}).then(async()=>{ if(!live()) return; if(Net.me){ await sync(); if(S&&!aside()&&!busy&&S.phase!=='play') S=D[S.mode]||S } if(!S) render(); arrive() }).catch(e=>console.warn('online',e));

/* ---------- Start ---------- */
const hot=window.claude?.hot; hot?.snapshot?.(()=>({v:4,S}));
// Everyone starts on the menu. A pin or daily challenge goes straight to the hole, a party link to the party
let pinLink=false, trioLink=false, lgAsk='';
(()=>{ const q=new URLSearchParams(location.search); if(!q.has('league')) return; lgAsk=Pin.leagueCode(q.get('league')); if(!pinRec(today())) pinLink=true; q.delete('league'); history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')) })();
(()=>{ const q=new URLSearchParams(location.search), r=q.get('r'); if(!q.has('r')) return; const fresh=!D.played&&!D.history.length&&!Object.keys({...D.pins,...D.trios}).length&&!D.tour&&!D.daily&&!D.bestHoles;
  if(/^[a-z0-9]{8}$/.test(r||'')&&r!==localStorage.getItem(REF)&&fresh&&!D.from){ D.from=r; keep() } q.delete('r'); history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')) })();
(()=>{ const q=new URLSearchParams(location.search), v=q.get('vs'); if(!v) return; const [n,p,w]=v.split('.'), at=n[0], k=+n.slice(1); if('pt'.includes(at)&&k>0&&+p>=0){ D.vs={n:at+k,p:+p/100,name:tag(decodeURIComponent(w||''))||'Your friend'}; pinLink=at==='p'; trioLink=at==='t'; keep(); setTimeout(()=>toast(`${D.vs.name} challenged you`,`${D.vs.p.toFixed(2)} on ${pinLink?'Pin':'Daily'} #${k}. Beat it.`,'',3200),1200) } q.delete('vs'); history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')) })();
const boot=d=>{ if(d?.v===4&&fits(d.S)) S=d.S; if(!S&&pinLink) pinStart(); else if(!S&&trioLink) trioStart(); else render(); if(lgAsk){ leagueLink(lgAsk); lgAsk='' } };   // everyone else picks from the menu
hot?.ready?hot.ready(boot):boot(hot?.data);
if(window.__still||window.__test) window.game={R,Trio,stage,get S(){return S},set S(v){S=v},D,render,sheets:{helpSheet,settingsSheet,boardSheet,bagSheet,trickSheet,caddieSheet},shoot,chain,toast,shout,Net,Portal,Party,today,untilNext,rollDice,Count,countSheet};
if(!flatNow) want3D();
