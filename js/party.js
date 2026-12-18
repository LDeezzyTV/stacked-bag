// Live rooms: friends play the same holes at the same time. Runs on Supabase's live channels, and nothing is stored.
// Presence says who is in the room. Broadcasts carry how each player is doing ("me") and what the room is up to ("room").
// Whoever has been there longest is the host. If they leave, the next person takes over.
import {channel,drop} from './online.js';
import {FACES} from './faces.js';
const VERSION=2;   // bump this when a party would play out differently, so people on an old page are told to refresh
export const MAX=12, COLORS=['#ff6a55','#ffd23f','#3fa9f5','#7fe08a','#c58bff','#ff9ad0','#ff9a3d','#5ee0d8','#f4f4f4','#b6e34a','#9aa8ff','#d9a06b'], LETTERS='BCDFGHJKLMNPQRSTVWXZ';
export const newCode=()=>Array.from(crypto.getRandomValues(new Uint32Array(5)),n=>LETTERS[n%LETTERS.length]).join('');
export const tidy=c=>String(c||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
let ch=null, who=null, mine={}, sent='', here=new Map(), news=new Map(), tell=()=>{};
export let code=null, room=null;

// Everything below arrives from other people's browsers, so only let through what the game expects
const n=(v,max=9e15)=>Number.isFinite(v)?Math.max(-999,Math.min(max,v)):0, s=(v,l)=>String(v??'').slice(0,l);
const person=(id,p)=>({id:s(id,40),name:s(p.name,16).replace(/[^\w .\-]/g,'')||'Golfer',face:FACES.includes(p.face)?p.face:'bob',at:n(p.at),rv:n(p.rv)});
const state=p=>({go:n(p.go),n:n(p.n,20),st:['tee','play','in'].includes(p.st)?p.st:'tee',pts:n(p.pts),str:n(p.str,99),out:n(p.out,2000),pos:[n(p.pos?.[0],2000),n(p.pos?.[1],2000)],par:n(p.par,99),h:(Array.isArray(p.h)?p.h:[]).slice(0,9).map(x=>n(x)),s:(Array.isArray(p.s)?p.s:[]).slice(0,9).map(x=>n(x,99)),heard:Date.now()});
const roomOf=r=>({v:n(r.v),phase:['lobby','play','done'].includes(r.phase)?r.phase:'lobby',go:n(r.go,1e4),hole:n(r.hole,20),holes:r.holes===3?3:5,easy:r.easy!==false});

export const people=()=>[...here.values()].sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1)).slice(0,MAX).map((p,i)=>({...p,...(p.id===who?.id?state(mine):news.get(p.id)||{go:-1,n:0,st:'tee',pts:0,str:0,out:0,pos:[0,0],par:0,h:[],s:[],heard:0}),color:COLORS[i],host:i===0,me:p.id===who?.id}));
export const isHost=()=>people()[0]?.id===who?.id;
const send=(event,payload)=>ch?.send({type:'broadcast',event,payload:{...payload,id:who.id}});

export async function enter(c,me,{make=false,was=null,on=()=>{}}={}){
  leave(); code=c; who={...me}; room=was?roomOf(was):make?{v:1,phase:'lobby',go:0,hole:0,holes:5,easy:true}:null; mine={}; sent=''; tell=on;
  const mych=ch=channel('party:'+c,{config:{broadcast:{self:false},presence:{key:me.id}}}); if(!ch){ code=null; throw Error('Can\'t reach the party server right now.') }
  let synced, seen=new Promise(r=>synced=r), joined=false;
  const read=()=>{ const st=mych.presenceState(), was=here; here=new Map; for(const id in st){ const p=st[id].reduce((a,b)=>(b.u||0)>=(a.u||0)?b:a); here.set(s(id,40),person(id,p)) } synced(); if(joined){ for(const [id,p] of here) if(!was.has(id)&&id!==who.id) tell('came',p); for(const [id,p] of was) if(!here.has(id)&&id!==who.id){ news.delete(id); tell('left',p) } tell('people') } };
  mych.on('presence',{event:'sync'},read)
    .on('broadcast',{event:'me'},({payload:p})=>{ news.set(s(p.id,40),state(p)); tell('people') })
    .on('broadcast',{event:'room'},({payload:p})=>{ const r=roomOf(p); if(!room||r.v>room.v){ room=r; tell('room') } })
    .on('broadcast',{event:'shot'},({payload:p})=>tell('shot',{who:people().find(x=>x.id===p.id),k:s(p.k,8),v:s(p.v,12),x:n(p.x)}))
    .on('broadcast',{event:'yell'},({payload:p})=>tell('yell',{who:people().find(x=>x.id===p.id),e:n(p.e,9)}))
    // Somebody just connected, or came back. Tell them how I'm doing, and the most senior of the rest tells them about the room
    .on('broadcast',{event:'hi'},({payload:p})=>{ if(sent) send('me',mine); if(room&&people().find(x=>x.id!==p.id)?.id===who.id) send('room',room) });
  await new Promise((ok,no)=>{ const t=setTimeout(()=>no(Error('Can\'t reach the party server. Try again in a minute.')),12000);
    mych.subscribe(async st=>{ if(ch!==mych) return; if(st==='SUBSCRIBED'){ clearTimeout(t); ok(); if(joined){ await mych.track({...who,rv:VERSION,u:Date.now()}); send('hi',{}); if(sent) send('me',mine) } } else if(joined&&st!=='CLOSED') tell('lost') }) }).catch(e=>{ leave(); throw e });
  await Promise.race([seen,new Promise(r=>setTimeout(r,2500))]); if(ch!==mych) throw Error('You left.');
  const others=people().filter(p=>p.id!==who.id), fail=m=>{ leave(); throw Error(m) };
  if(!others.length&&!room) fail('Nobody is in that party. Ask for a new link, or start your own.');
  if(others.length>=MAX) fail(`That party is full. ${MAX} is the limit.`); if(others.length&&others[0].rv!==VERSION) fail('Your game is out of date. Refresh the page and join again.');
  if(!who.at) who.at=Math.max(Date.now(),...others.map(p=>p.at+1));
  here.set(who.id,person(who.id,{...who,rv:VERSION})); joined=true; await mych.track({...who,rv:VERSION,u:Date.now()}); send('hi',{});
  for(let i=0;i<30&&!room;i++) await new Promise(r=>setTimeout(r,100)); if(!room) fail('The party didn\'t answer. Try again.');
  return who;
}
export function leave(){ const c=ch; ch=null; code=room=null; here=new Map; news=new Map; sent=''; if(c){ c.untrack?.(); drop(c) } }
// How I'm doing. Only goes out when something changed
export function report(m){ mine=m; const j=JSON.stringify(m); if(j===sent||!ch) return; sent=j; send('me',m) }
// Only the host moves the room along
export function move(change){ if(!isHost()) return; room=roomOf({...room,...change,v:room.v+1}); send('room',room); tell('room') }
export const shout=(event,p)=>send(event,p);
