# Panduan Instalasi Ekspedisi Garuda Cilik

Perkiraan waktu: 45–60 menit. Kerjakan di laptop atau komputer. Yang Anda perlukan:

- Akun Google (sebaiknya akun Google Workspace for Education milik sekolah, karena kuotanya lebih besar)
- Akun GitHub (gratis)
- Berkas `ekspedisi-garuda-cilik.zip` (frontend) dan 8 berkas backend: `appsscript.json`, `Kode.gs`, `Permainan.gs`, `AI.gs`, `Guru.gs`, `Setup.gs`, `DataAwal.gs`, `BankSoal.gs`

> Sudah memasang versi 1.0? Tidak perlu memasang dari awal. Langsung ke bagian **D. Memperbarui dari versi 1.0**.

---

## A. Backend (Google Apps Script)

### A1. Buat proyek
1. Masuk ke browser dengan akun Google yang akan menjadi pemilik aplikasi.
2. Buka https://script.google.com/home/projects/create
3. Ganti judul `Proyek tanpa judul` menjadi **Ekspedisi Garuda Cilik Backend**.

### A2. Tampilkan `appsscript.json`
Klik ikon roda gigi **Setelan proyek**, centang **Tampilkan file manifes "appsscript.json" di editor**, lalu kembali ke **Editor**.

### A3. Tempel 8 berkas
| No | Berkas | Cara |
| --- | --- | --- |
| 1 | `appsscript.json` | Sudah ada. Ganti seluruh isinya |
| 2 | `Kode.gs` | Sudah ada (bawaan). Ganti seluruh isinya. Bila bernama `Code.gs`, ganti namanya menjadi `Kode` |
| 3 | `Permainan.gs` | Klik **+** → **Skrip** → beri nama `Permainan` → tempel isi |
| 4 | `AI.gs` | Sama seperti di atas |
| 5 | `Guru.gs` | Sama seperti di atas |
| 6 | `Setup.gs` | Sama seperti di atas |
| 7 | `DataAwal.gs` | Sama seperti di atas (wilayah, fakta, dan daftar materi) |
| 8 | `BankSoal.gs` | Sama seperti di atas (berkas terbesar, berisi 330 soal contoh) |

Simpan setiap berkas dengan **Ctrl+S**.

### A4. Jalankan `setup` sekali
1. Buka `Setup.gs`, pilih fungsi **setup** di bilah atas, lalu klik **Jalankan**.
2. Izinkan akses: **Tinjau izin** → pilih akun → **Lanjutan** → **Buka ... (tidak aman)** → **Izinkan**. Peringatan ini wajar untuk aplikasi buatan sendiri.
3. Tunggu sampai Log eksekusi menulis `SELESAI. Database: ...`

`setup` membuat folder Drive "Ekspedisi Garuda Cilik", spreadsheet database dengan 15 tab, 330 soal contoh (dikelompokkan per materi dan per kelas), 8 materi pelajaran, 6 kelas contoh (1A sampai 6A, satu per tingkat), 18 siswa contoh (3 per kelas), akun admin, dan tiga tugas terjadwal (simpan antrean jawaban tiap 5 menit, tutup sesi harian, dan email rekap mingguan).

### A5. Catat akun admin
Log eksekusi menampilkan:

```
AKUN ADMIN  -> email: anda@sekolah.sch.id | kata sandi: (acak)
Contoh siswa 1A (kode kelas SARANG1A): Adi | sandi: pisang, gajah, bintang (contoh)
Contoh siswa 2A (kode kelas SARANG2A): Lala | sandi: kucing, ikan, bulan (contoh)
Contoh siswa 3A (kode kelas SAYAP3A): Dimas | sandi: 2468 (contoh)
... (18 baris, satu untuk setiap siswa contoh)
```

| Kelas contoh | Jalur | Kode kelas | Siswa contoh |
|---|---|---|---|
| 1A | Sarang | SARANG1A (tidak perlu diketik) | Adi, Bunga, Citra |
| 2A | Sarang | SARANG2A (tidak perlu diketik) | Lala, Made, Nur |
| 3A | Sayap | SAYAP3A | Dimas, Eka, Fajar |
| 4A | Sayap | SAYAP4A | Oka, Putri, Raka |
| 5A | Angkasa | ANGKASA5A | Gita, Hana, Indra |
| 6A | Angkasa | ANGKASA6A | Sekar, Tegar, Wulan |

Sandi setiap siswa contoh dibuat acak dan hanya tertulis di Log eksekusi.

Simpan kata sandi admin sekarang. Kata sandi ini hanya tampil sekali. Bila hilang, jalankan fungsi `resetSandiAdmin` untuk membuat kata sandi baru.

### A6. Deploy sebagai Aplikasi Web
**Deploy** → **Deployment baru** → roda gigi → **Aplikasi web**:
- Jalankan sebagai: **Saya**
- Yang memiliki akses: **Siapa saja** (bukan "Siapa saja yang memiliki Akun Google")

Klik **Deploy**, lalu salin **URL Aplikasi web** yang berakhiran `/exec`.

### A7. Uji
Buka `URL_EXEC?action=ping` di browser. Berhasil bila tampil teks yang diawali `{"ok":true`.

---

## B. Frontend (GitHub Pages)

### B1. Ekstrak ZIP
Klik kanan `ekspedisi-garuda-cilik.zip` → **Extract All**. Hasilnya folder `ekspedisi-garuda-cilik` yang **langsung** berisi `index.html`, `guru.html`, folder `css`, dan folder `js`. **Folder inilah yang dikirim ke GitHub**, bukan folder induknya.

### B2. Isi `js/config.js`
Buka `js/config.js` dengan Notepad, ganti `TEMPEL_URL_EXEC_DI_SINI` dengan URL `/exec` dari langkah A6, lalu simpan.

```js
window.EGC_CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycb.../exec'
};
```

### B3. Siapkan Git (sekali saja)
Pasang Git dari https://git-scm.com/download/win, lalu di PowerShell:

```
git config --global user.name "Nama Anda"
git config --global user.email "email-github@anda.com"
```

### B4. Buat repository
Buka https://github.com/new → isi nama (misalnya `ekspedisi-garuda-cilik`) → **Public** → jangan centang README → **Create repository**.

### B5. Kirim isi folder
Buka folder `ekspedisi-garuda-cilik` di File Explorer, klik kolom alamat, ketik `powershell`, Enter. Lalu periksa dulu:

```
dir
```

Baris yang tampil **harus** memuat `index.html`, `css`, dan `js`. Bila yang tampil justru folder lain, Anda berada di folder yang salah. Setelah benar, jalankan satu per satu:

```
git init
git add .
git commit -m "Ekspedisi Garuda Cilik v1.0.0"
git branch -M main
git remote add origin https://github.com/USERNAME/ekspedisi-garuda-cilik.git
git push -u origin main
```

Bila diminta password, GitHub tidak menerima kata sandi akun. Buat Personal Access Token di https://github.com/settings/tokens (classic, centang **repo**), lalu tempel token itu sebagai password. Layar memang tidak menampilkan apa pun saat token ditempel.

### B6. Aktifkan GitHub Pages
Di repository: **Settings** → **Pages** → Source **Deploy from a branch** → Branch **main** dan **/ (root)** → **Save**. Centang **Enforce HTTPS**. Tunggu 1–2 menit sampai muncul `Your site is live at https://USERNAME.github.io/ekspedisi-garuda-cilik/`.

---

## C. Masuk pertama (admin)

1. Buka `https://USERNAME.github.io/ekspedisi-garuda-cilik/guru.html`, masuk dengan email dan kata sandi admin dari langkah A5.
2. **Akun saya** → ganti kata sandi.
3. **Pengaturan** → isi nama sekolah dan tahun ajaran.
4. **Pengaturan** → **Kunci API Gemini** (opsional, untuk Garuda Cilik): buat kunci gratis di https://aistudio.google.com/apikey, tempel, lalu **Simpan & uji kunci**. Tanpa kunci, Garuda Cilik tetap menjawab dengan fakta wilayah.
5. **Guru & kelas** → tambah guru (sistem memberi kata sandi sementara) dan kelas. Kelas contoh 1A sampai 6A boleh diganti nama, diganti kode masuknya, atau dinonaktifkan.
6. **Siswa** → pilih kelas → **Impor dari spreadsheet** (kolom Nama dan NIS) → **Cetak kartu**. Kartu berisi kode kelas dan PIN (kelas 3–6) atau 3 gambar sandi (kelas 1–2).
7. **Pengaturan** → **Batas tuntas** (bawaan 75). Dipakai di menu **Nilai & hasil** untuk menentukan siapa yang perlu remedial.
8. **Bank soal** → periksa 330 soal contoh. Tiap soal punya materi dan kelas (misalnya hanya kelas 1, atau semua kelas di jalurnya). Tambah soal sendiri, unggah foto atau rekam suara langsung dari form, atau buat draf dengan AI. **Daftar materi** untuk menambah bab pelajaran Anda.
9. **Uji beban** (admin) → jalankan sekali di luar jam pelajaran dengan 30 siswa tiruan. Hasilnya **Siap dipakai satu kelas** berarti server Google Anda sanggup melayani satu kelas penuh. Data uji dihapus otomatis.
10. Coba sebagai siswa di `https://USERNAME.github.io/ekspedisi-garuda-cilik/`.

### Dipakai saat mengajar

- **Tugas** → **Buat tugas**: pilih materi, wilayah, dan tenggat. Selama tugas berjalan, siswa hanya menjelajahi wilayah tugas dengan soal dari materi itu. Pratinjau di form menunjukkan jumlah soal tersedia per wilayah.
- **Kelas sekarang**: kartu tiap siswa diperbarui tiap 10 detik (sedang menjawab, perlu dicek, selesai, belum masuk). Tombol **Minta siswa menunggu** membuat siswa yang masuk melihat layar "Siap terbang!" sampai Anda menekan **Buka permainan sekarang**. **Mode proyektor** memperbesar tampilan untuk layar kelas.
- **Atur kelas**: buka wilayah bertahap, dan pilih papan skor yang dilihat siswa (semua, 5 besar, atau disembunyikan).
- **Siswa** → **Edit**: atur **waktu tambahan** (1,5×, 2×, atau tanpa batas) dan **soal selalu dibacakan** untuk siswa yang membutuhkan.
- **Nilai & hasil**: saring per tugas, materi, dan tanggal. Nilai = persentase jawaban benar, lengkap dengan nilai per materi, status tuntas/remedial, daftar siswa yang perlu remedial, unduh Excel (CSV), dan cetak rekap.
- Siswa yang pernah salah menjawab mendapat tombol **Latihan soal yang salah** (tanpa poin) di layar akhir dan di daftar wilayah.
- **Akun saya** → **Tes suara**: memeriksa apakah perangkat kelas punya suara Bahasa Indonesia untuk membacakan soal.

---

## D. Memperbarui

### Dari versi 1.0 ke 1.1 (data lama tetap aman)

1. Di Apps Script, ganti isi **7 berkas lama** dengan isi versi baru (`appsscript.json`, `Kode`, `Permainan`, `AI`, `Guru`, `Setup`, `DataAwal`).
2. Tambah berkas baru: **+** → **Skrip** → beri nama `BankSoal` → tempel isinya → simpan.
3. Buka `Setup.gs`, pilih fungsi **perbarui**, lalu klik **Jalankan**. Tunggu Log eksekusi menulis `PEMBARUAN SELESAI ke versi 1.1.0`. Fungsi ini menambah tab dan kolom baru, mengisi materi untuk soal lama, menambahkan 220 soal baru, memasang tugas terjadwal baru, dan tidak menghapus apa pun. Aman dijalankan lebih dari sekali.
4. **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tetap sama.
5. Ganti isi folder frontend Anda dengan isi ZIP baru, **kecuali** `js/config.js` (biarkan yang lama karena sudah berisi URL Anda), lalu `git add .` → `git commit -m "versi 1.1"` → `git push`.
6. Masuk ke panel guru, buka **Uji beban** untuk memastikan server siap.

### Perubahan rutin

- **Backend berubah**: tempel isi baru → **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tetap sama.
- **Frontend berubah**: dari folder `ekspedisi-garuda-cilik` jalankan `git add .` → `git commit -m "perubahan"` → `git push`. Tekan Ctrl+Shift+R bila tampilan masih versi lama.
- **Awal semester baru**: **Arsip & data** → **Arsipkan sekarang**. Data permainan pindah ke spreadsheet arsip dan papan skor kembali kosong.

---

## E. Jika ada masalah

| Yang terlihat | Penyebab dan solusi |
| --- | --- |
| "Alamat server belum diisi" | `js/config.js` belum diisi URL `/exec` (langkah B2), lalu push ulang |
| "Koneksi ke server terputus" | URL salah, atau akses deployment bukan **Siapa saja** |
| "Aplikasi belum disiapkan" | Fungsi `setup` belum dijalankan (langkah A4) |
| "... is not defined" saat menjalankan setup | Ada berkas yang belum ditempel atau belum disimpan |
| GitHub Pages 404 | `index.html` tidak berada di akar repository. Push ulang dari folder yang benar |
| Halaman tanpa warna | Folder `css`/`js` tidak ikut. Jangan unggah lewat tombol "Upload files", gunakan `git push` |
| "Server sedang sibuk" | Banyak siswa menekan tombol bersamaan. Tunggu beberapa detik; aplikasi mencoba ulang otomatis |
| Siswa: "Akun terkunci" | PIN salah 5 kali. Guru membuka kunci di menu **Siswa** atau tunggu 10 menit |
| Garuda Cilik hanya memberi fakta | Kunci API Gemini kosong atau salah, atau nama model tidak tersedia. Periksa di **Pengaturan** |
| Narasi suara tidak terdengar | Periksa volume dan mode senyap. Di Android, pasang suara Bahasa Indonesia di Pengaturan → Teks ke ucapan |
| Peta tampil datar (2D) | Mode ringan aktif otomatis di HP dengan memori kecil. Ubah lewat tombol peta di bilah atas |
| Lupa kata sandi admin | Jalankan fungsi `resetSandiAdmin` di Apps Script, lalu lihat Log eksekusi |
| `perbarui` gagal: "Urutan kolom tab … berubah" | Ada kolom yang dipindah atau disisipkan manual di spreadsheet. Kembalikan urutan kolom sesuai baris judul aslinya, lalu jalankan `perbarui` lagi |
| Siswa terus melihat "Siap terbang!" | Guru belum menekan **Buka permainan sekarang** di menu **Kelas sekarang** |
| Siswa tidak bisa membuka wilayah tertentu | Ada **Tugas** aktif yang membatasi wilayah. Ubah atau akhiri tugas di menu **Tugas** |
| Nilai belum muncul segera | Jawaban disimpan lewat antrean agar server tidak macet. Membuka **Nilai & hasil** langsung menyimpan antrean; selebihnya tersimpan paling lambat 5 menit |
| Hasil Uji beban "Lambat, tetapi berjalan" atau "Belum siap" | Coba lagi di luar jam sibuk. Saat mengajar, pakai **Minta siswa menunggu** lalu buka permainan agar siswa masuk bergelombang, atau gunakan akun Google Workspace sekolah |
| Unggah gambar ditolak "terlalu besar" | Gambar dikecilkan otomatis; bila masih ditolak, pakai foto dengan latar sederhana atau potong dulu. Rekaman suara maksimal 20 detik |

---

## F. Kuota yang perlu diketahui

- Apps Script melayani maksimal 30 eksekusi bersamaan per pengguna. Versi 1.1 membuat jawaban yang bukan akhir wilayah tidak menyentuh spreadsheet sama sekali, dan hasil per wilayah disimpan lewat antrean, sehingga satu kelas (±30 siswa) dapat bermain bersamaan. Pastikan dengan menu **Uji beban** di server Anda sendiri.
- Antrean memakai Script Properties (batas 50.000 baca/tulis per hari untuk akun biasa), cukup untuk beberapa kelas per hari.
- Akun Gmail biasa: 20.000 panggilan AI per hari dan email ke 100 penerima per hari. Akun Google Workspace memiliki kuota lebih besar.
