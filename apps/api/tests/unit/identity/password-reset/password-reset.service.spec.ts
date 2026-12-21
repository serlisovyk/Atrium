import { randomUUID } from 'node:crypto'
import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { PasswordResetService } from '@modules/identity/password-reset'
import { PasswordResetRepository } from '@modules/identity/password-reset/password-reset.repository'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { FailureLimiter } from '@common/failure-limiter'
import { PrismaService } from '@common/prisma'
import { MS_PER_HOUR } from '@shared/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

const NOW = new Date('2026-12-15T03:00:00.000Z')

let service: PasswordResetService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      PasswordResetService,
      PasswordResetRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: UsersService, useValue: {} },
      { provide: SessionsService, useValue: {} },
      { provide: AuditService, useValue: {} },
      { provide: FailureLimiter, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(PasswordResetService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

function addLink(
  userId: string,
  expiresInHours: number,
  usedInHours: number | null = null,
) {
  const link = {
    id: randomUUID(),
    userId,
    tokenHash: randomUUID(),
    expiresAt: new Date(NOW.getTime() + expiresInHours * MS_PER_HOUR),
    usedAt:
      usedInHours === null
        ? null
        : new Date(NOW.getTime() + usedInHours * MS_PER_HOUR),
    createdAt: NOW,
  }

  db.passwordResetLinks.push(link)

  return link
}

describe('PasswordResetService', () => {
  describe('removeExpired', () => {
    test('deletes the expired links at once and returns how many', async () => {
      const owen = addUser('Owen')
      addLink(owen.id, -1)
      addLink(owen.id, 0)

      const count = await service.removeExpired()

      expect(count).toBe(2)
      expect(db.passwordResetLinks).toHaveLength(0)
    })

    test('deletes a used link even if it has not expired', async () => {
      const owen = addUser('Owen')
      addLink(owen.id, 12, -1)

      expect(await service.removeExpired()).toBe(1)
      expect(db.passwordResetLinks).toHaveLength(0)
    })

    test('keeps the links that are neither expired nor used, those of other users included', async () => {
      const owen = addUser('Owen')
      const olga = addUser('Olga')
      const own = addLink(owen.id, 5)
      const foreign = addLink(olga.id, 20)
      addLink(olga.id, -5)

      const count = await service.removeExpired()

      expect(count).toBe(1)
      expect(db.passwordResetLinks.map(({ id }) => id)).toEqual([own.id, foreign.id])
    })
  })
})
