from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading,pathlib,json,sys
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
out=pathlib.Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="msedge")
 p=b.new_page(viewport=dict(width=390,height=844))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m: errors.append(m.text[:150]) if m.type=='error' else None)
 p.on('dialog',lambda d:d.accept())
 p.add_init_script("let testSeed=736;Math.random=()=>((testSeed=Math.imul(testSeed,1664525)+1013904223>>>0)/4294967296)")
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 p.wait_for_timeout(1200)
 print(p.evaluate('[APP_VERSION,storageMethod,Object.keys(data),Object.keys(localStorage)]'),errors)
 p.evaluate("showIsland()")
 f=p.frames[1]
 p.wait_for_timeout(600)
 ev=f.evaluate
 print(ev('[level,pets.length,Object.keys(petData).length,document.querySelector("#info").textContent]'))
 print(ev("""()=>{autoLight=false;night=false;owned.add(17);active.add(17);let result=[];
 for(level=0;level<4;level++){terrain={};frame(performance.now());let [,,x,y]=places[17],p=pets.find(a=>a.id===7);result.push([level,x,y,bankScale,petSafe(x,y,true),pathPet(p,x,y).at(-1),pathPet({id:7,x:240,y:590},x,y).at(-1)])}level=0;return result}"""))
 print('pause',ev("""()=>{let t=lastPetTime;updatePets(t+=50,()=>{});let p=pets[0];p.path=[[p.x+10,p.y]];let x=p.x;openPetPopup(p,t);updatePets(t+2900,()=>{});let paused=p.x===x;updatePets(t+3050,()=>{});lastPetTime=performance.now();return [paused,p.x-x]}"""))
 b.close()
