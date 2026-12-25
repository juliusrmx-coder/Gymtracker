'use strict';

// XP spent on the island and member progress have separate scales.
function memberThreshold(level){
  const n=level-1;
  return 90*n+2*n*n;
}
function memberLevel(xp){
  let level=1+Math.floor((Math.sqrt(8100+8*xp)-90)/4);
  if(xp<memberThreshold(level))level--;
  return level;
}
function upgradeCollection(c,paths){
  if(c.curveVersion>=2)return;
  for(const m of c.members){
    const n=Math.floor(Math.sqrt(m.xp/10));
    const progress=(m.xp-10*n*n)/(10*(2*n+1));
    const base=memberThreshold(n+1),next=memberThreshold(n+2);
    m.previousXP=m.xp;
    m.xp=base+Math.floor(progress*(next-base)*4)/4;
    const unlocked=[];
    function remember(id){
      if(unlocked.includes(id))return;
      for(const [next,level] of paths[id]||[]){
        if(n+1<level)continue;
        if(!unlocked.includes(id))unlocked.push(id);
        remember(next);
      }
    }
    remember(m.id);
    if(unlocked.length)m.legacyReady=unlocked;
  }
  c.curveVersion=2;
}
function adjustEvolutions(paths){
  for(const options of Object.values(paths))
    for(const option of options)option[1]=paths[option[0]]?.length?15:30;
}
function evolutionReady(m,threshold){
  return (Array.isArray(m.legacyReady)&&m.legacyReady.includes(m.id))||petLevel(m)>=threshold;
}
function memberProgress(m){
  const n=petLevel(m),start=memberThreshold(n),span=memberThreshold(n+1)-start;
  return `<progress aria-label="Fortschritt bis Level ${n+1}" max="${span}" value="${m.xp-start}"></progress>
    <small>Noch ${(start+span-m.xp).toLocaleString('de-DE')} XP bis Lv. ${n+1}</small>`;
}

const upgradeKinds={22:'cabin',13:'tower',14:'shelter',15:'bamboo',16:'stilt'};
const buildingTiers=[
  {name:'Blütengarten',price:180},
  {name:'Laternenfest',price:320}
];
function buildingTier(id){
  return [1,2].includes(shop.upgrades?.[id])?shop.upgrades[id]:0;
}
function buildingOption(id){
  if(!Object.hasOwn(upgradeKinds,id))return '';
  const tier=buildingTier(id);
  const title=tier?buildingTiers[tier-1].name:'Grundform';
  return `<small>Stufe ${tier+1} · ${title}</small>${tier<2?`<button data-upgrade="${id}" onclick="previewUpgrade(${id})">Ausbau ansehen</button>`:''}`;
}
function upgradeAllowed(id){
  const item=stock12.find(o=>o.id===id);
  return !preview11&&Object.hasOwn(upgradeKinds,id)&&item&&paid12.has(item.key);
}
function previewUpgrade(id){
  if(!upgradeAllowed(id))return;
  const tier=buildingTier(id);
  const deal=buildingTiers[tier];
  if(!deal)return;
  const drawer=el11('drawer');
  const top=drawer.scrollTop;
  const name=stock12.find(o=>o.id===id).name;
  drawer.innerHTML=`<div class="build-preview"><h2>${name}</h2>
    <p>Stufe ${tier+2} · ${deal.name}</p>
    <canvas width="156" height="132" data-art="${id}" data-next="${tier+1}"></canvas>
    <button id="buy-tier" ${shop.coins<deal.price?'disabled':''}>Ausbauen · ${price20(deal.price)}</button>
    <button id="back-tier">Zurück</button></div>`;
  drawer.scrollTop=0;
  paint11();
  const back=()=>{panel(tab11);drawer.scrollTop=top};
  el11('back-tier').onclick=back;
  el11('buy-tier').onclick=()=>{
    if(!buyTier(id,tier))return;
    back();note11(name+' · Stufe '+(tier+2));
  };
}
function buyTier(id,tier){
  const deal=buildingTiers[tier];
  if(!deal||!upgradeAllowed(id)||tier!==buildingTier(id)||shop.coins<deal.price)return false;
  const updated={...shop,coins:shop.coins-deal.price,upgrades:{...shop.upgrades,[id]:tier+1}};
  try{
    if(!testMode)previewStorage.setItem('gymV06Tshop',JSON.stringify(updated));
  }catch{
    note11('Speichern fehlgeschlagen. Keine Münzen abgezogen.');
    return false;
  }
  Object.assign(shop,updated);
  return true;
}

// Same pixel details in the world and in the purchase preview.
function drawTier(ctx,kind,x,y,next){
  const id=Object.keys(upgradeKinds).find(id=>upgradeKinds[id]===kind);
  if(!id)return;
  const tier=next??buildingTier(id);
  if(!tier)return;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  const cabin=kind==='cabin';
  const width=cabin?42:kind==='tower'?26:32;
  for(const side of [-1,1]){
    const a=side*width,b=(cabin?25:10)+side*6;
    r(a-10,b,20,3,'#334930');r(a-8,b-6,16,7,'#59362e');
    r(a-7,b-5,13,5,'#b06039');r(a-9,b-7,18,3,'#eaa155');
    for(let i=0;i<5;i++){
      const dx=a-7+i*3,dy=b-10-(i%2)*3;
      r(dx,dy,2,b-6-dy,'#21593d');r(dx-2,dy+2,5,2,'#75ae42');
      r(dx-1,dy,4,3,i%2?'#ff7950':'#ffce61');r(dx,dy,2,1,'#fff6b8');
    }
    if(tier===2){
      const h=b-32;
      r(a-1,h,3,20,'#502f25');r(a,h,1,18,'#d58a48');
      if(night){
        const halo=ctx.createRadialGradient(a,h+4,0,a,h+4,19);
        halo.addColorStop(0,'#ffb434a0');halo.addColorStop(1,'#ffb43400');
        r(a-19,h-15,38,38,halo);
      }
      r(a-4,h-1,9,12,'#713623');r(a-3,h,7,9,'#fe8c32');
      r(a-2,h+1,5,7,'#fff198');r(a-6,h-2,13,2,'#372f32');
      r(a-4,h-4,9,2,'#438e78');r(a-1,h-6,3,2,'#ffce61');
    }
  }
  ctx.restore();
}

// Keep per-member deltas only for reversible daily events. Team selection can change.
function awardEvent(event){
  const {type,day,xp}=event;
  if(type==='fruit'||type==='shake'){
    const carry=economy.legacyDaily?.[type];
    if(carry?.day===day && carry.count>0){
      carry.count--;
      return;
    }
    const before=collection.members.map(m=>m.xp);
    distributeXP(xp);
    event.shares=collection.members.map((m,i)=>[m.uid,m.xp-before[i]]);
  }else distributeXP(xp);
}

function undoDailyReward(type,day){
  if(!['fruit','shake'].includes(type)||day!==localDay())return 'Kein heutiger Eintrag.';
  const {events}=economy;
  let index=events.length-1;
  while(index>=0&&(events[index].day!==day||events[index].type!==type))index--;
  if(index<0)return 'Kein heutiger Eintrag.';
  const event=events[index];
  if(shop.coins<event.coins||economy.xp<event.xp)return 'Die Belohnung wurde bereits ausgegeben.';
  const changes=[];
  if(Array.isArray(event.shares)){
    for(const [uid,delta] of event.shares){
      const member=collection.members.find(m=>m.uid===uid);
      if(member&&Number.isFinite(delta)&&delta>=0)changes.push([member,delta]);
    }
  }else{
    // Older backups have no allocation history. Never guess which member received XP.
    economy.legacyDaily??={};
    const old=economy.legacyDaily[type];
    economy.legacyDaily[type]={day,count:1+(old?.day===day?old.count:0)};
  }
  for(const [member,delta] of changes)member.xp=Math.max(0,member.xp-delta);
  events.splice(index,1);
  shop.coins-=event.coins;
  economy.xp-=event.xp;
  document.querySelector('#rewardDate').value=day;
  for(const d of challengeDefs.filter(d=>d[3]===type)){
    const state=challengeState(d);
    if(state.n<state.target)delete economy.pendingGoals[state.key];
  }
  for(const d of [...legendMonthly,...legendMilestones]){
    const key=legendKey(d,legendMonthly.includes(d));
    if(economy.pendingGoals[key]&&legendProgress(d)<d[2])delete economy.pendingGoals[key];
  }
  commitReward();
  updateHome();refresh();renderPetMarket();renderRewards();redraw19();
  return type==='fruit'?'Apfel widerrufen.':'Shake widerrufen.';
}
