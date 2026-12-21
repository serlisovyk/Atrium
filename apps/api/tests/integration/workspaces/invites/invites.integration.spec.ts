import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  createInviteResponseSchema,
  invitesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@invites-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

async function listedIds(session: Session, team: Team) {
  const response = await api
    .as(session)
    .get(API_ROUTES.workspace(team.slug).invites())

  return invitesResponseSchema.parse(response.body).invites.map(({ id }) => id)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('invites on PostgreSQL', () => {
  test('stores the hash of the token and never the token', async () => {
    const team = await createTeam()

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })

    const { invite, token } = createInviteResponseSchema.parse(response.body)
    const storedInvite = await prisma.db.invite.findUniqueOrThrow({
      where: { id: invite.id },
    })

    expect(response.status).toBe(201)
    expect(storedInvite.tokenHash).toBe(hashToken(token))
    expect(JSON.stringify(storedInvite)).not.toContain(token)
    expect(storedInvite).toMatchObject({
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

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).invites(), {
        role: GUEST,
        expiresInDays: 30,
        maxUses: null,
      })

    const { invite } = createInviteResponseSchema.parse(response.body)
    const storedInvite = await prisma.db.invite.findUniqueOrThrow({
      where: { id: invite.id },
    })

    expect(storedInvite.maxUses).toBeNull()
    expect(
      storedInvite.expiresAt.getTime() - storedInvite.createdAt.getTime(),
    ).toBeCloseTo(30 * MS_PER_DAY, -4)
  })

  test('lets an admin invite as member and guest, and refuses admin without a row', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    const asMember = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })
    const asGuest = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: GUEST })
    const asAdmin = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: ADMIN })
    const asOwner = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: OWNER })

    expect([
      asMember.status,
      asGuest.status,
      asAdmin.status,
      asOwner.status,
    ]).toEqual([201, 201, 403, 400])
    expect(await prisma.db.invite.count({ where: { workspaceId: team.id } })).toBe(2)
  })

  test('lets a member and a guest do nothing', async () => {
    const team = await createTeam()
    const createdInvite = createInviteResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).invites(), { role: GUEST })
      ).body,
    )

    for (const role of [MEMBER, GUEST]) {
      const session = await addMember(team, role)

      const create = await api
        .as(session)
        .post(API_ROUTES.workspace(team.slug).invites(), { role: GUEST })
      const list = await api
        .as(session)
        .get(API_ROUTES.workspace(team.slug).invites())
      const revoke = await api
        .as(session)
        .delete(API_ROUTES.workspace(team.slug).invites(createdInvite.invite.id))

      expect([create.status, list.status, revoke.status]).toEqual([403, 403, 403])
    }

    expect(await prisma.db.invite.count({ where: { workspaceId: team.id } })).toBe(1)
    expect(await listedIds(team.owner, team)).toEqual([createdInvite.invite.id])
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
      return prisma.db.invite.create({ data: { ...data, tokenHash, ...change } })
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
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).invites(), { role: ADMIN })
      ).body,
    )
    const second = createInviteResponseSchema.parse(
      (
        await api.as(admin).post(API_ROUTES.workspace(team.slug).invites(), {
          role: GUEST,
          maxUses: null,
        })
      ).body,
    )

    const response = await api
      .as(admin)
      .get(API_ROUTES.workspace(team.slug).invites())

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
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })
      ).body,
    )
    const revoked = createInviteResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })
      ).body,
    )

    const response = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).invites(revoked.invite.id))
    const again = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).invites(revoked.invite.id))
    const storedInvite = await prisma.db.invite.findUniqueOrThrow({
      where: { id: revoked.invite.id },
    })

    expect(response.status).toBe(204)
    expect(again.status).toBe(404)
    expect(storedInvite.revokedAt).toBeInstanceOf(Date)
    expect(await listedIds(team.owner, team)).toEqual([kept.invite.id])
  })

  test('keeps an admin away from an invite as admin', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const invite = createInviteResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).invites(), { role: ADMIN })
      ).body,
    )

    const response = await api
      .as(admin)
      .delete(API_ROUTES.workspace(team.slug).invites(invite.invite.id))

    expect(response.status).toBe(403)
    expect(await listedIds(team.owner, team)).toEqual([invite.invite.id])
  })

  test('answers a user outside the workspace 404 on every route', async () => {
    const team = await createTeam()
    const invite = createInviteResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })
      ).body,
    )
    const stranger = await registerUser()

    const create = await api
      .as(stranger)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: GUEST })
    const list = await api
      .as(stranger)
      .get(API_ROUTES.workspace(team.slug).invites())
    const revoke = await api
      .as(stranger)
      .delete(API_ROUTES.workspace(team.slug).invites(invite.invite.id))

    expect([create.status, list.status, revoke.status]).toEqual([404, 404, 404])
    expect(list.text).not.toContain(invite.invite.id)
    expect(await prisma.db.invite.count({ where: { workspaceId: team.id } })).toBe(1)
    expect(await listedIds(team.owner, team)).toEqual([invite.invite.id])
  })

  test('answers 404 for an invite of another workspace and keeps it', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const foreign = createInviteResponseSchema.parse(
      (
        await api
          .as(other.owner)
          .post(API_ROUTES.workspace(other.slug).invites(), { role: MEMBER })
      ).body,
    )

    const response = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).invites(foreign.invite.id))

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
    const expired = await prisma.db.invite.create({
      data: {
        ...data,
        tokenHash: crypto.randomUUID(),
        expiresAt: new Date(Date.now() - 1000),
      },
    })
    const usedUp = await prisma.db.invite.create({
      data: {
        ...data,
        tokenHash: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + MS_PER_DAY),
        maxUses: 1,
        usedCount: 1,
      },
    })

    const first = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).invites(expired.id))
    const second = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).invites(usedUp.id))

    expect([first.status, second.status]).toEqual([404, 404])
  })

  test('deletes the invites with the workspace', async () => {
    const team = await createTeam()
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).invites(), { role: MEMBER })

    await prisma.db.workspace.delete({ where: { id: team.id } })

    expect(await prisma.db.invite.count({ where: { workspaceId: team.id } })).toBe(0)
  })
})
