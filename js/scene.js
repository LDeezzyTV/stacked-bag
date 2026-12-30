// The 3D course: terrain, worlds, weather, the ball, the golfer and the camera.
// Yards become scene units with K. The hole runs away from the camera along -z.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {part,merge,vinyl,makeCaddie,makeGolfer} from './figure.js';
import {dice} from './rules.js';

const EDGE=10, RIVER=11, K=.25, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const col=c=>new T.Color(c), blend=(a,b,t)=>'#'+col(a).lerp(col(b),t).getHexString();
const hash2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash2(i,j),hash2(i+1,j),u),mix(hash2(i,j+1),hash2(i+1,j+1),u),v)};

/* ---------- How each world looks ---------- */
const LOOKS={
  meadow:{sky:['#2488e0','#c4ecff'],sun:['#fff3d2',3.1],amb:['#cfeaff','#5f9447',1.5],rough:'#4a9c3e',fair:['#86d24f','#78c545'],green:'#b0ea68',sand:'#f6e3ae',water:['#1577c4','#63c7f0'],tuft:'#3f8f38',tree:'round',leaf:['#3d9b48','#58b352','#2f8746','#79c255'],trunk:'#7a5230',back:'hills',far:['#7fc48c','#a5d8bd'],float:null},
  desert:{cliff:1,sky:['#3b9ad6','#ffe6bd'],sun:['#ffe9bd',3.5],amb:['#ffe9cf','#c07a45',1.35],rough:'#dca565',fair:['#b5cc62','#a7bf58'],green:'#d0e878',sand:'#fbebc4',water:['#1a93b5','#7fe0dc'],tuft:'#b98a3e',tree:'cactus',leaf:['#4f9a5c','#5fae66','#438a55'],trunk:'#b5623a',back:'mesa',far:['#c9683f','#e39a66'],float:null},
  alpine:{sky:['#3f8fd8','#e6f4ff'],sun:['#fff8ea',2.6],amb:['#e6f3ff','#9db4c8',1.5],rough:'#eaf2f8',fair:['#b4dfba','#a6d4ae'],green:'#8fdc98',sand:'#f2e6c2',water:['#6fc3e6','#dff6ff'],tuft:'#c3d6e2',tree:'pine',leaf:['#2f7a5c','#3a8a66','#276a52'],trunk:'#5d4330',back:'peaks',far:['#7f9ec0','#ffffff'],float:null},
  coast:{sky:['#1f93e0','#ffeeda'],sun:['#fff0d0',3.2],amb:['#d8f1ff','#8aa860',1.5],rough:'#6db04e',fair:['#97da5c','#89cd52'],green:'#bdf078',sand:'#fdeec2',water:['#0c8fc4','#74e3e8'],tuft:'#57a045',tree:'palm',leaf:['#46ab4e','#5bbd55','#38994a'],trunk:'#9a7248',back:'ocean',far:['#0f86bf','#58c9e0'],float:null},
  autumn:{sky:['#5b9fd0','#ffe5c4'],sun:['#ffe2ae',3],amb:['#ffeeda','#8a7038',1.35],rough:'#a9913f',fair:['#a6c653','#98b84a'],green:'#c8e26a',sand:'#f3dfae',water:['#23759c','#7cc7d8'],tuft:'#94772f',tree:'round',leaf:['#e2762b','#d9482b','#f0a531','#c93a2e'],trunk:'#5f4029',back:'hills',far:['#cf8f4e','#e6b877'],float:'leaf'},
  volcano:{cliff:1,sky:['#2c1626','#ff8a4a'],sun:['#ffb47a',2.4],amb:['#ffb79a','#4a2a35',1.35],rough:'#54434a',fair:['#93a552','#86984a'],green:'#bcd65a',sand:'#b99a84',water:['#e03a0c','#ffc53d'],tuft:'#6b4f4d',tree:'burnt',leaf:['#3c3036','#4c3d42'],trunk:'#352a2f',back:'volcano',far:['#4b2f3c','#7b4347'],float:'ember',glow:true},
  sakura:{sky:['#6fb4ee','#ffe9f1'],sun:['#fff0ea',2.8],amb:['#fff0f6','#8aa86a',1.5],rough:'#77b860',fair:['#a2dd70','#95d165'],green:'#c6f18c',sand:'#fbeccb',water:['#2e8fd0','#a5dcf6'],tuft:'#66a653',tree:'round',leaf:['#f7a8c8','#fbc4da','#ee8ab4','#ffd9e6'],trunk:'#5d3f39',back:'fuji',far:['#7f9cc6','#ffffff'],float:'petal'},
  moon:{cliff:1,sky:['#05060f','#1a1c34'],sun:['#f4f2ff',3.3],amb:['#8f9ad0','#45485e',.95],rough:'#8a8d9c',fair:['#b7bacb','#abaec0'],green:'#8fe6c8',sand:'#63667a',water:['#1fae6a','#b8ff8a'],tuft:null,tree:'crystal',leaf:['#7fd0ff','#c49bff','#8ff0d6'],trunk:'#6e7183',back:'moon',far:['#5c5f72','#8a8da0'],float:null,stars:1,glow:true}
};
// What the weather does to the light. t = how strongly the tint replaces the sky
const MOODS={
  clear:{}, rain:{sky:['#5a7288','#b4c4cd'],t:.85,sun:.45,amb:.95,fall:'rain',fog:[30,190]}, snow:{sky:['#8fa9c2','#e9f1f7'],t:.8,sun:.6,amb:1.1,fall:'snow',fog:[26,170]},
  storm:{sky:['#2a3344','#7c8796'],t:.92,sun:.3,amb:.85,fall:'rain',bolts:true,fog:[26,170]}, meteor:{sky:['#1b1038','#a8467c'],t:.8,sun:.65,amb:.95,stars:1,shooting:true},
  heat:{sky:['#e8913a','#ffe9ae'],t:.6,sun:1.2,amb:1.1,big:true,fall:'dust'}, fog:{sky:['#b9c6cc','#dfe6e8'],t:.95,sun:.35,amb:1.15,fog:[6,74]}, gale:{t:.35,sky:['#7f9aa8','#dbe4e4'],sun:.8,amb:1,fall:'wind'},
  moon:{}, aurora:{sky:['#071333','#1f5a6e'],t:.95,sun:.5,amb:.95,stars:1,aurora:1}, eclipse:{sky:['#0e0c22','#b8562f'],t:.8,sun:.8,amb:1.2,stars:.6,eclipse:1}, quake:{sky:['#8a7a63','#ead9b8'],t:.45,sun:.85,amb:1,fall:'dust'}
};

/* ---------- Shaders ---------- */
const fogBits=`uniform vec3 fogC; uniform vec2 fogR; varying float vD; vec3 foggy(vec3 c){ return mix(c,fogC,smoothstep(fogR.x,fogR.y,vD)); }`;
const skyMat=()=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:col('#fff')},hor:{value:col('#fff')},sunDir:{value:new T.Vector3(0,1,0)},sunC:{value:col('#fff')},size:{value:.045},stars:{value:0},aurora:{value:0},ecl:{value:0},flash:{value:0},time:{value:0},cloud:{value:.5},cloudC:{value:col('#fff')},shade:{value:col('#aac')}},
  vertexShader:`varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }`,
  fragmentShader:`varying vec3 d; uniform vec3 top,hor,sunDir,sunC; uniform float size,stars,aurora,ecl,flash,time,cloud; uniform vec3 cloudC,shade;
  float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=h3(vec3(i,1.)),b=h3(vec3(i+vec2(1,0),1.)),c=h3(vec3(i+vec2(0,1),1.)),e=h3(vec3(i+vec2(1,1),1.)); return mix(mix(a,b,f.x),mix(c,e,f.x),f.y); }
  float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*n2(p); p=p*2.03+vec2(3.1,1.7); a*=.5; } return v; }
  void main(){ vec3 n=normalize(d); float h=max(n.y,0.); vec3 c=mix(hor,top,pow(clamp(h,.0001,1.),.55));
    float a=acos(clamp(dot(n,sunDir),-1.,1.));
    if(ecl>.5){ float r=a/size; c+=vec3(1.,.72,.42)*exp(-max(r-1.,0.)*1.5)*.95; float ray=.5+.5*sin(atan(n.y-sunDir.y,n.x-sunDir.x)*9.); c+=vec3(1.,.85,.6)*exp(-max(r-1.,0.)*(2.2+ray*2.))*.6; c=mix(vec3(.015,.012,.03),c,smoothstep(.96,1.02,r)); }
    else { c+=sunC*exp(-a/size*.42)*.34; c=mix(c,sunC*1.15,1.-smoothstep(size*.94,size,a)); }
    if(stars>0.){ vec3 p=n*130.; vec3 g=floor(p); float s=h3(g); float tw=.6+.4*sin(time*2.+s*60.); float q=length(fract(p)-.5); c+=vec3(step(.985,s)*smoothstep(.34,.05,q)*tw*stars*smoothstep(.02,.3,n.y)); }
    if(aurora>0.&&n.y>.02){ vec2 p=n.xz/(n.y+.25); float w=n2(vec2(p.x*1.6+time*.05,p.y*.7))*2.4; float b=pow(.5+.5*sin(p.x*3.4+w*3.+time*.13),5.); float b2=pow(.5+.5*sin(p.x*2.3-w*2.4-time*.1+2.),6.); float m=smoothstep(.02,.2,n.y)*smoothstep(1.,.28,n.y); c+=(vec3(.18,1.,.62)*b+vec3(.62,.3,1.)*b2)*m*.85*aurora; }
    if(cloud>0.&&n.y>.015){ vec2 p=n.xz/(n.y+.16)*1.15+vec2(time*.006,0.); float w=fbm(p*1.3+fbm(p*.7)*.6); float edge=1.-cloud*.62; float m=smoothstep(edge,edge+.24,w)*smoothstep(.015,.16,n.y); float lit=fbm(p*1.3+sunDir.xz*.22+.04); vec3 cc=mix(cloudC,shade,smoothstep(.36,.74,lit+m*.14)); cc+=sunC*pow(max(dot(n,sunDir),0.),8.)*.22; c=mix(c,cc,m*.94); }
    c+=flash*vec3(.75,.8,1.); gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  
  #include <colorspace_fragment>
  }`});
const waterMat=()=>new T.ShaderMaterial({transparent:true,uniforms:{a:{value:col('#fff')},b:{value:col('#fff')},skyC:{value:col('#fff')},glow:{value:0},ice:{value:0},time:{value:0},light:{value:1},fogC:{value:col('#fff')},fogR:{value:new T.Vector2(50,300)}},
  vertexShader:`varying vec2 u; varying vec3 w; varying float vD; void main(){ u=uv*2.-1.; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 v=viewMatrix*p; vD=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader:`varying vec2 u; varying vec3 w; uniform vec3 a,b,skyC; uniform float glow,ice,time,light; ${fogBits}
  float wave(vec2 p,float t){ return sin(p.x*1.7+t*1.3+sin(p.y*1.1+t*.7)*1.2)*.5+sin(p.y*2.3-t*1.1+sin(p.x*.9-t*.5)*1.4)*.5; }
  void main(){ float r=length(u), t=time*(1.-ice); float v=wave(w.xz,t)*.5+.5, v2=wave(w.xz*2.3+3.,t*1.4)*.5+.5; vec3 c=mix(a,b,smoothstep(.25,1.,r)*.55+v*.22);
    if(glow>.5){ float crust=smoothstep(.42,.62,v*.6+v2*.4); c=mix(b*2.4,a*.5,crust); }
    else if(ice>.5){ float crack=smoothstep(.035,0.,abs(v-.5))*.5+smoothstep(.03,0.,abs(v2-.52))*.3; c=mix(c,vec3(1.),.28+crack); }
    else { vec3 e=normalize(cameraPosition-w); vec3 nn=normalize(vec3((v-.5)*.5,1.,(v2-.5)*.5)); float fr=pow(clamp(1.-dot(e,nn),0.,1.),3.); c=mix(c,skyC,.12+fr*.72); c+=smoothstep(.8,.97,v*v2*1.3)*.8; float foam=smoothstep(.86,.93,r+v*.035)*(1.-smoothstep(.97,1.,r)*.2); c=mix(c,vec3(1.),foam*.62); }
    c*=mix(light,1.,glow); gl_FragColor=vec4(foggy(c),smoothstep(1.,.985,r));
  #include <tonemapping_fragment>
  
  #include <colorspace_fragment>
  }`});
// Rain, snow, leaves, petals, dust and embers: points that wrap around the camera
const fallMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},cam:{value:new T.Vector3()},vel:{value:new T.Vector3()},box:{value:new T.Vector3(44,26,44)},sway:{value:0},px:{value:1},size:{value:1},shape:{value:0},c1:{value:col('#fff')},c2:{value:col('#fff')},op:{value:1}},
  vertexShader:`attribute float rnd; uniform float time,sway,px,size; uniform vec3 cam,vel,box; varying float r; varying float fade; void main(){ r=rnd; vec3 p=position*box+vel*time*(.75+rnd*.5); p.x+=sin(time*(1.+rnd)+rnd*40.)*sway; p.z+=cos(time*(.8+rnd)+rnd*70.)*sway; p=mod(p-cam,box)-box*.5+cam; p.y+=box.y*.25; vec4 v=viewMatrix*vec4(p,1.); fade=smoothstep(2.,7.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=size*(.6+rnd*.8)*px/max(1.,-v.z); }`,
  fragmentShader:`uniform float shape,op,time; uniform vec3 c1,c2; varying float r,fade; void main(){ vec2 p=gl_PointCoord-.5; float a;
    if(shape<.5) a=smoothstep(.5,.2,length(p)); else if(shape<1.5) a=smoothstep(.035,.0,abs(p.x+p.y*.06))*smoothstep(.5,.2,abs(p.y)); else if(shape<2.5){ float t=time*(1.+r*2.)+r*30.; p=mat2(cos(t),-sin(t),sin(t),cos(t))*p; p.y*=1.6+sin(t*1.7)*.9; a=smoothstep(.4,.34,length(p)); } else a=smoothstep(.03,0.,abs(p.y+p.x*.12))*smoothstep(.5,.1,abs(p.x));
    if(a<.02) discard; gl_FragColor=vec4(mix(c1,c2,r),a*op*fade);
  #include <colorspace_fragment>
  }`});
const FALLS={rain:{n:900,vel:[-3,-34,0],size:1.5,shape:1,c:['#dfeaf2','#b8ccd8'],op:.55},snow:{n:750,vel:[-1.2,-3.4,.4],size:.17,shape:0,c:['#ffffff','#f2f8ff'],op:.95,sway:.9},dust:{n:130,vel:[2.4,.4,.5],size:.13,shape:0,c:['#fff0cf','#f2c98a'],op:.5,sway:.8},wind:{n:70,vel:[-26,-1.2,0],size:4,shape:3,c:['#ffffff','#e6f0f0'],op:.5},leaf:{n:90,vel:[-2.4,-2.2,.3],size:.36,shape:2,c:['#e2762b','#f0b031'],op:1,sway:1.6},petal:{n:150,vel:[-2,-1.7,.3],size:.27,shape:2,c:['#ffc9de','#ffffff'],op:1,sway:1.4},ember:{n:150,vel:[.8,2.8,.2],size:.14,shape:0,c:['#ffb13d','#ff5a1a'],op:.95,sway:1.2}};

/* ---------- Trees and plants: foliage is tinted per tree, trunks are not ---------- */
const ico=(d=1)=>new T.IcosahedronGeometry(1,d), cyl=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s), W='#ffffff';
// A rounded clump of leaves. Normals point outward so it catches light like something soft
function clump(d,k,seed){
  const g=new T.IcosahedronGeometry(1,d), p=g.attributes.position, n=g.attributes.normal, v=new T.Vector3();
  if(d<3){ for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const q=1+(noise(v.x*2.6+seed,v.y*2.6+v.z*2.1+seed)-.5)*k+(noise(v.x*7+seed,v.y*7+v.z*6)-.5)*k*.45; n.setXYZ(i,v.x,v.y,v.z); p.setXYZ(i,v.x*q,v.y*q,v.z*q) } return g }
  // Up close: lots of small rounded puffs of leaves
  const puffs=Array.from({length:26},(_,i)=>{ const y=1-(i+.5)/13, r=Math.sqrt(1-y*y), a=i*2.39996+seed, w=hash2(i,seed); return new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(.93+w*.14) });
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); let m=0; for(const c of puffs){ const e=v.distanceToSquared(c); if(e<.2) m=Math.max(m,Math.sqrt(1-e/.2)) } const q=.86+m*.2+(noise(v.x*1.7+seed,v.y*1.7+v.z*1.4+seed)-.5)*k*.35; p.setXYZ(i,v.x*q,v.y*q,v.z*q) }
  soften(g); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).normalize(); const x=n.getX(i)*.6+v.x*.4, y=n.getY(i)*.6+v.y*.4, z=n.getZ(i)*.6+v.z*.4, l=Math.hypot(x,y,z); n.setXYZ(i,x/l,y/l,z/l) } return g }
// Share normals between touching faces, so a lumpy shape is shaded as one soft surface and not as flat tiles
function soften(g){ g.computeVertexNormals(); const p=g.attributes.position, n=g.attributes.normal, at=new Map, key=i=>`${Math.round(p.getX(i)*500)},${Math.round(p.getY(i)*500)},${Math.round(p.getZ(i)*500)}`; for(let i=0;i<p.count;i++){ const k=key(i), v=at.get(k)||[0,0,0]; v[0]+=n.getX(i); v[1]+=n.getY(i); v[2]+=n.getZ(i); at.set(k,v) } for(let i=0;i<p.count;i++){ const v=at.get(key(i)), l=Math.hypot(...v)||1; n.setXYZ(i,v[0]/l,v[1]/l,v[2]/l) } return g }
const shapes={}, roundBox=(w,h,d,r=.12,s=2)=>shapes[[w.toFixed(1),h.toFixed(1),d.toFixed(1),r,s]]??=new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2,h/2,d/2));
function lumpy(g,k,seed){ const p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), n=1+(noise(x*2.1+seed,y*2.1+z*1.7+seed)-.5)*k; p.setXYZ(i,x*n,y*n,z*n) } return soften(g) }
// Darker underneath, brighter on top, with a little speckle: fakes the shade inside a tree
function grade(g,lo=.5,hi=1.16,spk=.16){ const p=g.attributes.position,c=g.attributes.color; let a=1e9,b=-1e9; for(let i=0;i<p.count;i++){a=Math.min(a,p.getY(i));b=Math.max(b,p.getY(i))} for(let i=0;i<p.count;i++){ const k=mix(lo,hi,Math.pow((p.getY(i)-a)/(b-a||1),.8))+(hash2(Math.round(p.getX(i)*9),Math.round((p.getY(i)+p.getZ(i))*9))-.5)*spk; c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k) } return g }
const palmOf=(a,b)=>{ const g=new T.PlaneGeometry(.8,3.1,a,b); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i)+1.55, u=p.getX(i)/.4, w=Math.sin(Math.min(1,y/3.1*.92+.08)*Math.PI)**.6, cut=1-.28*(Math.round(y*5.4)%2)*Math.abs(u); p.setXYZ(i,p.getX(i)*w*cut,.6*Math.sin(y*.75)-y*y*.125-Math.abs(p.getX(i))*.42,y*.93) } g.computeVertexNormals(); return g }, palmLeaf=palmOf(6,9), palmFlat=palmOf(2,3);
const rocks=(a)=>a.map(([x,y,z,s,k])=>part(lumpy(ico(s>.7?3:2),.62,k),W,[x,y,z],[0,k,0],[s*1.2,s*.8,s]));
const TREES={
  round:(q=0)=>[{leaf:[part(clump(2+q,.42,1),W,[0,3.5,0],[0,0,0],[1.5,1.3,1.45]),part(clump(2+q,.4,5),W,[1,2.95,.35],[0,1,0],[.98,.85,.98]),part(clump(2+q,.4,9),W,[-.95,3.05,-.3],[0,2,0],[1.05,.9,1]),part(clump(1+q,.4,3),W,[.15,4.5,.1],[0,3,0],[.98,.8,.95]),part(clump(1+q,.4,7),W,[-.3,2.85,.95],[0,0,0],[.85,.7,.8]),part(clump(1+q,.4,11),W,[.45,3.1,-1],[0,0,0],[.9,.75,.85])],wood:[part(cyl(.15,.34,2.9,10),W,[0,1.35,0]),part(cyl(.07,.12,1.1,7),W,[.45,2.3,.1],[0,0,-.75]),part(cyl(.07,.12,1,7),W,[-.42,2.35,-.1],[0,0,.75]),part(new T.ConeGeometry(.5,.5,9),W,[0,.14,0])]},
    {leaf:[part(clump(2+q,.45,21),W,[0,3.2,0],[0,0,0],[1.05,1.5,1.05]),part(clump(2+q,.4,25),W,[.25,4.6,.1],[0,1,0],[.78,1,.78]),part(clump(1+q,.4,29),W,[-.45,2.5,.35],[0,2,0],[.75,.75,.75])],wood:[part(cyl(.12,.26,2.4,9),W,[0,1.1,0]),part(new T.ConeGeometry(.4,.4,9),W,[0,.1,0])]}],
  pine:(q=0)=>[{leaf:[0,1,2,3,4].map(i=>part(cyl(.05,1.55-i*.27,1.35,11+q*6),W,[0,1.7+i*.88,0],[0,i,.02*(i%2)])),wood:[part(cyl(.16,.28,1.4,9),'#5d4330',[0,.6,0]),...[0,1,2,3,4].map(i=>part(cyl(.02,1.2-i*.21,.72,11+q*6),W,[0,2.1+i*.89,0],[0,i,.02*(i%2)],[1.03,1,1.03]))],own:true},
    {leaf:[0,1,2,3].map(i=>part(cyl(.05,1.1-i*.22,1.2,10+q*6),W,[0,1.2+i*.78,0],[0,i,0])),wood:[part(cyl(.12,.2,1,8),'#5d4330',[0,.4,0]),...[0,1,2,3].map(i=>part(cyl(.02,.84-i*.17,.6,10+q*6),W,[0,1.56+i*.79,0],[0,i,0],[1.03,1,1.03]))],own:true}],
  palm:(q=0)=>[{leaf:[...Array.from({length:10},(_,i)=>part(q<0?palmFlat:palmLeaf,W,[1.02,5.15,0],[.12*(i%2),i/10*Math.PI*2,0])),...Array.from({length:5},(_,i)=>part(q<0?palmFlat:palmLeaf,W,[1.02,5.3,0],[-.35,i/5*Math.PI*2+.4,0],[.8,.8,.8]))],wood:[...Array.from({length:9},(_,i)=>part(cyl(.16-i*.006,.215-i*.007,.64,10),W,[.04+i*i*.0165,.3+i*.6,0],[0,0,-.04-i*.037])),...[0,1,2].map(i=>part(ico(1),'#8a5432',[1.02+Math.cos(i*2.1)*.24,4.95,Math.sin(i*2.1)*.24],[0,0,0],.17))],two:true}],
  cactus:(q=0)=>[{leaf:[part(ribbed(.48,3.1,q),W,[0,1.75,0]),part(ribbed(.28,1.3,q),W,[1.05,2.45,0]),part(new T.CapsuleGeometry(.25,.5,3,9),W,[.62,1.85,0],[0,0,Math.PI/2]),part(ribbed(.26,1.1,q),W,[-.98,2.05,0]),part(new T.CapsuleGeometry(.23,.4,3,9),W,[-.58,1.55,0],[0,0,Math.PI/2])],wood:[...rocks([[1.9,.2,.8,.62,4],[-1.5,.12,-.6,.42,8]]),part(ico(1),'#ff6a8a',[0,3.5,0],[0,0,0],[.22,.16,.22])]},
    {leaf:[part(ico(2),W,[0,.55,0],[0,0,0],[.75,.62,.75]),part(ico(2),W,[.75,.35,.35],[0,0,0],[.45,.38,.45])],wood:[part(ico(1),'#ffd23f',[0,1.18,0],[0,0,0],[.24,.14,.24]),...rocks([[-.95,.1,.4,.4,3]])]}],
  burnt:()=>[{leaf:rocks([[1.8,.45,.4,.95,2],[-1.4,.25,-.7,.62,6]]),wood:[part(cyl(.1,.34,3.6,8),W,[0,1.7,0],[0,0,.06]),part(cyl(.05,.12,1.7,6),W,[.62,3,0],[0,0,-.8]),part(cyl(.04,.1,1.5,6),W,[-.62,3.4,.1],[.2,0,.75]),part(cyl(.03,.08,1.1,6),W,[.1,3.9,-.4],[-.6,0,.1]),part(cyl(.02,.05,.8,5),W,[1.35,3.55,.1],[.2,0,-.3]),part(cyl(.02,.05,.7,5),W,[-1.2,4,.2],[0,0,.2])]},{leaf:rocks([[0,.5,0,1.2,12],[1,.2,.5,.6,14]]),wood:[part(new T.ConeGeometry(.3,1.5,6),W,[-.6,.6,-.5],[.1,0,.2])]}],
  crystal:()=>[{leaf:[[0,0,0,1.15,0],[.7,0,.2,.7,-.35],[-.6,0,.1,.8,.3],[.1,0,-.6,.6,.1],[.35,0,.55,.45,-.2]].map(([x,,z,s,q])=>part(new T.CylinderGeometry(0,.42*s,2.6*s,6),W,[x,s*1.5,z],[q*.5,x,q])).concat([[0,0,0,1.15,0],[.7,0,.2,.7,-.35],[-.6,0,.1,.8,.3]].map(([x,,z,s,q])=>part(new T.CylinderGeometry(.42*s,.34*s,.5*s,6),W,[x,.1,z],[q*.5,x,q]))),wood:rocks([[1.5,.15,-.6,.72,4],[-1.5,.05,.5,.46,7]]),shiny:true},{leaf:[part(new T.CylinderGeometry(0,.22,1.3,6),W,[0,.6,0],[.1,0,.2])],wood:rocks([[0,.35,0,1.1,21],[1.2,.1,.5,.5,23]]),shiny:true}]
};
function ribbed(r,h,q=0){ const g=new T.CapsuleGeometry(r,Math.max(.1,h-2*r),q>0?6:q<0?2:4,q>0?28:q<0?6:14), p=g.attributes.position; for(let i=0;i<p.count;i++){ const a=Math.atan2(p.getZ(i),p.getX(i)), k=1+Math.cos(a*7)*.09; p.setX(i,p.getX(i)*k); p.setZ(i,p.getZ(i)*k) } g.computeVertexNormals(); return g }
// A hipped roof with soft edges
const roofGeo=(()=>{ const g=new T.SphereGeometry(1,40,16,0,Math.PI*2,0,Math.PI/2), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), m=Math.max(Math.abs(x),Math.abs(z))||1, l=Math.hypot(x,z)||1, r=Math.hypot(x,z), k=mix(1,l/m,.86)*Math.min(1,(1-Math.acos(clamp(r))*0)); const t=1-y, w=Math.pow(clamp(t*1.02),.96); p.setXYZ(i,x/l*k*w,y,z/l*k*mix(w,1,.34)) } return soften(g) })();
// Simple stand-ins that only cast a shadow. The real models are far too detailed to draw a second time from the sun
const ghostMat=new T.ShaderMaterial({vertexShader:'void main(){ gl_Position=vec4(2.,2.,2.,1.); }',fragmentShader:'void main(){ gl_FragColor=vec4(0.); }'});
const ghost=(geo,n)=>{ const g=n?new T.InstancedMesh(geo,ghostMat,n):new T.Mesh(geo,ghostMat); g.castShadow=true; g.frustumCulled=!n; return g };
const hip=new T.ConeGeometry(Math.SQRT2,1,4).rotateY(Math.PI/4).translate(0,.5,0), box1=new T.BoxGeometry(1,1,1), caddieShade=merge([part(new T.CapsuleGeometry(.5,.8,3,10),W,[0,1.25,0]),part(new T.SphereGeometry(.86,14,10),W,[0,2.92,0]),...[-1,1].flatMap(k=>[part(new T.CapsuleGeometry(.13,.7,2,6),W,[.62*k,1.3,0],[0,0,.2*k]),part(new T.CapsuleGeometry(.17,.4,2,6),W,[.24*k,.35,0])])]);
// Little things on the ground, per world
const petal=(c,n=5)=>[...Array.from({length:n},(_,i)=>part(ico(0),c,[Math.cos(i/n*6.28)*.11,.34,Math.sin(i/n*6.28)*.11],[0,0,0],[.085,.035,.085])),part(ico(0),'#ffd23f',[0,.36,0],[0,0,0],.055),part(cyl(.015,.02,.34,4),'#3f8f38',[0,.17,0])];
const BITS={
  meadow:[petal('#ffffff'),petal('#ff7aa8'),[part(clump(2,.5,2),'#4fa348',[0,.35,0],[0,0,0],[.75,.55,.7]),part(clump(2,.5,4),'#5cb352',[.5,.25,.2],[0,0,0],[.5,.4,.45])]], sakura:[petal('#ff9ac2'),petal('#ffffff'),[part(clump(2,.5,2),'#f49ac0',[0,.35,0],[0,0,0],[.75,.55,.7])]],
  coast:[petal('#ff6a55'),[part(clump(2,.5,6),'#5aa84c',[0,.3,0],[0,0,0],[.8,.5,.7])],[part(lumpy(ico(3),.5,3),'#e9d9b8',[0,.15,0],[0,0,0],[.5,.3,.4])]], desert:[rocks([[0,.2,0,.6,3],[.7,.1,.3,.3,5]]).map(q=>({...q,color:'#c9744a'})),petal('#ff7a5a',6)], alpine:[rocks([[0,.25,0,.75,3],[.8,.1,.3,.4,5]]).map(q=>({...q,color:'#8fa0b4'})),[part(clump(2,.3,5),'#f7fbff',[0,.15,0],[0,0,0],[.9,.35,.8])]],
  autumn:[[part(cyl(.07,.1,.3,8),'#f4ead8',[0,.15,0]),part(new T.SphereGeometry(1,18,9,0,6.3,0,1.6),'#d93a22',[0,.28,0],[0,0,0],[.24,.2,.24])],[part(clump(2,.5,2),'#c9702f',[0,.3,0],[0,0,0],[.75,.5,.7])],rocks([[0,.18,0,.5,9]]).map(q=>({...q,color:'#8a8070'}))], volcano:[rocks([[0,.25,0,.8,3],[.8,.1,.3,.4,5]]).map(q=>({...q,color:'#33282e'})),[part(lumpy(ico(3),.5,4),'#ff6a1a',[0,.08,0],[0,0,0],[.42,.16,.35])]],
  moon:[rocks([[0,.2,0,.7,3],[.8,.08,.3,.36,5]]).map(q=>({...q,color:'#777a8a'})),[part(new T.TorusGeometry(.8,.16,6,18),'#74778a',[0,.02,0],[Math.PI/2,0,0],[1,1,.7])]]
};
// Ground texture: lots of tiny blades, used for both colour and bumps
let tileTex=null; function tile(){ if(tileTex) return tileTex; const n=512,c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d'); g.fillStyle='#808080'; g.fillRect(0,0,n,n); for(let i=0;i<9000;i++){ const x=Math.random()*n,y=Math.random()*n,l=5+Math.random()*11,a=-1.57+(Math.random()-.5)*1.5,v=50+Math.random()*165|0; g.strokeStyle=`rgba(${v},${v},${v},.62)`; g.lineWidth=1+Math.random()*1.3; for(const ox of [0,x>n-14?-n:x<14?n:0]) for(const oy of [0,y>n-14?-n:y<14?n:0]){ g.beginPath(); g.moveTo(x+ox,y+oy); g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l); g.stroke() } } tileTex=new T.CanvasTexture(c); tileTex.wrapS=tileTex.wrapT=T.RepeatWrapping; tileTex.anisotropy=8; return tileTex }
const GRADE={uniforms:{tDiffuse:{value:null},amt:{value:.3},hit:{value:0}},vertexShader:`varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec2 u; uniform sampler2D tDiffuse; uniform float amt,hit; void main(){ vec2 p=u-.5; float d=dot(p,p); vec4 c=texture2D(tDiffuse,u); if(hit>.001){ c.r=texture2D(tDiffuse,u+p*hit*.03).r; c.b=texture2D(tDiffuse,u-p*hit*.03).b; } c.rgb*=1.-d*amt*1.35; gl_FragColor=c; }`};

const TRUE=.15;   // how small the ball, flag and cup get up close on the pin. The flag is then about 9 feet tall next to the rings
export const RINGS=[30,15,6];   // feet from the cup: the pin's target rings
export class Stage{
  constructor(canvas,{calm=false,level=2}={}){
    const low=level===0; this.level=level; this.drama=1; this.cheerT=0; this.hitFx=0;
    this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); this.canvas=canvas;
    this.r.toneMapping=T.NeutralToneMapping; this.r.toneMappingExposure=1.08; this.r.shadowMap.enabled=true; this.r.shadowMap.type=T.PCFShadowMap; this.r.shadowMap.enabled=!low; this.pmrem=new T.PMREMGenerator(this.r);
    this.calm=calm; this.low=low; this.res=1; this.insetAt=0; this.solid=0; this.speed=1; this.time=0; this.tweens=new Set(); this.inset=0; this.shake=0; this.flash=0; this.follow=null;
    const s=this.s=new T.Scene(); s.fog=new T.Fog('#cfe',60,320);
    this.cam=new T.PerspectiveCamera(46,1,.3,900); this.eye=new T.Vector3(3,6,12); this.look=new T.Vector3(0,2,-10); this.eyeTo=this.eye.clone(); this.lookTo=this.look.clone(); this.ease=4;
    this.sun=new T.DirectionalLight('#fff',3); this.sun.castShadow=true; const c=this.sun.shadow.camera; c.left=c.bottom=-26; c.right=c.top=26; c.near=1; c.far=120; this.sun.shadow.mapSize.setScalar(level>1?2048:1536); this.sun.shadow.bias=-.0006; this.sun.shadow.normalBias=.03;
    this.hemi=new T.HemisphereLight('#fff','#888',1.5); s.add(this.sun,this.sun.target,this.hemi);
    this.sky=new T.Mesh(new T.SphereGeometry(600,32,20),skyMat()); this.sky.frustumCulled=false; this.sky.renderOrder=-10; s.add(this.sky);
    this.course=new T.Group(); this.back=new T.Group(); s.add(this.course,this.back);
    this.golfer=makeGolfer(); this.golfer.rotation.y=Math.PI/2; this.team=new T.Group(); this.crewGroup=new T.Group(); this.team.add(this.golfer,this.crewGroup); s.add(this.team);
    this.ball=new T.Mesh(new T.SphereGeometry(.17,28,20),new T.MeshStandardMaterial({color:'#ffffff',roughness:.3,emissive:'#ffffff',emissiveIntensity:.18})); this.ball.castShadow=true; s.add(this.ball);
    this.trail=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.6,fog:false,blending:T.AdditiveBlending,depthWrite:false}),26); this.trail.frustumCulled=false; this.trail.count=0; this.trailPts=[]; s.add(this.trail);
    // Other people's balls in a party, each with an arrow over it
    this.rivals=new T.InstancedMesh(merge([part(new T.SphereGeometry(.17,16,12),W,[0,.17,0]),part(new T.ConeGeometry(.2,.46,14),W,[0,1.15,0],[Math.PI,0,0])]),new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}),12); this.rivals.setColorAt(0,col('#fff')); this.rivals.frustumCulled=false; this.rivals.count=0; this.rivalList=[]; s.add(this.rivals);
    this.mark=new T.Group(); const rm=new T.MeshBasicMaterial({color:'#ffe27a',fog:false,toneMapped:false,transparent:true,side:T.DoubleSide});
    const ringM=new T.Mesh(new T.RingGeometry(.72,1,40),rm); ringM.rotation.x=-Math.PI/2; ringM.position.y=.12;
    const beam=new T.Mesh(new T.CylinderGeometry(.5,.8,9,20,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:col('#ffe27a')}},vertexShader:`varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying float h; uniform vec3 c; void main(){ gl_FragColor=vec4(c,pow(clamp(1.-h,0.,1.),1.6)*.62);
  #include <colorspace_fragment>
  }`})); beam.position.y=4.5; const far=new T.Mesh(new T.RingGeometry(.955,1,56),new T.MeshBasicMaterial({color:'#ffffff',fog:false,toneMapped:false,transparent:true,opacity:.7,side:T.DoubleSide,depthTest:false})); far.rotation.x=-Math.PI/2; far.position.y=.1; far.renderOrder=3; this.stray=far; far.visible=false; s.add(far); this.mark.add(ringM,beam); this.mark.userData={ring:ringM,beam}; this.mark.visible=false; s.add(this.mark);
    this.bits=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({roughness:.6}),170); this.bits.frustumCulled=false; this.bits.count=0; this.bitList=[]; this.bits.setColorAt(0,col('#fff')); s.add(this.bits);
    this.meteor=new T.Mesh(new T.IcosahedronGeometry(1.1,1),new T.MeshBasicMaterial({color:'#ffd08a',fog:false})); this.meteor.visible=false; this.boom=new T.PointLight('#ff8a3a',0,60,1.6); s.add(this.meteor,this.boom);
    const n=900,pos=new Float32Array(n*3),rn=new Float32Array(n); for(let i=0;i<n;i++){pos[i*3]=Math.random();pos[i*3+1]=Math.random();pos[i*3+2]=Math.random();rn[i]=Math.random()} const fg=new T.BufferGeometry(); fg.setAttribute('position',new T.BufferAttribute(pos,3)); fg.setAttribute('rnd',new T.BufferAttribute(rn,1));
    this.fall=new T.Points(fg,fallMat()); this.fall.frustumCulled=false; this.fall.visible=false; this.float=new T.Points(fg.clone(),fallMat()); this.float.frustumCulled=false; this.float.visible=false; s.add(this.fall,this.float);
    this.nature();
    this.post(); this.resize();
  }
  // Grass and leaves fill most of the screen and aren't shiny, so below High they skip the reflection math
  nature(){
    const rich=this.level>1; this.matte=o=>{ if(rich) return new T.MeshStandardMaterial(o); const {roughness,envMapIntensity,...q}=o; return new T.MeshLambertMaterial({...q,color:col('#fff').multiplyScalar(1.09)}) }; const matte=this.matte; for(const k of ['leafMat','woodMat','bitMat','fanMat','tuftMat']) this[k]?.dispose();
    this.leafMat=matte({vertexColors:true,roughness:.8}); this.woodMat=matte({vertexColors:true,roughness:.9}); this.sway??={value:0}; this.gust??={value:.06};
    const bend=(m,leafy)=>{ m.onBeforeCompile=sh=>{ sh.uniforms.uT=this.sway; sh.uniforms.uG=this.gust; if(leafy){ sh.uniforms.leafT={value:tile()}; sh.vertexShader='varying vec3 vL;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vL=position;'); sh.fragmentShader='varying vec3 vL; uniform sampler2D leafT;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float lf=(texture2D(leafT,vL.xy*.36+vL.z*.11).r+texture2D(leafT,vL.zy*.36+vL.x*.13).r)*.5; diffuseColor.rgb*=.5+lf;`) } sh.vertexShader='uniform float uT,uG;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.4; float k=max(position.y,0.); transformed.x+=sin(uT*1.6+ph)*uG*k*.35-uG*k*.25; transformed.z+=cos(uT*1.2+ph)*uG*k*.18;
      #endif`) } };
    bend(this.leafMat,true); this.bitMat=matte({vertexColors:true,roughness:.85}); bend(this.bitMat); this.fans??={value:0}; this.fanMat=matte({vertexColors:true,roughness:.7}); this.fanMat.onBeforeCompile=sh=>{ sh.uniforms.uT=this.sway; sh.uniforms.uC=this.fans; sh.vertexShader='uniform float uT,uC;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph=fract(instanceMatrix[3].x*3.7+instanceMatrix[3].z*1.9)*6.28; transformed.y+=abs(sin(uT*(5.+ph*.3)+ph))*(.05+uC*.95); transformed.x+=sin(uT*1.3+ph)*.06*position.y;
      #endif`) }; this.tuftMat=matte({vertexColors:true,roughness:1}); bend(this.tuftMat);
  }
  post(){ if(this.level<2){ this.comp=null; return } const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}); this.comp=new EffectComposer(this.r,rt); this.comp.addPass(new RenderPass(this.s,this.cam)); this.bloom=new UnrealBloomPass(new T.Vector2(4,4),.34,.55,.86); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass()); this.grade=new ShaderPass(GRADE); this.comp.addPass(this.grade) }
  /* ---------- Size and quality ---------- */
  resize(){ const w=this.canvas.clientWidth||390,h=this.canvas.clientHeight||700; this.w=w; this.h=h; const dpr=devicePixelRatio||1, pr=Math.max(Math.min(dpr,.8),Math.min(dpr,2,Math.sqrt([7e5,1.1e6,3.4e6][this.level]/(w*h)))*this.res); /* slow phones get fewer pixels; the aiming line is drawn over the 3D so it stays sharp */ this.r.setPixelRatio(pr); this.r.setSize(w,h,false); if(this.comp){ this.comp.setPixelRatio(pr); this.comp.setSize(w,h); this.bloom.resolution.set(w*pr/2,h*pr/2) } this.frameView() }
  // How long a frame takes start to finish, in ms. Reading a pixel back waits for the graphics card to finish drawing
  bench(n=5){ const gl=this.r.getContext(), px=new Uint8Array(4), ms=[]; this.draw(); for(let i=0;i<n;i++){ const t=performance.now(); this.draw(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); ms.push(performance.now()-t); if(i&&ms[i]>40&&ms[i-1]>40) break } ms.sort((a,b)=>a-b); return ms[ms.length>>1] }   // a slow card gives up after two frames, so the wait stays short
  // Auto graphics: draw fewer pixels before giving up any detail
  setRes(v){ v=+v||1; if(v===this.res) return; this.res=v; this.resize() }
  // px = how much of the bottom the cards take up, solid = how much of that you can't see through
  setInset(px,solid=0){ this.solid=solid; if(Math.abs(px-this.inset)<2) return; this.insetAt=performance.now(); this.inset=px; this.frameView() }
  frameView(){ const free=Math.max(160,this.h-this.inset), a=this.w/this.h; let t=Math.tan(23.5*Math.PI/180)*this.h/free; const half=t*a; if(half<.44) t*=.44/half; this.cam.fov=2*Math.atan(t)*180/Math.PI; this.cam.aspect=a; this.cam.setViewOffset(this.w,this.h,0,(this.h-free)/2,this.w,this.h); this.cam.updateProjectionMatrix(); const px=this.h*this.r.getPixelRatio()/(2*t); this.fall.material.uniforms.px.value=this.float.material.uniforms.px.value=px }
  setLevel(v,build=true){ if(v===this.level) return; this.level=v; this.low=v===0; this.r.shadowMap.enabled=v>0; this.sun.shadow.mapSize.setScalar(v>1?2048:1536); this.sun.shadow.map?.dispose(); this.sun.shadow.map=null; this.comp?.dispose(); this.post(); this.nature(); this.s.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)}); this.resize(); if(this.H&&build) this.setHole(this.H) }

  /* ---------- Where things are ---------- */
  cx(y){ const H=this.H; return H.bend*Math.min(8,H.pin*K*.07)*Math.sin(clamp(y/H.pin,-.1,1.25)*2.4) }
  // What runs down the sides. q = how far past the edge of the rough, in scene units
  side(x,z){ const d=x-this.cx(-z/K), k=this.H.edge?.[d<0?0:1]; return [k,Math.abs(d)-EDGE] }
  blocked(x,z,pad=1.2){ if(this.gate&&Math.hypot(x-this.gate[0],z-this.gate[1])<6.5) return true; const [k,q]=this.side(x,z); return k==='water'?q>-pad&&q<RIVER+pad:k==='out'?q>-pad:false }
  base(z){ return (noise(z*.035,7)-.5)*1.1-(noise(0,7)-.5)*1.1 }
  up(x,z){
    const H=this.H, y=-z/K, d=Math.abs(x-this.cx(y)); let h=(noise(x*.09+50,z*.09)-.5)*.7*smooth(0,6,d)+(noise(z*.035,7)-.5)*1.1; h-=(noise(0,7)-.5)*1.1;
    h+=smooth(8,36,d)*(1.2+noise(x*.05+9,z*.05+H.look*50)*5.2);
    for(const z0 of this.zones){ const e=((x-z0.x)/z0.w)**2+((z-z0.z)/z0.l)**2; if(e>3) continue;
      if(z0.t==='green') h+=(1-smooth(.75,2.4,e))*.45; else if(z0.t==='water') h=mix(h,z0.y-.75,1-smooth(.55,1.35,e)); else h=mix(h,z0.y-(z0.t==='crater'?.5:.34),1-smooth(.3,1.05,e)) }
    const [k,q]=this.side(x,z); if(k==='water') h=mix(h,this.base(z)-.95,smooth(-.5,.9,q)*(1-smooth(RIVER-.6,RIVER+1.6,q))); else if(k==='out'&&this.L.cliff) h-=smooth(.3,2.4,q)*15+smooth(2,30,q)*5;
    return h;
  }
  // A spot on the course: yards up the hole, or [yards up, yards to the side]
  // How high the drawn grass is, which is a hair off up() between its corners. It only shows when the camera is close and the ball is small
  lie(x,z){ const G=this.grid; if(!G) return this.up(x,z); let i=0, j=G.segX; while(j-i>1){ const m=i+j>>1; if(G.xs[m]>x) j=m; else i=m } const v=clamp((z-G.z1)/G.len)*G.segZ, k=Math.min(G.segZ-1,Math.floor(v)), fz=v-k, fx=clamp((x-G.xs[i])/(G.xs[i+1]-G.xs[i])), h=(c,r)=>G.a[(r*(G.segX+1)+c)*3+1];
    return fx+fz<1?h(i,k)+(h(i+1,k)-h(i,k))*fx+(h(i,k+1)-h(i,k))*fz:h(i+1,k+1)+(h(i,k+1)-h(i+1,k+1))*(1-fx)+(h(i+1,k)-h(i+1,k+1))*(1-fz) }
  turf(y){ const x=this.cx(y[0])+y[1]*K, z=-y[0]*K; return new T.Vector3(x,this.lie(x,z),z) }
  at(y){ const s=y.length?y[1]:0, v=y.length?y[0]:y, x=this.cx(v)+s*K, z=-v*K; return new T.Vector3(x,this.up(x,z),z) }

  /* ---------- Build a hole ---------- */
  // pause: pass a function to wait on between steps, so a loading screen can keep moving. A newer hole takes over from one still being built
  setHole(H,pause){
    const job=this.job=(this.job||0)+1; this.building=!!pause; this.H=H; this.zoomTo=1; this.snug=0; this.rest=null; this.grid=null; this.ringsHide(); if(this.trace) this.trace.visible=this.glow.visible=false; const L=this.L=LOOKS[H.world], mood=MOODS[H.weather]||{}, r=dice('trees'+H.look), bgone=g=>{g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material?.map)o.material.map.dispose();if(o.isInstancedMesh)o.dispose()});g.clear()};
    bgone(this.course); bgone(this.back); this.zones=[]; this.waters=[]; this.path=null; this.gate=null;
    const base=y=>(noise(-y*K*.035,7)-.5)*1.1-(noise(0,7)-.5)*1.1;
    const zone=(t,a,b,w,c=0)=>{ const m=(a+b)/2; this.zones.push({t,a,b,x:this.cx(m)+c*K,z:-m*K,l:Math.max(1.1,(b-a)*K/2+.35),w,y:base(m)}) };
    zone('green',H.green[0],H.green[1],H.gw*K,H.gs); H.haz.forEach(h=>zone(h.t,h.a,h.b,h.w*K,h.c));
    if(L.back==='fuji'){ const d=H.edge?.[0]==='water'?-1:H.edge?.[1]==='water'?1:0, z=d?-Math.min(H.pin*K*.62,58):-(H.oob*K+11); this.gate=[this.cx(-z/K)+d*(EDGE+RIVER/2),z] }
    // light and sky
    const t=mood.t||0, top=blend(L.sky[0],(mood.sky||L.sky)[0],t), hor=blend(L.sky[1],(mood.sky||L.sky)[1],t), U=this.sky.material.uniforms, night=!!(mood.stars||L.stars);
    U.top.value.set(top); U.hor.value.set(hor); U.stars.value=mood.stars||L.stars||0; U.aurora.value=mood.aurora||0; U.ecl.value=mood.eclipse||0; U.size.value=mood.eclipse?.085:mood.big?.12:.05;
    const dir=new T.Vector3(mood.eclipse?.16:.42,mood.eclipse?.36:.62,mood.eclipse?-1:-.55).normalize(); U.sunDir.value.copy(dir); U.sunC.value.set(mood.t>.8&&!mood.eclipse&&!mood.stars?hor:L.sun[0]); if(mood.stars&&!mood.eclipse) U.sunC.value.set('#e9ecff');
    this.sunDir=new T.Vector3(.55,.95,.42).normalize(); this.sun.color.set(blend(L.sun[0],night?'#b9c8ff':'#ffffff',night&&!L.glow?.6:0)); this.sun.intensity=L.sun[1]*(mood.sun??1); this.hemi.color.set(blend(L.amb[0],hor,t*.4)); this.hemi.groundColor.set(L.amb[1]); this.hemi.intensity=this.hemiBase=L.amb[2]*(mood.amb??1);
    const len=H.oob*K, fog=mood.fog||[70,330+len*.4]; this.s.fog.color.set(hor); this.s.fog.near=fog[0]; this.s.fog.far=Math.max(fog[1],mood.fog?0:len+160); this.light=clamp((mood.sun??1)*.55+.45);
    U.cloud.value=L.stars||mood.stars?0:H.weather==='fog'?0:mood.t>.7?.95:H.weather==='heat'?.45:.74; U.cloudC.value.set(blend('#ffffff',hor,t*.55)); U.shade.value.set(blend(blend(top,'#ffffff',.5),hor,.35)).multiplyScalar(mood.t>.7?.72:.93); this.skyTint=blend(top,hor,.45);
    const es=new T.Scene(), dome=new T.Mesh(this.sky.geometry,this.sky.material); es.add(dome); this.env?.dispose(); this.env=this.pmrem.fromScene(es,.03,1,900); this.s.environment=this.env.texture; this.s.environmentIntensity=night?.5:.32; this.hemi.intensity=this.hemiBase=this.hemiBase*.74;
    if(this.bloom){ this.bloom.strength=L.glow?.5:night?.42:.3; this.bloom.threshold=night||L.glow?1.15:1.45 }
    this.mood=mood; this.gust.value=H.weather==='gale'?.34:H.weather==='storm'?.2:L.tree==='crystal'?0:.06;
    this.setFall(this.fall,mood.fall); this.setFall(this.float,mood.fall==='rain'||mood.fall==='snow'?null:L.float);
    if(pause) return (async()=>{ for(const step of [()=>this.ground(),()=>this.scenery(r),()=>{ this.backdrop(); this.placeFlag(); this.hideAim() }]){ await pause(); if(job!==this.job) return; step() } this.building=false; await pause() })();
    this.ground(); this.scenery(r); this.backdrop(); this.placeFlag(); this.hideAim();
  }
  setFall(p,name){ const f=FALLS[name]; p.visible=!!f; if(!f) return; const U=p.material.uniforms; p.geometry.setDrawRange(0,Math.floor(f.n*(this.low?.5:1))); U.vel.value.set(...f.vel); U.size.value=f.size; U.shape.value=f.shape; U.c1.value.set(f.c[0]); U.c2.value.set(f.c[1]); U.op.value=f.op; U.sway.value=f.sway||0 }
  ground(){
    const H=this.H, L=this.L, z0=26, z1=-(H.oob*K+70), len=z0-z1, wide=150, tw=52, segZ=Math.round(len/[1.05,.74,.5][this.level]), segX=[72,104,128][this.level];
    const g=new T.PlaneGeometry(1,1,segX,segZ), p=g.attributes.position, uv=g.attributes.uv, tint=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){ const u=p.getX(i)*2, x=Math.sign(u)*(Math.abs(u)*.22+Math.abs(u)**2.6*.78)*wide/2, z=mix(z1,z0,p.getY(i)*-1+.5); p.setXYZ(i,x,this.up(x,z),z); uv.setXY(i,clamp(x/tw+.5,.004,.996),(z-z1)/len); const n=.86+noise(x*.07,z*.07)*.2+noise(x*.35,z*.35)*.06; tint.set([n,n,n],i*3) }
    this.grid={a:p.array,z1,len,segX,segZ,xs:Array.from({length:segX+1},(_,i)=>p.getX(i))};
    g.setAttribute('color',new T.BufferAttribute(tint,3)); g.computeVertexNormals();
    const tex=new T.CanvasTexture(this.paint(z1,len,tw)); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=this.level>1?8:4; tex.flipY=false; tex.needsUpdate=true;
    const wet=H.weather==='rain'||H.weather==='storm', bump=tile().clone(); bump.repeat.set(tw/3.4,len/3.4); bump.anisotropy=this.level>1?8:2; bump.needsUpdate=true; this.bump?.dispose(); this.bump=bump;
    const gm=(wet?o=>new T.MeshStandardMaterial(o):this.matte)({map:tex,vertexColors:true,roughness:wet?.55:.93,bumpMap:bump,bumpScale:L.tree==='pine'?.5:1.1,envMapIntensity:wet?1.3:.5}); gm.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float near=smoothstep(95.,6.,vViewPosition.z); float a1=texture2D(bumpMap,vBumpMapUv).r, a2=texture2D(bumpMap,vBumpMapUv*.23+.37).r; diffuseColor.rgb*=mix(1.,.5+a1,near*${L.tree==='pine'?'.2':'.42'})*(.8+.4*a2);`) };
    const m=new T.Mesh(g,gm); m.receiveShadow=true; this.course.add(m);
    for(const z of this.zones) if(z.t==='water') this.pool(z);
    for(const d of [-1,1]) if(H.edge?.[d<0?0:1]==='water') this.river(d);
    // craters glow for a while
    for(const z of this.zones) if(z.t==='crater'){ const c=new T.Mesh(new T.TorusGeometry(1,.16,8,30),new T.MeshStandardMaterial({color:blend(L.rough,'#2a2022',.6),roughness:1})); c.rotation.x=-Math.PI/2; c.scale.set(z.w*.92,z.l*.95,1.6); c.position.set(z.x,z.y+.02,z.z); c.castShadow=true; const hot=new T.Mesh(new T.CircleGeometry(1,26),new T.MeshBasicMaterial({color:'#ff7a2a',transparent:true,opacity:.5})); hot.rotation.x=-Math.PI/2; hot.scale.set(z.w*.4,z.l*.45,1); hot.position.set(z.x,z.y-.42,z.z); this.course.add(c,hot) }
  }
  // Paints the course from above: rough, mowed stripes, green, sand
  paint(z1,len,tw){
    const H=this.H, L=this.L, sx=[768,1536,2048][this.level], sy=Math.min(this.low?3072:4096,Math.round(len*sx/tw)), c=this.paper??=document.createElement('canvas'); /* one canvas for every hole: phones are slow to give the memory back */ c.width=sx; c.height=sy; const g=c.getContext('2d'), kx=sx/tw, ky=sy/len, X=x=>(x+tw/2)*kx, Y=z=>(z-z1)*ky, r=dice('paint'+H.look);
    g.fillStyle=L.rough; g.fillRect(0,0,sx,sy);
    const blob=(n,cs,s,a)=>{ g.globalAlpha=a; for(let i=0;i<n;i++){ g.fillStyle=cs[i%cs.length]; const x=X((r()-.5)*tw*.94),y=r()*sy,w=s*(.5+r())*kx; g.beginPath(); g.ellipse(x,y,w,w*.7,r()*3,0,7); g.fill() } g.globalAlpha=1 };
    blob(len*1.4,[blend(L.rough,'#000000',.12),blend(L.rough,'#ffffff',.1)],1.7,.15); blob(len*(this.low?14:30),[blend(L.rough,'#000000',.22),blend(L.rough,'#ffffff',.2)],.085,.2);
    const strip=(a,b,half,paint)=>{ g.beginPath(); const N=60; for(let i=0;i<=N;i++){const y=mix(a,b,i/N);g.lineTo(X(this.cx(y)-half(i/N)),Y(-y*K))} for(let i=N;i>=0;i--){const y=mix(a,b,i/N);g.lineTo(X(this.cx(y)+half(i/N)),Y(-y*K))} g.closePath(); paint() };
    const end=t=>Math.sqrt(Math.max(0,1-Math.max(0,(Math.abs(t-.5)-.44)/.06)**2)), wob=t=>end(t)*(5.4+Math.sin(t*9+H.look*20)*.7);
    const fa=Math.max(12,H.rough), fb=H.green[0]+8;
    if(fb-fa>14){ strip(fa-5,fb+1,t=>wob(t)+.55*end(t),()=>{g.fillStyle=blend(L.rough,L.fair[0],.5);g.fill()});
      strip(fa,fb,wob,()=>{ g.save(); g.clip(); g.fillStyle=L.fair[0]; g.fillRect(0,0,sx,sy); g.fillStyle=L.fair[1]; for(let y=0,i=0;y<H.oob;y+=11,i++) if(i%2) g.fillRect(0,Y(-(y+11)*K),sx,11*K*ky); g.globalAlpha=.1; for(let i=0;i<len*30;i++){g.fillStyle=i%2?'#ffffff':'#0a2a0a';g.fillRect(X((r()-.5)*15+0),r()*sy,1.5,4)} g.restore(); g.globalAlpha=1 }) }
    if(H.path){ const pa=40, pb=H.green[0]-25; if(pb>pa+20) for(const [hw,c] of [[1.35,blend(L.rough,'#3a3a3a',.35)],[1.12,L.tree==='pine'?'#b9c4cc':'#cfc6b4'],[.07,'#ffffff55']]){ g.beginPath(); for(let i=0;i<=70;i++){ const y=mix(pa,pb,i/70); g[i?'lineTo':'moveTo'](X(this.cx(y)+H.path*29.5*K),Y(-y*K)) } g.lineWidth=hw*2*kx; g.lineCap='round'; g.strokeStyle=c; if(hw<.1) g.setLineDash([10,14]); g.stroke(); g.setLineDash([]) } }
    // tee box
    g.fillStyle=blend(L.fair[0],L.rough,.35); g.beginPath(); g.roundRect(X(-3.4),Y(-2.4),6.8*kx,6.4*ky,14); g.fill(); g.fillStyle=L.fair[0]; g.beginPath(); g.roundRect(X(-3),Y(-2),6*kx,5.6*ky,12); g.fill(); g.fillStyle=L.fair[1]; for(let i=0;i<3;i++) g.fillRect(X(-3+i*2),Y(-2),1*kx,5.6*ky);
    const oval=(z,k,f)=>{ g.fillStyle=f; g.beginPath(); g.ellipse(X(z.x),Y(z.z),z.w*k*kx,z.l*k*ky,0,0,7); g.fill() };
    for(const z of this.zones){
      if(z.t==='green'){ oval(z,1.32,L.fair[1]); oval(z,1.16,blend(L.fair[0],L.green,.45)); oval(z,1,L.green); g.save(); g.beginPath(); g.ellipse(X(z.x),Y(z.z),z.w*kx,z.l*ky,0,0,7); g.clip(); g.globalAlpha=.16; g.fillStyle='#ffffff'; for(let i=-8;i<8;i+=2) g.fillRect(X(z.x+i*.9),0,.9*kx,sy); g.restore(); g.globalAlpha=1 }
      else if(z.t==='sand'){ oval(z,1.14,blend(L.rough,'#000000',.16)); oval(z,1.02,L.sand); g.globalAlpha=.16; g.strokeStyle='#8a6a3a'; g.lineWidth=1.6; for(let i=1;i<7;i++){g.beginPath();g.ellipse(X(z.x),Y(z.z),z.w*kx*i/7,z.l*ky*i/7,0,0,7);g.stroke()} g.globalAlpha=1 }
      else if(z.t==='crater'){ oval(z,1.35,blend(L.rough,'#1a1214',.45)); oval(z,1.02,'#3a2a2a'); oval(z,.6,'#5a2c1e') }
      else { oval(z,1.12,blend(L.glow?'#2a1c22':L.sand,L.rough,.3)); oval(z,.95,blend(L.water[0],'#000000',.35)) }
    }
    return c;
  }
  pool(z){ const m=new T.Mesh(new T.PlaneGeometry(2,2),waterMat()), U=m.material.uniforms, L=this.L; U.a.value.set(L.water[0]); U.b.value.set(L.water[1]); U.glow.value=this.H.world==='volcano'?1:0; U.ice.value=this.H.weather==='snow'?1:0; U.light.value=this.light; U.skyC.value.set(this.skyTint); U.fogC.value=this.s.fog.color; U.fogR.value.set(this.s.fog.near,this.s.fog.far); m.rotation.x=-Math.PI/2; m.scale.set(z.w*1.02,z.l*1.02,1); m.position.set(z.x,z.y-.16,z.z); m.renderOrder=2; this.waters.push(U); this.course.add(m);
    if(L.glow&&this.H.world==='volcano'&&this.waters.length<3){ const p=new T.PointLight('#ff6a1a',26,16,1.7); p.position.set(z.x,z.y+2,z.z); this.course.add(p) } }
  // Water all the way down one side
  river(d){
    const H=this.H, L=this.L, n=70, z0=24, z1=-(H.oob*K+60), P=[], uv=[], ix=[]; for(let i=0;i<=n;i++){ const z=mix(z0,z1,i/n), x=this.cx(-z/K), y=this.base(z)-.3; for(const k of [0,1]){ P.push(x+d*(EDGE-.2+k*(RIVER+.6)),y,z); uv.push(.02+k*.96,.5) } if(i<n){ const a=i*2; ix.push(...(d>0?[a,a+1,a+2,a+1,a+3,a+2]:[a,a+2,a+1,a+1,a+2,a+3])) } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); const m=new T.Mesh(g,waterMat()), U=m.material.uniforms; m.material.side=T.DoubleSide;
    U.a.value.set(L.water[0]); U.b.value.set(L.water[1]); U.glow.value=H.world==='volcano'?1:0; U.ice.value=H.weather==='snow'?1:0; U.light.value=this.light; U.skyC.value.set(this.skyTint); U.fogC.value=this.s.fog.color; U.fogR.value.set(this.s.fog.near,this.s.fog.far); m.renderOrder=2; m.frustumCulled=false; this.waters.push(U); this.course.add(m);
  }
  // White stakes, and behind them either a drop or somebody's back garden
  bounds(r){
    const H=this.H, L=this.L, P=[], G=[], homes=[], rs=this.level>1?2:1, rbox=(w,h,d,r)=>roundBox(w,h,d,r,rs), end=H.oob*K+6; for(const d of [-1,1]) if(H.edge?.[d<0?0:1]==='out'){
      for(let z=2;z>-end;z-=3.4){ const x=this.cx(-z/K)+d*(EDGE-.25), y=this.up(x,z); P.push(part(cyl(.07,.07,1.15,7),'#ffffff',[x,y+.5,z]),part(cyl(.075,.075,.22,7),'#ff4f3d',[x,y+1,z])) }
      if(!L.cliff) for(let z=-6-r()*5;z>-end;z-=10.5+r()*5){ const x=this.cx(-z/K)+d*(EDGE+6.4+r()*1.6), y=this.up(x,z)-.2, c=['#f6efe0','#ffd9c9','#cfe6f2','#fff3c4','#dcefd2'][Math.floor(r()*5)], t=['#c9502f','#33566e','#7a5230','#5b4a7a'][Math.floor(r()*4)], w=4.6+r()*1.6, tall=3+r()*.8, f=-d, Q=[]; homes.push(Q); G.push(part(box1,W,[x,y+tall/2-.2,z],[0,0,0],[3.8,tall+.5,w]),part(hip,W,[x,y+tall,z],[0,0,0],[2.4,1.9,w/2+.5]),part(box1,W,[x+f*3.6,this.up(x+f*3.6,z)+.34,z],[0,0,0],[.12,.86,5.5]));
        Q.push(part(rbox(3.8,tall+.5,w,.22),c,[x,y+tall/2-.2,z]),part(rbox(4.7,.34,w+.95,.16),'#ffffff',[x,y+tall+.02,z]),part(roofGeo,t,[x,y+tall+.1,z],[0,0,0],[2.45,1.9,w/2+.55]),part(rbox(.62,1.7,.7,.12),'#e9e2d4',[x-f*.8,y+tall+1.4,z+w*.22]),part(rbox(.72,.2,.8,.08),t,[x-f*.8,y+tall+2.25,z+w*.22]),part(rbox(.16,1.6,.95,.07),'#6b4a35',[x+f*1.9,y+.8,z]),part(ico(1),'#ffd23f',[x+f*2.02,y+.85,z+.3],[0,0,0],.06),part(rbox(.7,.16,1.5,.07),'#cfc6b4',[x+f*2.2,y+.06,z]),part((shapes.bushA??=clump(3,.45,8)),'#4f9a48',[x+f*2.3,y+.35,z+w*.36],[0,0,0],[.5,.55,.7]),part((shapes.bushB??=clump(3,.45,5)),'#5cab52',[x+f*2.3,y+.35,z-w*.36],[0,0,0],[.5,.5,.75]));
        for(const o of [-.3,.3]) Q.push(part(rbox(.16,1.05,1.1,.07),'#ffffff',[x+f*1.88,y+1.85,z+w*o]),part(rbox(.16,.8,.85,.07),'#8fd0ee',[x+f*1.93,y+1.85,z+w*o]),part(rbox(.2,.1,1.2,.04),'#ffffff',[x+f*1.94,y+1.3,z+w*o]));
        for(let i=-4;i<=4;i++) Q.push(part(new T.CapsuleGeometry(.13,.62,3,8),'#ffffff',[x+f*3.6,this.up(x+f*3.6,z+i*.62)+.34,z+i*.62],[0,0,0],[.5,1,1.15])) } }
    if(P.length){ const q=new T.Mesh(merge(P),this.woodMat); q.castShadow=q.receiveShadow=true; this.course.add(q) }
    for(const Q of homes){ const q=new T.Mesh(merge(Q),vinyl); q.receiveShadow=true; this.course.add(q) } if(G.length&&!this.low) this.course.add(ghost(merge(G)));
  }
  // Each kind of tree comes as plain, detailed, and shadow only
  kits(name){ const key=name+this.level; return (this.kitBox??={})[key]??=(()=>{ const deco=k=>({leaf:grade(merge(k.leaf),k.shiny?.8:.46,1.2,k.shiny?.05:.2),wood:grade(merge(k.wood),k.own?.86:.6,1.1,.12)}), fine=this.low?[]:TREES[name]([0,2,4][this.level]), flat=this.low?[]:TREES[name](-1); return TREES[name]().map((k,i)=>({...k,lo:deco(k),hi:fine[i]&&deco(fine[i]),sh:flat[i]&&merge([...flat[i].leaf,...flat[i].wood])})) })() }
  // Hide the trees between the camera and the ball, and along the way the camera takes out to the fairway once it's hit. path = how the camera comes in at the
  // end of a flight: those trees go as the ball is hit, while they're far away, and stay gone for the next shot, so nothing pops in or out up close
  thin(p,path){
    const was=this.path, keep=!!path; if(!path&&was&&was.to.distanceToSquared(p)<1) path=was; this.path=path||null; const h=keep?this.facing(p):this.head, fx=Math.sin(h), fz=-Math.cos(h), far=p.distanceTo(this.at(this.hole)), on=clamp(.42*far-10,3,20);
    const lines=[[new T.Vector3(p.x-fx*8.5-fz*1.6,0,p.z-fz*8.5+fx*1.6),this.fair(new T.Vector3(p.x+fx*on,0,p.z+fz*on))]]; if(path) for(let i=1;i<path.way.length;i++) lines.push([path.way[i-1],path.way[i]]);
    const lens=(x,z,s)=>lines.some(([a,b])=>{ const dx=b.x-a.x, dz=b.z-a.z, t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)); return Math.hypot(a.x+dx*t-x,a.z+dz*t-z)<1+3.1*s });
    for(const w of this.woods||[]){ const old=w.hide; w.hide=w.at.map(([x,z,s],i)=>{ if(keep&&old?.[i]) return true; const dx=x-p.x, dz=z-p.z, on=dx*fx+dz*fz, off=Math.abs(dx*fz-dz*fx); return on>-20&&on<(off<2.6?9:3)&&off<3+Math.max(0,-on)*.16||lens(x,z,s||1) }) } this.seen=null
  }
  // The nearest spot over the fairway, for the camera
  fair(v){ const c=this.cx(-v.z/K); v.x=clamp(v.x,c-4.5,c+4.5); return v }
  facing(p){ const f=this.at(this.hole); return f.distanceTo(p)<.6?0:Math.atan2(f.x-p.x,-(f.z-p.z)) }
  // Only draw the trees in view, with the detailed ones up close. Runs again once the camera has moved enough to matter
  pickTrees(){
    const c=this.cam.position, q=this.sun.target.position, n=this.seen; let fx=this.look.x-this.eye.x, fz=this.look.z-this.eye.z; const l=Math.hypot(fx,fz)||1; fx/=l; fz/=l;
    if(n&&(c.x-n[0])**2+(c.z-n[1])**2<2&&fx*n[2]+fz*n[3]>.997&&q.x===n[4]&&q.z===n[5]&&this.w===n[6]) return; this.seen=[c.x,c.z,fx,fz,q.x,q.z,this.w];
    const wide=Math.tan(this.cam.fov*Math.PI/360)*this.cam.aspect*1.15, near=[0,30,52][this.level]**2;
    for(const w of this.woods){ const k={lo:0,hi:0,sh:0}, add=(s,i)=>{ const j=k[s]++; w[s].forEach((m,e)=>{ m.instanceMatrix.array.set(w.mats.subarray(i*16,i*16+16),j*16); m.instanceColor?.array.set((e?w.wc:w.lc).subarray(i*3,i*3+3),j*3) }) };
      w.at.forEach(([x,z],i)=>{ if(w.hide?.[i]) return; const dx=x-c.x, dz=z-c.z, on=dx*fx+dz*fz; if(w.sh.length&&(x-q.x)**2+(z-q.z)**2<1500) add('sh',i); if(on>-5&&Math.abs(dx*fz-dz*fx)<Math.max(0,on)*wide+7) add(w.hi.length&&dx*dx+dz*dz<near?'hi':'lo',i) });
      for(const s in k) for(const m of w[s]){ m.count=k[s]; m.instanceMatrix.needsUpdate=true; if(m.instanceColor) m.instanceColor.needsUpdate=true } }
    if(this.fansB) this.fansB.castShadow=(this.zones[0].x-q.x)**2+(this.zones[0].z-q.z)**2<2000;
  }
  scenery(r){
    this.woods=[]; this.seen=null;
    const H=this.H, L=this.L, kits=this.kits(L.tree), kinds=kits.length, spots=[], end=H.oob*K+46, o=new T.Object3D(), clear=(x,z,p=2.1)=>!this.zones.some(q=>((x-q.x)/(q.w+p))**2+((z-q.z)/(q.l+p))**2<1);
    const n=Math.round(clamp(end*1.05,66,170)*[.55,.85,1][this.level]);
    // A proper wall of trees where the trees are trouble
    for(const d of [-1,1]) if(H.edge?.[d<0?0:1]==='trees') for(let z=-4;z>-(H.oob*K+4);z-=this.low?5:3.1){ const x=this.cx(-z/K)+d*(EDGE+1+r()*3.4); if(clear(x,z)) spots.push([x,z+r()*2,.74+r()*.5,r()*6.3,r(),r()<.4?1:0]) }
    const wall=spots.length; for(let i=0;i<n*3&&spots.length<n+wall*.5;i++){ const z=14-r()*(end+14), side=r()<.5?-1:1, x=this.cx(-z/K)+side*(10.5+r()**1.5*44); if((z>2&&Math.abs(x)<15)||!clear(x,z)||this.blocked(x,z,2.4)) continue; spots.push([x,z,.72+r()*.78,r()*6.3,r(),r()<.34?1:0]) }
    kits.forEach((kit,kind)=>{ const mine=spots.filter(q=>q[5]===kind||kinds===1), N=mine.length; if(!N) return;
      const lm=kit.shiny?new T.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:.15,emissive:'#4a6ae0',emissiveIntensity:.55,flatShading:true}):kit.two?Object.assign(this.leafMat,{side:T.DoubleSide}):this.leafMat;
      const mats=new Float32Array(N*16), lc=new Float32Array(N*3), wc=new Float32Array(N*3); mine.forEach(([x,z,s,a,k],i)=>{ o.position.set(x,this.up(x,z)-.12,z); o.rotation.set((k-.5)*.06,a,(k-.5)*.08); o.scale.set(s,s*(.88+k*.32),s); o.updateMatrix(); o.matrix.toArray(mats,i*16); col(L.leaf[Math.floor(k*L.leaf.length)]).multiplyScalar(.98+k*.16).toArray(lc,i*3); col(kit.own?'#ffffff':L.trunk).toArray(wc,i*3) });
      const pair=g=>g?[[g.leaf,lm],[g.wood,this.woodMat]].map(([q,m])=>{ const I=new T.InstancedMesh(q,m,N); I.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3),3); I.receiveShadow=true; return I }):[], set={lo:pair(kit.lo),hi:pair(kit.hi),sh:kit.sh?[ghost(kit.sh,N)]:[],at:mine,mats,lc,wc};
      for(const m of [...set.lo,...set.hi,...set.sh]){ m.frustumCulled=false; m.userData.keep=true; this.course.add(m) } this.woods.push(set) });
    for(const b of BITS[H.world]){ const m=Math.round(clamp(end*.55,30,120)*[.4,.8,1][this.level]), I=new T.InstancedMesh(merge(b),this.bitMat,m); let k=0; for(let i=0;i<m*2&&k<m;i++){ const z=12-r()*(end+6), y=-z/K, x=this.cx(y)+(r()<.5?-1:1)*(7+r()**1.3*20); if(!clear(x,z,1)||this.blocked(x,z,.6)||(y<12&&Math.abs(x)<5)) continue; const q=.6+r()*.9; o.position.set(x,this.up(x,z)-.03,z); o.rotation.set(0,r()*6,0); o.scale.set(q,q,q); o.updateMatrix(); I.setMatrixAt(k++,o.matrix) } I.count=k; I.castShadow=this.level>1; I.receiveShadow=true; this.course.add(I) }
    this.bounds(r); if(!this.tidy) this.crowd(r); this.torii();
    // grass tufts in the rough
    if(L.tuft){ const P=[],N=[],C2=[],a=col(blend(L.tuft,L.rough,.55)),b=col(blend(L.tuft,L.fair[0],.6)); for(let i=0;i<6;i++){ const an=i*1.05,rx=Math.cos(an)*.12,rz=Math.sin(an)*.12,h=.42+.18*(i%3),lx=Math.cos(an)*.2,lz=Math.sin(an)*.2; for(const w of [.05,-.05]){ P.push(rx-w,0,rz,rx+w,0,rz,rx+lx,h,rz+lz); for(let j=0;j<3;j++){N.push(0,1,0);const q=j===2?b:a;C2.push(q.r,q.g,q.b)} } }
      const tg=new T.BufferGeometry(); tg.setAttribute('position',new T.Float32BufferAttribute(P,3)); tg.setAttribute('normal',new T.Float32BufferAttribute(N,3)); tg.setAttribute('color',new T.Float32BufferAttribute(C2,3));
      const m=Math.round(clamp(end*18,900,4200)*(this.low?.35:1)), g=new T.InstancedMesh(tg,this.tuftMat,m); let k=0; for(let i=0;i<m*2&&k<m;i++){ const z=16-r()*(end), y=-z/K, d=6.4+r()**1.4*15, onRough=y<H.rough-4||y>H.green[1]+8, x=this.cx(y)+(r()<.5?-1:1)*(onRough?Math.abs(r()*20)+(y<8?4:1.2):d); if(this.blocked(x,z,.4)||(H.path&&Math.abs((x-this.cx(y))*H.path-7.4)<1.5&&y>38&&y<H.green[0]-22)||this.zones.some(q=>((x-q.x)/(q.w*1.3))**2+((z-q.z)/(q.l*1.3))**2<1)) continue; o.position.set(x,this.up(x,z)-.03,z); o.rotation.set(0,r()*6,0); const s=.7+r()*.8; o.scale.set(s,s,s); o.updateMatrix(); g.setMatrixAt(k++,o.matrix) } g.count=k; g.receiveShadow=true; this.course.add(g) }
    // tee markers and a cart
    const cart=new T.Group(), bx=(w,h,d,c,x,y,z,rx=0)=>part(roundBox(w,h,d,.16,2),c,[x,y,z],[rx,0,0]), wheel=(x,z)=>part(new T.CylinderGeometry(.42,.42,.3,18),'#20242b',[x,.42,z],[0,0,Math.PI/2]), hub=(x,z)=>part(new T.CylinderGeometry(.2,.2,.33,14),'#e8eef0',[x,.42,z],[0,0,Math.PI/2]);
    const cm=new T.Mesh(merge([bx(1.9,.5,3.5,'#f4f6f2',0,.82,0),bx(1.86,.5,1,'#f4f6f2',0,1.2,-1.35,.25),bx(1.94,.14,3.54,'#ff6a55',0,.66,0),bx(1.6,.22,.9,'#27407f',0,1.2,.25),bx(1.6,.85,.2,'#27407f',0,1.6,.75,.12),bx(2.1,.14,2.6,'#ff6a55',0,3.05,-.1),...[[-.9,-.95],[.9,-.95],[-.9,.95],[.9,.95]].map(([x,z])=>part(new T.CylinderGeometry(.045,.045,1.95,8),'#dfe6ea',[x,2.05,z])),...[[-.92,-1.15],[.92,-1.15],[-.92,1.2],[.92,1.2]].flatMap(([x,z])=>[wheel(x,z),hub(x,z)]),part(new T.CylinderGeometry(.3,.26,1.25,14),'#2f9e6a',[-.35,1.6,1.5],[.12,0,0]),part(new T.CylinderGeometry(.3,.26,1.25,14),'#ffcf33',[.4,1.6,1.5],[.12,0,0]),...[0,1,2,3,4,5].map(i=>part(new T.CylinderGeometry(.03,.03,.7,6),'#dfe6ea',[-.5+i*.2,2.45,1.42+(i%2)*.14],[.12,0,0])),...[0,1,2,3,4,5].map(i=>part(new T.BoxGeometry(.12,.12,.2),'#20242b',[-.5+i*.2,2.8,1.4+(i%2)*.14],[.12,0,0]))]),vinyl); cm.castShadow=cm.receiveShadow=true; cart.add(cm); cart.position.set(6.3,this.up(6.3,-11),-11); cart.rotation.y=.6; if(!this.tidy) this.course.add(cart);
    for(const s of [-1,1]){ const m=new T.Mesh(new T.SphereGeometry(.2,14,10),new T.MeshStandardMaterial({color:'#ff6a55',roughness:.4})); m.position.set(2.5*s,this.up(2.5*s,-.9)+.16,-.9); m.castShadow=true; this.course.add(m) }
  }
  // The red gate at Blossom Park: over the river when there is one, or behind the green. It belongs to the course, so it stays where it is while the camera moves
  torii(){
    if(!this.gate) return; const [tx,tz]=this.gate, ty=this.up(tx,tz)-.2, rd='#e0402e', P=[]; for(const s of [-1,1]) P.push(part(cyl(.42,.5,8.4,14),rd,[tx+s*3,ty+4,tz]));
    P.push(part(new T.BoxGeometry(8.2,.5,.6),rd,[tx,ty+6.6,tz]),part(new T.BoxGeometry(9.8,.55,.95),rd,[tx,ty+8.3,tz]),part(new T.BoxGeometry(10.4,.3,1.15),'#2a2024',[tx,ty+8.75,tz]),part(new T.BoxGeometry(.7,1.5,.5),rd,[tx,ty+7.4,tz]));
    const m=new T.Mesh(merge(P),this.woodMat); m.castShadow=m.receiveShadow=true; this.course.add(m);
  }
  // People watching, behind a rope by the green and down one side
  crowd(r){
    const H=this.H, g=this.zones[0], n=[26,54,84][this.level], o=new T.Object3D(), shirts=['#ff6a55','#ffd23f','#2388d9','#ffffff','#7a3fb0','#2f9e6a','#ff8ab8','#20242b','#7fd0e0'], skins={volcano:['#c9442e','#a83226','#e0603a'],moon:['#8fe6a0','#6fd0c0','#a9e87f']}[H.world]||['#f5c9a8','#e3a878','#c98a5a','#8a5432','#6e4327'];
    const B=new T.InstancedMesh(grade(merge([part(new T.CapsuleGeometry(.34,.62,...(this.level>1?[6,16]:[4,11])),W,[0,1.15,0]),part(new T.CapsuleGeometry(.09,.42,3,7),W,[-.4,1.5,0],[0,0,.5]),part(new T.CapsuleGeometry(.09,.42,3,7),W,[.4,1.5,0],[0,0,-.5]),part(new T.CapsuleGeometry(.14,.4,3,7),'#4a5568',[-.15,.4,0]),part(new T.CapsuleGeometry(.14,.4,3,7),'#4a5568',[.15,.4,0])]),.72,1.1,.04),this.fanMat,n), horns=H.world==='volcano'?[-1,1].map(s=>part(new T.ConeGeometry(.07,.24,6),'#2a1c22',[.17*s,2.62,0],[0,0,-.3*s])):H.world==='moon'?[-1,1].flatMap(s=>[part(cyl(.02,.02,.4,5),W,[.14*s,2.7,0],[0,0,-.3*s]),part(ico(1),'#ffe27a',[.2*s,2.9,0],[0,0,0],.07)]):[], Hd=new T.InstancedMesh(merge([part(new T.SphereGeometry(.33,...(this.level>1?[20,14]:[14,9])),W,[0,2.25,0]),...[-1,1].map(s=>part(new T.SphereGeometry(.045,6,5),'#15181d',[.12*s,2.28,.3])),...horns]),this.fanMat,n), Ht=new T.InstancedMesh(merge([part(new T.SphereGeometry(.35,20,8,0,6.3,0,1.55),W,[0,2.32,-.02]),part(cyl(.26,.26,.04,12),W,[0,2.36,.26])]),this.fanMat,n);
    let k=0; const put=(x,z,ax,az)=>{ if(k>=n||this.blocked(x,z,.8)||this.zones.some(q=>((x-q.x)/(q.w+1))**2+((z-q.z)/(q.l+1))**2<1)) return; const s=.92+r()*.3; o.position.set(x,this.up(x,z),z); o.rotation.set(0,Math.atan2(ax-x,az-z)+(r()-.5)*.5,0); o.scale.set(s,s,s); o.updateMatrix(); for(const I of [B,Hd]) I.setMatrixAt(k,o.matrix); if(r()<.3) o.scale.setScalar(.0001),o.updateMatrix(); Ht.setMatrixAt(k,o.matrix); B.setColorAt(k,col(shirts[Math.floor(r()*shirts.length)])); Hd.setColorAt(k,col(skins[Math.floor(r()*skins.length)])); Ht.setColorAt(k,col(shirts[Math.floor(r()*shirts.length)])); k++ };
    const R0=g.w+4.6, posts=[]; for(let i=0;i<n*.78;i++){ const row=Math.floor(r()*3), a=-2.75+r()*5.5, q=R0+row*1.25+r()*.5; put(g.x+Math.sin(a)*q*1.06,g.z-Math.cos(a)*(g.l+4.6+row*1.2),g.x,g.z) }
    const L0=H.pin*K*.12; for(let i=0;i<n*.3;i++){ const z=-L0-r()*11, x=this.cx(-z/K)+9.4+r()*2.2; put(x,z,this.cx(-z/K),z) }
    for(const I of [B,Hd,Ht]){ I.count=k; I.receiveShadow=true; I.computeBoundingSphere(); I.boundingSphere.radius+=2; this.course.add(I) } this.fansB=B;
    for(let i=0;i<=16;i++){ const a=-2.5+i/16*5; const x=g.x+Math.sin(a)*(R0-1)*1.06,z=g.z-Math.cos(a)*(g.l+3.6); if(this.blocked(x,z,.4)||this.zones.some(q=>((x-q.x)/q.w)**2+((z-q.z)/q.l)**2<1)) continue; posts.push([x,this.up(x,z),z]) }
    const P=[]; posts.forEach(([x,y,z],i)=>{ P.push(part(cyl(.045,.045,1,6),'#ffffff',[x,y+.5,z])); const q=posts[i+1]; if(q&&Math.hypot(q[0]-x,q[2]-z)<7){ const a=new T.Vector3(x,y+.86,z),b=new T.Vector3(q[0],q[1]+.86,q[2]),d=b.clone().sub(a),m=a.clone().lerp(b,.5); m.y-=.07; P.push({geo:cyl(.02,.02,1,5),color:'#ffe27a',m:new T.Matrix4().compose(m,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()),new T.Vector3(1,d.length(),1))}) } }); if(P.length){ const m=new T.Mesh(merge(P),this.woodMat); m.castShadow=true; this.course.add(m) }
  }
  backdrop(){
    const L=this.L, H=this.H, g=this.back, hor=this.s.fog.color.getStyle(), t=this.mood.t||0, far=H.oob*K+(this.mood.fog?120:150), tone=(c,k)=>blend(c,hor,clamp(k+t*.28)), basic=(c,o={})=>new T.MeshBasicMaterial({color:c,fog:false,...o}), lit=new T.MeshStandardMaterial({vertexColors:true,roughness:1,fog:false}), add=(p,m=lit)=>{const x=new T.Mesh(merge(p),m);g.add(x);return x};
    g.visible=H.weather!=='fog'; const r=dice('back'+H.look), P=[];
    const ringOf=(n,f)=>{ for(let i=0;i<n;i++){ const a=(i/(n-1)-.5)*2.9+(r()-.5)*.1; f(Math.sin(a),-Math.cos(a),i,r) } };
    const cone=(c1,c2,line,seg,k,seed)=>{ const q=new T.ConeGeometry(1,1,seg*4,18), p=q.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i)+.5, X=p.getX(i), Z=p.getZ(i), a=Math.atan2(X,Z), n=1+(noise(X*3+seed,Z*3+y*4+seed)-.5)*k+(noise(Math.cos(a)*5+seed,Math.sin(a)*5+y*3)-.5)*k*.7*(1-y)+(noise(X*11+seed,Z*11+y*13)-.5)*k*.22; p.setX(i,X*n); p.setZ(i,Z*n); p.setY(i,p.getY(i)-(y>.97?.03:0)) } return soften(q) };
    const butte=(a,b,h,seed)=>{ const q=new T.CylinderGeometry(a,b,h,34,3), p=q.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),z=p.getZ(i),t=Math.atan2(x,z),n=1+(noise(Math.cos(t)*3.2+seed,Math.sin(t)*3.2+seed)-.5)*.34+(noise(Math.cos(t)*9+seed,Math.sin(t)*9)-.5)*.1; p.setX(i,x*n); p.setZ(i,z*n) } return soften(q) };
    const snowy=(geo,c1,c2,line,M)=>{ const m=merge([{geo,color:'#fff',m:M}]), p=m.attributes.position,k=m.attributes.color,a=col(c1),b=col(c2), box=new T.Box3().setFromBufferAttribute(p); for(let i=0;i<p.count;i++){ const y=(p.getY(i)-box.min.y)/(box.max.y-box.min.y)+(noise(p.getX(i)*.15,p.getZ(i)*.15)-.5)*.16, q=y>line?b:a; k.setXYZ(i,q.r,q.g,q.b) } const x=new T.Mesh(m,lit); g.add(x) };
    const M=(x,y,z,s,ry=0)=>part(null,'#fff',[x,y,z],[0,ry,0],s).m;
    if(L.back==='hills'){ ringOf(13,(x,z)=>P.push(part(ico(2),tone(L.far[1],.35),[x*far*1.5,-8,z*far*1.5],[0,0,0],[50+r()*40,20+r()*24,40]))); ringOf(11,(x,z)=>P.push(part(ico(2),tone(L.far[0],.2),[x*far*1.18,-9,z*far*1.18],[0,0,0],[40+r()*34,16+r()*14,34]))); add(P) }
    if(L.back==='peaks') ringOf(13,(x,z,i)=>snowy(cone(0,0,0,9,.5,i*3),tone(L.far[0],.22),tone(L.far[1],.12),.5,M(x*far*1.35,18,z*far*1.35,[46+r()*30,58+r()*46,46+r()*20],r()*3)));
    if(L.back==='mesa') ringOf(12,(x,z,i)=>{ const w=13+r()*20,h=16+r()*32,y=h/2-7,q=[x*far*1.15,0,z*far*1.15]; for(const [k,a,b,c] of [[1.25,-.5,-.12,0],[1,-.12,.22,1],[.93,.22,.5,0]]) P.push(part(butte(w*k*.94,w*k,h*(b-a),i),tone(L.far[c],.16),[q[0],y+h*(a+b)/2,q[2]],[0,i,0],[1.2,1,.8])) }), add(P);
    if(L.back==='ocean'){ const sea=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.MeshBasicMaterial({color:tone(L.far[0],.12),fog:true})); sea.rotation.x=-Math.PI/2; sea.position.y=-1.4; g.add(sea); ringOf(6,(x,z)=>P.push(part(ico(2),tone('#5fae7a',.3),[x*far*1.5,-5,z*far*1.5],[0,0,0],[30+r()*26,11+r()*12,20]))); const lx=-58,lz=-far*.72; P.push(part(ico(2),tone('#b98a62',.1),[lx,-3,lz],[0,0,0],[20,10,15])); for(let i=0;i<5;i++) P.push(part(cyl(3-i*.28,3.28-i*.28,5.2,18),i%2?'#ffffff':'#e8493a',[lx,9+i*5.2,lz])); P.push(part(cyl(2.6,2.6,.7,18),'#20242b',[lx,32.2,lz]),part(cyl(1.5,1.5,3,14),'#ffe27a',[lx,34,lz]),part(cyl(.1,2.2,2.4,14),'#e8493a',[lx,36.6,lz])); for(let i=0;i<3;i++){ const bx=20+i*34,bz=-far*(.95+i*.12); P.push(part(new T.BoxGeometry(6,1.4,2),'#ffffff',[bx,-.4,bz]),part(cyl(.02,2.6,8,3),i%2?'#ff6a55':'#ffffff',[bx,5,bz],[0,.5,0],[1,1,.12])) } add(P) }
    if(L.back==='volcano'){ ringOf(9,(x,z,i)=>P.push(part(cone(0,0,0,8,.6,i),tone(L.far[0],.2),[x*far*1.4,9,z*far*1.4],[0,i,0],[38+r()*24,34+r()*26,36]))); add(P); const vz=-far*1.12, v=new T.CylinderGeometry(11,62,74,64,22,true), p=v.attributes.position; for(let i=0;i<p.count;i++){ const n=1+(noise(p.getX(i)*.09,p.getY(i)*.07+p.getZ(i)*.09)-.5)*.34; p.setX(i,p.getX(i)*n); p.setZ(i,p.getZ(i)*n) } v.computeVertexNormals(); const vm=merge([part(v,'#fff',[0,30,vz])]), q=vm.attributes.position,k=vm.attributes.color,a=col(tone(L.far[0],.08)),b=col('#ff5a1a'),c=col('#ffd24a'); for(let i=0;i<q.count;i++){ const an=Math.atan2(q.getX(i),q.getZ(i)-vz), w=q.getY(i)/67, s=Math.sin(an*5+noise(w*6,2)*5)>.86-w*.5&&w>.2, e=w>.95?c:s?b:a; k.setXYZ(i,e.r,e.g,e.b) } const cone2=new T.Mesh(vm,new T.MeshBasicMaterial({vertexColors:true,fog:false})); const solid=new T.Mesh(vm,lit); g.add(solid); cone2.material.transparent=true; cone2.material.opacity=.55; cone2.material.polygonOffset=true; cone2.material.polygonOffsetFactor=-1; g.add(cone2); const sm=[]; for(let i=0;i<9;i++) sm.push(part(ico(2),tone(i<3?'#ff9a5a':'#5a3a48',.1+i*.06),[Math.sin(i*2)*5+i*3.2,72+i*8,vz],[0,0,0],9+i*2.4)); const s2=new T.Mesh(merge(sm),new T.MeshLambertMaterial({vertexColors:true,fog:false,transparent:true,opacity:.85})); g.add(s2) }
    if(L.back==='fuji'){ ringOf(11,(x,z)=>P.push(part(ico(2),tone('#8fc08a',.35),[x*far*1.3,-9,z*far*1.3],[0,0,0],[44+r()*30,17+r()*11,30]))); snowy(new T.CylinderGeometry(9,92,78,30,12),tone(L.far[0],.28),tone('#ffffff',.1),.62,M(34,28,-far*1.55,[1,1,1])); add(P) }
    if(L.back==='moon'){ ringOf(12,(x,z,i)=>P.push(part(cone(0,0,0,9,.5,i),tone(L.far[0],.05),[x*far*1.15,3,z*far*1.15],[0,i,0],[30+r()*24,16+r()*24,28]))); add(P); const e=document.createElement('canvas'); e.width=256;e.height=128; const c=e.getContext('2d'); c.fillStyle='#2e7fd8';c.fillRect(0,0,256,128); for(let i=0;i<46;i++){c.fillStyle=i%3?'#59b56a':'#ffffff';c.globalAlpha=i%3?.95:.75;c.beginPath();c.ellipse(r()*256,20+r()*88,8+r()*24,4+r()*11,r()*3,0,7);c.fill()} const tx=new T.CanvasTexture(e); tx.colorSpace=T.SRGBColorSpace; const earth=new T.Mesh(new T.SphereGeometry(26,32,22),new T.MeshStandardMaterial({map:tx,fog:false,roughness:.8,emissive:'#12305a',emissiveIntensity:.6})); earth.position.set(-62,98,-far*1.5); earth.rotation.z=.4; g.add(earth); this.earth=earth } else this.earth=null;
  }
  get hole(){ return [this.H.pin,this.H.ps||0] }
  placeFlag(){ const p=this.at(this.hole), g=this.flag=new T.Group(), q=this.tidy?.78:1; const pole=new T.Mesh(cyl(.045*q,.045*q,6.2*q,10),new T.MeshStandardMaterial({color:'#ffffff',roughness:.4})); pole.position.y=3.1*q; pole.castShadow=true; const cl=new T.PlaneGeometry(2.1*q,1.25*q,12,5); cl.translate(1.05*q,0,0); const cloth=new T.Mesh(cl,new T.MeshStandardMaterial({color:this.tidy?'#e8463b':'#ff4f3d',roughness:.7,side:T.DoubleSide,emissive:'#ff4f3d',emissiveIntensity:this.tidy?.1:.22})); cloth.position.y=5.5*q; cloth.castShadow=true; const cup=new T.Mesh(new T.CircleGeometry(.3,26),new T.MeshBasicMaterial({color:'#12211a',polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-24})); cup.rotation.x=-Math.PI/2; cup.position.y=.06; g.add(pole,cloth,cup); g.position.copy(this.tidy?this.turf(this.hole):p); g.userData={cloth,pole,base:cl.attributes.position.array.slice()}; this.course.add(g) }

  /* ---------- The team ---------- */
  setCrew(ids){ const k=ids.join(); if(k===this.crewKey) return; this.crewKey=k; this.crewGroup.clear(); this.cast??={}; ids.forEach((id,i)=>{ const m=this.cast[id]??=(()=>{ const c=makeCaddie(id); c.traverse(q=>q.castShadow=false); c.add(ghost(caddieShade)); return c })(); m.position.set(-3.7-i*.62-(i%2)*1.5,0,-3.4-i*1.75); m.rotation.y=.5+i*.05; m.userData.home=[m.position.x,m.position.z]; this.crewGroup.add(m) }); if(this.H) this.seat() }
  seat(){ this.team.updateMatrixWorld(); const v=new T.Vector3(); this.crewGroup.children.forEach((m,i)=>{ const u=m.userData, wet=()=>this.blocked(v.x,v.z,.6)||this.zones.some(q=>q.t==='water'&&((v.x-q.x)/(q.w+.6))**2+((v.z-q.z)/(q.l+.6))**2<1), go=(x,z)=>{ m.position.set(x,0,z); v.set(x,0,z); this.team.localToWorld(v) }; go(...u.home); if(wet()) go(-3.6-(i%2)*1.7,.4+i*1.25); if(wet()) go(...u.home); u.floor=this.up(v.x,v.z)-this.team.position.y }) }
  cheer(ids,big=false){ for(const m of this.crewGroup.children) if(ids.includes(m.userData.id)) m.userData.hop=big?1.6:1 }
  // Put the ball, the golfer and the camera at y yards
  restBall(y){ this.rest=this.turf(y); this.ball.position.copy(this.rest) }
  tee(y,{cut=false}={}){ this.snug=0; this.rest=null; this.ringsHide(); this.ballY=y; const p=this.at(y); this.head=this.facing(p); this.thin(p); this.ball.position.copy(p); this.ball.position.y+=.17; this.ball.visible=true; this.team.position.copy(p); this.team.rotation.y=-this.head; this.stance(); this.golfer.userData.set(0); this.golfer.visible=true; this.seat(); this.trailPts=[]; if(this.trace) this.trace.visible=false; this.aimCam(cut) }
  aimCam(cut){ const p=this.at(this.ballY), d=p.distanceTo(this.at(this.hole)), f=new T.Vector3(Math.sin(this.head),0,-Math.cos(this.head)), s=new T.Vector3(f.z,0,-f.x).negate(); this.eyeTo.copy(p).addScaledVector(f,-12.5).addScaledVector(s,1.1); this.eyeTo.y=p.y+7.6+Math.min(3.6,d*.025); this.eyeTo.y=Math.max(this.eyeTo.y,this.up(this.eyeTo.x,this.eyeTo.z)+2.4); this.lookTo.copy(p).addScaledVector(f,Math.min(15,Math.max(6,d*.3))).addScaledVector(s,-.3); this.lookTo.y=p.y+1.1; this.ease=3.2; this.follow=null; if(cut){this.eye.copy(this.eyeTo);this.look.copy(this.lookTo)} }
  heroCam(){ this.snug=0; this.ringsHide(); this.follow='hero'; this.ease=2 }
  overCam(){ this.snug=0; this.ringsHide(); this.follow='over'; this.ease=1.6 }
  /* The pin's close view: the ball and the cup both in frame, with everything on the green near its real size, so 20 feet looks like 20 feet */
  // Behind a ball that came down short of the green, looking on at the flag
  // The golfer stands on the other side of the ball when the usual one is in the water
  stance(){ this.team.updateMatrixWorld(); const v=new T.Vector3(), wet=s=>{ v.set(-1.62*s,0,0); this.team.localToWorld(v); return this.blocked(v.x,v.z,.3)||this.zones.some(q=>q.t==='water'&&((v.x-q.x)/(q.w+.2))**2+((v.z-q.z)/(q.l+.2))**2<1) }, s=wet(1)&&!wet(-1)?-1:1; this.golfer.position.set(-1.62*s,0,0); this.golfer.scale.x=s*Math.abs(this.golfer.scale.x) }
  // Watching a ball leave the course, from over the fairway
  edgeFrame(y){ const p=this.turf(y), z=p.z+14, c=this.cx(-z/K), eye=new T.Vector3(c+clamp(p.x-c,-1.5,1.5),0,z), g=this.base(p.z); eye.y=Math.max(g,this.up(eye.x,z))+5; return {eye,look:new T.Vector3(mix(this.cx(-p.z/K),p.x,.72),g+1.6,p.z-2)} }
  layFrame(y){ const p=this.turf(y), f=this.turf(this.hole).sub(p).setY(0).normalize(), eye=p.clone().addScaledVector(f,-7.5).add(new T.Vector3(-f.z*1.2,0,f.x*1.2)); eye.y=Math.max(p.y+3.4,this.up(eye.x,eye.z)+2); return {eye,look:p.addScaledVector(f,7).add(new T.Vector3(0,.6,0))} }
  layCam(y,ease=2){ const {eye,look}=this.layFrame(y); this.follow=null; this.snug=0; this.eyeTo.copy(eye); this.lookTo.copy(look); this.ease=ease }
  frame(y,far){ const p=this.turf(y), c=this.turf(this.hole), f=c.clone().sub(this.at(0)).setY(0).normalize(), s=new T.Vector3(-f.z,0,f.x), D=clamp(p.distanceTo(c)*(far?1.5:1.7)+(far?1.7:1.15),far?2.9:2.1,18), look=p.lerp(c,.5), eye=look.clone().addScaledVector(f,-D*.8).addScaledVector(s,D*.16), mid=this.cx(-eye.z/K); if(D>4) eye.x=clamp(eye.x,mid-5,mid+5); eye.y=Math.max(eye.y+D*.6,this.up(eye.x,eye.z)+.5); look.y+=D*.1; return {eye,look} }
  pinCam(y,ease=2.2){ const {eye,look}=this.frame(y); this.follow=null; this.snug=1; this.eyeTo.copy(eye); this.lookTo.copy(look); this.ease=ease }
  holeCam(){ this.snug=0; this.ringsHide(); const p=this.at(this.hole); this.follow=null; this.eyeTo.copy(p).add(new T.Vector3(3.5,4.2,11)); this.eyeTo.y=Math.max(this.eyeTo.y,this.up(this.eyeTo.x,this.eyeTo.z)+2); this.lookTo.copy(p).add(new T.Vector3(0,1.7,0)); this.ease=2.6 }
  hold(art){ this.golfer.userData.hold(art) }

  /* ---------- Showing the shot before it happens ---------- */
  arc(a,b,carry,t,lift=1){ const A=this.arcA||(this.arcA=new T.Vector3()); A.lerpVectors(a,b,t); A.y+=4*Math.min(20,2+carry*K*.17)*lift*t*(1-t); return A }
  showAim(from,p,hidden){
    const a=this.at(from), end=this.at(p.skipAt??p.to), c=p.wet?'#ff5a44':p.zone==='green'||p.zone==='hole'?'#ffe27a':'#ffffff'; a.y+=.2; end.y+=.2; this.aimPts=[]; this.lineC=c; for(let i=0;i<26;i++){ const t=(i+.7)/26; if(!hidden||t<.28) this.aimPts.push(this.arc(a,end,p.carry,t).clone()) }
    const to=this.at(p.to); this.mark.position.copy(to); this.mark.userData.k=clamp(to.distanceTo(this.eyeTo)/22,1,4.5); this.mark.userData.ring.material.color.set(c); this.mark.userData.beam.material.uniforms.c.value.set(c); this.mark.visible=!hidden; if(p.stray){ this.stray.position.copy(to); this.stray.position.y+=.35; this.stray.rotation.set(-Math.PI/2,0,-this.head); this.stray.scale.set(p.stray[1]*K,p.stray[0]*K,1) } this.stray.visible=!hidden&&!!p.stray;
  }
  setRivals(a){ this.rivalList=a.map(q=>({...q,now:this.rivalList.find(w=>w.id===q.id&&w.hole===q.hole)?.now})) }
  // The aiming line is drawn over the picture, not in it, so it stays sharp when the 3D is turned down
  drawLine(){ const el=this.lineEl??=document.getElementById('aimline'); if(!el) return; let d=''; if(this.aimPts){ this.cam.updateMatrixWorld(); for(const p of this.aimPts){ const v=this.v3??=new T.Vector3(); v.copy(p).project(this.cam); if(v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.2) d+=`M${Math.round((v.x*.5+.5)*this.w)} ${Math.round((-v.y*.5+.5)*this.h)}h.01` } } if(d===this.lineWas) return; this.lineWas=d; for(const q of el.children) q.setAttribute('d',d); el.style.setProperty('--line',this.lineC||'#fff') }
  hideAim(){ this.aimPts=null; this.mark.visible=this.stray.visible=false }

  /* ---------- Movement ---------- */
  tween(ms,f=()=>{},free){ return new Promise(done=>{ if(this.calm&&!free){f(1);done();return} this.tweens.add({t:0,ms,f,done}) }) }
  async swingClub(power=1){ const s=this.golfer.userData.set, top=-1.5-power*1.15; await this.tween(420,t=>s(top*(1-(1-t)**2))); await this.tween(90,()=>{}); await this.tween(105,t=>s(top*(1-t*t))); this.tween(420,t=>s((1-(1-t)**3)*2.75)) }
  async flyBall(from,to,carry,{skip=false,slow=false}={}){
    const a=this.at(from), b=this.at(to), ms=skip?420:700+Math.min(1500,carry*3.3); a.y+=.17; b.y+=.17; const dir=b.clone().sub(a).setY(0).normalize(), apex=Math.min(20,2+carry*K*.17);
    this.follow={a,b,dir,apex,short:carry<60}; this.ease=4.5; this.trailPts=[];
    await this.tween(ms,t=>{ if(slow) this.drama=t>.6&&t<.96?.32:1; this.ball.position.copy(this.arc(a,b,carry,t,skip?.16:1)); this.trailPts.unshift(this.ball.position.clone()); if(this.trailPts.length>26) this.trailPts.pop() });
    this.drama=1; this.follow={rest:b,dir,short:carry<60};
  }
  // The pin's shot, start to finish: a tracer line draws behind the ball, it climbs fast and drops steeply, then hops and rolls to a stop at `to`
  // from is where it's hit from and aim is what it was aimed at. lay is a long shot that isn't going for the flag: no rings, and the camera stays back
  async flyPin(to,run,carry,{ft=99,from=[0,0],aim:mark,lay=false,lost=false,onLand,onHop,onRing,onFt}={}){ const rings=!lay&&!lost, close=rings&&ft<10;   // lost: it's leaving the course, so the camera stays behind
    const a=this.at(from), b=this.turf(run.land), up=new T.Vector3(0,1,0), dir=b.clone().sub(a).setY(0).normalize(), side=dir.clone().cross(up), cup=this.turf(this.hole), R=.17; a.y+=R;
    const aim=(lay&&mark?this.turf(mark):cup).clone().sub(a).setY(0).normalize(), len=Math.hypot(b.x-a.x,b.z-a.z), bend=clamp((aim.x*side.x+aim.z*side.z)*len*.9,-7,7), apex=Math.min(17,2+carry*K*.15), P=new T.Vector3();
    this.follow=null; this.rest=null; this.trailPts=[]; this.traceStart(a); rings?this.ringSet(ft):this.ringsHide(); this.punch(.07);
    const away=v=>Math.hypot(v.x-cup.x,v.z-cup.z)/K*3, lift=()=>R*this.ball.scale.x;
    // The camera ends up framing the cup and the farther of where it lands and where it stops, whichever is wider
    const wide=b.distanceTo(cup)>this.at(to).distanceTo(cup)?run.land:to, {eye:endEye,look:endLook}=lost?this.edgeFrame(to):lay?this.layFrame(to):this.frame(wide,true);
    const teeEye=a.clone().addScaledVector(dir,-8.5).addScaledVector(side,1.6); teeEye.y=a.y+3.6; if(lay&&!lost) this.thin(this.at(to),{to:this.at(to),way:[.5,.6,.7,.8,.9,1].map(t=>{ const u=t*(1.34-.34*t); return this.fair(a.clone().lerp(b,u).addScaledVector(side,bend*u*(1-u)).addScaledVector(dir,-10)).lerp(endEye,smooth(.55,1.06,t)) }).concat(endEye)});
    // Quick off the club and slower at the end, starting toward the flag and bending to where it comes down
    await this.tween(1150+Math.min(1000,carry*4),t=>{ const u=t*(1.34-.34*t), q=u*(1-u); P.lerpVectors(a,b,u).addScaledVector(side,bend*q); P.y+=4*apex*q*(1+.62*(u-.5))+lift()*smooth(.8,1,t); this.ball.position.copy(P); this.traceTo(P); onFt?.(away(P),false);
      if(rings){ this.snug=smooth(.4,.85,t); this.ringFade=smooth(.5,.8,t) } if(close){ this.hot=smooth(.5,.8,t); this.drama=1-.58*smooth(.7,.84,t); if(t>.6) this.spark(P) }   // a close one heats up on the way down, and time slows just before it lands
      if(t<.34){ this.eyeTo.copy(teeEye); this.eyeTo.y+=t*3; this.lookTo.copy(P); this.ease=5 } else { const g=smooth(.55,1.06,t); this.eyeTo.copy(P).addScaledVector(dir,-10); this.fair(this.eyeTo); this.eyeTo.y=Math.max(P.y*.62+4,this.up(this.eyeTo.x,this.eyeTo.z)+3); this.eyeTo.lerp(endEye,g); this.lookTo.lerpVectors(P,b,.25).lerp(endLook,g*.85); this.ease=4.6+1.2*g } });   // stays behind the ball and over the fairway, so the ball and the green are always in view
    this.drama=1; onLand?.(); if(!lost) this.thump(b,'#ffffff',close?.5:.4); this.shake=close?.16:.1; this.tween(260,t=>this.halo=.8*(1-t)); await this.tween(70);   // the ball sticks for a blink, so the landing has some weight
    const end=this.turf(to), left=()=>Math.hypot(this.ballAt[0]-this.H.pin,this.ballAt[1]-this.H.ps)*3; this.ballAt=run.land; if(!run.plug) lay?this.layCam(to,1.8):this.pinCam(to,close?1.5:1.8);
    const at=(u,h=0)=>{ this.ballAt=[mix(run.land[0],to[0],u),mix(run.land[1],to[1],u)]; const p=this.turf(this.ballAt); p.y+=lift()+h; this.ball.position.copy(p); this.traceTo(p); const d=left(); onFt?.(d,true); if(rings) this.ringHit(d,onRing) };
    if(rings) this.ringHit(left(),onRing);
    if(!run.plug){ const d=end.distanceTo(b);
      if(run.back){ // one hop on the spot, a beat, then the spin takes it back
        await this.tween(330,t=>at(-.18*t,.36*4*t*(1-t))); onHop?.(.6); await this.tween(170,t=>at(-.18-.05*t,.07*4*t*(1-t))); onHop?.(.25); await this.tween((close?1250:950),t=>at(mix(-.23,1,t<.35?t*t*1.1:mix(.13475,1,1-(1-(t-.35)/.65)**2.2)))) }
      else { let u=0, v=0; for(const [h,ms,k] of [[.42,400,.42],[.15,240,.2],[.045,130,.09]]){ const u0=u; await this.tween(ms,t=>at(u0+k*t,h*4*t*(1-t))); u+=k; v=k/ms; onHop?.(h*1.4) }
        const u0=u, rest=1-u, n=close?2.7:2; await this.tween(clamp(n*rest/v,420,close?2300:1500),t=>at(u0+rest*(1-(1-t)**n))) } }
    this.restBall(to); this.ball.position.y+=lift(); onFt?.(lay?left():ft,true); while(rings&&this.ringHit(ft,onRing,true)) await this.tween(120); this.traceFade();
  }
  // A putt, close up like the end of a pin shot. Rings it starts inside don't light again
  async puttPin(from,to,{ft=99,onRing,onFt}={}){ this.rest=null; this.trailPts=[]; if(this.trace) this.trace.visible=false; this.ringSet(ft); this.ringFade=1; const far=y=>Math.hypot(y[0]-this.H.pin,y[1]-this.H.ps)*3, d0=far(from); for(const m of this.rings) if(d0<=m.userData.f) m.userData.can=false; this.pinCam(from,3);
    await this.tween(clamp(700+d0*42,900,2300),t=>{ const e=1-(1-t)**2.3; this.ballAt=[mix(from[0],to[0],e),mix(from[1],to[1],e)]; const p=this.turf(this.ballAt); p.y+=.17*this.ball.scale.x; this.ball.position.copy(p); const d=far(this.ballAt); onFt?.(d,true); this.ringHit(d,onRing) }); this.restBall(to); this.ball.position.y+=.17*this.ball.scale.x; onFt?.(ft,true); this.pinCam(to) }
  /* The target rings: thin circles 30, 15 and 6 feet from the cup. They show while the ball is up and light one by one as it gets inside them. Only the ones it finishes inside can light */
  ringSet(ft){ const N=72, H=this.H; this.rings??=[0,1,2].map(()=>{ const g=new T.BufferGeometry(), ix=[]; g.setAttribute('position',new T.BufferAttribute(new Float32Array((N+1)*6),3)); for(let i=0;i<N;i++){ const k=i*2; ix.push(k,k+1,k+2,k+1,k+3,k+2) } g.setIndex(ix); const m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-16})); m.frustumCulled=false; m.renderOrder=4; this.s.add(m); return m });
    this.tags??=RINGS.map(f=>{ const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=128; c.height=48; x.font='700 32px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.shadowColor='#0b2a12'; x.shadowBlur=7; x.fillStyle='#ffffff'; for(let i=0;i<2;i++) x.fillText(f+' ft',64,25); const t=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,depthTest:false,fog:false,toneMapped:false})); t.renderOrder=7; this.s.add(t); return t });
    RINGS.forEach((f,k)=>{ const m=this.rings[k]; m.visible=true; m.userData={f,can:ft<=f,lit:false,pulse:0}; this.ringDrape(m,1) });
    this.ringFade=0; this.ringNext=0 }
  ringDrape(m,wide){ const N=72, H=this.H, A=m.geometry.attributes.position, f=m.userData.f, w=.13*(.7+f/40)*wide; for(let i=0;i<=N;i++){ const a=i/N*Math.PI*2; for(const j of [0,1]){ const r=f/3+(j?w:-w), p=this.turf([H.pin+Math.cos(a)*r,H.ps+Math.sin(a)*r]); A.setXYZ(i*2+j,p.x,p.y+.012,p.z) } } A.needsUpdate=true }   // laid over the slope
  ringHit(d,on,now){ const k=this.rings.findIndex(m=>m.userData.can&&!m.userData.lit); if(k<0||d>RINGS[k]+.01||(!now&&this.time<this.ringNext)) return false; const m=this.rings[k]; m.userData.lit=true; m.userData.pulse=1; this.ringNext=this.time+.13; on?.(k); return true }
  ringDraw(dt){ if(!this.rings?.[0].visible) return;
    for(const m of this.rings){ const u=m.userData, far=clamp(this.cam.position.distanceTo(this.flag.position)/11,.16,1.2); if(u.pulse>0||Math.abs(far-(u.far||0))>.02){ u.far=far; u.pulse=Math.max(0,u.pulse-dt*1.9); this.ringDrape(m,far*((u.lit?1.5:.9)+2.4*u.pulse**2)) } m.material.opacity=this.ringFade*(u.lit?.95:.42) }
    // how far out each ring is, written on its right edge and always the same size on screen
    const H=this.H, cp=this.cam.position, px=Math.tan(this.cam.fov*Math.PI/360)*2/((this.h||700)*this.cam.zoom); this.tags.forEach((g,k)=>{ const u=this.rings[k].userData, r=RINGS[k]/3, p=this.turf([H.pin-r*.5,H.ps+r*.866]), d=p.distanceTo(cp); g.visible=true; g.position.copy(p); g.scale.set(64*d*px,24*d*px,1); const at=p.project(this.cam); g.material.opacity=this.ringFade*(u.lit?1:.75)*smooth(10,6.5,d)*smooth(.98,.86,Math.abs(at.x)) });   // only once there's room for them
  }
  ringsShow(ft){ this.ringSet(ft); this.ringFade=1; for(const m of this.rings) m.userData.lit=m.userData.can }   // already played: just lay them out
  ringsHide(){ if(this.rings) for(const m of [...this.rings,...this.tags]) m.visible=false }
  /* A ring that spreads across the ground where the ball lands */
  thump(p,color,size=1){ if(this.calm) return; if(!this.wave){ this.wave=new T.Mesh(new T.RingGeometry(.8,1,48),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false,toneMapped:false})); this.wave.rotation.x=-Math.PI/2; this.wave.renderOrder=4; this.s.add(this.wave) }
    const w=this.wave; w.material.color.set(color); w.position.copy(p); w.visible=true; this.tween(520,t=>{ const e=1-(1-t)**3; w.scale.setScalar((.2+1.7*e)*size); w.material.opacity=.85*(1-t)**1.5; if(t>=1) w.visible=false }) }
  /* A soft dark spot under a small ball. The sun's shadows are too coarse for something this size */
  dab(b,bs){ if(!this.snug||!this.ball.visible||!this.grid){ if(this.spotM) this.spotM.visible=false; return } if(!this.spotM){ this.spotM=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:'#0c2412',transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-12})); this.spotM.rotation.x=-Math.PI/2; this.spotM.renderOrder=3; this.s.add(this.spotM) }
    const m=this.spotM, y=this.lie(b.x,b.z), h=Math.max(0,b.y-y-.17*bs); m.visible=true; m.position.set(b.x+.05*bs+h*.3,y+.008,b.z+h*.12); m.scale.setScalar(.2*bs*(1+h*1.5)); m.material.opacity=.5*this.snug*clamp(1-h*.8,.12,1) }
  spark(p){ if(this.calm||this.bitList.length>60||this.time<(this.sparkAt||0)) return; this.sparkAt=this.time+.03; const q=()=>(Math.random()-.5)*1.6; this.bitList.push({p:p.clone(),v:new T.Vector3(q(),q()+2,q()),s:.09*clamp(p.distanceTo(this.cam.position)/12,.2,1),c:col(Math.random()<.5?'#ffe27a':'#ffb347'),life:.55,spin:4}) }
  punch(k){ if(this.calm) return; this.cam.zoom=1+k; this.zoomTo=1; this.cam.updateProjectionMatrix() }
  /* The tracer: one ribbon that always faces the camera, so it stays the same width on every phone */
  traceStart(p){ const N=this.traceN=180; if(!this.trace){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3).setUsage(T.DynamicDrawUsage)); const ix=[]; for(let i=0;i<N-1;i++){ const k=i*2; ix.push(k,k+1,k+2,k+1,k+3,k+2) } g.setIndex(ix); this.trace=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false})); g.setAttribute('color',new T.BufferAttribute(new Float32Array(N*8),4).setUsage(T.DynamicDrawUsage)); this.trace.frustumCulled=false; this.trace.renderOrder=5; this.s.add(this.trace); this.tracePts=[] }
    if(!this.glow){ const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=64; const r=x.createRadialGradient(32,32,2,32,32,32); r.addColorStop(0,'#ffffff'); r.addColorStop(.16,'#ffffffb0'); r.addColorStop(.42,'#ffffff30'); r.addColorStop(1,'#ffffff00'); x.fillStyle=r; x.fillRect(0,0,64,64); this.glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T.AdditiveBlending})); this.glow.renderOrder=6; this.s.add(this.glow) }
    this.glow.visible=!this.calm; this.glow.position.copy(p); this.hot=0; this.halo=.8; this.baseC=col(this.ballLook==='gold'?'#ffe27a':'#ffffff'); this.heatC=col(this.ballLook==='gold'?'#ff9a3c':'#ffc640'); this.trace.material.opacity=.92; this.traceOff=0; this.tracePts=[p.clone()]; this.trace.visible=!this.calm }
  traceTo(p){ const L=this.tracePts; if(L.length>1&&L[L.length-2].distanceTo(p)<.42||L.length>=this.traceN) L[L.length-1].copy(p); else L.push(p.clone()) }
  traceFade(){ this.traceOff=1 }
  traceDraw(dt){ const m=this.trace; if(!m?.visible) return; if(this.traceOff){ m.material.opacity-=dt*1.1; if(m.material.opacity<=0){ m.visible=this.glow.visible=false; return } }
    const L=this.tracePts, A=m.geometry.attributes.position, C=m.geometry.attributes.color, d=this.tA??=new T.Vector3(), c=this.tB??=new T.Vector3(), n=L.length, k=Math.tan(this.cam.fov*Math.PI/360)/(this.h||700)*2;
    for(let i=0;i<n;i++){ const p=L[i]; d.subVectors(L[Math.min(n-1,i+1)],L[Math.max(0,i-1)]); c.subVectors(this.cam.position,p); const far=c.length(), w=Math.min(far*k*2.1,.18)*smooth(mix(1.5,.2,this.snug||0),mix(5,1.6,this.snug||0),far)*(.35+.65*i/n); d.cross(c).normalize().multiplyScalar(w); A.setXYZ(i*2,p.x+d.x,p.y+d.y,p.z+d.z); A.setXYZ(i*2+1,p.x-d.x,p.y-d.y,p.z-d.z); const q=n>1?i/(n-1):1, h=this.hot*smooth(.25,.9,q), o=.3+.7*q*q; for(const j of [0,1]) C.setXYZW(i*2+j,mix(this.baseC.r,this.heatC.r,h),mix(this.baseC.g,this.heatC.g,h),mix(this.baseC.b,this.heatC.b,h),o) }
    const G=this.glow, gp=this.ball.position, gd=gp.distanceTo(this.cam.position); G.visible=this.ball.visible; G.position.copy(gp); G.scale.setScalar(clamp(gd*.055,.1,2.2)*(1+.5*this.hot)); G.material.color.copy(this.baseC).lerp(this.heatC,this.hot); G.material.opacity=this.halo*(1-.45*this.snug)*m.material.opacity;
    A.needsUpdate=C.needsUpdate=true; m.geometry.setDrawRange(0,Math.max(0,n-1)*6) }
  async roll(from,to,ms=500){ const n=14; await this.tween(ms,t=>{ const e=1-(1-t)**2; const p=this.at(from.length?[mix(from[0],to[0],e),mix(from[1],to[1],e)]:mix(from,to,e)); p.y+=this.snug?.17*this.ball.scale.x:.17; this.rest=null; this.ball.position.copy(p) }) }
  burst(y,kind,n=26,size=1){ const p=y instanceof T.Vector3?y:this.at(y), sets={water:[this.L.water[1],'#ffffff',this.L.water[0]],sand:[this.L.sand,blend(this.L.sand,'#8a6a3a',.3)],grass:[this.L.fair[0],this.L.rough],leaf:[...this.L.leaf],win:['#ffe27a','#ff6a55','#ffffff','#6fd0ff','#b0ea68'],rock:['#3a2a2a','#ff8a3a','#6a5048','#ffd24a']}[kind]; if(this.calm) return;
    for(let i=0;i<n&&this.bitList.length<170;i++){ const a=Math.random()*6.3, pop=Math.min(1,size**.75), v=pop*(kind==='win'?5:3.5)*(.3+Math.random()), s=size*(kind==='win'?.13:kind==='rock'?.2+Math.random()*.25:.07+Math.random()*.12); this.bitList.push({p:p.clone().add(new T.Vector3(0,.3*pop,0)),v:new T.Vector3(Math.cos(a)*v,pop*(kind==='win'?11:7)*(.5+Math.random()*.7),Math.sin(a)*v),s,c:col(sets[i%sets.length]),life:1.3+Math.random()*.5,spin:Math.random()*8}) } }
  async meteorHit(y,{splash=false,onHit}={}){ const at=this.at(y), from=at.clone().add(new T.Vector3(26,52,-30)); this.meteor.visible=true; this.follow={watch:at}; this.ease=3; await this.tween(260); await this.tween(620,t=>{ this.meteor.position.lerpVectors(from,at,t*t*.35+t*.65); this.meteor.rotation.x+=.2; this.boom.position.copy(this.meteor.position); this.boom.intensity=160; if(this.bitList.length<150&&!this.calm) this.bitList.push({p:this.meteor.position.clone(),v:new T.Vector3((Math.random()-.5)*2,1.5,(Math.random()-.5)*2),s:.35,c:col(Math.random()<.5?'#ffb13d':'#ff6a1a'),life:.5,spin:3}) }); this.meteor.visible=false; onHit?.(); this.shake=1; this.burst(at,splash?'water':'rock',46); this.tween(700,t=>{this.boom.intensity=260*(1-t)}); await this.tween(650) }
  async rumble(){ this.shake=1.3; await this.tween(700,()=>{this.shake=Math.max(this.shake,.8)}) }

  /* ---------- Every frame ---------- */
  step(dt){
    dt=Math.min(dt,.05); this.time+=dt; const t=this.time, fast=dt*this.speed; this.fans.value=Math.max(0,this.cheerT=Math.max(0,this.cheerT-dt*.34))**.5; this.hitFx=Math.max(0,this.hitFx-dt*2.4); if(this.grade) this.grade.uniforms.hit.value=this.hitFx;
    for(const w of [...this.tweens]){ w.t+=fast*1000*(w.free?1:this.drama); const k=Math.min(1,w.t/w.ms); w.f(k); if(k>=1){this.tweens.delete(w);w.done()} }
    if(!this.H) return; const b=this.ball.position, f=this.follow;
    if(f==='hero'){ const a=Math.sin(t*.12)*.3-.12, p=this.at(0); this.eyeTo.set(p.x-1.9+Math.sin(a)*10,p.y+3,p.z+Math.cos(a)*10); this.lookTo.set(p.x-2.6,p.y+2.25,p.z-5) }
    else if(f==='over'){ const y=(.5+.5*Math.sin(t*.07-1.5))*this.H.pin, p=this.at(y); this.eyeTo.set(p.x+Math.sin(t*.1)*7,p.y+13,p.z+16); this.lookTo.set(p.x,p.y,p.z-14) }
    else if(f?.a){ const back=f.short?9:12; this.eyeTo.copy(b).addScaledVector(f.dir,-back); this.eyeTo.y=Math.max(b.y*.72+4.4,this.up(this.eyeTo.x,this.eyeTo.z)+3); this.lookTo.copy(b).addScaledVector(f.dir,7); this.lookTo.y=b.y*.62+.6 }
    else if(f?.rest){ this.eyeTo.copy(f.rest).addScaledVector(f.dir,-8.5); this.eyeTo.y=f.rest.y+4.6; this.lookTo.copy(f.rest).addScaledVector(f.dir,2) }
    else if(f?.watch){ this.lookTo.copy(f.watch) }
    const e=1-Math.exp(-this.ease*fast); this.eye.lerp(this.eyeTo,e); this.look.lerp(this.lookTo,e);
    const fl=this.up(this.eye.x,this.eye.z)+mix(1.3,.4,this.snug||0); if(this.eye.y<fl) this.eye.y=fl;
    this.cam.position.copy(this.eye); if(this.shake>0&&!this.calm){ this.shake=Math.max(0,this.shake-dt*1.8); const q=this.shake*.32; this.cam.position.x+=Math.sin(t*71)*q; this.cam.position.y+=Math.sin(t*83)*q }
    this.cam.lookAt(this.look); const cp=this.cam.position;
    // things that always move
    this.sky.position.copy(cp); this.back.position.set(cp.x*.6,0,Math.min(0,cp.z*.35)); this.sky.material.uniforms.time.value=t; this.sway.value=t; for(const U of this.waters) U.time.value=t;
    for(const p of [this.fall,this.float]) if(p.visible){ const U=p.material.uniforms; U.time.value=t; U.cam.value.copy(cp) }
    if(this.earth) this.earth.rotation.y=t*.03;
    const cl=this.flag.userData.cloth.geometry.attributes.position, b0=this.flag.userData.base, g=this.gust.value>.15?2.2:1; for(let i=0;i<cl.count;i++){ const x=b0[i*3]; cl.array[i*3+2]=Math.sin(x*2.6-t*5*g)*.16*x; cl.array[i*3+1]=b0[i*3+1]-x*x*.035+Math.sin(x*2-t*4*g)*.04*x } cl.needsUpdate=true; const least=mix(1,TRUE,this.snug||0), fs=clamp(this.flag.position.distanceTo(cp)/30,least,3.4), fat=clamp(.3/fs,1,2); this.flag.scale.setScalar(fs); this.flag.visible=(this.snug||0)>.5||Math.hypot(this.flag.position.x-cp.x,this.flag.position.z-cp.z)>3.4; /* flying past it, it would fill the screen */ this.flag.userData.pole.scale.set(fat,1,fat);
    // people
    const G=this.golfer, blink=(m,q)=>{if(m.isMesh)m.visible=((t+q)%3.7)<.11}; G.children[1].position.y=Math.sin(t*2.2)*.018; blink(G.userData.lids,0); for(const m of this.crewGroup.children){ const u=m.userData; if(u.hop>0) u.hop=Math.max(0,u.hop-dt*1.7); const h=Math.abs(Math.sin(u.hop*Math.PI*1.5))*Math.min(1,u.hop)*1.1; m.position.y=(u.floor||0)+h; u.head.rotation.y=Math.sin(t*.7+u.seed)*.22-.1; blink(u.lids,u.seed); u.head.position.y=2.92+Math.sin(t*2+u.seed)*.02; u.arms.forEach((a,i)=>a.rotation.z=(i?.2:-.2)+(i?1:-1)*(h>0?2.3*Math.min(1,u.hop*2):Math.sin(t*1.8+u.seed)*.03)) }
    const bs=Math.max(mix(1,.19,this.snug||0),b.distanceTo(cp)/20); this.ball.scale.setScalar(bs); if(this.rest&&this.snug) b.y=this.rest.y+.17*bs; this.dab(b,bs);
    if(this.rivals.count=this.rivalList.length){ const o=this.o||(this.o=new T.Object3D()); this.rivalList.forEach((q,i)=>{ const to=this.at(q.at); q.now=q.now?q.now.lerp(to,1-Math.exp(-5*dt)):to; o.position.copy(q.now); const rs=Math.max(least,q.now.distanceTo(cp)/18); o.position.y+=Math.sin(t*3+i)*.05*rs; o.rotation.set(0,0,0); o.scale.setScalar(rs); o.updateMatrix(); this.rivals.setMatrixAt(i,o.matrix); this.rivals.setColorAt(i,col(q.color)) }); this.rivals.instanceMatrix.needsUpdate=this.rivals.instanceColor.needsUpdate=true }
    const o=this.o||(this.o=new T.Object3D()); this.trail.count=this.trailPts.length; this.trailPts.forEach((p,i)=>{ o.position.copy(p); o.scale.setScalar((.15*(this.trailBig||1)*(1-i/26))*clamp(p.distanceTo(cp)/18,.2,9)); o.updateMatrix(); this.trail.setMatrixAt(i,o.matrix) }); this.trail.instanceMatrix.needsUpdate=true; if(!f?.a&&this.trailPts.length) this.trailPts.pop();
    this.traceDraw(dt); this.ringDraw(dt);
    const zt=this.zoomTo||1, zn=this.cam.zoom; if(zn!==zt){ const z=mix(zn,zt,1-Math.exp(-(zt>zn?1.6:5)*fast)); this.cam.zoom=Math.abs(z-zt)<.001?zt:z; this.cam.updateProjectionMatrix() }
    if(this.mark.visible){ const k=this.mark.userData.k*(1+Math.sin(t*5)*.07); this.mark.scale.set(k,this.mark.userData.k*.8,k) }
    this.bitList=this.bitList.filter(q=>(q.life-=dt)>0); this.bits.count=this.bitList.length; this.bitList.forEach((q,i)=>{ q.v.y-=16*dt; q.p.addScaledVector(q.v,dt); o.position.copy(q.p); o.rotation.set(t*q.spin,t*q.spin*.7,0); o.scale.setScalar(q.s*Math.min(1,q.life*2)); o.updateMatrix(); this.bits.setMatrixAt(i,o.matrix); this.bits.setColorAt(i,q.c) }); o.rotation.set(0,0,0); this.bits.instanceMatrix.needsUpdate=true; if(this.bits.instanceColor) this.bits.instanceColor.needsUpdate=true;
    // lightning and shooting stars
    if(this.mood.bolts&&!this.calm){ this.nextBolt??=t+3; if(t>this.nextBolt){ this.flash=.55; this.nextBolt=t+6+Math.random()*8; this.onBolt?.() } } this.flash=Math.max(0,this.flash-dt*2.2); this.sky.material.uniforms.flash.value=this.flash*.5; this.hemi.intensity=this.hemiBase+this.flash*2;
    if(this.mood.shooting&&!this.calm&&!this.meteor.visible&&Math.random()<dt*.7&&this.bitList.length<60){ const p=new T.Vector3(cp.x+(Math.random()-.5)*130,52+Math.random()*26,cp.z-110), v=new T.Vector3(-30,-13,0); for(let i=0;i<14;i++) this.bitList.push({p:p.clone().addScaledVector(v,-i*.018),v:v.clone(),s:.5*(1-i/15),c:col(i<4?'#fff3c8':'#ff9a4a'),life:1.1,spin:0}) }
    this.drawLine();
    // the sun's shadow follows the action
    const c=this.follow==='over'?this.lookTo:b; this.sun.target.position.set(Math.round(c.x/3)*3,Math.round(c.y/3)*3,Math.round(c.z/3)*3-7);   // in steps, so still shadows stay still
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir,55);
  }
  // Get every shader ready in the background before the first frame is shown
  async warm(){ this.stray.visible=this.mark.visible=true; try{ if(this.H&&!this.trace){ const p=this.at(0); this.traceStart(p); this.ringSet(0); this.thump(p,'#ffffff'); this.wave&&(this.wave.visible=false); this.trace.visible=this.glow.visible=false; this.ringsHide() }   // built now, so the first swing doesn't hitch
      if(this.comp) this.r.setRenderTarget(this.comp.readBuffer); await this.r.compileAsync?.(this.s,this.cam) }catch(e){} this.r.setRenderTarget(null); this.hideAim() }
  draw(){
    this.pickTrees(); const r=this.r, S=r.shadowMap, n=this.tick=(this.tick||0)+1, moving=this.tweens.size||this.bitList.length||this.eye.distanceToSquared(this.eyeTo)>.02;
    S.autoUpdate=false; if(n<4||n%(moving?2:6)===0) S.needsUpdate=true;   // nobody notices shadows running at half speed, or slower while the golfer waits
    if(this.comp) return this.comp.render();
    // On a phone the cards cover the bottom of the picture, so don't draw what's behind them
    const cut=this.inset&&this.w<=620&&performance.now()-this.insetAt>450?Math.max(0,this.solid):0; r.setScissor(0,cut,this.w,this.h-cut); r.setScissorTest(cut>0); r.render(this.s,this.cam);
  }
  // How excited everyone is: 0 nothing, 1 wild
  excite(v){ this.cheerT=Math.max(this.cheerT,v) }
  // The Gold ball: a reward for bringing friends. It only changes how the ball looks
  setBall(look){ this.ballLook=look; const m=this.ball.material, g=look==='gold'; m.color.set(g?'#ffc933':'#ffffff'); m.emissive.set(g?'#8a5a00':'#ffffff'); m.emissiveIntensity=g?.5:.18; m.metalness=g?.65:0; m.roughness=g?.24:.3 }
  setTrail(tier){ this.trail.material.color.set(this.ballLook==='gold'&&tier<2?'#ffe27a':['#ffffff','#e9fbff','#9fe0ff','#ffb13d','#ff5a2a','#ff5fe0'][Math.max(0,tier)]); this.trailBig=1+Math.max(0,tier)*.42 }
  // Where a yard mark is on screen, for labels
  spot(y,lift=0){ const v=this.at(y); v.y+=lift; v.project(this.cam); return {x:(v.x+1)/2*this.w,y:(1-v.y)/2*this.h,behind:v.z>1} }
}
