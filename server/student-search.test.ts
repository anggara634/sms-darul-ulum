import { describe, expect, it } from "vitest";
import { filterStudentsByIdentity } from "@shared/studentSearch";

const students = [
  { fullName: "Ahmad Fikri", nis: "S-2401", nik: "3273010101010001" },
  { fullName: "Maryam Zahra", nis: "S-2402", nik: "3273010202020002" },
];

describe("filterStudentsByIdentity", () => {
  it("menemukan siswa berdasarkan NIS", () => {
    expect(filterStudentsByIdentity(students, "2402").map(student => student.fullName)).toEqual(["Maryam Zahra"]);
  });

  it("menemukan siswa berdasarkan NIK dan nama", () => {
    expect(filterStudentsByIdentity(students, "010101")).toHaveLength(1);
    expect(filterStudentsByIdentity(students, "maryam")).toHaveLength(1);
  });
});
