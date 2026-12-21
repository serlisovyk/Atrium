import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import {
  countGuestRows,
  keysSeenBy,
  postGuest,
} from '@tests/support/domain/project-guests-integration'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@project-guest-rows-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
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

function changeRole(team: Team, target: Session, role: WorkspaceRole) {
  return api
    .as(team.owner)
    .patch(API_ROUTES.workspace(team.slug).members(target.id), {
      role,
    })
}

describe('what takes the guest rows away on PostgreSQL', () => {
  test('answers 404 to a guest who left the workspace and deletes the row', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await postGuest(api, team, PROJECT_KEY, guest)

    const left = await api
      .as(guest)
      .delete(API_ROUTES.workspace(team.slug).members('me'))

    expect(left.status).toBe(204)
    expect(await countGuestRows(prisma, guest.id)).toBe(0)
    expect(
      (await api.as(guest).get(API_ROUTES.workspace(team.slug).project().root))
        .status,
    ).toBe(404)
  })

  test('answers 404 to a guest removed from the workspace and deletes the row', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await postGuest(api, team, PROJECT_KEY, guest)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(guest.id))

    expect(removeResponse.status).toBe(204)
    expect(await countGuestRows(prisma, guest.id)).toBe(0)
    expect(
      (await api.as(guest).get(API_ROUTES.workspace(team.slug).project().root))
        .status,
    ).toBe(404)
  })

  test('deletes the rows with their project and with their workspace', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(api, team, PROJECT_KEY)

    await postGuest(api, team, PROJECT_KEY, guest)
    await prisma.db.project.delete({ where: { id: project.id } })

    expect(await countGuestRows(prisma, guest.id)).toBe(0)

    const second = await createProject(api, team, 'API')

    await postGuest(api, team, 'API', guest)
    await prisma.db.workspace.delete({ where: { id: team.id } })

    expect(
      await prisma.db.projectGuest.count({ where: { projectId: second.id } }),
    ).toBe(0)
  })

  test.each([MEMBER, ADMIN])(
    'deletes the rows of a guest promoted to %s',
    async (role) => {
      const team = await createTeam()
      const guest = await addMember(team, GUEST)
      const other = await addMember(team, GUEST)

      await createProject(api, team, PROJECT_KEY)
      await postGuest(api, team, PROJECT_KEY, guest)
      await postGuest(api, team, PROJECT_KEY, other)

      const promoted = await changeRole(team, guest, role)

      expect(promoted.status).toBe(200)
      expect(await countGuestRows(prisma, guest.id)).toBe(0)
      expect(await countGuestRows(prisma, other.id)).toBe(1)
    },
  )

  test('starts a member demoted to guest with no projects, even after a promotion and a demotion', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await postGuest(api, team, PROJECT_KEY, guest)
    await changeRole(team, guest, MEMBER)

    const memberKeys = await keysSeenBy(api, team, guest)

    await changeRole(team, guest, GUEST)

    expect(memberKeys).toEqual([PROJECT_KEY])
    expect(await keysSeenBy(api, team, guest)).toEqual([])
  })

  test('deletes the rows of a guest who becomes the owner by transfer', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await postGuest(api, team, PROJECT_KEY, guest)

    const transferred = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).transfer, {
        userId: guest.id,
      })

    expect(transferred.status).toBe(200)
    expect(await countGuestRows(prisma, guest.id)).toBe(0)
    expect(await keysSeenBy(api, team, guest)).toEqual([PROJECT_KEY])
  })
})

describe('the schema of the guest rows on PostgreSQL', () => {
  test('refuses the same guest twice in one project', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(api, team, PROJECT_KEY)
    const membership = await prisma.db.membership.findFirstOrThrow({
      where: { userId: guest.id },
    })

    const data = { projectId: project.id, membershipId: membership.id }

    await prisma.db.projectGuest.create({ data })

    await expect(prisma.db.projectGuest.create({ data })).rejects.toMatchObject({
      code: 'P2002',
    })
  })
})
