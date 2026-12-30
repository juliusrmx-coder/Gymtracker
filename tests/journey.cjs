const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const s={document:{addEventListener(){}},isoDate:v=>/^\d{4}-\d{2}-\d{2}$/.test(v)};
for(const name of ['notes','journey'])vm.runInNewContext(fs.readFileSync(name+'.js','utf8'),s);
vm.runInNewContext("Object.assign(this,{placeById,validPoint})",s);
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
test('Entfernung und Vorschlag verändern niemals die Reihenfolge im Plan',()=>{
  const a={lat:0,lon:0},b={lat:0,lon:2},c={lat:0,lon:1},points=[a,b,c];
  assert.ok(Math.abs(s.distance(a,c)-111.195)<.01);
  assert.deepEqual([...s.suggestedOrder(points)],[a,c,b]);assert.equal(points[1],b);
});
test('Karten und Reisemappen schließen private Orte aus',()=>{
  const p=s.placeById('baumgartenschneid'),b=s.placeBlock(p);
  assert.equal(s.stopsFor({parts:[{day:'',title:'',blocks:[b,{...b,private:true}]}]}).length,1);
});
test('Fotoquellen vorhanden, Touren haben drei Fotos und belegte Startpunkte',()=>{
  vm.runInNewContext(fs.readFileSync('scenery.js','utf8'),s);
  for(const p of s.nearList()){
    assert.ok(s.validPoint(p));
    if(p.km)assert.ok(p.photos.length>=3&&p.grade&&p.up&&p.min);
    for(const id of p.photos){
      const [author,source,license,url,photo]=vm.runInNewContext('scenery['+id+']',s);
      assert.ok(author&&license&&source.startsWith('https://commons.wikimedia.org/wiki/File:'));
      assert.ok(url||license==='Public domain');
      assert.ok(photo.startsWith('data:image/jpeg;base64,'));
    }
  }
});
