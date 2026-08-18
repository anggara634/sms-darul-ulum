## Cover

# Panduan Alamat Web Sekolah

### Subdomain gratis, domain sendiri, Vercel, dan Render

SDIT Tahfidzhul Qur'an Darul Ulum

## Slide 1

# Aplikasi Sudah Dapat Diakses

- Alamat yang aktif saat ini: **darul-sms-he265rxn.manus.space**.
- Alamat tersebut sudah memakai HTTPS dan dapat dibuka dari HP maupun laptop.
- Gunakan alamat ini sebagai pilihan utama selama sekolah belum memiliki domain sendiri.

> Fokus staf saat ini adalah memastikan akun guru dan alur penggunaan berjalan, bukan melakukan pindah hosting.

## Slide 2

# Subdomain Gratis Bukan Domain Milik Sekolah

| Jenis alamat | Contoh | Biaya pembelian domain | Kepemilikan sekolah |
| --- | --- | --- | --- |
| Subdomain platform | `nama-aplikasi.manus.space` | Tidak ada | Tidak |
| Subdomain Vercel | `nama-proyek.vercel.app` | Tidak ada | Tidak |
| Subdomain Render | `nama-layanan.onrender.com` | Tidak ada | Tidak |
| Domain sekolah | `sditdarululum.sch.id` | Ada biaya registrasi/perpanjangan | Ya |

- Subdomain gratis cocok untuk memulai dan membagikan aplikasi dengan cepat.
- Domain sendiri memberi identitas sekolah yang lebih mudah diingat dan dapat dipindahkan ke penyedia lain.

## Slide 3

# Pilihan Paling Aman Saat Ini

| Kebutuhan sekolah | Pilihan yang disarankan | Alasan |
| --- | --- | --- |
| Mulai memakai aplikasi hari ini | Tetap gunakan Manus | Data, autentikasi, dan penyimpanan sudah terhubung. |
| Ingin alamat sekolah sendiri | Hubungkan domain sendiri di panel proyek | Tidak perlu memindahkan aplikasi. |
| Ingin pindah infrastruktur | Render setelah persiapan teknis | Memerlukan pekerjaan migrasi terpisah. |
| Menguji aplikasi frontend/serverless | Vercel setelah adaptasi | Server Express perlu disesuaikan menjadi pola serverless. |

> Rekomendasi: gunakan alamat aktif terlebih dahulu. Diskusikan migrasi hanya jika sekolah mempunyai administrator teknis dan kebutuhan operasional yang jelas.

## Slide 4

# Mengapa Render Lebih Sesuai untuk Migrasi

- Aplikasi sekolah ini memakai **React/Vite + Express + tRPC**, sehingga lebih dekat dengan pola Render Web Service.
- Render memberikan subdomain `onrender.com` untuk layanan web dan tetap mempertahankannya setelah domain sendiri ditambahkan.[1]
- Alur dasar Render adalah: hubungkan repositori GitHub, buat **Web Service**, isi perintah build/start, lalu terbitkan.[2]

> Render tidak memindahkan data dan akun sekolah secara otomatis; ini adalah hosting baru yang perlu disiapkan dengan benar.

## Slide 5

# Siapkan Empat Hal Sebelum Render

| Komponen | Yang harus disiapkan |
| --- | --- |
| Kode | Repositori GitHub privat dari aplikasi sekolah. |
| Basis data | MySQL atau PostgreSQL produksi beserta cadangan dan migrasi skema. |
| Autentikasi | Pengganti/konfigurasi ulang OAuth serta URL callback baru. |
| Dokumen dan rahasia | Penyimpanan S3/R2 dan secret baru di dashboard Render. |

- Jangan menyalin secret bawaan Manus ke GitHub atau ke layanan lain.
- Uji login, unggah dokumen RPM, input nilai, Leger, dan Rapor sebelum alamat baru dibagikan.

## Slide 6

# Langkah Ringkas Menggunakan Render

1. Ekspor kode ke GitHub melalui **Settings → GitHub** pada panel proyek.
2. Masuk ke Render, pilih **New → Web Service**, lalu hubungkan repositori yang benar.
3. Isi perintah awal: `pnpm install --frozen-lockfile && pnpm build`, kemudian `pnpm start`.
4. Tambahkan variabel lingkungan baru, jalankan migrasi basis data, dan uji alamat `onrender.com`.

> Hentikan proses bila login atau data belum diuji. Jangan mengganti alamat yang dibagikan kepada guru sebelum uji selesai.

## Slide 7

# Hubungkan Domain Sekolah di Render

1. Di layanan Render, buka **Settings → Custom Domains → Add Custom Domain**.[1]
2. Masukkan domain sekolah, misalnya `aplikasi.sditdarululum.sch.id`, lalu simpan.
3. Pada penyedia domain, masukkan record DNS yang diminta Render dan hapus record AAAA bila sedang mengonfigurasi Render.[1]
4. Kembali ke Render dan tekan **Verify**; setelah berhasil, TLS/HTTPS dibuat otomatis.[1]

> Perubahan DNS dapat memerlukan waktu propagasi. Jangan mengubah record lain yang dipakai layanan email sekolah tanpa pengecekan administrator domain.

## Slide 8

# Vercel: Pilihan untuk Arsitektur Serverless

- Setiap deployment Vercel menerima alamat `vercel.app`; domain sendiri ditambahkan dari **Project → Settings → Domains**.[3]
- Domain utama biasanya memakai A record, sedangkan subdomain memakai CNAME yang diberikan Vercel.[3]
- Vercel dapat menjalankan Express sebagai Function, tetapi aplikasi Express saat ini perlu adaptasi deployment dan pengujian ulang.[4]

> Untuk aplikasi ini, Render lebih mudah dijadikan jalur migrasi awal. Vercel layak dipertimbangkan setelah ada pendamping teknis yang memahami serverless.

## Slide 9

# Prosedur Keputusan untuk Staf

| Kondisi | Tindakan berikutnya |
| --- | --- |
| Belum ada domain sekolah | Bagikan alamat Manus yang sudah aktif. |
| Memiliki domain sekolah | Hubungkan domain di panel proyek, tanpa migrasi hosting. |
| Akan memakai Render | Tunjuk penanggung jawab teknis dan selesaikan checklist migrasi. |
| Alamat baru siap | Uji dengan satu akun Admin dan satu akun Guru sebelum diumumkan. |

Terima kasih. Simpan tautan aktif dan data akses administrator pada pengurus sekolah yang berwenang.

## References

[1]: https://render.com/docs/custom-domains "Render Docs — Custom Domains"
[2]: https://render.com/docs/deploy-node-express-app "Render Docs — Deploy a Node Express App"
[3]: https://vercel.com/docs/domains/working-with-domains/add-a-domain "Vercel Docs — Adding & Configuring a Custom Domain"
[4]: https://vercel.com/docs/frameworks/backend/express "Vercel Docs — Express on Vercel"
