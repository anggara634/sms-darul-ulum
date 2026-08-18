# Panduan Database Administrator

## Status penyimpanan data

Aplikasi Sistem Manajemen Sekolah telah menggunakan basis data MySQL/TiDB yang persisten. Data tidak disimpan di memori server atau hanya di peramban, sehingga data yang dimasukkan melalui aplikasi tetap tersedia setelah halaman dimuat ulang atau layanan aplikasi berjalan kembali.

Tabel utama yang tersedia mencakup pengguna, siswa, guru, kelas, mata pelajaran, nilai akademis, evaluasi Tahfidz, RPM, Leger, riwayat wali kelas, lampiran dokumen, pengaturan bobot nilai, dan pengaturan rapor. Berkas seperti foto siswa dan tanda tangan digital disimpan pada penyimpanan berkas terkelola, sedangkan tautannya dicatat pada basis data.

## Pengelolaan data sehari-hari

Administrator mengelola data melalui menu aplikasi: **Data Siswa**, **Kelas**, **Guru**, **Nilai Akademis**, **Nilai Tahfidz**, dan **Pengaturan Rapor**. Untuk memasukkan banyak siswa sekaligus, gunakan tombol **Template** di Data Siswa, lengkapi Excel sesuai format, lalu pilih **Impor Excel**. Jangan mengubah struktur kolom template.

## Backup dan perubahan struktur

Untuk backup data, gunakan fasilitas Database pada panel pengelolaan aplikasi atau minta ekspor database dari administrator teknis. Backup perlu dilakukan sebelum perubahan besar seperti pergantian tahun ajaran atau koreksi massal data siswa. Ekspor Excel dari setiap modul dapat digunakan sebagai salinan operasional, tetapi bukan pengganti backup basis data lengkap.

Perubahan struktur database, seperti penambahan kolom atau tabel, harus dibuat melalui migrasi Drizzle dan diterapkan satu kali secara berurutan. Jangan menghapus tabel atau menjalankan perintah SQL destruktif dari panel Database tanpa backup dan peninjauan teknis terlebih dahulu.

## Pengisian data awal

Urutan pengisian yang disarankan adalah: tahun ajaran, guru, kelas dan wali kelas, mata pelajaran, siswa, kemudian nilai akademis dan Tahfidz. Setelah data nilai lengkap, gunakan Leger dan Rapor untuk memeriksa hasil sebelum mencetak atau membagikan rapor.
