import type { INestApplication } from '@nestjs/common'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  fileResponseSchema,
  WORKSPACE_ROLE,
  type CreateFileUploadResponse,
} from '@atrium/shared'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import type { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  HTML_BYTES,
  PDF_BYTES,
  startUpload,
  toDeclaredFile,
} from '@tests/support/domain/files'
import { createImage, createPhotoWithPlace } from '@tests/support/fakes/build-image'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@files-integration.test'

const DAY_AND_HOUR = 25 * 60 * 60 * 1000

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let storage: StorageService
let team: Team

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

const keys: string[] = []

const uploaderIds: string[] = []

beforeAll(async () => {
  const integration = await createIntegrationApp()

  app = integration.app
  prisma = integration.prisma
  api = integration.api
  storage = app.get(StorageService, { strict: false })
})

beforeEach(async () => {
  team = await createTeam()
  uploaderIds.push(team.owner.id)
  await resetRedisRateLimits()
})

afterAll(async () => {
  for (const key of keys) await storage.removeObject(key)

  await prisma.db.file.deleteMany({ where: { uploadedById: { in: uploaderIds } } })
  await deleteTestData()
  await app.close()
})

const filesPath = () => API_ROUTES.workspace(team.slug).files

function confirmPath(id: string) {
  return API_ROUTES.workspace(team.slug).fileConfirm(id)
}

async function start(body: Buffer, mime: string) {
  const started = await startUpload(
    api.as(team.owner),
    filesPath(),
    toDeclaredFile(body, mime),
  )

  keys.push(started.upload.fields.key ?? '', toPermanentKey(started))

  return started
}

function toPermanentKey({ upload }: CreateFileUploadResponse) {
  const name = upload.fields.key?.slice('tmp/'.length)

  return `workspaces/${team.id}/${name}`
}

async function post(
  upload: CreateFileUploadResponse['upload'],
  body: Uint8Array,
  fields: Record<string, string> = {},
) {
  const form = new FormData()

  for (const [name, value] of Object.entries({ ...upload.fields, ...fields })) {
    form.append(name, value)
  }

  form.append('file', new Blob([new Uint8Array(body)]), 'file')

  const response = await fetch(upload.url, { method: 'POST', body: form })

  return response.ok
}

async function uploadThroughForm(body: Buffer, mime: string) {
  const started = await start(body, mime)

  await expect(post(started.upload, body)).resolves.toBe(true)

  return started
}

async function expectNothingStored(started: CreateFileUploadResponse) {
  const { key = '' } = started.upload.fields

  await expect(storage.findObjectInfo(key)).resolves.toBeNull()
  await expect(storage.findObjectInfo(toPermanentKey(started))).resolves.toBeNull()
}

function confirm(id: string) {
  return api.as(team.owner).post(confirmPath(id))
}

describe('file upload on PostgreSQL and a real storage', () => {
  test.each([
    ['a PNG', 'image/png', () => createImage()],
    ['a JPEG', 'image/jpeg', () => createImage({ format: 'jpeg' })],
    ['a PDF', 'application/pdf', () => Promise.resolve(PDF_BYTES)],
  ])('takes %s from the form to its permanent key', async (_, mime, build) => {
    const started = await uploadThroughForm(await build(), mime)

    const response = await confirm(started.file.id)

    const { file } = fileResponseSchema.parse(response.body)
    const object = await storage.readObject(toPermanentKey(started))
    const expectedMime = mime === 'application/pdf' ? mime : 'image/webp'

    expect(file).toMatchObject({ status: 'ready', mime: expectedMime })
    expect(object).toMatchObject({ contentType: expectedMime })
    expect(object?.body).toHaveLength(file.size)
    await expect(
      storage.findObjectInfo(started.upload.fields.key ?? ''),
    ).resolves.toBeNull()
  })

  test('takes the place and the camera out of a photo', async () => {
    const photo = await createPhotoWithPlace()
    const before = await sharp(photo).metadata()
    const started = await uploadThroughForm(photo, 'image/jpeg')

    await confirm(started.file.id)

    const object = await storage.readObject(toPermanentKey(started))
    const after = await sharp(object?.body).metadata()

    expect(before.exif?.toString('latin1')).toContain('Atrium Camera')
    expect(after.exif).toBeUndefined()
    expect(object?.body && Buffer.from(object.body).includes('Atrium')).toBe(false)
    expect(after).toMatchObject({ width: 20, height: 40 })
  })

  test('answers 422 to HTML named .png and leaves nothing in the storage', async () => {
    const started = await uploadThroughForm(HTML_BYTES, 'image/png')

    const response = await confirm(started.file.id)

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe('FILE_TYPE_MISMATCH')
    await expectNothingStored(started)
    await expect(
      prisma.db.file.findUnique({ where: { id: started.file.id } }),
    ).resolves.toBeNull()
  })

  test.each([
    ['larger than declared', Buffer.concat([PDF_BYTES, Buffer.from('x')]), {}],
    ['that is empty', Buffer.alloc(0), {}],
    ['of another type', PDF_BYTES, { 'Content-Type': 'text/html' }],
    ['under another key', PDF_BYTES, { key: 'tmp/another' }],
  ])('has the storage refuse a file %s', async (_, body, fields) => {
    const started = await start(PDF_BYTES, 'application/pdf')

    await expect(post(started.upload, body, fields)).resolves.toBe(false)
    await expectNothingStored(started)
  })

  test('has the storage refuse a file over the limit of the purpose', async () => {
    const limit = 5 * 1024 * 1024
    const started = await startUpload(api.as(team.owner), filesPath(), {
      purpose: 'workspace_icon',
      name: 'icon.png',
      size: limit,
      mime: 'image/png',
    })

    await expect(post(started.upload, Buffer.alloc(limit + 1))).resolves.toBe(false)
    await expectNothingStored(started)
  })

  test('confirms a file once when two confirmations come together', async () => {
    const started = await uploadThroughForm(PDF_BYTES, 'application/pdf')

    const responses = await Promise.all([
      confirm(started.file.id),
      confirm(started.file.id),
    ])
    const repeated = await confirm(started.file.id)

    const statuses = responses.map(({ status }) => status)

    expect(statuses).toContain(200)
    expect(statuses.every((status) => status === 200 || status === 409)).toBe(true)
    expect(repeated.status).toBe(200)
    await expect(
      storage.findObjectInfo(toPermanentKey(started)),
    ).resolves.not.toBeNull()
  })

  test('answers 404 to another workspace and another member', async () => {
    const started = await uploadThroughForm(PDF_BYTES, 'application/pdf')
    const other = await createTeam('Other')
    const colleague = await addMember(team, WORKSPACE_ROLE.ADMIN)
    uploaderIds.push(other.owner.id, colleague.id)

    const elsewhere = await api
      .as(other.owner)
      .post(API_ROUTES.workspace(other.slug).fileConfirm(started.file.id))
    const ofColleague = await api.as(colleague).post(confirmPath(started.file.id))

    expect([elsewhere.status, ofColleague.status]).toEqual([404, 404])
  })

  test('removes an abandoned upload with its object', async () => {
    const started = await uploadThroughForm(PDF_BYTES, 'application/pdf')
    const young = await uploadThroughForm(PDF_BYTES, 'application/pdf')
    await prisma.db.file.update({
      where: { id: started.file.id },
      data: { createdAt: new Date(Date.now() - DAY_AND_HOUR) },
    })

    const cleanup = app.get(FileCleanupService, { strict: false })
    await cleanup.removeAbandoned(new Date())

    const rows = await prisma.db.file.findMany({
      where: { id: { in: [started.file.id, young.file.id] } },
      select: { id: true },
    })

    expect(rows).toEqual([{ id: young.file.id }])
    await expectNothingStored(started)
  })
})
