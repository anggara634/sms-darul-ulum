import {
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  inArray,
} from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  academicGrades,
  academicYears,
  activityLogs,
  classes,
  documentAttachments,
  gradeLedgers,
  gradeWeightSettings,
  homeroomTeacherHistory,
  InsertUser,
  lessonPlans,
  students,
  subjects,
  tahfidzEvaluations,
  teacherClassAssignments,
  teacherSubjectAssignments,
  teachers,
  reportSettings,
  User,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { isBootstrapAdministrator } from "@shared/administratorPromotion";
import { resolveUserRoleSync } from "@shared/userRoleSync";
import { buildClassLedger, calculateAcademicFinalScore, calculatePredicate, DEFAULT_GRADE_WEIGHTS, type GradeWeights } from "./gradeLogic";
import { academicYearHorizon, buildAcademicYearRange } from "../shared/academicYears";
import { buildHomeroomSyncPlan, executeHomeroomSync, HomeroomSyncPlan } from "../shared/homeroomSync";
import { TeachingRole, isTeachingRoleAuthorized, teachingRoleForSubjectCategory } from "../shared/teachingRoles";

let _db: ReturnType<typeof drizzle> | null = null;

/** Khusus pengujian regresi: mengganti koneksi agar jalur query server dapat diuji tanpa data operasional. */
export function setDatabaseForTesting(database: any | null) {
  _db = database;
}

/** Membuat koneksi Drizzle secara lazy agar tooling lokal tetap dapat berjalan. */
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database tidak tersedia.");
  return db;
}

export type DocumentModule = "students" | "classes" | "teachers" | "rpm" | "academic" | "tahfidz" | "ledger" | "reports";

export async function createDocumentAttachment(input: {
  module: DocumentModule; title: string; fileName: string; fileUrl: string; contentType: string; fileSize: number; uploadedByUserId: number;
}) {
  const db = await requireDb();
  const [result] = await db.insert(documentAttachments).values(input);
  return Number(result.insertId);
}

export async function listDocumentAttachments(module?: DocumentModule) {
  const db = await requireDb();
  return db.select({
    id: documentAttachments.id, module: documentAttachments.module, title: documentAttachments.title, fileName: documentAttachments.fileName,
    fileUrl: documentAttachments.fileUrl, contentType: documentAttachments.contentType, fileSize: documentAttachments.fileSize, createdAt: documentAttachments.createdAt,
    uploaderName: users.name,
  }).from(documentAttachments).leftJoin(users, eq(documentAttachments.uploadedByUserId, users.id)).where(module ? eq(documentAttachments.module, module) : undefined).orderBy(desc(documentAttachments.createdAt));
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");

  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;

  textFields.forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });

  const roleSync = resolveUserRoleSync({ email: user.email, requestedRole: user.role, openId: user.openId, ownerOpenId: ENV.ownerOpenId });
  values.role = roleSync.role;
  if (roleSync.shouldUpdateExistingRole) updateSet.role = roleSync.role;
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getTeacherByUserId(userId: number) {
  const db = await requireDb();
  const result = await db.select().from(teachers).where(eq(teachers.userId, userId)).limit(1);
  return result[0];
}

/** Mengambil profil guru yang terikat dengan akun masuk saat ini. */
export async function getTeacherProfile(userId: number) {
  return getTeacherByUserId(userId);
}

/** Membatasi pembaruan profil mandiri pada informasi kontak, bukan identitas administrasi guru. */
export async function updateTeacherProfile(userId: number, values: Pick<typeof teachers.$inferInsert, "email" | "phone" | "address">) {
  const db = await requireDb();
  const teacher = await getTeacherByUserId(userId);
  if (!teacher) return undefined;
  await db.update(teachers).set(values).where(eq(teachers.id, teacher.id));
  return getTeacherByUserId(userId);
}

/** Memperoleh kelas yang dapat diakses oleh guru berdasarkan penugasan eksplisitnya. */
export async function getAssignedClassIds(user: User) {
  if (user.role === "admin" || user.role === "teacher") return null;
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) return [];
  const db = await requireDb();
  const assignments = await db
    .select({ classId: teacherClassAssignments.classId })
    .from(teacherClassAssignments)
    .where(eq(teacherClassAssignments.teacherId, teacher.id));
  return Array.from(new Set(assignments.map(assignment => assignment.classId)));
}

/** Menolak akses guru di luar kelas ajarnya, dengan opsi memeriksa tahun ajaran. */
export async function assertTeacherAssignment(
  user: User,
  classId: number,
  subjectId?: number,
  academicYearId?: number,
  requiredRole?: TeachingRole,
) {
  if (user.role === "admin" || user.role === "teacher") return null;
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) throw new Error("Profil guru tidak ditemukan untuk akun ini.");

  const db = await requireDb();
  let teachingRole = requiredRole;
  if (!teachingRole && subjectId !== undefined) {
    const subject = await db
      .select({ category: subjects.category })
      .from(subjects)
      .where(eq(subjects.id, subjectId))
      .limit(1);
    if (!subject[0]) throw new Error("Mata pelajaran tidak ditemukan.");
    teachingRole = teachingRoleForSubjectCategory(subject[0].category);
  }
  const conditions = [
    eq(teacherClassAssignments.teacherId, teacher.id),
    eq(teacherClassAssignments.classId, classId),
  ];
  if (academicYearId !== undefined) conditions.push(eq(teacherClassAssignments.academicYearId, academicYearId));
  const assignment = await db
    .select({ id: teacherClassAssignments.id, teachingRole: teacherClassAssignments.teachingRole })
    .from(teacherClassAssignments)
    .where(and(...conditions))
    .limit(1);

  assertTeachingRoleAccess(assignment[0]?.teachingRole, teachingRole);
  return teacher;
}

/** Menolak akses bila bidang tugas tersimpan tidak sama dengan modul yang diminta. */
export function assertTeachingRoleAccess(assignedRole: TeachingRole | undefined, requiredRole?: TeachingRole) {
  if (!assignedRole || (requiredRole && !isTeachingRoleAuthorized(assignedRole, requiredRole))) {
    throw new Error("Anda tidak memiliki bidang tugas yang sesuai pada kelas ini.");
  }
}

export async function createActivity(
  userId: number,
  module: string,
  action: string,
  description: string,
  entityId?: number,
) {
  const db = await requireDb();
  await db.insert(activityLogs).values({ actorUserId: userId, module, action, description, entityId });
}

export async function getDashboardOverview(user: User) {
  const db = await requireDb();
  const assignedClassIds = await getAssignedClassIds(user);

  const studentCountQuery = assignedClassIds === null
    ? db.select({ total: count() }).from(students)
    : assignedClassIds.length
      ? db.select({ total: count() }).from(students).where(inArray(students.classId, assignedClassIds))
      : Promise.resolve([{ total: 0 }]);

  const classCountQuery = assignedClassIds === null
    ? db.select({ total: count() }).from(classes)
    : Promise.resolve([{ total: assignedClassIds.length }]);

  const teacherCountQuery = db.select({ total: count() }).from(teachers);

  const [studentCount, classCount, teacherCount, recentActivities] = await Promise.all([
    studentCountQuery,
    classCountQuery,
    teacherCountQuery,
    db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(7),
  ]);

  return {
    totalStudents: Number(studentCount[0]?.total ?? 0),
    totalClasses: Number(classCount[0]?.total ?? 0),
    totalTeachers: Number(teacherCount[0]?.total ?? 0),
    activities: recentActivities,
  };
}

/** Statistik operasional dashboard, disusun dari data nyata dan siap divisualkan. */
export async function getDashboardStatistics(user: User, academicYearId: number, semester: "ganjil" | "genap") {
  const db = await requireDb();
  const assignedClassIds = await getAssignedClassIds(user);
  const empty = {
    studentsByStatus: ["active", "pending", "graduated", "transferred", "inactive"].map(status => ({ status, total: 0 })),
    gradeDistribution: ["A", "B", "C", "D"].map(predicate => ({ predicate, total: 0 })),
  };
  if (assignedClassIds?.length === 0) return empty;
  const studentCondition = assignedClassIds === null ? undefined : inArray(students.classId, assignedClassIds);
  const gradeCondition = assignedClassIds === null ? undefined : inArray(academicGrades.classId, assignedClassIds);
  const [studentRows, gradeRows, weights] = await Promise.all([
    db.select({ status: students.enrollmentStatus }).from(students).where(studentCondition),
    db.select({ studentId: academicGrades.studentId, subjectId: academicGrades.subjectId, subjectName: subjects.name, assessmentType: academicGrades.assessmentType, score: academicGrades.score }).from(academicGrades).innerJoin(subjects, eq(academicGrades.subjectId, subjects.id)).where(and(eq(academicGrades.academicYearId, academicYearId), eq(academicGrades.semester, semester), gradeCondition)),
    getGradeWeightSettings(academicYearId, semester),
  ]);
  const statusTotals = new Map(empty.studentsByStatus.map(item => [item.status, 0]));
  studentRows.forEach(row => statusTotals.set(row.status, (statusTotals.get(row.status) ?? 0) + 1));
  const groupedScores = new Map<string, typeof gradeRows>();
  gradeRows.forEach(row => { if (row.subjectId === null) return; const key = `${row.studentId}:${row.subjectId}`; groupedScores.set(key, [...(groupedScores.get(key) ?? []), row]); });
  const predicateTotals = new Map(empty.gradeDistribution.map(item => [item.predicate, 0]));
  groupedScores.forEach(rows => {
    const score = calculateAcademicFinalScore(rows.filter((row): row is typeof row & { subjectId: number } => row.subjectId !== null).map(row => ({ ...row, score: Number(row.score) })), weights);
    if (score === null) return;
    const predicate = calculatePredicate(score);
    if (predicate) predicateTotals.set(predicate, (predicateTotals.get(predicate) ?? 0) + 1);
  });
  return {
    studentsByStatus: empty.studentsByStatus.map(item => ({ ...item, total: statusTotals.get(item.status) ?? 0 })),
    gradeDistribution: empty.gradeDistribution.map(item => ({ ...item, total: predicateTotals.get(item.predicate) ?? 0 })),
  };
}

export async function listStudentsForUser(user: User) {
  const db = await requireDb();
  const rows = db
    .select({
      id: students.id,
      nis: students.nis,
      nisn: students.nisn,
      nik: students.nik,
      fullName: students.fullName,
      gender: students.gender,
      placeOfBirth: students.placeOfBirth,
      dateOfBirth: students.dateOfBirth,
      classId: students.classId,
      className: classes.name,
      guardianName: students.guardianName,
      guardianRelation: students.guardianRelation,
      guardianPhone: students.guardianPhone,
      guardianAddress: students.guardianAddress,
      photoUrl: students.photoUrl,
      enrollmentStatus: students.enrollmentStatus,
      enrollmentDate: students.enrollmentDate,
      createdAt: students.createdAt,
    })
    .from(students)
    .leftJoin(classes, eq(students.classId, classes.id));
  const assignedClassIds = await getAssignedClassIds(user);
  if (assignedClassIds === null) return rows.orderBy(asc(students.fullName));
  if (!assignedClassIds.length) return [];
  return rows.where(inArray(students.classId, assignedClassIds)).orderBy(asc(students.fullName));
}

export async function getStudentById(id: number) {
  const db = await requireDb();
  const result = await db.select().from(students).where(eq(students.id, id)).limit(1);
  return result[0];
}

export async function createStudent(values: typeof students.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(students).values(values);
  return Number(result[0].insertId);
}

export async function importStudents(values: (typeof students.$inferInsert)[]) {
  const db = await requireDb();
  await db.transaction(async tx => {
    await tx.insert(students).values(values);
  });
  return values.length;
}

export async function updateStudent(id: number, values: Partial<typeof students.$inferInsert>) {
  const db = await requireDb();
  await db.update(students).set(values).where(eq(students.id, id));
}

export async function deleteStudent(id: number) {
  const db = await requireDb();
  await db.delete(students).where(eq(students.id, id));
}

export async function listClassesForUser(user: User) {
  const db = await requireDb();
  const rows = db
    .select({
      id: classes.id,
      name: classes.name,
      gradeLevel: classes.gradeLevel,
      academicYearId: classes.academicYearId,
      academicYearName: academicYears.name,
      homeroomTeacherId: classes.homeroomTeacherId,
      homeroomTeacherName: teachers.fullName,
      capacity: classes.capacity,
      createdAt: classes.createdAt,
    })
    .from(classes)
    .innerJoin(academicYears, eq(classes.academicYearId, academicYears.id))
    .leftJoin(teachers, eq(classes.homeroomTeacherId, teachers.id));
  const assignedClassIds = await getAssignedClassIds(user);
  if (assignedClassIds === null) return rows.orderBy(asc(classes.gradeLevel), asc(classes.name));
  if (!assignedClassIds.length) return [];
  return rows.where(inArray(classes.id, assignedClassIds)).orderBy(asc(classes.gradeLevel), asc(classes.name));
}

export async function createClass(values: typeof classes.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(classes).values(values);
  return Number(result[0].insertId);
}

export async function updateClass(id: number, values: Partial<typeof classes.$inferInsert>) {
  const db = await requireDb();
  await db.update(classes).set(values).where(eq(classes.id, id));
}

/** Menjadikan data Kelas dan penugasan bidang tugas Wali Kelas selalu konsisten. */
export async function syncClassHomeroomTeacher(classId: number, requestedTeacherId?: number | null, changedByUserId?: number) {
  const db = await requireDb();
  await db.transaction(async tx => {
    const classRow = await tx
      .select({ academicYearId: classes.academicYearId, homeroomTeacherId: classes.homeroomTeacherId })
      .from(classes)
      .where(eq(classes.id, classId))
      .limit(1);
    if (!classRow[0]) throw new Error("Kelas tidak ditemukan.");

    const previousTeacherId = classRow[0].homeroomTeacherId;
    const teacherId = requestedTeacherId === undefined ? previousTeacherId : requestedTeacherId;
    const plan = buildHomeroomSyncPlan({ classId, academicYearId: classRow[0].academicYearId, teacherId });
    await applyHomeroomSyncPlan(tx, plan);
    if (previousTeacherId !== teacherId) {
      await tx.insert(homeroomTeacherHistory).values({ classId, previousTeacherId, nextTeacherId: teacherId, academicYearId: classRow[0].academicYearId, changedByUserId: changedByUserId ?? null });
    }
  });
}

/** Menjalankan perubahan persistensi yang diperlukan untuk menjaga sinkronisasi Wali Kelas. */
export async function applyHomeroomSyncPlan(tx: any, plan: HomeroomSyncPlan) {
  await executeHomeroomSync({
    clearHomeroomAssignments: () => tx.delete(teacherClassAssignments).where(and(
      eq(teacherClassAssignments.classId, plan.classId),
      eq(teacherClassAssignments.teachingRole, "homeroom"),
    )),
    addHomeroomAssignment: assignment => tx.insert(teacherClassAssignments).values(assignment),
    setClassHomeroomTeacher: (classId, teacherId) => tx.update(classes).set({ homeroomTeacherId: teacherId }).where(eq(classes.id, classId)),
  }, plan);
}

export async function deleteClass(id: number) {
  const db = await requireDb();
  await db.delete(classes).where(eq(classes.id, id));
}

/** Mengambil jejak pergantian Wali Kelas, terbaru terlebih dahulu. */
export async function listHomeroomTeacherHistory(classId?: number) {
  const db = await requireDb();
  const rows = await db
    .select({ id: homeroomTeacherHistory.id, classId: homeroomTeacherHistory.classId, className: classes.name, previousTeacherId: homeroomTeacherHistory.previousTeacherId, nextTeacherId: homeroomTeacherHistory.nextTeacherId, academicYearName: academicYears.name, changedByUserId: homeroomTeacherHistory.changedByUserId, changedByName: users.name, changedAt: homeroomTeacherHistory.changedAt })
    .from(homeroomTeacherHistory)
    .innerJoin(classes, eq(homeroomTeacherHistory.classId, classes.id))
    .innerJoin(academicYears, eq(homeroomTeacherHistory.academicYearId, academicYears.id))
    .leftJoin(users, eq(homeroomTeacherHistory.changedByUserId, users.id))
    .where(classId === undefined ? undefined : eq(homeroomTeacherHistory.classId, classId))
    .orderBy(desc(homeroomTeacherHistory.changedAt));
  const teacherIds = Array.from(new Set(rows.flatMap(row => [row.previousTeacherId, row.nextTeacherId]).filter((id): id is number => id !== null)));
  const people = teacherIds.length ? await db.select({ id: teachers.id, fullName: teachers.fullName }).from(teachers).where(inArray(teachers.id, teacherIds)) : [];
  const names = new Map(people.map(person => [person.id, person.fullName]));
  return rows.map(row => ({ ...row, previousTeacherName: row.previousTeacherId ? names.get(row.previousTeacherId) ?? "Guru tidak tersedia" : null, nextTeacherName: row.nextTeacherId ? names.get(row.nextTeacherId) ?? "Guru tidak tersedia" : null }));
}

export async function listTeachersForUser(user: User) {
  const db = await requireDb();
  if (user.role === "admin") return db.select().from(teachers).orderBy(asc(teachers.fullName));
  const teacher = await getTeacherByUserId(user.id);
  return teacher ? [teacher] : [];
}

export async function createTeacher(values: typeof teachers.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(teachers).values(values);
  return Number(result[0].insertId);
}

export async function updateTeacher(id: number, values: Partial<typeof teachers.$inferInsert>) {
  const db = await requireDb();
  await db.update(teachers).set(values).where(eq(teachers.id, id));
}

export async function deleteTeacher(id: number) {
  const db = await requireDb();
  await db.delete(teachers).where(eq(teachers.id, id));
}

export async function listTeacherSubjectAssignments() {
  const db = await requireDb();
  return db
    .select({
      id: teacherSubjectAssignments.id,
      teacherId: teacherSubjectAssignments.teacherId,
      teacherName: teachers.fullName,
      subjectId: teacherSubjectAssignments.subjectId,
      subjectName: subjects.name,
    })
    .from(teacherSubjectAssignments)
    .innerJoin(teachers, eq(teacherSubjectAssignments.teacherId, teachers.id))
    .innerJoin(subjects, eq(teacherSubjectAssignments.subjectId, subjects.id))
    .orderBy(asc(teachers.fullName), asc(subjects.name));
}

export async function createTeacherSubjectAssignment(values: typeof teacherSubjectAssignments.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(teacherSubjectAssignments).values(values);
  return Number(result[0].insertId);
}

export async function deleteTeacherSubjectAssignment(id: number) {
  const db = await requireDb();
  await db.delete(teacherSubjectAssignments).where(eq(teacherSubjectAssignments.id, id));
}

export async function listTeacherClassAssignments() {
  const db = await requireDb();
  return db
    .select({
      id: teacherClassAssignments.id,
      teacherId: teacherClassAssignments.teacherId,
      teacherName: teachers.fullName,
      classId: teacherClassAssignments.classId,
      className: classes.name,
      teachingRole: teacherClassAssignments.teachingRole,
      academicYearId: teacherClassAssignments.academicYearId,
      academicYearName: academicYears.name,
    })
    .from(teacherClassAssignments)
    .innerJoin(teachers, eq(teacherClassAssignments.teacherId, teachers.id))
    .innerJoin(classes, eq(teacherClassAssignments.classId, classes.id))
    .innerJoin(academicYears, eq(teacherClassAssignments.academicYearId, academicYears.id))
    .orderBy(asc(teachers.fullName), asc(classes.name));
}

export async function createTeacherClassAssignment(values: typeof teacherClassAssignments.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(teacherClassAssignments).values(values);
  return Number(result[0].insertId);
}

/**
 * Menetapkan bidang tugas dan kelas dalam satu transaksi serta menghindari penugasan ganda.
 */
export async function ensureTeacherTeachingAssignment(values: {
  teacherId: number;
  classId: number;
  teachingRole: TeachingRole;
  academicYearId: number;
  changedByUserId?: number;
}) {
  const db = await requireDb();
  return db.transaction(async tx => {
    const classRow = await tx
      .select({ academicYearId: classes.academicYearId, homeroomTeacherId: classes.homeroomTeacherId })
      .from(classes)
      .where(eq(classes.id, values.classId))
      .limit(1);
    if (!classRow[0]) throw new Error("Kelas tidak ditemukan.");
    if (classRow[0].academicYearId !== values.academicYearId) throw new Error("Tahun ajaran penugasan harus sama dengan tahun ajaran kelas.");

    if (values.teachingRole === "homeroom") {
      await tx.delete(teacherClassAssignments).where(and(
        eq(teacherClassAssignments.classId, values.classId),
        eq(teacherClassAssignments.academicYearId, values.academicYearId),
        eq(teacherClassAssignments.teachingRole, "homeroom"),
      ));
    }
    const existing = await tx
      .select({ id: teacherClassAssignments.id })
      .from(teacherClassAssignments)
      .where(and(
        eq(teacherClassAssignments.teacherId, values.teacherId),
        eq(teacherClassAssignments.classId, values.classId),
        eq(teacherClassAssignments.teachingRole, values.teachingRole),
        eq(teacherClassAssignments.academicYearId, values.academicYearId),
      ))
      .limit(1);
    const id = existing[0]?.id ?? Number((await tx.insert(teacherClassAssignments).values(values))[0].insertId);
    if (values.teachingRole === "homeroom") {
      await tx.update(classes).set({ homeroomTeacherId: values.teacherId }).where(eq(classes.id, values.classId));
      if (classRow[0].homeroomTeacherId !== values.teacherId) {
        await tx.insert(homeroomTeacherHistory).values({ classId: values.classId, previousTeacherId: classRow[0].homeroomTeacherId, nextTeacherId: values.teacherId, academicYearId: values.academicYearId, changedByUserId: values.changedByUserId ?? null });
      }
    }
    return id;
  });
}

export async function deleteTeacherClassAssignment(id: number) {
  const db = await requireDb();
  await db.transaction(async tx => {
    const assignment = await tx
      .select({ teacherId: teacherClassAssignments.teacherId, classId: teacherClassAssignments.classId, teachingRole: teacherClassAssignments.teachingRole })
      .from(teacherClassAssignments)
      .where(eq(teacherClassAssignments.id, id))
      .limit(1);
    if (!assignment[0]) return;
    await tx.delete(teacherClassAssignments).where(eq(teacherClassAssignments.id, id));
    if (assignment[0].teachingRole === "homeroom") {
      const remaining = await tx
        .select({ id: teacherClassAssignments.id })
        .from(teacherClassAssignments)
        .where(and(eq(teacherClassAssignments.classId, assignment[0].classId), eq(teacherClassAssignments.teachingRole, "homeroom")))
        .limit(1);
      if (!remaining[0]) {
        await tx.update(classes)
          .set({ homeroomTeacherId: null })
          .where(and(eq(classes.id, assignment[0].classId), eq(classes.homeroomTeacherId, assignment[0].teacherId)));
      }
    }
  });
}

export async function listSubjects() {
  const db = await requireDb();
  return db.select().from(subjects).where(eq(subjects.isActive, true)).orderBy(asc(subjects.name));
}

export async function listAcademicYears() {
  const db = await requireDb();
  const requiredYears = buildAcademicYearRange(academicYearHorizon());
  const existing = await db.select({ name: academicYears.name }).from(academicYears);
  const existingNames = new Set(existing.map(year => year.name));
  const missingYears = requiredYears
    .filter(year => !existingNames.has(year.name))
    .map(year => ({ ...year, isActive: false }));
  if (missingYears.length) await db.insert(academicYears).values(missingYears);
  return db.select().from(academicYears).orderBy(desc(academicYears.isActive), desc(academicYears.startDate));
}

function mapGradeWeights(row?: { taskWeight: string | number; utsWeight: string | number; uasWeight: string | number } | null): GradeWeights {
  return row ? { taskWeight: Number(row.taskWeight), utsWeight: Number(row.utsWeight), uasWeight: Number(row.uasWeight) } : DEFAULT_GRADE_WEIGHTS;
}

export async function getGradeWeightSettings(academicYearId: number, semester: "ganjil" | "genap") {
  const db = await requireDb();
  const result = await db.select().from(gradeWeightSettings).where(and(eq(gradeWeightSettings.academicYearId, academicYearId), eq(gradeWeightSettings.semester, semester))).limit(1);
  return { ...mapGradeWeights(result[0]), academicYearId, semester };
}

export async function upsertGradeWeightSettings(input: GradeWeights & { academicYearId: number; semester: "ganjil" | "genap"; updatedByUserId: number }) {
  const db = await requireDb();
  await db.insert(gradeWeightSettings).values({ ...input, taskWeight: String(input.taskWeight), utsWeight: String(input.utsWeight), uasWeight: String(input.uasWeight) }).onDuplicateKeyUpdate({ set: { taskWeight: String(input.taskWeight), utsWeight: String(input.utsWeight), uasWeight: String(input.uasWeight), updatedByUserId: input.updatedByUserId } });
  return getGradeWeightSettings(input.academicYearId, input.semester);
}

export async function getReportSettings() {
  const db = await requireDb();
  const result = await db.select().from(reportSettings).where(eq(reportSettings.id, 1)).limit(1);
  return result[0] ?? { id: 1, principalName: null, principalNip: null, principalSignatureUrl: null };
}

export async function upsertReportSettings(input: { principalName: string | null; principalNip: string | null; principalSignatureUrl?: string | null; updatedByUserId: number }) {
  const db = await requireDb();
  await db.insert(reportSettings).values({ id: 1, ...input }).onDuplicateKeyUpdate({ set: { principalName: input.principalName, principalNip: input.principalNip, ...(input.principalSignatureUrl !== undefined ? { principalSignatureUrl: input.principalSignatureUrl } : {}), updatedByUserId: input.updatedByUserId } });
  return getReportSettings();
}

export async function updateTeacherSignature(teacherId: number, signatureUrl: string) {
  const db = await requireDb();
  await db.update(teachers).set({ signatureUrl }).where(eq(teachers.id, teacherId));
}

export async function getReportSignatories(classId: number) {
  const db = await requireDb();
  const [classRow, settings] = await Promise.all([
    db.select({ homeroomTeacherId: classes.homeroomTeacherId, homeroomName: teachers.fullName, homeroomNip: teachers.nip, homeroomSignatureUrl: teachers.signatureUrl }).from(classes).leftJoin(teachers, eq(classes.homeroomTeacherId, teachers.id)).where(eq(classes.id, classId)).limit(1),
    getReportSettings(),
  ]);
  return {
    homeroom: classRow[0] ? { id: classRow[0].homeroomTeacherId, name: classRow[0].homeroomName, nip: classRow[0].homeroomNip, signatureUrl: classRow[0].homeroomSignatureUrl } : null,
    principal: { name: settings.principalName, nip: settings.principalNip, signatureUrl: settings.principalSignatureUrl },
  };
}

export async function listLessonPlansForUser(user: User) {
  const db = await requireDb();
  const rows = db
    .select({
      id: lessonPlans.id,
      title: lessonPlans.title,
      teacherId: lessonPlans.teacherId,
      teacherName: teachers.fullName,
      subjectId: lessonPlans.subjectId,
      subjectName: subjects.name,
      classId: lessonPlans.classId,
      className: classes.name,
      academicYearId: lessonPlans.academicYearId,
      academicYearName: academicYears.name,
      semester: lessonPlans.semester,
      learningObjectives: lessonPlans.learningObjectives,
      content: lessonPlans.content,
      mindfulElement: lessonPlans.mindfulElement,
      meaningfulElement: lessonPlans.meaningfulElement,
      joyfulElement: lessonPlans.joyfulElement,
      documentUrl: lessonPlans.documentUrl,
      status: lessonPlans.status,
      createdAt: lessonPlans.createdAt,
      updatedAt: lessonPlans.updatedAt,
    })
    .from(lessonPlans)
    .innerJoin(teachers, eq(lessonPlans.teacherId, teachers.id))
    .innerJoin(subjects, eq(lessonPlans.subjectId, subjects.id))
    .innerJoin(classes, eq(lessonPlans.classId, classes.id))
    .innerJoin(academicYears, eq(lessonPlans.academicYearId, academicYears.id));
  if (user.role === "admin") return rows.orderBy(desc(lessonPlans.updatedAt));
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) return [];
  return rows.where(eq(lessonPlans.teacherId, teacher.id)).orderBy(desc(lessonPlans.updatedAt));
}

export async function getLessonPlan(id: number) {
  const db = await requireDb();
  const result = await db.select().from(lessonPlans).where(eq(lessonPlans.id, id)).limit(1);
  return result[0];
}

export async function createLessonPlan(values: typeof lessonPlans.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(lessonPlans).values(values);
  return Number(result[0].insertId);
}

export async function updateLessonPlan(id: number, values: Partial<typeof lessonPlans.$inferInsert>) {
  const db = await requireDb();
  await db.update(lessonPlans).set(values).where(eq(lessonPlans.id, id));
}

export async function deleteLessonPlan(id: number) {
  const db = await requireDb();
  await db.delete(lessonPlans).where(eq(lessonPlans.id, id));
}

export async function listAcademicGradesForUser(user: User, classId?: number) {
  const db = await requireDb();
  const rows = db
    .select({
      id: academicGrades.id,
      studentId: academicGrades.studentId,
      studentName: students.fullName,
      nis: students.nis,
      classId: academicGrades.classId,
      className: classes.name,
      teacherId: academicGrades.teacherId,
      teacherName: teachers.fullName,
      subjectId: academicGrades.subjectId,
      subjectName: subjects.name,
      academicYearId: academicGrades.academicYearId,
      semester: academicGrades.semester,
      assessmentType: academicGrades.assessmentType,
      componentName: academicGrades.componentName,
      score: academicGrades.score,
      assessmentDate: academicGrades.assessmentDate,
      notes: academicGrades.notes,
    })
    .from(academicGrades)
    .innerJoin(students, eq(academicGrades.studentId, students.id))
    .innerJoin(classes, eq(academicGrades.classId, classes.id))
    .innerJoin(teachers, eq(academicGrades.teacherId, teachers.id))
    .innerJoin(subjects, eq(academicGrades.subjectId, subjects.id));

  if (user.role === "admin") {
    return classId ? rows.where(eq(academicGrades.classId, classId)).orderBy(desc(academicGrades.assessmentDate)) : rows.orderBy(desc(academicGrades.assessmentDate));
  }
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) return [];
  return rows.where(eq(academicGrades.teacherId, teacher.id)).orderBy(desc(academicGrades.assessmentDate));
}

export async function createAcademicGrade(values: typeof academicGrades.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(academicGrades).values(values);
  return Number(result[0].insertId);
}

export async function updateAcademicGrade(id: number, values: Partial<typeof academicGrades.$inferInsert>) {
  const db = await requireDb();
  await db.update(academicGrades).set(values).where(eq(academicGrades.id, id));
}

export async function getAcademicGrade(id: number) {
  const db = await requireDb();
  const result = await db.select().from(academicGrades).where(eq(academicGrades.id, id)).limit(1);
  return result[0];
}

export async function deleteAcademicGrade(id: number) {
  const db = await requireDb();
  await db.delete(academicGrades).where(eq(academicGrades.id, id));
}

export async function listTahfidzForUser(user: User) {
  const db = await requireDb();
  const rows = db
    .select({
      id: tahfidzEvaluations.id,
      studentId: tahfidzEvaluations.studentId,
      studentName: students.fullName,
      nis: students.nis,
      classId: tahfidzEvaluations.classId,
      className: classes.name,
      teacherId: tahfidzEvaluations.teacherId,
      teacherName: teachers.fullName,
      academicYearId: tahfidzEvaluations.academicYearId,
      semester: tahfidzEvaluations.semester,
      surah: tahfidzEvaluations.surah,
      ayatRange: tahfidzEvaluations.ayatRange,
      ayatCount: tahfidzEvaluations.ayatCount,
      juz: tahfidzEvaluations.juz,
      kelancaran: tahfidzEvaluations.kelancaran,
      fluencyPredicate: tahfidzEvaluations.fluencyPredicate,
      notes: tahfidzEvaluations.notes,
      evaluatedAt: tahfidzEvaluations.evaluatedAt,
    })
    .from(tahfidzEvaluations)
    .innerJoin(students, eq(tahfidzEvaluations.studentId, students.id))
    .innerJoin(classes, eq(tahfidzEvaluations.classId, classes.id))
    .innerJoin(teachers, eq(tahfidzEvaluations.teacherId, teachers.id));

  if (user.role === "admin") return rows.orderBy(desc(tahfidzEvaluations.evaluatedAt));
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) return [];
  return rows.where(eq(tahfidzEvaluations.teacherId, teacher.id)).orderBy(desc(tahfidzEvaluations.evaluatedAt));
}

export async function getTahfidzEvaluation(id: number) {
  const db = await requireDb();
  const result = await db.select().from(tahfidzEvaluations).where(eq(tahfidzEvaluations.id, id)).limit(1);
  return result[0];
}

export async function createTahfidzEvaluation(values: typeof tahfidzEvaluations.$inferInsert) {
  const db = await requireDb();
  const result = await db.insert(tahfidzEvaluations).values(values);
  return Number(result[0].insertId);
}

export async function updateTahfidzEvaluation(id: number, values: Partial<typeof tahfidzEvaluations.$inferInsert>) {
  const db = await requireDb();
  await db.update(tahfidzEvaluations).set(values).where(eq(tahfidzEvaluations.id, id));
}

export async function deleteTahfidzEvaluation(id: number) {
  const db = await requireDb();
  await db.delete(tahfidzEvaluations).where(eq(tahfidzEvaluations.id, id));
}

/** Menghasilkan Leger dari rata-rata semua komponen nilai tanpa menyimpan data baru. */
export async function getLedger(classId: number, academicYearId: number, semester: "ganjil" | "genap") {
  const db = await requireDb();
  return db
    .select({
      studentId: students.id,
      nis: students.nis,
      studentName: students.fullName,
      subjectId: subjects.id,
      subjectName: subjects.name,
      averageScore: avg(academicGrades.score),
    })
    .from(academicGrades)
    .innerJoin(students, eq(academicGrades.studentId, students.id))
    .innerJoin(subjects, eq(academicGrades.subjectId, subjects.id))
    .where(
      and(
        eq(academicGrades.classId, classId),
        eq(academicGrades.academicYearId, academicYearId),
        eq(academicGrades.semester, semester),
      ),
    )
    .groupBy(students.id, students.nis, students.fullName, subjects.id, subjects.name)
    .orderBy(asc(students.fullName), asc(subjects.name));
}

/** Membentuk Leger kelas secara langsung dari seluruh nilai akademis dan Nilai Tahfidz. */
export async function getCombinedLedger(classId: number, academicYearId: number, semester: "ganjil" | "genap") {
  const db = await requireDb();
  const [studentRows, academicRows, tahfidzRows, academicWeights, signatures] = await Promise.all([
    db.select({ id: students.id, nis: students.nis, fullName: students.fullName, guardianPhone: students.guardianPhone })
      .from(students)
      .where(eq(students.classId, classId))
      .orderBy(asc(students.fullName)),
    db.select({ studentId: academicGrades.studentId, subjectId: subjects.id, subjectName: subjects.name, assessmentType: academicGrades.assessmentType, score: academicGrades.score })
      .from(academicGrades)
      .innerJoin(subjects, eq(academicGrades.subjectId, subjects.id))
      .where(and(eq(academicGrades.classId, classId), eq(academicGrades.academicYearId, academicYearId), eq(academicGrades.semester, semester))),
    db.select({ studentId: tahfidzEvaluations.studentId, surah: tahfidzEvaluations.surah, ayatCount: tahfidzEvaluations.ayatCount, kelancaran: tahfidzEvaluations.kelancaran })
      .from(tahfidzEvaluations)
      .where(and(eq(tahfidzEvaluations.classId, classId), eq(tahfidzEvaluations.academicYearId, academicYearId), eq(tahfidzEvaluations.semester, semester))),
    getGradeWeightSettings(academicYearId, semester),
    getReportSignatories(classId),
  ]);
  return { ...buildClassLedger({ classId, students: studentRows, academicGrades: academicRows, tahfidzEvaluations: tahfidzRows, academicWeights }), academicWeights, signatures };
}
