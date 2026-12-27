const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');

function setup(){
  const noop=()=>{};
  const task={title:'Buch',taskId:'id_task_1',repeat:'day',priority:0};
  const state={tasks:[task,{list:'Einkauf',title:'Milch'},{title:'Archiv',taskId:'id_task_2',done:'2026-12-25'}]};
  const api={pending:[],async sync(input){
    api.snapshot=input;
    api.pending=api.pending.filter(it=>!input.ack.includes(it.token));
    return {allowed:false,pending:api.pending};
  }};
  const scope={document:{addEventListener:noop},window:{addEventListener:noop,Capacitor:{Plugins:{AndroidTools:api}}},
    matchMedia:()=>({addEventListener:noop}),setInterval:noop,setTimeout:noop,
    localStorage:{getItem:()=>null},storageMethod:'indexeddb',structuredClone,
    data:{daylo:state},persist:async()=>true,render:noop,toast:noop,uid:()=> 'id_generated_1',
    dateKey:d=>d.toISOString().slice(0,10),today:()=> '2026-12-27',shortDate:v=>v,console};
  for(const name of ['tasks','daylo'])vm.runInNewContext(fs.readFileSync(name+'.js','utf8'),scope);
  scope.sendTaskRewards=noop;
  return {api,scope,state,task};
}
test('Widget hides previous completions, keeps today, and handles retries without repeated rewards',async()=>{
  const {api,scope,state,task}=setup();
  const action={id:task.taskId,token:'one',done:'2026-12-27'};
  api.pending=[action];
  await scope.syncAndroid();
  assert.equal(api.pending.length,0);
  assert.equal(api.snapshot.items.length,2);
  assert.equal(api.snapshot.items[0].done,action.done);
  assert.equal(state.tasks.at(-1).plan,'2026-12-28');
  api.pending=[action];
  await scope.syncAndroid();
  assert.equal(state.tasks.length,4);
  assert.equal(state.pendingTasks.length,1);
  api.pending=[{...action,done:'',token:'two'}];
  await scope.syncAndroid();
  assert.equal(task.done,'');
  assert.equal(state.tasks.length,3);
  assert.equal(state.pendingTasks.length,1);
});
test('Widget uses the actual completion day, waits for successful persistence and excludes shopping',async()=>{
  const {api,scope,state,task}=setup();
  api.pending=[{id:task.taskId,token:'yesterday',done:'2026-12-26'}];
  scope.persist=async()=>false;
  await scope.syncAndroid();
  assert.equal(api.pending.length,1);
  assert.equal(state.tasks.length,3);
  scope.persist=async()=>true;
  await scope.syncAndroid();
  assert.equal(state.tasks[0].done,'2026-12-26');
  assert.equal(state.pendingTasks[0].day,'2026-12-26');
  assert.equal(api.snapshot.items.length,1);
  assert.equal(api.snapshot.items[0].id,'id_generated_1');
});
