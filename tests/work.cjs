const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{};
const s={document:{addEventListener:noop},window:{addEventListener:noop},matchMedia:()=>({addEventListener:noop}),setInterval:noop};
vm.runInNewContext(fs.readFileSync('daylo.js','utf8'),s);
const shifts=[
  {day:'2025-12-29',hours:2,rate:30},
  {day:'2026-03-19',hours:1.5,rate:30,submitted:true},
  {day:'2026-01-21',hours:2,rate:30,submitted:false},
  {day:'2026-03-20',hours:1.25,rate:28.75,submitted:false}
];
test('Kalenderjahr mit deutschen Monaten, Stunden und Cent pro Einsatz',()=>{
  const snapshot=JSON.stringify(shifts);
  const a=s.workSummary(shifts,'2026','');
  assert.equal(a.months.length,12);
  assert.equal(a.months[2].name,'März');
  assert.equal(a.months[11].name,'Dezember');
  assert.equal(a.months[1].count,0);
  assert.equal(a.total.hours,4.75);
  assert.equal(a.total.cents,14094);
  assert.equal(a.total.cents,a.open.cents+a.sent.cents);
  assert.equal(a.outside.length,1);
  assert.equal(JSON.stringify(shifts),snapshot);
});
test('Monatsfilter behält die ursprünglichen Indizes für Wischen und Bearbeiten',()=>{
  const a=s.workSummary(shifts,'2026','2026-03');
  assert.equal(a.selected.entries[0].index,3);
  assert.equal(a.selected.entries[1].index,1);
  assert.equal(a.sent.cents,4500);
  assert.equal(a.open.cents,3594);
  assert.equal(a.total.hours,2.75);
  assert.equal(s.workSummary([],'2026','2026-09').total.count,0);
});
