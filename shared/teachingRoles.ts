export const teachingRoles = ["homeroom", "general", "diniyah", "tahfidz"] as const;
export type TeachingRole = (typeof teachingRoles)[number];

export function teachingRoleForSubjectCategory(category: "general" | "islamic" | "tahfidz"): TeachingRole {
  if (category === "islamic") return "diniyah";
  if (category === "tahfidz") return "tahfidz";
  return "general";
}

/** Hanya bidang tugas yang tepat yang dapat mengelola data pembelajaran atau penilaian. */
export function isTeachingRoleAuthorized(assignedRole: TeachingRole, requiredRole: TeachingRole): boolean {
  return assignedRole === requiredRole;
}
