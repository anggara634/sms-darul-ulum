import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");

describe("print stylesheet", () => {
  it("menetapkan format A4 dan menyembunyikan navigasi serta kontrol saat dicetak", () => {
    expect(stylesheet).toContain("@page { size: A4 portrait; margin: 12mm; }");
    expect(stylesheet).toMatch(/@media print\s*\{[\s\S]*?aside, header, \.no-print, \.grain::after \{ display: none !important; \}/);
    expect(stylesheet).toContain(".rapor-print { max-width: none !important; box-shadow: none !important; padding: 0 !important; background: #fff !important; }");
    expect(stylesheet).toContain(".rapor-table th, .rapor-table td { border: 1px solid #222 !important;");
  });
});
