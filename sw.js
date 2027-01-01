/* 조조 컨텐츠 공장 — Service Worker v3 (offline shell + network-first navigation) */
var CACHE = "jojo-factory-v3-20270101";
var SHELL = [
  "./",
  "./index.html",
  "./portal.html",
  "./assets/styles.css",
  "./assets/qr.js",
  "./assets/app.js",
  "./factory_data.json",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (c) {
      // HTTP 캐시를 건너뛰고 새 셸 파일을 받아 캐시 갱신
      return Promise.all(SHELL.map(function (u) {
        var href = new URL(u, self.location.href).href;
        return fetch(new Request(href, { cache: "reload" })).then(function (res) {
          if (res && res.ok) return c.put(u, res);
          return null;
        }).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // navigation + data: network-first, fall back to cache (so a new deploy shows on the first open)
  if (req.mode === "navigate" || /factory_data\.json$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }

  // static assets: cache-first with background refresh
  event.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
