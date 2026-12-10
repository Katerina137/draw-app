// Service worker: lets Lilac & Line open and work with no internet connection.
//
// On install it saves a copy of every file the app needs. After that:
//   - the page itself (index.html) is fetched from the network first, so you
//     always get the newest version when you're online, and the saved copy
//     when you're offline
//   - everything else comes from the saved copy first (fast), and is refreshed
//     in the background
//
// When you change the app, bump VERSION (and the ?v= numbers in index.html)
// so visitors pick up the new files.
var VERSION = 'lilac-and-line-v7';

var APP_FILES = [
  './',
  'index.html',
  'manifest.json',
  'style.css?v=7',
  'sketch.js?v=7',
  'toolbox.js?v=7',
  'lib/p5.min.js',
  'lib/iro.min.js?v=7',
  'tools/icons.js?v=7',
  'tools/helperFunctions.js?v=7',
  'tools/colourPalette.js?v=7',
  'tools/colorWheel.js?v=7',
  'tools/freehandTool.js?v=7',
  'tools/lineToTool.js?v=7',
  'tools/shapeTool.js?v=7',
  'tools/sprayCanTool.js?v=7',
  'tools/mirrorDrawTool.js?v=7',
  'tools/stampTool.js?v=7',
  'tools/perspectiveTool.js?v=7',
  'tools/eraserTool.js?v=7',
  'tools/colorPickerTool.js?v=7',
  'assets/heartstamp.png',
  'assets/starstamp.png',
  'assets/butterflystamp.png',
  'assets/manybutterfliesstamp.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/favicon-32.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(APP_FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

// delete files saved by older versions
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // the page: network first, fall back to the saved copy
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match('index.html'); });
      })
    );
    return;
  }

  // everything else: saved copy first, refresh it in the background
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
