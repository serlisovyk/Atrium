import type { TaskAttachment } from '@atrium/shared'
import {
  ATTACHMENT_LINKS_REFRESH_MARGIN_MS,
  ATTACHMENT_LINKS_REFRESH_MIN_MS,
} from '../../constants'

export function getLinksRefetchInterval(
  attachments: readonly TaskAttachment[] | undefined,
  now: number,
) {
  if (!attachments || attachments.length === 0) return false

  const expiries = attachments.map(({ expiresAt }) => Date.parse(expiresAt))

  const lifetime = Math.min(...expiries) - now - ATTACHMENT_LINKS_REFRESH_MARGIN_MS

  return Math.max(lifetime, ATTACHMENT_LINKS_REFRESH_MIN_MS)
}
