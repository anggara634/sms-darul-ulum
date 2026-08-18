export type HomeroomSyncPlan = {
  classId: number;
  clearExistingHomeroomAssignments: true;
  homeroomTeacherId: number | null;
  assignment: { teacherId: number; classId: number; academicYearId: number; teachingRole: "homeroom" } | null;
};

export type HomeroomSyncStore = {
  clearHomeroomAssignments: (classId: number) => void | Promise<void>;
  addHomeroomAssignment: (assignment: NonNullable<HomeroomSyncPlan["assignment"]>) => void | Promise<void>;
  setClassHomeroomTeacher: (classId: number, teacherId: number | null) => void | Promise<void>;
};

export function buildHomeroomSyncPlan(input: { classId: number; academicYearId: number; teacherId: number | null }): HomeroomSyncPlan {
  return {
    classId: input.classId,
    clearExistingHomeroomAssignments: true,
    homeroomTeacherId: input.teacherId,
    assignment: input.teacherId === null ? null : {
      teacherId: input.teacherId,
      classId: input.classId,
      academicYearId: input.academicYearId,
      teachingRole: "homeroom",
    },
  };
}

/** Menjalankan perubahan state untuk data Kelas dan penugasan Wali Kelas secara berurutan. */
export async function executeHomeroomSync(store: HomeroomSyncStore, plan: HomeroomSyncPlan) {
  await store.clearHomeroomAssignments(plan.classId);
  if (plan.assignment) await store.addHomeroomAssignment(plan.assignment);
  await store.setClassHomeroomTeacher(plan.classId, plan.homeroomTeacherId);
}
