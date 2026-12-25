// Closest to the pin, drawn flat from above. The drawing comes from the same shapes the rules use
// (zoneAt in rules.js), so wherever the ball looks like it landed is where it really landed.
// Up the screen is up the hole. Sideways is stretched a little more than up, so a whole hole fits a phone.
import {WILD,FAIR,dice} from './rules.js';

const NS='http://www.w3.org/2000/svg', KX=3.1, KY=1.8, SIDE=58, W=SIDE*2*KX;

// One look per course. The pin's course changes every day, so the look does too, and it's the same for everyone
export const THEMES={
  meadow:{name:'Clover Links',icon:'🍀',paper:'#f4efe3',ink:'#1d3b2d',dim:'#66766b',card:'#fffdf7',well:'#ece6d6',rough:'#cfe1b6',bed:'#bcd5a0',fair:'#a9d27c',fringe:'#8cc85a',green:'#9bd166',tee:'#bfe08f',sand:'#ecdcae',rim:'#dcc58c',water:'#8fc0dd',wave:'#ffffff',out:'#c3d1ae',tree:['#2f6b43','#3d8253','#2a5f3c'],shade:'#24553a',flag:'#e0573a',acc:'#c8462a'},
  coast:{name:'Gull Point',icon:'🌊',paper:'#eef2ee',ink:'#173c45',dim:'#5f747a',card:'#fbfdfc',well:'#e2e9e5',rough:'#dfe6c4',bed:'#cfdab0',fair:'#b3d58a',fringe:'#90c35c',green:'#a2d26d',tee:'#c6e29d',sand:'#f1e2b8',rim:'#e0c98e',water:'#6fb3d6',wave:'#eaf7ff',out:'#cbd5b8',tree:['#2e7d6b','#3f9480','#286b5c'],shade:'#1f5a4d',flag:'#f07b3f',acc:'#dc5f2f'},
  desert:{name:'Red Mesa',icon:'🌵',paper:'#f7ede1',ink:'#4a2a1c',dim:'#8a6a58',card:'#fffaf3',well:'#efe2d1',rough:'#ead2ae',bed:'#dfc196',fair:'#cdd793',fringe:'#a9c766',green:'#b5d77a',tee:'#d8e0a2',sand:'#f2dba6',rim:'#ddbf7c',water:'#79c3c8',wave:'#e6fbfb',out:'#dcbf98',tree:['#7a8f4a','#93a85a','#6a7d3e'],shade:'#9c7f5c',flag:'#c8462a',acc:'#c0441f'},
  alpine:{name:'Frostpine',icon:'❄️',paper:'#eef3f6',ink:'#1f3440',dim:'#62757f',card:'#fbfdfe',well:'#e1e9ee',rough:'#e6eef2',bed:'#d6e2e8',fair:'#bcd9a6',fringe:'#9cc985',green:'#a8d38a',tee:'#cfe5bf',sand:'#ece4cf',rim:'#d7caa5',water:'#9ccbe6',wave:'#ffffff',out:'#d3dde3',tree:['#2d5a4a','#3b6e5b','#264d40'],shade:'#9fb3bd',flag:'#d94848',acc:'#c93d3d'},
  autumn:{name:'Amber Hollow',icon:'🍂',paper:'#f6eee1',ink:'#3b2a1d',dim:'#7f6a58',card:'#fffaf2',well:'#ede2d0',rough:'#e2d8ad',bed:'#d6c896',fair:'#c6d088',fringe:'#a3bd62',green:'#b0cc72',tee:'#d4dca0',sand:'#efdcae',rim:'#d9bf80',water:'#8fb9cf',wave:'#f4fbff',out:'#d6c79c',tree:['#d9822b','#c0562c','#e3a83c'],shade:'#a88a5a',flag:'#b8452e',acc:'#b0401f'},
  sakura:{name:'Blossom Park',icon:'🌸',paper:'#f8f0f1',ink:'#3d2a33',dim:'#86707a',card:'#fffbfc',well:'#f0e4e6',rough:'#d6e6c3',bed:'#c9dcb3',fair:'#b0d68b',fringe:'#8dc566',green:'#a0d273',tee:'#c8e4a6',sand:'#f0e2c4',rim:'#dcc79a',water:'#9cc6e0',wave:'#ffffff',out:'#cfdcc0',tree:['#f2a7bd','#e88aa6','#f7c4d2'],shade:'#b7a1a8',flag:'#e0577a',acc:'#d0436a'},
  volcano:{name:'Mount Shank',icon:'🌋',dark:true,paper:'#241b18',ink:'#f6e9dc',dim:'#b9a393',card:'#33271f',well:'#46372e',rough:'#4a3b33',bed:'#3c2f28',fair:'#6f8a4a',fringe:'#5b7a3a',green:'#86a957',tee:'#7d9656',sand:'#8c7a66',rim:'#6f5f4e',water:'#ff7a2e',wave:'#ffd27a',out:'#1d1513',tree:['#2f2622','#3d322c','#28201c'],shade:'#160f0d',flag:'#ffb02e',acc:'#ff8a3d'},
  moon:{name:'Tranquility Greens',icon:'🌙',dark:true,paper:'#141a2b',ink:'#e9edf7',dim:'#97a1bd',card:'#1f263d',well:'#2b3352',rough:'#3a4058',bed:'#30364c',fair:'#4c5474',fringe:'#5d678b',green:'#6b7699',tee:'#5a6386',sand:'#5c627d',rim:'#4b506a',water:'#0c1022',wave:'#8f9bd6',out:'#0e1220',tree:['#7b84a6','#8d96b8','#6c7596'],shade:'#20253a',flag:'#ffd166',acc:'#ffb547'}
};
export const themeOf=H=>THEMES[H.world]||THEMES.meadow;

const el=(tag,a={},to)=>{ const e=document.createElementNS(NS,tag); for(const k in a) e.setAttribute(k,a[k]); to?.appendChild(e); return e };
const ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2, out=t=>1-(1-t)**3;
const tween=(ms,f)=>new Promise(done=>{ if(ms<=0){ f(1); return done() } const t0=performance.now(); const go=n=>{ const t=Math.min(1,(n-t0)/ms); f(t); t<1?requestAnimationFrame(go):done() }; requestAnimationFrame(go) });
const wait=ms=>new Promise(r=>setTimeout(r,ms));

let V=null, V_cup=null;   // what's on screen
export const shown=()=>!!V;

// Draw the hole. Order matters: later shapes win, the same way zoneAt checks them
export function mount(H,key){
  const T=themeOf(H), host=document.getElementById('flat'), sig=key+JSON.stringify(H);
  for(const k in T) if(typeof T[k]==='string') document.body.style.setProperty('--f'+k,T[k]);
  document.body.classList.toggle('fdark',!!T.dark);
  if(V?.sig===sig) return V;
  host.innerHTML=''; const len=Math.hypot(H.pin,H.ps), y0=-16, y1=H.pin+len*.25+14, X=s=>(s+SIDE)*KX, Y=y=>(y1-y)*KY, HT=(y1-y0)*KY;
  const svg=el('svg',{viewBox:`-6 -6 ${W+12} ${HT+12}`,preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':'The hole from above'},host);
  const defs=el('defs',{},svg), r=dice('flat'+key);
  const clip=el('clipPath',{id:'fmap'},defs); el('rect',{x:0,y:0,width:W,height:HT,rx:18},clip);
  const mow=el('pattern',{id:'fmow',width:18,height:18,patternUnits:'userSpaceOnUse',patternTransform:'rotate(-8)'},defs); el('rect',{width:18,height:9,fill:'#fff',opacity:T.dark?.05:.08},mow);
  const hatch=el('pattern',{id:'fhatch',width:8,height:8,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs); el('rect',{width:8,height:8,fill:T.out},hatch); el('rect',{width:2.2,height:8,fill:T.ink,opacity:.12},hatch);
  const g=el('g',{'clip-path':'url(#fmap)'},svg);
  el('rect',{x:0,y:0,width:W,height:HT,fill:T.rough},g);
  // Past the trees line, each side is its own thing: trees, water or out of bounds
  for(const [i,k] of H.edge.entries()){ const x=i?X(WILD):0, w=i?W-X(WILD):X(-WILD);
    if(k==='water'){ el('rect',{x,y:0,width:w,height:HT,fill:T.water},g); el('line',{x1:i?x:x+w,x2:i?x:x+w,y1:0,y2:HT,stroke:T.wave,'stroke-width':2.5,opacity:.55},g); for(let y=24;y<HT;y+=34+r()*30) el('path',{d:`M${x+w*.3+r()*w*.3} ${y} q5 -4 10 0 t10 0`,stroke:T.wave,'stroke-width':2,fill:'none','stroke-linecap':'round',opacity:.6},g) }
    else if(k==='out'){ el('rect',{x,y:0,width:w,height:HT,fill:'url(#fhatch)'},g); for(let y=6;y<HT;y+=16) el('circle',{cx:i?x:x+w,cy:y,r:2.2,fill:T.dark?T.ink:'#fff',stroke:T.ink,'stroke-width':.8,opacity:.85},g) }
    else { el('rect',{x,y:0,width:w,height:HT,fill:T.bed},g); trees(g,T,r,i?X(WILD)+6:6,i?W-6:X(-WILD)-6,HT) }
  }
  // Past the far end, and behind the tee, is out of bounds
  if(H.oob<y1) el('rect',{x:0,y:0,width:W,height:Y(H.oob),fill:'url(#fhatch)'},g);
  el('rect',{x:0,y:Y(-5),width:W,height:HT-Y(-5),fill:'url(#fhatch)'},g);
  const fy=Y(H.green[0]), ry=Y(H.rough); if(ry>fy){ el('rect',{x:X(-FAIR),y:fy,width:FAIR*2*KX,height:ry-fy,rx:24,fill:T.fair},g); el('rect',{x:X(-FAIR),y:fy,width:FAIR*2*KX,height:ry-fy,rx:24,fill:'url(#fmow)'},g) }
  for(const h of H.haz){ const cx=X(h.c), cy=Y((h.a+h.b)/2), rx=h.w*KX, rr=((h.b-h.a)/2+.5)*KY;
    if(h.t==='water'){ el('ellipse',{cx,cy,rx,ry:rr,fill:T.water},g); el('ellipse',{cx,cy,rx:rx*.86,ry:rr*.8,fill:'none',stroke:T.wave,'stroke-width':1.5,opacity:.35},g); el('path',{d:`M${cx-rx*.35} ${cy} q${rx*.09} -4 ${rx*.18} 0 t${rx*.18} 0`,stroke:T.wave,'stroke-width':2,fill:'none','stroke-linecap':'round',opacity:.7},g) }
    else { el('ellipse',{cx,cy,rx,ry:rr,fill:T.sand,stroke:T.rim,'stroke-width':1.5},g); for(let i=0;i<5;i++) el('circle',{cx:cx+(r()-.5)*rx*1.1,cy:cy+(r()-.5)*rr*1.1,r:.9,fill:T.rim,opacity:.7},g) }
  }
  const gx=X(H.gs), gy=Y(H.pin), grx=(H.gw+.5)*KX, gry=(H.g+.5)*KY;
  el('ellipse',{cx:gx,cy:gy,rx:grx+5,ry:gry+4,fill:T.fringe},g); el('ellipse',{cx:gx,cy:gy,rx:grx,ry:gry,fill:T.green},g); el('ellipse',{cx:gx,cy:gy,rx:grx,ry:gry,fill:'url(#fmow)'},g);
  el('rect',{x:X(-5),y:Y(3),width:10*KX,height:6*KY,rx:3,fill:T.tee},g);
  const cup=[X(H.ps),Y(H.pin)];
  el('line',{x1:X(0),y1:Y(0),x2:cup[0],y2:cup[1],stroke:T.ink,'stroke-width':2.2,'stroke-dasharray':'.5 7','stroke-linecap':'round',opacity:.4,class:'faim'},g);
  const rivals=el('g',{},g), fx=el('g',{},g), shadow=el('ellipse',{rx:4.6,ry:2.6,fill:'#000',opacity:.22},g);
  V_cup=el('circle',{cx:cup[0],cy:cup[1],r:3.4,fill:T.dark?'#05070d':T.ink},g);
  const flag=el('g',{class:'fflag',transform:`translate(${cup[0]} ${cup[1]})`},g); el('line',{x1:0,y1:0,x2:0,y2:-36,stroke:T.ink,'stroke-width':2.2},flag); el('path',{d:'M0 -36 L22 -29 L0 -22Z',fill:T.flag,class:'fcloth'},flag);
  const ball=el('circle',{r:4.4,fill:'#fff',stroke:T.ink,'stroke-width':1.4},g), tag=el('g',{},svg);
  V={sig,H,key,T,svg,X,Y,cup,ball,shadow,rivals,fx,tag,flag,full:[-6,-6,W+12,HT+12],box:[-6,-6,W+12,HT+12]};
  put([0,0],0);
  return V;
}
// Trees: two loose rows of round tops with a soft shadow, the same every time for the same day
function trees(g,T,r,a,b,HT){
  for(let y=-8;y<HT+12;y+=10+r()*12){ const x=a+r()*(b-a), s=7+r()*8, c=T.tree[Math.floor(r()*T.tree.length)];
    el('circle',{cx:x+2.5,cy:y+3,r:s,fill:T.shade,opacity:.45},g); el('circle',{cx:x,cy:y,r:s,fill:c},g); el('circle',{cx:x-s*.3,cy:y-s*.3,r:s*.45,fill:'#fff',opacity:.1},g) }
}
export function unmount(){ if(!V) return; document.getElementById('flat').innerHTML=''; V=null }

// The ball at a spot on the hole ([yards up, yards across]), lifted h units off the ground
function put(at,h){ const x=V.X(at[1]), y=V.Y(at[0]); V.ball.setAttribute('cx',x); V.ball.setAttribute('cy',y-h); V.ball.setAttribute('r',4.4*(1+h/160)); V.shadow.setAttribute('cx',x); V.shadow.setAttribute('cy',y+1); V.shadow.setAttribute('opacity',Math.max(.06,.22-h/500)); V.at=at }
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function ring(at,color,{size=16,ms=700,width=2}={}){ const k=zoomK(), c=el('circle',{cx:V.X(at[1]),cy:V.Y(at[0]),r:1,fill:'none',stroke:color,'stroke-width':width/k},V.fx); return tween(ms,t=>{ c.setAttribute('r',(1+out(t)*size)/k); c.setAttribute('opacity',1-t) }).then(()=>c.remove()) }
function puff(at,color,n=10){ const k=zoomK(), x=V.X(at[1]), y=V.Y(at[0]); return Promise.all(Array.from({length:n},(_,i)=>{ const a=i/n*6.28+Math.random()*.4, d=(8+Math.random()*10)/k, c=el('circle',{cx:x,cy:y,r:1.6/k,fill:color},V.fx); return tween(520,t=>{ c.setAttribute('cx',x+Math.cos(a)*d*out(t)); c.setAttribute('cy',y+Math.sin(a)*d*out(t)*.7-6/k*Math.sin(t*3.14)); c.setAttribute('opacity',1-t) }).then(()=>c.remove()) })) }

// The swing: up, over and down onto the spot, then a short hop and roll to where it stops
export async function fly(r,{calm=false,sound={}}={}){
  if(!V) return; const to=r.at, len=Math.hypot(...to)||1, dir=[to[0]/len,to[1]/len], ace=r.score===100;
  const roll=r.wet||r.zone==='sand'?0:ace?Math.min(6,len*.04):r.zone==='green'?4.5:r.zone==='fairway'?3:1.2, land=[to[0]-dir[0]*roll,to[1]-dir[1]*roll];
  V.svg.querySelector('.faim')?.setAttribute('opacity',.15);
  if(calm){ put(to,0); if(r.wet) gone(); return }
  const peak=Math.min(150,30+len*.55), ms=1350+Math.min(450,len*1.6);
  sound.hit?.(); await tween(ms,t=>{ put(lerp([0,0],land,t),4*peak*t*(1-t)) });
  if(r.wet){ put(land,0); sound.splash?.(); gone(); if(r.zone==='water'){ ring(land,V.T.wave,{size:12,width:2.5}); await wait(140); ring(land,V.T.wave,{size:20}) } else ring(land,V.T.ink,{size:10}); await wait(500); return }
  if(r.zone==='sand'){ sound.sand?.(); puff(land,V.T.rim,12); put(land,0); await wait(350); return }
  sound.land?.(); ring(land,'#ffffff',{size:10,ms:500,width:1.6});
  const hop=lerp(land,to,.4); await tween(240,t=>put(lerp(land,hop,t),Math.sin(t*3.14)*7));
  await tween(520,t=>put(lerp(hop,to,out(t)),0));
  if(ace){ sound.cup?.(); await tween(220,t=>V.ball.setAttribute('r',4.4*(1-t))); gone(); wave() }
}
function wave(){ V.flag.classList.add('fwin') }
const gone=(off=true)=>{ V.ball.setAttribute('opacity',off?0:1); V.shadow.style.display=off?'none':'' };

// Move the view onto the ball and the cup, then draw the measuring line and how far it is
const zoomK=()=>V?V.full[2]/V.box[2]:1;
export async function zoom(at,{ms=800,label='',rivals}={}){
  if(!V) return; const box=V.svg.getBoundingClientRect(), A=box.width&&box.height?box.width/box.height:.8, wet=label==='In the drink'||label==='Out of bounds';
  const [cx,cy]=V.cup, bx=V.X(at[1]), by=V.Y(at[0]), dx=Math.abs(bx-cx), dy=Math.abs(by-cy);
  let w=Math.max(72,dx*4,dy*4*A), h=w/A; const [fx0,fy0,fw,fh]=V.full; if(w>fw){ w=fw; h=w/A } if(h>fh){ h=fh; w=h*A }
  const mx=Math.min(fx0+fw-w/2,Math.max(fx0+w/2,(bx+cx)/2)), my=Math.min(fy0+fh-h/2,Math.max(fy0+h/2,(by+cy)/2-h*.06)), to=[mx-w/2,my-h/2,w,h], from=[...V.box];
  await tween(ms,t=>{ const e=ease(t); V.box=from.map((v,i)=>v+(to[i]-v)*e); V.svg.setAttribute('viewBox',V.box.join(' ')) });
  const k=zoomK(), q=Math.pow(k,.7); V.tag.innerHTML=''; V.flag.setAttribute('transform',`translate(${cx} ${cy}) scale(${1/q})`); V_cup.setAttribute('r',3.4/Math.sqrt(k)); V.svg.querySelector('.faim')?.setAttribute('opacity',0);
  if(!wet&&label){ el('line',{x1:bx,y1:by,x2:cx,y2:cy,stroke:V.T.acc,'stroke-width':2/k,'stroke-dasharray':`${3/k} ${3/k}`},V.tag);
    const g=el('g',{transform:`translate(${(bx+cx)/2} ${Math.max(by,cy)+9/k}) scale(${1/k})`},V.tag), wd=label.length*7.6+22; el('rect',{x:-wd/2,y:0,width:wd,height:24,rx:12,fill:V.T.ink},g); el('text',{x:0,y:16.5,'text-anchor':'middle','font-size':13,'font-weight':700,'font-family':'system-ui,-apple-system,Segoe UI,Roboto,sans-serif',fill:V.T.paper},g).textContent=label }
  V.ball.setAttribute('stroke-width',1.4/k); V.ball.setAttribute('r',Math.max(1.2,4.4/Math.sqrt(k))); V.shadow.setAttribute('rx',4.6/Math.sqrt(k)); V.shadow.setAttribute('ry',2.6/Math.sqrt(k));
  if(rivals) setRivals(rivals);
}
// Today's closest balls from everybody else, as small dots
export function setRivals(list){ if(!V) return; V.rivals.innerHTML=''; const k=zoomK(), r=Math.max(1,3/Math.sqrt(k)); for(const b of list) el('circle',{cx:V.X(b.ds),cy:V.Y(b.dy),r,fill:'#fff',stroke:V.T.ink,'stroke-width':.8/k,opacity:.85},V.rivals) }
// Put the ball where it finished, without the flight (coming back to a pin you already hit)
const hide=g=>gone(!!g);
export function place(at,gone){ if(!V) return; put(at,0); hide(gone); V.svg.querySelector('.faim')?.setAttribute('opacity',.15) }
// Back to the whole hole, ball on the tee
export function reset(){ if(!V) return; V.box=[...V.full]; V.svg.setAttribute('viewBox',V.box.join(' ')); V.tag.innerHTML=''; V.fx.innerHTML=''; gone(false); V.ball.setAttribute('stroke-width',1.4); V.shadow.setAttribute('rx',4.6); V.shadow.setAttribute('ry',2.6); V.flag.classList.remove('fwin'); V.flag.setAttribute('transform',`translate(${V.cup[0]} ${V.cup[1]})`); V_cup.setAttribute('r',3.4); V.svg.querySelector('.faim')?.setAttribute('opacity',.4); put([0,0],0) }
// A burst of paper bits for a hole in one
export function confetti(n=60){ const host=document.getElementById('flat'), T=V?.T||THEMES.meadow, cols=[T.flag,T.acc,T.fair,T.wave,'#ffd23f','#ffffff'];
  for(let i=0;i<n;i++){ const d=document.createElement('i'); d.className='fbit'; d.style.background=cols[i%cols.length]; d.style.left=(20+Math.random()*60)+'%'; host.appendChild(d);
    const x=(Math.random()-.5)*260, y=300+Math.random()*320; d.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${x}px,${y}px) rotate(${Math.random()*720}deg)`,opacity:0}],{duration:1400+Math.random()*900,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>d.remove() } }
