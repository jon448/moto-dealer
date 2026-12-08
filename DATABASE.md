# Database MotoDeal

App memakai MySQL untuk menyimpan katalog model yang disinkronkan dari API asli NHTSA vPIC. Aplikasi Ionic memanggil backend Node.js; jangan hubungkan aplikasi secara langsung ke MySQL.

## Siapkan database dengan phpMyAdmin

1. Buka phpMyAdmin dan pilih tab **Import**.
2. Pilih file `database/schema.sql` dari proyek ini lalu klik **Import**.
3. Pastikan database `motodeal_db` dan tabel `motorcycle_models` sudah muncul.
4. Jika tabel sudah pernah dibuat, import `database/migrations/001_add_motor_images.sql` untuk menambahkan kolom foto.

Tabel menyimpan data model dari NHTSA vPIC dan foto/atribusi yang ditemukan dari Wikimedia Commons. Harga tidak tersedia dari API motor, jadi tidak dibuat-buat. Kategori aplikasi merupakan perkiraan dari nama model karena NHTSA hanya memberikan tipe umum “Motorcycle”.

Foto dicari saat kartu motor terlihat, lalu URL, atribusi, dan lisensinya disimpan di database. Jika Wikimedia Commons tidak memiliki foto yang cocok, aplikasi tetap menampilkan placeholder.

## Jalankan backend dan aplikasi

1. Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial MySQL.
2. Jalankan `npm install` jika dependensi belum terpasang.
3. Jalankan backend dengan `npm run server`.
4. Di terminal lain, jalankan Ionic/Vite dengan `npm run dev`.
5. Backend tersedia di `http://localhost:3001`; katalog API ada di `/api/motors` dan pemeriksaan koneksi di `/api/health`.

Backend menyinkronkan data dari NHTSA vPIC bila database kosong atau sinkronisasi terakhir lebih lama dari 24 jam. Jika sumber eksternal sedang tidak tersedia, backend dapat menyajikan data API yang tersimpan sebelumnya dan menandainya sebagai data lama.

MySQL bersifat opsional. Jika variabel MySQL tidak disetel, backend tetap melayani katalog dengan mengambil model tahun 2024 dari NHTSA vPIC dan menyimpannya sementara di memori. Cache memori akan hilang saat proses dimulai ulang.

## Deployment

### Railway

Proyek ini dapat dijalankan sebagai satu layanan Railway: Dockerfile membangun frontend dan menjalankan backend Node.js yang menyajikan keduanya. Tambahkan layanan MySQL terpisah di project Railway yang sama.

1. Deploy repository ini ke Railway. Railway akan menggunakan `Dockerfile` dan pemeriksaan kesehatan `/api/health`.
2. Tambahkan layanan MySQL. Pada layanan aplikasi, hubungkan variabel MySQL (ganti `MySQL` dengan nama layanan database yang dibuat):
   - `DB_HOST=${{MySQL.MYSQLHOST}}`
   - `DB_PORT=${{MySQL.MYSQLPORT}}`
   - `DB_USER=${{MySQL.MYSQLUSER}}`
   - `DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}`
   - `DB_NAME=${{MySQL.MYSQLDATABASE}}`
3. Generate domain publik untuk layanan aplikasi. Domain itu menyajikan web dan API; tabel `motorcycle_models` akan dibuat otomatis saat backend mulai.
4. Untuk membuat APK yang mengakses API online, set `VITE_API_URL` ke domain HTTPS tersebut sebelum build lokal, lalu build dan sinkronkan proyek Android:

   ```powershell
   $env:VITE_API_URL = "https://<domain-aplikasi-railway>"
   npm run build
   npx cap sync android
   ```

Jangan menyimpan kredensial MySQL dalam variabel `VITE_*` karena nilainya akan masuk ke bundle frontend. Untuk pengembangan lokal, frontend tetap memakai API di `http://localhost:3001`.

### Deplexo

Deplexo juga dapat memakai Dockerfile proyek ini. File `deplexo.yaml` mengatur deployment sebagai web app pada port `3000`; Deplexo menyediakan `PORT`, dan server mengikat ke `0.0.0.0`. Web dan API tersedia dari domain HTTPS aplikasi yang sama.

Dokumentasi Deplexo yang tersedia menjelaskan deployment container dan persistent volume, tetapi tidak menunjukkan layanan MySQL terkelola. Jika ingin menyimpan cache secara persisten, siapkan MySQL yang dapat diakses dari aplikasi, lalu isi variabel runtime berikut di Deplexo:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

Jangan gunakan `localhost` untuk `DB_HOST` kecuali MySQL berjalan di container yang sama. Setelah koneksi database tersedia, backend membuat tabel katalog saat mulai.

Tanpa MySQL, biarkan variabel `DB_*` dan `MYSQL*` tidak disetel. API akan mengambil katalog dari NHTSA dan menggunakan cache dalam memori.

Untuk APK Android, gunakan domain HTTPS aplikasi Deplexo sebagai `VITE_API_URL` saat build lokal, lalu jalankan `npm run build` dan `npx cap sync android` seperti pada langkah Railway di atas.
