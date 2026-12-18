import { randomUUID } from 'node:crypto'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { RefreshTokensRepository } from '@modules/identity/sessions/refresh-tokens.repository'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '../../support/fake-prisma'
import { addUser } from '../../support/seed'

let repository: RefreshTokensRepository

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      RefreshTokensRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  repository = moduleRef.get(RefreshTokensRepository)
})

beforeEach(() => resetFakePrisma())

describe('RefreshTokensRepository', () => {
  describe('findByHash', () => {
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

      expect(await repository.findByHash('token-hash')).toEqual({
        userId: user.id,
        sessionId,
        expiresAt,
        rotatedAt: null,
      })
    })

    test('answers null for an unknown hash', async () => {
      expect(await repository.findByHash('missing')).toBeNull()
    })
  })
})
