import type { Member, ProjectMember } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'

export const OWNER_MEMBER: Member = {
  userId: AUTH_RESPONSE.user.id,
  name: 'Ada',
  avatarUrl: null,
  email: 'ada@example.com',
  role: 'owner',
  joinedAt: '2026-12-05T10:00:00.000Z',
}

export const ADMIN_MEMBER: Member = {
  userId: '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02',
  name: 'Grace',
  avatarUrl: null,
  email: 'grace@example.com',
  role: 'admin',
  joinedAt: '2026-12-05T10:05:00.000Z',
}

export const SECOND_ADMIN_MEMBER: Member = {
  userId: '3b2e1d58-7c1f-4b2a-8e1c-1d9a7b2f1c03',
  name: 'Alan',
  avatarUrl: null,
  email: 'alan@example.com',
  role: 'admin',
  joinedAt: '2026-12-05T10:06:00.000Z',
}

export const REGULAR_MEMBER: Member = {
  userId: '4c3f2e69-8d2a-4c3b-9f2d-2eab8c3a2d04',
  name: 'Linus',
  avatarUrl: null,
  email: 'linus@example.com',
  role: 'member',
  joinedAt: '2026-12-05T10:10:00.000Z',
}

export const GUEST_MEMBER: Member = {
  userId: '5d4a3f7a-9e3b-4d4c-8a3e-3fbc9d4b3e05',
  name: 'Margaret',
  avatarUrl: null,
  email: 'margaret@example.com',
  role: 'guest',
  joinedAt: '2026-12-05T10:15:00.000Z',
}

export const MEMBERS: readonly Member[] = [
  OWNER_MEMBER,
  ADMIN_MEMBER,
  SECOND_ADMIN_MEMBER,
  REGULAR_MEMBER,
  GUEST_MEMBER,
]

export function toProjectMember({
  userId,
  name,
  email,
  role,
}: Member): ProjectMember {
  return { userId, name, avatarUrl: null, email, role }
}

export const ADMIN_PROJECT_MEMBER = toProjectMember(ADMIN_MEMBER)

export const REGULAR_PROJECT_MEMBER = toProjectMember(REGULAR_MEMBER)
