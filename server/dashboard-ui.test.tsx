import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const statisticsResult = { studentsByStatus: [{ status: "active", total: 20 }, { status: "pending", total: 0 }, { status: "graduated", total: 0 }, { status: "transferred", total: 0 }, { status: "inactive", total: 0 }], gradeDistribution: [{ predicate: "A", total: 12 }, { predicate: "B", total: 8 }, { predicate: "C", total: 0 }, { predicate: "D", total: 0 }] };
vi.mock("@/contexts/AcademicYearContext", () => ({ useAcademicYear: () => ({ academicYearId: 1, setAcademicYearId: vi.fn() }) }));
vi.mock("recharts", () => ({ Bar: () => null, BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, CartesianGrid: () => null, Cell: () => null, Pie: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, Tooltip: () => null, XAxis: () => null, YAxis: () => null }));
vi.mock("@/lib/trpc", () => ({ trpc: { reference: { years: { useQuery: () => ({ data: [{ id: 1, name: "2026/2027" }] }) } }, dashboard: { overview: { useQuery: () => ({ data: { totalStudents: 20, totalClasses: 2, totalTeachers: 5, activities: [] }, isLoading: false }) }, statistics: { useQuery: () => ({ data: statisticsResult, isLoading: false }) } } } }));

import DashboardPage from "../client/src/pages/Home";

describe("DashboardPage", () => {
  it("menampilkan statistik siswa dan distribusi predikat nilai", () => {
    const html = renderToStaticMarkup(<DashboardPage />);
    expect(html).toContain("Status Siswa");
    expect(html).toContain("Distribusi Predikat");
    expect(html).toContain("20");
    expect(html).toContain("12 mapel");
  });
});
