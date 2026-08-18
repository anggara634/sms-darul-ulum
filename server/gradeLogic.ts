export type Predicate = "A" | "B" | "C" | "D";

export type LedgerStudent = { id: number; nis: string; fullName: string; guardianPhone?: string | null };
export type AcademicLedgerInput = { studentId: number; subjectId: number; subjectName: string; assessmentType?: "tugas" | "ulangan" | "uts" | "uas" | "proyek" | "praktik" | "lainnya"; score: number | string | null };
export type TahfidzLedgerInput = { studentId: number; surah: string; ayatCount: number; kelancaran: number | string | null };
export type GradeWeights = { taskWeight: number; utsWeight: number; uasWeight: number };
export const DEFAULT_GRADE_WEIGHTS: GradeWeights = { taskWeight: 33.33, utsWeight: 33.33, uasWeight: 33.34 };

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

/** Menghitung nilai akhir mapel sebagai rata-rata Tugas, UTS, dan UAS yang telah tersedia. Ulangan, proyek, praktik, dan lainnya masuk kelompok Tugas. */
export function calculateAcademicFinalScore(grades: AcademicLedgerInput[], weights: GradeWeights = DEFAULT_GRADE_WEIGHTS) {
  const taskScores = asValidScores(grades.filter(grade => grade.assessmentType !== "uts" && grade.assessmentType !== "uas").map(grade => grade.score));
  const utsScores = asValidScores(grades.filter(grade => grade.assessmentType === "uts").map(grade => grade.score));
  const uasScores = asValidScores(grades.filter(grade => grade.assessmentType === "uas").map(grade => grade.score));
  const components = [
    { score: average(taskScores), weight: weights.taskWeight },
    { score: average(utsScores), weight: weights.utsWeight },
    { score: average(uasScores), weight: weights.uasWeight },
  ].filter((component): component is { score: number; weight: number } => component.score !== null && Number.isFinite(component.weight) && component.weight >= 0);
  const activeWeight = components.reduce((total, component) => total + component.weight, 0);
  if (!components.length || activeWeight <= 0) return null;
  const weightedScore = components.reduce((total, component) => total + component.score * component.weight, 0) / activeWeight;
  return Math.round((weightedScore + Number.EPSILON) * 100) / 100;
}

/** Menggabungkan semua komponen nilai akademis dan evaluasi Tahfidz untuk satu kelas. */
export function buildClassLedger(input: {
  classId: number;
  students: LedgerStudent[];
  academicGrades: AcademicLedgerInput[];
  tahfidzEvaluations: TahfidzLedgerInput[];
  academicWeights?: GradeWeights;
}) {
  const subjectMap = new Map<number, string>();
  input.academicGrades.forEach(grade => subjectMap.set(grade.subjectId, grade.subjectName));
  const subjectColumns = Array.from(subjectMap.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name, "id"));

  const rows = input.students.map(student => {
    const studentGrades = input.academicGrades.filter(grade => grade.studentId === student.id);
    const studentTahfidz = input.tahfidzEvaluations.filter(evaluation => evaluation.studentId === student.id);
    const tahfidzScores = asValidScores(studentTahfidz.map(evaluation => evaluation.kelancaran));

    const subjects = subjectColumns.map(subject => {
      const score = calculateAcademicFinalScore(studentGrades.filter(grade => grade.subjectId === subject.id), input.academicWeights);
      return { ...subject, score, predicate: score === null ? null : calculatePredicate(score) };
    });
    const academicScores = subjects.map(subject => subject.score).filter((score): score is number => score !== null);
    const academicAverage = average(academicScores);
    const tahfidzAverage = average(tahfidzScores);
    const finalAverage = average([...academicScores, ...tahfidzScores]);

    return {
      studentId: student.id,
      nis: student.nis,
      studentName: student.fullName,
      guardianPhone: student.guardianPhone ?? null,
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
