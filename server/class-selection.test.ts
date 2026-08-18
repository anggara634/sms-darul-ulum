import { describe, expect, it } from "vitest";
import { studentsForClass } from "../client/src/lib/classSelection";

describe("pemilihan siswa berdasarkan kelas", () => {
  const students = [
    { id: 1, fullName: "Ahmad", classId: 1 },
    { id: 2, fullName: "Fatimah", classId: 2 },
    { id: 3, fullName: "Zaid", classId: 1 },
    { id: 4, fullName: "Tanpa Kelas", classId: null },
  ];

  it("tidak menawarkan siswa sebelum kelas dipilih", () => {
    expect(studentsForClass(students, "")).toEqual([]);
  });

  it("hanya menawarkan siswa yang tercatat pada kelas terpilih", () => {
    expect(studentsForClass(students, 1).map(student => student.fullName)).toEqual(["Ahmad", "Zaid"]);
    expect(studentsForClass(students, 2).map(student => student.fullName)).toEqual(["Fatimah"]);
  });
});
