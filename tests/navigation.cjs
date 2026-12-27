const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const noop=()=>{};
function setup(){
  const ctx={document:{addEventListener:noop,querySelector:()=>null},window:{addEventListener:noop},
    matchMedia:()=>({addEventListener:noop}),setInterval:noop,save:noop,render:noop};
  for(const name of ['notes','daylo'])vm.runInNewContext(fs.readFileSync(name+'.js','utf8'),ctx);
  return ctx;
}
test('Jede offene Aufgabe in genau einer Gruppe, Listen bleiben separat',()=>{
  const s=setup();
  const g=s.taskGroups([{list:'Einkauf'},{list:'Packliste'},{priority:0},{priority:2},
    {due:'2026-03-01'},{done:'2026-02-20'},{plan:'2026-03-02',due:'2026-03-06'},
    {due:'2026-04-04'},{plan:'2026-03-04'}],'2026-03-02');
  assert.equal(g.today.length,2);
  assert.equal(g.undated.length,2);
  assert.equal(g.undated[0].priority,2);
  assert.equal(g.later.length,2);
  assert.equal(g.later[0].plan,'2026-03-04');
  assert.equal(g.done.length,1);
});
test('Mehrfach rückgängig und wiederholen, nach neuer Änderung kein altes Wiederholen',()=>{
  const s=setup();
  const n={title:'Plan',parts:[{blocks:[{text:'Abfahrt',private:true}]}]};
  s.beginHistory(n);
  n.parts[0].blocks.pop();s.touchNote(n);
  n.title='Tag';s.touchNote(n);
  s.stepNote(n,-1);s.stepNote(n,-1);
  assert.equal(n.title,'Plan');
  assert.ok(n.parts[0].blocks[0].private);
  s.stepNote(n,1);
  assert.equal(n.parts[0].blocks.length,0);
  n.title='Abend';s.touchNote(n);s.stepNote(n,1);
  assert.equal(n.title,'Abend');
});
test('Programmpunkte können den Tag wechseln, Metadaten bleiben erhalten',()=>{
  const s=setup();
  const link={text:'Tickets',private:true,url:'https://example.org'};
  const n={parts:[{blocks:[link,{text:'A'}]},{blocks:[{text:'B'}]}]};
  assert.ok(s.relocateBlock(n,0,0,1,1));
  assert.equal(n.parts[1].blocks[1],link);
  assert.ok(s.relocateBlock(n,1,1,1,0));
  assert.equal(n.parts[1].blocks[0],link);
  assert.equal(s.relocateBlock(n,1,0,4,0),false);
  assert.equal(n.parts[1].blocks.length,2);
});
