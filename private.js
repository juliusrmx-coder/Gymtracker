'use strict';
// Only authenticated ciphertext is stored in the shared model. Private editors
// use their own short-lived copy, never the public list and note renderers.
const lockText=new TextEncoder();
function toBase64(bytes){
  let s='';
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s);
}
const fromBase64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function validLocks(rows){
  const encoded=x=>typeof x==='string'&&x.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(x);
  return rows===undefined||Array.isArray(rows)&&rows.every(r=>[1,2].includes(r?.version)&&['list','collection'].includes(r.kind)
    &&encoded(r.salt)&&r.salt.length===24&&encoded(r.iv)&&r.iv.length===16&&encoded(r.box)&&r.box.length>=24);
}
async function lockKey(password,salt){
  const seed=await crypto.subtle.importKey('raw',lockText.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:fromBase64(salt),hash:'SHA-256',iterations:600000},
    seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function lockParams(r){
  return {name:'AES-GCM',iv:fromBase64(r.iv),additionalData:lockText.encode('daylo-private-v'+r.version+':'+r.kind)};
}
async function sealRecord(kind,value,key,salt,version=2){
  const r={version,kind,salt,iv:toBase64(crypto.getRandomValues(new Uint8Array(12)))};
  r.box=toBase64(new Uint8Array(await crypto.subtle.encrypt(lockParams(r),key,lockText.encode(JSON.stringify(value)))));
  return r;
}
async function readRecord(r,key){
  const raw=await crypto.subtle.decrypt(lockParams(r),key,fromBase64(r.box));
  return JSON.parse(new TextDecoder().decode(raw));
}
function privateTiles(kind){
  let count=0;
  return (data.daylo.locked||[]).map((r,i)=>r.kind!==kind?'':`<button type="button" class="vault-tile" data-unlock="${i}">${ic('lock')}<span>${kind==='list'?'Private Liste':'Private Sammlung'} ${++count}<small>${r.version===2?'PIN':'Passwort'} erforderlich</small></span>${ic('chevron-right','sm')}</button>`).join('');
}
function privateContent(s,kind,id){
  if(kind==='list'){
    if(id==='Einkauf'||!s.lists.includes(id))return;
    return {name:id,items:s.tasks.filter(t=>t.list===id)};
  }
  return s.notes?.find(n=>n.id===id);
}
function removePublic(s,kind,id,r){
  if(kind==='list'){
    s.lists=s.lists.filter(l=>l!==id);
    s.tasks=s.tasks.filter(t=>t.list!==id);
    for(const n of s.notes||[])if(n.packingList===id)delete n.packingList;
  }else s.notes=s.notes.filter(n=>n.id!==id);
  (s.locked??=[]).push(r);
}
// Match historical free lists by name and collections by their stable id.
// Preserve each snapshot's own data and use a distinct IV for every version.
async function protectHistory(rows,kind,id,key,salt){
  const next=structuredClone(rows);
  for(const entry of next){
    const s=entry.backup.data.daylo;
    if(!s)continue;
    const value=privateContent(s,kind,id);
    if(value)removePublic(s,kind,id,await sealRecord(kind,value,key,salt));
  }
  return next;
}
async function writeProtected(next){
  if(storageMethod==='indexeddb'){
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(DB_STORE,'readwrite'),store=tx.objectStore(DB_STORE);
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      try{store.put(next,archiveKey);store.put(data,DB_KEY)}catch(err){tx.abort();reject(err)}
    });
  }else if(storageMethod==='localstorage'){
    const old=localStorage.getItem(archiveKey);
    localStorage.setItem(archiveKey,JSON.stringify(next));
    try{localStorage.setItem('gymtracker-state',JSON.stringify(data))}
    catch(err){if(old===null)localStorage.removeItem(archiveKey);else localStorage.setItem(archiveKey,old);throw err}
  }else throw Error();
}
function guardContent(kind,id,key,salt,d){
  const owner=data.daylo;
  const job=archiveWork.then(async()=>{
    const history=await archiveTransaction();
    const next=await protectHistory(history,kind,id,key,salt);
    const value=privateContent(owner,kind,id);
    if(!value)throw Error();
    const r=await sealRecord(kind,value,key,salt);
    if(!d.open||owner!==data.daylo||document.hidden)return false;
    const before={lists:owner.lists,tasks:owner.tasks,notes:owner.notes,locked:owner.locked};
    owner.locked=[...(owner.locked||[])];
    if(kind==='list'&&owner.notes)owner.notes=owner.notes.map(n=>n.packingList===id?{...n}:n);
    removePublic(owner,kind,id,r);
    clearTimeout(saveTimer);
    try{await writeProtected(next)}
    catch(err){Object.assign(owner,before);throw err}
    archive=next;
    currentList='';noteId='';noteHistory=null;editingNote=false;sharing=false;pendingNoteSave=null;
    document.getElementById('undo15')?.remove();
    screen='lists';chooseListTab(kind==='list'?'lists':'collections');
    return true;
  });
  archiveWork=job.catch(()=>false);
  return job;
}
function validPin(value){
  return typeof value==='string'&&/^[0-9]{4,12}$/.test(value);
}
function passwordSheet(kind,id,record,change){
  if(!window.crypto?.subtle||storageMethod==='memory')return toast('Sicherer lokaler Speicher ist nicht verfügbar.');
  const setup=!record,pin=setup||record.version===2,label=pin?'PIN':'Passwort';
  const attrs=pin?'inputmode="numeric" pattern="[0-9]{4,12}" minlength="4" maxlength="12"':'';
  const d=sheet(setup?'PIN festlegen':'Entsperren',`
    ${setup?'<small>Wähle 4 bis 12 Ziffern. Titel und Inhalte werden verschlüsselt. Ohne PIN ist keine Wiederherstellung möglich.</small>':''}
    <label>${label}<input class="field" type="password" name="secret" ${attrs} autocomplete="${pin?'off':'current-password'}" required autofocus></label>
    ${setup?`<label>PIN wiederholen<input class="field" type="password" name="repeat" ${attrs} autocomplete="off" required></label>
    <small>${change?'Ältere Sicherungen behalten ihren bisherigen Schutz.':'Passende lokale Sicherungen werden mitgeschützt. Frühere Exporte bleiben unverändert.'}</small>`:''}
    <strong role="alert"></strong><button class="btn full">${setup?'PIN speichern':'Öffnen'}</button>`);
  d.classList.add('private-dialog');
  const f=d.querySelector('form'),err=f.querySelector('[role=alert]'),submit=f.querySelector('.btn');
  f.noValidate=true;
  f.onsubmit=async e=>{
    e.preventDefault();if(submit.disabled)return;
    const pw=f.elements.secret.value;
    if(pin&&!validPin(pw)){err.textContent='Bitte 4 bis 12 Ziffern eingeben.';return}
    if(setup&&pw!==f.elements.repeat.value){
      err.textContent='Die PINs stimmen nicht überein.';return;
    }
    submit.disabled=true;err.textContent='';
    try{
      const salt=record?.salt||toBase64(crypto.getRandomValues(new Uint8Array(16)));
      const key=await lockKey(pw,salt);
      if(!d.open||document.hidden)return;
      if(setup){
        if(change){
          if(!await change(key,salt,d))throw Error();
          d.close();return;
        }
        if(!await guardContent(kind,id,key,salt,d))return;
        d.close();toast('Geschützt');
      }else{
        const value=await readRecord(record,key);
        if(!d.open||document.hidden||!data.daylo.locked?.includes(record))return;
        d.close();privateEditor(record,value,key);
      }
    }catch{
      err.textContent=setup?'Speichern fehlgeschlagen. Schutz nicht eingerichtet.':label+' falsch oder Daten beschädigt.';
      f.reset();f.elements.secret.focus();
    }finally{submit.disabled=false}
  };
}
function privateEditor(record,value,key){
  const list=record.kind==='list',state=data.daylo;
  const d=sheet(list?'Private Liste':'Private Sammlung',`
    <input required class="field" name="title" aria-label="Titel" autocomplete="off">
    <div class="private-items"></div>
    <div class="private-add"><button type="button" data-more="text">＋ Eintrag</button>
    ${list?'':'<button type="button" data-more="link">＋ Link</button>'}</div>
    <small>Speichere Änderungen vor dem Schließen oder App-Wechsel. Beim Verlassen wird sofort gesperrt.</small>
    <strong role="alert"></strong><button class="btn full">Speichern & sperren</button>
    <button type="button" data-change-pin>${record.version===1?'Auf PIN umstellen':'PIN ändern'}</button>
    <button type="button" data-reveal>Schutz entfernen</button>`);
  d.classList.add('private-dialog');
  const f=d.querySelector('form'),title=f.elements.title,container=f.querySelector('.private-items'),error=f.querySelector('[role=alert]');
  title.value=list?value.name:value.title;
  if(!list)title.required=false;
  function draw(){
    container.replaceChildren();
    function row(items,item){
      const wrap=document.createElement('div');wrap.className='private-line';
      if(list||item.kind==='check'){
        const check=document.createElement('input');check.type='checkbox';check.checked=!!item.done;check.ariaLabel='Erledigt';
        check.onchange=()=>item.done=list?(check.checked?today():''):check.checked;
        wrap.append(check);
      }
      const fields=document.createElement('div');wrap.append(fields);
      for(const prop of list?['title']:['text',...((item.kind==='link'||item.url)?['url']:[])]){
        const el=document.createElement(prop==='url'?'input':'textarea');
        el.className='field';el.autocomplete='off';el.spellcheck=false;el.placeholder=prop==='url'?'https://…':'Eintrag';
        if(prop==='url')el.type='url';else el.rows=2;
        el.value=item[prop]||'';el.oninput=()=>item[prop]=el.value;fields.append(el);
      }
      if(!list&&(item.price||item.time||item.stamp||item.private)){
        const extra=document.createElement('small');extra.textContent=[item.time,item.stamp,item.price&&item.price+' €',item.private?'Privat':''].filter(Boolean).join(' · ');fields.append(extra);
      }
      const del=document.createElement('button');del.type='button';del.innerHTML=ic('trash');del.ariaLabel='Eintrag entfernen';
      del.onclick=()=>{if(confirm('Eintrag entfernen?')){
        const pos=items.indexOf(item);
        items.splice(pos,1);draw();
        undoBar('Eintrag gelöscht',()=>{items.splice(pos,0,item);draw()},d);
      }};
      wrap.append(del);container.append(wrap);
    }
    if(list)value.items.forEach(t=>row(value.items,t));
    else for(const part of value.parts){
      if(part.title||part.day){const h=document.createElement('strong');h.textContent=partName(part);container.append(h)}
      part.blocks.forEach(b=>row(part.blocks,b));
    }
  }
  draw();
  for(const b of f.querySelectorAll('[data-more]'))b.onclick=()=>{
    if(list)value.items.push({title:'',list:value.name,priority:0});
    else{
      if(!value.parts.length)value.parts.push(noteSection());
      value.parts.at(-1).blocks.push(noteBlock(b.dataset.more));
    }
    draw();container.querySelector('.private-line:last-child textarea')?.focus();
  };
  let busy=false;
  async function commit(reveal,newKey,newSalt,promptDialog){
    if(busy||!f.reportValidity()||!d.open||state!==data.daylo)return;
    const name=title.value.trim();
    if(list&&!name){error.textContent='Bitte einen Titel eingeben.';return}
    if(list&&reveal&&state.lists.some(l=>l.toLowerCase()===name.toLowerCase())){error.textContent='Dieser Name ist bereits vergeben. Bitte umbenennen.';return}
    if(reveal&&!confirm('Titel und Inhalt wieder ohne Schutz anzeigen und in künftigen Sicherungen unverschlüsselt speichern?'))return;
    busy=true;
    const index=state.locked.indexOf(record);
    if(index<0)return;
    const output=structuredClone(value);
    if(list){output.name=name;output.items=output.items.filter(t=>t.title.trim());output.items.forEach(t=>t.list=name)}
    else{output.title=title.value;output.updated=Date.now();output.area='collection'}
    const previous={locked:state.locked,lists:state.lists,tasks:state.tasks,notes:state.notes};
    try{
      const next=reveal?null:await sealRecord(record.kind,output,newKey||key,newSalt||record.salt,newKey?2:record.version);
      if(!d.open||document.hidden||(promptDialog&&!promptDialog.open))return;
      if(data.daylo!==state||state.locked[index]!==record)return;
      state.locked=state.locked.slice();
      if(reveal){
        state.locked.splice(index,1);
        if(list){state.lists=[...state.lists,name];state.tasks=[...state.tasks,...output.items]}
        else state.notes=[...(state.notes||[]),output];
      }else state.locked[index]=next;
      if(!await persist()){Object.assign(state,previous);throw Error()}
      d.close();render();toast(reveal?'Schutz entfernt':'Gespeichert und gesperrt');return true;
    }catch{error.textContent='Speichern fehlgeschlagen.'}finally{busy=false}
  }
  f.onsubmit=e=>{e.preventDefault();commit(false)};
  f.querySelector('[data-change-pin]').onclick=()=>{
    if(busy||!f.reportValidity())return;
    if(list&&!title.value.trim()){error.textContent='Bitte einen Titel eingeben.';return}
    passwordSheet(record.kind,null,null,(k,s,dialog)=>commit(false,k,s,dialog));
  };
  f.querySelector('[data-reveal]').onclick=()=>commit(true);
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-unlock]');
  if(!btn)return;
  const record=data.daylo.locked?.[+btn.dataset.unlock];
  if(record)passwordSheet(record.kind,null,record);
});
function closePrivateDialogs(){
  for(const d of document.querySelectorAll('dialog.private-dialog')){
    d.close();d.replaceChildren();d.remove();
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)closePrivateDialogs()});
window.addEventListener('pagehide',closePrivateDialogs);
