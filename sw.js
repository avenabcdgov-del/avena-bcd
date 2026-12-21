/* BCD service worker — lets the app open and work with no signal */
const V='bcd-v1';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png',
 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
 'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(CORE.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET')return;
 if(u.hostname==='api.github.com'||u.hostname==='raw.githubusercontent.com')return; // live data is never cached here
 if(r.mode==='navigate'){
  e.respondWith((async()=>{const c=await caches.open(V);
   try{const n=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),5000))]);if(n&&n.ok)c.put('index.html',n.clone());return n}
   catch(err){return (await c.match('index.html',{ignoreSearch:true}))||(await c.match('./',{ignoreSearch:true}))||Response.error()}})());return}
 e.respondWith((async()=>{const c=await caches.open(V);const hit=await c.match(r,{ignoreVary:true});
  const net=fetch(r).then(n=>{if(n&&(n.ok||n.type==='opaque'))c.put(r,n.clone());return n}).catch(()=>null);
  return hit||(await net)||Response.error()})())});
