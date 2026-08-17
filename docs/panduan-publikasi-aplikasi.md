# Panduan Publikasi Sistem Manajemen SDIT Darul Ulum

## Rekomendasi Utama

>Aplikasi ini sudah berbentuk **React/Vite + Express + tRPC**, bukan proyek Next.js atau Laravel. Karena autentikasi, basis data MySQL/TiDB, dan penyimpanan berkas proyek saat ini terintegrasi dengan lingkungan Manus, metode paling aman dan langsung adalah menggunakan **hosting bawaan Manus**. Dengan cara ini, guru dapat mengakses aplikasi lewat tautan publik dari HP atau laptop tanpa memindahkan basis data, secret, dan konfigurasi OAuth ke penyedia lain.

| Opsi | Kesesuaian dengan aplikasi saat ini | Rekomendasi |
|---|---|---|
| Hosting bawaan Manus | Selaras dengan autentikasi, basis data, storage, dan deployment proyek | **Direkomendasikan** |
| Render Web Service | Memerlukan repositori GitHub serta konfigurasi ulang secret, database, storage, dan OAuth | Gunakan hanya bila akan melakukan migrasi infrastruktur |
| Railway | Memerlukan migrasi infrastruktur yang sama seperti Render | Alternatif teknis setelah migrasi |
| Vercel | Dapat menjalankan Express, tetapi aplikasi server menjadi Vercel Function dan membutuhkan adaptasi deployment | Tidak direkomendasikan untuk kondisi saat ini |

## Cara Mengonlinekan Aplikasi Sekarang

### 1. Publikasikan dari proyek ini

Versi aplikasi yang telah diverifikasi tersedia sebagai checkpoint terbaru. Pada panel proyek, klik tombol **Publish** di bagian kanan atas. Jangan mengubah file atau secret sebelum melakukan publikasi. Proses tersebut akan menyediakan alamat publik HTTPS untuk aplikasi sekolah.

### 2. Tentukan alamat yang mudah dibagikan

Setelah publikasi, buka **Settings → Domains**. Gunakan subdomain bawaan yang tersedia dan ubah prefiksnya menjadi nama yang mudah diingat, misalnya `sdit-darul-ulum`. Guru dapat mulai memakai tautan publik tersebut dari browser HP atau laptop.

> Belum memiliki domain bukan hambatan. Mulailah dengan subdomain bawaan agar aplikasi dapat langsung digunakan. Domain sendiri dapat ditambahkan kemudian dari panel Domains ketika sekolah sudah memilikinya.

### 3. Siapkan akses guru dengan aman

Aplikasi memiliki peran **Admin** dan **Guru**. Sebelum membagikan tautan secara luas, lakukan pengujian dengan satu akun guru. Pastikan akun tersebut sudah memiliki profil Guru serta penugasan kelas dan mata pelajaran. Guru hanya dapat mengelola RPM dan nilai untuk kelas yang ditugaskan kepadanya.

### 4. Uji dari perangkat nyata

Buka tautan publik melalui mode privat/incognito di HP dan laptop. Uji proses masuk, buka RPM, masukkan satu nilai pada kelas penugasan, dan pastikan akun guru tidak dapat mengakses Data Siswa atau Leger administratif. Setelah itu, bagikan tautan yang sama kepada guru lain.

## Jika Tetap Memilih Render atau Railway

Render dapat membuat **Web Service** Node.js dari repositori Git, menjalankan perintah build/start, dan menyediakan subdomain `onrender.com`; setiap service harus mendengarkan `PORT` pada host `0.0.0.0`. [1] Render mendukung proses otomatis dari push pada branch yang terhubung. [2] Railway juga mendeteksi `package.json` dan menangani pemasangan dependensi serta variabel lingkungan untuk aplikasi Node.js. [3]

Namun, aplikasi ini **belum siap dipindahkan langsung** ke penyedia tersebut karena konfigurasi berikut perlu dimigrasikan terlebih dahulu:

| Komponen | Tindakan migrasi yang diperlukan |
|---|---|
| Basis data | Sediakan MySQL/PostgreSQL produksi sendiri, pindahkan skema dan data, lalu isi `DATABASE_URL` baru. |
| Autentikasi | Ganti atau konfigurasi ulang Manus OAuth dengan penyedia autentikasi yang dapat digunakan dari host eksternal. Redirect URL produksi harus didaftarkan ulang. |
| Storage dokumen RPM | Migrasikan penyimpanan dokumen ke bucket S3/R2 atau layanan penyimpanan eksternal yang sesuai. |
| Secret | Buat secret baru di panel host. Jangan menyalin secret bawaan Manus atau memasukkannya ke GitHub. |
| Rute aplikasi | Uji ulang proxy tRPC, callback OAuth, cookie aman, dan URL aplikasi setelah domain berubah. |

Setelah migrasi tersebut, ekspor kode ke GitHub dari **Settings → GitHub**, lalu buat service Node.js. Untuk Render, gunakan perintah berikut sebagai titik awal:

```text
Build Command: pnpm install --frozen-lockfile && pnpm build
Start Command: pnpm start
```

Tambahkan seluruh variabel lingkungan produksi secara manual di panel Render/Railway, kemudian jalankan migrasi basis data dan uji autentikasi sebelum membagikan URL. Vercel memang mendukung Express, tetapi Express dijalankan sebagai Vercel Function dan memiliki ketentuan serverless sendiri, sehingga memerlukan adaptasi yang lebih besar untuk aplikasi ini. [4]

## Checklist Sebelum Dibagikan

- [ ] Checkpoint terbaru telah dipublikasikan dari panel proyek.
- [ ] Tautan publik berhasil dibuka melalui HP dan laptop.
- [ ] Satu akun guru telah diuji pada kelas penugasannya.
- [ ] Data siswa, nilai, dan RPM hanya dapat diakses sesuai peran.
- [ ] Admin menyimpan tautan publik dan prosedur penambahan akun guru.

## Referensi

[1] [Render — Web Services](https://render.com/docs/web-services)

[2] [Render — Deploy a Node Express App](https://render.com/docs/deploy-node-express-app)

[3] [Railway — Deploy Node.js](https://railway.com/deploy/node-js)

[4] [Vercel — Express on Vercel](https://vercel.com/docs/frameworks/backend/express)
