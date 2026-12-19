/*
 * Ekspedisi Garuda Cilik — service worker (aplikasi terpasang / PWA).
 * Berkas game diambil dari jaringan dulu, jadi pemain selalu mendapat versi terbaru setelah Anda push.
 * Salinan di cache hanya dipakai saat tidak ada internet.
 * Server Apps Script, situs lain (font, pustaka), dan panel admin (admin/ atau admin.html) tidak disentuh.
 * Ganti VERSI bila daftar INTI berubah.
 */
var VERSI = 'egc-1.2.0-pwa1';
var INTI = [
  './', './index.html', './verifikasi.html', './manifest.json',
  './css/style.css', './js/config.js', './js/api.js', './js/suara.js', './js/peta-data.js', './js/peta.js',
  './js/piagam.js', './js/game.js', './js/pwa.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) {
    // Satu berkas yang gagal diunduh tidak menggagalkan pemasangan.
    return Promise.all(INTI.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('egc-') === 0 && k !== VERSI; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function bagianAdmin(url) {
  var jalur = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  return /^admin(\/|$)/.test(jalur) || /(^|\/)admin\.html$/.test(jalur);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || bagianAdmin(url)) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      var salin = res.clone();
      caches.open(VERSI).then(function (c) { c.put(req, salin); });
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (r) {
      if (r) return r;
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    });
  }));
});
