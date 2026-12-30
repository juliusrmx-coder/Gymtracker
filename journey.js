'use strict';
// Area selection is a view over the existing notes. Never rewrite a plan on load.
function isJourney(n){
  if(n.area)return n.area==='trip';
  return n.parts.some(p=>p.day)||/^(reisen?|ausflüge|trips?|urlaub)$/i.test(n.folder);
}
function changeArea(n){
  n.area=isJourney(n)?'collection':'trip';
  activeFolder='';noteTrash=false;save();
  if(currentNote()===n){journeyView='trips';openNote();}
  else render();
  toast(n.area==='trip'?'Unter Reisen gespeichert':'Unter Listen → Sammlungen gespeichert');
}
const journeyCatalog=[
  {id:'baumgartenschneid',name:'Baumgartenschneid',start:'Tegernsee · Prinzenweg',lat:47.712967,lon:11.767988,
    photos:[0,1,3],km:10.6,min:225,up:650,grade:2,rating:'4,8 / 5 · 4 Bewertungen',
    highlights:[['Riederstein',47.70425,11.79237],['Baumgartenschneid',47.702374,11.809267]],
    about:'Rundtour über das Riedersteinhaus und den Kreuzweg. Der nördliche Abstieg ist steil und steinig. Trittsicherheit erforderlich.',
    review:'Im April 2026 lobte eine Wanderin den Blick vom Riederstein und die Fernsicht. Sie fand die Stufen anstrengend und die Hütte trotz anderer Online-Angaben geschlossen.'},
  {id:'breitenstein',name:'Breitenstein',start:'Birkenstein bei Fischbachau',lat:47.712173,lon:11.96394,
    photos:[12,11,13],km:9.2,min:270,up:815,grade:2,rating:'4,2 / 5 · 11 Bewertungen',
    highlights:[['Breitenstein',47.721111,11.988056]],
    about:'Über Bucheralm und Westgipfel mit Blick ins Leitzachtal. Steile Pfade nahe dem Gipfel. Rückweg über Hubertushütte und Kesselalm.',
    review:'Ein Bericht vom Januar 2022 hebt das Abendlicht hervor, erwähnt aber auch viele Besucher. Im Februar 2026 meldete ein Wanderer vereiste Stellen.'},
  {id:'brecherspitz',name:'Brecherspitz',start:'Spitzingsee · Parkplatz Kurvenlift',lat:47.672208,lon:11.886435,
    photos:[5,6,8],km:8.5,min:210,up:560,grade:3,highlights:[['Brecherspitz',47.67648,11.87104]],
    about:'Über die Firstalmen zum Gipfel mit Blick auf Schliersee und Spitzingsee. Der ausgesetzte Grat ist teilweise drahtseilgesichert. Nur für trittsichere, schwindelfreie und erfahrene Wanderer.',
    review:'Ein Bericht vom April 2014 beschreibt einen damals noch nicht freien Weg zur Kapelle. Für die heutige Weglage ist der Bericht zu alt.'},
  {id:'wallberg',name:'Wallberg',start:'Talstation der Wallbergbahn',lat:47.675513,lon:11.777436,
    photos:[51,55,52],km:12.6,min:300,up:930,grade:2,highlights:[['Wallberg',47.666339,11.795775]],
    about:'Sommerweg über den Wallbergsattel. Lange, teils steile Fahrwege und ein felsiger Schlussanstieg mit Aussicht über den Tegernsee. Trittsicherheit erforderlich.'},
  ...[
    ['Schliersee','Schliersee_(See)',47.72472,11.86222,[31,34,29],'See'],
    ['Spitzingsee','Spitzingsee',47.66611,11.88667,[36,37],'See'],
    ['Tegernsee','Tegernsee',47.72833,11.7325,[46],'See'],
    ['Walberla','Ehrenbürg',49.71975,11.15142,[14,17,16],'Aussicht'],
    ['Staffelberg','Staffelberg',50.09222,11.02472,[41,44],'Aussicht'],
    ['Partnachklamm','Partnachklamm',47.46917,11.11861,[24],'Klamm'],
    ['München','München',48.13972,11.57444,[23],'Stadt']
  ].map(([name,wiki,lat,lon,photos,type])=>({name,id:wiki,wiki,lat,lon,photos,type}))
];
const placeById=id=>journeyCatalog.find(p=>p.id===id);
const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
const placeURL=p=>p.custom?(validLink(p.url)?p.url:'https://www.google.com/maps/search/?api=1&query='+p.lat+','+p.lon):p.km?'https://www.hoehenrausch.de/berge/'+p.id+'/':'https://de.wikipedia.org/wiki/'+encodeURIComponent(p.wiki);
const placeRef=p=>({id:p.id,name:p.name,lat:p.lat,lon:p.lon,wiki:p.wiki,type:p.type,custom:p.custom,url:p.url});
const resolvePlace=p=>placeById(p.id)||p;
const travelLink=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;
const tripBtn=(action,name,value='',cls='')=>`<button type="button" class="${cls}" data-j="${action}" ${action==='bookmark'?'aria-label="Ort merken oder entfernen"':''} data-value="${esc(String(value))}">${name}</button>`;
const tripPhoto=(id,alt)=>scenery[id]?`<img loading="lazy" alt="${esc(alt)}" src="${scenery[id][4]}">`:'';
function attribution(id){
  const [by,url,license,terms]=scenery[id];
  return travelLink(url,by)+(terms?' · '+travelLink(terms,license):' · Gemeinfrei');
}
function distance(a,b){
  const r=Math.PI/180;
  const h=Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lon-b.lon)*r/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
const kmText=v=>v.toLocaleString('de-DE',{maximumFractionDigits:1})+' km';
const tourStats=p=>p.km?`${kmText(p.km)} · ${Math.floor(p.min/60)} h ${p.min%60?String(p.min%60).padStart(2,'0')+' min ':''}· ↑ ${p.up} m · T${p.grade}`:p.type;
const journeyNotes=()=>visibleNotes(data.daylo,'',false).filter(isJourney);
const travelSaved=()=>data.daylo.savedPlaces||[];
let journeyView='trips',journeyFocus=null,tripExtras=[],tripMatches=[],tripRadius=75,tripFilter='all',tripLimit=0,tripGrade=0;
function tripCover(n){
  const place=journeyCatalog.find(p=>p.name.toLowerCase()===n.title.trim().toLowerCase());
  return n.cover?`<img src="${esc(n.cover)}" alt="">`:tripPhoto(place?.photos[0],n.title);
}
function tripTile(n,large){
  const {label,from}=travelRange(n),delta=(Date.parse(from)-Date.parse(today()))/86400000;
  const photo=tripCover(n);
  return `<div class="note-card trip-tile ${large&&photo?'big':''}" data-nid="${esc(n.id)}"><button data-note="open">${photo||ic('compass')}
    <span><strong>${esc(noteName(n))}</strong><small>${label||'Datum offen'}</small></span>
    ${large&&delta>=0?`<b>${delta===0?'Heute':delta===1?'Morgen':'In '+delta+' Tagen'}</b>`:''}</button></div>`;
}
function travelHome(){
  const tabs=[['discover','Entdecken'],['saved','Gespeichert'],['trips','Reisen']];
  const trips=journeyNotes().sort((a,b)=>(travelRange(a).from||'9999').localeCompare(travelRange(b).from||'9999'));
  const next=trips.filter(n=>travelRange(n).until>=today()),ideas=trips.filter(n=>!travelRange(n).from),past=trips.filter(n=>travelRange(n).until&&travelRange(n).until<today()).reverse();
  const tiles=rows=>rows.map(n=>tripTile(n,false)).join('');
  const panel=journeyView==='discover'?discovery():journeyView==='saved'?
    `<div class="jrow"><h2>Meine Orte</h2>${tripBtn('manual','+ Ort')}</div>${travelSaved().length?placeCards(travelSaved().map(resolvePlace)):'<p>Speichere einen Ort aus „Entdecken“ oder füge selbst einen hinzu.</p>'}${ideas.length?'<h2>Reiseideen</h2>'+tiles(ideas):''}`:
    `${next.length?tripTile(next[0],true):'<p>Eine Reiseidee kannst du auch ohne Datum speichern.</p>'}
     ${next.length>1?'<h2>Danach</h2>'+tiles(next.slice(1)):''}
     ${ideas.length?'<h2>Ideen</h2>'+tiles(ideas):''}
     ${past.length?'<details><summary>Vergangen · '+past.length+'</summary>'+tiles(past)+'</details>':''}
     ${(data.daylo.notes||[]).some(n=>n.deleted&&isJourney(n))?tripBtn('trash','Papierkorb','','jmuted'):''}`;
  return `<main class="daily journey"><div class="jrow"><h1>Reisen</h1>${tripBtn('new','＋ Neue Reise')}</div>
    <div class="list-tabs">${tabs.map(([v,t])=>`<button data-j="tab" data-value="${v}" aria-pressed="${v===journeyView}">${t}</button>`).join('')}</div>${panel}</main>`;
}
function newJourney(place){
  const d=sheet('Reise oder Ausflug',field('Ziel','destination',place?.name||'','required maxlength="100"')+
    field('Von · optional','from','','type="date"')+field('Bis · optional','until','','type="date"')+
    '<small>Ohne Datum bleibt die Reise eine Idee.</small><small role="alert"></small>',v=>{
      const days=v.from?tripDays(v.from,v.until||v.from):[];
      if(!v.destination.trim()||(v.from&&!days.length)||(!v.from&&v.until)){
        d.querySelector('[role=alert]').textContent='Ziel und Zeitraum prüfen (max. 366 Tage).';return false;
      }
      const parts=days.length?days.map(travelPart):[{...noteSection(),blocks:place?[]:[noteBlock()]}];
      if(place)parts[0].blocks.push(placeBlock(place));
      createNote(v.destination.trim(),parts,'Reisen','trip');
    });
}
function journeyTools(n){
  const loc=journeyCatalog.find(p=>p.name.toLowerCase()===n.title.trim().toLowerCase());
  return `<div class="jtools">${tripBtn('near','Entdecken')}${tripBtn('tripmap','Karte & Reihenfolge')}${tripBtn('extras','•••')}</div>
    ${tripBtn('pack',ic('checks','sm')+' Packliste','','jmuted')}
    ${n.cover||loc?`<details class="jcover"><summary>Titelbild</summary>${tripCover(n)}${n.cover?'' : attribution(loc.photos[0])}</details>`:''}`;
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
function placeCards(places){
  tripMatches=places;
  return places.map((p,i)=>`<article class="spot">${tripBtn('detail',
    (p.photos?tripPhoto(p.photos[0],p.name):ic('compass'))+
    `<span><strong>${esc(p.name)}</strong><small>${esc(tourStats(p))}</small>
     ${journeyFocus?'<small>'+kmText(distance(journeyFocus,p))+' Luftlinie</small>':''}
     ${p.rating?'<small>★ '+p.rating+' · Höhenrausch</small>':''}</span>`,i,'spot-open')}
     ${tripBtn('bookmark',travelSaved().some(x=>x.id===p.id)?'✓':'＋',i,'bookmark')}</article>`).join('');
}
function nearList(){
  const items=[...journeyCatalog,...tripExtras].filter(p=>!journeyFocus||p.id!==journeyFocus.id&&distance(p,journeyFocus)<=tripRadius)
    .filter(p=>tripFilter==='all'||(tripFilter==='hikes'?p.km:!p.km))
    .filter(p=>!tripLimit||p.min<=tripLimit).filter(p=>!tripGrade||p.grade<=tripGrade);
  if(journeyFocus)items.sort((a,b)=>distance(journeyFocus,a)-distance(journeyFocus,b));
  return items;
}
function discovery(){
  const items=nearList();
  return `<div class="jrow">${tripBtn('find',ic('compass')+esc(journeyFocus?.name||'Ort wählen'),null,'jloc')}${tripBtn('filter','Filter')}${tripBtn('map','Karte')}</div>
   <div class="jtools">${[['all','Alle'],['hikes','Wandern'],['other','Ausflüge']].map(([key,label])=>tripBtn('kind',label,key,key===tripFilter?'on':'')).join('')}</div>
   <p>${journeyFocus?tripRadius+' km Umkreis':'Auswahl in Bayern'} · ${items.length} Treffer${tripLimit?' · bis '+tripLimit/60+' h':''}${tripGrade?' · bis T'+tripGrade:''}</p>
   ${journeyFocus?tripBtn('wiki','Weitere Orte bei Wikipedia suchen','','jmuted'):''}
   ${items.length?placeCards(items):'<p>Keine passenden Einträge. Umkreis erweitern oder Filter ändern.</p>'}
   <small>Wandertouren aus den Bayerischen Voralpen · Daten und Bewertungen von Höhenrausch. Keine Live-Wegauskunft.</small>`;
}
function setLocation(p){
  journeyFocus=p;tripExtras=[];journeyView='discover';tripLimit=tripGrade=0;tripFilter='all';render();window.scrollTo(0,0);
}
function locationFinder(query=''){
  const d=sheet('Umgebung wählen',`<input class="field" placeholder="Stadt oder Reiseziel" value="${esc(query)}">
    <div class="jtools">${tripBtn('geo','Standort')}${tripBtn('world','Ort online suchen')}</div>
    <small>Online-Suche über Open-Meteo. Dein Standort wird nur auf Wunsch abgefragt.</small><div class="jresults"></div>`);
  const input=d.querySelector('input'),list=d.querySelector('.jresults');
  function show(items){
    list.replaceChildren();
    for(const p of items){
      const b=document.createElement('button');b.type='button';b.className='option-row';b.textContent=p.name;
      b.onclick=()=>{d.close();setLocation(p)};list.append(b);
    }
    if(!items.length)list.textContent='Kein lokaler Treffer. Online suchen oder einen anderen Ort wählen.';
  }
  input.oninput=()=>show([...journeyCatalog,{name:'Forchheim',lat:49.72,lon:11.06}].filter(p=>p.name.toLowerCase().includes(input.value.toLowerCase().trim())));
  input.oninput();
  d.querySelector('[data-j=geo]').onclick=()=>{
    if(!navigator.geolocation){list.textContent='Standort nicht verfügbar. Ort eingeben.';return}
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(!d.open)return;
      d.close();setLocation({name:'Mein Standort',lat:coords.latitude,lon:coords.longitude});
    },()=>list.textContent='Kein Standortzugriff. Ort eingeben.',{timeout:8000});
  };
  d.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const q=input.value.trim();if(!q)return;
    list.textContent='Suche …';
    try{
      const json=await tripFetch('https://geocoding-api.open-meteo.com/v1/search?language=de&count=7&name='+encodeURIComponent(q));
      if(input.value.trim()===q)show((json.results||[]).map(x=>({name:[x.name,x.admin1,x.country].filter(Boolean).join(', '),lat:x.latitude,lon:x.longitude})).filter(validPoint));
    }catch{list.textContent='Onlinesuche nicht erreichbar. Lokale Orte sind verfügbar.'}
  };
  d.querySelector('[data-j=world]').onclick=()=>d.querySelector('form').requestSubmit();
}
async function tripFetch(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(10000),referrerPolicy:'no-referrer'});
  if(!r.ok)throw Error();
  return r.json();
}
async function findSpots(btn){
  const center=journeyFocus;
  btn.disabled=true;btn.textContent='Suche …';
  try{
    const j=await tripFetch('https://de.wikipedia.org/w/api.php?action=query&list=geosearch&format=json&origin=*&gslimit=30&gsradius=10000&gscoord='+center.lat.toFixed(4)+'%7C'+center.lon.toFixed(4));
    if(journeyFocus!==center||!btn.isConnected)return;
    tripExtras=j.query.geosearch.map(x=>({id:'wiki-'+x.pageid,wiki:x.title,name:x.title,lat:x.lat,lon:x.lon,type:'Wikipedia · Ort'})).filter(p=>validPoint(p)&&!journeyCatalog.some(x=>x.name===p.name));
    tripFilter='all';tripGrade=tripLimit=0;render();toast(tripExtras.length+' weitere Orte im Umkreis von 10 km');
  }catch{btn.disabled=false;btn.textContent='Wikipedia erneut versuchen';toast('Keine Ortsdaten abrufbar.')}
}
function showPlace(p){
  const source=placeURL(p),stored=travelSaved().some(x=>x.id===p.id);
  const pics=(p.photos||[]).map((id,i)=>`<figure>${tripPhoto(id,p.name)}<figcaption>${i+1}/${p.photos.length} · ${attribution(id)}</figcaption></figure>`).join('');
  const others=journeyCatalog.filter(x=>x.id!==p.id&&distance(x,p)<35&&!x.km).sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,3);
  const d=sheet(p.name,`<div class="jgallery">${pics}</div>
    <strong>${esc(tourStats(p))}</strong>
    ${p.km?`<small>${p.grade===2?'T2 · Bergwandern':'T3 · Anspruchsvolles Bergwandern'} · reine Gehzeit laut Höhenrausch</small>
    <div>Start · ${p.start}</div><div>${p.about}</div>`:''}
    <div class="jtools">${tripBtn('add','Zur Reise')}${tripBtn('save',stored?'Gemerkt ✓':'Merken')}${tripBtn('showmap','Karte')}</div>
    <div class="jlinks">${travelLink('https://www.google.com/maps/search/?api=1&query='+p.lat+','+p.lon,p.km?'Startpunkt':'Position')}
    ${travelLink(source,p.km?'Tour und Route · Höhenrausch':p.custom?'Webseite':'Wikipedia')}
    ${p.km?travelLink(source+'bilder.php','Alle Tourenbilder'):''}</div>
    ${p.km?`<section class="jpanel"><b>Erfahrungen</b><p>${p.rating?'★ '+p.rating+' bei Höhenrausch':'Keine Sternebewertung erfasst.'}</p>
    ${p.review?'<p>'+p.review+'</p>':''}
    <small>Gipfelbuch · Stand 30.12.2026 · keine aktuellen Wegmeldungen</small>${travelLink(source+'gipfelbuch.php','Alle Berichte')}</section>`:''}
    ${tripBtn('weather',p.km?'Wetter am Start heute':'Wetter heute','','jmuted')}
    <div class="jlinks">${travelLink('https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html','Warnungen Deutschland')}${p.km?travelLink('https://www.lawinenwarndienst-bayern.de/','Lawinenlage Bayern'):''}</div>
    ${others.length?'<b>In der Nähe · Luftlinie</b>'+others.map(q=>tripBtn('related',esc(q.name)+' · '+kmText(distance(q,p)),q.id,'option-row')).join(''):''}
    <div class="jlinks">${['Café','Therme','Restaurant'].map(k=>travelLink('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(k+' nahe '+p.lat+','+p.lon),k)).join('')}</div>`);
  d.classList.add('journey-dialog');d.jplace=p;
}
function togglePlace(p){
  const a=data.daylo.savedPlaces??=[],index=a.findIndex(x=>x.id===p.id);
  if(index<0)a.push(placeRef(p));else a.splice(index,1);
  save();render();return index<0;
}
function placeBlock(p){
  return {...noteBlock('link'),text:p.name,url:placeURL(p),place:placeRef(p)};
}
function addToJourney(p){
  const trips=journeyNotes();
  if(!trips.length)return newJourney(p);
  const d=sheet('Zur Reise hinzufügen',`<label>Reise<select name="trip" class="field">${trips.map((n,i)=>`<option value="${i}">${esc(noteName(n))} · ${travelRange(n).label||'Idee'}</option>`).join('')}</select></label>
    <label>Tag oder Abschnitt<select class="field" name="part"></select></label>${tripBtn('newForPlace','＋ Neue Reise')}`,v=>{
    const n=trips[+v.trip];
    const part=n.parts[+v.part]||noteSection();
    if(!n.parts.includes(part))n.parts.push(part);
    part.blocks.push(placeBlock(p));touchNote(n);openNote(n,false,part.day);
  });
  const select=d.querySelector('[name=trip]');
  if(trips.includes(currentNote()))select.value=String(trips.indexOf(currentNote()));
  select.onchange=()=>{
    const parts=trips[+select.value].parts;
    d.querySelector('[name=part]').innerHTML=parts.map((part,i)=>`<option value="${i}">${esc(partName(part)||'Abschnitt '+(i+1))}</option>`).join('')||'<option value="0">Allgemein</option>';
  };
  select.onchange();d.jplace=p;
}
async function weatherToday(btn,p){
  btn.disabled=true;btn.textContent='Prognose wird geladen …';
  try{
    const j=await tripFetch('https://api.open-meteo.com/v1/forecast?latitude='+p.lat.toFixed(4)+'&longitude='+p.lon.toFixed(4)+'&timezone=auto&forecast_days=1&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunset');
    const d=j.daily,values=['temperature_2m_min','temperature_2m_max','precipitation_probability_max','wind_speed_10m_max'].map(k=>d[k][0]);
    if(!values.every(Number.isFinite)||!isoDate(d.time[0])||!d.sunset[0])throw Error();
    const [lo,hi,rain,wind]=values;
    btn.outerHTML=`<section class="jpanel"><strong>${dateFmt(d.time[0])} · ${p.km?'Startpunkt':'Ort'}</strong>
    <p>${lo} bis ${hi} °C · Regenrisiko max. ${rain} %<br>Wind bis ${wind} km/h · Sonnenuntergang ${esc(d.sunset[0].slice(11,16))} Ortszeit</p>
    <small>Modellprognose · keine Sicherheitsfreigabe. Am Gipfel können andere Bedingungen herrschen.</small>${travelLink('https://open-meteo.com/','Open-Meteo')}</section>`;
  }catch{btn.disabled=false;btn.textContent='Prognose fehlt · erneut versuchen'}
}
function suggestedOrder(points){
  const pool=points.slice(1),order=points.slice(0,1);
  while(pool.length){
    const from=order.at(-1);
    pool.sort((a,b)=>distance(a,from)-distance(b,from));order.push(pool.shift());
  }
  return order;
}
function stopsFor(n){
  return n.parts.flatMap((part,i)=>part.blocks.flatMap(b=>!b.private&&validPoint(b.place)?
    [{...resolvePlace(b.place),group:i,day:part.day||'',label:partName(part)||'Ohne Datum'}]:[]));
}
function parseTrack(text){
  if(text.length>4000000||/<!DOCTYPE|<!ENTITY/i.test(text))throw Error();
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.querySelector('parsererror')||doc.documentElement.localName!=='gpx')throw Error();
  const segments=[...doc.querySelectorAll('trkseg,rte')].map(seg=>[...seg.querySelectorAll('trkpt,rtept')].map(el=>{
    const point={lat:Number(el.getAttribute('lat')),lon:Number(el.getAttribute('lon'))};
    if(!el.getAttribute('lat')?.trim()||!el.getAttribute('lon')?.trim()||!validPoint(point))throw Error();
    return [point.lat,point.lon];
  })).filter(a=>a.length>1);
  if(!segments.length||segments.flat().length>50000)throw Error();
  return segments;
}
function tripMap(points,mode,trail){
  if(!points.length)return toast('Zuerst einen Ort hinzufügen.');
  const colors=['#067f68','#b64927','#5a56bf','#166aaf','#942669'];
  const color=p=>colors[(p.group||0)%colors.length];
  const d=sheet(mode==='plan'?'Reisekarte':'Karte',`
    <div class="jmap"></div>
    <div class="jlinks"><small class="map-state">Positionsübersicht · keine Wegführung</small>${tripBtn('tiles','Straßenkarte laden · OpenStreetMap')}</div>
    <div class="jpoints">${points.map((p,i)=>`<button type="button" data-point="${i}"><i style="background:${color(p)}">${i+1}</i><span>${esc(p.name)}<small>${esc(p.label||(p.name!==p.start&&p.start)||'')}</small></span></button>`).join('')}</div>
    ${mode==='plan'?'<small>Nur verortete, nicht private Einträge. Vorschlag nach Luftlinie ab dem ersten Ort je Abschnitt. Zeiten und Plan bleiben unverändert.</small><div class="jorder"></div>':''}
    ${trail?travelLink(placeURL(trail)+'gps-track/','Originaltrack für private Nutzung'):''}
    <label>Eigenen GPX-Track einblenden<input type="file" class="field" accept=".gpx,application/gpx+xml"></label><small class="track-state">Nur für diese Ansicht. Prüfe den Verlauf anhand einer aktuellen Wanderkarte.</small>`);
  d.classList.add('journey-dialog');
  if(mode==='plan'){
    for(const group of new Set(points.map(p=>p.group))){
      const same=points.filter(p=>p.group===group);
      if(same.length<2)continue;
      const line=document.createElement('p');line.textContent=same[0].label+' · '+suggestedOrder(same).map(p=>p.name).join(' → ');
      d.querySelector('.jorder').append(line);
    }
  }
  const map=L.map(d.querySelector('.jmap'),{fadeAnimation:false,scrollWheelZoom:false,attributionControl:true,maxZoom:18,minZoom:1});
  const markers=points.map((p,i)=>{
    const label=document.createElement('b');label.textContent=p.name;
    return L.marker([p.lat,p.lon],{icon:L.divIcon({className:'jpin',html:`<i style="background:${color(p)}">${i+1}</i>`,iconSize:[26,26]})}).addTo(map).bindPopup(label);
  });
  const fit=()=>map.invalidateSize().fitBounds(points.map(p=>[p.lat,p.lon]),{padding:[35,35],maxZoom:13});
  fit();
  d.addEventListener('close',()=>map.remove(),{once:true});
  for(const btn of d.querySelectorAll('[data-point]'))btn.onclick=()=>markers[+btn.dataset.point].openPopup();
  const load=d.querySelector('[data-j=tiles]');
  load.onclick=()=>{
    load.remove();
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'})
      .on('tileerror',()=>d.querySelector('.map-state').textContent='Kartendaten unvollständig · online prüfen').addTo(map);
  };
  if(trail&&navigator.onLine)load.click();
  let track;
  d.querySelector('input').onchange=async e=>{
    const f=e.target.files[0],label=d.querySelector('.track-state');if(!f)return;
    try{
      if(f.size>4000000)throw Error();
      const segments=parseTrack(await f.text());
      if(!d.open)return;
      track?.remove();track=L.polyline(segments,{color:'#d8441b',weight:4}).addTo(map);
      map.fitBounds(track.getBounds(),{padding:[18,18]});label.textContent='Eigener Track · '+f.name+' · nicht auf Übereinstimmung geprüft';
    }catch{label.textContent='Ungültiger Track oder zu große Datei (max. 4 MB, 50.000 Punkte).'}
  };
}
function offlineTrip(n){
  const points=stopsFor(n);
  const doc=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(noteName(n))}</title>
  <style>body{font:17px/1.6 system-ui;max-width:680px;margin:auto;padding:20px;overflow-wrap:anywhere}pre{font:inherit;white-space:pre-wrap}img{width:100%;border-radius:14px}small{display:block}a{color:#087356}</style>
  ${n.cover?tripCover(n):''}<pre>${esc(noteMessage(n,'plain',new Set()))}</pre>
  ${points.map(p=>`<h2>${esc(p.name)}</h2>${p.lat}, ${p.lon}<p>${esc(tourStats(p))}</p>${esc(p.about||'')}
  ${p.photos?.length?tripPhoto(p.photos[0],p.name)+'<small>'+attribution(p.photos[0])+'</small>':''}
  ${travelLink(placeURL(p),'Quelle')}`).join('')}`;
  const d=sheet('Offline-Reisemappe','<small>Plan, gespeicherte Orte und Katalogbilder liegen bereits lokal vor. Die separate HTML-Datei enthält keine privaten Blöcke. Wetter, Webseiten und Straßenkarten brauchen Internet.</small>'+tripBtn('download','Datei speichern','','btn full'));
  d.querySelector('[data-j=download]').onclick=async()=>{
    if(window.Capacitor?.isNativePlatform()){
      try{
        await window.Capacitor.Plugins.DayloExport.writeTrip({json:doc});d.close();toast('Reisemappe gespeichert');
      }catch(err){toast(err.code==='UNIMPLEMENTED'?'Für den HTML-Export bitte APK 23 installieren.':err.message)}
      return;
    }
    const file=new File([doc],'Daylo-Reise.html',{type:'text/html'});
    if(navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}
function journeyFilters(){
  const pick=(title,name,value,options)=>`<label>${title}<select class="field" name="${name}">${options.map(([k,t])=>`<option value="${k}" ${value===k?'selected':''}>${t}</option>`).join('')}</select></label>`;
  sheet('Was machen wir heute?',pick('Umkreis ab gewähltem Ort','radius',tripRadius,[10,25,50,75,100].map(k=>[k,k+' km']))+
    pick('Gehzeit · nur Wanderungen','duration',tripLimit,[[0,'Alle'],[180,'Bis 3 Stunden'],[240,'Bis 4 Stunden'],[300,'Bis 5 Stunden']])+
    pick('Schwierigkeit · nur Wanderungen','grade',tripGrade,[[0,'Alle'],[2,'Bis T2 · Bergwandern'],[3,'Bis T3 · anspruchsvoll']]),v=>{
      tripRadius=+v.radius;tripLimit=+v.duration;tripGrade=+v.grade;
      if(tripLimit||tripGrade)tripFilter='hikes';
    });
}
function manualPlace(){
  const d=sheet('Ort speichern',field('Name','name','','required maxlength="100"')+
    field('Link · optional','url','','type="url"')+field('Breitengrad','lat','','required placeholder="47,72"')+
    field('Längengrad','lon','','required placeholder="11,86"')+'<small role="alert"></small>',v=>{
      const p={name:v.name.trim(),id:'custom-'+uid(),type:'Eigener Ort',custom:true,url:v.url,lat:Number(v.lat.replace(',','.')),lon:Number(v.lon.replace(',','.'))};
      if(!p.name||!v.lat.trim()||!v.lon.trim()||!validPoint(p)||v.url&&!validLink(v.url)){
        d.querySelector('[role=alert]').textContent='Bitte Name, Koordinaten und Link prüfen.';return false;
      }
      togglePlace(p);
    });
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-j]');if(!btn)return;
  const {j,value}=btn.dataset,d=btn.closest('dialog'),p=d?.jplace||tripMatches[+value],n=currentNote();
  switch(j){
    case 'tab':journeyView=value;return render();
    case 'new':return newJourney();
    case 'trash':screen='lists';currentList='';data.daylo.listTab='collections';noteTrash=true;activeFolder='';return render();
    case 'find':return locationFinder();
    case 'near':{
      const local=journeyCatalog.find(q=>q.name.toLowerCase()===n.title.trim().toLowerCase());
      if(local)journeyFocus=local;
      tripExtras=[];tripFilter='all';tripLimit=tripGrade=0;journeyView='discover';
      openNote();if(!local){journeyFocus=null;render();locationFinder(n.title)}return;
    }
    case 'filter':return journeyFilters();
    case 'kind':tripFilter=value;tripLimit=tripGrade=0;return render();
    case 'wiki':return findSpots(btn);
    case 'manual':return manualPlace();
    case 'map':return tripMap(nearList(),'discover');
    case 'detail':return showPlace(p);
    case 'related':d.close();return showPlace(placeById(value));
    case 'weather':return weatherToday(btn,p);
    case 'showmap':return tripMap([{...p,name:p.start||p.name},...(p.highlights||[]).map(([name,lat,lon])=>({name,lat,lon}))],'place',p.km?p:null);
    case 'bookmark':return togglePlace(p);
    case 'save':btn.textContent=togglePlace(p)?'Gemerkt ✓':'Merken';return;
    case 'add':d.close();return addToJourney(p);
    case 'newForPlace':d.close();return newJourney(p);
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
    case 'removeCover':delete n.cover;touchNote(n);d.close();return render();
    case 'offline':d.close();return offlineTrip(n);
    case 'tripmap':return tripMap(stopsFor(n),'plan');
  }
});
