'use strict';

const repeatLabels={none:'Einmalig',day:'Täglich',week:'Wöchentlich',month:'Monatlich'};
const homeLabels={week:'Wochenfortschritt',checks:'Apfel & Shake',house:'Haushalt'};
const taskIdPattern=/^id_[a-z0-9]+_[a-z0-9]+$/;
function validTaskOptions(s){
  const home=s.homeCards;
  return (!home||(Array.isArray(home)&&new Set(home).size===home.length&&home.every(k=>Object.hasOwn(homeLabels,k))))
    && (s.pendingTasks===undefined||(Array.isArray(s.pendingTasks)&&s.pendingTasks.every(r=>taskIdPattern.test(r?.id)&&isoDate(r.day))))
    && s.tasks.every(t=>t.list||(
      (!t.taskId||taskIdPattern.test(t.taskId))&&(!t.repeat||Object.hasOwn(repeatLabels,t.repeat))
      && (!t.remind||(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.remind)&&Number.isFinite(Date.parse(t.remind))))
      && (!t.anchor||(Number.isInteger(t.anchor)&&t.anchor>=1&&t.anchor<=31))));
}

function taskFields(t){
  return `<label>Wiederholen<select class="field" name="repeat">
    ${Object.entries(repeatLabels).map(([v,label])=>`<option value="${v}" ${t.repeat===v?'selected':''}>${label}</option>`).join('')}
    </select></label>${field('Erinnerung','remind',t.remind,'type="datetime-local"')}
    <small>Erinnerungen erscheinen in Daylo. Systemmeldungen kannst du in den Einstellungen aktivieren.</small>`;
}
function taskFromForm(t,f){
  const row={...t,...f,title:f.title.trim(),priority:Number(f.priority||0)};
  if(!row.title)return false;
  if(t.list)return row;
  row.taskId ||= uid();
  if(t.remind!==row.remind){delete row.dismissed;delete row.notified}
  if((t.due||t.plan)!==(row.due||row.plan)||t.repeat!==row.repeat)delete row.anchor;
  delete row.generated;
  return row;
}
function nextOccurrence(t,day){
  const base=t.due||t.plan||day;
  const anchor=t.anchor||Number(base.slice(-2));
  let next;
  if(t.repeat==='month'){
    const date=dayAt(base);
    date.setDate(1);
    const now=dayAt(day);
    const distance=(now.getFullYear()-date.getFullYear())*12+now.getMonth()-date.getMonth();
    date.setMonth(date.getMonth()+Math.max(1,distance));
    do{
      const end=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
      next=dateKey(new Date(date.getFullYear(),date.getMonth(),Math.min(anchor,end),12));
      date.setMonth(date.getMonth()+1);
    }while(next<=day);
  }else{
    const step=t.repeat==='week'?7:1;
    const elapsed=(Date.parse(day)-Date.parse(base))/86400000;
    next=dateKey(dayAt(base,Math.max(1,Math.floor(elapsed/step)+1)*step));
  }
  const shift=(Date.parse(next)-Date.parse(base))/86400000;
  const move=value=>dateKey(dayAt(value,shift));
  return {title:t.title,category:t.category||'',priority:t.priority,repeat:t.repeat,anchor,
    due:t.due?next:'',plan:t.plan?move(t.plan):t.due?'':next,
    remind:t.remind?move(t.remind.slice(0,10))+t.remind.slice(10):'',
    taskId:uid(),generated:true};
}

let taskBusy=false;
async function toggleTask(i,checked,day=today(),redraw=true){
  const state=data.daylo,t=state.tasks[i];
  if(t.list){t.done=checked?today():'';save();render();return}
  if(taskBusy){render();return}
  taskBusy=true;
  const prior=structuredClone(t);
  let added,removed,position,receipt;
  try{
    t.taskId ||= uid();
    if(t.done)t.rewarded=true; // Legacy completions don't create retroactive payouts.
    t.done=checked?day:'';
    if(checked){
      if(!t.rewarded){
        t.rewarded=true;
        receipt={id:t.taskId,day};
        (state.pendingTasks??=[]).push(receipt);
      }
      if(t.repeat&&t.repeat!=='none'&&!t.successor){
        added=nextOccurrence(t,day);
        state.tasks.push(added);
        t.successor=added.taskId;
      }
    }else if(t.successor){
      position=state.tasks.findIndex(x=>x.taskId===t.successor);
      const child=state.tasks[position];
      if(child?.generated&&!child.done&&!child.rewarded){
        [removed]=state.tasks.splice(position,1);
        delete t.successor;
      }
    }
    if(!await persist()){
      if(added)state.tasks.splice(state.tasks.indexOf(added),1);
      if(removed)state.tasks.splice(position,0,removed);
      if(receipt)state.pendingTasks=state.pendingTasks.filter(r=>r!==receipt);
      state.tasks[i]=prior;
      toast('Aufgabe konnte nicht gespeichert werden.');
      return false;
    }
    if(receipt)sendTaskRewards();
    return true;
  }finally{taskBusy=false;if(redraw)render()}
}
function sendTaskRewards(){
  for(const r of data.daylo?.pendingTasks||[]){
    islandSend({kind:'island-credit',id:'task-'+r.id,type:'task',day:r.day,coins:2,xp:2});
  }
}
function confirmTaskReward(id){
  const state=data?.daylo;
  if(!state?.pendingTasks?.some(r=>'task-'+r.id===id))return;
  state.pendingTasks=state.pendingTasks.filter(r=>'task-'+r.id!==id);
  save();showBalance();toast('+2 Coins · +2 XP');
}

function editHome(){
  const initial=data.daylo.homeCards||Object.keys(homeLabels);
  const order=[...initial,...Object.keys(homeLabels).filter(k=>!initial.includes(k))].filter(k=>k!=='house');
  const dialog=sheet('Home anpassen','<div class="route"></div><small>Aktiviere Karten und verschiebe sie mit den Pfeilen. Aufgaben bleiben sichtbar.</small>',f=>{
    data.daylo.homeCards=order.filter(k=>f[k]);
  });
  const list=dialog.querySelector('.route');
  function draw(selected){
    list.innerHTML=order.map((k,i)=>`<div><span><label><input type="checkbox" name="${k}" ${selected.includes(k)?'checked':''}> ${homeLabels[k]}</label></span>
      <button type="button" aria-label="${homeLabels[k]} nach oben" data-step="-1" ${i?'':'disabled'}>↑</button>
      <button type="button" aria-label="${homeLabels[k]} nach unten" data-step="1" ${i===order.length-1?'disabled':''}>↓</button></div>`).join('');
  }
  list.onclick=e=>{
    if(!e.target.dataset.step)return;
    const i=[...list.children].indexOf(e.target.parentNode),j=i+Number(e.target.dataset.step);
    [order[i],order[j]]=[order[j],order[i]];
    draw([...new FormData(dialog.querySelector('form')).keys()]);
  };
  draw(initial);
}
function homeCards(key,weekly,finished,summary){
  const cards={
    week:weekly.length?`<div class="weekly"><small>Woche · ${finished} von ${weekly.length}</small>
      <progress aria-label="Wochenfortschritt" max="${weekly.length}" value="${finished}"></progress></div>`:'',
    checks:key===today()?dailyChecks():'',
    house:summary
  };
  return (data.daylo.homeCards||Object.keys(homeLabels)).map(k=>cards[k]).join('');
}

function systemAlerts(){
  if(window.Capacitor?.Plugins?.AndroidTools)return nativeEnabled&&localStorage.getItem('daylo-alerts')==='on';
  return 'Notification' in window&&'serviceWorker' in navigator&&
    Notification.permission==='granted'&&localStorage.getItem('daylo-alerts')==='on';
}
function taskSettings(){
  return `<section class="panel task-prefs">
    <button data-do="customize">Home anpassen ${ic('chevron-right','sm')}</button>
    <button data-do="household">Haushalt ${ic('chevron-right','sm')}</button>
    <button data-do="alerts">Systemmeldungen <strong>${systemAlerts()?'An':'Aus'}</strong></button>
    <small>${androidTools()?'Android erinnert dich auch bei geschlossener App. Energiesparen kann Meldungen verzögern.':'Erinnerungen benötigen eine aktive App.'} Verpasste Hinweise siehst du beim Öffnen.</small>
  </section>`;
}
async function toggleAlerts(){
  if(androidTools()){
    if(systemAlerts())localStorage.removeItem('daylo-alerts');
    else if((await androidTools().enable()).allowed)localStorage.setItem('daylo-alerts','on');
    else return toast('Bitte Benachrichtigungen in Android erlauben.');
    await syncAndroid();render();return;
  }
  if(systemAlerts())localStorage.removeItem('daylo-alerts');
  else{
    if(!('Notification' in window&&'serviceWorker' in navigator)){
      toast('Dieser Browser unterstützt keine Systemmeldungen.');return;
    }
    try{
      if(await Notification.requestPermission()!=='granted'){
        toast('Systemmeldungen sind im Browser nicht erlaubt.');return;
      }
      localStorage.setItem('daylo-alerts','on');
    }catch{toast('Systemmeldungen sind nicht verfügbar.');return}
  }
  render();
}
let checkingAlerts=false;
async function checkReminders(){
  if(!data?.daylo)return;
  const reminders=data.daylo.tasks.filter(t=>!t.list&&!t.done&&t.remind&&!t.dismissed&&t.remind<=berlinClock())
    .sort((a,b)=>a.remind.localeCompare(b.remind));
  const box=document.getElementById('task-alerts');
  if(box){
    const html=reminders.map(t=>{
      const i=data.daylo.tasks.indexOf(t);
      return `<div class="task-alert"><button data-do="task" data-index="${i}"><small>Erinnerung · ${shortDate(t.remind.slice(0,10))} ${t.remind.slice(11)}</small>${esc(t.title)}</button>
        <button data-do="dismiss" data-index="${i}" aria-label="Erinnerung schließen">×</button></div>`;
    }).join('');
    if(box.dataset.last!==html){box.innerHTML=html;box.dataset.last=html}
  }
  if(window.Capacitor?.Plugins?.AndroidTools||checkingAlerts||!reminders.length||!systemAlerts())return;
  checkingAlerts=true;
  try{
    const registration=await navigator.serviceWorker.getRegistration();
    if(!registration?.active)return;
    for(const t of reminders){
      if(t.notified||t.done||t.dismissed||!data.daylo.tasks.includes(t))continue;
      await registration.showNotification('Daylo · Erinnerung',{body:t.title,tag:'daylo-'+t.taskId,icon:'./daylo.svg'});
      t.notified=true;save();
    }
  }catch{ /* The reminder remains visible inside Daylo. */ }
  finally{checkingAlerts=false}
}
setInterval(checkReminders,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkReminders()});
