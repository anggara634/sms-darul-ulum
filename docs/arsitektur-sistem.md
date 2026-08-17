# Arsitektur Sistem Manajemen Sekolah

## Pilihan Implementasi

Aplikasi ini menggunakan basis data **MySQL** melalui Drizzle ORM. Struktur relasionalnya dapat dipetakan ke PostgreSQL tanpa perubahan pada konsep domain, tetapi implementasi proyek ini mengikuti dukungan MySQL yang telah tersedia pada lingkungan aplikasi.

## Model Data

| Domain | Tabel utama | Tujuan dan relasi utama |
|---|---|---|
| Identitas & akses | `users`, `teachers` | `users.role` hanya bernilai `admin` atau `teacher`. Profil guru dapat dihubungkan satu-ke-satu dengan akun pengguna melalui `teachers.userId`. |
| Struktur akademik | `academic_years`, `classes`, `subjects`, `teacher_class_assignments` | Kelas berada pada satu tahun ajaran dan dapat memiliki wali kelas. Penugasan guru menjadi sumber otorisasi kelas dan mata pelajaran yang dapat dikelola guru. |
| Kemahasiswaan | `students` | Setiap siswa memiliki NIS unik, kelas aktif, informasi lahir/wali, dan status pendaftaran. |
| Perencanaan | `lesson_plans` | RPP terikat pada guru, mata pelajaran, kelas, semester, dan tahun ajaran. |
| Penilaian akademis | `academic_grades` | Satu nilai merekam siswa, mapel, kelas, semester, komponen penilaian, dan skor. Banyak komponen dapat dicatat untuk mata pelajaran yang sama. |
| Rekap nilai | `grade_ledgers` | Leger menyimpan hasil rekap per siswa, mapel, kelas, semester, dan tahun ajaran untuk kebutuhan pelaporan cepat. |
| Tahfidz | `tahfidz_evaluations` | Evaluasi wajib menyimpan Surah, rentang Ayat, Juz, dan skor Kelancaran sebagai field terpisah, serta guru penilai dan tanggal evaluasi. |
| Audit aktivitas | `activity_logs` | Catatan ringkas aktivitas yang digunakan untuk umpan aktivitas terbaru pada dashboard. |

## Kontrol Akses

| Peran | Hak akses |
|---|---|
| `admin` | Membaca dan mengubah seluruh data, termasuk Data Siswa, Kelas, Guru, RPP, Nilai Akademis, Leger, dan Nilai Tahfidz. |
| `teacher` | Hanya dapat melihat kelas yang tercantum dalam `teacher_class_assignments`, menulis RPP untuk dirinya sendiri pada kelas itu, serta menginput atau melihat nilai akademis dan Tahfidz untuk siswa di kelas itu. |

> Pembatasan peran diterapkan pada prosedur backend, bukan hanya dengan menyembunyikan menu pada antarmuka. Setiap operasi yang membawa `classId`, `studentId`, atau `teacherId` harus diverifikasi terhadap penugasan guru yang sedang masuk.

## Struktur Folder

```text
sms-darul-ulum/
├── client/src/
│   ├── components/        # Tata letak, tabel, formulir, dan komponen UI bersama
│   ├── pages/             # Dashboard serta halaman Data Siswa, Kelas, Guru, RPP, Nilai Akademis, Leger, Tahfidz
│   ├── lib/               # Klien tRPC dan utilitas tampilan
│   └── App.tsx            # Pendaftaran rute dan shell aplikasi
├── drizzle/
│   ├── schema.ts          # Definisi tabel MySQL dan relasi domain
│   └── migrations/        # Migrasi hasil Drizzle Kit
├── server/
│   ├── db.ts              # Akses data dan fungsi rekap
│   ├── routers/           # Router tRPC per modul dan aturan otorisasi
│   └── routers.ts         # Komposisi router utama
├── shared/                # Konstanta dan tipe lintas frontend/backend
├── docs/                  # Dokumentasi arsitektur dan rancangan sistem
└── todo.md                # Pelacakan fitur dan verifikasi implementasi
```
