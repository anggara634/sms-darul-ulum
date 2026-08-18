import { vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createActivity: vi.fn().mockResolvedValue(undefined),
  createStudent: vi.fn().mockResolvedValue(101),
  createClass: vi.fn().mockResolvedValue(102),
  createTeacher: vi.fn().mockResolvedValue(103),
  getStudentById: vi.fn().mockResolvedValue({ id: 1, classId: 1 }),
  createAcademicGrade: vi.fn().mockResolvedValue(106),
  getAcademicGrade: vi.fn().mockResolvedValue({ id: 201, studentId: 81, classId: 3, subjectId: 1, academicYearId: 1 }),
  updateAcademicGrade: vi.fn().mockResolvedValue(undefined),
  createTahfidzEvaluation: vi.fn().mockResolvedValue(107),
  getTahfidzEvaluation: vi.fn().mockResolvedValue({ id: 202, studentId: 82, classId: 3, academicYearId: 1 }),
  updateTahfidzEvaluation: vi.fn().mockResolvedValue(undefined),
  ensureTeacherTeachingAssignment: vi.fn().mockResolvedValue(105),
  assertTeacherAssignment: vi.fn().mockResolvedValue({ id: 14 }),
  createLessonPlan: vi.fn().mockResolvedValue(104),
  getCombinedLedger: vi.fn().mockResolvedValue({
    classId: 3,
    subjectColumns: [{ id: 2, name: "Matematika" }],
    rows: [{ studentId: 1, nis: "S-001", studentName: "Ahmad", subjects: [{ id: 2, name: "Matematika", score: 91.5, predicate: "A" }], academicAverage: 91.5, academicPredicate: "A", tahfidzAverage: 90, tahfidzPredicate: "A", tahfidzTotalAyat: 7, tahfidzSurahs: ["Al-Fatihah"], finalAverage: 91, finalPredicate: "A" }],
  }),
}));

vi.mock("./db", () => dbMocks);

import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

function context(role: "admin" | "teacher"): TrpcContext {
  return {
    user: { id: role === "admin" ? 1 : 2, openId: `${role}-user`, name: role, email: null, loginMethod: "test", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("school module router contracts", () => {
  it("menyimpan Data Siswa melalui prosedur Admin dengan tanggal yang dinormalisasi", async () => {
    const result = await appRouter.createCaller(context("admin")).students.create({
      nis: "S-001", fullName: "Ahmad Faqih", gender: "male", dateOfBirth: "2018-04-20", guardianName: "Abdullah", enrollmentDate: "2026-07-01", enrollmentStatus: "active",
    });
    expect(result).toEqual({ id: 101 });
    expect(dbMocks.createStudent).toHaveBeenCalledWith(expect.objectContaining({ nis: "S-001", dateOfBirth: expect.any(Date), enrollmentDate: expect.any(Date) }));
  });

  it("meneruskan data Kelas dan Guru melalui prosedur Admin", async () => {
    const caller = appRouter.createCaller(context("admin"));
    await caller.classes.create({ name: "1 Abu Bakar", gradeLevel: 1, academicYearId: 1, capacity: 30 });
    await caller.teachers.create({ nip: "19860101", fullName: "Ustadzah Hana", isActive: true });
    expect(dbMocks.createClass).toHaveBeenCalledWith(expect.objectContaining({ name: "1 Abu Bakar" }));
    expect(dbMocks.createTeacher).toHaveBeenCalledWith(expect.objectContaining({ fullName: "Ustadzah Hana" }));
  });

  it("menetapkan mata pelajaran dan kelas guru melalui satu prosedur atomik", async () => {
    const result = await appRouter.createCaller(context("admin")).teachers.assignTeaching({
      teacherId: 7, subjectId: 4, classId: 3, academicYearId: 1,
    });
    expect(result).toEqual({ id: 105 });
    expect(dbMocks.ensureTeacherTeachingAssignment).toHaveBeenCalledTimes(1);
    expect(dbMocks.ensureTeacherTeachingAssignment).toHaveBeenCalledWith({
      teacherId: 7, subjectId: 4, classId: 3, academicYearId: 1,
    });
    expect(dbMocks.createActivity).toHaveBeenCalledWith(1, "Guru", "assign-teaching", expect.any(String), 105);
  });

  it("menolak Nilai Akademis dan Tahfidz ketika siswa tidak berada pada kelas yang dikirimkan", async () => {
    const caller = appRouter.createCaller(context("teacher"));
    dbMocks.getStudentById.mockResolvedValueOnce({ id: 71, classId: 9 });
    await expect(caller.academicGrades.create({
      studentId: 71, classId: 3, subjectId: 1, academicYearId: 1, semester: "ganjil", assessmentType: "tugas",
      componentName: "Tugas Bab 1", score: 90, assessmentDate: "2026-08-18",
    })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Siswa tidak terdaftar pada kelas yang dipilih." });
    expect(dbMocks.createAcademicGrade).not.toHaveBeenCalled();

    dbMocks.getStudentById.mockResolvedValueOnce({ id: 72, classId: 8 });
    await expect(caller.tahfidz.create({
      studentId: 72, classId: 3, academicYearId: 1, semester: "ganjil", surah: "Al-Fatihah", ayatRange: "1–7",
      ayatCount: 7, juz: 1, kelancaran: 92, fluencyPredicate: "mumtaz", evaluatedAt: "2026-08-18",
    })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Siswa tidak terdaftar pada kelas yang dipilih." });
    expect(dbMocks.createTahfidzEvaluation).not.toHaveBeenCalled();
  });

  it("menolak pembaruan nilai apabila kombinasi siswa dan kelas tidak lagi sesuai", async () => {
    const caller = appRouter.createCaller(context("teacher"));
    dbMocks.getStudentById.mockResolvedValueOnce({ id: 81, classId: 9 });
    await expect(caller.academicGrades.update({ id: 201, data: { classId: 3 } }))
      .rejects.toMatchObject({ code: "BAD_REQUEST", message: "Siswa tidak terdaftar pada kelas yang dipilih." });
    expect(dbMocks.updateAcademicGrade).not.toHaveBeenCalled();

    dbMocks.getStudentById.mockResolvedValueOnce({ id: 82, classId: 8 });
    await expect(caller.tahfidz.update({ id: 202, data: { classId: 3 } }))
      .rejects.toMatchObject({ code: "BAD_REQUEST", message: "Siswa tidak terdaftar pada kelas yang dipilih." });
    expect(dbMocks.updateTahfidzEvaluation).not.toHaveBeenCalled();
  });

  it("menulis RPP guru pada penugasan kelas yang tervalidasi", async () => {
    const result = await appRouter.createCaller(context("teacher")).lessonPlans.create({
      title: "Adab Menuntut Ilmu", subjectId: 1, classId: 3, academicYearId: 1, semester: "ganjil", learningObjectives: "Peserta didik memahami adab belajar.", content: "Materi dan rangkaian kegiatan pembelajaran.", mindfulElement: "Peserta didik melakukan refleksi dan fokus pada niat belajar.", meaningfulElement: "Materi dikaitkan dengan pengalaman belajar sehari-hari.", joyfulElement: "Permainan peran dan apresiasi membuat pembelajaran menyenangkan.", documentUrl: "https://example.test/rpm-adab.pdf", status: "draft",
    });
    expect(result).toEqual({ id: 104 });
    expect(dbMocks.assertTeacherAssignment).toHaveBeenCalledWith(expect.objectContaining({ role: "teacher" }), 3, 1, 1);
    expect(dbMocks.createLessonPlan).toHaveBeenCalledWith(expect.objectContaining({ teacherId: 14, classId: 3, subjectId: 1 }));
  });

  it("menolak RPP yang tidak menyertakan dokumen", async () => {
    const caller = appRouter.createCaller(context("teacher"));
    await expect(caller.lessonPlans.create({
      title: "Adab Menuntut Ilmu", subjectId: 1, classId: 3, academicYearId: 1, semester: "ganjil", learningObjectives: "Peserta didik memahami adab belajar.", content: "Materi dan rangkaian kegiatan pembelajaran.", mindfulElement: "Peserta didik melakukan refleksi dan fokus pada niat belajar.", meaningfulElement: "Materi dikaitkan dengan pengalaman belajar sehari-hari.", joyfulElement: "Permainan peran dan apresiasi membuat pembelajaran menyenangkan.", status: "draft",
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("menghasilkan konten CSV Leger yang siap diunduh", async () => {
    const result = await appRouter.createCaller(context("admin")).ledger.exportCsv({ classId: 3, academicYearId: 1, semester: "ganjil" });
    expect(result.fileName).toBe("leger-kelas-3-ganjil.csv");
    expect(result.csv).toContain('"NIS","Nama Siswa","Matematika (Nilai)"');
    expect(result.csv).toContain('"S-001","Ahmad","91.50","A"');
  });
});
