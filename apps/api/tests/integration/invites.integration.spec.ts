import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  authResponseSchema,
  createInviteResponseSchema,
  invitesResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { setupApp } from '@shared/setup'
import { hashToken } from '@shared/utils'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const REGISTER_PATH = '/api/v1/auth/register'

const WORKSPACES_PATH = '/api/v1/workspaces'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@invites-integration.test'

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

function invitesPath(team: Team, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/invites${suffix}`
}

function createAs({ token }: Session, team: Team, body: object) {
  return request(server)
    .post(invitesPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function listAs({ token }: Session, team: Team) {
  return request(server)
    .get(invitesPath(team))
    .set('Authorization', `Bearer ${token}`)
}

function revokeAs({ token }: Session, team: Team, id: string) {
  return request(server)
    .delete(invitesPath(team, `/${id}`))
    .set('Authorization', `Bearer ${token}`)
}

async function listedIds(session: Session, team: Team) {
  const response = await listAs(session, team)

  return invitesResponseSchema.parse(response.body).invites.map(({ id }) => id)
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

describe('invites on PostgreSQL', () => {
  test('stores the hash of the token and never the token', async () => {
    const team = await createTeam()

    const response = await createAs(team.owner, team, { role: MEMBER })

    const { invite, token } = createInviteResponseSchema.parse(response.body)
    const stored = await prisma.invite.findUniqueOrThrow({
      where: { id: invite.id },
    })

    expect(response.status).toBe(201)
    expect(stored.tokenHash).toBe(hashToken(token))
    expect(JSON.stringify(stored)).not.toContain(token)
    expect(stored).toMatchObject({
      workspaceId: team.id,
      createdById: team.owner.id,
      role: MEMBER,
      maxUses: 1,
      usedCount: 0,
      revokedAt: null,
    })
  })

  test('stores the expiry of the chosen days and unlimited uses as null', async () => {
    const team = await createTeam()

    const response = await createAs(team.owner, team, {
      role: GUEST,
      expiresInDays: 30,
      maxUses: null,
    })

    const { invite } = createInviteResponseSchema.parse(response.body)
    const stored = await prisma.invite.findUniqueOrThrow({
      where: { id: invite.id },
    })

    expect(stored.maxUses).toBeNull()
    expect(stored.expiresAt.getTime() - stored.createdAt.getTime()).toBeCloseTo(
      30 * MS_PER_DAY,
      -4,
    )
  })

  test('lets an admin invite as member and guest, and refuses admin without a row', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const asMember = await createAs(admin, team, { role: MEMBER })
    const asGuest = await createAs(admin, team, { role: GUEST })
    const asAdmin = await createAs(admin, team, { role: ADMIN })
    const asOwner = await createAs(admin, team, { role: OWNER })

    expect([
      asMember.status,
      asGuest.status,
      asAdmin.status,
      asOwner.status,
    ]).toEqual([201, 201, 403, 400])
    expect(await prisma.invite.count({ where: { workspaceId: team.id } })).toBe(2)
  })

  test('lets a member and a guest do nothing', async () => {
    const team = await createTeam()
    const created = createInviteResponseSchema.parse(
      (await createAs(team.owner, team, { role: GUEST })).body,
    )

    for (const role of [MEMBER, GUEST]) {
      const session = await addMember(team, role)

      const create = await createAs(session, team, { role: GUEST })
      const list = await listAs(session, team)
      const revoke = await revokeAs(session, team, created.invite.id)

      expect([create.status, list.status, revoke.status]).toEqual([403, 403, 403])
    }

    expect(await prisma.invite.count({ where: { workspaceId: team.id } })).toBe(1)
    expect(await listedIds(team.owner, team)).toEqual([created.invite.id])
  })

  test('lists only the active invites: not revoked, not expired, not used up', async () => {
    const team = await createTeam()
    const data = {
      workspaceId: team.id,
      createdById: team.owner.id,
      role: MEMBER,
      expiresAt: new Date(Date.now() + MS_PER_DAY),
    }
    const row = (tokenHash: string, change: object = {}) => {
      return prisma.invite.create({ data: { ...data, tokenHash, ...change } })
    }

    const single = await row(crypto.randomUUID(), { maxUses: 1 })
    const unlimited = await row(crypto.randomUUID(), {
      maxUses: null,
      usedCount: 40,
    })
    const partlyUsed = await row(crypto.randomUUID(), { maxUses: 3, usedCount: 2 })
    await row(crypto.randomUUID(), { maxUses: 1, usedCount: 1 })
    await row(crypto.randomUUID(), { maxUses: 2, usedCount: 3 })
    await row(crypto.randomUUID(), {
      maxUses: null,
      expiresAt: new Date(Date.now() - 1000),
    })
    await row(crypto.randomUUID(), { maxUses: null, revokedAt: new Date() })

    const ids = await listedIds(team.owner, team)

    expect(ids.toSorted()).toEqual(
      [single.id, unlimited.id, partlyUsed.id].toSorted(),
    )
  })

  test('lists the newest first with the creator and no token', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const first = createInviteResponseSchema.parse(
      (await createAs(team.owner, team, { role: ADMIN })).body,
    )
    const second = createInviteResponseSchema.parse(
      (await createAs(admin, team, { role: GUEST, maxUses: null })).body,
    )

    const response = await listAs(admin, team)

    const { invites } = invitesResponseSchema.parse(response.body)

    expect(invites.map(({ id }) => id)).toEqual([second.invite.id, first.invite.id])
    expect(invites[0]?.createdBy.id).toBe(admin.id)
    expect(invites[1]?.createdBy.id).toBe(team.owner.id)
    expect(response.text).not.toContain(first.token)
    expect(response.text).not.toContain(second.token)
    expect(response.text).not.toContain('tokenHash')
  })

  test('removes a revoked invite from the list but keeps the row', async () => {
    const team = await createTeam()
    const kept = createInviteResponseSchema.parse(
      (await createAs(team.owner, team, { role: MEMBER })).body,
    )
    const revoked = createInviteResponseSchema.parse(
      (await createAs(team.owner, team, { role: MEMBER })).body,
    )

    const response = await revokeAs(team.owner, team, revoked.invite.id)
    const again = await revokeAs(team.owner, team, revoked.invite.id)
    const stored = await prisma.invite.findUniqueOrThrow({
      where: { id: revoked.invite.id },
    })

    expect(response.status).toBe(204)
    expect(again.status).toBe(404)
    expect(stored.revokedAt).toBeInstanceOf(Date)
    expect(await listedIds(team.owner, team)).toEqual([kept.invite.id])
  })

  test('keeps an admin away from an invite as admin', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const invite = createInviteResponseSchema.parse(
      (await createAs(team.owner, team, { role: ADMIN })).body,
    )

    const response = await revokeAs(admin, team, invite.invite.id)

    expect(response.status).toBe(403)
    expect(await listedIds(team.owner, team)).toEqual([invite.invite.id])
  })

  test('answers a user outside the workspace 404 on every route', async () => {
    const team = await createTeam()
    const invite = createInviteResponseSchema.parse(
      (await createAs(team.owner, team, { role: MEMBER })).body,
    )
    const stranger = await registerUser()

    const create = await createAs(stranger, team, { role: GUEST })
    const list = await listAs(stranger, team)
    const revoke = await revokeAs(stranger, team, invite.invite.id)

    expect([create.status, list.status, revoke.status]).toEqual([404, 404, 404])
    expect(list.text).not.toContain(invite.invite.id)
    expect(await prisma.invite.count({ where: { workspaceId: team.id } })).toBe(1)
    expect(await listedIds(team.owner, team)).toEqual([invite.invite.id])
  })

  test('answers 404 for an invite of another workspace and keeps it', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const foreign = createInviteResponseSchema.parse(
      (await createAs(other.owner, other, { role: MEMBER })).body,
    )

    const response = await revokeAs(team.owner, team, foreign.invite.id)

    expect(response.status).toBe(404)
    expect(await listedIds(team.owner, team)).toEqual([])
    expect(await listedIds(other.owner, other)).toEqual([foreign.invite.id])
  })

  test('answers 404 for an invite that expired or was used up', async () => {
    const team = await createTeam()
    const data = {
      workspaceId: team.id,
      createdById: team.owner.id,
      role: MEMBER,
    }
    const expired = await prisma.invite.create({
      data: {
        ...data,
        tokenHash: crypto.randomUUID(),
        expiresAt: new Date(Date.now() - 1000),
      },
    })
    const usedUp = await prisma.invite.create({
      data: {
        ...data,
        tokenHash: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + MS_PER_DAY),
        maxUses: 1,
        usedCount: 1,
      },
    })

    const first = await revokeAs(team.owner, team, expired.id)
    const second = await revokeAs(team.owner, team, usedUp.id)

    expect([first.status, second.status]).toEqual([404, 404])
  })

  test('deletes the invites with the workspace', async () => {
    const team = await createTeam()
    await createAs(team.owner, team, { role: MEMBER })

    await prisma.workspace.delete({ where: { id: team.id } })

    expect(await prisma.invite.count({ where: { workspaceId: team.id } })).toBe(0)
  })
})
