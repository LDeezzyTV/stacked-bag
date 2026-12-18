// Builds the little vinyl-toy people: the golfer and all the caddies.
import * as T from 'three';

/* ---------- Gluing shapes together so each person is only a few draw calls ---------- */
const M=new T.Matrix4(), Q=new T.Quaternion(), EU=new T.Euler(), V=new T.Vector3(), SC=new T.Vector3(), C=new T.Color();
export const part = (geo,color,pos=[0,0,0],rot=[0,0,0],size=[1,1,1]) => ({geo,color,m:new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...(Array.isArray(size)?size:[size,size,size])))});
export function merge(parts){
  const P=[],N=[],K=[],I=[]; let base=0; const nm=new T.Matrix3();
  for(const {geo,color,m} of parts){
    const p=geo.attributes.position, n=geo.attributes.normal, idx=geo.index; nm.getNormalMatrix(m); C.set(color);
    for(let i=0;i<p.count;i++){ V.fromBufferAttribute(p,i).applyMatrix4(m); P.push(V.x,V.y,V.z); V.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); N.push(V.x,V.y,V.z); K.push(C.r,C.g,C.b) }
    const flip=m.determinant()<0; const count=idx?idx.count:p.count;
    for(let i=0;i<count;i+=3){ const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2; I.push(base+a,base+(flip?c:b),base+(flip?b:c)) }
    base+=p.count;
  }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('color',new T.Float32BufferAttribute(K,3)); g.setIndex(I); return g;
}
export const vinyl = new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:0});
// Small round bits don't need as many faces as a head does
const pea=new T.SphereGeometry(1,13,9), lean=p=>p.geo===ball&&Math.max(...[0,1,2].map(i=>Math.hypot(p.m.elements[i*4],p.m.elements[i*4+1],p.m.elements[i*4+2])))<.19?{...p,geo:pea}:p;
const mesh = list => { const parts=list.map(lean); const m=new T.Mesh(merge(parts),vinyl); m.castShadow=true; m.receiveShadow=true; return m };

const ball=new T.SphereGeometry(1,26,18), dome=new T.SphereGeometry(1,30,13,0,Math.PI*2,0,Math.PI/2), tube=(r,l)=>new T.CapsuleGeometry(r,l,6,14), cyl=(a,b,h,s=26)=>new T.CylinderGeometry(a,b,h,s), ring=(r,t,arc=Math.PI*2)=>new T.TorusGeometry(r,t,10,32,arc);
const lathe = pts => new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),36);
const dark='#1b1f24';
const shade=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();

/* ---------- Who looks like what ----------
   backdrop, skin, shirt, shorts, hat, hat colour, hair, hair colour, face, shirt pattern, second pattern colour, extra, eye colour */
export const LOOK={
  goldie:['#c9971f','#f0b48a','#ffd23f','#20242b','flat','#c9971f','curly','#8a4a1c','grin','chest','#fff0a8','chain','#5b3a1e'], crystal:['#5fc9d6','#f5c9a8','#e8fbff','#5fc9d6','','','long','#8fd8ff','calm','dots','#9fe8f0','beads','#2f6fa8'],
  holly:['#c58bff','#9c6239','#ff8ab8','#7a3fb0','visor','#c58bff','bun','#17100b','shades','check','#9fe0ff','','#3a2416'], ray:['#3a6a8a','#e3a878','#f4f0ea','#3a6a8a','phones','#ff6a55','spike','#2a1a12','grin','stripe','#ff6a55','','#3c7d4f'],
  golfer:['#2f9e6a','#f0b48a','#ffcf33','#27407f','cap','#ffffff','short','#5b3418','grin','chest','#ffffff','','#2f6fa8'],
  bob:['#2b8a63','#f0b48a','#fff7dc','#2b8a63','cap','#ffd23f','short','#4a2c17','stache','banana','#ffd23f','','#5b3a1e'], dale:['#c9502f','#d99a6c','#3356a8','#d8c48f','cowboy','#b98a52','short','#6a3d1e','beard','plaid','#e8493a','','#3c7d4f'],
  skip:['#2388d9','#f2bd96','#ffffff','#23356b','cap','#23356b','short','#e8e4da','beard','stripe','#2388d9','','#2f6fa8'], juan:['#ff6a55','#c98a5a','#20242b','#e8e4da','','','short','#2a1a12','stache','zip','#ff6a55','chain','#5b3a1e'],
  wendy:['#7fd0e0','#f5c9a8','#d93a22','#ffffff','','','blown','#d9572f','grin','dots','#ffffff','scarf:#7fd0e0','#3c7d4f'], barb:['#ffd23f','#9c6239','#7a3fb0','#20242b','visor','#ffffff','curly','#20130c','grin','chest','#ffd23f','','#5b3a1e'],
  molly:['#b5ec6a','#f5c9a8','#0f7f86','#ffffff','','','long','#f0b92f','oh','argyle','#b5ec6a','','#2f6fa8'], pat:['#7a3fb0','#e3a878','#ffd23f','#20242b','visor','#ff6a55','long','#5b2f16','oh','stripe','#ff6a55','','#5b3a1e'],
  carl:['#23356b','#f0b48a','#4b63c4','#4b63c4','cap','#8fa4e8','short','#3a2416','glasses','stripe','#8fa4e8','','#2f6fa8'], meg:['#d93a22','#8a5432','#e8eef0','#d93a22','','','bun','#17100b','glasses','chest','#d93a22','','#3a2416'],
  ike:['#8b9aa5','#d99a6c','#4f7690','#2b3a45','cap','#33566e','short','#2a1a12','beard','zip','#c9d3d8','','#3c7d4f'], sandy:['#e5bd62','#f2bd96','#0f9aa3','#e9d9a8','bucket','#ffffff','long','#b9752f','shades','hawaii','#ffd23f','','#5b3a1e'],
  bert:['#ff9d5c','#f5c9a8','#2b8a63','#8a6a45','flat','#8a6a45','short','#dcdcdc','glasses','argyle','#ff9d5c','bow:#d93a22','#2f6fa8'], pete:['#0f7f86','#8a5432','#c9502f','#5b6a38','cap','#b5ec6a','short','#17100b','grin','pockets','#8f3018','','#3a2416'],
  gus:['#20242b','#f0b48a','#ff6a55','#20242b','','','spike','#c9502f','shades','zip','#ffffff','','#3c7d4f'], tina:['#8fd3b4','#c98a5a','#7a3fb0','#ff9d5c','goggles','#b98a52','bun','#d93a22','grin','pockets','#ff9d5c','','#3c7d4f'],
  moe:['#e8e4da','#6e4327','#ffffff','#ffffff','bucket','#ffffff','short','#17100b','glasses','','#ffffff','','#3a2416'], shelly:['#ff5fa2','#f5c9a8','#ffd23f','#ff5fa2','visor','#ff5fa2','curly','#f3d26b','shades','dots','#ff5fa2','chain','#2f6fa8'],
  norma:['#4a5568','#e3a878','#f2c53a','#4a5568','bucket','#f2c53a','long','#8c8c94','oh','bolt','#4a5568','','#2f6fa8'], lou:['#3fae5a','#f2bd96','#3fae5a','#ffffff','cap','#ffffff','short','#d9572f','grin','clover','#1d7a38','','#3c7d4f'],
  sal:['#bfe6ff','#f2bd96','#2388d9','#23356b','beanie','#d93a22','long','#3a2416','grin','argyle','#ffffff','scarf:#d93a22','#2f6fa8'], hank:['#ff7a1a','#c98a5a','#d93a22','#20242b','cap','#20242b','short','#17100b','shades','flame','#ffb13d','','#5b3a1e'],
  cathy:['#1f8f4d','#9c6239','#1f8f4d','#20242b','visor','#ffd23f','bun','#20130c','grin','stripe','#ffd23f','chain','#5b3a1e'], mabel:['#e4f1f4','#8a5432','#ffffff','#e4483a','beanie','#e4483a','curly','#17100b','glasses','cross','#e4483a','','#3a2416'],
  vic:['#5a4a66','#e3a878','#3a3040','#20242b','','','tuft','#2a2030','beard','zip','#b0455a','scarf:#f4f0ea','#3c7d4f'], eddie:['#e0457b','#6e4327','#20242b','#e0457b','','','curly','#17100b','grin','dots','#ffd23f','bow:#e0457b','#5b3a1e'],
  zoe:['#b9e3c6','#f5c9a8','#f4f0ea','#8fb59c','band','#e0457b','bun','#3a2416','calm','','#ffffff','beads','#3c7d4f'], connie:['#ff8a2a','#c98a5a','#2388d9','#ff8a2a','cap','#ff8a2a','long','#2a1a12','grin','check','#ffd23f','','#5b3a1e'],
  chuck:['#2a6fd0','#f0b48a','#ffd23f','#20242b','phones','#20242b','spike','#7fd0ff','grin','bolt','#2a6fd0','','#2f6fa8'], dee:['#b0203a','#9c6239','#f4f0ea','#b0203a','goggles','#b0203a','short','#17100b','grin','racer','#b0203a','scarf:#b0203a','#3a2416'],
  lonnie:['#d9a15f','#e3a878','#7a4a2a','#33566e','cowboy','#20242b','short','#8c8c94','shades','plaid','#e9d9a8','','#2f6fa8'], penny:['#c9824a','#f5c9a8','#c9824a','#ffffff','flat','#c9824a','long','#d9572f','oh','dots','#fff0d8','','#3c7d4f'],
  fay:['#ff4f3d','#6e4327','#ff4f3d','#ffffff','band','#ffffff','blown','#17100b','grin','racer','#ffffff','','#5b3a1e'], rusty:['#9a5a34','#f2bd96','#b5622c','#5b3a22','flat','#5b3a22','short','#c9502f','beard','pockets','#7a3a16','','#3c7d4f'],
  tim:['#7a3fb0','#f5c9a8','#b5ec6a','#7a3fb0','beanie','#7a3fb0','short','#f0b92f','oh','stripe','#7a3fb0','','#2f6fa8'], hal:['#6a7a3a','#c98a5a','#6a7a3a','#8a6a45','bucket','#8a6a45','short','#2a1a12','stache','pockets','#4c5a26','pack','#5b3a1e'],
  woody:['#2f6a45','#e3a878','#a8321f','#3a4a2c','beanie','#2f6a45','short','#7a3f1c','beard','plaid','#20242b','pack','#3c7d4f'], stella:['#3a4f9a','#8a5432','#f4f0ea','#3a4f9a','visor','#3a4f9a','bun','#17100b','grin','check','#8fa4e8','','#3a2416'], carla:['#7a1f8a','#f5c9a8','#20242b','#ff4f3d','','','spike','#ff2f9a','oh','flame','#ff7a1a','chain','#3c7d4f'],
  ben:['#1c2b4a','#f2bd96','#1c2b4a','#1c2b4a','top','#1c2b4a','short','#dcdcdc','stache','pin','#c9d3e8','tie:#e0a81e','#2f6fa8'], uma:['#f4f0ea','#f7e4d6','#ffffff','#20242b','flat','#d93a22','short','#17100b','oh','stripe','#20242b','scarf:#d93a22','#3a2416']
};

/* ---------- Shirt patterns, drawn once each ---------- */
const prints={};
function print(kind,a,b){
  const key=kind+a+b; if(prints[key]) return prints[key]; const n=256, c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d'); g.fillStyle=a; g.fillRect(0,0,n,n); g.fillStyle=b; g.strokeStyle=b;
  const spots=(k,f)=>{ for(let y=0;y<k;y++) for(let x=0;x<k;x++) f((x+.5+(y%2)*.5)/k*n,(y+.5)/k*n,n/k) };
  if(kind==='stripe') for(let y=0;y<n;y+=40) g.fillRect(0,y,n,18);
  if(kind==='dots') spots(9,(x,y,w)=>{g.beginPath();g.arc(x%n,y,w*.2,0,7);g.fill()});
  if(kind==='argyle'){ spots(6,(x,y,w)=>{g.globalAlpha=.85;g.beginPath();g.moveTo(x%n,y-w*.5);g.lineTo(x%n+w*.34,y);g.lineTo(x%n,y+w*.5);g.lineTo(x%n-w*.34,y);g.fill()}); g.globalAlpha=.5; g.lineWidth=2; for(let i=-6;i<12;i++){g.beginPath();g.moveTo(i*n/6,0);g.lineTo(i*n/6+n*.68,n);g.moveTo(i*n/6,0);g.lineTo(i*n/6-n*.68,n);g.stroke()} }
  if(kind==='plaid'||kind==='check'){ g.globalAlpha=.55; for(let i=0;i<n;i+=kind==='check'?32:48){g.fillRect(i,0,kind==='check'?16:20,n);g.fillRect(0,i,n,kind==='check'?16:20)} if(kind==='plaid'){g.globalAlpha=.8;g.fillStyle='#ffffff';for(let i=34;i<n;i+=48){g.fillRect(i,0,3,n);g.fillRect(0,i,n,3)}} }
  if(kind==='hawaii'||kind==='clover'||kind==='banana'||kind==='bolt') spots(5,(x,y,w)=>{ x%=n; g.save(); g.translate(x,y); g.rotate((x*7+y*3)%6); if(kind==='hawaii'){g.fillStyle=(Math.round(x+y)%2)?b:'#ff6a8a';for(let i=0;i<5;i++){g.rotate(1.257);g.beginPath();g.ellipse(0,-w*.2,w*.12,w*.2,0,0,7);g.fill()}g.fillStyle='#ffffff';g.beginPath();g.arc(0,0,w*.08,0,7);g.fill()} if(kind==='clover') for(let i=0;i<4;i++){g.rotate(1.571);g.beginPath();g.arc(0,-w*.14,w*.13,0,7);g.fill()} if(kind==='banana'){g.lineWidth=w*.17;g.lineCap='round';g.beginPath();g.arc(0,0,w*.24,.4,2.7);g.stroke()} if(kind==='bolt'){g.beginPath();[[0,-.36],[.2,-.36],[.06,-.06],[.22,-.06],[-.1,.4],[0,.04],[-.16,.04]].forEach(([p,q])=>g.lineTo(p*w,q*w));g.fill()} g.restore() });
  if(kind==='pin') for(let x=0;x<n;x+=20) g.fillRect(x,0,2,n);
  if(kind==='racer'){ g.fillRect(0,0,26,n); g.fillRect(n-26,0,26,n); g.fillRect(n/2-13,0,26,n) }
  if(kind==='chest') g.fillRect(0,n*.1,n,n*.2);
  if(kind==='flame') for(let i=0;i<8;i++){ const x=(i+.5)*n/8,h=n*(.42+(i%3)*.12); g.beginPath(); g.moveTo(x-n/14,n); g.quadraticCurveTo(x-n/16,n-h*.5,x,n-h); g.quadraticCurveTo(x+n/16,n-h*.5,x+n/14,n); g.fill() }
  if(kind==='cross'){ g.fillRect(n*.13,n*.28,n*.035,n*.22); g.fillRect(n*.09,n*.36,n*.115,n*.07) }
  if(kind==='pockets'){ for(const x of [.1,.83]){g.globalAlpha=.9;g.fillRect(x*n,n*.25,n*.08,n*.2);g.fillRect((x-.005)*n,n*.23,n*.09,n*.05)} }
  if(kind==='zip'||kind==='pockets'){ g.globalAlpha=1; g.fillRect(0,0,4,n); g.fillRect(n-4,0,4,n) }
  g.globalAlpha=.08; for(let i=0;i<900;i++){g.fillStyle=i%2?'#ffffff':'#000000';g.fillRect(Math.random()*n,Math.random()*n,2,2)}
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; t.flipY=false; return prints[key]=t;
}
const torsoGeo=(()=>{ const g=lathe([[.001,1.16],[.3,1.17],[.475,1.2],[.505,1.32],[.5,1.6],[.515,1.86],[.49,2.05],[.4,2.21],[.26,2.3],[.17,2.33],[.001,2.34]]); g.scale(1,1,.8); g.computeVertexNormals(); return g })();
function torso(look){ const m=new T.Mesh(torsoGeo,new T.MeshStandardMaterial({map:print(look[9]||'plain',look[2],look[10]||look[2]),roughness:.82})); m.castShadow=m.receiveShadow=true; return m }

export function head(look){
  const [,skin,,,hat,hc,hair,hr,f,,,,iris]=look, p=[], add=(...a)=>p.push(part(...a)), s2=shade(skin,.86), s3=blendHex(skin,'#e0604a',.28);
  add(ball,skin,[0,0,0],[0,0,0],[.56,.57,.54]); add(ball,skin,[0,-.2,.07],[0,0,0],[.47,.37,.45]);
  for(const s of [-1,1]){ add(ball,skin,[.54*s,-.03,0],[0,.2*s,0],[.09,.145,.11]); add(ball,s2,[.572*s,-.03,.02],[0,0,0],[.045,.085,.065]); if(f!=='beard') add(ball,s3,[.31*s,-.14,.405],[0,.6*s,0],[.1,.062,.03]) }
  add(ball,s2,[0,-.07,.54],[0,0,0],[.092,.078,.09]); add(ball,shade(skin,.97),[0,-.045,.57],[0,0,0],[.055,.045,.06]);
  if(f==='calm') for(const s of [-1,1]) add(ring(.1,.02,Math.PI*.8),dark,[.19*s,.07,.5],[0,.3*s,Math.PI*1.1]);
  else if(f!=='shades') for(const s of [-1,1]){
    add(ball,'#ffffff',[.185*s,.06,.442],[0,.28*s,0],[.118,.142,.085]); add(ball,iris||'#5b3a1e',[.178*s,.055,.512],[0,.18*s,0],[.07,.08,.035]); add(ball,'#0c0e12',[.176*s,.055,.535],[0,.15*s,0],[.042,.05,.022]); add(ball,'#ffffff',[.176*s+.028,.09,.55],[0,0,0],.018);
    add(ball,skin,[.187*s,.178,.432],[.25,.28*s,0],[.126,.055,.094]) }
  const brow=(y=.235,t=0)=>{ for(const s of [-1,1]) add(tube(.027,.13),shade(hr||'#3a2416',.85),[.19*s,y,.475],[0,.25*s,Math.PI/2-(.16+t)*s]) };
  const smile=()=>{ add(ring(.16,.024,Math.PI*.78),'#8a3328',[0,-.15,.485],[.22,0,Math.PI*1.11]); for(const s of [-1,1]) add(ball,s2,[.155*s,-.195,.46],[0,0,0],.024) };
  if(f==='grin'){ brow(); add(ball,'#7a2c24',[0,-.25,.462],[.35,0,0],[.165,.095,.05]); add(ball,'#ffffff',[0,-.215,.488],[.35,0,0],[.135,.036,.036]); add(ball,'#e0604a',[0,-.293,.478],[.35,0,0],[.09,.035,.035]) }
  if(f==='oh'){ brow(.265); add(ball,'#7a2c24',[0,-.27,.47],[.3,0,0],[.07,.088,.05]); add(ball,'#e0604a',[0,-.305,.488],[.3,0,0],[.045,.03,.03]) }
  if(f==='stache'){ brow(); for(const s of [-1,1]){ add(ball,shade(hr,.95),[.1*s,-.185,.515],[0,0,-.35*s],[.155,.065,.075]); add(ball,shade(hr,.95),[.23*s,-.2,.46],[0,0,.5*s],[.07,.035,.04]) } add(ball,'#8a3328',[0,-.27,.49],[0,0,0],[.07,.018,.02]) }
  if(f==='beard'){ brow(); add(ball,hr,[0,-.25,.09],[.1,0,0],[.515,.41,.48]); for(const s of [-1,1]){ add(ball,hr,[.09*s,-.165,.53],[0,0,-.25*s],[.125,.052,.06]); add(ball,shade(hr,1.12),[.16*s,-.42,.36],[0,0,0],[.15,.14,.14]) } add(ball,'#7a2c24',[0,-.235,.575],[0,0,0],[.085,.03,.03]) }
  if(f==='glasses'){ brow(.265); for(const s of [-1,1]){ add(ring(.145,.022),dark,[.185*s,.055,.55],[0,.12*s,0]); add(tube(.016,.42),dark,[.44*s,.08,.33],[Math.PI/2,0,-.12*s]) } add(tube(.018,.05),dark,[0,.08,.575],[0,0,Math.PI/2]); smile() }
  if(f==='shades'){ for(const s of [-1,1]){ add(ball,'#0c0e12',[.2*s,.05,.48],[0,.25*s,0],[.185,.125,.08]); add(ball,'#7d90a8',[.2*s-.05,.095,.553],[0,.25*s,.4],[.055,.018,.02]); add(tube(.02,.4),dark,[.5*s,.07,.25],[Math.PI/2,0,0]) } add(tube(.022,.08),dark,[0,.08,.555],[0,0,Math.PI/2]); brow(.24); smile() }
  if(f==='calm'){ brow(.23); smile() }
  const under=hat&&hat!=='visor'&&hat!=='band'&&hat!=='phones'&&hat!=='goggles';
  if(hair==='short'){ add(dome,hr,[0,.04,-.045],[-.18,0,0],[.6,.61,.585]); add(ball,hr,[0,-.02,-.2],[0,0,0],[.53,.43,.43]); if(!under) for(const [x,y,z,r] of [[-.2,.46,.3,.17],[.02,.5,.33,.19],[.24,.45,.28,.16]]) add(ball,hr,[x,y,z],[.4,0,0],[r*1.2,r*.75,r]); for(const s of [-1,1]) add(ball,hr,[.5*s,.02,.1],[0,0,0],[.07,.14,.09]) }
  if(hair==='spike'){ add(dome,hr,[0,.04,-.045],[-.18,0,0],[.6,.61,.585]); add(ball,hr,[0,-.02,-.2],[0,0,0],[.53,.43,.43]); for(const [x,z,t,u] of [[0,.25,.5,0],[-.25,.18,.4,.45],[.25,.18,.4,-.45],[0,-.05,0,0],[-.32,-.1,0,.6],[.32,-.1,0,-.6],[-.14,-.3,-.5,.2],[.14,-.3,-.5,-.2]]) add(new T.ConeGeometry(.16,.5,9),hr,[x*1.15,.62,z],[t,0,u]) }
  if(hair==='tuft'){ for(const s of [-1,1]) for(let i=0;i<3;i++) add(ball,'#f4f0ea',[(.5+i*.06)*s,.05-i*.12,-.12],[0,0,.5*s],[.15,.12,.15]); for(let i=0;i<3;i++) add(new T.ConeGeometry(.045,.34,6),hr,[(i-1)*.08,.66,-.05],[-.2,0,(1-i)*.35]) }
  if(hair==='long'){ add(dome,hr,[0,.04,-.04],[-.12,0,0],[.615,.63,.605]); add(ball,hr,[0,-.22,-.22],[0,0,0],[.605,.7,.41]); for(const s of [-1,1]){ add(tube(.13,.5),hr,[.5*s,-.28,.05],[0,0,.08*s]); add(tube(.1,.34),shade(hr,1.1),[.45*s,-.2,.19],[.1,0,.1*s]) } if(!under) for(const s of [-1,1]) add(ball,hr,[.2*s,.42,.32],[.5,0,.5*s],[.26,.13,.16]) }
  if(hair==='blown'){ add(dome,hr,[0,.04,-.04],[-.1,0,0],[.625,.65,.615]); [[-.5,.25,.2,.28],[-.78,.16,.16,.24],[-.6,-.06,.24,.26],[-.95,-.02,.1,.18],[-.72,-.26,.18,.22],[-1.12,.2,.2,.13]].forEach(([x,y,a,r],i)=>add(ball,i%2?shade(hr,1.12):hr,[x,y,-.12],[0,0,a*2],[r*1.35,r*.7,r*.9])); if(!under) add(ball,hr,[.1,.44,.3],[.5,0,-.3],[.34,.14,.17]) }
  if(hair==='bun'){ add(dome,hr,[0,.04,-.05],[-.2,0,0],[.605,.61,.585]); add(ball,hr,[0,-.02,-.22],[0,0,0],[.51,.43,.41]); add(ball,hr,[0,.7,-.12],[0,0,0],.235); add(ring(.16,.035),shade(hr,.7),[0,.55,-.12],[Math.PI/2,0,0]) }
  if(hair==='curly') for(const [x,y,z,r] of [[0,.45,0,.34],[-.34,.36,.08,.3],[.34,.36,.08,.3],[-.5,.08,-.08,.28],[.5,.08,-.08,.28],[0,.3,-.36,.36],[-.34,.02,-.36,.32],[.34,.02,-.36,.32],[-.2,.5,.22,.22],[.2,.5,.22,.22],[-.48,-.2,-.16,.22],[.48,-.2,-.16,.22],[0,.62,-.1,.25],[-.42,.28,-.2,.26],[.42,.28,-.2,.26]]) add(ball,(x*7+y*9)%2>1?shade(hr,1.18):hr,[x,y,z],[0,0,0],r);
  const brim=(y,z)=>{ add(cyl(.475,.475,.045,26),shade(hc,.9),[0,y,z],[.13,0,0],[1,1,1.12]); add(ring(.47,.018),shade(hc,.75),[0,y+.004,z],[Math.PI/2+.13,0,0],[1,1.12,1]) };
  if(hat==='cap'){ add(dome,hc,[0,.13,-.02],[-.06,0,0],[.622,.57,.615]); brim(.19,.46); add(ball,shade(hc,.8),[0,.7,-.04],[0,0,0],[.06,.03,.06]); for(let i=0;i<3;i++) add(ring(.6,.009,Math.PI),shade(hc,.8),[0,.15,-.02],[0,i*Math.PI/3+.0,0],[1.04,.94,1]); add(ball,look[2]===hc?'#20242b':look[2],[0,.42,.5],[-.5,0,0],[.12,.1,.035]) }
  if(hat==='visor'){ add(cyl(.605,.62,.2,28),hc,[0,.23,-.01],[-.06,0,0]); brim(.18,.46) }
  if(hat==='band'){ add(cyl(.6,.605,.13,28),hc,[0,.27,-.01],[-.1,0,0]); add(ball,hc,[0,.22,-.6],[0,0,0],[.09,.08,.06]); for(const s of [-1,1]) add(tube(.035,.24),hc,[.07*s,.06,-.64],[.2,0,.25*s]) }
  if(hat==='bucket'){ add(lathe([[.6,.14],[.86,-.02],[.9,-.01],[.88,.02],[.6,.2],[.585,.24],[.5,.6],[.4,.72],[.001,.74]]),hc,[0,.06,-.01],[-.08,0,0]); add(ring(.592,.03),shade(hc,.72),[0,.3,-.02],[Math.PI/2-.08,0,0]) }
  if(hat==='cowboy'){ add(lathe([[.6,.12],[.98,.02],[1.02,.05],[.98,.08],[.6,.18],[.56,.3],[.5,.66],[.36,.76],[.001,.68]]),hc,[0,.08,-.02],[-.06,0,0],[1.06,1,.92]); for(const s of [-1,1]) add(ball,hc,[.92*s,.2,-.02],[0,0,.55*s],[.16,.05,.5]); add(ring(.578,.04),dark,[0,.31,-.02],[Math.PI/2-.06,0,0],[1.04,.92,1]) }
  if(hat==='flat'){ add(dome,hc,[0,.16,-.05],[-.1,0,0],[.66,.34,.68]); add(ball,hc,[0,.24,.42],[.25,0,0],[.5,.09,.28]); add(ball,shade(hc,.8),[0,.5,-.08],[0,0,0],[.06,.035,.06]) }
  if(hat==='top'){ add(lathe([[.58,.1],[.86,.06],[.89,.09],[.86,.12],[.56,.15],[.53,.5],[.57,1.02],[.001,1.03]]),hc,[0,.12,-.02],[-.06,0,0]); add(cyl(.56,.57,.15,26),'#e0a81e',[0,.36,-.03],[-.06,0,0]) }
  if(hat==='beanie'){ add(dome,hc,[0,.13,-.02],[-.1,0,0],[.63,.65,.625]); for(let i=0;i<6;i++) add(ring(.61,.015,Math.PI),shade(hc,.82),[0,.15,-.02],[0,i*Math.PI/6,0],[1.02,1.04,1]); add(ring(.59,.1),'#ffffff',[0,.17,-.01],[Math.PI/2-.1,0,0]); add(ball,'#ffffff',[0,.84,-.1],[0,0,0],.16) }
  if(hat==='phones'){ add(ring(.63,.045,Math.PI),hc,[0,.04,-.02],[0,0,0]); for(const s of [-1,1]){ add(cyl(.19,.19,.14,18),hc,[.62*s,-.02,0],[0,0,Math.PI/2]); add(cyl(.12,.12,.15,18),'#7fd0ff',[.63*s,-.02,0],[0,0,Math.PI/2]) } }
  if(hat==='goggles'){ add(cyl(.6,.605,.09,28),dark,[0,.32,-.01],[-.18,0,0]); for(const s of [-1,1]){ add(cyl(.17,.17,.12,20),hc,[.19*s,.36,.5],[Math.PI/2-.35,.2*s,0]); add(ball,'#bfe9ff',[.195*s,.38,.55],[-.35,.2*s,0],[.13,.13,.05]) } }
  return p;
}
const blendHex=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();
function body(look){
  const [,skin,shirt,shorts,,,,,,,,extra='']=look, p=[], add=(...a)=>p.push(part(...a)), [ex,ec]=extra.split(':'), s2=shade(skin,.92);
  for(const s of [-1,1]){
    add(ball,'#ffffff',[.27*s,.15,.04],[0,.18*s,0],[.185,.15,.26]); add(ball,'#ffffff',[.285*s,.125,.24],[0,.18*s,0],[.175,.115,.19]); add(ball,shirt==='#ffffff'?'#c9d3d8':shirt,[.262*s,.16,-.1],[0,.18*s,0],[.172,.13,.13]);
    add(new T.CapsuleGeometry(.185,.2,4,14),'#e9eef0',[.275*s,.055,.1],[Math.PI/2,0,0],[1,1,.24]); for(let i=0;i<3;i++) add(tube(.012,.12),'#b9c4ca',[.277*s,.235-i*.025,.13+i*.06],[0,0,Math.PI/2]);
    add(tube(.125,.16),skin,[.262*s,.56,-.005]); add(ball,skin,[.262*s,.47,-.03],[0,0,0],[.135,.17,.14]); add(ball,s2,[.262*s,.72,.07],[0,0,0],[.1,.09,.08]); add(cyl(.145,.135,.17,16),'#ffffff',[.265*s,.32,0]); add(cyl(.147,.145,.035,16),shirt==='#ffffff'?shorts:shirt,[.265*s,.37,0]);
    add(cyl(.2,.238,.46,18),shorts,[.25*s,.95,0],[0,0,.04*s]); add(ring(.232,.018),shade(shorts,.8),[.259*s,.73,0],[Math.PI/2,0,0]);
  }
  add(ball,shorts,[0,1.14,0],[0,0,0],[.5,.2,.4]); add(ring(.478,.038),dark,[0,1.225,0],[Math.PI/2,0,0],[1.02,.84,1]); add(new T.BoxGeometry(.13,.1,.04),'#e8c24a',[0,1.225,.41]); add(new T.BoxGeometry(.07,.05,.05),dark,[0,1.225,.415]);
  add(cyl(.145,.165,.26,16),skin,[0,2.39,0]);
  if(ex!=='scarf'){ add(ring(.195,.05),blendHex(shirt,'#ffffff',.2),[0,2.31,.02],[Math.PI/2+.12,0,0],[1.1,1,1]); for(const s of [-1,1]) add(ball,blendHex(shirt,'#ffffff',.2),[.1*s,2.25,.225],[.5,.2*s,.5*s],[.105,.06,.035]); if(ex!=='tie'&&ex!=='bow') for(let i=0;i<2;i++) add(ball,'#ffffff',[0,2.12-i*.12,.375+i*.02],[0,0,0],[.022,.022,.015]) }
  if(ex==='scarf'){ add(ring(.24,.1),ec,[0,2.33,.01],[Math.PI/2+.1,0,0],[1.08,1,1]); add(tube(.085,.42),ec,[.14,2.02,.36],[.12,0,.12],[1,1,.6]); add(tube(.085,.3),shade(ec,.88),[-.02,2.06,.38],[.1,0,-.1],[1,1,.6]) }
  if(ex==='bow'){ for(const s of [-1,1]) add(new T.ConeGeometry(.1,.17,10),ec,[.085*s,2.21,.36],[0,0,1.57*s],[1,1,.55]); add(ball,shade(ec,.8),[0,2.21,.38],[0,0,0],.04) }
  if(ex==='tie'){ add(ball,ec,[0,2.2,.35],[0,0,0],[.06,.05,.04]); add(new T.ConeGeometry(.1,.62,4),ec,[0,1.86,.42],[-.08,0,0],[1,1,.3]) }
  if(ex==='chain'){ add(ring(.27,.028),'#f2c53a',[0,2.16,.12],[Math.PI/2-.75,0,0],[1,1.05,1]); add(ball,'#f2c53a',[0,1.93,.425],[0,0,0],[.07,.07,.025]) }
  if(ex==='beads') for(let i=0;i<13;i++){ const a=(i/12-.5)*2.6; add(ball,i===6?'#e0457b':'#8a5432',[Math.sin(a)*.27,2.14-Math.cos(a)*.14+.06,.2+Math.cos(a)*.2],[0,0,0],i===6?.055:.038) }
  if(ex==='pack'){ add(new T.CapsuleGeometry(.32,.36,5,14),'#8a6a45',[0,1.82,-.5],[0,0,0],[1.15,1,.75]); add(new T.CapsuleGeometry(.13,.5,4,12),'#c9a36a',[0,2.4,-.5],[0,0,Math.PI/2]); for(const s of [-1,1]) add(ring(.3,.04,Math.PI*1.1),'#6a5030',[.28*s,1.95,.0],[0,Math.PI/2,-.1],[1.35,1,1]) }
  return p;
}
const hand = (skin,s=1) => [part(ball,skin,[0,-.83,0],[0,0,0],[.11,.125,.085]),part(tube(.035,.09),skin,[-.09*s,-.82,.05],[.2,0,-.6*s]),...[-1,0,1].map(i=>part(tube(.036,.09),skin,[.005,-.95,i*.052],[0,0,0]))];
const arm = (look,s) => [part(ball,look[2],[0,-.02,0],[0,0,0],[.165,.17,.165]),part(cyl(.15,.168,.3,16),look[2],[0,-.16,0]),part(ring(.166,.02),blendHex(look[10]||look[2],'#ffffff',.15),[0,-.31,0],[Math.PI/2,0,0]),part(tube(.092,.2),look[1],[0,-.42,0]),part(cyl(.094,.072,.28,14),look[1],[0,-.63,0]),...hand(look[1],s)];

// A caddie standing around. root.userData has the moving bits.
export function makeCaddie(id){
  const look=LOOK[id], root=new T.Group(), b=mesh(body(look)), h=mesh(head(look)), lids=blinkers(look); h.position.set(0,2.92,0); h.add(lids); root.add(b,torso(look),h);
  const arms=[-1,1].map(s=>{ const a=mesh(arm(look,s)); a.position.set(.55*s,2.1,0); a.rotation.z=.2*s; root.add(a); return a });
  if(id==='tim') root.scale.setScalar(.78); root.userData={id,head:h,arms,lids,hop:0,seed:Math.random()*9}; return root;
}
// Eyelids that pop in for a blink
function blinkers(look){ if(['shades','calm'].includes(look[8])) return new T.Group(); const s2=shade(look[1],.96), m=mesh([-1,1].flatMap(s=>[part(ball,s2,[.185*s,.06,.45],[0,.28*s,0],[.128,.15,.1]),part(tube(.014,.12),shade(look[1],.6),[.183*s,.0,.548],[0,.2*s,Math.PI/2])])); m.visible=false; return m }
// The golfer: same body, but both arms hold a club that swings as one
export function makeGolfer(){
  const look=LOOK.golfer, root=new T.Group(), top=new T.Group(), b=mesh(body(look)), h=mesh(head(look)), lids=blinkers(look);
  h.position.set(0,2.9,.12); h.rotation.x=.42; h.add(lids); top.add(torso(look),h);
  const tilt=new T.Group(), swing=new T.Group(), club=new T.Group(); tilt.position.set(0,2.02,.14); tilt.rotation.x=-.62; tilt.add(swing);
  const P=[]; for(const s of [-1,1]){ const A=new T.Vector3(.51*s,0,-.06), B=new T.Vector3(.04*s,-.98,.02), d=B.clone().sub(A), L=d.length(), q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),d.clone().normalize()), put=(g,c,t,sz)=>P.push({geo:g,color:c,m:new T.Matrix4().compose(A.clone().addScaledVector(d,t),q,new T.Vector3(...(sz||[1,1,1])))}); put(ball,look[2],.0,[.165,.17,.165]); put(cyl(.15,.17,.32,16),look[2],.15); put(ring(.166,.001),look[2],.2); put(tube(.094,L*.5),look[1],.56) }
  P.push(part(ball,'#ffffff',[-.03,-1,.03],[0,0,0],[.135,.13,.135]),part(tube(.04,.1),'#ffffff',[.05,-.94,.12],[.4,0,.5]),part(ball,look[1],[.03,-1.12,.04],[0,0,0],[.125,.125,.12]),part(tube(.038,.08),look[1],[-.05,-1.08,.13],[.3,0,-.5])); swing.add(mesh(P));
  club.position.set(0,-1.02,.03); swing.add(club);
  club.add(mesh([part(cyl(.05,.042,.46,12),'#20242b',[0,-.05,0]),part(ring(.048,.008),'#ff6a55',[0,-.26,0],[Math.PI/2,0,0]),part(cyl(.024,.018,1.25,10),'#eef3f5',[0,-.84,0])]));
  const heads={wood:mesh([part(ball,'#15181d',[.02,-1.5,.13],[0,0,0],[.16,.115,.23]),part(ball,'#ff6a55',[.02,-1.415,.13],[0,0,0],[.07,.045,.15]),part(new T.BoxGeometry(.03,.15,.28),'#c9d3d8',[.165,-1.5,.13])]),iron:mesh([part(new T.BoxGeometry(.05,.2,.32),'#c9d3d8',[.02,-1.47,.14],[0,0,-.25]),...[0,1,2].map(i=>part(new T.BoxGeometry(.012,.012,.24),'#6f7d85',[.055+i*.008,-1.43-i*.04,.15],[0,0,-.25]))]),wedge:mesh([part(new T.BoxGeometry(.05,.26,.32),'#e8c06a',[.02,-1.47,.14],[0,0,-.5])])};
  for(const k in heads) club.add(heads[k]);
  root.add(b,top); top.add(tilt);
  const set=a=>{ swing.rotation.z=a; club.rotation.z=a<0?a*.42:a*.35; top.rotation.y=-a*.16; h.rotation.y=a*.16+(a>1?.5*(a-1):0); h.rotation.x=.42-Math.max(0,a)*.14 };
  const hold=k=>{ const n={wood:'wood',banana:'wood',glass:'wood',cannon:'wood',wedge:'wedge',loyal:'wedge',putter:'iron'}[k]||'iron'; for(const q in heads) heads[q].visible=q===n };
  set(0); hold('wood'); root.userData={set,hold,lids,hop:0}; return root;
}

// Little round portraits for the menus, made from the same 3D heads
export function portraits(size=160){
  const out={}; let r; try{ r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}) }catch(e){ return out }
  r.setSize(size,size,false); r.toneMapping=T.NeutralToneMapping; r.toneMappingExposure=1.1;
  const s=new T.Scene(), cam=new T.PerspectiveCamera(26,1,.1,20); cam.position.set(.55,3.05,4.5); cam.lookAt(0,2.86,0);
  const key=new T.DirectionalLight('#fff4de',3); key.position.set(2,4,4); const rim=new T.DirectionalLight('#cfe6ff',2.2); rim.position.set(-3,3,-2); s.add(key,rim,new T.HemisphereLight('#ffffff','#8a7a6a',1.5));
  for(const id in LOOK){ if(id==='golfer') continue; const m=new T.Group(), b=mesh(body(LOOK[id])), h=mesh(head(LOOK[id])); h.position.y=2.92; h.rotation.y=.1; m.add(b,torso(LOOK[id]),h); s.add(m); s.background=new T.Color(LOOK[id][0]); r.render(s,cam); out[id]=r.domElement.toDataURL('image/webp',.9); s.remove(m); b.geometry.dispose(); h.geometry.dispose() }
  r.dispose(); r.forceContextLoss?.(); return out;
}
