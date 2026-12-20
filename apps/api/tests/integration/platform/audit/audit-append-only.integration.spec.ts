import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'

const APPEND_ONLY = /append-only/

let app: INestApplication
let prisma: PrismaService

async function createEvent() {
  return prisma.db.auditEvent.create({
    data: {
      type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
      actorId: crypto.randomUUID(),
      reason: 'original',
    },
  })
}

async function readReason(id: string) {
  const event = await prisma.db.auditEvent.findUnique({ where: { id } })

  return event?.reason
}

beforeAll(async () => {
  ;({ app, prisma } = await createIntegrationApp())
})

afterAll(() => app.close())

describe('the append-only audit log on PostgreSQL', () => {
  test('writes an event and reads it back', async () => {
    const { id } = await createEvent()

    expect(await readReason(id)).toBe('original')
  })

  test('rejects update and updateMany and keeps the row', async () => {
    const { id } = await createEvent()

    await expect(
      prisma.db.auditEvent.update({ where: { id }, data: { reason: 'changed' } }),
    ).rejects.toThrow(APPEND_ONLY)
    await expect(
      prisma.db.auditEvent.updateMany({
        where: { id },
        data: { reason: 'changed' },
      }),
    ).rejects.toThrow(APPEND_ONLY)

    expect(await readReason(id)).toBe('original')
  })

  test('rejects delete and deleteMany and keeps the row', async () => {
    const { id } = await createEvent()

    await expect(prisma.db.auditEvent.delete({ where: { id } })).rejects.toThrow(
      APPEND_ONLY,
    )
    await expect(prisma.db.auditEvent.deleteMany({ where: { id } })).rejects.toThrow(
      APPEND_ONLY,
    )

    expect(await readReason(id)).toBe('original')
  })

  test('rejects a raw UPDATE and DELETE and keeps the row', async () => {
    const { id } = await createEvent()

    await expect(
      prisma.db
        .$executeRaw`UPDATE audit_events SET reason = 'changed' WHERE id = ${id}::uuid`,
    ).rejects.toThrow(APPEND_ONLY)
    await expect(
      prisma.db.$executeRaw`DELETE FROM audit_events WHERE id = ${id}::uuid`,
    ).rejects.toThrow(APPEND_ONLY)

    expect(await readReason(id)).toBe('original')
  })
})
