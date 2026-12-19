import { randomUUID } from 'node:crypto'
import { getQueueToken } from '@nestjs/bullmq'
import { Test, type TestingModule } from '@nestjs/testing'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { MaintenanceService } from '@modules/platform/maintenance'
import { MAINTENANCE_QUEUE } from '@modules/platform/maintenance/maintenance.constants'
import { PrismaService } from '@common/prisma'
import { MS_PER_HOUR } from '@shared/constants'
import { MaintenanceRunModule } from '@scripts/maintenance-run.module'

const EMAIL_DOMAIN = '@maintenance-run.test'

let moduleRef: TestingModule

let prisma: PrismaService

beforeAll(async () => {
  moduleRef = await Test.createTestingModule({
    imports: [MaintenanceRunModule],
  }).compile()

  await moduleRef.init()

  prisma = moduleRef.get(PrismaService)
})

afterAll(async () => {
  await prisma.db.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
  await moduleRef.close()
})

describe('MaintenanceRunModule', () => {
  test('runs every job at once on the database, with no queue behind it', async () => {
    const user = await prisma.db.user.create({
      data: {
        email: `${randomUUID()}${EMAIL_DOMAIN}`,
        name: 'Ada',
        passwordHash: 'hash',
      },
    })

    const now = Date.now()

    const [, live] = await Promise.all(
      [-MS_PER_HOUR, MS_PER_HOUR].map((offset) =>
        prisma.db.refreshToken.create({
          data: {
            userId: user.id,
            sessionId: randomUUID(),
            tokenHash: randomUUID(),
            expiresAt: new Date(now + offset),
          },
        }),
      ),
    )

    const report = await moduleRef.get(MaintenanceService).runAll()

    const rows = await prisma.db.refreshToken.findMany({
      where: { userId: user.id },
    })

    expect(report.cleanup.refreshTokens).toBeGreaterThanOrEqual(1)
    expect(rows.map(({ id }) => id)).toEqual([live?.id])
    expect(() => moduleRef.get(getQueueToken(MAINTENANCE_QUEUE))).toThrow()
  })
})
