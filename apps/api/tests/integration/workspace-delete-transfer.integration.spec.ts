import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  authResponseSchema,
  WORKSPACE_ROLE,
  workspaceResponseSchema,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const REGISTER_PATH = '/api/v1/auth/register'

const WORKSPACES_PATH = '/api/v1/workspaces'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@workspace-delete-transfer-integration.test'

const NAME = 'Team'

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
    .send({ name: NAME, slug })

  return { id: response.body.workspace.id as string, slug, owner }
}

async function addMember(team: Team, role: WorkspaceRole) {
  const session = await registerUser()

  await prisma.membership.create({
    data: { userId: session.id, workspaceId: team.id, role },
  })

  return session
}

function teamPath({ slug }: Team) {
  return `${WORKSPACES_PATH}/${slug}`
}

function deleteAs({ token }: Session, team: Team, name: string) {
  return request(server)
    .delete(teamPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send({ name })
}

function transferAs({ token }: Session, team: Team, userId: string) {
  return request(server)
    .post(`${teamPath(team)}/transfer`)
    .set('Authorization', `Bearer ${token}`)
    .send({ userId })
}

function leaveAs({ token }: Session, team: Team) {
  return request(server)
    .delete(`${teamPath(team)}/members/me`)
    .set('Authorization', `Bearer ${token}`)
}

function countOwners(team: Team) {
  return prisma.membership.count({ where: { workspaceId: team.id, role: OWNER } })
}

function openAs({ token }: Session, team: Team) {
  return request(server).get(teamPath(team)).set('Authorization', `Bearer ${token}`)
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

describe('delete a workspace on PostgreSQL', () => {
  test('removes the workspace and its memberships and keeps the accounts', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const response = await deleteAs(team.owner, team, NAME)

    const workspace = await prisma.workspace.findUnique({ where: { id: team.id } })
    const memberships = await prisma.membership.count({
      where: { workspaceId: team.id },
    })
    const accounts = await prisma.user.count({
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

    await deleteAs(team.owner, team, NAME)

    const ownerOpen = await openAs(team.owner, team)
    const adminOpen = await openAs(admin, team)
    const created = await request(server)
      .post(WORKSPACES_PATH)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ name: NAME, slug: team.slug })

    expect([ownerOpen.status, adminOpen.status]).toEqual([404, 404])
    expect(created.status).toBe(201)
  })

  test('forgets the last opened workspace of a member', async () => {
    const team = await createTeam()

    await openAs(team.owner, team)
    await deleteAs(team.owner, team, NAME)

    const user = await prisma.user.findUnique({ where: { id: team.owner.id } })

    expect(user?.lastWorkspaceId).toBeNull()
  })

  test('keeps the workspace when the name is wrong or the caller is not the owner', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const wrongName = await deleteAs(team.owner, team, 'Other')
    const asAdmin = await deleteAs(admin, team, NAME)

    const workspace = await prisma.workspace.findUnique({ where: { id: team.id } })

    expect([wrongName.status, asAdmin.status]).toEqual([400, 403])
    expect(workspace).not.toBeNull()
  })

  test('answers a user outside the workspace 404 and deletes nothing', async () => {
    const team = await createTeam()
    const stranger = await registerUser()

    const response = await deleteAs(stranger, team, NAME)

    const workspace = await prisma.workspace.findUnique({ where: { id: team.id } })

    expect(response.status).toBe(404)
    expect(workspace).not.toBeNull()
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })
})

describe('transfer a workspace on PostgreSQL', () => {
  test('makes the target the only owner and the former owner an admin', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    const response = await transferAs(team.owner, team, member.id)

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

    await transferAs(team.owner, team, guest.id)

    const again = await transferAs(team.owner, team, team.owner.id)
    const left = await leaveAs(team.owner, team)
    const ownerOpen = await openAs(guest, team)

    expect(again.status).toBe(403)
    expect(left.status).toBe(204)
    expect(ownerOpen.body.workspace.role).toBe(OWNER)
    expect(await countOwners(team)).toBe(1)
  })

  test('answers 404 for a user who is not a member and changes nothing', async () => {
    const team = await createTeam()
    const stranger = await registerUser()
    const otherTeam = await createTeam()

    const nobody = await transferAs(team.owner, team, stranger.id)
    const foreign = await transferAs(team.owner, team, otherTeam.owner.id)

    expect([nobody.status, foreign.status]).toEqual([404, 404])
    expect(await roleOf(team, team.owner)).toBe(OWNER)
    expect(await roleOf(otherTeam, otherTeam.owner)).toBe(OWNER)
    expect(await countOwners(team)).toBe(1)
  })

  test('answers 400 for the owner themselves and 403 for an admin', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const toSelf = await transferAs(team.owner, team, team.owner.id)
    const asAdmin = await transferAs(admin, team, admin.id)

    expect([toSelf.status, asAdmin.status]).toEqual([400, 403])
    expect(await countOwners(team)).toBe(1)
    expect(await roleOf(team, admin)).toBe(ADMIN)
  })

  test('answers a user outside the workspace 404 and changes nothing', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const stranger = await registerUser()

    const response = await transferAs(stranger, team, member.id)

    expect(response.status).toBe(404)
    expect(await roleOf(team, member)).toBe(MEMBER)
    expect(await roleOf(team, team.owner)).toBe(OWNER)
  })

  test('leaves exactly one owner when two transfers race', async () => {
    const team = await createTeam()
    const first = await addMember(team, ADMIN)
    const second = await addMember(team, MEMBER)

    const responses = await Promise.all([
      transferAs(team.owner, team, first.id),
      transferAs(team.owner, team, second.id),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 403])
    expect(await countOwners(team)).toBe(1)
  })
})
