// 預防科氣象站 service worker：讓瀏覽器判定可安裝（beforeinstallprompt），
// 並提供離線時的基本外殼。天氣資料一律走網路，不快取 API 回應。
var CACHE = "yufang-weather-v14";
// sw.js 在網站根目錄（GitHub Pages）時 BASE="./"；在本頁 assets/ 內時 BASE="../"
var BASE = self.location.pathname.indexOf("/assets/sw.js") >= 0 ? "../" : "./";
var SHELL = [BASE, BASE + "icon-192.png", BASE + "icon-512.png", BASE + "apple-touch-icon.png", BASE + "manifest.webmanifest"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return Promise.all(SHELL.map(function (u) { return cache.add(u).catch(function () {}); })); })
      .catch(function () {})
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // v13: network-first for everything same-origin; cache is offline fallback only.
  event.respondWith(
    fetch(req.url, { cache: "no-store" })
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req.mode === "navigate" ? BASE : req, copy); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req.mode === "navigate" ? BASE : req);
      })
  );
});
