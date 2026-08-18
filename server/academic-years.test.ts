import { describe, expect, it } from "vitest";
import { academicYearHorizon, buildAcademicYearRange } from "../shared/academicYears";

describe("rentang tahun ajaran", () => {
  it("membentuk pilihan berurutan sejak 2024 dengan periode Juli sampai Juni", () => {
    expect(buildAcademicYearRange(2026)).toEqual([
      { name: "2024/2025", startDate: new Date(Date.UTC(2024, 6, 1)), endDate: new Date(Date.UTC(2025, 5, 30)) },
      { name: "2025/2026", startDate: new Date(Date.UTC(2025, 6, 1)), endDate: new Date(Date.UTC(2026, 5, 30)) },
      { name: "2026/2027", startDate: new Date(Date.UTC(2026, 6, 1)), endDate: new Date(Date.UTC(2027, 5, 30)) },
    ]);
  });

  it("menyediakan lima tahun ke depan dari tahun kalender berjalan", () => {
    expect(academicYearHorizon(new Date(Date.UTC(2026, 0, 1)))).toBe(2031);
  });
});
