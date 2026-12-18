/* Ekspedisi Garuda Cilik — logika permainan siswa. */
(function () {
  'use strict';

  // ============================================================
  // UTILITAS
  // ============================================================
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function jeda(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function acak(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function adalahUrl(s) { return /^(https?:\/\/|data:image\/)/i.test(String(s || '')); }
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function tglTenggat(ms) { var d = new Date(ms); return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BLN[d.getMonth()]; }
  function gambar(s, alt) { return adalahUrl(s) ? '<img src="' + esc(s) + '" alt="' + esc(alt || '') + '" loading="lazy">' : esc(s); }
  function layarKecil() { return window.matchMedia('(max-width: 760px)').matches; }

  var IK = {
    garuda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7 L2 3 L6 11 L1 14 L10 13 L12 20 L14 13 L23 14 L18 11 L22 3 Z" fill="currentColor"/><circle cx="12" cy="7" r="2.3" fill="#FBF3E4"/></svg>',
    daftar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="3.5" cy="6" r="1.6" fill="currentColor"/><circle cx="3.5" cy="12" r="1.6" fill="currentColor"/><circle cx="3.5" cy="18" r="1.6" fill="currentColor"/></svg>',
    bulu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 3C11 4 5 10 4 20l2 1c1-3 3-6 6-8-2 3-3 5-4 8 7-2 12-8 12-18z" fill="currentColor"/></svg>',
    suara: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    bisu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    peta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="2"/></svg>',
    dengar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    cek: '✓', silang: '✕'
  };

  function svgBulu(kelas) {
    return '<svg class="' + kelas + '" viewBox="0 0 12 26" aria-hidden="true"><path d="M6 1C10 6 11 14 6 25C1 14 2 6 6 1Z" stroke-width="1.2"/></svg>';
  }

  var toastT;
  function toast(msg, galat, lama) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast on' + (galat ? ' galat' : '');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.className = 'toast'; }, lama || (galat ? 4500 : 3000));
  }

  function memuat(on, teks) {
    $('#memuat').hidden = !on;
    if (teks) $('#memuatTeks').textContent = teks;
  }

  function modal(o) {
    return new Promise(function (selesai) {
      var m = $('#modal');
      $('#mJudul').textContent = o.judul;
      $('#mIsi').textContent = o.isi;
      $('#mYa').textContent = o.ya || 'Ya';
      $('#mTidak').hidden = o.tanpaBatal;
      m.hidden = false;
      $('#mYa').focus();
      function tutup(v) { m.hidden = true; $('#mYa').onclick = $('#mTidak').onclick = null; selesai(v); }
      $('#mYa').onclick = function () { tutup(true); };
      $('#mTidak').onclick = function () { tutup(false); };
    });
  }

  // ============================================================
  // STATE
  // ============================================================
  var BOOT = null, SISWA = null, SESI = null, Q = null, AKHIR = null;
  var KOLEKSI = { bulu: [], emas: [] };
  var WIL = {}, WIL_JALUR = [], WIL_AKTIF = null, CHAT_W = null;
  var PILIH = { kelas: null, siswa: null, tipe: 'angka', sandi: [] };
  var TUNGGU_T = null, LATIHAN = null, SUARA_DICEK = false, PERTAMA_MULAI = true;
  var KUNCI_LOKAL = 'egc_sesi_v1';

  function simpanLokal() {
    try { localStorage.setItem(KUNCI_LOKAL, JSON.stringify({ token: API.token, siswa: SISWA, koleksi: KOLEKSI, exp: Date.now() + 3.8 * 3600000 })); } catch (e) { }
  }
  function muatLokal() {
    try {
      var s = JSON.parse(localStorage.getItem(KUNCI_LOKAL) || 'null');
      if (s && s.exp > Date.now() && s.token) return s;
    } catch (e) { }
    return null;
  }
  function hapusLokal() { try { localStorage.removeItem(KUNCI_LOKAL); } catch (e) { } }

  function namaJalur(kode) {
    var j = (BOOT && BOOT.jalur || []).filter(function (x) { return x.kode === kode; })[0];
    return j ? j.nama : kode;
  }
  function sarang() { return SISWA && SISWA.jalur === 'sarang'; }

  function pangkat(skor) {
    var p = SESI && SESI.maksSkor ? skor / SESI.maksSkor : 0;
    if (p >= 0.9) return 'Garuda Emas';
    if (p >= 0.7) return 'Garuda Perkasa';
    if (p >= 0.4) return 'Garuda Muda';
    return 'Anak Garuda';
  }

  // ============================================================
  // MULAI APLIKASI
  // ============================================================
  async function init() {
    $('#bGaruda').innerHTML = IK.garuda;
    $('#bDaftar').innerHTML = IK.daftar;
    $('#bKoleksi').innerHTML = IK.bulu;
    $('#bRingan').innerHTML = IK.peta;
    $('#kwDengar').innerHTML = IK.dengar;
    $('#qDengar').innerHTML = IK.dengar + '<span>Dengarkan</span>';
    aturTombolSuara();
    pasangEvent();

    var pref = null;
    try { pref = localStorage.getItem('egc_ringan'); } catch (e) { }
    Peta.init({
      el: $('#peta'), pinsEl: $('#pins'), onPilih: pilihWilayah, onLambat: petaLambat,
      ringan: pref === '1' ? true : pref === '0' ? false : undefined, varian: 'fajar'
    });
    aturTombolRingan();

    if (!API.siap()) {
      tampilGalatMasuk('Alamat server belum diisi. Admin perlu menempel URL Web App (/exec) di berkas js/config.js.');
      $('#iKelas').innerHTML = '<option>Server belum diatur</option>';
      $('#papanList').innerHTML = '<li class="kosong">Server belum diatur.</li>';
      return;
    }
    try {
      BOOT = await API.call('boot');
    } catch (e) {
      tampilGalatMasuk(e.message + ' Coba muat ulang halaman.');
      $('#papanList').innerHTML = '<li class="kosong">Gagal memuat papan skor.</li>';
      return;
    }
    BOOT.wilayah.forEach(function (w) { WIL[w.kode] = w; });
    isiLayarMasuk();
    Peta.atur(BOOT.wilayah.filter(function (w) { return w.jalur.indexOf('angkasa') >= 0; }));

    var lokal = muatLokal();
    if (lokal) {
      API.token = lokal.token;
      SISWA = lokal.siswa;
      KOLEKSI = lokal.koleksi || KOLEKSI;
      await masukPermainan();
    }
  }

  function tampilGalatMasuk(pesan) { $('#galatMasuk').textContent = pesan || ''; }

  // ============================================================
  // LAYAR MASUK
  // ============================================================
  function isiLayarMasuk() {
    $('#kicker').textContent = 'EKSPEDISI · ' + String(BOOT.sekolah).toUpperCase();
    $('#kakiSekolah').textContent = BOOT.sekolah + (BOOT.tahun ? ' · ' + BOOT.tahun : '');
    if (API.demo) $('#kakiSekolah').textContent += ' · MODE DEMO';
    var sel = $('#iKelas');
    var html = '<option value="">Pilih kelas</option>';
    BOOT.jalur.forEach(function (j) {
      var ks = BOOT.kelas.filter(function (k) { return k.jalur === j.kode; });
      if (!ks.length) return;
      html += '<optgroup label="' + esc(j.nama + ' · kelas ' + j.kelasMin + '–' + j.kelasMax) + '">' +
        ks.map(function (k) { return '<option value="' + esc(k.id) + '">Kelas ' + esc(k.nama) + '</option>'; }).join('') + '</optgroup>';
    });
    sel.innerHTML = html;
    sel.disabled = false;
    var tab = $('#tabJalur');
    tab.innerHTML = BOOT.jalur.map(function (j) {
      return '<button type="button" role="tab" data-j="' + esc(j.kode) + '" aria-selected="false">' + esc(j.nama.replace('Jalur ', '')) + '</button>';
    }).join('');
    var awal = 'angkasa';
    try { awal = localStorage.getItem('egc_tab') || awal; } catch (e) { }
    muatPapan(awal);
  }

  async function muatPapan(jalur) {
    $$('#tabJalur button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.j === jalur ? 'true' : 'false'); });
    try { localStorage.setItem('egc_tab', jalur); } catch (e) { }
    var ul = $('#papanList');
    ul.innerHTML = '<li class="kosong">Memuat...</li>';
    try {
      var d = await API.call('papan', { jalur: jalur });
      ul.innerHTML = barisPapan(d.sekolah, true) || '<li class="kosong">Belum ada skor. Jadilah penjelajah pertama!</li>';
    } catch (e) {
      ul.innerHTML = '<li class="kosong">' + esc(e.message) + '</li>';
    }
  }

  function barisPapan(arr, denganKelas, namaSaya) {
    return (arr || []).map(function (t, i) {
      return '<li' + (namaSaya && t.nama === namaSaya ? ' class="saya"' : '') + '><span class="no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="av" aria-hidden="true">' + esc(t.avatar || '🦅') + '</span>' +
        '<span class="nm">' + esc(t.nama) + (denganKelas ? '<small>' + esc(t.kelas) + '</small>' : '') + '</span>' +
        '<span class="sk">' + angka(t.skor) + '</span></li>';
    }).join('');
  }

  function resetLangkah(dari) {
    var urut = ['lKode', 'lNama', 'lSandi'];
    urut.slice(urut.indexOf(dari)).forEach(function (id) { $('#' + id).hidden = true; });
    tampilGalatMasuk('');
  }

  async function pilihKelas() {
    var id = $('#iKelas').value;
    resetLangkah('lKode');
    PILIH.kelas = null;
    if (!id) return;
    var k = BOOT.kelas.filter(function (x) { return x.id === id; })[0];
    PILIH.kelas = k;
    muatPapan(k.jalur);
    if (k.jalur === 'sarang') {
      await muatNama('');
    } else {
      $('#lKode').hidden = false;
      $('#iKode').value = '';
      $('#iKode').focus();
    }
  }

  async function muatNama(kode) {
    var b = $('#bKode');
    b.disabled = true;
    tampilGalatMasuk('');
    try {
      var d = await API.call('siswaKelas', { kelasId: PILIH.kelas.id, kode: kode });
      PILIH.tipe = d.tipe;
      var wadah = $('#daftarNama');
      $('#labelNama').textContent = d.tipe === 'gambar' ? 'Ketuk namamu' : 'Pilih namamu';
      if (!d.siswa.length) {
        wadah.innerHTML = '<p class="kosong">Belum ada siswa di kelas ini. Minta gurumu menambahkan namamu.</p>';
      } else {
        wadah.innerHTML = d.siswa.map(function (s) {
          return '<button type="button" class="nama-btn" data-id="' + esc(s.id) + '"><span class="av" aria-hidden="true">' + esc(s.avatar) + '</span><span>' + esc(s.nama) + '</span></button>';
        }).join('');
        $$('.nama-btn', wadah).forEach(function (btn, i) {
          btn.onclick = function () { pilihNama(d.siswa[i]); };
        });
      }
      $('#lNama').hidden = false;
      if (d.tipe === 'gambar') Suara.bacakan('Ketuk namamu.');
    } catch (e) {
      tampilGalatMasuk(e.message);
    } finally {
      b.disabled = false;
    }
  }

  function pilihNama(s) {
    PILIH.siswa = s;
    PILIH.sandi = [];
    $('#lNama').hidden = true;
    $('#lSandi').hidden = false;
    $('#siapa').innerHTML = '<span class="av" aria-hidden="true">' + esc(s.avatar) + '</span><div><b>Halo, ' + esc(s.nama) + '!</b><small>Kelas ' + esc(PILIH.kelas.nama) + ' · ' + esc(namaJalur(PILIH.kelas.jalur)) + '</small></div>';
    var gb = PILIH.tipe === 'gambar';
    $('#sandiAngka').hidden = gb;
    $('#sandiGambar').hidden = !gb;
    tampilGalatMasuk('');
    if (gb) {
      renderSandiGambar();
      Suara.bacakan('Halo ' + s.nama + '! Ketuk tiga gambar rahasiamu.');
    } else {
      $('#iPin').value = '';
      $('#iPin').focus();
    }
  }

  function renderSandiGambar() {
    var gb = BOOT.sandiGambar;
    $('#titikSandi').innerHTML = [0, 1, 2].map(function (i) {
      var x = PILIH.sandi[i];
      return '<span class="' + (x !== undefined ? 'isi' : '') + '">' + (x !== undefined ? gb[x].emoji : '') + '</span>';
    }).join('');
    $('#papanGambar').innerHTML = gb.map(function (g, i) {
      return '<button type="button" data-i="' + i + '" aria-label="' + esc(g.nama) + '"' + (PILIH.sandi.indexOf(i) >= 0 ? ' disabled' : '') + '>' + g.emoji + '<small>' + esc(g.nama) + '</small></button>';
    }).join('');
    $$('#papanGambar button').forEach(function (b) {
      b.onclick = function () {
        if (PILIH.sandi.length >= 3) return;
        Suara.tik();
        PILIH.sandi.push(Number(b.dataset.i));
        renderSandiGambar();
        if (PILIH.sandi.length === 3) kirimMasuk();
      };
    });
  }

  async function kirimMasuk(e) {
    if (e) e.preventDefault();
    if (!PILIH.siswa) return;
    var sandi = PILIH.tipe === 'gambar' ? PILIH.sandi.join('-') : $('#iPin').value.trim();
    if (PILIH.tipe === 'gambar' && PILIH.sandi.length < 3) { tampilGalatMasuk('Ketuk 3 gambar dulu ya.'); return; }
    if (PILIH.tipe !== 'gambar' && !/^\d{4}$/.test(sandi)) { tampilGalatMasuk('PIN terdiri dari 4 angka.'); return; }
    var b = $('#bMasuk');
    b.disabled = true;
    b.lastElementChild.textContent = 'Menyiapkan sayap...';
    tampilGalatMasuk('');
    try {
      var r = await API.call('masuk', { siswaId: PILIH.siswa.id, sandi: sandi });
      API.token = r.token;
      SISWA = r.siswa;
      KOLEKSI = r.koleksi || { bulu: [], emas: [] };
      simpanLokal();
      await masukPermainan();
    } catch (err) {
      tampilGalatMasuk(err.message);
      if (PILIH.tipe === 'gambar') {
        PILIH.sandi = [];
        renderSandiGambar();
        Suara.bacakan('Sandinya belum tepat. Coba lagi ya.');
      } else {
        $('#iPin').value = '';
        $('#iPin').focus();
      }
    } finally {
      b.disabled = false;
      b.lastElementChild.textContent = 'Kepakkan Sayap!';
    }
  }

  // ============================================================
  // MASUK PERMAINAN
  // ============================================================
  async function masukPermainan(baru, diam) {
    if (!diam) memuat(true, baru ? 'Menyiapkan ekspedisi baru...' : 'Garuda Cilik bersiap terbang...');
    // Masuk bergelombang: satu kelas yang menekan "mulai" bersamaan dipencar 0–2,5 detik
    // supaya server tidak menerima puluhan permintaan di detik yang sama.
    if (PERTAMA_MULAI && !API.demo) await jeda(Math.random() * 2500);
    PERTAMA_MULAI = false;
    var hasil;
    try {
      hasil = await API.call('mulai', baru ? { baru: true } : {});
    } catch (e) {
      memuat(false);
      if (e.code === 'TOKEN') { keluar(); toast('Sesi berakhir. Silakan masuk lagi.'); return; }
      if (diam) { tampilTunggu(); return; }
      toast(e.message, true);
      return;
    }
    memuat(false);
    if (hasil.menunggu) { tampilTunggu(hasil.pesan); return; }
    tutupTunggu();
    SESI = hasil;
    var b = document.body;
    b.classList.remove('tampil-masuk', 'jalur-sarang', 'jalur-sayap', 'jalur-angkasa');
    b.classList.add('tampil-main', 'jalur-' + SISWA.jalur);
    window.scrollTo(0, 0);
    $('#vMasuk').hidden = true;
    $('#vAkhir').hidden = true;
    $('#hud').hidden = false;
    WIL_JALUR = BOOT.wilayah.filter(function (w) { return SESI.daftarWilayah.indexOf(w.kode) >= 0; });
    Peta.varian = sarang() ? 'siang' : 'fajar';
    Peta.atur(WIL_JALUR);
    Peta.jeda(false);
    perbaruiStatus();
    renderHud();
    var tuntas = WIL_JALUR.filter(function (w) { return SESI.wilayah[w.kode] && SESI.wilayah[w.kode].tuntas; }).length;
    var pesan = SESI.lanjut && tuntas ? 'Lanjutkan ekspedisimu! ' + tuntas + ' bulu sudah terkumpul.' :
      SESI.tugas ? 'Ada tugas dari gurumu! Jelajahi wilayah yang menyala di peta.' : 'Ketuk wilayah di peta untuk mulai terbang.';
    petunjukPeta(pesan);
    renderTugas();
    if (SESI.tugasBaru) toast('Gurumu memberi tugas baru: ' + SESI.tugas.judul, false, 6000);
    if (sarang()) Suara.bacakan('Halo ' + SISWA.nama + '! ' + (SESI.tugas ? 'Ada tugas dari gurumu. ' : '') + 'Ketuk pulau di peta untuk terbang bersama Garuda Cilik.');
    cekSuara();
  }

  // ---------- Menunggu aba-aba guru ----------
  function tampilTunggu(pesan) {
    var b = document.body;
    b.classList.remove('tampil-masuk');
    b.classList.add('tampil-main');
    $('#vMasuk').hidden = true;
    $('#tunggu').hidden = false;
    if (pesan) $('#tungguPesan').textContent = pesan;
    var detik = 15 + Math.round(Math.random() * 10);
    $('#tungguInfo').textContent = 'Layar ini memeriksa lagi setiap ' + detik + ' detik.';
    if (sarang() && pesan) Suara.bacakan(pesan);
    clearTimeout(TUNGGU_T);
    TUNGGU_T = setTimeout(function () { if (!$('#tunggu').hidden) masukPermainan(false, true); }, detik * 1000);
  }
  function tutupTunggu() { clearTimeout(TUNGGU_T); $('#tunggu').hidden = true; }

  function renderTugas() {
    var t = SESI && SESI.tugas;
    $('#hTugas').hidden = !t;
    if (!t) return;
    var sisa = t.wilayah.filter(function (k) { return !statusWilayah(k).tuntas; }).length;
    $('#hTugasJudul').textContent = 'Tugas: ' + t.judul;
    $('#hTugasTenggat').textContent = (sisa ? sisa + ' dari ' + t.wilayah.length + ' wilayah lagi' : 'Semua wilayah tugas tuntas!') + ' · sampai ' + tglTenggat(t.tenggat);
  }

  function cekSuara() {
    if (SUARA_DICEK || !SESI || !SESI.aturan.narasi) return;
    SUARA_DICEK = true;
    Suara.cekIndonesia(function (ada) {
      if (!ada) toast('Suara bahasa Indonesia belum terpasang di perangkat ini, jadi soal dibacakan dengan suara lain. Minta gurumu memeriksa pengaturan suara.', true, 8000);
    });
  }

  function petunjukPeta(teks) {
    var p = $('#petunjukPeta');
    if (!teks) { p.hidden = true; return; }
    p.textContent = teks;
    p.hidden = false;
  }

  function statusWilayah(kode) {
    var s = (SESI && SESI.wilayah[kode]) || {};
    return { tuntas: !!s.tuntas, emas: !!s.emas, dijawab: s.dijawab || 0, jumlah: s.jumlah || 0, terkunci: SESI && SESI.terbuka.indexOf(kode) < 0 };
  }

  function perbaruiStatus() {
    var st = {}, n = 0;
    WIL_JALUR.forEach(function (w) {
      st[w.kode] = statusWilayah(w.kode);
      if (st[w.kode].tuntas) n++;
    });
    Peta.setStatus(st);
    Peta.setTerang(WIL_JALUR.length ? n / WIL_JALUR.length : 0, sarang() ? 'siang' : 'fajar');
  }

  function ukurHud() {
    var h = $('#hud');
    if (!h.hidden) document.documentElement.style.setProperty('--tinggi-hud', h.offsetHeight + 'px');
  }

  function renderHud(naikSkor) {
    $('#hAvatar').textContent = SISWA.avatar || '🦅';
    $('#hNama').textContent = SISWA.nama;
    $('#hKelas').textContent = 'Kelas ' + SISWA.kelas + ' · ' + namaJalur(SISWA.jalur).replace('Jalur ', '');
    var sk = $('#hSkor');
    sk.textContent = angka(SESI.skor);
    if (naikSkor) { sk.classList.remove('naik'); void sk.offsetWidth; sk.classList.add('naik'); }
    $('#hPangkat').textContent = pangkat(SESI.skor);
    var html = '';
    WIL_JALUR.forEach(function (w) {
      var s = statusWilayah(w.kode);
      html += svgBulu(s.emas ? 'emas' : s.tuntas ? 'isi' : 'kosong');
    });
    var bulu = $('#hBulu');
    bulu.innerHTML = html;
    var n = WIL_JALUR.filter(function (w) { return statusWilayah(w.kode).tuntas; }).length;
    bulu.setAttribute('aria-label', n + ' dari ' + WIL_JALUR.length + ' bulu terkumpul');
    bulu.title = n + ' dari ' + WIL_JALUR.length + ' bulu terkumpul';
    ukurHud();
  }

  // ============================================================
  // PANEL
  // ============================================================
  var PANEL = ['kartuWilayah', 'chat', 'daftar', 'koleksi'];
  function tutupPanel(kecuali) {
    PANEL.forEach(function (id) { if (id !== kecuali) $('#' + id).hidden = true; });
  }
  function kuisTerbuka() { return !$('#kuis').hidden; }

  function pilihWilayah(kode) {
    if (!SESI || kuisTerbuka() || !$('#vAkhir').hidden) return;
    var w = WIL[kode];
    if (!w) return;
    var s = statusWilayah(kode);
    tutupPanel('kartuWilayah');
    WIL_AKTIF = kode;
    Peta.setAktif(kode);
    petunjukPeta('');
    Suara.tik();
    $('#kwIkon').textContent = (window.PETA_DATA.ikon[kode] || '📍');
    $('#kwProv').textContent = w.provinsi.toUpperCase() + ' · ' + w.ikon.toUpperCase();
    $('#kwNama').textContent = w.nama;
    $('#kwFakta').textContent = w.fakta;
    var a = SESI.aturan, status;
    if (s.terkunci) status = SESI.tugas ? 'Wilayah ini bukan bagian tugas dari gurumu.' : 'Wilayah ini belum dibuka gurumu.';
    else if (s.tuntas) status = s.emas ? 'Bulu emas sudah kamu dapat di sini!' : 'Bulu sudah kamu dapat. Wilayah ini tuntas.';
    else if (s.dijawab) status = s.dijawab + ' dari ' + s.jumlah + ' soal sudah dijawab.';
    else status = a.soalPerWilayah + ' soal menunggu' + (a.detik ? ' · ' + a.detik + ' detik per soal' : ' · tanpa batas waktu');
    $('#kwStatus').textContent = status;
    var mulai = $('#kwMulai');
    mulai.disabled = s.terkunci || s.tuntas;
    mulai.textContent = s.tuntas ? 'Sudah tuntas' : s.terkunci ? 'Terkunci' : s.dijawab ? 'Lanjutkan' : 'Terbang ke sana';
    $('#kwTanya').hidden = !BOOT || s.terkunci;
    $('#kwDengar').hidden = !Suara.adaNarasi();
    $('#kartuWilayah').hidden = false;
    if (sarang()) Suara.bacakan(w.nama + '. ' + w.fakta + (s.terkunci ? ' ' + status : ''));
    if (!layarKecil()) mulai.focus();
  }

  // ============================================================
  // KUIS
  // ============================================================
  async function mulaiWilayah(kode) {
    tutupPanel();
    $('#bGaruda').disabled = true;
    var terbang = Peta.terbangKe(kode);
    var data;
    try {
      var hasil = await Promise.all([API.call('buka', { sid: SESI.sid, wilayah: kode }), terbang]);
      data = hasil[0];
    } catch (e) {
      $('#bGaruda').disabled = false;
      tanganiGalat(e);
      return;
    }
    Q = { kode: kode, nama: data.nama, soal: data.soal, sudah: data.sudah || {}, aturan: data.aturan, urut: {}, petunjuk: {}, idx: 0 };
    var dijawab = Object.keys(Q.sudah).length;
    SESI.wilayah[kode] = SESI.wilayah[kode] || { tuntas: false, emas: false };
    SESI.wilayah[kode].dijawab = dijawab;
    SESI.wilayah[kode].jumlah = Q.soal.length;
    Q.idx = soalBerikut(-1);
    if (Q.idx < 0) Q.idx = 0;
    $('#kuis').hidden = false;
    if (layarKecil()) Peta.jeda(true);
    tampilSoal();
  }

  function soalBerikut(dari) {
    for (var i = dari + 1; i < Q.soal.length; i++) if (!Q.sudah[Q.soal[i].id]) return i;
    for (i = 0; i <= dari; i++) if (!Q.sudah[Q.soal[i].id]) return i;
    return -1;
  }

  function teksBacaan(s) {
    if (s.narasi) return s.narasi;
    return s.pertanyaan.replace(/\.\.\.$/, ', titik-titik.') + ' Pilihannya: ' + urutOpsi(s).map(function (o) { return o.teks; }).join(', ') + '.';
  }

  function urutOpsi(s) {
    if (!Q.urut[s.id]) Q.urut[s.id] = acak(s.opsi);
    return Q.urut[s.id];
  }

  function renderTitik() {
    $('#qTitik').innerHTML = Q.soal.map(function (s, i) {
      var h = Q.sudah[s.id];
      return '<i class="' + (h ? (h.benar ? 'b' : 's') : i === Q.idx ? 'ini' : '') + '"></i>';
    }).join('');
  }

  function tampilSoal() {
    var s = Q.soal[Q.idx];
    var w = WIL[Q.latihan ? s.wilayah : Q.kode];
    Q.kunci = false;
    Q.bulu = null;
    $('#qKicker').textContent = (Q.latihan ? 'LATIHAN · ' : '') + (w ? w.provinsi.toUpperCase() + ' · ' : '') + 'SOAL ' + (Q.idx + 1) + ' DARI ' + Q.soal.length;
    $('#qJudul').textContent = Q.latihan ? (w ? w.nama : 'Latihan') : Q.nama;
    renderTitik();
    var gb = $('#qGambar');
    gb.hidden = !s.gambar;
    gb.innerHTML = s.gambar ? gambar(s.gambar, s.pertanyaan) : '';
    $('#qTeks').textContent = s.pertanyaan;
    var huruf = ['A', 'B', 'C', 'D'];
    $('#qOpsi').innerHTML = urutOpsi(s).map(function (o, i) {
      return '<button type="button" data-k="' + esc(o.k) + '"><span class="huruf">' + huruf[i] + '</span>' +
        (o.gambar ? '<span class="gbr" aria-hidden="true">' + gambar(o.gambar, o.teks) + '</span>' : '') +
        '<span class="tk">' + esc(o.teks) + '</span><span class="tanda" aria-hidden="true"></span></button>';
    }).join('');
    $$('#qOpsi button').forEach(function (b) { b.onclick = function () { jawab(b.dataset.k, b); }; });
    $('#qUmpan').hidden = true;
    $('#qLanjut').hidden = true;
    var pt = $('#qPetunjukTeks');
    var adaPetunjuk = Q.petunjuk[s.id];
    pt.hidden = !adaPetunjuk;
    pt.innerHTML = adaPetunjuk ? '<b>Garuda Cilik:</b> ' + esc(adaPetunjuk) : '';
    var tp = $('#qPetunjuk');
    tp.hidden = !Q.aturan.petunjuk;
    tp.disabled = !!adaPetunjuk;
    tp.textContent = 'Petunjuk (−20 poin)';
    $('#qDengar').hidden = !Suara.adaNarasi();
    $('#qBadan').scrollTop = 0;
    mulaiWaktu();
    if (Q.aturan.narasi) Suara.bacakan(teksBacaan(s), { lambat: true, url: s.audio });
    if (!layarKecil()) { var b1 = $('#qOpsi button'); if (b1) b1.focus({ preventScroll: true }); }
  }

  function mulaiWaktu() {
    hentiWaktu();
    Q.t0 = performance.now();
    var detik = Q.aturan.detik;
    var wadah = $('#qWaktu');
    wadah.hidden = !detik;
    if (!detik) return;
    var total = detik * 1000, isi = $('#qWaktuIsi'), teks = $('#qDetik');
    (function f() {
      var sisa = total - (performance.now() - Q.t0);
      if (sisa <= 0) {
        isi.style.width = '0%';
        teks.textContent = 'Waktu habis';
        jawab('', null);
        return;
      }
      var r = sisa / total;
      isi.style.width = (r * 100).toFixed(1) + '%';
      wadah.classList.toggle('genting', r < 0.4 && r >= 0.18);
      wadah.classList.toggle('kritis', r < 0.18);
      teks.textContent = Math.ceil(sisa / 1000) + ' detik';
      Q.raf = requestAnimationFrame(f);
    })();
  }

  function hentiWaktu() { if (Q && Q.raf) { cancelAnimationFrame(Q.raf); Q.raf = null; } }

  var JAWAB_TERAKHIR = 0;
  var PUJIAN = ['Hebat!', 'Tepat sekali!', 'Luar biasa!', 'Kamu keren!', 'Mantap!', 'Pintar sekali!'];

  async function jawab(k, btn) {
    if (!Q || Q.kunci) return;
    if (Q.latihan) { jawabLatihan(k, btn); return; }
    Q.kunci = true;
    hentiWaktu();
    Suara.diam();
    var s = Q.soal[Q.idx];
    var lama = Math.round(performance.now() - Q.t0);
    var tombol = $$('#qOpsi button');
    var sebelum = tombol.map(function (b) { return b.disabled; });
    tombol.forEach(function (b) { b.disabled = true; });
    if (btn) btn.classList.add('cek');
    $('#qPetunjuk').disabled = true;
    // Server menolak dua jawaban yang berjarak kurang dari 0,4 detik.
    var tunggu = 450 - (Date.now() - JAWAB_TERAKHIR);
    if (tunggu > 0) await jeda(tunggu);
    JAWAB_TERAKHIR = Date.now();
    var r;
    try {
      r = await API.call('jawab', { sid: SESI.sid, id: s.id, pilih: k, lama: lama }, { coba: 1 });
    } catch (e) {
      if (btn) btn.classList.remove('cek');
      if (e.code === 'SUDAH' || e.code === 'SOAL') { toast('Menyamakan data soal...'); await sinkronWilayah(); return; }
      tombol.forEach(function (b, i) { b.disabled = sebelum[i]; });
      Q.kunci = false;
      $('#qPetunjuk').disabled = !!Q.petunjuk[s.id];
      tanganiGalat(e);
      return;
    }
    if (btn) btn.classList.remove('cek');

    if (!r.final) {
      // Jalur Sarang: kesempatan kedua
      if (btn) { btn.classList.add('salah'); $('.tanda', btn).textContent = IK.silang; }
      tombol.forEach(function (b) { if (b !== btn && !b.classList.contains('salah')) b.disabled = false; });
      Suara.salah();
      var u = $('#qUmpan');
      u.className = 'umpan salah';
      u.innerHTML = '<h3>Hampir!</h3><p>Coba pilih gambar yang lain ya.</p>';
      u.hidden = false;
      Suara.bacakan('Hampir! Coba pilih yang lain ya.');
      Q.kunci = false;
      Q.t0 = performance.now();
      return;
    }

    tombol.forEach(function (b) {
      if (b.dataset.k === r.kunci) { b.classList.add('benar'); $('.tanda', b).textContent = IK.cek; }
      else if (b.dataset.k === k) { b.classList.add('salah'); $('.tanda', b).textContent = IK.silang; }
      else b.classList.add('redup');
    });
    Q.sudah[s.id] = { pilih: k, benar: r.benar, kunci: r.kunci, pembahasan: r.pembahasan, poin: r.poin };
    SESI.skor = r.skor;
    SESI.kombo = r.kombo;
    SESI.total++;
    if (r.benar) SESI.benar++;
    var sw = SESI.wilayah[Q.kode];
    sw.dijawab = (sw.dijawab || 0) + 1;
    renderHud(r.poin > 0);
    renderTitik();

    var judul = r.benar ? PUJIAN[Math.floor(Math.random() * PUJIAN.length)] : r.habisWaktu ? 'Waktu habis!' : 'Belum tepat';
    var rinci = [];
    if (r.bonusWaktu) rinci.push('bonus waktu +' + r.bonusWaktu);
    if (r.bonusKombo) rinci.push('bonus kombo +' + r.bonusKombo);
    if (Q.petunjuk[s.id] && r.benar) rinci.push('petunjuk −20');
    var kunciTeks = '';
    s.opsi.forEach(function (o) { if (o.k === r.kunci) kunciTeks = o.teks; });
    var u2 = $('#qUmpan');
    u2.className = 'umpan' + (r.benar ? '' : ' salah');
    u2.innerHTML = '<h3><span>' + esc(judul) + '</span><span class="poin">+' + angka(r.poin) + '</span></h3>' +
      (rinci.length ? '<div class="rinci">' + esc(rinci.join(' · ')) + '</div>' : '') +
      (!r.benar ? '<p>Jawaban yang tepat: <b>' + esc(kunciTeks) + '</b></p>' : '') +
      '<p>' + esc(r.pembahasan) + '</p>';
    u2.hidden = false;
    if (r.benar) Suara.benar(); else Suara.salah();
    if (r.bonusKombo) tampilKombo(r.kombo);
    if (sarang()) Suara.bacakan((r.benar ? judul + ' ' : 'Jawabannya ' + kunciTeks + '. ') + r.pembahasan);

    if (r.bulu) {
      Q.bulu = r.bulu;
      Q.semuaTuntas = r.semuaTuntas;
      Q.tugasTuntas = r.tugasTuntas;
      if (r.latihan) aturTombolLatihan(r.latihan.salah || 0);
      sw.tuntas = true;
      sw.emas = r.bulu.emas;
      $('#qLanjut').textContent = r.bulu.emas ? 'Ambil bulu emas!' : 'Ambil bulu!';
    } else {
      $('#qLanjut').textContent = 'Soal berikutnya';
    }
    $('#qLanjut').hidden = false;
    $('#qLanjut').focus({ preventScroll: true });
    setTimeout(function () { u2.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 60);
  }

  var komboT;
  function tampilKombo(n) {
    var b = $('#kombo');
    $('#komboAngka').textContent = n + 'x';
    $('#komboTeks').textContent = n >= 5 ? 'MEGA KOMBO GARUDA!' : 'KOMBO MANTAP!';
    b.classList.add('on');
    Suara.kombo();
    clearTimeout(komboT);
    komboT = setTimeout(function () { b.classList.remove('on'); }, 1900);
  }

  async function sinkronWilayah() {
    try {
      var d = await API.call('buka', { sid: SESI.sid, wilayah: Q.kode });
      Q.soal = d.soal;
      Q.sudah = d.sudah || {};
      Q.idx = soalBerikut(-1);
      if (Q.idx < 0) { tutupKuis(); perbaruiStatus(); renderHud(); return; }
      tampilSoal();
    } catch (e) {
      if (e.code === 'TUNTAS') { tutupKuis(); SESI.wilayah[Q.kode].tuntas = true; perbaruiStatus(); renderHud(); return; }
      tanganiGalat(e);
      tutupKuis();
    }
  }

  async function lanjut() {
    Suara.diam();
    if (Q.latihan) {
      var nx = Q.idx + 1;
      if (nx >= Q.soal.length) { selesaiLatihan(); return; }
      Q.idx = nx;
      tampilSoal();
      return;
    }
    if (Q.bulu) {
      var b = Q.bulu, semua = Q.semuaTuntas, nama = Q.nama, tugasTuntas = Q.tugasTuntas;
      tutupKuis();
      await animasiBulu(b.emas);
      perbaruiStatus();
      renderHud();
      var slot = $$('#hBulu svg')[WIL_JALUR.map(function (w) { return w.kode; }).indexOf(b.kode)];
      if (slot) slot.classList.add('baru');
      if (b.baru && KOLEKSI.bulu.indexOf(b.kode) < 0) KOLEKSI.bulu.push(b.kode);
      if (b.emasBaru && KOLEKSI.emas.indexOf(b.kode) < 0) KOLEKSI.emas.push(b.kode);
      simpanLokal();
      renderTugas();
      if (semua || tugasTuntas) {
        if (tugasTuntas && !semua) { toast('Semua wilayah tugas sudah tuntas. Hebat!', false, 4000); Suara.menang(); }
        await jeda(700);
        selesaiEkspedisi();
        return;
      }
      var sisa = WIL_JALUR.filter(function (w) { var s1 = statusWilayah(w.kode); return !s1.tuntas && !s1.terkunci; }).length;
      var teks = (b.emas ? 'Bulu emas ' : 'Bulu ') + nama + ' didapat! ' + sisa + ' wilayah lagi' + (SESI.tugas ? ' untuk tugasmu.' : '.');
      petunjukPeta(teks);
      if (sarang()) Suara.bacakan(teks);
      return;
    }
    var n = soalBerikut(Q.idx);
    if (n < 0) { tutupKuis(); return; }
    Q.idx = n;
    tampilSoal();
  }

  function tutupKuis(manual) {
    hentiWaktu();
    Suara.diam();
    $('#kuis').hidden = true;
    $('#bGaruda').disabled = false;
    Peta.jeda(false);
    if (manual && Q) {
      var s = statusWilayah(Q.kode);
      if (!s.tuntas) petunjukPeta('Jawabanmu tersimpan. Ketuk ' + Q.nama + ' lagi untuk melanjutkan.');
    }
    Q = null;
  }

  function animasiBulu(emas) {
    return new Promise(function (selesai) {
      var el = $('#buluTerbang');
      var tujuan = $('#hBulu').getBoundingClientRect();
      el.innerHTML = '<svg viewBox="0 0 12 26" width="34" height="70"><path d="M6 1C10 6 11 14 6 25C1 14 2 6 6 1Z" fill="' + (emas ? '#F2C94C' : '#C9973A') + '" stroke="#8E5E1E" stroke-width="1"/><path d="M6 4L6 24" stroke="rgba(31,43,77,.4)" stroke-width=".8"/></svg>';
      Suara.bulu();
      if (!el.animate) { selesai(); return; }
      var x0 = window.innerWidth / 2 - 17, y0 = window.innerHeight / 2 - 35;
      var x1 = tujuan.left + tujuan.width / 2 - 17, y1 = tujuan.top - 10;
      var a = el.animate([
        { opacity: 0, transform: 'translate(' + x0 + 'px,' + (y0 + 40) + 'px) scale(.6) rotate(-20deg)' },
        { opacity: 1, transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(2.2) rotate(8deg)', offset: 0.35 },
        { opacity: 1, transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(2.2) rotate(-6deg)', offset: 0.55 },
        { opacity: 0.2, transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.4) rotate(0deg)' }
      ], { duration: 1500, easing: 'cubic-bezier(.4,0,.2,1)' });
      a.onfinish = function () { el.style.opacity = 0; selesai(); };
    });
  }

  async function mintaPetunjuk() {
    if (!Q) return;
    var s = Q.soal[Q.idx];
    var b = $('#qPetunjuk');
    b.disabled = true;
    b.textContent = 'Garuda Cilik berpikir...';
    try {
      var r = await API.call('petunjuk', { sid: SESI.sid, id: s.id });
      if (!Q || Q.soal[Q.idx].id !== s.id) return;
      Q.petunjuk[s.id] = r.petunjuk;
      var pt = $('#qPetunjukTeks');
      pt.innerHTML = '<b>Garuda Cilik:</b> ' + esc(r.petunjuk);
      pt.hidden = false;
      b.textContent = 'Petunjuk dipakai';
    } catch (e) {
      b.disabled = false;
      b.textContent = 'Petunjuk (−20 poin)';
      tanganiGalat(e);
    }
  }

  // ============================================================
  // LATIHAN SOAL YANG SALAH (tanpa poin, dinilai di perangkat)
  // ============================================================
  async function mulaiLatihan() {
    tutupPanel();
    if (kuisTerbuka()) return;
    memuat(true, 'Menyiapkan latihan...');
    var d;
    try { d = await API.call('latihan', {}); } catch (e) { memuat(false); tanganiGalat(e); return; }
    memuat(false);
    if (!d.soal.length) { toast('Hebat! Tidak ada soal yang perlu dilatih.'); aturTombolLatihan(0); return; }
    LATIHAN = { benar: [], n: d.soal.length, dariAkhir: !$('#vAkhir').hidden };
    if (LATIHAN.dariAkhir) $('#vAkhir').hidden = true;
    Q = {
      latihan: true, kode: '', nama: 'Latihan', soal: d.soal, sudah: {}, urut: {}, petunjuk: {}, idx: 0,
      aturan: { detik: 0, petunjuk: false, narasi: SESI ? SESI.aturan.narasi : sarang() }
    };
    $('#kuis').classList.add('latihan');
    $('#kuis').hidden = false;
    $('#bGaruda').disabled = true;
    if (layarKecil()) Peta.jeda(true);
    petunjukPeta('');
    if (sarang()) Suara.bacakan('Ayo latihan soal yang pernah salah. Tidak ada poin, jadi santai saja.');
    tampilSoal();
  }

  function jawabLatihan(k, btn) {
    Q.kunci = true;
    Suara.diam();
    var s = Q.soal[Q.idx];
    var benar = k === s.kunci;
    $$('#qOpsi button').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.k === s.kunci) { b.classList.add('benar'); $('.tanda', b).textContent = IK.cek; }
      else if (b === btn) { b.classList.add('salah'); $('.tanda', b).textContent = IK.silang; }
      else b.classList.add('redup');
    });
    if (benar) LATIHAN.benar.push(s.id);
    Q.sudah[s.id] = { pilih: k, benar: benar, kunci: s.kunci, pembahasan: s.pembahasan, poin: 0 };
    renderTitik();
    var kunciTeks = '';
    s.opsi.forEach(function (o) { if (o.k === s.kunci) kunciTeks = o.teks; });
    var u = $('#qUmpan');
    u.className = 'umpan' + (benar ? '' : ' salah');
    u.innerHTML = '<span class="label-latihan">Latihan · tanpa poin</span><h3><span>' + (benar ? 'Sekarang kamu bisa!' : 'Belum tepat') + '</span></h3>' +
      (!benar ? '<p>Jawaban yang tepat: <b>' + esc(kunciTeks) + '</b></p>' : '') + '<p>' + esc(s.pembahasan) + '</p>';
    u.hidden = false;
    if (benar) Suara.benar(); else Suara.salah();
    if (Q.aturan.narasi) Suara.bacakan((benar ? 'Sekarang kamu bisa! ' : 'Jawabannya ' + kunciTeks + '. ') + s.pembahasan);
    $('#qLanjut').textContent = Q.idx + 1 < Q.soal.length ? 'Soal berikutnya' : 'Selesai latihan';
    $('#qLanjut').hidden = false;
    $('#qLanjut').focus({ preventScroll: true });
  }

  async function selesaiLatihan() {
    var L = LATIHAN;
    tutupKuis();
    $('#kuis').classList.remove('latihan');
    LATIHAN = null;
    if (!L) return;
    var sisa = null;
    try { var r = await API.call('latihanSelesai', { benar: L.benar }); sisa = r.sisa; } catch (e) { toast(e.message, true); }
    if (sisa !== null) aturTombolLatihan(sisa);
    await modal({
      judul: L.benar.length === L.n ? 'Semua benar!' : 'Latihan selesai',
      isi: 'Kamu memperbaiki ' + L.benar.length + ' dari ' + L.n + ' soal.' + (sisa ? ' Masih ada ' + sisa + ' soal untuk dilatih lagi nanti.' : ' Tidak ada lagi soal yang perlu dilatih.'),
      ya: 'Oke', tanpaBatal: true
    });
    if (L.dariAkhir && AKHIR) $('#vAkhir').hidden = false;
  }

  function aturTombolLatihan(n) {
    if (SESI) SESI.latihan = { salah: n };
    if (AKHIR) AKHIR.latihan = { salah: n };
    $('#aLatihan').hidden = !n;
    $('#aLatihan').textContent = 'Latihan ' + n + ' soal yang salah';
    $('#dLatihan').hidden = !n;
    $('#dLatihan').textContent = 'Latihan ' + n + ' soal yang pernah salah';
  }

  // ============================================================
  // GARUDA CILIK (CHAT)
  // ============================================================
  function bukaChat(kode) {
    if (kuisTerbuka()) { toast('Selesaikan soalnya dulu, lalu tanya Garuda Cilik ya.'); return; }
    kode = kode || WIL_AKTIF || Peta._garudaDi || (WIL_JALUR[0] && WIL_JALUR[0].kode);
    var w = WIL[kode];
    if (!w) return;
    tutupPanel('chat');
    var ganti = CHAT_W !== kode;
    CHAT_W = kode;
    $('#chatSub').textContent = 'Bertanya tentang ' + w.nama;
    if (ganti) {
      $('#chatIsi').innerHTML = '';
      tambahPesan('garuda', 'Halo, ' + SISWA.nama + '! Aku Garuda Cilik. Mau tahu apa tentang ' + w.nama + '?');
    }
    $('#chatChip').innerHTML = (BOOT.presetAI || []).map(function (p, i) {
      return '<button type="button" data-i="' + i + '">' + esc(p.ikon + ' ' + p.teks) + '</button>';
    }).join('');
    $$('#chatChip button').forEach(function (b) { b.onclick = function () { tanya('', Number(b.dataset.i)); }; });
    var bebas = !sarang();
    $('#chatForm').hidden = !bebas;
    $('#chatInput').maxLength = SISWA.jalur === 'sayap' ? 100 : 200;
    aturSisaChat();
    $('#chat').hidden = false;
    if (sarang()) Suara.bacakan('Halo! Aku Garuda Cilik. Ketuk salah satu pertanyaan.');
    else if (!layarKecil()) $('#chatInput').focus();
  }

  function aturSisaChat() {
    var t = 'Sisa pertanyaan: ' + (SESI.sisaTanya === undefined ? '-' : SESI.sisaTanya);
    if (!BOOT.ai) t += ' · Mode hemat: Garuda Cilik menjawab dengan fakta wilayah.';
    $('#chatSisa').textContent = t;
  }

  function tambahPesan(dari, teks) {
    var el = document.createElement('div');
    el.className = 'pesan ' + dari;
    el.textContent = teks;
    var isi = $('#chatIsi');
    isi.appendChild(el);
    isi.scrollTop = isi.scrollHeight;
    return el;
  }

  async function tanya(teks, preset) {
    var tanyaTeks = preset !== undefined && preset !== null ? BOOT.presetAI[preset].teks : teks;
    if (!tanyaTeks) return;
    tambahPesan('siswa', tanyaTeks);
    var pikir = tambahPesan('garuda berpikir', 'Garuda Cilik sedang berpikir...');
    $$('#chatChip button, #chatKirim').forEach(function (b) { b.disabled = true; });
    try {
      var r = await API.call('tanyaGaruda', { sid: SESI.sid, wilayah: CHAT_W, tanya: teks, preset: preset });
      pikir.className = 'pesan garuda';
      pikir.textContent = r.jawaban;
      SESI.sisaTanya = r.sisa;
      aturSisaChat();
      if (sarang()) Suara.bacakan(r.jawaban);
    } catch (e) {
      pikir.className = 'pesan garuda';
      pikir.textContent = e.message;
      if (e.code === 'TOKEN' || e.code === 'SESI') tanganiGalat(e);
    } finally {
      $$('#chatChip button, #chatKirim').forEach(function (b) { b.disabled = false; });
      $('#chatIsi').scrollTop = $('#chatIsi').scrollHeight;
    }
  }

  // ============================================================
  // DAFTAR WILAYAH & KOLEKSI
  // ============================================================
  function bukaDaftar() {
    tutupPanel('daftar');
    $('#daftarIsi').innerHTML = WIL_JALUR.map(function (w) {
      var s = statusWilayah(w.kode);
      var st = s.terkunci ? '<span class="st kunci">terkunci</span>' : s.emas ? '<span class="st emas">bulu emas</span>' :
        s.tuntas ? '<span class="st tuntas">tuntas</span>' : s.dijawab ? '<span class="st">' + s.dijawab + '/' + s.jumlah + '</span>' : '<span class="st">belum</span>';
      return '<li><button type="button" data-k="' + w.kode + '"><span class="ik" aria-hidden="true">' + (window.PETA_DATA.ikon[w.kode] || '📍') + '</span>' +
        '<span><b>' + esc(w.nama) + '</b><small>' + esc(w.ikon) + ' · ' + esc(w.provinsi) + '</small></span>' + st + '</button></li>';
    }).join('');
    $$('#daftarIsi button').forEach(function (b) { b.onclick = function () { $('#daftar').hidden = true; pilihWilayah(b.dataset.k); }; });
    aturTombolLatihan((SESI && SESI.latihan && SESI.latihan.salah) || 0);
    $('#daftar').hidden = false;
  }

  function slotSayap(fnIsi, fnEmas) {
    return WIL_JALUR.map(function (w) { return { kode: w.kode, nama: w.nama, isi: fnIsi(w.kode), emas: fnEmas(w.kode) }; });
  }

  function bukaKoleksi() {
    tutupPanel('koleksi');
    var ada = function (k) { return KOLEKSI.bulu.indexOf(k) >= 0; };
    var emas = function (k) { return KOLEKSI.emas.indexOf(k) >= 0; };
    var n = WIL_JALUR.filter(function (w) { return ada(w.kode); }).length;
    var ne = WIL_JALUR.filter(function (w) { return emas(w.kode); }).length;
    $('#koleksiSub').textContent = 'Selama bermain, kamu sudah mengumpulkan ' + n + ' dari ' + WIL_JALUR.length + ' bulu' + (ne ? ', termasuk ' + ne + ' bulu emas.' : '.');
    $('#koleksiSayap').innerHTML = Sayap.svg(slotSayap(ada, emas), { label: 'Koleksi bulu Garuda' });
    $('#koleksiDaftar').innerHTML = WIL_JALUR.map(function (w) {
      return '<li><span>' + (window.PETA_DATA.ikon[w.kode] || '') + ' ' + esc(w.nama) + '</span><span>' +
        (emas(w.kode) ? 'Bulu emas' : ada(w.kode) ? 'Bulu' : '—') + '</span></li>';
    }).join('');
    $('#koleksi').hidden = false;
  }

  // ============================================================
  // SELESAI & LAYAR AKHIR
  // ============================================================
  async function konfirmasiSelesai() {
    var ok = await modal({
      judul: 'Akhiri ekspedisi?',
      isi: 'Skormu (' + angka(SESI.skor) + ') akan disimpan ke papan skor. Wilayah yang belum tuntas bisa kamu jelajahi di ekspedisi berikutnya.',
      ya: 'Ya, akhiri'
    });
    if (ok) selesaiEkspedisi();
  }

  async function selesaiEkspedisi() {
    tutupPanel();
    if (kuisTerbuka()) tutupKuis();
    memuat(true, 'Menyimpan hasil ekspedisi...');
    var r;
    try {
      r = await API.call('selesai', { sid: SESI.sid });
    } catch (e) {
      memuat(false);
      tanganiGalat(e);
      return;
    }
    memuat(false);
    AKHIR = r;
    tampilAkhir(r);
  }

  function tampilAkhir(r) {
    petunjukPeta('');
    Peta.jeda(true);
    $('#vAkhir').hidden = false;
    var emasSesi = {};
    (r.bulu || []).forEach(function (b) { emasSesi[b.kode] = b; });
    $('#aKicker').textContent = r.semuaTuntas ? 'SAYAP GARUDA LENGKAP' : 'EKSPEDISI SELESAI';
    $('#aJudul').textContent = r.semuaTuntas ? 'Selamat, ' + SISWA.nama + '! Sayap Garuda sudah lengkap.' : 'Hebat, ' + SISWA.nama + '! Ekspedisimu tersimpan.';
    $('#aSayap').innerHTML = Sayap.svg(slotSayap(function (k) { return !!emasSesi[k]; }, function (k) { return emasSesi[k] && emasSesi[k].emas; }), { label: 'Bulu yang didapat di ekspedisi ini' });
    $('#aStat').innerHTML =
      '<div><b>' + r.benar + '/' + r.total + '</b><small>jawaban benar</small></div>' +
      '<div><b>' + r.akurasi + '%</b><small>akurasi</small></div>' +
      '<div><b>' + (r.bulu || []).length + '/' + r.jumlahWilayah + '</b><small>bulu</small></div>';
    var pesan = 'Pangkatmu: <b>' + esc(r.pangkat) + '</b>.';
    if (r.peringkatKelas) pesan += ' Kamu peringkat ' + r.peringkatKelas + (r.jumlahKelas ? ' dari ' + r.jumlahKelas : '') + ' di kelasmu.';
    if (r.tugas) pesan += r.tugas.tuntas ? ' Tugas <b>' + esc(r.tugas.judul) + '</b> sudah kamu selesaikan!' : ' Masih ada wilayah tugas yang belum tuntas.';
    else if (!r.semuaTuntas) pesan += ' Tuntaskan semua wilayah untuk mendapatkan piagam.';
    if (r.tugas && r.tugas.tuntas && !r.semuaTuntas) $('#aKicker').textContent = 'TUGAS SELESAI';
    $('#aPesan').innerHTML = pesan;
    var mode = r.papanMode || 'semua';
    $('#aPapanWadah').hidden = mode === 'sembunyi';
    $('#aPapanJudul').textContent = mode === 'lima' ? '5 besar di kelasmu' : 'Papan skor kelasmu';
    $('#aPapan').innerHTML = barisPapan(r.papanKelas, false, SISWA.nama) || '<li class="kosong">Belum ada skor di kelasmu.</li>';
    renderKemajuan(r.kemajuan || []);
    aturTombolLatihan((r.latihan && r.latihan.salah) || 0);
    $('#aPiagam').hidden = !r.piagam;
    var el = $('#aSkor'), t0 = performance.now();
    (function f(t) {
      var u = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - u, 3);
      el.textContent = angka(Math.round(r.skor * e));
      if (u < 1) requestAnimationFrame(f);
    })(t0);
    if (r.semuaTuntas) { Suara.menang(); konfeti(); }
    if (sarang()) Suara.bacakan((r.semuaTuntas ? 'Selamat! Sayap Garuda sudah lengkap! ' : 'Hebat! ') + 'Skormu ' + r.skor + '. Pangkatmu ' + r.pangkat + '.');
    $('#aLagi').focus({ preventScroll: true });
  }

  /** Grafik kemajuan diri: akurasi beberapa ekspedisi terakhir, dibandingkan dengan diri sendiri. */
  function renderKemajuan(km) {
    var w = $('#aKemajuanWadah');
    w.hidden = !km.length;
    if (!km.length) return;
    var arr = km.slice(-6);
    $('#aKemajuan').innerHTML = '<div class="grafik-kemajuan" role="img" aria-label="Akurasi ' + arr.length + ' ekspedisi terakhir">' + arr.map(function (x, i) {
      var d = new Date(x.t), ini = i === arr.length - 1;
      return '<div' + (ini ? ' class="ini"' : '') + '><b>' + x.ak + '%</b><i style="height:' + Math.max(4, x.ak) + '%"></i><span>' + (ini ? 'ini' : d.getDate() + ' ' + BLN[d.getMonth()]) + '</span></div>';
    }).join('') + '</div>';
    var teks;
    if (arr.length < 2) teks = 'Ini ekspedisi pertamamu yang tercatat. Main lagi untuk melihat kemajuanmu!';
    else {
      var naik = arr[arr.length - 1].ak - arr[arr.length - 2].ak;
      teks = naik > 0 ? 'Akurasimu naik ' + naik + ' poin dibanding ekspedisi sebelumnya. Keren!' :
        naik === 0 ? 'Akurasimu sama dengan ekspedisi sebelumnya. Pertahankan!' :
        'Akurasimu turun ' + (-naik) + ' poin. Tidak apa-apa, coba latihan soal yang salah ya.';
    }
    $('#aKemajuanTeks').textContent = teks;
  }

  function konfeti() {
    var k = $('#konfeti');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var warna = ['#C9973A', '#F2C94C', '#F08A4B', '#5A9E5A', '#5BA8E6', '#FBF3E4', '#B83A2E'];
    var html = '';
    for (var i = 0; i < 90; i++) {
      html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + warna[i % warna.length] +
        ';animation-duration:' + (2.4 + Math.random() * 2.2).toFixed(2) + 's;animation-delay:' + (Math.random() * 0.8).toFixed(2) + 's"></i>';
    }
    k.innerHTML = html;
    setTimeout(function () { k.innerHTML = ''; }, 6000);
  }

  async function bukaPiagam() {
    if (!AKHIR || !AKHIR.piagam) return;
    var p = Object.assign({}, AKHIR.piagam, { jalurNama: namaJalur(SISWA.jalur) });
    var emasSesi = {};
    (AKHIR.bulu || []).forEach(function (b) { emasSesi[b.kode] = b; });
    $('#dlgPiagam').hidden = false;
    await Piagam.gambar($('#kanvasPiagam'), p, slotSayap(function () { return true; }, function (k) { return emasSesi[k] && emasSesi[k].emas; }));
  }

  // ============================================================
  // KELUAR & GALAT
  // ============================================================
  function keluar() {
    hapusLokal();
    tutupTunggu();
    LATIHAN = null;
    PERTAMA_MULAI = true;
    $('#kuis').classList.remove('latihan');
    $('#hTugas').hidden = true;
    Suara.diam();
    API.token = null;
    SISWA = null; SESI = null; Q = null; AKHIR = null; CHAT_W = null; WIL_AKTIF = null;
    tutupPanel();
    $('#kuis').hidden = true;
    $('#vAkhir').hidden = true;
    $('#dlgPiagam').hidden = true;
    $('#hud').hidden = true;
    petunjukPeta('');
    var b = document.body;
    b.classList.remove('tampil-main', 'jalur-sarang', 'jalur-sayap', 'jalur-angkasa');
    b.classList.add('tampil-masuk');
    $('#vMasuk').hidden = false;
    $('#iKelas').value = '';
    resetLangkah('lKode');
    Peta.setAktif(null);
    Peta.setStatus({});
    Peta.setTerang(0, 'fajar');
    Peta.jeda(false);
    if (BOOT) {
      Peta.atur(BOOT.wilayah.filter(function (w) { return w.jalur.indexOf('angkasa') >= 0; }));
      var aktif = $('#tabJalur button[aria-selected="true"]');
      muatPapan(aktif ? aktif.dataset.j : 'angkasa');
    }
  }

  function tanganiGalat(e) {
    if (e.code === 'TOKEN') { keluar(); toast('Sesimu berakhir. Silakan masuk lagi.', true); return; }
    if (e.code === 'SESI') {
      toast('Ekspedisi sebelumnya sudah ditutup. Menyiapkan ekspedisi baru...', true);
      if (kuisTerbuka()) tutupKuis();
      masukPermainan(true);
      return;
    }
    toast(e.message, true);
  }

  // ============================================================
  // PENGATURAN TAMPILAN
  // ============================================================
  function aturTombolSuara() {
    var b = $('#bSuara');
    b.innerHTML = Suara.aktif ? IK.suara : IK.bisu;
    b.classList.toggle('mati', !Suara.aktif);
    b.title = b.ariaLabel = Suara.aktif ? 'Matikan suara' : 'Nyalakan suara';
    b.setAttribute('aria-label', b.title);
  }

  function aturTombolRingan() {
    var b = $('#bRingan');
    var ringan = Peta.mode === '2d';
    b.classList.toggle('nyala', ringan);
    b.title = ringan ? 'Peta ringan aktif. Ketuk untuk peta 3D' : 'Peta 3D aktif. Ketuk untuk peta ringan';
    b.setAttribute('aria-label', b.title);
  }

  function petaLambat() {
    var pref = null;
    try { pref = localStorage.getItem('egc_ringan'); } catch (e) { }
    if (pref === '0') return;
    Peta.setRingan(true);
    aturTombolRingan();
    toast('Peta diubah ke mode ringan supaya lebih lancar. Ubah lewat tombol peta di atas.', false, 5000);
  }

  // ============================================================
  // EVENT
  // ============================================================
  function pasangEvent() {
    $('#iKelas').addEventListener('change', pilihKelas);
    $('#bKode').addEventListener('click', function () {
      var kode = $('#iKode').value.trim();
      if (kode.length < 3) { tampilGalatMasuk('Tulis kode kelas dari gurumu.'); return; }
      muatNama(kode);
    });
    $('#iKode').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#bKode').click(); } });
    $('#iPin').addEventListener('input', function () {
      this.value = this.value.replace(/\D/g, '').slice(0, 4);
      if (this.value.length === 4) kirimMasuk();
    });
    $('#fMasuk').addEventListener('submit', kirimMasuk);
    $('#bGantiNama').addEventListener('click', function () {
      PILIH.siswa = null;
      $('#lSandi').hidden = true;
      $('#lNama').hidden = false;
      tampilGalatMasuk('');
    });
    $('#tabJalur').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) muatPapan(b.dataset.j);
    });

    $('#bGaruda').addEventListener('click', function () { bukaChat(); });
    $('#bDaftar').addEventListener('click', bukaDaftar);
    $('#bKoleksi').addEventListener('click', bukaKoleksi);
    $('#bSuara').addEventListener('click', function () { Suara.setAktif(!Suara.aktif); aturTombolSuara(); if (Suara.aktif) Suara.tik(); });
    $('#bRingan').addEventListener('click', function () {
      var keRingan = Peta.mode === '3d';
      Peta.setRingan(keRingan);
      try { localStorage.setItem('egc_ringan', keRingan ? '1' : '0'); } catch (e) { }
      if (!keRingan && Peta.mode !== '3d') toast('Peta 3D tidak didukung perangkat ini.', true);
      aturTombolRingan();
      if (SESI) perbaruiStatus();
    });
    $('#bSelesai').addEventListener('click', konfirmasiSelesai);

    $$('[data-tutup]').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#' + b.dataset.tutup).hidden = true;
        Suara.diam();
        if (b.dataset.tutup === 'kartuWilayah') Peta.setAktif(null);
      });
    });
    $('#kwMulai').addEventListener('click', function () { if (WIL_AKTIF) mulaiWilayah(WIL_AKTIF); });
    $('#kwTanya').addEventListener('click', function () { bukaChat(WIL_AKTIF); });
    $('#kwDengar').addEventListener('click', function () { var w = WIL[WIL_AKTIF]; if (w) Suara.bacakan(w.nama + '. ' + w.fakta); });

    $('#qTutup').addEventListener('click', function () { if (Q && Q.latihan) selesaiLatihan(); else tutupKuis(true); });
    $('#tCoba').addEventListener('click', function () { masukPermainan(false); });
    $('#tKeluar').addEventListener('click', keluar);
    $('#aLatihan').addEventListener('click', mulaiLatihan);
    $('#dLatihan').addEventListener('click', mulaiLatihan);
    $('#qLanjut').addEventListener('click', lanjut);
    $('#qPetunjuk').addEventListener('click', mintaPetunjuk);
    $('#qDengar').addEventListener('click', function () {
      if (!Q) return;
      var s = Q.soal[Q.idx];
      var h = Q.sudah[s.id];
      Suara.bacakan(h ? h.pembahasan : teksBacaan(s), { lambat: sarang(), url: h ? '' : s.audio });
    });

    $('#chatForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('#chatInput').value.trim();
      if (v.length < 3) return;
      $('#chatInput').value = '';
      tanya(v, null);
    });

    $('#aLagi').addEventListener('click', function () { $('#vAkhir').hidden = true; AKHIR = null; masukPermainan(true); });
    $('#aKeluar').addEventListener('click', keluar);
    $('#aPiagam').addEventListener('click', bukaPiagam);
    $('#pUnduh').addEventListener('click', function () {
      Piagam.unduh($('#kanvasPiagam'), 'piagam-garuda-cilik-' + String(SISWA.nama).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png');
    });
    $('#pCetak').addEventListener('click', function () {
      if (!Piagam.cetak($('#kanvasPiagam'))) toast('Izinkan jendela pop-up untuk mencetak, atau unduh gambarnya.', true);
    });

    window.addEventListener('resize', ukurHud);
    document.addEventListener('keydown', function (e) {
      if (!$('#modal').hidden) { if (e.key === 'Escape') $('#mTidak').click(); return; }
      if (e.key === 'Escape') {
        if (!$('#dlgPiagam').hidden) { $('#dlgPiagam').hidden = true; return; }
        if (kuisTerbuka()) { if (Q && Q.latihan) selesaiLatihan(); else tutupKuis(true); return; }
        tutupPanel();
        return;
      }
      if (kuisTerbuka() && Q && !['INPUT', 'TEXTAREA'].includes((e.target.tagName || ''))) {
        var map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        var i = map[String(e.key).toLowerCase()];
        if (i !== undefined && !Q.kunci) {
          var b = $$('#qOpsi button')[i];
          if (b && !b.disabled) b.click();
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
