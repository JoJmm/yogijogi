/* 요기조기 - 서비스 워커
   한 번 열어 본 페이지와 사진은 저장해 두었다가 인터넷이 끊겨도 보여 줍니다.
   GitHub Pages는 파일을 브라우저에 10분 동안 캐시하라고 보내기 때문에,
   페이지·스타일·스크립트는 매번 서버에 바뀌었는지 물어보고(no-cache) 바뀐 것만 새로 받습니다. */
var CACHE = "ktg-2.2.2";
var CORE = ["./", "index.html", "regions.html", "food.html", "festival.html", "tips.html", "planner.html", "map.html", "css/style.css", "css/pro.css", "css/yogi.css", "css/font.css", "css/map.css", "js/theme.js", "js/data.js", "js/app.js", "js/home.js", "js/map-data.js", "js/regions.js", "js/food.js", "js/festival.js", "js/tips.js", "js/planner.js", "js/story.js", "js/mapx.js", "manifest.webmanifest", "images/favicon.svg", "images/icon-192.png"];

self.addEventListener("install", function (e) {
  /* 설치할 때도 브라우저 캐시를 건너뛰고 서버에서 새로 받음 */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE.map(function (u) { return new Request(u, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* 페이지가 물어보면 지금 서비스 워커의 버전을 알려 줌 (새 버전 알림에 사용) */
self.addEventListener("message", function (e) {
  if (e.data === "version" && e.source) e.source.postMessage({ version: CACHE.replace("ktg-", "") });
});

function save(req, res) {
  if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
  return res;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* 페이지 : 서버에 먼저 확인, 끊기면 저장본 */
  if (req.mode === "navigate") {
    e.respondWith(fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(function (res) { return save(req, res); }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match("index.html"); });
    }));
    return;
  }
  /* 스타일·스크립트 : 서버에 먼저 확인 (안 바뀌었으면 304로 짧게 끝남), 끊기면 저장본 */
  if (/\.(css|js|webmanifest)$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then(function (res) { return save(req, res); }).catch(function () {
      return caches.match(req, { ignoreSearch: true });
    }));
    return;
  }
  /* 사진 : 저장본 먼저 */
  e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { return save(req, res); }); }));
});
