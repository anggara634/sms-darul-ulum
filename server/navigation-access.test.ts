import { describe, expect, it } from "vitest";
import { canAccessSidebar, type SidebarSection } from "../shared/navigationAccess";

const allSections: SidebarSection[] = ["dashboard", "students", "classes", "teachers", "lessonPlans", "academicGrades", "ledger", "reports", "tahfidz", "profile"];

describe("aturan visibilitas sidebar", () => {
  it("memberikan Guru semua menu kerja kecuali Guru dan Kelas", () => {
    const visible = allSections.filter(section => canAccessSidebar("teacher", section));
    expect(visible).toEqual(["dashboard", "students", "lessonPlans", "academicGrades", "ledger", "reports", "tahfidz", "profile"]);
  });

  it("mempertahankan akses penuh Administrator dan menolak sesi tanpa peran", () => {
    expect(allSections.every(section => canAccessSidebar("admin", section))).toBe(true);
    expect(allSections.every(section => !canAccessSidebar(undefined, section))).toBe(true);
  });
});
