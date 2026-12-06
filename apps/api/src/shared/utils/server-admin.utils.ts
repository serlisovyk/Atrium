export function isServerAdminEmail(adminEmail: string | null, email: string) {
  return adminEmail !== null && email === adminEmail
}
