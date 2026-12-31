const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const s={crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,atob,btoa,structuredClone,document:{addEventListener(){}},window:{addEventListener(){}}};
vm.runInNewContext(fs.readFileSync('private.js','utf8'),s);
test('Protected records survive JSON round trips. Wrong passwords and modified records fail.',async()=>{
  const salt=btoa('abcdefghijklmnop'),key=await s.lockKey('test only',salt);
  const a=await s.sealRecord('list',{name:'Äpfel 🍏'},key,salt);
  assert.ok(s.validLocks([a]));
  assert.equal((await s.readRecord(JSON.parse(JSON.stringify(a)),key)).name,'Äpfel 🍏');
  await assert.rejects(s.readRecord(a,await s.lockKey('test false',salt)));
  await assert.rejects(s.readRecord({...a,kind:'collection'},key));
  const b=await s.sealRecord('list',{name:'Äpfel 🍏'},key,salt);
  assert.notEqual(a.iv,b.iv);
  assert.ok(!s.validLocks([{...a,box:''}]));
});
test('Historical snapshots retain their own values and other lists',async()=>{
  const salt=btoa('abcdefghijklmnop'),key=await s.lockKey('test only',salt);
  const rows=['alt','neu'].map(title=>({backup:{data:{daylo:{lists:['Einkauf','Privat'],tasks:[{title,list:'Privat'},{title:'Milch',list:'Einkauf'}]}}}}));
  const next=await s.protectHistory(rows,'list','Privat',key,salt);
  for(const [i,row] of next.entries()){
    const s2=row.backup.data.daylo;
    assert.equal(s2.tasks.length,1);assert.equal(s2.tasks[0].title,'Milch');
    assert.equal((await s.readRecord(s2.locked[0],key)).items[0].title,rows[i].backup.data.daylo.tasks[0].title);
  }
  assert.notEqual(next[0].backup.data.daylo.locked[0].iv,next[1].backup.data.daylo.locked[0].iv);
});
