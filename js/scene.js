// The 3D course: terrain, worlds, weather, the ball, the golfer and the camera.
// Yards become scene units with K. The hole runs away from the camera along -z.
import * as T from '../vendor/three.module.min.js';
import {part,merge,vinyl,makeCaddie,makeGolfer} from './figure.js';
import {dice} from './rules.js';

const K=.25, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const col=c=>new T.Color(c), blend=(a,b,t)=>'#'+col(a).lerp(col(b),t).getHexString();
const hash2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash2(i,j),hash2(i+1,j),u),mix(hash2(i,j+1),hash2(i+1,j+1),u),v)};

/* ---------- How each world looks ---------- */
const LOOKS={
  meadow:{sky:['#2488e0','#c4ecff'],sun:['#fff3d2',3.1],amb:['#cfeaff','#5f9447',1.5],rough:'#4a9c3e',fair:['#86d24f','#78c545'],green:'#b0ea68',sand:'#f6e3ae',water:['#1577c4','#63c7f0'],tuft:'#3f8f38',tree:'round',leaf:['#3d9b48','#58b352','#2f8746','#79c255'],trunk:'#7a5230',back:'hills',far:['#7fc48c','#a5d8bd'],float:null},
  desert:{sky:['#3b9ad6','#ffe6bd'],sun:['#ffe9bd',3.5],amb:['#ffe9cf','#c07a45',1.35],rough:'#dca565',fair:['#b5cc62','#a7bf58'],green:'#d0e878',sand:'#fbebc4',water:['#1a93b5','#7fe0dc'],tuft:'#b98a3e',tree:'cactus',leaf:['#4f9a5c','#5fae66','#438a55'],trunk:'#b5623a',back:'mesa',far:['#c9683f','#e39a66'],float:null},
  alpine:{sky:['#3f8fd8','#e6f4ff'],sun:['#fff8ea',2.6],amb:['#e6f3ff','#9db4c8',1.5],rough:'#eaf2f8',fair:['#b4dfba','#a6d4ae'],green:'#8fdc98',sand:'#f2e6c2',water:['#6fc3e6','#dff6ff'],tuft:'#c3d6e2',tree:'pine',leaf:['#2f7a5c','#3a8a66','#276a52'],trunk:'#5d4330',back:'peaks',far:['#7f9ec0','#ffffff'],float:null},
  coast:{sky:['#1f93e0','#ffeeda'],sun:['#fff0d0',3.2],amb:['#d8f1ff','#8aa860',1.5],rough:'#6db04e',fair:['#97da5c','#89cd52'],green:'#bdf078',sand:'#fdeec2',water:['#0c8fc4','#74e3e8'],tuft:'#57a045',tree:'palm',leaf:['#46ab4e','#5bbd55','#38994a'],trunk:'#9a7248',back:'ocean',far:['#0f86bf','#58c9e0'],float:null},
  autumn:{sky:['#5b9fd0','#ffe5c4'],sun:['#ffe2ae',3],amb:['#ffeeda','#8a7038',1.35],rough:'#a9913f',fair:['#a6c653','#98b84a'],green:'#c8e26a',sand:'#f3dfae',water:['#23759c','#7cc7d8'],tuft:'#94772f',tree:'round',leaf:['#e2762b','#d9482b','#f0a531','#c93a2e'],trunk:'#5f4029',back:'hills',far:['#cf8f4e','#e6b877'],float:'leaf'},
  volcano:{sky:['#2c1626','#ff8a4a'],sun:['#ffb47a',2.4],amb:['#ffb79a','#4a2a35',1.35],rough:'#54434a',fair:['#93a552','#86984a'],green:'#bcd65a',sand:'#b99a84',water:['#e03a0c','#ffc53d'],tuft:'#6b4f4d',tree:'burnt',leaf:['#3c3036','#4c3d42'],trunk:'#352a2f',back:'volcano',far:['#4b2f3c','#7b4347'],float:'ember',glow:true},
  sakura:{sky:['#6fb4ee','#ffe9f1'],sun:['#fff0ea',2.8],amb:['#fff0f6','#8aa86a',1.5],rough:'#77b860',fair:['#a2dd70','#95d165'],green:'#c6f18c',sand:'#fbeccb',water:['#2e8fd0','#a5dcf6'],tuft:'#66a653',tree:'round',leaf:['#f7a8c8','#fbc4da','#ee8ab4','#ffd9e6'],trunk:'#5d3f39',back:'fuji',far:['#7f9cc6','#ffffff'],float:'petal'},
  moon:{sky:['#05060f','#1a1c34'],sun:['#f4f2ff',3.3],amb:['#8f9ad0','#45485e',.95],rough:'#8a8d9c',fair:['#b7bacb','#abaec0'],green:'#8fe6c8',sand:'#63667a',water:['#1fae6a','#b8ff8a'],tuft:null,tree:'crystal',leaf:['#7fd0ff','#c49bff','#8ff0d6'],trunk:'#6e7183',back:'moon',far:['#5c5f72','#8a8da0'],float:null,stars:1,glow:true}
};
// What the weather does to the light. t = how strongly the tint replaces the sky
const MOODS={
  clear:{}, rain:{sky:['#5a7288','#b4c4cd'],t:.85,sun:.45,amb:.95,fall:'rain',fog:[30,190]}, snow:{sky:['#8fa9c2','#e9f1f7'],t:.8,sun:.6,amb:1.1,fall:'snow',fog:[26,170]},
  storm:{sky:['#2a3344','#7c8796'],t:.92,sun:.3,amb:.85,fall:'rain',bolts:true,fog:[26,170]}, meteor:{sky:['#1b1038','#a8467c'],t:.8,sun:.65,amb:.95,stars:1,shooting:true},
  heat:{sky:['#e8913a','#ffe9ae'],t:.6,sun:1.2,amb:1.1,big:true,fall:'dust'}, fog:{sky:['#b9c6cc','#dfe6e8'],t:.95,sun:.35,amb:1.15,fog:[6,74]}, gale:{t:.35,sky:['#7f9aa8','#dbe4e4'],sun:.8,amb:1,fall:'wind'},
  moon:{}, aurora:{sky:['#071333','#1f5a6e'],t:.95,sun:.5,amb:.95,stars:1,aurora:1}, eclipse:{sky:['#0e0c22','#b8562f'],t:.88,sun:.5,amb:.85,stars:.6,eclipse:1}, quake:{sky:['#8a7a63','#ead9b8'],t:.45,sun:.85,amb:1,fall:'dust'}
};

/* ---------- Shaders ---------- */
const fogBits=`uniform vec3 fogC; uniform vec2 fogR; varying float vD; vec3 foggy(vec3 c){ return mix(c,fogC,smoothstep(fogR.x,fogR.y,vD)); }`;
const skyMat=()=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:col('#fff')},hor:{value:col('#fff')},sunDir:{value:new T.Vector3(0,1,0)},sunC:{value:col('#fff')},size:{value:.045},stars:{value:0},aurora:{value:0},ecl:{value:0},flash:{value:0},time:{value:0}},
  vertexShader:`varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }`,
  fragmentShader:`varying vec3 d; uniform vec3 top,hor,sunDir,sunC; uniform float size,stars,aurora,ecl,flash,time;
  float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=h3(vec3(i,1.)),b=h3(vec3(i+vec2(1,0),1.)),c=h3(vec3(i+vec2(0,1),1.)),e=h3(vec3(i+vec2(1,1),1.)); return mix(mix(a,b,f.x),mix(c,e,f.x),f.y); }
  void main(){ vec3 n=normalize(d); float h=max(n.y,0.); vec3 c=mix(hor,top,pow(h,.55));
    float a=acos(clamp(dot(n,sunDir),-1.,1.));
    if(ecl>.5){ float r=a/size; c+=vec3(1.,.72,.42)*exp(-max(r-1.,0.)*1.5)*.95; float ray=.5+.5*sin(atan(n.y-sunDir.y,n.x-sunDir.x)*9.); c+=vec3(1.,.85,.6)*exp(-max(r-1.,0.)*(2.2+ray*2.))*.6; c=mix(vec3(.015,.012,.03),c,smoothstep(.96,1.02,r)); }
    else { c+=sunC*exp(-a/size*.42)*.34; c=mix(c,sunC*1.15,1.-smoothstep(size*.94,size,a)); }
    if(stars>0.){ vec3 p=n*130.; vec3 g=floor(p); float s=h3(g); float tw=.6+.4*sin(time*2.+s*60.); float q=length(fract(p)-.5); c+=vec3(step(.985,s)*smoothstep(.34,.05,q)*tw*stars*smoothstep(.02,.3,n.y)); }
    if(aurora>0.&&n.y>.02){ vec2 p=n.xz/(n.y+.25); float w=n2(vec2(p.x*1.6+time*.05,p.y*.7))*2.4; float b=pow(.5+.5*sin(p.x*3.4+w*3.+time*.13),5.); float b2=pow(.5+.5*sin(p.x*2.3-w*2.4-time*.1+2.),6.); float m=smoothstep(.02,.2,n.y)*smoothstep(1.,.28,n.y); c+=(vec3(.18,1.,.62)*b+vec3(.62,.3,1.)*b2)*m*.85*aurora; }
    c+=flash*vec3(.75,.8,1.); gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  
  #include <colorspace_fragment>
  }`});
const waterMat=()=>new T.ShaderMaterial({transparent:true,uniforms:{a:{value:col('#fff')},b:{value:col('#fff')},glow:{value:0},ice:{value:0},time:{value:0},light:{value:1},fogC:{value:col('#fff')},fogR:{value:new T.Vector2(50,300)}},
  vertexShader:`varying vec2 u; varying vec3 w; varying float vD; void main(){ u=uv*2.-1.; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 v=viewMatrix*p; vD=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader:`varying vec2 u; varying vec3 w; uniform vec3 a,b; uniform float glow,ice,time,light; ${fogBits}
  float wave(vec2 p,float t){ return sin(p.x*1.7+t*1.3+sin(p.y*1.1+t*.7)*1.2)*.5+sin(p.y*2.3-t*1.1+sin(p.x*.9-t*.5)*1.4)*.5; }
  void main(){ float r=length(u), t=time*(1.-ice); float v=wave(w.xz,t)*.5+.5, v2=wave(w.xz*2.3+3.,t*1.4)*.5+.5; vec3 c=mix(a,b,smoothstep(.25,1.,r)*.55+v*.22);
    if(glow>.5){ float crust=smoothstep(.42,.62,v*.6+v2*.4); c=mix(b*1.25,a*.55,crust); }
    else if(ice>.5){ float crack=smoothstep(.035,0.,abs(v-.5))*.5+smoothstep(.03,0.,abs(v2-.52))*.3; c=mix(c,vec3(1.),.28+crack); }
    else { c+=smoothstep(.86,.97,v*v2*1.25)*.75; float foam=smoothstep(.86,.93,r+v*.035)*(1.-smoothstep(.97,1.,r)*.2); c=mix(c,vec3(1.),foam*.62); }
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

/* ---------- Tree shapes: foliage is tinted per tree, trunks are not ---------- */
const ico=(d=1)=>new T.IcosahedronGeometry(1,d), cyl=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s), W='#ffffff';
function lumpy(g,k,seed){ const p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), n=1+(noise(x*2.1+seed,y*2.1+z*1.7+seed)-.5)*k; p.setXYZ(i,x*n,y*n,z*n) } g.computeVertexNormals(); return g }
const palmLeaf=(()=>{ const g=new T.PlaneGeometry(.75,3,2,7); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i)+1.5, w=Math.sin(Math.min(1,y/3*.92+.08)*Math.PI)**.6; p.setXYZ(i,p.getX(i)*w,.55*Math.sin(y*.75)-y*y*.12-Math.abs(p.getX(i))*.35,y*.93) } g.computeVertexNormals(); return g })();
const TREES={
  round:()=>({leaf:[part(lumpy(ico(1),.35,1),W,[0,3.5,0],[0,0,0],[1.55,1.4,1.5]),part(lumpy(ico(1),.35,5),W,[.95,2.9,.3],[0,0,0],[1,.9,1]),part(lumpy(ico(1),.35,9),W,[-.9,3,-.3],[0,0,0],[1.05,.95,1]),part(lumpy(ico(1),.3,3),W,[.1,4.5,.1],[0,0,0],[.95,.85,.95])],wood:[part(cyl(.17,.32,2.8),W,[0,1.3,0])]}),
  pine:()=>({leaf:[0,1,2,3].map(i=>part(cyl(.04,1.55-i*.32,1.7,9),W,[0,1.9+i*1.05,0],[0,i,0])),wood:[part(cyl(.18,.28,1.4),'#5d4330',[0,.6,0]),...[0,1,2,3].map(i=>part(cyl(.02,1.18-i*.25,1.1,9),W,[0,2.3+i*1.06,0],[0,i,0],[1.02,.8,1.02]))],own:true}),
  palm:()=>({leaf:Array.from({length:9},(_,i)=>part(palmLeaf,W,[1.02,5.15,0],[.1*(i%2),i/9*Math.PI*2,0],[1,1,1])),wood:[0,1,2,3,4,5].map(i=>part(cyl(.17-i*.012,.22-i*.012,1),W,[.05+i*i*.038,.45+i*.9,0],[0,0,-.05-i*.055])),two:true}),
  cactus:()=>({leaf:[part(new T.CapsuleGeometry(.48,2.6,3,8),W,[0,1.7,0]),part(new T.CapsuleGeometry(.28,.9,2,7),W,[1.05,2.4,0]),part(new T.CapsuleGeometry(.26,.5,2,7),W,[.62,1.85,0],[0,0,Math.PI/2]),part(new T.CapsuleGeometry(.26,.7,2,7),W,[-.98,2,0]),part(new T.CapsuleGeometry(.24,.4,2,7),W,[-.58,1.55,0],[0,0,Math.PI/2])],wood:[part(lumpy(ico(1),.6,4),W,[1.9,.25,.8],[0,0,0],[.7,.5,.6]),part(lumpy(ico(1),.6,8),W,[-1.5,.15,-.6],[0,0,0],[.45,.35,.5])]}),
  burnt:()=>({leaf:[part(lumpy(ico(1),.7,2),W,[1.8,.5,.4],[0,0,0],[1.1,.9,1]),part(lumpy(ico(1),.7,6),W,[-1.4,.3,-.7],[0,0,0],[.7,.6,.8])],wood:[part(cyl(.12,.32,3.6),W,[0,1.7,0],[0,0,.06]),part(cyl(.05,.12,1.7),W,[.62,3,0],[0,0,-.8]),part(cyl(.04,.1,1.5),W,[-.62,3.4,.1],[.2,0,.75]),part(cyl(.03,.08,1.1),W,[.1,3.9,-.4],[-.6,0,.1])]}),
  crystal:()=>({leaf:[[0,0,0,1.1,0],[.7,0,.2,.7,-.35],[-.6,0,.1,.8,.3],[.1,0,-.6,.6,.1]].map(([x,,z,s,r])=>part(new T.OctahedronGeometry(1,0),W,[x,s*1.1,z],[r*.5,x,r],[s*.5,s*1.9,s*.5])),wood:[part(lumpy(ico(1),.6,4),W,[1.5,.2,-.6],[0,0,0],[.8,.5,.7]),part(lumpy(ico(1),.6,7),W,[-1.5,.1,.5],[0,0,0],[.5,.35,.55])],shiny:true})
};

export class Stage{
  constructor(canvas,{calm=false,low=false}={}){
    this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); this.canvas=canvas;
    this.r.toneMapping=T.NeutralToneMapping; this.r.toneMappingExposure=1.08; this.r.shadowMap.enabled=true; this.r.shadowMap.type=T.PCFShadowMap;
    this.calm=calm; this.low=low; this.speed=1; this.time=0; this.tweens=new Set(); this.inset=0; this.shake=0; this.flash=0; this.follow=null;
    const s=this.s=new T.Scene(); s.fog=new T.Fog('#cfe',60,320);
    this.cam=new T.PerspectiveCamera(46,1,.3,900); this.eye=new T.Vector3(3,6,12); this.look=new T.Vector3(0,2,-10); this.eyeTo=this.eye.clone(); this.lookTo=this.look.clone(); this.ease=4;
    this.sun=new T.DirectionalLight('#fff',3); this.sun.castShadow=true; const c=this.sun.shadow.camera; c.left=c.bottom=-26; c.right=c.top=26; c.near=1; c.far=120; this.sun.shadow.mapSize.set(2048,2048); this.sun.shadow.bias=-.0006; this.sun.shadow.normalBias=.03;
    this.hemi=new T.HemisphereLight('#fff','#888',1.5); s.add(this.sun,this.sun.target,this.hemi);
    this.sky=new T.Mesh(new T.SphereGeometry(600,32,20),skyMat()); this.sky.frustumCulled=false; this.sky.renderOrder=-10; s.add(this.sky);
    this.course=new T.Group(); this.back=new T.Group(); s.add(this.course,this.back);
    this.golfer=makeGolfer(); this.golfer.rotation.y=Math.PI/2; this.team=new T.Group(); this.crewGroup=new T.Group(); this.team.add(this.golfer,this.crewGroup); s.add(this.team);
    this.ball=new T.Mesh(new T.SphereGeometry(.17,16,12),new T.MeshStandardMaterial({color:'#ffffff',roughness:.3,emissive:'#ffffff',emissiveIntensity:.18})); this.ball.castShadow=true; s.add(this.ball);
    this.trail=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.55,fog:false}),26); this.trail.frustumCulled=false; this.trail.count=0; this.trailPts=[]; s.add(this.trail);
    this.dots=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:'#ffffff',fog:false,toneMapped:false}),34); this.dots.frustumCulled=false; this.dots.visible=false; s.add(this.dots);
    this.mark=new T.Group(); const rm=new T.MeshBasicMaterial({color:'#ffe27a',fog:false,toneMapped:false,transparent:true,side:T.DoubleSide});
    const ringM=new T.Mesh(new T.RingGeometry(.72,1,40),rm); ringM.rotation.x=-Math.PI/2; ringM.position.y=.12;
    const beam=new T.Mesh(new T.CylinderGeometry(.5,.8,9,20,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:col('#ffe27a')}},vertexShader:`varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying float h; uniform vec3 c; void main(){ gl_FragColor=vec4(c,pow(1.-h,1.6)*.62);
  #include <colorspace_fragment>
  }`})); beam.position.y=4.5; this.mark.add(ringM,beam); this.mark.userData={ring:ringM,beam}; this.mark.visible=false; s.add(this.mark);
    this.bits=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.6}),170); this.bits.frustumCulled=false; this.bits.count=0; this.bitList=[]; this.bits.setColorAt(0,col('#fff')); s.add(this.bits);
    this.meteor=new T.Mesh(new T.IcosahedronGeometry(1.1,1),new T.MeshBasicMaterial({color:'#ffd08a',fog:false})); this.meteor.visible=false; this.boom=new T.PointLight('#ff8a3a',0,60,1.6); s.add(this.meteor,this.boom);
    const n=900,pos=new Float32Array(n*3),rn=new Float32Array(n); for(let i=0;i<n;i++){pos[i*3]=Math.random();pos[i*3+1]=Math.random();pos[i*3+2]=Math.random();rn[i]=Math.random()} const fg=new T.BufferGeometry(); fg.setAttribute('position',new T.BufferAttribute(pos,3)); fg.setAttribute('rnd',new T.BufferAttribute(rn,1));
    this.fall=new T.Points(fg,fallMat()); this.fall.frustumCulled=false; this.fall.visible=false; this.float=new T.Points(fg.clone(),fallMat()); this.float.frustumCulled=false; this.float.visible=false; s.add(this.fall,this.float);
    this.leafMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8}); this.woodMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9}); this.sway={value:0}; this.gust={value:.06};
    const bend=m=>{ m.onBeforeCompile=sh=>{ sh.uniforms.uT=this.sway; sh.uniforms.uG=this.gust; sh.vertexShader='uniform float uT,uG;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.4; float k=max(position.y,0.); transformed.x+=sin(uT*1.6+ph)*uG*k*.35-uG*k*.25; transformed.z+=cos(uT*1.2+ph)*uG*k*.18;
      #endif`) } };
    bend(this.leafMat); this.tuftMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1}); bend(this.tuftMat);
    this.resize();
  }
  /* ---------- Size and quality ---------- */
  resize(){ const w=this.canvas.clientWidth||390,h=this.canvas.clientHeight||700; this.w=w; this.h=h; this.r.setPixelRatio(Math.min(devicePixelRatio||1,this.low?1.25:2)); this.r.setSize(w,h,false); this.frameView() }
  setInset(px){ if(Math.abs(px-this.inset)<2) return; this.inset=px; this.frameView() }
  frameView(){ const free=Math.max(160,this.h-this.inset), a=this.w/this.h; let t=Math.tan(23.5*Math.PI/180)*this.h/free; const half=t*a; if(half<.44) t*=.44/half; this.cam.fov=2*Math.atan(t)*180/Math.PI; this.cam.aspect=a; this.cam.setViewOffset(this.w,this.h,0,(this.h-free)/2,this.w,this.h); this.cam.updateProjectionMatrix(); const px=this.h*this.r.getPixelRatio()/(2*t); this.fall.material.uniforms.px.value=this.float.material.uniforms.px.value=px }
  setLow(v){ if(v===this.low) return; this.low=v; this.r.shadowMap.enabled=!v; this.s.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)}); this.resize(); if(this.H) this.setHole(this.H) }

  /* ---------- Where things are ---------- */
  cx(y){ const H=this.H; return H.bend*Math.min(8,H.pin*K*.07)*Math.sin(clamp(y/H.pin,-.1,1.25)*2.4) }
  up(x,z){
    const H=this.H, y=-z/K, d=Math.abs(x-this.cx(y)); let h=(noise(x*.09+50,z*.09)-.5)*.7*smooth(0,6,d)+(noise(z*.035,7)-.5)*1.1; h-=(noise(0,7)-.5)*1.1;
    h+=smooth(8,36,d)*(1.2+noise(x*.05+9,z*.05+H.look*50)*5.2);
    for(const z0 of this.zones){ const e=((x-z0.x)/z0.w)**2+((z-z0.z)/z0.l)**2; if(e>3) continue;
      if(z0.t==='green') h+=(1-smooth(.75,2.4,e))*.45; else if(z0.t==='water') h=mix(h,z0.y-.75,1-smooth(.55,1.35,e)); else h=mix(h,z0.y-(z0.t==='crater'?.5:.34),1-smooth(.3,1.05,e)) }
    return h;
  }
  at(y){ const x=this.cx(y), z=-y*K; return new T.Vector3(x,this.up(x,z),z) }

  /* ---------- Build a hole ---------- */
  setHole(H){
    this.H=H; const L=this.L=LOOKS[H.world], mood=MOODS[H.weather]||{}, r=dice('trees'+H.look), bgone=g=>{g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material?.map)o.material.map.dispose()});g.clear()};
    bgone(this.course); bgone(this.back); this.zones=[]; this.waters=[];
    const base=y=>(noise(-y*K*.035,7)-.5)*1.1-(noise(0,7)-.5)*1.1;
    const zone=(t,a,b,w)=>{ const m=(a+b)/2; this.zones.push({t,a,b,x:this.cx(m),z:-m*K,l:Math.max(1.1,(b-a)*K/2+.35),w,y:base(m)}) };
    zone('green',H.green[0],H.green[1],Math.max(3.2,H.g*K*1.5)); H.haz.forEach((h,i)=>zone(h.t,h.a,h.b,h.t==='water'?9.5+(i%2)*2:h.t==='crater'?4.2:5+(i%3)));
    // light and sky
    const t=mood.t||0, top=blend(L.sky[0],(mood.sky||L.sky)[0],t), hor=blend(L.sky[1],(mood.sky||L.sky)[1],t), U=this.sky.material.uniforms, night=!!(mood.stars||L.stars);
    U.top.value.set(top); U.hor.value.set(hor); U.stars.value=mood.stars||L.stars||0; U.aurora.value=mood.aurora||0; U.ecl.value=mood.eclipse||0; U.size.value=mood.eclipse?.085:mood.big?.12:.05;
    const dir=new T.Vector3(mood.eclipse?.16:.42,mood.eclipse?.36:.62,mood.eclipse?-1:-.55).normalize(); U.sunDir.value.copy(dir); U.sunC.value.set(mood.t>.8&&!mood.eclipse&&!mood.stars?hor:L.sun[0]); if(mood.stars&&!mood.eclipse) U.sunC.value.set('#e9ecff');
    this.sunDir=new T.Vector3(.55,.95,.42).normalize(); this.sun.color.set(blend(L.sun[0],night?'#b9c8ff':'#ffffff',night&&!L.glow?.6:0)); this.sun.intensity=L.sun[1]*(mood.sun??1); this.hemi.color.set(blend(L.amb[0],hor,t*.4)); this.hemi.groundColor.set(L.amb[1]); this.hemi.intensity=this.hemiBase=L.amb[2]*(mood.amb??1);
    const len=H.oob*K, fog=mood.fog||[70,330+len*.4]; this.s.fog.color.set(hor); this.s.fog.near=fog[0]; this.s.fog.far=Math.max(fog[1],mood.fog?0:len+160); this.light=clamp((mood.sun??1)*.55+.45);
    this.mood=mood; this.gust.value=H.weather==='gale'?.34:H.weather==='storm'?.2:L.tree==='crystal'?0:.06;
    this.setFall(this.fall,mood.fall); this.setFall(this.float,mood.fall==='rain'||mood.fall==='snow'?null:L.float);
    this.ground(); this.scenery(r); this.backdrop(); this.placeFlag(); this.hideAim();
  }
  setFall(p,name){ const f=FALLS[name]; p.visible=!!f; if(!f) return; const U=p.material.uniforms; p.geometry.setDrawRange(0,Math.floor(f.n*(this.low?.5:1))); U.vel.value.set(...f.vel); U.size.value=f.size; U.shape.value=f.shape; U.c1.value.set(f.c[0]); U.c2.value.set(f.c[1]); U.op.value=f.op; U.sway.value=f.sway||0 }
  ground(){
    const H=this.H, L=this.L, z0=26, z1=-(H.oob*K+70), len=z0-z1, wide=150, tw=52, segZ=Math.min(260,Math.round(len/1.05)), segX=72;
    const g=new T.PlaneGeometry(1,1,segX,segZ), p=g.attributes.position, uv=g.attributes.uv, tint=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){ const u=p.getX(i)*2, x=Math.sign(u)*(Math.abs(u)*.22+Math.abs(u)**2.6*.78)*wide/2, z=mix(z1,z0,p.getY(i)*-1+.5); p.setXYZ(i,x,this.up(x,z),z); uv.setXY(i,clamp(x/tw+.5,.004,.996),(z-z1)/len); const n=.86+noise(x*.07,z*.07)*.2+noise(x*.35,z*.35)*.06; tint.set([n,n,n],i*3) }
    g.setAttribute('color',new T.BufferAttribute(tint,3)); g.computeVertexNormals();
    const tex=new T.CanvasTexture(this.paint(z1,len,tw)); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=this.low?4:8; tex.flipY=false; tex.needsUpdate=true;
    const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:H.weather==='rain'||H.weather==='storm'?.62:.95})); m.receiveShadow=true; this.course.add(m);
    for(const z of this.zones) if(z.t==='water') this.pool(z);
    // craters glow for a while
    for(const z of this.zones) if(z.t==='crater'){ const c=new T.Mesh(new T.TorusGeometry(1,.16,8,30),new T.MeshStandardMaterial({color:blend(L.rough,'#2a2022',.6),roughness:1})); c.rotation.x=-Math.PI/2; c.scale.set(z.w*.92,z.l*.95,1.6); c.position.set(z.x,z.y+.02,z.z); c.castShadow=true; const hot=new T.Mesh(new T.CircleGeometry(1,26),new T.MeshBasicMaterial({color:'#ff7a2a',transparent:true,opacity:.5})); hot.rotation.x=-Math.PI/2; hot.scale.set(z.w*.4,z.l*.45,1); hot.position.set(z.x,z.y-.42,z.z); this.course.add(c,hot) }
  }
  // Paints the course from above: rough, mowed stripes, green, sand
  paint(z1,len,tw){
    const H=this.H, L=this.L, sx=this.low?512:1024, sy=Math.min(this.low?2048:4096,Math.round(len*sx/tw)), c=document.createElement('canvas'); c.width=sx; c.height=sy; const g=c.getContext('2d'), kx=sx/tw, ky=sy/len, X=x=>(x+tw/2)*kx, Y=z=>(z-z1)*ky, r=dice('paint'+H.look);
    g.fillStyle=L.rough; g.fillRect(0,0,sx,sy);
    const blob=(n,cs,s,a)=>{ g.globalAlpha=a; for(let i=0;i<n;i++){ g.fillStyle=cs[i%cs.length]; const x=X((r()-.5)*tw*.94),y=r()*sy,w=s*(.5+r())*kx; g.beginPath(); g.ellipse(x,y,w,w*.7,r()*3,0,7); g.fill() } g.globalAlpha=1 };
    blob(len*1.4,[blend(L.rough,'#000000',.12),blend(L.rough,'#ffffff',.1)],1.7,.3); blob(len*(this.low?14:30),[blend(L.rough,'#000000',.22),blend(L.rough,'#ffffff',.2)],.085,.5);
    const strip=(a,b,half,paint)=>{ g.beginPath(); const N=60; for(let i=0;i<=N;i++){const y=mix(a,b,i/N);g.lineTo(X(this.cx(y)-half(i/N)),Y(-y*K))} for(let i=N;i>=0;i--){const y=mix(a,b,i/N);g.lineTo(X(this.cx(y)+half(i/N)),Y(-y*K))} g.closePath(); paint() };
    const end=t=>Math.sqrt(Math.max(0,1-Math.max(0,(Math.abs(t-.5)-.44)/.06)**2)), wob=t=>end(t)*(5.4+Math.sin(t*9+H.look*20)*.7);
    const fa=Math.max(12,H.rough), fb=H.green[0]+8;
    if(fb-fa>14){ strip(fa-5,fb+1,t=>wob(t)+.55*end(t),()=>{g.fillStyle=blend(L.rough,L.fair[0],.5);g.fill()});
      strip(fa,fb,wob,()=>{ g.save(); g.clip(); g.fillStyle=L.fair[0]; g.fillRect(0,0,sx,sy); g.fillStyle=L.fair[1]; for(let y=0,i=0;y<H.oob;y+=11,i++) if(i%2) g.fillRect(0,Y(-(y+11)*K),sx,11*K*ky); g.globalAlpha=.1; for(let i=0;i<len*30;i++){g.fillStyle=i%2?'#ffffff':'#0a2a0a';g.fillRect(X((r()-.5)*15+0),r()*sy,1.5,4)} g.restore(); g.globalAlpha=1 }) }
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
  pool(z){ const m=new T.Mesh(new T.PlaneGeometry(2,2),waterMat()), U=m.material.uniforms, L=this.L; U.a.value.set(L.water[0]); U.b.value.set(L.water[1]); U.glow.value=this.H.world==='volcano'?1:0; U.ice.value=this.H.weather==='snow'?1:0; U.light.value=this.light; U.fogC.value=this.s.fog.color; U.fogR.value.set(this.s.fog.near,this.s.fog.far); m.rotation.x=-Math.PI/2; m.scale.set(z.w*1.02,z.l*1.02,1); m.position.set(z.x,z.y-.16,z.z); m.renderOrder=2; this.waters.push(U); this.course.add(m);
    if(L.glow&&this.H.world==='volcano'&&this.waters.length<3){ const p=new T.PointLight('#ff6a1a',26,16,1.7); p.position.set(z.x,z.y+2,z.z); this.course.add(p) } }
  scenery(r){
    const H=this.H, L=this.L, kit=TREES[L.tree](), leaf=merge(kit.leaf), wood=merge(kit.wood), spots=[], end=H.oob*K+46;
    const n=Math.round(clamp(end*1.15,70,240)*(this.low?.6:1));
    for(let i=0;i<n*3&&spots.length<n;i++){ const z=14-r()*(end+14), side=r()<.5?-1:1, x=this.cx(-z/K)+side*(10.5+r()**1.5*44); if(z>2&&Math.abs(x)<15) continue; if(this.zones.some(q=>((x-q.x)/(q.w+2.2))**2+((z-q.z)/(q.l+2))**2<1)) continue; spots.push([x,z,.7+r()*.75,r()*6.3,r()]) }
    const lm=kit.shiny?new T.MeshStandardMaterial({vertexColors:true,roughness:.15,metalness:.1,emissive:'#5a7ad0',emissiveIntensity:.35,flatShading:true}):kit.two?Object.assign(this.leafMat,{side:T.DoubleSide}):this.leafMat;
    const A=new T.InstancedMesh(leaf,lm,spots.length), B=new T.InstancedMesh(wood,this.woodMat,spots.length), o=new T.Object3D();
    spots.forEach(([x,z,s,a,k],i)=>{ o.position.set(x,this.up(x,z)-.12,z); o.rotation.set(0,a,0); o.scale.set(s,s*(.9+k*.3),s); o.updateMatrix(); A.setMatrixAt(i,o.matrix); B.setMatrixAt(i,o.matrix); A.setColorAt(i,col(L.leaf[Math.floor(k*L.leaf.length)]).multiplyScalar(.92+k*.16)); B.setColorAt(i,col(kit.own?(i%1?W:'#ffffff'):L.trunk)) });
    A.castShadow=B.castShadow=true; A.receiveShadow=true; this.course.add(A,B);
    // grass tufts in the rough
    if(L.tuft){ const P=[],N=[],C2=[],a=col(blend(L.tuft,L.rough,.55)),b=col(blend(L.tuft,L.fair[0],.6)); for(let i=0;i<6;i++){ const an=i*1.05,rx=Math.cos(an)*.12,rz=Math.sin(an)*.12,h=.42+.18*(i%3),lx=Math.cos(an)*.2,lz=Math.sin(an)*.2; for(const w of [.05,-.05]){ P.push(rx-w,0,rz,rx+w,0,rz,rx+lx,h,rz+lz); for(let j=0;j<3;j++){N.push(0,1,0);const q=j===2?b:a;C2.push(q.r,q.g,q.b)} } }
      const tg=new T.BufferGeometry(); tg.setAttribute('position',new T.Float32BufferAttribute(P,3)); tg.setAttribute('normal',new T.Float32BufferAttribute(N,3)); tg.setAttribute('color',new T.Float32BufferAttribute(C2,3));
      const m=Math.round(clamp(end*18,900,4200)*(this.low?.35:1)), g=new T.InstancedMesh(tg,this.tuftMat,m); let k=0; for(let i=0;i<m*2&&k<m;i++){ const z=16-r()*(end), y=-z/K, d=6.4+r()**1.4*15, onRough=y<H.rough-4||y>H.green[1]+8, x=this.cx(y)+(r()<.5?-1:1)*(onRough?Math.abs(r()*20)+(y<8?4:1.2):d); if(this.zones.some(q=>((x-q.x)/(q.w*1.3))**2+((z-q.z)/(q.l*1.3))**2<1)) continue; o.position.set(x,this.up(x,z)-.03,z); o.rotation.set(0,r()*6,0); const s=.7+r()*.8; o.scale.set(s,s,s); o.updateMatrix(); g.setMatrixAt(k++,o.matrix) } g.count=k; g.receiveShadow=true; this.course.add(g) }
    // tee markers and a cart
    const cart=new T.Group(), bx=(w,h,d,c,x,y,z,rx=0)=>part(new T.BoxGeometry(w,h,d),c,[x,y,z],[rx,0,0]), wheel=(x,z)=>part(new T.CylinderGeometry(.42,.42,.3,18),'#20242b',[x,.42,z],[0,0,Math.PI/2]), hub=(x,z)=>part(new T.CylinderGeometry(.2,.2,.33,14),'#e8eef0',[x,.42,z],[0,0,Math.PI/2]);
    const cm=new T.Mesh(merge([bx(1.9,.5,3.5,'#f4f6f2',0,.82,0),bx(1.86,.5,1,'#f4f6f2',0,1.2,-1.35,.25),bx(1.94,.14,3.54,'#ff6a55',0,.66,0),bx(1.6,.22,.9,'#27407f',0,1.2,.25),bx(1.6,.85,.2,'#27407f',0,1.6,.75,.12),bx(2.1,.14,2.6,'#ff6a55',0,3.05,-.1),...[[-.9,-.95],[.9,-.95],[-.9,.95],[.9,.95]].map(([x,z])=>part(new T.CylinderGeometry(.045,.045,1.95,8),'#dfe6ea',[x,2.05,z])),...[[-.92,-1.15],[.92,-1.15],[-.92,1.2],[.92,1.2]].flatMap(([x,z])=>[wheel(x,z),hub(x,z)]),part(new T.CylinderGeometry(.3,.26,1.25,14),'#2f9e6a',[-.35,1.6,1.5],[.12,0,0]),part(new T.CylinderGeometry(.3,.26,1.25,14),'#ffcf33',[.4,1.6,1.5],[.12,0,0]),...[0,1,2,3,4,5].map(i=>part(new T.CylinderGeometry(.03,.03,.7,6),'#dfe6ea',[-.5+i*.2,2.45,1.42+(i%2)*.14],[.12,0,0])),...[0,1,2,3,4,5].map(i=>part(new T.BoxGeometry(.12,.12,.2),'#20242b',[-.5+i*.2,2.8,1.4+(i%2)*.14],[.12,0,0]))]),vinyl); cm.castShadow=cm.receiveShadow=true; cart.add(cm); cart.position.set(6.3,this.up(6.3,-11),-11); cart.rotation.y=.6; this.course.add(cart);
    for(const s of [-1,1]){ const m=new T.Mesh(new T.SphereGeometry(.2,14,10),new T.MeshStandardMaterial({color:'#ff6a55',roughness:.4})); m.position.set(2.5*s,this.up(2.5*s,-.9)+.16,-.9); m.castShadow=true; this.course.add(m) }
  }
  backdrop(){
    const L=this.L, H=this.H, g=this.back, hor=this.s.fog.color.getStyle(), t=this.mood.t||0, far=H.oob*K+(this.mood.fog?120:150), tone=(c,k)=>blend(c,hor,clamp(k+t*.28)), basic=(c,o={})=>new T.MeshBasicMaterial({color:c,fog:false,...o}), lit=new T.MeshStandardMaterial({vertexColors:true,roughness:1,fog:false,flatShading:true}), add=(p,m=lit)=>{const x=new T.Mesh(merge(p),m);g.add(x);return x};
    g.visible=H.weather!=='fog'; const r=dice('back'+H.look), P=[];
    const ringOf=(n,f)=>{ for(let i=0;i<n;i++){ const a=(i/(n-1)-.5)*2.9+(r()-.5)*.1; f(Math.sin(a),-Math.cos(a),i,r) } };
    const cone=(c1,c2,line,seg,k,seed)=>{ const q=new T.ConeGeometry(1,1,seg,7), p=q.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i)+.5, n=1+(noise(p.getX(i)*3+seed,p.getZ(i)*3+y*4+seed)-.5)*k; p.setX(i,p.getX(i)*n); p.setZ(i,p.getZ(i)*n) } q.computeVertexNormals(); return q };
    const snowy=(geo,c1,c2,line,M)=>{ const m=merge([{geo,color:'#fff',m:M}]), p=m.attributes.position,k=m.attributes.color,a=col(c1),b=col(c2), box=new T.Box3().setFromBufferAttribute(p); for(let i=0;i<p.count;i++){ const y=(p.getY(i)-box.min.y)/(box.max.y-box.min.y)+(noise(p.getX(i)*.15,p.getZ(i)*.15)-.5)*.16, q=y>line?b:a; k.setXYZ(i,q.r,q.g,q.b) } const x=new T.Mesh(m,lit); g.add(x) };
    const M=(x,y,z,s,ry=0)=>part(null,'#fff',[x,y,z],[0,ry,0],s).m;
    if(L.back==='hills'){ ringOf(13,(x,z)=>P.push(part(ico(2),tone(L.far[1],.35),[x*far*1.5,-8,z*far*1.5],[0,0,0],[50+r()*40,20+r()*24,40]))); ringOf(11,(x,z)=>P.push(part(ico(2),tone(L.far[0],.2),[x*far*1.18,-9,z*far*1.18],[0,0,0],[40+r()*34,16+r()*14,34]))); lit.flatShading=false; add(P) }
    if(L.back==='peaks') ringOf(13,(x,z,i)=>snowy(cone(0,0,0,9,.5,i*3),tone(L.far[0],.22),tone(L.far[1],.12),.5,M(x*far*1.35,18,z*far*1.35,[46+r()*30,58+r()*46,46+r()*20],r()*3)));
    if(L.back==='mesa') ringOf(12,(x,z,i)=>{ const w=13+r()*20,h=16+r()*32,y=h/2-7,q=[x*far*1.15,0,z*far*1.15]; for(const [k,a,b,c] of [[1.25,-.5,-.12,0],[1,-.12,.22,1],[.93,.22,.5,0]]) P.push(part(new T.CylinderGeometry(w*k*.94,w*k,h*(b-a),9),tone(L.far[c],.16),[q[0],y+h*(a+b)/2,q[2]],[0,i,0],[1.2,1,.8])) }), add(P);
    if(L.back==='ocean'){ const sea=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.MeshBasicMaterial({color:tone(L.far[0],.12),fog:true})); sea.rotation.x=-Math.PI/2; sea.position.y=-1.4; g.add(sea); ringOf(6,(x,z)=>P.push(part(ico(2),tone('#5fae7a',.3),[x*far*1.5,-5,z*far*1.5],[0,0,0],[30+r()*26,11+r()*12,20]))); const lx=-58,lz=-far*.72; P.push(part(ico(2),tone('#b98a62',.1),[lx,-3,lz],[0,0,0],[20,10,15])); for(let i=0;i<5;i++) P.push(part(cyl(3-i*.28,3.28-i*.28,5.2,18),i%2?'#ffffff':'#e8493a',[lx,9+i*5.2,lz])); P.push(part(cyl(2.6,2.6,.7,18),'#20242b',[lx,32.2,lz]),part(cyl(1.5,1.5,3,14),'#ffe27a',[lx,34,lz]),part(cyl(.1,2.2,2.4,14),'#e8493a',[lx,36.6,lz])); for(let i=0;i<3;i++){ const bx=20+i*34,bz=-far*(.95+i*.12); P.push(part(new T.BoxGeometry(6,1.4,2),'#ffffff',[bx,-.4,bz]),part(cyl(.02,2.6,8,3),i%2?'#ff6a55':'#ffffff',[bx,5,bz],[0,.5,0],[1,1,.12])) } lit.flatShading=false; add(P) }
    if(L.back==='volcano'){ ringOf(9,(x,z,i)=>P.push(part(cone(0,0,0,8,.6,i),tone(L.far[0],.2),[x*far*1.4,9,z*far*1.4],[0,i,0],[38+r()*24,34+r()*26,36]))); add(P); const vz=-far*1.12, v=new T.CylinderGeometry(11,62,74,22,9,true), p=v.attributes.position; for(let i=0;i<p.count;i++){ const n=1+(noise(p.getX(i)*.09,p.getY(i)*.07+p.getZ(i)*.09)-.5)*.34; p.setX(i,p.getX(i)*n); p.setZ(i,p.getZ(i)*n) } v.computeVertexNormals(); const vm=merge([part(v,'#fff',[0,30,vz])]), q=vm.attributes.position,k=vm.attributes.color,a=col(tone(L.far[0],.08)),b=col('#ff5a1a'),c=col('#ffd24a'); for(let i=0;i<q.count;i++){ const an=Math.atan2(q.getX(i),q.getZ(i)-vz), w=q.getY(i)/67, s=Math.sin(an*5+noise(w*6,2)*5)>.86-w*.5&&w>.2, e=w>.95?c:s?b:a; k.setXYZ(i,e.r,e.g,e.b) } const cone2=new T.Mesh(vm,new T.MeshBasicMaterial({vertexColors:true,fog:false})); const solid=new T.Mesh(vm,lit); g.add(solid); cone2.material.transparent=true; cone2.material.opacity=.55; cone2.material.polygonOffset=true; cone2.material.polygonOffsetFactor=-1; g.add(cone2); const sm=[]; for(let i=0;i<9;i++) sm.push(part(ico(2),tone(i<3?'#ff9a5a':'#5a3a48',.1+i*.06),[Math.sin(i*2)*5+i*3.2,72+i*8,vz],[0,0,0],9+i*2.4)); const s2=new T.Mesh(merge(sm),new T.MeshLambertMaterial({vertexColors:true,fog:false,transparent:true,opacity:.85})); g.add(s2) }
    if(L.back==='fuji'){ ringOf(11,(x,z)=>P.push(part(ico(2),tone('#8fc08a',.35),[x*far*1.3,-9,z*far*1.3],[0,0,0],[44+r()*30,17+r()*11,30]))); snowy(new T.CylinderGeometry(9,92,78,30,12),tone(L.far[0],.28),tone('#ffffff',.1),.62,M(34,28,-far*1.55,[1,1,1])); const tx=-13,tz=-Math.min(H.pin*K*.62,58),ty=this.up(tx,tz),rd='#e0402e'; for(const s of [-1,1]) P.push(part(cyl(.42,.5,8.4,14),rd,[tx+s*3,ty+4,tz])); P.push(part(new T.BoxGeometry(8.2,.5,.6),rd,[tx,ty+6.6,tz]),part(new T.BoxGeometry(9.8,.55,.95),rd,[tx,ty+8.3,tz]),part(new T.BoxGeometry(10.4,.3,1.15),'#2a2024',[tx,ty+8.75,tz]),part(new T.BoxGeometry(.7,1.5,.5),rd,[tx,ty+7.4,tz])); lit.flatShading=false; add(P) }
    if(L.back==='moon'){ ringOf(12,(x,z,i)=>P.push(part(cone(0,0,0,9,.5,i),tone(L.far[0],.05),[x*far*1.15,3,z*far*1.15],[0,i,0],[30+r()*24,16+r()*24,28]))); add(P); const e=document.createElement('canvas'); e.width=256;e.height=128; const c=e.getContext('2d'); c.fillStyle='#2e7fd8';c.fillRect(0,0,256,128); for(let i=0;i<46;i++){c.fillStyle=i%3?'#59b56a':'#ffffff';c.globalAlpha=i%3?.95:.75;c.beginPath();c.ellipse(r()*256,20+r()*88,8+r()*24,4+r()*11,r()*3,0,7);c.fill()} const tx=new T.CanvasTexture(e); tx.colorSpace=T.SRGBColorSpace; const earth=new T.Mesh(new T.SphereGeometry(26,32,22),new T.MeshStandardMaterial({map:tx,fog:false,roughness:.8,emissive:'#12305a',emissiveIntensity:.6})); earth.position.set(-62,98,-far*1.5); earth.rotation.z=.4; g.add(earth); this.earth=earth } else this.earth=null;
    // clouds
    this.clouds=null; if(!L.stars&&!this.mood.stars){ const Q=[]; for(let i=0;i<(this.mood.t>.7?11:7);i++){ const a=(r()-.5)*2.5,d=far*1.5,x=Math.sin(a)*d,z=-Math.cos(a)*d,y=62+r()*52,c=blend('#ffffff',(this.mood.sky||['#fff','#fff'])[1],t*.8); for(let j=0;j<5;j++) Q.push(part(ico(2),c,[x+(j-2)*9+r()*3,y+(j%2)*4,z],[0,0,0],[9+r()*6,5.5+r()*4,7])) } const cl=new T.Mesh(merge(Q),new T.MeshLambertMaterial({vertexColors:true,fog:false,emissive:'#ffffff',emissiveIntensity:.26*this.light})); g.add(cl); this.clouds=cl }
  }
  placeFlag(){ const p=this.at(this.H.pin), g=this.flag=new T.Group(); const pole=new T.Mesh(cyl(.045,.045,6.2,10),new T.MeshStandardMaterial({color:'#ffffff',roughness:.4})); pole.position.y=3.1; pole.castShadow=true; const cl=new T.PlaneGeometry(2.1,1.25,12,5); cl.translate(1.05,0,0); const cloth=new T.Mesh(cl,new T.MeshStandardMaterial({color:'#ff4f3d',roughness:.7,side:T.DoubleSide,emissive:'#ff4f3d',emissiveIntensity:.22})); cloth.position.y=5.5; cloth.castShadow=true; const cup=new T.Mesh(new T.CircleGeometry(.3,22),new T.MeshBasicMaterial({color:'#12211a'})); cup.rotation.x=-Math.PI/2; cup.position.y=.06; g.add(pole,cloth,cup); g.position.copy(p); g.userData={cloth,base:cl.attributes.position.array.slice()}; this.course.add(g) }

  /* ---------- The team ---------- */
  setCrew(ids){ const k=ids.join(); if(k===this.crewKey) return; this.crewKey=k; this.crewGroup.clear(); this.cast??={}; ids.forEach((id,i)=>{ const m=this.cast[id]??=makeCaddie(id); m.position.set(-3.7-i*.62-(i%2)*1.5,0,-3.4-i*1.75); m.rotation.y=.5+i*.05; m.userData.home=[m.position.x,m.position.z]; this.crewGroup.add(m) }); if(this.H) this.seat() }
  seat(){ this.team.updateMatrixWorld(); const v=new T.Vector3(); this.crewGroup.children.forEach((m,i)=>{ const u=m.userData, wet=()=>this.zones.some(q=>q.t==='water'&&((v.x-q.x)/(q.w+.6))**2+((v.z-q.z)/(q.l+.6))**2<1), go=(x,z)=>{ m.position.set(x,0,z); v.set(x,0,z); this.team.localToWorld(v) }; go(...u.home); if(wet()) go(-3.6-(i%2)*1.7,.4+i*1.25); if(wet()) go(...u.home); u.floor=this.up(v.x,v.z)-this.team.position.y }) }
  cheer(ids,big=false){ for(const m of this.crewGroup.children) if(ids.includes(m.userData.id)) m.userData.hop=big?1.6:1 }
  // Put the ball, the golfer and the camera at y yards
  tee(y,{cut=false}={}){ this.ballY=y; const p=this.at(y), f=this.at(this.H.pin); this.head=Math.atan2(f.x-p.x,-(f.z-p.z)); if(Math.abs(y-this.H.pin)<1) this.head=0; this.ball.position.copy(p); this.ball.position.y+=.17; this.ball.visible=true; this.team.position.copy(p); this.team.rotation.y=-this.head; this.golfer.position.set(-1.62,0,0); this.golfer.userData.set(0); this.golfer.visible=true; this.seat(); this.trailPts=[]; this.aimCam(cut) }
  aimCam(cut){ const p=this.at(this.ballY), d=Math.abs(this.H.pin-this.ballY)*K, f=new T.Vector3(Math.sin(this.head),0,-Math.cos(this.head)), s=new T.Vector3(f.z,0,-f.x).negate(); this.eyeTo.copy(p).addScaledVector(f,-12.5).addScaledVector(s,1.1); this.eyeTo.y=p.y+7.6+Math.min(3.6,d*.025); this.eyeTo.y=Math.max(this.eyeTo.y,this.up(this.eyeTo.x,this.eyeTo.z)+2.4); this.lookTo.copy(p).addScaledVector(f,Math.min(15,Math.max(6,d*.3))).addScaledVector(s,-.3); this.lookTo.y=p.y+1.1; this.ease=3.2; this.follow=null; if(cut){this.eye.copy(this.eyeTo);this.look.copy(this.lookTo)} }
  heroCam(){ this.follow='hero'; this.ease=2 }
  overCam(){ this.follow='over'; this.ease=1.6 }
  holeCam(){ const p=this.at(this.H.pin); this.follow=null; this.eyeTo.copy(p).add(new T.Vector3(3.5,4.2,11)); this.eyeTo.y=Math.max(this.eyeTo.y,this.up(this.eyeTo.x,this.eyeTo.z)+2); this.lookTo.copy(p).add(new T.Vector3(0,1.7,0)); this.ease=2.6 }
  hold(art){ this.golfer.userData.hold(art) }

  /* ---------- Showing the shot before it happens ---------- */
  arc(a,b,carry,t,lift=1){ const A=this.arcA||(this.arcA=new T.Vector3()); A.lerpVectors(a,b,t); A.y+=4*Math.min(20,2+carry*K*.17)*lift*t*(1-t); return A }
  showAim(from,p,hidden){
    const a=this.at(from), end=this.at(p.skipAt??p.to), c=p.wet?'#ff5a44':p.zone==='green'||p.zone==='hole'?'#ffe27a':'#ffffff'; a.y+=.2; end.y+=.2; const o=new T.Object3D(), n=34;
    for(let i=0;i<n;i++){ const t=(i+.5)/n; o.position.copy(this.arc(a,end,p.carry,t)); const s=.07+o.position.distanceTo(this.eyeTo)*.0042; o.scale.setScalar(hidden&&t>.28?0:s); o.updateMatrix(); this.dots.setMatrixAt(i,o.matrix) }
    this.dots.instanceMatrix.needsUpdate=true; this.dots.material.color.set(c); this.dots.visible=true;
    const to=this.at(p.to); this.mark.position.copy(to); this.mark.userData.k=clamp(to.distanceTo(this.eyeTo)/22,1,4.5); this.mark.userData.ring.material.color.set(c); this.mark.userData.beam.material.uniforms.c.value.set(c); this.mark.visible=!hidden;
  }
  hideAim(){ this.dots.visible=this.mark.visible=false }

  /* ---------- Movement ---------- */
  tween(ms,f=()=>{},free){ return new Promise(done=>{ if(this.calm&&!free){f(1);done();return} this.tweens.add({t:0,ms,f,done}) }) }
  async swingClub(power=1){ const s=this.golfer.userData.set, top=-1.5-power*1.15; await this.tween(420,t=>s(top*(1-(1-t)**2))); await this.tween(90,()=>{}); await this.tween(105,t=>s(top*(1-t*t))); this.tween(420,t=>s((1-(1-t)**3)*2.75)) }
  async flyBall(from,to,carry,{skip=false}={}){
    const a=this.at(from), b=this.at(to), ms=skip?420:700+Math.min(1500,carry*3.3); a.y+=.17; b.y+=.17; const dir=b.clone().sub(a).setY(0).normalize(), apex=Math.min(20,2+carry*K*.17);
    this.follow={a,b,dir,apex,short:carry<60}; this.ease=4.5; this.trailPts=[];
    await this.tween(ms,t=>{ this.ball.position.copy(this.arc(a,b,carry,t,skip?.16:1)); this.trailPts.unshift(this.ball.position.clone()); if(this.trailPts.length>26) this.trailPts.pop() });
    this.follow={rest:b,dir,short:carry<60};
  }
  async roll(from,to,ms=500){ const n=14; await this.tween(ms,t=>{ const e=1-(1-t)**2; const p=this.at(mix(from,to,e)); p.y+=.17; this.ball.position.copy(p) }) }
  burst(y,kind,n=26){ const p=y instanceof T.Vector3?y:this.at(y), sets={water:[this.L.water[1],'#ffffff',this.L.water[0]],sand:[this.L.sand,blend(this.L.sand,'#8a6a3a',.3)],grass:[this.L.fair[0],this.L.rough],win:['#ffe27a','#ff6a55','#ffffff','#6fd0ff','#b0ea68'],rock:['#3a2a2a','#ff8a3a','#6a5048','#ffd24a']}[kind]; if(this.calm) return;
    for(let i=0;i<n&&this.bitList.length<170;i++){ const a=Math.random()*6.3, v=(kind==='win'?5:3.5)*(.3+Math.random()), s=kind==='win'?.13:kind==='rock'?.2+Math.random()*.25:.07+Math.random()*.12; this.bitList.push({p:p.clone().add(new T.Vector3(0,.3,0)),v:new T.Vector3(Math.cos(a)*v,(kind==='win'?11:7)*(.5+Math.random()*.7),Math.sin(a)*v),s,c:col(sets[i%sets.length]),life:1.3+Math.random()*.5,spin:Math.random()*8}) } }
  async meteorHit(y,{splash=false,onHit}={}){ const at=this.at(y), from=at.clone().add(new T.Vector3(26,52,-30)); this.meteor.visible=true; this.follow={watch:at}; this.ease=3; await this.tween(260); await this.tween(620,t=>{ this.meteor.position.lerpVectors(from,at,t*t*.35+t*.65); this.meteor.rotation.x+=.2; this.boom.position.copy(this.meteor.position); this.boom.intensity=160; if(this.bitList.length<150&&!this.calm) this.bitList.push({p:this.meteor.position.clone(),v:new T.Vector3((Math.random()-.5)*2,1.5,(Math.random()-.5)*2),s:.35,c:col(Math.random()<.5?'#ffb13d':'#ff6a1a'),life:.5,spin:3}) }); this.meteor.visible=false; onHit?.(); this.shake=1; this.burst(at,splash?'water':'rock',46); this.tween(700,t=>{this.boom.intensity=260*(1-t)}); await this.tween(650) }
  async rumble(){ this.shake=1.3; await this.tween(700,()=>{this.shake=Math.max(this.shake,.8)}) }

  /* ---------- Every frame ---------- */
  step(dt){
    dt=Math.min(dt,.05); this.time+=dt; const t=this.time, fast=dt*this.speed;
    for(const w of [...this.tweens]){ w.t+=fast*1000; const k=Math.min(1,w.t/w.ms); w.f(k); if(k>=1){this.tweens.delete(w);w.done()} }
    if(!this.H) return; const b=this.ball.position, f=this.follow;
    if(f==='hero'){ const a=Math.sin(t*.12)*.3-.12, p=this.at(0); this.eyeTo.set(p.x-1.9+Math.sin(a)*10,p.y+3,p.z+Math.cos(a)*10); this.lookTo.set(p.x-2.6,p.y+2.25,p.z-5) }
    else if(f==='over'){ const y=(.5+.5*Math.sin(t*.07-1.5))*this.H.pin, p=this.at(y); this.eyeTo.set(p.x+Math.sin(t*.1)*7,p.y+13,p.z+16); this.lookTo.set(p.x,p.y,p.z-14) }
    else if(f?.a){ const back=f.short?9:12; this.eyeTo.copy(b).addScaledVector(f.dir,-back); this.eyeTo.y=Math.max(b.y*.72+4.4,this.up(this.eyeTo.x,this.eyeTo.z)+3); this.lookTo.copy(b).addScaledVector(f.dir,7); this.lookTo.y=b.y*.62+.6 }
    else if(f?.rest){ this.eyeTo.copy(f.rest).addScaledVector(f.dir,-8.5); this.eyeTo.y=f.rest.y+4.6; this.lookTo.copy(f.rest).addScaledVector(f.dir,2) }
    else if(f?.watch){ this.lookTo.copy(f.watch) }
    const e=1-Math.exp(-this.ease*fast); this.eye.lerp(this.eyeTo,e); this.look.lerp(this.lookTo,e);
    const fl=this.up(this.eye.x,this.eye.z)+1.3; if(this.eye.y<fl) this.eye.y=fl;
    this.cam.position.copy(this.eye); if(this.shake>0&&!this.calm){ this.shake=Math.max(0,this.shake-dt*1.8); const q=this.shake*.32; this.cam.position.x+=Math.sin(t*71)*q; this.cam.position.y+=Math.sin(t*83)*q }
    this.cam.lookAt(this.look); const cp=this.cam.position;
    // things that always move
    this.sky.position.copy(cp); this.back.position.set(cp.x*.6,0,Math.min(0,cp.z*.35)); this.sky.material.uniforms.time.value=t; this.sway.value=t; for(const U of this.waters) U.time.value=t;
    for(const p of [this.fall,this.float]) if(p.visible){ const U=p.material.uniforms; U.time.value=t; U.cam.value.copy(cp) }
    if(this.clouds) this.clouds.position.x=Math.sin(t*.01)*30; if(this.earth) this.earth.rotation.y=t*.03;
    const cl=this.flag.userData.cloth.geometry.attributes.position, b0=this.flag.userData.base, g=this.gust.value>.15?2.2:1; for(let i=0;i<cl.count;i++){ const x=b0[i*3]; cl.array[i*3+2]=Math.sin(x*2.6-t*5*g)*.16*x; cl.array[i*3+1]=b0[i*3+1]-x*x*.035+Math.sin(x*2-t*4*g)*.04*x } cl.needsUpdate=true; const fs=clamp(this.flag.position.distanceTo(cp)/30,1,3.4); this.flag.scale.setScalar(fs);
    // people
    const G=this.golfer; G.children[1].position.y=Math.sin(t*2.2)*.018; for(const m of this.crewGroup.children){ const u=m.userData; if(u.hop>0) u.hop=Math.max(0,u.hop-dt*1.7); const h=Math.abs(Math.sin(u.hop*Math.PI*1.5))*Math.min(1,u.hop)*1.1; m.position.y=(u.floor||0)+h; u.head.rotation.y=Math.sin(t*.7+u.seed)*.22-.1; u.head.position.y=2.92+Math.sin(t*2+u.seed)*.02; u.arms.forEach((a,i)=>a.rotation.z=(i?.2:-.2)+(i?1:-1)*(h>0?2.3*Math.min(1,u.hop*2):Math.sin(t*1.8+u.seed)*.03)) }
    this.ball.scale.setScalar(Math.max(1,b.distanceTo(cp)/20));
    const o=this.o||(this.o=new T.Object3D()); this.trail.count=this.trailPts.length; this.trailPts.forEach((p,i)=>{ o.position.copy(p); o.scale.setScalar((.15*(1-i/26))*clamp(p.distanceTo(cp)/18,.2,9)); o.updateMatrix(); this.trail.setMatrixAt(i,o.matrix) }); this.trail.instanceMatrix.needsUpdate=true; if(!f?.a&&this.trailPts.length) this.trailPts.pop();
    if(this.mark.visible){ const k=this.mark.userData.k*(1+Math.sin(t*5)*.07); this.mark.scale.set(k,this.mark.userData.k*.8,k) }
    this.bitList=this.bitList.filter(q=>(q.life-=dt)>0); this.bits.count=this.bitList.length; this.bitList.forEach((q,i)=>{ q.v.y-=16*dt; q.p.addScaledVector(q.v,dt); o.position.copy(q.p); o.rotation.set(t*q.spin,t*q.spin*.7,0); o.scale.setScalar(q.s*Math.min(1,q.life*2)); o.updateMatrix(); this.bits.setMatrixAt(i,o.matrix); this.bits.setColorAt(i,q.c) }); o.rotation.set(0,0,0); this.bits.instanceMatrix.needsUpdate=true; if(this.bits.instanceColor) this.bits.instanceColor.needsUpdate=true;
    // lightning and shooting stars
    if(this.mood.bolts&&!this.calm){ this.nextBolt??=t+3; if(t>this.nextBolt){ this.flash=.55; this.nextBolt=t+6+Math.random()*8; this.onBolt?.() } } this.flash=Math.max(0,this.flash-dt*2.2); this.sky.material.uniforms.flash.value=this.flash*.5; this.hemi.intensity=this.hemiBase+this.flash*2;
    if(this.mood.shooting&&!this.calm&&!this.meteor.visible&&Math.random()<dt*.7&&this.bitList.length<60){ const p=new T.Vector3(cp.x+(Math.random()-.5)*130,52+Math.random()*26,cp.z-110), v=new T.Vector3(-30,-13,0); for(let i=0;i<14;i++) this.bitList.push({p:p.clone().addScaledVector(v,-i*.018),v:v.clone(),s:.5*(1-i/15),c:col(i<4?'#fff3c8':'#ff9a4a'),life:1.1,spin:0}) }
    // the sun's shadow follows the action
    const c=this.follow==='over'?this.lookTo:b; this.sun.target.position.set(c.x,c.y,c.z-7); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir,55);
  }
  draw(){ this.r.render(this.s,this.cam) }
  // Where a yard mark is on screen, for labels
  spot(y,lift=0){ const v=this.at(y); v.y+=lift; v.project(this.cam); return {x:(v.x+1)/2*this.w,y:(1-v.y)/2*this.h,behind:v.z>1} }
}
