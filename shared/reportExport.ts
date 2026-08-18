export type LedgerSubject = { id: number; name: string; score: number | null; predicate: string | null };
export type LedgerRow = {
  studentId: number;
  nis: string;
  studentName: string;
  guardianPhone?: string | null;
  subjects: LedgerSubject[];
  academicAverage: number | null;
  academicPredicate: string | null;
  tahfidzAverage: number | null;
  tahfidzPredicate: string | null;
  tahfidzTotalAyat: number;
  tahfidzSurahs: string[];
  finalAverage: number | null;
  finalPredicate: string | null;
};
export type LedgerData = { subjectColumns: { id: number; name: string }[]; rows: LedgerRow[] };

const displayScore = (score: number | null) => score === null ? "" : Number(score.toFixed(2));

/** Membentuk matriks SheetJS untuk Leger gabungan nilai akademis dan Tahfidz. */
export function buildLedgerExcelMatrix(ledger: LedgerData, metadata: { className: string; academicYearName: string; semester: string }) {
  const headers = [
    "NIS", "Nama Siswa",
    ...ledger.subjectColumns.map(subject => `${subject.name} (Nilai)`),
    ...ledger.subjectColumns.map(subject => `${subject.name} (Predikat)`),
    "Rata-rata Akademis", "Predikat Akademis", "Rata-rata Tahfidz", "Predikat Tahfidz", "Jumlah Ayat Tahfidz", "Surah Tahfidz", "Nilai Akhir", "Predikat Akhir",
  ];
  const rows = ledger.rows.map(row => [
    row.nis, row.studentName,
    ...ledger.subjectColumns.map(subject => displayScore(row.subjects.find(value => value.id === subject.id)?.score ?? null)),
    ...ledger.subjectColumns.map(subject => row.subjects.find(value => value.id === subject.id)?.predicate ?? ""),
    displayScore(row.academicAverage), row.academicPredicate ?? "", displayScore(row.tahfidzAverage), row.tahfidzPredicate ?? "", row.tahfidzTotalAyat, row.tahfidzSurahs.join(", "), displayScore(row.finalAverage), row.finalPredicate ?? "",
  ]);
  return [
    ["LEGER NILAI SISWA — SDIT TAHFIDZHUL QUR'AN DARUL ULUM"],
    ["Kelas", metadata.className, "Tahun Ajaran", metadata.academicYearName, "Semester", metadata.semester],
    [], headers, ...rows,
  ];
}

/** Membentuk matriks Excel ringkas untuk rapor satu siswa. */
export function buildStudentReportExcelMatrix(row: LedgerRow, metadata: { className: string; academicYearName: string; semester: string }) {
  return [
    ["RAPOR SISWA — SDIT TAHFIDZHUL QUR'AN DARUL ULUM"],
    ["Nama Siswa", row.studentName, "NIS", row.nis],
    ["Kelas", metadata.className, "Tahun Ajaran", metadata.academicYearName, "Semester", metadata.semester],
    [], ["Mata Pelajaran", "Nilai", "Predikat"],
    ...row.subjects.map(subject => [subject.name, displayScore(subject.score), subject.predicate ?? ""]),
    [], ["RINGKASAN TAHFIDZ"],
    ["Surah", row.tahfidzSurahs.join(", ") || "Belum ada setoran"],
    ["Jumlah Ayat", row.tahfidzTotalAyat],
    ["Kelancaran", displayScore(row.tahfidzAverage), "Predikat", row.tahfidzPredicate ?? ""],
    [], ["Rata-rata Akademis", displayScore(row.academicAverage), "Predikat", row.academicPredicate ?? ""],
    ["Nilai Akhir", displayScore(row.finalAverage), "Predikat Akhir", row.finalPredicate ?? ""],
  ];
}
