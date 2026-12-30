const CACHE_NAME='gymtracker-shell-v1-0-0-alpha23';
const SHELL=['./leaflet.css?v=1.0.0-alpha23','./journey.css?v=1.0.0-alpha23','./leaflet.js?v=1.0.0-alpha23','./scenery.js?v=1.0.0-alpha23','./journey.js?v=1.0.0-alpha23','./recipes.js?v=1.0.0-alpha23','./notes.js?v=1.0.0-alpha23','./backups.js?v=1.0.0-alpha23','./economy.js?v=1.0.0-alpha11','./album.js?v=1.0.0-alpha7','./album.css?v=1.0.0-alpha7','./tasks.js?v=1.0.0-alpha23','./household.js?v=1.0.0-alpha23','./shopping.js?v=1.0.0-alpha23','./daylo.svg','./daylo.css?v=1.0.0-alpha23','./daylo.js?v=1.0.0-alpha23','./morgenwald.js?v=11.0.0-rc11a','./','./index.html','./styles.css?v=1.0.0-alpha23','./app.js?v=1.0.0-alpha23','./island.html?v=1.0.0-alpha23','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE_NAME);await c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await self.clients.claim();for(const k of await caches.keys())if(k.startsWith('gymtracker-shell-')&&k!==CACHE_NAME)await caches.delete(k);})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith((async()=>{const c=await caches.open(CACHE_NAME);try{const res=await fetch(r,{cache:'no-store'});if(res.ok)await c.put(r,res.clone());return res;}catch(err){const hit=await c.match(r);if(hit)return hit;if(r.mode==='navigate'){const u=new URL(r.url);const fallback=await c.match(u.pathname.endsWith('/island.html')?'./island.html?v=1.0.0-alpha23':'./index.html');if(fallback)return fallback;}return new Response('Offline – Datei nicht verfügbar',{status:503});}})());});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const tab=tabs.find(t=>t.frameType==='top-level'&&t.url.startsWith(self.registration.scope));
    if(tab)return tab.focus();
    return self.clients.openWindow('./');
  })());
});
