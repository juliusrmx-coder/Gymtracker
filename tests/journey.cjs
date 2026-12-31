const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const s={document:{addEventListener(){}},isoDate:v=>/^\d{4}-\d{2}-\d{2}$/.test(v)};
for(const name of ['notes','journey'])vm.runInNewContext(fs.readFileSync(name+'.js','utf8'),s);
test('Bestehende Pläne werden verlustfrei zugeordnet',()=>{
  const n={title:'München',folder:'',id:'1',created:1,updated:1,parts:[{day:'2026-12-28',title:'',blocks:[]}]};
  const before=JSON.stringify(n);
  assert.ok(s.isJourney(n));assert.equal(JSON.stringify(n),before);
  assert.ok(!s.isJourney({...n,area:'collection'}));
  assert.ok(!s.isJourney({...n,parts:[],folder:'Wünsche'}));
  assert.ok(s.isJourney({...n,parts:[],folder:'Reisen'}));
  assert.ok(s.validNotes({notes:[n]}));
  assert.ok(!s.validNotes({notes:[{...n,cover:'javascript:bad'}]}));
  assert.ok(!s.validNotes({savedPlaces:[{name:'bad',id:'a',lat:91,lon:0}]}));
});
test('Alte Ortslinks bleiben erhalten, aber keine Entdeckungsdienste laufen',()=>{
  Object.assign(s,{validLink:x=>typeof x==='string'&&x.startsWith('https://'),esc:v=>String(v),ic:()=>''});
  const state={savedPlaces:[{name:'Wallberg',id:'wallberg',lat:47.67,lon:11.77},
    {name:'Museum',id:'custom-1',lat:48,lon:11,url:'https://example.org/museum'}]};
  const snapshot=JSON.stringify(state);
  assert.ok(s.validNotes(state));
  const html=s.legacyBookmarks(state);
  assert.match(html,/berge\/wallberg/);
  assert.match(html,/example.org\/museum/);
  assert.equal(s.legacyBookmarks({}),'');
  assert.equal(JSON.stringify(state),snapshot);
  assert.doesNotMatch(s.journeyTools({}),/Entdecken|Karte|GPX/);
  for(const name of ['index.html','sw.js','journey.js'])
    assert.doesNotMatch(fs.readFileSync(name,'utf8'),/scenery\.js|leaflet\.|navigator\.geolocation|open-meteo|tile\.openstreetmap/);
});
