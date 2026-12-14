const prefix='ward18-1-'+self.registration.scope,cacheName=prefix+'-3'
const assets=['./amiri.ttf','./verses.js','./','./index.html','./app.css','./app.js','./prior.js','./engine.js','./data.js','./NotoSansArabic-Regular.ttf','./NotoSansArabic-Bold.ttf','./icon.png','./icon512.png','./manifest.json']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith(prefix)||k.startsWith('ward18-'+self.registration.scope))&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&assets.some(a=>new URL(a,self.registration.scope).pathname===u.pathname)&&u.origin===location.origin)
 e.respondWith(caches.open(cacheName).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))
})
