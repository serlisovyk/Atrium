import type { Prisma } from '@common/prisma'
import { escapeLikeText } from '@shared/utils'

export function toSearchFilter(
  searchTerm: string | undefined,
): Prisma.UserWhereInput | undefined {
  if (!searchTerm) return

  const text = escapeLikeText(searchTerm)

  return {
    OR: [
      { email: { contains: text, mode: 'insensitive' } },
      { name: { contains: text, mode: 'insensitive' } },
    ],
  }
}

export function isServerAdminEmail(adminEmail: string | null, email: string) {
  return adminEmail !== null && email === adminEmail
}
