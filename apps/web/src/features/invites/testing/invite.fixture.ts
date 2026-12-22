import type { Invite, InvitePreviewResponse } from '@atrium/shared'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'

export const INVITE_TOKEN = 'qvT3n0kYb2xA9mZcL7pRwE5sD1fHjG8u'

export const SINGLE_USE_INVITE: Invite = {
  id: '6e5b4a8b-0f4c-4e5d-9b4f-4acd0e5c4f06',
  role: 'member',
  expiresAt: '2026-12-12T10:00:00.000Z',
  maxUses: 1,
  usedCount: 0,
  createdAt: '2026-12-05T10:00:00.000Z',
  createdBy: { id: OWNER_MEMBER.userId, name: OWNER_MEMBER.name, avatarUrl: null },
}

export const UNLIMITED_INVITE: Invite = {
  id: '7f6c5b9c-1a5d-4f6e-8c5a-5bde1f6d5a07',
  role: 'guest',
  expiresAt: '2026-12-06T10:00:00.000Z',
  maxUses: null,
  usedCount: 2,
  createdAt: '2026-12-05T10:30:00.000Z',
  createdBy: { id: ADMIN_MEMBER.userId, name: ADMIN_MEMBER.name, avatarUrl: null },
}

export const INVITES: readonly Invite[] = [SINGLE_USE_INVITE, UNLIMITED_INVITE]

export const INVITE_PREVIEW: InvitePreviewResponse = {
  workspaceName: 'Ada Lab',
  role: 'member',
}
