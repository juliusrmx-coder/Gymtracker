// Run from the repository root with node tests/shopping.cjs.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const shop={document:{addEventListener(){}}};
vm.runInNewContext(fs.readFileSync('shopping.js','utf8'),shop);
for(const title of ['Tomtaen','500 g Tomatn','Bananna','Brokoli','Äpfel','2 Aepfel','Papirka','1 kg Kartoffeln','Möhren','Gurke','Gemuese']){
  assert.equal(shop.aisleFor(title),'Obst & Gemüse',title);
}
for(const [title,group] of [
  ['1,5 l Michl','Kühlregal & Eier'],['Käse','Kühlregal & Eier'],['Kaese','Kühlregal & Eier'],
  ['TK Beeren','Tiefkühlung'],['Apfelsaft','Getränke'],['Tomatenmark','Vorrat'],
  ['Brötchen','Backwaren'],['Kiwano','Sonstiges'],['','Sonstiges']
])assert.equal(shop.aisleFor(title),group,title);
assert.equal(shop.aisleFor('3 Kiwano',{kiwano:'Obst & Gemüse'}),'Obst & Gemüse');
assert.deepEqual([...shop.splitBasket('2 Äpfel, 1,5 l Milch\nBrot; 0,5 kg Reis,,')],['2 Äpfel','1,5 l Milch','Brot','0,5 kg Reis']);
assert.equal(shop.validMarket(undefined),true);
assert.equal(shop.validMarket({route:[]}),false);
assert.equal(shop.quantity('500 g Tomaten').name,'500 g Tomaten');
assert.equal(shop.quantity('2 Milch').count,2);
shop.data={daylo:{tasks:[]}};
shop.confirm=()=>true;
shop.addGroceries(['Milch','2 Milch','500 g Tomaten','500 g Tomaten']);
assert.equal(shop.data.daylo.tasks[0].title,'3 Milch');
assert.equal(shop.data.daylo.tasks[1].title,'2 500 g Tomaten');
shop.confirm=()=>false;
shop.addGroceries(['Milch']);
assert.equal(shop.data.daylo.tasks.length,3);
for(const [raw,label,name] of [['500g Nudeln','500 g','Nudeln'],['2x Milch','2×','Milch'],['3 Äpfel','3×','Äpfel'],['2 XL Eier','2×','XL Eier'],['1.5l Wasser','1,5 l','Wasser']]){
  assert.equal(shop.groceryParts(raw).label,label);
  assert.equal(shop.groceryParts(raw).name,name);
}
assert.equal(shop.suggestGroceries('Son',['Sonnenbrot'])[0],'Sonnenbrot');
assert.ok(shop.suggestGroceries('Mil',[]).includes('Milch'));
shop.data.daylo.tasks=[{title:'Milch',list:'Einkauf'},{title:'Tomtaen',list:'Einkauf'},{title:'Lachs',list:'Einkauf'},{title:'Reis',list:'Einkauf'},{title:'Brot',list:'Einkauf',done:'2026-01-01'},{title:'Privat'}];
assert.equal(shop.basketMessage(),'Einkaufsliste\n\nObst & Gemüse\n• Tomtaen\n\nKühlregal\n• Milch\n• Lachs\n\nRest\n• Reis');
assert.ok(shop.validMarket(shop.data.daylo.market));
assert.equal(shop.suggestGroceries('Mi',['Miso','Milch','Milch'])[0],'Milch');
shop.document.getElementById=()=>null;
shop.save=shop.render=()=>{};
shop.resetBasket(false);
assert.equal(shop.data.daylo.tasks.length,1);
shop.addGroceries(['Butter']);
shop.resetBasket(true);
assert.equal(shop.data.daylo.tasks.length,7);
assert.equal(shop.data.daylo.tasks.at(-1).done,'2026-01-01');
shop.resetBasket(true);
assert.equal(shop.data.daylo.tasks.length,7);
