// Run from the repository root with node tests/tasks.cjs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
let sequence=0;
const scope={document:{addEventListener(){}},setInterval(){},
  uid:()=> 'id_test_'+(++sequence),
  isoDate:v=>Number.isFinite(Date.parse(v)),
  dateKey:d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),
  dayAt:(day,n=0)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return d}};
vm.runInNewContext(fs.readFileSync('tasks.js','utf8'),scope);
const first={title:'Test',due:'2028-01-31',plan:'2028-01-29',remind:'2028-01-30T09:00',repeat:'month',priority:2};
const second=scope.nextOccurrence(first,'2028-01-28');
assert.equal(second.due,'2028-02-29');
assert.equal(second.plan,'2028-02-27');
assert.equal(second.remind,'2028-02-28T09:00');
const third=scope.nextOccurrence(second,'2028-02-29');
assert.equal(third.due,'2028-03-31');
assert.notEqual(third.taskId,second.taskId);
assert.equal(scope.nextOccurrence(first,'2029-01-31').due,'2029-02-28');
assert.equal(scope.nextOccurrence({...first,repeat:'week'},'2028-02-08').due,'2028-02-14');
assert.equal(scope.nextOccurrence({repeat:'day'},'2028-12-31').plan,'2029-01-01');
assert.equal(scope.validTaskOptions({tasks:[{}]}),true);
assert.equal(scope.validTaskOptions({tasks:[{repeat:'invalid'}]}),false);
assert.equal(scope.validTaskOptions({tasks:[first,second,third],homeCards:['house','week']}),true);
assert.equal(scope.validTaskOptions({tasks:[],homeCards:['house','house']}),false);
