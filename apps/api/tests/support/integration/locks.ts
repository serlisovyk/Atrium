import { expect, vi } from 'vitest'
import type { PrismaService } from '@common/prisma'

export async function holdTransaction(
  prisma: PrismaService,
  write: () => Promise<unknown>,
) {
  const gate = Promise.withResolvers<undefined>()
  const written = Promise.withResolvers<undefined>()

  const transaction = prisma.runTransaction(async () => {
    await write()
    written.resolve(undefined)
    await gate.promise
  })

  await Promise.race([written.promise, transaction])

  return async () => {
    gate.resolve(undefined)

    await transaction
  }
}

export async function waitForBlockedQueries(prisma: PrismaService, count = 1) {
  await vi.waitFor(async () => {
    const [row] = await prisma.db.$queryRaw<{ count: number }[]>`
      SELECT count(*)::int AS "count" FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'`

    expect(row?.count).toBe(count)
  })
}

export function pauseAtAuditLog(prisma: PrismaService) {
  return holdTransaction(
    prisma,
    () => prisma.db.$executeRaw`LOCK TABLE audit_events IN EXCLUSIVE MODE`,
  )
}
