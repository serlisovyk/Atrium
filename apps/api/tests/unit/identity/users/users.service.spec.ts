import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { DEFAULT_LANGUAGE } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { UsersRepository } from '@modules/identity/users/users.repository'
import { AvatarUrlsService } from '@modules/platform/files/avatars'
import { FileLinksService } from '@modules/platform/files/file-links.service'
import { FilesRepository } from '@modules/platform/files/files.repository'
import { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { addUser } from '@tests/support/seed/users'

let service: UsersService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      UsersRepository,
      UsersService,
      AvatarUrlsService,
      FileLinksService,
      FilesRepository,
      { provide: StorageService, useValue: fakeStorage },
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(UsersService)
})

beforeEach(() => resetFakePrisma())

describe('UsersService', () => {
  describe('findByEmail', () => {
    test('answers the credentials of login: the user with the preferences, the hash and the ban', async () => {
      const user = addUser('Owen', { passwordHash: 'owen-hash' })

      expect(await service.findByEmail(user.email)).toEqual({
        user: {
          id: user.id,
          email: user.email,
          name: 'Owen',
          language: 'uk',
          theme: 'system',
          textSize: 'standard',
          highContrast: false,
          underlineLinks: false,
          reduceMotion: false,
          avatarUrl: null,
        },
        passwordHash: 'owen-hash',
        isBanned: false,
      })
    })

    test('marks a banned user', async () => {
      const user = addUser('Owen', { bannedAt: new Date() })

      expect(await service.findByEmail(user.email)).toMatchObject({ isBanned: true })
    })

    test('answers null for an unknown email', async () => {
      expect(await service.findByEmail('nobody@example.com')).toBeNull()
    })
  })

  describe('findPasswordHash', () => {
    test('answers the hash of the user', async () => {
      const user = addUser('Owen', { passwordHash: 'owen-hash' })

      expect(await service.findPasswordHash(user.id)).toEqual({
        passwordHash: 'owen-hash',
      })
    })

    test('tells an account without a password from no account', async () => {
      const user = addUser('Owen', { passwordHash: null })

      expect(await service.findPasswordHash(user.id)).toEqual({
        passwordHash: null,
      })
    })

    test('answers null for an unknown user', async () => {
      expect(await service.findPasswordHash('missing')).toBeNull()
    })
  })

  describe('findSummaryById', () => {
    test('answers the id, the email and the name, never the hash', async () => {
      const user = addUser('Owen')

      const summary = await service.findSummaryById(user.id)

      expect(summary).toEqual({
        id: user.id,
        email: user.email,
        name: 'Owen',
        avatarUrl: null,
      })
      expect(summary).not.toHaveProperty('passwordHash')
    })

    test('answers null for an unknown user', async () => {
      expect(await service.findSummaryById('missing')).toBeNull()
    })
  })

  describe('findIdByEmail', () => {
    test('answers the id of the user with that email', async () => {
      const user = addUser('Owen')

      expect(await service.findIdByEmail(user.email)).toBe(user.id)
    })

    test('answers null for an unknown email', async () => {
      expect(await service.findIdByEmail('nobody@example.com')).toBeNull()
    })
  })

  describe('isKnown', () => {
    test('is true for a user that exists', async () => {
      const user = addUser('Owen')

      expect(await service.isKnown(user.id)).toBe(true)
    })

    test('is false for an unknown user', async () => {
      addUser('Owen')

      expect(await service.isKnown('missing')).toBe(false)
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

    test('answers the default language for an unknown user', async () => {
      addUser('Owen')

      expect(await service.findLanguage('missing')).toBe(DEFAULT_LANGUAGE)
    })
  })

  describe('findSummaryMap', () => {
    test('answers the summary of each known user by id', async () => {
      const owen = addUser('Owen')
      addUser('Nina')

      const summaries = await service.findSummaryMap([owen.id, 'missing'])

      expect([...summaries.keys()]).toEqual([owen.id])
      expect(summaries.get(owen.id)).toEqual({
        id: owen.id,
        email: owen.email,
        name: 'Owen',
        avatarUrl: null,
      })
    })
  })
})
