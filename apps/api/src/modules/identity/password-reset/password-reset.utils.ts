import type { Prisma } from '@common/prisma'
import { RESET_LINK_TTL_MS } from './password-reset.constants'

export function toResetLinkExpiresAt(now: Date): Date {
  return new Date(now.getTime() + RESET_LINK_TTL_MS)
}

export function toUsableLinkWhere(
  tokenHash: string,
  now: Date,
): Prisma.PasswordResetLinkWhereInput {
  return { tokenHash, usedAt: null, expiresAt: { gt: now } }
}
