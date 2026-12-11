/* 요기조기 - 서비스 워커
   한 번 열어 본 페이지와 사진은 저장해 두었다가 인터넷이 끊겨도 보여 줍니다. */
var CACHE = "ktg-v13";
var CORE = ["./", "index.html", "regions.html", "food.html", "festival.html", "tips.html", "planner.html", "css/style.css", "css/pro.css", "css/yogi.css", "css/font.css", "js/theme.js", "js/data.js", "js/app.js", "js/home.js", "js/map-data.js", "js/regions.js", "js/food.js", "js/festival.js", "js/tips.js", "js/planner.js", "js/story.js", "manifest.webmanifest", "images/favicon.svg", "images/icon-192.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* 페이지는 새 내용 먼저, 실패하면 저장본 */
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match("index.html"); });
    }));
    return;
  }
  /* 스타일·스크립트는 항상 새 파일 먼저 (고친 내용이 바로 보이게), 끊기면 저장본 */
  if (/\.(css|js|webmanifest)$/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req); }));
    return;
  }
  /* 사진은 저장본 먼저 */
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
