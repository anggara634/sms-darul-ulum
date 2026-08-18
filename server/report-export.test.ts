import { describe, expect, it } from "vitest";
import { buildLedgerExcelMatrix, buildStudentReportExcelMatrix, type LedgerData } from "../shared/reportExport";
import { buildClassLedger } from "./gradeLogic";

const ledger: LedgerData = { subjectColumns: [{ id: 1, name: "Matematika" }], rows: [{ studentId: 1, nis: "S-001", studentName: "Ahmad", subjects: [{ id: 1, name: "Matematika", score: 91.5, predicate: "A" }], academicAverage: 91.5, academicPredicate: "A", tahfidzAverage: 88, tahfidzPredicate: "A", tahfidzTotalAyat: 14, tahfidzSurahs: ["Al-Fatihah", "An-Nas"], finalAverage: 90, finalPredicate: "A" }] };

describe("report export data", () => {
  it("membentuk baris Excel Leger dengan nilai akademis dan Tahfidz", () => {
    const matrix = buildLedgerExcelMatrix(ledger, { className: "1 Abu Bakar", academicYearName: "2026/2027", semester: "ganjil" });
    expect(matrix[0][0]).toContain("LEGER NILAI SISWA");
    expect(matrix[3]).toContain("Matematika (Nilai)");
    expect(matrix[3]).toContain("Jumlah Ayat Tahfidz");
    expect(matrix[4]).toContain(14);
    expect(matrix[4]).toContain("Al-Fatihah, An-Nas");
  });

  it("membentuk baris Excel rapor untuk satu siswa", () => {
    const matrix = buildStudentReportExcelMatrix(ledger.rows[0], { className: "1 Abu Bakar", academicYearName: "2026/2027", semester: "ganjil" });
    expect(matrix[0][0]).toContain("RAPOR SISWA");
    expect(matrix.flat()).toContain("Ahmad");
    expect(matrix.flat()).toContain("Kelancaran");
    expect(matrix.flat()).toContain(14);
  });

  it("meneruskan nilai akhir Tugas, UTS, dan UAS ke keluaran rapor", () => {
    const calculatedLedger = buildClassLedger({
      classId: 1,
      students: [{ id: 1, nis: "S-001", fullName: "Ahmad" }],
      academicGrades: [
        { studentId: 1, subjectId: 1, subjectName: "Matematika", assessmentType: "tugas", score: 90 },
        { studentId: 1, subjectId: 1, subjectName: "Matematika", assessmentType: "uts", score: 80 },
        { studentId: 1, subjectId: 1, subjectName: "Matematika", assessmentType: "uas", score: 100 },
      ],
      tahfidzEvaluations: [],
    });
    const matrix = buildStudentReportExcelMatrix(calculatedLedger.rows[0], { className: "1 Abu Bakar", academicYearName: "2026/2027", semester: "ganjil" });
    expect(calculatedLedger.rows[0].subjects[0]).toMatchObject({ score: 90, predicate: "A" });
    expect(matrix.flat()).toContain(90);
    expect(matrix.flat()).toContain("A");
  });
});
