import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("migrasi katalog mata pelajaran", () => {
  it("menyimpan mapel umum dan diniyah yang diperlukan untuk setup baru", () => {
    const migration = readFileSync(resolve(process.cwd(), "drizzle/0009_subject_catalog.sql"), "utf8");
    ["BIND", "IPAS", "PJOK", "SENI", "BING", "AQID", "AKHL", "SIRAH", "DOA"].forEach(code => expect(migration).toContain(`'${code}'`));
    expect(migration).toContain("ON DUPLICATE KEY UPDATE");
  });
});
