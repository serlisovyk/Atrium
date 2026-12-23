import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  createInviteResponseSchema,
  ERROR_CODE,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { refreshWith } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addMembership,
  deleteAccount,
  registerAccount,
} from '@tests/support/integration/account-deletion'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  holdTransaction,
  pauseAtAuditLog,
  waitForBlockedQueries,
} from '@tests/support/integration/locks'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@account-delete-races-integration.test'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const {
  uniqueEmail,
  logIn,
  registerUser,
  createWorkspace,
  createTeam,
  addMember,
  roleOf,
  deleteTestData,
} = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

async function accountWithWorkspace() {
  const account = await registerAccount(api, uniqueEmail())
  const workspace = await createWorkspace(account, 'Sole')

  return { account, team: { ...workspace, owner: account } }
}

async function send<Response>(request: PromiseLike<Response>) {
  return await request
}

function startDeletion(account: Session) {
  return deleteAccount(api, account)
}

async function createLink(team: Team) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })

  return createInviteResponseSchema.parse(response.body).token
}

function findUser({ id }: Session) {
  return prisma.db.user.findUnique({ where: { id } })
}

function findWorkspace({ id }: Team) {
  return prisma.db.workspace.findUnique({ where: { id } })
}

async function promote(team: Team, person: Session) {
  await prisma.db.membership.updateMany({
    where: { workspaceId: team.id, userId: team.owner.id },
    data: { role: ADMIN },
  })
  await prisma.db.membership.updateMany({
    where: { workspaceId: team.id, userId: person.id },
    data: { role: OWNER },
  })
}

describe('races of an account deletion on PostgreSQL', () => {
  test('refuses a login that arrives during the deletion', async () => {
    const account = await registerAccount(api, uniqueEmail())
    const release = await pauseAtAuditLog(prisma)
    const deletion = startDeletion(account)

    await waitForBlockedQueries(prisma)

    const login = send(logIn(account.email))

    await waitForBlockedQueries(prisma, 2)
    await release()

    const [deleted, refused] = await Promise.all([deletion, login])

    expect(deleted.status).toBe(204)
    expect(refused.status).toBe(401)
    expect(errorCodeOf(refused)).toBe(ERROR_CODE.INVALID_CREDENTIALS)
  })

  test('refuses a refresh that arrives during the deletion', async () => {
    const account = await registerAccount(api, uniqueEmail())
    const release = await pauseAtAuditLog(prisma)
    const deletion = startDeletion(account)

    await waitForBlockedQueries(prisma)

    const refresh = send(refreshWith(api, account.refreshToken))

    await waitForBlockedQueries(prisma, 2)
    await release()

    const [deleted, refused] = await Promise.all([deletion, refresh])

    expect(deleted.status).toBe(204)
    expect(refused.status).toBe(401)
  })

  test('answers a join of a workspace of one that is being deleted as a dead link', async () => {
    const { account, team } = await accountWithWorkspace()
    const token = await createLink(team)
    const person = await registerUser()
    const release = await pauseAtAuditLog(prisma)
    const deletion = startDeletion(account)

    await waitForBlockedQueries(prisma)

    const join = send(api.as(person).post(API_ROUTES.invites.accept(token)))

    await waitForBlockedQueries(prisma, 2)
    await release()

    const [deleted, refused] = await Promise.all([deletion, join])

    expect(deleted.status).toBe(204)
    expect(refused.status).toBe(404)
    expect(await findWorkspace(team)).toBeNull()
  })

  test('keeps a workspace that somebody joins before the deletion locks it', async () => {
    const { account, team } = await accountWithWorkspace()
    const person = await registerUser()
    const release = await holdTransaction(prisma, () =>
      addMembership(prisma, team, person.id),
    )
    const deletion = startDeletion(account)

    await waitForBlockedQueries(prisma)
    await release()

    const refused = await deletion

    expect(refused.status).toBe(409)
    expect(errorCodeOf(refused)).toBe(ERROR_CODE.OWNS_WORKSPACES)
    expect(await findWorkspace(team)).not.toBeNull()
  })

  test('refuses the deletion of a person who becomes the owner at that moment', async () => {
    const team = await createTeam()
    const account = await registerAccount(api, uniqueEmail())

    await addMembership(prisma, team, account.id)

    const release = await holdTransaction(prisma, () => promote(team, account))
    const deletion = startDeletion(account)

    await waitForBlockedQueries(prisma)
    await release()

    const refused = await deletion

    expect(refused.status).toBe(409)
    expect(await roleOf(team, account)).toBe(OWNER)
  })

  test('refuses a transfer to a person who is being deleted', async () => {
    const team = await createTeam()
    const account = await registerAccount(api, uniqueEmail())

    await addMembership(prisma, team, account.id)

    const release = await pauseAtAuditLog(prisma)
    const deletion = startDeletion(account)

    await waitForBlockedQueries(prisma)

    const transfer = send(
      api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).transfer, { userId: account.id }),
    )

    await waitForBlockedQueries(prisma, 2)
    await release()

    const [deleted, refused] = await Promise.all([deletion, transfer])

    expect(deleted.status).toBe(204)
    expect(refused.status).toBe(404)
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })

  test('deletes an account once when asked twice at once', async () => {
    const account = await registerAccount(api, uniqueEmail())
    const release = await pauseAtAuditLog(prisma)
    const first = startDeletion(account)

    await waitForBlockedQueries(prisma)

    const second = startDeletion(account)

    await waitForBlockedQueries(prisma, 2)
    await release()

    const responses = await Promise.all([first, second])

    expect(responses.map(({ status }) => status)).toEqual([204, 401])
    expect(await findUser(account)).toBeNull()
  })

  test('does not leave a workspace of another owner without one', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const responses = await Promise.all([
      startDeletion(team.owner),
      startDeletion(admin),
    ])

    expect(responses.map(({ status }) => status)).toEqual([409, 204])
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })
})
