import { RESET_LINK_TTL_MS } from './password-reset.constants'

export function toResetLinkExpiresAt(now: Date): Date {
  return new Date(now.getTime() + RESET_LINK_TTL_MS)
}
