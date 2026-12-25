const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const day='2026-03-15';
function setup(){
  const noop=()=>{};
  const ctx={window:{addEventListener:noop},collection:{members:[{uid:1,xp:5},{uid:2,xp:1}],primaryUid:1},
    economy:{xp:0,events:[],pendingGoals:{}},shop:{coins:0},localDay:()=>day,document:{querySelector:()=>({})},
    challengeDefs:[],legendMonthly:[],legendMilestones:[],commitReward:noop,updateHome:noop,refresh:noop,
    renderPetMarket:noop,renderRewards:noop,redraw19:noop};
  for(const name of ['economy','album'])vm.runInNewContext(fs.readFileSync(name+'.js','utf8'),ctx);
  ctx.add=type=>{
    const xp=type==='fruit'?15:30,event={type,xp,coins:xp,day};
    ctx.shop.coins+=xp;ctx.economy.xp+=xp;
    ctx.awardEvent(event);ctx.economy.events.push(event);
  };
  return ctx;
}
test('Only latest matching entry reversed, including original fractional shares',()=>{
  const s=setup();
  s.add('fruit');s.add('shake');
  s.collection.primaryUid=2;s.add('fruit');
  s.collection.primaryUid=1;s.undoDailyReward('fruit',day);
  assert.deepEqual(s.collection.members.map(m=>m.xp),[50,12.25]);
  s.undoDailyReward('shake',day);s.undoDailyReward('shake',day);
  s.undoDailyReward('fruit','2026-03-14');
  assert.equal(s.shop.coins,15);
  s.undoDailyReward('fruit',day);
  assert.deepEqual(s.collection.members.map(m=>m.xp),[5,1]);
  assert.equal(s.economy.xp,0);
  assert.equal(s.shop.coins,0);
});
test('Legacy entry recheck does not grant member XP twice',()=>{
  const s=setup();s.add('shake');delete s.economy.events[0].shares;
  s.undoDailyReward('shake',day);s.add('shake');
  assert.deepEqual(s.collection.members.map(m=>m.xp),[35,8.5]);
  s.shop.coins=0;s.undoDailyReward('shake',day);
  assert.equal(s.economy.events.length,1);
});
