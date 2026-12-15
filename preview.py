from pathlib import Path
import sys
source = Path(__file__).with_name('island.html').read_text('utf-8')
assert source.count('localStorage') == 1
source = source.replace('const previewStorage=localStorage;', '''const memory = new Map();
const previewStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};''')
controls = """
<style>
#demoBar{position:fixed;top:0;left:0;right:0;height:40px;background:#10251f;color:#c6ead7;display:flex;align-items:center;justify-content:center;gap:4px;z-index:500;font:700 12px system-ui}
#demoBar button{width:auto;min-width:28px;padding:5px;margin:0;font:700 14px system-ui;border:1px solid #568676;border-radius:6px;color:white;background:#21483d}
#demoBar button[aria-pressed=true]{background:#bef398;color:#173c30}
body.island-full #wallet{top:44px!important}body:not(.island-full){padding-top:42px}
</style>
<div id="demoBar">TEST
<button onclick="demoStage(0)">I</button><button onclick="demoStage(1)">II</button>
<button onclick="demoStage(2)">III</button><button onclick="demoStage(3)">IV</button>
<button onclick="view('shop');shopTab(false)">Shop</button>
<button onclick="testSwim()">Schwimmen</button></div>
<script>

shop.coins=5000;
collection.members=[1,4,7,129].map((id,i)=>({uid:i+1,id,xp:0,active:true}));
collection.next=5;collection.seen=collection.members.map(m=>m.id);
function demoStage(n){
 level=n;terrain={};owned.add(17);active.add(17);
 document.querySelectorAll('#demoBar button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
 refresh();syncTeam();saveShop();openIsland();
}
function testSwim(){
 openIsland();chooseLight('day');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const a=pets.find(p=>p.id===7);if(!a)return;
  const [,,x,y]=places[17];
  a.path=pathPet(a,x,y);a.dest=[x,y];a.bench=false;a.wait=0;
 }));
}
demoStage(0);chooseLight('day');
</script>"""
target=Path(sys.argv[1]).resolve()
assert target!=Path(__file__).with_name('island.html').resolve()
target.write_text(source.replace('</html>',controls+'</html>'),'utf-8')

