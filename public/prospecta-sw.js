/* Network only: never cache credentials, leads, or API responses. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method==='GET' && url.origin===self.location.origin && event.request.mode==='navigate' && ['/','/painel','/painel/','/index.html'].includes(url.pathname)){
  event.respondWith(fetch(event.request));
 }
});
