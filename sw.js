/* Service Worker - GA-EHS Phone Gate Access (Vercel) */
var CACHE_NAME = 'him-gate-vercel-v3';
var SHELL_ASSETS = [
  '/',
  '/index.html',
  '/favicon.png?v=2',
  '/manifest.json'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(SHELL_ASSETS);
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(k) {
        if (k !== CACHE_NAME) return caches.delete(k);
        return Promise.resolve();
      }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;
  var url = null;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  /* Never intercept Google Apps Script, Drive, or cross-origin requests */
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function(res) {
        if (res && res.ok) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put('/', clone); }).catch(function() {});
        }
        return res;
      }).catch(function() {
        return caches.match('/').then(function(cached) {
          return cached || caches.match('/index.html');
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(req).then(function(res) {
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function(c) { c.put(req, copy); }).catch(function() {});
      }
      return res;
    }).catch(function() {
      return caches.match(req);
    })
  );
});
