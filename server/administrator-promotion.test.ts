import { describe, expect, it } from "vitest";
import { isBootstrapAdministrator } from "@shared/administratorPromotion";

describe("promosi Administrator saat login", () => {
  it("mengenali email Administrator yang disetujui tanpa membedakan kapitalisasi", () => {
    expect(isBootstrapAdministrator("Ramadhanii2468@GMAIL.COM")).toBe(true);
  });

  it("menolak email lain atau email kosong", () => {
    expect(isBootstrapAdministrator("guru@contoh.id")).toBe(false);
    expect(isBootstrapAdministrator(null)).toBe(false);
  });
});
