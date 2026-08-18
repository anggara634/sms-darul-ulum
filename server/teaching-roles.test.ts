import { describe, expect, it } from "vitest";
import { isTeachingRoleAuthorized, teachingRoleForSubjectCategory, teachingRoles } from "../shared/teachingRoles";

describe("pemetaan bidang tugas guru", () => {
  it("menyediakan tepat empat bidang tugas resmi", () => {
    expect(teachingRoles).toEqual(["homeroom", "general", "diniyah", "tahfidz"]);
  });

  it("memetakan kategori mapel ke bidang tugas yang sesuai", () => {
    expect(teachingRoleForSubjectCategory("general")).toBe("general");
    expect(teachingRoleForSubjectCategory("islamic")).toBe("diniyah");
    expect(teachingRoleForSubjectCategory("tahfidz")).toBe("tahfidz");
  });

  it("menolak Guru Umum, Diniyah, dan Tahfidz pada bidang tugas yang tidak sesuai", () => {
    expect(isTeachingRoleAuthorized("general", "general")).toBe(true);
    expect(isTeachingRoleAuthorized("diniyah", "diniyah")).toBe(true);
    expect(isTeachingRoleAuthorized("tahfidz", "tahfidz")).toBe(true);
    expect(isTeachingRoleAuthorized("general", "tahfidz")).toBe(false);
    expect(isTeachingRoleAuthorized("diniyah", "general")).toBe(false);
    expect(isTeachingRoleAuthorized("tahfidz", "diniyah")).toBe(false);
  });
});
