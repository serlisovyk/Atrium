import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  workspaceResponseSchema,
  workspacesResponseSchema,
} from '@atrium/shared'
import { toSlugCandidate } from '@modules/workspaces/workspaces/workspaces.utils'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const ADA_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const GRACE_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const UKRAINIAN_NAME = 'Мій простір'

const UKRAINIAN_SLUG = 'mii-prostir'

const MAX_SLUG_ATTEMPTS = 100

let app: INestApplication
let api: ApiClient

function openLast(userId: string, workspaceId: string) {
  const user = db.users.find(({ id }) => id === userId)

  if (user) user.lastWorkspaceId = workspaceId
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  addUser('Ada', { id: ADA_ID })
  addUser('Grace', { id: GRACE_ID })
})

describe('workspaces without a valid token', () => {
  test.each([
    ['POST', () => api.anonymous.post(API_ROUTES.workspaces, { name: 'Team' })],
    ['GET', () => api.anonymous.get(API_ROUTES.workspaces)],
  ])('answers 401 to %s without a token', async (_method, call) => {
    const response = await call()

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
    expect(db.workspaces.length).toBe(0)
  })

  test('answers 401 to a token that is not ours', async () => {
    const response = await api.withToken('garbage').get(API_ROUTES.workspaces)

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/workspaces', () => {
  test('creates the workspace with a Latin slug and makes the caller its owner', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })

    const { workspace } = workspaceResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(workspace).toMatchObject({
      name: UKRAINIAN_NAME,
      slug: UKRAINIAN_SLUG,
      role: 'owner',
    })
    expect(db.memberships).toMatchObject([
      { userId: ADA_ID, workspaceId: workspace.id, role: 'owner' },
    ])
  })

  test('creates the workspace and the membership in one statement', async () => {
    await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'Team' })

    expect(fakePrisma.workspace.create).toHaveBeenCalledOnce()
  })

  test('trims the name', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: '  Team  ' })

    expect(response.body.workspace.name).toBe('Team')
  })

  test('uses the slug the client sent', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: 'Team', slug: 'our-team' })

    expect(response.status).toBe(201)
    expect(response.body.workspace.slug).toBe('our-team')
  })

  test('ignores an id and a role from the client', async () => {
    const response = await api.as(ADA_ID).post(API_ROUTES.workspaces, {
      name: 'Team',
      id: GRACE_ID,
      role: 'admin',
    })

    expect(response.body.workspace.id).not.toBe(GRACE_ID)
    expect(response.body.workspace.role).toBe('owner')
    expect(db.memberships[0]?.role).toBe('owner')
  })

  test('appends -2 and -3 to a slug built from a name that repeats', async () => {
    const first = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })
    const second = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })
    const third = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })

    expect(first.body.workspace.slug).toBe(UKRAINIAN_SLUG)
    expect(second.status).toBe(201)
    expect(second.body.workspace.slug).toBe(`${UKRAINIAN_SLUG}-2`)
    expect(third.body.workspace.slug).toBe(`${UKRAINIAN_SLUG}-3`)
  })

  test('appends a suffix when another user holds the slug', async () => {
    await api.as(GRACE_ID).post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })

    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })

    expect(response.status).toBe(201)
    expect(response.body.workspace.slug).toBe(`${UKRAINIAN_SLUG}-2`)
  })

  test('falls back to "workspace" for a name without letters and numbers', async () => {
    const first = await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: '!!!' })
    const second = await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: '😀' })

    expect(first.body.workspace.slug).toBe('workspace')
    expect(second.body.workspace.slug).toBe('workspace-2')
  })

  test('answers 500 without the cause when the database fails', async () => {
    fakePrisma.workspace.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: 'Team' })

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
    expect(db.workspaces).toHaveLength(0)
  })

  test('answers 409 SLUG_TAKEN for a slug the client sent that is taken', async () => {
    await api
      .as(GRACE_ID)
      .post(API_ROUTES.workspaces, { name: 'Team', slug: 'our-team' })

    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: 'Other', slug: 'our-team' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(db.workspaces.length).toBe(1)
    expect(db.memberships).toHaveLength(1)
  })

  test('answers 409 for a slug the client sent that equals a built one', async () => {
    await api.as(GRACE_ID).post(API_ROUTES.workspaces, { name: UKRAINIAN_NAME })

    const response = await api.as(ADA_ID).post(API_ROUTES.workspaces, {
      name: 'Other',
      slug: UKRAINIAN_SLUG,
    })

    expect(response.status).toBe(409)
  })

  test('answers 409 when every suffix of a built slug is taken', async () => {
    for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt += 1) {
      addWorkspace(toSlugCandidate(TEAM_SLUG, attempt))
    }

    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces, { name: 'Team' })

    expect(response.status).toBe(409)
    expect(response.body.error.details).toEqual({ slug: 'SLUG_TAKEN' })
  })

  test.each([
    ['no name', {}, { name: 'REQUIRED' }],
    ['an empty name', { name: '' }, { name: 'REQUIRED' }],
    ['a name of only spaces', { name: '   ' }, { name: 'REQUIRED' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }, { name: 'TOO_LONG' }],
    ['a name that is not text', { name: 7 }, { name: 'REQUIRED' }],
    [
      'a slug with an upper case letter',
      { name: 'Team', slug: 'Our-Team' },
      { slug: 'INVALID' },
    ],
    [
      'a slug with a leading hyphen',
      { name: 'Team', slug: '-team' },
      { slug: 'INVALID' },
    ],
    [
      'a slug with a Cyrillic letter',
      { name: 'Team', slug: 'мій-простір' },
      { slug: 'INVALID' },
    ],
    ['a slug of 2 characters', { name: 'Team', slug: 'ab' }, { slug: 'TOO_SHORT' }],
    [
      'a slug of 49 characters',
      { name: 'Team', slug: 'a'.repeat(49) },
      { slug: 'TOO_LONG' },
    ],
  ])('answers 400 for %s', async (_label, body, details) => {
    const response = await api.as(ADA_ID).post(API_ROUTES.workspaces, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(db.workspaces.length).toBe(0)
  })

  test('answers 400 for a body that is not JSON', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.workspaces)
      .set('Content-Type', 'application/json')
      .send('{"name":')

    expect(response.status).toBe(400)
  })
})

describe('GET /api/v1/workspaces', () => {
  test('answers an empty list for a user without workspaces', async () => {
    const response = await api.as(ADA_ID).get(API_ROUTES.workspaces)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaces: [], lastWorkspaceSlug: null })
  })

  test('answers the slug of the last opened workspace of the caller', async () => {
    await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'First' })
    const { workspace } = (
      await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'Second' })
    ).body
    openLast(ADA_ID, workspace.id)

    const response = await api.as(ADA_ID).get(API_ROUTES.workspaces)

    expect(response.body.lastWorkspaceSlug).toBe('second')
  })

  test('answers null when the caller is no longer a member of the last opened one', async () => {
    const { workspace } = (
      await api.as(GRACE_ID).post(API_ROUTES.workspaces, { name: 'Grace team' })
    ).body
    openLast(ADA_ID, workspace.id)

    const response = await api.as(ADA_ID).get(API_ROUTES.workspaces)

    expect(response.body.lastWorkspaceSlug).toBeNull()
    expect(response.text).not.toContain('grace-team')
  })

  test('lists the workspaces of the caller with the role of the caller', async () => {
    await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'First' })
    await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'Second' })

    const response = await api.as(ADA_ID).get(API_ROUTES.workspaces)

    const { workspaces } = workspacesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(workspaces.map(({ slug, role }) => [slug, role])).toEqual([
      ['first', 'owner'],
      ['second', 'owner'],
    ])
  })

  test('lists a workspace the caller joined with the role the caller has there', async () => {
    const { workspace } = (
      await api.as(GRACE_ID).post(API_ROUTES.workspaces, { name: 'Grace team' })
    ).body
    join(ADA_ID, workspace.id, 'guest')

    const ada = await api.as(ADA_ID).get(API_ROUTES.workspaces)
    const grace = await api.as(GRACE_ID).get(API_ROUTES.workspaces)

    expect(ada.body.workspaces).toHaveLength(1)
    expect(ada.body.workspaces[0]).toMatchObject({ id: workspace.id, role: 'guest' })
    expect(grace.body.workspaces[0]).toMatchObject({
      id: workspace.id,
      role: 'owner',
    })
  })

  test('does not list the workspaces of another user', async () => {
    await api.as(GRACE_ID).post(API_ROUTES.workspaces, { name: 'Grace team' })
    await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'Ada team' })

    const response = await api.as(ADA_ID).get(API_ROUTES.workspaces)

    expect(response.body.workspaces).toHaveLength(1)
    expect(response.body.workspaces[0].slug).toBe('ada-team')
    expect(response.text).not.toContain('Grace team')
    expect(response.text).not.toContain(GRACE_ID)
  })

  test('filters the query by the user of the token', async () => {
    await api.as(ADA_ID).get(API_ROUTES.workspaces)

    expect(fakePrisma.membership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: ADA_ID } }),
    )
  })

  test('answers only the public fields of a workspace', async () => {
    await api.as(ADA_ID).post(API_ROUTES.workspaces, { name: 'Team' })

    const response = await api.as(ADA_ID).get(API_ROUTES.workspaces)

    expect(Object.keys(response.body.workspaces[0]).sort()).toEqual([
      'createdAt',
      'iconUrl',
      'id',
      'name',
      'role',
      'slug',
    ])
  })
})
