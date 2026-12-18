// Counts how far new visitors get, so we know where people give up. It only ever adds 1 to a daily total:
// no ids, no names, no cookies, nothing about the device. This browser remembers which steps it already sent.
// Off in the portal zip, on test addresses, and for anyone whose browser asks not to be tracked.
import {SITE,live} from './online.js';
const KEY='stackedbag.steps';
export const day=(add=0)=>{ const d=new Date; d.setDate(d.getDate()+add); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` };   // the player's own calendar, not UTC
const on=()=>live()&&(location.host===new URL(SITE.url).host||window.__count)&&!navigator.webdriver&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=='1'&&window.doNotTrack!=='1';
let v=null, busy=false; const keep=()=>localStorage.setItem(KEY,JSON.stringify(v));
async function flush(){
  if(busy||!v?.did) return; busy=true;
  try{ for(const p_step of v.did.filter(s=>!v.sent.includes(s))){ const r=await fetch(SITE.api+'/rest/v1/rpc/count_step',{method:'POST',keepalive:true,headers:{apikey:SITE.key,'content-type':'application/json'},body:JSON.stringify({p_step,p_day:v.day,p_door:v.door})}); if(!r.ok) break; v.sent.push(p_step); keep() } }catch(e){} busy=false;
}
export function step(s){ if(!v?.did||v.did.includes(s)) return; v.did.push(s); try{keep();flush()}catch(e){} }
// The first, second and third hole anyone finishes, in any mode
export const hole=()=>{ const n=v?.did?.filter(s=>/^h\d/.test(s)).length; if(n<3) step('h'+(n+1)) };
const back=()=>{ if(v?.day===day(-1)) step('back') };
try{
  if(on()){
    v=JSON.parse(localStorage.getItem(KEY)||'null'); const old=localStorage.getItem('stackedbag.v4')||localStorage.getItem('stackedbag.v3');
    if(!v){ v=old?{old:1}:{day:day(),door:/[?&]party=/.test(location.search)?'link':'site',did:['land'],sent:[]}; keep() }   // people who were here before counting started aren't new
    back(); flush(); addEventListener('visibilitychange',()=>{ if(!document.hidden){ try{back();flush()}catch(e){} } });
  }
}catch(e){ v=null }
