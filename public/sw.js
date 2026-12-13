/* Solar Sông Lam – Quản lý khách hàng: cho app mở được khi mất mạng.
   - Trang app, logo, biểu tượng: lấy mạng trước (luôn có bản mới), mất mạng thì dùng bản đã lưu.
   - Thư viện bản đồ / biểu đồ (cdn.jsdelivr.net, có số phiên bản cố định): dùng bản đã lưu, đỡ tải lại.
   - Không đụng tới dữ liệu gửi lên Google Apps Script và ô bản đồ vệ tinh. */
var SHELL = 'shell-v1', LIBS = 'libs-v1';
var SHELL_FILES = ['./', 'index.html', 'config.js', 'logo.png', 'favicon.png', 'icon-192.png', 'manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SHELL).then(function (c) {
    return Promise.all(SHELL_FILES.map(function (f) { return c.add(f).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== SHELL && k !== LIBS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function networkFirst(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(SHELL).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error());
    });
  });
}
function cacheFirst(req) {
  return caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(LIBS).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) { e.respondWith(networkFirst(req)); return; }
  if (url.hostname === 'cdn.jsdelivr.net') { e.respondWith(cacheFirst(req)); return; }
});
