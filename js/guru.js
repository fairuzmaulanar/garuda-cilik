/* Ekspedisi Garuda Cilik — Panel guru & admin. */
(function () {
  'use strict';

  // ============================================================
  // UTILITAS
  // ============================================================
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function angka(n) { return n === null || n === undefined ? '—' : Number(n).toLocaleString('id-ID'); }
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tgl(ms) { if (!ms) return '—'; var d = new Date(ms); return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear(); }
  function tglJam(ms) { if (!ms) return '—'; var d = new Date(ms); return tgl(ms) + ' ' + String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); }
  var toastT;
  function toast(msg, galat) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast on' + (galat ? ' galat' : '');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.className = 'toast'; }, galat ? 5000 : 3000);
  }
  var AVATAR = ['🐯', '🐘', '🦧', '🐢', '🦅', '🐬', '🦜', '🐟', '🦋', '🐱', '🐰', '🐼'];
  var IKON_MENU = { dashboard: '◎', sekarang: '◉', tugas: '✓', siswa: '☺', soal: '❖', wilayah: '⌖', hasil: '☰', analitik: '▤', log: '✎', akun: '⚙', guru: '♟', atur: '⚒', uji: '⚡', arsip: '▣' };
  var MENU = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'sekarang', label: 'Kelas sekarang', kelas: true },
    { id: 'tugas', label: 'Tugas', kelas: true },
    { id: 'siswa', label: 'Siswa', kelas: true },
    { id: 'soal', label: 'Bank soal' },
    { id: 'wilayah', label: 'Atur kelas', kelas: true },
    { id: 'hasil', label: 'Nilai & hasil', kelas: true },
    { id: 'analitik', label: 'Analitik', kelas: true },
    { id: 'log', label: 'Log Garuda Cilik' },
    { id: 'akun', label: 'Akun saya' },
    { id: 'guru', label: 'Guru & kelas', admin: true },
    { id: 'atur', label: 'Pengaturan', admin: true },
    { id: 'uji', label: 'Uji beban', admin: true },
    { id: 'arsip', label: 'Arsip & data', admin: true }
  ];

  var G = { guru: null, boot: null, kelas: [], kelasId: null, halaman: 'dashboard', soal: null, materi: null, tick: null, filterHasil: null };
  var WAKTU_TAMBAHAN = [{ v: 1, t: 'Normal' }, { v: 1.5, t: '1,5× lebih lama' }, { v: 2, t: '2× lebih lama' }, { v: 0, t: 'Tanpa batas waktu' }];
  function namaWaktu(v) { var x = WAKTU_TAMBAHAN.filter(function (w) { return w.v === Number(v); })[0]; return x ? x.t : 'Normal'; }
  function hariIni(tambahHari) { var d = new Date(); d.setDate(d.getDate() + (tambahHari || 0)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function keTanggal(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function awalHari(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 0, 0, 0).getTime(); }
  function akhirHari(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 23, 59, 59).getTime(); }
  async function daftarMateri(segar) {
    if (!G.materi || segar) G.materi = (await muat('materiDaftar', {})).materi;
    return G.materi;
  }
  function namaMateri(id) { var m = (G.materi || []).filter(function (x) { return x.id === id; })[0]; return m ? m.nama : id; }
  var KUNCI = 'egc_guru_v1';

  function simpanSesi() { try { localStorage.setItem(KUNCI, JSON.stringify({ token: API.token, guru: G.guru, exp: Date.now() + 7.8 * 3600000 })); } catch (e) { } }
  function muatSesi() { try { var s = JSON.parse(localStorage.getItem(KUNCI) || 'null'); if (s && s.exp > Date.now()) return s; } catch (e) { } return null; }

  async function muat(aksi, data) {
    try {
      return await API.call(aksi, data || {});
    } catch (e) {
      if (e.code === 'TOKEN') { keluar(); toast('Sesi berakhir. Silakan masuk lagi.', true); }
      throw e;
    }
  }

  function jalur(kode) { return (G.boot.jalur || []).filter(function (j) { return j.kode === kode; })[0] || { kode: kode, nama: kode, jmlPilihan: 4 }; }
  function wilayah(kode) { return (G.boot.wilayah || []).filter(function (w) { return w.kode === kode; })[0] || { kode: kode, nama: kode, jalur: [] }; }
  function kelasIni() { return G.kelas.filter(function (k) { return k.id === G.kelasId; })[0]; }
  function chipJalur(k) { return '<span class="chip ' + esc(k) + '">' + esc(jalur(k).nama.replace('Jalur ', '')) + '</span>'; }

  // ============================================================
  // MODAL & UNDUH
  // ============================================================
  function bukaModal(judul, html) {
    $('#gModalJudul').textContent = judul;
    $('#gModalIsi').innerHTML = html;
    $('#gModal').hidden = false;
    var f = $('#gModalIsi input, #gModalIsi select, #gModalIsi textarea');
    if (f) setTimeout(function () { f.focus(); }, 30);
    return $('#gModalIsi');
  }
  function tutupModal() {
    $('#gModal').hidden = true;
    $('#gModalIsi').innerHTML = '';
    if (G.segarSoal) { G.segarSoal = false; if (G.halaman === 'soal') HAL.soal($('#gIsi')); }
  }
  function konfirmasi(judul, isi, ya) {
    return new Promise(function (selesai) {
      var m = bukaModal(judul, '<p>' + esc(isi) + '</p><div class="aksi"><button type="button" class="tombol sekunder" data-x="0">Batal</button><button type="button" class="tombol utama" data-x="1">' + esc(ya || 'Ya') + '</button></div>');
      $$('[data-x]', m).forEach(function (b) { b.onclick = function () { tutupModal(); selesai(b.dataset.x === '1'); }; });
    });
  }
  function unduhCsv(nama, kepala, baris) {
    var sel = function (v) { v = String(v === undefined || v === null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var isi = '﻿' + [kepala].concat(baris).map(function (r) { return r.map(sel).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([isi], { type: 'text/csv;charset=utf-8' }));
    a.download = nama;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function tombolSibuk(b, teks) {
    var lama = b.textContent;
    b.disabled = true;
    b.textContent = teks || 'Memproses...';
    return function () { b.disabled = false; b.textContent = lama; };
  }
  function bacaTabel(teks) {
    var baris = String(teks || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    if (!baris.length) return [];
    var pemisah = baris[0].indexOf('\t') >= 0 ? '\t' : baris[0].indexOf(';') >= 0 ? ';' : ',';
    return baris.map(function (l) { return l.split(pemisah).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); });
  }

  // ============================================================
  // MASUK
  // ============================================================
  async function init() {
    pasangEvent();
    if (!API.siap()) { $('#gGalat').textContent = 'Alamat server belum diisi di js/config.js.'; return; }
    try {
      G.boot = await API.call('boot');
      $('#gSekolah').textContent = G.boot.sekolah + (G.boot.tahun ? ' · ' + G.boot.tahun : '');
    } catch (e) { $('#gGalat').textContent = e.message; return; }
    var s = muatSesi();
    if (s) {
      API.token = s.token;
      G.guru = s.guru;
      try {
        var r = await muat('ringkasan');
        G.kelas = r.kelas;
        tampilApp();
      } catch (e) { /* kembali ke layar masuk */ }
    }
  }

  async function masuk(e) {
    e.preventDefault();
    var selesai = tombolSibuk($('#gMasuk'), 'Memeriksa...');
    $('#gGalat').textContent = '';
    try {
      var r = await API.call('guruMasuk', { email: $('#gEmail').value.trim(), sandi: $('#gSandi').value }, { token: '' });
      API.token = r.token;
      G.guru = r.guru;
      G.boot = r.boot;
      G.kelas = r.kelas;
      simpanSesi();
      $('#gSandi').value = '';
      tampilApp();
    } catch (err) {
      $('#gGalat').textContent = err.message;
    } finally { selesai(); }
  }

  function keluar() {
    try { localStorage.removeItem(KUNCI); } catch (e) { }
    API.token = null;
    G.guru = null;
    $('#vApp').hidden = true;
    $('#vMasukGuru').hidden = false;
    tutupModal();
  }

  function adminkah() { return G.guru && G.guru.peran === 'admin'; }

  function tampilApp() {
    $('#vMasukGuru').hidden = true;
    $('#vApp').hidden = false;
    $('#gNamaSekolah').textContent = G.boot.sekolah;
    $('#gNama').textContent = G.guru.nama;
    $('#gPeran').textContent = (adminkah() ? 'Admin' : 'Guru') + ' · ' + G.guru.email;
    var html = '', grupAdmin = false;
    MENU.forEach(function (m) {
      if (m.admin && !adminkah()) return;
      if (m.admin && !grupAdmin) { html += '<div class="judul-grup">ADMIN</div>'; grupAdmin = true; }
      html += '<button type="button" data-h="' + m.id + '"><span aria-hidden="true">' + IKON_MENU[m.id] + '</span>' + esc(m.label) + '</button>';
    });
    $('#gMenu').innerHTML = html;
    var simpan = null;
    try { simpan = localStorage.getItem('egc_guru_kelas'); } catch (e) { }
    isiPilihKelas(simpan);
    buka(G.halaman || 'dashboard');
  }

  function isiPilihKelas(pilih) {
    var sel = $('#gKelas');
    sel.innerHTML = G.kelas.map(function (k) {
      return '<option value="' + esc(k.id) + '">Kelas ' + esc(k.nama) + ' · ' + esc(jalur(k.jalur).nama.replace('Jalur ', '')) + '</option>';
    }).join('');
    var ada = G.kelas.some(function (k) { return k.id === pilih; });
    G.kelasId = ada ? pilih : (G.kelas[0] && G.kelas[0].id) || null;
    if (G.kelasId) sel.value = G.kelasId;
  }

  async function segarkanKelas() {
    var r = await muat('ringkasan');
    G.kelas = r.kelas;
    isiPilihKelas(G.kelasId);
    return r;
  }

  function buka(id) {
    if (G.tick) { clearInterval(G.tick); G.tick = null; }
    document.body.classList.remove('proyektor');
    var m = MENU.filter(function (x) { return x.id === id; })[0] || MENU[0];
    if (m.admin && !adminkah()) m = MENU[0];
    G.halaman = m.id;
    $$('#gMenu button').forEach(function (b) { if (b.dataset.h === m.id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#gJudul').textContent = m.label;
    $('#gPilihKelasWadah').hidden = !(m.kelas && G.kelas.length);
    $('#vApp').classList.remove('menu-buka');
    var isi = $('#gIsi');
    if (m.kelas && !G.kelas.length) {
      isi.innerHTML = '<div class="g-kartu g-kosong">Anda belum memegang kelas. Minta admin menambahkan kelas untuk Anda di menu Guru &amp; kelas.</div>';
      return;
    }
    isi.innerHTML = '<div class="g-kosong">Memuat...</div>';
    HAL[m.id](isi).catch(function (e) { isi.innerHTML = '<div class="g-kartu g-kosong">' + esc(e.message) + '</div>'; });
  }

  // ============================================================
  // HALAMAN
  // ============================================================
  var HAL = {};

  // ---------- DASHBOARD ----------
  HAL.dashboard = async function (isi) {
    var r = await segarkanKelas();
    if (!r.kelas.length) {
      isi.innerHTML = '<div class="g-kartu g-kosong">Belum ada kelas untuk Anda. ' + (adminkah() ? 'Tambahkan kelas di menu Guru &amp; kelas.' : 'Minta admin menambahkan kelas untuk Anda.') + '</div>';
      return;
    }
    isi.innerHTML = '<div class="g-grid">' + r.kelas.map(function (k) {
      var maks = Math.max(1, k.jumlahSiswa);
      var bar = k.wilayah.map(function (w) {
        var p = Math.round(100 * w.tuntas / maks);
        return '<div class="bar-w" title="' + esc(w.nama + ': ' + w.tuntas + ' siswa tuntas') + '"><span>' + esc(w.nama) + '</span><i><b style="width:' + p + '%"></b></i><em>' + w.tuntas + '</em></div>';
      }).join('');
      return '<section class="g-kartu"><div class="g-baris-alat" style="margin:0"><h2 style="margin:0">Kelas ' + esc(k.nama) + '</h2>' + chipJalur(k.jalur) +
        (k.statusMain === 'tunggu' ? '<span class="chip draf">menunggu aba-aba</span>' : '') + '<span class="spasi"></span>' +
        '<span>Kode: <span class="kode-masuk">' + esc(k.kodeMasuk) + '</span></span></div>' +
        '<div class="g-angka"><div><b>' + k.jumlahSiswa + '</b><small>siswa</small></div><div><b>' + k.aktifMingguIni + '</b><small>aktif minggu ini</small></div>' +
        '<div><b>' + (k.akurasi === null ? '—' : k.akurasi + '%') + '</b><small>akurasi rata-rata</small></div></div>' +
        '<h3>Siswa yang menuntaskan tiap wilayah</h3><div class="bar-wadah">' + bar + '</div>' +
        '<div class="aksi" style="margin-top:14px"><button type="button" class="tombol utama g-tombol-kecil" data-ke="sekarang" data-k="' + esc(k.id) + '">Kelas sekarang</button>' +
        '<button type="button" class="tombol sekunder g-tombol-kecil" data-ke="hasil" data-k="' + esc(k.id) + '">Nilai</button>' +
        '<button type="button" class="tombol sekunder g-tombol-kecil" data-ke="siswa" data-k="' + esc(k.id) + '">Kelola siswa</button></div></section>';
    }).join('') + '</div>' +
      '<style>.bar-wadah{display:grid;gap:6px}.bar-w{display:grid;grid-template-columns:150px 1fr 28px;gap:8px;align-items:center;font-size:13px}' +
      '.bar-w span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bar-w i{height:10px;background:#EEF0F5;border-radius:99px;overflow:hidden;display:block}' +
      '.bar-w b{display:block;height:100%;background:var(--hijau);border-radius:99px}.bar-w em{font-style:normal;font-family:var(--f-mono);text-align:right}</style>';
    $$('[data-ke]', isi).forEach(function (b) {
      b.onclick = function () { pilihKelas(b.dataset.k); buka(b.dataset.ke); };
    });
  };

  function pilihKelas(id) {
    G.kelasId = id;
    $('#gKelas').value = id;
    try { localStorage.setItem('egc_guru_kelas', id); } catch (e) { }
  }

  // ---------- SISWA ----------
  function teksSandi(kt) {
    if (kt.tipe !== 'gambar') return '<div class="ks-sandi">PIN ' + esc(kt.sandi) + '</div>';
    var gb = G.boot.sandiGambar;
    var idx = String(kt.sandi).split('-').map(Number);
    return '<div class="ks-gambar">' + idx.map(function (i) { return gb[i].emoji; }).join(' ') + '<small>' + idx.map(function (i) { return gb[i].nama; }).join(', ') + '</small></div>';
  }

  function tampilKartu(kartu, judul) {
    var html = '<div class="g-kartu-siswa-grid">' + kartu.map(function (kt) {
      return '<div class="g-kartu-siswa"><div class="ks-atas"><span class="ks-av">' + esc(kt.avatar) + '</span><div><b>' + esc(kt.nama) + '</b>' +
        '<small>Kelas ' + esc(kt.kelas) + (kt.jalur !== 'sarang' ? ' · kode kelas ' + esc(kt.kodeKelas) : '') + '</small></div></div>' + teksSandi(kt) +
        '<small style="margin-top:6px">Ekspedisi Garuda Cilik · ' + esc(G.boot.sekolah) + '</small></div>';
    }).join('') + '</div>';
    var m = bukaModal(judul || 'Kartu masuk siswa', '<p class="ket">Sandi hanya ditampilkan sekarang. Cetak atau catat sebelum menutup jendela ini.</p>' + html +
      '<div class="aksi"><button type="button" class="tombol utama" id="bCetakKartu">Cetak kartu</button></div>');
    $('#bCetakKartu', m).onclick = function () {
      $('#gCetak').innerHTML = html;
      document.body.classList.add('mencetak');
      setTimeout(function () { window.print(); document.body.classList.remove('mencetak'); }, 50);
    };
  }

  HAL.siswa = async function (isi) {
    var k = kelasIni();
    var d = await muat('siswaDaftar', { kelasId: G.kelasId });
    var gb = k.jalur === 'sarang';
    isi.innerHTML = '<div class="g-kartu"><p class="ket">Siswa kelas ' + esc(k.nama) + ' masuk dengan ' + (gb ? '<b>sandi 3 gambar</b> (tanpa kode kelas).' : 'kode kelas <span class="kode-masuk">' + esc(k.kodeMasuk) + '</span> dan <b>PIN 4 angka</b>.') +
      ' Sandi disimpan teracak, jadi sandi lama tidak bisa dilihat lagi. Untuk mencetak kartu, buat sandi baru.</p>' +
      '<div class="g-baris-alat" style="margin:0"><button type="button" class="tombol utama g-tombol-kecil" id="bTambah">+ Tambah siswa</button>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" id="bImpor">Impor dari spreadsheet</button><span class="spasi"></span>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" id="bResetSemua">Buat sandi baru & cetak kartu semua</button></div></div>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Nama</th><th>NIS</th><th>Bulu</th><th>Akomodasi</th><th>Status</th><th></th></tr></thead><tbody>' +
      (d.siswa.length ? d.siswa.map(function (s) {
        var ako = (s.waktuTambahan !== 1 ? '<span class="chip ako">⏱ ' + esc(namaWaktu(s.waktuTambahan)) + '</span> ' : '') + (s.bacakan ? '<span class="chip ako">🔊 dibacakan</span>' : '');
        return '<tr><td>' + esc(s.avatar) + ' ' + esc(s.nama) + '</td><td>' + esc(s.nis || '—') + '</td><td>' + s.bulu + (s.emas ? ' (' + s.emas + ' emas)' : '') + '</td>' +
          '<td>' + (ako || '<span class="g-redup">—</span>') + '</td>' +
          '<td>' + (s.terkunci ? '<span class="chip merah">terkunci</span>' : '<span class="chip aktif">aktif</span>') + '</td>' +
          '<td class="aksi-sel">' + (s.terkunci ? '<button type="button" data-a="buka" data-id="' + esc(s.id) + '">Buka kunci</button>' : '') +
          '<button type="button" data-a="edit" data-id="' + esc(s.id) + '">Edit</button><button type="button" data-a="reset" data-id="' + esc(s.id) + '">Sandi baru</button>' +
          '<button type="button" data-a="hapus" data-id="' + esc(s.id) + '">Nonaktifkan</button></td></tr>';
      }).join('') : '<tr><td colspan="6" class="g-kosong">Belum ada siswa. Tambahkan satu per satu atau impor dari spreadsheet.</td></tr>') +
      '</tbody></table></div>';

    $('#bTambah', isi).onclick = function () { formSiswa(null); };
    $('#bImpor', isi).onclick = imporSiswa;
    $('#bResetSemua', isi).onclick = async function () {
      if (!d.siswa.length) return;
      if (!await konfirmasi('Buat sandi baru?', 'Semua ' + d.siswa.length + ' siswa kelas ' + k.nama + ' akan mendapat sandi baru. Sandi lama tidak berlaku lagi.', 'Buat sandi baru')) return;
      try {
        var r = await muat('siswaResetSandi', { ids: d.siswa.map(function (s) { return s.id; }) });
        tampilKartu(r.kartu, 'Kartu masuk kelas ' + k.nama);
      } catch (e) { toast(e.message, true); }
    };
    $$('[data-a]', isi).forEach(function (b) {
      b.onclick = async function () {
        var s = d.siswa.filter(function (x) { return x.id === b.dataset.id; })[0];
        try {
          if (b.dataset.a === 'edit') return formSiswa(s);
          if (b.dataset.a === 'buka') { await muat('siswaBuka', { id: s.id }); toast('Akun ' + s.nama + ' dibuka.'); return buka('siswa'); }
          if (b.dataset.a === 'reset') {
            if (!await konfirmasi('Sandi baru untuk ' + s.nama + '?', 'Sandi lama tidak berlaku lagi.', 'Buat sandi baru')) return;
            var r = await muat('siswaResetSandi', { ids: [s.id] });
            return tampilKartu(r.kartu, 'Kartu masuk ' + s.nama);
          }
          if (b.dataset.a === 'hapus') {
            if (!await konfirmasi('Nonaktifkan ' + s.nama + '?', 'Siswa tidak bisa masuk dan tidak tampil di papan skor. Riwayat hasilnya tetap tersimpan.', 'Nonaktifkan')) return;
            await muat('siswaNonaktif', { id: s.id });
            toast(s.nama + ' dinonaktifkan.');
            buka('siswa');
          }
        } catch (e) { toast(e.message, true); }
      };
    });
  };

  function formSiswa(s) {
    var m = bukaModal(s ? 'Edit siswa' : 'Tambah siswa',
      '<form class="g-form" id="fSiswa"><div class="dua"><div><label for="sNama">Nama panggilan</label><input id="sNama" maxlength="60" required value="' + esc(s ? s.nama : '') + '"></div>' +
      '<div><label for="sNis">NIS (opsional)</label><input id="sNis" maxlength="30" value="' + esc(s ? s.nis : '') + '"></div></div>' +
      '<div><label>Avatar</label><div class="g-baris-alat" id="sAv" style="margin:0">' + AVATAR.map(function (a) {
        return '<label class="g-centang" style="font-size:24px"><input type="radio" name="av" value="' + a + '"' + ((s ? s.avatar : AVATAR[0]) === a ? ' checked' : '') + '>' + a + '</label>';
      }).join('') + '</div></div>' +
      '<fieldset class="g-ako"><legend>Akomodasi belajar (opsional)</legend><p class="bantuan">Untuk siswa yang lambat membaca atau berkebutuhan khusus. Hanya terlihat oleh guru.</p>' +
      '<div class="dua"><div><label for="sWaktu">Waktu menjawab</label><select id="sWaktu">' + WAKTU_TAMBAHAN.map(function (w) {
        return '<option value="' + w.v + '"' + ((s ? Number(s.waktuTambahan) : 1) === w.v ? ' selected' : '') + '>' + esc(w.t) + '</option>';
      }).join('') + '</select></div><div style="display:flex;align-items:flex-end"><label class="g-centang"><input type="checkbox" id="sBaca"' + (s && s.bacakan ? ' checked' : '') + '>Soal selalu dibacakan</label></div></div></fieldset>' +
      '<div class="aksi"><button type="submit" class="tombol utama">' + (s ? 'Simpan' : 'Tambah & buat sandi') + '</button></div></form>');
    $('#fSiswa', m).onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        var av = $('input[name=av]:checked', m);
        var r = await muat('siswaSimpan', { id: s ? s.id : '', kelasId: G.kelasId, nama: $('#sNama').value, nis: $('#sNis').value, avatar: av ? av.value : '',
          waktuTambahan: Number($('#sWaktu').value), bacakan: $('#sBaca').checked });
        tutupModal();
        if (r.kartu) tampilKartu(r.kartu, 'Kartu masuk ' + r.siswa.nama);
        else toast('Data siswa disimpan.');
        if (G.halaman === 'siswa') HAL.siswa($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  function imporSiswa() {
    var m = bukaModal('Impor siswa',
      '<form class="g-form" id="fImporS"><p class="ket">Salin dua kolom dari Google Sheets atau Excel: <b>Nama</b> dan <b>NIS</b> (NIS boleh kosong), satu siswa per baris, lalu tempel di bawah. Maksimal 200 siswa sekali impor.</p>' +
      '<textarea class="tsv" id="iSiswaTsv" placeholder="Nama&#9;NIS&#10;Ani&#9;1001&#10;Budi&#9;1002"></textarea>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Impor & buat sandi</button></div></form>');
    $('#fImporS', m).onsubmit = async function (e) {
      e.preventDefault();
      var tabel = bacaTabel($('#iSiswaTsv').value);
      if (tabel.length && /nama/i.test(tabel[0][0])) tabel.shift();
      if (!tabel.length) { toast('Tempel daftar nama dulu.', true); return; }
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        var r = await muat('siswaImpor', { kelasId: G.kelasId, rows: tabel.map(function (b) { return { nama: b[0], nis: b[1] || '' }; }) });
        tutupModal();
        if (r.galat.length) toast(r.galat.length + ' baris dilewati karena nama kosong atau terlalu pendek.', true);
        if (r.kartu.length) tampilKartu(r.kartu, r.disimpan + ' siswa ditambahkan');
        HAL.siswa($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  // ---------- BANK SOAL ----------
  var FILTER = { jalur: '', wilayah: '', status: '', cari: '', materi: '' };

  function jalurBoleh() {
    if (adminkah()) return G.boot.jalur.map(function (j) { return j.kode; });
    var s = {};
    G.kelas.forEach(function (k) { s[k.jalur] = 1; });
    return Object.keys(s);
  }

  HAL.soal = async function (isi) {
    var hasil = await Promise.all([muat('soalDaftar', {}), daftarMateri(true)]);
    var d = hasil[0];
    G.soal = d.soal;
    var jb = jalurBoleh();
    if (!FILTER.jalur && jb.length === 1) FILTER.jalur = jb[0];
    isi.innerHTML = '<div class="g-kartu"><div class="g-baris-alat" style="margin:0">' +
      '<button type="button" class="tombol utama g-tombol-kecil" id="bSoalBaru">+ Tambah soal</button>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" id="bSoalAI">Buat dengan AI</button>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" id="bSoalImpor">Impor dari spreadsheet</button><span class="spasi"></span>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" id="bMateri">Daftar materi</button></div></div>' +
      '<div class="g-baris-alat"><select id="fJalur"><option value="">Semua jalur</option>' + jb.map(function (j) { return '<option value="' + j + '">' + esc(jalur(j).nama) + '</option>'; }).join('') + '</select>' +
      '<select id="fWil"><option value="">Semua wilayah</option></select>' +
      '<select id="fMateri"><option value="">Semua materi</option>' + G.materi.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.nama) + '</option>'; }).join('') + '</select>' +
      '<select id="fStatus"><option value="">Semua status</option><option value="aktif">Aktif</option><option value="draf">Draf</option><option value="arsip">Arsip</option></select>' +
      '<input id="fCari" type="text" placeholder="Cari pertanyaan..."><span class="spasi"></span><span id="fJumlah" class="g-kecil"></span></div>' +
      '<div class="g-baris-alat" id="aksiMassal" hidden><b id="jmlPilih"></b><button type="button" class="tombol sekunder g-tombol-kecil" data-st="aktif">Aktifkan</button>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" data-st="draf">Jadikan draf</button><button type="button" class="tombol sekunder g-tombol-kecil" data-st="arsip">Arsipkan</button></div>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th><input type="checkbox" id="pilihSemua" aria-label="Pilih semua"></th><th>Wilayah</th><th>Jalur</th><th>Materi</th><th>Pertanyaan</th><th>Kunci</th><th>Status</th><th>Sumber</th><th></th></tr></thead><tbody id="tSoal"></tbody></table></div>';
    $('#fJalur').value = FILTER.jalur;
    $('#fMateri').value = FILTER.materi;
    $('#fStatus').value = FILTER.status;
    $('#fCari').value = FILTER.cari;
    function isiWil() {
      var ws = G.boot.wilayah.filter(function (w) { return !FILTER.jalur || w.jalur.indexOf(FILTER.jalur) >= 0; });
      $('#fWil').innerHTML = '<option value="">Semua wilayah</option>' + ws.map(function (w) { return '<option value="' + w.kode + '">' + esc(w.nama) + '</option>'; }).join('');
      if (ws.some(function (w) { return w.kode === FILTER.wilayah; })) $('#fWil').value = FILTER.wilayah; else FILTER.wilayah = '';
    }
    isiWil();
    function render() {
      var cari = FILTER.cari.toLowerCase();
      var arr = G.soal.filter(function (s) {
        return (!FILTER.jalur || s.jalur === FILTER.jalur) && (!FILTER.wilayah || s.wilayah === FILTER.wilayah) &&
          (!FILTER.materi || s.materi === FILTER.materi) &&
          (!FILTER.status || s.status === FILTER.status) && (!cari || s.pertanyaan.toLowerCase().indexOf(cari) >= 0);
      });
      $('#fJumlah').textContent = arr.length + ' soal';
      $('#tSoal').innerHTML = arr.length ? arr.map(function (s) {
        return '<tr><td><input type="checkbox" class="pilih" value="' + esc(s.id) + '" aria-label="Pilih soal"></td><td>' + esc(wilayah(s.wilayah).nama) + '</td><td>' + chipJalur(s.jalur) +
          (s.tingkat.length ? ' <span class="chip">kls ' + s.tingkat.join(',') + '</span>' : '') + '</td><td><small>' + esc(namaMateri(s.materi)) + '</small></td>' +
          '<td class="potong">' + esc(s.pertanyaan) + '</td><td>' + esc(s.kunci.toUpperCase()) + '. ' + esc(s.opsi[s.kunci]) + '</td>' +
          '<td><span class="chip ' + esc(s.status) + '">' + esc(s.status) + '</span></td><td>' + esc(s.sumber) + '</td>' +
          '<td class="aksi-sel"><button type="button" data-edit="' + esc(s.id) + '">Edit</button></td></tr>';
      }).join('') : '<tr><td colspan="9" class="g-kosong">Tidak ada soal yang cocok.</td></tr>';
      $$('[data-edit]', isi).forEach(function (b) { b.onclick = function () { formSoal(G.soal.filter(function (s) { return s.id === b.dataset.edit; })[0]); }; });
      $$('.pilih', isi).forEach(function (c) { c.onchange = perbaruiMassal; });
      $('#pilihSemua').checked = false;
      perbaruiMassal();
    }
    function perbaruiMassal() {
      var n = $$('.pilih:checked', isi).length;
      $('#aksiMassal').hidden = !n;
      $('#jmlPilih').textContent = n + ' dipilih';
    }
    $('#fJalur').onchange = function () { FILTER.jalur = this.value; isiWil(); render(); };
    $('#fWil').onchange = function () { FILTER.wilayah = this.value; render(); };
    $('#fMateri').onchange = function () { FILTER.materi = this.value; render(); };
    $('#bMateri').onclick = kelolaMateri;
    $('#fStatus').onchange = function () { FILTER.status = this.value; render(); };
    $('#fCari').oninput = function () { FILTER.cari = this.value; render(); };
    $('#pilihSemua').onchange = function () { var v = this.checked; $$('.pilih', isi).forEach(function (c) { c.checked = v; }); perbaruiMassal(); };
    $$('[data-st]', isi).forEach(function (b) {
      b.onclick = async function () {
        var ids = $$('.pilih:checked', isi).map(function (c) { return c.value; });
        var selesai = tombolSibuk(b);
        try {
          var r = await muat('soalStatus', { ids: ids, status: b.dataset.st });
          toast(r.diubah + ' soal diubah menjadi ' + b.dataset.st + '.');
          HAL.soal(isi);
        } catch (e) { toast(e.message, true); selesai(); }
      };
    });
    $('#bSoalBaru').onclick = function () { formSoal(null); };
    $('#bSoalAI').onclick = buatSoalAI;
    $('#bSoalImpor').onclick = imporSoal;
    render();
  };

  // ---------- MEDIA: gambar & rekaman suara ----------
  var MEDIA = {};
  function adalahMedia(s) { return /^media:/.test(String(s || '')); }
  async function ambilMedia(refs) {
    var perlu = refs.filter(function (r) { return adalahMedia(r) && !MEDIA[r]; });
    if (!perlu.length) return;
    var d = await muat('mediaAmbil', { ids: perlu });
    Object.keys(d.media).forEach(function (id) { if (d.media[id]) MEDIA['media:' + id] = d.media[id]; });
  }
  function pratinjau(nilai) {
    nilai = String(nilai || '');
    if (!nilai) return '';
    if (adalahMedia(nilai)) return MEDIA[nilai] ? '<img src="' + esc(MEDIA[nilai]) + '" alt="">' : '<span class="emoji">🖼</span>';
    if (/^(https?:|data:image)/.test(nilai)) return '<img src="' + esc(nilai) + '" alt="">';
    return '<span class="emoji">' + esc(nilai) + '</span>';
  }
  function bacaBerkas(file) {
    return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = gagal; r.readAsDataURL(file); });
  }
  /** Kecilkan gambar di browser (maks. sisi `maks` px) sampai di bawah ±45 KB. */
  async function kecilkanGambar(file, maks) {
    var url = await bacaBerkas(file);
    var img = await new Promise(function (ok, gagal) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { gagal(new Error('Berkas ini bukan gambar yang bisa dibaca.')); }; i.src = url; });
    var skala = Math.min(1, maks / Math.max(img.width, img.height));
    for (var putaran = 0; putaran < 6; putaran++) {
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * skala));
      c.height = Math.max(1, Math.round(img.height * skala));
      var x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      for (var q = 0.82; q >= 0.5; q -= 0.08) {
        var d = c.toDataURL('image/webp', q);
        if (d.indexOf('data:image/webp') !== 0) d = c.toDataURL('image/jpeg', q);
        if (d.length < 60000) return { dataUrl: d, mime: d.slice(5, d.indexOf(';')) };
      }
      skala *= 0.75;
    }
    throw new Error('Gambar terlalu rumit untuk dikecilkan. Pilih gambar lain.');
  }
  async function unggahGambar(file, maks) {
    var h = await kecilkanGambar(file, maks);
    var r = await muat('mediaUnggah', { mime: h.mime, data: h.dataUrl });
    MEDIA[r.ref] = h.dataUrl;
    return r.ref;
  }
  async function unggahSuara(blob) {
    if (blob.size > 70000) throw new Error('Rekaman terlalu panjang (' + Math.round(blob.size / 1024) + ' KB). Rekam maksimal sekitar 20 detik.');
    var dataUrl = await bacaBerkas(blob);
    var mime = (blob.type || 'audio/webm').split(';')[0];
    var r = await muat('mediaUnggah', { mime: mime, data: dataUrl });
    MEDIA[r.ref] = dataUrl.replace(/^data:[^;,]*/, 'data:' + mime);
    return r.ref;
  }
  /** Perekam suara sederhana: maksimal 20 detik, bitrate rendah supaya kecil. */
  function perekam(tombol, status, selesai) {
    var rec = null, potong = [], waktu = null, mulai = 0;
    function henti() { if (rec && rec.state !== 'inactive') rec.stop(); }
    tombol.onclick = async function () {
      if (rec && rec.state === 'recording') { henti(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Perangkat ini belum bisa merekam suara. Pakai tombol Unggah berkas suara.', true); return; }
      var aliran;
      try { aliran = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { toast('Izin mikrofon ditolak. Izinkan mikrofon di browser lalu coba lagi.', true); return; }
      var jenis = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].filter(function (m) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m); })[0];
      try { rec = new MediaRecorder(aliran, jenis ? { mimeType: jenis, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }); }
      catch (e) { rec = new MediaRecorder(aliran); }
      potong = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) potong.push(e.data); };
      rec.onstop = async function () {
        clearInterval(waktu);
        aliran.getTracks().forEach(function (tr) { tr.stop(); });
        tombol.textContent = '🎙 Rekam ulang';
        var blob = new Blob(potong, { type: (rec.mimeType || jenis || 'audio/webm').split(';')[0] });
        status.textContent = 'Mengunggah rekaman...';
        try { selesai(await unggahSuara(blob)); status.textContent = 'Rekaman tersimpan (' + Math.round(blob.size / 1024) + ' KB).'; }
        catch (e) { status.textContent = e.message; toast(e.message, true); }
      };
      rec.start();
      mulai = Date.now();
      tombol.textContent = '■ Berhenti';
      waktu = setInterval(function () {
        var dtk = Math.round((Date.now() - mulai) / 1000);
        status.textContent = 'Merekam... ' + dtk + ' / 20 detik';
        if (dtk >= 20) henti();
      }, 250);
    };
  }

  function formSoal(s) {
    var jb = jalurBoleh();
    var j0 = s ? s.jalur : (FILTER.jalur || jb[0]);
    var huruf = ['a', 'b', 'c', 'd'];
    var m = bukaModal(s ? 'Edit soal' : 'Tambah soal',
      '<form class="g-form" id="fSoal"><div class="tiga">' +
      '<div><label for="qJalur">Jalur</label><select id="qJalur">' + jb.map(function (j) { return '<option value="' + j + '">' + esc(jalur(j).nama) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="qWil">Wilayah</label><select id="qWil"></select></div>' +
      '<div><label for="qMat">Materi</label><select id="qMat">' + G.materi.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></div></div>' +
      '<div><label>Untuk kelas</label><div class="g-tingkat-daftar" id="qTingkat"></div><p class="bantuan">Centang semua bila soal cocok untuk semua kelas di jalur ini.</p></div>' +
      '<div><label for="qTanya">Pertanyaan</label><textarea id="qTanya" maxlength="300" required></textarea></div>' +
      '<div><label>Pilihan jawaban</label><p class="bantuan" id="qBantuOpsi"></p>' + huruf.map(function (h) {
        return '<div class="g-opsi-baris" data-h="' + h + '" style="margin-top:6px"><input type="radio" name="kunci" value="' + h + '" aria-label="Jawaban benar ' + h.toUpperCase() + '">' +
          '<input id="qO' + h + '" maxlength="120" placeholder="Pilihan ' + h.toUpperCase() + '"><input id="qG' + h + '" maxlength="300" placeholder="Emoji / URL" aria-label="Gambar pilihan ' + h.toUpperCase() + '">' +
          '<label class="g-unggah" title="Unggah gambar"><input type="file" accept="image/*" data-g="qG' + h + '" data-maks="320" hidden>🖼</label><span class="g-pratinjau" id="pvqG' + h + '"></span></div>';
      }).join('') + '<p class="bantuan">Tandai bulatan di kiri untuk jawaban yang benar. Gambar: ketik emoji (misalnya 🐘), tempel alamat gambar, atau tekan 🖼 untuk mengunggah foto (otomatis dikecilkan).</p></div>' +
      '<div><label for="qBahas">Pembahasan</label><textarea id="qBahas" maxlength="400" required></textarea></div>' +
      '<div class="dua"><div><label for="qNarasi">Teks bacaan (opsional)</label><input id="qNarasi" maxlength="400" placeholder="Kosongkan agar soal dan pilihan dibacakan"></div>' +
      '<div><label for="qGambar">Gambar soal (opsional)</label><div class="g-opsi-baris g-tanpa-radio"><input id="qGambar" maxlength="300" placeholder="Emoji atau URL gambar">' +
      '<label class="g-unggah" title="Unggah gambar"><input type="file" accept="image/*" data-g="qGambar" data-maks="560" hidden>🖼</label><span class="g-pratinjau" id="pvqGambar"></span></div></div></div>' +
      '<div class="g-rekam"><label>Rekaman suara guru (opsional)</label><p class="bantuan">Diputar menggantikan suara komputer saat soal dibacakan. Cocok untuk kelas 1–2.</p>' +
      '<input type="hidden" id="qAudio"><div class="g-baris-alat" style="margin:6px 0 0"><button type="button" class="tombol sekunder g-tombol-kecil" id="qRekam">🎙 Rekam</button>' +
      '<label class="tombol sekunder g-tombol-kecil g-unggah-suara">Unggah berkas suara<input type="file" accept="audio/*" id="qAudioBerkas" hidden></label>' +
      '<button type="button" class="tombol sekunder g-tombol-kecil" id="qPutar" hidden>▶ Putar</button><button type="button" class="tautan" id="qHapusAudio" hidden>Hapus</button>' +
      '<span class="g-kecil-kiri" id="qAudioStatus"></span></div></div>' +
      '<div class="dua"><div><label for="qStatus">Status</label><select id="qStatus"><option value="aktif">Aktif (muncul di game)</option><option value="draf">Draf</option><option value="arsip">Arsip</option></select></div><div></div></div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan soal</button></div></form>');
    function aturJalur() {
      var j = jalur($('#qJalur').value);
      var ws = G.boot.wilayah.filter(function (w) { return w.jalur.indexOf(j.kode) >= 0; });
      var lama = $('#qWil').value || (s && s.wilayah) || FILTER.wilayah;
      $('#qWil').innerHTML = ws.map(function (w) { return '<option value="' + w.kode + '">' + esc(w.nama) + '</option>'; }).join('');
      if (ws.some(function (w) { return w.kode === lama; })) $('#qWil').value = lama;
      $$('.g-opsi-baris[data-h]', m).forEach(function (r, i) { r.hidden = i >= j.jmlPilihan; });
      $('#qBantuOpsi').textContent = j.nama + ' memakai ' + j.jmlPilihan + ' pilihan' + (j.kode === 'sarang' ? ' dan setiap pilihan wajib bergambar.' : '.');
      var tk = s && s.jalur === j.kode && s.tingkat.length ? s.tingkat : [];
      var html = '';
      for (var n = j.kelasMin; n <= j.kelasMax; n++) html += '<label class="g-centang"><input type="checkbox" value="' + n + '"' + (!tk.length || tk.indexOf(n) >= 0 ? ' checked' : '') + '>Kelas ' + n + '</label>';
      $('#qTingkat').innerHTML = html;
    }
    function segarPratinjau(id) { var el = $('#pv' + id); if (el) el.innerHTML = pratinjau($('#' + id).value); }
    function aturAudio() {
      var ada = !!$('#qAudio').value;
      $('#qPutar').hidden = !ada;
      $('#qHapusAudio').hidden = !ada;
      if (!ada) $('#qAudioStatus').textContent = 'Belum ada rekaman.';
    }
    $('#qJalur').value = j0;
    $('#qJalur').onchange = aturJalur;
    aturJalur();
    if (s) {
      $('#qMat').value = s.materi || 'umum';
      $('#qTanya').value = s.pertanyaan;
      huruf.forEach(function (h) { $('#qO' + h).value = s.opsi[h] || ''; $('#qG' + h).value = s.gambar[h] || ''; });
      var r = $('input[name=kunci][value="' + s.kunci + '"]', m);
      if (r) r.checked = true;
      $('#qBahas').value = s.pembahasan;
      $('#qNarasi').value = s.narasi || '';
      $('#qGambar').value = s.gambarSoal || '';
      $('#qAudio').value = s.audio || '';
      $('#qStatus').value = s.status;
      if (s.audio) $('#qAudioStatus').textContent = 'Ada rekaman tersimpan.';
    }
    var idGambar = huruf.map(function (h) { return 'qG' + h; }).concat(['qGambar']);
    idGambar.forEach(function (id) { $('#' + id).addEventListener('input', function () { segarPratinjau(id); }); });
    ambilMedia(idGambar.map(function (id) { return $('#' + id).value; }).concat([$('#qAudio').value])).then(function () { idGambar.forEach(segarPratinjau); }).catch(function () { });
    aturAudio();
    $$('input[type=file][data-g]', m).forEach(function (f) {
      f.onchange = async function () {
        if (!f.files[0]) return;
        var tujuan = f.dataset.g, pv = $('#pv' + tujuan);
        pv.innerHTML = '<span class="g-redup">…</span>';
        try { $('#' + tujuan).value = await unggahGambar(f.files[0], Number(f.dataset.maks)); segarPratinjau(tujuan); }
        catch (e) { toast(e.message, true); segarPratinjau(tujuan); }
        f.value = '';
      };
    });
    perekam($('#qRekam'), $('#qAudioStatus'), function (ref) { $('#qAudio').value = ref; aturAudio(); });
    $('#qAudioBerkas').onchange = async function () {
      var f = this.files[0];
      if (!f) return;
      $('#qAudioStatus').textContent = 'Mengunggah...';
      try { $('#qAudio').value = await unggahSuara(f); $('#qAudioStatus').textContent = 'Berkas suara tersimpan.'; aturAudio(); }
      catch (e) { $('#qAudioStatus').textContent = e.message; toast(e.message, true); }
      this.value = '';
    };
    $('#qPutar').onclick = async function () {
      var ref = $('#qAudio').value;
      try { await ambilMedia([ref]); new Audio(adalahMedia(ref) ? MEDIA[ref] : ref).play().catch(function () { toast('Browser ini tidak bisa memutar format rekaman tersebut.', true); }); } catch (e) { toast(e.message, true); }
    };
    $('#qHapusAudio').onclick = function () { $('#qAudio').value = ''; aturAudio(); };
    $('#fSoal', m).onsubmit = async function (e) {
      e.preventDefault();
      var k = $('input[name=kunci]:checked', m);
      var data = {
        id: s ? s.id : '', jalur: $('#qJalur').value, wilayah: $('#qWil').value, materi: $('#qMat').value,
        tingkat: $$('#qTingkat input:checked', m).map(function (c) { return Number(c.value); }),
        pertanyaan: $('#qTanya').value, narasi: $('#qNarasi').value, pembahasan: $('#qBahas').value,
        gambarSoal: $('#qGambar').value, audio: $('#qAudio').value, status: $('#qStatus').value, kunci: k ? k.value : '', opsi: {}, gambar: {}
      };
      if (!data.tingkat.length) { toast('Centang minimal satu kelas.', true); return; }
      huruf.forEach(function (h) { data.opsi[h] = $('#qO' + h).value; data.gambar[h] = $('#qG' + h).value; });
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        await muat('soalSimpan', data);
        tutupModal();
        toast('Soal disimpan.');
        HAL.soal($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  // ---------- MATERI ----------
  var KATEGORI_MATERI = [['satwa', 'Flora & fauna'], ['alam', 'Alam'], ['geografi', 'Peta & letak'], ['budaya', 'Budaya'], ['kuliner', 'Makanan'], ['sejarah', 'Sejarah'], ['ekonomi', 'Kekayaan alam & pekerjaan'], ['umum', 'Umum']];
  async function kelolaMateri() {
    var daftar = await daftarMateri(true);
    var m = bukaModal('Daftar materi',
      '<p class="ket">Materi dipakai untuk mengelompokkan soal, membuat tugas, dan menghitung nilai per materi. Samakan dengan bab atau tujuan pembelajaran di kelas Anda.</p>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Materi</th><th class="angka">Sarang</th><th class="angka">Sayap</th><th class="angka">Angkasa</th><th></th></tr></thead><tbody>' +
      daftar.map(function (x) {
        return '<tr><td><b>' + esc(x.nama) + '</b>' + (x.tujuan ? '<br><small class="g-redup">' + esc(x.tujuan) + '</small>' : '') + '</td>' +
          ['sarang', 'sayap', 'angkasa'].map(function (j) { return '<td class="angka">' + (x.soal[j] || 0) + '</td>'; }).join('') +
          '<td class="aksi-sel"><button type="button" data-m="' + esc(x.id) + '">Edit</button></td></tr>';
      }).join('') + '</tbody></table></div><p class="bantuan">Angka = jumlah soal aktif per jalur.</p>' +
      '<form class="g-form" id="fMateri" style="margin-top:14px"><h3 id="mJudulForm" style="margin:0">Tambah materi</h3><input type="hidden" id="mId">' +
      '<div class="dua"><div><label for="mNama">Nama materi</label><input id="mNama" maxlength="80" required placeholder="Contoh: Bab 4 Indahnya Keragaman"></div>' +
      '<div><label for="mKat">Jenis</label><select id="mKat">' + KATEGORI_MATERI.map(function (k) { return '<option value="' + k[0] + '">' + esc(k[1]) + '</option>'; }).join('') + '</select></div></div>' +
      '<div><label for="mTujuan">Tujuan pembelajaran (opsional)</label><textarea id="mTujuan" maxlength="300" placeholder="Contoh: Peserta didik dapat menyebutkan makanan khas tiga daerah."></textarea></div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan materi</button></div></form>');
    $$('[data-m]', m).forEach(function (b) {
      b.onclick = function () {
        var x = daftar.filter(function (y) { return y.id === b.dataset.m; })[0];
        $('#mId').value = x.id; $('#mNama').value = x.nama; $('#mKat').value = x.kategori; $('#mTujuan').value = x.tujuan;
        $('#mJudulForm').textContent = 'Edit materi';
        $('#mNama').focus();
      };
    });
    $('#fMateri', m).onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        await muat('materiSimpan', { id: $('#mId').value, nama: $('#mNama').value, kategori: $('#mKat').value, tujuan: $('#mTujuan').value });
        toast('Materi disimpan.');
        kelolaMateri();
        G.segarSoal = true;
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  function buatSoalAI() {
    var jb = jalurBoleh();
    var m = bukaModal('Buat draf soal dengan AI',
      '<form class="g-form" id="fAI"><p class="ket">Garuda Cilik menyusun draf soal. Semua hasil berstatus <b>draf</b> dan baru muncul di game setelah Anda periksa dan aktifkan.</p>' +
      '<div class="tiga"><div><label for="aJalur">Jalur</label><select id="aJalur">' + jb.map(function (j) { return '<option value="' + j + '">' + esc(jalur(j).nama) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="aWil">Wilayah</label><select id="aWil"></select></div>' +
      '<div><label for="aJml">Jumlah soal</label><input id="aJml" type="number" min="1" max="10" value="5"></div></div>' +
      '<div class="dua"><div><label for="aMat">Materi</label><select id="aMat"><option value="">Campuran</option>' + (G.materi || []).map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="aTk">Untuk kelas</label><select id="aTk"></select></div></div>' +
      '<div><label for="aTopik">Topik (opsional)</label><input id="aTopik" maxlength="120" placeholder="Contoh: rumah adat dan tarian"></div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Buat draf</button></div><div id="aHasil"></div></form>');
    function isiWil() {
      var j = $('#aJalur').value, jj = jalur(j);
      $('#aWil').innerHTML = G.boot.wilayah.filter(function (w) { return w.jalur.indexOf(j) >= 0; }).map(function (w) { return '<option value="' + w.kode + '">' + esc(w.nama) + '</option>'; }).join('');
      var o = '<option value="">Semua kelas di jalur ini</option>';
      for (var n = jj.kelasMin; n <= jj.kelasMax; n++) o += '<option value="' + n + '">Kelas ' + n + '</option>';
      $('#aTk').innerHTML = o;
    }
    if (FILTER.jalur) $('#aJalur').value = FILTER.jalur;
    $('#aJalur').onchange = isiWil;
    isiWil();
    $('#fAI', m).onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', m), 'Garuda Cilik menyusun soal...');
      try {
        var r = await muat('aiBuatSoal', { jalur: $('#aJalur').value, wilayah: $('#aWil').value, jumlah: $('#aJml').value, topik: $('#aTopik').value, materi: $('#aMat').value, tingkat: $('#aTk').value });
        $('#aHasil').innerHTML = '<div class="g-ok">' + r.dibuat + ' draf soal dibuat:</div><ol>' + r.soal.map(function (s) {
          return '<li>' + esc(s.pertanyaan) + ' <small>(kunci: ' + esc(s.opsi[s.kunci]) + ')</small></li>';
        }).join('') + '</ol><p class="ket">Periksa faktanya, lalu aktifkan di daftar soal (saring status Draf).</p>';
        FILTER.status = 'draf';
        G.segarSoal = true;
      } catch (err) { $('#aHasil').innerHTML = '<div class="g-galat-daftar">' + esc(err.message) + '</div>'; }
      finally { selesai(); }
    };
  }

  var KOLOM_IMPOR = ['wilayah', 'jalur', 'materi', 'tingkat', 'pertanyaan', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'kunci', 'pembahasan', 'gambar_a', 'gambar_b', 'gambar_c', 'gambar_d', 'status'];

  function imporSoal() {
    var m = bukaModal('Impor soal dari spreadsheet',
      '<form class="g-form" id="fImpor"><p class="ket">Baris pertama wajib berisi nama kolom: <code>' + KOLOM_IMPOR.join(', ') + '</code>. Kolom gambar dan status boleh kosong (status bawaan: draf). ' +
      'Isi kolom wilayah dengan kode: ' + G.boot.wilayah.map(function (w) { return '<code>' + w.kode + '</code>'; }).join(', ') + '. Kolom jalur: <code>sarang</code>, <code>sayap</code>, atau <code>angkasa</code>. ' +
      'Kolom materi: ' + (G.materi || []).map(function (x) { return '<code>' + esc(x.id) + '</code>'; }).join(', ') + ' (atau nama materinya). Kolom tingkat: angka kelas, kosongkan bila untuk semua kelas di jalur itu.</p>' +
      '<div class="g-baris-alat" style="margin:0"><button type="button" class="tombol sekunder g-tombol-kecil" id="bTemplat">Unduh templat</button></div>' +
      '<textarea class="tsv" id="iTsv" placeholder="Salin dari Google Sheets lalu tempel di sini"></textarea>' +
      '<div id="hImpor"></div><div class="aksi"><button type="button" class="tombol sekunder" id="bCek">Periksa</button><button type="submit" class="tombol utama" id="bSimpanImpor" disabled>Simpan</button></div></form>');
    $('#bTemplat', m).onclick = function () {
      unduhCsv('templat-soal-garuda-cilik.csv', KOLOM_IMPOR, [['bali', 'sayap', 'budaya', '4', 'Tarian Bali yang diiringi seruan "cak" adalah tari ...', 'Kecak', 'Saman', 'Piring', 'Jaipong', 'a', 'Tari Kecak dibawakan puluhan penari pria.', '', '', '', '', 'draf']]);
    };
    var baris = [];
    function urai() {
      var t = bacaTabel($('#iTsv').value);
      if (t.length < 2) return [];
      var kepala = t[0].map(function (h) { return h.toLowerCase().replace(/\s+/g, '_'); });
      return t.slice(1).map(function (b) { var o = {}; kepala.forEach(function (h, i) { o[h] = b[i] || ''; }); return o; });
    }
    $('#iTsv', m).oninput = function () { $('#bSimpanImpor').disabled = true; };
    $('#bCek', m).onclick = async function () {
      baris = urai();
      if (!baris.length) { $('#hImpor').innerHTML = '<div class="g-galat-daftar">Tempel minimal satu baris judul kolom dan satu baris soal.</div>'; return; }
      var selesai = tombolSibuk(this);
      try {
        var r = await muat('soalImpor', { rows: baris, cekSaja: true });
        $('#hImpor').innerHTML = '<div class="g-ok">' + r.valid + ' soal siap disimpan.</div>' + (r.galat.length ? '<div class="g-galat-daftar"><b>' + r.galat.length + ' baris bermasalah (akan dilewati):</b><br>' +
          r.galat.map(function (g) { return 'Baris ' + g.baris + ': ' + esc(g.pesan); }).join('<br>') + '</div>' : '');
        $('#bSimpanImpor').disabled = !r.valid;
      } catch (e) { toast(e.message, true); } finally { selesai(); }
    };
    $('#fImpor', m).onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('#bSimpanImpor'));
      try {
        var r = await muat('soalImpor', { rows: baris });
        tutupModal();
        toast(r.disimpan + ' soal diimpor.');
        HAL.soal($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  // ---------- ATUR KELAS: wilayah & papan skor ----------
  HAL.wilayah = async function (isi) {
    var k = kelasIni();
    var ws = G.boot.wilayah.filter(function (w) { return w.jalur.indexOf(k.jalur) >= 0; });
    var terbuka = (k.terbuka && k.terbuka.length) ? k.terbuka : ws.map(function (w) { return w.kode; });
    var papan = k.papan || 'semua';
    var PILIHAN = [
      ['semua', 'Tampilkan semua', 'Siswa melihat peringkatnya di kelas dan papan skor lengkap.'],
      ['lima', 'Hanya 5 besar', 'Hanya lima teratas yang tampil. Siswa lain tidak diberi tahu peringkatnya; mereka melihat grafik kemajuan dirinya.'],
      ['sembunyi', 'Sembunyikan', 'Tidak ada papan skor dan peringkat. Siswa hanya membandingkan dengan hasilnya sendiri. Kelas ini juga tidak ikut papan skor sekolah.']
    ];
    isi.innerHTML = '<section class="g-kartu"><h2>Wilayah yang boleh dijelajahi</h2><p class="ket">Wilayah yang tidak dicentang tampil terkunci di peta siswa kelas ' + esc(k.nama) + '. Cocok untuk membuka wilayah bertahap. Bila sedang ada <b>tugas</b>, wilayah mengikuti tugas.</p>' +
      '<div class="g-wilayah-daftar">' + ws.map(function (w) {
        return '<label><input type="checkbox" value="' + w.kode + '"' + (terbuka.indexOf(w.kode) >= 0 ? ' checked' : '') + '><span><b>' + esc(w.nama) + '</b><br><small>' + esc(w.ikon) + '</small></span></label>';
      }).join('') + '</div>' +
      '<div class="aksi"><button type="button" class="tombol sekunder g-tombol-kecil" id="wSemua">Centang semua</button><button type="button" class="tombol sekunder g-tombol-kecil" id="wKosong">Kosongkan</button>' +
      '<span class="spasi" style="flex:1"></span><button type="button" class="tombol utama" id="wSimpan">Simpan wilayah</button></div></section>' +
      '<section class="g-kartu"><h2>Papan skor kelas</h2><p class="ket">Papan skor bisa memotivasi, tetapi juga bisa membuat siswa yang sedang kesulitan minder. Pilih yang paling cocok untuk kelas ini.</p>' +
      '<div class="g-pilihan-papan">' + PILIHAN.map(function (p) {
        return '<label><input type="radio" name="papan" value="' + p[0] + '"' + (papan === p[0] ? ' checked' : '') + '><span><b>' + esc(p[1]) + '</b><small>' + esc(p[2]) + '</small></span></label>';
      }).join('') + '</div><div class="aksi"><button type="button" class="tombol utama" id="pSimpanPapan">Simpan papan skor</button></div></section>';
    $('#wSemua').onclick = function () { $$('.g-wilayah-daftar input', isi).forEach(function (c) { c.checked = true; }); };
    $('#wKosong').onclick = function () { $$('.g-wilayah-daftar input', isi).forEach(function (c) { c.checked = false; }); };
    $('#wSimpan').onclick = async function () {
      var pilih = $$('.g-wilayah-daftar input:checked', isi).map(function (c) { return c.value; });
      if (!pilih.length) { toast('Buka minimal satu wilayah.', true); return; }
      var selesai = tombolSibuk(this);
      try {
        await muat('kelasAtur', { kelasId: k.id, terbuka: pilih });
        await segarkanKelas();
        toast('Wilayah kelas ' + k.nama + ' disimpan. Siswa melihat perubahan di ekspedisi berikutnya.');
      } catch (e) { toast(e.message, true); } finally { selesai(); }
    };
    $('#pSimpanPapan').onclick = async function () {
      var v = $('input[name=papan]:checked', isi).value;
      var selesai = tombolSibuk(this);
      try {
        await muat('kelasAtur', { kelasId: k.id, papan: v });
        await segarkanKelas();
        toast('Papan skor kelas ' + k.nama + ': ' + PILIHAN.filter(function (p) { return p[0] === v; })[0][1].toLowerCase() + '.');
      } catch (e) { toast(e.message, true); } finally { selesai(); }
    };
  };

  // ---------- KELAS SEKARANG (pantauan langsung) ----------
  function statusLive(lv, kini, wilNama) {
    if (!lv) return { kunci: 'belum', teks: 'Belum masuk' };
    var umur = kini - (lv.ts || 0), mnt = Math.floor(umur / 60000);
    if (umur > 30 * 60000) return { kunci: 'belum', teks: 'Tidak aktif ' + (mnt < 120 ? mnt + ' mnt' : Math.floor(mnt / 60) + ' jam') };
    if (lv.s === 'tunggu') return { kunci: 'tunggu', teks: 'Menunggu aba-aba' };
    if (lv.s === 'selesai') return { kunci: 'selesai', teks: 'Selesai' };
    if (lv.s === 'latihan') return { kunci: 'main', teks: 'Latihan soal salah' };
    if (lv.s === 'kuis' && umur > 2 * 60000) return { kunci: 'macet', teks: 'Diam ' + mnt + ' mnt di ' + wilNama(lv.w) };
    if (lv.s === 'kuis') return { kunci: 'main', teks: 'Menjawab di ' + wilNama(lv.w) };
    if (umur > 5 * 60000) return { kunci: 'macet', teks: 'Diam ' + mnt + ' mnt di peta' };
    return { kunci: 'main', teks: 'Memilih wilayah di peta' };
  }
  function lalu(ms) { var d = Math.max(0, Math.round(ms / 1000)); return d < 60 ? d + ' dtk lalu' : Math.round(d / 60) + ' mnt lalu'; }

  HAL.sekarang = async function (isi) {
    var k = kelasIni();
    var wilNama = function (kode) { return wilayah(kode).nama; };
    async function segar() {
      var d = await muat('kelasSekarang', { kelasId: k.id });
      if (G.halaman !== 'sekarang' || G.kelasId !== k.id) return;
      render(d);
    }
    function render(d) {
      var hit = { main: 0, macet: 0, tunggu: 0, selesai: 0, belum: 0 };
      var kartu = d.siswa.map(function (s) {
        var st = statusLive(s.live, d.kini, wilNama);
        hit[st.kunci]++;
        var lv = s.live || {};
        var n = lv.n || d.jumlahWilayah, wt = lv.wt || 0;
        return '<div class="g-live ' + st.kunci + '"><div class="gl-atas"><span class="gl-av">' + esc(s.avatar) + '</span><b>' + esc(s.nama) + '</b></div>' +
          '<span class="gl-status">' + esc(st.teks) + '</span>' +
          '<div class="gl-bar" title="' + wt + ' dari ' + n + ' wilayah tuntas"><i style="width:' + Math.round(100 * wt / Math.max(1, n)) + '%"></i></div>' +
          '<div class="gl-angka"><span>' + wt + '/' + n + ' wilayah</span><span class="gl-skor">' + (lv.t ? (lv.b || 0) + '/' + lv.t + ' benar' : '') + '</span></div>' +
          (s.live ? '<small class="gl-waktu">' + lalu(d.kini - lv.ts) + '</small>' : '') + '</div>';
      }).join('');
      var tunggu = d.statusMain === 'tunggu';
      isi.innerHTML = '<section class="g-kartu g-aba ' + (tunggu ? 'tunggu' : 'buka') + '"><div class="g-baris-alat" style="margin:0">' +
        '<div><b>' + (tunggu ? 'Siswa menunggu aba-aba Anda' : 'Permainan terbuka') + '</b><br><small>' + (tunggu ?
          'Siswa yang masuk melihat layar "Tunggu aba-aba". Saat dibuka, mereka masuk bergelombang dalam ±25 detik.' :
          'Siswa langsung bermain begitu masuk.') + (d.tugas ? ' · Tugas aktif: <b>' + esc(d.tugas.judul) + '</b>' : '') + '</small></div><span class="spasi"></span>' +
        '<button type="button" class="tombol ' + (tunggu ? 'utama' : 'sekunder') + ' g-tombol-kecil" id="lsAba">' + (tunggu ? 'Buka permainan sekarang' : 'Minta siswa menunggu') + '</button>' +
        '<button type="button" class="tombol sekunder g-tombol-kecil" id="lsProyektor">' + (document.body.classList.contains('proyektor') ? 'Keluar mode proyektor' : 'Mode proyektor') + '</button></div></section>' +
        '<div class="g-live-ringkas"><span class="main">' + hit.main + ' bermain</span><span class="macet">' + hit.macet + ' perlu dicek</span><span class="tunggu">' + hit.tunggu + ' menunggu</span>' +
        '<span class="selesai">' + hit.selesai + ' selesai</span><span class="belum">' + hit.belum + ' belum masuk</span><span class="spasi"></span><small class="g-redup">Diperbarui otomatis tiap 10 detik</small></div>' +
        (d.siswa.length ? '<div class="g-live-grid">' + kartu + '</div>' : '<div class="g-kartu g-kosong">Belum ada siswa di kelas ini.</div>');
      $('#lsAba').onclick = async function () {
        var selesai = tombolSibuk(this);
        try { await muat('kelasAtur', { kelasId: k.id, statusMain: tunggu ? 'buka' : 'tunggu' }); await segarkanKelas(); await segar(); }
        catch (e) { toast(e.message, true); selesai(); }
      };
      $('#lsProyektor').onclick = function () {
        var on = !document.body.classList.contains('proyektor');
        document.body.classList.toggle('proyektor', on);
        try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { }); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
        this.textContent = on ? 'Keluar mode proyektor' : 'Mode proyektor';
      };
    }
    await segar();
    G.tick = setInterval(function () { if (!document.hidden) segar().catch(function () { }); }, 10000);
  };

  // ---------- TUGAS ----------
  var NAMA_STATUS_TUGAS = { berjalan: 'berjalan', terjadwal: 'terjadwal', selesai: 'lewat tenggat', diakhiri: 'diakhiri' };
  HAL.tugas = async function (isi) {
    var k = kelasIni();
    var hasil = await Promise.all([muat('tugasDaftar', { kelasId: k.id }), daftarMateri()]);
    var d = hasil[0];
    isi.innerHTML = '<div class="g-kartu"><p class="ket">Tugas mengarahkan ekspedisi kelas ' + esc(k.nama) + ' ke materi dan wilayah tertentu sampai tenggat. Selama tugas berjalan, siswa hanya bisa menjelajahi wilayah tugas dan mendapat soal dari materi tugas. Nilainya bisa dilihat terpisah di menu Nilai &amp; hasil.</p>' +
      '<button type="button" class="tombol utama g-tombol-kecil" id="tBaru">+ Buat tugas</button></div>' +
      (d.tugas.length ? '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Tugas</th><th>Materi & wilayah</th><th>Periode</th><th>Status</th><th class="angka">Mengerjakan</th><th class="angka">Tuntas</th><th class="angka">Rata-rata</th><th></th></tr></thead><tbody>' +
        d.tugas.map(function (t) {
          return '<tr><td><b>' + esc(t.judul) + '</b></td><td><small>' + (t.materi.length ? t.materi.map(namaMateri).map(esc).join(', ') : 'Semua materi') + '<br>' +
            (t.wilayah.length ? t.wilayah.map(function (w) { return esc(wilayah(w).nama); }).join(', ') : 'Semua wilayah') + '</small></td>' +
            '<td><small>' + tgl(t.mulai) + ' – ' + tgl(t.tenggat) + '</small></td><td><span class="chip ' + (t.status === 'berjalan' ? 'aktif' : t.status === 'terjadwal' ? 'draf' : 'arsip') + '">' + esc(NAMA_STATUS_TUGAS[t.status]) + '</span></td>' +
            '<td class="angka">' + t.mengerjakan + '/' + t.jumlahSiswa + '</td><td class="angka">' + t.tuntas + '</td><td class="angka">' + (t.rataNilai === null ? '—' : t.rataNilai) + '</td>' +
            '<td class="aksi-sel"><button type="button" data-nilai="' + esc(t.id) + '">Lihat nilai</button><button type="button" data-edit="' + esc(t.id) + '">Edit</button>' +
            (t.aktif && t.status !== 'selesai' ? '<button type="button" data-akhiri="' + esc(t.id) + '">Akhiri</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="g-kartu g-kosong">Belum ada tugas untuk kelas ini.</div>');
    $('#tBaru').onclick = function () { formTugas(null); };
    $$('[data-edit]', isi).forEach(function (b) { b.onclick = function () { formTugas(d.tugas.filter(function (t) { return t.id === b.dataset.edit; })[0]); }; });
    $$('[data-nilai]', isi).forEach(function (b) { b.onclick = function () { G.filterHasil = { tugasId: b.dataset.nilai }; buka('hasil'); }; });
    $$('[data-akhiri]', isi).forEach(function (b) {
      b.onclick = async function () {
        var t = d.tugas.filter(function (x) { return x.id === b.dataset.akhiri; })[0];
        if (!await konfirmasi('Akhiri tugas?', 'Siswa kembali bebas menjelajahi semua wilayah yang dibuka. Nilai tugas tetap tersimpan.', 'Akhiri tugas')) return;
        try {
          await muat('tugasSimpan', { kelasId: k.id, id: t.id, judul: t.judul, materi: t.materi, wilayah: t.wilayah, mulai: t.mulai, tenggat: t.tenggat, aktif: false });
          toast('Tugas diakhiri.');
          HAL.tugas(isi);
        } catch (e) { toast(e.message, true); }
      };
    });
  };

  function formTugas(t) {
    var k = kelasIni();
    var ws = G.boot.wilayah.filter(function (w) { return w.jalur.indexOf(k.jalur) >= 0; });
    var mt = G.materi.filter(function (x) { return x.soal[k.jalur]; });
    var m = bukaModal(t ? 'Edit tugas' : 'Buat tugas untuk kelas ' + k.nama,
      '<form class="g-form" id="fTugas"><div><label for="tJudul">Judul tugas</label><input id="tJudul" maxlength="80" required placeholder="Contoh: Makanan khas daerah (Bab 3)" value="' + esc(t ? t.judul : '') + '"></div>' +
      '<div><label>Materi</label><div class="g-centang-daftar" id="tMateri">' + mt.map(function (x) {
        return '<label class="g-centang"><input type="checkbox" value="' + esc(x.id) + '"' + (t && t.materi.indexOf(x.id) >= 0 ? ' checked' : '') + '>' + esc(x.nama) + ' <small class="g-redup">(' + x.soal[k.jalur] + ' soal)</small></label>';
      }).join('') + '</div><p class="bantuan">Kosongkan untuk semua materi.</p></div>' +
      '<div><label>Wilayah</label><div class="g-centang-daftar" id="tWil">' + ws.map(function (w) {
        return '<label class="g-centang"><input type="checkbox" value="' + w.kode + '"' + (!t || !t.wilayah.length || t.wilayah.indexOf(w.kode) >= 0 ? ' checked' : '') + '>' + esc(w.nama) + '</label>';
      }).join('') + '</div></div>' +
      '<div class="dua"><div><label for="tMulai">Mulai</label><input id="tMulai" type="date" value="' + (t ? keTanggal(t.mulai) : hariIni()) + '"></div>' +
      '<div><label for="tTenggat">Tenggat (sampai akhir hari)</label><input id="tTenggat" type="date" value="' + (t ? keTanggal(t.tenggat) : hariIni(7)) + '"></div></div>' +
      '<div id="tCek" class="g-ok" aria-live="polite">Menghitung soal yang tersedia...</div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">' + (t ? 'Simpan tugas' : 'Mulai tugas') + '</button></div></form>');
    function data() {
      var semuaW = $$('#tWil input', m).length, pilihW = $$('#tWil input:checked', m).map(function (c) { return c.value; });
      return {
        kelasId: k.id, id: t ? t.id : '', judul: $('#tJudul').value,
        materi: $$('#tMateri input:checked', m).map(function (c) { return c.value; }),
        wilayah: pilihW.length === semuaW ? [] : pilihW,
        mulai: awalHari($('#tMulai').value), tenggat: akhirHari($('#tTenggat').value)
      };
    }
    var cekT = null;
    async function cek() {
      var el = $('#tCek');
      if (!el) return;
      var x = data();
      if (!$$('#tWil input:checked', m).length) { el.className = 'g-galat-daftar'; el.textContent = 'Pilih minimal satu wilayah.'; return; }
      x.cekSaja = true;
      try {
        var r = await muat('tugasSimpan', x);
        if (!el.isConnected) return;
        var kurang = r.hitung.filter(function (h) { return h.total && h.total < r.soalPerWilayah; });
        el.className = r.kosong.length ? 'g-galat-daftar' : 'g-ok';
        el.innerHTML = '<b>Soal tersedia per wilayah</b> (untuk kelas ' + esc(k.nama) + ' / seluruh jalur): ' +
          r.hitung.map(function (h) { return esc(h.nama) + ' ' + h.setingkat + '/' + h.total; }).join(' · ') +
          (r.kosong.length ? '<br>Wilayah tanpa soal akan dilewati: ' + r.kosong.map(esc).join(', ') + '.' : '') +
          (kurang.length ? '<br>Beberapa wilayah punya kurang dari ' + r.soalPerWilayah + ' soal, jadi siswa menjawab lebih sedikit di sana.' : '');
      } catch (e) { if (el.isConnected) { el.className = 'g-galat-daftar'; el.textContent = e.message; } }
    }
    $$('#tMateri input, #tWil input', m).forEach(function (c) { c.onchange = function () { clearTimeout(cekT); cekT = setTimeout(cek, 300); }; });
    cek();
    $('#fTugas', m).onsubmit = async function (e) {
      e.preventDefault();
      clearTimeout(cekT);
      var x = data();
      if (t) x.aktif = true;
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        var r = await muat('tugasSimpan', x);
        tutupModal();
        toast(t ? 'Tugas disimpan.' : 'Tugas dimulai. Siswa melihatnya saat memulai ekspedisi.');
        if (r.kosong && r.kosong.length) toast('Wilayah tanpa soal dilewati: ' + r.kosong.join(', '), true);
        HAL.tugas($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  // ---------- NILAI & HASIL ----------
  HAL.hasil = async function (isi) {
    var k = kelasIni();
    var f = G.filterHasil || {};
    G.filterHasil = null;
    var awal = await Promise.all([muat('tugasDaftar', { kelasId: k.id }), daftarMateri()]);
    var tugas = awal[0].tugas;
    isi.innerHTML = '<div class="g-kartu g-filter-nilai"><div class="g-baris-alat" style="margin:0">' +
      '<div><label for="hTugasF">Tugas</label><select id="hTugasF"><option value="">Semua ekspedisi</option>' + tugas.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.judul) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="hMatF">Materi</label><select id="hMatF"><option value="">Semua materi</option>' + G.materi.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="hDari">Dari</label><input type="date" id="hDari"></div><div><label for="hSampai">Sampai</label><input type="date" id="hSampai"></div>' +
      '<div style="align-self:flex-end"><button type="button" class="tombol utama g-tombol-kecil" id="hTerap">Terapkan</button></div></div></div><div id="hIsi"><div class="g-kosong">Memuat...</div></div>';
    if (f.tugasId) $('#hTugasF').value = f.tugasId;
    if (f.materi) $('#hMatF').value = f.materi;
    if (f.dari) $('#hDari').value = keTanggal(f.dari);
    if (f.sampai) $('#hSampai').value = keTanggal(f.sampai);
    async function muatNilai() {
      var q = { kelasId: k.id, tugasId: $('#hTugasF').value, materi: $('#hMatF').value,
        dari: $('#hDari').value ? awalHari($('#hDari').value) : 0, sampai: $('#hSampai').value ? akhirHari($('#hSampai').value) : 0 };
      $('#hIsi').innerHTML = '<div class="g-kosong">Menghitung nilai...</div>';
      try { renderNilai(await muat('hasilDaftar', q), q); } catch (e) { $('#hIsi').innerHTML = '<div class="g-kartu g-kosong">' + esc(e.message) + '</div>'; }
    }
    function renderNilai(d, q) {
      var mats = d.materi.slice(0, 6);
      var r = d.ringkasan;
      var judulFilter = q.tugasId ? 'Tugas: ' + (tugas.filter(function (x) { return x.id === q.tugasId; })[0] || {}).judul : q.materi ? 'Materi: ' + namaMateri(q.materi) : 'Semua ekspedisi';
      var remedial = d.hasil.filter(function (h) { return h.status === 'remedial'; });
      var STATUS = { tuntas: '<span class="chip aktif">tuntas</span>', remedial: '<span class="chip merah">remedial</span>', belum: '<span class="chip arsip">belum</span>' };
      $('#hIsi').innerHTML =
        '<div class="g-ringkas-nilai"><div><b>' + (r.rataRata === null ? '—' : r.rataRata) + '</b><small>rata-rata nilai</small></div>' +
        '<div><b>' + r.tuntas + '</b><small>tuntas (≥ ' + d.batasTuntas + ')</small></div><div class="merah"><b>' + r.remedial + '</b><small>perlu remedial</small></div>' +
        '<div><b>' + r.belum + '</b><small>belum mengerjakan</small></div></div>' +
        '<div class="g-baris-alat"><span class="ket">' + esc(judulFilter) + '. Nilai = persentase jawaban benar. Batas tuntas ' + d.batasTuntas + (adminkah() ? ' (ubah di menu Pengaturan).' : ' (diatur admin).') + ' Klik nama untuk melihat jawaban.</span><span class="spasi"></span>' +
        '<button type="button" class="tombol sekunder g-tombol-kecil" id="hUnduh">Unduh Excel (CSV)</button><button type="button" class="tombol sekunder g-tombol-kecil" id="hCetak">Cetak rekap</button></div>' +
        '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Nama</th><th class="angka">Dijawab</th><th class="angka">Nilai</th><th>Status</th>' +
        mats.map(function (m) { return '<th class="angka" title="' + esc(m.nama) + '">' + esc(m.nama.length > 14 ? m.nama.slice(0, 13) + '…' : m.nama) + '</th>'; }).join('') +
        '<th class="angka">Latihan</th><th class="angka">Skor terbaik</th><th>Terakhir main</th></tr></thead><tbody>' +
        (d.hasil.length ? d.hasil.map(function (h) {
          return '<tr class="klik" data-id="' + esc(h.id) + '"><td>' + esc(h.avatar) + ' ' + esc(h.nama) + '</td><td class="angka">' + h.dijawab + '</td>' +
            '<td class="angka nilai-' + h.status + '">' + (h.nilai === null ? '—' : h.nilai) + '</td><td>' + STATUS[h.status] + '</td>' +
            mats.map(function (m) { var v = h.perMateri[m.id]; return '<td class="angka">' + (v === undefined ? '—' : v) + '</td>'; }).join('') +
            '<td class="angka">' + (h.latihan && h.latihan.n ? h.latihan.n + '×' : '—') + '</td><td class="angka">' + angka(h.skorTerbaik) + '</td><td>' + tgl(h.terakhir) + '</td></tr>';
        }).join('') : '<tr><td colspan="' + (7 + mats.length) + '" class="g-kosong">Belum ada siswa.</td></tr>') + '</tbody></table></div>' +
        (d.materi.length > 6 ? '<p class="bantuan">Kolom materi menampilkan 6 materi pertama. Pilih satu materi di saringan untuk melihat yang lain.</p>' : '') +
        '<section class="g-kartu" style="margin-top:18px"><h2>Perlu remedial (' + remedial.length + ')</h2>' +
        (remedial.length ? '<p class="ket">Siswa dengan nilai di bawah ' + d.batasTuntas + '. Soal yang mereka jawab salah otomatis masuk ke <b>Latihan soal yang salah</b> di game, tanpa poin.</p><div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Nama</th><th class="angka">Nilai</th><th>Materi terlemah</th><th class="angka">Soal salah tersisa</th><th>Sudah latihan</th></tr></thead><tbody>' +
          remedial.map(function (h) {
            return '<tr class="klik" data-id="' + esc(h.id) + '"><td>' + esc(h.avatar) + ' ' + esc(h.nama) + '</td><td class="angka">' + h.nilai + '</td><td>' + esc(h.materiLemah ? namaMateri(h.materiLemah) + ' (' + h.perMateri[h.materiLemah] + ')' : '—') + '</td>' +
              '<td class="angka">' + h.soalSalah + '</td><td>' + (h.latihan && h.latihan.n ? h.latihan.n + ' kali, terakhir ' + tgl(h.latihan.t) + (h.latihan.p ? ' · ' + h.latihan.p + ' soal diperbaiki' : '') : '<span class="g-redup">belum</span>') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="ket">Tidak ada siswa yang perlu remedial untuk saringan ini.</p>') + '</section>';
      $('#hUnduh').onclick = function () {
        unduhCsv('nilai-kelas-' + k.nama + (q.tugasId ? '-tugas' : '') + '.csv',
          ['Nama', 'Soal dijawab', 'Benar', 'Nilai', 'Status'].concat(mats.map(function (m) { return 'Nilai ' + m.nama; })).concat(['Materi terlemah', 'Soal salah tersisa', 'Latihan (kali)', 'Skor terbaik', 'Bulu', 'Terakhir main']),
          d.hasil.map(function (h) {
            return [h.nama, h.dijawab, h.benar, h.nilai === null ? '' : h.nilai, h.status].concat(mats.map(function (m) { var v = h.perMateri[m.id]; return v === undefined ? '' : v; }))
              .concat([h.materiLemah ? namaMateri(h.materiLemah) : '', h.soalSalah, (h.latihan && h.latihan.n) || 0, h.skorTerbaik, h.wilayahTuntas + '/' + d.jumlahWilayah, h.terakhir ? tglJam(h.terakhir) : '']);
          }));
      };
      $('#hCetak').onclick = function () {
        document.body.classList.add('mencetak-rekap');
        setTimeout(function () { window.print(); document.body.classList.remove('mencetak-rekap'); }, 50);
      };
      $$('tr.klik', $('#hIsi')).forEach(function (tr) { tr.onclick = function () { detailSiswa(tr.dataset.id); }; });
    }
    $('#hTerap').onclick = muatNilai;
    await muatNilai();
  };

  async function detailSiswa(id) {
    var m = bukaModal('Memuat...', '<div class="g-kosong">Memuat...</div>');
    try {
      var d = await muat('hasilDetail', { id: id });
      $('#gModalJudul').textContent = d.siswa.avatar + ' ' + d.siswa.nama;
      m.innerHTML = '<h3>Riwayat ekspedisi</h3><div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Mulai</th><th class="angka">Skor</th><th class="angka">Benar</th><th class="angka">Durasi</th><th>Status</th></tr></thead><tbody>' +
        (d.sesi.length ? d.sesi.map(function (s) {
          return '<tr><td>' + tglJam(s.mulai) + (s.tugas ? ' <span class="chip">tugas</span>' : '') + '</td><td class="angka">' + angka(s.skor) + '</td><td class="angka">' + s.benar + '/' + s.total + '</td><td class="angka">' + Math.round(s.durasi / 60) + ' mnt</td><td>' + esc(s.status) + '</td></tr>';
        }).join('') : '<tr><td colspan="5" class="g-kosong">Belum pernah bermain.</td></tr>') + '</tbody></table></div>' +
        '<h3 style="margin-top:18px">Soal yang masih salah (' + d.soalSalah.length + ')</h3>' +
        (d.soalSalah.length ? '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Wilayah</th><th>Materi</th><th>Pertanyaan</th><th>Kunci</th></tr></thead><tbody>' +
          d.soalSalah.map(function (q) { return '<tr><td>' + esc(wilayah(q.wilayah).nama) + '</td><td><small>' + esc(namaMateri(q.materi)) + '</small></td><td class="potong">' + esc(q.pertanyaan) + '</td><td>' + esc(q.kunci) + '</td></tr>'; }).join('') +
          '</tbody></table></div><p class="bantuan">Siswa bisa melatih soal ini lewat tombol "Latihan soal yang salah" di game.</p>' : '<p class="ket">Tidak ada. Semua soal yang pernah salah sudah diperbaiki.</p>') +
        '<h3 style="margin-top:18px">Jawaban (3 ekspedisi terakhir)</h3><div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Wilayah</th><th>Pertanyaan</th><th>Jawaban siswa</th><th>Kunci</th><th class="angka">Poin</th></tr></thead><tbody>' +
        (d.jawaban.length ? d.jawaban.map(function (j) {
          return '<tr><td>' + esc(wilayah(j.wilayah).nama) + '</td><td class="potong">' + esc(j.pertanyaan) + '</td><td>' + (j.benar ? '✓ ' : '✗ ') + esc(j.pilihan) + (j.percobaan > 1 ? ' <small>(percobaan ke-2)</small>' : '') + '</td><td>' + esc(j.kunci) + '</td><td class="angka">' + j.poin + '</td></tr>';
        }).join('') : '<tr><td colspan="5" class="g-kosong">Belum ada jawaban.</td></tr>') + '</tbody></table></div>';
    } catch (e) { m.innerHTML = '<div class="g-galat-daftar">' + esc(e.message) + '</div>'; }
  }

  // ---------- ANALITIK ----------
  function grafikBatang(data, opsi) {
    // data: [{label, nilai (0-100 atau angka), teks}]
    var W = 640, baris = 26, kiri = 170, H = data.length * baris + 20, maks = opsi.maks || Math.max.apply(null, data.map(function (d) { return d.nilai || 0; }).concat([1]));
    var s = '<svg class="g-grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.label) + '">';
    data.forEach(function (d, i) {
      var y = 10 + i * baris, w = d.nilai === null ? 0 : (W - kiri - 60) * d.nilai / maks;
      var warna = d.nilai === null ? '#EEF0F5' : d.nilai < 50 ? '#B83A2E' : d.nilai < 70 ? '#F08A4B' : '#5A9E5A';
      s += '<text x="' + (kiri - 10) + '" y="' + (y + 15) + '" text-anchor="end">' + esc(d.label) + '</text>' +
        '<rect x="' + kiri + '" y="' + (y + 4) + '" width="' + (W - kiri - 60) + '" height="14" rx="7" fill="#EEF0F5"/>' +
        '<rect x="' + kiri + '" y="' + (y + 4) + '" width="' + Math.max(0, w).toFixed(1) + '" height="14" rx="7" fill="' + warna + '"/>' +
        '<text class="nilai" x="' + (W - 52) + '" y="' + (y + 15) + '">' + esc(d.teks) + '</text>';
    });
    return s + '</svg>';
  }
  function grafikKolom(data, opsi) {
    var W = 640, H = 200, bawah = 30, atas = 16, n = data.length, lebar = (W - 40) / n;
    var maks = Math.max.apply(null, data.map(function (d) { return d.nilai; }).concat([1]));
    var s = '<svg class="g-grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.label) + '">';
    s += '<line x1="20" x2="' + (W - 20) + '" y1="' + (H - bawah) + '" y2="' + (H - bawah) + '" stroke="#D9DDE7"/>';
    data.forEach(function (d, i) {
      var h = (H - bawah - atas - 14) * d.nilai / maks, x = 20 + i * lebar + lebar * 0.2, y = H - bawah - h;
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (lebar * 0.6).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="5" fill="#C9973A"/>' +
        '<text class="nilai" x="' + (x + lebar * 0.3).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle">' + d.nilai + '</text>' +
        '<text x="' + (x + lebar * 0.3).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(d.label) + '</text>';
    });
    return s + '</svg>';
  }

  HAL.analitik = async function (isi) {
    var k = kelasIni();
    var d = await muat('analitik', { kelasId: G.kelasId });
    isi.innerHTML =
      '<section class="g-kartu"><h2>Akurasi per wilayah</h2><p class="ket">Persentase jawaban benar kelas ' + esc(k.nama) + ' di setiap wilayah. Merah di bawah 50%, jingga di bawah 70%.</p>' +
      grafikBatang(d.perWilayah.map(function (w) { return { label: w.nama, nilai: w.persenBenar, teks: w.persenBenar === null ? '—' : w.persenBenar + '%' }; }), { maks: 100, label: 'Akurasi per wilayah' }) +
      '<p class="bantuan">Tanda — berarti belum ada jawaban di wilayah itu.</p></section>' +
      '<section class="g-kartu"><h2>Siswa aktif per minggu</h2><p class="ket">Jumlah siswa berbeda yang bermain dalam 8 minggu terakhir.</p>' +
      grafikKolom(d.aktifMingguan.map(function (m) { var t = new Date(m.akhir); return { label: t.getDate() + ' ' + BLN[t.getMonth()], nilai: m.siswa }; }), { label: 'Siswa aktif per minggu' }) + '</section>' +
      '<section class="g-kartu"><div class="g-baris-alat" style="margin:0 0 10px"><h2 style="margin:0">10 soal tersulit</h2><span class="spasi"></span><button type="button" class="tombol sekunder g-tombol-kecil" id="anUnduh">Unduh CSV</button></div>' +
      '<p class="ket">Soal dengan persentase benar terendah (minimal dijawab 3 kali). Pengecoh = pilihan salah yang paling sering dipilih.</p>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Pertanyaan</th><th>Wilayah</th><th class="angka">Benar</th><th>Pengecoh terbanyak</th><th>Kunci</th></tr></thead><tbody>' +
      (d.soalSulit.length ? d.soalSulit.map(function (s) {
        return '<tr><td class="potong">' + esc(s.pertanyaan) + '</td><td>' + esc(wilayah(s.wilayah).nama) + '</td><td class="angka">' + s.persenBenar + '% <small>(' + s.dijawab + ')</small></td><td>' + esc(s.pengecoh || '—') + (s.jumlahPengecoh ? ' <small>(' + s.jumlahPengecoh + ')</small>' : '') + '</td><td>' + esc(s.kunci) + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="g-kosong">Belum cukup data. Soal perlu dijawab minimal 3 kali.</td></tr>') + '</tbody></table></div></section>';
    $('#anUnduh').onclick = function () {
      unduhCsv('soal-tersulit-' + k.nama + '.csv', ['Pertanyaan', 'Wilayah', 'Persen benar', 'Dijawab', 'Pengecoh terbanyak', 'Kunci'],
        d.soalSulit.map(function (s) { return [s.pertanyaan, wilayah(s.wilayah).nama, s.persenBenar, s.dijawab, s.pengecoh, s.kunci]; }));
    };
  };

  // ---------- LOG AI ----------
  HAL.log = async function (isi) {
    var d = await muat('logAI', {});
    var nmKelas = {};
    G.kelas.forEach(function (k) { nmKelas[k.id] = k.nama; });
    isi.innerHTML = '<div class="g-kartu"><p class="ket">200 pertanyaan terakhir siswa kepada Garuda Cilik. Status <b>ditolak</b> berarti pertanyaan disaring karena kata kasar atau data pribadi; <b>cadangan</b> berarti AI sedang tidak tersedia dan siswa mendapat fakta wilayah.</p></div>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Waktu</th><th>Siswa</th><th>Wilayah</th><th>Jenis</th><th>Pertanyaan</th><th>Jawaban</th><th>Status</th></tr></thead><tbody>' +
      (d.log.length ? d.log.map(function (l) {
        return '<tr><td>' + tglJam(l.waktu) + '</td><td>' + esc(l.nama) + (nmKelas[l.kelasId] ? ' <small>(' + esc(nmKelas[l.kelasId]) + ')</small>' : '') + '</td><td>' + esc(wilayah(l.wilayah).nama) + '</td><td>' + esc(l.jenis) + '</td>' +
          '<td class="potong">' + esc(l.pertanyaan) + '</td><td class="potong">' + esc(l.jawaban) + '</td><td><span class="chip ' + (l.status === 'ditolak' ? 'merah' : l.status === 'ok' ? 'aktif' : '') + '">' + esc(l.status) + '</span></td></tr>';
      }).join('') : '<tr><td colspan="7" class="g-kosong">Belum ada pertanyaan.</td></tr>') + '</tbody></table></div>';
  };

  // ---------- AKUN ----------
  HAL.akun = async function (isi) {
    isi.innerHTML = '<section class="g-kartu" style="max-width:520px"><h2>Ganti kata sandi</h2><form class="g-form" id="fSandi">' +
      '<div><label for="sLama">Kata sandi lama</label><input id="sLama" type="password" autocomplete="current-password" required></div>' +
      '<div><label for="sBaru">Kata sandi baru (minimal 8 karakter)</label><input id="sBaru" type="password" autocomplete="new-password" minlength="8" required></div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan</button></div></form></section>' +
      '<section class="g-kartu" style="max-width:640px"><h2>Tes suara perangkat ini</h2><p class="ket">Siswa kelas 1–2 (dan siswa yang diberi akomodasi "dibacakan") mendengar soal lewat suara perangkat. Buka halaman ini di laptop atau tablet yang dipakai siswa, lalu tekan tombol di bawah.</p>' +
      '<div class="aksi" style="justify-content:flex-start"><button type="button" class="tombol utama" id="tsPutar">Putar contoh soal</button></div><div id="tsHasil" aria-live="polite"></div></section>';
    $('#tsPutar').onclick = function () {
      var hasil = $('#tsHasil');
      if (!window.Suara || !Suara.adaNarasi()) { hasil.innerHTML = '<div class="g-galat-daftar" style="margin-top:12px">Browser ini tidak mendukung suara pembaca. Gunakan Google Chrome versi terbaru.</div>'; return; }
      Suara.setAktif(true);
      Suara.bacakan('Halo! Gajah sumatera hidup di hutan. Mana gambar gajah?', { lambat: true });
      Suara.cekIndonesia(function (ada) {
        var nama = Suara.daftarSuaraIndonesia();
        hasil.innerHTML = ada ?
          '<div class="g-ok" style="margin-top:12px">Suara bahasa Indonesia tersedia (' + esc(nama.slice(0, 3).join(', ')) + '). Bila suaranya tidak terdengar, periksa volume perangkat.</div>' :
          '<div class="g-galat-daftar" style="margin-top:12px"><b>Suara bahasa Indonesia belum terpasang.</b> Soal tetap dibacakan, tetapi dengan logat bahasa lain.<br>' +
          'Android: Setelan → Sistem → Bahasa &amp; input → Output text-to-speech → Mesin Google → Instal data suara → Indonesia.<br>' +
          'Windows: Setelan → Waktu &amp; bahasa → Ucapan → Tambahkan suara → Indonesia, atau gunakan Google Chrome (punya suara Indonesia bawaan selama tersambung internet).<br>' +
          'Alternatif: rekam suara Anda sendiri di setiap soal lewat menu Bank soal.</div>';
      });
    };
    $('#fSandi').onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', this));
      try {
        await muat('guruGantiSandi', { lama: $('#sLama').value, baru: $('#sBaru').value });
        toast('Kata sandi diganti.');
        this.reset();
      } catch (err) { toast(err.message, true); } finally { selesai(); }
    };
  };

  // ---------- ADMIN: GURU & KELAS ----------
  HAL.guru = async function (isi) {
    var d = await muat('guruDaftar', {});
    var nmGuru = {};
    d.guru.forEach(function (g) { nmGuru[g.id] = g.nama; });
    isi.innerHTML =
      '<section class="g-kartu"><div class="g-baris-alat"><h2 style="margin:0">Guru</h2><span class="spasi"></span><button type="button" class="tombol utama g-tombol-kecil" id="bGuruBaru">+ Tambah guru</button></div>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th></th></tr></thead><tbody>' +
      d.guru.map(function (g) {
        return '<tr><td>' + esc(g.nama) + '</td><td>' + esc(g.email) + '</td><td>' + esc(g.peran) + '</td><td>' + (g.aktif ? '<span class="chip aktif">aktif</span>' : '<span class="chip arsip">nonaktif</span>') + '</td>' +
          '<td class="aksi-sel"><button type="button" data-g="' + esc(g.id) + '">Edit</button></td></tr>';
      }).join('') + '</tbody></table></div></section>' +
      '<section class="g-kartu"><div class="g-baris-alat"><h2 style="margin:0">Kelas</h2><span class="spasi"></span><button type="button" class="tombol utama g-tombol-kecil" id="bKelasBaru">+ Tambah kelas</button></div>' +
      '<p class="ket">Jalur ditentukan otomatis dari tingkat: kelas 1–2 Sarang, 3–4 Sayap, 5–6 Angkasa.</p>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Kelas</th><th class="angka">Tingkat</th><th>Jalur</th><th>Guru</th><th>Kode masuk</th><th>Status</th><th></th></tr></thead><tbody>' +
      d.kelas.map(function (k) {
        return '<tr><td>' + esc(k.nama) + '</td><td class="angka">' + k.tingkat + '</td><td>' + chipJalur(k.jalur) + '</td><td>' + esc(nmGuru[k.guruId] || '—') + '</td><td><span class="kode-masuk">' + esc(k.kodeMasuk) + '</span></td>' +
          '<td>' + (k.aktif ? '<span class="chip aktif">aktif</span>' : '<span class="chip arsip">nonaktif</span>') + '</td><td class="aksi-sel"><button type="button" data-k="' + esc(k.id) + '">Edit</button></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    $('#bGuruBaru').onclick = function () { formGuru(null); };
    $('#bKelasBaru').onclick = function () { formKelas(null, d.guru); };
    $$('[data-g]', isi).forEach(function (b) { b.onclick = function () { formGuru(d.guru.filter(function (g) { return g.id === b.dataset.g; })[0]); }; });
    $$('[data-k]', isi).forEach(function (b) { b.onclick = function () { formKelas(d.kelas.filter(function (k) { return k.id === b.dataset.k; })[0], d.guru); }; });
  };

  function formGuru(g) {
    var m = bukaModal(g ? 'Edit guru' : 'Tambah guru',
      '<form class="g-form" id="fGuruA"><div class="dua"><div><label for="aNama">Nama</label><input id="aNama" required maxlength="60" value="' + esc(g ? g.nama : '') + '"></div>' +
      '<div><label for="aEmail">Email</label><input id="aEmail" type="email" required value="' + esc(g ? g.email : '') + '"></div></div>' +
      '<div class="dua"><div><label for="aPeran">Peran</label><select id="aPeran"><option value="guru">Guru</option><option value="admin">Admin</option></select></div>' +
      '<div style="display:flex;flex-direction:column;justify-content:flex-end;gap:8px">' + (g ? '<label class="g-centang"><input type="checkbox" id="aAktif"' + (g.aktif ? ' checked' : '') + '>Aktif</label>' +
        '<label class="g-centang"><input type="checkbox" id="aReset">Buat kata sandi sementara baru</label>' : '') + '</div></div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan</button></div><div id="aHasilG"></div></form>');
    if (g) $('#aPeran').value = g.peran;
    $('#fGuruA', m).onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        var r = await muat('guruSimpan', { id: g ? g.id : '', nama: $('#aNama').value, email: $('#aEmail').value, peran: $('#aPeran').value,
          aktif: g ? $('#aAktif').checked : true, resetSandi: g ? $('#aReset').checked : false });
        if (r.sandiSementara) {
          $('#aHasilG').innerHTML = '<div class="g-ok">Kata sandi sementara: <b class="kode-masuk">' + esc(r.sandiSementara) + '</b><br>Berikan ke guru tersebut dan minta ia menggantinya di menu Akun saya.</div>';
          $('button[type=submit]', m).hidden = true;
        } else { tutupModal(); toast('Data guru disimpan.'); }
        HAL.guru($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  function formKelas(k, guru) {
    var m = bukaModal(k ? 'Edit kelas' : 'Tambah kelas',
      '<form class="g-form" id="fKelasA"><div class="tiga"><div><label for="kNama">Nama kelas</label><input id="kNama" required maxlength="30" placeholder="Contoh: 4B" value="' + esc(k ? k.nama : '') + '"></div>' +
      '<div><label for="kTingkat">Tingkat</label><select id="kTingkat">' + [1, 2, 3, 4, 5, 6].map(function (t) { return '<option value="' + t + '">Kelas ' + t + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="kKode">Kode masuk</label><input id="kKode" required maxlength="20" placeholder="Contoh: SAYAP4B" value="' + esc(k ? k.kodeMasuk : '') + '"></div></div>' +
      '<div class="dua"><div><label for="kGuru">Wali kelas</label><select id="kGuru"><option value="">—</option>' + guru.filter(function (g) { return g.aktif; }).map(function (g) { return '<option value="' + esc(g.id) + '">' + esc(g.nama) + '</option>'; }).join('') + '</select></div>' +
      '<div style="display:flex;align-items:flex-end">' + (k ? '<label class="g-centang"><input type="checkbox" id="kAktif"' + (k.aktif ? ' checked' : '') + '>Aktif</label>' : '') + '</div></div>' +
      '<p class="bantuan">Kelas 1–2 tidak memakai kode masuk (siswa langsung memilih nama), tetapi kodenya tetap wajib diisi untuk administrasi.</p>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan</button></div></form>');
    if (k) { $('#kTingkat').value = k.tingkat; $('#kGuru').value = k.guruId; }
    $('#fKelasA', m).onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', m));
      try {
        await muat('kelasSimpan', { id: k ? k.id : '', nama: $('#kNama').value, tingkat: $('#kTingkat').value, kodeMasuk: $('#kKode').value, guruId: $('#kGuru').value, aktif: k ? $('#kAktif').checked : true });
        tutupModal();
        toast('Kelas disimpan.');
        await segarkanKelas();
        G.boot = await muat('boot');
        HAL.guru($('#gIsi'));
      } catch (err) { toast(err.message, true); selesai(); }
    };
  }

  // ---------- ADMIN: PENGATURAN ----------
  HAL.atur = async function (isi) {
    var d = await muat('pengaturanAmbil', {});
    isi.innerHTML =
      '<section class="g-kartu"><h2>Sekolah</h2><form class="g-form" id="fAtur"><div class="dua">' +
      '<div><label for="pNama">Nama sekolah</label><input id="pNama" maxlength="120" value="' + esc(d.nama_sekolah) + '"></div>' +
      '<div><label for="pTahun">Tahun ajaran</label><input id="pTahun" maxlength="20" value="' + esc(d.tahun_ajaran) + '"></div></div>' +
      '<div class="dua"><div><label for="pLogo">Alamat logo (opsional)</label><input id="pLogo" maxlength="200" value="' + esc(d.logo_url) + '"></div>' +
      '<div><label for="pTuntas">Batas tuntas / KKTP (40–100)</label><input id="pTuntas" type="number" min="40" max="100" value="' + esc(d.batas_tuntas) + '"></div></div>' +
      '<p class="bantuan">Siswa dengan nilai di bawah batas tuntas masuk daftar remedial di menu Nilai &amp; hasil.</p>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan</button></div></form>' +
      '<p class="bantuan" style="margin-top:12px">Versi ' + esc(d.versi) + ' · Antrean simpan: ' + d.antrean + ' catatan menunggu (dikirim otomatis paling lama tiap 5 menit).</p></section>' +
      '<section class="g-kartu"><h2>Garuda Cilik (AI)</h2><p class="ket">Garuda Cilik memakai Gemini API. Tanpa kunci API, siswa tetap bisa bertanya dan mendapat fakta wilayah sebagai jawaban cadangan.</p>' +
      '<form class="g-form" id="fAI"><div class="tiga"><div style="display:flex;align-items:flex-end"><label class="g-centang"><input type="checkbox" id="pAI"' + (d.ai_aktif ? ' checked' : '') + '>Nyalakan Garuda Cilik</label></div>' +
      '<div><label for="pBatas">Pertanyaan per siswa per ekspedisi</label><input id="pBatas" type="number" min="0" max="50" value="' + esc(d.batas_ai_per_sesi) + '"></div>' +
      '<div><label for="pModel">Nama model Gemini</label><input id="pModel" maxlength="60" value="' + esc(d.ai_model) + '"></div></div>' +
      '<div class="aksi"><button type="submit" class="tombol utama">Simpan</button></div></form>' +
      '<form class="g-form" id="fKunci" style="margin-top:16px"><div><label for="pKunci">Kunci API Gemini ' + (d.kunciAI ? '(tersimpan: <code>' + esc(d.kunciAI) + '</code>)' : '(belum ada)') + '</label>' +
      '<input id="pKunci" type="password" autocomplete="off" placeholder="Tempel kunci API baru dari Google AI Studio"></div>' +
      '<div class="aksi"><button type="button" class="tombol sekunder" id="pHapusKunci">Hapus kunci</button><button type="submit" class="tombol utama">Simpan & uji kunci</button></div><div id="pHasilKunci"></div></form></section>' +
      '<section class="g-kartu"><h2>Aturan jalur</h2><p class="ket">Perubahan berlaku untuk ekspedisi yang dimulai setelah disimpan.</p>' +
      '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Jalur</th><th>Detik/soal</th><th>Soal/wilayah</th><th>Narasi otomatis</th><th>Bonus waktu</th><th>Bonus kombo</th><th>Kesempatan kedua</th><th>Petunjuk</th></tr></thead><tbody>' +
      d.jalur.map(function (j) {
        var c = function (k) { return '<td><input type="checkbox" data-j="' + j.kode + '" data-f="' + k + '"' + (j[k] ? ' checked' : '') + ' aria-label="' + k + '"></td>'; };
        return '<tr><td><b>' + esc(j.nama) + '</b><br><small>kelas ' + j.kelasMin + '–' + j.kelasMax + '</small></td>' +
          '<td><input type="number" min="0" max="180" style="width:80px;height:38px" data-j="' + j.kode + '" data-f="detik" value="' + j.detik + '"></td>' +
          '<td><input type="number" min="1" max="6" style="width:70px;height:38px" data-j="' + j.kode + '" data-f="soalPerWilayah" value="' + j.soalPerWilayah + '"></td>' +
          c('narasi') + c('bonusWaktu') + c('bonusKombo') + c('kesempatanKedua') + c('petunjuk') + '</tr>';
      }).join('') + '</tbody></table></div><p class="bantuan">Detik 0 berarti tanpa batas waktu.</p><div class="aksi"><button type="button" class="tombol utama" id="pSimpanJalur">Simpan aturan jalur</button></div></section>';

    $('#fAtur').onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', this));
      try {
        await muat('pengaturanSimpan', { nama_sekolah: $('#pNama').value, tahun_ajaran: $('#pTahun').value, logo_url: $('#pLogo').value, batas_tuntas: Number($('#pTuntas').value) });
        G.boot = await muat('boot');
        $('#gNamaSekolah').textContent = G.boot.sekolah;
        toast('Pengaturan sekolah disimpan.');
      } catch (err) { toast(err.message, true); } finally { selesai(); }
    };
    $('#fAI').onsubmit = async function (e) {
      e.preventDefault();
      var selesai = tombolSibuk($('button[type=submit]', this));
      try {
        await muat('pengaturanSimpan', { ai_aktif: $('#pAI').checked, batas_ai_per_sesi: $('#pBatas').value, ai_model: $('#pModel').value });
        toast('Pengaturan AI disimpan.');
      } catch (err) { toast(err.message, true); } finally { selesai(); }
    };
    async function kirimKunci(kunci, tombol) {
      var selesai = tombolSibuk(tombol, 'Menguji...');
      try {
        var r = await muat('kunciAI', { kunci: kunci });
        $('#pHasilKunci').innerHTML = '<div class="' + (/Berhasil/.test(r.uji) ? 'g-ok' : 'g-galat-daftar') + '" style="margin-top:10px">' + esc(r.uji) + '</div>';
        $('#pKunci').value = '';
      } catch (err) { toast(err.message, true); } finally { selesai(); }
    }
    $('#fKunci').onsubmit = function (e) { e.preventDefault(); if ($('#pKunci').value.trim()) kirimKunci($('#pKunci').value.trim(), $('button[type=submit]', this)); };
    $('#pHapusKunci').onclick = async function () {
      if (await konfirmasi('Hapus kunci API?', 'Garuda Cilik akan memakai jawaban cadangan sampai kunci baru diisi.', 'Hapus')) kirimKunci('', this);
    };
    $('#pSimpanJalur').onclick = async function () {
      var data = {};
      $$('[data-j]', isi).forEach(function (el) {
        var j = el.dataset.j;
        data[j] = data[j] || { kode: j, nama: jalur(j).nama };
        data[j][el.dataset.f] = el.type === 'checkbox' ? el.checked : Number(el.value);
      });
      var selesai = tombolSibuk(this);
      try {
        await muat('jalurSimpan', { jalur: Object.keys(data).map(function (k) { return data[k]; }) });
        G.boot = await muat('boot');
        toast('Aturan jalur disimpan.');
      } catch (err) { toast(err.message, true); } finally { selesai(); }
    };
  };

  // ---------- ADMIN: UJI BEBAN ----------
  function persen(arr, p) { if (!arr.length) return 0; var a = arr.slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; }
  function detik(ms) { return (ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' dtk'; }

  HAL.uji = async function (isi) {
    isi.innerHTML = '<section class="g-kartu"><h2>Uji satu kelas penuh</h2><p class="ket">Alat ini menirukan satu kelas yang bermain bersamaan: membuat kelas sementara berisi siswa tiruan, lalu setiap siswa tiruan masuk, terbang ke 2 wilayah, menjawab soal, dan menyelesaikan ekspedisi dari browser ini. ' +
      'Hasilnya menunjukkan apakah server Google Anda sanggup melayani satu kelas. Semua data uji dihapus otomatis di akhir.</p>' +
      (API.demo ? '<div class="g-galat-daftar" style="margin-bottom:12px">Ini mode demo: permintaan diproses di browser, jadi waktu yang tercatat bukan waktu server Google. Jalankan alat ini setelah aplikasi terpasang.</div>' : '') +
      '<form class="g-form" id="fUji"><div class="tiga"><div><label for="uN">Jumlah siswa tiruan</label><input id="uN" type="number" min="5" max="40" value="35"></div>' +
      '<div><label for="uTk">Tingkat kelas</label><select id="uTk">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>Kelas ' + n + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="uMode">Kecepatan menjawab</label><select id="uMode"><option value="nyata">Seperti siswa (2–5 detik per soal)</option><option value="berat">Tekanan tinggi (0,5–1 detik)</option></select></div></div>' +
      '<p class="bantuan">Jalankan di luar jam pelajaran. Satu kali uji memakai sekitar ' + '400 permintaan ke server dan selesai dalam 1–3 menit. Biarkan tab ini tetap terbuka.</p>' +
      '<div class="aksi"><button type="submit" class="tombol utama" id="uMulai">Mulai uji</button></div></form><div id="uProgres"></div><div id="uHasil"></div></section>';
    $('#fUji').onsubmit = async function (e) {
      e.preventDefault();
      var n = Math.max(5, Math.min(40, Number($('#uN').value) || 35)), berat = $('#uMode').value === 'berat';
      var selesai = tombolSibuk($('#uMulai'), 'Uji berjalan...');
      var catatan = [], siapan = null, t0 = Date.now(), selesaiSiswa = 0, gagalSiswa = [];
      var progres = $('#uProgres');
      function tulisProgres(teks) {
        var ok = catatan.filter(function (c) { return c.ok; }).length, sibuk = catatan.filter(function (c) { return c.code === 'SIBUK'; }).length;
        progres.innerHTML = '<div class="g-ok" style="margin-top:12px">' + esc(teks) + '<div class="gl-bar besar"><i style="width:' + Math.round(100 * selesaiSiswa / n) + '%"></i></div>' +
          '<small>' + selesaiSiswa + '/' + n + ' siswa selesai · ' + catatan.length + ' permintaan · ' + ok + ' berhasil · ' + sibuk + ' kali server sibuk (dicoba ulang otomatis) · ' + detik(Date.now() - t0) + '</small></div>';
      }
      var catat = function (c) { catatan.push(c); };
      try {
        tulisProgres('Menyiapkan ' + n + ' siswa tiruan...');
        siapan = await muat('ujiBebanSiapkan', { n: n, tingkat: Number($('#uTk').value) });
        var detak = setInterval(function () { tulisProgres('Siswa tiruan sedang bermain...'); }, 700);
        var jalan = siapan.siswa.map(function (a, i) {
          return (async function () {
            await new Promise(function (r) { setTimeout(r, Math.random() * 5000); });
            try {
              var m1 = await API.call('masuk', { siswaId: a.id, sandi: a.sandi }, { token: '', catat: catat });
              var tok = m1.token;
              var s1 = await API.call('mulai', {}, { token: tok, catat: catat });
              var wil = s1.terbuka.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 2);
              for (var w = 0; w < wil.length; w++) {
                var b = await API.call('buka', { sid: s1.sid, wilayah: wil[w] }, { token: tok, catat: catat });
                for (var q = 0; q < b.soal.length; q++) {
                  await new Promise(function (r) { setTimeout(r, berat ? 500 + Math.random() * 500 : 2000 + Math.random() * 3000); });
                  var opsi = b.soal[q].opsi.map(function (o) { return o.k; });
                  var r1 = await API.call('jawab', { sid: s1.sid, id: b.soal[q].id, pilih: opsi[Math.floor(Math.random() * opsi.length)], lama: 2500 }, { token: tok, catat: catat, coba: 3 });
                  if (!r1.final) {
                    await new Promise(function (r) { setTimeout(r, 600); });
                    await API.call('jawab', { sid: s1.sid, id: b.soal[q].id, pilih: opsi[0], lama: 2500 }, { token: tok, catat: catat, coba: 3 });
                  }
                }
              }
              await API.call('selesai', { sid: s1.sid }, { token: tok, catat: catat });
            } catch (err) { gagalSiswa.push(err.message); }
            selesaiSiswa++;
          })();
        });
        await Promise.all(jalan);
        clearInterval(detak);
        tulisProgres('Uji selesai. Menghapus data uji...');
        var total = Date.now() - t0;
        var per = {};
        catatan.forEach(function (c) { (per[c.aksi] = per[c.aksi] || []).push(c); });
        var semuaMs = catatan.filter(function (c) { return c.ok; }).map(function (c) { return c.ms; });
        var p95 = persen(semuaMs, 0.95), sibuk = catatan.filter(function (c) { return c.code === 'SIBUK'; }).length;
        var vonis = gagalSiswa.length ? ['merah', 'Belum siap', gagalSiswa.length + ' siswa tiruan gagal menyelesaikan ekspedisi. Pesan pertama: "' + gagalSiswa[0] + '". Coba lagi di jam lain; bila tetap gagal, kurangi jumlah siswa yang bermain bersamaan.'] :
          p95 > 8000 ? ['jingga', 'Lambat, tetapi berjalan', 'Semua siswa berhasil, tetapi 5% permintaan butuh lebih dari 8 detik. Gunakan fitur "Minta siswa menunggu" di Kelas sekarang agar siswa masuk bergelombang.'] :
          ['hijau', 'Siap dipakai satu kelas', 'Semua ' + n + ' siswa tiruan berhasil bermain bersamaan.'];
        $('#uHasil').innerHTML = '<div class="g-vonis ' + vonis[0] + '"><b>' + esc(vonis[1]) + '</b><span>' + esc(vonis[2]) + '</span></div>' +
          '<div class="g-ringkas-nilai"><div><b>' + catatan.length + '</b><small>permintaan</small></div><div><b>' + detik(persen(semuaMs, 0.5)) + '</b><small>waktu tunggu biasa (median)</small></div>' +
          '<div><b>' + detik(p95) + '</b><small>95% di bawah</small></div><div><b>' + sibuk + '</b><small>server sibuk, dicoba ulang</small></div></div>' +
          '<div class="g-tabel-wadah"><table class="g-tabel"><thead><tr><th>Langkah</th><th class="angka">Jumlah</th><th class="angka">Median</th><th class="angka">95%</th><th class="angka">Terlama</th><th class="angka">Gagal</th></tr></thead><tbody>' +
          ['masuk', 'mulai', 'buka', 'jawab', 'selesai'].filter(function (a) { return per[a]; }).map(function (a) {
            var ms = per[a].filter(function (c) { return c.ok; }).map(function (c) { return c.ms; });
            return '<tr><td>' + a + '</td><td class="angka">' + per[a].length + '</td><td class="angka">' + detik(persen(ms, 0.5)) + '</td><td class="angka">' + detik(persen(ms, 0.95)) + '</td><td class="angka">' + detik(ms.length ? Math.max.apply(null, ms) : 0) + '</td>' +
              '<td class="angka">' + per[a].filter(function (c) { return !c.ok; }).length + '</td></tr>';
          }).join('') + '</tbody></table></div><p class="bantuan">Total waktu uji ' + detik(total) + '. "Gagal" termasuk percobaan yang berhasil setelah dicoba ulang otomatis.</p>';
      } catch (err) {
        $('#uHasil').innerHTML = '<div class="g-galat-daftar" style="margin-top:12px">' + esc(err.message) + '</div>';
      } finally {
        if (siapan) {
          try { var h = await muat('ujiBebanBersihkan', { kelasId: siapan.kelasId }); tulisProgres('Uji selesai. Data uji dihapus (' + h.dihapus.Jawaban + ' jawaban, ' + h.dihapus.Siswa + ' siswa).'); }
          catch (e2) { progres.innerHTML = '<div class="g-galat-daftar" style="margin-top:12px">Data uji belum terhapus: ' + esc(e2.message) + ' <button type="button" class="tombol sekunder g-tombol-kecil" id="uHapus">Hapus data uji</button></div>'; $('#uHapus').onclick = function () { muat('ujiBebanBersihkan', { kelasId: siapan.kelasId }).then(function () { toast('Data uji dihapus.'); progres.innerHTML = ''; }).catch(function (e3) { toast(e3.message, true); }); }; }
        }
        selesai();
      }
    };
  };

  // ---------- ADMIN: ARSIP ----------
  HAL.arsip = async function (isi) {
    isi.innerHTML =
      '<section class="g-kartu"><h2>Arsip semester</h2><p class="ket">Pindahkan data permainan (sesi, jawaban, koleksi, dan log AI) ke spreadsheet arsip di folder Google Drive. Papan skor kembali kosong, sedangkan data siswa, kelas, dan bank soal tetap ada. Lakukan di awal semester baru.</p>' +
      '<div class="aksi"><button type="button" class="tombol utama" id="rArsip">Arsipkan sekarang</button></div><div id="rHasil"></div></section>' +
      '<section class="g-kartu"><h2>Soal contoh</h2><p class="ket">Tambahkan kembali 330 soal contoh bawaan yang terhapus. Soal contoh yang masih ada tidak digandakan.</p>' +
      '<div class="aksi"><button type="button" class="tombol sekunder" id="rContoh">Tambahkan soal contoh</button></div></section>';
    $('#rArsip').onclick = async function () {
      if (!await konfirmasi('Arsipkan semester ini?', 'Data permainan dipindah ke spreadsheet arsip dan papan skor dikosongkan. Tindakan ini tidak bisa dibatalkan dari panel.', 'Arsipkan')) return;
      var selesai = tombolSibuk(this, 'Mengarsipkan...');
      try {
        var r = await muat('arsipSemester', {});
        $('#rHasil').innerHTML = '<div class="g-ok" style="margin-top:12px">Selesai. ' + Object.keys(r.baris).map(function (k) { return k + ': ' + r.baris[k] + ' baris'; }).join(' · ') +
          (/^https?:/.test(r.arsip) ? '<br><a href="' + esc(r.arsip) + '" target="_blank" rel="noopener">Buka spreadsheet arsip</a>' : '') + '</div>';
      } catch (e) { toast(e.message, true); } finally { selesai(); }
    };
    $('#rContoh').onclick = async function () {
      var selesai = tombolSibuk(this);
      try { var r = await muat('isiSoalContoh', {}); toast(r.ditambah + ' soal contoh ditambahkan.'); } catch (e) { toast(e.message, true); } finally { selesai(); }
    };
  };

  // ============================================================
  // EVENT
  // ============================================================
  function pasangEvent() {
    $('#fGuru').addEventListener('submit', masuk);
    $('#gKeluar').addEventListener('click', keluar);
    $('#gMenu').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) buka(b.dataset.h); });
    $('#gKelas').addEventListener('change', function () { pilihKelas(this.value); buka(G.halaman); });
    $('#gBurger').addEventListener('click', function () { $('#vApp').classList.toggle('menu-buka'); });
    $('#gModalTutup').addEventListener('click', tutupModal);
    $('#gModal').addEventListener('click', function (e) { if (e.target === this) tutupModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#gModal').hidden) tutupModal(); });
    document.addEventListener('click', function (e) {
      var app = $('#vApp');
      if (app.classList.contains('menu-buka') && !e.target.closest('.g-sisi') && !e.target.closest('#gBurger')) app.classList.remove('menu-buka');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
