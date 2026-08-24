import { isBootstrapAdministrator } from "./administratorPromotion";

export type SchoolUserRole = "admin" | "teacher";

/**
 * Menentukan peran untuk penyisipan akun dan apakah peran itu boleh menimpa
 * data yang sudah ada. Pembaruan sesi biasa tidak membawa email/peran sehingga
 * tidak boleh mengubah otorisasi yang telah ditetapkan di database.
 */
export function resolveUserRoleSync(input: {
  email?: string | null;
  requestedRole?: SchoolUserRole | null;
  openId: string;
  ownerOpenId?: string | null;
}) {
  const isBootstrapAdmin = isBootstrapAdministrator(input.email);
  const isOwner = Boolean(input.ownerOpenId && input.openId === input.ownerOpenId);
  const role: SchoolUserRole = isBootstrapAdmin || isOwner ? "admin" : (input.requestedRole ?? "teacher");
  return { role, shouldUpdateExistingRole: isBootstrapAdmin || isOwner || input.requestedRole !== undefined };
}
