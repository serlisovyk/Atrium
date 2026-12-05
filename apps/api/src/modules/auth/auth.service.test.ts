import { ConflictException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { verify } from 'argon2'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { Prisma, PrismaService } from '@common/prisma'
import { AuthService } from './auth.service'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
})

const REQUEST = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'correct horse battery',
}

const CREATED_USER = {
  id: '0194f5a0-7c1e-7d3a-9a55-3f6d3d0a1b11',
  email: REQUEST.email,
  name: REQUEST.name,
}

const create = vi.fn()

let service: AuthService

beforeEach(async () => {
  create.mockReset()

  const moduleRef = await Test.createTestingModule({
    providers: [
      AuthService,
      { provide: PrismaService, useValue: { user: { create } } },
    ],
  }).compile()

  service = moduleRef.get(AuthService)
})

describe('AuthService.register', () => {
  test('stores the argon2 hash of the password, never the password', async () => {
    let storedPasswordHash = ''
    create.mockImplementation(({ data }: { data: { passwordHash: string } }) => {
      storedPasswordHash = data.passwordHash

      return Promise.resolve(CREATED_USER)
    })

    await service.register(REQUEST)

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          email: REQUEST.email,
          name: REQUEST.name,
          passwordHash: storedPasswordHash,
        },
      }),
    )
    expect(storedPasswordHash).toMatch(/^\$argon2id\$/)
    expect(storedPasswordHash).not.toContain(REQUEST.password)
    expect(await verify(storedPasswordHash, REQUEST.password)).toBe(true)
  })

  test('answers the public fields of the created user', async () => {
    create.mockResolvedValue(CREATED_USER)

    const result = await service.register(REQUEST)

    expect(result).toEqual({ user: CREATED_USER })
  })

  test('asks the database for the public fields only', async () => {
    create.mockResolvedValue(CREATED_USER)

    await service.register(REQUEST)

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true, email: true, name: true } }),
    )
  })

  test('answers 409 with the email field when the email is taken', async () => {
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    )

    const error = await service.register(REQUEST).catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ConflictException)
    expect(error).toMatchObject({
      response: {
        message: 'Email is already taken',
        details: { email: 'Email is already taken' },
      },
    })
  })

  test('passes on any other database error', async () => {
    const failure = new Error('connection lost')
    create.mockRejectedValue(failure)

    await expect(service.register(REQUEST)).rejects.toBe(failure)
  })
})
