// Accounts, saved progress and leaderboards. The key below is the public one and is meant to be seen.
export const SITE={ api:'https://bcjxkpurktjrbzepuikb.supabase.co', key:'sb_publishable_-P700T0RyDXUNqvUxmGOSA_9Hv2ZF6S', url:'https://stackedbag.app/',
  pass:'' };   // the Stripe payment link for the Club Pass. While this is empty the whole Tour is free
// Accounts and parties work on any address the site is hosted at. The copy for game portals leaves them out.
export const live=()=>!document.documentElement.dataset.portal;
export const address=()=>live()?location.origin+location.pathname.replace(/index\.html$/,''):SITE.url;
export const channel=(...a)=>sb?.channel(...a), drop=c=>sb?.removeChannel(c);
export let me=null;                       // {id, email, name, face}. name is missing until they pick one
let sb=null, tell=()=>{};
const oops=(m,code)=>Object.assign(Error(m),{code});
const check=({data,error})=>{ if(error) throw error; return data };

export async function init(onChange){
  if(!live()) return; tell=onChange;
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/supabase.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  sb=window.supabase.createClient(SITE.api,SITE.key,{auth:{storageKey:'stackedbag.auth'}});
  const {data:{session}}=await sb.auth.getSession(); if(session) await load(session.user);
  sb.auth.onAuthStateChange((ev,s)=>{ if(ev==='SIGNED_OUT'&&me){me=null;tell('out')} });
}
async function load(u){ const [p,pass]=await Promise.all([sb.from('profiles').select('name,face').eq('id',u.id).maybeSingle(),owns(u.id)]); me={id:u.id,email:u.email,...(check(p)||{}),pass}; return me }
const owns=async id=>!!(await sb.from('passes').select('user_id').eq('user_id',id).maybeSingle()).data;
export async function checkPass(){ if(me&&!me.pass) me.pass=await owns(me.id); return !!me?.pass }

export async function signUp({email,password,name,face}){
  const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:address()}});
  if(error){ const c=error.code||''; throw oops(c==='user_already_exists'||/already registered/i.test(error.message)?'That email already has an account. Log in instead.':c==='weak_password'?'Pick a longer password, at least 8 characters.':/not authorized|rate limit|sending/i.test(error.message)?'Sign-ups are not switched on yet. Try again soon.':error.message,c) }
  if(!data.session) return 'confirm';
  me={id:data.user.id,email}; await saveProfile(name,face,true); return 'in';
}
export async function logIn({email,password}){ const {data,error}=await sb.auth.signInWithPassword({email,password}); if(error) throw oops(/invalid/i.test(error.message)?'That email and password don\'t match.':/not confirmed/i.test(error.message)?'Check your email for the confirmation link first.':error.message); await load(data.user); return me }
export async function logOut(){ me=null; await sb.auth.signOut({scope:'local'}) }
export async function saveProfile(name,face,fresh=!me.name){
  const {error}=fresh?await sb.from('profiles').insert({id:me.id,name,face}):await sb.from('profiles').update({name,face}).eq('id',me.id);
  if(error) throw oops(error.code==='23505'?'Somebody already has that name. Try another.':error.code==='23514'?'Names are 3 to 16 letters and numbers.':error.message,error.code); me.name=name; me.face=face;
}
// Progress
export async function pull(){ const r=check(await sb.from('saves').select('data').eq('user_id',me.id).maybeSingle()); return r?.data??null }
export async function push(data){ if(me) check(await sb.from('saves').upsert({user_id:me.id,data,updated_at:new Date().toISOString()})) }
// Scores are checked on the server, which replays every move
async function server(body){ const {data,error}=await sb.functions.invoke('score',{body}); if(error){ let m='Can\'t reach the scoreboard right now.',code=0; try{code=error.context.status;m=(await error.context.json()).error||m}catch(e){} throw oops(m,code) } return data }
export const postDaily=S=>server({kind:'daily',day:S.key,version:S.rv,moves:S.moves});
export const postTour=S=>server({kind:'tour',seed:S.seed,version:S.rv,moves:S.moves});
export async function removeAccount(){ await server({kind:'delete'}); me=null; await sb.auth.signOut({scope:'local'}).catch(()=>{}) }
// How far new players get. Comes back empty unless this account runs the game
export const counts=async days=>check(await sb.rpc('step_counts',{p_days:days}));
export const boards={ day:async d=>check(await sb.rpc('daily_board',{p_day:d})), week:async d=>check(await sb.rpc('weekly_board',{p_day:d})), all:async()=>check(await sb.rpc('all_time_board',{})), tour:async()=>{ const r=await sb.rpc('tour_board_heat',{}); return r.error?check(await sb.rpc('tour_board',{})):check(r) } };

// Combine what's on this device with what's in the account, losing nothing
export function merge(a,b,sameOwner){
  if(!b) return a; const o={...a}, later=(a.lastDone||'')>=(b.lastDone||'')?a:b;
  o.lastDone=later.lastDone; o.streak=a.lastDone===b.lastDone?Math.max(a.streak,b.streak):later.streak;
  const h=new Map; for(const x of [...(b.history||[]),...(a.history||[])]) if(!h.has(x.key)) h.set(x.key,x); o.history=[...h.values()].sort((x,y)=>x.key<y.key?-1:1).slice(-400);
  o.played=Math.max(a.played||0,b.played||0,o.history.length); for(const k of ['bestPoints','bestHoles','bestTour','heat']) o[k]=Math.max(a[k]||0,b[k]||0); o.rk=Math.max(a.rk||0,b.rk||0);
  o.bestDaily=[a.bestDaily,b.bestDaily].filter(x=>x!=null).sort((x,y)=>x-y)[0]??null; o.seen=a.seen||b.seen;
  const top=(x={},y={})=>{const t={...x};for(const k in y) t[k]=Math.max(t[k]||0,y[k]);return t}; o.tricks=top(a.tricks,b.tricks); o.tiers=top(a.tiers,b.tiers); o.best=(a.best?.points||0)>=(b.best?.points||0)?a.best:b.best;
  const n=S=>(S?.moves?.length||0)+(S?.phase==='over'?1e6:0);
  o.daily=!a.daily?b.daily:!b.daily?a.daily:a.daily.key!==b.daily.key?(a.daily.key>b.daily.key?a.daily:b.daily):n(a.daily)>=n(b.daily)?a.daily:b.daily;
  const A=a.tour,B=b.tour,on=S=>S&&S.phase!=='over',born=S=>+String(S.seed).split('-')[1]||0;
  o.tour=!A?B:!B?A:A.seed===B.seed?(n(A)>=n(B)?A:B):on(A)!==on(B)?(on(A)?A:B):sameOwner?(born(A)>=born(B)?A:B):(A.done>=B.done?A:B);
  return o;
}
