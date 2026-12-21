/* Ekspedisi Garuda Cilik — Peta kepulauan: 3D low-poly (Three.js) dengan cadangan peta 2D (SVG). */
(function () {
  'use strict';
  var D = window.PETA_DATA;
  var NS = 'http://www.w3.org/2000/svg';

  function xz(lon, lat) { return { x: (lon - 118), z: -(lat + 2) }; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function dalam(x, y, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }
  function luas(poly) {
    var a = 0;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]);
    return Math.abs(a / 2);
  }
  function batas(poly) {
    var b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
    poly.forEach(function (p) { b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); });
    return b;
  }
  function campur(a, b, t) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    var g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    var bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  function webglAda() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  function lemah() {
    // Memori 2 GB atau kurang: mulai dengan peta ringan. Perangkat lain diuji lewat pengukur FPS.
    var mem = navigator.deviceMemory;
    return !!(mem && mem <= 2);
  }
  var kurangiGerak = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var Peta = {
    mode: null, wilayah: [], status: {}, aktif: null, terang: 0, varian: 'fajar',
    onPilih: null, _pins: {}, _jeda: false, _frame: 0, _fpsSampel: []
  };

  // ============================================================
  // UMUM
  // ============================================================
  Peta.init = function (opts) {
    this.el = opts.el;
    this.pinsEl = opts.pinsEl;
    this.onPilih = opts.onPilih || function () { };
    this.onLambat = opts.onLambat || function () { };
    this.varian = opts.varian || 'fajar';
    var ringan = opts.ringan || !window.THREE || !webglAda() || (opts.ringan === undefined && lemah());
    this._bangun(ringan);
    var self = this;
    if (window.ResizeObserver) new ResizeObserver(function () { self._ukur(); }).observe(this.el);
    else window.addEventListener('resize', function () { self._ukur(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) self._jalankan(); });
    this._jalankan();
  };

  Peta._bangun = function (ringan) {
    this.el.querySelectorAll('.peta-kanvas, .peta-svg').forEach(function (n) { n.remove(); });
    if (this._r) { try { this._r.dispose(); } catch (e) { } this._r = null; }
    this.mode = null;
    if (!ringan) {
      try { this._init3D(); this.mode = '3d'; } catch (e) { console.warn('Peta 3D gagal, beralih ke 2D:', e); }
    }
    if (!this.mode) { this._init2D(); this.mode = '2d'; }
    this.el.setAttribute('data-mode', this.mode);
    this._ukur();
    if (this.wilayah.length) this.atur(this.wilayah);
    this.setTerang(this.terang, this.varian);
  };

  Peta.setRingan = function (ringan) {
    if ((ringan && this.mode === '2d') || (!ringan && this.mode === '3d')) return;
    if (!ringan && (!window.THREE || !webglAda())) return;
    this._bangun(ringan);
  };

  Peta.atur = function (wilayah) {
    var self = this;
    this.wilayah = wilayah.slice();
    this.pinsEl.innerHTML = '';
    this._pins = {};
    wilayah.forEach(function (w) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin';
      b.dataset.kode = w.kode;
      b.setAttribute('aria-label', w.nama);
      b.innerHTML = '<span class="pin-ikon" aria-hidden="true">' + (D.ikon[w.kode] || '📍') + '</span>' +
        '<span class="pin-nama">' + w.nama + '</span><span class="pin-tanda" aria-hidden="true"></span>';
      b.addEventListener('click', function (e) { e.stopPropagation(); self.onPilih(w.kode); });
      self.pinsEl.appendChild(b);
      var p = xz(w.lon, w.lat);
      self._pins[w.kode] = { el: b, x: p.x, z: p.z, lon: w.lon, lat: w.lat, kode: w.kode, pulau: w.pulau || '', nNama: String(w.nama).length, uk: 0, letak: '' };
    });
    this._tataKotor = true;
    this._garudaDi = this._garudaDi || (wilayah[0] && wilayah[0].kode);
    this.setStatus(this.status);
    this.ikhtisar(true);
  };

  Peta.setStatus = function (status) {
    this.status = status || {};
    var self = this;
    Object.keys(this._pins).forEach(function (k) {
      var s = self.status[k] || {};
      var el = self._pins[k].el;
      el.classList.toggle('terkunci', !!s.terkunci);
      el.classList.toggle('tuntas', !!s.tuntas);
      el.classList.toggle('emas', !!s.emas);
      el.classList.toggle('aktif', self.aktif === k);
      var lbl = self.wilayah.filter(function (w) { return w.kode === k; })[0];
      el.setAttribute('aria-label', (lbl ? lbl.nama : k) + (s.terkunci ? ', terkunci' : s.emas ? ', bulu emas' : s.tuntas ? ', tuntas' : ''));
    });
    this._tataKotor = true;
    this._tata();
  };

  /**
   * Tata letak pin di layar (38 provinsi berdekatan):
   * 1) ukuran ikon menyesuaikan jarak ke pin terdekat, supaya ikon tidak saling menutupi;
   * 2) nama provinsi dipasang bergiliran (yang aktif & belum tuntas lebih dulu) di bawah, kanan, kiri, atau atas ikon,
   *    dan disembunyikan bila bertabrakan. Nama yang tersembunyi muncul saat pin disentuh/disorot.
   */
  Peta._tata = function () {
    var pins = [], k;
    for (k in this._pins) if (this._pins[k].tampak) pins.push(this._pins[k]);
    if (!pins.length) return;
    var besar = document.body.classList.contains('jalur-sarang');
    var MAKS = besar ? 56 : 44, MIN = besar ? 34 : 28, tinggiLbl = besar ? 25 : 21, lebarHuruf = besar ? 8.2 : 7, celah = 4;
    var i, j, a, b;
    for (i = 0; i < pins.length; i++) {
      a = pins[i]; var d = 1e9;
      for (j = 0; j < pins.length; j++) {
        if (i === j) continue;
        b = pins[j];
        var dd = Math.hypot(a.sx - b.sx, a.sy - b.sy);
        if (dd < d) d = dd;
      }
      var uk = Math.max(MIN, Math.min(MAKS, Math.floor(d * 0.92 / 2) * 2));
      if (uk !== a.uk) { a.uk = uk; a.el.style.setProperty('--uk', uk + 'px'); }
      a.nn = d;
    }
    var status = this.status, aktif = this.aktif;
    function prioritas(p) {
      var st = status[p.kode] || {};
      return p.kode === aktif ? 0 : st.terkunci ? 3 : st.tuntas ? 2 : 1;
    }
    pins.sort(function (x, y) { return prioritas(x) - prioritas(y) || y.nn - x.nn; });
    var kotak = pins.map(function (p) { var r = p.uk / 2; return [p.sx - r, p.sy - r, p.sx + r, p.sy + r, p]; });
    var terpasang = [], lebarL = this._w || window.innerWidth, tinggiL = this._h || window.innerHeight;
    function bebas(r, pemilik) {
      var n;
      if (r[0] < 4 || r[2] > lebarL - 4 || r[1] < 4 || r[3] > tinggiL - 4) return false;
      for (n = 0; n < kotak.length; n++) {
        var q = kotak[n];
        if (q[4] !== pemilik && r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) return false;
      }
      for (n = 0; n < terpasang.length; n++) {
        var t = terpasang[n];
        if (r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]) return false;
      }
      return true;
    }
    pins.forEach(function (p) {
      var lw = p.nNama * lebarHuruf + 20, x0 = p.sx - lw / 2, x1 = p.sx + lw / 2, r = p.uk / 2;
      var h2 = tinggiLbl / 2;
      var calon = {
        bawah: [x0, p.sy + r + celah - 2, x1, p.sy + r + celah + tinggiLbl],
        kanan: [p.sx + r + celah, p.sy - h2, p.sx + r + celah + lw, p.sy + h2],
        kiri: [p.sx - r - celah - lw, p.sy - h2, p.sx - r - celah, p.sy + h2],
        atas: [x0, p.sy - r - celah - tinggiLbl, x1, p.sy - r - celah + 2]
      };
      var letak = 'sembunyi';
      ['bawah', 'kanan', 'kiri', 'atas'].some(function (c) { if (bebas(calon[c], p)) { letak = c; return true; } return false; });
      if (letak !== 'sembunyi') terpasang.push(calon[letak]);
      if (letak !== p.letak) {
        p.letak = letak;
        ['atas', 'kanan', 'kiri'].forEach(function (c) { p.el.classList.toggle(c, letak === c); });
        p.el.classList.toggle('tanpa-label', letak === 'sembunyi');
      }
    });
    this._tataKotor = false;
  };

  Peta.setAktif = function (kode) {
    this.aktif = kode;
    this.setStatus(this.status);
  };

  Peta.jeda = function (j) { this._jeda = !!j; };

  Peta.setTerang = function (f, varian) {
    this.terang = Math.max(0, Math.min(1, f || 0));
    if (varian) this.varian = varian;
    var atas, bawah;
    if (this.varian === 'siang') {
      atas = campur('#5BA8E6', '#4C9BE0', this.terang);
      bawah = campur('#CFE8F7', '#E8F4FB', this.terang);
    } else {
      atas = campur('#1F2B4D', '#3D6FAE', this.terang);
      bawah = campur('#F08A4B', '#F7D9A6', this.terang);
    }
    document.documentElement.style.setProperty('--langit-atas', atas);
    document.documentElement.style.setProperty('--langit-bawah', bawah);
    if (this.mode === '3d' && this._s) {
      this._s.fog.color.set(bawah);
      var cahaya = this.varian === 'siang' ? 0.72 : 0.6 + this.terang * 0.45;
      this._hemi.intensity = 0.55 + cahaya * 0.45;
      this._sun.intensity = 0.45 + cahaya * 0.6;
      this._sun.color.set(this.varian === 'siang' ? '#ffffff' : campur('#ffb070', '#fff1d6', this.terang));
      this._laut.material.color.set(this.varian === 'siang' ? '#1F7E86' : campur('#1F6F7A', '#2A8C8C', this.terang));
      // Gradasi langit 3D: bawah = warna cakrawala (sama dengan kabut), atas = langit
      var warna = this._langit.geometry.attributes.color, posL = this._langit.geometry.attributes.position;
      var cBawah = new window.THREE.Color(bawah), cAtas = new window.THREE.Color(atas), cTengah = cBawah.clone().lerp(cAtas, 0.55);
      for (var i = 0; i < posL.count; i++) {
        var y = posL.getY(i), c = y > 10 ? cAtas : y > 3 ? cTengah : cBawah;
        warna.setXYZ(i, c.r, c.g, c.b);
      }
      warna.needsUpdate = true;
    }
  };

  Peta._jalankan = function () {
    if (this._loop) return;
    var self = this, akhir = performance.now();
    function tick(t) {
      if (document.hidden) { self._loop = null; return; }
      self._loop = requestAnimationFrame(tick);
      var dt = Math.min(0.05, (t - akhir) / 1000);
      self._frame++;
      if (self._jeda && self._frame % 3 !== 0) return;
      akhir = t;
      if (self.mode === '3d') self._tick3D(t / 1000, dt);
      else self._tick2D(t / 1000, dt);
      self._ukurFps(dt);
    }
    this._loop = requestAnimationFrame(tick);
  };

  Peta._ukurFps = function (dt) {
    if (this.mode !== '3d' || this._fpsDicek || this._jeda || this._terbang) return;
    if (this._frame < 60) return;
    this._fpsSampel.push(dt);
    if (this._fpsSampel.length >= 90) {
      var rata = this._fpsSampel.reduce(function (a, b) { return a + b; }, 0) / this._fpsSampel.length;
      this._fpsDicek = true;
      if (1 / rata < 24) this.onLambat(Math.round(1 / rata));
    }
  };

  Peta._ukur = function () {
    var w = this.el.clientWidth || window.innerWidth, h = this.el.clientHeight || window.innerHeight;
    this._w = w; this._h = h;
    if (this.mode === '3d' && this._r) {
      this._r.setSize(w, h, false);
      this._cam.aspect = w / h;
      this._cam.updateProjectionMatrix();
    }
    if (this.mode === '2d' && this._svg) this._aturViewBox();
  };

  Peta.terbangKe = function (kode) {
    var self = this;
    var pin = this._pins[kode];
    if (!pin) return Promise.resolve();
    this.setAktif(kode);
    if (kurangiGerak) {
      this._garudaDi = kode;
      if (this.mode === '3d') this._fokusKe(pin.x, pin.z, 26, true);
      return Promise.resolve();
    }
    return new Promise(function (selesai) {
      var dari = self._pins[self._garudaDi] || pin;
      self._terbang = { dari: dari, ke: pin, t: 0, dur: Math.max(1.1, Math.min(2.6, Math.hypot(pin.x - dari.x, pin.z - dari.z) / 12)), selesai: selesai, kode: kode };
      if (window.Suara) window.Suara.kepak();
    });
  };

  // ============================================================
  // MODE 3D
  // ============================================================
  Peta._init3D = function () {
    var T = window.THREE;
    var self = this;
    var canvas = document.createElement('canvas');
    canvas.className = 'peta-kanvas';
    canvas.setAttribute('aria-hidden', 'true');
    this.el.insertBefore(canvas, this.el.firstChild);
    var r = new T.WebGLRenderer({ canvas: canvas, antialias: (window.devicePixelRatio || 1) < 2, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.setClearColor(0x000000, 0);
    this._r = r;
    var s = this._s = new T.Scene();
    s.fog = new T.Fog(0xF08A4B, 48, 118);
    this._cam = new T.PerspectiveCamera(38, 1, 0.1, 400);
    this._hemi = new T.HemisphereLight(0xfff1dc, 0x23485a, 0.85);
    s.add(this._hemi);
    this._sun = new T.DirectionalLight(0xffd9a8, 0.9);
    this._sun.position.set(-30, 40, 25);
    s.add(this._sun);

    // Laut berombak
    // Laut berakhir di utara supaya cakrawala dan langit fajar terlihat di bagian atas layar
    var lautGeo = new T.PlaneGeometry(210, 57.5, 84, 25);
    lautGeo.rotateX(-Math.PI / 2);
    this._lautDasar = Float32Array.from(lautGeo.attributes.position.array);
    this._laut = new T.Mesh(lautGeo, new T.MeshLambertMaterial({ color: 0x2A8C8C, flatShading: true, transparent: true, opacity: 0.95 }));
    this._laut.position.set(4, 0.2, 16.25);
    s.add(this._laut);

    // Langit fajar di cakrawala: bidang tegak bergradasi di ujung utara laut (warna diatur setTerang)
    var langitGeo = new T.PlaneGeometry(260, 16, 1, 2);
    langitGeo.translate(4, 7.6, -13);
    langitGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(langitGeo.attributes.position.count * 3), 3));
    this._langit = new T.Mesh(langitGeo, new T.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }));
    s.add(this._langit);

    // Pulau
    var matAtas = new T.MeshLambertMaterial({ color: 0x5A9E5A, flatShading: true });
    var matSisi = new T.MeshLambertMaterial({ color: 0xE2CB94, flatShading: true });
    var rnd = rng(20260817);
    var pohon = [], gunung = [];
    var tinggiAtas = 0.62;
    D.pulau.forEach(function (pl) {
      var shape = new T.Shape();
      pl.p.forEach(function (pt, i) {
        var q = xz(pt[0], pt[1]);
        if (i === 0) shape.moveTo(q.x, -q.z); else shape.lineTo(q.x, -q.z);
      });
      var geo = new T.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 1, curveSegments: 1, steps: 1 });
      geo.rotateX(-Math.PI / 2);
      geo.computeBoundingBox();
      geo.translate(0, -geo.boundingBox.min.y - 0.05, 0);
      tinggiAtas = geo.boundingBox.max.y - geo.boundingBox.min.y - 0.05;
      s.add(new T.Mesh(geo, [matAtas, matSisi]));

      var L = luas(pl.p), b = batas(pl.p);
      var nPohon = Math.round(Math.min(160, L * 1.6 + 3));
      var nGunung = pl.besar ? Math.round(Math.min(14, L / 6 + 3)) : (L > 1.2 ? 1 : 0);
      var coba = 0;
      while ((nPohon > 0 || nGunung > 0) && coba < 4000) {
        coba++;
        var lon = b.x0 + rnd() * (b.x1 - b.x0), lat = b.y0 + rnd() * (b.y1 - b.y0);
        if (!dalam(lon, lat, pl.p)) continue;
        var q = xz(lon, lat);
        if (nGunung > 0 && rnd() < 0.3) { gunung.push([q.x, q.z, 0.45 + rnd() * 0.6, 0.45 + rnd() * 0.35, 0]); nGunung--; }
        else if (nPohon > 0) { pohon.push([q.x, q.z, 0.7 + rnd() * 0.6]); nPohon--; }
      }
    });
    D.gunung.forEach(function (g) { var q = xz(g[0], g[1]); gunung.push([q.x, q.z, g[2], 0.75, g[3] ? 1 : 0]); });

    var matPohon = new T.MeshLambertMaterial({ color: 0x2F6B3A, flatShading: true });
    var geoPohon = new T.ConeGeometry(0.13, 0.42, 5);
    geoPohon.translate(0, 0.21, 0);
    var instPohon = new T.InstancedMesh(geoPohon, matPohon, pohon.length);
    var m = new T.Matrix4(), q4 = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
    pohon.forEach(function (p, i) {
      v.set(p[0], tinggiAtas, p[1]); sc.set(p[2], p[2], p[2]);
      m.compose(v, q4, sc); instPohon.setMatrixAt(i, m);
    });
    s.add(instPohon);

    var geoGunung = new T.ConeGeometry(0.6, 1, 6);
    geoGunung.translate(0, 0.5, 0);
    var instGunung = new T.InstancedMesh(geoGunung, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), gunung.length);
    var warnaG = [new T.Color(0x3F7A4A), new T.Color(0x4F8A52), new T.Color(0x6E6A48), new T.Color(0x587C4C)];
    var salju = [];
    gunung.forEach(function (g, i) {
      v.set(g[0], tinggiAtas - 0.05, g[1]); sc.set(g[3] * 1.4, g[2] * 1.5, g[3] * 1.4);
      q4.setFromAxisAngle(new T.Vector3(0, 1, 0), i * 0.7);
      m.compose(v, q4, sc); instGunung.setMatrixAt(i, m);
      instGunung.setColorAt(i, warnaG[i % warnaG.length]);
      if (g[4]) salju.push(g);
    });
    q4.identity();
    s.add(instGunung);
    salju.forEach(function (g) {
      var topi = new T.Mesh(new T.ConeGeometry(0.6 * g[3] * 1.4 * 0.38, g[2] * 1.5 * 0.38, 6), new T.MeshLambertMaterial({ color: 0xF5F7FB, flatShading: true }));
      topi.position.set(g[0], tinggiAtas - 0.05 + g[2] * 1.5 * (1 - 0.19), g[1]);
      s.add(topi);
    });
    D.danau.forEach(function (d) {
      var q = xz(d[0], d[1]);
      var dn = new T.Mesh(new T.CircleGeometry(1, 12), new T.MeshLambertMaterial({ color: 0x3BA3B3, flatShading: true }));
      dn.rotation.x = -Math.PI / 2;
      dn.scale.set(d[2], d[3], 1);
      dn.position.set(q.x, tinggiAtas + 0.02, q.z);
      s.add(dn);
      var pulauKecil = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.08, 6), matAtas);
      pulauKecil.position.set(q.x + 0.05, tinggiAtas + 0.05, q.z);
      s.add(pulauKecil);
    });
    this._tinggiAtas = tinggiAtas;

    // Awan bermotif Mega Mendung (gumpalan low-poly)
    var matAwan = new T.MeshLambertMaterial({ color: 0xFFFFFF, flatShading: true, transparent: true, opacity: 0.88 });
    var geoAwan = new T.IcosahedronGeometry(1, 0);
    this._awan = [];
    for (var i = 0; i < 13; i++) {
      var g = new T.Group();
      var n = 3 + Math.floor(rnd() * 3);
      for (var k = 0; k < n; k++) {
        var bola = new T.Mesh(geoAwan, matAwan);
        var rr = 0.6 + rnd() * 0.7;
        bola.scale.set(rr * 1.3, rr * 0.6, rr);
        bola.position.set(k * 0.9 - n * 0.45 + rnd() * 0.3, rnd() * 0.3, rnd() * 0.6);
        g.add(bola);
      }
      // Awan melintas di laut lepas (utara & selatan) agar tidak menutupi pulau dan Garuda
      g.position.set(-40 + rnd() * 80, 4.5 + rnd() * 2, i % 2 ? -26 + rnd() * 13 : 10 + rnd() * 11);
      g.userData.v = 0.3 + rnd() * 0.5;
      s.add(g);
      this._awan.push(g);
    }

    this._garuda = this._buatGaruda(T);
    s.add(this._garuda);

    // Kamera: target + jarak, sudut tetap
    this._tgt = new T.Vector3(4, 0, 0);
    this._jarak = 60;
    this._tgtTuju = this._tgt.clone();
    this._jarakTuju = 60;
    this._proj = new T.Vector3();
    this._pasangKendali(canvas);
  };

  Peta._buatGaruda = function (T) {
    var g = new T.Group();
    var emas = new T.MeshLambertMaterial({ color: 0xC9973A, flatShading: true });
    var tua = new T.MeshLambertMaterial({ color: 0x9A6A24, flatShading: true, side: T.DoubleSide });
    var krem = new T.MeshLambertMaterial({ color: 0xFBF3E4, flatShading: true });
    var jingga = new T.MeshLambertMaterial({ color: 0xF08A4B, flatShading: true });
    var badan = new T.Mesh(new T.ConeGeometry(0.3, 1.15, 6), emas);
    badan.rotation.z = Math.PI / 2;
    g.add(badan);
    var kepala = new T.Mesh(new T.IcosahedronGeometry(0.24, 0), krem);
    kepala.position.set(0.66, 0.1, 0);
    g.add(kepala);
    var paruh = new T.Mesh(new T.ConeGeometry(0.08, 0.26, 4), jingga);
    paruh.rotation.z = -Math.PI / 2;
    paruh.position.set(0.92, 0.06, 0);
    g.add(paruh);
    var bentuk = new T.Shape();
    bentuk.moveTo(0.32, 0); bentuk.lineTo(-0.3, 0); bentuk.lineTo(-0.6, 1.0); bentuk.lineTo(-0.35, 1.6);
    bentuk.lineTo(-0.05, 1.35); bentuk.lineTo(0.12, 1.55); bentuk.lineTo(0.3, 0.75); bentuk.lineTo(0.32, 0);
    var geoSayap = new T.ShapeGeometry(bentuk);
    geoSayap.rotateX(Math.PI / 2);
    this._sayapKa = new T.Mesh(geoSayap, tua);
    this._sayapKi = new T.Mesh(geoSayap, tua);
    this._sayapKi.scale.z = -1;
    var pKa = new T.Group(), pKi = new T.Group();
    pKa.add(this._sayapKa); pKi.add(this._sayapKi);
    g.add(pKa); g.add(pKi);
    this._pivotKa = pKa; this._pivotKi = pKi;
    var ekor = new T.Shape();
    ekor.moveTo(0, 0); ekor.lineTo(-0.55, 0.28); ekor.lineTo(-0.5, -0.28); ekor.lineTo(0, 0);
    var geoEkor = new T.ShapeGeometry(ekor);
    geoEkor.rotateX(Math.PI / 2);
    var me = new T.Mesh(geoEkor, tua);
    me.position.x = -0.5;
    g.add(me);
    g.scale.set(0.95, 0.95, 0.95);
    return g;
  };

  Peta._pasangKendali = function (canvas) {
    var self = this;
    var titik = {}, awalJarak = 0, awalTgt = null, awal = null, geser = false;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) {
      titik[e.pointerId] = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      var ids = Object.keys(titik);
      awal = { x: e.clientX, y: e.clientY };
      awalTgt = self._tgtTuju.clone();
      geser = false;
      if (ids.length === 2) {
        var a = titik[ids[0]], b = titik[ids[1]];
        awalJarak = Math.hypot(a.x - b.x, a.y - b.y);
        self._jarakAwalCubit = self._jarakTuju;
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!titik[e.pointerId]) return;
      titik[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(titik);
      if (ids.length === 2) {
        var a = titik[ids[0]], b = titik[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (awalJarak > 0) self._jarakTuju = Math.max(12, Math.min(95, self._jarakAwalCubit * awalJarak / d));
        return;
      }
      var dx = e.clientX - awal.x, dy = e.clientY - awal.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) geser = true;
      var skala = self._jarak / (self._h || 600) * 1.25;
      self._tgtTuju.x = Math.max(-28, Math.min(28, awalTgt.x - dx * skala));
      self._tgtTuju.z = Math.max(-12, Math.min(12, awalTgt.z - dy * skala * 1.3));
      self._ikutiGaruda = false;
    });
    function lepas(e) { delete titik[e.pointerId]; }
    canvas.addEventListener('pointerup', lepas);
    canvas.addEventListener('pointercancel', lepas);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      self._jarakTuju = Math.max(12, Math.min(95, self._jarakTuju * (1 + Math.sign(e.deltaY) * 0.1)));
    }, { passive: false });
  };

  Peta._fokusKe = function (x, z, jarak, langsung) {
    this._tgtTuju.set(x, 0, z);
    if (jarak) this._jarakTuju = jarak;
    if (langsung && this._tgt) { this._tgt.copy(this._tgtTuju); this._jarak = this._jarakTuju; }
  };

  /** Pin satu pulau dengan pin tempat Garuda berada (untuk tampilan awal layar potret). */
  Peta._pinPulauGaruda = function () {
    var pg = this._pins[this._garudaDi], self = this;
    if (!pg) return [];
    var arr = Object.keys(this._pins).map(function (k) { return self._pins[k]; }).filter(function (p) { return pg.pulau && p.pulau === pg.pulau; });
    return arr.length > 1 ? arr : [pg];
  };

  Peta.ikhtisar = function (langsung) {
    var ks = Object.keys(this._pins);
    if (!ks.length) return;
    var self = this;
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    ks.forEach(function (k) { var p = self._pins[k]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
    this._ikutiGaruda = false;
    if (this.mode === '3d') {
      var aspek = (this._w || 1) / (this._h || 1);
      var vf = 38 * Math.PI / 180;
      var hf = 2 * Math.atan(Math.tan(vf / 2) * aspek);
      var lebar = (x1 - x0) / 2 + 4, tinggi = (z1 - z0) / 2 + 4;
      var j = Math.max(lebar / Math.tan(hf / 2), tinggi / Math.tan(vf / 2) * 1.1);
      var jarak = Math.max(18, Math.min(80, j));
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2 + 1.5;
      if (aspek < 0.8) {
        // Layar potret: tampilkan pulau tempat Garuda berada; siswa menggeser peta untuk melihat pulau lain.
        var grup = this._pinPulauGaruda();
        if (!grup.length) grup = [this._pins[ks[0]]];
        var gx0 = 1e9, gx1 = -1e9, gz0 = 1e9, gz1 = -1e9;
        grup.forEach(function (p) { gx0 = Math.min(gx0, p.x); gx1 = Math.max(gx1, p.x); gz0 = Math.min(gz0, p.z); gz1 = Math.max(gz1, p.z); });
        jarak = Math.max(30, Math.min(60, ((gx1 - gx0) / 2 + 3) / Math.tan(hf / 2)));
        cx = (gx0 + gx1) / 2; cz = (gz0 + gz1) / 2 + 1;
      }
      this._fokusKe(cx, cz, jarak, langsung);
    } else if (this._svg) {
      this._vb = null;
      this._aturViewBox();
    }
  };

  Peta._tick3D = function (t, dt) {
    var T = window.THREE;
    // Ombak
    var pos = this._laut.geometry.attributes.position, a = pos.array, d = this._lautDasar;
    if (this._frame % 2 === 0 && !kurangiGerak) {
      for (var i = 0; i < a.length; i += 3) {
        a[i + 1] = Math.sin(d[i] * 0.35 + t * 1.1) * 0.08 + Math.cos(d[i + 2] * 0.5 + t * 0.8) * 0.07;
      }
      pos.needsUpdate = true;
    }
    // Awan
    for (var k = 0; k < this._awan.length; k++) {
      var aw = this._awan[k];
      aw.position.x += aw.userData.v * dt * (kurangiGerak ? 0 : 1);
      if (aw.position.x > 48) aw.position.x = -48;
    }
    // Garuda
    var g = this._garuda;
    var kepak = kurangiGerak ? 0.2 : Math.sin(t * (this._terbang ? 11 : 6)) * (this._terbang ? 0.75 : 0.45);
    this._pivotKa.rotation.x = kepak;
    this._pivotKi.rotation.x = -kepak;
    if (this._terbang) {
      var f = this._terbang;
      f.t += dt / f.dur;
      var u = Math.min(1, f.t), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      var x = f.dari.x + (f.ke.x - f.dari.x) * e, z = f.dari.z + (f.ke.z - f.dari.z) * e;
      var y = 2.6 + Math.sin(Math.PI * e) * 4.5;
      var arah = Math.atan2(-(f.ke.z - f.dari.z), f.ke.x - f.dari.x);
      g.position.set(x, y, z);
      g.rotation.set(0, arah, Math.cos(Math.PI * e) * -0.25);
      this._fokusKe(x, z, Math.max(22, Math.min(40, this._jarakTuju)));
      if (u >= 1) {
        this._garudaDi = f.kode;
        var sel = f.selesai;
        this._terbang = null;
        this._fokusKe(f.ke.x, f.ke.z + 1, 24);
        sel();
      }
    } else {
      var p = this._pins[this._garudaDi];
      var cx = p ? p.x : 0, cz = p ? p.z : 0;
      var sudut = t * 0.55;
      g.position.set(cx + Math.cos(sudut) * 1.5, 2.6 + Math.sin(t * 1.4) * 0.12, cz + Math.sin(sudut) * 1.5);
      g.rotation.set(0, -sudut - Math.PI / 2 + Math.PI, 0.18);
      g.rotation.y = Math.atan2(-Math.cos(sudut), -Math.sin(sudut));
    }
    // Kamera halus
    var lerp = 1 - Math.pow(0.02, dt);
    this._tgt.lerp(this._tgtTuju, lerp);
    this._jarak += (this._jarakTuju - this._jarak) * lerp;
    var sudutKam = 43 * Math.PI / 180;
    this._cam.position.set(this._tgt.x, this._jarak * Math.sin(sudutKam), this._tgt.z + this._jarak * Math.cos(sudutKam));
    this._cam.lookAt(this._tgt);
    // Kabut mengikuti jarak kamera: pulau di dekat target tetap jelas, cakrawala memudar.
    this._s.fog.near = this._jarak * 0.95;
    this._s.fog.far = this._jarak * 2.3;
    this._r.render(this._s, this._cam);
    // Pin
    var w = this._w, h = this._h, pr = this._proj, ta = this._tinggiAtas + 0.2;
    for (var kode in this._pins) {
      var pin = this._pins[kode];
      pr.set(pin.x, ta, pin.z).project(this._cam);
      var sx = (pr.x * 0.5 + 0.5) * w, sy = (-pr.y * 0.5 + 0.5) * h;
      var tampak = pr.z < 1 && sx > -80 && sx < w + 80 && sy > -40 && sy < h + 60;
      pin.el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
      if (tampak !== pin.tampak) { pin.el.style.visibility = tampak ? '' : 'hidden'; this._tataKotor = true; }
      pin.sx = sx; pin.sy = sy; pin.tampak = tampak;
    }
    // Tata ulang ukuran & nama pin bila kamera mendekat/menjauh (geser saja tidak mengubah jarak antarpin).
    var jr = this._jarakTata || 0;
    if (this._tataKotor || Math.abs(this._jarak - jr) / (jr || 1) > 0.04 || (this._frame % 30 === 0)) {
      this._jarakTata = this._jarak;
      this._tata();
    }
  };

  // ============================================================
  // MODE 2D (ringan)
  // ============================================================
  function p2(lon, lat) { return [(lon - 94) * 20, (8 - lat) * 20]; }

  Peta._init2D = function () {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'peta-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    var defs = '<defs><pattern id="ombak" width="40" height="18" patternUnits="userSpaceOnUse">' +
      '<path d="M0 12 Q10 4 20 12 T40 12" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="2"/></pattern></defs>';
    var isi = defs + '<rect x="-400" y="-300" width="1800" height="1000" fill="url(#ombak)"/>';
    D.pulau.forEach(function (pl) {
      var d = pl.p.map(function (pt, i) { var q = p2(pt[0], pt[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z';
      isi += '<path d="' + d + '" class="pulau2d"/>';
    });
    D.gunung.forEach(function (g) {
      var q = p2(g[0], g[1]);
      isi += '<path d="M' + (q[0] - 7) + ' ' + (q[1] + 5) + 'L' + q[0] + ' ' + (q[1] - 9) + 'L' + (q[0] + 7) + ' ' + (q[1] + 5) + 'Z" class="gunung2d' + (g[3] ? ' salju' : '') + '"/>';
    });
    D.danau.forEach(function (d) { var q = p2(d[0], d[1]); isi += '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="' + d[2] * 20 + '" ry="' + d[3] * 20 + '" class="danau2d"/>'; });
    isi += '<g id="garuda2d"><path d="M0 -3 L-16 -12 L-10 2 L-22 6 L-4 4 L0 10 L4 4 L22 6 L10 2 L16 -12 Z" class="garuda2d"/><circle cx="0" cy="-4" r="4" fill="#FBF3E4"/></g>';
    svg.innerHTML = isi;
    this.el.insertBefore(svg, this.el.firstChild);
    this._svg = svg;
    this._g2 = svg.querySelector('#garuda2d');
    this._vb = null;
    this._pasangKendali2D(svg);
  };

  Peta._aturViewBox = function () {
    var w = this._w || 800, h = this._h || 600;
    if (!this._vb) {
      var xs = [], ys = [], self = this;
      Object.keys(this._pins).forEach(function (k) { var q = p2(self._pins[k].lon, self._pins[k].lat); xs.push(q[0]); ys.push(q[1]); });
      if (!xs.length) { xs = [0, 940]; ys = [0, 380]; }
      var x0 = Math.min.apply(null, xs) - 60, x1 = Math.max.apply(null, xs) + 60;
      var y0 = Math.min.apply(null, ys) - 80, y1 = Math.max.apply(null, ys) + 80;
      var bw = x1 - x0, bh = y1 - y0;
      if (bw / bh > w / h) { var nh = bw * h / w; y0 -= (nh - bh) / 2; bh = nh; }
      else { var nw = bh * w / h; x0 -= (nw - bw) / 2; bw = nw; }
      if (w / h < 0.8) {
        // Layar potret: mulai dari pulau tempat Garuda berada, bisa digeser & diperbesar
        var grup = this._pinPulauGaruda(), c, lw;
        if (grup.length) {
          var gx = [], gy = [];
          grup.forEach(function (pp) { var q = p2(pp.lon, pp.lat); gx.push(q[0]); gy.push(q[1]); });
          var a0 = Math.min.apply(null, gx), a1 = Math.max.apply(null, gx);
          c = [(a0 + a1) / 2, (Math.min.apply(null, gy) + Math.max.apply(null, gy)) / 2];
          lw = Math.max(240, Math.min(520, a1 - a0 + 130));
        } else { c = [x0 + bw / 2, y0 + bh / 2]; lw = Math.min(bw, 520); }
        var lh = lw * h / w;
        x0 = c[0] - lw / 2; y0 = c[1] - lh / 2; bw = lw; bh = lh;
      }
      this._vb = { x: x0, y: y0, w: bw, h: bh };
    }
    this._svg.setAttribute('viewBox', this._vb.x + ' ' + this._vb.y + ' ' + this._vb.w + ' ' + this._vb.h);
    this._posisiPin2D();
  };

  Peta._posisiPin2D = function () {
    if (!this._vb) return;
    var vb = this._vb, w = this._w, h = this._h;
    var s = Math.min(w / vb.w, h / vb.h), ox = (w - vb.w * s) / 2, oy = (h - vb.h * s) / 2;
    this._s2 = { s: s, ox: ox, oy: oy };
    for (var k in this._pins) {
      var pin = this._pins[k], q = p2(pin.lon, pin.lat);
      var sx = ox + (q[0] - vb.x) * s, sy = oy + (q[1] - vb.y) * s;
      var tampak = sx > -80 && sx < w + 80 && sy > -60 && sy < h + 60;
      pin.el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
      pin.el.style.visibility = tampak ? '' : 'hidden';
      pin.sx = sx; pin.sy = sy; pin.tampak = tampak;
    }
    this._tata();
  };

  Peta._pasangKendali2D = function (svg) {
    var self = this, awal = null, titik = {}, awalJarak = 0, awalVb = null;
    svg.style.touchAction = 'none';
    svg.addEventListener('pointerdown', function (e) {
      titik[e.pointerId] = { x: e.clientX, y: e.clientY };
      svg.setPointerCapture(e.pointerId);
      awal = { x: e.clientX, y: e.clientY };
      awalVb = JSON.parse(JSON.stringify(self._vb));
      var ids = Object.keys(titik);
      if (ids.length === 2) { var a = titik[ids[0]], b = titik[ids[1]]; awalJarak = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!titik[e.pointerId] || !awalVb) return;
      titik[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(titik);
      if (ids.length === 2 && awalJarak) {
        var a = titik[ids[0]], b = titik[ids[1]];
        self._zoom2D(awalVb, awalJarak / Math.hypot(a.x - b.x, a.y - b.y));
        return;
      }
      var s = self._s2 ? self._s2.s : 1;
      self._vb.x = awalVb.x - (e.clientX - awal.x) / s;
      self._vb.y = awalVb.y - (e.clientY - awal.y) / s;
      self._aturViewBox();
    });
    function lepas(e) { delete titik[e.pointerId]; awalJarak = 0; }
    svg.addEventListener('pointerup', lepas);
    svg.addEventListener('pointercancel', lepas);
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      self._zoom2D(JSON.parse(JSON.stringify(self._vb)), e.deltaY > 0 ? 1.12 : 0.89);
    }, { passive: false });
  };

  Peta._zoom2D = function (dari, f) {
    var nw = Math.max(180, Math.min(1400, dari.w * f)), nh = dari.h * nw / dari.w;
    this._vb = { x: dari.x + (dari.w - nw) / 2, y: dari.y + (dari.h - nh) / 2, w: nw, h: nh };
    this._aturViewBox();
  };

  Peta._tick2D = function (t, dt) {
    if (!this._g2) return;
    var x, y, rot = 0, sk = 1;
    if (this._terbang) {
      var f = this._terbang;
      f.t += dt / f.dur;
      var u = Math.min(1, f.t), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      var a = p2(f.dari.lon, f.dari.lat), b = p2(f.ke.lon, f.ke.lat);
      x = a[0] + (b[0] - a[0]) * e;
      y = a[1] + (b[1] - a[1]) * e - Math.sin(Math.PI * e) * 60;
      sk = 1 + Math.sin(Math.PI * e) * 0.6;
      rot = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI * 0.2;
      if (u >= 1) { this._garudaDi = f.kode; var sel = f.selesai; this._terbang = null; sel(); }
    } else {
      var p = this._pins[this._garudaDi];
      var c = p ? p2(p.lon, p.lat) : [470, 190];
      x = c[0] + Math.cos(t * 0.8) * 14;
      y = c[1] - 26 + Math.sin(t * 1.6) * 3;
    }
    var kepak = kurangiGerak ? 1 : 0.75 + Math.abs(Math.sin(t * (this._terbang ? 10 : 5))) * 0.35;
    this._g2.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ') scale(' + (sk * kepak).toFixed(3) + ' ' + sk.toFixed(3) + ')');
    if (this._frame % 30 === 0) this._posisiPin2D();
  };

  window.Peta = Peta;
})();
