import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  acceptInviteResponseSchema,
  createInviteResponseSchema,
  invitePreviewResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@invite-link-integration.test'

const CONCURRENT_ACCEPTS = 6

// Hashing the passwords of the registered people takes a second each on a busy machine.
const MANY_PEOPLE_TIMEOUT_MS = 30_000

interface StoredLink {
  id: string
  token: string
}

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function registerUsers(count: number) {
  const people: Session[] = []

  for (let index = 0; index < count; index += 1) people.push(await registerUser())

  return people
}

async function createLink(
  team: Team,
  body: { role: WorkspaceRole; maxUses?: 1 | null },
): Promise<StoredLink> {
  const response = await api
    .as(team.owner)
    .post(`${API_ROUTES.workspaces}/${team.slug}/invites`, body)

  const { invite, token } = createInviteResponseSchema.parse(response.body)

  return { id: invite.id, token }
}

async function usedCount({ id }: StoredLink) {
  const { usedCount: count } = await prisma.db.invite.findUniqueOrThrow({
    where: { id },
    select: { usedCount: true },
  })

  return count
}

function memberships(team: Team) {
  return prisma.db.membership.findMany({
    where: { workspaceId: team.id },
    select: { userId: true, role: true },
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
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
        people.map((person) =>
          api.as(person).post(API_ROUTES.invites.accept(link.token)),
        ),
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
      await prisma.db.invite.update({ where: { id: link.id }, data: { maxUses: 3 } })
      const people = await registerUsers(5)

      const responses = await Promise.all(
        people.map((person) =>
          api.as(person).post(API_ROUTES.invites.accept(link.token)),
        ),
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
      api.as(person).post(API_ROUTES.invites.accept(link.token)),
      api.as(person).post(API_ROUTES.invites.accept(link.token)),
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

    const response = await api.as(person).post(API_ROUTES.invites.accept(link.token))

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

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.invites.accept(link.token))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceSlug: team.slug })
    expect(await usedCount(link)).toBe(0)
    expect(await memberships(team)).toEqual([{ userId: team.owner.id, role: OWNER }])
  })

  test('takes a person who joined by a one-use link back to the workspace when they open it again', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: MEMBER })
    const person = await registerUser()

    await api.as(person).post(API_ROUTES.invites.accept(link.token))
    const again = await api.as(person).post(API_ROUTES.invites.accept(link.token))

    expect(again.status).toBe(200)
    expect(again.body).toEqual({ workspaceSlug: team.slug })
    expect(await usedCount(link)).toBe(1)
  })

  test('shows the workspace name and the role, and a used-up link afterwards as invalid', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: GUEST })
    const person = await registerUser()

    const shown = await api.anonymous.get(API_ROUTES.invites.link(link.token))

    await api.as(person).post(API_ROUTES.invites.accept(link.token))

    const afterwards = await api.anonymous.get(API_ROUTES.invites.link(link.token))

    expect(shown.status).toBe(200)
    expect(invitePreviewResponseSchema.parse(shown.body)).toEqual({
      workspaceName: 'Team',
      role: GUEST,
    })
    expect(afterwards.status).toBe(404)
  })

  test('gives the slug to a member of the workspace and to nobody else, a used-up link included', async () => {
    const team = await createTeam()
    const link = await createLink(team, { role: GUEST })
    const joined = await registerUser()
    const outsider = await registerUser()

    await api.as(joined).post(API_ROUTES.invites.accept(link.token))

    const asMember = await api.as(joined).get(API_ROUTES.invites.link(link.token))
    const asOwner = await api.as(team.owner).get(API_ROUTES.invites.link(link.token))
    const asOutsider = await api
      .as(outsider)
      .get(API_ROUTES.invites.link(link.token))
    const asGuest = await api.anonymous.get(API_ROUTES.invites.link(link.token))

    expect(invitePreviewResponseSchema.parse(asMember.body)).toEqual({
      workspaceName: 'Team',
      role: GUEST,
      workspaceSlug: team.slug,
    })
    expect(asOwner.body).toMatchObject({ workspaceSlug: team.slug })
    expect(asOutsider.status).toBe(404)
    expect(asGuest.status).toBe(404)
  })

  test('answers every invalid link with the same status and body on both routes', async () => {
    const team = await createTeam()
    const revoked = await createLink(team, { role: MEMBER })
    const expired = await createLink(team, { role: MEMBER })
    const usedUp = await createLink(team, { role: MEMBER })
    const stranger = await registerUser()

    await prisma.db.invite.update({
      where: { id: revoked.id },
      data: { revokedAt: new Date() },
    })
    await prisma.db.invite.update({
      where: { id: expired.id },
      data: { expiresAt: new Date(Date.now() - MS_PER_DAY) },
    })
    await prisma.db.invite.update({
      where: { id: usedUp.id },
      data: { usedCount: 1 },
    })

    const unknown = { id: 'unknown', token: crypto.randomUUID() }

    const answers = await Promise.all(
      [unknown, revoked, expired, usedUp].flatMap((link) => [
        api.anonymous.get(API_ROUTES.invites.link(link.token)),
        api.as(stranger).post(API_ROUTES.invites.accept(link.token)),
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

    const storedInvite = await prisma.db.invite.findUniqueOrThrow({
      where: { id: link.id },
    })

    expect(storedInvite.tokenHash).toBe(hashToken(link.token))
    expect(storedInvite.tokenHash).not.toBe(link.token)
  })
})
