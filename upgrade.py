from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading,pathlib,json,sys
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
from pathlib import Path
import tempfile,zipfile,os,shutil
root=Path.cwd()
tmp=tempfile.TemporaryDirectory()
with zipfile.ZipFile(root/sys.argv[1]) as z:z.extractall(tmp.name)
os.chdir(next(Path(tmp.name).iterdir()))
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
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
 p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
 p.evaluate("async()=>{startSession('upper');data.activeSession.entries[0].completed=true;finishSession();await persist()}")
 p.wait_for_timeout(1500)
 snapshot="()=>[data.sessions.map(s=>s.id),islandBackup()]"
 before=p.evaluate(snapshot)
 for name in ['index.html','app.js','styles.css','island.html','sw.js']:shutil.copyfile(root/name,name)
 p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)")
 p.wait_for_function("async()=> (await caches.keys()).includes('gymtracker-shell-v10-17-13')&&!(await caches.keys()).includes('gymtracker-shell-v10-17-12-rc1')")
 p.reload()
 p.wait_for_timeout(1800)
 after=p.evaluate(snapshot)
 print('update',p.evaluate('APP_VERSION'),before[0]==after[0],[(k,before[1][k]==after[1][k]) for k in before[1]],errors)
 b.close()
os.chdir(root)
tmp.cleanup()
assert before==after and len(before[0])==1 and not errors
