const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const ctx={document:{addEventListener(){}},validLink:x=>x.startsWith('https://')};
vm.runInNewContext(fs.readFileSync('notes.js','utf8')+';Object.assign(this,{noteSection,noteBlock})',ctx);
test('Alte Daten und neue Blöcke validieren',()=>{
  assert.ok(ctx.validNotes({}));
  assert.ok(!ctx.validNotes({notes:[null]}));
  const n={id:'a',title:'Trip',folder:'',created:1,updated:1,parts:[ctx.noteSection()]};
  n.parts[0].blocks.push(ctx.noteBlock());
  assert.ok(ctx.validNotes({notes:[n]}));
  assert.ok(!ctx.validNotes({notes:[n,n]}));
});
test('Privates und abgewählte Abschnitte beeinflussen auch die Summe nicht',()=>{
  const cost=price=>({...ctx.noteBlock('cost'),price});
  const n={title:'Reise',parts:[{title:'Tag',blocks:[cost('8'),{...cost('111'),private:true,text:'Geheim'}]},
    {title:'Intern',blocks:[cost('500')]}]};
  const text=ctx.noteMessage(n,'plain',new Set([1]));
  assert.match(text,/Gesamt · 8,00/);
  assert.doesNotMatch(text,/Geheim|Intern|111|500|▪/);
  assert.match(ctx.noteMessage(n,'soft',new Set([1]),true),/▪️ \*Tag\*/);
});
test('Ordner, Sortierung und Altdaten ohne Ordnerliste',()=>{
  const notes=['Wien','Berlin','Köln'].map((title,i)=>({title,folder:i===2?'Ideen':'Reisen',created:i,updated:3-i}));
  const state={notes};
  assert.equal(ctx.visibleNotes(state,'Reisen',false)[0].title,'Wien');
  state.noteSort='created';
  assert.equal(ctx.visibleNotes(state,'Reisen',false)[0].title,'Berlin');
  state.noteSort='az';
  assert.equal(ctx.visibleNotes(state,'',false).map(x=>x.title).join(','),'Berlin,Köln,Wien');
  assert.equal(ctx.validNotes({noteFolders:[null]}),false);
});
test('Reisezeitraum aus vorhandenen Tagen, Verschieben und Kürzen ohne Textverlust',()=>{
  ctx.dateFmt=d=>d.split('-').reverse().join('.');
  const n={parts:[ctx.noteSection('Anreise','2026-12-30'),ctx.noteSection('Kino','2026-12-31'),ctx.noteSection('Ideen')]};
  assert.equal(ctx.travelRange(n).label,'30.12.2026 – 31.12.2026');
  ctx.reschedule(n,['2027-01-01','2027-01-02','2027-01-03']);
  assert.equal(n.parts[1].day,'2027-01-02');
  assert.equal(ctx.travelRange(n).label,'01.01.2027 – 03.01.2027');
  ctx.reschedule(n,['2027-01-05']);
  assert.equal(ctx.travelRange(n).label,'05.01.2027');
  assert.equal(n.parts[1].title,'Kino');
  assert.equal(n.parts[1].day,'');
  assert.equal(n.parts[2].title,'Ideen');
});
test('Links erscheinen gesammelt, private und abgewählte URLs fehlen',()=>{
  const link=(text,url)=>({...ctx.noteBlock('link'),text,url});
  const n={title:'Test',parts:[{title:'Tag',blocks:[link('Plan','https://example.org/a?x=1&y=2'),
    {...link('Geheim','https://example.org/privat'),private:true}]},
    {title:'Ausgelassen',blocks:[link('Übersicht','https://example.org/intern')]}]};
  const before=JSON.stringify(n);
  const text=ctx.noteMessage(n,'plain',new Set([1]),true);
  assert.match(text,/\*Links\*\nPlan\nhttps:\/\/example.org\/a\?x=1&y=2$/);
  assert.doesNotMatch(text,/Geheim|privat|intern|Ausgelassen/);
  assert.equal(JSON.stringify(n),before);
});
test('Linktitel erscheinen genau einmal am Ende, normaler Text bleibt im Tagesabschnitt',()=>{
  const n={title:'Plan',parts:[{title:'Tag',blocks:[
    {...ctx.noteBlock('text'),text:'Ausflug'},
    {...ctx.noteBlock('link'),text:'Zum Programm',url:'https://example.org/program'}]}]};
  for(const wa of [false,true]){
    const text=ctx.noteMessage(n,'plain',new Set(),wa);
    assert.equal(text.split('Zum Programm').length,2);
    assert.ok(text.indexOf('Zum Programm')>text.indexOf('Links'));
    assert.ok(text.indexOf('Ausflug')<text.indexOf('Links'));
  }
});
