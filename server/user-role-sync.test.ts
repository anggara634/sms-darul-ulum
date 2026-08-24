import { describe, expect, it } from "vitest";
import { resolveUserRoleSync } from "@shared/userRoleSync";

describe("sinkronisasi peran pengguna", () => {
  it("mempertahankan peran database saat pembaruan sesi tidak membawa email atau peran", () => {
    expect(resolveUserRoleSync({ openId: "user-1" })).toEqual({ role: "teacher", shouldUpdateExistingRole: false });
  });

  it("menetapkan ulang Administrator untuk email yang disetujui", () => {
    expect(resolveUserRoleSync({ openId: "user-1", email: "ramadhanii2468@gmail.com" })).toEqual({ role: "admin", shouldUpdateExistingRole: true });
  });

  it("menghormati peran eksplisit dari sinkronisasi pengguna", () => {
    expect(resolveUserRoleSync({ openId: "user-1", requestedRole: "admin" })).toEqual({ role: "admin", shouldUpdateExistingRole: true });
  });
});
