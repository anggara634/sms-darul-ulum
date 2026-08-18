import { describe, expect, it, vi } from "vitest";
import { buildHomeroomSyncPlan, executeHomeroomSync } from "../shared/homeroomSync";
import { applyHomeroomSyncPlan } from "./db";

describe("sinkronisasi Wali Kelas", () => {
  it("membuat perubahan data Kelas dan penugasan homeroom saat wali kelas ditetapkan", () => {
    expect(buildHomeroomSyncPlan({ classId: 3, academicYearId: 1, teacherId: 8 })).toEqual({
      classId: 3,
      clearExistingHomeroomAssignments: true,
      homeroomTeacherId: 8,
      assignment: { teacherId: 8, classId: 3, academicYearId: 1, teachingRole: "homeroom" },
    });
  });

  it("menghapus penugasan homeroom dan mengosongkan wali kelas saat pilihan dihapus", () => {
    expect(buildHomeroomSyncPlan({ classId: 3, academicYearId: 1, teacherId: null })).toEqual({
      classId: 3,
      clearExistingHomeroomAssignments: true,
      homeroomTeacherId: null,
      assignment: null,
    });
  });

  it("menulis perubahan kelas dan penugasan homeroom saat rencana diterapkan", async () => {
    const deleteWhere = vi.fn().mockResolvedValue(undefined);
    const insertValues = vi.fn().mockResolvedValue(undefined);
    const updateWhere = vi.fn().mockResolvedValue(undefined);
    const updateSet = vi.fn(() => ({ where: updateWhere }));
    const tx = {
      delete: vi.fn(() => ({ where: deleteWhere })),
      insert: vi.fn(() => ({ values: insertValues })),
      update: vi.fn(() => ({ set: updateSet })),
    };
    const plan = buildHomeroomSyncPlan({ classId: 3, academicYearId: 1, teacherId: 8 });

    await applyHomeroomSyncPlan(tx, plan);

    expect(tx.delete).toHaveBeenCalledTimes(1);
    expect(insertValues).toHaveBeenCalledWith(plan.assignment);
    expect(updateSet).toHaveBeenCalledWith({ homeroomTeacherId: 8 });
  });

  it("menghapus penugasan tanpa membuat baris baru saat Wali Kelas dikosongkan", async () => {
    const deleteWhere = vi.fn().mockResolvedValue(undefined);
    const insertValues = vi.fn().mockResolvedValue(undefined);
    const updateWhere = vi.fn().mockResolvedValue(undefined);
    const updateSet = vi.fn(() => ({ where: updateWhere }));
    const tx = {
      delete: vi.fn(() => ({ where: deleteWhere })),
      insert: vi.fn(() => ({ values: insertValues })),
      update: vi.fn(() => ({ set: updateSet })),
    };

    await applyHomeroomSyncPlan(tx, buildHomeroomSyncPlan({ classId: 3, academicYearId: 1, teacherId: null }));

    expect(tx.delete).toHaveBeenCalledTimes(1);
    expect(insertValues).not.toHaveBeenCalled();
    expect(updateSet).toHaveBeenCalledWith({ homeroomTeacherId: null });
  });

  it("benar-benar menyinkronkan state kelas dan penugasan ketika wali kelas diganti lalu dihapus", async () => {
    const state = {
      classes: [{ id: 3, homeroomTeacherId: 7 as number | null }],
      assignments: [{ teacherId: 7, classId: 3, academicYearId: 1, teachingRole: "homeroom" as const }],
    };
    const store = {
      clearHomeroomAssignments: (classId: number) => { state.assignments = state.assignments.filter(item => !(item.classId === classId && item.teachingRole === "homeroom")); },
      addHomeroomAssignment: (assignment: { teacherId: number; classId: number; academicYearId: number; teachingRole: "homeroom" }) => { state.assignments.push(assignment); },
      setClassHomeroomTeacher: (classId: number, teacherId: number | null) => { state.classes = state.classes.map(item => item.id === classId ? { ...item, homeroomTeacherId: teacherId } : item); },
    };

    await executeHomeroomSync(store, buildHomeroomSyncPlan({ classId: 3, academicYearId: 1, teacherId: 8 }));
    expect(state.classes[0].homeroomTeacherId).toBe(8);
    expect(state.assignments).toEqual([{ teacherId: 8, classId: 3, academicYearId: 1, teachingRole: "homeroom" }]);

    await executeHomeroomSync(store, buildHomeroomSyncPlan({ classId: 3, academicYearId: 1, teacherId: null }));
    expect(state.classes[0].homeroomTeacherId).toBeNull();
    expect(state.assignments).toEqual([]);
  });
});
