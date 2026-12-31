import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const originalMode = process.env.STORAGE_MODE;
const originalDir = process.env.LOCAL_STORAGE_DIR;
const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
  if (originalMode === undefined) delete process.env.STORAGE_MODE;
  else process.env.STORAGE_MODE = originalMode;
  if (originalDir === undefined) delete process.env.LOCAL_STORAGE_DIR;
  else process.env.LOCAL_STORAGE_DIR = originalDir;
});

describe("local storage adapter", () => {
  beforeEach(() => vi.resetModules());

  it("menulis file di root lokal dan mengembalikan URL lokal", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "sim-sdit-storage-"));
    tempDirs.push(root);
    process.env.STORAGE_MODE = "local";
    process.env.LOCAL_STORAGE_DIR = root;
    const { storagePut } = await import("./storage");

    const stored = await storagePut("documents/students/surat.txt", "isi aman", "text/plain");
    expect(stored.url).toMatch(/^\/local-storage\/documents\/students\/surat_[a-f0-9]{8}\.txt$/);
    expect(await readFile(path.join(root, stored.key), "utf8")).toBe("isi aman");
  });

  it("menolak path traversal keluar dari root lokal", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "sim-sdit-storage-"));
    tempDirs.push(root);
    process.env.STORAGE_MODE = "local";
    process.env.LOCAL_STORAGE_DIR = root;
    const { resolveLocalStoragePath } = await import("./storage");

    expect(() => resolveLocalStoragePath("../../rahasia.txt")).toThrow("Invalid storage key");
    expect(() => resolveLocalStoragePath("documents/../rahasia.txt")).not.toThrow();
    expect(resolveLocalStoragePath("documents/../rahasia.txt")).toBe(path.join(root, "rahasia.txt"));
  });
});
