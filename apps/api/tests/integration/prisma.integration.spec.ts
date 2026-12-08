import { ConfigService } from '@nestjs/config'
import { describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { PrismaService } from '@common/prisma'
import { DATABASE_QUERY_TIMEOUT_MS } from '@common/prisma/prisma.constants'

const UNREACHABLE_DATABASE_URL = 'postgresql://atrium:atrium@localhost:1/atrium'

const REDIS_URL = 'redis://localhost:6379'

const WEB_URL = 'http://localhost:5173'

const JWT_ACCESS_SECRET = 'test-access-secret-of-at-least-32-chars'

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

describe('PrismaService', () => {
  test('queries the database of DATABASE_URL', async () => {
    const { database } = validateEnv(process.env)
    const databaseName = new URL(database.url).pathname.slice(1)

    const [row] = await withPrisma(
      process.env,
      (prisma) =>
        prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`,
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
            prisma.$queryRaw`SELECT 1 FROM pg_sleep(${sleepSeconds}::float8)`,
        ),
      ).rejects.toThrow(/timeout/i)
    },
    DATABASE_QUERY_TIMEOUT_MS + 10_000,
  )
})
