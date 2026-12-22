import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { membersResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@members-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, addMember, roleOf, deleteTestData } =
  createIntegrationHelpers(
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

describe('members on PostgreSQL', () => {
  test('lists the members by role, then by joining date, with public fields only', async () => {
    const team = await createTeam()
    const firstGuest = await addMember(team, GUEST)
    const firstMember = await addMember(team, MEMBER)
    const admin = await addMember(team, ADMIN)
    const secondMember = await addMember(team, MEMBER)

    const response = await api
      .as(firstGuest)
      .get(API_ROUTES.workspace(team.slug).members())

    const { members } = membersResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(members.map(({ userId }) => userId)).toEqual([
      team.owner.id,
      admin.id,
      firstMember.id,
      secondMember.id,
      firstGuest.id,
    ])
    expect(members.map(({ role }) => role)).toEqual([
      OWNER,
      ADMIN,
      MEMBER,
      MEMBER,
      GUEST,
    ])
    expect(Object.keys(response.body.members[0]).sort()).toEqual([
      'avatarUrl',
      'email',
      'joinedAt',
      'name',
      'role',
      'userId',
    ])
    expect(response.text).not.toContain('passwordHash')
  })

  test('answers a user outside the workspace 404 on every route', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const stranger = await registerUser()

    const list = await api
      .as(stranger)
      .get(API_ROUTES.workspace(team.slug).members())
    const change = await api
      .as(stranger)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: GUEST })
    const remove = await api
      .as(stranger)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))
    const leave = await api
      .as(stranger)
      .delete(API_ROUTES.workspace(team.slug).members('me'))

    expect([list.status, change.status, remove.status, leave.status]).toEqual([
      404, 404, 404, 404,
    ])
    expect(list.text).not.toContain(team.id)
    expect(await roleOf(team, member)).toBe(MEMBER)
  })

  test('answers 404 for a member of another workspace and leaves them alone', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const foreign = await addMember(other, MEMBER)

    const change = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(foreign.id), { role: GUEST })
    const remove = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(foreign.id))

    expect(change.status).toBe(404)
    expect(remove.status).toBe(404)
    expect(await roleOf(other, foreign)).toBe(MEMBER)
  })

  test('answers 404 to a removed member from then on and keeps their account', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))
    const after = await api.as(member).get(API_ROUTES.workspace(team.slug).members())
    const account = await prisma.db.user.findUnique({ where: { id: member.id } })

    expect(removeResponse.status).toBe(204)
    expect(after.status).toBe(404)
    expect(account).not.toBeNull()
  })

  test('lets the owner promote and demote, and the workspace keeps exactly one owner', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const promoted = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: ADMIN })
    const demoted = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: GUEST })
    const owner = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: OWNER })
    const owners = await prisma.db.membership.count({
      where: { workspaceId: team.id, role: OWNER },
    })

    expect(promoted.body.member).toMatchObject({ userId: member.id, role: ADMIN })
    expect(demoted.body.member).toMatchObject({ userId: member.id, role: GUEST })
    expect(owner.status).toBe(400)
    expect(await roleOf(team, member)).toBe(GUEST)
    expect(owners).toBe(1)
  })

  test('keeps an admin away from the owner and from another admin', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const otherAdmin = await addMember(team, ADMIN)

    const owner = await api
      .as(admin)
      .patch(API_ROUTES.workspace(team.slug).members(team.owner.id), {
        role: MEMBER,
      })
    const peer = await api
      .as(admin)
      .patch(API_ROUTES.workspace(team.slug).members(otherAdmin.id), {
        role: MEMBER,
      })
    const removePeer = await api
      .as(admin)
      .delete(API_ROUTES.workspace(team.slug).members(otherAdmin.id))
    const removeOwner = await api
      .as(admin)
      .delete(API_ROUTES.workspace(team.slug).members(team.owner.id))

    expect([
      owner.status,
      peer.status,
      removePeer.status,
      removeOwner.status,
    ]).toEqual([403, 403, 403, 403])
    expect(await roleOf(team, team.owner)).toBe(OWNER)
    expect(await roleOf(team, otherAdmin)).toBe(ADMIN)
  })

  test('lets an admin manage members and guests', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)

    const change = await api
      .as(admin)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: GUEST })
    const remove = await api
      .as(admin)
      .delete(API_ROUTES.workspace(team.slug).members(guest.id))

    expect(change.status).toBe(200)
    expect(remove.status).toBe(204)
    expect(await roleOf(team, member)).toBe(GUEST)
    expect(await roleOf(team, guest)).toBeUndefined()
  })

  test('keeps a member from changing roles or removing anybody', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)

    const change = await api
      .as(member)
      .patch(API_ROUTES.workspace(team.slug).members(guest.id), { role: MEMBER })
    const remove = await api
      .as(member)
      .delete(API_ROUTES.workspace(team.slug).members(guest.id))
    const self = await api
      .as(member)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: ADMIN })

    expect([change.status, remove.status, self.status]).toEqual([403, 403, 403])
    expect(await roleOf(team, guest)).toBe(GUEST)
    expect(await roleOf(team, member)).toBe(MEMBER)
  })

  test('lets a member leave and keeps the owner from leaving', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const left = await api
      .as(member)
      .delete(API_ROUTES.workspace(team.slug).members('me'))
    const ownerLeft = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members('me'))
    const ownerById = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(team.owner.id))

    expect(left.status).toBe(204)
    expect(await roleOf(team, member)).toBeUndefined()
    expect(ownerLeft.status).toBe(409)
    expect(errorCodeOf(ownerLeft)).toBe('OWNER_CANNOT_LEAVE')
    expect(ownerById.status).toBe(409)
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })

  test('does not list the workspace of a member who left', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    await api.as(member).delete(API_ROUTES.workspace(team.slug).members('me'))

    const listed = await api.as(member).get(API_ROUTES.workspaces)

    expect(listed.body.workspaces).toEqual([])
  })
})
