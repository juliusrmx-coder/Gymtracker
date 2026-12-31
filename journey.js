'use strict';
// Area selection is a view over the existing notes. Never rewrite a plan on load.
function isJourney(n){
  if(n.area)return n.area==='trip';
  return n.parts.some(p=>p.day)||/^(reisen?|ausflüge|trips?|urlaub)$/i.test(n.folder);
}
function changeArea(n){
  n.area=isJourney(n)?'collection':'trip';
  activeFolder='';noteTrash=false;save();
  if(currentNote()===n)openNote();
  else render();
  toast(n.area==='trip'?'Unter Reisen gespeichert':'Unter Listen → Sammlungen gespeichert');
}

const tripBtn=(action,name,cls='')=>`<button type="button" class="${cls}" data-j="${action}">${name}</button>`;
function tripCover(n){
  return n.cover?`<img src="${esc(n.cover)}" alt="">`:'';
}
const journeyNotes=()=>visibleNotes(data.daylo,'',false).filter(isJourney);
function tripTile(n,large){
  const {label,from}=travelRange(n),delta=(Date.parse(from)-Date.parse(today()))/86400000;
  const photo=tripCover(n);
  return `<div class="note-card trip-tile ${large&&photo?'big':''}" data-nid="${esc(n.id)}"><button data-note="open">${photo||ic('compass')}
    <span><strong>${esc(noteName(n))}</strong><small>${label||'Datum offen'}</small></span>
    ${large&&delta>=0?`<b>${delta===0?'Heute':delta===1?'Morgen':'In '+delta+' Tagen'}</b>`:''}</button></div>`;
}
function travelHome(){
  const trips=journeyNotes().sort((a,b)=>(travelRange(a).from||'9999').localeCompare(travelRange(b).from||'9999'));
  const next=trips.filter(n=>travelRange(n).until>=today()),ideas=trips.filter(n=>!travelRange(n).from),past=trips.filter(n=>travelRange(n).until&&travelRange(n).until<today()).reverse();
  const tiles=rows=>rows.map(n=>tripTile(n,false)).join('');

  return `<main class="daily journey">
    <div class="jrow"><h1>Reisen</h1>${tripBtn('new','＋ Neue Reise')}</div>
    ${next.length?tripTile(next[0],true):''}
    ${next.length>1?'<h2>Danach</h2>'+tiles(next.slice(1)):''}
    ${ideas.length?'<h2>Ideen</h2>'+tiles(ideas):''}
    ${trips.length?'':'<p>Speichere eine Idee oder plane einen Ausflug mit Datum.</p>'}
    ${past.length?'<details><summary>Vergangen · '+past.length+'</summary>'+tiles(past)+'</details>':''}
    ${(data.daylo.notes||[]).some(n=>n.deleted&&isJourney(n))?tripBtn('trash','Papierkorb','jmuted'):''}
  </main>`;
}
// Alpha 23 bookmarks remain accessible without loading any external service.
function legacyBookmarks(s){
  if(!s.savedPlaces?.length)return '';
  return `<details class="old-bookmarks"><summary>Gespeicherte Orte · ${s.savedPlaces.length}</summary>
    ${s.savedPlaces.map(p=>{
      const url=validLink(p.url)?p.url:p.wiki?'https://de.wikipedia.org/wiki/'+encodeURIComponent(p.wiki):
        ['baumgartenschneid','breitenstein','brecherspitz','wallberg'].includes(p.id)?'https://www.hoehenrausch.de/berge/'+p.id+'/':'';
      return `<div>${url?readLink(url,p.name):esc(p.name)}<small>${p.lat}, ${p.lon}</small></div>`;
    }).join('')}</details>`;
}
function newJourney(){
  const d=sheet('Reise oder Ausflug',field('Ziel','destination','','required maxlength="100"')+
    field('Von · optional','from','','type="date"')+field('Bis · optional','until','','type="date"')+
    '<small>Ohne Datum bleibt die Reise eine Idee.</small><small role="alert"></small>',v=>{
      const days=v.from?tripDays(v.from,v.until||v.from):[];
      if(!v.destination.trim()||(v.from&&!days.length)||(!v.from&&v.until)){
        d.querySelector('[role=alert]').textContent='Ziel und Zeitraum prüfen (max. 366 Tage).';return false;
      }
      const parts=days.length?days.map(travelPart):[{...noteSection(),blocks:[noteBlock()]}];
      createNote(v.destination.trim(),parts,'Reisen','trip');
    });
}

function journeyTools(n){
  return `<div class="jrow">${tripBtn('pack',ic('checks','sm')+' Packliste','jmuted')}
    <button type="button" aria-label="Reiseoptionen" data-j="extras">•••</button></div>
    ${n.cover?`<details class="jcover"><summary>Titelbild</summary>${tripCover(n)}</details>`:''}`;
}
function travelOptions(n){
  const d=sheet('Reiseoptionen',`<input type="file" accept="image/*" hidden>${tripBtn('cover','Titelbild wählen')}${n.cover?tripBtn('removeCover','Eigenes Bild entfernen'):''}${tripBtn('offline','Offline-Reisemappe')}${tripBtn('area','Zu Sammlungen verschieben')}`);
  const file=d.querySelector('input');
  file.onchange=async()=>{
    if(!file.files[0])return;
    try{
      const cover=await recipePhoto(file.files[0]);
      if(cover.length>600000)throw Error();
      if(!d.open)return;
      n.cover=cover;touchNote(n);d.close();render();
    }catch{toast('Bild nicht lesbar oder zu groß.')}
  };
}
function offlineTrip(n){
  const doc=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(noteName(n))}</title>
  <style>body{font:17px/1.6 system-ui;max-width:680px;margin:auto;padding:20px;overflow-wrap:anywhere}pre{font:inherit;white-space:pre-wrap}img{width:100%;border-radius:14px}small{display:block}a{color:#087356}</style>
  ${n.cover?tripCover(n):''}<pre>${esc(noteMessage(n,'plain',new Set()))}</pre>`;
  const d=sheet('Offline-Reisemappe','<small>Die HTML-Datei enthält deinen Plan und das eigene Titelbild. Private Blöcke bleiben ausgeblendet.</small>'+tripBtn('download','Datei speichern','btn full'));
  d.querySelector('[data-j=download]').onclick=async()=>{
    if(window.Capacitor?.isNativePlatform()){
      try{
        await window.Capacitor.Plugins.DayloExport.writeTrip({json:doc});d.close();toast('Reisemappe gespeichert');
      }catch(err){toast(err.code==='UNIMPLEMENTED'?'Für den HTML-Export bitte APK 24 installieren.':err.message)}
      return;
    }
    const file=new File([doc],'Daylo-Reise.html',{type:'text/html'});
    if(navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-j]');if(!btn)return;
  const {j}=btn.dataset,d=btn.closest('dialog'),n=currentNote();
  switch(j){
    case 'new':return newJourney();
    case 'trash':screen='lists';currentList='';data.daylo.listTab='collections';noteTrash=true;activeFolder='';return render();
    case 'pack':{
      const s=data.daylo;
      const name=n.packingList||'Packliste '+noteName(n);
      const open=title=>{
        if(!s.lists.includes(title))s.lists.push(title);
        n.packingList=title;save();currentList=title;s.listTab='lists';go('lists');
      };
      if(s.lists.includes(name)&&name!=='Einkauf')return open(name);
      return sheet('Packliste anlegen',field('Listenname','name',name,'required maxlength="100"')+
        '<small>Die Packliste ist auch unter Listen erreichbar.</small>',v=>{
          const title=v.name.trim();if(!title||title==='Einkauf')return false;
          open(title);
        });
    }
    case 'extras':return travelOptions(n);
    case 'area':d.close();return changeArea(n);
    case 'cover':return d.querySelector('input').click();
    case 'removeCover':{
      const cover=n.cover;
      delete n.cover;touchNote(n);d.close();
      undoBar('Bild entfernt',()=>{if(!n.cover){n.cover=cover;touchNote(n)}});
      return render();
    }
    case 'offline':d.close();return offlineTrip(n);
  }
});
