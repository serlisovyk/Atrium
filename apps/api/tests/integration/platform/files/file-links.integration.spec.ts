import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { fileLinksResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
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
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@file-links-integration.test'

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

const uploaded: UploadedFile[] = []

beforeAll(async () => {
  const integration = await createIntegrationApp()

  app = integration.app
  prisma = integration.prisma
  api = integration.api
  storage = app.get(StorageService, { strict: false })
})

beforeEach(async () => {
  team = await createTeam()
  await resetRedisRateLimits()
})

afterAll(async () => {
  await removeUploaded(storage, prisma, uploaded)
  await deleteTestData()
  await app.close()
})

async function upload(body: Buffer, mime: string, name?: string) {
  const file = await uploadFile(api.as(team.owner), team, { body, mime, name })

  uploaded.push(file)

  return file
}

async function linksOf(user: Session, ids: string[]) {
  const response = await api
    .as(user)
    .post(API_ROUTES.workspace(team.slug).fileLinks, { ids })

  expect(response.status).toBe(200)

  return fileLinksResponseSchema.parse(response.body).links
}

async function open(ids: string[]) {
  const [link] = await linksOf(team.owner, ids)

  return fetch(link?.url ?? '')
}

describe('file links on PostgreSQL and a real storage', () => {
  test('opens an image inline', async () => {
    const image = await upload(await createImage(), 'image/png')

    const response = await open([image.id])

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('content-disposition')).toBe(
      `inline; filename="report"; filename*=UTF-8''report`,
    )
    expect(response.headers.get('cache-control')).toBe(
      'private, max-age=3600, immutable',
    )
  })

  test('downloads a PDF under its name instead of showing it', async () => {
    const report = await upload(PDF_BYTES, 'application/pdf', 'Звіт "1".pdf')

    const response = await open([report.id])

    expect(response.status).toBe(200)
    expect(Buffer.from(await response.arrayBuffer())).toEqual(PDF_BYTES)
    expect(response.headers.get('content-type')).toBe('application/pdf')
    expect(response.headers.get('content-disposition')).toBe(
      `attachment; filename="____ _1_.pdf"; filename*=UTF-8''%D0%97%D0%B2%D1%96%D1%82%20%221%22.pdf`,
    )
  })

  test('gives no link to a pending file or one of another workspace', async () => {
    const mine = await upload(PDF_BYTES, 'application/pdf')
    const pending = await upload(PDF_BYTES, 'application/pdf')
    await prisma.db.file.update({
      where: { id: pending.id },
      data: { status: 'pending' },
    })
    const other = await createTeam('Other')
    const foreign = await uploadFile(api.as(other.owner), other, {
      body: PDF_BYTES,
      mime: 'application/pdf',
    })
    uploaded.push(foreign)

    const links = await linksOf(team.owner, [mine.id, pending.id, foreign.id])

    expect(links.map(({ id }) => id)).toEqual([mine.id])
  })

  test('answers 403 to a guest', async () => {
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)

    const response = await api
      .as(guest)
      .post(API_ROUTES.workspace(team.slug).fileLinks, {
        ids: [crypto.randomUUID()],
      })

    expect(response.status).toBe(403)
  })
})
