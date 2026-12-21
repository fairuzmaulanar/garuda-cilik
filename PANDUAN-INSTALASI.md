# Panduan Instalasi Ekspedisi Garuda Cilik

Perkiraan waktu: 45–60 menit. Kerjakan di laptop atau komputer. Yang Anda perlukan:

- Akun Google (akun Google Workspace punya kuota lebih besar, cocok bila pemainnya banyak)
- Akun GitHub (gratis)
- Dua ZIP frontend: `ekspedisi-garuda-cilik.zip` (situs **game** untuk umum) dan `ekspedisi-garuda-cilik-admin.zip` (situs **panel admin**)
- 8 berkas backend: `appsscript.json`, `Kode.gs`, `Permainan.gs`, `AI.gs`, `Admin.gs`, `Setup.gs`, `DataAwal.gs`, `BankSoal.gs`

Versi 1.3 adalah **game terbuka untuk umum** dengan peta **38 provinsi Indonesia**. Setiap provinsi punya soal sendiri tentang budaya, alam, kuliner, dan sejarahnya di ketiga jalur (Sarang, Sayap, Angkasa). Pemain memilih Kelas 1–6, lalu membuat profil sendiri (nama, asal sekolah, avatar) dan mendapat **kode pemain** untuk lanjut di perangkat lain. Tidak ada nama sekolah yang dipasang di aplikasi. Panel pengelolaan hanya untuk **admin** dan berada di **situs terpisah**, jadi situs game tidak memuat halaman admin.

```
Situs game  : https://USERNAME.github.io/ekspedisi-garuda-cilik/        (dibagikan ke siapa saja)
Panel admin : https://USERNAME.github.io/ekspedisi-garuda-cilik-admin/  (hanya untuk admin)
Keduanya memakai server Apps Script yang sama (URL /exec yang sama).
```

> Sudah memasang versi sebelumnya (1.0, 1.1, atau 1.2)? Tidak perlu memasang dari awal. Langsung ke bagian **D. Memperbarui**.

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
| 5 | `Admin.gs` | Sama seperti di atas |
| 6 | `Setup.gs` | Sama seperti di atas |
| 7 | `DataAwal.gs` | Sama seperti di atas (38 provinsi, ibu kota, fakta, dan daftar materi) |
| 8 | `BankSoal.gs` | Sama seperti di atas (berkas terbesar, berisi 672 soal contoh untuk 38 provinsi) |

Simpan setiap berkas dengan **Ctrl+S**.

### A4. Jalankan `setup` sekali
1. Buka `Setup.gs`, pilih fungsi **setup** di bilah atas, lalu klik **Jalankan**.
2. Izinkan akses: **Tinjau izin** → pilih akun → **Lanjutan** → **Buka ... (tidak aman)** → **Izinkan**. Peringatan ini wajar untuk aplikasi buatan sendiri.
3. Tunggu sampai Log eksekusi menulis `SELESAI. Database: ...`

`setup` membuat folder Drive "Ekspedisi Garuda Cilik", spreadsheet database dengan 15 tab, 38 provinsi, 672 soal contoh (minimal 3 soal per provinsi di setiap jalur, dikelompokkan per materi dan per kelas), 8 materi pelajaran, Kelas 1 sampai Kelas 6 untuk umum, akun admin, dan tiga tugas terjadwal (simpan antrean jawaban tiap 5 menit, tutup sesi harian, dan email rekap mingguan ke admin). Tidak ada siswa contoh: pemain membuat profil sendiri di halaman game.

### A5. Catat akun admin
Log eksekusi menampilkan:

```
AKUN ADMIN  -> email: anda@gmail.com | kata sandi: (acak)
Segera ganti kata sandi admin setelah masuk ke panel admin (admin.html).
Kelas 1 sampai Kelas 6 sudah siap. Pemain membuat profil sendiri di halaman game.
```

Simpan kata sandi admin sekarang. Kata sandi ini hanya tampil sekali. Bila hilang, jalankan fungsi `resetSandiAdmin` untuk membuat kata sandi baru.

### A6. Deploy sebagai Aplikasi Web
**Deploy** → **Deployment baru** → roda gigi → **Aplikasi web**:
- Jalankan sebagai: **Saya**
- Yang memiliki akses: **Siapa saja** (bukan "Siapa saja yang memiliki Akun Google")

Klik **Deploy**, lalu salin **URL Aplikasi web** yang berakhiran `/exec`.

### A7. Uji
Buka `URL_EXEC?action=ping` di browser. Berhasil bila tampil teks yang diawali `{"ok":true`.

---

## B. Frontend (GitHub Pages): dua repository terpisah

Ada **dua folder** dan **dua repository**. Langkahnya sama, hanya folder dan nama repository yang berbeda. Kerjakan game dulu, lalu admin.

| | Situs game | Situs panel admin |
| --- | --- | --- |
| ZIP | `ekspedisi-garuda-cilik.zip` | `ekspedisi-garuda-cilik-admin.zip` |
| Folder tempat `git init` | `ekspedisi-garuda-cilik` | `ekspedisi-garuda-cilik-admin` |
| Isi folder (hasil `dir`) | `index.html`, `verifikasi.html`, `css`, `js` | `index.html`, `css`, `js` |
| Nama repository GitHub | `ekspedisi-garuda-cilik` | `ekspedisi-garuda-cilik-admin` |

### B1. Ekstrak kedua ZIP
Klik kanan masing-masing ZIP → **Extract All**. Hasilnya dua folder yang **langsung** berisi `index.html`, folder `css`, dan folder `js`. Masing-masing folder itulah yang dikirim ke GitHub, bukan folder induknya.

### B2. Isi `js/config.js` di kedua folder
Buka `js/config.js` dengan Notepad, ganti `TEMPEL_URL_EXEC_DI_SINI` dengan URL `/exec` dari langkah A6, lalu simpan. Lakukan di folder **game** dan folder **admin**; URL-nya sama.

```js
window.EGC_CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycb.../exec'
};
```

Di folder admin ada isian tambahan `GAME_URL` (opsional). Bila diisi alamat situs game, halaman masuk admin menampilkan tautan **Buka halaman game**. Situs game sengaja tidak punya tautan ke panel admin.

### B3. Siapkan Git (sekali saja)
Pasang Git dari https://git-scm.com/download/win, lalu di PowerShell:

```
git config --global user.name "Nama Anda"
git config --global user.email "email-github@anda.com"
```

### B4. Buat dua repository
Buka https://github.com/new dua kali:
1. Nama `ekspedisi-garuda-cilik` → **Public** → jangan centang README → **Create repository**.
2. Nama `ekspedisi-garuda-cilik-admin` → **Public** → jangan centang README → **Create repository**.

> Repository admin juga harus **Public** karena GitHub Pages gratis hanya untuk repository publik. Ini aman: isinya hanya tampilan, tanpa kata sandi atau kunci. Setiap aksi admin tetap memerlukan email dan kata sandi admin di server.

### B5. Kirim folder game
Buka folder `ekspedisi-garuda-cilik` di File Explorer, klik kolom alamat, ketik `powershell`, Enter. Periksa dulu:

```
dir
```

Harus terlihat `index.html`, `verifikasi.html`, `css`, dan `js`. Setelah benar, jalankan satu per satu:

```
git init
git add .
git commit -m "Ekspedisi Garuda Cilik v1.3.0"
git branch -M main
git remote add origin https://github.com/USERNAME/ekspedisi-garuda-cilik.git
git push -u origin main
```

Bila diminta password, GitHub tidak menerima kata sandi akun. Buat Personal Access Token di https://github.com/settings/tokens (classic, centang **repo**), lalu tempel token itu sebagai password. Layar memang tidak menampilkan apa pun saat token ditempel.

### B6. Kirim folder admin
Tutup PowerShell. Buka folder `ekspedisi-garuda-cilik-admin`, klik kolom alamat, ketik `powershell`, Enter. Periksa dulu dengan `dir`: harus terlihat `index.html`, `css`, dan `js`. Lalu:

```
git init
git add .
git commit -m "Panel admin Ekspedisi Garuda Cilik v1.3.0"
git branch -M main
git remote add origin https://github.com/USERNAME/ekspedisi-garuda-cilik-admin.git
git push -u origin main
```

> Jangan jalankan perintah ini di folder game. Bila keliru, muncul `remote origin already exists` atau isi game tertimpa. Pastikan judul jendela PowerShell menunjukkan folder `...-admin`.

### B7. Aktifkan GitHub Pages di kedua repository
Untuk **masing-masing** repository: **Settings** → **Pages** → Source **Deploy from a branch** → Branch **main** dan **/ (root)** → **Save**. Centang **Enforce HTTPS**. Tunggu 1–2 menit sampai muncul:

- `Your site is live at https://USERNAME.github.io/ekspedisi-garuda-cilik/` (game)
- `Your site is live at https://USERNAME.github.io/ekspedisi-garuda-cilik-admin/` (admin)

### B8. Memperbarui nanti
Setiap perubahan dikirim dari foldernya masing-masing: `git add .` → `git commit -m "perubahan"` → `git push`. Perubahan game tidak memengaruhi admin, dan sebaliknya.

---

## C. Masuk pertama (admin)

1. Buka situs admin `https://USERNAME.github.io/ekspedisi-garuda-cilik-admin/`, masuk dengan **email admin** dan **kata sandi admin** dari langkah A5. Simpan alamat ini sebagai bookmark; situs game tidak menautkannya.
2. **Akun saya** → ganti kata sandi.
3. **Pengaturan** → **Batas tuntas** (bawaan 75), dipakai di menu **Nilai & hasil** untuk menentukan siapa yang perlu remedial.
4. **Pengaturan** → **Kunci API Gemini** (opsional, untuk Garuda Cilik): buat kunci gratis di https://aistudio.google.com/apikey, tempel, lalu **Simpan & uji kunci**. Tanpa kunci, Garuda Cilik tetap menjawab dengan fakta provinsi.
5. **Akun admin** → tambah admin lain bila perlu (sistem memberi kata sandi sementara). Semua admin punya hak yang sama.
6. **Bank soal** → periksa 672 soal contoh (saring per provinsi; daftar provinsi dikelompokkan per pulau). Tiap soal punya materi dan kelas (misalnya hanya kelas 1, atau semua kelas di jalurnya). Tambah soal sendiri, unggah foto atau rekam suara langsung dari form, atau buat draf dengan AI. **Daftar materi** untuk menambah bab pelajaran.
7. **Uji beban** → jalankan sekali di luar jam sibuk dengan 30 pemain tiruan. Hasil **Siap dipakai satu kelas** berarti server Google Anda sanggup melayani ±30 pemain bersamaan. Data uji dihapus otomatis.
8. Coba sebagai pemain di `https://USERNAME.github.io/ekspedisi-garuda-cilik/`: pilih kelas, isi nama dan asal sekolah, pilih avatar, lalu **Kepakkan Sayap!**. Catat kode pemain yang muncul.

### Cara pemain masuk

- **Pertama kali**: pilih Kelas 1–6 → isi **Nama pemain** (wajib, cukup nama panggilan) dan **Asal sekolah** (boleh kosong) → pilih avatar → **Kepakkan Sayap!**. Muncul **kode pemain** 6 huruf, misalnya `K7M-2QX`.
- **Kelas dikunci**: setelah profil dibuat, kelas tidak bisa diganti pemain sendiri agar papan skor adil. Admin bisa memindahkannya (misalnya naik kelas) di menu **Pemain** → **Edit**.
- **Kembali di perangkat yang sama**: halaman depan langsung menampilkan **Lanjutkan sebagai** beserta nama pemain. Satu perangkat bisa menyimpan sampai 6 pemain (cocok untuk HP keluarga atau laptop sekolah).
- **Di perangkat lain**: **Sudah punya kode pemain?** → ketik kodenya. Kode juga bisa dilihat lagi di menu **Koleksi** saat bermain.
- **Lupa kode**: admin membuka **Pemain** → **Kode baru**. Kode lama langsung tidak berlaku.

### Mengelola permainan

- **Pemain**: cari per nama atau asal sekolah, ubah nama, pindah kelas, beri **waktu tambahan** (1,5×, 2×, tanpa batas) atau **soal selalu dibacakan**, **Sembunyikan** dari papan skor (misalnya nama yang tidak pantas), atau **Hapus**. Nama dengan kata kasar sudah ditolak otomatis saat pendaftaran.
- **Misi**: arahkan semua pemain satu kelas ke materi dan provinsi tertentu sampai tenggat. Centang nama pulau untuk memilih semua provinsinya sekaligus. Pratinjau di form menunjukkan jumlah soal tersedia per provinsi.
- **Kelas sekarang**: pemain yang aktif 3 jam terakhir, diperbarui tiap 10 detik. **Jeda permainan** membuat pemain yang masuk melihat layar "Siap terbang!" sampai Anda menekan **Buka permainan sekarang**. **Mode proyektor** memperbesar tampilan.
- **Atur kelas**: buka provinsi bertahap (misalnya satu pulau sesuai bab yang sedang dipelajari), dan pilih papan skor yang dilihat pemain (semua, 5 besar, atau disembunyikan).
- **Nilai & hasil**: saring per misi, materi, asal sekolah, dan tanggal. Hanya pemain yang bermain di rentang itu yang tampil, lengkap dengan nilai per materi, status tuntas/remedial, unduh Excel (CSV), dan cetak rekap.
- Pemain yang pernah salah menjawab mendapat tombol **Latihan soal yang salah** (tanpa poin).
- **Akun saya** → **Tes suara**: memeriksa apakah perangkat punya suara Bahasa Indonesia untuk membacakan soal.

### Cara bermain: 38 provinsi dan piagam per pulau

- Peta berisi **38 provinsi**. Setiap provinsi yang tuntas memberi **satu bulu**; bulu emas bila semua soalnya benar. Bilah di atas peta menunjukkan jumlah bulu dan kemajuan per pulau.
- Bila semua provinsi di satu pulau tuntas dalam satu ekspedisi, pemain mendapat **Piagam Penjelajah** pulau itu (Sumatera, Jawa, Bali & Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Papua) saat menekan **Selesai**. Satu ekspedisi bisa menghasilkan beberapa piagam.
- **Pangkat** dihitung dari mutu jawaban di provinsi yang sudah dibuka, bukan dari banyaknya provinsi, jadi ekspedisi pendek pun bisa meraih Garuda Emas.
- Target jangka panjang: mengumpulkan **38 bulu** dari seluruh provinsi (terlihat di menu **Koleksi**).

### Data contoh (opsional)

Game yang baru dipasang masih kosong: papan skor, dashboard, nilai, analitik, dan misi belum berisi apa pun. Untuk mengisinya dengan contoh:

1. Pastikan fungsi `perbarui` (bila memperbarui) atau `setup` sudah dijalankan, sehingga Kelas 1–6 sudah ada.
2. Di Apps Script, buka `Setup.gs`, pilih fungsi **`isiDataContoh`**, lalu klik **▷ Jalankan**.
3. Log eksekusi menulis `DATA CONTOH SIAP: 45 pemain, … ekspedisi, … misi (sudah selesai).`

Yang dibuat: 45 pemain di Kelas 1–6, riwayat bermain 4 minggu terakhir, jawaban, bulu, piagam per pulau, dan satu misi yang sudah selesai per kelas. Skor contoh sengaja sedang (benar 50–85%), jadi pemain sungguhan tetap bisa menyalip. Misi contoh semuanya sudah lewat tenggat, sehingga tidak mengubah permainan pemain sungguhan. Tidak perlu deploy ulang.

Untuk membuang semua data contoh, jalankan **`hapusDataContoh`** dengan cara yang sama. Pemain sungguhan tidak ikut terhapus, karena semua data contoh memakai ID berawalan `DC`. Menjalankan `isiDataContoh` lagi akan mengganti data contoh lama, bukan menggandakannya.

### Pasang di HP (aplikasi)

Game bisa dipasang di layar utama HP seperti aplikasi (PWA): ikon Garuda Cilik, terbuka layar penuh tanpa bilah alamat. Tidak perlu Play Store. Syaratnya situs dibuka lewat `https://` (GitHub Pages dan Vercel sudah otomatis).

- **Android (Chrome)**: tombol **📲 Pasang di HP** muncul di bagian bawah layar masuk. Bisa juga lewat menu **⋮** → **Instal aplikasi** / **Tambahkan ke layar utama**.
- **iPhone/iPad (Safari)**: tombol **📲 Pasang di HP** menampilkan petunjuk: **Bagikan** → **Tambahkan ke Layar Utama** → **Tambah**. Di iPhone, aplikasi di layar utama menyimpan data terpisah dari Safari, jadi pemain masuk lagi dengan **kode pemain** (ada di menu Koleksi).
- **Laptop (Chrome/Edge)**: ikon pasang muncul di ujung kanan bilah alamat.

Pembaruan tetap otomatis: saat online, game selalu mengambil versi terbaru yang Anda push. Salinan di HP hanya dipakai saat tidak ada internet, dan saat itu game menampilkan pesan untuk memeriksa koneksi. Panel admin tidak ikut dipasang dan tidak disimpan di cache.

Berkas yang mengatur ini ada di situs game: `manifest.json`, `sw.js`, `js/pwa.js`, dan folder `icons/`. Jangan dihapus.

### Privasi anak

Papan skor bersifat umum. Form profil mengingatkan pemain memakai **nama panggilan saja**, nama tidak boleh berisi angka (mencegah nomor HP), dan admin bisa menyembunyikan atau menghapus pemain kapan saja. Asal sekolah boleh dikosongkan.

---

## D. Memperbarui

### Ke versi 1.3 dari versi 1.2 (38 provinsi, data lama tetap tersimpan)

Kerjakan saat tidak ada yang sedang bermain, karena ekspedisi yang sedang berjalan akan ditutup.

1. Di Apps Script, ganti **seluruh isi** enam berkas ini dengan versi baru: `Kode`, `Permainan`, `AI`, `Setup`, `DataAwal`, dan `BankSoal`. Berkas `Admin` dan `appsscript.json` tidak berubah. Simpan dengan **Ctrl+S**.
2. Buka `Setup.gs`, pilih fungsi **perbarui**, lalu klik **Jalankan**. Tunggu Log eksekusi menulis `PEMBARUAN SELESAI ke versi 1.3.0`. Aman dijalankan lebih dari sekali.
3. **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tetap sama. Lakukan segera setelah langkah 2.
4. **Frontend**: salin isi ZIP baru ke folder repository Anda **kecuali** `js/config.js` (biarkan yang lama karena sudah berisi URL Anda), lalu `git add .` → `git commit -m "versi 1.3: 38 provinsi"` → `git push`. Lakukan untuk situs game dan situs admin.
5. Buka game, tekan **Ctrl+Shift+R** (di HP: tutup aplikasi lalu buka lagi). Peta sekarang berisi 38 provinsi.

Yang dilakukan `perbarui` dari versi 1.2:

| Bagian | Perubahan |
| --- | --- |
| Tab Wilayah | 11 wilayah pulau diganti **38 provinsi**, lengkap dengan kolom `pulau` dan `ibu_kota` |
| Soal bawaan | Dipindah ke provinsi sesuai isinya (misalnya soal Jam Gadang ke Sumatera Barat), lalu 342 soal provinsi baru ditambahkan |
| Soal buatan admin | Soal di wilayah yang dihapus pindah ke provinsi pengganti: Sumatera → Sumatera Utara, Pulau Jawa → Jawa Barat, Nusa Tenggara → NTT, Kalimantan → Kalimantan Barat, Sulawesi → Sulawesi Selatan. Periksa dan sesuaikan provinsinya di **Bank soal** |
| Bulu pemain | Bulu dari wilayah yang dihapus menjadi bulu provinsi penggantinya, jadi jumlah bulu tidak berkurang |
| Jawaban lama | Ikut pindah ke provinsi soalnya, sehingga analitik per provinsi tetap terisi |
| Atur kelas & misi | Wilayah yang dibuka diperluas ke semua provinsinya (misalnya Sumatera → 10 provinsi Sumatera) |
| Jalur Angkasa | 3 soal per provinsi (sebelumnya 4 soal per wilayah), supaya satu pulau bisa dituntaskan dalam satu jam pelajaran |
| Ekspedisi berjalan | Ditutup. Pemain mulai ekspedisi baru dengan peta provinsi; kode pemain tetap berlaku |
| Piagam | Tab Piagam mendapat kolom `pulau` dan `jumlah_wilayah`. Piagam lama tetap sah |

Sudah mengisi data contoh di versi 1.2? Jalankan **`isiDataContoh`** lagi setelah `perbarui` agar data contoh memakai provinsi.

### Ke versi 1.3 dari versi 1.0 atau 1.1 (data lama tetap tersimpan)

1. Di Apps Script, **hapus berkas `Guru.gs`**: klik **⋮** di samping namanya → **Hapus**. Isinya sudah diganti `Admin.gs`; bila dibiarkan, Apps Script akan bingung karena ada fungsi ganda.
2. Ganti isi berkas lama dengan versi baru: `appsscript.json`, `Kode`, `Permainan`, `AI`, `Setup`, `DataAwal` (dan `BankSoal` bila sudah ada).
3. Tambah berkas baru: **+** → **Skrip** → `Admin` → tempel isinya. Dari versi 1.0, tambah juga `BankSoal`.
4. Buka `Setup.gs`, pilih fungsi **perbarui**, lalu klik **Jalankan**. Tunggu Log eksekusi menulis `PEMBARUAN SELESAI ke versi 1.3.0`. Aman dijalankan lebih dari sekali.
5. **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tetap sama.
6. **Repository game yang lama**: hapus `guru.html`, `admin.html`, `js/guru.js`, `js/admin.js`, `css/guru.css`, dan `css/admin.css` (mana yang ada). Salin isi ZIP game baru ke folder itu **kecuali** `js/config.js` (biarkan yang lama karena sudah berisi URL Anda), lalu `git add .` → `git commit -m "versi 1.3"` → `git push`.
7. **Repository admin baru**: ikuti langkah B2 (isi `js/config.js`), B4 nomor 2, B6, dan B7 untuk folder `ekspedisi-garuda-cilik-admin`.
8. Panel sekarang di `https://USERNAME.github.io/ekspedisi-garuda-cilik-admin/`. Masuk dengan email dan kata sandi admin yang lama.

Yang dilakukan `perbarui`:

| Bagian | Perubahan |
| --- | --- |
| Tab Guru | Berganti nama menjadi **Admin**. Akun berperan guru dinonaktifkan; admin tetap bisa masuk |
| Kelas | **Kelas 1–6** umum dibuat. Kelas lama berkode (1A, 3B, dst.) dinonaktifkan, datanya tetap ada |
| Siswa lama | Datanya tetap tersimpan, tetapi tidak bisa masuk dengan PIN lagi. Mereka membuat profil baru di halaman game |
| Pengaturan | Nama sekolah dan tahun ajaran dihapus. Batas tuntas tetap |
| Soal & materi | Dari versi 1.0: materi diisi untuk soal lama. Soal lama dipindah ke provinsinya dan soal provinsi baru ditambahkan sampai 672 soal |
| Peta | 11 wilayah diganti 38 provinsi (lihat tabel versi 1.2 di atas) |
| Keamanan | Rahasia kode pemain dibuat di Script Properties |

### Perubahan rutin

- **Backend berubah**: tempel isi baru → **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tetap sama.
- **Frontend berubah**: dari folder `ekspedisi-garuda-cilik` jalankan `git add .` → `git commit -m "perubahan"` → `git push`. Tekan Ctrl+Shift+R bila tampilan masih versi lama.
- **Mulai musim baru**: **Arsip & data** → **Arsipkan sekarang**. Data permainan pindah ke spreadsheet arsip dan papan skor kembali kosong. Profil dan kode pemain tetap berlaku.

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
| "Server sedang sibuk" | Banyak pemain menekan tombol bersamaan. Tunggu beberapa detik; aplikasi mencoba ulang otomatis |
| "Kode pemain tidak ditemukan" | Kode salah ketik, atau admin sudah membuat kode baru/menghapus pemain. Admin bisa membuat kode baru di menu **Pemain** |
| "Terlalu banyak kode yang salah" | Lebih dari 60 kode salah dalam satu menit dari semua pemain (perlindungan tebak-tebakan). Tunggu 1 menit |
| "Nama hanya boleh berisi huruf" / "Nama itu tidak bisa dipakai" | Nama berisi angka, simbol, atau kata kasar. Pakai nama panggilan biasa |
| Pemain ingin pindah kelas | Kelas dikunci. Admin: **Pemain** → **Edit** → **Kelas** |
| Panel guru (`guru.html`) atau `admin.html` di situs game tidak ada lagi | Sejak versi 1.2 panel admin berada di situs terpisah: `https://USERNAME.github.io/ekspedisi-garuda-cilik-admin/` |
| Tombol **Pasang di HP** tidak muncul | Game sudah terpasang, browser belum mengizinkan (buka beberapa kali, tunggu sebentar), atau browser tidak mendukung (mis. Firefox di laptop). Di Android bisa lewat menu **⋮** → **Instal aplikasi**. Situs harus dibuka lewat `https://` |
| Aplikasi di iPhone meminta membuat profil lagi | Wajar: aplikasi di layar utama iPhone tidak berbagi data dengan Safari. Pilih **Sudah punya kode pemain?** dan masukkan kode pemain |
| Papan skor dan panel admin masih kosong | Wajar untuk game baru. Jalankan `isiDataContoh` di `Setup.gs` (lihat bagian C, Data contoh), atau tunggu pemain sungguhan bermain |
| Situs admin 404 | Repository admin belum diaktifkan GitHub Pages (B7), atau `git init` dijalankan di folder yang salah sehingga `index.html` tidak di akar repository admin |
| `remote origin already exists` saat mengirim folder admin | PowerShell masih terbuka di folder game. Tutup, buka PowerShell dari folder `ekspedisi-garuda-cilik-admin`, lalu ulangi B6 |
| Garuda Cilik hanya memberi fakta | Kunci API Gemini kosong atau salah, atau nama model tidak tersedia. Periksa di **Pengaturan** |
| Narasi suara tidak terdengar | Periksa volume dan mode senyap. Di Android, pasang suara Bahasa Indonesia di Pengaturan → Teks ke ucapan |
| Peta tampil datar (2D) | Mode ringan aktif otomatis di HP dengan memori kecil. Ubah lewat tombol peta di bilah atas |
| Lupa kata sandi admin | Jalankan fungsi `resetSandiAdmin` di Apps Script, lalu lihat Log eksekusi |
| `perbarui` gagal: "Urutan kolom tab … berubah" | Ada kolom yang dipindah atau disisipkan manual di spreadsheet. Kembalikan urutan kolom sesuai baris judul aslinya, lalu jalankan `perbarui` lagi |
| Pemain terus melihat "Siap terbang!" | Permainan kelasnya sedang dijeda. Admin menekan **Buka permainan sekarang** di menu **Kelas sekarang** |
| Pemain tidak bisa membuka provinsi tertentu | Ada **Misi** aktif yang membatasi provinsi, atau provinsi itu belum dicentang di **Atur kelas**. Ubah atau akhiri misinya di menu **Misi** |
| Peta masih menampilkan 11 wilayah lama | Fungsi `perbarui` belum dijalankan, atau deployment belum diperbarui ke **Versi baru**. Ulangi langkah D versi 1.3 nomor 2 dan 3, lalu tekan Ctrl+Shift+R |
| Nama provinsi di peta tidak semuanya tampil | Wajar: nama yang bertabrakan disembunyikan agar peta tetap rapi. Perbesar peta (cubit atau roda tetikus), sentuh pin, atau buka menu **Daftar provinsi** |
| Pemain menuntaskan banyak provinsi tetapi tidak dapat piagam | Piagam diberikan per pulau: semua provinsi di pulau itu harus tuntas dalam **satu ekspedisi**. Layar akhir memberi tahu berapa provinsi lagi yang kurang |
| Nilai belum muncul segera | Jawaban disimpan lewat antrean agar server tidak macet. Membuka **Nilai & hasil** langsung menyimpan antrean; selebihnya tersimpan paling lambat 5 menit |
| Hasil Uji beban "Lambat, tetapi berjalan" atau "Belum siap" | Coba lagi di luar jam sibuk. Saat ramai, pakai **Jeda permainan** lalu buka lagi agar pemain masuk bergelombang, atau gunakan akun Google Workspace |
| Unggah gambar ditolak "terlalu besar" | Gambar dikecilkan otomatis; bila masih ditolak, pakai foto dengan latar sederhana atau potong dulu. Rekaman suara maksimal 20 detik |

---

## F. Kuota yang perlu diketahui

- Apps Script melayani maksimal 30 eksekusi bersamaan per pengguna. Jawaban yang bukan akhir provinsi tidak menyentuh spreadsheet sama sekali, dan hasil per provinsi disimpan lewat antrean, sehingga ±30 pemain dapat bermain bersamaan. Pastikan dengan menu **Uji beban** di server Anda sendiri.
- Pendaftaran profil dibatasi 120 pemain baru per menit untuk menahan banjir pendaftaran palsu.
- Antrean memakai Script Properties (batas 50.000 baca/tulis per hari untuk akun biasa), cukup untuk beberapa kelas per hari.
- Akun Gmail biasa: 20.000 panggilan AI per hari dan email ke 100 penerima per hari. Akun Google Workspace memiliki kuota lebih besar.
