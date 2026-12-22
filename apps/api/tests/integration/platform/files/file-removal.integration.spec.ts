import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import type { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import {
  PDF_BYTES,
  removeUploaded,
  uploadFile,
  type UploadedFile,
} from '@tests/support/domain/files'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@file-removal-integration.test'

const WORKER_TIMEOUT_MS = 15_000

const prefix = `atrium-test-${randomUUID()}`

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let storage: StorageService

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

const uploaded: UploadedFile[] = []

beforeAll(async () => {
  const integration = await createIntegrationApp(
    { 'queue.prefix': prefix },
    { hasQueues: true },
  )

  app = integration.app
  prisma = integration.prisma
  api = integration.api
  storage = app.get(StorageService, { strict: false })
  await resetRedisRateLimits()
})

afterAll(async () => {
  await removeUploaded(storage, prisma, uploaded)
  await deleteTestData()
  await app.close()

  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    const keys = await redis.keys(`${prefix}:*`)

    if (keys.length > 0) await redis.del(...keys)
  } finally {
    redis.onModuleDestroy()
  }
})

async function upload(team: Team) {
  const file = await uploadFile(api.as(team.owner), team, {
    body: PDF_BYTES,
    mime: 'application/pdf',
  })

  uploaded.push(file)

  return file
}

function rowsOf({ id: workspaceId }: Team) {
  return prisma.db.file.count({ where: { workspaceId } })
}

async function expectStored(file: UploadedFile, isStored: boolean) {
  const info = await storage.findObjectInfo(file.key)

  expect(info !== null).toBe(isStored)
}

describe('files of a deleted workspace on a real queue and storage', () => {
  test(
    'are removed by the worker, with their rows',
    async () => {
      const team = await createTeam('Gone')
      const other = await createTeam('Stays')
      const files = [await upload(team), await upload(team)]
      const kept = await upload(other)

      const response = await api
        .as(team.owner)
        .delete(API_ROUTES.workspace(team.slug).root, { name: 'Gone' })

      expect(response.status).toBe(204)
      await vi.waitFor(async () => expect(await rowsOf(team)).toBe(0), {
        timeout: WORKER_TIMEOUT_MS,
      })
      for (const file of files) await expectStored(file, false)
      await expectStored(kept, true)
      await expect(rowsOf(other)).resolves.toBe(1)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test('are found by the sweep when the job was lost', async () => {
    const team = await createTeam('Lost')
    const other = await createTeam('Alive')
    const lost = await upload(team)
    const kept = await upload(other)
    await prisma.db.workspace.delete({ where: { id: team.id } })
    const cleanup = app.get(FileCleanupService, { strict: false })

    const removed = await cleanup.removeOrphaned(new Date())

    expect(removed).toBeGreaterThanOrEqual(1)
    await expectStored(lost, false)
    await expectStored(kept, true)
    await expect(rowsOf(team)).resolves.toBe(0)
    await expect(rowsOf(other)).resolves.toBe(1)
  })
})
