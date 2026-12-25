'use strict';

const chores={
  room:{label:'Zimmer aufräumen',reward:30},
  bath:{label:'Bad putzen',reward:40},
  trash:{label:'Müll rausgebracht',reward:3}
};
function household(){
  return data.daylo.household??={
    room:{interval:7,last:''},bath:{interval:7,last:''},
    trash:{last:'',count:0},pending:[]
  };
}
function validHousehold(h){
  if(h===undefined)return true;
  return ['room','bath','trash'].every(k=>h?.[k]&&(h[k].last===''||isoDate(h[k].last)))
    && ['room','bath'].every(k=>Number.isInteger(h[k].interval)&&h[k].interval>=1&&h[k].interval<=365)
    && Number.isSafeInteger(h.trash.count)&&h.trash.count>=0
    && Array.isArray(h.pending)&&h.pending.every(r=>r&&Object.hasOwn(chores,r.key)&&isoDate(r.day)
      && (r.key!=='trash'||(Number.isSafeInteger(r.count)&&r.count>0)));
}
function choreId(r){
  return `house-${r.key}-${r.day}${r.key==='trash'?'-'+r.count:''}`;
}
// Use calendar days, including the 23- and 25-hour days at DST changes.
function choreStatus({last,interval},day){
  if(!last)return {percent:0,due:'',text:'Noch nicht erfasst'};
  const elapsed=Math.max(0,(Date.parse(day)-Date.parse(last))/86400000);
  const left=interval-elapsed;
  const percent=Math.max(0,Math.round(100*left/interval));
  const due=dateKey(dayAt(last,interval));
  const text=left<0?`${-left} ${left===-1?'Tag':'Tage'} überfällig`:
    left===0?'Heute fällig':left===1?'Morgen fällig':`In ${left} Tagen`;
  return {percent,due,text};
}
function cleanBar(key,day){
  const job=household()[key];
  const {percent}=choreStatus(job,day);
  return `<div class="clean-meter"><progress aria-label="${key==='room'?'Zimmer':'Bad'}" value="${percent}" max="100"></progress><span>${job.last?percent+' %':'–'}</span></div>`;
}
function choresForDay(day){
  const h=household();
  return ['room','bath'].map(key=>({key,done:h[key].last===day,...choreStatus(h[key],day)}))
    .filter(x=>x.done||(x.due&&x.due<=day)).sort((a,b)=>a.due.localeCompare(b.due));
}
function householdSummary(day,entries){
  const due=entries.filter(x=>!x.done);
  return `<button class="house-summary" data-do="household">
    ${ic('home')}<span><strong>Haushalt</strong><small>Zimmer</small></span>
    ${cleanBar('room',day)}${ic('chevron-right')}
    ${due.map(x=>`<small class="due-house">${chores[x.key].label} · ${x.text}</small>`).join('')}
  </button>`;
}
function choreCard(key,day){
  const job=household()[key],goal=chores[key];
  const {due,text}=choreStatus(job,day);
  const done=job.last===day;
  return `<section class="chore">
    <div class="row between"><h2>${goal.label}</h2>
      <button class="interval" data-do="interval" data-list="${key}" aria-label="Intervall für ${goal.label} ändern">
        ${job.interval===1?'Täglich':'Alle '+job.interval+' Tage'} ${ic('settings','sm')}</button></div>
    ${cleanBar(key,day)}
    <small>${text}${due?' · '+shortDate(due):''}</small>
    <button class="clean-action" data-do="clean" data-list="${key}" ${done?'disabled':''}>
      <span>${ic('check','sm')} ${done?'Heute erledigt':due>day?'Vorzeitig erledigen':'Erledigt'}</span>
      <span>+${goal.reward} 🪙 · ${goal.reward} XP</span></button>
  </section>`;
}
function householdPage(){
  const day=today(),h=household();
  return `<main class="daily household">
    <div class="row"><button data-do="house-back" aria-label="Zurück zu Home">${ic('arrow-left')}</button><h1>Haushalt</h1></div>
    <h3>Persönlich</h3>${choreCard('room',day)}
    <h3>WG</h3>${choreCard('bath',day)}
    <button class="clean-action trash" data-do="clean" data-list="trash">
      <span>${ic('trash','sm')} Müll rausgebracht</span><span>+3 🪙 · 3 XP</span></button>
    ${h.trash.last===day?`<small>Heute ${h.trash.count}× rausgebracht</small>`:''}
    ${h.pending.length?'<p role="status">Inselgutschrift ausstehend</p>':''}
  </main>`;
}
function changeInterval(key){
  const job=household()[key];
  sheet(chores[key].label,field('Intervall in Tagen','days',job.interval,'type="number" min="1" max="365" required')+
    '<small>Die Frist beginnt mit der letzten Erledigung.</small>',f=>{job.interval=Number(f.days)});
}

let savingChore=false,trashTap=-Infinity;
async function completeChore(key){
  if(savingChore||!Object.hasOwn(chores,key))return;
  const h=household(),day=today(),job=h[key],trash=key==='trash';
  if(trash?performance.now()-trashTap<1000:job.last===day)return;
  savingChore=true;
  const previous={...job};
  if(trash){
    trashTap=performance.now();
    job.count=job.last===day?job.count+1:1;
  }
  job.last=day;
  const receipt={key,day,count:job.count||0};
  h.pending.push(receipt);
  try {
    if(!await persist()){
      Object.assign(job,previous);
      h.pending=h.pending.filter(r=>r!==receipt);
      toast('Nicht gespeichert. Bitte lokalen Speicher prüfen.');
      return;
    }
    if(screen==='household'||screen==='today')render();
    flushIslandRewards();
  } finally {savingChore=false}
}
// Keep each receipt in the same snapshot as the chore until the island confirms it.
function sendChores(){
  for(const r of data.daylo?.household?.pending||[]){
    const amount=chores[r.key].reward;
    islandSend({kind:'island-credit',type:'household',id:choreId(r),day:r.day,coins:amount,xp:amount});
  }
}
function confirmChore(id){
  const h=data?.daylo?.household;
  const r=h?.pending.find(x=>choreId(x)===id);
  if(!r)return;
  h.pending=h.pending.filter(x=>choreId(x)!==id);
  save();
  showBalance();
  if(screen==='household'){
    if(!h.pending.length)document.querySelector('.household [role=status]')?.remove();
    const amount=chores[r.key].reward;
    toast(`+${amount} Coins · +${amount} XP`);
  }
}
