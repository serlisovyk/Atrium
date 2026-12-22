import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  accountResponseSchema,
  FILE_PURPOSE,
  FILE_STATUS,
  membersResponseSchema,
  WORKSPACE_ROLE,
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
import { startQueryCounter } from '@tests/support/integration/query-count'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Session } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@avatar-integration.test'

const WORKER_TIMEOUT_MS = 15_000

const ROUNDS = 8

const UNUSED_FOR_MS = 72 * 60 * 60 * 1000

const prefix = `atrium-test-${randomUUID()}`

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let storage: StorageService

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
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

async function uploadAvatar(user: Session) {
  await resetRedisRateLimits()

  const body = await createImage({ width: 640, height: 480 })

  const caller = api.as(user)

  const { file, upload } = await startUpload(caller, API_ROUTES.files.root, {
    purpose: FILE_PURPOSE.AVATAR,
    name: 'me.png',
    mime: 'image/png',
    size: body.length,
  })

  const form = new FormData()

  for (const [field, value] of Object.entries(upload.fields)) {
    form.append(field, value)
  }

  form.append('file', new Blob([new Uint8Array(body)]), 'file')

  await fetch(upload.url, { method: 'POST', body: form })

  const response = await caller.post(API_ROUTES.files.confirm(file.id))

  expect(response.status).toBe(200)

  const { key } = await prisma.db.file.findUniqueOrThrow({
    where: { id: file.id },
  })

  uploaderIds.push(user.id)
  keys.push(upload.fields.key ?? '', key)

  return { id: file.id, key }
}

function setAvatar(user: Session, fileId: string) {
  return api.as(user).put(API_ROUTES.account.avatar, { fileId })
}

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

async function findAvatar({ id }: Session) {
  const user = await prisma.db.user.findUniqueOrThrow({
    where: { id },
    select: {
      avatarFile: { select: { id: true, key: true, releasedAt: true } },
    },
  })

  return user.avatarFile
}

describe('the avatar of an account on a real storage and queue', () => {
  test(
    'is a square picture behind the link, and the replaced one leaves storage',
    async () => {
      const user = await registerUser()
      const first = await uploadAvatar(user)

      const set = await setAvatar(user, first.id)

      const link = accountResponseSchema.parse(set.body).user.avatarUrl ?? ''
      const picture = await fetch(link)
      const bytes = Buffer.from(await picture.arrayBuffer())
      const { width, height, format } = await sharp(bytes).metadata()

      expect({ width, height, format }).toEqual({
        width: 256,
        height: 256,
        format: 'webp',
      })

      const second = await uploadAvatar(user)

      expect((await setAvatar(user, second.id)).status).toBe(200)
      await expectGone(first)
      await expect(isStored(second.key)).resolves.toBe(true)

      const removed = await api.as(user).delete(API_ROUTES.account.avatar)

      expect(removed.status).toBe(204)
      await expectGone(second)
      await expect(findAvatar(user)).resolves.toBeNull()
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'keeps a file it points at when two changes run at once',
    async () => {
      const user = await registerUser()

      for (let round = 0; round < ROUNDS; round += 1) {
        const files = [await uploadAvatar(user), await uploadAvatar(user)]

        const responses = await Promise.all(
          files.map(({ id }) => setAvatar(user, id)),
        )

        expect(responses.map(({ status }) => status)).toEqual([200, 200])

        const current = await findAvatar(user)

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
      const user = await registerUser()
      const cleanup = app.get(FileCleanupService, { strict: false })

      for (let round = 0; round < ROUNDS; round += 1) {
        const file = await uploadAvatar(user)

        await prisma.db.file.update({
          where: { id: file.id },
          data: { createdAt: new Date(Date.now() - UNUSED_FOR_MS) },
        })

        const [response] = await Promise.all([
          setAvatar(user, file.id),
          cleanup.removeOrphaned(new Date()),
        ])

        const current = await findAvatar(user)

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

  test('adds no query per member to the member list', async () => {
    const team = await createTeam()
    const counter = await startQueryCounter()

    const measure = async () => {
      counter.reset()

      const response = await api
        .as(team.owner)
        .get(API_ROUTES.workspace(team.slug).members())

      const queries = counter.count()

      return { queries, ...membersResponseSchema.parse(response.body) }
    }

    async function join() {
      const member = await addMember(team, WORKSPACE_ROLE.MEMBER)

      const { id } = await prisma.db.file.create({
        data: {
          uploadedById: member.id,
          purpose: FILE_PURPOSE.AVATAR,
          key: `users/${member.id}/${randomUUID()}`,
          name: 'me.png',
          mime: 'image/webp',
          size: 1,
          status: FILE_STATUS.READY,
        },
      })

      uploaderIds.push(member.id)
      await prisma.db.user.update({
        where: { id: member.id },
        data: { avatarFileId: id },
      })
    }

    try {
      await join()

      const one = await measure()

      for (let index = 0; index < 4; index += 1) await join()

      const five = await measure()

      expect(five.members.filter(({ avatarUrl }) => avatarUrl)).toHaveLength(5)
      expect(five.queries).toBe(one.queries)
    } finally {
      counter.stop()
    }
  })
})
