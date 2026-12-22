import { Prisma } from '@common/prisma'
import { escapeLikeText } from '@shared/utils'
import type { UserCredentials, UserCredentialsRecord } from './users.types'

export function toSearchFilter(
  searchTerm: string | undefined,
): Prisma.UserWhereInput | undefined {
  if (!searchTerm) return

  const text = escapeLikeText(searchTerm)

  return {
    OR: [
      { email: { contains: text, mode: Prisma.QueryMode.insensitive } },
      { name: { contains: text, mode: Prisma.QueryMode.insensitive } },
    ],
  }
}

export function isServerAdmin(adminEmails: string[], email: string) {
  return adminEmails.includes(email)
}

export function toUserCredentials(record: UserCredentialsRecord): UserCredentials {
  const { passwordHash, bannedAt, ...user } = record

  return { user, passwordHash, isBanned: bannedAt !== null }
}
