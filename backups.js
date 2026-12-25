'use strict';

// Independent IndexedDB records. Never include old snapshots inside a new export.
const archiveKey='daylo-snapshots-v1';
let archive=[], archiveError=false, restoring=false, backupTimer;
let archiveWork=Promise.resolve();
function snapshot(){
  return {backupFormat:'GymTrackerBackup',backupVersion:2,appVersion:APP_VERSION,
    exportedAt:new Date().toISOString(),data:structuredClone(data),island:islandBackup()};
}
function rotateSnapshots(rows,entry){
  if(entry.key==='before')return [entry,...rows.filter(r=>r.key!=='before')];
  const before=rows.filter(r=>r.key==='before');
  const days=rows.filter(r=>r.key!=='before');
  const last=days[0]?.backup;
  if(last&&JSON.stringify([last.data,last.island])===JSON.stringify([entry.backup.data,entry.backup.island]))return rows;
  return [...before,entry,...days.filter(r=>r.key!==entry.key).slice(0,6)];
}
function archiveTransaction(entry){
  if(storageMethod==='localstorage'){
    const rows=JSON.parse(localStorage.getItem(archiveKey)||'[]');
    const next=entry?rotateSnapshots(rows,entry):rows;
    if(next!==rows)localStorage.setItem(archiveKey,JSON.stringify(next));
    return Promise.resolve(next);
  }
  if(!db||storageMethod!=='indexeddb')throw Error('Kein dauerhafter Speicher');
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(DB_STORE,entry?'readwrite':'readonly');
    const store=tx.objectStore(DB_STORE),read=store.get(archiveKey);
    let next;
    read.onsuccess=()=>{
      const rows=read.result||[];
      next=entry?rotateSnapshots(rows,entry):rows;
      if(next!==rows)store.put(next,archiveKey);
    };
    tx.oncomplete=()=>resolve(next);
    tx.onabort=()=>reject(tx.error);
  });
}
function updateArchive(key){
  archiveWork=archiveWork.then(async()=>{
    try{
      const entry=key?{key,backup:snapshot()}:null;
      archive=await archiveTransaction(entry);
      archiveError=false;
    }catch{archiveError=true}
    const slot=document.getElementById('backup-status');
    if(slot)slot.innerHTML=archiveStatus();
    return !archiveError;
  });
  return archiveWork;
}
function scheduleBackup(){
  if(!data||!islandReady||restoring||storageMethod==='memory')return;
  clearTimeout(backupTimer);
  backupTimer=setTimeout(()=>updateArchive(today()),500);
}
window.addEventListener('storage',e=>{
  if(islandKeys.includes(e.key))scheduleBackup();
});
function archiveStatus(){
  const last=archive.find(r=>r.key!=='before');
  return `<p class="helper">${archiveError?'Lokale Sicherung fehlgeschlagen. Bitte Datei exportieren.':
    last?'Zuletzt gesichert am '+dateTime(Date.parse(last.backup.exportedAt)):'Noch keine automatische Sicherung.'}</p>
    ${archive.length?`<details><summary>Gespeicherte Stände</summary>
      ${archive.map(r=>`<button class="job" data-do="restore-local" data-list="${esc(r.key)}">
      <span>${r.key==='before'?'Vor dem Import · ':''}${dateTime(Date.parse(r.backup.exportedAt))}</span>${ic('history','sm')}</button>`).join('')}
    </details>`:''}`;
}
function localBackupsPanel(){
  return `<section class="panel"><h2>Lokale Sicherungen</h2>
    <div id="backup-status">${archiveStatus()}</div>
    <p class="helper">Bis zu sieben Tagesstände bei Änderungen. Vor jedem Import legt Daylo zusätzlich eine Sicherung an.</p>
    <p class="helper">Bei Deinstallation oder Löschen der App-Daten gehen lokale Sicherungen verloren. Exportiere vorher eine Datei außerhalb der App.</p></section>`;
}
function restoreLocal(key){
  const row=archive.find(r=>r.key===key);
  if(row)return importBackup(new Blob([JSON.stringify(row.backup)],{type:'application/json'}));
}
function importSummary(parsed,d){
  const [collection,world,economy]=islandKeys.map(k=>parsed.island?.[k]);
  const parts=[`${d.sessions.length} Trainings · ${d.bodyEntries.length} Gewichtseinträge`];
  if(d.daylo){
    const s=d.daylo;
    parts.push(`${s.tasks.filter(t=>!t.list).length} Aufgaben · ${s.lists.length} Listen · ${s.notes?.length||0} Notizen · ${s.recipes.length} Rezepte · ${s.shifts.length} Einsätze`);
  }else parts.push('GymWorld-Import · Deine Daylo-Listen und Alltagsdaten bleiben erhalten.');
  if(parsed.backupVersion===2){
    parts.push(`${collection?.members.length||0} Begleiter · ${world?.coins??0} Coins · ${economy?.xp??0} Insel-XP`);
    parts.push(world?`Inselstufe ${world.stage+1} · ${world.owned.length} gekaufte oder freigeschaltete Objekte`:'Kein Inselstand. Die aktuelle Insel wird zurückgesetzt.');
  }else parts.push('Version 1 ohne Inseldaten. Die vorhandene Insel bleibt erhalten.');
  return parts.join('\n');
}
async function downloadSnapshot(){
  const backup=snapshot(),name=`Daylo_Backup_${today()}.json`;
  backup.data.lastBackupAt=backup.exportedAt;
  const json=JSON.stringify(backup,null,2);
  if(window.Capacitor?.isNativePlatform()){
    await window.Capacitor.Plugins.DayloExport.write({name,json});
  }else{
    const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  data.lastBackupAt=backup.exportedAt;save();render();
  toast(window.Capacitor?.isNativePlatform()?'Backup gespeichert.':'Download gestartet.');
}
