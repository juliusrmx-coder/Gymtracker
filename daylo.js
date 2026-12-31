'use strict';

const tabs = [
  ['today','home','Home'], ['lists','checks','Listen'], ['notes','compass','Reisen'],
  ['home','dumbbell','Gym'], ['more','grid','Mehr']
];
let chosenDay = '',weekOffset=0;
let currentList = '';
const expandedExercises = new WeakSet();
const systemTheme = matchMedia('(prefers-color-scheme: dark)');

function initialDaylo() {
  return {version:1, theme:'auto', tasks:[], recipes:[], shifts:[], lists:['Einkauf']};
}

function validateDaylo(state) {
  const valid = state?.version === 1 && (state.locked===undefined||validLocks(state.locked)) && validNotes(state) && validMarket(state.market) && validHousehold(state.household) && ['auto','light','dark'].includes(state.theme)
    && Array.isArray(state.lists) && state.lists.every(v=>typeof v==='string')
    && state.lists.includes('Einkauf')
    && Array.isArray(state.tasks) && state.tasks.every(t=>typeof t?.title==='string'
      && (!t.due || isoDate(t.due)) && (!t.plan || isoDate(t.plan))
      && (!t.list || state.lists.includes(t.list)) && [0,1,2].includes(t.priority))
    && validTaskOptions(state)
    && Array.isArray(state.recipes) && state.recipes.every(validRecipe)
    && Array.isArray(state.shifts) && state.shifts.every(s=>isoDate(s?.day) && Number.isFinite(s.hours)
      && Number.isFinite(s.rate) && s.hours>0 && s.hours<=24 && s.rate>=0);
  if (!valid) throw Error('Daylo-Daten unvollständig oder ungültig.');
  return state;
}

function applyTheme() {
  const setting = data?.daylo?.theme || 'auto';
  const dark = setting==='auto' ? systemTheme.matches : setting==='dark';
  document.documentElement.dataset.mode = dark?'dark':'light';
  document.querySelector('meta[name=theme-color]').content = dark?'#141819':'#f7f7f1';
}
systemTheme.addEventListener('change',applyTheme);

function dayloPage() {
  data.daylo ??= initialDaylo();
  applyTheme();
  if(screen==="market")return `<main class="daily market">${basket(true)}</main>`;
  const views = {notes:notesPage,more:morePage,today:todayPage,household:householdPage,lists:listsPage,recipes:recipePage,work:workPage,
    home:homeHTML,training:trainingHTML,plans:plansHTML,stats:statsHTML,
    calendar:calendarHTML,body:bodyHTML,settings:settingsHTML,detail:detailHTML};
  const active = screen==='notes'&&currentNote()&&!isJourney(currentNote())?'lists':tabs.some(([id])=>id===screen)?screen:['household','recipes','work'].includes(screen)?'more':'home';
  const links = [tabs[1],tabs[2],tabs[0],tabs[3],tabs[4]].map(([id,icon,label])=>
    `<button data-action="navigate" data-screen="${id}" ${active===id?'aria-current="page"':''}>${ic(icon)}${label}</button>`).join('');
  return `<header class="daybar"><strong>Daylo</strong><button data-do="find" aria-label="Suchen"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg></button>
    <button class="island-link" onclick="showIsland()" aria-label="Insel öffnen">
      <svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true">
        <path d="M5 24Q14 15 27 24Z" fill="#dbb36d"/>
        <path d="M15 21Q18 15 15 9M4 26q3 2 6 0t6 0t6 0t6 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
        <path fill="currentColor" d="M15 9Q9 3 4 11Q10 9 13 10Q7 11 8 17Q11 13 15 11Q20 12 22 17Q23 12 18 10Q23 9 27 12Q25 5 17 8Q18 5 22 4Q16 2 15 7Q11 2 7 5Q12 5 15 9"/>
      </svg>
    </button>
    <button onclick="showIsland()" class="balance">🪙 <span id="balance"></span></button>
    <button data-action="navigate" data-screen="settings" aria-label="Einstellungen">${ic('settings')}</button></header>
    <aside id="task-alerts" aria-live="polite"></aside>
    ${views[screen]()}${data.activeSession&&!['training','home'].includes(screen)?`<button class="running" data-action="navigate" data-screen="training">${ic('dumbbell','sm')} Training · <span data-live-time>…</span></button>`:''}<nav class="dock" aria-label="Hauptmenü">${links}</nav>`;
}

function showBalance() {
  try {
    const node = document.getElementById('balance');
    if(node) node.textContent=fmt(JSON.parse(localStorage.getItem('gymV06Tshop'))?.coins ?? 0);
  } catch { /* The existing storage indicator reports unavailable storage. */ }
}

function dayAt(key, offset=0) {
  const day = new Date(key+'T12:00:00');
  day.setDate(day.getDate()+offset);
  return day;
}

function taskRows(items, empty) {
  return `<div class="stack">${items.map(t=>{
    const i=data.daylo.tasks.indexOf(t);
    const date=t.due||t.plan;
    const now=today();
    const dueState=t.due&&!t.done?(t.due<now?'late':t.due===now?'due-now':''):'';
    const when=dueState==='due-now'?'Heute fällig':date?(dueState==='late'?'Überfällig · ':t.due?'':'Geplant ')+dateFmt(date):'';
    const secondary=[when,t.category,t.repeat&&t.repeat!=='none'&&'↻ '+repeatLabels[t.repeat],
      t.remind&&!t.dismissed&&!t.done&&'◷ '+(t.remind.slice(0,10)===date?'':dateFmt(t.remind.slice(0,10))+' ')+t.remind.slice(11)]
      .filter(Boolean).map(esc).join(' · ');
    const priority=t.priority?`<b class="priority p${t.priority}" aria-label="${t.priority===2?'Dringend':'Wichtig'}">${'!'.repeat(t.priority)}</b> `:'';
    return `<div class="task" data-row="${i}">
      <label class="task-tap"><input type="checkbox" aria-label="${esc(t.title)}" data-task="${i}" ${t.done?'checked':''}></label>
      ${t.list==='Einkauf'&&!t.done?amountButton(t,i):''}<button data-do="task" data-index="${i}">${priority}${esc(t.list==="Einkauf"&&!t.done?groceryParts(t.title).name:t.title)}
        ${secondary?`<small class="${dueState}">${secondary}</small>`:''}</button></div>`;
  }).join('') || '<p>'+empty+'</p>'}</div>`;
}

function sortedTasks() {
  return data.daylo.tasks.filter(t=>!t.list).sort((a,b)=>
    (a.due||'9999').localeCompare(b.due||'9999') || b.priority-a.priority);
}

function weekStrip(key,date,start,tasks,tripsOn){
  let hasMarkers=false;
  const week=Array.from({length:7},(_,i)=>{
    const day=dayAt(key,start+i+weekOffset*7),d=dateKey(day);
    const planned=tasks.some(t=>!t.done&&t.plan===d)||tripsOn(d).length>0;
    const due=tasks.some(t=>!t.done&&t.due===d);
    if(planned||due)hasMarkers=true;
    const label=[dateFmt(d),planned&&'Geplant',due&&'Frist'].filter(Boolean).join(', ');
    return `<button data-do="date" data-day="${d}" aria-label="${label}" aria-pressed="${d===key}" ${d===today()?'aria-current="date"':''}>
      ${day.toLocaleDateString('de-DE',{weekday:'short'}).slice(0,2)}<strong>${day.getDate()}</strong>
      <span class="week-dots">${planned?'<i></i>':''}${due?'<i class="deadline"></i>':''}</span></button>`;
  }).join('');
  return `    <div class="week-controls"><span>${date.toLocaleDateString('de-DE',{dateStyle:'long'})}</span>
      <button data-do="date" data-day="" ${key===today()&&!weekOffset?'aria-hidden="true" disabled':''}>Heute</button>
      <button data-do="week-prev" aria-label="Vorherige Woche">${ic('chevron-right','sm')}</button>
      <button data-do="week-next" aria-label="Nächste Woche">${ic('chevron-right','sm')}</button></div>
    <div class="week-window"><div class="week">${week}</div></div>
    <div class="week-key" ${hasMarkers?'':'aria-hidden="true"'}><i></i>Geplant <i class="deadline"></i>Frist</div>
`;
}
function todayPage(stripOnly=false) {
  const key=chosenDay||today();
  const date=dayAt(key);
  const start=-(date.getDay()+6)%7;
  const tasks=sortedTasks();
  const trips=(data.daylo.notes||[]).filter(n=>!n.deleted&&isJourney(n)&&n.parts.some(p=>p.day));
  const tripsOn=d=>trips.filter(n=>n.parts.some(p=>p.day===d));
  const strip=weekStrip(key,date,start,tasks,tripsOn);
  if(stripOnly)return strip;
  const weekdays=Array.from({length:7},(_,i)=>dateKey(dayAt(key,start+i)));
  const weekly=tasks.filter(t=>t.done?weekdays.includes(t.done):weekdays.includes(t.plan||t.due));
  const finished=weekly.filter(t=>t.done).length;
  const focus=tasks.filter(t=>t.done?t.done===key:t.plan===key||t.due===key||(key===today() && (t.due||t.plan) && (t.due||t.plan)<key));
  const done=focus.filter(t=>t.done);
  const open=tasks.filter(t=>!t.done&&(key===today()||focus.includes(t)));
  return `<main class="daily today-view">
    <div class="row between"><h1>${date.toLocaleDateString('de-DE',{weekday:'long'})}</h1>
      <button class="companion-link" onclick="showIsland(true)" hidden></button></div>
    <div class="week-strip">${strip}</div>
    ${tripsOn(key).map(n=>`<button class="job" data-do="trip-day" data-list="${esc(n.id)}">${ic('calendar','sm')}${esc(n.title||'Notiz')}${ic('chevron-right','sm')}</button>`).join('')}
    ${open.length?panelTitle('Aufgaben','<button data-do="instant" aria-label="Aufgabe hinzufügen">＋</button>')+taskRows(open):''}
    ${done.length?`<details><summary>${done.length} erledigt</summary>${taskRows(done)}</details>`:''}
    <div class="home-cards">${homeCards(key,weekly,finished,'')}</div>
    <button aria-label="Hinzufügen" class="fab" data-do="quick">${ic('plus')}</button>
  </main>`;
}

function taskGroups(tasks,day){
  const groups={today:[],undated:[],later:[],done:[]};
  for(const t of tasks){
    if(t.list)continue;
    if(t.done)groups.done.push(t);
    else if(!t.due&&!t.plan)groups.undated.push(t);
    else if(t.plan===day||t.due===day||(t.due||t.plan)<day)groups.today.push(t);
    else groups.later.push(t);
  }
  groups.undated.sort((a,b)=>b.priority-a.priority);
  groups.later.sort((a,b)=>(a.due||a.plan).localeCompare(b.due||b.plan));
  return groups;
}
function listsPage(){
  const s=data.daylo;
  if(currentList&&s.lists.includes(currentList)){
    const items=s.tasks.filter(t=>t.list===currentList);
    const shopping=currentList==='Einkauf';
    return `<main class="daily"><div class="list-head"><button data-do="list-back" aria-label="Alle Listen">${ic('arrow-left')}</button>
      <h1>${shopping?'Einkaufsliste':esc(currentList)}</h1>
      ${shopping?resetTools(items):`<button data-do="manage-list" aria-label="Listenoptionen">•••</button>`}</div>
      ${shopping?basket():`<button class="btn full" data-do="item">+ Eintrag hinzufügen</button>
        ${taskRows(items.filter(t=>!t.done),'Liste leer')}
        <details><summary>Abgehakt</summary>${taskRows(items.filter(t=>t.done),'Noch keine Einträge.')}</details>`}</main>`;
  }
  const tasks=s.listTab==='tasks',collections=s.listTab==='collections';
  const tabs=`<div class="list-tabs"><button data-do="lists-tab" aria-pressed="${!tasks&&!collections}">Listen</button>
    <button data-do="collections" aria-pressed="${collections}">Sammlungen</button>
    <button data-do="tasks-tab" aria-pressed="${tasks}">Aufgaben</button></div>`;
  if(collections)return collectionsPage(tabs);
  if(tasks){
    const g=taskGroups(sortedTasks(),today());
    return `<main class="daily">${tabs}
      ${firstHint('tasks','Wische nach rechts zum Abhaken oder nach links zum Bearbeiten.')}
      ${panelTitle(g.today.length?'Heute':'Aufgaben','<button data-do="task">+ Aufgabe</button>')}
      ${g.today.length?taskRows(g.today):''}
      ${g.undated.length?panelTitle('Ohne Frist')+taskRows(g.undated):''}
      ${g.later.length?panelTitle('Anstehend')+taskRows(g.later):''}
      ${g.done.length?`<details><summary>Erledigt · ${g.done.length}</summary>${taskRows(g.done)}</details>`:''}</main>`;
  }
  return `<main class="daily">${tabs}${panelTitle('Meine Listen','<button data-do="list">+ Liste</button>')}
    <div class="list-index">${s.lists.map(l=>{
      const items=s.tasks.filter(t=>t.list===l);
      return `<button data-do="select" data-list="${esc(l)}">${ic(l==='Einkauf'?'basket':'list')}
        <span>${l==='Einkauf'?'Einkaufsliste':esc(l)}<small>${items.length?items.filter(t=>!t.done).length+' offen':'Noch keine Einträge'}</small></span>
        ${ic('chevron-right','sm')}</button>`;
    }).join('')}${privateTiles('list')}</div></main>`;
}
function chooseListTab(tab){
  activeFolder='';noteTrash=false;searching=false;noteId='';
  currentList='';
  data.daylo.listTab=tab;
  save();render();window.scrollTo(0,0);
}
function optionsSheet(title,options){
  const dialog=sheet(title,options.map(([label],i)=>`<button type="button" class="option-row" data-option="${i}">${esc(label)}</button>`).join(''));
  dialog.addEventListener('click',e=>{
    const button=e.target.closest('[data-option]');
    if(!button)return;
    dialog.close();
    options[Number(button.dataset.option)][1]();
  });
}
function listNameDialog(name,copy=false){
  const s=data.daylo;
  sheet(copy?'Liste duplizieren':'Liste umbenennen',field('Name','name',copy?name+' (Kopie)':name,'required'),v=>{
    const title=v.name.trim();
    if(!title||s.lists.some(l=>(copy||l!==name)&&l.toLowerCase()===title.toLowerCase())){
      toast('Bitte einen freien Namen wählen.');return false;
    }
    const items=s.tasks.filter(t=>t.list===name);
    if(copy){
      s.lists.push(title);
      for(const item of items)s.tasks.push({title:item.title,list:title,priority:item.priority,done:''});
    }else{
      s.lists[s.lists.indexOf(name)]=title;
      for(const n of s.notes||[])if(n.packingList===name)n.packingList=title;
      for(const item of items)item.list=title;
      if(currentList===name)currentList=title;
    }
  });
}
function manageList(name){
  const s=data.daylo;
  if(!s.lists.includes(name))return;
  if(name==='Einkauf')return optionsSheet('Einkaufsliste',[
    ['Artikel hinzufügen',()=>dayAction({do:'shopping'})],['Einstellungen',editRoute]]);
  optionsSheet(name,[
    ['PIN-Schutz',()=>passwordSheet('list',name)],
    ['Umbenennen',()=>listNameDialog(name)],
    ['Duplizieren',()=>listNameDialog(name,true)],
    ['Löschen',()=>{
      const count=s.tasks.filter(t=>t.list===name).length;
      if(!confirm(`Liste „${name}“ und alle zugehörigen Einträge (${count}) löschen?`))return;
      const position=s.lists.indexOf(name);
      const deleted=s.tasks.filter(t=>t.list===name);
      undoBar('Liste gelöscht',()=>{
        if(!s.lists.includes(name))s.lists.splice(position,0,name);
        s.tasks.push(...deleted);
      });
      s.lists=s.lists.filter(l=>l!==name);
      s.tasks=s.tasks.filter(t=>t.list!==name);
      currentList='';save();render();
    }]
  ]);
}
function folderOptions(name){
  const s=data.daylo;
  function change(title){
    s.noteFolders=(s.noteFolders||[]).filter(f=>f!==name);
    if(title)s.noteFolders.push(title);
    for(const n of s.notes||[])if(n.folder===name&&!isJourney(n))n.folder=title;
    if(activeFolder===name)activeFolder=title;
    if(noteHistory?.note.folder===title)noteHistory=null;
  }
  optionsSheet(name,[
    ['Umbenennen',()=>sheet('Ordner umbenennen',field('Name','name',name,'required'),v=>{
      const title=v.name.trim();
      if(!title||foldersFor(s).some(f=>f!==name&&f.toLowerCase()===title.toLowerCase()))return false;
      change(title);
    })],
    ['Ordner löschen',()=>{
      if(!confirm(`Ordner „${name}“ löschen? Die Notizen bleiben ohne Ordner erhalten.`))return;
      const members=(s.notes||[]).filter(n=>n.folder===name&&!isJourney(n));
      change('');save();render();
      undoBar('Ordner gelöscht',()=>{
        if(!s.noteFolders.includes(name))s.noteFolders.push(name);
        for(const n of members)if(!n.folder&&!isJourney(n))n.folder=name;
      });
    }]
  ]);
}
function noteOptions(id){
  const s=data.daylo,n=s.notes.find(x=>x.id===id);
  if(!n||n.deleted)return;
  optionsSheet(noteName(n),[
    ['Bearbeiten',()=>openNote(n,true)],
    ...(!isJourney(n)?[['PIN-Schutz',()=>passwordSheet('collection',n.id)]]:[]),
    [isJourney(n)?'Zu Sammlungen verschieben':'Zu Reisen verschieben',()=>changeArea(n)],
    ['Duplizieren',()=>{
      const copy=structuredClone(n),now=Date.now();
      Object.assign(copy,{id:uid(),title:noteName(n)+' (Kopie)',created:now,updated:now,pin:false});
      s.notes.push(copy);save();render();
    }],
    ['In den Papierkorb',()=>{trashNote(n);render()}]
  ]);
}
const holdSelector='[data-do="select"],[data-do="task"][data-index],.note-card,.folder-grid [data-folder],.cookbook article,[data-do="shift"][data-index]';
function heldOptions(target){
  if(target.matches('.note-card'))return noteOptions(target.dataset.nid);
  if(target.dataset.folder)return folderOptions(target.dataset.folder);
  if(target.dataset.list)return manageList(target.dataset.list);
  const control=target.querySelector('[data-do="recipe"]')||target;
  dayAction(control.dataset);
}

function validLink(value) {
  try {return typeof value==='string' && ['https:','http:'].includes(new URL(value).protocol)}
  catch {return false}
}

// The year, month and status are display filters only, never part of a backup.
let workYear='',workMonth='',workSubmitted=false,workMetric='cents';
const shiftCents=s=>Math.round(s.hours*s.rate*100);
const shiftMoney=cents=>fmt(cents/100,2)+' €';
const shiftHours=hours=>fmt(hours,2)+' Std.';
const shiftCount=n=>n+(n===1?' Einsatz':' Einsätze');
function shiftTotal(rows){
  return rows.reduce((a,s)=>{
    a.cents+=shiftCents(s);a.hours+=s.hours;a.count++;
    return a;
  },{hours:0,cents:0,count:0});
}
function workSummary(shifts,year,month){
  const months=Array.from({length:12},(_,i)=>({
    key:year+'-'+String(i+1).padStart(2,'0'),
    name:new Date(2024,i,1).toLocaleDateString('de-DE',{month:'long'}),entries:[]
  }));
  const years=new Set([year]);
  const outside=[];
  shifts.forEach((s,index)=>{
    const y=s.day.slice(0,4);
    years.add(y);
    if(y===year)months[Number(s.day.slice(5,7))-1].entries.push({...s,index});
    else if(!s.submitted)outside.push(s);
  });
  for(const m of months){
    m.entries.sort((a,b)=>b.day.localeCompare(a.day));
    Object.assign(m,shiftTotal(m.entries));
  }
  const annual=months.flatMap(m=>m.entries);
  const selected=months.find(m=>m.key===month);
  const visible=selected?selected.entries:annual;
  const open=visible.filter(s=>!s.submitted),sent=visible.filter(s=>s.submitted);
  return {months,selected,total:shiftTotal(visible),
    years:[...years].sort().reverse(),outside,open:shiftTotal(open),sent:shiftTotal(sent)};
}
function workPage(){
  const year=workYear||today().slice(0,4);
  const stats=workSummary(data.daylo.shifts,year,workMonth);
  const {months,selected,total,open,sent,years,outside}=stats;
  if(!years.includes(today().slice(0,4)))years.unshift(today().slice(0,4));
  const peak=Math.max(1,...months.map(m=>m[workMetric]));
  const money=workMetric==='cents';
  const period=selected?selected.name+' '+year:'Gesamtjahr '+year;
  const list=months.slice().reverse().filter(m=>!selected||m===selected).map(m=>{
    const rows=m.entries.filter(s=>!!s.submitted===workSubmitted);
    if(!rows.length)return '';
    const buttons=rows.map(s=>`<button class="job shift-row" data-do="shift" data-index="${s.index}">
        <span class="shift-date">${s.day.slice(-2)}</span>
        <span class="shift-day">${dayAt(s.day).toLocaleDateString('de-DE',{weekday:'long'})}
          <small>${shiftHours(s.hours)} · ${fmt(s.rate,2)} €/Std.</small></span>
        <b>${shiftMoney(shiftCents(s))}</b>${ic('chevron-right','sm')}</button>`).join('');
    if(selected)return `<div class="shift-group">${buttons}</div>`;
    const sub=shiftTotal(rows);
    return `<details class="shift-group" ${workSubmitted?'':'open'}>
      <summary><span>${m.name} ${year}</span><small>${shiftHours(sub.hours)} · ${shiftMoney(sub.cents)}</small>${ic('chevron-down','sm')}</summary>
      ${buttons}
    </details>`;
  }).join('');
  return `<main class="daily work-page">
    <div class="work-head"><h1>Arbeit</h1>
      <button class="btn" data-do="shift" aria-label="Einsatz eintragen">${ic('plus','sm')} Einsatz</button></div>
    <section class="work-overview">
      <div class="work-controls">
        <select aria-label="Jahr" id="work-year">${years.map(y=>`<option ${y===year?'selected':''}>${y}</option>`).join('')}</select>
        <div class="work-metrics">${['cents','hours'].map(k=>`<button data-do="work-metric" data-list="${k}" aria-pressed="${workMetric===k}">${k==='cents'?'Verdienst':'Stunden'}</button>`).join('')}</div>
      </div>
      <div class="work-hero" aria-live="polite"><strong>${money?shiftMoney(total.cents):shiftHours(total.hours)}</strong>
        <small>${selected?selected.name+' · ':''}${money?shiftHours(total.hours):shiftMoney(total.cents)} · ${shiftCount(total.count)}</small></div>
      <div class="work-chart" role="group" aria-label="Monat auswählen">
        ${months.map(m=>`<button data-do="work-month" data-list="${m.key}" aria-pressed="${selected===m}" aria-label="${m.name} ${year}, ${shiftHours(m.hours)}, ${shiftMoney(m.cents)}">
          <span><i style="height:${m[workMetric]/peak*100}%" ${m[workMetric]?'':'class="zero"'}></i></span>
          <small>${m.name.slice(0,3)}</small></button>`).join('')}
      </div>
    </section>
    <div class="work-period"><h2>${period}</h2>${selected?'<button data-do="work-month">Ganzes Jahr</button>':''}</div>
    ${firstHint('work','Nach rechts wischen zum Einreichen, nach links zum Wiederöffnen.')}
    <div class="work-tabs">${[open,sent].map((t,j)=>`<button data-do="work-status" data-index="${j}" aria-pressed="${workSubmitted===!!j}">
      <span>${j?'Eingereicht':'Offen'} <em>${t.count}</em></span><b>${shiftMoney(t.cents)}</b>
      <small>${shiftHours(t.hours)}</small></button>`).join('')}</div>
    ${years.filter(y=>y!==year).map(y=>{
      const pending=outside.filter(s=>s.day.startsWith(y));
      return pending.length?`<button class="work-older" data-do="work-older" data-list="${y}">Noch offen aus ${y} · ${shiftMoney(shiftTotal(pending).cents)} ${ic('chevron-right','sm')}</button>`:'';
    }).join('')}
    ${list||`<p class="work-empty">${!total.count?'Keine Einsätze in diesem Zeitraum.':workSubmitted?'Noch keine Einsätze eingereicht.':'Alle Einsätze eingereicht.'}</p>`}
  </main>`;
}
function sheet(title, fields, onSave, onDelete) {
  const dialog=document.createElement('dialog');
  dialog.className='day-sheet';
  dialog.innerHTML=`<form><header class="row between"><h2>${esc(title)}</h2>
    <button type="button" aria-label="Schließen" data-close>${ic('close')}</button></header>
    ${fields}${onSave?'<button class="btn full">Speichern</button>':''}
    ${onDelete?'<button type="button" data-delete>Löschen</button>':''}</form>`;
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  function commit(fn) {
    if(fn()===false)return;
    dialog.close();
    save();
    render();
  }
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const values=Object.fromEntries(new FormData(e.target));
    commit(()=>onSave(values));
  };
  if(onDelete)dialog.querySelector('[data-delete]').onclick=()=>{
    if(confirm('Eintrag löschen?'))commit(onDelete);
  };
  if(onSave&&!dialog.querySelector('[autofocus]')){
    const first=dialog.querySelector('input,textarea');
    if(first&&['text','textarea','search','url'].includes(first.type)&&!first.value)first.autofocus=true;
  }
  sheetGrip(dialog);dialog.showModal();
  return dialog;
}

function field(label,name,value='',options='') {
  return `<label>${label}<input class="field" name="${name}" value="${esc(value)}" ${options}></label>`;
}

function editRecord(rows,index,title,fields,parse) {
  return sheet(title,fields,values=>{
    const row=parse(values);
    if(!row){alert('Bitte die Eingaben prüfen.');return false}
    if(rows===data.daylo.shifts&&rows.some((v,i)=>i!==index&&v.day===row.day&&v.hours===row.hours&&v.rate===row.rate)&&
      (!rows[index]||['day','hours','rate'].some(k=>rows[index][k]!==row[k]))&&!confirm('Identischer Einsatz vorhanden. Trotzdem eintragen?'))return false;
    if(rows===data.daylo.shifts){
      workYear=row.day.slice(0,4);
      if(workMonth)workMonth=row.day.slice(0,7);
      workSubmitted=row.submitted;
    }
    if(rows[index]) rows[index]=row;
    else rows.push(row);
  },rows[index]?()=>{
    const [item]=rows.splice(index,1);
    undoBar('Gelöscht',()=>rows.splice(index,0,item));
  }:null);
}

function editTask(i) {
  const rows=data.daylo.tasks;
  const t=rows[i]||{};
  const dates=field('Geplant für','plan',rows[i]?t.plan:screen==='today'?chosenDay||today():'','type="date"')
    +field('Fällig am','due',t.due,'type="date"')+field('Kategorie','category',t.category)
    +`<label>Priorität<select class="field" name="priority">${['Normal','Wichtig','Dringend'].map((v,n)=>
      `<option value="${n}" ${t.priority===n?'selected':''}>${v}</option>`).join('')}</select></label>`;
  editRecord(rows,i,t.list?'Eintrag':'Aufgabe',field('Titel','title',t.title,'required')+(t.list?'':dates+taskFields(t)),
    f=>taskFromForm(t,f));
}

function quickMenu() {
  const dialog=sheet('Hinzufügen',`<button type="button" data-do="task">Aufgabe</button>
    <button type="button" data-do="shopping">Einkaufsartikel</button>
    <button type="button" data-do="list">Neue Liste</button>`);
  dialog.addEventListener('click',e=>{
    if(e.target.dataset.do){dialog.close();dayAction(e.target.dataset)}
  });
}

function dayAction({do:action,index,day,list}) {
  const state=data.daylo;
  const i=Number(index);
  switch(action) {
    case 'restore-local': return restoreLocal(list);
    case 'customize': return editHome();
    case 'alerts': return toggleAlerts();
    case 'dismiss': state.tasks[i].dismissed=true;save();return checkReminders();
    case 'household': return go('household');
    case 'house-back': return go('today');
    case 'interval': return changeInterval(list);
    case 'clean': return completeChore(list);
    case 'quick': return quickMenu();
    case 'week-prev': return moveWeek(-1);
    case 'week-next': return moveWeek(1);
    case 'trip-day': {
      const note=state.notes?.find(n=>n.id===list&&!n.deleted);
      if(note){go('notes');activeFolder='';noteTrash=false;openNote(note,false,chosenDay||today())}
      return;
    }
    case 'find':return findAll();
    case 'instant':return instantTask();
    case 'date': weekOffset=0;chosenDay=day; return render();
    case 'clear-basket':return resetBasket(false);
    case 'restore-basket':return resetBasket(true);
    case 'share-basket':return shareBasket();
    case 'amount':return editAmount(i);
    case 'task': return state.tasks[i]?.list==='Einkauf'?editProduct(i):editTask(i);
    case 'market':
      history.pushState({gymPage:'market'},'');
      return switchMarket(true);
    case 'exit': return history.back();
    case 'finish-shop': return finishShopping();
    case 'route': return editRoute();
    case 'buy': return purchase(i);
    case 'undo': return purchase();
    case 'select': currentList=list;window.scrollTo(0,0);return render();
    case 'manage-list': return manageList(currentList);
    case 'list-back':return chooseListTab('lists');
    case 'collections': return chooseListTab('collections');
    case 'lists-tab': return chooseListTab('lists');
    case 'tasks-tab': return chooseListTab('tasks');
    case 'list':
      return sheet('Neue Liste',field('Name','name','','required'),f=>{
        const title=f.name.trim();
        if(!title||state.lists.includes(title)){alert('Bitte einen neuen Listennamen wählen.');return false}
        currentList=title;state.listTab='lists';
        state.lists.push(title);
        go('lists');
      });
    case 'shopping':
    case 'item': {
      const target=action==='shopping'?'Einkauf':currentList;
      if(!target)return;
      const prompt=target==='Einkauf'?'2 Äpfel, 1,5 l Milch, Brot':'Ein Eintrag pro Zeile';
      return sheet(target==='Einkauf'?'Artikel hinzufügen':target,`<textarea class="field" autofocus name="items" rows="4" placeholder="${prompt}" required></textarea>`,f=>{
        const items=target==='Einkauf'?splitBasket(f.items):f.items.split(/\n/).map(x=>x.trim()).filter(Boolean);
        if(!items.length)return false;
        if(target==='Einkauf')addGroceries(items);
        else for(const title of items)state.tasks.push({title,list:target,priority:0});
        toast('Gespeichert');
      });
    }
    case 'recipe': return editRecipe(i);
    case 'read-recipe': return readRecipe(i);
    case 'import-recipe': return importRecipe();
    case 'chat-recipe': return chatRecipe();
    case 'work-month': workMonth=workMonth===list?'':list||'';return render();
    case 'work-status': workSubmitted=!!i;return render();
    case 'work-metric': workMetric=list;return render();
    case 'work-older': workYear=list;workMonth='';workSubmitted=false;return render();
    case 'dismiss-hint':
      localStorage.setItem('daylo-hint-'+list,'seen');
      document.querySelector('.first-hint')?.remove();return;
    case 'shift': {
      const rows=state.shifts;
      const s=rows[i]||{};
      const dialog=editRecord(rows,i,'Einsatz',field('Datum','day',s.day||today(),'type="date" required')+
        field('Stunden','hours',s.hours??2,'type="number" step="0.25" min="0.25" max="24" required')+
        field('Euro pro Stunde','rate',s.rate??30,'type="number" min="0" step="0.01" required')+
        `<output class="shift-estimate"></output><label><input type="checkbox" name="submitted" ${s.submitted?'checked':''}> Eingereicht</label>`,
        f=>({day:f.day,hours:Number(f.hours),rate:Number(f.rate),submitted:!!f.submitted}));
      const form=dialog.querySelector('form');
      const estimate=()=>{
        const {hours,rate}=form.elements;
        dialog.querySelector('output').textContent=hours.validity.valid&&rate.validity.valid?
          shiftMoney(shiftCents({hours:hours.valueAsNumber,rate:rate.valueAsNumber})):'–';
      };
      form.addEventListener('input',estimate);estimate();
      return dialog;
    }
    case 'expand':
      expandedExercises.add(data.activeSession.entries[i]);
      return render();
  }
}

function editRange(index) {
  const session=data.activeSession;
  const position=session.entries[index].itemId;
  const planned=data.plans[session.planId].items.find(t=>t.id===position);
  const item=session.itemsSnapshot?.find(t=>t.id===position)||planned;
  const limits='type="number" min="1" max="99" required';
  sheet('Wiederholungsziel',field('Minimum','min',item.min,limits)+field('Maximum','max',item.max,limits)
    +`<small>${planned?'Gilt ab sofort für diesen Plan.':'Zusatzübung nur in dieser Einheit.'}</small>`,f=>{
      if(+f.max<+f.min){alert('Maximum muss mindestens dem Minimum entsprechen.');return false}
      for(const row of [item,planned])if(row)Object.assign(row,{min:+f.min,max:+f.max});
    });
}

function foldedExercise(entry,index) {
  if(!entry.completed || expandedExercises.has(entry))return '';
  return `<button class="job" data-do="expand" data-index="${index}">${ic('check')}
    <strong>${esc(data.exercises[entry.exerciseId]?.name)}</strong>
    <small>${esc(entry.weight)} kg · ${entry.reps.map(v=>esc(v||'–')).join(' / ')}</small>${ic('chevron-down')}</button>`;
}

let pressTimer, pressX, pressY, heldTarget;
function cancelPress(){clearTimeout(pressTimer)}
document.addEventListener('pointerdown',e=>{
  cancelPress();
  if(e.target.closest('[data-goal]'))delete e.target.closest('[data-goal]').dataset.held;
  heldTarget=null;
  const target=e.target.closest(holdSelector);
  if(target&&e.isPrimary&&e.button===0&&!(noteTrash&&target.matches('.note-card'))){
    pressX=e.clientX;pressY=e.clientY;
    pressTimer=setTimeout(()=>{
      if(!target.isConnected)return;
      heldTarget=target;heldOptions(target);
    },520);
    return;
  }
  const goal=e.target.closest('[data-goal]');
  if(goal&&goal.dataset.count!=='0'&&e.isPrimary&&e.button===0){
    pressX=e.clientX;pressY=e.clientY;
    pressTimer=setTimeout(()=>{
      if(!goal.isConnected)return;
      goal.dataset.held='1';
      undoDaily(goal.dataset.goal);
    },550);
    return;
  }
  const card=e.target.closest('.exercise-card');
  if(!card||e.target.closest('input,.up-btn,.drop-btn'))return;
  pressX=e.clientX;pressY=e.clientY;
  pressTimer=setTimeout(()=>{
    if(card.isConnected)editRange(Number(card.querySelector('.done-box').dataset.index));
  },550);
});
for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,cancelPress,true);
document.addEventListener('pointermove',e=>{
  if(Math.hypot(e.clientX-pressX,e.clientY-pressY)>10)cancelPress();
});
document.addEventListener('click',e=>{
  if(heldTarget&&heldTarget.contains(e.target)){
    e.preventDefault();e.stopImmediatePropagation();heldTarget=null;
  }
},true);
document.addEventListener('contextmenu',e=>{
  if(e.target.closest(holdSelector))e.preventDefault();
  if(e.target.closest('[data-goal]')||e.target.closest('.exercise-card')&&!e.target.closest('input'))e.preventDefault();
});
document.addEventListener('click',e=>{
  const button=e.target.closest('#app [data-do]');
  if(button)dayAction(button.dataset);
});
document.addEventListener('input',e=>{
  if(e.target.id==='search-recipes'){
    document.querySelectorAll('.cookbook article').forEach((card,i)=>{
      const r=data.daylo.recipes[i];
      card.hidden=![r.title,...(r.ingredients||[]).map(t=>t.name)].join(' ').toLowerCase().includes(e.target.value.trim().toLowerCase());
    });
  }
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='work-year'){workYear=el.value;workMonth='';render();return}
  if(el.id==='theme'){data.daylo.theme=el.value;applyTheme();save()}
  if(el.hasAttribute('data-task')){
    markRow(Number(el.dataset.task),el.checked);
  }
});

const dailyGoals = [
  ['fruit','Apfel',2,'<path d="M12 8C1 3 3 18 8 21c2 1 3-1 4-1s2 2 4 1c5-3 7-18-4-13Zm0 0q-1-4-3-5m4 3q0-4 5-4-1 4-5 4Z"/>'],
  ['shake','Shake',1,'<path d="M5 8h14l-2 13H7L5 8Zm-1 0V5h16v3M9 5V2h6v3m-4 7h3m-3 4h2"/>']
];

function dailyChecks(){
  return `<div class="daily-checks" role="group" aria-label="Heute">
    ${dailyGoals.map(([type,label,max,icon])=>`
      <button data-goal="${type}" title="Gedrückt halten zum Widerrufen" onclick="tapDaily(this)">
        <svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}
        <span aria-hidden="true">${'<i></i>'.repeat(max)}</span>
      </button>`).join('')}
  </div>`;
}

function refreshDailyChecks(){
  showBalance();
  if(!document.querySelector('.daily-checks'))return;
  let events;
  try { events=JSON.parse(localStorage.getItem('gymV06Ueconomy'))?.events||[]; }
  catch { return; }
  const day=today();
  for(const [type,label,max] of dailyGoals){
    const button=document.querySelector('[data-goal="'+type+'"]');
    const count=Math.min(max,events.filter(e=>e.day===day && e.type===type).length);
    button.dataset.count=count;
    button.dataset.full=String(count>=max);
    button.setAttribute('aria-label',`${label} heute, ${count} von ${max}${count?', zum Widerrufen gedrückt halten':''}`);
    button.querySelectorAll('i').forEach((el,i)=>el.textContent=i<count?'✓':'');
  }
}

// The embedded island remains the sole writer of the reward log.
window.addEventListener('storage',e=>{
  if(e.key==='gymV06Tshop'&&androidTools())syncAndroid();
  if(e.key==='gymV06Ueconomy'||e.key==='gymV06Tshop')refreshDailyChecks();
});
let displayedDate;
document.addEventListener("DOMContentLoaded",()=>{displayedDate=today()});
function checkDate(){
  if(!displayedDate||displayedDate===today()||!data)return;
  displayedDate=today();
  if(screen==='today'){chosenDay='';weekOffset=0;render()}
  else if(screen==='household')render();
  else refreshDailyChecks();
}
document.addEventListener('visibilitychange',checkDate);
setInterval(checkDate,30000);

let companionState=null;
function paintCompanion(){
  const {info,ready}=companionState||{};
  const island=document.querySelector('.island-link');
  if(island){
    island.classList.toggle('has-evolution',!!ready);
    island.setAttribute('aria-label',ready?'Insel öffnen · Entwicklung möglich':'Insel öffnen');
  }
  for(const button of document.querySelectorAll('.companion-link')){
    button.hidden=!info;
    if(info){
      button.textContent=`${info.name} · Lv. ${info.level}`;
      if(info.icon?.startsWith('data:image/png;base64,')){
        const icon=new Image();
        icon.alt='';icon.src=info.icon;button.prepend(icon);
      }
    }
  }
}

function gymStreak(){
  const week=weekStart(today());
  const thisWeek=sortedSessions().filter(s=>weekStart(dateKey(s.endTime||s.startTime))===week).length;
  const multiplier=streakMultiplier();
  const weeks=Math.round((multiplier-1)*10)+(thisWeek>=2?1:0);
  return `<span class="gym-streak" title="Mindestens zwei Trainings pro Woche">${ic('chart','sm')} ${weeks} ${weeks===1?'Woche':'Wochen'} · ×${fmt(multiplier,1)}</span>`;
}
function tapDaily(button){
  if(button.dataset.held){delete button.dataset.held;return}
  if(button.dataset.full==='true')return toast('Zum Widerrufen gedrückt halten.');
  islandQuick(button.dataset.goal);
}
function undoDaily(type){
  const label=type==='fruit'?'Letzten Apfel':'Shake';
  const dialog=sheet(label+' widerrufen?',
    `<small>Der heutige Eintrag und seine Belohnung werden zurückgenommen.</small>
    <button type="button" class="btn full" data-revoke>Widerrufen</button>`);
  dialog.querySelector('[data-revoke]').onclick=()=>{
    dialog.close();
    islandSend({kind:'undo-daily',type,day:today()});
  };
}

function moveWeek(direction){
  const strip=document.querySelector('.week-strip');
  if(!strip)return;
  weekOffset+=direction;
  strip.innerHTML=todayPage(true);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    document.querySelector('.week')?.animate([{opacity:.55,transform:`translateX(${direction*100}px)`},{opacity:1,transform:'none'}],{duration:240,easing:"ease-out"});
}
let weekGesture;
document.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!e.target.closest('.today-view .week'))return;
  weekGesture={id:e.pointerId,x:e.clientX,y:e.clientY};
});
document.addEventListener('pointercancel',()=>{weekGesture=null});
document.addEventListener('pointerup',e=>{
  if(!weekGesture||e.pointerId!==weekGesture.id)return;
  const dx=e.clientX-weekGesture.x,dy=e.clientY-weekGesture.y;
  weekGesture=null;
  document.querySelector('.week')?.style.removeProperty('transform');
  if(screen==='today'&&Math.abs(dx)>44&&Math.abs(dx)>1.6*Math.abs(dy))moveWeek(dx<0?1:-1);
});

// Short-lived UI state, never exported.
const scrollMemory=new Map();
const viewKey=()=>screen==='lists'?screen+':'+(currentList||data.daylo.listTab):screen==='notes'?screen+':'+noteId:screen;
let lastExercise;
document.addEventListener('focusin',rememberExercise);
document.addEventListener('pointerdown',rememberExercise);
function rememberExercise(e){
  const card=e.target.closest('.exercise-card');
  if(card&&data?.activeSession)lastExercise=data.activeSession.entries[card.querySelector('.done-box').dataset.index];
}
function resumeExercise(){
  const i=data.activeSession?.entries.indexOf(lastExercise);
  if(i>=0)document.querySelector(`.done-box[data-index="${i}"],[data-do=expand][data-index="${i}"]`)?.closest('.exercise-card,.job')?.scrollIntoView({block:'center'});
}
function trashNote(n){
  n.deleted=true;save();
  undoBar('Im Papierkorb',()=>{n.deleted=false});
}
function undoBar(message,restore,editor=null){
  document.getElementById('undo15')?.remove();
  const state=data.daylo,bar=document.createElement('div');
  bar.id='undo15';bar.setAttribute('role','status');
  const btn=document.createElement('button');btn.textContent='Rückgängig';
  btn.type='button';
  bar.append(message,btn);(editor||document.body).append(bar);
  const end=Date.now()+5000;
  btn.onclick=()=>{
    if(!bar.isConnected||Date.now()>=end||data.daylo!==state)return;
    bar.remove();
    if(editor){restore();return}
    restore();save();render();
  };
  setTimeout(()=>bar.remove(),5000);
}
async function markRow(i,done){
  const rows=data.daylo.tasks,t=rows[i];
  const row=done&&!t.list&&document.querySelector(`.task[data-row="${i}"]`);
  if(row&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    row.classList.add('finishing');
    row.querySelector('input').checked=true;
    const saved=await toggleTask(i,true,today(),false);
    if(saved&&row.isConnected)await row.animate([{opacity:1},{opacity:.64,offset:.35},{opacity:.64,offset:.72},{opacity:0,transform:'translateY(-5px)'}],{duration:570}).finished.catch(()=>{});
    if(row.isConnected)render();
    if(!saved)return;
  }else await toggleTask(i,done);
  if(!!t.done===done)undoBar(done?'Abgehakt':'Wieder offen',()=>{
    if(rows.includes(t)&&!!t.done===done)toggleTask(rows.indexOf(t),!done);
  });
}
function instantTask(){
  const dialog=sheet('Aufgabe',field('Titel','title','','autofocus required')+
    '<details><summary>Frist, Priorität und Erinnerung</summary>'+
    field('Fällig am','due','','type="date"')+
    '<select name="priority" class="field" aria-label="Priorität"><option value="0">Normal</option><option value="1">Wichtig</option><option value="2">Dringend</option></select>'+
    field('Erinnerung','remind','','type="datetime-local"')+'</details>',f=>{
      const t=taskFromForm({plan:chosenDay&&chosenDay!==today()?chosenDay:''},f);
      if(!t)return false;
      data.daylo.tasks.push(t);
    });
  dialog.querySelector('input').focus();
}
function sheetGrip(d){
  const grip=document.createElement('div');
  grip.className='grip';d.prepend(grip);
  let y,dirty=false;
  d.addEventListener('input',()=>dirty=true);
  grip.onpointerdown=e=>{y=e.clientY;grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{
    if(grip.hasPointerCapture(e.pointerId))d.style.translate='0 '+Math.max(0,e.clientY-y)+'px';
  };
  grip.onpointercancel=()=>d.style.translate='';
  grip.onpointerup=e=>{
    d.style.translate='';
    if(e.clientY-y>70&&(!dirty||confirm('Änderungen verwerfen?')))d.close();
  };
}
let swipe;
document.addEventListener('pointerdown',e=>{
  const row=e.target.closest('.task[data-row],.job[data-do=shift],.buy[data-grocery]');
  if(!row||!e.isPrimary||e.button!==0)return;
  if(e.target.closest('.inline-qty'))return;
  const grocery=!!row.closest('.basket');
  if(!grocery&&row.dataset.row&&data.daylo.tasks[row.dataset.row].list)return;
  swipe={row,grocery,id:e.pointerId,x:e.clientX,y:e.clientY};
});
document.addEventListener('pointermove',e=>{
  if(weekGesture&&weekGesture.id===e.pointerId){
    const week=document.querySelector('.week');
    if(week&&Math.abs(e.clientX-weekGesture.x)>12)week.setPointerCapture(e.pointerId);
    if(week)week.style.transform=`translateX(${(e.clientX-weekGesture.x)*.56}px)`;
  }
  if(swipe?.id!==e.pointerId)return;
  const dx=e.clientX-swipe.x;
  if(swipe.grocery&&dx>0)return;
  if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(e.clientY-swipe.y)*1.5){
    swipe.row.setPointerCapture(e.pointerId);
    swipe.row.style.translate=Math.max(-85,Math.min(85,dx))+'px';
    swipe.row.classList.toggle('forward',dx>0);
    swipe.row.classList.toggle('reverse',dx<0);
  }
});
function finishGesture(e){
  document.querySelector('.week')?.style.removeProperty('transform');
  if(swipe?.id!==e.pointerId)return;
  const {row,x,y,grocery}=swipe;
  swipe=null;row.style.translate='';row.classList.remove('forward','reverse');
  const dx=e.clientX-x;
  if(e.type==='pointercancel'||!row.isConnected||Math.abs(dx)<55||Math.abs(dx)<Math.abs(e.clientY-y)*1.5)return;
  if(grocery){
    if(dx<0)removeGrocery(Number(row.dataset.grocery??row.dataset.row));
    return;
  }
  if(row.dataset.do==='shift'){
    const s=data.daylo.shifts[row.dataset.index],before=s.submitted;
    if(!!before===(dx>0))return;
    s.submitted=dx>0;save();render();
    undoBar(s.submitted?'Eingereicht':'Offen',()=>s.submitted=before);
  }else{
    const i=+row.dataset.row;
    if(dx>0)markRow(i,!data.daylo.tasks[i].done);
    else editTask(i);
  }
}
document.addEventListener('pointerup',finishGesture);
document.addEventListener('pointercancel',finishGesture);

function findAll(){
  const d=sheet('Suche',field('','q','','autofocus placeholder="Aufgaben, Listen, Reisen, Sammlungen, Rezepte"')+'<div class="hits"></div>');
  const s=data.daylo,input=d.querySelector('input'),hits=d.querySelector('.hits');
  const jumpList=name=>{go('lists');currentList=name;render()};
  input.oninput=()=>{
    hits.replaceChildren();
    const q=input.value.trim().toLowerCase();
    if(!q)return;
    const add=(name,kind,fn,extra='')=>{
      if(!(name+' '+extra).toLowerCase().includes(q))return;
      const button=document.createElement('button');
      button.type='button';button.className='option-row';button.textContent=kind+' · '+name;
      button.onclick=()=>{d.close();fn()};hits.append(button);
    };
    s.lists.forEach(name=>add(name,'Liste',()=>jumpList(name)));
    s.tasks.forEach((t,i)=>add(t.title,t.list||'Aufgabe',()=>t.list?jumpList(t.list):editTask(i)));
    (s.notes||[]).filter(n=>!n.deleted).forEach(n=>add(noteName(n),n.folder||(isJourney(n)?'Reise':'Sammlung'),()=>{
      go('notes');noteTrash=false;openNote(n);
    },n.parts.flatMap(p=>[p.title,...p.blocks.filter(b=>!b.private).map(b=>b.text)]).join(' ')));
    s.recipes.forEach((r,i)=>add(r.title,'Rezept',()=>{go('recipes');document.querySelectorAll('.cookbook article')[i].scrollIntoView({block:'center'})}));
    if(!hits.children.length)hits.textContent='Keine Treffer';
  };
  input.form.onsubmit=e=>{e.preventDefault();hits.querySelector('button')?.click()};
}
let nativeEnabled=false;
const androidTools=()=>window.Capacitor?.Plugins?.AndroidTools;
async function syncAndroid(){
  const plugin=androidTools();
  if(!plugin||!data?.daylo||storageMethod==='memory')return;
  const tasks=sortedTasks();
  const open=tasks.filter(t=>!t.done);
  const items=tasks.filter(t=>!t.done||t.done===today()).map(t=>({
    id:t.taskId,title:t.title.slice(0,200),due:t.due||'',done:t.done||''
  }));
  const rows=open.slice(0,40).map(t=>(t.due?shortDate(t.due)+'  ':'○  ')+t.title.slice(0,90)).join('\n')||'Alles erledigt';
  let coins='';
  try{coins=String(JSON.parse(localStorage.getItem('gymV06Tshop'))?.coins??'')}catch{}
  const gym=data.activeSession?'Weiter':'Gym';
  const alarms=localStorage.getItem('daylo-alerts')==='on'?open.filter(t=>t.remind&&!t.dismissed).map(t=>({
    id:t.taskId,key:(t.taskId||t.title)+'@'+t.remind,time:t.remind,title:t.title
  })):[];
  try{
    const result=await plugin.sync({rows,items,alarms,gym,coins,ack:widgetAck});
    nativeEnabled=result.allowed;
    if(result.pending?.length&&!widgetProcessing)await reconcileWidget(result.pending);
  }catch{console.warn('Android-Abgleich ausstehend')}
}
let widgetProcessing=false,widgetAck=[];
async function reconcileWidget(changes){
  widgetProcessing=true;
  const accepted=[];
  try{
    for(const {id,done,token} of changes){
      const index=data.daylo.tasks.findIndex(t=>!t.list&&t.taskId===id);
      if(index>=0){
        if(taskBusy)break;
        const t=data.daylo.tasks[index];
        if((t.done||'')!==done){
          if(!await toggleTask(index,!!done,done||today(),false))break;
        }
      }
      accepted.push(token);
    }
    if(accepted.length){
      widgetAck=accepted;
      await syncAndroid();
      widgetAck=[];
      render();
    }
  }finally{widgetProcessing=false}
  if(accepted.length<changes.length)setTimeout(syncAndroid,1500);
}
function ensureWidgetIds(){
  let migrated=false;
  for(const t of data.daylo.tasks){
    if(!t.list&&!t.taskId){t.taskId=uid();migrated=true}
  }
  return migrated;
}
function startAndroid(){
  const plugin=androidTools();
  if(!plugin||!data?.daylo)return;
  const migrated=ensureWidgetIds();
  if(migrated)persist();else syncAndroid();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncAndroid()});
  plugin.addListener('inbox',({text,target,recipeText,recipeError})=>{
    if(recipeError)return alert(recipeError);
    if(typeof recipeText==='string')return receiveRecipeFile(recipeText);
    if(text){
      const shared=splitRecipeShare(text);
      if(!shared)return toast('Kein Weblink gefunden.');
      return receiveLink(shared.url,shared.caption);
    }
    if(target==='newTask'){go('today');instantTask();return}
    if(target==='tasks'){currentList='';go('lists');chooseListTab('tasks')}
    if(target==='gym')go(data.activeSession?'training':'home');
    if(target==='island')showIsland();
  });
}
function receiveLink(url,caption=''){
  let recipeURL;
  try{recipeURL=recipeSource(url)}catch{toast('Bitte einen öffentlichen Link teilen.');return}
  const state=data.daylo,notes=(state.notes||[]).filter(n=>!n.deleted);
  const d=sheet('Link teilen',recipeShareFields(recipeURL,caption)+
    '<small>Oder nur in Daylo speichern</small>'+field('Titel','title')+
    `<select class="field" name="dest">
    <option value="new">Neue Sammlung</option><option value="idea">Neue Reiseidee</option><option value="recipe">Rezeptsammlung</option>
    ${notes.map((n,i)=>`<option value="${i}">${isJourney(n)?'Reise':'Sammlung'} · ${esc(noteName(n))}</option>`).join('')}</select>
    <select name="part" class="field" hidden></select>`,f=>{
      const title=f.title.trim()||new URL(url).hostname;
      if(f.dest==='recipe'){state.recipes.push({title,url});go('recipes');return}
      const b={...noteBlock('link'),url,text:title};
      go('notes');noteTrash=false;
      if(f.dest==='new'||f.dest==='idea')return createNote(title,[{...noteSection(),blocks:[b]}],'',f.dest==='idea'?'trip':'collection');
      const n=notes[+f.dest];
      if(!n.parts.length)n.parts.push(noteSection());
      beginHistory(n);n.parts[+f.part||0].blocks.push(b);touchNote(n);openNote(n,false,n.parts[+f.part||0].day);
    });
  bindRecipeShare(d,recipeURL);
  const {dest,part}=d.querySelector('form').elements;
  dest.onchange=()=>{
    const n=notes[+dest.value];
    part.hidden=!n?.parts.length;
    part.replaceChildren(...(n?.parts||[]).map((p,i)=>new Option(partName(p)||'Abschnitt '+(i+1),i)));
  };
}

function firstHint(key,message){
  if(localStorage.getItem('daylo-hint-'+key))return '';
  return `<div class="first-hint"><small>${esc(message)}</small><button aria-label="Hinweis ausblenden" data-do="dismiss-hint" data-list="${key}">×</button></div>`;
}
