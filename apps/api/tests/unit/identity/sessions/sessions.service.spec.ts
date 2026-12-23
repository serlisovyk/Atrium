import { randomUUID } from 'node:crypto'
import { UnauthorizedException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { SessionsService } from '@modules/identity/sessions'
import { SessionsRepository } from '@modules/identity/sessions/sessions.repository'
import { PrismaService } from '@common/prisma'
import { MS_PER_HOUR } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

const NOW = new Date('2026-12-15T03:00:00.000Z')

let service: SessionsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SessionsService,
      SessionsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: EventEmitter2, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(SessionsService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

function addToken(userId: string, expiresInHours: number) {
  const tokenHash: string = randomUUID()

  const token = {
    id: randomUUID(),
    userId,
    sessionId: randomUUID(),
    tokenHash,
    expiresAt: new Date(NOW.getTime() + expiresInHours * MS_PER_HOUR),
    rotatedAt: null,
    createdAt: NOW,
  }

  db.refreshTokens.push(token)

  return token
}

describe('SessionsService', () => {
  describe('removeExpired', () => {
    test('deletes the expired refresh tokens of every user and returns how many', async () => {
      const owen = addUser('Owen')
      const olga = addUser('Olga')
      addToken(owen.id, -1)
      addToken(olga.id, -48)

      const count = await service.removeExpired()

      expect(count).toBe(2)
      expect(db.refreshTokens).toHaveLength(0)
    })

    test('keeps the tokens that have not expired yet', async () => {
      const owen = addUser('Owen')
      const olga = addUser('Olga')
      addToken(owen.id, -1)
      const liveToken = addToken(owen.id, 1)
      const foreign = addToken(olga.id, 24)

      const count = await service.removeExpired()

      expect(count).toBe(1)
      expect(db.refreshTokens.map(({ id }) => id)).toEqual([
        liveToken.id,
        foreign.id,
      ])
    })

    test('returns zero when nothing has expired', async () => {
      addToken(addUser('Owen').id, 1)

      expect(await service.removeExpired()).toBe(0)
    })
  })
  describe('rotate', () => {
    test('refuses a token deleted while it was being rotated and issues nothing', async () => {
      const owen = addUser('Owen')
      const token = addToken(owen.id, 1)

      token.tokenHash = hashToken('refresh-token')

      fakePrisma.refreshToken.updateMany.mockImplementationOnce(() => {
        db.refreshTokens.length = 0

        return Promise.resolve({ count: 0 })
      })

      await expect(service.rotate('refresh-token')).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
      expect(fakePrisma.refreshToken.create).not.toHaveBeenCalled()
    })
  })
})
