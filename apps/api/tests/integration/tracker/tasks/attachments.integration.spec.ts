import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  TASK_ATTACHMENTS_MAX,
  taskAttachmentResponseSchema,
  taskAttachmentsResponseSchema,
  tasksResponseSchema,
  TRASH_RETENTION_DAYS,
} from '@atrium/shared'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { MaintenanceService } from '@modules/platform/maintenance'
import type { PrismaService } from '@common/prisma'
import { StorageService, toPreviewKey } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { PROJECT_KEY } from '@tests/support/constants'
import {
  PDF_BYTES,
  removeUploaded,
  uploadFile,
  type UploadedFile,
} from '@tests/support/domain/files'
import { createImage } from '@tests/support/fakes/build-image'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { startQueryCounter } from '@tests/support/integration/query-count'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@attachments-integration.test'

const WORKER_TIMEOUT_MS = 30_000

const ROUNDS = 6

const UNUSED_FOR_MS = 72 * 60 * 60 * 1000

const DAY_MS = 24 * 60 * 60 * 1000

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
  await storage.removeObjects(uploaded.map(({ key }) => toPreviewKey(key)))
  await deleteTestData()
  await app.close()

  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    const left = await redis.keys(`${prefix}:*`)

    if (left.length > 0) await redis.del(...left)
  } finally {
    redis.onModuleDestroy()
  }
})

async function createScene() {
  await resetRedisRateLimits()

  const team = await createTeam()

  await createProject(api, team)

  const task = await createTask(api, team, team.owner)

  return { team, task }
}

function routesOf(team: Team, number = 1) {
  return API_ROUTES.workspace(team.slug).project().task(number)
}

async function upload(team: Team, body = PDF_BYTES, mime = 'application/pdf') {
  await resetRedisRateLimits()

  const file = await uploadFile(api.as(team.owner), team, { body, mime })

  uploaded.push(file)

  return file
}

async function uploadPicture(team: Team) {
  const body = await createImage({ width: 640, height: 480 })

  return upload(team, body, 'image/png')
}

function attach(team: Team, fileId: string, number = 1) {
  return api.as(team.owner).post(routesOf(team, number).attachments(), { fileId })
}

async function attached(team: Team, fileId: string, number = 1) {
  const response = await attach(team, fileId, number)

  return taskAttachmentResponseSchema.parse(response.body).attachment
}

async function isStored(key: string) {
  const info = await storage.findObjectInfo(key)

  return info !== null
}

async function seedAttachmentRows(team: Team, taskId: string, count: number) {
  const ids = Array.from({ length: count }, () => randomUUID())

  await prisma.db.file.createMany({
    data: ids.map((id) => ({
      id,
      workspaceId: team.id,
      uploadedById: team.owner.id,
      purpose: 'attachment',
      key: `workspaces/${team.id}/${id}`,
      name: 'notes.txt',
      mime: 'text/plain',
      size: 1,
      status: 'ready',
      attachedAt: new Date(),
    })),
  })

  await prisma.db.taskAttachment.createMany({
    data: ids.map((fileId) => ({ taskId, fileId, createdById: team.owner.id })),
  })
}

async function expectStorageEmpty(...files: UploadedFile[]) {
  await vi.waitFor(
    async () => {
      const where = { id: { in: files.map(({ id }) => id) } }

      await expect(prisma.db.file.count({ where })).resolves.toBe(0)
    },
    { timeout: WORKER_TIMEOUT_MS },
  )

  const keys = files.flatMap(({ key, temporaryKey }) => [
    key,
    temporaryKey,
    toPreviewKey(key),
  ])

  const presence = await Promise.all(keys.map(isStored))

  expect(presence).toEqual(keys.map(() => false))
}

describe('attachments of a task on PostgreSQL, Redis and a real storage', () => {
  test(
    'serves a picture with its preview and takes both out on removal',
    async () => {
      const { team } = await createScene()
      const picture = await uploadPicture(team)

      const attachment = await attached(team, picture.id)

      const preview = await fetch(attachment.previewUrl ?? '')
      const original = await fetch(attachment.url)

      expect([preview.status, original.status]).toEqual([200, 200])
      await expect(isStored(toPreviewKey(picture.key))).resolves.toBe(true)

      const removed = await api
        .as(team.owner)
        .delete(routesOf(team).attachments(attachment.id))

      expect(removed.status).toBe(204)
      await expectStorageEmpty(picture)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'lets only one of two additions take the last place',
    async () => {
      const { team, task } = await createScene()

      await seedAttachmentRows(team, task.id, TASK_ATTACHMENTS_MAX - 1)

      const files = [await upload(team), await upload(team)]

      const responses = await Promise.all(files.map(({ id }) => attach(team, id)))

      const statuses = responses.map(({ status }) => status)

      expect(statuses.toSorted()).toEqual([201, 409])
      await expect(
        prisma.db.taskAttachment.count({ where: { taskId: task.id } }),
      ).resolves.toBe(TASK_ATTACHMENTS_MAX)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'keeps the file of an addition that runs against the sweep',
    async () => {
      const { team } = await createScene()
      const cleanup = app.get(FileCleanupService, { strict: false })

      for (let round = 0; round < ROUNDS; round += 1) {
        const file = await upload(team)

        await prisma.db.file.update({
          where: { id: file.id },
          data: { createdAt: new Date(Date.now() - UNUSED_FOR_MS) },
        })

        const [response] = await Promise.all([
          attach(team, file.id),
          cleanup.removeOrphaned(new Date()),
        ])

        const isAttached = response.status === 201

        expect([201, 404]).toContain(response.status)
        await expect(isStored(file.key)).resolves.toBe(isAttached)
        await expect(
          prisma.db.taskAttachment.count({ where: { fileId: file.id } }),
        ).resolves.toBe(isAttached ? 1 : 0)
      }
    },
    WORKER_TIMEOUT_MS * 4,
  )

  test('adds no query per attachment or per task', async () => {
    const { team, task } = await createScene()
    const counter = await startQueryCounter()

    const countFor = async (path: string) => {
      counter.reset()

      const response = await api.as(team.owner).get(path)

      return { queries: counter.count(), body: response.body }
    }

    const attachments = routesOf(team).attachments()
    const tasks = API_ROUTES.workspace(team.slug).project().tasks()

    try {
      await seedAttachmentRows(team, task.id, 1)

      const oneAttachment = await countFor(attachments)
      const oneTask = await countFor(tasks)

      await seedAttachmentRows(team, task.id, 4)

      for (let index = 0; index < 3; index += 1) {
        const other = await createTask(api, team, team.owner)

        await seedAttachmentRows(team, other.id, 2)
      }

      const manyAttachments = await countFor(attachments)
      const manyTasks = await countFor(tasks)

      expect(
        taskAttachmentsResponseSchema.parse(manyAttachments.body).attachments,
      ).toHaveLength(5)
      expect(manyAttachments.queries).toBe(oneAttachment.queries)
      expect(
        tasksResponseSchema
          .parse(manyTasks.body)
          .tasks.map(({ attachmentCount }) => attachmentCount),
      ).toEqual([5, 2, 2, 2])
      expect(manyTasks.queries).toBe(oneTask.queries)
    } finally {
      counter.stop()
    }
  })

  test(
    'empties the storage when a task leaves the trash for good',
    async () => {
      const { team } = await createScene()
      const files = [await uploadPicture(team), await upload(team)]

      for (const file of files) await attached(team, file.id)

      const project = API_ROUTES.workspace(team.slug).project()

      await api.as(team.owner).delete(project.tasks(1))

      await expect(isStored(files[0]?.key ?? '')).resolves.toBe(true)

      const purged = await api.as(team.owner).delete(project.trash(1))

      expect(purged.status).toBe(204)
      await expectStorageEmpty(...files)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'empties the storage when the nightly purge deletes a task',
    async () => {
      const { team, task } = await createScene()
      const picture = await uploadPicture(team)

      await attached(team, picture.id)
      await prisma.db.task.update({
        where: { id: task.id },
        data: {
          deletedAt: new Date(Date.now() - (TRASH_RETENTION_DAYS + 1) * DAY_MS),
          deletedById: team.owner.id,
        },
      })

      await app.get(MaintenanceService, { strict: false }).purgeTrash()

      await expectStorageEmpty(picture)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'empties the storage when the project is deleted',
    async () => {
      const { team } = await createScene()
      const picture = await uploadPicture(team)

      await attached(team, picture.id)

      const deleted = await api
        .as(team.owner)
        .delete(API_ROUTES.workspace(team.slug).project().root, {
          key: PROJECT_KEY,
        })

      expect(deleted.status).toBe(204)
      await expectStorageEmpty(picture)
    },
    WORKER_TIMEOUT_MS * 2,
  )
})
