import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, createFileUploadResponseSchema } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
  type TestApp,
} from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { PDF_BYTES, toDeclaredFile } from '@tests/support/domain/files'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { FAKE_STORAGE_URL } from '@tests/support/fakes/fake-storage'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { seedTeam } from '@tests/support/seed/workspaces'

const AVATAR = { purpose: 'avatar', name: 'me.png', size: 10, mime: 'image/png' }

const ICON = { ...AVATAR, purpose: 'workspace_icon' }

const ATTACHMENT = toDeclaredFile(PDF_BYTES, 'application/pdf')

const TEXT_IMAGE = { ...AVATAR, purpose: 'text_image' }

const TEMPORARY_KEY_PATTERN = /^tmp\/[\da-f-]{36}$/

let harness: TestApp
let team: ReturnType<typeof seedTeam>

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  team = seedTeam()
})

afterAll(() => harness.app.close())

function start(userId: string, path: string, body: object) {
  return harness.api.as(userId).post(path, body)
}

const teamFiles = API_ROUTES.workspace(TEAM_SLUG).files

describe('POST /api/v1/files', () => {
  test('makes a pending file under tmp/ and answers the form of the storage', async () => {
    const userId = team.users.guest.id

    const response = await start(userId, API_ROUTES.files.root, {
      ...AVATAR,
      name: '../../me.png',
    })

    expect(response.status).toBe(201)

    const { file, upload } = createFileUploadResponseSchema.parse(response.body)

    expect(file).toMatchObject({ purpose: 'avatar', status: 'pending', size: 10 })
    expect(upload.url).toBe(FAKE_STORAGE_URL)
    expect(upload.fields.key).toMatch(TEMPORARY_KEY_PATTERN)
    expect(db.files).toEqual([
      expect.objectContaining({
        id: file.id,
        uploadedById: userId,
        workspaceId: null,
        key: upload.fields.key,
        name: '../../me.png',
      }),
    ])
  })

  test.each([
    ['a purpose of a workspace', { purpose: 'attachment' }, 'purpose'],
    ['SVG', { mime: 'image/svg+xml' }, 'mime'],
    ['a file over 5 MiB', { size: 5 * 1024 * 1024 + 1 }, 'size'],
    ['an empty file', { size: 0 }, 'size'],
    ['no name', { name: '' }, 'name'],
  ])('answers 400 for %s', async (_, change, field) => {
    const response = await start(team.users.member.id, API_ROUTES.files.root, {
      ...AVATAR,
      ...change,
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toHaveProperty([
      field,
    ])
    expect(db.files).toEqual([])
  })

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.post(API_ROUTES.files.root, AVATAR)

    expect(response.status).toBe(401)
  })

  test('answers 429 after thirty starts in a minute', async () => {
    const userId = team.users.member.id

    await Promise.all(
      Array.from({ length: 30 }, () => start(userId, API_ROUTES.files.root, AVATAR)),
    )

    const response = await start(userId, API_ROUTES.files.root, AVATAR)

    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeDefined()
  })
})

describe('POST /api/v1/workspaces/:slug/files', () => {
  test.each([
    ['owner', ICON],
    ['admin', { ...ICON, purpose: 'project_icon' }],
    ['member', ATTACHMENT],
  ] as const)('lets the %s upload', async (role, body) => {
    const response = await start(team.users[role].id, teamFiles, body)

    expect(response.status).toBe(201)
    expect(db.files).toEqual([expect.objectContaining({ workspaceId: team.teamId })])
  })

  test.each([
    ['a member asking for a workspace icon', 'member', ICON],
    [
      'a member asking for a project icon',
      'member',
      { ...ICON, purpose: 'project_icon' },
    ],
    [
      'a guest asking for an icon of the workspace',
      'guest',
      { ...ICON, purpose: 'workspace_icon' },
    ],
    [
      'a guest asking for an icon of a project',
      'guest',
      { ...ICON, purpose: 'project_icon' },
    ],
  ] as const)('answers 403 to %s', async (_, role, body) => {
    const response = await start(team.users[role].id, teamFiles, body)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.files).toEqual([])
  })

  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'lets the %s upload a picture of a text',
    async (role) => {
      const response = await start(team.users[role].id, teamFiles, TEXT_IMAGE)

      expect(response.status).toBe(201)
      expect(db.files).toEqual([
        expect.objectContaining({
          workspaceId: team.teamId,
          purpose: 'text_image',
        }),
      ])
    },
  )

  test('starts the upload of an attachment for a guest', async () => {
    const response = await start(team.users.guest.id, teamFiles, ATTACHMENT)

    expect(response.status).toBe(201)
    expect(db.files).toEqual([
      expect.objectContaining({
        uploadedById: team.users.guest.id,
        workspaceId: team.teamId,
        purpose: 'attachment',
      }),
    ])
  })

  test('answers 404 to a stranger', async () => {
    const stranger = seedTeam('other').users.owner.id

    const response = await start(stranger, teamFiles, ATTACHMENT)

    expect(response.status).toBe(404)
    expect(db.files).toEqual([])
  })

  test('answers 400 for an avatar', async () => {
    const response = await start(team.users.owner.id, teamFiles, AVATAR)

    expect(response.status).toBe(400)
  })
})
