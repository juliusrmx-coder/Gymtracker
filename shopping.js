'use strict';

// First match whole product words, then try conservative typing corrections.
const aisles = {
  'Obst & Gemüse': 'apfel äpfel birne birnen banana banane bananen orange orangen mandarine mandarinen zitrone zitronen limette limetten pfirsich pfirsiche ananas mango melone wassermelone beeren erdbeeren himbeeren blaubeeren heidelbeeren trauben weintrauben kiwi kiwis avocado avocados obst gemüse tomate tomaten cherrytomaten cocktailtomaten gurke gurken salatgurke paprika salat eisbergsalat feldsalat kopfsalat rucola möhre möhren karotte karotten kartoffel kartoffeln süßkartoffeln zwiebel zwiebeln frühlingszwiebeln knoblauch lauch porree ingwer broccoli brokkoli blumenkohl zucchini aubergine champignons pilze spargel spinat kohl kohlrabi radieschen kürbis sellerie basilikum petersilie schnittlauch kräuter chili',
  'Backwaren': 'brot brötchen baguette vollkornbrot toast toastbrot broetchen semmeln laugenstange brezel croissant croissants fladenbrot knäckebrot',
  'Kühlregal & Eier': 'milch vollmilch hafermilch haferdrink mandelmilch sojamilch butter margarine käse gouda parmesan mozzarella feta frischkäse hüttenkäse scheibenkäse joghurt jogurt naturjoghurt skyr quark magerquark pudding sahne schlagsahne schmand kefir buttermilch ei eier tofu hummus',
  'Fleisch & Fisch': 'fleisch hack hackfleisch rindfleisch steak hähnchen hähnchenbrust hähnchenbrustfilet huhn putenbrust schinken salami wurst würstchen speck bacon fisch lachs garnelen',
  'Vorrat': 'nudeln pasta spaghetti penne reis couscous bulgur mehl haferflocken müsli cornflakes zucker salz pfeffer öl olivenöl rapsöl essig gewürze backpulver hefe bohnen linsen kichererbsen mais erbsen thunfisch passata tomatenmark tomatensauce ketchup senf mayo mayonnaise pesto marmelade honig nutella erdnussbutter kokosmilch wraps kaffee tee',
  'Tiefkühlung': 'tk tiefkühl tiefkühlpizza pizza eis eiscreme pommes fischstäbchen tiefkühlgemüse',
  'Snacks': 'chips nüsse mandeln schokolade gummibärchen kekse cracker schokoriegel proteinriegel',
  'Getränke': 'wasser mineralwasser sprudel limo cola limonade saft apfelsaft orangensaft bier wein sekt eistee getränke',
  'Drogerie & Haushalt': 'seife spülmittel spüli toilettenpapier klopapier küchenrolle waschmittel müllbeutel müllsäcke shampoo duschgel zahnpasta zahnbürste deo taschentücher reiniger schwämme spültabs backpapier',
  'Sonstiges': ''
};
const standardRoute=Object.keys(aisles);
function productKey(text){
  return text.toLowerCase().replaceAll('ä','a').replaceAll('ö','o').replaceAll('ü','u')
    .replaceAll('ß','ss').replace(/[^a-z]+/g,' ').split(' ')
    .filter(w=>w&&!/^(x|kg|g|ml|l|liter|gramm|stuck|stk|bund|packung|packungen|pack|bio|dose|dosen|flasche|flaschen|becher|glas|frisch|frische|frischen)$/.test(w)).join(' ');
}
const groceries=new Map();
for(const [group,words] of Object.entries(aisles))
  for(const word of words.split(' '))if(word){
    groceries.set(productKey(word),group);
    groceries.set(productKey(word.replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue')),group);
  }

function oneTypo(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return oneTypo(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  if(a.slice(i+1)===b.slice(i+1))return true;
  // A single displaced letter, including adjacent transpositions.
  let end=a.length-1;
  while(end>i&&a[end]===b[end])end--;
  return (a[i]===b[end]&&a.slice(i+1,end+1)===b.slice(i,end)) ||
    (b[i]===a[end]&&b.slice(i+1,end+1)===a.slice(i,end));
}
function aisleFor(title,choices={}){
  const key=productKey(title);
  if(Object.hasOwn(choices,key)&&standardRoute.includes(choices[key]))return choices[key];
  const words=key.split(' ');
  if(words.includes('tk')||words.includes('tiefkuhl'))return 'Tiefkühlung';
  for(const word of words)if(groceries.has(word))return groceries.get(word);
  const hits=new Set();
  for(const word of words){
    if(word.length<4||word.length>24)continue;
    for(const [item,group] of groceries)
      if(item.length>=4&&oneTypo(word,item))hits.add(group);
  }
  return hits.size===1?[...hits][0]:'Sonstiges';
}
function splitBasket(input){
  return input.split(/\n|;|(?<!\d),|,(?!\d)/).map(s=>s.trim()).filter(Boolean);
}
function validMarket(m){
  return m===undefined || (Array.isArray(m?.route)&&m.route.length===standardRoute.length
    && standardRoute.every(g=>m.route.includes(g))&&typeof m.buzz==='boolean'
    && m.choices && typeof m.choices==='object' && !Array.isArray(m.choices)
    && (m.recent===undefined||(Array.isArray(m.recent)&&m.recent.every(n=>typeof n==='string')))
    && Object.values(m.choices).every(g=>standardRoute.includes(g)));
}
function marketPrefs(){
  return data.daylo.market??={route:[...standardRoute],choices:{},buzz:false};
}

const compactAisles=['Obst & Gemüse','Kühlregal','Rest'];
function compactGroup(g){
  return g===compactAisles[0]?g:['Kühlregal & Eier','Fleisch & Fisch','Tiefkühlung'].includes(g)?'Kühlregal':'Rest';
}
function compactRoute(route){
  return route.every((g,i)=>standardRoute[i]===g)?[...compactAisles]:[...new Set(route.map(compactGroup))];
}
function groupedBasket(){
  const prefs=marketPrefs(),groups=new Map(compactRoute(prefs.route).map(g=>[g,[]]));
  data.daylo.tasks.forEach((t,index)=>{
    if(t.list==='Einkauf'&&!t.done)groups.get(compactGroup(aisleFor(t.title,prefs.choices))).push({t,index});
  });
  return [...groups].filter(([,rows])=>rows.length);
}
function basketMessage(){
  return ['Einkaufsliste',...groupedBasket().map(([g,rows])=>
    g+'\n'+rows.map(({t})=>{
      const part=groceryParts(t.title);
      return '• '+part.name+(part.label==='1×'?'':' · '+part.label);
    }).join('\n'))].join('\n\n');
}
function shareBasket(){
  const text=basketMessage();
  const d=sheet('Einkaufsliste teilen','<div class="panel npreview">'+esc(text)+'</div><div class="note-row"><button type="button" class="btn secondary" data-send="clip">Kopieren</button><button type="button" class="btn" data-send="wa">WhatsApp</button><button type="button" data-send="send">Weitere</button></div>');
  for(const b of d.querySelectorAll('[data-send]'))b.onclick=()=>shareDayloText(text,b.dataset.send);
}
let lastPurchase=null,clearedBasket=null;
const collapsedAisles=new Set();
function resetTools(items){
  return '<button data-do="clear-basket" '+(items.length?'':'disabled')+'>'+ic('trash')+' Leeren</button>'+
    '<button data-do="restore-basket" aria-label="Leeren rückgängig machen" '+(clearedBasket?.owner===data.daylo?'':'disabled')+'><svg width="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3 3 9l6 6M4 9h11a6 6 0 0 1 0 12h-2"/></svg></button>';
}
function resetBasket(restore){
  const owner=data.daylo;
  if(restore){
    if(clearedBasket?.owner!==owner)return;
    owner.tasks.push(...clearedBasket.rows);
    clearedBasket=null;
  }else{
    const rows=owner.tasks.filter(t=>t.list==='Einkauf');
    if(!rows.length)return;
    clearedBasket={owner,rows};
    rememberProducts(rows.filter(t=>t.done));
    owner.tasks=owner.tasks.filter(t=>t.list!=='Einkauf');
  }
  lastPurchase=null;
  collapsedAisles.clear();
  document.getElementById('undo15')?.remove();
  save();render();
}
function removeGrocery(i){
  const state=data.daylo,t=state.tasks[i];
  if(t?.list!=='Einkauf')return;
  state.tasks.splice(i,1);
  lastPurchase=null;
  save();render();
  undoBar('Artikel gelöscht',()=>state.tasks.splice(i,0,t));
}
function basket(full=false){
  const groups=groupedBasket();
  const done=data.daylo.tasks.filter(t=>t.list==='Einkauf'&&t.done);
  const count=groups.reduce((n,[,rows])=>n+rows.length,0);
  const body=groups.map(([group,rows])=>`
    <details class="aisle" ${collapsedAisles.has(group)?'':'open'}>
      <summary>${group}<span>${rows.length}</span>${ic('chevron-down')}</summary>
      ${full?'<div class="stack">'+rows.map(({t,index})=>marketButton(t,index)).join('')+'</div>'
        :taskRows(rows.map(r=>r.t),'')}
    </details>`).join('');
  return `<div class="basket">
    ${full?`<header><div><h1>Einkauf</h1><small aria-live="polite">${count} offen · ${done.length} erledigt</small></div>
        <button data-do="exit">Zurück</button></header>`:
      `<form id="groceries"><input name="article" class="field" placeholder="Artikel hinzufügen, mit Komma trennen" autocomplete="off" enterkeyhint="next" required><button class="btn" aria-label="Artikel speichern">＋</button><div class="suggest-groceries"></div></form>
      <div class="basket-tools"><button data-do="market">Einkaufsmodus</button>
       <button data-do="share-basket" ${count?'':'disabled'}>${ic('upload')} Teilen</button>
       <button data-do="route" aria-label="Einkauf einstellen">${ic('settings')}</button></div>`}
    ${body||`<p>${done.length?'Alles abgehakt.':'Die Einkaufsliste ist leer.'}</p>`}
    ${done.length?`<details class="bought"><summary>Abgehakt · ${done.length}</summary>${taskRows(done)}</details>`:''}
    ${done.length?'<button class="btn secondary full finish-shop" data-do="finish-shop">Einkauf abschließen</button>':''}
    ${full&&lastPurchase?.done?`<div class="undo"><span>✓ ${esc(lastPurchase.title)}</span><button data-do="undo">Rückgängig</button></div>`:''}
  </div>`;
}
document.addEventListener('toggle',e=>{
  if(!e.target.matches?.('details.aisle')||!e.target.isConnected)return;
  const group=e.target.querySelector('summary').firstChild.textContent;
  if(e.target.open)collapsedAisles.delete(group);
  else collapsedAisles.add(group);
},true);
function editProduct(index){
  const tasks=data.daylo.tasks,t=tasks[index],prefs=marketPrefs();
  const key=productKey(t.title);
  const selection=`<label>Abteilung<select class="field" name="group"><option value="">Automatisch</option>
    ${compactAisles.map(g=>`<option ${prefs.choices[key]&&compactGroup(prefs.choices[key])===g?'selected':''}>${g}</option>`).join('')}</select></label>
    <small>Daylo merkt sich deine Auswahl für diesen Artikel.</small>`;
  sheet('Artikel',field('Artikel und Menge','title',t.title,'required')+selection,f=>{
    const title=normalizeGrocery(f.title);
    if(!title)return false;
    const product=productKey(title);
    if(f.group&&product)prefs.choices[product]=standardRoute.find(g=>compactGroup(g)===f.group);
    else delete prefs.choices[product];
    t.title=title;
  },()=>{tasks.splice(index,1);undoBar('Artikel gelöscht',()=>tasks.splice(index,0,t))});
}
function editRoute(){
  const prefs=marketPrefs(),route=compactRoute(prefs.route);
  const dialog=sheet('Einkauf',`<label><input name="buzz" type="checkbox" ${prefs.buzz?'checked':''}> Beim Abhaken vibrieren</label>
    <strong>Reihenfolge im Laden</strong><div class="route"></div>`,f=>{
      prefs.route=route.flatMap(name=>prefs.route.filter(g=>compactGroup(g)===name));prefs.buzz=!!f.buzz;
    });
  const list=dialog.querySelector('.route');
  function draw(){
    list.innerHTML=route.map((g,i)=>`<div><span>${g}</span>
      <button type="button" aria-label="${g} nach oben" data-step="-1" ${i?'':'disabled'}>↑</button>
      <button type="button" aria-label="${g} nach unten" data-step="1" ${i===route.length-1?'disabled':''}>↓</button></div>`).join('');
  }
  list.onclick=e=>{
    if(!e.target.dataset.step)return;
    const i=[...list.children].indexOf(e.target.parentNode),j=i+Number(e.target.dataset.step);
    [route[i],route[j]]=[route[j],route[i]];
    draw();
  };
  draw();
}

let marketLock,nativeMarketActive=false;
async function syncMarketLock(){
  const active=screen==='market'&&!document.hidden;
  const native=window.Capacitor?.Plugins?.AndroidTools;
  if((active||nativeMarketActive)&&typeof native?.keepDisplay==='function'){
    nativeMarketActive=active;
    try{await native.keepDisplay({enabled:active});return}catch{nativeMarketActive=false}
  }
  if(!active){
    marketLock?.release().catch(()=>{});
    marketLock=null;
    return;
  }
  if(marketLock&&!marketLock.released)return;
  try {
    const lock=await navigator.wakeLock?.request('screen');
    if(screen==='market'&&!document.hidden)marketLock=lock;
    else await lock?.release();
  } catch { /* Device power settings can prevent a screen lock. */ }
}
document.addEventListener('visibilitychange',syncMarketLock);
function switchMarket(open){
  lastPurchase=null;
  document.getElementById('toast').classList.remove('visible');
  screen=open?'market':'lists';
  render();
  syncMarketLock();
  window.scrollTo(0,0);
}
function purchase(index){
  const t=index===undefined?lastPurchase:data.daylo.tasks[index];
  if(!t||t.list!=='Einkauf')return;
  t.done=index===undefined?'':today();
  lastPurchase=t.done?t:null;
  save();
  render();
  if(t.done&&marketPrefs().buzz)navigator.vibrate?.(25);
}

function finishShopping(){
  const state=data.daylo;
  const purchased=state.tasks.filter(t=>t.list==='Einkauf'&&t.done);
  if(!purchased.length)return;
  const dialog=sheet('Einkauf abschließen',
    `<p>${purchased.length} abgehakte Artikel entfernen? Offene Artikel bleiben auf der Einkaufsliste.</p>
     <button type="button" class="btn full" data-finish>Abgehakte entfernen</button>
     <button type="button" data-keep>Liste behalten</button>`);
  function close(){
    dialog.close();
    if(screen==='market')history.back();
  }
  dialog.querySelector('[data-keep]').onclick=close;
  dialog.querySelector('[data-finish]').onclick=()=>{
    rememberProducts(purchased);
    state.tasks=state.tasks.filter(t=>!purchased.includes(t)||!t.done);
    lastPurchase=null;
    undoBar('Einkauf abgeschlossen',()=>state.tasks.push(...purchased.filter(t=>!state.tasks.includes(t))));
    save();render();close();
  };
}

function quantity(title){
  title=normalizeGrocery(title);
  const m=title.match(/^([1-9]\d{0,3})\s+(?:[x×]\s+)?(.+)$/i);
  return m&&!/^(g|kg|ml|l|liter|gramm)\b/i.test(m[2])?{count:+m[1],name:m[2]}:{count:1,name:title};
}
function amountButton(t,index){
  return `<button type="button" class="amount" data-do="amount" data-index="${index}" aria-label="Menge ändern">${esc(groceryParts(t.title).label)}</button>`;
}
function editAmount(i){
  const row=document.querySelector('.basket .amount[data-index="'+i+'"]');
  if(!row)return;
  const t=data.daylo.tasks[i],q=quantity(t.title);
  const picker=document.createElement('span');
  picker.className='inline-qty';
  picker.innerHTML='<button aria-label="Weniger">−</button><output></output><button aria-label="Mehr">+</button>';
  row.replaceWith(picker);
  const [minus,plus]=picker.querySelectorAll('button');
  function step(delta){
    q.count+=delta;
    if(delta){
      t.title=(q.count===1?'':q.count+' ')+q.name;
      save();
    }
    row.textContent=picker.querySelector('output').textContent=groceryParts(t.title).label;
    minus.disabled=q.count<=1;plus.disabled=q.count>=9999;
  }
  minus.onclick=()=>step(-1);plus.onclick=()=>step(1);
  step(0);
  function close(e){
    if(picker.contains(e.target))return;
    picker.replaceWith(row);
    document.removeEventListener('pointerdown',close,true);
    document.removeEventListener('focusin',close,true);
  }
  document.addEventListener('pointerdown',close,true);
  document.addEventListener('focusin',close,true);
}
function addGroceries(items){
  const rows=data.daylo.tasks;
  for(const title of items.map(normalizeGrocery)){
    const q=quantity(title);
    const existing=rows.find(t=>t.list==='Einkauf'&&!t.done&&quantity(t.title).name.toLowerCase()===q.name.toLowerCase());
    if(existing){
      const old=quantity(existing.title);
      if(old.count+q.count<=9999&&confirm(q.name+' ist bereits auf der Liste. Menge erhöhen?\nAbbrechen legt einen eigenen Eintrag an.')){
        existing.title=(old.count+q.count)+' '+old.name;
        continue;
      }
    }
    rows.push({title,list:'Einkauf',priority:0});
  }
}
if(typeof document!=='undefined')document.addEventListener('submit',e=>{
  if(e.target.id!=='groceries')return;
  e.preventDefault();
  const items=splitBasket(e.target.elements.article.value);
  if(!items.length)return;
  addGroceries(items);save();
  const prefs=marketPrefs();
  for(const title of items)collapsedAisles.delete(compactGroup(aisleFor(title,prefs.choices)));
  document.querySelector('[data-do=clear-basket]').disabled=false;
  // Keep the focused input in the DOM, so the Android keyboard stays open.
  const basketEl=e.target.closest('.basket');
  for(const child of [...basketEl.children])if(child!==e.target)child.remove();
  const temp=document.createElement('template');temp.innerHTML=basket();
  for(const child of [...temp.content.querySelector('.basket').children])if(child.id!=='groceries')basketEl.append(child);
  e.target.querySelector('.suggest-groceries').replaceChildren();
  e.target.reset();e.target.elements.article.focus();
});

function normalizeGrocery(text){
  return text.trim().replace(/^([1-9]\d{0,3})(?:\s+[x×]\s+|[x×]\s*)(?=\S)/i,'$1 ')
    .replace(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|liter|gramm)\s+(.+)$/i,
      (_,value,unit,name)=>value.replace('.',',')+' '+unit.toLowerCase().replace(/^liter$/,'l').replace(/^gramm$/,'g')+' '+name);
}
function groceryParts(title){
  const q=quantity(title);
  const measured=q.name.match(/^(\d+(?:,\d+)?\s+(?:kg|g|ml|l))\s+(.+)$/i);
  return {name:measured?measured[2]:q.name,
    label:measured?(q.count>1?q.count+'× ':'')+measured[1]:q.count+'×'};
}
function marketButton(t,index){
  const part=groceryParts(t.title);
  return `<button type="button" class="buy" data-grocery="${index}" data-do="buy" data-index="${index}"><i></i><span>${esc(part.name)}</span><b>${esc(part.label)}</b></button>`;
}
function rememberProducts(items){
  const m=marketPrefs();
  const names=[...items.map(t=>groceryParts(t.title).name),...(m.recent||[])];
  m.recent=names.slice(0,100);
}
const commonGroceries=Object.values(aisles).join(' ').split(' ').filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1));
function suggestGroceries(value,recent){
  const prefix=value.match(/^\s*(?:\d+(?:[.,]\d+)?\s*(?:(?:kg|g|ml|l|liter|gramm)\s+|[x×]\s*)?)?/i)[0];
  const query=value.slice(prefix.length).trim();
  if(query.length<2||/[,;\n]/.test(query))return [];
  const key=productKey(query)||query.toLowerCase();
  const choices=new Map();
  const frequency=new Map();
  for(const name of recent)frequency.set(name,(frequency.get(name)||0)+1);
  const ranked=[...frequency.keys()].sort((a,b)=>frequency.get(b)-frequency.get(a));
  for(const name of [...ranked,...commonGroceries]){
    const normalized=productKey(name)||name.toLowerCase();
    if(normalized.startsWith(key)&&normalized!==key&&!choices.has(normalized))choices.set(normalized,prefix+name);
    if(choices.size===3)break;
  }
  return [...choices.values()];
}
if(typeof document!=='undefined')document.addEventListener('input',e=>{
  if(e.target.form?.id!=='groceries'||e.target.name!=='article')return;
  const input=e.target,form=input.form,container=form.querySelector('.suggest-groceries');
  container.replaceChildren();
  const tail=input.value.split(/;|(?<!\d),|,(?!\d)/).pop();
  const before=input.value.slice(0,input.value.length-tail.length);
  for(const title of suggestGroceries(tail,marketPrefs().recent||[])){
    const b=document.createElement('button');
    b.type='button';b.textContent=title;
    b.onpointerdown=ev=>ev.preventDefault();
    b.onclick=()=>{input.value=before+title;form.requestSubmit()};
    container.append(b);
  }
});
