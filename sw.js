/* Service worker: сайт работает как приложение и открывается без интернета.
   Стратегия «из кэша сразу, в фоне обновить»: открытые страницы, задания и картинки сохраняются;
   новая версия сайта подхватывается при следующем открытии. */
var CACHE = 'ege-v1';
var SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/catalog.js', 'js/trainer.js', 'js/app.js',
  'js/tasks/n01.js', 'js/tasks/n01-shiryaeva.js', 'js/tasks/n01-yashchenko.js',
  'js/tasks/n02-shiryaeva.js', 'js/tasks/n02-yashchenko.js',
  'theory/n01-planimetriya.html', 'theory/n02-vektory.html',
  'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: url.origin === location.origin }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
