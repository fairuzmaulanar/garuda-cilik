/* Ekspedisi Garuda Cilik — penghubung ke backend Apps Script (fetch text/plain, tanpa preflight CORS). */
(function () {
  'use strict';
  var cfg = window.EGC_CONFIG || {};
  var DEMO = cfg.MODE === 'demo' && typeof window.proses_ === 'function';

  function jeda(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function urlSiap() {
    return DEMO || (cfg.GAS_URL && /^https:\/\/script\.google(usercontent)?\.com\//.test(cfg.GAS_URL));
  }

  async function kirim(action, data, token) {
    if (DEMO) {
      await jeda(120 + Math.random() * 120);
      if (window.EGC_SHIM && window.EGC_SHIM.segarkan) window.EGC_SHIM.segarkan();
      var r = window.proses_({ action: action, data: data || {}, token: token || '' });
      if (window.EGC_SHIM) window.EGC_SHIM.simpan();
      return JSON.parse(JSON.stringify(r));
    }
    var res = await fetch(cfg.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: action, data: data || {}, token: token || '' }),
      redirect: 'follow'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  var API = {
    demo: DEMO,
    siap: urlSiap,
    token: null,
    /**
     * Panggil aksi. Mencoba ulang otomatis bila jaringan putus atau server sibuk.
     * opsi.token: token lain (mis. siswa tiruan di Uji beban); opsi.catat(info): laporan tiap percobaan.
     */
    call: async function (action, data, opsi) {
      opsi = opsi || {};
      if (!urlSiap()) {
        var e0 = new Error('Alamat server belum diisi. Admin perlu menempel URL /exec di js/config.js.');
        e0.code = 'CONFIG';
        throw e0;
      }
      var coba = 0, maks = opsi.coba === undefined ? 3 : opsi.coba;
      while (true) {
        var t0 = Date.now();
        try {
          var r = await kirim(action, data, opsi.token === undefined ? this.token : opsi.token);
          if (!r || r.ok === undefined) throw new Error('Jawaban server tidak dikenal.');
          if (opsi.catat) opsi.catat({ aksi: action, ms: Date.now() - t0, ok: !!r.ok, code: r.ok ? '' : (r.code || 'GALAT'), coba: coba });
          if (!r.ok) {
            if (r.code === 'SIBUK' && coba < maks) { coba++; await jeda(500 + Math.random() * 1500 * coba); continue; }
            var e = new Error(r.error || 'Terjadi kesalahan.');
            e.code = r.code || '';
            e.server = true;
            throw e;
          }
          return r.data;
        } catch (err) {
          if (!err.server && opsi.catat) opsi.catat({ aksi: action, ms: Date.now() - t0, ok: false, code: 'JARINGAN', coba: coba });
          if (err.server || coba >= maks) {
            if (!err.server) {
              var e2 = new Error('Koneksi ke server terputus. Periksa internet lalu coba lagi.');
              e2.code = 'JARINGAN';
              throw e2;
            }
            throw err;
          }
          coba++;
          await jeda(500 + Math.random() * 1500 * coba);
        }
      }
    }
  };
  window.API = API;
})();
