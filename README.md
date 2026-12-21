# Ekspedisi Garuda Cilik

*Kenali negerimu dari angkasa.*

Game kuis geografi dan budaya Indonesia untuk anak SD kelas 1–6, terbuka untuk umum. Siswa terbang bersama Garuda Cilik di atas peta 3D Indonesia, menjelajahi 38 provinsi dan menjawab soal tentang budaya serta alamnya, lalu mengumpulkan bulu sampai sayap Garuda lengkap.

## Isi folder ini (situs GAME untuk GitHub Pages)

Folder ini hanya berisi game untuk umum. **Panel admin ada di repository terpisah** (`ekspedisi-garuda-cilik-admin`), sehingga situs game tidak memuat halaman admin.

| Berkas | Fungsi |
| --- | --- |
| `index.html` | Game (pilih kelas, profil pemain, peta, kuis, piagam) |
| `verifikasi.html` | Halaman cek keaslian piagam (dibuka dari kode QR) |
| `css/style.css` | Tampilan |
| `js/config.js` | **Wajib diisi**: URL Web App Apps Script (`/exec`) |
| `js/api.js` | Penghubung ke backend |
| `js/game.js` | Logika permainan |
| `js/peta.js`, `js/peta-data.js` | Peta 3D (Three.js) dan peta ringan 2D |
| `js/suara.js` | Efek suara dan narasi suara |
| `js/piagam.js` | Gambar sayap Garuda dan piagam ber-QR |
| `manifest.json`, `sw.js`, `js/pwa.js`, `icons/` | Aplikasi terpasang (PWA): ikon, tombol **Pasang di HP**, dan service worker (selalu mengambil versi terbaru saat online; cache hanya cadangan saat offline) |

Berkas backend (`*.gs` dan `appsscript.json`) **tidak** ada di sini. Berkas itu ditempel ke Google Apps Script.

## Tiga jalur

| Jalur | Kelas | Ciri |
| --- | --- | --- |
| Sarang | 1–2 | Soal dibacakan, pilihan bergambar, tanpa batas waktu, kesempatan kedua |
| Sayap | 3–4 | 4 pilihan, 45 detik, bonus waktu, petunjuk AI |
| Angkasa | 5–6 | 4 pilihan, 30 detik, bonus waktu dan kombo, petunjuk AI |

## Cara memasang

Baca `PANDUAN-INSTALASI.md`. Ringkasnya:

1. Tempel 8 berkas backend ke Google Apps Script, jalankan `setup()`, lalu deploy sebagai Web App (akses: Siapa saja). Memperbarui dari versi 1.0/1.1: hapus `Guru.gs`, tempel berkas baru (termasuk `Admin.gs`), jalankan `perbarui()`, lalu deploy versi baru.
2. Isi URL `/exec` di `js/config.js` (di folder game **dan** folder admin, isinya sama).
3. Kirim **isi folder ini** ke repository `ekspedisi-garuda-cilik`, lalu aktifkan GitHub Pages (branch `main`, folder `/ (root)`).
4. Kirim isi folder `ekspedisi-garuda-cilik-admin` ke repository kedua dengan nama yang sama, lalu aktifkan GitHub Pages juga.

## Baru di versi 1.3: 38 provinsi

- Peta berisi 38 provinsi Indonesia (sebelumnya 11 wilayah), masing-masing dengan ikon, ibu kota, dan fakta.
- 342 soal provinsi baru (3 soal per provinsi di setiap jalur), total 672 soal tentang budaya, kuliner, alam, satwa, dan sejarah.
- **Piagam Penjelajah per pulau**: tuntaskan semua provinsi di satu pulau dalam satu ekspedisi untuk mendapat piagamnya.
- Peta menata pin otomatis: ukuran ikon menyesuaikan kepadatan dan nama provinsi yang bertabrakan disembunyikan.
- Daftar provinsi, koleksi bulu, dan pilihan provinsi di panel admin dikelompokkan per pulau.
- Pembaruan dari versi 1.2 memindahkan soal, bulu, jawaban, misi, dan provinsi terbuka kelas ke provinsi yang sesuai.

## Versi 1.2: game untuk umum

- Pemain memilih Kelas 1–6, lalu membuat profil sendiri: nama pemain, asal sekolah, dan avatar. Tidak ada PIN, kode kelas, atau nama sekolah yang dipasang.
- Setiap pemain mendapat **kode pemain** 6 huruf untuk lanjut di perangkat lain. Perangkat yang sama mengingat sampai 6 pemain.
- Kelas dikunci setelah profil dibuat (pindah kelas lewat admin), agar papan skor adil. Papan skor menampilkan asal sekolah.
- Panel guru diganti **panel admin** di situs terpisah: Pemain, Misi, Kelas sekarang, Nilai (dengan saringan asal sekolah), Akun admin.
- Nama tidak pantas ditolak otomatis; admin bisa menyembunyikan atau menghapus pemain.

## Baru di versi 1.1

- Soal contoh bermateri dan bertingkat kelas, sehingga kelas 1 dan kelas 2 tidak mendapat soal yang sama.
- Tahan untuk satu kelas penuh: jawaban di tengah provinsi tidak menyentuh spreadsheet, hasil per provinsi disimpan lewat antrean, dan menu **Uji beban** mengukur kesiapan server Anda.
- **Tugas** bertenggat per materi dan provinsi, **Kelas sekarang** (pantau langsung, aba-aba mulai, mode proyektor), dan **Nilai & hasil** (nilai per materi, tuntas/remedial, CSV, cetak).
- Pilihan papan skor per kelas, grafik kemajuan diri siswa, latihan soal yang salah.
- Akomodasi per siswa (waktu tambahan, soal selalu dibacakan), tes suara, unggah gambar dan rekam suara langsung dari form soal.

## Teknologi

HTML, CSS, dan JavaScript biasa (tanpa build). Three.js r149 dan qrcode-generator dimuat dari jsDelivr. Huruf: Fraunces, Lexend, Space Mono (Google Fonts). Backend: Google Apps Script + Google Sheets, dengan Gemini API (opsional) untuk Garuda Cilik.
