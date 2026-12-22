import { Controller, Get } from '@nestjs/common'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  WORKSPACE_ROLE,
  workspaceResponseSchema,
} from '@atrium/shared'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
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

const STRANGER_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

const ALL_ROLES = Object.values(WORKSPACE_ROLE)

const EDITING_ROLES = [WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN]

const OTHER_ROLES = [WORKSPACE_ROLE.MEMBER, WORKSPACE_ROLE.GUEST]

@Controller('probe')
class ProbeController {
  @WorkspaceMember()
  @Get(':slug')
  anyRole(@CurrentWorkspace() { workspace, role }: WorkspaceContext) {
    return { slug: workspace.slug, role }
  }

  @WorkspaceMember(WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN)
  @Get(':slug/admin')
  adminOnly(@CurrentWorkspace() { workspace }: WorkspaceContext) {
    return { slug: workspace.slug }
  }

  @WorkspaceMember()
  @Get()
  withoutSlug() {
    return { reached: true }
  }
}

let app: INestApplication
let api: ApiClient

function workspaceOf(id: string) {
  return db.workspaces.find((workspace) => workspace.id === id)
}

function lastOpenedOf(userId: string) {
  return db.users.find(({ id }) => id === userId)?.lastWorkspaceId
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp({
    controllers: [ProbeController],
  }))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  addUser('Ada', { id: ADA_ID })
  addUser('Grace', { id: GRACE_ID })
  addUser('Stranger', { id: STRANGER_ID })
})

describe('GET /api/v1/workspaces/:slug', () => {
  test.each(ALL_ROLES)(
    'opens the workspace for a %s with their role',
    async (role) => {
      const team = addWorkspace(TEAM_SLUG, 'Our team')
      join(ADA_ID, team.id, role)

      const response = await api.as(ADA_ID).get(API_ROUTES.workspace().root)

      const { workspace } = workspaceResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(workspace).toMatchObject({
        id: team.id,
        name: 'Our team',
        slug: TEAM_SLUG,
        role,
      })
    },
  )

  test('answers only the public fields of a workspace', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(ADA_ID, team.id, WORKSPACE_ROLE.MEMBER)

    const response = await api.as(ADA_ID).get(API_ROUTES.workspace().root)

    expect(Object.keys(response.body.workspace).sort()).toEqual([
      'createdAt',
      'iconUrl',
      'id',
      'name',
      'role',
      'slug',
    ])
  })

  test('remembers the workspace as the last opened one of the caller', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(ADA_ID, team.id, WORKSPACE_ROLE.MEMBER)

    await api.as(ADA_ID).get(API_ROUTES.workspace().root)

    expect(lastOpenedOf(ADA_ID)).toBe(team.id)
    expect(fakePrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: ADA_ID },
        data: { lastWorkspaceId: team.id },
      }),
    )
  })

  test('answers 404 to a user who is not a member and remembers nothing', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await api.as(STRANGER_ID).get(API_ROUTES.workspace().root)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain(team.id)
    expect(db.users.filter(({ lastWorkspaceId }) => lastWorkspaceId)).toEqual([])
  })

  test('answers 404 to a slug that does not exist', async () => {
    const response = await api
      .as(ADA_ID)
      .get(API_ROUTES.workspace('nothing-here').root)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.workspace().root)

    expect(response.status).toBe(401)
  })
})

describe('PATCH /api/v1/workspaces/:slug', () => {
  test.each(EDITING_ROLES)('lets a %s rename the workspace', async (role) => {
    const team = addWorkspace(TEAM_SLUG, 'Team')
    join(ADA_ID, team.id, role)

    const response = await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, { name: '  New name  ' })

    const { workspace } = workspaceResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(workspace).toMatchObject({
      id: team.id,
      name: 'New name',
      slug: TEAM_SLUG,
      role,
    })
    expect(db.workspaces.find(({ id }) => id === team.id)?.name).toBe('New name')
  })

  test('answers 500 without the cause when the database fails on a rename and on a slug change', async () => {
    const team = addWorkspace(TEAM_SLUG, 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    for (const body of [{ name: 'New name' }, { slug: 'new-team' }]) {
      fakePrisma.workspace.update.mockRejectedValueOnce(new Error('connection lost'))

      const response = await api
        .as(ADA_ID)
        .patch(API_ROUTES.workspace(TEAM_SLUG).root, body)

      expect(response.status).toBe(500)
      expect(errorCodeOf(response)).toBe('INTERNAL')
      expect(response.text).not.toContain('connection lost')
    }

    expect(workspaceOf(team.id)).toMatchObject({ name: 'Team', slug: TEAM_SLUG })
  })

  test('changes the slug and answers 404 on the old one', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, { slug: 'new-team' })
    const oldSlug = await api.as(ADA_ID).get(API_ROUTES.workspace().root)
    const newSlug = await api.as(ADA_ID).get(API_ROUTES.workspace('new-team').root)

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe('new-team')
    expect(oldSlug.status).toBe(404)
    expect(newSlug.status).toBe(200)
  })

  test('changes the name and the slug together', async () => {
    const team = addWorkspace(TEAM_SLUG, 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.ADMIN)

    const response = await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, { name: 'Crew', slug: 'crew' })

    expect(response.body.workspace).toMatchObject({ name: 'Crew', slug: 'crew' })
  })

  test('does not remember the workspace as the last opened one', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, { name: 'Crew' })

    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test.each(OTHER_ROLES)(
    'answers a %s with 403 FORBIDDEN and changes nothing',
    async (role) => {
      const team = addWorkspace(TEAM_SLUG, 'Team')
      join(ADA_ID, team.id, role)

      const response = await api
        .as(ADA_ID)
        .patch(API_ROUTES.workspace(TEAM_SLUG).root, {
          name: 'Hijacked',
          slug: 'hijacked',
        })

      expect(response.status).toBe(403)
      expect(errorCodeOf(response)).toBe('FORBIDDEN')
      expect(workspaceOf(team.id)).toMatchObject({
        name: 'Team',
        slug: TEAM_SLUG,
      })
      expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
    },
  )

  test('answers a user who is not a member with 404 and changes nothing', async () => {
    const team = addWorkspace(TEAM_SLUG, 'Team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await api
      .as(STRANGER_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, { name: 'Hijacked' })

    expect(response.status).toBe(404)
    expect(workspaceOf(team.id)?.name).toBe('Team')
    expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
  })

  test('answers 409 SLUG_TAKEN to the slug of another workspace and changes nothing', async () => {
    const team = addWorkspace(TEAM_SLUG, 'Team')
    addWorkspace('crew')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, {
        name: 'Renamed',
        slug: 'crew',
      })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(workspaceOf(team.id)).toMatchObject({
      name: 'Team',
      slug: TEAM_SLUG,
    })
  })

  test('accepts the current slug of the workspace', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, { slug: TEAM_SLUG })

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe(TEAM_SLUG)
  })

  test('updates the workspace the guard found, never an id from the body', async () => {
    const team = addWorkspace(TEAM_SLUG)
    const other = addWorkspace('other')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    await api.as(ADA_ID).patch(API_ROUTES.workspace(TEAM_SLUG).root, {
      name: 'Crew',
      id: other.id,
      role: 'guest',
    })

    expect(fakePrisma.workspace.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: team.id }, data: { name: 'Crew' } }),
    )
    expect(workspaceOf(other.id)?.name).toBe('other')
  })

  test.each([
    ['an empty body', {}, undefined],
    ['an empty name', { name: '' }, { name: 'REQUIRED' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }, { name: 'TOO_LONG' }],
    ['a slug with an upper case letter', { slug: 'New-Team' }, { slug: 'INVALID' }],
    ['a slug of 2 characters', { slug: 'ab' }, { slug: 'TOO_SHORT' }],
    ['a slug of 49 characters', { slug: 'a'.repeat(49) }, { slug: 'TOO_LONG' }],
  ])('answers 400 for %s', async (_label, body, details) => {
    const team = addWorkspace(TEAM_SLUG, 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await api
      .as(ADA_ID)
      .patch(API_ROUTES.workspace(TEAM_SLUG).root, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.patch(API_ROUTES.workspace().root, {
      name: 'X',
    })

    expect(response.status).toBe(401)
  })
})
