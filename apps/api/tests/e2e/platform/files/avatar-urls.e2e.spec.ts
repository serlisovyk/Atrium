import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  adminUsersResponseSchema,
  auditEventsResponseSchema,
  invitesResponseSchema,
  membersResponseSchema,
  meResponseSchema,
  notificationsResponseSchema,
  projectGuestsResponseSchema,
  projectMembersResponseSchema,
  projectWorkloadResponseSchema,
  taskFeedResponseSchema,
  trashResponseSchema,
  timeEntriesResponseSchema,
  timeReportResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { serveAuditLog } from '@tests/support/fakes/audit-log'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { giveAvatar } from '@tests/support/seed/files'
import { addProjectGuest } from '@tests/support/seed/projects'
import {
  addComment,
  addTaskEvent,
  seedCommentedTask,
} from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const ADMIN_EMAIL = 'admin@example.com'

let harness: TestApp
let seeded: ReturnType<typeof seedCommentedTask>
let ownerKey: string
let guestKey: string

beforeAll(async () => {
  harness = await createTestApp({ adminEmails: [ADMIN_EMAIL] })
})

beforeEach(() => {
  resetFakePrisma()
  fakeStorage.reset()
  serveAuditLog()
  seeded = seedCommentedTask()
  ownerKey = giveAvatar(seeded.users[OWNER].id).key
  guestKey = giveAvatar(seeded.users[GUEST].id).key
  addProjectGuest(seeded.project, seeded.users[GUEST].id)
})

afterAll(() => harness.app.close())

const workspace = () => API_ROUTES.workspace(TEAM_SLUG)

function get(path: string, userId = seeded.users[OWNER].id) {
  return harness.api.as(userId).get(path)
}

const linkTo = (key: string) => expect.stringContaining(key)

describe('avatarUrl of the account', () => {
  test('is a link in the session and the account', async () => {
    const me = await get(API_ROUTES.auth.me)
    const account = await get(API_ROUTES.account.root)

    expect(meResponseSchema.parse(me.body).user.avatarUrl).toEqual(linkTo(ownerKey))
    expect(account.body).toMatchObject({ user: { avatarUrl: linkTo(ownerKey) } })
  })

  test('is null without an avatar', async () => {
    const response = await get(API_ROUTES.auth.me, seeded.users[MEMBER].id)

    expect(meResponseSchema.parse(response.body).user.avatarUrl).toBeNull()
  })
})

describe('avatarUrl of the people of a workspace', () => {
  test('is answered for members and guests', async () => {
    const response = await get(workspace().members())

    const { members } = membersResponseSchema.parse(response.body)

    expect(members.map(({ avatarUrl }) => avatarUrl)).toEqual([
      linkTo(ownerKey),
      null,
      null,
      linkTo(guestKey),
    ])
  })

  test('signs the link of a person once in an answer', async () => {
    const sign = vi.spyOn(fakeStorage, 'signDownload')

    await get(workspace().members())

    expect(sign).toHaveBeenCalledTimes(2)
    sign.mockRestore()
  })

  test('is answered for the changed member', async () => {
    const response = await harness.api
      .as(seeded.users[OWNER].id)
      .patch(workspace().members(seeded.users[GUEST].id), { role: MEMBER })

    expect(response.body).toMatchObject({
      member: { avatarUrl: linkTo(guestKey) },
    })
  })

  test('is answered for the members and the guests of a project', async () => {
    const members = await get(workspace().project().members)
    const guests = await get(workspace().project().guests())

    expect(
      projectMembersResponseSchema
        .parse(members.body)
        .members.map(({ avatarUrl }) => avatarUrl),
    ).toContainEqual(linkTo(ownerKey))
    expect(projectGuestsResponseSchema.parse(guests.body).guests).toEqual([
      expect.objectContaining({ avatarUrl: linkTo(guestKey) }),
    ])
  })

  test('is answered for the author of an invite', async () => {
    await harness.api
      .as(seeded.users[OWNER].id)
      .post(workspace().invites(), { role: MEMBER })

    const response = await get(workspace().invites())

    const { invites } = invitesResponseSchema.parse(response.body)

    expect(invites[0]?.createdBy.avatarUrl).toEqual(linkTo(ownerKey))
  })

  test('is answered for the actor of a notification', async () => {
    db.notifications.push({
      id: randomUUID(),
      userId: seeded.users[MEMBER].id,
      type: 'task_assigned',
      data: {},
      readAt: null,
      createdAt: new Date(),
      actorId: seeded.users[OWNER].id,
      workspaceId: seeded.teamId,
      projectId: seeded.project.id,
      taskId: seeded.task.id,
    })

    const response = await get(
      API_ROUTES.notifications.root,
      seeded.users[MEMBER].id,
    )

    const { items } = notificationsResponseSchema.parse(response.body)

    expect(items[0]?.actor?.avatarUrl).toEqual(linkTo(ownerKey))
  })

  test('is answered for the people of the audit log', async () => {
    await harness.api
      .as(seeded.users[OWNER].id)
      .patch(workspace().members(seeded.users[GUEST].id), { role: MEMBER })

    const response = await get(workspace().audit)

    const [event] = auditEventsResponseSchema.parse(response.body).events

    expect(event?.actor?.avatarUrl).toEqual(linkTo(ownerKey))
    expect(event?.target?.avatarUrl).toEqual(linkTo(guestKey))
  })
})

describe('avatarUrl of the people of a task', () => {
  const task = () => workspace().project().task()

  test('is answered in the feed', async () => {
    addComment(seeded.task.id, seeded.users[GUEST].id)
    addTaskEvent(seeded.task.id, seeded.users[OWNER].id, {
      type: 'assignee_changed',
      before: { assigneeId: null },
      after: { assigneeId: seeded.users[GUEST].id },
    })

    const response = await get(task().feed)

    const { items } = taskFeedResponseSchema.parse(response.body)

    expect(items).toContainEqual(
      expect.objectContaining({
        author: expect.objectContaining({ avatarUrl: linkTo(guestKey) }),
      }),
    )
    expect(items).toContainEqual(
      expect.objectContaining({
        actor: expect.objectContaining({ avatarUrl: linkTo(ownerKey) }),
        after: expect.objectContaining({
          assignee: expect.objectContaining({ avatarUrl: linkTo(guestKey) }),
        }),
      }),
    )
  })

  test('is answered for the author of a time entry', async () => {
    addTimeEntry(seeded.task.id, seeded.users[OWNER].id)

    const response = await get(task().timeEntries())

    const { entries } = timeEntriesResponseSchema.parse(response.body)

    expect(entries[0]?.author?.avatarUrl).toEqual(linkTo(ownerKey))
  })

  test('is answered for who deleted a task', async () => {
    Object.assign(seeded.task, {
      deletedAt: new Date(),
      deletedById: seeded.users[OWNER].id,
    })

    const response = await get(workspace().project().trash())

    const { tasks } = trashResponseSchema.parse(response.body)

    expect(tasks[0]?.deletedBy?.avatarUrl).toEqual(linkTo(ownerKey))
  })

  test('is answered in the workload and the time report', async () => {
    addTimeEntry(seeded.task.id, seeded.users[OWNER].id)

    const workload = await get(workspace().project().workload)
    const report = await get(
      `${workspace().project().timeReport}?from=2026-12-01&to=2026-12-31`,
    )

    expect(
      projectWorkloadResponseSchema.parse(workload.body).workload.people,
    ).toContainEqual(expect.objectContaining({ avatarUrl: linkTo(ownerKey) }))
    expect(timeReportResponseSchema.parse(report.body).report.people).toContainEqual(
      expect.objectContaining({ avatarUrl: linkTo(ownerKey) }),
    )
  })
})

describe('avatarUrl in the admin list', () => {
  test('is answered for every account', async () => {
    const admin = addUser('Admin', { email: ADMIN_EMAIL })

    const response = await get(API_ROUTES.admin.users, admin.id)

    const { users } = adminUsersResponseSchema.parse(response.body)

    expect(users.map(({ avatarUrl }) => avatarUrl)).toEqual(
      expect.arrayContaining([linkTo(ownerKey), linkTo(guestKey), null]),
    )
  })
})
