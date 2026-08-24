import { describe, expect, it } from "vitest";
import { isBootstrapAdministrator } from "@shared/administratorPromotion";

describe("promosi Administrator saat login", () => {
  it("mengenali semua email Administrator yang disetujui tanpa membedakan kapitalisasi", () => {
    expect(isBootstrapAdministrator("Ramadhanii2468@GMAIL.COM")).toBe(true);
    expect(isBootstrapAdministrator("fauziarisdawati@gmail.com")).toBe(true);
    expect(isBootstrapAdministrator("KANGGEOMMA0768@gmail.com")).toBe(true);
  });

  it("menolak email lain atau email kosong", () => {
    expect(isBootstrapAdministrator("guru@contoh.id")).toBe(false);
    expect(isBootstrapAdministrator(null)).toBe(false);
  });
});
