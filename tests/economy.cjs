// Run from the repository root with node tests/economy.cjs.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const s={shop:{coins:500},stock12:[{id:22,key:1}],paid12:new Set([1]),preview11:false,
  testMode:false,previewStorage:{setItem(){}},note11(){}};
vm.runInNewContext(fs.readFileSync('economy.js','utf8'),s);
s.petLevel=m=>s.memberLevel(m.xp);
const paths={1:[[2,10]],2:[[3,20]],4:[[5,10],[6,10]]};
assert.equal(s.memberThreshold(30),4292);
const members=[];
for(let n=0;n<100;n++){
  const start=10*n*n,span=10*(2*n+1);
  for(const delta of [0,span/2,span-.25])members.push({xp:start+delta,id:1});
}
const old={members,primaryUid:2};
s.upgradeCollection(old,paths);
const snapshot=JSON.stringify(old);
s.upgradeCollection(old,paths);
assert.equal(JSON.stringify(old),snapshot);
for(const [i,m] of members.entries()){
  const n=Math.floor(i/3);
  assert.equal(s.petLevel(m),n+1);
  const a=s.memberThreshold(n+1),b=s.memberThreshold(n+2);
  assert.ok(Math.abs((m.xp-a)/(b-a)-(m.previousXP-10*n*n)/(20*n+10))<.003);
}
s.adjustEvolutions(paths);
assert.deepEqual(paths,{1:[[2,15]],2:[[3,30]],4:[[5,30],[6,30]]});
assert(s.evolutionReady(members[27],15));
assert(!s.evolutionReady({...members[27],id:2},30));
assert(s.evolutionReady({...members[57],id:2},30));
assert(!s.evolutionReady({id:1,xp:810},15));
assert(!s.buyTier(14,0));
assert(s.buyTier(22,0));
assert(!s.buyTier(22,0));
assert.equal(s.shop.coins,320);
s.previewStorage.setItem=()=>{throw Error('Storage full')};
assert(!s.buyTier(22,1));
assert.equal(s.shop.coins,320);
s.previewStorage.setItem=()=>{};
assert(s.buyTier(22,1));
assert.equal(s.shop.coins,0);
assert(!s.buyTier(22,2));
