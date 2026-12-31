/* GymTracker 1.0.0 — Offline-first, no external dependencies.
 * Backups contain an explicitly versioned DATA SCHEMA; application updates do not clear storage.
 */
'use strict';
const APP_VERSION = '1.0.0-alpha27';
const SCHEMA_VERSION = 1;
const DB_NAME = 'gymtracker-local';
const DB_STORE = 'settings';
const DB_KEY = 'state';
const appNode = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
let data, db = null, storageMethod = 'indexeddb';
let screen = 'today', selectedPlan = 'full', selectedExercise = '', statsPeriod = 'all';
let berlinFormat;
let currentMonth = firstMonth(new Date(berlinClock().slice(0,10)+'T12:00:00')), selectedCalendarDay = '';
let detailSessionId = '', modal = null, saveTimer = null, ticker = null, toastTimer = null;
let lastSaved = false;
const uid = () => 'id_'+Math.random().toString(36).slice(2,9)+'_'+Date.now().toString(36);
const ic = (name,small='') => `<svg class="ic ${small}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = x => {if(x===null||x===undefined||String(x).trim()==='')return null;let n=Number(String(x).trim().replace(',','.'));return Number.isFinite(n)?n:null;};
const fmt = (n,d=1) => Number(n).toLocaleString('de-DE',{maximumFractionDigits:d,minimumFractionDigits:0});
function berlinClock(value=Date.now()){
  const dt=berlinFormat??=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return dt.format(value).replace(' ','T');
}
const dateKey = d => {if(typeof d==='number')return berlinClock(d).slice(0,10);const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const today = () => dateKey(Date.now());
const isoDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(new Date(s+'T12:00:00').getTime())&&dateKey(new Date(s+'T12:00:00'))===s;
const dateFmt = s => {try{return new Date(s+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}catch{return s}};
const shortDate = s => {try{return new Date(s+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}catch{return s}};
const dateTime = ms => new Date(ms).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin',hourCycle:'h23'});
function firstMonth(d){return new Date(d.getFullYear(),d.getMonth(),1);}
const timeFmt = sec => {sec=Math.max(0,Math.floor(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`};
function weekStart(day){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
function prevWeek(w){const d=new Date(w+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-7);return d.toISOString().slice(0,10)}
function streakMultiplier(day=today()){const counts={};for(const s of sortedSessions()){const w=weekStart(dateKey(s.endTime||s.startTime));counts[w]=(counts[w]||0)+1}let n=0,w=prevWeek(weekStart(day));while(counts[w]>=2){n++;w=prevWeek(w)}return (10+n)/10}
function sessionComparisons(s,history=sortedSessions()){return s.entries.filter(e=>e.completed).map(e=>{const name=data.exercises[e.exerciseId]?.name||e.exerciseName||'Übung',v=strengthScore({...e,weight:num(e.weight)});const prev=history.filter(x=>x.startTime<s.startTime&&x.id!==s.id).sort((a,b)=>b.startTime-a.startTime).flatMap(x=>x.entries.filter(q=>q.completed&&q.exerciseId===e.exerciseId).map(q=>({...q,date:dateKey(x.startTime)}))).find(q=>strengthScore({...q,weight:num(q.weight)})!==null);const old=prev?strengthScore({...prev,weight:num(prev.weight)}):null;return {name,now:v,old,prev,current:e,change:v!==null&&old>0&&!/ass\.?\s|assist/i.test(name)?100*(v/old-1):null}})}
function sessionChange(s,history=sortedSessions()){let vals=sessionComparisons(s,history).map(e=>e.change).filter(v=>v!==null);return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null}
function changeText(n){return n===null?'–':(n>0?'+':'')+fmt(n)+' %'}
function comparisonHTML(s){let rows=sessionComparisons(s),count=rows.filter(e=>e.change!==null).length;return `<section class="panel"><h2>Kraftentwicklung: ${changeText(sessionChange(s))}</h2><p class="subhead">Mittelwert aus ${count} vergleichbaren Übungen. Verglichen wird jeweils die letzte dokumentierte Einheit derselben Übung.</p>${rows.map(e=>`<div class="list-row"><div class="list-main"><strong>${esc(e.name)}</strong><div class="sub">${e.change===null?'Nicht vergleichbar (neu, assistiert oder kein gültiger Satz)':`${fmt(e.prev.weight)} kg × ${Math.max(...e.prev.reps.map(Number))} → ${fmt(e.current.weight)} kg × ${Math.max(...e.current.reps.map(Number))} Wdh. · ${dateFmt(e.prev.date)}<br>Geschätztes Maximum: ${fmt(e.old)} → ${fmt(e.now)} kg`}</div></div><strong class="nowrap" style="color:${e.change>0?'#6ae2ab':e.change<0?'#ff9290':'inherit'}">${changeText(e.change)}</strong></div>`).join('')}<details><summary class="subhead">Wie wird gerechnet?</summary><p class="subhead">Epley-Schätzung: Gewicht × (1 + beste Wiederholungszahl / 30), bei 1–15 Wiederholungen und positivem Gewicht. Relative Änderung pro Übung, danach gleichgewichteter Mittelwert. Keine direkte Messung der Maximalkraft. Assistierte Übungen sind ausgeschlossen.</p></details></section>`}
function rewardText(c,x){return `<span class="reward-coins">${c} 🪙</span> <span class="reward-xp">${x} XP</span>`}
function rewardSummary(s){const r=s.reward;if(!r)return '';const row=(label,c,x)=>`<div class="row between reward-row"><span>${label}</span><strong>${rewardText(c,x)}</strong></div>`;return `<section class="panel"><h2>Belohnung</h2>${row('Training',200,r.version===2?200:150)}${row('Kraftsteigerung × '+r.ups,r.ups*10,r.ups*(r.version===2?10:5))}${row('Dropsatz',r.drop*20,r.drop*(r.version===2?20:10))}${row('Streak × '+fmt(r.mult),r.bonusCoins,r.bonusXP)}${r.weightXP||r.weightCoins?row('Gewichtsmeilenstein',r.weightCoins||0,r.weightXP||0):''}<div class="line"></div>${row('Gesamt',r.coins+(r.weightCoins||0),r.xp+(r.weightXP||0))}<small class="muted">Zielbelohnungen separat. Levelaufstiege schalten Marktangebote frei.</small></section>`}
function ensureWeightBaseline(){if(!Number.isFinite(data.weightHigh)){const values=data.bodyEntries.map(e=>Number(e.weight)).filter(Number.isFinite);data.weightHigh=values.length?Math.floor(Math.max(...values)):null}}
function weightLog(){
 try{return JSON.parse(localStorage.getItem('gymV06Ueconomy')||'null')?.events||[]}catch{return []}
}
function weightPaid(e){return e?.type==='weight'&&e.coins>=50&&e.xp>=40}
function weightReceipt(){
 const e=weightLog().filter(e=>e.type==='weight'&&/^weight-[0-9]+$/.test(e.sessionId)&&weightPaid(e)).at(-1)
 if(!e)return ''
 return '<div class="subhead" data-weight-receipt>'+Number(e.sessionId.slice(7))+' kg · gutgeschrieben '+rewardText(50,40)+'</div>'
}
function stageWeight(pending,events,kg,day){
 const id='weight-'+kg
 if(weightPaid(events.find(e=>e.sessionId===id))||pending.some(x=>(typeof x==='string'?x:x.id)===id))return false
 pending.push({id,type:'weight',coins:50,xp:40,day})
 return true
}
function reconcileWeight(pending,events){
 // Repair the first documented crossing of 72 kg in a pre-fix profile.
 const last=latestBody(),prior=last&&data.bodyEntries.filter(e=>e.date<last.date)
 if(last&&last.date<=today()&&Math.floor(last.weight)===72&&((prior.length&&prior.every(e=>Number(e.weight)<72))||events.some(e=>e.type==='weight'&&e.sessionId==='weight-72'))){
  stageWeight(pending,events,72,last.date)
 }
 for(const [kg,day] of Object.entries(data.weightClaims11||{})){
  if(/^[1-9][0-9]{0,2}$/.test(kg)&&+kg<=500&&isoDate(day)&&day<=today())stageWeight(pending,events,+kg,day)
 }
}
function recordWeightReward(weight,date){
 if(date!==today())return
 const kg=Math.floor(weight),events=weightLog()
 const history=data.bodyEntries.filter(e=>e.date<date).map(e=>Math.floor(e.weight))
 const paid=events.filter(e=>e.type==='weight'&&/^weight-[0-9]+$/.test(e.sessionId)).map(e=>Number(e.sessionId.slice(7)))
 const previous=Math.max(0,...history,...paid,...Object.keys(data.weightClaims11||{}).map(Number))
 const old=previous?Math.max(previous,data.weightHigh||0):data.weightHigh
 data.weightHigh=Math.max(kg,old||0)
 if(old==null||kg<=old)return
 data.weightClaims11??={}
 for(let k=old+1;k<=kg;k++){
  data.weightClaims11[k]=date
  if(data.activeSession){
   data.activeSession.weightXP=(data.activeSession.weightXP||0)+40
   data.activeSession.weightCoins=(data.activeSession.weightCoins||0)+50
  }
 }
 flushIslandRewards()
}
function weightGoalHTML(){ensureWeightBaseline();const cur=latestBody()?.weight;if(cur==null||data.weightHigh===null)return '';let next=data.weightHigh+1;return `<div class="panel"><div data-weight-slot>${weightReceipt()}</div><div class="row between"><strong>Nächster Meilenstein: ${next} kg</strong><strong>${rewardText(50,40)}</strong></div><div class="subhead">Noch ${fmt(Math.max(0,Math.round((next-cur)*1000)),0)} g</div></div>`}

function createInitial(){
  const labels=[
    ['squat','Kniebeugen'],['legpress','Beinpresse'],['pullup','Ass. Pull-Up'],['chest','Brustpresse'],
    ['legcurl','Beinbeuger'],['row','Rudern'],['laterals','Seitheben'],['crunch','Crunch-Maschine'],
    ['shoulder','Schulterdrücken'],['butterfly','Butterfly'],['dips','Dip-Maschine'],['legext','Beinstrecker'],['calves','Wadenheben']
  ];
  const exercises=Object.fromEntries(labels.map(([id,name])=>[id,{id,name,archived:false}]));
  const item=(ids,sets=3,min=8,max=10)=>({id:uid(),exerciseIds:Array.isArray(ids)?ids:[ids],sets,min,max});
  return {schemaVersion:SCHEMA_VERSION,appVersion:APP_VERSION,createdAt:new Date().toISOString(),lastBackupAt:null,
    exercises,
    plans:{
      upper:{id:'upper',name:'Upper',items:[item('pullup'),item('chest'),item('row'),item('shoulder'),item('butterfly',2,10,15),item('dips',2),item('laterals',3,10,15)]},
      lower:{id:'lower',name:'Lower',items:[item(['squat','legpress']),item('legcurl'),item('legext'),item('calves',3,10,15),item('crunch',3,10,15)]},
      full:{id:'full',name:'Ganzkörper',items:[item(['squat','legpress']),item('pullup'),item('chest'),item('legcurl'),item('row'),item('laterals',3,10,15),item('crunch',3,10,15)]}
    },sessions:[],activeSession:null,bodyEntries:[],goal:{startWeight:'',targetWeight:'',plannedWeeklyGain:0.25}
  };
}
function migrate(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Keine gültigen App-Daten.');
  const v=Number(raw.schemaVersion);
  if(!Number.isInteger(v)||v<1)throw new Error('Backupformat nicht erkannt.');
  if(v>SCHEMA_VERSION)throw new Error('Dieses Backup wurde mit einer neueren App-Version erstellt. Bitte aktualisiere erst die App.');
  // Future migrations: v1 -> v2, ...; do not mutate the original backup.
  const d=structuredClone(raw);
  if(!d.plans||!d.exercises||!Array.isArray(d.sessions)||!Array.isArray(d.bodyEntries)||!d.goal)throw new Error('Im Backup fehlen wichtige Daten.');
  if(typeof d.exercises!=='object'||typeof d.plans!=='object'||Object.keys(d.plans).length===0)throw new Error('Trainingsdaten ungültig.');
  for(const p of Object.values(d.plans)){
    if(!p||!Array.isArray(p.items)||typeof p.name!=='string')throw new Error('Trainingsplan im Backup beschädigt.');
    for(const it of p.items){if(!Array.isArray(it.exerciseIds)||!Number.isInteger(Number(it.sets))||Number(it.sets)<1||Number(it.sets)>10)throw new Error('Übung im Backup beschädigt.');}
  }
  for(const e of Object.values(d.exercises))if(!e||typeof e.name!=='string')throw new Error('Übungsbibliothek ungültig.');
  for(const s of d.sessions){if(!s||!Array.isArray(s.entries)||!Number.isFinite(Number(s.startTime)))throw new Error('Session im Backup beschädigt.');}
  for(const e of d.bodyEntries){if(!e||!isoDate(e.date)||num(e.weight)===null||num(e.weight)<=0)throw new Error('Gewichtseintrag im Backup ungültig.');}
  if(d.activeSession&&(!Array.isArray(d.activeSession.entries)||!Number.isFinite(Number(d.activeSession.startTime))))throw new Error('Laufende Session im Backup ungültig.');
  if(d.daylo!==undefined) validateDaylo(d.daylo);
  d.schemaVersion=SCHEMA_VERSION;
  d.appVersion=APP_VERSION;
  if(!('lastBackupAt' in d))d.lastBackupAt=null;
  if(!('plannedWeeklyGain' in d.goal))d.goal.plannedWeeklyGain=.25;
  return d;
}
function openDatabase(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(DB_STORE))r.result.createObjectStore(DB_STORE)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});}
function dbGet(){return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readonly'),r=tx.objectStore(DB_STORE).get(DB_KEY);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});}
function dbPut(value){return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put(value,DB_KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});}
async function persist(){if(!data)return false;clearTimeout(saveTimer);saveTimer=null;if(storageMethod==='memory'){lastSaved=false;updateSaveStatus();return false;}try{
  if(data.daylo&&androidTools())ensureWidgetIds();
  const ticket=pendingNoteSave,snapshot=structuredClone(data);
  if(storageMethod==='indexeddb')await dbPut(snapshot); else localStorage.setItem('gymtracker-state',JSON.stringify(snapshot));
  lastSaved=true;updateSaveStatus();noteSaved(ticket);scheduleBackup();syncAndroid();return true;
}catch(err){console.error(err);lastSaved=false;updateSaveStatus();toast('Speichern fehlgeschlagen – bitte Backup erstellen.');return false;}}
function save(){lastSaved=false;updateSaveStatus();clearTimeout(saveTimer);saveTimer=setTimeout(()=>{persist()},180);}
function updateSaveStatus(){const nodes=document.querySelectorAll('[data-save-status]');nodes.forEach(el=>el.textContent=storageMethod==='memory'?'Kein Speicher verfügbar':(lastSaved?'Lokal gespeichert':'Speichert …'));}
const releaseNotes=[
  [27,'Rückgängig & Neuerungen',[
    'Reiseabschnitte, Ordner und mehr nach dem Löschen fünf Sekunden lang zurückholen.',
    'Alle Updates ab Alpha 15 unter Einstellungen → Neuerungen nachlesen.'
  ]],
  [26,'PIN-Schutz',['Listen und Sammlungen lassen sich mit 4 bis 12 Ziffern öffnen.']],
  [25,'Private Listen',['Titel und Inhalte lassen sich verschlüsseln.']],
  [24,'Einfachere Reiseplanung',['Karten und Wandersuche entfallen. Gespeicherte Orte findest du unter Sammlungen.']],
  [23,'Reisen & Sammlungen',['Reisepläne haben einen eigenen Bereich. Ideen und Wünsche findest du unter Listen.']],
  [22,'Einkaufsliste',['Drei Warengruppen und ein Knopf zum Leeren der ganzen Liste.']],
  [21,'Kochmodus',['Beim Kochen kann das Display anbleiben.']],
  [20,'Arbeitsstatistik',['Stunden und Verdienst im Monats- und Jahresvergleich.']],
  [19,'Rezepte teilen',['Rezeptlinks mit Beschreibung an Daylo senden.']],
  [18,'Rezeptimport',['Rezeptdateien importieren und Mengen an die Portionen anpassen.']],
  [17,'Aufgaben-Widget',['Aufgaben direkt auf dem Android-Startbildschirm abhaken.']],
  [16,'Wochenansicht',['Beim Wischen bleibt die Höhe des Kalenders gleich.']],
  [15,'Widgets & Erinnerungen',['Android-Widgets und optionale Benachrichtigungen für Aufgaben.']]
];
function releaseList([version,title,items]){
  return `<section class="release-entry"><small>Alpha ${version}</small><h3>${esc(title)}</h3>
    <ul>${items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`;
}
function newsSettings(){
  return `<details class="release-log"><summary>Neuerungen</summary>
    <div class="panel">${releaseNotes.slice(0,3).map(releaseList).join('')}
    <details><summary>Ältere Versionen</summary>${releaseNotes.slice(3).map(releaseList).join('')}</details></div></details>`;
}
document.addEventListener('toggle',event=>{
  const log=event.target;
  if(log.open&&log.matches?.('.release-log'))log.scrollIntoView({block:'start'});
},true);
function showReleaseNews(previous){
  const current=releaseNotes[0][0];
  const prior=Number(/^1\.0\.0-alpha(\d+)$/.exec(previous)?.[1]);
  if(!prior||prior>=current||storageMethod==='memory'||document.querySelector('dialog[open]'))return;
  try{
    if(Number(localStorage.getItem('daylo-news-seen'))>=current)return;
    const d=sheet('Was ist neu?',releaseList(releaseNotes[0])+'<button type="button" class="btn full" data-got-it>Alles klar</button>');
    d.querySelector('[data-got-it]').onclick=()=>d.close();
    localStorage.setItem('daylo-news-seen',String(current));
  }catch(err){console.warn('Neuerungen nicht verfügbar',err)}
}
async function initialize(){let previous;try{db=await openDatabase();const raw=await dbGet();previous=raw?.appVersion;
  try{data=raw?migrate(raw):createInitial()}catch(formatError){appNode.innerHTML=`<div class="panel" style="margin-top:32px"><h2>Gespeicherte Daten brauchen eine neuere App-Version</h2><p class="helper" style="margin-top:12px">${esc(formatError.message)} Die Daten werden nicht überschrieben.</p></div>`;return;}
  if(!raw)await dbPut(data)}catch(err){
  console.warn('IndexedDB nicht verfügbar',err);
  try{storageMethod='localstorage';const raw=JSON.parse(localStorage.getItem('gymtracker-state'));previous=raw?.appVersion;data=raw?migrate(raw):createInitial();if(!raw)localStorage.setItem('gymtracker-state',JSON.stringify(data));}
  catch(e){storageMethod='memory';data=createInitial();console.error('Keine persistente Speicherung verfügbar',e);}
}
  await updateArchive();ensureWeightBaseline();save();lastSaved=storageMethod!=='memory';selectedExercise=Object.keys(data.exercises)[0]||'';render();ticker=setInterval(updateTimer,1000);
  showReleaseNews(previous);
  flushIslandRewards();if(storageMethod==='memory')toast('Achtung: Dein Browser erlaubt hier kein dauerhaftes Speichern.');
  if(!window.Capacitor?.isNativePlatform()&&'serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(console.warn);
}
function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2900);}
function pageHead(title,sub='',action=''){return `<header class="page-head"><div class="head-left"><button class="icon-btn" data-action="home" aria-label="Zurück zum Hauptmenü">${ic('arrow-left')}</button><div style="min-width:0"><div class="head-title">${esc(title)}</div>${sub?`<div class="subhead">${esc(sub)}</div>`:''}</div></div>${action}</header>`}
function panelTitle(name,right=''){return `<div class="section-title"><h2>${name}</h2>${right}</div>`}
function render(){
  const draft=appNode.querySelector('#groceries input')?.value;
  const marketScroll=appNode.querySelector(".market")?.scrollTop;
  appNode.innerHTML=dayloPage();
  const groceryInput=draft&&appNode.querySelector('#groceries input');
  if(groceryInput)groceryInput.value=draft;
  checkReminders();paintCompanion();
  if(marketScroll&&screen==="market")appNode.querySelector(".market").scrollTop=marketScroll;
  renderModal();updateTimer();updateSaveStatus();refreshDailyChecks();
}
const dayloTrail=[];
function go(next,back=false){
  if(screen!==next)scrollMemory.set(viewKey(),window.scrollY);
  if(!back&&next!==screen){
    if(next==='today')dayloTrail.length=0;
    else {
      dayloTrail.push({screen,chosenDay,noteId,activeFolder,noteTrash,editingNote,sharing,scroll:window.scrollY});
      if(dayloTrail.length>40)dayloTrail.shift();
    }
  }
  if(next!=='notes'){editingNote=false;sharing=false}
  if(next==='today'&&!back){chosenDay='';weekOffset=0}
  if(next!=='today'&&history.state?.gymPage==='home')history.pushState({gymPage:'sub'},'');
  const previousScreen=screen;
  screen=next;modal=null;window.scrollTo(0,0);render();
  if(previousScreen!==next&&(previousScreen==='market'||next==='market'))syncMarketLock();
  if(!back&&previousScreen!==next){
    window.scrollTo(0,scrollMemory.get(viewKey())||0);
    if(next==='training')resumeExercise();
  }
}
function dayloBack(fromHistory=false){
  if(!data)return;
  const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);
  if(dialog)return dialog.close();
  if(modal){modal=null;return renderModal()}
  const menu=document.querySelector('.nmenu[open]');
  if(menu){menu.open=false;return}
  if(islandFrame.style.display==='block'){
    if(!fromHistory&&history.state?.gymPage==='island')return history.back();
    islandSend({kind:'island-hide'});islandFrame.style.display='none';return refreshDailyChecks();
  }
  if(screen==='market'){
    if(!fromHistory&&history.state?.gymPage==='market')return history.back();
    return switchMarket(false);
  }
  if(screen==='lists'&&(searching||noteTrash||activeFolder)){searching=false;noteTrash=false;activeFolder='';render();return}
  if(screen==='lists'&&currentList){currentList='';render();return}
  if(screen==='notes'){
    if(sharing){sharing=false;hiddenParts.clear();return render()}
    if(editingNote&&currentNote())return switchNoteMode(false);
    if(currentNote())return openNote();
    const form=document.querySelector('#new-trip');
    if(form&&!form.hidden){form.hidden=true;return}
    if(searching){searching=false;return render()}
    if(activeFolder||noteTrash){activeFolder='';noteTrash=false;return render()}
  }
  if(screen==='today'){
    if(chosenDay||weekOffset){chosenDay='';weekOffset=0;render()}
    return;
  }
  let previous=dayloTrail.pop();
  while(previous?.screen==='training'&&!data.activeSession)previous=dayloTrail.pop();
  if(!previous)return go('today');
  chosenDay=previous.chosenDay;
  if(previous.screen==='notes'){
    ({noteId,activeFolder,noteTrash,editingNote,sharing}=previous);
    if(currentNote()?.deleted)noteId='';
  }
  go(previous.screen,true);
  window.scrollTo(0,previous.scroll);
}
function homeHTML(){
  const current=data.activeSession;
  const allComplete=data.sessions.filter(s=>s.status==='completed');
  const body=latestBody();
  return `<h1>Gym</h1>
   ${current?`<button class="active-alert" style="width:100%;text-align:left" data-action="navigate" data-screen="training"><div><strong>Training fortsetzen</strong><div><span>${esc(data.plans[current.planId]?.name||'Training')} · <span data-live-time>00:00</span></span></div></div>${ic('chevron-right')}</button>`:''}
   ${current?'':`<section><div class="plan-pills">${Object.values(data.plans).map(p=>`<button class="plan-pill" data-action="start" data-plan="${esc(p.id)}">${esc(p.name)}${p.id==='full'?' starten':''}</button>`).join('')}</div></section>`}
   ${panelTitle('Deine Übersicht',gymStreak())}
   <div class="home-grid">
      ${homeTile('stats','chart','Statistiken','Gewichte & Bestleistungen')}
      ${homeTile('calendar','calendar','Kalender',`${allComplete.length} Trainings dokumentiert`)}
      ${homeTile('body','scale','Körpergewicht',body?`${fmt(body.weight)} kg · Verlauf & Ziel`:'Verlauf & Zielgewicht')}
      ${homeTile('plans','edit','Pläne bearbeiten','Übungen & Alternativen')}
   </div>
   ${dailyChecks()}
   <div class="footer-note">${ic('check','sm')} <span data-save-status>Lokale Speicherung</span> · Offlinefähig<br>Version ${APP_VERSION}</div>`;
}
function homeTile(next,icon,title,sub){return `<button class="tile" data-action="navigate" data-screen="${next}">${ic(icon,'lg')}<strong>${esc(title)}</strong><span>${esc(sub)}</span></button>`}
function latestBody(){return data.bodyEntries.length?data.bodyEntries.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]:null;}
function sortedSessions(){return data.sessions.filter(s=>s.status==='completed').slice().sort((a,b)=>b.startTime-a.startTime)}
function sessionDuration(s){const till=s.endTime||Date.now();return Math.max(0,Math.floor((till-s.startTime-(s.pausedMs||0)-(s.pauseStartedAt?Math.max(0,till-s.pauseStartedAt):0))/1000));}
function updateTimer(){const s=data?.activeSession;if(!s)return;const seconds=sessionDuration(s);document.querySelectorAll('[data-live-time]').forEach(x=>x.textContent=timeFmt(seconds));}
function lastExerciseEntry(exId){for(const s of sortedSessions())for(const entry of (s.entries||[])){if(entry.completed&&entry.exerciseId===exId)return {...entry,sessionStart:s.startTime}}return null;}
function latestAltChoice(item,planId){for(const s of sortedSessions()){if(s.planId!==planId)continue;const e=s.entries.find(e=>e.itemId===item.id&&item.exerciseIds.includes(e.exerciseId)&&e.completed);if(e)return e.exerciseId}return item.exerciseIds[0]}
function freshSessionEntry(item,planId){const exerciseId=latestAltChoice(item,planId),last=lastExerciseEntry(exerciseId);return {itemId:item.id,exerciseId,weight:last&&last.weight!==null&&last.weight!==''?String(last.weight):'',reps:Array(item.sets).fill(''),drop:false,completed:false,upOverride:null,drafts:{}};}
function startSession(planId){if(data.activeSession){toast('Du hast bereits ein laufendes Training.');go('training');return}const p=data.plans[planId];if(!p)return;data.activeSession={id:uid(),planId,startTime:Date.now(),pausedMs:0,pauseStartedAt:null,itemsSnapshot:structuredClone(p.items),entries:p.items.map(it=>freshSessionEntry(it,planId))};save();go('training');}
function trainingHTML(){const s=data.activeSession;if(!s)return `${pageHead('Training')}<div class="empty">Kein Training aktiv.</div><button class="btn full" data-action="home">Zum Hauptmenü</button>`;
 const p=data.plans[s.planId];return `${pageHead(p?.name||'Training','Laufende Session',`<div class="timer" data-live-time>00:00</div>`)}
  <div class="session-meta"><span class="badge green">${s.pauseStartedAt?'Pausiert':'Läuft'}</span><div style="margin-left:auto"><button class="btn secondary sm" data-action="pause">${ic(s.pauseStartedAt?'play':'pause','sm')} ${s.pauseStartedAt?'Weiter':'Pause'}</button></div></div>
  <div class="panel row" style="margin-bottom:10px">${ic('scale')}<input id="session-weight" class="field grow" inputmode="decimal" placeholder="Körpergewicht (kg)" value="${esc(data.bodyEntries.find(e=>e.date===today())?.weight??'')}"><button class="btn sm" data-action="session-weight">Speichern</button></div>
  ${s.entries.map((entry,i)=>trainingExerciseHTML(entry,(s.itemsSnapshot||p?.items||[]).find(it=>it.id===entry.itemId),i)).join('')}
  <button class="btn secondary full" data-action="session-add">+ Übung hinzufügen</button>
  <div class="session-actions"><button class="btn plain sm" data-action="reset-done">${ic('refresh','sm')} Haken zurücksetzen</button><span class="muted tiny" data-save-status>Lokale Speicherung</span></div>
  <div class="sticky-actions"><button class="btn" data-action="finish">${ic('check','sm')} Session beenden</button><button class="btn secondary" data-action="cancel-session" aria-label="Session verwerfen">${ic('trash','sm')}</button></div>`;
}
function trainingExerciseHTML(entry,item,index){if(!item)return '';const folded=foldedExercise(entry,index);if(folded)return folded;const ex=data.exercises[entry.exerciseId]||{name:'Unbekannte Übung'};
 const previous=lastExerciseEntry(entry.exerciseId);
 const lastReps=previous?.reps||[];
 const allAtMax=entry.reps.length===item.sets&&entry.reps.every(r=>String(r).trim()!==''&&num(r)!==null&&num(r)>=item.max);
 const up=!!entry.upOverride;
 const select=item.exerciseIds.length>1?`<div class="alternative-wrap"><select class="alternative-select" data-role="alt" data-index="${index}" aria-label="Alternative Übung wählen">${item.exerciseIds.map(id=>`<option value="${esc(id)}" ${id===entry.exerciseId?'selected':''}>${esc(data.exercises[id]?.name||id)}</option>`).join('')}</select></div>`:`<button class="exercise-name session-ex-name" data-action="session-replace" data-index="${index}">${esc(ex.name)} ↔</button>`;
 return `<div class="exercise-card ${entry.completed?'is-done':''}"><div class="exercise-card-top">
   <input type="checkbox" class="done-box" data-role="done" data-index="${index}" ${entry.completed?'checked':''} aria-label="${esc(ex.name)} erledigt">
   <div class="exercise-name-wrap">${select}${item.exerciseIds.length>1?`<button class="session-ex-name" data-action="session-replace" data-index="${index}">↔</button>`:''}<div class="exercise-target">${item.sets} × ${item.min}–${item.max} Wdh.</div></div>
   <input class="weight-field" type="text" inputmode="decimal" data-role="weight" data-index="${index}" value="${esc(entry.weight)}" placeholder="–" aria-label="${esc(ex.name)} Gewicht in Kilogramm"><span class="unit">kg</span>
   <button class="up-btn ${up?'active':previous?.recommendNext?'recommended':''}" data-action="up" data-index="${index}" aria-label="Steigerung ${up?'abwählen':'markieren'}" title="Für nächstes Training mehr Gewicht vorsehen">${ic('arrow-up','sm')}</button>
 </div><div class="exercise-card-bottom"><span class="rep-label">Wdh.</span>${entry.reps.map((r,j)=>`<input class="rep-input" type="text" inputmode="numeric" data-role="rep" data-index="${index}" data-set="${j}" value="${esc(r)}" placeholder="${esc(lastReps[j]??'–')}" aria-label="Satz ${j+1} Wiederholungen">`).join('')}
   <button class="drop-btn ${entry.drop?'active':''} ${previous?.drop?'previous':''}" data-action="drop" data-index="${index}" title="${previous?.drop?'Letztes Mal mit Dropsatz. ':''}Dropsatz heute markieren">Drop</button>${entry.upOverride?`<small class="reward-xp">+10 🪙 +10 XP</small>`:''}</div></div>`;
}
function storeDraft(entry){entry.drafts??={};entry.drafts[entry.exerciseId]={weight:entry.weight,reps:entry.reps.slice(),drop:entry.drop,completed:entry.completed,upOverride:entry.upOverride,upBefore:entry.upBefore}}
function switchAlternative(index,nextId){const s=data.activeSession,entry=s.entries[index],item=(s.itemsSnapshot||data.plans[s.planId].items).find(it=>it.id===entry.itemId);if(!item?.exerciseIds.includes(nextId))return;
 storeDraft(entry);const old=entry.drafts?.[nextId],last=lastExerciseEntry(nextId);entry.exerciseId=nextId;Object.assign(entry,old||{weight:last?.weight===null||last?.weight===undefined?'':String(last.weight),reps:Array(item.sets).fill(''),drop:false,completed:false,upOverride:null,upBefore:undefined});save();render();}
async function finishSession(){const s=data.activeSession;if(!s)return;if(!s.entries.some(e=>e.completed)){toast('Markiere zuerst mindestens eine abgeschlossene Übung.');return}
 const p=data.plans[s.planId];const finishedAt=Date.now(),pausedMs=(s.pausedMs||0)+(s.pauseStartedAt?finishedAt-s.pauseStartedAt:0);
 const result={id:s.id,planId:s.planId,planName:p?.name||'Training',startTime:s.startTime,endTime:finishedAt,pausedMs,durationSec:Math.max(0,Math.floor((finishedAt-s.startTime-pausedMs)/1000)),status:'completed',entries:s.entries.map(e=>{const item=(s.itemsSnapshot||p?.items||[]).find(it=>it.id===e.itemId);const weight=e.weight===''?null:num(e.weight);const cleanReps=e.reps.map(r=>r===''?null:num(r));const auto=!!item&&cleanReps.length===item.sets&&cleanReps.every(n=>n!==null&&n>=item.max);return {itemId:e.itemId,exerciseId:e.exerciseId,exerciseName:data.exercises[e.exerciseId]?.name||'Übung',weight,reps:cleanReps,drop:!!e.drop,completed:!!e.completed,sets:item?.sets||e.reps.length,min:item?.min||8,max:item?.max||10,recommendNext:e.upOverride===null?auto:!!e.upOverride,progressBonus:!!e.upOverride&&!!e.completed}})};
 const ups=new Set(result.entries.filter(e=>e.progressBonus).map(e=>e.exerciseId)).size,drop=+result.entries.some(e=>e.completed&&e.drop),mult=streakMultiplier(dateKey(finishedAt)),baseCoins=200+ups*10+drop*20,baseXP=baseCoins,coins=Math.round(baseCoins*mult),xp=Math.round(baseXP*mult);result.reward={version:2,ups,drop,mult,coins,xp,bonusCoins:coins-baseCoins,bonusXP:xp-baseXP,weightCoins:s.weightCoins||0,weightXP:s.weightXP||0};result.strengthChange=sessionChange(result);data.sessions.push(result);data.activeSession=null;await persist();queueIslandReward(result.id,{type:'gym',coins,xp,day:dateKey(finishedAt)});detailSessionId=result.id;go('detail');toast('Stark! Training gespeichert. 💪');}
function miniSession(s){const done=s.entries.filter(e=>e.completed).length;return `<button class="panel history-link" data-action="view-session" data-id="${esc(s.id)}"><div class="row between"><div><strong>${esc(s.planName||data.plans[s.planId]?.name||'Training')}</strong><div class="subhead">${dateTime(s.startTime)} · ${done} Übungen · ${timeFmt(s.durationSec||0)}</div></div>${ic('chevron-right')}</div></button>`}
function plansHTML(){const p=data.plans[selectedPlan]||Object.values(data.plans)[0];if(!p)return pageHead('Pläne bearbeiten');
 return `${pageHead('Pläne bearbeiten','Übungen individuell zusammenstellen')}
 <div class="segmented">${Object.values(data.plans).map(x=>`<button class="${x.id===p.id?'active':''}" data-action="select-plan" data-plan="${esc(x.id)}">${esc(x.name==='Ganzkörper'?'GK':x.name)}</button>`).join('')}</div>
 ${panelTitle(esc(p.name),`<button class="linklike" data-action="open-add">+ Übung hinzufügen</button>`)}
 <section class="panel" style="padding:7px 12px">${p.items.length?p.items.map((it,i)=>{const names=it.exerciseIds.map(id=>data.exercises[id]?.name||'Unbekannt');return `<div class="list-row" style="min-height:58px"><span class="muted">${ic('grip','sm')}</span><div class="list-main"><strong>${esc(names[0])}</strong>${names.length>1?`<div class="sub">oder ${esc(names.slice(1).join(' / '))}</div>`:`<div class="sub">${it.sets} × ${it.min}–${it.max} Wdh.</div>`}</div><button class="icon-btn tiny" data-action="move-item" data-dir="-1" data-index="${i}" aria-label="Nach oben" ${i===0?'disabled':''}>${ic('arrow-up','sm')}</button><button class="icon-btn tiny" data-action="edit-item" data-id="${esc(it.id)}" aria-label="Bearbeiten">${ic('edit','sm')}</button><button class="icon-btn tiny red" data-action="remove-item" data-id="${esc(it.id)}" aria-label="Aus Plan entfernen">${ic('trash','sm')}</button></div>`}).join(''):`<div class="empty">Dieser Plan hat noch keine Übungen.</div>`}</section>
 <button class="btn secondary full" style="margin-top:12px" data-action="open-add">${ic('plus','sm')} Übung hinzufügen</button>
 ${panelTitle('Übungsbibliothek',`<span class="muted tiny">${Object.values(data.exercises).filter(e=>!e.archived).length} Übungen</span>`)}
 <section class="panel" style="padding:6px 12px">${Object.values(data.exercises).filter(e=>!e.archived).sort((a,b)=>a.name.localeCompare(b.name,'de')).map(e=>`<div class="list-row"><div class="list-main"><strong>${esc(e.name)}</strong></div><button class="icon-btn tiny" data-action="rename-exercise" data-exercise="${esc(e.id)}" aria-label="Umbenennen">${ic('edit','sm')}</button><button class="icon-btn tiny red" data-action="archive-exercise" data-exercise="${esc(e.id)}" aria-label="Archivieren">${ic('trash','sm')}</button></div>`).join('')}</section>
 ${Object.values(data.exercises).some(e=>e.archived)?`<details class="panel" style="margin-top:12px"><summary class="small" style="cursor:pointer">Archivierte Übungen anzeigen</summary>${Object.values(data.exercises).filter(e=>e.archived).map(e=>`<div class="list-row"><span class="grow small">${esc(e.name)}</span><button class="btn secondary sm" data-action="restore-exercise" data-exercise="${esc(e.id)}">Wiederherstellen</button></div>`).join('')}</details>`:''}
 <div class="callout" style="margin-top:12px">${ic('info','sm')} <span>Umbenennungen gelten in allen Plänen. Beim Entfernen aus einem Plan bleiben frühere Trainingswerte und Diagramme erhalten. Mit den Pfeilen änderst du die Reihenfolge.</span></div>`;
}
function renderModal(){if(!modal){modalRoot.innerHTML='';return}
 if(modal.type==='duration'){const s=data.sessions.find(x=>x.id===modal.id);if(!s){modal=null;return renderModal()}modalRoot.innerHTML=`<div class="dialog-cover" data-action="close-modal-background"><section class="dialog-panel"><div class="dialog-head"><h2>Trainingsdauer bearbeiten</h2><button class="icon-btn" data-action="close-modal">×</button></div><label class="label" for="duration-min">Dauer in Minuten</label><input id="duration-min" class="field" type="number" min="1" max="1440" step="1" value="${Math.max(1,Math.round((s.durationSec||0)/60))}"><p class="subhead">Nur die dokumentierte Dauer und Zeitstatistik ändern sich. Belohnungen bleiben unverändert.</p><button class="btn full" data-action="save-duration">Speichern</button></section></div>`;return}
 if(modal.type==='session-exercise'){modalRoot.innerHTML=`<div class="dialog-cover" data-action="close-modal-background"><section class="dialog-panel"><div class="dialog-head"><h2>${modal.index===null?'Übung hinzufügen':'Übung austauschen'}</h2><button class="icon-btn" data-action="close-modal">×</button></div><label class="label">Vorhandene Übung</label><select class="field" id="session-existing"><option value="">Auswählen</option>${Object.values(data.exercises).filter(e=>!e.archived).sort((a,b)=>a.name.localeCompare(b.name)).map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select><label class="label">Oder neue Übung</label><input id="session-new" class="field" maxlength="70" placeholder="Name"><label class="row" style="margin:14px 0"><input type="checkbox" id="session-permanent"> Dauerhaft im Plan übernehmen</label><button class="btn full" data-action="session-apply">Übernehmen</button>${modal.index!==null?'<button class="btn secondary full" data-action="session-remove">Übung entfernen</button>':''}</section></div>`;return}
 let content='',title='';
 if(modal.type==='add'){
   title='Übung hinzufügen';const all=Object.values(data.exercises).filter(e=>!e.archived).sort((a,b)=>a.name.localeCompare(b.name,'de'));
   content=`<div class="field-group"><label class="label">Vorhandene Übung auswählen</label><select class="field" id="modal-existing"><option value="">Übung wählen …</option>${all.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></div>
    <button class="btn full" style="margin-top:12px" data-action="add-existing">${ic('plus','sm')} Zum Plan hinzufügen</button><div class="line"></div>
    <div class="field-group"><label class="label">Oder neue Übung anlegen</label><input class="field" id="modal-new-ex" placeholder="z. B. Latzug" maxlength="70"></div>
    <button class="btn secondary full" style="margin-top:12px" data-action="add-new">Neue Übung erstellen und hinzufügen</button>`;
 }else if(modal.type==='edit-item'){
   const p=data.plans[selectedPlan],it=p.items.find(i=>i.id===modal.id);if(!it){modal=null;return renderModal()}
   title='Übung im Plan';const alternatives=it.exerciseIds.map(id=>`<div class="row between" style="margin-top:7px"><span class="small">${esc(data.exercises[id]?.name||id)}</span>${it.exerciseIds.length>1?`<button class="icon-btn tiny red" data-action="remove-alt" data-exercise="${esc(id)}">${ic('trash','sm')}</button>`:''}</div>`).join('');
   const available=Object.values(data.exercises).filter(e=>!e.archived&&!it.exerciseIds.includes(e.id));
   content=`<div class="field-grid three"><div><label class="label">Sätze</label><input id="modal-sets" class="field" type="number" min="1" max="10" value="${it.sets}"></div><div><label class="label">Wdh. min.</label><input id="modal-min" class="field" type="number" min="1" max="99" value="${it.min}"></div><div><label class="label">Wdh. max.</label><input id="modal-max" class="field" type="number" min="1" max="99" value="${it.max}"></div></div><button class="btn full" style="margin-top:12px" data-action="save-item">Einstellungen speichern</button><div class="line"></div>
     <strong class="small">Alternative Übungen</strong><div class="helper" style="margin-top:5px">Im Training wählst du genau eine dieser Übungen aus.</div>${alternatives}
     <div class="row" style="margin-top:13px"><select class="field compact grow" id="modal-alt"><option value="">Alternative auswählen …</option>${available.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select><button class="btn secondary sm" data-action="add-alt">${ic('plus','sm')}</button></div>`;
 }else if(modal.type==='rename'){
   title='Übung umbenennen';const e=data.exercises[modal.id];content=`<label class="label">Neuer Name</label><input class="field" maxlength="70" id="modal-name" value="${esc(e?.name||'')}"><button class="btn full" style="margin-top:13px" data-action="save-rename">Speichern</button>`;
 }
 modalRoot.innerHTML=`<div class="dialog-cover" data-action="close-modal-background"><section class="dialog-panel" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dialog-head"><h2>${esc(title)}</h2><button class="icon-btn tiny" data-action="close-modal" aria-label="Schließen">${ic('close','sm')}</button></div>${content}</section></div>`;
}
function addPlanExercise(exid){const p=data.plans[selectedPlan];if(!data.exercises[exid]||!p)return;if(p.items.some(it=>it.exerciseIds.includes(exid))){toast('Diese Übung ist in diesem Plan bereits enthalten.');return}p.items.push({id:uid(),exerciseIds:[exid],sets:3,min:8,max:10});modal=null;save();render();toast('Übung hinzugefügt.');}
function renameExercise(exid,name){name=String(name||'').trim();if(!name){toast('Bitte einen Namen eingeben.');return}if(name.length>70){toast('Der Name ist zu lang.');return}data.exercises[exid].name=name;modal=null;save();render();}
function archiveExercise(exid){const e=data.exercises[exid];if(!e)return;if(!confirm(`„${e.name}“ aus der Bibliothek und allen Plänen entfernen? Frühere Trainings bleiben gespeichert.`))return;
 e.archived=true;for(const p of Object.values(data.plans))p.items=p.items.map(it=>({...it,exerciseIds:it.exerciseIds.filter(id=>id!==exid)})).filter(it=>it.exerciseIds.length);
 save();render();toast('Übung archiviert; Trainingshistorie bleibt erhalten.');}
function exerciseStats(exid){return sortedSessions().reverse().flatMap(s=>s.entries.filter(e=>e.completed&&e.exerciseId===exid&&num(e.weight)!==null&&num(e.weight)>=0).map(e=>({...e,date:dateKey(s.startTime),timestamp:s.startTime,weight:Number(e.weight),sessionId:s.id})));}
function strengthScore(e){const r=Math.max(0,...(e.reps||[]).map(Number));return e.weight>0&&r>0&&r<=15?e.weight*(1+r/30):null}
function plateauHint(id){const rows=exerciseStats(id).slice(-5);if(rows.length!==5||!rows.every(r=>r.weight===rows[0].weight&&r.reps.length===rows[0].reps.length))return '';const totals=rows.map(r=>r.reps.reduce((a,b)=>a+(Number(b)||0),0));return Math.max(...totals.slice(1))<=totals[0]?'Plateau möglich: Technik, Erholung und Wiederholungen prüfen.':''}
function strengthSummary(){let history=[],factor=1,points=[];for(const s of sortedSessions().reverse()){let change=sessionChange(s,history);if(change!==null)factor*=1+change/100;points.push({date:dateKey(s.startTime),value:(factor-1)*100});history.push(s)}return points.length?`<section class="panel"><h2>Kraftentwicklung · ${fmt((factor-1)*100)} %</h2>${lineChart(points,{unit:'%'})}<p class="subhead">Verkettete relative Änderungen je Training. Jede Einheit vergleicht dieselben Übungen mit ihrer jeweils letzten dokumentierten Einheit. Kein direkt gemessener Kraftzuwachs. Einzelvergleiche findest du im Kalender.</p></section>`:''}
function statsHTML(){const all=Object.values(data.exercises).filter(e=>!e.archived||exerciseStats(e.id).length).sort((a,b)=>a.name.localeCompare(b.name,'de'));
 if(!all.some(e=>e.id===selectedExercise))selectedExercise=all[0]?.id||'';
 let records=exerciseStats(selectedExercise);const now=Date.now(),days=statsPeriod==='1m'?31:statsPeriod==='3m'?93:statsPeriod==='6m'?186:Infinity;records=records.filter(r=>now-r.timestamp<=days*86400000);
 const latest=records.at(-1),earliest=records[0];const best=records.length?Math.max(...records.map(e=>e.weight)):null;
 const delta=latest&&earliest?latest.weight-earliest.weight:null;
 const completed=data.sessions.filter(s=>s.status==='completed');
 return `${pageHead('Statistiken','Deine Entwicklung in Kilogramm')}
  <div class="stat-hero"><div class="stat-card"><div class="caption">Trainings gesamt</div><div class="value">${completed.length}</div></div><div class="stat-card"><div class="caption">Trainingszeit</div><div class="value">${fmt(completed.reduce((s,x)=>s+(x.durationSec||0),0)/3600,1)} <span class="small">Std.</span></div></div></div>
  <div class="panel row between"><span>Ø Trainingsdauer</span><strong>${timeFmt(completed.length?completed.reduce((s,x)=>s+(x.durationSec||0),0)/completed.length:0)}</strong></div>${strengthSummary()}${panelTitle('Übungsfortschritt')}<p class="helper">${esc(plateauHint(selectedExercise))}</p>
  <section class="panel"><label class="label" for="stat-exercise">Übung</label><select class="field" id="stat-exercise" data-role="stat-exercise">${all.map(e=>`<option value="${esc(e.id)}" ${e.id===selectedExercise?'selected':''}>${esc(e.name)}</option>`).join('')}</select>
    <div class="segmented" style="margin-top:12px">${[['1m','1 Monat'],['3m','3 Monate'],['6m','6 Monate'],['all','Gesamt']].map(([id,name])=>`<button class="${statsPeriod===id?'active':''}" data-action="stats-period" data-period="${id}">${name}</button>`).join('')}</div>
    ${records.length?`<div class="stat-hero" style="margin-top:12px"><div class="stat-card"><div class="caption">Letztes Gewicht</div><div class="value">${fmt(latest.weight)} <span class="small">kg</span></div></div><div class="stat-card"><div class="caption">Entwicklung</div><div class="value" style="color:${delta>0?'#65e1a4':'inherit'}">${delta>0?'+':''}${fmt(delta)} <span class="small">kg</span></div></div></div>
      ${lineChart(records.map(r=>({date:r.date,value:r.weight,label:`${fmt(r.weight)} kg · ${dateFmt(r.date)}`})),{unit:'kg'})}
      <div class="row between"><span class="muted tiny">${records.length} absolvierte Einträge</span><span class="muted tiny">Bestwert ${fmt(best)} kg</span></div>`:
      `<div class="empty" style="margin-top:12px">Noch keine abgeschlossenen Sätze mit Gewicht für diese Übung. Nach dem Training erscheint hier deine Kurve.</div>`}
  </section><div class="callout" style="margin-top:12px">${ic('info','sm')} <span>Upper, Lower und Ganzkörper verwenden dieselbe Übungshistorie. Alternative Übungen werden getrennt ausgewertet. Dropsätze zählen nicht in den Gewichtsverlauf.</span></div>`;
}
function lineChart(points,{unit='kg',pred=null,goal=null}={}){
  if(!points.length)return '<div class="empty">Noch keine Messwerte.</div>';
  // Numeric SVG coordinates, dates represented as real timestamps (not equidistant exercise indices).
  const real=points.map(p=>({...p,t:new Date(p.date+'T12:00:00').getTime()})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.value)).sort((a,b)=>a.t-b.t);
  if(!real.length)return '<div class="empty">Noch keine gültigen Messwerte.</div>';
  const values=real.map(p=>p.value),allDates=real.map(p=>p.t);
  if(pred&&pred.value!==null&&Number.isFinite(pred.value)){values.push(pred.value);allDates.push(new Date(pred.date+'T12:00:00').getTime());}
  if(Number.isFinite(goal))values.push(goal);
  let low=Math.min(...values),high=Math.max(...values),range=high-low;
  const padY=Math.max(1,range*.16);low=unit==='%'?low-padY:Math.max(0,low-padY);high=high+padY;
  let minT=Math.min(...allDates),maxT=Math.max(...allDates);if(minT===maxT){minT-=86400000;maxT+=86400000;}
  const W=355,H=193,L=39,R=9,T=15,B=31;
  const x=t=>L+(t-minT)/(maxT-minT)*(W-L-R),y=v=>T+(high-v)/(high-low)*(H-T-B);
  const pt=p=>`${x(p.t).toFixed(2)},${y(p.value).toFixed(2)}`;
  const yTicks=Array.from({length:4},(_,i)=>low+(high-low)*(i/3));
  const line=real.map((p,i)=>`${i===0?'M':'L'}${pt(p)}`).join(' ');
  const plotDots=real.map(p=>`<circle class="plot-dot" cx="${x(p.t)}" cy="${y(p.value)}" r="3.8"><title>${esc(p.label||`${fmt(p.value)} ${unit} am ${dateFmt(p.date)}`)}</title></circle>`).join('');
  const first=real[0],last=real.at(-1),predPath=pred&&pred.value!==null&&Number.isFinite(pred.value)?`<path class="pred-line" d="M${pt(last)} L${x(new Date(pred.date+'T12:00:00').getTime()).toFixed(2)},${y(pred.value).toFixed(2)}"/>`:'';
  const goalPath=Number.isFinite(goal)?`<line class="goal-line" x1="${L}" y1="${y(goal)}" x2="${W-R}" y2="${y(goal)}"/>`:'';
  return `<div class="chart-shell"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlaufsdiagramm mit ${real.length} Messpunkten in ${unit}">
  ${yTicks.map(v=>`<line class="gridline" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L-6}" y="${y(v)+3}" text-anchor="end">${fmt(v)}</text>`).join('')}
  ${goalPath}<path class="plot-line" d="${line}"/>${predPath}${plotDots}
  <text class="axis" x="${L}" y="${H-7}">${shortDate(first.date)}</text><text class="axis" x="${W-R}" y="${H-7}" text-anchor="end">${pred?shortDate(pred.date):shortDate(last.date)}</text></svg>
  <div class="legend"><span><i class="legend-dot"></i>${unit==='%'?'Kraftentwicklung':'Gemessen'}</span>${predPath?`<span><i class="legend-dot green"></i>Prognose</span>`:''}${goalPath?`<span><i class="legend-dot yellow"></i>Ziel</span>`:''}</div></div>`;
}
function calendarHTML(){const year=currentMonth.getFullYear(),month=currentMonth.getMonth();const title=currentMonth.toLocaleDateString('de-DE',{month:'long',year:'numeric'});
 const offset=(currentMonth.getDay()+6)%7,days=new Date(year,month+1,0).getDate();const calDates=Array.from({length:Math.ceil((offset+days)/7)*7},(_,i)=>i-offset+1);
 const grouped=new Map();for(const s of sortedSessions()){const d=dateKey(s.startTime);if(!grouped.has(d))grouped.set(d,[]);grouped.get(d).push(s)}
 const selected=selectedCalendarDay&&grouped.get(selectedCalendarDay)||[];
 return `${pageHead('Trainingskalender','Deine abgeschlossenen Sessions')}
 <section class="panel"><div class="cal-head"><button class="icon-btn tiny" data-action="month-change" data-delta="-1">${ic('arrow-left','sm')}</button><strong>${esc(title)}</strong><button class="icon-btn tiny" data-action="month-change" data-delta="1">${ic('chevron-right','sm')}</button></div>
 <div class="calendar-grid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(w=>`<div class="week-day">${w}</div>`).join('')}
 ${calDates.map(n=>{const d=n>=1&&n<=days?dateKey(new Date(year,month,n)):null;return `<button class="cal-day ${d&&grouped.has(d)?'has-session':''} ${d===selectedCalendarDay?'active':''}" ${d?`data-action="calendar-day" data-date="${d}"`:'disabled'}>${d?n:''}</button>`}).join('')}</div><div class="helper" style="margin-top:12px">Grün markierte Tage enthalten ein Training. Tippe auf ein Datum für Details.</div></section>
 ${selectedCalendarDay?`${panelTitle(dateFmt(selectedCalendarDay),`<span class="muted tiny">${selected.length} Trainings</span>`)}${selected.length?selected.map(miniSession).join(''):'<div class="empty">An diesem Tag wurde kein Training gespeichert.</div>'}`:''}
 ${panelTitle('Alle Trainings',`<span class="muted tiny">${sortedSessions().length} insgesamt</span>`)}
 ${sortedSessions().length?`<div class="table-list">${sortedSessions().map(s=>`<div class="list-row">${ic('history','sm')}<div class="list-main"><button class="history-link" data-action="view-session" data-id="${esc(s.id)}"><strong>${esc(s.planName||data.plans[s.planId]?.name||'Training')}</strong><div class="sub">${dateTime(s.startTime)} · ${timeFmt(s.durationSec||0)}</div></button></div>${ic('chevron-right','sm')}</div>`).join('')}</div>`:'<div class="empty">Noch keine abgeschlossenen Trainingseinheiten.</div>'}`;
}
function detailHTML(){const s=data.sessions.find(s=>s.id===detailSessionId);if(!s)return `${pageHead('Training')}<div class="empty">Session nicht gefunden.</div>`;
 const completed=s.entries.filter(e=>e.completed);
 return `${pageHead('Trainingsübersicht','Gut gemacht! 💪')}
 <div class="panel"><div class="row between"><div><div class="kicker">ABGESCHLOSSEN</div><h2 style="margin-top:6px">${esc(s.planName||data.plans[s.planId]?.name||'Training')}</h2><div class="subhead">${dateTime(s.startTime)}</div></div><span style="color:#f6c06b">${ic('trophy','lg')}</span></div>
 <div class="stat-hero" style="margin-top:14px"><div class="stat-card"><div class="caption">Dauer</div><div class="value">${timeFmt(s.durationSec||0)}</div><button class="btn secondary sm" data-action="edit-duration" data-id="${esc(s.id)}">${ic('edit','sm')} Bearbeiten</button></div><div class="stat-card"><div class="caption">Übungen</div><div class="value">${completed.length}</div></div></div></div>
 ${s.reward?`<section class="panel"><h2>${rewardText(s.reward.coins,s.reward.xp)}</h2><button class="companion-link" onclick="showIsland(true)" hidden></button></section>`:''}
 <button class="btn full" data-action="home">Fertig</button>
 <details><summary>Details anzeigen</summary>${rewardSummary(s)}${comparisonHTML(s)}
 ${panelTitle('Deine Übungen')}
 <div class="panel">${completed.map(e=>`<div class="list-row"><div class="list-main"><strong>${esc(data.exercises[e.exerciseId]?.name||e.exerciseName||'Übung')}</strong><div class="sub">${e.reps.map(r=>r===null?'–':r).join(' / ')} Wdh. ${e.drop?'· Dropsatz':''}</div></div><strong class="small nowrap">${e.weight===null?'–':fmt(e.weight)} kg</strong></div>`).join('')||'<div class="empty">Keine Übungen eingetragen.</div>'}</div>
 </details><div class="row" style="margin-top:14px"><button class="btn secondary" data-action="navigate" data-screen="calendar">${ic('calendar','sm')} Verlauf</button><button class="btn grow" data-action="home">Zum Hauptmenü</button></div>`;
}
let weightDraft={date:today(),weight:'',editId:null};
function bodyTrend(entries){
  const buckets=new Map();for(const e of entries){const d=new Date(e.date+'T12:00:00'),dow=(d.getDay()+6)%7;d.setDate(d.getDate()-dow);const key=dateKey(d),a=buckets.get(key)||[];a.push(Number(e.weight));buckets.set(key,a)}
  const weekly=[...buckets].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,arr])=>({t:new Date(date+'T12:00:00').getTime()/86400000/7,v:arr.reduce((s,v)=>s+v,0)/arr.length}));
  if(weekly.length<3||weekly.at(-1).t-weekly[0].t<3)return null;
  const xMean=weekly.reduce((s,p)=>s+p.t,0)/weekly.length,yMean=weekly.reduce((s,p)=>s+p.v,0)/weekly.length;
  const den=weekly.reduce((s,p)=>s+(p.t-xMean)**2,0),slope=weekly.reduce((s,p)=>s+(p.t-xMean)*(p.v-yMean),0)/den;
  return slope>0.02&&slope<=1.5?slope:null;
}
function bodyHTML(){const entries=data.bodyEntries.slice().sort((a,b)=>a.date.localeCompare(b.date));const latest=entries.at(-1)||null;
 const start=num(data.goal.startWeight)??(entries[0]?.weight??null),target=num(data.goal.targetWeight),current=latest?.weight??null;
 const planned=num(data.goal.plannedWeeklyGain)||.25;
 const trend=null,rate=planned;
 const valid=current!==null&&target!==null&&target>0&&rate>0;
 const remaining=valid?target-current:null;
 const weeks=valid?Math.max(0,remaining/rate):null;
 const expectedDate=weeks!==null&&weeks<520?dateKey(new Date(new Date(latest.date+'T12:00:00').getTime()+Math.ceil(weeks*7)*86400000)):null;
 const progress=start!==null&&current!==null&&target!==null&&target!==start?Math.max(0,Math.min(100,100*(current-start)/(target-start))):0;
 const projected=expectedDate&&weeks>0&&target>current?{date:expectedDate,value:target}:null;
 return `${pageHead('Körpergewicht','Verlauf & Zielprognose')}
 <section class="panel"><div class="row between"><div><div class="muted small">Zuletzt gemessen</div><div style="font-size:31px;font-weight:850;letter-spacing:-1px;margin-top:4px">${current===null?'–':fmt(current)} <span style="font-size:15px;color:#aebed2">kg</span></div><div class="subhead">${latest?dateFmt(latest.date):'Noch kein Gewicht gespeichert'}</div></div><div style="color:#a4cafa">${ic('scale','lg')}</div></div>
 <div class="line"></div><div class="field-grid three"><div class="field-group"><label class="label">Start (kg)</label><input class="field compact" data-role="goal" data-key="startWeight" inputmode="decimal" placeholder="${entries[0]?fmt(entries[0].weight):'–'}" value="${esc(data.goal.startWeight)}"></div><div class="field-group"><label class="label">Ziel (kg)</label><input class="field compact" data-role="goal" data-key="targetWeight" inputmode="decimal" placeholder="z. B. 75" value="${esc(data.goal.targetWeight)}"></div><div class="field-group"><label class="label">kg/Woche</label><input class="field compact" data-role="goal" data-key="plannedWeeklyGain" inputmode="decimal" value="${esc(data.goal.plannedWeeklyGain)}"></div></div>
 ${start!==null&&current!==null&&target!==null?`<div style="margin-top:15px"><div class="row between"><span class="muted tiny">Fortschritt zum Ziel</span><strong class="small">${fmt(progress,0)} %</strong></div><div class="goals-track"><div class="goals-fill" style="width:${progress}%"></div></div><div class="row between" style="margin-top:7px"><span class="muted tiny">${fmt(current-start)} kg seit Start</span><span class="muted tiny">${fmt(Math.max(0,target-current))} kg übrig</span></div></div>`:''}</section>
 <div class="section-title"><h2>Gewichtsverlauf</h2><span class="muted tiny">Messwerte + Prognose</span></div>
 ${entries.length?lineChart(entries.map(e=>({date:e.date,value:Number(e.weight)})),{unit:'kg',pred:projected,goal:target}):'<div class="empty">Trage deine bisherigen Gewichte mit Datum ein. Danach erscheint hier dein Verlauf.</div>'}
 <div class="panel" style="margin-top:12px">${valid?`<div class="row between"><div><div class="muted tiny">Voraussichtlich am Ziel</div><div style="font-size:20px;font-weight:800;margin-top:5px">${remaining<=0?'Ziel erreicht':weeks>=520?'Mehr als 10 Jahre':dateFmt(expectedDate)}</div></div>${ic('target','lg')}</div><p class="helper" style="margin-top:8px">${remaining<=0?'Dein zuletzt gemessenes Gewicht liegt auf oder über dem Ziel.':`Ca. ${fmt(weeks,0)} Wochen ab letzter Messung. ${trend?'Basierend auf dem geglätteten Trend deiner bisherigen Wochenwerte.':'Basierend auf deiner eingestellten Zunahme pro Woche.'} Schätzung, keine Garantie.`}</p>`:`<div class="muted small">Lege ein Ziel fest und füge mindestens einen Messwert hinzu, um die Prognose zu sehen.</div>`}
 ${trend?`<div class="line"></div><div class="row between"><span class="muted small">Bisheriger Trend</span><strong style="color:#79dfae">+${fmt(trend,2)} kg/Woche</strong></div><p class="helper" style="margin-top:5px">Berechnet aus den Wochenmittelwerten; tägliche Schwankungen werden reduziert.</p>`:''}</div>
 ${weightGoalHTML()}
 ${panelTitle(weightDraft.editId?'Messwert bearbeiten':'Gewicht eintragen',`<span class="muted tiny">Auch rückwirkend</span>`)}
 <section class="panel"><div class="field-grid"><div class="field-group"><label class="label" for="body-date">Datum</label><input class="field" type="date" id="body-date" max="${today()}" data-role="body-date" value="${esc(weightDraft.date)}"></div><div class="field-group"><label class="label" for="body-weight">Gewicht (kg)</label><input class="field" type="text" inputmode="decimal" id="body-weight" placeholder="z. B. 66,5" data-role="body-weight" value="${esc(weightDraft.weight)}"></div></div>
 <div class="row" style="margin-top:12px"><button class="btn grow" data-action="save-body">${ic(weightDraft.editId?'check':'plus','sm')} ${weightDraft.editId?'Änderung speichern':'Gewicht speichern'}</button>${weightDraft.editId?`<button class="btn secondary" data-action="cancel-body-edit">Abbrechen</button>`:''}</div><p class="helper" style="margin-top:9px">Keine Pflicht zur regelmäßigen Eingabe. Die Messungen sind unabhängig von deinen Trainings.</p></section>
 ${panelTitle('Bisherige Einträge',`<span class="muted tiny">${entries.length} Messungen</span>`)}
 <section class="panel" style="padding:6px 12px">${entries.length?entries.slice().reverse().map(e=>`<div class="list-row"><div class="list-main"><strong>${dateFmt(e.date)}</strong></div><strong style="font-size:13px">${fmt(e.weight)} kg</strong><button class="icon-btn tiny" data-action="edit-body" data-id="${esc(e.id)}" aria-label="Eintrag bearbeiten">${ic('edit','sm')}</button><button class="icon-btn tiny red" data-action="delete-body" data-id="${esc(e.id)}" aria-label="Eintrag löschen">${ic('trash','sm')}</button></div>`).join(''):'<div class="empty">Noch keine Gewichtseinträge.</div>'}</section>`;
}
function settingsHTML(){return `${pageHead('Einstellungen','Daylo')}
 <div class="settings-groups">
 <details open><summary>Alltag & Darstellung</summary>
 ${taskSettings()}
 <section class="panel"><label>Darstellung<select id="theme" class="field">
 ${Object.entries({auto:'Automatisch · System',light:'Hell',dark:'Dunkel'}).map(([v,label])=>`<option value="${v}" ${data.daylo.theme===v?'selected':''}>${label}</option>`).join('')}
 </select></label></section>
 </details><details><summary>Datensicherung & Import</summary>
 ${localBackupsPanel()}
 <section class="panel"><div class="row" style="margin-bottom:9px">${ic('download')}<h2>Backup erstellen</h2></div><p class="helper">Exportiert Training, Insel und alle Daylo-Bereiche als unverschlüsselte JSON-Datei. Bewahre sie sicher auf.</p>
 <button class="btn full" data-action="export" style="margin-top:14px">${ic('download','sm')} Backup herunterladen</button>
 <div class="muted tiny" style="margin-top:9px">Letzter Export: ${data.lastBackupAt?dateTime(new Date(data.lastBackupAt).getTime()):'Noch keines'}</div></section>
 <section class="panel"><div class="row" style="margin-bottom:9px">${ic('upload')}<h2>Backup wiederherstellen</h2></div><p class="helper">Beim Import werden deine derzeitigen Daten durch die Daten aus der Backup-Datei ersetzt. Die App prüft zuerst das Dateiformat und fragt vor dem Überschreiben nach.</p>
 <button class="btn secondary full" style="margin-top:14px" data-action="import">${ic('upload','sm')} Backup-Datei auswählen</button>
 <input type="file" accept="application/json,.json" id="backup-file" style="display:none"></section>
 </details>
 ${newsSettings()}
 <details><summary>App-Version & Updates</summary>
 ${updatePanel()}
 <section class="panel"><div class="row between"><span class="muted small">Speicherort</span><strong class="small">${storageMethod==='indexeddb'?'IndexedDB (Gerät)':storageMethod==='localstorage'?'Lokaler Browserspeicher':'Nur temporär!'}</strong></div><div class="line"></div><div class="row between"><span class="muted small">Speicherstatus</span><strong class="small" data-save-status>${lastSaved?'Lokal gespeichert':'Speichert …'}</strong></div><div class="line"></div><div class="row between"><span class="muted small">App-Version</span><strong class="small">${APP_VERSION}</strong></div><div class="line"></div><div class="row between"><span class="muted small">Datenformat</span><strong class="small">v${SCHEMA_VERSION}</strong></div></section>
 </details></div><div class="footer-note">Alle Daten bleiben auf deinem Gerät.<br>Kein Benutzerkonto, kein Cloud-Zugriff.</div>`;
}
const islandKeys=["gymV06Scollection","gymV06Tshop","gymV06Ueconomy","gym-island-pending"];
function islandBackup(){return Object.fromEntries(islandKeys.map(k=>[k,JSON.parse(localStorage.getItem(k)||"null")]));}
async function exportBackup(){
  try{await downloadSnapshot()}catch(e){toast(e.message||'Export fehlgeschlagen.')}
}
async function importBackup(file){
 if(!file||restoring)return;
 if(file.size>50*1024*1024){toast('Backup-Datei zu groß (max. 50 MB).');return}
 try{
   const text=await file.text(),parsed=JSON.parse(text);
   if(parsed.backupFormat!=='GymTrackerBackup'||![1,2].includes(parsed.backupVersion))throw new Error('Keine unterstützte GymTracker-Backup-Datei.');
   const imported=migrate(parsed.data);
   if(parsed.backupVersion===2){const b=parsed.island;if(!b||typeof b!=="object"||!islandKeys.every(k=>Object.hasOwn(b,k)))throw new Error("Inselsicherung fehlt.");const [c,h,e,q]=islandKeys.map(k=>b[k]);if(c!==null&&(!Array.isArray(c.members)||!Array.isArray(c.seen)||!Number.isInteger(c.next)||c.members.some(m=>!Number.isSafeInteger(m.uid)||!Number.isInteger(m.id)||!Number.isFinite(m.xp)||m.xp<0)))throw new Error("Pokémon-Daten ungültig.");if(h!==null&&(!Number.isFinite(h.coins)||h.coins<0||!Number.isInteger(h.stage)||h.stage<0||h.stage>3||!Array.isArray(h.owned)||!Array.isArray(h.active)||[...h.owned,...h.active].some(id=>!Number.isInteger(id)||id<0||id>24)))throw new Error("Inseldaten ungültig.");if(e!==null&&(!Array.isArray(e.events)||!Number.isFinite(e.xp)||e.xp<0||!e.weeks))throw new Error("Belohnungsdaten ungültig.");if(q!==null&&!Array.isArray(q))throw new Error("Belohnungswarteschlange ungültig.");}
   const summary=importSummary(parsed,imported);
   if(!confirm(`Backup vom ${dateTime(Date.parse(parsed.exportedAt)||Date.now())} importieren?\n\n${summary}\n\nDie enthaltenen Bereiche werden ersetzt. Daylo sichert vorher den aktuellen Stand auf diesem Gerät.`))return;
   restoring=true;
   clearTimeout(backupTimer);
   if(!await updateArchive('before'))throw Error('Vorheriger Stand konnte nicht gesichert werden. Import abgebrochen.');
   if(!imported.daylo)imported.daylo=structuredClone(data.daylo);
   clearTimeout(saveTimer);const before=data;currentList='';noteHistory=null;data=imported;ensureWeightBaseline();data.activeSession?.pauseStartedAt&&(data.activeSession.pauseStartedAt=Date.now());
   const ok=await persist();if(!ok){data=before;await persist();throw new Error('Der lokale Speicher konnte nicht beschrieben werden.')}
   if(parsed.backupVersion===2){const old=islandBackup();try{for(const k of islandKeys){const v=parsed.island[k];if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}}catch(err){for(const k of islandKeys){try{if(old[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(old[k]));}catch{}}data=before;await persist();throw err;}islandReady=false;companionState=null;islandFrame.src='./island.html?v=1.0.0-alpha27';}
   selectedExercise=Object.keys(data.exercises)[0]||'';weightDraft={date:today(),weight:'',editId:null};go('today');toast('Backup erfolgreich importiert.');
 }catch(e){console.error(e);toast('Import fehlgeschlagen: '+e.message);}finally{restoring=false;scheduleBackup()}
}
function fieldValue(id){return document.getElementById(id)?.value??''}
function findItem(id){return data.plans[selectedPlan]?.items.find(it=>it.id===id)}
async function handleClick(e){const t=e.target.closest('[data-action]');if(!t)return;
 const a=t.dataset.action;
 if(a==='close-modal-background'){if(e.target===t){modal=null;renderModal()}return;}
 if(a==='home'){go('home');return}
 if(a==='navigate'){
   const next=t.dataset.screen;
   if(t.closest('.dock')){
     if(next==='notes'){noteId='';activeFolder='';noteTrash=false;searching=false;editingNote=false;sharing=false;hiddenParts.clear()}
     if(next==='lists'){if(currentNote()&&!isJourney(currentNote()))data.daylo.listTab='collections';currentList='';activeFolder='';noteTrash=false;searching=false;noteId=''}
     if(t.getAttribute('aria-current')==='page'){
       while(dayloTrail.length&&dayloTrail.at(-1).screen===next)dayloTrail.pop();
       if(next==='today'){chosenDay='';weekOffset=0}
       return go(next,true);
     }
   }
   go(next);return
 }
 if(a==='start'){startSession(t.dataset.plan);return}
 if(a==='pause'){
   const s=data.activeSession;if(!s)return;
   if(s.pauseStartedAt){s.pausedMs+=Date.now()-s.pauseStartedAt;s.pauseStartedAt=null}
   else{s.pauseStartedAt=Date.now()}
   save();render();return;
 }
 if(a==='session-weight'){const w=num(fieldValue('session-weight'));if(w===null||w<=0||w>500)return toast('Ungültiges Gewicht');ensureWeightBaseline();const old=data.bodyEntries.find(e=>e.date===today());if(old)old.weight=w;else data.bodyEntries.push({id:uid(),date:today(),weight:w});recordWeightReward(w,today());save();render();return}
 if(a==='session-add'||a==='session-replace'){modal={type:'session-exercise',index:a==='session-add'?null:Number(t.dataset.index)};renderModal();return}
 if(a==='session-apply'||a==='session-remove'){const s=data.activeSession;if(!s||!modal)return;const ix=modal.index,permanent=document.getElementById('session-permanent')?.checked,p=data.plans[s.planId];s.itemsSnapshot??=structuredClone(p.items);let old=ix===null?null:s.entries[ix],item=old?s.itemsSnapshot.find(it=>it.id===old.itemId):null;if(a==='session-remove'){if(!old)return;if(old.completed&&!confirm('Abgeschlossene Übung aus dieser Session entfernen?'))return;s.entries.splice(ix,1);s.itemsSnapshot=s.itemsSnapshot.filter(it=>it.id!==old.itemId);if(permanent)p.items=p.items.filter(it=>it.id!==old.itemId)}else{let id=fieldValue('session-existing'),name=fieldValue('session-new').trim();if(name){let found=Object.values(data.exercises).find(e=>e.name.toLowerCase()===name.toLowerCase());id=found?.id||uid();if(!found)data.exercises[id]={id,name:name.slice(0,70),archived:false}}if(!id||!data.exercises[id])return toast('Übung wählen oder Namen eingeben');if(s.entries.some((e,j)=>j!==ix&&e.exerciseId===id))return toast('Übung bereits vorhanden');if(old&&old.exerciseId===id){modal=null;render();return}if(old&&old.completed&&!confirm('Abgeschlossene Übung ersetzen?'))return;let next={id:item?.id||uid(),exerciseIds:[id],sets:item?.sets||3,min:item?.min||8,max:item?.max||10};if(old){s.itemsSnapshot=s.itemsSnapshot.map(it=>it.id===next.id?next:it);s.entries[ix]=freshSessionEntry(next,s.planId);if(permanent)p.items=p.items.map(it=>it.id===next.id?structuredClone(next):it)}else{s.itemsSnapshot.push(next);s.entries.push(freshSessionEntry(next,s.planId));if(permanent)p.items.push(structuredClone(next))}}modal=null;save();render();return}
 if(a==='finish'){finishSession();return}
 if(a==='cancel-session'){if(confirm('Laufende Session wirklich verwerfen? Die bisherigen Eingaben gehen verloren.')){data.activeSession=null;save();go('home');}return}
 if(a==='reset-done'){if(!confirm('Alle Erledigt-Haken für diese Session zurücksetzen? Gewichte und Wiederholungen bleiben stehen.'))return;
   data.activeSession?.entries.forEach(ent=>{ent.completed=false;ent.upOverride=null;delete ent.upBefore;});save();render();return}
 if(a==='drop'||a==='up'){
   const s=data.activeSession,index=Number(t.dataset.index),entry=s?.entries[index];if(!entry)return;
   if(a==='drop'){entry.drop=!entry.drop;if(entry.drop&&!s.entries.some(e=>e!==entry&&e.drop))toast('+20 🪙 · +20 XP bei Abschluss');}
   else{const item=(s.itemsSnapshot||data.plans[s.planId]?.items||[]).find(it=>it.id===entry.itemId);if(!item)return;if(entry.upOverride){const old=entry.upBefore;if(old){entry.reps=old.reps;entry.completed=old.completed}entry.upOverride=false;delete entry.upBefore}else{entry.upBefore={reps:entry.reps.slice(),completed:entry.completed};entry.reps=Array(item.sets).fill(String(item.max));entry.completed=true;entry.upOverride=true;toast('+10 🪙 · +10 XP bei Abschluss')}}
   save();render();return;
 }
 if(a==='select-plan'){selectedPlan=t.dataset.plan;render();return}
 if(a==='open-add'){modal={type:'add'};renderModal();return}
 if(a==='close-modal'){modal=null;renderModal();return}
 if(a==='add-existing'){const id=fieldValue('modal-existing');if(!id)return toast('Bitte eine Übung auswählen.');addPlanExercise(id);return}
 if(a==='add-new'){
   const name=fieldValue('modal-new-ex').trim();if(!name)return toast('Bitte Übungsnamen eingeben.');
   const dupe=Object.values(data.exercises).find(ex=>!ex.archived&&ex.name.toLowerCase()===name.toLowerCase());if(dupe){toast('Übung existiert bereits – bitte oben auswählen.');return}
   const id=uid();data.exercises[id]={id,name,archived:false};addPlanExercise(id);return;
 }
 if(a==='move-item'){const p=data.plans[selectedPlan],index=Number(t.dataset.index),other=index+Number(t.dataset.dir);if(other<0||other>=p.items.length)return;[p.items[index],p.items[other]]=[p.items[other],p.items[index]];save();render();return}
 if(a==='remove-item'){const it=findItem(t.dataset.id);if(!it)return;
   if(!confirm('Übung aus diesem Trainingsplan entfernen? Die Trainingshistorie bleibt gespeichert.'))return;
   data.plans[selectedPlan].items=data.plans[selectedPlan].items.filter(i=>i.id!==t.dataset.id);save();render();return}
 if(a==='edit-item'){modal={type:'edit-item',id:t.dataset.id};renderModal();return}
 if(a==='save-item'){const it=findItem(modal?.id);if(!it)return;
   const sets=num(fieldValue('modal-sets')),min=num(fieldValue('modal-min')),max=num(fieldValue('modal-max'));
   if(!Number.isInteger(sets)||sets<1||sets>10||!Number.isInteger(min)||min<1||min>99||!Number.isInteger(max)||max<min||max>99)return toast('Bitte gültige Sätze und Wiederholungsbereiche eingeben.');
   it.sets=sets;it.min=min;it.max=max;modal=null;save();render();toast('Vorgaben gespeichert.');return;
 }
 if(a==='add-alt'){
   const it=findItem(modal?.id),id=fieldValue('modal-alt');if(!it||!id||!data.exercises[id])return toast('Wähle eine Alternative.');
   if(it.exerciseIds.includes(id))return;if(data.plans[selectedPlan].items.some(x=>x.id!==it.id&&x.exerciseIds.includes(id)))return toast('Diese Übung ist bereits separat im Plan enthalten.');
   it.exerciseIds.push(id);save();renderModal();toast('Alternative hinzugefügt.');return;
 }
 if(a==='remove-alt'){
   const it=findItem(modal?.id);if(!it||it.exerciseIds.length===1)return;
   it.exerciseIds=it.exerciseIds.filter(id=>id!==t.dataset.exercise);save();renderModal();return;
 }
 if(a==='rename-exercise'){modal={type:'rename',id:t.dataset.exercise};renderModal();return}
 if(a==='save-rename'){renameExercise(modal?.id,fieldValue('modal-name'));return}
 if(a==='archive-exercise'){archiveExercise(t.dataset.exercise);return}
 if(a==='restore-exercise'){const ex=data.exercises[t.dataset.exercise];if(ex){ex.archived=false;save();render();toast('Übung wiederhergestellt. Du kannst sie erneut zu Plänen hinzufügen.');}return}
 if(a==='stats-period'){statsPeriod=t.dataset.period;render();return}
 if(a==='month-change'){currentMonth=new Date(currentMonth.getFullYear(),currentMonth.getMonth()+Number(t.dataset.delta),1);selectedCalendarDay='';render();return}
 if(a==='calendar-day'){selectedCalendarDay=t.dataset.date;render();return}
 if(a==='edit-duration'){modal={type:'duration',id:t.dataset.id};renderModal();return}
 if(a==='save-duration'){const s=data.sessions.find(x=>x.id===modal?.id),m=Number(fieldValue('duration-min'));if(!s||!Number.isInteger(m)||m<1||m>1440)return toast('Bitte 1–1440 Minuten eingeben.');s.durationSec=m*60;modal=null;save();render();toast('Trainingsdauer korrigiert.');return}
 if(a==='view-session'){detailSessionId=t.dataset.id;go('detail');return}
 if(a==='save-body'){
   const date=fieldValue('body-date'),weight=num(fieldValue('body-weight'));
   if(!isoDate(date)||date>today())return toast('Bitte ein gültiges Datum bis heute auswählen.');
   if(weight===null||weight<=0||weight>500)return toast('Bitte ein gültiges Körpergewicht in kg eingeben.');
   ensureWeightBaseline();
   const duplicate=data.bodyEntries.find(x=>x.date===date&&x.id!==weightDraft.editId);
   if(duplicate){if(!confirm('Für dieses Datum gibt es bereits einen Eintrag. Möchtest du ihn ersetzen?'))return;
     data.bodyEntries=data.bodyEntries.filter(x=>x.id!==duplicate.id);}
   if(weightDraft.editId){const found=data.bodyEntries.find(x=>x.id===weightDraft.editId);if(found){found.date=date;found.weight=weight;}else data.bodyEntries.push({id:uid(),date,weight});}
   else data.bodyEntries.push({id:uid(),date,weight});
   recordWeightReward(weight,date);weightDraft={date:today(),weight:'',editId:null};save();render();toast('Gewicht gespeichert.');return;
 }
 if(a==='edit-body'){const x=data.bodyEntries.find(x=>x.id===t.dataset.id);if(!x)return;weightDraft={date:x.date,weight:String(x.weight).replace('.',','),editId:x.id};render();document.getElementById('body-date')?.scrollIntoView({behavior:'smooth',block:'center'});return}
 if(a==='delete-body'){
   if(!confirm('Diesen Gewichtseintrag löschen?'))return;
   const index=data.bodyEntries.findIndex(x=>x.id===t.dataset.id);
   if(index<0)return;
   const [removed]=data.bodyEntries.splice(index,1);
   undoBar('Gewicht gelöscht',()=>{
     if(!data.bodyEntries.some(x=>x.id===removed.id||x.date===removed.date))data.bodyEntries.splice(index,0,removed);
     else toast('Für diesen Tag gibt es bereits einen Eintrag.');
   });
   if(weightDraft.editId===t.dataset.id)weightDraft={date:today(),weight:'',editId:null};save();render();return;
 }
 if(a==='cancel-body-edit'){weightDraft={date:today(),weight:'',editId:null};render();return}
 if(a==='export'){exportBackup();return}
 if(a==='import'){document.getElementById('backup-file')?.click();return}
}
function handleInput(e){const el=e.target,role=el.dataset?.role;
 if(role==='weight'||role==='rep'){
  const entry=data.activeSession?.entries[Number(el.dataset.index)];if(!entry)return;
  if(role==='weight')entry.weight=el.value;
  else {entry.reps[Number(el.dataset.set)]=el.value;if(entry.upOverride){entry.upOverride=false;delete entry.upBefore}}
  save();
  // Update the arrow when all regular sets have reached the upper rep target, without rebuilding inputs.
  const box=el.closest('.exercise-card'),upButton=box?.querySelector('.up-btn');if(upButton){const item=(data.activeSession.itemsSnapshot||data.plans[data.activeSession.planId]?.items||[]).find(it=>it.id===entry.itemId);const all=item&&entry.reps.length===item.sets&&entry.reps.every(r=>String(r).trim()!==''&&num(r)!==null&&num(r)>=item.max);
   const suggested=!!entry.upOverride;upButton.classList.toggle('active',suggested);}
 } else if(role==='body-date')weightDraft.date=el.value;
 else if(role==='body-weight')weightDraft.weight=el.value;
 else if(role==='goal'){data.goal[el.dataset.key]=el.value;save()}
}
function handleChange(e){const el=e.target,role=el.dataset?.role;
 if(role==='done'){
   const entry=data.activeSession?.entries[Number(el.dataset.index)];if(!entry)return;
   if(el.checked&&!entry.reps.some(r=>num(r)!==null&&num(r)>0)){el.checked=false;toast('Bitte zuerst deine heutigen Wiederholungen eintragen.');return}
   expandedExercises.delete(entry);entry.completed=el.checked;if(!el.checked&&entry.upOverride){entry.upOverride=false;delete entry.upBefore}save();render();return;
 }
 if(role==='alt'){switchAlternative(Number(el.dataset.index),el.value);return}
 if(role==='stat-exercise'){selectedExercise=el.value;render();return}
 if(role==='goal'){
   const key=el.dataset.key,v=num(el.value);
   if(el.value.trim()!==''&&(v===null||v<=0||(key==='plannedWeeklyGain'&&v>3)||(key!=='plannedWeeklyGain'&&v>500))){toast('Bitte einen gültigen Wert in kg eingeben.');data.goal[key]='';}
   else data.goal[key]=el.value.trim()===''?'':v;
   save();render();return;
 }
 if(el.id==='backup-file'){importBackup(el.files?.[0]);el.value='';return}
}
appNode.addEventListener('click',handleClick);
appNode.addEventListener('input',handleInput);
appNode.addEventListener('change',handleChange);
modalRoot.addEventListener('click',handleClick);
window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persist();else updateTimer()});
window.addEventListener('pagehide',()=>{if(data&&saveTimer)persist()});
// Exposes a read-only snapshot for integration diagnostics; no network requests are made.
window.GymTracker={version:APP_VERSION,getSnapshot:()=>structuredClone(data),storage:()=>storageMethod};
initialize().then(()=>{startUpdateChecks();startAndroid()});

const islandFrame=document.getElementById('islandFrame');let islandReady=false;
function islandSend(m){if(islandReady)islandFrame.contentWindow.postMessage(m,location.origin)}
function showIsland(team=false){if(history.state?.gymPage!=='island')history.pushState({gymPage:'island'},'');islandFrame.style.display='block';islandSend({kind:'island-open',team})}
function islandQuick(type){if(!islandReady){toast('Insel lädt noch.');return}islandSend({kind:'island-quick',type})}
function queueIslandReward(id,payload){try{let q=JSON.parse(localStorage.getItem('gym-island-pending')||'[]');if(!q.some(x=>(typeof x==='string'?x:x.id)===id))q.push(payload?{id,...payload}:id);localStorage.setItem('gym-island-pending',JSON.stringify(q));flushIslandRewards()}catch(e){toast('Inselbelohnung konnte nicht vorgemerkt werden.')}}
function sendTrainingFacts(){if(!data?.sessions)return;let best={},facts=[];for(let s of [...data.sessions].sort((a,b)=>a.startTime-b.startTime)){if(s.status!=='completed')continue;let d=new Date(s.endTime||s.startTime),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),f={day,plan:s.planId==='lower'||/unter|lower/i.test(s.planName)?'lower':s.planId==='upper'||/ober|upper/i.test(s.planName)?'upper':'other',pr:[],weight:[],progress:[]};for(let e of s.entries||[]){if(!e.completed||e.weight==null)continue;let id=e.exerciseId,w=Number(e.weight),r=Math.max(0,...e.reps.map(Number)),score=w*(1+r/30),b=best[id];if(b){if(score>b.score)f.pr.push(id);if(w>b.w)f.weight.push(id);if(w>b.w||w===b.w&&r>b.r)f.progress.push(id);}best[id]={w:Math.max(w,b?.w||0),r:w>=(b?.w||0)?Math.max(r,w===b?.w?b.r:0):b.r,score:Math.max(score,b?.score||0)};}facts.push(f);}islandSend({kind:'island-facts',facts});}
function flushIslandRewards(){try{if(!islandReady||!data)return;sendChores();sendTaskRewards();sendTrainingFacts();const pending=JSON.parse(localStorage.getItem('gym-island-pending')||'[]'),economy=JSON.parse(localStorage.getItem('gymV06Ueconomy')||'null'),ids=new Set((economy?.events||[]).map(e=>e.sessionId));if(economy&&Array.isArray(economy.events))reconcileWeight(pending,economy.events);for(const s of sortedSessions()){if(s.reward&&!ids.has(s.id)&&!pending.some(x=>(typeof x==='string'?x:x.id)===s.id))pending.push({id:s.id,type:'gym',coins:s.reward.coins,xp:s.reward.xp,day:dateKey(s.endTime||s.startTime)})}localStorage.setItem('gym-island-pending',JSON.stringify(pending));for(const x of pending)islandSend(typeof x==='string'?{kind:'island-gym',id:x}:{kind:'island-credit',...x})}catch(e){}}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==islandFrame.contentWindow)return;let m=e.data||{};if(m.kind==='daylo-companion'){companionState=m;paintCompanion();return}if(m.kind==='island-state'){refreshDailyChecks()}if(m.kind==='daily-undone'){refreshDailyChecks();toast(m.message)}if(m.kind==='island-close'){if(history.state?.gymPage==='island')history.back();else islandFrame.style.display='none';}if(m.kind==='island-ack'&&m.accepted){
 if(String(m.id).startsWith('task-')){confirmTaskReward(m.id);return}
 if(String(m.id).startsWith('house-')){confirmChore(m.id);return}
 if(/^weight-[0-9]+$/.test(m.id)&&weightPaid(weightLog().find(e=>e.sessionId===m.id))){
  toast(m.id.slice(7)+' kg · 50 Münzen und 40 XP gutgeschrieben')
  const node=document.querySelector('[data-weight-slot]')
  if(node)node.innerHTML=weightReceipt()
 }
 let q=JSON.parse(localStorage.getItem('gym-island-pending')||'[]');localStorage.setItem('gym-island-pending',JSON.stringify(q.filter(x=>(typeof x==='string'?x:x.id)!==m.id)))}});
islandFrame.addEventListener('load',()=>{islandReady=true;scheduleBackup();islandSend({kind:'island-state-request'});flushIslandRewards()});

history.replaceState({gymPage:'home'},'');
window.addEventListener('popstate',()=>{
  dayloBack(true);
  if(screen!=='today'&&history.state?.gymPage==='home')history.pushState({gymPage:'sub'},'');
});

let updateMessage='Automatische Prüfung beim Öffnen',updateBusy=false,lastUpdateCheck=0;
function updatePanel(){
  if(!window.Capacitor?.Plugins?.DayloExport?.checkUpdates)return '';
  return `<section class="panel"><h2>App-Updates</h2><p class="helper">Daylo ${esc(APP_VERSION)}</p>
    <p class="helper" role="status" id="update-message">${esc(updateMessage)}</p>
    <button class="btn secondary full" id="check-update" ${updateBusy?'disabled':''}>Jetzt prüfen</button></section>`;
}
function showUpdateMessage(text){
  updateMessage=text;
  const slot=document.getElementById('update-message');
  if(slot)slot.textContent=text;
  const button=document.getElementById('check-update');
  if(button)button.disabled=updateBusy;
}
async function checkDayloUpdate(manual=false){
  if(updateBusy||(!manual&&Date.now()-lastUpdateCheck<15*60*1000))return;
  updateBusy=true;
  lastUpdateCheck=Date.now();
  showUpdateMessage('Suche nach Updates …');
  let message;
  try{
    const result=await window.Capacitor.Plugins.DayloExport.checkUpdates();
    message=result.message;
  }catch{
    lastUpdateCheck=0;
    message='Prüfung fehlgeschlagen. Die aktuelle Version bleibt aktiv.';
  }
  updateBusy=false;
  showUpdateMessage(message);
}
function startUpdateChecks(){
  const updater=window.Capacitor?.Plugins?.DayloExport;
  if(!updater?.checkUpdates)return;
  document.addEventListener('click',e=>{if(e.target.id==='check-update')checkDayloUpdate(true)});
  function confirm(e){
    if(e.origin!==location.origin||e.source!==islandFrame.contentWindow||e.data?.kind!=='island-state')return;
    window.removeEventListener('message',confirm);
    if(document.querySelector('.dock')&&storageMethod!=='memory')updater.ready().catch(()=>{});
  }
  window.addEventListener('message',confirm);
  islandSend({kind:'island-state-request'});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDayloUpdate()});
  window.addEventListener('online',()=>checkDayloUpdate());
  checkDayloUpdate();
}

// Keep ISO values and the native picker, display German wall time in the form.
function formatPicker(input){
  const [day,time]=input.value.split('T');
  const label=input.type==='time'?(day||'––:––'):day?dateFmt(day)+(time?' · '+time.slice(0,5):''):'TT.MM.JJJJ';
  const dated=day&&input.type==='date'&&input.closest('.paper');
  input.parentElement.dataset.display=dated?dayAt(day).toLocaleDateString('de-DE',{weekday:'short'})+', '+label:label;
}
function decorateDates(root){
  for(const input of root.querySelectorAll('input[type=date],input[type=time],input[type=datetime-local]')){
    if(input.closest('.local-picker'))continue;
    const wrap=document.createElement('span');
    wrap.className='local-picker '+input.type;
    input.before(wrap);wrap.append(input);formatPicker(input);
    input.addEventListener('input',()=>formatPicker(input));
    input.addEventListener('change',()=>formatPicker(input));
    input.addEventListener('click',()=>{try{input.showPicker?.()}catch{}});
  }
}
new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes)
    if(node.nodeType===1)decorateDates(node);
}).observe(document.body,{childList:true,subtree:true});
decorateDates(document);
