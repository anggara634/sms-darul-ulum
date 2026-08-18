import {
  boolean,
  date,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Identitas pengguna yang masuk melalui OAuth dan peran operasional aplikasinya. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["teacher", "admin"]).default("teacher").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

/** Tahun ajaran untuk mengisolasi data kelas, nilai, dan perencanaan pembelajaran. */
export const academicYears = mysqlTable("academic_years", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 20 }).notNull().unique(),
  startDate: date("startDate").notNull(),
  endDate: date("endDate").notNull(),
  isActive: boolean("isActive").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Bobot komponen nilai akademis yang dapat disesuaikan untuk setiap periode rapor. */
export const gradeWeightSettings = mysqlTable(
  "grade_weight_settings",
  {
    id: int("id").autoincrement().primaryKey(),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "cascade" }),
    semester: mysqlEnum("semester", ["ganjil", "genap"]).notNull(),
    taskWeight: decimal("taskWeight", { precision: 5, scale: 2 }).notNull().default("33.33"),
    utsWeight: decimal("utsWeight", { precision: 5, scale: 2 }).notNull().default("33.33"),
    uasWeight: decimal("uasWeight", { precision: 5, scale: 2 }).notNull().default("33.34"),
    updatedByUserId: int("updatedByUserId").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("grade_weight_year_semester_unique").on(table.academicYearId, table.semester)],
);

/** Identitas dan tanda tangan Kepala Sekolah untuk rapor yang diterbitkan. */
export const reportSettings = mysqlTable("report_settings", {
  id: int("id").primaryKey(),
  principalName: varchar("principalName", { length: 180 }),
  principalNip: varchar("principalNip", { length: 40 }),
  principalSignatureUrl: varchar("principalSignatureUrl", { length: 500 }),
  updatedByUserId: int("updatedByUserId").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Master mata pelajaran umum, keislaman, dan Tahfidz. */
export const subjects = mysqlTable("subjects", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  category: mysqlEnum("category", ["general", "islamic", "tahfidz"]).default("general").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Profil pendidik; dapat ditautkan ke satu akun pengguna berperan teacher. */
export const teachers = mysqlTable(
  "teachers",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").unique().references(() => users.id, { onDelete: "set null" }),
    nip: varchar("nip", { length: 40 }).notNull().unique(),
    fullName: varchar("fullName", { length: 180 }).notNull(),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 30 }),
    address: text("address"),
    signatureUrl: varchar("signatureUrl", { length: 500 }),
    isActive: boolean("isActive").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("teachers_user_idx").on(table.userId)],
);

/** Kelas aktif pada sebuah tahun ajaran dan guru wali kelasnya. */
export const classes = mysqlTable(
  "classes",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    gradeLevel: int("gradeLevel").notNull(),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "restrict" }),
    homeroomTeacherId: int("homeroomTeacherId").references(() => teachers.id, { onDelete: "set null" }),
    capacity: int("capacity").default(30).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("classes_name_year_unique").on(table.name, table.academicYearId),
    index("classes_homeroom_idx").on(table.homeroomTeacherId),
  ],
);

/** Riwayat perubahan Wali Kelas untuk audit penugasan dari waktu ke waktu. */
export const homeroomTeacherHistory = mysqlTable(
  "homeroom_teacher_history",
  {
    id: int("id").autoincrement().primaryKey(),
    classId: int("classId").notNull().references(() => classes.id, { onDelete: "cascade" }),
    previousTeacherId: int("previousTeacherId").references(() => teachers.id, { onDelete: "set null" }),
    nextTeacherId: int("nextTeacherId").references(() => teachers.id, { onDelete: "set null" }),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "restrict" }),
    changedByUserId: int("changedByUserId").references(() => users.id, { onDelete: "set null" }),
    changedAt: timestamp("changedAt").defaultNow().notNull(),
  },
  table => [index("homeroom_history_class_idx").on(table.classId, table.changedAt)],
);

/** Dokumen pendukung lintas modul yang disimpan di object storage dan dicatat metadata-nya. */
export const documentAttachments = mysqlTable(
  "document_attachments",
  {
    id: int("id").autoincrement().primaryKey(),
    module: mysqlEnum("module", ["students", "classes", "teachers", "rpm", "academic", "tahfidz", "ledger", "reports"]).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    fileName: varchar("fileName", { length: 200 }).notNull(),
    fileUrl: varchar("fileUrl", { length: 500 }).notNull(),
    contentType: varchar("contentType", { length: 160 }).notNull(),
    fileSize: int("fileSize").notNull(),
    uploadedByUserId: int("uploadedByUserId").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("document_attachments_module_idx").on(table.module, table.createdAt)],
);

/** Mapel yang menjadi kompetensi atau tanggung jawab seorang guru. */
export const teacherSubjectAssignments = mysqlTable(
  "teacher_subject_assignments",
  {
    id: int("id").autoincrement().primaryKey(),
    teacherId: int("teacherId").notNull().references(() => teachers.id, { onDelete: "cascade" }),
    subjectId: int("subjectId").notNull().references(() => subjects.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("teacher_subject_unique").on(table.teacherId, table.subjectId)],
);

/** Penugasan eksplisit guru ke kelas dan bidang tugas; sumber otorisasi bagi role teacher. */
export const teacherClassAssignments = mysqlTable(
  "teacher_class_assignments",
  {
    id: int("id").autoincrement().primaryKey(),
    teacherId: int("teacherId").notNull().references(() => teachers.id, { onDelete: "cascade" }),
    classId: int("classId").notNull().references(() => classes.id, { onDelete: "cascade" }),
    subjectId: int("subjectId").references(() => subjects.id, { onDelete: "cascade" }),
    teachingRole: mysqlEnum("teachingRole", ["homeroom", "general", "diniyah", "tahfidz"]).default("general").notNull(),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("teacher_class_subject_year_unique").on(table.teacherId, table.classId, table.subjectId, table.academicYearId),
    index("teacher_class_assignments_teacher_idx").on(table.teacherId),
  ],
);

/** Data induk siswa beserta data wali dan status pendaftaran. */
export const students = mysqlTable(
  "students",
  {
    id: int("id").autoincrement().primaryKey(),
    nis: varchar("nis", { length: 40 }).notNull().unique(),
    nisn: varchar("nisn", { length: 40 }).unique(),
    nik: varchar("nik", { length: 32 }).unique(),
    fullName: varchar("fullName", { length: 180 }).notNull(),
    gender: mysqlEnum("gender", ["male", "female"]).notNull(),
    placeOfBirth: varchar("placeOfBirth", { length: 100 }),
    dateOfBirth: date("dateOfBirth").notNull(),
    classId: int("classId").references(() => classes.id, { onDelete: "set null" }),
    guardianName: varchar("guardianName", { length: 180 }).notNull(),
    guardianRelation: varchar("guardianRelation", { length: 60 }),
    guardianPhone: varchar("guardianPhone", { length: 30 }),
    guardianAddress: text("guardianAddress"),
    photoUrl: varchar("photoUrl", { length: 500 }),
    enrollmentStatus: mysqlEnum("enrollmentStatus", ["active", "pending", "graduated", "transferred", "inactive"]).default("active").notNull(),
    enrollmentDate: date("enrollmentDate").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("students_class_idx").on(table.classId), index("students_status_idx").on(table.enrollmentStatus), index("students_nisn_idx").on(table.nisn), index("students_nik_idx").on(table.nik)],
);

/** Dokumen Rencana Pelaksanaan Pembelajaran yang ditulis guru untuk kelas dan semester tertentu. */
export const lessonPlans = mysqlTable(
  "lesson_plans",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 220 }).notNull(),
    teacherId: int("teacherId").notNull().references(() => teachers.id, { onDelete: "restrict" }),
    subjectId: int("subjectId").notNull().references(() => subjects.id, { onDelete: "restrict" }),
    classId: int("classId").notNull().references(() => classes.id, { onDelete: "restrict" }),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "restrict" }),
    semester: mysqlEnum("semester", ["ganjil", "genap"]).notNull(),
    learningObjectives: text("learningObjectives").notNull(),
    content: text("content"),
    mindfulElement: text("mindfulElement"),
    meaningfulElement: text("meaningfulElement"),
    joyfulElement: text("joyfulElement"),
    documentUrl: varchar("documentUrl", { length: 500 }),
    status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("lesson_plans_teacher_class_idx").on(table.teacherId, table.classId)],
);

/** Satu komponen penilaian akademis. Banyak baris dapat tersimpan per siswa/mapel/semester. */
export const academicGrades = mysqlTable(
  "academic_grades",
  {
    id: int("id").autoincrement().primaryKey(),
    studentId: int("studentId").notNull().references(() => students.id, { onDelete: "cascade" }),
    classId: int("classId").notNull().references(() => classes.id, { onDelete: "restrict" }),
    teacherId: int("teacherId").notNull().references(() => teachers.id, { onDelete: "restrict" }),
    subjectId: int("subjectId").notNull().references(() => subjects.id, { onDelete: "restrict" }),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "restrict" }),
    semester: mysqlEnum("semester", ["ganjil", "genap"]).notNull(),
    assessmentType: mysqlEnum("assessmentType", ["tugas", "ulangan", "uts", "uas", "proyek", "praktik", "lainnya"]).notNull(),
    componentName: varchar("componentName", { length: 120 }).notNull(),
    score: decimal("score", { precision: 5, scale: 2 }).notNull(),
    assessmentDate: date("assessmentDate").notNull(),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("academic_grades_student_idx").on(table.studentId),
    index("academic_grades_class_semester_idx").on(table.classId, table.academicYearId, table.semester),
  ],
);

/** Ringkasan nilai akhir yang digunakan sebagai Leger per siswa dan mata pelajaran. */
export const gradeLedgers = mysqlTable(
  "grade_ledgers",
  {
    id: int("id").autoincrement().primaryKey(),
    studentId: int("studentId").notNull().references(() => students.id, { onDelete: "cascade" }),
    classId: int("classId").notNull().references(() => classes.id, { onDelete: "restrict" }),
    subjectId: int("subjectId").notNull().references(() => subjects.id, { onDelete: "restrict" }),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "restrict" }),
    semester: mysqlEnum("semester", ["ganjil", "genap"]).notNull(),
    finalScore: decimal("finalScore", { precision: 5, scale: 2 }).notNull(),
    predicate: varchar("predicate", { length: 4 }),
    description: text("description"),
    calculatedAt: timestamp("calculatedAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("grade_ledgers_student_subject_semester_unique").on(table.studentId, table.subjectId, table.classId, table.academicYearId, table.semester),
    index("grade_ledgers_class_semester_idx").on(table.classId, table.academicYearId, table.semester),
  ],
);

/** Catatan kemajuan hafalan Al-Qur'an dengan field Tahfidz yang eksplisit. */
export const tahfidzEvaluations = mysqlTable(
  "tahfidz_evaluations",
  {
    id: int("id").autoincrement().primaryKey(),
    studentId: int("studentId").notNull().references(() => students.id, { onDelete: "cascade" }),
    classId: int("classId").notNull().references(() => classes.id, { onDelete: "restrict" }),
    teacherId: int("teacherId").notNull().references(() => teachers.id, { onDelete: "restrict" }),
    academicYearId: int("academicYearId").notNull().references(() => academicYears.id, { onDelete: "restrict" }),
    semester: mysqlEnum("semester", ["ganjil", "genap"]).notNull(),
    surah: varchar("surah", { length: 120 }).notNull(),
    ayatRange: varchar("ayatRange", { length: 80 }).notNull(),
    ayatCount: int("ayatCount").notNull(),
    juz: int("juz").notNull(),
    kelancaran: decimal("kelancaran", { precision: 5, scale: 2 }).notNull(),
    fluencyPredicate: mysqlEnum("fluencyPredicate", ["mumtaz", "jayyid_jiddan", "jayyid", "perlu_bimbingan"]).notNull(),
    notes: text("notes"),
    evaluatedAt: date("evaluatedAt").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("tahfidz_student_idx").on(table.studentId),
    index("tahfidz_class_semester_idx").on(table.classId, table.academicYearId, table.semester),
  ],
);

/** Jejak aktivitas ringkas untuk dashboard dan kebutuhan audit internal. */
export const activityLogs = mysqlTable(
  "activity_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    actorUserId: int("actorUserId").references(() => users.id, { onDelete: "set null" }),
    module: varchar("module", { length: 50 }).notNull(),
    action: varchar("action", { length: 80 }).notNull(),
    description: varchar("description", { length: 300 }).notNull(),
    entityId: int("entityId"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("activity_logs_created_idx").on(table.createdAt)],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Student = typeof students.$inferSelect;
export type Teacher = typeof teachers.$inferSelect;
export type SchoolClass = typeof classes.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type LessonPlan = typeof lessonPlans.$inferSelect;
export type AcademicGrade = typeof academicGrades.$inferSelect;
export type GradeLedger = typeof gradeLedgers.$inferSelect;
export type TahfidzEvaluation = typeof tahfidzEvaluations.$inferSelect;
