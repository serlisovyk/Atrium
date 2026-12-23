import type { INestApplication } from '@nestjs/common'
import { hash } from 'argon2'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  ERROR_CODE,
  ownedWorkspacesDetailsSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { SESSION_BUS_EVENT, WORKSPACE_BUS_EVENT } from '@shared/constants'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { NEW_PASSWORD, PASSWORD } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import { fakeRedis } from '@tests/support/fakes/fake-redis'
import { toForeignKeyError } from '@tests/support/fakes/prisma-errors'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { CLEARED_COOKIE_PATTERN } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

let app: INestApplication
let api: ApiClient
let passwordHash: string

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
  passwordHash = await hash(PASSWORD)
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

function addPerson(name = 'Ada') {
  return addUser(name, { passwordHash })
}

function addOwned(userId: string, slug: string) {
  const workspace = addWorkspace(slug, `The ${slug}`)

  join(userId, workspace.id, WORKSPACE_ROLE.OWNER)

  return workspace
}

function deleteAs(userId: string, currentPassword = PASSWORD) {
  return api.as(userId).delete(API_ROUTES.account.root, { currentPassword })
}

describe('DELETE /api/v1/account', () => {
  test('deletes the user, their sole workspaces and their memberships', async () => {
    const user = addPerson()
    const other = addUser('Olga')
    const sole = addOwned(user.id, 'sole')
    const team = addOwned(other.id, 'team')

    join(user.id, team.id, WORKSPACE_ROLE.MEMBER)

    const bus = spyOnBus(app)

    const response = await deleteAs(user.id)

    expect(response.status).toBe(204)
    expect(response.headers['set-cookie']?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
    expect(db.users.map(({ id }) => id)).toEqual([other.id])
    expect(db.workspaces.map(({ id }) => id)).toEqual([team.id])
    expect(db.memberships.map(({ userId }) => userId)).toEqual([other.id])
    await vi.waitFor(() => {
      expect(bus.sent(WORKSPACE_BUS_EVENT.DELETED)).toMatchObject([
        { workspaceId: sole.id },
      ])
    })
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: user.id }])
  })

  test('refuses an access token issued before the deletion', async () => {
    const user = addPerson()
    const caller = api.as(user.id)

    await deleteAs(user.id)

    const response = await caller.get(API_ROUTES.workspaces)

    expect(response.status).toBe(401)
  })

  test('lets the token through while Redis is down', async () => {
    const user = addPerson()
    const caller = api.as(user.id)

    await deleteAs(user.id)
    fakeRedis.failWith(new Error('Redis is down'))

    const response = await caller.get(API_ROUTES.workspaces)

    fakeRedis.failWith(null)

    expect(response.status).toBe(200)
  })

  test('refuses an owner of a workspace with other members', async () => {
    const user = addPerson()
    const other = addUser('Olga')
    const shared = addOwned(user.id, 'shared')

    addOwned(user.id, 'sole')
    join(other.id, shared.id, WORKSPACE_ROLE.MEMBER)

    const response = await deleteAs(user.id)

    const details = ownedWorkspacesDetailsSchema.parse(response.body.error.details)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.OWNS_WORKSPACES)
    expect(details.workspaces).toEqual([{ slug: 'shared', name: 'The shared' }])
    expect(db.workspaces).toHaveLength(2)
    expect(db.users).toHaveLength(2)
  })

  test('refuses a wrong password', async () => {
    const user = addPerson()

    const response = await deleteAs(user.id, NEW_PASSWORD)

    expect(response.status).toBe(400)
    expect(db.users).toHaveLength(1)
  })

  test('refuses a server admin', async () => {
    const admin = await createTestApp({ adminEmails: ['ada@example.com'] })
    const user = addPerson()

    const response = await admin.api
      .as(user.id)
      .delete(API_ROUTES.account.root, { currentPassword: PASSWORD })

    await admin.app.close()

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.CANNOT_DELETE_SERVER_ADMIN)
    expect(db.users).toHaveLength(1)
  })

  test('answers 401 for a user that is already gone', async () => {
    const user = addPerson()

    db.users.length = 0

    const response = await deleteAs(user.id)

    expect(response.status).toBe(401)
  })

  test('answers a login of an account deleted meanwhile like wrong credentials', async () => {
    const user = addPerson()

    fakePrisma.refreshToken.create.mockRejectedValueOnce(toForeignKeyError())

    const response = await api.anonymous.post(API_ROUTES.auth.login, {
      email: user.email,
      password: PASSWORD,
    })

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.INVALID_CREDENTIALS)
  })

  test('limits the attempts', async () => {
    const user = addPerson()

    const statuses: number[] = []

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await deleteAs(user.id, NEW_PASSWORD)

      statuses.push(response.status)
    }

    expect(statuses).toEqual([400, 400, 400, 400, 400, 429])
  })
})
