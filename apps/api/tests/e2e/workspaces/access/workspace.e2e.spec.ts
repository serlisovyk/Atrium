import { Controller, Get } from '@nestjs/common'
import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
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
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { bearerOf } from '@tests/support/http/bearer'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'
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
let jwtService: JwtService
let server: App

async function getAs(userId: string, path: string) {
  return request(server)
    .get(path)
    .set('Authorization', await bearerOf(jwtService, userId))
}

async function patchAs(userId: string, slug: string, body: object) {
  return request(server)
    .patch(`${WORKSPACES_PATH}/${slug}`)
    .set('Authorization', await bearerOf(jwtService, userId))
    .send(body)
}

function workspaceOf(id: string) {
  return db.workspaces.find((workspace) => workspace.id === id)
}

function lastOpenedOf(userId: string) {
  return db.users.find(({ id }) => id === userId)?.lastWorkspaceId
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp({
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
      const team = addWorkspace('team', 'Our team')
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)

      const { workspace } = workspaceResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(workspace).toMatchObject({
        id: team.id,
        name: 'Our team',
        slug: 'team',
        role,
      })
    },
  )

  test('answers only the public fields of a workspace', async () => {
    const team = addWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.MEMBER)

    const response = await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)

    expect(Object.keys(response.body.workspace).sort()).toEqual([
      'createdAt',
      'id',
      'name',
      'role',
      'slug',
    ])
  })

  test('remembers the workspace as the last opened one of the caller', async () => {
    const team = addWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.MEMBER)

    await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)

    expect(lastOpenedOf(ADA_ID)).toBe(team.id)
    expect(fakePrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: ADA_ID },
        data: { lastWorkspaceId: team.id },
      }),
    )
  })

  test('answers 404 to a user who is not a member and remembers nothing', async () => {
    const team = addWorkspace('team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await getAs(STRANGER_ID, `${WORKSPACES_PATH}/team`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain(team.id)
    expect(db.users.filter(({ lastWorkspaceId }) => lastWorkspaceId)).toEqual([])
  })

  test('answers 404 to a slug that does not exist', async () => {
    const response = await getAs(ADA_ID, `${WORKSPACES_PATH}/nothing-here`)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(`${WORKSPACES_PATH}/team`)

    expect(response.status).toBe(401)
  })
})

describe('PATCH /api/v1/workspaces/:slug', () => {
  test.each(EDITING_ROLES)('lets a %s rename the workspace', async (role) => {
    const team = addWorkspace('team', 'Team')
    join(ADA_ID, team.id, role)

    const response = await patchAs(ADA_ID, 'team', { name: '  New name  ' })

    const { workspace } = workspaceResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(workspace).toMatchObject({
      id: team.id,
      name: 'New name',
      slug: 'team',
      role,
    })
    expect(db.workspaces.find(({ id }) => id === team.id)?.name).toBe('New name')
  })

  test('answers 500 without the cause when the database fails on a rename and on a slug change', async () => {
    const team = addWorkspace('team', 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    for (const body of [{ name: 'New name' }, { slug: 'new-team' }]) {
      fakePrisma.workspace.update.mockRejectedValueOnce(new Error('connection lost'))

      const response = await patchAs(ADA_ID, 'team', body)

      expect(response.status).toBe(500)
      expect(response.body.error.code).toBe('INTERNAL')
      expect(response.text).not.toContain('connection lost')
    }

    expect(workspaceOf(team.id)).toMatchObject({ name: 'Team', slug: 'team' })
  })

  test('changes the slug and answers 404 on the old one', async () => {
    const team = addWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', { slug: 'new-team' })
    const oldSlug = await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)
    const newSlug = await getAs(ADA_ID, `${WORKSPACES_PATH}/new-team`)

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe('new-team')
    expect(oldSlug.status).toBe(404)
    expect(newSlug.status).toBe(200)
  })

  test('changes the name and the slug together', async () => {
    const team = addWorkspace('team', 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.ADMIN)

    const response = await patchAs(ADA_ID, 'team', { name: 'Crew', slug: 'crew' })

    expect(response.body.workspace).toMatchObject({ name: 'Crew', slug: 'crew' })
  })

  test('does not remember the workspace as the last opened one', async () => {
    const team = addWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    await patchAs(ADA_ID, 'team', { name: 'Crew' })

    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test.each(OTHER_ROLES)(
    'answers a %s with 403 FORBIDDEN and changes nothing',
    async (role) => {
      const team = addWorkspace('team', 'Team')
      join(ADA_ID, team.id, role)

      const response = await patchAs(ADA_ID, 'team', {
        name: 'Hijacked',
        slug: 'hijacked',
      })

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
      expect(workspaceOf(team.id)).toMatchObject({
        name: 'Team',
        slug: 'team',
      })
      expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
    },
  )

  test('answers a user who is not a member with 404 and changes nothing', async () => {
    const team = addWorkspace('team', 'Team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(STRANGER_ID, 'team', { name: 'Hijacked' })

    expect(response.status).toBe(404)
    expect(workspaceOf(team.id)?.name).toBe('Team')
    expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
  })

  test('answers 409 SLUG_TAKEN to the slug of another workspace and changes nothing', async () => {
    const team = addWorkspace('team', 'Team')
    addWorkspace('crew')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', { name: 'Renamed', slug: 'crew' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(workspaceOf(team.id)).toMatchObject({
      name: 'Team',
      slug: 'team',
    })
  })

  test('accepts the current slug of the workspace', async () => {
    const team = addWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', { slug: 'team' })

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe('team')
  })

  test('updates the workspace the guard found, never an id from the body', async () => {
    const team = addWorkspace('team')
    const other = addWorkspace('other')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    await patchAs(ADA_ID, 'team', { name: 'Crew', id: other.id, role: 'guest' })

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
    const team = addWorkspace('team', 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await request(server)
      .patch(`${WORKSPACES_PATH}/team`)
      .send({ name: 'X' })

    expect(response.status).toBe(401)
  })
})
