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
 assert f.evaluate('autoLight&&night')
 for mode,h,expected in [('day',23,False),('night',12,True),('auto',12,False)]:
  f.evaluate("view('shop');openAtmoShop()")
  f.evaluate('h=>window.hour=h',h)
  f.locator('[data-light='+mode+']').click(timeout=4000)
  assert f.locator('#lightModes [aria-pressed=true]').get_attribute('data-light')==mode
  assert f.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if mode=='day':p.screenshot(path='light.png')
  f.evaluate("view('island')")
  p.wait_for_timeout(400)
  assert f.evaluate('night')==expected
  p.reload()
  f=island()
  assert f.evaluate('shop.lightMode')==mode
  assert f.evaluate('night')==(mode!='day')
 for h in [5,6,19,20]:
  f.evaluate('h=>window.hour=h',h)
  p.wait_for_timeout(250)
  assert f.evaluate('night')==(h<6 or h>=20)
 assert not errors,errors
 print('OK')
 b.close()
