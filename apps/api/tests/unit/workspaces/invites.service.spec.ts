import { randomUUID } from 'node:crypto'
import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { InvitesService } from '@modules/workspaces/invites'
import { InvitesRepository } from '@modules/workspaces/invites/invites.repository'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { TEAM_SLUG } from '@tests/support/constants'
import { NO_AVATARS_PROVIDERS } from '@tests/support/fakes/no-avatars'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'
import { db, fakePrisma, resetFakePrisma } from '../../support/fake-prisma'

const NOW = new Date('2026-12-15T03:00:00.000Z')

let service: InvitesService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ...NO_AVATARS_PROVIDERS,
      InvitesService,
      InvitesRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: AuditService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(InvitesService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

function daysFromNow(days: number): Date {
  return new Date(NOW.getTime() + days * MS_PER_DAY)
}

function seed() {
  const workspace = addWorkspace(TEAM_SLUG)
  const owner = addUser('Owen')

  function addInvite(
    expiresInDays: number,
    revokedInDays: number | null = null,
    workspaceId = workspace.id,
  ) {
    const invite = {
      id: randomUUID(),
      workspaceId,
      createdById: owner.id,
      tokenHash: randomUUID(),
      role: WORKSPACE_ROLE.MEMBER,
      maxUses: null,
      usedCount: 0,
      expiresAt: daysFromNow(expiresInDays),
      revokedAt: revokedInDays === null ? null : daysFromNow(revokedInDays),
      createdAt: daysFromNow(-60),
    }

    db.invites.push(invite)

    return invite
  }

  return { addInvite }
}

describe('InvitesService', () => {
  describe('removeExpired', () => {
    test('deletes an invite that expired more than 30 days ago and returns how many', async () => {
      const { addInvite } = seed()
      addInvite(-31)
      addInvite(-90)

      const count = await service.removeExpired()

      expect(count).toBe(2)
      expect(db.invites).toHaveLength(0)
    })

    test('keeps an invite that expired less than 30 days ago, so the list still shows it', async () => {
      const { addInvite } = seed()
      const recent = addInvite(-29)

      const count = await service.removeExpired()

      expect(count).toBe(0)
      expect(db.invites).toEqual([recent])
    })

    test('deletes an invite revoked more than 30 days ago even if it has not expired', async () => {
      const { addInvite } = seed()
      addInvite(10, -31)

      expect(await service.removeExpired()).toBe(1)
      expect(db.invites).toHaveLength(0)
    })

    test('keeps an invite revoked less than 30 days ago', async () => {
      const { addInvite } = seed()
      const revoked = addInvite(10, -29)

      expect(await service.removeExpired()).toBe(0)
      expect(db.invites).toEqual([revoked])
    })

    test('keeps the live invites, those of other workspaces included', async () => {
      const { addInvite } = seed()
      const liveInvite = addInvite(5)
      const foreign = addInvite(5, null, addWorkspace('other').id)
      addInvite(-40)

      const count = await service.removeExpired()

      expect(count).toBe(1)
      expect(db.invites.map(({ id }) => id)).toEqual([liveInvite.id, foreign.id])
    })
  })
})
