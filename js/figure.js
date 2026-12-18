// Builds the little vinyl-toy people: the golfer and all the caddies.
import * as T from '../vendor/three.module.min.js';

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
export const vinyl = new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:0});
const mesh = parts => { const m=new T.Mesh(merge(parts),vinyl); m.castShadow=true; m.receiveShadow=true; return m };

const ball=new T.SphereGeometry(1,20,14), dome=new T.SphereGeometry(1,22,10,0,Math.PI*2,0,Math.PI/2), tube=(r,l)=>new T.CapsuleGeometry(r,l,5,12), cyl=(a,b,h,s=18)=>new T.CylinderGeometry(a,b,h,s), ring=(r,t,arc=Math.PI*2)=>new T.TorusGeometry(r,t,8,22,arc);
const lathe = pts => new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),22);
const dark='#1b1f24';
const shade=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();

// backdrop, skin, shirt, shorts, hat, hat colour, hair, hair colour, face
export const LOOK={
  golfer:['#2f9e6a','#f0b48a','#ffcf33','#27407f','cap','#ffffff','short','#5b3418','grin'],
  bob:['#2b8a63','#f0b48a','#ffffff','#2b8a63','cap','#ffd23f','short','#4a2c17','stache'], dale:['#c9502f','#d99a6c','#3356a8','#d8c48f','bucket','#e9d9a8','short','#6a3d1e','beard'],
  skip:['#2388d9','#f2bd96','#ffffff','#23356b','cap','#23356b','short','#e8e4da','beard'], juan:['#ff6a55','#c98a5a','#20242b','#e8e4da','','','short','#2a1a12','stache'],
  wendy:['#7fd0e0','#f5c9a8','#d93a22','#ffffff','','','blown','#d9572f','grin'], barb:['#ffd23f','#9c6239','#7a3fb0','#20242b','visor','#ffffff','curly','#20130c','grin'],
  molly:['#b5ec6a','#f5c9a8','#0f7f86','#ffffff','','','long','#f0b92f','oh'], pat:['#7a3fb0','#e3a878','#ffd23f','#20242b','visor','#ff6a55','long','#5b2f16','oh'],
  carl:['#23356b','#f0b48a','#4b63c4','#4b63c4','cap','#8fa4e8','short','#3a2416','glasses'], meg:['#d93a22','#8a5432','#e8eef0','#d93a22','','','bun','#17100b','glasses'],
  ike:['#8b9aa5','#d99a6c','#4f7690','#2b3a45','cap','#33566e','short','#2a1a12','beard'], sandy:['#e5bd62','#f2bd96','#0f9aa3','#e9d9a8','bucket','#ffffff','long','#b9752f','shades'],
  bert:['#ff9d5c','#f5c9a8','#2b8a63','#8a6a45','','','short','#dcdcdc','glasses'], pete:['#0f7f86','#8a5432','#c9502f','#5b6a38','cap','#b5ec6a','short','#17100b','grin'],
  gus:['#20242b','#f0b48a','#ff6a55','#20242b','','','short','#c9502f','shades'], tina:['#8fd3b4','#c98a5a','#7a3fb0','#ff9d5c','','','bun','#d93a22','grin'],
  moe:['#e8e4da','#6e4327','#ffffff','#ffffff','bucket','#ffffff','short','#17100b','glasses'], shelly:['#ff5fa2','#f5c9a8','#ffd23f','#ff5fa2','visor','#ff5fa2','curly','#f3d26b','shades'],
  norma:['#4a5568','#e3a878','#f2c53a','#4a5568','bucket','#f2c53a','long','#8c8c94','oh'], lou:['#3fae5a','#f2bd96','#3fae5a','#ffffff','cap','#ffffff','short','#d9572f','grin'],
  sal:['#bfe6ff','#f2bd96','#2388d9','#23356b','beanie','#d93a22','long','#3a2416','grin'], hank:['#ff7a1a','#c98a5a','#d93a22','#20242b','cap','#20242b','short','#17100b','shades'],
  cathy:['#1f8f4d','#9c6239','#1f8f4d','#20242b','visor','#ffd23f','bun','#20130c','grin'], mabel:['#ffffff','#8a5432','#ffffff','#e4483a','beanie','#e4483a','curly','#17100b','glasses']
};

export function head(look){
  const [,skin,,,hat,hc,hair,hr,f]=look, p=[], add=(...a)=>p.push(part(...a)), s2=shade(skin,.86);
  add(ball,skin,[0,0,0],[0,0,0],[.56,.57,.54]);
  for(const s of [-1,1]){ add(ball,skin,[.54*s,-.03,0],[0,0,0],[.09,.14,.1]); add(ball,s2,[.565*s,-.03,.015],[0,0,0],[.05,.08,.07]) }
  add(ball,s2,[0,-.07,.53],[0,0,0],[.085,.075,.08]);
  const eyes=()=>{ for(const s of [-1,1]){ add(ball,dark,[.19*s,.05,.49],[0,0,0],[.062,.085,.05]); add(ball,'#ffffff',[.19*s+.02,.085,.533],[0,0,0],.02) } };
  const brow=()=>{ for(const s of [-1,1]) add(tube(.022,.12),shade(hr||'#3a2416',.9),[.19*s,.2,.49],[0,0,Math.PI/2+.12*s]) };
  const smile=()=>add(ring(.15,.026,Math.PI*.8),'#7a2c24',[0,-.17,.475],[.22,0,Math.PI*1.1]);
  if(f!=='shades') eyes();
  if(f==='grin'){ brow(); add(ball,'#7a2c24',[0,-.25,.455],[.35,0,0],[.15,.085,.05]); add(ball,'#ffffff',[0,-.222,.478],[.35,0,0],[.125,.036,.04]) }
  if(f==='oh'){ brow(); add(ball,'#7a2c24',[0,-.27,.46],[.3,0,0],[.07,.085,.05]) }
  if(f==='stache'){ brow(); for(const s of [-1,1]) add(ball,shade(hr,.95),[.1*s,-.185,.5],[0,0,-.35*s],[.15,.062,.07]) }
  if(f==='beard'){ brow(); add(ball,hr,[0,-.24,.1],[.1,0,0],[.5,.4,.47]); for(const s of [-1,1]) add(ball,hr,[.09*s,-.165,.51],[0,0,-.25*s],[.12,.05,.06]); add(ball,'#7a2c24',[0,-.235,.555],[0,0,0],[.08,.028,.03]) }
  if(f==='glasses'){ for(const s of [-1,1]) add(ring(.135,.024),dark,[.19*s,.05,.535],[0,.12*s,0]); add(tube(.018,.06),dark,[0,.07,.56],[0,0,Math.PI/2]); smile() }
  if(f==='shades'){ for(const s of [-1,1]){ add(ball,dark,[.2*s,.05,.48],[0,.25*s,0],[.175,.12,.075]); add(ball,'#6d7a8c',[.2*s-.04,.09,.545],[0,.25*s,.4],[.05,.018,.02]); add(tube(.02,.4),dark,[.5*s,.07,.25],[Math.PI/2,0,0]) } add(tube(.022,.08),dark,[0,.08,.545],[0,0,Math.PI/2]); smile() }
  if(hair==='short'){ add(dome,hr,[0,.04,-.045],[-.18,0,0],[.595,.6,.58]); add(ball,hr,[0,-.02,-.2],[0,0,0],[.52,.42,.42]) }
  if(hair==='long'){ add(dome,hr,[0,.04,-.04],[-.12,0,0],[.61,.62,.6]); add(ball,hr,[0,-.22,-.22],[0,0,0],[.6,.68,.4]); for(const s of [-1,1]) add(tube(.13,.5),hr,[.5*s,-.28,.05],[0,0,.08*s]) }
  if(hair==='blown'){ add(dome,hr,[0,.04,-.04],[-.1,0,0],[.62,.64,.61]); [[-.5,.25,.2,.28],[-.78,.16,.16,.24],[-.6,-.06,.24,.26],[-.95,-.02,.1,.18],[-.72,-.26,.18,.22]].forEach(([x,y,a,r])=>add(ball,hr,[x,y,-.12],[0,0,a*2],[r*1.35,r*.7,r*.9])) }
  if(hair==='bun'){ add(dome,hr,[0,.04,-.05],[-.2,0,0],[.6,.6,.58]); add(ball,hr,[0,-.02,-.22],[0,0,0],[.5,.42,.4]); add(ball,hr,[0,.68,-.12],[0,0,0],.23) }
  if(hair==='curly') for(const [x,y,z,r] of [[0,.45,0,.34],[-.34,.36,.08,.3],[.34,.36,.08,.3],[-.5,.08,-.08,.28],[.5,.08,-.08,.28],[0,.3,-.36,.36],[-.34,.02,-.36,.32],[.34,.02,-.36,.32],[-.2,.5,.22,.22],[.2,.5,.22,.22],[-.48,-.2,-.16,.22],[.48,-.2,-.16,.22]]) add(ball,hr,[x,y,z],[0,0,0],r);
  const brim=(y,z)=>{ add(cyl(.47,.47,.045,24),shade(hc,.93),[0,y,z],[.13,0,0],[1,1,1.12]) };
  if(hat==='cap'){ add(dome,hc,[0,.13,-.02],[-.06,0,0],[.615,.56,.61]); brim(.19,.46); add(ball,hc,[0,.69,-.04],[0,0,0],[.06,.03,.06]) }
  if(hat==='visor'){ add(cyl(.6,.615,.2,26),hc,[0,.23,-.01],[-.06,0,0]); brim(.18,.46) }
  if(hat==='bucket') add(lathe([[.6,.14],[.86,-.02],[.9,-.01],[.88,.02],[.6,.2],[.585,.24],[.5,.6],[.4,.72],[.001,.74]]),hc,[0,.06,-.01],[-.08,0,0]);
  if(hat==='beanie'){ add(dome,hc,[0,.13,-.02],[-.1,0,0],[.625,.64,.62]); add(ring(.585,.1),'#ffffff',[0,.17,-.01],[Math.PI/2-.1,0,0],[1,1,1]); add(ball,'#ffffff',[0,.82,-.1],[0,0,0],.15) }
  return p;
}
function body(look){
  const [,skin,shirt,shorts]=look, p=[], add=(...a)=>p.push(part(...a));
  for(const s of [-1,1]){
    add(ball,'#ffffff',[.27*s,.13,.1],[0,.18*s,0],[.19,.14,.31]); add(cyl(.2,.2,.05,14),'#d8dde0',[.27*s,.03,.1],[0,.18*s,0],[.95,1,1.5]);
    add(tube(.135,.34),skin,[.26*s,.5,.0]); add(cyl(.155,.15,.12,14),'#ffffff',[.265*s,.27,.01]);
    add(tube(.215,.3),shorts,[.245*s,.93,0],[0,0,.04*s]);
  }
  add(ball,shorts,[0,1.16,0],[0,0,0],[.49,.27,.38]);
  add(lathe([[.001,1.18],[.47,1.2],[.5,1.3],[.49,1.6],[.5,1.85],[.46,2.1],[.33,2.27],[.17,2.34],[.001,2.35]]),shirt,[0,0,0],[0,0,0],[1,1,.8]);
  add(ring(.465,.035),dark,[0,1.235,0],[Math.PI/2,0,0],[1.03,.84,1]); add(ball,'#f2c53a',[0,1.235,.4],[0,0,0],[.06,.05,.03]);
  add(cyl(.15,.17,.25,14),skin,[0,2.38,0]); add(ring(.19,.05),shade(shirt,.88),[0,2.3,.02],[Math.PI/2+.12,0,0],[1.1,1,1]);
  return p;
}
const arm = (look,s) => [part(tube(.135,.16),look[2],[0,-.12,0]),part(tube(.092,.5),look[1],[0,-.45,0]),part(ball,look[1],[0,-.82,0],[0,0,0],.125)];

// A caddie standing around. root.userData has the moving bits.
export function makeCaddie(id){
  const look=LOOK[id], root=new T.Group(), b=mesh(body(look)), h=mesh(head(look)); h.position.set(0,2.92,0); root.add(b,h);
  const arms=[-1,1].map(s=>{ const a=mesh(arm(look,s)); a.position.set(.53*s,2.08,0); a.rotation.z=.2*s; root.add(a); return a });
  root.userData={id,head:h,arms,hop:0,seed:Math.random()*9}; return root;
}
// The golfer: same body, but both arms hold a club that swings as one
export function makeGolfer(){
  const look=LOOK.golfer, root=new T.Group(), torso=new T.Group(), b=mesh(body(look)), h=mesh(head(look));
  h.position.set(0,2.9,.12); h.rotation.x=.42; torso.add(h);
  const tilt=new T.Group(), swing=new T.Group(), club=new T.Group(); tilt.position.set(0,2.02,.14); tilt.rotation.x=-.62; tilt.add(swing);
  const P=[]; for(const s of [-1,1]){ const A=new T.Vector3(.5*s,0,-.06), B=new T.Vector3(.04*s,-.98,.02), d=B.clone().sub(A), L=d.length(), q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),d.clone().normalize()), put=(g,c,t,sz)=>P.push({geo:g,color:c,m:new T.Matrix4().compose(A.clone().addScaledVector(d,t),q,new T.Vector3(...(sz||[1,1,1])))}); put(tube(.14,.2),look[2],.14); put(tube(.095,L*.62),look[1],.55); }
  P.push(part(ball,'#ffffff',[-.02,-1,.03],[0,0,0],[.13,.12,.13]),part(ball,look[1],[.03,-1.1,.04],[0,0,0],[.125,.12,.12])); swing.add(mesh(P));
  club.position.set(0,-1.02,.03); swing.add(club);
  club.add(mesh([part(cyl(.05,.042,.42,10),'#20242b',[0,-.05,0]),part(cyl(.024,.02,1.25,8),'#dfe6ea',[0,-.82,0])]));
  const heads={wood:mesh([part(ball,'#20242b',[.02,-1.5,.12],[0,0,0],[.15,.11,.22]),part(ball,'#ff6a55',[.02,-1.42,.12],[0,0,0],[.08,.045,.12])]),iron:mesh([part(new T.BoxGeometry(.06,.2,.3),'#c9d3d8',[.02,-1.47,.13],[0,0,-.25])]),wedge:mesh([part(new T.BoxGeometry(.06,.24,.3),'#e0b45a',[.02,-1.47,.13],[0,0,-.5])])};
  for(const k in heads) club.add(heads[k]);
  root.add(b,torso); torso.add(tilt);
  const set=a=>{ swing.rotation.z=a; club.rotation.z=a<0?a*.42:a*.35; torso.rotation.y=-a*.16; h.rotation.y=a*.16-(a>1?.5*(a-1):0)*-1; h.rotation.x=.42-Math.max(0,a)*.14 };
  const hold=k=>{ for(const n in heads) heads[n].visible=n===(heads[k]?k:'iron') };
  set(0); hold('wood'); root.userData={set,hold,hop:0}; return root;
}

// Little round portraits for the menus, made from the same 3D heads
export function portraits(size=160){
  const out={}; let r; try{ r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}) }catch(e){ return out }
  r.setSize(size,size,false); r.toneMapping=T.NeutralToneMapping; r.toneMappingExposure=1.1;
  const s=new T.Scene(), cam=new T.PerspectiveCamera(26,1,.1,20); cam.position.set(.55,3.05,4.1); cam.lookAt(0,2.83,0);
  const key=new T.DirectionalLight('#fff4de',3); key.position.set(2,4,4); const rim=new T.DirectionalLight('#cfe6ff',2.2); rim.position.set(-3,3,-2); s.add(key,rim,new T.HemisphereLight('#ffffff','#8a7a6a',1.5));
  for(const id in LOOK){ if(id==='golfer') continue; const m=new T.Group(), b=mesh(body(LOOK[id])), h=mesh(head(LOOK[id])); h.position.y=2.92; h.rotation.y=.1; m.add(b,h); s.add(m); s.background=new T.Color(LOOK[id][0]); r.render(s,cam); out[id]=r.domElement.toDataURL('image/webp',.9); s.remove(m); b.geometry.dispose(); h.geometry.dispose() }
  r.dispose(); r.forceContextLoss?.(); return out;
}
