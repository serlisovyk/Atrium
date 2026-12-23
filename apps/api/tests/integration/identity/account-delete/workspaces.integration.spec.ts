import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  ownedWorkspacesDetailsSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addMembership,
  deleteAccount,
  readTask,
  registerAccount,
} from '@tests/support/integration/account-deletion'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'

const EMAIL_DOMAIN = '@account-delete-workspaces-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { uniqueEmail, createWorkspace, createTeam, addMember, deleteTestData } =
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

function countWorkspaces(ids: string[]) {
  return prisma.db.workspace.count({ where: { id: { in: ids } } })
}

describe('the workspaces of a deleted account on PostgreSQL', () => {
  test('refuses an owner of workspaces with members and lists them', async () => {
    const account = await registerAccount(api, uniqueEmail())
    const shared = await createWorkspace(account, 'Shared')
    const sole = await createWorkspace(account, 'Sole')
    const team = await createTeam()

    await addMembership(prisma, { ...shared, owner: account }, team.owner.id)

    const response = await deleteAccount(api, account)

    const details = ownedWorkspacesDetailsSchema.parse(response.body.error.details)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.OWNS_WORKSPACES)
    expect(details.workspaces).toEqual([{ slug: shared.slug, name: 'Shared' }])
    expect(await countWorkspaces([shared.id, sole.id])).toBe(2)
  })

  test('deletes the workspaces where the person is alone', async () => {
    const account = await registerAccount(api, uniqueEmail())
    const first = await createWorkspace(account, 'First')
    const second = await createWorkspace(account, 'Second')

    const response = await deleteAccount(api, account)

    const events = await prisma.db.auditEvent.findMany({
      where: { actorId: account.id, type: AUDIT_EVENT_TYPE.WORKSPACE_DELETED },
    })

    expect(response.status).toBe(204)
    expect(await countWorkspaces([first.id, second.id])).toBe(0)
    expect(events).toHaveLength(2)
  })

  test('leaves the work behind without the person', async () => {
    const team = await createTeam()
    const account = await registerAccount(api, uniqueEmail())

    await addMembership(prisma, team, account.id)
    await createProject(api, team)

    const task = await createTask(api, team, account, { assigneeId: account.id })

    const response = await deleteAccount(api, account)

    const left = await readTask(api, team, task.number, PROJECT_KEY)

    const events = await prisma.db.auditEvent.findMany({
      where: { actorId: account.id, type: AUDIT_EVENT_TYPE.MEMBER_LEFT },
    })

    const history = await prisma.db.taskEvent.findMany({
      where: { taskId: task.id, actorId: account.id },
    })

    expect(response.status).toBe(204)
    expect(left).toMatchObject({ creatorId: null, assigneeId: null })
    expect(events).toMatchObject([{ workspaceId: team.id }])
    expect(history.length).toBeGreaterThan(0)
  })

  test('closes the running timer of the person into a time entry', async () => {
    const team = await createTeam()
    const member = await registerAccount(api, uniqueEmail())

    await addMembership(prisma, team, member.id)
    await createProject(api, team)

    const task = await createTask(api, team, team.owner)

    await prisma.db.taskTimer.create({
      data: {
        userId: member.id,
        taskId: task.id,
        date: new Date(),
        startedAt: new Date(Date.now() - 3_600_000),
      },
    })
    await deleteAccount(api, member)

    const entries = await prisma.db.timeEntry.findMany({
      where: { taskId: task.id },
    })

    expect(entries).toMatchObject([{ authorId: member.id }])
    expect(await prisma.db.taskTimer.count({ where: { taskId: task.id } })).toBe(0)
  })

  test('does not let an admin of others stay as owner of nothing', async () => {
    const team = await createTeam()
    const admin = await addMember(team, 'admin')

    const account = await registerAccount(api, uniqueEmail())

    await addMembership(prisma, team, account.id, 'admin')
    await deleteAccount(api, account)

    const owners = await prisma.db.membership.findMany({
      where: { workspaceId: team.id },
      select: { userId: true },
    })

    expect(owners.map(({ userId }) => userId).toSorted()).toEqual(
      [team.owner.id, admin.id].toSorted(),
    )
  })
})
