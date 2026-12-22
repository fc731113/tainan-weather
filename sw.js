// 預防科氣象站 service worker：讓瀏覽器判定可安裝（beforeinstallprompt），
// 並提供離線時的基本外殼。天氣資料一律走網路，不快取 API 回應。
var CACHE = "yufang-weather-v1";
// sw.js 在網站根目錄（GitHub Pages）時 BASE="./"；在本頁 assets/ 內時 BASE="../"
var BASE = self.location.pathname.indexOf("/assets/sw.js") >= 0 ? "../" : "./";
var SHELL = [BASE, BASE + "assets/icon-192.png", BASE + "assets/icon-512.png", BASE + "assets/apple-touch-icon.png", BASE + "assets/manifest.webmanifest"];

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
  if (url.origin !== self.location.origin) return; // 天氣 API 等跨來源請求不攔截

  if (req.mode === "navigate") {
    // 頁面：網路優先，離線才用快取外殼
    event.respondWith(
      fetch(req)
        .then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(BASE, copy); });
          return res;
        })
        .catch(function () { return caches.match(BASE); })
    );
    return;
  }

  // 同來源靜態檔（圖示、manifest）：先給快取，背景更新
  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
