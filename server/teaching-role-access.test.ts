import { afterEach, describe, expect, it, vi } from "vitest";
import { assertTeacherAssignment, assertTeachingRoleAccess, setDatabaseForTesting } from "./db";

function databaseWithQueryResults(results: unknown[][]) {
  const queue = [...results];
  const query = {
    from: vi.fn(() => query),
    where: vi.fn(() => query),
    limit: vi.fn(() => Promise.resolve(queue.shift() ?? [])),
  };
  return { select: vi.fn(() => query) };
}

const teacherUser = {
  id: 2, openId: "teacher-access-test", name: "Guru", email: null, loginMethod: "test", role: "teacher", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date(),
} as any;

afterEach(() => setDatabaseForTesting(null));

describe("otorisasi bidang tugas pada server", () => {
  it("mengizinkan Guru Umum, Diniyah, dan Tahfidz hanya pada modul sesuai bidang tugasnya", () => {
    expect(() => assertTeachingRoleAccess("general", "general")).not.toThrow();
    expect(() => assertTeachingRoleAccess("diniyah", "diniyah")).not.toThrow();
    expect(() => assertTeachingRoleAccess("tahfidz", "tahfidz")).not.toThrow();
  });

  it("menolak akses lintas bidang tugas tanpa mengandalkan mock penolakan", () => {
    expect(() => assertTeachingRoleAccess("general", "tahfidz")).toThrow("bidang tugas");
    expect(() => assertTeachingRoleAccess("diniyah", "general")).toThrow("bidang tugas");
    expect(() => assertTeachingRoleAccess("tahfidz", "diniyah")).toThrow("bidang tugas");
  });

  it("memberikan akses operasional penuh kepada Guru tanpa membatasi bidang tugas", async () => {
    setDatabaseForTesting(databaseWithQueryResults([
      [{ id: 14, userId: 2 }],
      [{ id: 91, teachingRole: "general" }],
    ]) as any);
    await expect(assertTeacherAssignment(teacherUser, 3, undefined, 1, "general")).resolves.toBeNull();
    await expect(assertTeacherAssignment(teacherUser, 3, undefined, 1, "tahfidz")).resolves.toBeNull();
  });
});
