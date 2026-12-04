/* All-in-One Productivity App — offline cache (Phase 1).
   Caches the app shell so the PWA opens without a network connection.
   User data lives in localStorage on the device, never in this cache. */
var CACHE = "aio-productivity-v8";
var CORE = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    /* Cache Storage is shared across the whole origin, and the
       Aras Fund app lives under /Public/fund/ on this same origin.
       Cleanup must therefore ONLY ever delete this app's own
       caches (the "aio-productivity-" prefix) — deleting every
       other cache, as this handler once did, wiped the fund
       app's offline cache every time this app updated. */
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf("aio-productivity-") === 0 && k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  /* version.json is the update-check probe: it must always come
     from the network and never from a cache, or the in-app
     «نسخه جدید موجود است» banner could never see a new build.
     Offline it simply fails and the app carries on. */
  if ((event.request.url || "").indexOf("version.json") !== -1) {
    event.respondWith(
      fetch(event.request).catch(function () {
        return new Response("{}", { headers: { "Content-Type": "application/json" } });
      })
    );
    return;
  }
  /* The app document is NETWORK-FIRST: a cache-first shell once
     pinned installed clients to an old build for months (including
     a build whose global input interception broke Persian typing),
     because the cached copy never revalidated. Online, the fresh
     document always wins; the cache is only the offline fallback.
     Static assets stay cache-first and are refreshed in the
     background whenever they are fetched. */
  var isDoc = event.request.mode === "navigate" ||
    (event.request.url || "").indexOf("index.html") !== -1;
  if (isDoc) {
    event.respondWith(
      fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html");
      });
    })
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./index.html");
    })
  );
});
