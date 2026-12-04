import { ConfigService } from '@nestjs/config'
import { describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { PrismaService } from '@common/prisma'

const UNREACHABLE_DATABASE_URL = 'postgresql://atrium:atrium@localhost:1/atrium'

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
    const databaseName = new URL(database.DATABASE_URL).pathname.slice(1)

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
    const source = { DATABASE_URL: UNREACHABLE_DATABASE_URL }

    const isUp = await withPrisma(source, (prisma) => prisma.isDatabaseUp())

    expect(isUp).toBe(false)
  })
})
