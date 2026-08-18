import { describe, expect, it } from "vitest";
import { matchesTeacherSearch } from "../shared/teacherSearch";

describe("pencarian daftar Guru", () => {
  const teacher = { fullName: "Ustadzah Aisyah Rahman", nip: "19890012" };

  it("mencocokkan nama atau NIP tanpa membedakan huruf besar kecil", () => {
    expect(matchesTeacherSearch(teacher, "aisyah")).toBe(true);
    expect(matchesTeacherSearch(teacher, "1989")).toBe(true);
    expect(matchesTeacherSearch(teacher, "RAHMAN")).toBe(true);
  });

  it("mengabaikan spasi awal/akhir dan tidak menampilkan hasil yang tidak cocok", () => {
    expect(matchesTeacherSearch(teacher, "  ")).toBe(true);
    expect(matchesTeacherSearch(teacher, "  Aisyah  ")).toBe(true);
    expect(matchesTeacherSearch(teacher, "Zainab")).toBe(false);
  });
});
