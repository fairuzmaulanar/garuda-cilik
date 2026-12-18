/* Ekspedisi Garuda Cilik — efek suara (Web Audio, tanpa berkas) dan narasi (suara browser bahasa Indonesia). */
(function () {
  'use strict';
  var AC = null, aktif = true, suaraId = null;
  try { aktif = localStorage.getItem('egc_suara') !== '0'; } catch (e) { }

  function ctx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }

  function nada(f, mulai, dur, jenis, vol) {
    var c = ctx();
    if (!c) return;
    var t = c.currentTime + (mulai || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = jenis || 'sine';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function desir(dur, vol) {
    var c = ctx();
    if (!c) return;
    var n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.8; g.gain.value = vol || 0.12;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start();
  }

  var Suara = {
    get aktif() { return aktif; },
    setAktif: function (v) {
      aktif = !!v;
      try { localStorage.setItem('egc_suara', aktif ? '1' : '0'); } catch (e) { }
      if (!aktif) this.diam();
    },
    tik: function () { if (aktif) nada(880, 0, 0.06, 'triangle', 0.08); },
    benar: function () { if (!aktif) return; [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.09, 0.22, 'triangle', 0.16); }); },
    salah: function () { if (!aktif) return; nada(220, 0, 0.25, 'sawtooth', 0.07); nada(196, 0.12, 0.3, 'sawtooth', 0.06); },
    bulu: function () { if (!aktif) return; [784, 988, 1175, 1568].forEach(function (f, i) { nada(f, i * 0.08, 0.5, 'sine', 0.12); }); },
    kombo: function () { if (!aktif) return; [659, 880, 1047].forEach(function (f, i) { nada(f, i * 0.06, 0.18, 'square', 0.05); }); },
    kepak: function () { if (!aktif) return; desir(0.25, 0.1); setTimeout(function () { desir(0.25, 0.08); }, 260); },
    menang: function () {
      if (!aktif) return;
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { nada(f, i * 0.12, 0.35, 'triangle', 0.14); });
    },

    /** Bacakan teks dengan suara bahasa Indonesia. url = rekaman guru (opsional). */
    bacakan: function (teks, opsi) {
      opsi = opsi || {};
      this.diam();
      if (!aktif) return;
      var diri = this;
      if (opsi.url) {
        // Rekaman suara guru diutamakan. Kalau formatnya tidak didukung perangkat, pakai suara browser.
        var cadangan = function () { if (diri._audio === a) { diri._audio = null; diri.bacakan(teks, { lambat: opsi.lambat, selesai: opsi.selesai }); } };
        var a = new Audio(opsi.url);
        this._audio = a;
        a.onerror = cadangan;
        if (opsi.selesai) a.onended = opsi.selesai;
        a.play().catch(cadangan);
        return;
      }
      if (!('speechSynthesis' in window) || !teks) return;
      var u = new SpeechSynthesisUtterance(String(teks).replace(/\.\.\./g, ', titik-titik,'));
      u.lang = 'id-ID';
      u.rate = opsi.lambat ? 0.85 : 0.95;
      u.pitch = 1.05;
      var v = pilihSuara();
      if (v) u.voice = v;
      if (opsi.selesai) u.onend = opsi.selesai;
      speechSynthesis.speak(u);
    },
    diam: function () {
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { }
      if (this._audio) { try { this._audio.pause(); } catch (e) { } this._audio = null; }
    },
    adaNarasi: function () { return 'speechSynthesis' in window; },
    /** cb(true) bila perangkat punya suara bahasa Indonesia. Daftar suara kadang baru tersedia setelah sesaat. */
    cekIndonesia: function (cb) {
      if (!('speechSynthesis' in window)) { cb(false); return; }
      var selesai = false;
      function nilai() {
        if (selesai) return;
        var vs = [];
        try { vs = speechSynthesis.getVoices(); } catch (e) { }
        if (!vs.length) return;
        selesai = true;
        cb(vs.some(function (v) { return /^id([-_]|$)/i.test(v.lang); }));
      }
      nilai();
      if (selesai) return;
      try { speechSynthesis.addEventListener('voiceschanged', nilai); } catch (e) { }
      setTimeout(function () { if (!selesai) { selesai = true; var vs = []; try { vs = speechSynthesis.getVoices(); } catch (e) { } cb(vs.some(function (v) { return /^id([-_]|$)/i.test(v.lang); })); } }, 2500);
    },
    daftarSuaraIndonesia: function () {
      try { return speechSynthesis.getVoices().filter(function (v) { return /^id([-_]|$)/i.test(v.lang); }).map(function (v) { return v.name; }); } catch (e) { return []; }
    }
  };

  function pilihSuara() {
    if (suaraId) return suaraId;
    try {
      var vs = speechSynthesis.getVoices();
      suaraId = vs.filter(function (v) { return /^id/i.test(v.lang); })[0] || null;
    } catch (e) { }
    return suaraId;
  }
  if ('speechSynthesis' in window) {
    try { speechSynthesis.onvoiceschanged = function () { suaraId = null; pilihSuara(); }; } catch (e) { }
  }

  window.Suara = Suara;
})();
