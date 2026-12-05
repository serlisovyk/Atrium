import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  acceptInviteResponseSchema,
  authResponseSchema,
  createInviteResponseSchema,
  invitePreviewResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { setupApp } from '@shared/setup'
import { hashToken } from '@shared/utils'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const REGISTER_PATH = '/api/v1/auth/register'

const WORKSPACES_PATH = '/api/v1/workspaces'

const INVITES_PATH = '/api/v1/invites'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@invite-link-integration.test'

const CONCURRENT_ACCEPTS = 6

// Hashing the passwords of the registered people takes a second each on a busy machine.
const MANY_PEOPLE_TIMEOUT_MS = 30_000

interface Session {
  id: string
  token: string
}

interface Team {
  id: string
  slug: string
  owner: Session
}

interface StoredLink {
  id: string
  token: string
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

async function registerUsers(count: number) {
  const people: Session[] = []

  for (let index = 0; index < count; index += 1) people.push(await registerUser())

  return people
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

async function createLink(
  team: Team,
  body: { role: WorkspaceRole; maxUses?: 1 | null },
): Promise<StoredLink> {
  const response = await request(server)
    .post(`${WORKSPACES_PATH}/${team.slug}/invites`)
    .set('Authorization', `Bearer ${team.owner.token}`)
    .send(body)

  const { invite, token } = createInviteResponseSchema.parse(response.body)

  return { id: invite.id, token }
}

function acceptAs({ token: accessToken }: Session, link: StoredLink) {
  return request(server)
    .post(`${INVITES_PATH}/${link.token}/accept`)
    .set('Authorization', `Bearer ${accessToken}`)
}

function preview(link: StoredLink) {
  return request(server).get(`${INVITES_PATH}/${link.token}`)
}

async function usedCount({ id }: StoredLink) {
  const { usedCount: count } = await prisma.invite.findUniqueOrThrow({
    where: { id },
    select: { usedCount: true },
  })

  return count
}

function memberships(team: Team) {
  return prisma.membership.findMany({
    where: { workspaceId: team.id },
    select: { userId: true, role: true },
  })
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
  const stored = await prisma.membership.findMany({
    where: { user: { email: { endsWith: EMAIL_DOMAIN } } },
    select: { workspaceId: true },
  })

  await prisma.workspace.deleteMany({
    where: { id: { in: stored.map(({ workspaceId }) => workspaceId) } },
  })
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
  await app.close()
})

describe('invite links on PostgreSQL', () => {
  test(
    'lets exactly one of several people who accept a one-use link at once join',
    async () => {
      const team = await createTeam()
      const link = await createLink(team, { role: MEMBER })
      const people = await registerUsers(CONCURRENT_ACCEPTS)

      const responses = await Promise.all(
        people.map((person) => acceptAs(person, link)),
      )

      const statuses = responses.map(({ status }) => status).toSorted()
      const joined = (await memberships(team)).filter(({ role }) => role === MEMBER)

      expect(statuses).toEqual([
        200,
        ...Array<number>(CONCURRENT_ACCEPTS - 1).fill(404),
      ])
      expect(joined).toHaveLength(1)
      expect(await usedCount(link)).toBe(1)
    },
    MANY_PEOPLE_TIMEOUT_MS,
  )

  test(
    'lets a link of three uses take three of five people who accept at once',
    async () => {
      const team = await createTeam()
      const link = await createLink(team, { role: GUEST })
      await prisma.invite.update({ where: { id: link.id }, data: { maxUses: 3 } })
      const people = await registerUsers(5)

      const responses = await Promise.all(
        people.map((person) => acceptAs(person, link)),
      )

      const joined = responses.filter(({ status }) => status === 200)

      expect(joined).toHaveLength(3)
      expect(await usedCount(link)).toBe(3)
      expect(
        (await memberships(team)).filter(({ role }) => role === GUEST),
      ).toHaveLength(3)
    },
    MANY_PEOPLE_TIMEOUT_MS,
  )

  test('joins a person once and spends one use when they accept twice at once', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: MEMBER, maxUses: null })
    const person = await registerUser()

    const responses = await Promise.all([
      acceptAs(person, link),
      acceptAs(person, link),
    ])

    expect(responses.map(({ status }) => status)).toEqual([200, 200])
    expect(await usedCount(link)).toBe(1)
    expect(
      (await memberships(team)).filter(({ userId }) => userId === person.id),
    ).toHaveLength(1)
  })

  test('adds a person with the role of the link and answers the slug', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: GUEST })
    const person = await registerUser()

    const response = await acceptAs(person, link)

    expect(response.status).toBe(200)
    expect(acceptInviteResponseSchema.parse(response.body).workspaceSlug).toBe(
      team.slug,
    )
    expect(await memberships(team)).toContainEqual({
      userId: person.id,
      role: GUEST,
    })
  })

  test('does not take a second use or change the role of a member who accepts', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: GUEST })

    const response = await acceptAs(team.owner, link)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceSlug: team.slug })
    expect(await usedCount(link)).toBe(0)
    expect(await memberships(team)).toEqual([{ userId: team.owner.id, role: OWNER }])
  })

  test('takes a person who joined by a one-use link back to the workspace when they open it again', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: MEMBER })
    const person = await registerUser()

    await acceptAs(person, link)
    const again = await acceptAs(person, link)

    expect(again.status).toBe(200)
    expect(again.body).toEqual({ workspaceSlug: team.slug })
    expect(await usedCount(link)).toBe(1)
  })

  test('shows the workspace name and the role, and a used-up link afterwards as invalid', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: GUEST })
    const person = await registerUser()

    const shown = await preview(link)

    await acceptAs(person, link)

    const afterwards = await preview(link)

    expect(shown.status).toBe(200)
    expect(invitePreviewResponseSchema.parse(shown.body)).toEqual({
      workspaceName: 'Team',
      role: GUEST,
    })
    expect(afterwards.status).toBe(404)
  })

  test('answers every invalid link with the same status and body on both routes', async () => {
    const team = await createTeam()
    const revoked = await createLink(team, { role: MEMBER })
    const expired = await createLink(team, { role: MEMBER })
    const usedUp = await createLink(team, { role: MEMBER })
    const stranger = await registerUser()

    await prisma.invite.update({
      where: { id: revoked.id },
      data: { revokedAt: new Date() },
    })
    await prisma.invite.update({
      where: { id: expired.id },
      data: { expiresAt: new Date(Date.now() - MS_PER_DAY) },
    })
    await prisma.invite.update({ where: { id: usedUp.id }, data: { usedCount: 1 } })

    const unknown = { id: 'unknown', token: crypto.randomUUID() }

    const answers = await Promise.all(
      [unknown, revoked, expired, usedUp].flatMap((link) => [
        preview(link),
        acceptAs(stranger, link),
      ]),
    )

    expect(
      new Set(answers.map(({ status, text }) => `${status} ${text}`)).size,
    ).toBe(1)
    expect(answers[0]?.status).toBe(404)
    expect(await memberships(team)).toHaveLength(1)
  })

  test('keeps the token out of the database and finds the link by its hash', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: MEMBER })

    const stored = await prisma.invite.findUniqueOrThrow({ where: { id: link.id } })

    expect(stored.tokenHash).toBe(hashToken(link.token))
    expect(stored.tokenHash).not.toBe(link.token)
  })
})
