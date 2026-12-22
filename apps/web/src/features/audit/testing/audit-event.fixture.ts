import type { AuditEvent } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'

type AuditAccount = NonNullable<AuditEvent['actor']>

const FIRST_EVENT_TIME = Date.parse('2026-12-06T12:00:00.000Z')

const MINUTE = 60_000

export const ADA: AuditAccount = {
  id: AUTH_RESPONSE.user.id,
  email: 'ada@example.com',
  name: 'Ada',
  avatarUrl: null,
}

export const GRACE: AuditAccount = {
  id: '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02',
  email: 'grace@example.com',
  name: 'Grace',
  avatarUrl: null,
}

export function buildAuditEvent(
  position: number,
  overrides: Partial<AuditEvent> = {},
): AuditEvent {
  return {
    id: `0195d6c0-0000-7000-8000-${String(position).padStart(12, '0')}`,
    type: 'workspace_created',
    actor: ADA,
    target: null,
    reason: null,
    details: { name: 'Ada Lab', slug: 'ada-lab' },
    createdAt: new Date(FIRST_EVENT_TIME - position * MINUTE).toISOString(),
    ...overrides,
  }
}

export const WORKSPACE_EVENTS: readonly AuditEvent[] = [
  buildAuditEvent(1, {
    type: 'member_role_changed',
    actor: ADA,
    target: GRACE,
    details: { from: 'member', to: 'admin' },
  }),
  buildAuditEvent(2, {
    type: 'workspace_renamed',
    details: { from: 'Lab', to: 'Ada Lab' },
  }),
  buildAuditEvent(3),
]

export const ACCOUNT_EVENTS: readonly AuditEvent[] = [
  buildAuditEvent(1, {
    type: 'account_banned',
    actor: ADA,
    target: GRACE,
    reason: 'Spam',
    details: null,
  }),
  buildAuditEvent(2, {
    type: 'password_changed',
    actor: GRACE,
    target: GRACE,
    details: null,
  }),
]
