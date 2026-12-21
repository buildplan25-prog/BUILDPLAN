(() => {
"use strict";
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const parseDate = s => {const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12);};
const today = () => dateKey(new Date());
const addDays = (s,n) => {const d=parseDate(s);d.setDate(d.getDate()+n);return dateKey(d);};
const weekStart = s => addDays(s,-((parseDate(s).getDay()+6)%7));
const pretty = (s,opts={month:"short",day:"numeric"}) => parseDate(s).toLocaleDateString(undefined,opts);
const GOALS=["Build muscle","Improve strength","Improve endurance","Improve flexibility","Improve general fitness","Improve mobility","Maintain fitness","Build healthy habits","Improve consistency"];
const RANKS=[["Bronze",150],["Silver",250],["Gold",350],["Platinum",500],["Diamond",700],["Elite",950],["Master",1250],["Grandmaster",1600],["Champion",2000]];
const KEY="buildplan.local.v1";
const fresh = () => ({version:1,started:false,profile:{name:"",age:"",height:"",weight:"",body:"",picture:"",goals:[],experience:"Beginner"},workouts:[],habits:["Drink enough water","Get 8–10 hours of sleep","Warm up before exercise","Take recovery days"].map(name=>({id:uid(),name})),days:{},routines:{},ledger:{},challenges:{},settings:{sound:true,notifications:false,reminders:[]},timer:{duration:60,remaining:60,end:0,finished:false,ack:false}});
let state;
let storageOK=true;
let recoveryNotice=false, blockSaving=false;
try {
 const raw=localStorage.getItem(KEY);
 if(raw){let saved;try{saved=JSON.parse(raw);}catch{}
  const base=fresh();
  if(saved && saved.version===1){
   state={...base,...saved,profile:{...base.profile,...saved.profile},settings:{...base.settings,...saved.settings},timer:{...base.timer,...saved.timer}};
   for(const k of ["workouts","habits"])if(!Array.isArray(state[k]))state[k]=base[k];
   for(const k of ["days","routines","ledger","challenges"])if(!state[k]||typeof state[k]!=="object"||Array.isArray(state[k]))state[k]={};
   const valid=state.workouts.every(w=>w&&typeof w.title==="string"&&typeof w.date==="string"&&Array.isArray(w.exercises)&&w.exercises.every(e=>e&&typeof e.name==="string"))
    &&state.habits.every(h=>h&&typeof h.name==="string")
    &&Object.values(state.days).every(h=>Array.isArray(h)&&h.every(x=>x&&typeof x.name==="string"))
    &&Object.values(state.routines).every(r=>Array.isArray(r)&&r.every(x=>x&&typeof x.name==="string"))
    &&Object.values(state.ledger).every(x=>x&&typeof x.date==="string")
    &&Array.isArray(state.profile.goals)&&Array.isArray(state.settings.reminders)&&state.settings.reminders.every(r=>r&&typeof r.date==="string"&&typeof r.time==="string");
   if(!valid)state=null;
  }
  if(!state){recoveryNotice=true;try{localStorage.setItem(KEY+".recovery."+Date.now(),raw);}catch{blockSaving=true;}}
 }
}catch {storageOK=false;}
state ||= fresh();
function save(){if(blockSaving)return false;try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true;}catch{storageOK=false;toast("Could not save on this device. Check available browser storage.");return false;}}
const paths={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 timer:'<circle cx="12" cy="14" r="8"/><path d="M9 2h6m-3 4V2m6 5 2-2m-8 5v4l3 2"/>',
 habits:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m7 9 2 2 4-4m-6 9 2 2 4-4m2-5h2m-2 6h2"/>',
 routine:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1m-1 7h1m-1 7h1"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 settings:'<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 2 2 4-1 1-3 3-1 2-4-2-2V6l-4-2-2-2z"/><circle cx="12" cy="12" r="3"/>',
 chart:'<path d="M4 20h17M7 16v-5m5 5V6m5 10V3"/>',
 award:'<circle cx="12" cy="9" r="6"/><path d="m8 14-2 7 6-3 6 3-2-7"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 17v4h16v-4"/>',
 bell:'<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20h4"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
 play:'<path d="m8 4 12 8-12 8z"/>',
 dumbbell:'<path d="M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12"/>',
 flame:'<path d="M12 22c-5 0-8-3-8-8 0-4 3-7 5-9 0 4 2 5 3 6 2-3 3-5 3-9 4 4 6 8 6 12 0 5-4 8-9 8z"/>'
};
const icon = n => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(paths[n]||paths.info)+'</svg>';
const logo = '<svg class="brand-mark" viewBox="0 0 44 46" aria-hidden="true"><defs><linearGradient id="brandGrad" x2="1" y2="1"><stop stop-color="#7cc4f5"/><stop offset="1" stop-color="#258bff"/></linearGradient></defs><path fill="url(#brandGrad)" d="M8 3h23l10 9-5 11 4 8-10 12H2l5-12h19l4-5-3-3H12l4-9h13l3-4-3-3H6z"/><path fill="#2ecc71" d="M5 35h13l-4 8H2z"/></svg>';
const pages=[["index","Home","home"],["calendar","Calendar","calendar"],["timer","Rest Timer","timer"],["habits","Daily Habits","habits"],["routine","Routine","routine"],["profile","Profile","profile"]];
const page=document.body.dataset.page||"index";
const btn=(label,act,cls="secondary",ic="")=>'<button type="button" class="btn '+cls+'" data-act="'+act+'">'+(ic?icon(ic):"")+esc(label)+'</button>';
const link=(label,href,ic="")=>'<a class="btn secondary" href="'+href+'.html">'+(ic?icon(ic):"")+esc(label)+'</a>';
const track=(pct,green=false)=>'<div class="track"><div class="fill '+(green?"green":"")+'" style="width:'+Math.max(0,Math.min(100,pct||0))+'%"></div></div>';
const heading=(title,desc,extra="")=>'<div class="page-heading"><div><div class="eyebrow">BUILDPLAN workspace</div><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'+extra+'</div>';
function toast(message){
 const open=$("dialog[open]");
 if(open){let alert=$(".inline-alert",open);if(!alert){alert=document.createElement("div");alert.className="inline-alert notice";alert.setAttribute("role","alert");open.prepend(alert);}alert.textContent=message;clearTimeout(alert.hideTimer);alert.hideTimer=setTimeout(()=>alert.remove(),3800);return;}
 let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.className="toast";t.setAttribute("role","status");document.body.append(t);}t.textContent=message;t.hidden=false;clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>t.hidden=true,3800);
}
function shell(){
 const name=state.profile.name||"Local workspace";
 const avatar=state.profile.picture?'<img alt="" src="'+esc(state.profile.picture)+'">':esc((state.profile.name||"B").trim().charAt(0).toUpperCase());
 $("#app").innerHTML='<div class="shell"><aside class="sidebar"><nav class="nav" aria-label="Main navigation">'+pages.map(([id,label,ic])=>'<a href="'+id+'.html" aria-label="'+esc(label)+'" data-label="'+esc(label)+'" '+(id===page?'class="active" aria-current="page"':"")+'>'+icon(ic)+'<span class="nav-text">'+label+'</span></a>').join("")+'</nav><div class="side-bottom"><button class="side-action" data-act="settings" aria-label="Settings" data-label="Settings">'+icon("settings")+'<span class="nav-text">Settings</span></button><button class="side-action" data-act="install" aria-label="Install App" data-label="Install App">'+icon("download")+'<span class="nav-text">Install App</span></button></div></aside><main class="main"><header class="topbar"><a class="brand" href="index.html" aria-label="BUILDPLAN home">'+logo+'BUILDPLAN</a><div class="crumb">Workspace '+icon("chevron")+' <strong>'+esc(pages.find(p=>p[0]===page)?.[1]||"Home")+'</strong></div><a href="profile.html" class="top-user"><span class="user-text">'+esc(name)+'</span><span class="avatar">'+avatar+'</span></a></header><div class="content" id="content"></div></main></div><dialog class="dialog" id="dialog"></dialog>';
}
function modal(title,html,onSubmit){
 const d=$("#dialog");if(d.open)d.close();
 d.innerHTML='<div class="row between"><h2>'+esc(title)+'</h2><button class="small-btn" type="button" data-act="close" aria-label="Close dialog">✕</button></div>'+html;
 d.onclose=()=>{d.onclose=null;};d.onsubmit=onSubmit?ev=>{ev.preventDefault();onSubmit(new FormData(ev.target),ev.target);}:null;
 d.showModal();
}
const field=(label,name,value="",type="text",extra="")=>'<label class="field">'+esc(label)+'<input name="'+esc(name)+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const submit=(label="Save changes")=>'<div class="actions">'+btn("Cancel","close","ghost")+'<button class="btn primary" type="submit">'+esc(label)+'</button></div>';
function confirmAction(title,message,fn){modal(title,'<p class="muted">'+esc(message)+'</p><form>'+submit("Confirm")+'</form>',()=>{$("#dialog").close();fn();});}
function dayHabits(date,create=false){
 if(!state.days[date]&&create){state.days[date]=state.habits.map(h=>({...h,done:false}));save();}
 return state.days[date]||[];
}
function points(){return Object.values(state.ledger).reduce((n,v)=>n+(Number(v.points)||0),0);}
function rankInfo(){const p=points();let rank=-1;RANKS.forEach((r,i)=>{if(p>=r[1])rank=i;});return {p,rank,name:rank<0?"Unranked":RANKS[rank][0],next:RANKS[rank+1]||null,level:rank+1};}
function award(id,amount,label){
 if(state.ledger[id])return;
 const before=rankInfo().rank;
 state.ledger[id]={points:amount,label,date:today()};
 const reached=[];
 for(let i=0;i<RANKS.length;i++)if(points()>=RANKS[i][1]&&!state.ledger["rank:"+i]){
  state.ledger["rank:"+i]={points:10,label:RANKS[i][0]+" rank bonus",date:today()};if(i>before)reached.push(RANKS[i][0]);
 }
 save();
 if(reached.length){modal("Rank achieved",'<div class="center"><div class="rank-badge" style="margin:12px auto">'+icon("award")+'</div><div class="rank-name">'+esc(reached.join(" · "))+'</div><p class="muted">You earned a 10-point bonus for each new rank.</p><div class="actions">'+btn("Continue","close","primary")+'</div></div>');beep();}
}
function workoutReward(date){const list=state.workouts.filter(w=>w.date===date);if(list.length&&list.every(w=>w.done))award("workout:"+date,20,"Workout day completed");}
function challengeData(){
 const key=weekStart(today());
 if(!state.challenges[key]){state.challenges[key]={difficulty:"Gentle"};save();}
 const standard=state.challenges[key].difficulty==="Standard";
 const end=addDays(key,7);
 const workouts=state.workouts.filter(w=>w.done&&w.date>=key&&w.date<end).length;
 const days=Object.entries(state.days).filter(([d,h])=>d>=key&&d<end&&h.length&&h.every(x=>x.done)).length;
 return [{id:"workouts",title:"Complete planned workouts",desc:"Finish workouts you chose for this week.",value:workouts,max:standard?2:1},{id:"habits",title:"Complete daily checklists",desc:"Finish your own habit checklist on selected days.",value:days,max:standard?3:2}].map(c=>({...c,key}));
}
function updateChallenges(){challengeData().forEach(c=>{if(c.value>=c.max)award("challenge:"+c.key+":"+c.id,5,c.title);});}
function render(){const fn={index:home,calendar:calendar,timer:timerPage,habits:habitsPage,routine:routinePage,profile:profilePage}[page]||home;$("#content").innerHTML=fn()+'<footer class="footer"><span>Created by ARIF</span><button data-act="about">About BUILDPLAN</button><span>Plan Smart. Train Strong. Level Up.</span></footer>';if(page==="timer")tickTimer();}
function rankArtwork(){
 return '<svg class="rank-art" viewBox="0 0 220 130" aria-hidden="true"><defs><linearGradient id="rankFacet" x2="1" y2="1"><stop stop-color="#d0efff"/><stop offset=".5" stop-color="#55b6ff"/><stop offset="1" stop-color="#2765d7"/></linearGradient></defs><g fill="none" stroke="#bce5ff" opacity=".24"><path d="M-5 115 112 4l110 90M-5 127 112 16l110 90M0 100 112-10l110 90M0 140 112 29l110 90"/></g><path d="m110 20 34 13-4 38-30 29-30-29-4-38z" fill="#113c83" stroke="#9bdcff" stroke-width="2"/><path d="m110 28 26 10-3 29-23 23-23-23-3-29z" fill="url(#rankFacet)"/><path d="m110 28 0 62 23-23 3-29z" fill="#2678d8" opacity=".6"/><path d="m110 40 5 13 14 1-11 9 4 13-12-8-12 8 4-13-11-9 14-1z" fill="#e1f5ff"/></svg>';
}
function activityChart(){
 const start=weekStart(today()),days=Array.from({length:7},(_,i)=>addDays(start,i));
 const workouts=days.map(d=>state.workouts.filter(w=>w.date===d&&w.done).length);
 const habits=days.map(d=>dayHabits(d).filter(h=>h.done).length);
 const max=Math.max(4,...workouts,...habits);
 const points=values=>values.map((v,i)=>[20+i*80,150-v/max*120]);
 const curve=pts=>pts.map(([x,y],i)=>i===0?"M"+x+" "+y:"C"+((pts[i-1][0]+x)/2)+" "+pts[i-1][1]+" "+((pts[i-1][0]+x)/2)+" "+y+" "+x+" "+y).join(" ");
 const w=points(workouts),h=points(habits),empty=![...workouts,...habits].some(Boolean);
 return '<div class="activity-plot"><svg viewBox="0 0 520 168" preserveAspectRatio="none" role="img" aria-label="Weekly activity: '+workouts.reduce((a,b)=>a+b,0)+' workouts and '+habits.reduce((a,b)=>a+b,0)+' habits completed"><defs><linearGradient id="plotFill" x2="0" y2="1"><stop stop-color="#4d9fff" stop-opacity=".23"/><stop offset="1" stop-color="#4d9fff" stop-opacity="0"/></linearGradient></defs>'+
 [30,70,110,150].map(y=>'<path d="M0 '+y+'H520" stroke="#9cc9f4" stroke-opacity=".13" stroke-dasharray="3 5"/>').join("")+
 (empty?'<path d="M0 150H520" stroke="#79baff" stroke-opacity=".35"/>':'<path d="'+curve(w)+' L500 150 L20 150Z" fill="url(#plotFill)"/><path d="'+curve(w)+'" fill="none" stroke="#63aaff" stroke-width="2.5"/><path d="'+curve(h)+'" fill="none" stroke="#67d9b4" stroke-width="2.5"/>')+'</svg>'+
 (empty?'<div class="plot-empty">Your activity will appear here</div>':"")+'</div><div class="plot-labels">'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>'<span>'+x+'</span>').join("")+'</div>';
}
function home(){
 const t=today(),w=state.workouts.filter(x=>x.date===t),h=dayHabits(t,state.started);
 const wd=w.filter(x=>x.done).length,hd=h.filter(x=>x.done).length,r=rankInfo();
 const quick=pages.slice(1,5).map(([id,label,ic])=>'<a href="'+id+'.html" class="round-action" aria-label="'+esc(label)+'"><span>'+icon(ic)+'</span><small>'+esc(label)+'</small></a>').join("");
 const metric=(label,value,ic)=>'<div class="glass-stat"><span class="stat-icon">'+icon(ic)+'</span><span><small>'+label+'</small><strong>'+esc(value)+'</strong></span></div>';
 const upcoming=state.settings.reminders.filter(x=>x.date>=t).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,3);
 return '<div class="dashboard-title"><div><div class="eyebrow">Personal workspace</div><h1>My Dashboard</h1><p class="muted">'+(state.profile.name?"Welcome back, "+esc(state.profile.name)+".":"Welcome to BUILDPLAN. Your fitness overview.")+'</p></div><span class="date-chip">'+icon("calendar")+esc(pretty(t,{month:"short",day:"numeric",year:"numeric"}))+'</span></div>'+
 '<div class="glass-dashboard"><div class="dashboard-primary"><div class="stat-strip">'+metric("Workouts",wd+" / "+w.length,"dumbbell")+metric("Daily habits",hd+" / "+h.length,"habits")+metric("Total points",r.p.toLocaleString(),"bolt")+'</div>'+
 '<section class="glass-section activity-section"><div class="card-head"><div><h2>Weekly activity</h2><p class="sub">Your completed activities this week</p></div><span class="pill">This week</span></div>'+
 '<div class="plot-legend"><span><i></i>Workouts</span><span><i></i>Habits</span></div>'+activityChart()+'</section>'+
 '<div class="dashboard-summaries"><section class="glass-section"><div class="card-head"><h2>Today’s goals</h2>'+icon("target")+'</div><div class="summary-line"><span>Workouts</span><strong>'+wd+' / '+w.length+'</strong></div>'+track(w.length?wd/w.length*100:0)+'<div class="summary-line spaced"><span>Habits</span><strong>'+hd+' / '+h.length+'</strong></div>'+track(h.length?hd/h.length*100:0,true)+'</section>'+
 '<section class="glass-section"><div class="card-head"><h2>Rank progress</h2>'+icon("award")+'</div><div class="rank-name">'+esc(r.name)+'</div><p class="sub">'+(r.next?"Next rank · "+esc(r.next[0]):"Highest rank reached")+'</p><div class="spaced">'+track(r.next?r.p/r.next[1]*100:100)+'</div><p class="sub spaced">'+r.p+' / '+(r.next?r.next[1]:r.p)+' pts</p></section></div></div>'+
 '<aside class="dashboard-aside"><section class="glass-section profile-glass"><div class="profile-orb">'+(state.profile.picture?'<img alt="" src="'+esc(state.profile.picture)+'">':esc((state.profile.name||"B").trim().charAt(0).toUpperCase()))+'</div><div class="profile-title">'+esc(state.profile.name||"Local workspace")+'</div><span class="pill"><i class="status-dot"></i>Saved on this device</span>'+
 '<div class="round-actions">'+quick+'</div><div class="rank-pass">'+rankArtwork()+'<div class="rank-pass-copy"><small>BUILDPLAN RANK</small><strong>'+esc(r.name)+'</strong><span>Level '+r.level+' · '+r.p+' pts</span></div></div>'+
 (!state.started?'<div class="welcome-actions"><strong>Welcome to BUILDPLAN</strong><p class="sub">Start your personal workspace.</p>'+btn("Continue offline","start","primary","arrow")+'<div class="welcome-links">'+btn("Create account","register","ghost")+btn("Login","login","ghost")+'</div>'+btn("Install App","install","ghost","download")+'</div>':link("Edit profile","profile","profile"))+'</section>'+
 '<section class="glass-section reminder-glass"><div class="card-head"><h2>Reminders</h2><button class="small-btn" data-act="reminder" aria-label="Add reminder">'+icon("plus")+'</button></div>'+
 (upcoming.length?upcoming.map(x=>'<div class="item"><strong>'+esc(x.title)+'</strong><div class="sub">'+esc(x.date+" · "+x.time)+'</div></div>').join(""):'<p class="sub">No upcoming reminders.</p>')+'</section></aside></div>'+
 '<section class="glass-section challenge-glass"><div class="card-head"><h2>Weekly challenges</h2>'+btn("Difficulty","difficulty","ghost")+'</div><div class="challenge-grid">'+challengeData().map(c=>'<div><div class="summary-line"><strong>'+esc(c.title)+'</strong><span class="tag">+5 pts</span></div><p class="sub">'+esc(c.desc)+'</p><div class="spaced">'+track(c.value/c.max*100,c.value>=c.max)+'</div><p class="sub">'+Math.min(c.value,c.max)+' / '+c.max+'</p></div>').join("")+'</div></section>';
}
let selectedDate=today(), calView="Month", habitDate=today(), routineDate=today();
function monthShift(s,n){const d=parseDate(s);const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return dateKey(d);}
function calendar(){
 const d=parseDate(selectedDate), month=selectedDate.slice(0,7), first=month+"-01", gridStart=weekStart(first);
 const monthWorks=state.workouts.filter(w=>w.date.startsWith(month)), done=monthWorks.filter(w=>w.done).length;
 const ws=weekStart(selectedDate), weekly=state.workouts.filter(w=>w.date>=ws&&w.date<addDays(ws,7)), wdone=weekly.filter(w=>w.done).length;
 let dates=calView==="Month"?Array.from({length:42},(_,i)=>addDays(gridStart,i)):calView==="Week"?Array.from({length:7},(_,i)=>addDays(ws,i)):[selectedDate];
 if(calView==="Month"&&dates.slice(35).every(s=>!s.startsWith(month)))dates=dates.slice(0,35);
 const dayCell=s=>{const items=state.workouts.filter(w=>w.date===s);return '<button class="day '+(s===today()?"today ":"")+(s===selectedDate?"selected ":"")+'" data-act="select-day" data-date="'+s+'" aria-label="'+esc(pretty(s,{dateStyle:"full"}))+'">'+parseDate(s).getDate()+items.slice(0,3).map(w=>'<span class="day-mark '+(w.done?"done":"")+'">'+esc(w.title)+'</span>').join("")+(items.length>3?'<span class="sub">+'+(items.length-3)+'</span>':"")+'</button>';};
 const list=state.workouts.filter(w=>w.date===selectedDate);
 return heading("Calendar","Plan your own workouts and review your activity.")+
 '<section class="card"><div class="toolbar"><div class="row"><button class="small-btn" data-act="cal-prev" aria-label="Previous period">‹</button><strong>'+esc(pretty(selectedDate,calView==="Day"?{dateStyle:"full"}:{month:"long",year:"numeric"}))+'</strong><button class="small-btn" data-act="cal-next" aria-label="Next period">›</button></div><div class="row"><button class="btn ghost" data-act="cal-today">Today</button><div class="segmented">'+["Month","Week","Day"].map(v=>'<button data-act="cal-view" data-value="'+v+'" class="'+(calView===v?"selected":"")+'">'+v+'</button>').join("")+'</div></div></div>'+
 '<div class="calendar-grid">'+(calView==="Day"?"":["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>'<div class="weekday">'+x+'</div>').join(""))+dates.map(dayCell).join("")+'</div></section>'+
 '<div class="two-col spaced"><section class="card"><div class="card-head"><h2>Weekly progress</h2><span class="sub">'+wdone+' / '+weekly.length+'</span></div>'+track(weekly.length?wdone/weekly.length*100:0,true)+'</section><section class="card"><div class="card-head"><h2>Monthly progress</h2><span class="sub">'+(monthWorks.length?Math.round(done/monthWorks.length*100):0)+'%</span></div>'+track(monthWorks.length?done/monthWorks.length*100:0)+'</section></div>'+
 '<section class="card spaced"><div class="card-head"><div><h2>Workouts</h2><div class="sub">'+esc(pretty(selectedDate,{dateStyle:"long"}))+'</div></div>'+btn("Add workout","workout-add","primary","plus")+'</div>'+
 (list.length?list.map(w=>'<div class="item row"><input type="checkbox" aria-label="Complete '+esc(w.title)+'" data-change="workout" data-id="'+esc(w.id)+'" '+(w.done?"checked":"")+'><div class="grow"><strong>'+esc(w.title)+'</strong><div class="sub">'+w.exercises.length+' exercises'+(w.notes?" · "+esc(w.notes):"")+'</div><div class="sub">'+w.exercises.map(e=>esc(e.name)+" "+esc(e.sets)+" × "+esc(e.reps)).join(" · ")+'</div></div><button class="small-btn" data-act="workout-edit" data-id="'+esc(w.id)+'">Edit</button><button class="small-btn danger" data-act="workout-delete" data-id="'+esc(w.id)+'">Delete</button></div>').join(""):'<div class="empty">No workouts planned for this day.</div>')+
 '<div class="actions">'+btn("Exercise library","library","ghost","dumbbell")+btn("Import plan","import","ghost","upload")+'</div></section>'+
 '<p class="sub spaced">'+state.workouts.filter(w=>w.done).length+' completed workouts · '+state.workouts.length+' planned workouts</p>';
}
function exerciseRow(e={name:"",sets:1,reps:1,duration:""}){
 return '<div class="exercise-row"><div class="row between"><strong>Exercise</strong><button type="button" class="small-btn danger" data-act="remove-exercise">Remove</button></div><div class="fields">'+field("Exercise name","exerciseName",e.name,"text",'list="exercise-names" required maxlength="120"')+field("Sets","sets",e.sets,"number",'min="1" max="9999" required')+field("Repetitions","reps",e.reps,"number",'min="1" max="9999" required')+field("Duration (minutes, optional)","duration",e.duration,"number",'min="0" max="9999" step="any"')+'</div></div>';
}
function workoutForm(id){
 const w=state.workouts.find(x=>x.id===id)||{title:"",date:selectedDate,notes:"",exercises:[],done:false};
 modal(id?"Edit workout":"Add workout",'<form id="workout-form" class="stack">'+
 field("Workout title","title",w.title,"text",'required maxlength="120"')+field("Date","date",w.date,"date","required")+
 '<div class="row between"><strong>Exercises</strong><button type="button" class="small-btn" data-act="library">Browse library</button></div><div id="exercise-rows" class="stack">'+(w.exercises.length?w.exercises.map(exerciseRow).join(""):"")+'</div>'+
 '<datalist id="exercise-names">'+EXERCISES.map(e=>'<option value="'+esc(e.name)+'"></option>').join("")+'</datalist>'+
 btn("Add exercise","exercise-add","ghost","plus")+
 '<label class="field">Notes<textarea name="notes" maxlength="2000">'+esc(w.notes)+'</textarea></label><label class="check-option"><input type="checkbox" name="done" '+(w.done?"checked":"")+'>Completed</label>'+submit(id?"Save workout":"Create workout")+'</form>',fd=>{
  const names=fd.getAll("exerciseName"),sets=fd.getAll("sets"),reps=fd.getAll("reps"),durations=fd.getAll("duration");
  const data={id:id||uid(),title:String(fd.get("title")).trim(),date:fd.get("date"),notes:String(fd.get("notes")).trim(),done:fd.has("done"),exercises:names.map((name,i)=>({name:String(name).trim(),sets:Number(sets[i]),reps:Number(reps[i]),duration:durations[i]}))};
  if(!data.title||data.exercises.some(e=>!e.name)){toast("Enter a title and valid exercise names.");return;}
  if(id)state.workouts=state.workouts.map(x=>x.id===id?data:x);else state.workouts.push(data);
  selectedDate=data.date;save();$("#dialog").close();workoutReward(data.date);updateChallenges();render();toast("Workout saved.");
 });
}
let libraryReturn=false;
function library(){
 libraryReturn=!!$("#workout-form");
 const cats=[...new Set(EXERCISES.map(e=>e.category))].sort();
 const dialog=document.createElement("dialog");dialog.className="dialog";dialog.id="library-dialog";document.body.append(dialog);
 dialog.innerHTML='<div class="row between"><h2>Exercise library</h2><button class="small-btn" data-act="library-close">Close</button></div><div class="stack"><div class="fields">'+field("Search","library-search","","search",'placeholder="Search exercises"')+'<label class="field">Category<select id="library-category"><option value="">All categories</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join("")+'</select></label></div><div class="library-grid" id="library-results"></div></div>';
 dialog.onclose=()=>dialog.remove();dialog.showModal();
 const update=()=>{const q=$('[name="library-search"]').value.toLowerCase(),cat=$("#library-category").value;const list=EXERCISES.filter(e=>(!cat||e.category===cat)&&[e.name,e.category,e.muscles].join(" ").toLowerCase().includes(q));$("#library-results").innerHTML=list.map(e=>'<div class="exercise-row"><strong>'+esc(e.name)+'</strong><div class="sub">'+esc(e.category+" · "+e.difficulty)+'</div><p class="sub">'+esc(e.instructions)+'</p><div class="sub">'+esc(e.muscles)+'</div>'+(libraryReturn?'<button class="small-btn" data-act="library-select" data-name="'+esc(e.name)+'">Add to workout</button>':"")+'</div>').join("")||'<div class="empty">No matching exercises.</div>';};
 $('[name="library-search"]').oninput=update;$("#library-category").onchange=update;update();
}
function habitsPage(){
 const list=dayHabits(habitDate,habitDate===today()), count=list.filter(h=>h.done).length, start=weekStart(habitDate);
 let streak=0,cursor=today();
 if(!dayHabits(cursor).length||!dayHabits(cursor).every(h=>h.done))cursor=addDays(cursor,-1);
 while(streak<3660&&dayHabits(cursor).length&&dayHabits(cursor).every(h=>h.done)){streak++;cursor=addDays(cursor,-1);}
 return heading("Daily habits","A fresh checklist each day, with your history kept intact.")+
 '<div class="two-col"><section class="card"><div class="card-head"><h2>Daily completion</h2>'+icon("habits")+'</div><div class="metric-value">'+(list.length?Math.round(count/list.length*100):0)+'%</div><p class="sub">'+count+' of '+list.length+' habits</p><div class="spaced">'+track(list.length?count/list.length*100:0,true)+'</div></section><section class="card"><div class="card-head"><h2>Consistency</h2>'+icon("flame")+'</div><div class="metric-value">'+streak+' days</div><p class="sub">Current completed checklist streak</p></section></div>'+
 '<section class="card spaced"><div class="toolbar"><div class="row"><button class="small-btn" data-act="habit-prev" aria-label="Previous day">‹</button><strong>'+esc(pretty(habitDate,{dateStyle:"long"}))+'</strong><button class="small-btn" data-act="habit-next" aria-label="Next day">›</button></div><button class="btn ghost" data-act="habit-today">Today</button></div>'+
 (list.length?list.map(h=>'<div class="item row"><input type="checkbox" data-change="habit" data-id="'+esc(h.id)+'" '+(h.done?"checked":"")+'><div class="grow"><strong>'+esc(h.name)+'</strong></div>'+(habitDate===today()?'<button class="small-btn" data-act="habit-edit" data-id="'+esc(h.id)+'">Edit</button><button class="small-btn danger" data-act="habit-delete" data-id="'+esc(h.id)+'">Delete</button>':"")+'</div>').join(""):'<div class="empty">No checklist recorded for this day.</div>')+
 (habitDate===today()?'<div class="actions">'+btn("Add habit","habit-add","primary","plus")+'</div>':"")+'</section>'+
 '<section class="card spaced"><div class="card-head"><h2>Weekly habit history</h2><span class="sub">'+esc(pretty(start))+" – "+esc(pretty(addDays(start,6)))+'</span></div>'+
 Array.from({length:7},(_,i)=>{const d=addDays(start,i),h=dayHabits(d),n=h.filter(x=>x.done).length;return '<div class="item"><div class="row between"><button class="small-btn" data-act="habit-select" data-date="'+d+'">'+esc(pretty(d,{weekday:"short",month:"short",day:"numeric"}))+'</button><span class="sub">'+(h.length?n+" / "+h.length:"No record")+'</span></div>'+track(h.length?n/h.length*100:0,true)+'</div>';}).join("")+'</section>';
}
function habitForm(id){
 const h=state.habits.find(x=>x.id===id);
 modal(h?"Edit habit":"Add habit",'<form class="stack">'+field("Habit name","name",h?.name||"","text",'required maxlength="120"')+submit(h?"Save habit":"Add habit")+'</form>',fd=>{
  const name=String(fd.get("name")).trim();if(!name)return;
  const list=dayHabits(today(),true);
  if(h){h.name=name;const entry=list.find(x=>x.id===id);if(entry)entry.name=name;}
  else{const newH={id:uid(),name};state.habits.push(newH);list.push({...newH,done:false});}
  save();$("#dialog").close();render();toast("Habit saved.");
 });
}
function routinePage(){
 const list=state.routines[routineDate]||[];
 return heading("Routine planner","Create a schedule that fits your day.")+
 '<section class="card"><div class="toolbar"><div class="row"><button class="small-btn" data-act="routine-prev" aria-label="Previous day">‹</button><strong>'+esc(pretty(routineDate,{dateStyle:"long"}))+'</strong><button class="small-btn" data-act="routine-next" aria-label="Next day">›</button></div><button class="btn ghost" data-act="routine-today">Today</button></div>'+
 field("Schedule date","routine-date",routineDate,"date",'data-change="routine-date"')+
 '<div class="card-head spaced"><h2>Daily schedule</h2><span class="sub">'+list.filter(x=>x.done).length+' / '+list.length+' completed</span></div>'+
 (list.length?list.map((x,i)=>'<div class="item"><div class="row"><input type="checkbox" data-change="routine" data-id="'+esc(x.id)+'" '+(x.done?"checked":"")+' aria-label="Complete '+esc(x.name)+'"><div class="grow"><strong>'+esc(x.name)+'</strong><div class="sub">'+esc(x.start+" – "+x.end)+(x.reminder?" · Reminder on":"")+'</div><p class="sub">'+esc(x.description)+'</p></div></div><div class="actions" style="margin-top:7px"><button class="small-btn" data-act="routine-up" data-id="'+esc(x.id)+'" '+(i===0?"disabled":"")+'>↑</button><button class="small-btn" data-act="routine-down" data-id="'+esc(x.id)+'" '+(i===list.length-1?"disabled":"")+'>↓</button><button class="small-btn" data-act="routine-edit" data-id="'+esc(x.id)+'">Edit</button><button class="small-btn danger" data-act="routine-delete" data-id="'+esc(x.id)+'">Delete</button></div></div>').join(""):'<div class="empty">Your schedule is empty. Add your first task.</div>')+
 '<div class="actions">'+btn("Add task","routine-add","primary","plus")+btn("Copy to another day","routine-copy","ghost")+btn("Import plan","import","ghost","upload")+'</div></section>';
}
function routineForm(id){
 const list=state.routines[routineDate]||[],x=list.find(t=>t.id===id)||{name:"",start:"09:00",end:"09:30",description:"",reminder:false,done:false};
 modal(id?"Edit task":"Add routine task",'<form class="stack">'+field("Task name","name",x.name,"text",'required maxlength="120"')+'<div class="fields">'+field("Start time","start",x.start,"time","required")+field("End time","end",x.end,"time","required")+'</div><label class="field">Description<textarea name="description" maxlength="1500">'+esc(x.description)+'</textarea></label><label class="check-option"><input type="checkbox" name="reminder" '+(x.reminder?"checked":"")+'> Remind me at the start time</label>'+submit("Save task")+'</form>',fd=>{
  if(fd.get("end")<fd.get("start")){toast("End time must be at or after start time.");return;}
  const data={id:id||uid(),name:String(fd.get("name")).trim(),start:fd.get("start"),end:fd.get("end"),description:fd.get("description"),reminder:fd.has("reminder"),done:x.done};
  if(!data.name)return;
  if(id)state.routines[routineDate]=list.map(t=>t.id===id?data:t);else state.routines[routineDate]=[...list,data];
  save();$("#dialog").close();render();toast("Task saved.");
 });
}
function timerPage(){
 return heading("Rest timer","Set a comfortable break between activities.")+
 '<section class="card center"><div class="timer-face" id="timer-face"><div class="timer-inner"><div class="timer-digits" id="timer-digits">01:00</div><div class="sub" id="timer-status">Ready</div></div></div>'+
 '<div class="actions">'+[30,60,90,120].map(n=>'<button class="btn secondary" data-act="timer-preset" data-value="'+n+'">'+n+' sec</button>').join("")+'</div>'+
 '<form id="custom-timer" class="row spaced" style="justify-content:center;max-width:420px;margin:16px auto">'+field("Custom seconds","seconds",state.timer.duration,"number",'min="1" max="86400" required')+'<button class="btn secondary" type="submit">Set</button></form>'+
 '<div class="actions"><button class="btn primary" id="timer-toggle" data-act="timer-toggle">Start</button>'+btn("Reset","timer-reset","ghost")+'</div>'+
 '<label class="check-option" style="display:inline-flex;margin-top:18px"><input type="checkbox" data-change="sound" '+(state.settings.sound?"checked":"")+'> Enable alert sounds</label></section>'+
 '<p class="sub spaced">The countdown uses the saved end time across pages. Alerts require an open page and browser permission for sound or notifications.</p>';
}
let audioCtx;
function prepareAudio(){try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});}catch{}}
function beep(){
 if(!state.settings.sound)return;
 try{if(!audioCtx||audioCtx.state!=="running")return;
  const t=audioCtx.currentTime;
  for(let i=0;i<10;i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.value=i%2?740:580;g.gain.setValueAtTime(0,t+i*.5);g.gain.linearRampToValueAtTime(.075,t+i*.5+.03);g.gain.linearRampToValueAtTime(0,t+i*.5+.35);o.connect(g);g.connect(audioCtx.destination);o.start(t+i*.5);o.stop(t+i*.5+.38);}
 }catch{}
}
function remaining(){return state.timer.end?Math.max(0,Math.ceil((state.timer.end-Date.now())/1000)):state.timer.remaining;}
function tickTimer(){
 const t=state.timer, left=remaining();
 if(t.end&&left===0){t.end=0;t.remaining=0;t.finished=true;t.ack=false;save();beep();notify("Rest timer complete","Your rest timer has finished.");toast("Rest timer complete.");}
 if(page!=="timer"||!$("#timer-digits"))return;
 const n=remaining(),digits=$("#timer-digits"),face=$("#timer-face"),toggle=$("#timer-toggle");
 digits.textContent=(n>=3600?Math.floor(n/3600)+":":"")+String(Math.floor(n%3600/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 face.style.setProperty("--pct",(n/Math.max(1,t.duration)*100)+"%");face.classList.toggle("finished",t.finished);
 $("#timer-status").textContent=t.finished?"Complete":t.end?"Running":n===t.duration?"Ready":"Paused";
 toggle.textContent=t.end?"Pause":t.finished||n===t.duration?"Start":"Resume";
}
function setTimer(n){n=Math.min(86400,Math.max(1,Math.round(n)));state.timer={duration:n,remaining:n,end:0,finished:false,ack:false};save();render();}
function profilePage(){
 const p=state.profile,r=rankInfo(),history=Object.values(state.ledger).sort((a,b)=>b.date.localeCompare(a.date));
 const completed=state.workouts.filter(w=>w.done).sort((a,b)=>b.date.localeCompare(a.date));
 const habitHistory=Object.entries(state.days).sort(([a],[b])=>b.localeCompare(a));
 return heading("Your profile","Manage your personal workspace and achievements.")+
 '<div class="two-col"><section class="card"><div class="card-head"><h2>Personal details</h2>'+btn("Edit profile","profile-edit","secondary")+'</div><div class="row"><span class="avatar" style="width:56px;height:56px">'+(p.picture?'<img alt="" src="'+esc(p.picture)+'">':esc((p.name||"B").charAt(0)))+'</span><div><strong>'+esc(p.name||"Local user")+'</strong><div class="sub">'+esc(p.experience)+' · '+esc(p.body||"Personal workspace")+'</div></div></div>'+
 '<div class="item sub">Age: '+esc(p.age||"Not provided")+' · Height: '+esc(p.height?p.height+" cm":"Not provided")+' · Weight: '+esc(p.weight?p.weight+" kg":"Not provided")+'</div>'+
 '<div class="spaced"><h2>Fitness goals</h2><div class="badge-list spaced">'+(p.goals?.length?p.goals.map(g=>'<span class="tag">'+esc(g)+'</span>').join(""):'<span class="sub">No goals selected.</span>')+'</div></div></section>'+
 '<section class="card"><div class="card-head"><h2>Progress</h2>'+icon("award")+'</div><div class="rank-box"><div class="rank-badge rank-'+r.level+'">'+icon("award")+'</div><div><div class="rank-name">'+esc(r.name)+'</div><div class="sub">Level '+r.level+' · '+r.p+' points</div></div></div>'+track(r.next?r.p/r.next[1]*100:100)+'<p class="sub spaced">'+state.workouts.filter(w=>w.done).length+' completed workouts</p></section></div>'+
 '<section class="card spaced"><div class="card-head"><h2>Rank collection</h2></div><div class="badge-list">'+RANKS.map(([name,threshold],i)=>'<span class="tag" style="opacity:'+(i<=r.rank?1:.55)+'">'+esc(name)+' · '+threshold+' pts</span>').join("")+'</div></section>'+
 '<section class="card spaced"><div class="card-head"><h2>Achievement history</h2></div>'+(history.length?history.map(h=>'<div class="item row between"><div><strong>'+esc(h.label)+'</strong><div class="sub">'+esc(h.date)+'</div></div><span class="tag">+'+h.points+' pts</span></div>').join(""):'<div class="empty">Your earned points will appear here.</div>')+'</section>'+
 '<section class="card spaced"><h2>Activity history</h2><details class="spaced"><summary>Completed workouts ('+completed.length+')</summary>'+(completed.length?completed.map(w=>'<div class="item row between"><strong>'+esc(w.title)+'</strong><span class="sub">'+esc(w.date)+'</span></div>').join(""):'<div class="empty">No completed workouts yet.</div>')+'</details><details class="spaced"><summary>Habit history ('+habitHistory.length+' days)</summary>'+(habitHistory.length?habitHistory.map(([d,h])=>'<div class="item"><div class="row between"><strong>'+esc(d)+'</strong><span class="sub">'+h.filter(x=>x.done).length+' / '+h.length+'</span></div><div class="sub">'+h.map(x=>esc(x.name)+(x.done?" ✓":"")).join(" · ")+'</div></div>').join(""):'<div class="empty">No habit history yet.</div>')+'</details></section>'+
 '<section class="card spaced"><h2>Workspace settings</h2><div class="actions">'+link("Workout history","calendar","calendar")+link("Habit history","habits","habits")+btn("Settings","settings","secondary","settings")+btn("Install App","install","ghost","download")+btn("About BUILDPLAN","about","ghost","info")+btn("Account options","login","ghost")+'</div></section>';
}
function profileForm(){
 const p=state.profile;
 modal("Personal profile",'<form id="profile-form" class="stack">'+field("Name","name",p.name,"text",'maxlength="80"')+
 '<div class="fields">'+field("Age (optional)","age",p.age,"number",'min="1" max="120"')+field("Height in cm (optional)","height",p.height,"number",'min="1" max="300" step="any"')+field("Weight in kg (optional)","weight",p.weight,"number",'min="1" max="500" step="any"')+field("Body type (optional self-description)","body",p.body,"text",'maxlength="80"')+'</div>'+
 '<label class="field">Profile picture (optional)<input type="file" name="picture" accept="image/png,image/jpeg,image/webp"></label>'+
 (p.picture?'<label class="check-option"><input type="checkbox" name="removePicture"> Remove current picture</label>':"")+
 '<strong>Fitness goals</strong><div class="check-grid">'+GOALS.map(g=>'<label class="check-option"><input type="checkbox" name="goals" value="'+esc(g)+'" '+(p.goals.includes(g)?"checked":"")+'>'+esc(g)+'</label>').join("")+'</div>'+
 '<label class="field">Experience level<select name="experience">'+["Beginner","Intermediate","Advanced","Professional"].map(v=>'<option '+(p.experience===v?"selected":"")+'>'+v+'</option>').join("")+'</select></label>'+submit("Save profile")+'</form>',async fd=>{
  let picture=fd.has("removePicture")?"":p.picture;
  const file=fd.get("picture");
  if(file?.size){if(file.size>5*1024*1024||!["image/png","image/jpeg","image/webp"].includes(file.type)){toast("Choose a PNG, JPEG or WebP image under 5 MB.");return;}
   try{picture=await resizePicture(file);}catch{toast("The image could not be read.");return;}}
  state.profile={name:String(fd.get("name")).trim(),age:fd.get("age"),height:fd.get("height"),weight:fd.get("weight"),body:fd.get("body"),goals:fd.getAll("goals"),experience:fd.get("experience"),picture};
  state.started=true;save();$("#dialog").close();shell();render();toast("Profile saved.");
 });
}
function resizePicture(file){return new Promise((resolve,reject)=>{
 const url=URL.createObjectURL(file),img=new Image();
 img.onload=()=>{try{const canvas=document.createElement("canvas"),scale=Math.min(1,256/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/png"));}catch(e){reject(e);}finally{URL.revokeObjectURL(url);}};
 img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Image unavailable"));};img.src=url;
 });}
let installPrompt=null;
window.addEventListener("beforeinstallprompt",ev=>{ev.preventDefault();installPrompt=ev;});
window.addEventListener("appinstalled",()=>{installPrompt=null;toast("BUILDPLAN installed.");});
async function installApp(){
 if(installPrompt){const p=installPrompt;installPrompt=null;try{await p.prompt();await p.userChoice;}catch{toast("Installation was unavailable.");}return;}
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 modal("Install BUILDPLAN",'<p class="muted">'+(ios?"In Safari, tap Share, then Add to Home Screen. Confirm the name and tap Add.":"Use your browser’s install option or Add to Home Screen when available. Installation requires a supported browser and a secure hosted connection or localhost.")+'</p><p class="sub spaced">This installs the web app. Native APK, Windows and iOS packages have not been published.</p><div class="actions">'+btn("Done","close","primary")+'</div>');
}
function accountInfo(mode){
 modal(mode==="register"?"Create an account":"Login",'<div class="notice">Account services are not configured for this deployment.</div><p class="muted spaced">Your local workspace works without an account. Registration, password recovery, Google, Apple and Microsoft sign-in, and cloud sync require a connected account service.</p><div class="actions">'+btn("Continue offline","start","primary","arrow")+btn("Close","close","ghost")+'</div>');
}
async function notify(title,body){
 if(!state.settings.notifications||!("Notification" in window)||Notification.permission!=="granted")return;
 try{const reg=await navigator.serviceWorker?.getRegistration();if(reg){await reg.showNotification(title,{body,icon:"icon-192.png"});return;}new Notification(title,{body});}catch{}
}
function settings(){
 modal("Settings",'<div class="stack"><label class="check-option"><input type="checkbox" data-change="sound" '+(state.settings.sound?"checked":"")+'> Enable sounds</label><label class="check-option"><input type="checkbox" data-change="notifications" '+(state.settings.notifications?"checked":"")+'> Enable browser notifications</label><p class="sub">Reminders are checked while BUILDPLAN is open. Browser and device settings can block notifications.</p>'+
 btn("Add reminder","reminder","secondary","bell")+
 state.settings.reminders.map(r=>'<div class="row between"><span class="sub">'+esc(r.title+" · "+r.date+" "+r.time)+'</span><button class="small-btn danger" data-act="reminder-delete" data-id="'+esc(r.id)+'">Remove</button></div>').join("")+
 btn("Install App","install","ghost","download")+btn("About BUILDPLAN","about","ghost","info")+'</div>');
}
function reminderForm(){
 modal("Add reminder",'<form class="stack">'+field("Reminder name","title","","text",'required maxlength="120"')+'<div class="fields">'+field("Date","date",today(),"date","required")+field("Time","time","09:00","time","required")+'</div>'+submit("Save reminder")+'</form>',fd=>{
  state.settings.reminders.push({id:uid(),title:String(fd.get("title")).trim(),date:fd.get("date"),time:fd.get("time")});save();$("#dialog").close();render();toast("Reminder saved.");
 });
}
function checkReminders(){
 if(!state.settings.notifications)return;
 const now=new Date(),stamp=dateKey(now)+"T"+String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
 const due=[...state.settings.reminders.map(r=>({id:r.id,title:r.title,stamp:r.date+"T"+r.time})),...(state.routines[today()]||[]).filter(r=>r.reminder).map(r=>({id:"routine:"+today()+":"+r.id,title:r.name,stamp:today()+"T"+r.start}))];
 state.settings.sent ||= {};
 for(const r of due)if(r.stamp===stamp&&!state.settings.sent[r.id]){
  state.settings.sent[r.id]=stamp;save();notify("BUILDPLAN reminder",r.title);
 }
}
function csvRows(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(c===","&&!quoted){row.push(cell);cell="";}
  else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell="";}
  else cell+=c;
 }
 if(quoted)throw new Error("A CSV quote was not closed.");
 row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
async function pdfText(file){
 const bytes=new Uint8Array(await file.arrayBuffer());
 let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
 if(!raw.startsWith("%PDF"))throw new Error("This file is not a readable PDF.");
 const chunks=[raw];const re=/stream\r?\n/g;let match;
 while((match=re.exec(raw))){
  const end=raw.indexOf("endstream",re.lastIndex);if(end<0)break;
  const header=raw.slice(Math.max(0,match.index-600),match.index);
  if(header.includes("/FlateDecode")&&typeof DecompressionStream!=="undefined"){
   try{
    const start=re.lastIndex,part=bytes.slice(start,end);
    const stream=new Blob([part]).stream().pipeThrough(new DecompressionStream("deflate"));
    const reader=stream.getReader();let out="",size=0;
    for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>8*1024*1024){await reader.cancel();break;}for(let i=0;i<value.length;i+=8192)out+=String.fromCharCode(...value.subarray(i,i+8192));}
    chunks.push(out);
   }catch{}
  }
  re.lastIndex=end+9;
 }
 const result=[];
 for(const chunk of chunks){
  const pattern=/\(((?:\\.|[^\\()])*)\)\s*(?:Tj|'|")/g;let m;
  while((m=pattern.exec(chunk)))result.push(m[1].replace(/\\([()\\])/g,"$1").replace(/\\[nr]/g," "));
  const arrays=/\[([^\]]*)\]\s*TJ/g;
  while((m=arrays.exec(chunk))){const parts=[...m[1].matchAll(/\(((?:\\.|[^\\()])*)\)/g)].map(x=>x[1].replace(/\\([()\\])/g,"$1"));if(parts.length)result.push(parts.join(" "));}
 }
 return result.join("\n");
}
async function parseImport(file){
 const ext=file.name.split(".").pop().toLowerCase();
 if(!["txt","csv","json","pdf"].includes(ext)||file.size>5*1024*1024||!file.size)throw new Error("Choose a TXT, CSV, JSON or PDF file up to 5 MB.");
 let rows;
 if(ext==="pdf"){const text=await pdfText(file);rows=text.split(/\n/).filter(x=>x.trim()).map(title=>({title}));}
 else{
  const text=(await file.text()).replace(/^\uFEFF/,"");
  if(ext==="json"){const parsed=JSON.parse(text);rows=Array.isArray(parsed)?parsed:parsed.workouts||parsed.tasks;if(!Array.isArray(rows))throw new Error("JSON must contain an array, workouts or tasks.");}
  else if(ext==="csv"){const data=csvRows(text),headers=(data.shift()||[]).map(x=>x.trim().toLowerCase());rows=data.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||""])));}
  else rows=text.split(/\r?\n/).filter(x=>x.trim()).map(title=>({title}));
 }
 if(rows.length>200)throw new Error("Please import no more than 200 entries at a time.");
 return rows.filter(x=>x&&typeof x==="object").map(x=>({
  title:String(x.title||x.name||"").trim().slice(0,120),
  date:/^\d{4}-\d{2}-\d{2}$/.test(x.date||"")&&dateKey(parseDate(x.date))===x.date?x.date:today(),
  notes:String(x.notes||x.description||"").slice(0,1500),
  start:/^([01]\d|2[0-3]):[0-5]\d$/.test(x.start||"")?x.start:"09:00",
  end:/^([01]\d|2[0-3]):[0-5]\d$/.test(x.end||"")?x.end:"09:30",
  exercises:(Array.isArray(x.exercises)?x.exercises:x.exercise?[{name:x.exercise,sets:x.sets,reps:x.reps,duration:x.duration}]:[]).filter(e=>e&&typeof e==="object"&&e.name).slice(0,100).map(e=>({name:String(e.name).slice(0,120),sets:Math.min(9999,Math.max(1,Math.round(Number(e.sets)||1))),reps:Math.min(9999,Math.max(1,Math.round(Number(e.reps)||1))),duration:Math.max(0,Number(e.duration)||0)}))
 })).filter(x=>x.title);
}
function importForm(){
 modal("Import a plan",'<div class="stack"><p class="muted">Choose a TXT, CSV, JSON or PDF file up to 5 MB. Text lines become titles. PDF text extraction depends on the document format.</p><label class="field">Choose file<input id="import-file" type="file" accept=".txt,.csv,.json,.pdf"></label><div id="import-status" class="sub" role="status">No file selected.</div><label class="field">Add to<select id="import-target"><option value="calendar">Calendar</option><option value="routine" '+(page==="routine"?"selected":"")+'>Routine</option></select></label><div class="sub">CSV headers can include title, date, exercise, sets, reps, duration, notes, start and end. JSON accepts an array of objects.</div><div id="import-preview"></div><div class="actions"><button class="btn primary" id="import-confirm" disabled>Confirm import</button></div></div>');
 let entries=[];
 $("#import-file").onchange=async ev=>{
  const file=ev.target.files[0],status=$("#import-status"),preview=$("#import-preview"),confirm=$("#import-confirm");
  entries=[];confirm.disabled=true;preview.innerHTML="";if(!file)return;
  status.textContent=file.name+" · "+(file.name.split(".").pop()||"").toUpperCase()+" · Reading…";
  try{const parsed=await parseImport(file);if(!status.isConnected)return;entries=parsed;
   if(!entries.length)throw new Error("No readable entries found. Scanned PDFs may need conversion to TXT.");
   status.textContent=file.name+" · "+entries.length+" entries ready for review";
   preview.innerHTML='<div class="stack">'+entries.map((x,i)=>'<label class="check-option"><input type="checkbox" data-import-index="'+i+'" checked><span><strong>'+esc(x.title)+'</strong><br><span class="sub">'+esc(x.date+" · "+x.start+" – "+x.end)+(x.exercises.length?" · "+esc(x.exercises.map(e=>e.name+" "+e.sets+" × "+e.reps).join(", ")):"")+(x.notes?" · "+esc(x.notes):"")+'</span></span></label>').join("")+'</div>';
   confirm.disabled=false;
  }catch(e){status.textContent=file.name+" · Import failed: "+e.message;}
 };
 $("#import-confirm").onclick=()=>{
  const chosen=$$("[data-import-index]:checked").map(el=>entries[Number(el.dataset.importIndex)]).filter(Boolean);
  if(!chosen.length){toast("Select at least one entry.");return;}
  const target=$("#import-target").value;
  for(const x of chosen){if(target==="calendar")state.workouts.push({id:uid(),title:x.title,date:x.date,notes:x.notes,exercises:x.exercises,done:false});
   else{state.routines[x.date] ||= [];state.routines[x.date].push({id:uid(),name:x.title,start:x.start,end:x.end,description:x.notes,reminder:false,done:false});}}
  save();$("#dialog").close();render();toast(chosen.length+" entries imported.");
 };
}
document.addEventListener("click",ev=>{
 const b=ev.target.closest("[data-act]");if(!b)return;
 const a=b.dataset.act,id=b.dataset.id,v=b.dataset.value;
 const refresh=()=>{save();render();};
 switch(a){
  case "menu":{const side=$(".sidebar");side.classList.toggle("expanded");b.setAttribute("aria-expanded",String(side.classList.contains("expanded")));break;}
  case "close":$("#dialog").close();break;
  case "start":state.started=true;save();shell();render();profileForm();break;
  case "register":case "login":accountInfo(a);break;
  case "install":installApp();break;
  case "settings":settings();break;
  case "about":modal("About BUILDPLAN",'<div class="stack"><div class="eyebrow">BUILDPLAN — Created by ARIF</div><p>Plan Smart. Train Strong. Level Up.</p><p class="muted">A local-first workspace for planning workouts, tracking habits and organizing routines. Your data stays in this browser on this device.</p>'+btn("Close","close","secondary")+'</div>');break;
  case "profile-edit":profileForm();break;
  case "cal-prev":selectedDate=calView==="Month"?monthShift(selectedDate,-1):addDays(selectedDate,calView==="Week"?-7:-1);render();break;
  case "cal-next":selectedDate=calView==="Month"?monthShift(selectedDate,1):addDays(selectedDate,calView==="Week"?7:1);render();break;
  case "cal-today":selectedDate=today();render();break;
  case "cal-view":calView=v;render();break;
  case "select-day":selectedDate=b.dataset.date;render();break;
  case "workout-add":workoutForm();break;
  case "workout-edit":workoutForm(id);break;
  case "workout-delete":confirmAction("Delete workout","This removes the selected workout from your calendar.",()=>{state.workouts=state.workouts.filter(w=>w.id!==id);refresh();toast("Workout deleted.");});break;
  case "exercise-add":$("#exercise-rows").insertAdjacentHTML("beforeend",exerciseRow());break;
  case "remove-exercise":b.closest(".exercise-row").remove();break;
  case "library":library();break;
  case "library-close":$("#library-dialog").close();break;
  case "library-select":$("#exercise-rows").insertAdjacentHTML("beforeend",exerciseRow({name:b.dataset.name,sets:1,reps:1,duration:""}));$("#library-dialog").close();break;
  case "habit-prev":habitDate=addDays(habitDate,-1);render();break;
  case "habit-next":habitDate=addDays(habitDate,1);render();break;
  case "habit-today":habitDate=today();render();break;
  case "habit-select":habitDate=b.dataset.date;render();break;
  case "habit-add":habitForm();break;
  case "habit-edit":habitForm(id);break;
  case "habit-delete":confirmAction("Delete habit","Remove this habit from today and future checklists? Earlier history stays unchanged.",()=>{state.habits=state.habits.filter(h=>h.id!==id);state.days[today()]=dayHabits(today()).filter(h=>h.id!==id);refresh();});break;
  case "routine-prev":routineDate=addDays(routineDate,-1);render();break;
  case "routine-next":routineDate=addDays(routineDate,1);render();break;
  case "routine-today":routineDate=today();render();break;
  case "routine-add":routineForm();break;
  case "routine-edit":routineForm(id);break;
  case "routine-delete":confirmAction("Delete task","Remove this task from the schedule?",()=>{state.routines[routineDate]=(state.routines[routineDate]||[]).filter(t=>t.id!==id);refresh();});break;
  case "routine-up":case "routine-down":{
   const list=state.routines[routineDate]||[],i=list.findIndex(t=>t.id===id),j=i+(a==="routine-up"?-1:1);
   if(i>=0&&j>=0&&j<list.length){[list[i],list[j]]=[list[j],list[i]];refresh();}break;
  }
  case "routine-copy":{
   const list=state.routines[routineDate]||[];if(!list.length){toast("Add a task before copying a routine.");break;}
   modal("Copy routine",'<form class="stack">'+field("Destination date","date",addDays(routineDate,1),"date","required")+'<p class="sub">Tasks will be added to the destination without replacing existing tasks.</p>'+submit("Copy tasks")+'</form>',fd=>{
    const date=fd.get("date");if(date===routineDate){toast("Choose a different day.");return;}
    state.routines[date] ||= [];state.routines[date].push(...list.map(t=>({...t,id:uid(),done:false})));save();$("#dialog").close();routineDate=date;render();toast("Routine copied.");
   });break;
  }
  case "timer-preset":setTimer(Number(v));break;
  case "timer-reset":setTimer(state.timer.duration);break;
  case "timer-toggle":{
   prepareAudio();const t=state.timer;
   if(t.end){t.remaining=remaining();t.end=0;}
   else{if(t.finished||t.remaining<=0){t.remaining=t.duration;t.finished=false;}t.end=Date.now()+t.remaining*1000;}
   save();tickTimer();break;
  }
  case "difficulty":modal("Challenge difficulty",'<form class="stack"><label class="field">Choose your weekly targets<select name="difficulty">'+["Gentle","Standard"].map(d=>'<option '+(state.challenges[weekStart(today())]?.difficulty===d?"selected":"")+'>'+d+'</option>').join("")+'</select></label><p class="sub">Gentle uses 1 workout and 2 complete habit days. Standard uses 2 workouts and 3 complete habit days. Choose targets that suit your schedule.</p>'+submit("Save difficulty")+'</form>',fd=>{
   state.challenges[weekStart(today())]={difficulty:fd.get("difficulty")};save();$("#dialog").close();updateChallenges();render();toast("Difficulty saved.");
  });break;
  case "reminder":reminderForm();break;
  case "reminder-delete":state.settings.reminders=state.settings.reminders.filter(r=>r.id!==id);save();settings();break;
  case "import":importForm();break;
 }
});
document.addEventListener("change",async ev=>{
 const el=ev.target,a=el.dataset.change,id=el.dataset.id;if(!a)return;
 switch(a){
  case "workout":{const w=state.workouts.find(x=>x.id===id);if(w){w.done=el.checked;save();if(w.done)workoutReward(w.date);updateChallenges();render();}break;}
  case "habit":{const h=dayHabits(habitDate).find(x=>x.id===id);if(h){h.done=el.checked;save();updateChallenges();render();}break;}
  case "routine":{const t=(state.routines[routineDate]||[]).find(x=>x.id===id);if(t){t.done=el.checked;save();render();}break;}
  case "routine-date":if(el.value){routineDate=el.value;render();}break;
  case "sound":state.settings.sound=el.checked;if(el.checked)prepareAudio();save();break;
  case "notifications":{
   if(!el.checked){state.settings.notifications=false;save();break;}
   if(!("Notification" in window)){el.checked=false;toast("Notifications are unavailable in this browser.");break;}
   try{const permission=await Notification.requestPermission();state.settings.notifications=permission==="granted";el.checked=state.settings.notifications;save();if(!el.checked)toast("Notification permission was not granted.");}
   catch{el.checked=false;state.settings.notifications=false;save();toast("Notifications are unavailable.");}break;
  }
 }
});
document.addEventListener("submit",ev=>{
 if(ev.target.id==="custom-timer"){ev.preventDefault();const n=Number(new FormData(ev.target).get("seconds"));if(Number.isFinite(n)&&n>0)setTimer(n);}
});
shell();render();tickTimer();checkReminders();
if(!storageOK)toast("Browser storage is unavailable. Changes may not persist.");
if(recoveryNotice)toast(blockSaving?"Saved data could not be read or backed up. Changes will remain in this page only.":"Saved data could not be read. A recovery copy was retained on this device.");
let lastDate=today();
setInterval(()=>{
 tickTimer();checkReminders();
 if(today()!==lastDate){lastDate=today();if(page==="habits")habitDate=lastDate;render();}
},1000);
window.addEventListener("storage",ev=>{
 if(ev.key!==KEY||!ev.newValue)return;
 try{const incoming=JSON.parse(ev.newValue);if(incoming.version===1){state=incoming;shell();render();}}catch{}
});
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
 navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
}
})();
