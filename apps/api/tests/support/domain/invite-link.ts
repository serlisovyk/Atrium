import { randomUUID } from 'node:crypto'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { Invite } from '@common/prisma/generated/client'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { TEAM_SLUG } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import { addWorkspace } from '@tests/support/seed/workspaces'

const { MEMBER } = WORKSPACE_ROLE

export const TOKEN = 'a-valid-token'

export function seedWorkspace() {
  return addWorkspace(TEAM_SLUG, 'Team of Ada').id
}

export function storeInvite(workspaceId: string, change: Partial<Invite> = {}) {
  const invite: Invite = {
    id: randomUUID(),
    workspaceId,
    tokenHash: hashToken(TOKEN),
    role: MEMBER,
    expiresAt: new Date(Date.now() + MS_PER_DAY),
    maxUses: 1,
    usedCount: 0,
    createdById: randomUUID(),
    revokedAt: null,
    createdAt: new Date(),
    ...change,
  }

  db.invites.push(invite)

  return invite
}

export const INVALID_LINKS: [string, (workspaceId: string) => void][] = [
  ['an unknown token', () => undefined],
  [
    'a revoked link',
    (workspaceId) => void storeInvite(workspaceId, { revokedAt: new Date() }),
  ],
  [
    'an expired link',
    (workspaceId) =>
      void storeInvite(workspaceId, { expiresAt: new Date(Date.now() - 1000) }),
  ],
  [
    'a used-up link',
    (workspaceId) => void storeInvite(workspaceId, { maxUses: 1, usedCount: 1 }),
  ],
]
