const PREFIX="stueradio-app-";
const CACHE="stueradio-app-v9";
const SHELL=["/","/manifest.webmanifest","/icon.svg","/icon-192.png","/icon-512.png","/icon-maskable-512.png","/src/styles.css","/src/app.js","/src/app-updates.js","/src/cover-art.js","/src/media-session.js","/src/photo-albums.js","/src/photo-experience.js","/src/sleep-timer.js"];

self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const old=(await caches.keys()).filter(key=>key!==CACHE);
    // Releases before PREFIX cannot reload themselves, so an open page would stay outdated.
    const legacy=old.length>0 && !old.some(key=>key.startsWith(PREFIX));
    await Promise.all(old.map(key=>caches.delete(key)));
    await self.clients.claim();
    if(!legacy) return;
    // Do not await navigation: it needs this worker to finish activating first. A URL with a hash would only scroll.
    for(const client of await self.clients.matchAll({type:"window"})) client.navigate(client.url.split("#")[0]).catch(()=>{});
  })());
});

self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=="GET") return;

  if(url.pathname.startsWith("/api/") || url.hostname==="api.open-meteo.com"){
    event.respondWith(fetch(event.request));
    return;
  }

  if(event.request.mode==="navigate"){
    event.respondWith(
      // Restored tabs may otherwise accept outdated HTML from the browser's HTTP cache.
      fetch(event.request,{cache:"no-cache"})
        .then(response=>{
          if(response.ok){
            const copy=response.clone();
            event.waitUntil(caches.open(CACHE).then(cache=>cache.put("/",copy)));
          }
          return response;
        })
        .catch(()=>caches.match("/",{cacheName:CACHE}))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request,{cacheName:CACHE}).then(cached=>{
      const network=fetch(event.request).then(response=>{
        if(response.ok){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put(event.request,copy));
        }
        return response;
      }).catch(()=>cached);
      return cached||network;
    })
  );
});
