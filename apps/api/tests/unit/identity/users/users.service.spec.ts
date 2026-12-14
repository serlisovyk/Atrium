import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { UsersService } from '@modules/identity/users'
import { UsersRepository } from '@modules/identity/users/users.repository'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import { addUser } from '../../../support/seed'

let service: UsersService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      UsersRepository,
      UsersService,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(UsersService)
})

beforeEach(() => resetFakePrisma())

describe('UsersService', () => {
  describe('exists', () => {
    test('is true for a user that exists', async () => {
      const user = addUser('Owen')

      expect(await service.exists(user.id)).toBe(true)
    })

    test('is false for an unknown user', async () => {
      addUser('Owen')

      expect(await service.exists('missing')).toBe(false)
    })
  })

  describe('findLanguage', () => {
    test.each(['uk', 'en'] as const)(
      'answers the language %s of the user',
      async (language) => {
        const user = addUser('Owen', { language })

        expect(await service.findLanguage(user.id)).toBe(language)
      },
    )

    test('answers null for an unknown user', async () => {
      addUser('Owen')

      expect(await service.findLanguage('missing')).toBeNull()
    })
  })
})
