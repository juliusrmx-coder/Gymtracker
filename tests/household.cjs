// Run from the repository root with node tests/household.cjs.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const scope={data:{daylo:{}},isoDate:s=>/^\d{4}-\d{2}-\d{2}$/.test(s),
  dateKey:d=>d.toISOString().slice(0,10),
  dayAt:(day,n)=>new Date(Date.parse(day)+n*86400000)};
vm.runInNewContext(fs.readFileSync('household.js','utf8'),scope);
const h=scope.household();
assert(scope.validHousehold(undefined));
assert(scope.validHousehold(h));
assert(!scope.validHousehold({...h,room:{interval:0,last:''}}));
assert.equal(scope.choresForDay('2026-03-28').length,0);
h.room.last='2026-03-28';
for(const [date,expected] of [['2026-03-28',100],['2026-04-02',29],['2026-04-04',0],['2026-04-05',0]]){
  assert.equal(scope.choreStatus(h.room,date).percent,expected);
}
assert.equal(scope.choresForDay('2026-04-04').length,1);
h.room.last='2026-04-02';
assert.equal(scope.choreStatus(h.room,'2026-04-02').due,'2026-04-09');
assert.equal(scope.choresForDay('2026-04-04').length,0);
assert(!scope.validHousehold({...h,pending:[{day:h.room.last,key:'trash',count:0}]}));
