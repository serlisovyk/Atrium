import type { AdminUser } from '@atrium/shared'
import type { AdminUserRow } from '@modules/identity/users'

export function toAdminUser(row: AdminUserRow): AdminUser {
  const { createdAt, bannedAt, ...user } = row

  return {
    ...user,
    createdAt: createdAt.toISOString(),
    bannedAt: bannedAt?.toISOString() ?? null,
  }
}
