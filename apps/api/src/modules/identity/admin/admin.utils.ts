import type { AdminUser } from '@atrium/shared'
import type { AdminUserRow } from '@modules/identity/users'

export function toAdminUser({
  createdAt,
  bannedAt,
  ...user
}: AdminUserRow): AdminUser {
  return {
    ...user,
    createdAt: createdAt.toISOString(),
    bannedAt: bannedAt?.toISOString() ?? null,
  }
}
