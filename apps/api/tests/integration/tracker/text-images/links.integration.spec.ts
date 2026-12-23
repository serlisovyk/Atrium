import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  fileLinksResponseSchema,
  toFileReference,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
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
import {
  addGuest,
  createProject,
  createTask,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@text-image-links-integration.test'

const OTHER_KEY = 'OPS'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let storage: StorageService
let team: Team
let member: Session
let guest: Session

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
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
})

beforeEach(async () => {
  await resetRedisRateLimits()
  team = await createTeam()
  member = await addMember(team, WORKSPACE_ROLE.MEMBER)
  guest = await addMember(team, WORKSPACE_ROLE.GUEST)
  await createProject(api, team)
  await createProject(api, team, OTHER_KEY)
  await addGuest(api, team, guest)
})

afterAll(async () => {
  await removeUploaded(storage, prisma, uploaded)
  await deleteTestData()
  await app.close()
})

function routes() {
  return API_ROUTES.workspace(team.slug)
}

async function uploadPicture(owner = team, author = owner.owner) {
  await resetRedisRateLimits()

  const file = await uploadFile(api.as(author), owner, {
    body: await createImage(),
    mime: 'image/png',
    purpose: 'text_image',
  })

  uploaded.push(file)

  return file.id
}

function toText(...ids: string[]) {
  return ids.map((id) => `![shot](${toFileReference(id)})`).join('\n')
}

async function linksOf(user: Session, ids: string[]) {
  const response = await api.as(user).post(routes().fileLinks, { ids })

  expect(response.status).toBe(200)

  return fileLinksResponseSchema.parse(response.body).links
}

async function idsSeenBy(user: Session, ids: string[]) {
  const links = await linksOf(user, ids)

  return links.map(({ id }) => id).sort()
}

function describeProject(description: string, key = PROJECT_KEY) {
  return api.as(team.owner).patch(routes().project(key).root, { description })
}

async function writeTask(description: string, key = PROJECT_KEY) {
  const task = await createTask(api, team, team.owner, { description }, key)

  return task.number
}

async function writeEverywhere(key = PROJECT_KEY) {
  const ids = {
    project: await uploadPicture(),
    task: await uploadPicture(),
    comment: await uploadPicture(),
    template: await uploadPicture(),
  }
  const project = routes().project(key)

  await describeProject(toText(ids.project), key)

  const number = await writeTask(toText(ids.task), key)

  await api
    .as(team.owner)
    .post(project.task(number).comments(), { body: toText(ids.comment) })
  await api.as(team.owner).post(project.taskTemplates(), {
    name: 'Bug',
    description: toText(ids.template),
  })

  return Object.values(ids).sort()
}

describe('links of pictures in texts for a guest on PostgreSQL', () => {
  test('open the pictures of every text of their project', async () => {
    const ids = await writeEverywhere()

    await expect(idsSeenBy(guest, ids)).resolves.toEqual(ids)
  })

  test('open a picture, inline, of an archived project too', async () => {
    const id = await uploadPicture()
    await describeProject(toText(id))
    await api.as(team.owner).post(routes().project().archive)

    const [link] = await linksOf(guest, [id])
    const response = await fetch(link?.url ?? '')

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('content-disposition')).toBe('inline')
  })

  test('open nothing of another project, of an unwritten one or an unknown id', async () => {
    const ids = await writeEverywhere(OTHER_KEY)
    const unwritten = await uploadPicture()

    await expect(
      idsSeenBy(guest, [...ids, unwritten, crypto.randomUUID()]),
    ).resolves.toEqual([])
    await expect(idsSeenBy(member, [...ids, unwritten])).resolves.toEqual(
      [...ids, unwritten].sort(),
    )
  })

  test('open their own upload before any text holds it', async () => {
    const id = await uploadPicture(team, guest)

    await expect(idsSeenBy(guest, [id])).resolves.toEqual([id])
  })

  test('close when the access to the project is taken away', async () => {
    const ids = await writeEverywhere()
    await api.as(team.owner).delete(routes().project().guests(guest.id))

    await expect(idsSeenBy(guest, ids)).resolves.toEqual([])
  })

  test('close with a task in the trash', async () => {
    const id = await uploadPicture()
    const number = await writeTask(toText(id))
    await api.as(team.owner).delete(routes().project().tasks(number))

    await expect(idsSeenBy(guest, [id])).resolves.toEqual([])
  })

  test('never open another workspace, whatever a text holds', async () => {
    const other = await createTeam('Other')
    const foreign = await uploadPicture(other)
    await describeProject(toText(foreign))

    await expect(idsSeenBy(guest, [foreign])).resolves.toEqual([])
    await expect(idsSeenBy(team.owner, [foreign])).resolves.toEqual([])
  })

  test('never open a file of another purpose, whatever a text holds', async () => {
    const attachment = await uploadFile(api.as(guest), team, {
      body: PDF_BYTES,
      mime: 'application/pdf',
    })
    uploaded.push(attachment)
    await describeProject(toText(attachment.id))

    await expect(idsSeenBy(guest, [attachment.id])).resolves.toEqual([])
  })

  test('read an id written in capitals', async () => {
    const id = await uploadPicture()
    await describeProject(`![shot](atrium-file:${id.toUpperCase()})`)

    await expect(idsSeenBy(guest, [id])).resolves.toEqual([id])
  })

  test('take the same queries for one picture and for eight', async () => {
    const ids: string[] = []

    while (ids.length < 8) {
      const id = await uploadPicture()

      await writeTask(toText(id))
      ids.push(id)
    }

    const counter = await startQueryCounter()

    async function measure(ids: string[]) {
      counter.reset()

      const links = await linksOf(guest, ids)

      return { queries: counter.count(), links: links.length }
    }

    try {
      const one = await measure(ids.slice(0, 1))
      const eight = await measure(ids)

      expect([one, eight]).toEqual([
        { queries: 4, links: 1 },
        { queries: 4, links: 8 },
      ])
    } finally {
      counter.stop()
    }
  })

  test('answer 404 to a stranger', async () => {
    const other = await createTeam('Other')
    const id = await uploadPicture()

    const response = await api
      .as(other.owner)
      .post(routes().fileLinks, { ids: [id] })

    expect(response.status).toBe(404)
  })
})
