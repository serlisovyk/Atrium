import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { toFileReference } from '@atrium/shared'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import type { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import {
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

const EMAIL_DOMAIN = '@text-image-sweep-integration.test'

const DAY = 24 * 60 * 60 * 1000

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let storage: StorageService
let cleanup: FileCleanupService
let team: Team

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

const uploaded: UploadedFile[] = []

beforeAll(async () => {
  const integration = await createIntegrationApp()

  app = integration.app
  prisma = integration.prisma
  api = integration.api
  storage = app.get(StorageService, { strict: false })
  cleanup = app.get(FileCleanupService, { strict: false })
})

beforeEach(async () => {
  await resetRedisRateLimits()
  team = await createTeam()
  await createProject(api, team)
})

afterAll(async () => {
  await removeUploaded(storage, prisma, uploaded)
  await deleteTestData()
  await app.close()
})

function routes() {
  return API_ROUTES.workspace(team.slug)
}

async function uploadPicture(daysAgo = 8) {
  await resetRedisRateLimits()

  const file = await uploadFile(api.as(team.owner), team, {
    body: await createImage(),
    mime: 'image/png',
    purpose: 'text_image',
  })

  uploaded.push(file)

  await prisma.db.file.update({
    where: { id: file.id },
    data: { createdAt: new Date(Date.now() - daysAgo * DAY) },
  })

  return file
}

function toText({ id }: UploadedFile) {
  return `Look: ![shot](${toFileReference(id)})`
}

async function isKept({ id, key }: UploadedFile) {
  const row = await prisma.db.file.findUnique({ where: { id } })

  const object = await storage.findObjectInfo(key)

  expect(object === null).toBe(row === null)

  return row !== null
}

async function writeTask(description: string) {
  const task = await createTask(api, team, team.owner, { description })

  return task.number
}

describe('the nightly sweep of pictures of texts on PostgreSQL', () => {
  test('keeps what a text holds and removes the rest with its object', async () => {
    const pictures = {
      task: await uploadPicture(),
      trashed: await uploadPicture(),
      comment: await uploadPicture(),
      project: await uploadPicture(),
      template: await uploadPicture(),
      unused: await uploadPicture(),
      young: await uploadPicture(6),
    }
    const owner = api.as(team.owner)
    const project = routes().project()
    const number = await writeTask(toText(pictures.task))
    const trashed = await writeTask(toText(pictures.trashed))
    await owner.delete(project.tasks(trashed))
    await owner.post(project.task(number).comments(), {
      body: toText(pictures.comment),
    })
    await owner.patch(project.root, { description: toText(pictures.project) })
    await owner.post(project.taskTemplates(), {
      name: 'Bug',
      description: toText(pictures.template),
    })
    await owner.post(project.archive)

    await cleanup.removeOrphaned(new Date())

    const kept = {
      task: await isKept(pictures.task),
      trashed: await isKept(pictures.trashed),
      comment: await isKept(pictures.comment),
      project: await isKept(pictures.project),
      template: await isKept(pictures.template),
      unused: await isKept(pictures.unused),
      young: await isKept(pictures.young),
    }

    expect(kept).toEqual({
      task: true,
      trashed: true,
      comment: true,
      project: true,
      template: true,
      unused: false,
      young: true,
    })
  })

  test('removes a picture once its project is deleted', async () => {
    const picture = await uploadPicture()
    await writeTask(toText(picture))
    await api.as(team.owner).delete(routes().project().root, { key: PROJECT_KEY })

    await cleanup.removeOrphaned(new Date())

    await expect(isKept(picture)).resolves.toBe(false)
  })

  test('takes the same queries for one unused picture and for six', async () => {
    const used = await uploadPicture()
    await writeTask(toText(used))
    await cleanup.removeOrphaned(new Date())
    const counter = await startQueryCounter()

    async function measure(count: number) {
      const unused: UploadedFile[] = []

      while (unused.length < count) unused.push(await uploadPicture())

      counter.reset()
      await cleanup.removeOrphaned(new Date())

      return counter.count()
    }

    try {
      const one = await measure(1)
      const six = await measure(6)

      expect(six).toBe(one)
    } finally {
      counter.stop()
    }
  })
})
