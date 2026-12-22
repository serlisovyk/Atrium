import type { AdminUser } from '@atrium/shared'
import type { AdminAccount } from '@modules/identity/users'

export function toAdminUser(account: AdminAccount): AdminUser {
  const { createdAt, bannedAt, ...user } = account

  return {
    ...user,
    createdAt: createdAt.toISOString(),
    bannedAt: bannedAt?.toISOString() ?? null,
  }
}
