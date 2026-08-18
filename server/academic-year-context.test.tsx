import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AcademicYearProvider, useAcademicYear } from "../client/src/contexts/AcademicYearContext";

function YearProbe() {
  const { academicYearId } = useAcademicYear();
  return <span>tahun-aktif:{academicYearId ?? "kosong"}</span>;
}

describe("AcademicYearProvider", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("meneruskan tahun ajaran yang disimpan sebagai pilihan global ke seluruh konsumen", () => {
    vi.stubGlobal("window", { localStorage: { getItem: vi.fn(() => "6"), setItem: vi.fn(), removeItem: vi.fn() } });
    const html = renderToStaticMarkup(<AcademicYearProvider><YearProbe /></AcademicYearProvider>);
    expect(html).toContain("tahun-aktif:6");
  });

  it("mengabaikan nilai penyimpanan yang bukan ID tahun ajaran valid", () => {
    vi.stubGlobal("window", { localStorage: { getItem: vi.fn(() => "bukan-id"), setItem: vi.fn(), removeItem: vi.fn() } });
    const html = renderToStaticMarkup(<AcademicYearProvider><YearProbe /></AcademicYearProvider>);
    expect(html).toContain("tahun-aktif:kosong");
  });
});
