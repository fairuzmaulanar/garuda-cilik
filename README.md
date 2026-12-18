# Ekspedisi Garuda Cilik

*Kenali negerimu dari angkasa.*

Game kuis geografi dan budaya Indonesia untuk siswa SD kelas 1–6. Siswa terbang bersama Garuda Cilik di atas peta 3D Indonesia, menjawab soal di setiap wilayah, lalu mengumpulkan bulu sampai sayap Garuda lengkap.

## Isi folder ini (frontend untuk GitHub Pages)

| Berkas | Fungsi |
| --- | --- |
| `index.html` | Game siswa (layar masuk, peta, kuis, piagam) |
| `guru.html` | Panel guru dan admin |
| `verifikasi.html` | Halaman cek keaslian piagam (dibuka dari kode QR) |
| `css/style.css`, `css/guru.css` | Tampilan |
| `js/config.js` | **Wajib diisi**: URL Web App Apps Script (`/exec`) |
| `js/api.js` | Penghubung ke backend |
| `js/game.js` | Logika permainan siswa |
| `js/guru.js` | Logika panel guru |
| `js/peta.js`, `js/peta-data.js` | Peta 3D (Three.js) dan peta ringan 2D |
| `js/suara.js` | Efek suara dan narasi suara |
| `js/piagam.js` | Gambar sayap Garuda dan piagam ber-QR |

Berkas backend (`*.gs` dan `appsscript.json`) **tidak** ada di sini. Berkas itu ditempel ke Google Apps Script.

## Tiga jalur

| Jalur | Kelas | Ciri |
| --- | --- | --- |
| Sarang | 1–2 | Soal dibacakan, pilihan bergambar, tanpa batas waktu, kesempatan kedua, masuk dengan sandi 3 gambar |
| Sayap | 3–4 | 4 pilihan, 45 detik, bonus waktu, petunjuk AI |
| Angkasa | 5–6 | 4 pilihan, 30 detik, bonus waktu dan kombo, petunjuk AI |

## Cara memasang

Baca `PANDUAN-INSTALASI.md`. Ringkasnya:

1. Tempel 8 berkas backend ke Google Apps Script, jalankan `setup()`, lalu deploy sebagai Web App (akses: Siapa saja). Memperbarui dari versi 1.0: tempel berkas baru, jalankan `perbarui()`, lalu deploy versi baru.
2. Isi URL `/exec` di `js/config.js`.
3. Kirim **isi folder ini** ke GitHub, lalu aktifkan GitHub Pages (branch `main`, folder `/ (root)`).

## Baru di versi 1.1

- 330 soal contoh, masing-masing bermateri dan bertingkat kelas, sehingga kelas 1 dan kelas 2 tidak mendapat soal yang sama.
- Tahan untuk satu kelas penuh: jawaban di tengah wilayah tidak menyentuh spreadsheet, hasil per wilayah disimpan lewat antrean, dan menu **Uji beban** mengukur kesiapan server Anda.
- **Tugas** bertenggat per materi dan wilayah, **Kelas sekarang** (pantau langsung, aba-aba mulai, mode proyektor), dan **Nilai & hasil** (nilai per materi, tuntas/remedial, CSV, cetak).
- Pilihan papan skor per kelas, grafik kemajuan diri siswa, latihan soal yang salah.
- Akomodasi per siswa (waktu tambahan, soal selalu dibacakan), tes suara, unggah gambar dan rekam suara langsung dari form soal.

## Teknologi

HTML, CSS, dan JavaScript biasa (tanpa build). Three.js r149 dan qrcode-generator dimuat dari jsDelivr. Huruf: Fraunces, Lexend, Space Mono (Google Fonts). Backend: Google Apps Script + Google Sheets, dengan Gemini API (opsional) untuk Garuda Cilik.
