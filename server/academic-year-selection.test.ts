import { describe, expect, it } from "vitest";
import { prioritizeAcademicYear } from "@shared/academicYearSelection";

describe("prioritizeAcademicYear", () => {
  it("menjadikan tahun ajaran aktif sebagai pilihan pertama tanpa menghapus tahun lain", () => {
    const years = [{ id: 1, name: "2024/2025" }, { id: 2, name: "2025/2026" }, { id: 3, name: "2026/2027" }];
    expect(prioritizeAcademicYear(years, 2)).toEqual([years[1], years[0], years[2]]);
    expect(years.map(year => year.id)).toEqual([1, 2, 3]);
  });

  it("mempertahankan daftar jika belum ada tahun aktif", () => {
    const years = [{ id: 1 }];
    expect(prioritizeAcademicYear(years, null)).toBe(years);
  });
});
