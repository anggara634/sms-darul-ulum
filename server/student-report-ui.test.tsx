import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: { role: "admin" } }) }));
vi.mock("@/components/SchoolPrimitives", () => ({
  EmptyState: ({ title }: { title: string }) => React.createElement("div", null, title),
  Field: ({ children }: { children: React.ReactNode }) => React.createElement("label", null, children),
  inputClass: "",
  PageLead: ({ title, description }: { title: string; description: string }) => React.createElement("section", null, title, description),
  RestrictedState: () => React.createElement("div", null, "Terbatas"),
}));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    reference: { classes: { useQuery: () => ({ data: [{ id: 3, name: "1 Abu Bakar" }] }) }, years: { useQuery: () => ({ data: [{ id: 1, name: "2026/2027" }] }) } },
    ledger: { get: { useQuery: () => ({ data: { subjectColumns: [{ id: 1, name: "Matematika" }], signatures: { homeroom: { name: "Ustadz Ahmad", nip: "19880101", signatureUrl: "https://storage.test/wali.png" }, principal: { name: "Ustadz Rahman", nip: "19800101", signatureUrl: "https://storage.test/kepsek.png" } }, rows: [{ studentId: 1, nis: "S-001", studentName: "Ahmad", subjects: [{ id: 1, name: "Matematika", score: 90, predicate: "A" }], academicAverage: 90, academicPredicate: "A", tahfidzAverage: 95, tahfidzPredicate: "A", tahfidzTotalAyat: 7, tahfidzSurahs: ["Al-Fatihah"], finalAverage: 92.5, finalPredicate: "A" }] }, isLoading: false }) } },
  },
}));
vi.mock("react", async importOriginal => {
  const actual = await importOriginal<typeof import("react")>();
  const states = [{ classId: 3, academicYearId: 1, semester: "ganjil" }, 1];
  let call = 0;
  return { ...actual, useState: () => [states[call++], vi.fn()] };
});

import StudentReportPage from "../client/src/pages/StudentReportPage";

describe("StudentReportPage", () => {
  it("menampilkan rapor dengan kontrol Generate, ekspor, PDF, dan pengiriman wali", () => {
    const html = renderToStaticMarkup(<StudentReportPage />);
    expect(html).toContain("Laporan Hasil Belajar");
    expect(html).toContain("Ekspor Excel");
    expect(html).toContain("Cetak / Simpan PDF");
    expect(html).toContain("Generate Rapor");
    expect(html).toContain("Kirim ke Wali");
    expect(html).toContain("Rata-rata Akademis");
    expect(html).toContain("Al-Fatihah");
    expect(html).toContain("Ustadz Ahmad");
    expect(html).toContain("Ustadz Rahman");
  });
});
