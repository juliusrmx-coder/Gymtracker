'use strict';
const noteKinds={text:'Text',event:'Uhrzeit',idea:'Idee',link:'Link',check:'Checkliste',cost:'Kosten',stamp:'Zeitstempel'};
let noteId='',editingNote=false,sharing=false,hiddenParts=new Set(),noteTrash=false;
const currentNote=()=>data.daylo.notes?.find(n=>n.id===noteId);
const noteSection=(title='',day='')=>({title,day,blocks:[]});
const noteBlock=(kind='text')=>({kind,text:'',url:'',time:'',price:'',done:false,private:false,
  stamp:kind==='stamp'?dateTime(Date.now()):''});
function validJourneyPlace(p){
  return p&&typeof p.name==='string'&&typeof p.id==='string'&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)
    &&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&(!p.url||validLink(p.url));
}
function validNotes(s){
  if(s.savedPlaces!==undefined&&(!Array.isArray(s.savedPlaces)||!s.savedPlaces.every(validJourneyPlace)))return false;
  if(s.noteStyle!==undefined&&!['plain','soft'].includes(s.noteStyle))return false;
  if(s.noteFolders!==undefined&&(!Array.isArray(s.noteFolders)||!s.noteFolders.every(f=>typeof f==='string')))return false;
  if(s.notes===undefined)return true;
  const str=v=>typeof v==='string';
  return Array.isArray(s.notes)&&s.notes.every(n=>n&&str(n.id)&&n.id&&str(n.title)&&str(n.folder)
    &&(n.area===undefined||['trip','collection'].includes(n.area))
    &&(n.cover===undefined||typeof n.cover==='string'&&n.cover.length<=600000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(n.cover))
    &&Number.isFinite(n.created)&&Number.isFinite(n.updated)&&Array.isArray(n.parts)
    &&n.parts.every(p=>p&&str(p.title)&&(!p.day||isoDate(p.day))&&Array.isArray(p.blocks)
      &&p.blocks.every(b=>b&&(b.place===undefined||validJourneyPlace(b.place))&&Object.hasOwn(noteKinds,b.kind)&&['text','url','time','price','stamp'].every(k=>str(b[k]))
        &&typeof b.private==='boolean'&&typeof b.done==='boolean')))
    &&new Set(s.notes.map(n=>n.id)).size===s.notes.length;
}
const partName=p=>[p.day&&dayAt(p.day).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),p.title.trim()].filter(Boolean).join(' · ');
const euros=v=>Number(v).toLocaleString('de-DE',{style:'currency',currency:'EUR'});
function noteMessage(n,style,skip,whatsapp=false){
  const bold=v=>whatsapp&&v?'*'+v+'*':v;
  const lines=[bold(n.title.trim()||'Notiz')];
  const links=[];
  let total=0,count=0;
  n.parts.forEach((p,i)=>{
    if(skip.has(i))return;
    const rows=[];
    for(const b of p.blocks){
      if(b.private)continue;
      const text=b.text.trim();
      const items=[b.stamp,b.time&&bold(b.time),text].filter(Boolean);
      if(b.kind==='cost'&&b.price!==''&&Number.isFinite(+b.price)){
        const cents=Math.round(+b.price*100);
        total+=cents;count++;items.push(euros(cents/100));
      }
      let line=items.join(' · ');
      if(line&&b.kind==='check')line=(b.done?'[x] ':'[ ] ')+line;
      if(line&&b.kind==='idea')line='– '+line;
      const url=validLink(b.url)?b.url.trim():/^https?:\/\/\S+$/i.test(text)&&validLink(text)?text:'';
      if(url){
        const label=linkLabel(url,b.kind==='link'?text:'');
        links.push(label+'\n'+url);
        if(b.kind==='link'||text===url)continue;
      }
      if(line)rows.push(line);
    }
    if(!rows.length)return;
    const title=partName(p);
    if(title)rows.unshift((style==='soft'?(p.day?'📅 ':'▪️ '):'')+bold(title));
    lines.push(rows.join('\n'));
  });
  if(count)lines.push(bold('Gesamt · '+euros(total/100)));
  if(links.length)lines.push(bold('Links')+'\n'+links.join('\n\n'));
  return lines.join('\n\n');
}
function morePage(){
  return `<main class="daily"><h1>Mehr</h1>${[['work','case','Arbeit'],['recipes','book','Rezepte'],['household','home','Haushalt'],['settings','settings','Einstellungen']].map(([id,icon,label])=>
    `<button class="job panel" data-action="navigate" data-screen="${id}">${ic(icon)}<strong>${label}</strong>${ic('chevron-right','sm')}</button>`).join('')}</main>`;
}
const nb=(action,label,cls='')=>`<button type="button" class="${cls}" data-note="${action}">${label}</button>`;
let activeFolder='',searching=false;
const foldersFor=s=>[...new Set([...(s.noteFolders||[]),...(s.notes||[]).map(x=>x.folder)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
const folderGlyph=(i)=>`<svg viewBox="0 0 24 22" width="25" height="23" aria-hidden="true" style="color:var(--folder${i%6})"><path fill="currentColor" opacity=".54" d="M1 5q0-3 3-3h5l3 3h8q3 0 3 3v9H1Z"/><rect x="1" y="7" width="22" height="13" rx="3" fill="currentColor"/></svg>`;
const sorts={updated:'Bearbeitet',created:'Erstellt',az:'A–Z'};
function visibleNotes(s,folder,trash){
  return (s.notes||[]).filter(n=>!!n.deleted===trash&&(!folder||folder===n.folder))
    .sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||(s.noteSort==='az'?noteName(a).localeCompare(noteName(b),'de',{numeric:true}):
      s.noteSort==='created'?b.created-a.created:b.updated-a.updated));
}
const noteName=n=>n.title.trim()||n.parts.flatMap(p=>p.blocks).find(b=>!b.private&&b.text.trim())?.text.trim().split('\n')[0].slice(0,75)||'Ohne Titel';
function addFolder(n){
  sheet('Neuer Ordner',field('Name','name','','required maxlength="45"'),({name})=>{
    const folder=name.trim();
    if(!folder)return false;
    const s=data.daylo;
    const label=foldersFor(s).find(f=>f.toLowerCase()===folder.toLowerCase())||folder;
    if(!s.noteFolders?.includes(label))(s.noteFolders??=[]).push(label);
    if(n){n.folder=label;touchNote(n)}else activeFolder=label;
  });
}
function notesPage(){
  const s=data.daylo,n=currentNote();
  if(n)return `<main class="daily notes">${sharing?sharePage(n):editingNote?noteEditor(n,s):noteReader(n)}</main>`;
  return travelHome();
}
function collectionsPage(tabs){
  const s=data.daylo;
  const folders=foldersFor(s).filter(f=>s.noteFolders?.includes(f)||s.notes?.some(x=>!isJourney(x)&&x.folder===f));
  if(!folders.includes(activeFolder))activeFolder='';
  const list=visibleNotes(s,activeFolder,noteTrash).filter(n=>noteTrash||!isJourney(n));
  const title=noteTrash?'Papierkorb':activeFolder||'Sammlungen';
  return `<main class="daily notes collections">${tabs}
    <div class="note-row">${activeFolder||noteTrash?nb('all',ic('arrow-left')):''}<h1>${esc(title)}</h1>
    <button data-note="search" aria-label="Suchen"><svg class="ic" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></div>
    ${searching?'<input id="note-search" class="field" placeholder="Sammlungen durchsuchen">':''}
    ${noteTrash?'':`<div class="note-row">${nb('new',ic('plus','sm')+' Sammlung','btn')}${nb('folder','+ Ordner')}</div>
    ${activeFolder||searching||!folders.length?'':`<div class="note-row"><h2>Ordner</h2></div>
      <div class="folder-grid">${folders.map((f,i)=>`<button data-note="filter" data-folder="${esc(f)}">${folderGlyph(i)}<span>${esc(f)}</span><small>${list.filter(x=>x.folder===f).length}</small></button>`).join('')}</div>`}`}
    <div class="note-row"><h2>${activeFolder||noteTrash?'Einträge':'Alle Sammlungen'}</h2><select id="note-sort" aria-label="Sortieren nach">${Object.entries(sorts).map(([v,t])=>`<option value="${v}" ${s.noteSort===v?'selected':''}>${t}</option>`).join('')}</select></div>
    <div class="note-list">${list.map(x=>`<div class="note-card" data-nid="${esc(x.id)}">
      <button data-note="open"><strong>${x.pin?'★ ':''}${esc(noteName(x)).replace(/(Geburtstags|Weihnachts|Geschenk)(?=wünsche|ideen)/gi,'$1&shy;')}</strong>
      <small>${esc([x.folder,travelRange(x).label,x.parts.flatMap(p=>p.blocks).find(b=>!b.private&&b.text)?.text.slice(0,55)].filter(Boolean).join(' · '))}</small></button>
      ${noteTrash?nb('restore','Wiederherstellen'):ic('chevron-right','sm')}</div>`).join('')||(!noteTrash&&!activeFolder&&s.locked?.some(r=>r.kind==='collection')?'':'<p>Noch keine Einträge.</p>')}</div>
    ${noteTrash||activeFolder||searching?'':'<div class="list-index">'+privateTiles('collection')+'</div>'+legacyBookmarks(s)}
    ${noteTrash||activeFolder?'':nb('trash','Papierkorb','muted')}</main>`;
}
const menu=(title,body)=>`<details class="nmenu"><summary aria-label="${title}">•••</summary><div>${body}</div></details>`;
const moveOptions=()=>nb('up','Nach oben')+nb('down','Nach unten')+nb('delete','Löschen');
function travelRange(n){
  const dates=n.parts.map(p=>p.day).filter(Boolean).sort();
  const from=dates[0]||'',until=dates.at(-1)||'';
  const label=!from?'':from===until?dateFmt(from):dateFmt(from)+' – '+dateFmt(until);
  return {from,until,label};
}
function dateButton(n){
  const label=travelRange(n).label||'Datum hinzufügen';
  return `<button type="button" class="trip-date" data-note="dates" aria-label="Reisedatum ändern">${ic('calendar','sm')}<span>${label}</span></button>`;
}
function tripDays(from,until){
  if(!isoDate(from)||!isoDate(until)||until<from)return [];
  const days=[];
  for(let i=0;i<366;i++){
    const day=dateKey(dayAt(from,i));
    days.push(day);
    if(day===until)return days;
  }
  return [];
}
function travelPart(day){
  return {...noteSection('',day),blocks:[noteBlock('event')]};
}
function reschedule(n,days){
  const first=travelRange(n).from;
  if(!first){
    if(!n.parts.length)n.parts.push(travelPart(days[0]));
    else n.parts[0].day=days[0];
  }else{
    // Preserve the relative day of each entry, including duplicates and gaps.
    for(const part of n.parts){
      if(!part.day)continue;
      const offset=(Date.parse(part.day)-Date.parse(first))/86400000;
      part.day=days[offset]||'';
    }
  }
  const assigned=new Set(n.parts.map(p=>p.day));
  for(const day of days){
    if(assigned.has(day))continue;
    const index=n.parts.findIndex(p=>p.day>day);
    n.parts.splice(index<0?n.parts.length:index,0,travelPart(day));
  }
}
function editTravelDates(n){
  const {from,until}=travelRange(n);
  const dialog=sheet('Reisedatum',
    field('Von','from',from,'type="date" required')+
    field('Bis · optional für Tagesausflüge','until',until===from?'':until,'type="date"')+
    (from?'<small>Die Tagespläne ziehen mit. Bei einer kürzeren Reise bleiben überzählige Abschnitte ohne Datum erhalten.</small>':'')+
    '<small role="alert"></small>',v=>{
      const days=tripDays(v.from,v.until||v.from);
      if(!days.length){
        dialog.querySelector('[role=alert]').textContent=v.until<v.from?'Das Ende liegt vor dem Start.':'Bitte höchstens 366 Tage auswählen.';
        return false;
      }
      reschedule(n,days);touchNote(n);
    });
}
// Read mode is a projection. Never rewrite a saved plan to format it.
function noteToolbar(n){
  return `<div class="note-row note-tools">${editingNote?historyButtons(n):nb('back',isJourney(n)?'‹ Reisen':'‹ Sammlungen')}
    <span class="note-saved" role="status" style="flex:1"></span>${nb('share','Teilen')}
    ${editingNote?nb('finish','Fertig','mode-switch'):nb('modify','Bearbeiten','mode-switch')}
    ${editingNote?menu('Notizoptionen',nb('pin',n.pin?'Loslösen':'Anheften')+(isJourney(n)?'':nb('protect','PIN-Schutz'))+nb('area',isJourney(n)?'Zu Sammlungen':'Zu Reisen')+nb('remove','In Papierkorb')):''}</div>`;
}
function linkLabel(url,title){
  return title.trim()&&title.trim()!==url.trim()?title.trim():new URL(url).hostname.replace(/^www\./,'');
}
function readLink(url,title=''){
  return `<a class="read-link" href="${esc(url.trim())}" target="_blank" rel="noopener noreferrer">${esc(linkLabel(url,title))}${ic('chevron-right','sm')}</a>`;
}
function readBlock(b,j){
  const text=b.text.trim();
  const link=validLink(b.url);
  const inline=!link&&/^https?:\/\/\S+$/i.test(text)&&validLink(text);
  const cost=b.kind==='cost'&&b.price!==''?euros(b.price):'';
  if(!text&&!b.url&&!cost&&!b.time&&!b.stamp)return '';
  const label=b.kind==='link'&&link?'' : text;
  const body=[
    b.private?'<small class="private-badge">Privat</small>':'',
    b.stamp?`<small>${esc(b.stamp)}</small>`:'',
    inline?readLink(text):label?`<span class="read-copy">${esc(label)}</span>`:'',
    cost?`<strong>${esc(cost)}</strong>`:'',
    link?readLink(b.url,b.kind==='link'?text:''):b.url?esc(b.url):''
  ].join('');
  const prefix=b.time?`<time>${esc(b.time)}</time>`:b.kind==='idea'?'<i class="idea-dot"></i>':
    b.kind==='check'?`<input type="checkbox" aria-label="Erledigt" data-nfield="done" ${b.done?'checked':''}>`:'';
  return `<div class="read-entry ${b.time?'timed':''}" data-entry="${j}" data-block="${j}">${prefix}<div>${body}</div></div>`;
}
function noteReader(n){
  const range=travelRange(n).label;
  return `${noteToolbar(n)}
    <div><h1>${esc(n.title.trim()||'Ohne Titel')}</h1>
    <div class="note-row travel-meta"><small>${esc(n.folder||(isJourney(n)?'Reisen':'Sammlungen'))}</small>
      ${isJourney(n)?dateButton(n):''}</div></div>
    ${isJourney(n)?journeyTools(n):''}
    ${n.parts.map((p,i)=>{
      const day=p.day&&dayAt(p.day);
      const title=day?day.toLocaleDateString('de-DE',{weekday:'long'}):p.title;
      const body=p.blocks.map(readBlock).join('')||'<small>Noch keine Einträge</small>';
      const content=`<div class="read-body">${day&&p.title?`<strong>${esc(p.title)}</strong>`:''}${body}</div>`;
      if(!title&&n.parts.length===1)return `<section class="read-day" data-part="${i}">${content}</section>`;
      return `<details class="read-day ${p.day&&p.day===today()?'current-day':''}" data-part="${i}" ${p.fold?'':'open'}>
        <summary><strong>${esc(title||'Abschnitt '+(i+1))}</strong>
        <small>${day?day.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'}):''}</small>
        ${ic('chevron-down','sm')}</summary>${content}</details>`;
    }).join('')}`;
}
function switchNoteMode(editing,entry){
  const part=entry?.closest('[data-part]')?.dataset.part;
  const block=entry?.dataset.entry;
  const anchor=[...document.querySelectorAll('.notes [data-part]')].find(el=>el.getBoundingClientRect().bottom>70);
  const offset=anchor?.getBoundingClientRect().top;
  editingNote=editing;
  render();
  if(entry){
    const card=document.querySelector(`.paper[data-part="${part}"]`);
    const input=card?.querySelector(`[data-block="${block}"] textarea`);
    input?.focus({preventScroll:true});
    (input||card)?.scrollIntoView({block:'center'});
  }else if(anchor&&offset<70){
    const same=document.querySelector(`.notes [data-part="${anchor.dataset.part}"]`);
    if(same)window.scrollBy(0,same.getBoundingClientRect().top-offset);
  }
}
function noteEditor(n,s){
  return `${noteToolbar(n)}
    <input class="ntitle" placeholder="Titel" data-nfield="title" value="${esc(n.title)}">
    <div class="note-row travel-meta"><select aria-label="Ordner" id="note-folder"><option value="">Ohne Ordner</option>
    ${foldersFor(s).map(f=>`<option value="${esc(f)}" ${f===n.folder?'selected':''}>${esc(f)}</option>`).join('')}
    <option data-add>+ Neuer Ordner</option></select>${isJourney(n)?dateButton(n):''}</div>
    ${n.parts.map((p,i)=>`<section class="paper" data-part="${i}">
      ${n.parts.length>1||p.day||p.title||p.fold?`<div class="note-row">
      ${p.day?`<input aria-label="Datum" type="date" data-nfield="day" value="${esc(p.day)}">`:''}
      ${p.day&&!p.title?'':`<input data-nfield="title" value="${esc(p.title)}" placeholder="Abschnitt" class="nhead">`}
      ${nb('fold',ic(p.fold?'chevron-right':'chevron-down','sm'))}
      ${menu('Abschnitt',nb('section','Bearbeiten')+moveOptions())}</div>`:''}
      ${p.fold?'':`${p.blocks.map(blockEditor).join('')}
      <select class="add-block" aria-label="Hinzufügen"><option value="">＋ Hinzufügen</option>
      ${Object.entries(noteKinds).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}
      <option value="part">Neuer Abschnitt</option><option value="section">Abschnitt bearbeiten</option></select>`}</section>`).join('')}
      ${n.parts.length?'':nb('part','+ Abschnitt')}`;
}
function blockEditor(b,j){
  const field=(k,type,label)=>`<input type="${type}" aria-label="${label}" placeholder="${label}" data-nfield="${k}" value="${esc(b[k])}" ${type==='number'?'step="0.01"':''}>`;
  return `<div class="nblock" data-block="${j}">
    ${b.private?'<small>Privat</small>':''}${b.stamp?`<small>${esc(b.stamp)}</small>`:''}
    <div class="note-row">
    <button type="button" class="drag-block" aria-label="Block verschieben">⠿</button>
    ${b.kind==='event'?field('time','time','Uhrzeit'):b.kind==='cost'?field('price','number','Betrag in €'):b.kind==='check'?`<input type="checkbox" data-nfield="done" aria-label="Erledigt" ${b.done?'checked':''}>`:b.kind==='idea'?'<i class="idea-dot"></i>':''}
    <textarea data-nfield="text" rows="1" placeholder="${b.kind==='link'?'Linktitel':b.kind==='event'?'Programmpunkt':'Schreib etwas …'}">${esc(b.text)}</textarea>
    ${menu('Blockoptionen',`<label><input type="checkbox" data-nfield="private" ${b.private?'checked':''}> Privat</label>`+nb('copy','Duplizieren')+nb('delete','Löschen'))}</div>
    ${b.kind==='link'?`${field('url','url','https://…')}<a target="_blank" rel="noopener noreferrer" ${validLink(b.url)?`href="${esc(b.url)}"`:'hidden'}>Link öffnen</a>`:''}</div>`;
}
function editPart(n,p){
  sheet('Abschnitt',field('Überschrift','title',p.title)+field('Datum','day',p.day,'type="date"'),v=>{
    Object.assign(p,v);touchNote(n);
  });
}
function sharePage(n){
  const soft=data.daylo.noteStyle==='soft';
  return `<div class="note-row">${nb('edit','‹ Zurück')}<h2>Notiz teilen</h2></div>
    <div class="note-row">${nb('plain','Minimalistisch','btn'+(soft?' secondary':''))}${nb('soft','Dezent','btn'+(!soft?' secondary':''))}</div>
    <div class="panel"><h2>Abschnitte</h2>
    ${n.parts.some(p=>p.day)?`<div class="note-row">${nb('whole','Gesamte Reise')}${n.parts.some(p=>p.day===today())?nb('onlyToday','Nur heute'):''}${nb('choose','Einzeln wählen')}</div>`:''}
    ${n.parts.map((p,i)=>`<label class="nchoice"><input type="checkbox" data-include="${i}" ${hiddenParts.has(i)?'':'checked'}>${esc(partName(p)||'Abschnitt '+(i+1))}</label>`).join('')}
    <small>Private Blöcke werden nie mitgeschickt.</small></div>
    <div class="note-row">${nb('clip','Kopieren','btn secondary')}${nb('wa','WhatsApp','btn')}${nb('send','Weitere')}</div>
    <h2>Vorschau</h2><div class="panel npreview">${esc(noteMessage(n,data.daylo.noteStyle,hiddenParts))}</div>`;
}
async function sendNote(n,action){
  const text=noteMessage(n,data.daylo.noteStyle,hiddenParts,action==='wa');
  return shareDayloText(text,action);
}
async function shareDayloText(text,action){
  try{
    if(action==='clip'){
      await navigator.clipboard.writeText(text);
      return toast('Text kopiert');
    }
    if(window.Capacitor?.isNativePlatform())return await window.Capacitor.Plugins.DayloExport.shareText({text,whatsapp:action==='wa'});
    if(action==='wa'){
      const url='https://wa.me/?text='+encodeURIComponent(text);
      if(url.length>8000)return toast('Langer Text – bitte kopieren oder „Weitere“ nutzen.');
      window.open(url,'_blank','noopener,noreferrer');
    }else if(navigator.share)await navigator.share({text});
    else toast('Teilen nicht verfügbar. Bitte kopieren.');
  }catch(e){if(e.name!=='AbortError')toast(action==='clip'?'Bitte Vorschau markieren und kopieren.':e.message)}
}
function openNote(n,editing=false,focusDay=today()){
  const previous=currentNote();
  if(n&&screen==='lists'){currentList='';screen='notes'}
  if(!n&&previous&&!isJourney(previous)){screen='lists';data.daylo.listTab='collections';currentList=''}
  if(n&&isJourney(n)){activeFolder='';noteTrash=false}
  if(noteHistory?.note!==n)noteHistory=null;
  editingNote=editing;
  searching=false;
  noteId=n?.id||'';sharing=false;hiddenParts.clear();
  window.scrollTo(0,0);render();
  if(n&&!editing){
    const index=n.parts.findIndex(p=>p.day&&p.day===focusDay);
    const el=document.querySelector(`.read-day[data-part="${index}"]`);
    if(el){el.open=true;if(index>0)el.scrollIntoView({block:'start'})}
  }
}
function createNote(title,parts,folder=activeFolder,area){
  const n={id:uid(),title,folder,area,created:Date.now(),updated:Date.now(),parts};
  (data.daylo.notes??=[]).push(n);save();openNote(n,true);
  document.querySelector('.notes textarea')?.focus();
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='new-trip')return;
  e.preventDefault();
  const {destination,from,until}=Object.fromEntries(new FormData(e.target));
  if(until&&until<from)return toast('Das Ende liegt vor dem Start.');
  const days=tripDays(from,until||from);
  if(!days.length)return toast('Bitte höchstens 366 Tage auswählen.');
  createNote(destination,days.map(travelPart),activeFolder||'Reisen');
});
function locateNote(el){
  const n=currentNote(),i=el.closest('[data-part]')?.dataset.part,j=el.closest('[data-block]')?.dataset.block;
  const p=n?.parts[i],b=p?.blocks[j];
  return {n,p,b,index:Number(j??i),rows:b?p.blocks:n?.parts};
}
// Session-only history. Nothing is added to the note schema or to exports.
let noteHistory=null;
function beginHistory(n){
  if(noteHistory?.note!==n)noteHistory={note:n,states:[JSON.stringify(n)],index:0};
  return noteHistory;
}
function historyButtons(n){
  const h=beginHistory(n);
  return ['undo','redo'].map((a,i)=>`<button type="button" class="note-history" data-note="${a}" aria-label="${i?'Wiederholen':'Rückgängig'}" ${(i?h.index===h.states.length-1:h.index===0)?'disabled':''}><svg viewBox="0 0 24 24" class="ic sm" aria-hidden="true"><path d="M9 5 3 11l6 6M4 11h10q7 0 7 8"/></svg></button>`).join('');
}
let pendingNoteSave=null;
function noteSaved(ticket){
  if(!ticket||pendingNoteSave!==ticket)return;
  pendingNoteSave=null;
  const slot=document.querySelector('.note-saved');
  if(!slot||ticket.note!==currentNote())return;
  slot.textContent='✓';
  slot.setAttribute('aria-label','Lokal gespeichert');
  clearTimeout(slot.timer);
  slot.timer=setTimeout(()=>{slot.textContent='';slot.removeAttribute('aria-label')},1600);
}
function touchNote(n,input=null){
  pendingNoteSave={note:n};
  const slot=document.querySelector('.note-saved');
  if(slot){slot.textContent='…';slot.setAttribute('aria-label','Speichert')}
  n.updated=Date.now();
  const h=noteHistory;
  if(h?.note===n){
    const now=Date.now(),state=JSON.stringify(n);
    h.states.length=h.index+1;
    if(input&&h.last===input&&now-h.time<750&&h.index>0)h.states[h.index]=state;
    else{
      h.states.push(state);
      if(h.states.length>51)h.states.shift();
      h.index=h.states.length-1;
    }
    h.last=input;h.time=now;
    const undo=document.querySelector('[data-note=undo]');
    const redo=document.querySelector('[data-note=redo]');
    if(undo)undo.disabled=false;
    if(redo)redo.disabled=true;
  }
  save();
}
function stepNote(n,delta){
  const h=beginHistory(n),index=h.index+delta;
  document.querySelector('#undo15')?.remove();
  if(!h.states[index])return;
  const snapshot=JSON.parse(h.states[index]);
  h.index=index;h.last=null;
  for(const key of Object.keys(n))if(!Object.hasOwn(snapshot,key))delete n[key];
  Object.assign(n,snapshot,{updated:Date.now()});
  save();render();
}
function checklistEnter(e){
  const el=e.target;
  if(!el.matches('.notes textarea[data-nfield=text]')||e.isComposing||e.shiftKey||e.defaultPrevented)return;
  const {n,p,b,index}=locateNote(el);
  if(b?.kind!=='check')return;
  e.preventDefault();
  const empty=!el.value.trim();
  if(empty){
    b.kind='text';b.done=false;b.text='';
  }else{
    const next={...noteBlock('check'),private:b.private,text:el.value.slice(el.selectionEnd)};
    b.text=el.value.slice(0,el.selectionStart);
    p.blocks.splice(index+1,0,next);
  }
  const i=n.parts.indexOf(p);
  touchNote(n);render();
  const field=document.querySelector(`[data-part="${i}"] [data-block="${index+(empty?0:1)}"] textarea`);
  field.focus();field.setSelectionRange(0,0);
}
let literalNewline=null;
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  if(e.shiftKey){
    literalNewline=e.target;
    setTimeout(()=>{literalNewline=null},0);
  }else if(e.keyCode!==229)checklistEnter(e);
});
document.addEventListener('beforeinput',e=>{
  if(e.target===literalNewline||!e.cancelable)return;
  if(['insertLineBreak','insertParagraph'].includes(e.inputType)||(e.inputType==='insertText'&&e.data==='\n'))checklistEnter(e);
});

document.addEventListener('input',e=>{
  const el=e.target;
  if(!el.closest('.notes'))return;
  if(el.id==='note-search'){
    const q=el.value.trim().toLowerCase();
    for(const card of document.querySelectorAll('.note-card')){
      const n=data.daylo.notes.find(x=>x.id===card.dataset.nid);
      card.hidden=![n.title,n.folder,...n.parts.flatMap(p=>[partName(p),...p.blocks.flatMap(b=>[b.text,b.url])])].join(' ').toLowerCase().includes(q);
    }
    return;
  }
  if(el.dataset.include!==undefined){
    const i=+el.dataset.include;
    if(el.checked)hiddenParts.delete(i);else hiddenParts.add(i);
    document.querySelector('.npreview').textContent=noteMessage(currentNote(),data.daylo.noteStyle,hiddenParts);return;
  }
  const key=el.dataset.nfield;
  if(!key)return;
  const {n,p,b}=locateNote(el);
  if(key==='done'&&b&&el.closest('.read-entry')){
    const prior=b.done;
    undoBar(el.checked?'Abgehakt':'Offen',()=>{if(b.done!==prior){b.done=prior;touchNote(n)}});
  }
  (b||p||n)[key]=el.type==='checkbox'?el.checked:el.value;
  if(key==='day')document.querySelector('.trip-date').outerHTML=dateButton(n);
  if(key==='private'){touchNote(n);render();return}
  if(key==='url'){
    const link=el.nextElementSibling;
    link.hidden=!validLink(el.value);
    link.href=link.hidden?'#':el.value;
  }
  touchNote(n,el.matches('textarea,input:not([type=checkbox])')?el:null);
});
document.addEventListener('change',e=>{
  if(e.target.id==='note-sort'){data.daylo.noteSort=e.target.value;save();render();return}
  if(e.target.id==='note-folder'){
    const n=currentNote();
    if(e.target.selectedOptions[0].hasAttribute('data-add')){e.target.value=n.folder;return addFolder(n)}
    n.folder=e.target.value;touchNote(n);return;
  }
  if(!e.target.matches('.add-block')||!e.target.value)return;
  const {n,p}=locateNote(e.target);
  if(e.target.value==='part')return newPart(n);
  if(e.target.value==='section'){e.target.selectedIndex=0;return editPart(n,p)}
  p.blocks.push(noteBlock(e.target.value));touchNote(n);render();
  document.querySelectorAll('.notes [data-part]')[n.parts.indexOf(p)].querySelectorAll('textarea')[p.blocks.length-1].focus();
});
function newPart(n){
  n.parts.push({...noteSection(),blocks:[noteBlock()]});touchNote(n);render();
  document.querySelector('.notes section:last-of-type .nhead').focus();
}
document.addEventListener('click',e=>{
  for(const d of document.querySelectorAll('.nmenu[open]'))if(!d.contains(e.target))d.open=false;
  const entry=e.target.closest('.read-entry');
  if(entry&&!e.target.closest('a,input')&&!window.getSelection()?.toString())return switchNoteMode(true,entry);
  const el=e.target.closest('[data-note]');
  if(!el)return;
  const a=el.dataset.note;
  const {n,p,b,index,rows}=locateNote(el);
  if(a==='undo'||a==='redo')return stepNote(n,a==='undo'?-1:1);
  if(a==='modify'||a==='finish')return switchNoteMode(a==='modify');
  if(a==='dates')return editTravelDates(n);
  if(a==='folder')return addFolder();
  if(a==='all'||a==='filter'){activeFolder=el.dataset.folder||'';noteTrash=false;return openNote()}
  if(a==='search'){searching=!searching;render();document.getElementById('note-search')?.focus();return}
  if(a==='section')return editPart(n,p);
  if(a==='protect')return passwordSheet('collection',n.id);
  if(a==='area'){editingNote=false;return changeArea(n)}
  if(a==='new')return createNote('',[{...noteSection(),blocks:[noteBlock()]}],activeFolder,'collection');
  if(a==='trip'){const form=document.querySelector('#new-trip');form.hidden=!form.hidden;return}
  if(a==='trash'){noteTrash=!noteTrash;return openNote()}
  if(a==='open'||a==='restore'){
    const x=data.daylo.notes.find(v=>v.id===el.closest('[data-nid]').dataset.nid);
    if(noteTrash&&a==='open')return toast('Zum Bearbeiten zuerst wiederherstellen.');
    if(a==='restore'){x.deleted=false;noteTrash=false;save()}
    return openNote(x);
  }
  if(a==='back')return openNote();
  if(a==='remove'){trashNote(n);return openNote()}
  if(a==='share'||a==='edit'){sharing=a==='share';hiddenParts.clear();window.scrollTo(0,0);return render()}
  if(['whole','onlyToday','choose'].includes(a)){
    hiddenParts.clear();
    n.parts.forEach((v,i)=>{if(a==='choose'||a==='onlyToday'&&v.day!==today())hiddenParts.add(i)});
    return render();
  }
  if(a==='soft'||a==='plain'){data.daylo.noteStyle=a;save();return render()}
  if(['clip','wa','send'].includes(a))return sendNote(n,a);
  if(a==='part')return newPart(n);
  if(a==='pin')n.pin=!n.pin;
  if(a==='fold')p.fold=!p.fold;
  if(a==='delete'){
    if(!confirm((b?'Block':'Abschnitt mit allen Blöcken')+' löschen?'))return;
    const [item]=rows.splice(index,1);
    undoBar(b?'Block gelöscht':'Abschnitt gelöscht',()=>{
      if(rows!==n.parts&&!n.parts.some(part=>part.blocks===rows))return;
      rows.splice(index,0,item);touchNote(n);
    });
  }
  if(a==='copy')rows.splice(index+1,0,structuredClone(b));
  if(a==='up'||a==='down'){
    const to=index+(a==='up'?-1:1);
    if(!rows[to])return;
    rows.splice(to,0,rows.splice(index,1)[0]);
  }
  touchNote(n);render();

});

function relocateBlock(n,from,index,to,slot){
  const source=n.parts[from]?.blocks,target=n.parts[to]?.blocks;
  if(!source?.[index]||!target||slot<0||slot>target.length)return false;
  if(source===target&&slot>index)slot--;
  if(source===target&&slot===index)return false;
  target.splice(slot,0,source.splice(index,1)[0]);
  return true;
}
document.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.drag-block');
  if(!handle||!e.isPrimary||e.button!==0)return;
  e.preventDefault();
  const {n,p,index}=locateNote(handle);
  const source=handle.closest('.nblock');
  handle.setPointerCapture(e.pointerId);
  let frame,y=e.clientY,x=e.clientX,drop;
  function preview(){
    drop?.node.classList.remove('insert-here');
    drop=null;
    const section=document.elementFromPoint(x,y)?.closest('.paper[data-part]');
    if(section){
      const blocks=[...section.querySelectorAll('.nblock')];
      const next=blocks.find(b=>{const r=b.getBoundingClientRect();return r.top+r.height/2>y});
      const node=next||section.querySelector('.add-block')||section;
      drop={node,to:+section.dataset.part,slot:next?+next.dataset.block:n.parts[+section.dataset.part].blocks.length};
      node.classList.add('insert-here');
    }
    if(y<90||y>innerHeight-135)window.scrollBy(0,y<90?-8:8);
    frame=requestAnimationFrame(preview);
  }
  handle.onpointermove=ev=>{
    x=ev.clientX;y=ev.clientY;
    if(!frame&&Math.hypot(x-e.clientX,y-e.clientY)<5)return;
    if(!frame){source.classList.add('lifting');preview()}
  };
  handle.onlostpointercapture=handle.onpointercancel=handle.onpointerup=ev=>{
    cancelAnimationFrame(frame);
    handle.onlostpointercapture=handle.onpointercancel=handle.onpointerup=handle.onpointermove=null;
    source.classList.remove('lifting');drop?.node.classList.remove('insert-here');
    if(ev.type==='pointerup'&&drop&&relocateBlock(n,n.parts.indexOf(p),index,drop.to,drop.slot)){
      touchNote(n);render();
    }
  };
});
