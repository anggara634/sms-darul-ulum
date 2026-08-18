import { TRPCError } from "@trpc/server";
import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

function createTeacherContext(): TrpcContext {
  return {
    user: {
      id: 73,
      openId: "teacher-example",
      name: "Guru Contoh",
      email: "guru@example.test",
      loginMethod: "manus",
      role: "teacher",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("school access control", () => {
  it("menolak guru saat mencoba membuat data siswa", async () => {
    const caller = appRouter.createCaller(createTeacherContext());
    await expect(caller.students.create({
      nis: "S-001",
      fullName: "Siswa Contoh",
      gender: "male",
      dateOfBirth: "2018-01-01",
      guardianName: "Wali Contoh",
      enrollmentDate: "2026-07-01",
      enrollmentStatus: "active",
    })).rejects.toMatchObject<Partial<TRPCError>>({ code: "FORBIDDEN" });
  });

  it("menolak guru saat mencoba mengubah penugasan kelas guru lain", async () => {
    const caller = appRouter.createCaller(createTeacherContext());
    await expect(caller.teachers.assignClass({ teacherId: 4, classId: 2, subjectId: 1, academicYearId: 1 })).rejects.toMatchObject<Partial<TRPCError>>({ code: "FORBIDDEN" });
  });

  it("mewajibkan nomor Juz valid dalam rentang 1 hingga 30", async () => {
    const caller = appRouter.createCaller(createTeacherContext());
    await expect(caller.tahfidz.create({
      studentId: 1,
      classId: 1,
      academicYearId: 1,
      semester: "ganjil",
      surah: "Al-Fatihah",
      ayatRange: "1–7",
      ayatCount: 7,
      juz: 31,
      kelancaran: 90,
      fluencyPredicate: "mumtaz",
      evaluatedAt: "2026-08-17",
    })).rejects.toMatchObject<Partial<TRPCError>>({ code: "BAD_REQUEST" });
  });

  it("menolak alamat email tidak valid pada pembaruan profil pribadi", async () => {
    const caller = appRouter.createCaller(createTeacherContext());
    await expect(caller.profile.update({ email: "alamat-tidak-valid" })).rejects.toMatchObject<Partial<TRPCError>>({ code: "BAD_REQUEST" });
  });
});
