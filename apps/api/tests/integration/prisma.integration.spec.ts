import { ConfigService } from '@nestjs/config'
import { afterEach, describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { PrismaService } from '@common/prisma'
import { DATABASE_QUERY_TIMEOUT_MS } from '@common/prisma/prisma.constants'

const UNREACHABLE_DATABASE_URL = 'postgresql://atrium:atrium@localhost:1/atrium'

const REDIS_URL = 'redis://localhost:6379'

const WEB_URL = 'http://localhost:5173'

const JWT_ACCESS_SECRET = 'test-access-secret-of-at-least-32-chars'

const EMAIL_DOMAIN = '@run-transaction.test'

const ROLLBACK_ERROR = new Error('rollback')

async function withPrisma<T>(
  source: Record<string, unknown>,
  run: (prisma: PrismaService) => Promise<T>,
): Promise<T> {
  const configService = new ConfigService<AppEnv, true>(validateEnv(source))
  const prisma = new PrismaService(configService)

  try {
    return await run(prisma)
  } finally {
    await prisma.onModuleDestroy()
  }
}

function createUser(prisma: PrismaService, name: string) {
  return prisma.db.user.create({
    data: { email: `${name}${EMAIL_DOMAIN}`, name, passwordHash: 'hash' },
  })
}

function countUsers(prisma: PrismaService) {
  return prisma.db.user.count({
    where: { email: { endsWith: EMAIL_DOMAIN } },
  })
}

describe('PrismaService', () => {
  test('queries the database of DATABASE_URL', async () => {
    const { database } = validateEnv(process.env)
    const databaseName = new URL(database.url).pathname.slice(1)

    const [row] = await withPrisma(
      process.env,
      (prisma) =>
        prisma.db.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`,
    )

    expect(row?.name).toBe(databaseName)
  })

  test('reports a reachable database as up', async () => {
    const isUp = await withPrisma(process.env, (prisma) => prisma.isDatabaseUp())

    expect(isUp).toBe(true)
  })

  test('reports an unreachable database as down', async () => {
    const source = {
      DATABASE_URL: UNREACHABLE_DATABASE_URL,
      REDIS_URL,
      WEB_URL,
      JWT_ACCESS_SECRET,
    }

    const isUp = await withPrisma(source, (prisma) => prisma.isDatabaseUp())

    expect(isUp).toBe(false)
  })

  test(
    'fails a query that outlasts the query timeout',
    async () => {
      const sleepSeconds = DATABASE_QUERY_TIMEOUT_MS / 1000 + 1

      await expect(
        withPrisma(
          process.env,
          (prisma) =>
            prisma.db.$queryRaw`SELECT 1 FROM pg_sleep(${sleepSeconds}::float8)`,
        ),
      ).rejects.toThrow(/timeout/i)
    },
    DATABASE_QUERY_TIMEOUT_MS + 10_000,
  )
})

describe('PrismaService.runTransaction', () => {
  afterEach(() =>
    withPrisma(process.env, (prisma) =>
      prisma.db.user.deleteMany({
        where: { email: { endsWith: EMAIL_DOMAIN } },
      }),
    ),
  )

  test('commits the writes of the callback and returns its result', async () => {
    const { count, name } = await withPrisma(process.env, async (prisma) => {
      const user = await prisma.runTransaction(() => createUser(prisma, 'kept'))

      return { count: await countUsers(prisma), name: user.name }
    })

    expect(count).toBe(1)
    expect(name).toBe('kept')
  })

  test('rolls back every write when the callback throws', async () => {
    const count = await withPrisma(process.env, async (prisma) => {
      await expect(
        prisma.runTransaction(async () => {
          await createUser(prisma, 'first')
          await createUser(prisma, 'second')

          throw ROLLBACK_ERROR
        }),
      ).rejects.toBe(ROLLBACK_ERROR)

      return countUsers(prisma)
    })

    expect(count).toBe(0)
  })

  test('joins the open transaction when called inside it', async () => {
    const count = await withPrisma(process.env, async (prisma) => {
      await prisma.runTransaction(async () => {
        await createUser(prisma, 'outer')
        await prisma.runTransaction(() => createUser(prisma, 'inner'))
      })

      return countUsers(prisma)
    })

    expect(count).toBe(2)
  })

  test('rolls the outer writes back when the nested call throws', async () => {
    const count = await withPrisma(process.env, async (prisma) => {
      await expect(
        prisma.runTransaction(async () => {
          await createUser(prisma, 'outer')
          await prisma.runTransaction(async () => {
            await createUser(prisma, 'inner')

            throw ROLLBACK_ERROR
          })
        }),
      ).rejects.toBe(ROLLBACK_ERROR)

      return countUsers(prisma)
    })

    expect(count).toBe(0)
  })

  test('hides the writes of an open transaction from another client', async () => {
    const counts = await withPrisma(process.env, async (prisma) => {
      let outside = -1
      let inside = -1

      await prisma.runTransaction(async () => {
        await createUser(prisma, 'pending')

        inside = await countUsers(prisma)
        outside = await withPrisma(process.env, countUsers)
      })

      return { inside, outside }
    })

    expect(counts).toEqual({ inside: 1, outside: 0 })
  })

  test('db is the base client outside a transaction and the transaction client inside it', async () => {
    await withPrisma(process.env, async (prisma) => {
      const base = prisma.db

      await prisma.runTransaction(() => {
        expect(prisma.db).not.toBe(base)

        return Promise.resolve()
      })

      expect(prisma.db).toBe(base)
    })
  })

  test('forgets the transaction after it fails', async () => {
    await withPrisma(process.env, async (prisma) => {
      const base = prisma.db

      await expect(
        prisma.runTransaction(() => Promise.reject(ROLLBACK_ERROR)),
      ).rejects.toBe(ROLLBACK_ERROR)

      expect(prisma.db).toBe(base)
    })
  })
})
