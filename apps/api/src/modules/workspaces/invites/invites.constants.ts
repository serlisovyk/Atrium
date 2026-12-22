import { AVATAR_FILE_SELECT } from '@modules/platform/files/avatars'
import type { RateLimitOptions } from '@common/throttler'
import { MS_PER_DAY, MS_PER_MINUTE } from '@shared/constants'

export const INVITE_NOT_FOUND_MESSAGE = 'Invite not found'

export const INVITE_LINK_INVALID_MESSAGE = 'Invite link is not valid'

export const INVITE_LINK_SEGMENT = 'invites'

export const INVITE_PAGE_PATH = '/invite'

export const INVITE_RETENTION_MS = 30 * MS_PER_DAY

export const INVITE_PREVIEW_RATE_LIMIT: RateLimitOptions = {
  limit: 30,
  ttl: MS_PER_MINUTE,
}

export const INVITE_ACCEPT_RATE_LIMIT: RateLimitOptions = {
  limit: 10,
  ttl: MS_PER_MINUTE,
}

export const INVITE_PREVIEW_SELECT = {
  role: true,
  workspace: { select: { name: true } },
} as const

export const INVITE_MEMBER_PREVIEW_SELECT = {
  role: true,
  workspaceId: true,
  workspace: { select: { name: true, slug: true } },
} as const

export const INVITE_LINK_SELECT = {
  id: true,
  role: true,
  workspaceId: true,
  workspace: { select: { slug: true } },
} as const

export const INVITE_SELECT = {
  id: true,
  role: true,
  expiresAt: true,
  maxUses: true,
  usedCount: true,
  createdAt: true,
  createdBy: {
    select: { id: true, name: true, avatarFile: AVATAR_FILE_SELECT },
  },
} as const

export const INVITE_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const
