const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const ctx={window:{addEventListener(){}},islandKeys:['collection','world','economy']};
vm.runInNewContext(fs.readFileSync('backups.js','utf8'),ctx);
const entry=(key,data)=>({key,backup:{data,island:{}}});
test('Sieben geänderte Tage und genau eine Sicherung vor Import',()=>{
  let rows=[entry('before',0)];
  for(let n=1;n<=10;n++)rows=ctx.rotateSnapshots(rows,entry(String(n),n));
  assert.equal(rows.map(r=>r.key).join(','),'before,10,9,8,7,6,5,4');
  assert.equal(ctx.rotateSnapshots(rows,entry('11',10)),rows);
  rows=ctx.rotateSnapshots(rows,entry('10',11));
  rows=ctx.rotateSnapshots(rows,entry('before',12));
  assert.equal(rows.length,8);
  assert.equal(rows[0].backup.data,12);
  assert.equal(rows[1].backup.data,11);
});
test('Importvorschau unterscheidet alte Formate und zeigt Inselwerte',()=>{
  const data={sessions:[],bodyEntries:[]};
  assert.match(ctx.importSummary({backupVersion:1},data),/Insel bleibt erhalten/);
  const island={collection:{members:[{}]},world:{stage:1,coins:127,owned:[]},economy:{xp:19}};
  const summary=ctx.importSummary({backupVersion:2,island},data);
  assert.match(summary,/Alltagsdaten bleiben erhalten/);
  assert.match(summary,/1 Begleiter · 127 Coins · 19 Insel-XP/);
  assert.match(summary,/Inselstufe 2/);
});
