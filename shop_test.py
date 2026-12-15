from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':360,'height':800})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.hour=23;Date.prototype.getHours=()=>window.hour')
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 def island():
  p.wait_for_timeout(650)
  p.evaluate('showIsland()')
  f=p.frames[1]
  f.wait_for_function('!document.querySelector("#world").hidden')
  return f
 f=island()
 f.evaluate("()=>{chooseLight('day');owned.add(17);active.add(17);shop.coins=5000;refresh();syncTeam();view('shop');shopTab(false)}")
 for tab in ['tabBuildings','tabPokemon','tabAtmo']:
  f.locator('#'+tab).click(timeout=3000)
  p.wait_for_timeout(650)
  p.screenshot(path=tab+'.png')
  assert f.evaluate('document.documentElement.scrollWidth<=innerWidth')
 f.locator('#tabBuildings').click()
 f.locator('#slotArt').locator('..').locator('button').click(timeout=3000)
 assert f.evaluate('[capacity(),shop.coins]')==[5,4700]
 f.evaluate("view('island')")
 p.wait_for_timeout(400)
 for i in range(4):
  f.evaluate('n=>{level=n;terrain={};syncTeam()}',i)
  p.wait_for_timeout(450)
  result=f.evaluate("""()=>{let [,,x,y]=places[17],a=pets.find(p=>p.id===7);pets.splice(0,pets.length,a);let path=pathPet(a,x,y);let start=[a.x,a.y];a.path=path;a.dest=[x,y];a.bench=false;a.wait=0;let t=lastPetTime,peak=0,land=false,returned=false;
  for(let j=0;j<1100;j++){
   updatePets(t+=50,()=>{});let d=waterDepth(a.x,a.y);
   if(d>.9&&!peak){peak=d;window.wet=[a.x,a.y]}
   if(!a.path.length&&!land&&Math.hypot(a.x-x,a.y-y)<10&&d===0){
    land=true;window.arrival=[a.x,a.y];
   }
   if(land&&coast(a.x,a.y)<1){returned=true;break}
  }
  lastPetTime=performance.now();return [peak,land,returned,window.arrival,document.querySelector('#info').textContent]}""")
  print(i,result)
  assert all(result[:3]) and not result[-1]
  if i==0:
   for key in ['wet','arrival']:
    f.evaluate("""key=>{const a=pets[0];[a.x,a.y]=window[key];a.wait=Infinity;a.path=[];a.dir=2;}""",key)
    p.wait_for_timeout(250)
    p.screenshot(path=key+'.png')
 assert not errors,errors
 b.close()
