# Catatan Riset Domain untuk Presentasi Staf

## Vercel

Sumber resmi: <https://vercel.com/docs/domains/working-with-domains/add-a-domain>

- Setiap deployment Vercel memperoleh URL `vercel.app` yang dapat dibagikan.
- Custom domain ditambahkan dari **Project → Settings → Domains → Add Domain**.
- Domain apex menggunakan **A record**; subdomain seperti `app.sekolah.sch.id` menggunakan **CNAME** yang ditampilkan khusus oleh Vercel.
- Jika ownership diperlukan, Vercel meminta TXT record untuk verifikasi.
- Status domain di UI berubah menjadi siap setelah DNS dikonfigurasi dan diverifikasi.

> Catatan untuk staf: subdomain bawaan Vercel dapat dipakai sebagai alamat sementara, tetapi tidak setara dengan kepemilikan domain sekolah.

## Render

Sumber resmi: <https://render.com/docs/custom-domains>

Render mempertahankan subdomain `onrender.com` pada setiap layanan walaupun domain custom ditambahkan. Untuk memasang domain milik sekolah, staf memilih layanan, membuka **Settings → Custom Domains**, memilih **Add Custom Domain**, menyimpan nama domain, lalu mengatur DNS pada penyedia domain dan menekan **Verify** di Render. Setelah verifikasi berhasil, Render menerbitkan sertifikat TLS dan mengalihkan HTTP ke HTTPS secara otomatis.

| Hal yang perlu diperhatikan | Keterangan singkat |
| --- | --- |
| Layanan yang didukung | Web Service dan Static Site. |
| Urutan kerja | Tambahkan domain → atur DNS → verifikasi. |
| Catatan DNS | Dokumentasi Render meminta penghapusan record AAAA saat konfigurasi karena layanan ini menggunakan IPv4. |
| Peralihan `www` | Render menambahkan pasangan root atau `www` dan pengalihan otomatis sesuai domain yang pertama kali ditambahkan. |

> Catatan untuk staf: layanan gratis memberi alamat `onrender.com`; alamat tersebut bukan domain sekolah yang dimiliki permanen. Untuk migrasi aplikasi ini, layanan database, autentikasi, penyimpanan, dan seluruh secret perlu dikonfigurasi ulang terlebih dahulu.
