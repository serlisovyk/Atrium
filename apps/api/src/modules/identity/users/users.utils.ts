import type { Prisma } from '@common/prisma'
import { LIKE_WILDCARD_PATTERN } from './users.constants'

export function toSearchFilter(
  searchTerm: string | undefined,
): Prisma.UserWhereInput | undefined {
  if (!searchTerm) return

  const text = searchTerm.replace(LIKE_WILDCARD_PATTERN, '\\$&')

  return {
    OR: [
      { email: { contains: text, mode: 'insensitive' } },
      { name: { contains: text, mode: 'insensitive' } },
    ],
  }
}
