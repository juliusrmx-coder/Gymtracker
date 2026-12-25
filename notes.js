'use strict';
const noteKinds={text:'Text',event:'Uhrzeit',idea:'Idee',link:'Link',check:'Checkliste',cost:'Kosten',stamp:'Zeitstempel'};
let noteId='',sharing=false,hiddenParts=new Set(),noteTrash=false;
const currentNote=()=>data.daylo.notes?.find(n=>n.id===noteId);
const noteSection=(title='',day='')=>({title,day,blocks:[]});
const noteBlock=(kind='text')=>({kind,text:'',url:'',time:'',price:'',done:false,private:false,
  stamp:kind==='stamp'?dateTime(Date.now()):''});
function validNotes(s){
  if(s.noteStyle!==undefined&&!['plain','soft'].includes(s.noteStyle))return false;
  if(s.notes===undefined)return true;
  const str=v=>typeof v==='string';
  return Array.isArray(s.notes)&&s.notes.every(n=>n&&str(n.id)&&n.id&&str(n.title)&&str(n.folder)
    &&Number.isFinite(n.created)&&Number.isFinite(n.updated)&&Array.isArray(n.parts)
    &&n.parts.every(p=>p&&str(p.title)&&(!p.day||isoDate(p.day))&&Array.isArray(p.blocks)
      &&p.blocks.every(b=>b&&Object.hasOwn(noteKinds,b.kind)&&['text','url','time','price','stamp'].every(k=>str(b[k]))
        &&typeof b.private==='boolean'&&typeof b.done==='boolean')))
    &&new Set(s.notes.map(n=>n.id)).size===s.notes.length;
}
const partName=p=>[p.day&&dayAt(p.day).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),p.title.trim()].filter(Boolean).join(' · ');
const euros=v=>Number(v).toLocaleString('de-DE',{style:'currency',currency:'EUR'});
function noteMessage(n,style,skip,whatsapp=false){
  const bold=v=>whatsapp&&v?'*'+v+'*':v;
  const lines=[bold(n.title.trim()||'Notiz')];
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
      if(validLink(b.url))line+=(line?'\n':'')+b.url.trim();
      if(line)rows.push(line);
    }
    if(!rows.length)return;
    const title=partName(p);
    if(title)rows.unshift((style==='soft'?(p.day?'📅 ':'▪️ '):'')+bold(title));
    lines.push(rows.join('\n'));
  });
  if(count)lines.push(bold('Gesamt · '+euros(total/100)));
  return lines.join('\n\n');
}
function morePage(){
  return `<main class="daily"><h1>Mehr</h1>${[['work','case','Arbeit'],['recipes','book','Rezepte'],['household','home','Haushalt'],['settings','settings','Einstellungen']].map(([id,icon,label])=>
    `<button class="job panel" data-action="navigate" data-screen="${id}">${ic(icon)}<strong>${label}</strong>${ic('chevron-right','sm')}</button>`).join('')}</main>`;
}
const nb=(action,label,cls='')=>`<button type="button" class="${cls}" data-note="${action}">${label}</button>`;
function notesPage(){
  const notes=data.daylo.notes||[],n=currentNote();
  let body;
  if(n)body=sharing?sharePage(n):noteEditor(n,notes);
  else{
    const list=notes.filter(x=>!!x.deleted===noteTrash).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||b.updated-a.updated);
    body=`<div class="section-title"><h1>${noteTrash?'Papierkorb':'Notizen'}</h1>${nb('trash',noteTrash?'Zurück':'Papierkorb')}</div>
    ${noteTrash?'':`<div class="note-row">${nb('new','+ Notiz','btn')}${nb('trip','+ Reise planen','btn secondary')}</div>
    <form id="new-trip" class="panel" hidden><h2>Reise planen</h2>
      <input class="field" placeholder="Reiseziel" name="destination" required>
      <div class="note-row"><label>Von<input class="field" type="date" name="from" required></label>
      <label>Bis<input class="field" type="date" name="until" required></label></div>
      <button class="btn full">Tagesabschnitte erstellen</button></form>`}
    ${list.length?`<input class="field" id="note-search" placeholder="Notizen und Ordner suchen">
    ${list.map(x=>`<div class="panel note-card" data-nid="${esc(x.id)}">
    <button data-note="open"><small>${esc(x.folder||'Notizen')} · ${dateTime(x.updated)}</small>
    <h2>${x.pin?'★ ':''}${esc(x.title||'Ohne Titel')}</h2>
    <small>${esc(x.parts.map(partName).filter(Boolean)[0]||x.parts.flatMap(p=>p.blocks).find(b=>!b.private&&b.text)?.text.slice(0,90)||'')}</small></button>
    ${noteTrash?nb('restore','Wiederherstellen'):''}</div>`).join('')}`:`<p class="helper">${noteTrash?'Der Papierkorb ist leer.':'Halte eine Idee fest oder starte mit einem Abschnitt für jeden Reisetag.'}</p>`}`;
  }
  return `<main class="daily notes">${body}</main>`;
}
function noteEditor(n,notes){
  return `<div class="note-row">${nb('back','‹ Notizen') }${nb('pin',n.pin?'★ Angeheftet':'Anheften')}${nb('share','Teilen','btn')}</div>
    <input class="ntitle" placeholder="Titel" data-nfield="title" value="${esc(n.title)}">
    <small>Erstellt am ${dateTime(n.created)}</small>
    <input class="field" data-nfield="folder" list="folders" value="${esc(n.folder)}" placeholder="Ordner">
    <datalist id="folders">${[...new Set(notes.map(x=>x.folder).filter(Boolean))].map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>
    ${n.parts.map((p,i)=>`<section class="panel" data-part="${i}">
      <div class="note-row"><input data-nfield="title" value="${esc(p.title)}" placeholder="Abschnitt" class="nhead">
      ${nb('fold',p.fold?'Öffnen':'Schließen')}</div>
      ${p.fold?esc(partName(p)):`<input aria-label="Datum" type="date" data-nfield="day" value="${esc(p.day)}">
      ${p.blocks.map(blockEditor).join('')}
      <div class="note-row"><select class="field" aria-label="Block hinzufügen"><option value="">+ Block hinzufügen</option>
      ${Object.entries(noteKinds).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
      <details><summary>Abschnitt</summary>${nb('up','Hoch') }${nb('down','Runter') }${nb('delete','Löschen')}</details></div>`}</section>`).join('')}
    <div class="note-row">${nb('part','+ Abschnitt','btn secondary')}${nb('remove','In Papierkorb')}</div>`;
}
function blockEditor(b,j){
  const field=(k,type,label)=>`<input type="${type}" aria-label="${label}" placeholder="${label}" data-nfield="${k}" value="${esc(b[k])}" ${type==='number'?'step="0.01"':''}>`;
  return `<div class="nblock" data-block="${j}"><div class="note-row">
    <small>${b.stamp||''?esc(b.stamp):noteKinds[b.kind]}</small>
    <label><input type="checkbox" data-nfield="private" ${b.private?'checked':''}> Privat</label>
    <details><summary>Optionen</summary>${nb('up','Hoch')}${nb('down','Runter')}${nb('copy','Duplizieren')}${nb('delete','Löschen')}</details></div>
    ${b.kind==='event'?field('time','time','Uhrzeit'):b.kind==='cost'?field('price','number','Betrag in €'):''}
    <div class="note-row">${b.kind==='check'?`<input type="checkbox" data-nfield="done" aria-label="Erledigt" ${b.done?'checked':''}>`:''}
    <textarea data-nfield="text" rows="2" placeholder="${b.kind==='link'?'Linktitel':'Schreib etwas …'}">${esc(b.text)}</textarea></div>
    ${b.kind==='link'?`${field('url','url','https://…')}<a target="_blank" rel="noopener noreferrer" ${validLink(b.url)?`href="${esc(b.url)}"`:'hidden'}>Link öffnen ↗</a>`:''}</div>`;
}
function sharePage(n){
  const soft=data.daylo.noteStyle==='soft';
  return `<div class="note-row">${nb('edit','‹ Zurück')}<h2>Notiz teilen</h2></div>
    <div class="note-row">${nb('plain','Minimalistisch','btn'+(soft?' secondary':''))}${nb('soft','Dezent','btn'+(!soft?' secondary':''))}</div>
    <div class="panel"><h2>Abschnitte</h2>
    ${n.parts.map((p,i)=>`<label class="nchoice"><input type="checkbox" data-include="${i}" ${hiddenParts.has(i)?'':'checked'}>${esc(partName(p)||'Abschnitt '+(i+1))}</label>`).join('')}
    <small>Private Blöcke werden nie mitgeschickt.</small></div>
    <div class="note-row">${nb('clip','Kopieren','btn secondary')}${nb('wa','WhatsApp','btn')}${nb('send','Weitere')}</div>
    <h2>Vorschau</h2><div class="panel npreview">${esc(noteMessage(n,data.daylo.noteStyle,hiddenParts))}</div>`;
}
async function sendNote(n,action){
  const text=noteMessage(n,data.daylo.noteStyle,hiddenParts,action==='wa');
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
function openNote(n){
  noteId=n?.id||'';sharing=false;hiddenParts.clear();
  window.scrollTo(0,0);render();
}
function createNote(title,parts,folder=''){
  const n={id:uid(),title,folder,created:Date.now(),updated:Date.now(),parts};
  (data.daylo.notes??=[]).push(n);save();openNote(n);
  document.querySelector('.notes .ntitle').focus();
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='new-trip')return;
  e.preventDefault();
  const {destination,from,until}=Object.fromEntries(new FormData(e.target));
  if(until<from)return toast('Das Ende liegt vor dem Start.');
  const parts=[];
  for(let i=0;i<366;i++){
    const day=dateKey(dayAt(from,i));
    const part=noteSection('',day);part.blocks.push(noteBlock('event'));parts.push(part);
    if(day===until)return createNote(destination,parts,'Reisen');
  }
  toast('Bitte höchstens 366 Tage auswählen.');
});
function locateNote(el){
  const n=currentNote(),i=el.closest('[data-part]')?.dataset.part,j=el.closest('[data-block]')?.dataset.block;
  const p=n?.parts[i],b=p?.blocks[j];
  return {n,p,b,index:Number(j??i),rows:b?p.blocks:n?.parts};
}
function touchNote(n){n.updated=Date.now();save()}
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
  (b||p||n)[key]=el.type==='checkbox'?el.checked:el.value;
  if(key==='url'){
    const link=el.nextElementSibling;
    link.hidden=!validLink(el.value);
    link.href=link.hidden?'#':el.value;
  }
  touchNote(n);
});
document.addEventListener('change',e=>{
  if(!e.target.matches('.notes select')||!e.target.value)return;
  const {n,p}=locateNote(e.target);
  p.blocks.push(noteBlock(e.target.value));touchNote(n);render();
  document.querySelectorAll('.notes [data-part]')[n.parts.indexOf(p)].querySelectorAll('textarea')[p.blocks.length-1].focus();
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-note]');
  if(!el)return;
  const a=el.dataset.note;
  const {n,p,b,index,rows}=locateNote(el);
  if(a==='new')return createNote('',[{...noteSection(),blocks:[noteBlock()]}]);
  if(a==='trip'){const form=document.querySelector('#new-trip');form.hidden=!form.hidden;return}
  if(a==='trash'){noteTrash=!noteTrash;return openNote()}
  if(a==='open'||a==='restore'){
    const x=data.daylo.notes.find(v=>v.id===el.closest('[data-nid]').dataset.nid);
    if(noteTrash&&a==='open')return toast('Zum Bearbeiten zuerst wiederherstellen.');
    if(a==='restore'){x.deleted=false;noteTrash=false;save()}
    return openNote(x);
  }
  if(a==='back')return openNote();
  if(a==='remove'){n.deleted=true;save();return openNote()}
  if(a==='share'||a==='edit'){sharing=a==='share';hiddenParts.clear();window.scrollTo(0,0);return render()}
  if(a==='soft'||a==='plain'){data.daylo.noteStyle=a;save();return render()}
  if(['clip','wa','send'].includes(a))return sendNote(n,a);
  if(a==='part')n.parts.push(noteSection());
  if(a==='pin')n.pin=!n.pin;
  if(a==='fold')p.fold=!p.fold;
  if(a==='delete'){
    if(!confirm((b?'Block':'Abschnitt mit allen Blöcken')+' löschen?'))return;
    rows.splice(index,1);
  }
  if(a==='copy')rows.splice(index+1,0,structuredClone(b));
  if(a==='up'||a==='down'){
    const to=index+(a==='up'?-1:1);
    if(!rows[to])return;
    rows.splice(to,0,rows.splice(index,1)[0]);
  }
  touchNote(n);render();
  if(a==='part')document.querySelector('.notes section:last-of-type .nhead').focus();
});
