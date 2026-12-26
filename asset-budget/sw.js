/* 부부 가계부 PWA service worker — app shell cache only (v1.5.3: cache v9 · ?app=couple-finance 아이콘 열기에서도 lastRoom 복원 · 미모와 분리된 매니페스트 id/scope · couple-finance-* 캐시만 정리해 같은 origin의 다른 앱(미모 mmm-*) 캐시를 보존) */
var CACHE = 'couple-finance-shell-v9';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      // 같은 origin(dnflxodyd.github.io)에 미모 앱 캐시(mmm-*)가 함께 있어, 가계부 캐시(couple-finance-*)만 정리한다
      return Promise.all(keys.filter(function (k) { return k.indexOf('couple-finance-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // jsonstorage / fx APIs go straight to the network

  var isDoc = url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  if (isDoc) {
    // network-first so a new version shows up right away; fall back to cached shell offline
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }
  // static assets: cache-first
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
