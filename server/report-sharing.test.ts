import { describe, expect, it } from "vitest";
import { buildReportWhatsAppUrl, normalizeIndonesianWhatsAppNumber } from "@shared/reportSharing";

describe("pengiriman rapor WhatsApp", () => {
  it("menormalisasi nomor wali Indonesia", () => {
    expect(normalizeIndonesianWhatsAppNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeIndonesianWhatsAppNumber("+62 812 3456 7890")).toBe("6281234567890");
  });

  it("membuat tautan WhatsApp dengan pesan rapor yang relevan", () => {
    const url = buildReportWhatsAppUrl({ phone: "081234567890", studentName: "Ahmad", className: "1 Abu Bakar", academicYearName: "2026/2027", semester: "ganjil" });
    expect(url).toContain("https://wa.me/6281234567890?");
    expect(decodeURIComponent(url ?? "")).toContain("Rapor Ahmad");
  });
});
