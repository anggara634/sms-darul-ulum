import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

const pageSource = readFileSync(new URL("../client/src/pages/AdminLoginPage.tsx", import.meta.url), "utf8");
const appSource = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");

function context(role: "admin" | "teacher"): TrpcContext {
  return {
    user: { id: role === "admin" ? 1 : 2, openId: `${role}-login`, name: role, email: null, loginMethod: "test", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("auth.adminSession", () => {
  it("mengonfirmasi sesi Administrator di server", async () => {
    await expect(appRouter.createCaller(context("admin")).auth.adminSession()).resolves.toMatchObject({ id: 1, role: "admin" });
  });

  it("menolak sesi Guru pada pemeriksaan Administrator", async () => {
    await expect(appRouter.createCaller(context("teacher")).auth.adminSession()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("menyediakan halaman khusus yang mengembalikan OAuth ke akses Administrator", () => {
    expect(appSource).toContain('path="/admin/login"');
    expect(pageSource).toContain("Masuk sebagai Administrator");
    expect(pageSource).toContain('startLogin("/admin/login")');
    expect(pageSource).toContain("trpc.auth.adminSession.useQuery");
  });
});
