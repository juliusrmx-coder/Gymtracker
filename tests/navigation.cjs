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
test('Neuerungen passen zur App-Version und erscheinen nur einmal nach einem Update',()=>{
  const source=fs.readFileSync('app.js','utf8');
  const current=Number(require('../package.json').version.split('alpha')[1]);
  const seen=new Map();
  let opens=0;
  const ctx={document:{addEventListener:noop,querySelector:()=>null},storageMethod:'indexeddb',esc:x=>x,
    localStorage:{getItem:k=>seen.get(k),setItem:(k,v)=>seen.set(k,v)},
    sheet:()=>{opens++;return {querySelector:()=>({})}}};
  vm.runInNewContext(source.slice(source.indexOf('const releaseNotes='),source.indexOf('async function initialize()')),ctx);
  assert.match(ctx.newsSettings(),new RegExp('Alpha '+current+'<'));
  ctx.showReleaseNews(undefined);
  ctx.showReleaseNews('1.0.0-alpha'+current);
  assert.equal(opens,0);
  for(let i=0;i<2;i++)ctx.showReleaseNews('1.0.0-alpha'+(current-1));
  assert.equal(opens,1);
});
test('Rückgängig stellt nur die letzte Löschung innerhalb von fünf Sekunden wieder her',()=>{
  const s=setup();
  let bar,timer;
  s.data={daylo:{}};
  s.document.getElementById=()=>bar;
  s.document.createElement=()=>({setAttribute:noop,append(_,btn){this.btn=btn},remove(){this.isConnected=false}});
  s.document.body={append(b){bar=b;b.isConnected=true}};
  s.setTimeout=(fn,ms)=>{assert.equal(ms,5000);timer=fn};
  const a={},b={};
  s.trashNote(a);const old=bar;
  s.trashNote(b);old.btn.onclick();assert.equal(a.deleted,true);
  bar.btn.onclick();assert.equal(b.deleted,false);
  s.trashNote(b);timer();bar.btn.onclick();assert.equal(b.deleted,true);
});
