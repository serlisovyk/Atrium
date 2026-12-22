import type { AdminUser } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'

export const OWN_ADMIN_USER: AdminUser = {
  id: AUTH_RESPONSE.user.id,
  email: 'ada@example.com',
  name: 'Ada',
  avatarUrl: null,
  createdAt: '2026-12-05T10:00:00.000Z',
  bannedAt: null,
  banReason: null,
}

export const BANNED_USER: AdminUser = {
  id: '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02',
  email: 'grace@example.com',
  name: 'Grace',
  avatarUrl: null,
  createdAt: '2026-12-04T10:00:00.000Z',
  bannedAt: '2026-12-06T09:30:00.000Z',
  banReason: 'Spam',
}

export const ACTIVE_USER: AdminUser = {
  id: '4c3f2e69-8d2f-4c3b-9f2d-2eab8c3a2d04',
  email: 'linus@example.com',
  name: 'Linus',
  avatarUrl: null,
  createdAt: '2026-12-03T10:00:00.000Z',
  bannedAt: null,
  banReason: null,
}

export const ADMIN_USERS: readonly AdminUser[] = [
  OWN_ADMIN_USER,
  BANNED_USER,
  ACTIVE_USER,
]
