import { describe, expect, it } from "vitest";
import { buildClassLedger, calculatePredicate } from "./gradeLogic";

describe("calculatePredicate", () => {
  it("menggunakan ambang predikat sekolah secara ketat", () => {
    expect(calculatePredicate(86)).toBe("A");
    expect(calculatePredicate(85)).toBe("B");
    expect(calculatePredicate(76)).toBe("B");
    expect(calculatePredicate(75)).toBe("C");
    expect(calculatePredicate(61)).toBe("C");
    expect(calculatePredicate(60)).toBe("D");
  });
});

describe("buildClassLedger", () => {
  it("menggabungkan rata-rata mapel dan Tahfidz per siswa dalam kelas yang diminta", () => {
    const ledger = buildClassLedger({
      classId: 7,
      students: [{ id: 1, nis: "S-001", fullName: "Ahmad" }, { id: 2, nis: "S-002", fullName: "Fatimah" }],
      academicGrades: [
        { studentId: 1, subjectId: 10, subjectName: "Matematika", assessmentType: "tugas", score: "90" },
        { studentId: 1, subjectId: 10, subjectName: "Matematika", assessmentType: "tugas", score: "80" },
        { studentId: 1, subjectId: 10, subjectName: "Matematika", assessmentType: "uts", score: "70" },
        { studentId: 1, subjectId: 10, subjectName: "Matematika", assessmentType: "uas", score: "100" },
        { studentId: 2, subjectId: 10, subjectName: "Matematika", assessmentType: "tugas", score: "70" },
      ],
      tahfidzEvaluations: [{ studentId: 1, surah: "Al-Fatihah", ayatCount: 7, kelancaran: "95" }],
    });
    expect(ledger.subjectColumns).toEqual([{ id: 10, name: "Matematika" }]);
    expect(ledger.rows[0]).toMatchObject({ studentId: 1, academicAverage: 85, academicPredicate: "B", tahfidzAverage: 95, tahfidzTotalAyat: 7, finalAverage: 90, finalPredicate: "A" });
    expect(ledger.rows[1]).toMatchObject({ studentId: 2, academicAverage: 70, academicPredicate: "C", tahfidzAverage: null, finalAverage: 70, finalPredicate: "C" });
  });
});
