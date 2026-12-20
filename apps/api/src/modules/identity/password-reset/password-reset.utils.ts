import type { Prisma } from '@common/prisma'
import { RESET_LINK_TTL_MS, RESET_PAGE_PATH } from './password-reset.constants'

export function toResetLinkExpiresAt(now: Date): Date {
  return new Date(now.getTime() + RESET_LINK_TTL_MS)
}

export function toResetUrl(webUrl: string, token: string): string {
  return `${webUrl}${RESET_PAGE_PATH}/${token}`
}

export function toUsableLinkWhere(
  tokenHash: string,
  now: Date,
): Prisma.PasswordResetLinkWhereInput {
  return { tokenHash, usedAt: null, expiresAt: { gt: now } }
}
