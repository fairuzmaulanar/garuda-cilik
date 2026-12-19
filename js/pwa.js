/* Ekspedisi Garuda Cilik — aplikasi terpasang (PWA): daftarkan service worker dan tombol "Pasang di HP". */
(function () {
  'use strict';
  var cfg = window.EGC_CONFIG || {};
  if (cfg.MODE === 'demo') return; // mode demo tidak dipasang sebagai aplikasi

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('Service worker tidak aktif: ' + e.message); });
    });
  }

  var tombol = document.getElementById('bPasang');
  if (!tombol) return;
  var terpasang = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (terpasang) return;

  var ajakan = null;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Android & Chrome/Edge di laptop: browser memberi tahu kapan game boleh dipasang.
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    ajakan = e;
    tombol.hidden = false;
  });
  window.addEventListener('appinstalled', function () { ajakan = null; tombol.hidden = true; });
  // iPhone/iPad tidak punya ajakan otomatis: tombol membuka petunjuk.
  if (ios) tombol.hidden = false;

  tombol.addEventListener('click', function () {
    if (ajakan) {
      ajakan.prompt();
      ajakan.userChoice.then(function (r) { if (r.outcome === 'accepted') tombol.hidden = true; ajakan = null; });
      return;
    }
    var ui = window.EGC_UI;
    var isi = '<ol class="langkah-pasang">' +
      '<li>Buka game ini di <b>Safari</b>.</li>' +
      '<li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li>' +
      '<li>Pilih <b>Tambahkan ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>' +
      '<p class="catatan-pasang">Di iPhone, aplikasi di layar utama menyimpan data terpisah dari Safari. ' +
      'Masuk dengan <b>kode pemainmu</b> (ada di menu Koleksi) supaya bulu dan skormu tetap tersambung.</p>';
    if (ui && ui.modal) ui.modal({ judul: 'Pasang di iPhone / iPad', html: isi, ya: 'Mengerti', tanpaBatal: true });
  });
})();
