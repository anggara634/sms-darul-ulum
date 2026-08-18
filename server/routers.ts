import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router, schoolStaffProcedure } from "./_core/trpc";
import * as db from "./db";
import { storagePut } from "./storage";

const semesterSchema = z.enum(["ganjil", "genap"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");
const rppFileSchema = z.object({
  fileName: z.string().min(1).max(160).regex(/\.(pdf|doc|docx)$/i, "Berkas RPM harus PDF, DOC, atau DOCX."),
  contentType: z.enum(["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]),
  base64: z.string().min(1).max(7_000_000),
});
const documentModuleSchema = z.enum(["students", "classes", "teachers", "rpm", "academic", "tahfidz", "ledger", "reports"]);
const adminDocumentFileSchema = z.object({
  fileName: z.string().min(1).max(200).regex(/\.(pdf|doc|docx|xlsx|xls|csv|png|jpe?g)$/i, "Format berkas belum didukung."),
  contentType: z.enum(["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "text/csv", "image/png", "image/jpeg"]),
  base64: z.string().min(1).max(7_000_000),
});
const studentPhotoFileSchema = z.object({
  fileName: z.string().min(1).max(160).regex(/\.(png|jpe?g|webp)$/i, "Foto harus PNG, JPG, JPEG, atau WEBP."),
  contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  base64: z.string().min(1).max(4_000_000),
});
const reportSignatureFileSchema = z.object({
  fileName: z.string().min(1).max(160).regex(/\.(png|jpe?g|webp)$/i, "Tanda tangan harus PNG, JPG, JPEG, atau WEBP."),
  contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  base64: z.string().min(1).max(4_000_000),
});
const gradeWeightInputSchema = z.object({
  academicYearId: z.number().int().positive(), semester: semesterSchema,
  taskWeight: z.number().min(0).max(100), utsWeight: z.number().min(0).max(100), uasWeight: z.number().min(0).max(100),
}).superRefine((input, context) => { if (Math.abs(input.taskWeight + input.utsWeight + input.uasWeight - 100) > 0.001) context.addIssue({ code: z.ZodIssueCode.custom, message: "Total bobot Tugas, UTS, dan UAS harus tepat 100%." }); });
const studentInputSchema = z.object({
  nis: z.string().min(2).max(40),
  nisn: z.string().min(8).max(40).nullable().optional(),
  nik: z.string().min(8).max(32).nullable().optional(),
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
});

async function storeRppDocument(userId: number, file: z.infer<typeof rppFileSchema>) {
  const content = Buffer.from(file.base64, "base64");
  if (content.length > 5 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "Ukuran dokumen RPM maksimal 5 MB." });
  const safeFileName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const stored = await storagePut(`rpp/${userId}/${Date.now()}-${safeFileName}`, content, file.contentType);
  return stored.url;
}

async function storeAdminDocument(userId: number, module: z.infer<typeof documentModuleSchema>, file: z.infer<typeof adminDocumentFileSchema>) {
  const content = Buffer.from(file.base64, "base64");
  if (!content.length || content.length > 5 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "Ukuran lampiran maksimal 5 MB." });
  const safeFileName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const stored = await storagePut(`documents/${module}/${userId}/${Date.now()}-${safeFileName}`, content, file.contentType);
  return { url: stored.url, size: content.length };
}

async function storeStudentPhoto(userId: number, studentId: number, file: z.infer<typeof studentPhotoFileSchema>) {
  const content = Buffer.from(file.base64, "base64");
  if (!content.length || content.length > 3 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "Ukuran foto siswa maksimal 3 MB." });
  const safeFileName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const stored = await storagePut(`students/${studentId}/${userId}-${Date.now()}-${safeFileName}`, content, file.contentType);
  return stored.url;
}

async function storeReportSignature(userId: number, signer: "principal" | "homeroom", signerId: number | "school", file: z.infer<typeof reportSignatureFileSchema>) {
  const content = Buffer.from(file.base64, "base64");
  if (!content.length || content.length > 3 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "Ukuran tanda tangan maksimal 3 MB." });
  const safeFileName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const stored = await storagePut(`report-signatures/${signer}/${signerId}/${userId}-${Date.now()}-${safeFileName}`, content, file.contentType);
  return stored.url;
}

function asInternalError(error: unknown) {
  if (error instanceof TRPCError) throw error;
  const message = error instanceof Error ? error.message : "Terjadi kesalahan pada data sekolah.";
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

/** Invarian server: nilai hanya boleh ditulis pada kelas tempat siswa terdaftar. */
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
    adminSession: adminProcedure.query(({ ctx }) => ({ id: ctx.user.id, name: ctx.user.name, role: "admin" as const })),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  dashboard: router({
    overview: protectedProcedure.query(({ ctx }) => db.getDashboardOverview(ctx.user)),
    statistics: protectedProcedure.input(z.object({ academicYearId: z.number().int().positive(), semester: semesterSchema })).query(({ ctx, input }) => db.getDashboardStatistics(ctx.user, input.academicYearId, input.semester)),
  }),

  profile: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const profile = await db.getTeacherProfile(ctx.user.id);
      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Profil guru belum terhubung dengan akun ini." });
      return profile;
    }),
    update: protectedProcedure.input(z.object({
      email: z.string().email().max(320).nullable().optional(),
      phone: z.string().max(30).nullable().optional(),
      address: z.string().max(2000).nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const profile = await db.updateTeacherProfile(ctx.user.id, input);
      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Profil guru belum terhubung dengan akun ini." });
      await db.createActivity(ctx.user.id, "Profil", "update", "Memperbarui informasi kontak pribadi guru.", profile.id);
      return profile;
    }),
  }),

  reference: router({
    years: protectedProcedure.query(() => db.listAcademicYears()),
    subjects: protectedProcedure.query(() => db.listSubjects()),
    classes: protectedProcedure.query(({ ctx }) => db.listClassesForUser(ctx.user)),
    teachers: protectedProcedure.query(({ ctx }) => db.listTeachersForUser(ctx.user)),
  }),

  gradingSettings: router({
    get: protectedProcedure.input(z.object({ academicYearId: z.number().int().positive(), semester: semesterSchema })).query(({ input }) => db.getGradeWeightSettings(input.academicYearId, input.semester)),
    update: schoolStaffProcedure.input(gradeWeightInputSchema).mutation(async ({ input, ctx }) => {
      const setting = await db.upsertGradeWeightSettings({ ...input, updatedByUserId: ctx.user.id });
      await db.createActivity(ctx.user.id, "Pengaturan Nilai", "update", `Memperbarui bobot ${input.semester} menjadi Tugas ${input.taskWeight}%, UTS ${input.utsWeight}%, UAS ${input.uasWeight}%.`);
      return setting;
    }),
  }),

  reportSettings: router({
    get: protectedProcedure.query(() => db.getReportSettings()),
    updatePrincipal: schoolStaffProcedure.input(z.object({ principalName: z.string().min(2).max(180).nullable(), principalNip: z.string().max(40).nullable() })).mutation(async ({ input, ctx }) => {
      const setting = await db.upsertReportSettings({ ...input, updatedByUserId: ctx.user.id });
      await db.createActivity(ctx.user.id, "Pengaturan Rapor", "update-principal", "Memperbarui identitas Kepala Sekolah pada rapor.");
      return setting;
    }),
    uploadPrincipalSignature: schoolStaffProcedure.input(z.object({ file: reportSignatureFileSchema })).mutation(async ({ input, ctx }) => {
      const signatureUrl = await storeReportSignature(ctx.user.id, "principal", "school", input.file);
      const current = await db.getReportSettings();
      await db.upsertReportSettings({ principalName: current.principalName, principalNip: current.principalNip, principalSignatureUrl: signatureUrl, updatedByUserId: ctx.user.id });
      await db.createActivity(ctx.user.id, "Pengaturan Rapor", "upload-principal-signature", "Memperbarui tanda tangan digital Kepala Sekolah.");
      return { signatureUrl };
    }),
    uploadTeacherSignature: schoolStaffProcedure.input(z.object({ teacherId: z.number().int().positive(), file: reportSignatureFileSchema })).mutation(async ({ input, ctx }) => {
      const signatureUrl = await storeReportSignature(ctx.user.id, "homeroom", input.teacherId, input.file);
      await db.updateTeacherSignature(input.teacherId, signatureUrl);
      await db.createActivity(ctx.user.id, "Pengaturan Rapor", "upload-homeroom-signature", "Memperbarui tanda tangan digital Wali Kelas.", input.teacherId);
      return { signatureUrl };
    }),
  }),

  documents: router({
    list: schoolStaffProcedure.input(z.object({ module: documentModuleSchema.optional() }).optional()).query(({ input }) => db.listDocumentAttachments(input?.module)),
    upload: schoolStaffProcedure.input(z.object({ module: documentModuleSchema, title: z.string().min(2).max(180), file: adminDocumentFileSchema })).mutation(async ({ input, ctx }) => {
      try {
        const stored = await storeAdminDocument(ctx.user.id, input.module, input.file);
        const id = await db.createDocumentAttachment({ module: input.module, title: input.title, fileName: input.file.fileName, fileUrl: stored.url, contentType: input.file.contentType, fileSize: stored.size, uploadedByUserId: ctx.user.id });
        await db.createActivity(ctx.user.id, "Dokumen", "upload", `Mengunggah lampiran ${input.title}.`, id);
        return { id, fileUrl: stored.url };
      } catch (error) { asInternalError(error); }
    }),
  }),

  students: router({
    list: protectedProcedure.query(({ ctx }) => db.listStudentsForUser(ctx.user)),
    create: schoolStaffProcedure
      .input(studentInputSchema)
      .mutation(async ({ input, ctx }) => {
        try {
          const id = await db.createStudent({ ...input, dateOfBirth: new Date(input.dateOfBirth), enrollmentDate: new Date(input.enrollmentDate) });
          await db.createActivity(ctx.user.id, "Data Siswa", "create", `Menambahkan siswa ${input.fullName}.`, id);
          return { id };
        } catch (error) { asInternalError(error); }
      }),
    update: schoolStaffProcedure
      .input(z.object({ id: z.number().int().positive(), data: studentInputSchema.partial() }))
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
    import: schoolStaffProcedure.input(z.object({ rows: z.array(studentInputSchema).min(1).max(250) })).mutation(async ({ input, ctx }) => {
      try {
        const total = await db.importStudents(input.rows.map(row => ({ ...row, dateOfBirth: new Date(row.dateOfBirth), enrollmentDate: new Date(row.enrollmentDate) })));
        await db.createActivity(ctx.user.id, "Data Siswa", "import", `Mengimpor ${total} data siswa dari Excel.`, undefined);
        return { total };
      } catch (error) { asInternalError(error); }
    }),
    uploadPhoto: schoolStaffProcedure.input(z.object({ id: z.number().int().positive(), file: studentPhotoFileSchema })).mutation(async ({ input, ctx }) => {
      try {
        const student = await db.getStudentById(input.id);
        if (!student) throw new TRPCError({ code: "NOT_FOUND", message: "Data siswa tidak ditemukan." });
        const photoUrl = await storeStudentPhoto(ctx.user.id, input.id, input.file);
        await db.updateStudent(input.id, { photoUrl });
        await db.createActivity(ctx.user.id, "Data Siswa", "upload-photo", `Memperbarui foto ${student.fullName}.`, input.id);
        return { photoUrl };
      } catch (error) { asInternalError(error); }
    }),
    delete: schoolStaffProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteStudent(input.id);
        await db.createActivity(ctx.user.id, "Data Siswa", "delete", "Menghapus data siswa.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),

  classes: router({
    list: protectedProcedure.query(({ ctx }) => db.listClassesForUser(ctx.user)),
    create: schoolStaffProcedure.input(z.object({
      name: z.string().min(1).max(80), gradeLevel: z.number().int().min(1).max(12), academicYearId: z.number().int().positive(),
      homeroomTeacherId: z.number().int().positive().nullable().optional(), capacity: z.number().int().min(1).max(80).default(30),
    })).mutation(async ({ input, ctx }) => {
      try {
        const id = await db.createClass(input);
        if (input.homeroomTeacherId !== undefined) await db.syncClassHomeroomTeacher(id, input.homeroomTeacherId, ctx.user.id);
        await db.createActivity(ctx.user.id, "Kelas", "create", `Menambahkan kelas ${input.name}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: schoolStaffProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      name: z.string().min(1).max(80).optional(), gradeLevel: z.number().int().min(1).max(12).optional(), academicYearId: z.number().int().positive().optional(),
      homeroomTeacherId: z.number().int().positive().nullable().optional(), capacity: z.number().int().min(1).max(80).optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        await db.updateClass(input.id, input.data);
        if (input.data.homeroomTeacherId !== undefined || input.data.academicYearId !== undefined) {
          await db.syncClassHomeroomTeacher(input.id, input.data.homeroomTeacherId, ctx.user.id);
        }
        await db.createActivity(ctx.user.id, "Kelas", "update", "Memperbarui data kelas.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: schoolStaffProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        await db.deleteClass(input.id);
        await db.createActivity(ctx.user.id, "Kelas", "delete", "Menghapus data kelas.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    homeroomHistory: schoolStaffProcedure.input(z.object({ classId: z.number().int().positive().optional() }).optional()).query(({ input }) => db.listHomeroomTeacherHistory(input?.classId)),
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
    assignTeaching: adminProcedure.input(z.object({
      teacherId: z.number().int().positive(), classId: z.number().int().positive(), teachingRole: z.enum(["homeroom", "general", "diniyah", "tahfidz"]), academicYearId: z.number().int().positive(),
    })).mutation(async ({ input, ctx }) => {
      try {
        const id = await db.ensureTeacherTeachingAssignment({ ...input, changedByUserId: ctx.user.id });
        await db.createActivity(ctx.user.id, "Guru", "assign-teaching", "Menetapkan bidang tugas guru pada kelas.", id);
        return { id };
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
      academicYearId: z.number().int().positive(), semester: semesterSchema, learningObjectives: z.string().min(5), content: z.string().min(5),
      mindfulElement: z.string().min(5).max(4000), meaningfulElement: z.string().min(5).max(4000), joyfulElement: z.string().min(5).max(4000),
      documentUrl: z.string().url().max(500).nullable().optional(), documentFile: rppFileSchema.optional(), status: z.enum(["draft", "published"]).default("draft"),
    })).mutation(async ({ input, ctx }) => {
      try {
        const teacher = await db.assertTeacherAssignment(ctx.user, input.classId, input.subjectId, input.academicYearId);
        const teacherId = ctx.user.role === "admin" ? input.teacherId : teacher?.id;
        if (!teacherId) throw new TRPCError({ code: "BAD_REQUEST", message: "Pilih guru penulis RPM." });
        const documentUrl = input.documentFile ? await storeRppDocument(ctx.user.id, input.documentFile) : input.documentUrl;
        if (!documentUrl) throw new TRPCError({ code: "BAD_REQUEST", message: "Unggah dokumen RPM terlebih dahulu." });
        const { documentFile: _documentFile, ...values } = input;
        const id = await db.createLessonPlan({ ...values, documentUrl, teacherId });
        await db.createActivity(ctx.user.id, "RPM", "create", `Menambahkan RPM ${input.title}.`, id);
        return { id };
      } catch (error) { asInternalError(error); }
    }),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
      title: z.string().min(3).max(220).optional(), subjectId: z.number().int().positive().optional(), classId: z.number().int().positive().optional(),
      academicYearId: z.number().int().positive().optional(), semester: semesterSchema.optional(), learningObjectives: z.string().min(5).optional(), content: z.string().min(5).optional(),
      mindfulElement: z.string().min(5).max(4000).optional(), meaningfulElement: z.string().min(5).max(4000).optional(), joyfulElement: z.string().min(5).max(4000).optional(),
      documentUrl: z.string().url().max(500).nullable().optional(), documentFile: rppFileSchema.optional(), status: z.enum(["draft", "published"]).optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getLessonPlan(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "RPM tidak ditemukan." });
        const teacher = await db.assertTeacherAssignment(ctx.user, input.data.classId ?? current.classId, input.data.subjectId ?? current.subjectId, input.data.academicYearId ?? current.academicYearId);
        if (ctx.user.role !== "admin" && teacher?.id !== current.teacherId) throw new TRPCError({ code: "FORBIDDEN", message: "Anda hanya dapat mengubah RPM milik sendiri." });
        const documentUrl = input.data.documentFile ? await storeRppDocument(ctx.user.id, input.data.documentFile) : input.data.documentUrl;
        const { documentFile: _documentFile, ...values } = input.data;
        await db.updateLessonPlan(input.id, { ...values, ...(documentUrl !== undefined ? { documentUrl } : {}) });
        await db.createActivity(ctx.user.id, "RPM", "update", "Memperbarui RPM.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getLessonPlan(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "RPM tidak ditemukan." });
        const teacher = await db.assertTeacherAssignment(ctx.user, current.classId, current.subjectId, current.academicYearId);
        if (ctx.user.role !== "admin" && teacher?.id !== current.teacherId) throw new TRPCError({ code: "FORBIDDEN", message: "Anda hanya dapat menghapus RPM milik sendiri." });
        await db.deleteLessonPlan(input.id);
        await db.createActivity(ctx.user.id, "RPM", "delete", "Menghapus RPM.", input.id);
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
        return await db.getCombinedLedger(input.classId, input.academicYearId, input.semester);
      } catch (error) { asInternalError(error); }
    }),
    exportCsv: protectedProcedure.input(z.object({ classId: z.number().int().positive(), academicYearId: z.number().int().positive(), semester: semesterSchema })).query(async ({ input, ctx }) => {
      try {
        await db.assertTeacherAssignment(ctx.user, input.classId);
        const ledger = await db.getCombinedLedger(input.classId, input.academicYearId, input.semester);
        const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
        const csv = [
          ["NIS", "Nama Siswa", ...ledger.subjectColumns.map(subject => `${subject.name} (Nilai)`), ...ledger.subjectColumns.map(subject => `${subject.name} (Predikat)`), "Rata-rata Akademis", "Predikat Akademis", "Rata-rata Tahfidz", "Predikat Tahfidz", "Jumlah Ayat Tahfidz", "Surah Tahfidz", "Nilai Akhir", "Predikat Akhir"].map(escape).join(","),
          ...ledger.rows.map(row => [
            row.nis, row.studentName,
            ...ledger.subjectColumns.map(subject => row.subjects.find(value => value.id === subject.id)?.score?.toFixed(2) ?? ""),
            ...ledger.subjectColumns.map(subject => row.subjects.find(value => value.id === subject.id)?.predicate ?? ""),
            row.academicAverage?.toFixed(2) ?? "", row.academicPredicate ?? "", row.tahfidzAverage?.toFixed(2) ?? "", row.tahfidzPredicate ?? "", row.tahfidzTotalAyat || "", row.tahfidzSurahs.join("; "), row.finalAverage?.toFixed(2) ?? "", row.finalPredicate ?? "",
          ].map(escape).join(",")),
        ].join("\n");
        return { fileName: `leger-kelas-${input.classId}-${input.semester}.csv`, csv, rows: ledger.rows };
      } catch (error) { asInternalError(error); }
    }),
  }),

  tahfidz: router({
    list: protectedProcedure.query(({ ctx }) => db.listTahfidzForUser(ctx.user)),
    create: protectedProcedure.input(z.object({
      studentId: z.number().int().positive(), classId: z.number().int().positive(), teacherId: z.number().int().positive().optional(), academicYearId: z.number().int().positive(),
      semester: semesterSchema, surah: z.string().min(2).max(120), ayatRange: z.string().min(1).max(80), ayatCount: z.number().int().min(1).max(286), juz: z.number().int().min(1).max(30),
      kelancaran: z.number().min(0).max(100), fluencyPredicate: z.enum(["mumtaz", "jayyid_jiddan", "jayyid", "perlu_bimbingan"]), notes: z.string().nullable().optional(), evaluatedAt: dateSchema,
    })).mutation(async ({ input, ctx }) => {
      try {
        const teacher = await db.assertTeacherAssignment(ctx.user, input.classId, undefined, input.academicYearId, "tahfidz");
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
      surah: z.string().min(2).max(120).optional(), ayatRange: z.string().min(1).max(80).optional(), ayatCount: z.number().int().min(1).max(286).optional(), juz: z.number().int().min(1).max(30).optional(),
      kelancaran: z.number().min(0).max(100).optional(), fluencyPredicate: z.enum(["mumtaz", "jayyid_jiddan", "jayyid", "perlu_bimbingan"]).optional(), notes: z.string().nullable().optional(), evaluatedAt: dateSchema.optional(),
    }) })).mutation(async ({ input, ctx }) => {
      try {
        const current = await db.getTahfidzEvaluation(input.id);
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Evaluasi Tahfidz tidak ditemukan." });
        const classId = input.data.classId ?? current.classId;
        await db.assertTeacherAssignment(ctx.user, classId, undefined, input.data.academicYearId ?? current.academicYearId, "tahfidz");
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
        await db.assertTeacherAssignment(ctx.user, current.classId, undefined, current.academicYearId, "tahfidz");
        await db.deleteTahfidzEvaluation(input.id);
        await db.createActivity(ctx.user.id, "Nilai Tahfidz", "delete", "Menghapus evaluasi Tahfidz.", input.id);
        return { success: true };
      } catch (error) { asInternalError(error); }
    }),
  }),
});

export type AppRouter = typeof appRouter;
