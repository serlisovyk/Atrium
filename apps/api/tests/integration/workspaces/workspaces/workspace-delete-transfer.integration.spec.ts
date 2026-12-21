import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, workspaceResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@workspace-delete-transfer-integration.test'

const NAME = 'Team'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, addMember, roleOf, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

function countOwners(team: Team) {
  return prisma.db.membership.count({ where: { workspaceId: team.id, role: OWNER } })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('delete a workspace on PostgreSQL', () => {
  test('removes the workspace and its memberships and keeps the accounts', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const response = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).root, { name: NAME })

    const workspace = await prisma.db.workspace.findUnique({
      where: { id: team.id },
    })
    const memberships = await prisma.db.membership.count({
      where: { workspaceId: team.id },
    })
    const accounts = await prisma.db.user.count({
      where: { id: { in: [team.owner.id, member.id] } },
    })

    expect(response.status).toBe(204)
    expect(workspace).toBeNull()
    expect(memberships).toBe(0)
    expect(accounts).toBe(2)
  })

  test('answers 404 to every former member and frees the slug', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).root, { name: NAME })

    const ownerOpen = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).root)
    const adminOpen = await api.as(admin).get(API_ROUTES.workspace(team.slug).root)
    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspaces, { name: NAME, slug: team.slug })

    expect([ownerOpen.status, adminOpen.status]).toEqual([404, 404])
    expect(createResponse.status).toBe(201)
  })

  test('forgets the last opened workspace of a member', async () => {
    const team = await createTeam()

    await api.as(team.owner).get(API_ROUTES.workspace(team.slug).root)
    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).root, { name: NAME })

    const user = await prisma.db.user.findUnique({ where: { id: team.owner.id } })

    expect(user?.lastWorkspaceId).toBeNull()
  })

  test('keeps the workspace when the name is wrong or the caller is not the owner', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const wrongName = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).root, { name: 'Other' })
    const asAdmin = await api
      .as(admin)
      .delete(API_ROUTES.workspace(team.slug).root, { name: NAME })

    const workspace = await prisma.db.workspace.findUnique({
      where: { id: team.id },
    })

    expect([wrongName.status, asAdmin.status]).toEqual([400, 403])
    expect(workspace).not.toBeNull()
  })

  test('answers a user outside the workspace 404 and deletes nothing', async () => {
    const team = await createTeam()
    const stranger = await registerUser()

    const response = await api
      .as(stranger)
      .delete(API_ROUTES.workspace(team.slug).root, { name: NAME })

    const workspace = await prisma.db.workspace.findUnique({
      where: { id: team.id },
    })

    expect(response.status).toBe(404)
    expect(workspace).not.toBeNull()
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })
})

describe('transfer a workspace on PostgreSQL', () => {
  test('makes the target the only owner and the former owner an admin', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: member.id })

    const { workspace } = workspaceResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(workspace.role).toBe(ADMIN)
    expect(await roleOf(team, member)).toBe(OWNER)
    expect(await roleOf(team, team.owner)).toBe(ADMIN)
    expect(await countOwners(team)).toBe(1)
  })

  test('lets the new owner act as the owner and the former owner leave', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: guest.id })

    const again = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: team.owner.id })
    const left = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members('me'))
    const ownerOpen = await api.as(guest).get(API_ROUTES.workspace(team.slug).root)

    expect(again.status).toBe(403)
    expect(left.status).toBe(204)
    expect(ownerOpen.body.workspace.role).toBe(OWNER)
    expect(await countOwners(team)).toBe(1)
  })

  test('answers 404 for a user who is not a member and changes nothing', async () => {
    const team = await createTeam()
    const stranger = await registerUser()
    const otherTeam = await createTeam()

    const nobody = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: stranger.id })
    const foreign = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: otherTeam.owner.id })

    expect([nobody.status, foreign.status]).toEqual([404, 404])
    expect(await roleOf(team, team.owner)).toBe(OWNER)
    expect(await roleOf(otherTeam, otherTeam.owner)).toBe(OWNER)
    expect(await countOwners(team)).toBe(1)
  })

  test('answers 400 for the owner themselves and 403 for an admin', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const toSelf = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: team.owner.id })
    const asAdmin = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: admin.id })

    expect([toSelf.status, asAdmin.status]).toEqual([400, 403])
    expect(await countOwners(team)).toBe(1)
    expect(await roleOf(team, admin)).toBe(ADMIN)
  })

  test('answers a user outside the workspace 404 and changes nothing', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const stranger = await registerUser()

    const response = await api
      .as(stranger)
      .post(API_ROUTES.workspace(team.slug).transfer, { userId: member.id })

    expect(response.status).toBe(404)
    expect(await roleOf(team, member)).toBe(MEMBER)
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })

  test('leaves exactly one owner when two transfers race', async () => {
    const team = await createTeam()
    const first = await addMember(team, ADMIN)
    const second = await addMember(team, MEMBER)

    const responses = await Promise.all([
      api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).transfer, { userId: first.id }),
      api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).transfer, { userId: second.id }),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 403])
    expect(await countOwners(team)).toBe(1)
  })
})
