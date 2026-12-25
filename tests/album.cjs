// Run from the repository root with node tests/album.cjs.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const collection={members:[1,2,3].map(uid=>({uid,id:1,xp:0,active:uid!==3}))};
const scope={collection,window:{addEventListener(){}},petData:{1:{},2:{},3:{},4:{}},
  evolutions:{1:[[2,10],[3,10]]},petLevel:m=>m.level};
vm.runInNewContext(fs.readFileSync('economy.js','utf8'),scope);
vm.runInNewContext(fs.readFileSync('album.js','utf8'),scope);
scope.distributeXP(3);
const totals=()=>collection.members.map(m=>m.xp);
assert.deepEqual(totals(),[3,3,1]);
collection.primaryUid=2;
scope.distributeXP(3);
assert.deepEqual(totals(),[3.75,6,1.75]);
collection.primaryUid=3;
scope.distributeXP(1);
assert.deepEqual(totals(),[4,6.25,2.75]);
assert.deepEqual(Array.from(scope.albumPaths().flat()),[1,2,3,4]);
assert.equal(scope.canEvolve({id:1,level:9}),false);
assert.equal(scope.canEvolve({id:1,level:10}),true);
assert.equal(scope.canEvolve({id:2,level:10}),false);
