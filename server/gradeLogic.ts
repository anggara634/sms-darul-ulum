export type Predicate = "A" | "B" | "C" | "D";

export type LedgerStudent = { id: number; nis: string; fullName: string };
export type AcademicLedgerInput = { studentId: number; subjectId: number; subjectName: string; score: number | string | null };
export type TahfidzLedgerInput = { studentId: number; surah: string; ayatCount: number; kelancaran: number | string | null };

/** Menentukan predikat berdasarkan ketentuan sekolah: >85 A, >75 B, >60 C, selainnya D. */
export function calculatePredicate(score: number): Predicate {
  if (!Number.isFinite(score)) throw new Error("Nilai harus berupa angka yang valid.");
  if (score > 85) return "A";
  if (score > 75) return "B";
  if (score > 60) return "C";
  return "D";
}

function average(scores: number[]) {
  if (!scores.length) return null;
  return scores.reduce((total, score) => total + score, 0) / scores.length;
}

function asValidScores(values: Array<number | string | null>) {
  return values.map(value => Number(value)).filter(value => Number.isFinite(value));
}

/** Menggabungkan semua komponen nilai akademis dan evaluasi Tahfidz untuk satu kelas. */
export function buildClassLedger(input: {
  classId: number;
  students: LedgerStudent[];
  academicGrades: AcademicLedgerInput[];
  tahfidzEvaluations: TahfidzLedgerInput[];
}) {
  const subjectMap = new Map<number, string>();
  input.academicGrades.forEach(grade => subjectMap.set(grade.subjectId, grade.subjectName));
  const subjectColumns = Array.from(subjectMap.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name, "id"));

  const rows = input.students.map(student => {
    const studentGrades = input.academicGrades.filter(grade => grade.studentId === student.id);
    const studentTahfidz = input.tahfidzEvaluations.filter(evaluation => evaluation.studentId === student.id);
    const academicScores = asValidScores(studentGrades.map(grade => grade.score));
    const tahfidzScores = asValidScores(studentTahfidz.map(evaluation => evaluation.kelancaran));

    const subjects = subjectColumns.map(subject => {
      const scores = asValidScores(studentGrades.filter(grade => grade.subjectId === subject.id).map(grade => grade.score));
      const score = average(scores);
      return { ...subject, score, predicate: score === null ? null : calculatePredicate(score) };
    });
    const academicAverage = average(academicScores);
    const tahfidzAverage = average(tahfidzScores);
    const finalAverage = average([...academicScores, ...tahfidzScores]);

    return {
      studentId: student.id,
      nis: student.nis,
      studentName: student.fullName,
      subjects,
      academicAverage,
      academicPredicate: academicAverage === null ? null : calculatePredicate(academicAverage),
      tahfidzAverage,
      tahfidzPredicate: tahfidzAverage === null ? null : calculatePredicate(tahfidzAverage),
      tahfidzSurahs: Array.from(new Set(studentTahfidz.map(evaluation => evaluation.surah))),
      tahfidzTotalAyat: studentTahfidz.reduce((total, evaluation) => total + evaluation.ayatCount, 0),
      finalAverage,
      finalPredicate: finalAverage === null ? null : calculatePredicate(finalAverage),
    };
  });

  return { classId: input.classId, subjectColumns, rows };
}
