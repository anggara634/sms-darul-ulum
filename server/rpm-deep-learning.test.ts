import { vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  assertTeacherAssignment: vi.fn().mockResolvedValue({ id: 14 }),
  createLessonPlan: vi.fn().mockResolvedValue(501),
  createActivity: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./db", () => dbMocks);

import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

function teacherContext(): TrpcContext {
  return {
    user: { id: 2, openId: "teacher-deep-learning", name: "Guru", email: null, loginMethod: "test", role: "teacher", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("RPM Deep Learning", () => {
  it("menyimpan elemen Mindful, Meaningful, dan Joyful pada RPM guru", async () => {
    const result = await appRouter.createCaller(teacherContext()).lessonPlans.create({
      title: "Adab Menuntut Ilmu", subjectId: 1, classId: 3, academicYearId: 1, semester: "ganjil",
      learningObjectives: "Peserta didik memahami adab belajar.", content: "Diskusi dan praktik adab belajar.",
      mindfulElement: "Peserta didik merefleksikan niat dan fokus belajar.",
      meaningfulElement: "Adab belajar dikaitkan dengan pengalaman di rumah dan sekolah.",
      joyfulElement: "Permainan peran dan apresiasi positif membuat belajar menyenangkan.",
      documentUrl: "https://storage.example/rpm.pdf", status: "draft",
    });
    expect(result).toEqual({ id: 501 });
    expect(dbMocks.createLessonPlan).toHaveBeenCalledWith(expect.objectContaining({
      teacherId: 14,
      mindfulElement: "Peserta didik merefleksikan niat dan fokus belajar.",
      meaningfulElement: "Adab belajar dikaitkan dengan pengalaman di rumah dan sekolah.",
      joyfulElement: "Permainan peran dan apresiasi positif membuat belajar menyenangkan.",
    }));
  });

  it("menolak RPM tanpa elemen Deep Learning yang wajib", async () => {
    const caller = appRouter.createCaller(teacherContext());
    await expect(caller.lessonPlans.create({
      title: "Adab Menuntut Ilmu", subjectId: 1, classId: 3, academicYearId: 1, semester: "ganjil",
      learningObjectives: "Peserta didik memahami adab belajar.", content: "Diskusi dan praktik adab belajar.",
      mindfulElement: "", meaningfulElement: "Adab belajar dikaitkan dengan pengalaman di rumah dan sekolah.", joyfulElement: "Permainan peran dan apresiasi positif membuat belajar menyenangkan.",
      documentUrl: "https://storage.example/rpm.pdf", status: "draft",
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
