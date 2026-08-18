export type SidebarSection = "dashboard" | "students" | "classes" | "teachers" | "lessonPlans" | "academicGrades" | "ledger" | "reports" | "tahfidz" | "profile" | "reportSettings";

export function canAccessSidebar(role: "admin" | "teacher" | undefined, section: SidebarSection) {
  if (role === "admin") return true;
  if (role !== "teacher") return false;
  return section !== "classes" && section !== "teachers" && section !== "reportSettings";
}
