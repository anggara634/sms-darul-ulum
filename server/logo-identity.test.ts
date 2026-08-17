import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sidebarSource = readFileSync(new URL("../client/src/components/DashboardLayout.tsx", import.meta.url), "utf8");
const reportSource = readFileSync(new URL("../client/src/pages/StudentReportPage.tsx", import.meta.url), "utf8");
const logoPath = "/manus-storage/logo-sdit-darul-ulum_2a49f4d7.png";

describe("institution logo identity", () => {
  it("menampilkan logo lembaga pada sidebar dan halaman masuk", () => {
    expect(sidebarSource).toContain(logoPath);
    expect(sidebarSource).toContain('alt="Logo SDIT Tahfidzhul Qur\'an Darul Ulum"');
  });

  it("menampilkan logo lembaga pada header rapor cetak", () => {
    expect(reportSource).toContain(logoPath);
    expect(reportSource).toContain("rapor-header");
  });
});
