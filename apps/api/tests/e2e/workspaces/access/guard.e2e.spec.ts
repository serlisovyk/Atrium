import { Controller, Get } from '@nestjs/common'
import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { bearerOf } from '@tests/support/http/bearer'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const PROBE_PATH = '/api/v1/probe'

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

describe('WorkspaceMember', () => {
  test.each(ALL_ROLES)(
    'lets a %s of the workspace in with that role',
    async (role) => {
      const team = addWorkspace(TEAM_SLUG)
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${PROBE_PATH}/team`)

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ slug: TEAM_SLUG, role })
    },
  )

  test('answers 404 NOT_FOUND to a user who is not a member', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await getAs(STRANGER_ID, `${PROBE_PATH}/team`)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
  })

  test('answers a stranger and a missing workspace with the same body', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const foreign = await getAs(STRANGER_ID, `${PROBE_PATH}/team`)
    const missing = await getAs(STRANGER_ID, `${PROBE_PATH}/nothing-here`)

    expect(foreign.status).toBe(missing.status)
    expect(foreign.body).toEqual(missing.body)
  })

  test('answers 404 to a slug that is not a slug, without a query', async () => {
    const response = await getAs(ADA_ID, `${PROBE_PATH}/Not%20A%20Slug`)

    expect(response.status).toBe(404)
    expect(fakePrisma.membership.findFirst).not.toHaveBeenCalled()
  })

  test('answers 404 on a route without a slug', async () => {
    const response = await getAs(ADA_ID, PROBE_PATH)

    expect(response.status).toBe(404)
    expect(response.body).not.toHaveProperty('reached')
    expect(fakePrisma.membership.findFirst).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(`${PROBE_PATH}/team`)

    expect(response.status).toBe(401)
    expect(fakePrisma.membership.findFirst).not.toHaveBeenCalled()
  })

  test('looks the membership up by the user of the token and the slug', async () => {
    await getAs(ADA_ID, `${PROBE_PATH}/team`)

    expect(fakePrisma.membership.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: ADA_ID, workspace: { slug: TEAM_SLUG } },
      }),
    )
  })

  test.each(EDITING_ROLES)(
    'lets a %s into a route that asks for it',
    async (role) => {
      const team = addWorkspace(TEAM_SLUG)
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${PROBE_PATH}/team/admin`)

      expect(response.status).toBe(200)
    },
  )

  test.each(OTHER_ROLES)(
    'answers a %s on that route with 403 FORBIDDEN',
    async (role) => {
      const team = addWorkspace(TEAM_SLUG)
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${PROBE_PATH}/team/admin`)

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    },
  )

  test('answers a stranger on that route with 404, never 403', async () => {
    const team = addWorkspace(TEAM_SLUG)
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await getAs(STRANGER_ID, `${PROBE_PATH}/team/admin`)

    expect(response.status).toBe(404)
  })
})
