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
 ev("""()=>{autoLight=false;night=false;owned.add(17);active.add(17);collection.members=[1,4,7,129].map((id,i)=>({uid:i+1,id,xp:0,active:true}));collection.next=5;level=0;syncTeam();for(let id in petData)for(let [m,a] of Object.entries(petData[id])){let im=new Image;im.src=a[4];petImages[id+m]=im}}""")
 ev("Promise.all(Object.values(petImages).map(i=>i.decode()))")
 print('empty',ev("Object.keys(petData).flatMap(id=>Object.keys(petData[id]).filter(m=>!frameBounds(id,m).length).map(m=>id+m))"))
 for i in range(4):
  p.set_viewport_size(dict(width=[360,390,412,375][i],height=[800,844,915,667][i]))
  for night in [0,1]:
   ev(f'()=>{{night=!!{night};level={i};terrain={{}};syncTeam()}}')
   p.wait_for_timeout(750)
   p.screenshot(path=out/f'{i}-{night}.png')
   print(i,night,ev('[level,visible(17),places[17].slice(2),pathPet({id:7,x:240,y:590},places[17][2],places[17][3]).at(-1),pets.map(p=>p.mode),document.querySelector("#info").textContent]'))
 print('all species',ev("""()=>{let missing=[],calls=0,orig=g.drawImage;g.drawImage=(im,x,y,w,h,...rest)=>{if(x<0||y<0||x+w>im.width||y+h>im.height)throw Error('crop');calls++;orig.call(g,im,x,y,w,h,...rest)};try{for(let id of Object.keys(petData).map(Number))for(let mode of ['Walk','Idle','Sleep'])for(let dir of [2,6]){let prev=calls;drawPet({id,mode,dir,path:[],x:200,y:500,asleep:mode==='Sleep',deep:deepSpecies.has(id)},1200);if(prev===calls)missing.push([id,mode,dir])}}finally{g.drawImage=orig}return [calls,missing]}"""))
 ev("()=>{night=false;syncTeam();window.watch={n:0,mins:[],maxs:[]};let original=updatePets;updatePets=(t,add)=>{original(t,add);watch.n++;let p=pets.find(a=>a.id===129);if(p){watch.mins.push(p.x);watch.maxs.push(p.y)}}}")
 for j in range(6):
  p.wait_for_timeout(5000)
  p.screenshot(path=out/f'motion-{j}.png')
 print('live',ev("[watch.n,Math.min(...watch.mins),Math.max(...watch.mins),Math.min(...watch.maxs),Math.max(...watch.maxs)]"))
 print('simulation',ev("""()=>{night=false;level=3;syncTeam();let stats={unsafe:0,sleepMove:0,stuck:0,bank:0,draws:0},t=lastPetTime;
 for(let j=0;j<3600;j++){night=j>=2400;let old=pets.map(p=>[p.x,p.y,p.asleep]);updatePets(t+=50,()=>stats.draws++);pets.forEach((p,i)=>{let d=Math.hypot(p.x-old[i][0],p.y-old[i][1]);if(p.asleep&&old[i][2]&&d)stats.sleepMove++;if(p.deep&&!d)stats.stuck++;if(p.deep?!deepSafe(p,p.x,p.y):!petSafeRaw(p.x,p.y,waterPets.has(p.id)))stats.unsafe++;if(p.id===7&&Math.hypot(p.x-places[17][2],p.y-places[17][3])<35)stats.bank++})}
 night=false;updatePets(t+=50,()=>{});let a=pets[0];a.path=[[200,500]];openPetPopup(a,t);stats.retained=a.path.length;stats.rows=[0,1,2,3,4,5,6,7].map(dir=>{let row;let draw=g.drawImage;g.drawImage=(im,x,y)=>row=y/petData[1].Walk[1];drawPet({...a,mode:'Walk',dir,asleep:false},t);g.drawImage=draw;return row});lastPetTime=performance.now();return stats}"""))
 ev("view('shop')")
 p.screenshot(path=out/'shop.png')
 print('purchase',ev("()=>{shop.coins=500;let old=capacity();buyExtraSlot();return [capacity()-old,shop.coins]}"))
 print('training',p.evaluate("async()=>{startSession('upper');data.activeSession.entries[0].completed=true;finishSession();await persist();return (await dbGet()).sessions.length}"))
 p.wait_for_timeout(600)
 with p.expect_download() as dl:p.evaluate("exportBackup()")
 raw=dl.value.path().read_text(encoding='utf8')
 print('restore',p.evaluate("""async raw=>{data.sessions=[];await importBackup(new File([raw],'test.json'));return [data.sessions.length,(await dbGet()).sessions.length]}""",raw))
 p.wait_for_timeout(1000)
 print('cache',p.evaluate("caches.keys()"),'errors',errors)
 p.context.set_offline(True)
 p.reload()
 p.wait_for_timeout(1500)
 print('offline',p.evaluate('[APP_VERSION,data.sessions.length]'),p.frames[1].evaluate('pets.length'),errors)
 b.close()

