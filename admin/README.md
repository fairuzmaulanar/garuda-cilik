# Ekspedisi Garuda Cilik · Panel Admin

Situs khusus pengelola game **Ekspedisi Garuda Cilik**. Situs game untuk umum ada di repository terpisah (`ekspedisi-garuda-cilik`); folder ini hanya berisi panel admin.

## Isi folder ini (situs PANEL ADMIN untuk GitHub Pages)

| Berkas | Fungsi |
| --- | --- |
| `index.html` | Halaman masuk dan panel admin |
| `css/style.css`, `css/admin.css` | Tampilan |
| `js/config.js` | **Wajib diisi**: URL Web App Apps Script (`/exec`), sama dengan di folder game. `GAME_URL` opsional |
| `js/api.js` | Penghubung ke backend |
| `js/admin.js` | Logika panel admin |
| `js/suara.js` | Tes suara perangkat |

Berkas backend (`*.gs` dan `appsscript.json`) **tidak** ada di sini. Berkas itu ditempel ke Google Apps Script.

## Cara memasang

Baca `PANDUAN-INSTALASI.md` bagian B. Ringkasnya:

1. Isi `js/config.js` dengan URL `/exec` yang sama seperti di folder game.
2. Buat repository kedua di GitHub bernama `ekspedisi-garuda-cilik-admin` (Public, tanpa README).
3. Dari folder **ini** (yang langsung berisi `index.html`), jalankan `git init` → `git add .` → `git commit` → `git branch -M main` → `git remote add origin …` → `git push -u origin main`.
4. Aktifkan GitHub Pages (branch `main`, folder `/ (root)`). Panel admin terbuka di `https://USERNAME.github.io/ekspedisi-garuda-cilik-admin/`.

Keamanan tetap dijaga di server: setiap aksi admin memerlukan email dan kata sandi admin. Memisahkan situs hanya membuat halaman admin tidak ikut tampil di situs game.
