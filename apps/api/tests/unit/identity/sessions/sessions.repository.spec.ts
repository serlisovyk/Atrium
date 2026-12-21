import { randomUUID } from 'node:crypto'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { SessionsRepository } from '@modules/identity/sessions/sessions.repository'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

let repository: SessionsRepository

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SessionsRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  repository = moduleRef.get(SessionsRepository)
})

beforeEach(() => resetFakePrisma())

describe('SessionsRepository', () => {
  describe('selectByHash', () => {
    test('answers only the fields the rotation uses', async () => {
      const user = addUser('Owen')
      const expiresAt = new Date('2027-01-01T00:00:00.000Z')
      const sessionId = randomUUID()

      db.refreshTokens.push({
        id: randomUUID(),
        userId: user.id,
        sessionId,
        tokenHash: 'token-hash',
        expiresAt,
        rotatedAt: null,
        createdAt: new Date(),
      })

      expect(await repository.selectByHash('token-hash')).toEqual({
        userId: user.id,
        sessionId,
        expiresAt,
        rotatedAt: null,
      })
    })

    test('answers null for an unknown hash', async () => {
      expect(await repository.selectByHash('missing')).toBeNull()
    })
  })
})
