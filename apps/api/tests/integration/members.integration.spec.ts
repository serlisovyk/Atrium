import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  authResponseSchema,
  membersResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const REGISTER_PATH = '/api/v1/auth/register'

const WORKSPACES_PATH = '/api/v1/workspaces'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@members-integration.test'

interface Session {
  id: string
  token: string
}

interface Team {
  id: string
  slug: string
  owner: Session
}

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let prisma: PrismaService
let server: App

async function registerUser(): Promise<Session> {
  // A test registers more users than the rate limit of one client address allows.
  throttlerStorage.onApplicationShutdown()

  const response = await request(server)
    .post(REGISTER_PATH)
    .send({
      email: `${crypto.randomUUID()}${EMAIL_DOMAIN}`,
      name: 'Ada Lovelace',
      password: PASSWORD,
    })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { id: user.id, token: accessToken }
}

async function createTeam(): Promise<Team> {
  const owner = await registerUser()
  const slug = `team-${crypto.randomUUID().slice(0, 8)}`

  const response = await request(server)
    .post(WORKSPACES_PATH)
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ name: 'Team', slug })

  return { id: response.body.workspace.id as string, slug, owner }
}

async function addMember(team: Team, role: WorkspaceRole) {
  const session = await registerUser()

  await prisma.membership.create({
    data: { userId: session.id, workspaceId: team.id, role },
  })

  return session
}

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
  const membership = await prisma.membership.findFirst({
    where: { userId: id, workspaceId: team.id },
  })

  return membership?.role
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  prisma = app.get(PrismaService)
  server = app.getHttpServer()
})

afterAll(async () => {
  const memberships = await prisma.membership.findMany({
    where: { user: { email: { endsWith: EMAIL_DOMAIN } } },
    select: { workspaceId: true },
  })

  await prisma.workspace.deleteMany({
    where: { id: { in: memberships.map(({ workspaceId }) => workspaceId) } },
  })
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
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
    const account = await prisma.user.findUnique({ where: { id: member.id } })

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
    const owners = await prisma.membership.count({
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
    expect(ownerLeft.body.error.code).toBe('OWNER_CANNOT_LEAVE')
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
