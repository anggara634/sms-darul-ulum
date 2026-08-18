import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dashboardSource = readFileSync(new URL("../client/src/components/DashboardLayout.tsx", import.meta.url), "utf8");
const pageSource = readFileSync(new URL("../client/src/pages/RppPage.tsx", import.meta.url), "utf8");
const primitiveSource = readFileSync(new URL("../client/src/components/SchoolPrimitives.tsx", import.meta.url), "utf8");
const routerSource = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");

describe("RPM nomenclature", () => {
  it("menampilkan RPM pada navigasi dan seluruh kontrol formulir pembelajaran", () => {
    expect(dashboardSource).toContain('{ label: "RPM", path: "/rpp", icon: FileText, section: "lessonPlans" }');
    expect(pageSource).toContain('title="RPM"');
    expect(pageSource).toContain('>Tambah RPM</AddButton>');
    expect(pageSource).toContain('title={editing ? "Ubah RPM" : "Tambah RPM"}');
    expect(pageSource).toContain('submitLabel="Simpan RPM"');
    expect(pageSource).toContain('label="File Upload RPM"');
    expect(pageSource).toContain('label="Materi RPM"');
  });

  it("mendukung label tombol simpan khusus tanpa mengubah formulir lain", () => {
    expect(primitiveSource).toContain('submitLabel = "Simpan"');
    expect(primitiveSource).toContain('{busy ? busyLabel : submitLabel}');
    expect(primitiveSource).toContain("ruang RPM, Nilai Akademis");
  });

  it("mengembalikan pesan pengguna RPM pada validasi dan aktivitas backend", () => {
    expect(routerSource).toContain('"Berkas RPM harus PDF, DOC, atau DOCX."');
    expect(routerSource).toContain('"Unggah dokumen RPM terlebih dahulu."');
    expect(routerSource).toContain('"RPM", "create"');
    expect(routerSource).toContain('"Anda hanya dapat mengubah RPM milik sendiri."');
  });
});
