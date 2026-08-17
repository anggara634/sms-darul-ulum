import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: { role: "admin" } }) }));
vi.mock("@/components/SchoolPrimitives", () => ({
  EmptyState: ({ title }: { title: string }) => React.createElement("div", null, title),
  Field: ({ children }: { children: React.ReactNode }) => React.createElement("label", null, children),
  inputClass: "",
  PageLead: ({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) => React.createElement("section", null, title, description, action),
  RestrictedState: () => React.createElement("div", null, "Terbatas"),
  TableFrame: ({ children }: { children: React.ReactNode }) => React.createElement("table", null, children),
  TableHead: ({ children }: { children: React.ReactNode }) => React.createElement("thead", null, children),
}));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    reference: {
      classes: { useQuery: () => ({ data: [{ id: 3, name: "1 Abu Bakar" }] }) },
      years: { useQuery: () => ({ data: [{ id: 1, name: "2026/2027" }] }) },
    },
    ledger: {
      get: { useQuery: () => ({ data: { subjectColumns: [{ id: 1, name: "Matematika" }], rows: [{ studentId: 1, nis: "S-001", studentName: "Ahmad", subjects: [{ id: 1, name: "Matematika", score: 90, predicate: "A" }], academicAverage: 90, academicPredicate: "A", tahfidzAverage: 95, tahfidzPredicate: "A", tahfidzTotalAyat: 7, tahfidzSurahs: ["Al-Fatihah"], finalAverage: 92.5, finalPredicate: "A" }] }, isLoading: false }) },
      exportCsv: { useQuery: () => ({ refetch: vi.fn() }) },
    },
  },
}));
vi.mock("react", async importOriginal => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useState: () => [{ classId: 3, academicYearId: 1, semester: "ganjil" }, vi.fn()] };
});

import LedgerPage from "../client/src/pages/LedgerPage";

describe("LedgerPage", () => {
  it("merender mapel, Tahfidz, nilai akhir, dan predikat saat Leger tersedia", () => {
    const html = renderToStaticMarkup(<LedgerPage />);
    expect(html).toContain("Matematika");
    expect(html).toContain("Tahfidz");
    expect(html).toContain("Nilai Akhir");
    expect(html).toContain("Predikat A");
    expect(html).toContain("7 ayat");
    expect(html).toContain("Al-Fatihah");
  });
});
