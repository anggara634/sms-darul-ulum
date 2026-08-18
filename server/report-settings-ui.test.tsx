import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: { role: "admin" } }) }));
vi.mock("@/components/SchoolPrimitives", () => ({
  EmptyState: ({ title }: { title: string }) => React.createElement("div", null, title),
  Field: ({ children }: { children: React.ReactNode }) => React.createElement("label", null, children),
  inputClass: "",
  LoadingRows: () => React.createElement("div", null, "Memuat data…"),
  PageLead: ({ title, description }: { title: string; description: string }) => React.createElement("section", null, title, description),
}));
vi.mock("@/contexts/AcademicYearContext", () => ({ useAcademicYear: () => ({ academicYearId: 1, setAcademicYearId: vi.fn() }) }));
vi.mock("@/lib/trpc", () => {
  const mutation = { useMutation: () => ({ mutate: vi.fn(), isPending: false }) };
  return { trpc: {
    useUtils: () => ({ gradingSettings: { get: { invalidate: vi.fn() } }, reportSettings: { get: { invalidate: vi.fn() } }, reference: { teachers: { invalidate: vi.fn() } } }),
    reference: { years: { useQuery: () => ({ data: [{ id: 1, name: "2026/2027" }] }) }, classes: { useQuery: () => ({ data: [{ id: 3, homeroomTeacherId: 14 }] }) }, teachers: { useQuery: () => ({ data: [{ id: 14, fullName: "Ustadz Ahmad", nip: "19880101", signatureUrl: "https://storage.test/wali.png" }] }) } },
    gradingSettings: { get: { useQuery: () => ({ data: { taskWeight: 30, utsWeight: 30, uasWeight: 40 }, isLoading: false }) }, update: mutation },
    reportSettings: { get: { useQuery: () => ({ data: { principalName: "Ustadz Rahman", principalNip: "19800101", principalSignatureUrl: "https://storage.test/kepsek.png" }, isLoading: false }) }, updatePrincipal: mutation, uploadPrincipalSignature: mutation, uploadTeacherSignature: mutation },
  } };
});

import ReportSettingsPage from "../client/src/pages/ReportSettingsPage";

describe("ReportSettingsPage", () => {
  it("menampilkan pengaturan bobot dan profil penandatangan yang lengkap", () => {
    const html = renderToStaticMarkup(<ReportSettingsPage />);
    expect(html).toContain("Bobot Nilai Semester");
    expect(html).toContain("Total wajib tepat 100%");
    expect(html).toContain("Ustadz Rahman");
    expect(html).toContain("Tanda Tangan Digital Wali Kelas");
    expect(html).toContain("Ustadz Ahmad");
  });
});
