/** Email yang disetujui pemilik sekolah untuk memperoleh peran Administrator saat login. */
const bootstrapAdministratorEmails = new Set([
  "ramadhanii2468@gmail.com",
  "fauziarisdawati@gmail.com",
  "kanggeomma0768@gmail.com",
]);

export function isBootstrapAdministrator(email: string | null | undefined) {
  return Boolean(email && bootstrapAdministratorEmails.has(email.trim().toLowerCase()));
}
