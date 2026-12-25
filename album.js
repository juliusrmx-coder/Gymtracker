'use strict';

// Loaded inside the island. Selection uses the individual uid, never the species id.
function primaryMember(){
  return collection.members.find(m=>m.uid===collection.primaryUid);
}
function distributeXP(amount){
  const primary=primaryMember();
  for(const m of collection.members){
    if(!primary)m.xp+=Math.floor(amount*(m.active?1:.5));
    else m.xp+=m===primary?amount:amount/4;
  }
}
function canEvolve(m){
  return (evolutions[m.id]||[]).some(([id,level])=>petData[id]&&evolutionReady(m,level));
}
function selectPrimary(uid){
  if(!collection.members.some(m=>m.uid===uid))return;
  const previous=collection.primaryUid;
  collection.primaryUid=uid;
  try{
    previewStorage.setItem('gymV06Scollection',JSON.stringify(collection));
  }catch{
    collection.primaryUid=previous;
    note11('Auswahl konnte nicht gespeichert werden.');
    return;
  }
  publishCompanion();
  panel('Team');
}
function publishCompanion(){
  if(parent===window)return;
  const m=primaryMember();
  const info=m?{name:names[m.id]||'Begleiter',level:petLevel(m),xp:m.xp}:null;
  if(m&&petData[m.id]){
    const cv=document.createElement('canvas');
    cv.width=54;cv.height=50;
    marketSprite(cv.getContext('2d'),m.id,27,42,0);
    const image=petImages[m.id+(petData[m.id].Idle?'Idle':'Walk')];
    if(image?.naturalWidth)info.icon=cv.toDataURL();
    else image?.addEventListener('load',publishCompanion,{once:true});
  }
  parent.postMessage({kind:'daylo-companion',info,ready:collection.members.some(canEvolve)},location.origin);
}
function albumPaths(){
  const ids=Object.keys(petData).map(Number);
  const children=new Set(Object.values(evolutions).flat().map(([id])=>id));
  const visited=new Set(),paths=[];
  function walk(id,path){
    if(visited.has(id)||!petData[id])return;
    visited.add(id);
    path.push(id);
    for(const [next] of evolutions[id]||[])walk(next,path);
  }
  for(const id of [...ids.filter(id=>!children.has(id)),...ids]){
    const path=[];
    walk(id,path);
    if(path.length)paths.push(path);
  }
  return paths;
}
function albumHTML(){
  const known=new Set(collection.seen);
  const owned=new Map();
  for(const m of collection.members){
    known.add(m.id);
    if(!owned.has(m.id))owned.set(m.id,[]);
    owned.get(m.id).push(m);
  }
  const paths=albumPaths();
  const all=paths.flat();
  const singles=paths.filter(path=>path.length===1).flat();
  const lines=paths.filter(path=>path.length>1);
  while(singles.length)lines.push(singles.splice(0,3));
  const rows=lines.map(path=>`<div class="dex-path">${path.map(id=>{
    const members=owned.get(id)||[];
    const knownForm=known.has(id);
    const ready=members.some(canEvolve);
    const source=path.find(n=>evolutions[n]?.some(([next])=>next===id));
    const need=evolutions[source]?.find(([next])=>next===id)?.[1];
    return `<button class="dex-entry ${knownForm?'':'silhouette'}" ${members.length?'onclick="findMember('+id+')"':'disabled'}>
      <canvas width="54" height="50" data-dex="${id}" aria-hidden="true"></canvas>
      <b>${knownForm?names[id]||id:'???'}</b>
      <small>${knownForm?'× '+members.length:need?'Lv. '+need:'Unentdeckt'}</small>
      ${ready?'<strong aria-label="Entwicklung bereit">!</strong>':''}
    </button>`;
  }).join('')}</div>`).join('');
  return `<div class="album-head"><button onclick="panel('Team')">← Team</button>
    <b>${all.filter(id=>known.has(id)).length} / ${all.length} entdeckt</b></div>${rows}`;
}
function findMember(id){
  const members=collection.members.filter(m=>m.id===id);
  const target=members.find(canEvolve)||members[0];
  panel('Team');
  const tile=document.querySelector('[data-member="'+target.uid+'"]');
  tile?.scrollIntoView({block:'center'});
  tile?.focus({preventScroll:true});
}
function teamCards(){
  const main=primaryMember();
  return `<div class="album-head"><span>${pets.length} / ${capacity()} aktiv</span>
    <button onclick="panel('Sammelalbum')">Sammelalbum</button></div>
    <div class="row"><button onclick="tab11='Markt';cat11='Pokémon';panel('Markt')">Pokémon-Markt</button><button onclick="resetLens();panel('')">Übersicht</button></div>
    <p class="team-tip">${main?'★ Hauptbegleiter 100 % XP · Alle anderen 25 %':'Wähle einen Hauptbegleiter für volle XP. Alle anderen erhalten dann je 25 %.'}</p>
    <div class="tiles">${collection.members.map(m=>`<div tabindex="-1" data-member="${m.uid}" class="tile ${main===m?'primary-pet':''}">
      <canvas width="54" height="50" data-team="${m.id}"></canvas>
      <b>${names[m.id]} ${canEvolve(m)?'<span aria-label="Entwicklung bereit" class="evo-ready">!</span>':''}</b>
      <small>Nr. ${m.uid} · ${m.active?'Aktiv':'Reserve'}</small>
      <small>Lv. ${petLevel(m)} · ${m.xp.toLocaleString('de-DE')} XP</small>
      ${memberProgress(m)}
      <button class="choose-pet" aria-pressed="${main===m}" onclick="selectPrimary(${m.uid})">${main===m?'★ Hauptbegleiter':'☆ Auswählen'}</button>
      <button onclick="swap11(${m.uid})">${m.active?'In Reserve':'Aktivieren'}</button>${actions19(m)}</div>`).join('')}</div>`;
}
// Use existing frames without the grass pedestal so a hidden form is a silhouette.
function paintAlbum(){
  for(const cv of document.querySelectorAll('[data-dex]')){
    const id=Number(cv.dataset.dex);
    const mode=petData[id].Idle?'Idle':'Walk';
    const ctx=cv.getContext('2d');
    const draw=()=>marketSprite(ctx,id,27,42,0);
    draw();
    const image=petImages[id+mode];
    if(image&&!image.complete)image.addEventListener('load',draw,{once:true});
  }
}
window.addEventListener('load',publishCompanion);
