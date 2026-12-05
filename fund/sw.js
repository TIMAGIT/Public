var CACHE = 'aras-fund-hosted-v10';
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function(e){ e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate', function(e){ e.waitUntil(caches.keys().then(function(keys){ return Promise.all(keys.map(function(k){ if(k.indexOf('aras-fund')===0 && k!==CACHE) return caches.delete(k); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('message', function(e){ if(e.data==='SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', function(e){ e.respondWith(caches.match(e.request).then(function(hit){ return hit || fetch(e.request); })); });
