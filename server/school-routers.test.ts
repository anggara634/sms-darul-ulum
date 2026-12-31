import { vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createActivity: vi.fn().mockResolvedValue(undefined),
  createDocumentAttachment: vi.fn().mockResolvedValue(301),
  createStudent: vi.fn().mockResolvedValue(101),
  importStudents: vi.fn().mockResolvedValue(2),
  updateStudent: vi.fn().mockResolvedValue(undefined),
  createClass: vi.fn().mockResolvedValue(102),
  updateClass: vi.fn().mockResolvedValue(undefined),
  createTeacher: vi.fn().mockResolvedValue(103),
  getStudentById: vi.fn().mockResolvedValue({ id: 1, classId: 1, fullName: "Ahmad Faqih" }),
  createAcademicGrade: vi.fn().mockResolvedValue(106),
  getAcademicGrade: vi.fn().mockResolvedValue({ id: 201, studentId: 81, classId: 3, subjectId: 1, academicYearId: 1 }),
  updateAcademicGrade: vi.fn().mockResolvedValue(undefined),
  createTahfidzEvaluation: vi.fn().mockResolvedValue(107),
  getTahfidzEvaluation: vi.fn().mockResolvedValue({ id: 202, studentId: 82, classId: 3, academicYearId: 1 }),
  updateTahfidzEvaluation: vi.fn().mockResolvedValue(undefined),
  ensureTeacherTeachingAssignment: vi.fn().mockResolvedValue(105),
  syncClassHomeroomTeacher: vi.fn().mockResolvedValue(undefined),
  listHomeroomTeacherHistory: vi.fn().mockResolvedValue([]),
  assertTeacherAssignment: vi.fn().mockResolvedValue({ id: 14 }),
  createLessonPlan: vi.fn().mockResolvedValue(104),
  getTeacherProfile: vi.fn().mockResolvedValue({ id: 14, userId: 2, nip: "19880101", fullName: "Ustadz Ahmad", email: "ahmad@contoh.id", phone: "081234567890", address: "Sukamaju", isActive: true }),
  updateTeacherProfile: vi.fn().mockResolvedValue({ id: 14, userId: 2, nip: "19880101", fullName: "Ustadz Ahmad", email: "baru@contoh.id", phone: "0899999999", address: "Alamat Baru", isActive: true }),
  getGradeWeightSettings: vi.fn().mockResolvedValue({ academicYearId: 1, semester: "ganjil", taskWeight: 30, utsWeight: 30, uasWeight: 40 }),
  upsertGradeWeightSettings: vi.fn().mockResolvedValue({ academicYearId: 1, semester: "ganjil", taskWeight: 30, utsWeight: 30, uasWeight: 40 }),
  getReportSettings: vi.fn().mockResolvedValue({ id: 1, principalName: "Ustadz Rahman", principalNip: "19800101", principalSignatureUrl: null }),
  upsertReportSettings: vi.fn().mockResolvedValue({ id: 1, principalName: "Ustadz Rahman", principalNip: "19800101", principalSignatureUrl: "https://storage.test/signature.png" }),
  updateTeacherSignature: vi.fn().mockResolvedValue(undefined),
  getDashboardStatistics: vi.fn().mockResolvedValue({ studentsByStatus: [{ status: "active", total: 24 }], gradeDistribution: [{ predicate: "A", total: 18 }, { predicate: "B", total: 6 }] }),
  getCombinedLedger: vi.fn().mockResolvedValue({
    classId: 3,
    subjectColumns: [{ id: 2, name: "Matematika" }],
    rows: [{ studentId: 1, nis: "S-001", studentName: "Ahmad", subjects: [{ id: 2, name: "Matematika", score: 91.5, predicate: "A" }], academicAverage: 91.5, academicPredicate: "A", tahfidzAverage: 90, tahfidzPredicate: "A", tahfidzTotalAyat: 7, tahfidzSurahs: ["Al-Fatihah"], finalAverage: 91, finalPredicate: "A" }],
  }),
}));
const storageMocks = vi.hoisted(() => ({ storagePut: vi.fn().mockResolvedValue({ url: "https://storage.test/documents/surat.pdf" }) }));

vi.mock("./db", () => dbMocks);
vi.mock("./storage", () => storageMocks);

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
  it("mengembalikan profil guru yang terikat pada akun masuk", async () => {
    const profile = await appRouter.createCaller(context("teacher")).profile.get();
    expect(profile).toMatchObject({ id: 14, userId: 2, nip: "19880101", fullName: "Ustadz Ahmad" });
    expect(dbMocks.getTeacherProfile).toHaveBeenCalledWith(2);
  });

  it("memperbarui hanya informasi kontak milik guru yang sedang masuk", async () => {
    const profile = await appRouter.createCaller(context("teacher")).profile.update({ email: "baru@contoh.id", phone: "0899999999", address: "Alamat Baru" });
    expect(profile).toMatchObject({ email: "baru@contoh.id", phone: "0899999999", address: "Alamat Baru" });
    expect(dbMocks.updateTeacherProfile).toHaveBeenCalledWith(2, { email: "baru@contoh.id", phone: "0899999999", address: "Alamat Baru" });
    expect(dbMocks.createActivity).toHaveBeenCalledWith(2, "Profil", "update", expect.any(String), 14);
  });

  it("menerima lampiran administrasi yang valid dan menyimpan metadatanya", async () => {
    const result = await appRouter.createCaller(context("admin")).documents.upload({
      module: "students", title: "Surat Keterangan Siswa", file: { fileName: "surat.pdf", contentType: "application/pdf", base64: "cGRm" },
    });
    expect(result).toEqual({ id: 301, fileUrl: "https://storage.test/documents/surat.pdf" });
    expect(storageMocks.storagePut).toHaveBeenCalledWith(expect.stringContaining("documents/students/1/"), expect.any(Buffer), "application/pdf");
    expect(dbMocks.createDocumentAttachment).toHaveBeenCalledWith(expect.objectContaining({ module: "students", title: "Surat Keterangan Siswa", fileName: "surat.pdf", uploadedByUserId: 1 }));
  });

  it("menolak lampiran administrasi dengan ekstensi yang tidak diizinkan", async () => {
    await expect(appRouter.createCaller(context("admin")).documents.upload({
      module: "teachers", title: "Berkas Tidak Valid", file: { fileName: "berkas.exe", contentType: "application/pdf", base64: "cGRm" },
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("menyimpan Data Siswa melalui prosedur Admin dengan tanggal yang dinormalisasi", async () => {
    const result = await appRouter.createCaller(context("admin")).students.create({
      nis: "S-001", fullName: "Ahmad Faqih", gender: "male", dateOfBirth: "2018-04-20", guardianName: "Abdullah", enrollmentDate: "2026-07-01", enrollmentStatus: "active",
    });
    expect(result).toEqual({ id: 101 });
    expect(dbMocks.createStudent).toHaveBeenCalledWith(expect.objectContaining({ nis: "S-001", dateOfBirth: expect.any(Date), enrollmentDate: expect.any(Date) }));
  });

  it("mengimpor beberapa Data Siswa dengan tanggal yang dinormalisasi", async () => {
    const result = await appRouter.createCaller(context("admin")).students.import({ rows: [
      { nis: "S-101", nisn: "0123456789", fullName: "Ahmad Faqih", gender: "male", dateOfBirth: "2018-04-20", guardianName: "Abdullah", enrollmentDate: "2026-07-01", enrollmentStatus: "active" },
      { nis: "S-102", fullName: "Maryam Zahra", gender: "female", dateOfBirth: "2018-05-20", guardianName: "Khadijah", enrollmentDate: "2026-07-01", enrollmentStatus: "active" },
    ] });
    expect(result).toEqual({ total: 2 });
    expect(dbMocks.importStudents).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ nis: "S-101", dateOfBirth: expect.any(Date), enrollmentDate: expect.any(Date) })]));
  });

  it("menyimpan foto siswa yang valid pada storage dan profil siswa", async () => {
    const result = await appRouter.createCaller(context("admin")).students.uploadPhoto({ id: 1, file: { fileName: "ahmad.jpg", contentType: "image/jpeg", base64: "aW1hZ2U=" } });
    expect(result).toEqual({ photoUrl: "https://storage.test/documents/surat.pdf" });
    expect(storageMocks.storagePut).toHaveBeenCalledWith(expect.stringContaining("students/1/1-"), expect.any(Buffer), "image/jpeg");
    expect(dbMocks.updateStudent).toHaveBeenCalledWith(1, { photoUrl: "https://storage.test/documents/surat.pdf" });
  });

  it("menyimpan bobot nilai semester yang totalnya tepat 100%", async () => {
    const result = await appRouter.createCaller(context("admin")).gradingSettings.update({ academicYearId: 1, semester: "ganjil", taskWeight: 30, utsWeight: 30, uasWeight: 40 });
    expect(result).toMatchObject({ taskWeight: 30, utsWeight: 30, uasWeight: 40 });
    expect(dbMocks.upsertGradeWeightSettings).toHaveBeenCalledWith(expect.objectContaining({ academicYearId: 1, semester: "ganjil", updatedByUserId: 1 }));
  });

  it("menolak bobot nilai semester yang tidak berjumlah 100%", async () => {
    await expect(appRouter.createCaller(context("admin")).gradingSettings.update({ academicYearId: 1, semester: "ganjil", taskWeight: 30, utsWeight: 30, uasWeight: 30 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("membatasi pengelolaan tanda tangan digital rapor kepada Admin", async () => {
    await expect(appRouter.createCaller(context("teacher")).reportSettings.uploadPrincipalSignature({ file: { fileName: "ttd.png", contentType: "image/png", base64: "aW1hZ2U=" } })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await appRouter.createCaller(context("admin")).reportSettings.uploadTeacherSignature({ teacherId: 14, file: { fileName: "ttd.png", contentType: "image/png", base64: "aW1hZ2U=" } });
    expect(storageMocks.storagePut).toHaveBeenCalledWith(expect.stringContaining("report-signatures/homeroom/14/1-"), expect.any(Buffer), "image/png");
    expect(dbMocks.updateTeacherSignature).toHaveBeenCalledWith(14, "https://storage.test/documents/surat.pdf");
  });

  it("membatasi pengelolaan Kelas kepada Admin dan tetap menolak manajemen Guru", async () => {
    const caller = appRouter.createCaller(context("teacher"));
    await expect(caller.classes.create({ name: "1 Abu Bakar", gradeLevel: 1, academicYearId: 1, homeroomTeacherId: 7, capacity: 30 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await appRouter.createCaller(context("admin")).classes.create({ name: "1 Abu Bakar", gradeLevel: 1, academicYearId: 1, homeroomTeacherId: 7, capacity: 30 });
    expect(dbMocks.createClass).toHaveBeenCalledWith(expect.objectContaining({ name: "1 Abu Bakar" }));
    expect(dbMocks.syncClassHomeroomTeacher).toHaveBeenCalledWith(102, 7, 1);
    await expect(caller.teachers.create({ nip: "19860101", fullName: "Ustadzah Hana", isActive: true })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("menyediakan statistik dashboard untuk Guru pada periode yang dipilih", async () => {
    const result = await appRouter.createCaller(context("teacher")).dashboard.statistics({ academicYearId: 1, semester: "ganjil" });
    expect(result).toEqual({ studentsByStatus: [{ status: "active", total: 24 }], gradeDistribution: [{ predicate: "A", total: 18 }, { predicate: "B", total: 6 }] });
    expect(dbMocks.getDashboardStatistics).toHaveBeenCalledWith(expect.objectContaining({ role: "teacher" }), 1, "ganjil");
  });

  it("menyinkronkan wali kelas saat data Kelas diperbarui", async () => {
    const caller = appRouter.createCaller(context("admin"));
    await caller.classes.update({ id: 3, data: { homeroomTeacherId: 8 } });
    await caller.classes.update({ id: 3, data: { homeroomTeacherId: null } });
    await caller.classes.update({ id: 3, data: { academicYearId: 2 } });
    expect(dbMocks.syncClassHomeroomTeacher).toHaveBeenCalledWith(3, 8, 1);
    expect(dbMocks.syncClassHomeroomTeacher).toHaveBeenCalledWith(3, null, 1);
    expect(dbMocks.syncClassHomeroomTeacher).toHaveBeenCalledWith(3, undefined, 1);
  });

  it("menetapkan bidang tugas dan kelas guru melalui satu prosedur atomik", async () => {
    const result = await appRouter.createCaller(context("admin")).teachers.assignTeaching({
      teacherId: 7, teachingRole: "diniyah", classId: 3, academicYearId: 1,
    });
    expect(result).toEqual({ id: 105 });
    expect(dbMocks.ensureTeacherTeachingAssignment).toHaveBeenCalledTimes(1);
    expect(dbMocks.ensureTeacherTeachingAssignment).toHaveBeenCalledWith({
      teacherId: 7, teachingRole: "diniyah", classId: 3, academicYearId: 1, changedByUserId: 1,
    });
    expect(dbMocks.createActivity).toHaveBeenCalledWith(1, "Guru", "assign-teaching", expect.any(String), 105);
  });

  it("menolak bidang tugas guru di luar empat pilihan resmi", async () => {
    const caller = appRouter.createCaller(context("admin"));
    await expect(caller.teachers.assignTeaching({
      teacherId: 7, teachingRole: "mapel" as "general", classId: 3, academicYearId: 1,
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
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

  it("mewajibkan bidang tugas Guru Tahfidz saat menyimpan evaluasi hafalan", async () => {
    const caller = appRouter.createCaller(context("teacher"));
    dbMocks.getStudentById.mockResolvedValueOnce({ id: 73, classId: 3 });
    await caller.tahfidz.create({
      studentId: 73, classId: 3, academicYearId: 1, semester: "ganjil", surah: "Al-Ikhlas", ayatRange: "1–4",
      ayatCount: 4, juz: 30, kelancaran: 95, fluencyPredicate: "mumtaz", evaluatedAt: "2026-08-18",
    });
    expect(dbMocks.assertTeacherAssignment).toHaveBeenCalledWith(expect.objectContaining({ role: "teacher" }), 3, undefined, 1, "tahfidz");
  });

  it("mengizinkan Guru mengelola RPM, Nilai Akademis, dan Tahfidz pada akses operasional penuh", async () => {
    const caller = appRouter.createCaller(context("teacher"));
    dbMocks.getStudentById.mockResolvedValueOnce({ id: 70, classId: 3 });
    await caller.lessonPlans.create({
      title: "RPM IPA", subjectId: 1, classId: 3, academicYearId: 1, semester: "ganjil", learningObjectives: "Tujuan pembelajaran yang lengkap.", content: "Urutan pembelajaran lengkap.", mindfulElement: "Refleksi terarah dalam pembelajaran.", meaningfulElement: "Konteks sehari-hari yang relevan.", joyfulElement: "Aktivitas yang menyenangkan.", documentUrl: "https://example.test/rpm.pdf", status: "draft",
    });
    await caller.academicGrades.create({
      studentId: 70, classId: 3, subjectId: 1, academicYearId: 1, semester: "ganjil", assessmentType: "tugas", componentName: "Tugas 1", score: 80, assessmentDate: "2026-08-18",
    });
    dbMocks.getStudentById.mockResolvedValueOnce({ id: 70, classId: 3 });
    await caller.tahfidz.create({
      studentId: 70, classId: 3, academicYearId: 1, semester: "ganjil", surah: "Al-Falaq", ayatRange: "1–5", ayatCount: 5, juz: 30, kelancaran: 80, fluencyPredicate: "jayyid", evaluatedAt: "2026-08-18",
    });
    expect(dbMocks.createLessonPlan).toHaveBeenCalled();
    expect(dbMocks.createAcademicGrade).toHaveBeenCalled();
    expect(dbMocks.createTahfidzEvaluation).toHaveBeenCalled();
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
