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
