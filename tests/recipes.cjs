const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const s={URL,document:{addEventListener(){}},window:{addEventListener(){}},matchMedia:()=>({addEventListener(){}}),setInterval(){}};
for(const name of ['recipes','daylo'])vm.runInNewContext(fs.readFileSync(name+'.js','utf8'),s);
const salt={name:'Salz',unit:'nach Bedarf',amount:null};
const recipe={format:'daylo-recipe-v1',title:'Suppe',servings:4,ingredients:[salt]};
test('Originalmengen bleiben erhalten',()=>{
 const t={amount:250,unit:'ml'};
 assert.equal(s.recipeAmount(t,4,1),'62,5 ml');
 assert.equal(s.recipeAmount(t,4,8),'500 ml');
 assert.equal(s.recipeAmount({amount:.5,unit:'Stück'},4,1),'1/8 Stück');
 assert.equal(s.recipeAmount(salt,4,20),'nach Bedarf');
 assert.equal(t.amount,250);
});
test('Import ist getrennt von Sicherungen und alten Link-Rezepten',()=>{
 const parse=r=>s.parseRecipeFile(JSON.stringify(r));
 assert.equal(parse(recipe).ingredients[0].name,'Salz');
 assert.ok(s.validRecipe({title:'Alt',url:'https://example.org'}));
 for(const bad of [{backupVersion:2}, {...recipe,servings:0},{...recipe,url:'javascript:alert(1)'},{...recipe,image:'https://example.org/a.png'},{...recipe,ingredients:[{...salt,amount:-1}]}])assert.throws(()=>parse(bad));
});
test('ChatGPT-Link enthält das Dateiformat und die Fotoanweisung',()=>{
 const link=new URL(s.recipeChatURL());
 assert.equal(link.origin,'https://chatgpt.com');
 assert.ok(link.href.length<2000,link.href.length);
 assert.match(link.searchParams.get('q'),/daylo-recipe-v1/);
 assert.match(link.searchParams.get('q'),/KI-Foto/);
 assert.equal(s.instagramImage('https://www.instagram.com/reel/xyz/?tracking=1'),'https://www.instagram.com/p/xyz/media/?size=l');
 assert.equal(s.instagramImage('https://instagram.com.example.org/p/xyz/'),'');
});
