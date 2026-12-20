import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { membersResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@members-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

function membersPath(team: Team, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/members${suffix}`
}

function listAs({ token }: Session, team: Team) {
  return request(server)
    .get(membersPath(team))
    .set('Authorization', `Bearer ${token}`)
}

function changeAs({ token }: Session, team: Team, userId: string, role: string) {
  return request(server)
    .patch(membersPath(team, `/${userId}`))
    .set('Authorization', `Bearer ${token}`)
    .send({ role })
}

function removeAs({ token }: Session, team: Team, userId: string) {
  return request(server)
    .delete(membersPath(team, `/${userId}`))
    .set('Authorization', `Bearer ${token}`)
}

function leaveAs({ token }: Session, team: Team) {
  return request(server)
    .delete(membersPath(team, '/me'))
    .set('Authorization', `Bearer ${token}`)
}

async function roleOf(team: Team, { id }: Session) {
  const membership = await prisma.db.membership.findFirst({
    where: { userId: id, workspaceId: team.id },
  })

  return membership?.role
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

    const response = await listAs(firstGuest, team)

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
    expect(Object.keys(response.body.members[0] as object).sort()).toEqual([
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

    const list = await listAs(stranger, team)
    const change = await changeAs(stranger, team, member.id, GUEST)
    const remove = await removeAs(stranger, team, member.id)
    const leave = await leaveAs(stranger, team)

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

    const change = await changeAs(team.owner, team, foreign.id, GUEST)
    const remove = await removeAs(team.owner, team, foreign.id)

    expect(change.status).toBe(404)
    expect(remove.status).toBe(404)
    expect(await roleOf(other, foreign)).toBe(MEMBER)
  })

  test('answers 404 to a removed member from then on and keeps their account', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const removed = await removeAs(team.owner, team, member.id)
    const after = await listAs(member, team)
    const account = await prisma.db.user.findUnique({ where: { id: member.id } })

    expect(removed.status).toBe(204)
    expect(after.status).toBe(404)
    expect(account).not.toBeNull()
  })

  test('lets the owner promote and demote, and the workspace keeps exactly one owner', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const promoted = await changeAs(team.owner, team, member.id, ADMIN)
    const demoted = await changeAs(team.owner, team, member.id, GUEST)
    const owner = await changeAs(team.owner, team, member.id, OWNER)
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

    const owner = await changeAs(admin, team, team.owner.id, MEMBER)
    const peer = await changeAs(admin, team, otherAdmin.id, MEMBER)
    const removePeer = await removeAs(admin, team, otherAdmin.id)
    const removeOwner = await removeAs(admin, team, team.owner.id)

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

    const change = await changeAs(admin, team, member.id, GUEST)
    const remove = await removeAs(admin, team, guest.id)

    expect(change.status).toBe(200)
    expect(remove.status).toBe(204)
    expect(await roleOf(team, member)).toBe(GUEST)
    expect(await roleOf(team, guest)).toBeUndefined()
  })

  test('keeps a member from changing roles or removing anybody', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)

    const change = await changeAs(member, team, guest.id, MEMBER)
    const remove = await removeAs(member, team, guest.id)
    const self = await changeAs(member, team, member.id, ADMIN)

    expect([change.status, remove.status, self.status]).toEqual([403, 403, 403])
    expect(await roleOf(team, guest)).toBe(GUEST)
    expect(await roleOf(team, member)).toBe(MEMBER)
  })

  test('lets a member leave and keeps the owner from leaving', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const left = await leaveAs(member, team)
    const ownerLeft = await leaveAs(team.owner, team)
    const ownerById = await removeAs(team.owner, team, team.owner.id)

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

    await leaveAs(member, team)

    const listed = await request(server)
      .get(WORKSPACES_PATH)
      .set('Authorization', `Bearer ${member.token}`)

    expect(listed.body.workspaces).toEqual([])
  })
})
