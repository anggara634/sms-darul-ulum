import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";

const semesterSchema = z.enum(["ganjil", "genap"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

function asInternalError(error: unknown) {
  if (error instanceof TRPCError) throw error;
  const message = error instanceof Error ? error.message : "Terjadi kesalahan pada data sekolah.";
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

async function assertStudentClass(studentId: number, classId: number) {
  const student = await db.getStudentById(studentId);
  if (!student || student.classId !== classId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Siswa tidak terdaftar pada kelas yang dipilih." });
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  dashboard: router({
    overview: protectedProcedure.query(({ ctx }) => db.getDashboardOverview(ctx.user)),
  }),

  reference: router({
    years: protectedProcedure.query(() => db.listAcademicYears()),
    subjects: protectedProcedure.query(() => db.listSubjects()),
    classes: protectedProcedure.query(({ ctx }) => db.listClassesForUser(ctx.user)),
    teachers: protectedProcedure.query(({ ctx }) => db.listTeachersForUser(ctx.user)),
  }),

  students: router({
    list: protectedProcedure.query(({ ctx }) => db.listStudentsForUser(ctx.user)),
    create: adminProcedure
      .input(z.object({
        nis: z.string().min(2).max(40),
        fullName: z.string().min(2).max(180),
        gender: z.enum(["male", "female"]),
        placeOfBirth: z.string().max(100).nullable().optional(),
        dateOfBirth: dateSchema,
        classId: z.number().int().positive().nullable().optional(),
        guardianName: z.string().min(2).max(180),
        guardianRelation: z.string().max(60).nullable().optional(),
        guardianPhone: z.string().max(30).nullable().optional(),
        guardianAddress: z.string().nullable().optional(),
        enrollmentStatus: z.enum(["active", "pending", "graduated", "transferred", "inactive"]).default("active"),
        enrollmentDate: dateSchema,
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const id = await db.createStudent({ ...input, dateOfBirth: new Date(input.dateOfBirth), enrollmentDate: new Date(input.enrollmentDate) });
          await db.createActivity(ctx.user.id, "Data Siswa", "create", `Menambahkan siswa ${input.fullName}.`, id);
          return { id };
        } catch (error) { asInternalError(error); }
      }),
    update: adminProcedure
      .input(z.object({ id: z.number().int().positive(), data: z.object({
        nis: z.string().min(2).max(40).optional(), fullName: z.string().min(2).max(180).optional(),
        gender: z.enum(["male", "female"]).optional(), placeOfBirth: z.string().max(100).nullable().optional(),
        dateOfBirth: dateSchema.optional(), classId: z.number().int().positive().nullable().optional(),
        guardianName: z.string().min(2).max(180).optional(), guardianRelation: z.string().max(60).nullable().optional(),
        guardianPhone: z.string().max(30).nullable().optional(), guardianAddress: z.string().nullable().optional(),
        enrollmentStatus: z.enum(["active", "pending", "graduated", "transferred", "inactive"]).optional(), enrollmentDate: dateSchema.optional(),
      }) }))
      .mutation(async ({ input, ctx }) => {
        try {
          const { dateOfBirth, enrollmentDate, ...rest } = input.data;
          const data = {
            ...rest,
            ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
            ...(enrollmentDate ? { enrollmentDate: new Date(enrollmentDate) } : {}),
          };
          await db.updateStudent(input.id, data);
          await db.createActivity(ctx.user.id, "Data Siswa", "update", "Memperbarui profil siswa.", input.id);
          return { success: true };
        } catch (error) { asInternalError(error); }
      }),
    delete: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteStudent(input.id);
        await db.createActivity(ctx.user.id, "Data Siswa", "delete", "Menghapus data siswa.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),

  classes: router({
    list: protectedProcedure.query(({ ctx }) => db.listClassesForUser(ctx.user)),
    create: adminProcedure.input(z.object({
      name: z.string().min(1).max(80), gradeLevel: z.number().int().min(1).max(12), academicYearId: z.number().int().positive(),
      homeroomTeacherId: z.number().int().positive().nullable().optional(), capacity: z.number().int().min(1).max(80).default(30),
    })).mutation(async ({ input, ctx }) => {
      try {
        const id = await db.createClass(input);
        await db.createActivity(ctx.user.id, "Kelas", "create", `Menambahkan kelas ${input.name}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      name: z.string().min(1).max(80).optional(), gradeLevel: z.number().int().min(1).max(12).optional(), academicYearId: z.number().int().positive().optional(),
      homeroomTeacherId: z.number().int().positive().nullable().optional(), capacity: z.number().int().min(1).max(80).optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        await db.updateClass(input.id, input.data);
        await db.createActivity(ctx.user.id, "Kelas", "update", "Memperbarui data kelas.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteClass(input.id);
        await db.createActivity(ctx.user.id, "Kelas", "delete", "Menghapus data kelas.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),

  teachers: router({
    list: protectedProcedure.query(({ ctx }) => db.listTeachersForUser(ctx.user)),
    assignments: adminProcedure.query(() => db.listTeacherClassAssignments()),
    subjectAssignments: adminProcedure.query(() => db.listTeacherSubjectAssignments()),
    create: adminProcedure.input(z.object({
      userId: z.number().int().positive().nullable().optional(), nip: z.string().min(2).max(40), fullName: z.string().min(2).max(180),
      email: z.string().email().max(320).nullable().optional(), phone: z.string().max(30).nullable().optional(), address: z.string().nullable().optional(),
      isActive: z.boolean().default(true),
    })).mutation(async ({ input, ctx }) => {
      try {
        const id = await db.createTeacher(input);
        await db.createActivity(ctx.user.id, "Guru", "create", `Menambahkan guru ${input.fullName}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      userId: z.number().int().positive().nullable().optional(), nip: z.string().min(2).max(40).optional(), fullName: z.string().min(2).max(180).optional(),
      email: z.string().email().max(320).nullable().optional(), phone: z.string().max(30).nullable().optional(), address: z.string().nullable().optional(), isActive: z.boolean().optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        await db.updateTeacher(input.id, input.data);
        await db.createActivity(ctx.user.id, "Guru", "update", "Memperbarui profil guru.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteTeacher(input.id);
        await db.createActivity(ctx.user.id, "Guru", "delete", "Menghapus profil guru.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    assignClass: adminProcedure.input(z.object({
      teacherId: z.number().int().positive(), classId: z.number().int().positive(), subjectId: z.number().int().positive(), academicYearId: z.number().int().positive(),
    })).mutation(async ({ input, ctx }) => {
      try {
        const id = await db.createTeacherClassAssignment(input);
        await db.createActivity(ctx.user.id, "Guru", "assign", "Menetapkan guru pada kelas dan mata pelajaran.", id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    unassignClass: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteTeacherClassAssignment(input.id);
        await db.createActivity(ctx.user.id, "Guru", "unassign", "Menghapus penugasan kelas guru.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    assignSubject: adminProcedure.input(z.object({ teacherId: z.number().int().positive(), subjectId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        const id = await db.createTeacherSubjectAssignment(input);
        await db.createActivity(ctx.user.id, "Guru", "assign-subject", "Menambahkan mata pelajaran ajar guru.", id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    unassignSubject: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteTeacherSubjectAssignment(input.id);
        await db.createActivity(ctx.user.id, "Guru", "unassign-subject", "Menghapus mata pelajaran ajar guru.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),

  lessonPlans: router({
    list: protectedProcedure.query(({ ctx }) => db.listLessonPlansForUser(ctx.user)),
    create: protectedProcedure.input(z.object({
      title: z.string().min(3).max(220), teacherId: z.number().int().positive().optional(), subjectId: z.number().int().positive(), classId: z.number().int().positive(),
      academicYearId: z.number().int().positive(), semester: semesterSchema, learningObjectives: z.string().min(5), content: z.string().nullable().optional(),
      documentUrl: z.string().url().max(500).nullable().optional(), status: z.enum(["draft", "published"]).default("draft"),
    })).mutation(async ({ input, ctx }) => {
      try {
        const teacher = await db.assertTeacherAssignment(ctx.user, input.classId, input.subjectId, input.academicYearId);
        const teacherId = ctx.user.role === "admin" ? input.teacherId : teacher?.id;
        if (!teacherId) throw new TRPCError({ code: "BAD_REQUEST", message: "Pilih guru penulis RPP." });
        const id = await db.createLessonPlan({ ...input, teacherId });
        await db.createActivity(ctx.user.id, "RPP", "create", `Menambahkan RPP ${input.title}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      title: z.string().min(3).max(220).optional(), subjectId: z.number().int().positive().optional(), classId: z.number().int().positive().optional(),
      academicYearId: z.number().int().positive().optional(), semester: semesterSchema.optional(), learningObjectives: z.string().min(5).optional(), content: z.string().nullable().optional(),
      documentUrl: z.string().url().max(500).nullable().optional(), status: z.enum(["draft", "published"]).optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getLessonPlan(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "RPP tidak ditemukan." });
        const teacher = await db.assertTeacherAssignment(ctx.user, input.data.classId ?? current.classId, input.data.subjectId ?? current.subjectId, input.data.academicYearId ?? current.academicYearId);
        if (ctx.user.role !== "admin" && teacher?.id !== current.teacherId) throw new TRPCError({ code: "FORBIDDEN", message: "Anda hanya dapat mengubah RPP milik sendiri." });
        await db.updateLessonPlan(input.id, input.data);
        await db.createActivity(ctx.user.id, "RPP", "update", "Memperbarui RPP.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getLessonPlan(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "RPP tidak ditemukan." });
        const teacher = await db.assertTeacherAssignment(ctx.user, current.classId, current.subjectId, current.academicYearId);
        if (ctx.user.role !== "admin" && teacher?.id !== current.teacherId) throw new TRPCError({ code: "FORBIDDEN", message: "Anda hanya dapat menghapus RPP milik sendiri." });
        await db.deleteLessonPlan(input.id);
        await db.createActivity(ctx.user.id, "RPP", "delete", "Menghapus RPP.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),

  academicGrades: router({
    list: protectedProcedure.input(z.object({ classId: z.number().int().positive().optional() }).optional()).query(({ ctx, input }) => db.listAcademicGradesForUser(ctx.user, input?.classId)),
    create: protectedProcedure.input(z.object({
      studentId: z.number().int().positive(), classId: z.number().int().positive(), teacherId: z.number().int().positive().optional(), subjectId: z.number().int().positive(),
      academicYearId: z.number().int().positive(), semester: semesterSchema, assessmentType: z.enum(["tugas", "ulangan", "uts", "uas", "proyek", "praktik", "lainnya"]),
      componentName: z.string().min(2).max(120), score: z.number().min(0).max(100), assessmentDate: dateSchema, notes: z.string().nullable().optional(),
    })).mutation(async ({ input, ctx }) => {
      try {
        const teacher = await db.assertTeacherAssignment(ctx.user, input.classId, input.subjectId, input.academicYearId);
        await assertStudentClass(input.studentId, input.classId);
        const teacherId = ctx.user.role === "admin" ? input.teacherId : teacher?.id;
        if (!teacherId) throw new TRPCError({ code: "BAD_REQUEST", message: "Pilih guru penilai." });
        const id = await db.createAcademicGrade({ ...input, teacherId, score: String(input.score), assessmentDate: new Date(input.assessmentDate) });
        await db.createActivity(ctx.user.id, "Nilai Akademis", "create", `Memasukkan nilai ${input.componentName}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      studentId: z.number().int().positive().optional(), classId: z.number().int().positive().optional(), subjectId: z.number().int().positive().optional(),
      academicYearId: z.number().int().positive().optional(), semester: semesterSchema.optional(), assessmentType: z.enum(["tugas", "ulangan", "uts", "uas", "proyek", "praktik", "lainnya"]).optional(),
      componentName: z.string().min(2).max(120).optional(), score: z.number().min(0).max(100).optional(), assessmentDate: dateSchema.optional(), notes: z.string().nullable().optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getAcademicGrade(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Nilai tidak ditemukan." });
        const classId = input.data.classId ?? current.classId;
        await db.assertTeacherAssignment(ctx.user, classId, input.data.subjectId ?? current.subjectId, input.data.academicYearId ?? current.academicYearId);
        await assertStudentClass(input.data.studentId ?? current.studentId, classId);
        const { score, assessmentDate, ...rest } = input.data;
        const data = {
          ...rest,
          ...(score !== undefined ? { score: String(score) } : {}),
          ...(assessmentDate ? { assessmentDate: new Date(assessmentDate) } : {}),
        };
        await db.updateAcademicGrade(input.id, data);
        await db.createActivity(ctx.user.id, "Nilai Akademis", "update", "Memperbarui nilai akademis.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getAcademicGrade(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Nilai tidak ditemukan." });
        await db.assertTeacherAssignment(ctx.user, current.classId, current.subjectId, current.academicYearId);
        await db.deleteAcademicGrade(input.id);
        await db.createActivity(ctx.user.id, "Nilai Akademis", "delete", "Menghapus nilai akademis.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),

  ledger: router({
    get: protectedProcedure.input(z.object({ classId: z.number().int().positive(), academicYearId: z.number().int().positive(), semester: semesterSchema })).query(async ({ input, ctx }) => {
      try {
        await db.assertTeacherAssignment(ctx.user, input.classId);
        return await db.getLedger(input.classId, input.academicYearId, input.semester);
      } catch (error) { asInternalError(error); }
    }),
    exportCsv: protectedProcedure.input(z.object({ classId: z.number().int().positive(), academicYearId: z.number().int().positive(), semester: semesterSchema })).query(async ({ input, ctx }) => {
      try {
        await db.assertTeacherAssignment(ctx.user, input.classId);
        const rows = await db.getLedger(input.classId, input.academicYearId, input.semester);
        const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
        const csv = [
          ["NIS", "Nama Siswa", "Mata Pelajaran", "Rata-rata Nilai"].map(escape).join(","),
          ...rows.map(row => [row.nis, row.studentName, row.subjectName, row.averageScore].map(escape).join(",")),
        ].join("\n");
        return { fileName: `leger-kelas-${input.classId}-${input.semester}.csv`, csv, rows };
      } catch (error) { asInternalError(error); }
    }),
  }),

  tahfidz: router({
    list: protectedProcedure.query(({ ctx }) => db.listTahfidzForUser(ctx.user)),
    create: protectedProcedure.input(z.object({
      studentId: z.number().int().positive(), classId: z.number().int().positive(), teacherId: z.number().int().positive().optional(), academicYearId: z.number().int().positive(),
      semester: semesterSchema, surah: z.string().min(2).max(120), ayatRange: z.string().min(1).max(80), juz: z.number().int().min(1).max(30),
      kelancaran: z.number().min(0).max(100), notes: z.string().nullable().optional(), evaluatedAt: dateSchema,
    })).mutation(async ({ input, ctx }) => {
      try {
        const teacher = await db.assertTeacherAssignment(ctx.user, input.classId);
        await assertStudentClass(input.studentId, input.classId);
        const teacherId = ctx.user.role === "admin" ? input.teacherId : teacher?.id;
        if (!teacherId) throw new TRPCError({ code: "BAD_REQUEST", message: "Pilih guru penilai Tahfidz." });
        const id = await db.createTahfidzEvaluation({ ...input, teacherId, kelancaran: String(input.kelancaran), evaluatedAt: new Date(input.evaluatedAt) });
        await db.createActivity(ctx.user.id, "Nilai Tahfidz", "create", `Mencatat hafalan ${input.surah}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      studentId: z.number().int().positive().optional(), classId: z.number().int().positive().optional(), academicYearId: z.number().int().positive().optional(), semester: semesterSchema.optional(),
      surah: z.string().min(2).max(120).optional(), ayatRange: z.string().min(1).max(80).optional(), juz: z.number().int().min(1).max(30).optional(),
      kelancaran: z.number().min(0).max(100).optional(), notes: z.string().nullable().optional(), evaluatedAt: dateSchema.optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getTahfidzEvaluation(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Evaluasi Tahfidz tidak ditemukan." });
        const classId = input.data.classId ?? current.classId;
        await db.assertTeacherAssignment(ctx.user, classId);
        await assertStudentClass(input.data.studentId ?? current.studentId, classId);
        const { kelancaran, evaluatedAt, ...rest } = input.data;
        const data = {
          ...rest,
          ...(kelancaran !== undefined ? { kelancaran: String(kelancaran) } : {}),
          ...(evaluatedAt ? { evaluatedAt: new Date(evaluatedAt) } : {}),
        };
        await db.updateTahfidzEvaluation(input.id, data);
        await db.createActivity(ctx.user.id, "Nilai Tahfidz", "update", "Memperbarui evaluasi Tahfidz.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getTahfidzEvaluation(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Evaluasi Tahfidz tidak ditemukan." });
        await db.assertTeacherAssignment(ctx.user, current.classId);
        await db.deleteTahfidzEvaluation(input.id);
        await db.createActivity(ctx.user.id, "Nilai Tahfidz", "delete", "Menghapus evaluasi Tahfidz.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),
});

export type AppRouter = typeof appRouter;
