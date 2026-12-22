import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  FILE_PURPOSE,
  projectResponseSchema,
  workspaceResponseSchema,
} from '@atrium/shared'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import type { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { startUpload } from '@tests/support/domain/files'
import { createImage } from '@tests/support/fakes/build-image'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@icon-integration.test'

const WORKER_TIMEOUT_MS = 15_000

const ROUNDS = 8

const UNUSED_FOR_MS = 72 * 60 * 60 * 1000

const PROJECT_KEY = 'WEB'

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

const keys: string[] = []

const uploaderIds: string[] = []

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
  await storage.removeObjects(keys)
  await prisma.db.file.deleteMany({ where: { uploadedById: { in: uploaderIds } } })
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

async function createProject(team: Team, key = PROJECT_KEY) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).projects, { name: `Site ${key}`, key })

  return projectResponseSchema.parse(response.body).project
}

async function createIconedTeam() {
  const team = await createTeam()

  await createProject(team)

  return team
}

async function uploadIcon(team: Team, purpose: string) {
  await resetRedisRateLimits()

  const body = await createImage({ width: 64, height: 48 })

  const caller = api.as(team.owner)

  const routes = API_ROUTES.workspace(team.slug)

  const { file, upload } = await startUpload(caller, routes.files, {
    purpose,
    name: 'icon.png',
    mime: 'image/png',
    size: body.length,
  })

  const form = new FormData()

  for (const [field, value] of Object.entries(upload.fields)) {
    form.append(field, value)
  }

  form.append('file', new Blob([new Uint8Array(body)]), 'file')

  await fetch(upload.url, { method: 'POST', body: form })

  const response = await caller.post(routes.fileConfirm(file.id))

  expect(response.status).toBe(200)

  const { key } = await prisma.db.file.findUniqueOrThrow({
    where: { id: file.id },
  })

  uploaderIds.push(team.owner.id)
  keys.push(upload.fields.key ?? '', key)

  return { id: file.id, key }
}

const ICON_FILE = {
  select: { iconFile: { select: { id: true, key: true, releasedAt: true } } },
}

const TARGETS = [
  {
    target: 'a workspace',
    purpose: FILE_PURPOSE.WORKSPACE_ICON,
    pathOf: (team: Team) => API_ROUTES.workspace(team.slug).icon,
    linkOf: (body: unknown) => workspaceResponseSchema.parse(body).workspace.iconUrl,
    findIcon: async (team: Team) => {
      const row = await prisma.db.workspace.findUniqueOrThrow({
        where: { id: team.id },
        ...ICON_FILE,
      })

      return row.iconFile
    },
  },
  {
    target: 'a project',
    purpose: FILE_PURPOSE.PROJECT_ICON,
    pathOf: (team: Team) =>
      API_ROUTES.workspace(team.slug).project(PROJECT_KEY).icon,
    linkOf: (body: unknown) => projectResponseSchema.parse(body).project.iconUrl,
    findIcon: async (team: Team) => {
      const row = await prisma.db.project.findFirstOrThrow({
        where: { workspaceId: team.id, key: PROJECT_KEY },
        ...ICON_FILE,
      })

      return row.iconFile
    },
  },
]

async function isStored(key: string) {
  const info = await storage.findObjectInfo(key)

  return info !== null
}

async function expectGone({ id, key }: { id: string; key: string }) {
  await vi.waitFor(
    async () => {
      await expect(prisma.db.file.count({ where: { id } })).resolves.toBe(0)
    },
    { timeout: WORKER_TIMEOUT_MS },
  )
  await expect(isStored(key)).resolves.toBe(false)
}

describe.each(TARGETS)(
  'the icon of $target on a real storage and queue',
  ({ purpose, pathOf, linkOf, findIcon }) => {
    const setIcon = (team: Team, fileId: string) =>
      api.as(team.owner).put(pathOf(team), { fileId })

    test(
      'is a square picture behind the link, and the replaced one leaves storage',
      async () => {
        const team = await createIconedTeam()
        const first = await uploadIcon(team, purpose)

        const set = await setIcon(team, first.id)

        const link = linkOf(set.body) ?? ''
        const picture = await fetch(link)
        const bytes = Buffer.from(await picture.arrayBuffer())
        const { width, height, format } = await sharp(bytes).metadata()

        expect({ width, height, format }).toEqual({
          width: 256,
          height: 256,
          format: 'webp',
        })

        const second = await uploadIcon(team, purpose)

        expect((await setIcon(team, second.id)).status).toBe(200)
        await expectGone(first)
        await expect(fetch(link)).resolves.toMatchObject({ status: 404 })
        await expect(isStored(second.key)).resolves.toBe(true)

        const removed = await api.as(team.owner).delete(pathOf(team))

        expect(removed.status).toBe(204)
        await expectGone(second)
        await expect(findIcon(team)).resolves.toBeNull()
      },
      WORKER_TIMEOUT_MS * 2,
    )

    test(
      'keeps a file it points at when two changes run at once',
      async () => {
        const team = await createIconedTeam()

        for (let round = 0; round < ROUNDS; round += 1) {
          const files = [
            await uploadIcon(team, purpose),
            await uploadIcon(team, purpose),
          ]

          const responses = await Promise.all(
            files.map(({ id }) => setIcon(team, id)),
          )

          expect(responses.map(({ status }) => status)).toEqual([200, 200])

          const current = await findIcon(team)

          expect(files.map(({ id }) => id)).toContain(current?.id)
          expect(current?.releasedAt).toBeNull()
          await expect(isStored(current?.key ?? '')).resolves.toBe(true)

          const [replaced] = files.filter(({ id }) => id !== current?.id)

          if (replaced) await expectGone(replaced)
        }
      },
      WORKER_TIMEOUT_MS * 4,
    )

    test(
      'never points at a file that the sweep took at the same moment',
      async () => {
        const team = await createIconedTeam()
        const cleanup = app.get(FileCleanupService, { strict: false })

        for (let round = 0; round < ROUNDS; round += 1) {
          const file = await uploadIcon(team, purpose)

          await prisma.db.file.update({
            where: { id: file.id },
            data: { createdAt: new Date(Date.now() - UNUSED_FOR_MS) },
          })

          const [response] = await Promise.all([
            setIcon(team, file.id),
            cleanup.removeOrphaned(new Date()),
          ])

          const current = await findIcon(team)

          if (response.status === 200) {
            expect(current).toMatchObject({ id: file.id, releasedAt: null })
            await expect(isStored(file.key)).resolves.toBe(true)
          } else {
            expect(response.status).toBe(404)
            expect(current?.id).not.toBe(file.id)
          }
        }
      },
      WORKER_TIMEOUT_MS * 4,
    )
  },
)

describe('the icons of what is removed', () => {
  test(
    'leave storage with their project and with their workspace',
    async () => {
      const team = await createIconedTeam()
      const owner = api.as(team.owner)
      const routes = API_ROUTES.workspace(team.slug)
      const projectIcon = await uploadIcon(team, FILE_PURPOSE.PROJECT_ICON)
      const workspaceIcon = await uploadIcon(team, FILE_PURPOSE.WORKSPACE_ICON)

      await owner.put(routes.project(PROJECT_KEY).icon, { fileId: projectIcon.id })
      await owner.put(routes.icon, { fileId: workspaceIcon.id })

      const project = await owner.delete(routes.project(PROJECT_KEY).root, {
        key: PROJECT_KEY,
      })

      expect(project.status).toBe(204)
      await expectGone(projectIcon)

      const workspace = await owner.delete(routes.root, { name: 'Team' })

      expect(workspace.status).toBe(204)
      await expectGone(workspaceIcon)
    },
    WORKER_TIMEOUT_MS * 3,
  )
})
